import { liveDependencies } from './input-generation.mjs';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { perfSpan } from '../perf.mjs';
import { CliError } from '../cli-output.mjs';
import { hubProjectLocation, hubReviewURL } from '../hub/project-link.mjs';
import { previewTarget, previewURL } from '../link.mjs';
import { launch } from './browser.mjs';
import { cleanup } from './results.mjs';
import { diff } from './diff.mjs';
import { installFramePrimitives } from './frame-primitives.mjs';
import { impactRowKey, withImpacted } from './impact-selection.mjs';
import { readGroups, relative } from './project.mjs';
import { reviewDocument } from './review-document.mjs';
import { reviewEmbedDocument } from './review-embed-document.mjs';
import { observeFrame } from './review-observation.mjs';
import { renderReviewSheet } from './review-sheet.mjs';
import { compileSpecimens } from './review-specimens.mjs';
import { resolveThemes } from './theme.mjs';
import { inspectCaptureExemptions } from './capture-exemptions.mjs';
import { validateImplementationMap } from './implementation-map.mjs';

const identity = ({ source, frame }) => JSON.stringify([source, frame]);
const abbreviations = { adg: 'ADG', ai: 'AI', api: 'API', hpc: 'HPC', html: 'HTML', llm: 'LLM', macos: 'macOS', mcp: 'MCP', pdf: 'PDF', scnet: 'SCNet', ui: 'UI' };

function readable(value, titleCase = false) {
  return value.split(/[-_]+/).map((part, index) => abbreviations[part.toLowerCase()] ?? (index === 0 || titleCase
    ? part.charAt(0).toUpperCase() + part.slice(1) : part)).join(' ');
}

function sourceLocator(config, viewer) {
  const design = path.relative(config.root, config.design).split(path.sep).join('/');
  const chapters = new Map();
  for (const { title, assets } of readGroups(config.design, config.sources)) for (const asset of assets) {
    if (!chapters.has(asset)) chapters.set(asset, title);
  }
  return ({ source, frame }, removed = false) => {
    const architecture = source.endsWith('.mmd');
    const asset = architecture ? source : path.posix.relative(design, source);
    const parts = asset.split('/'), layer = architecture ? 'arch' : parts[0];
    const filename = parts.at(-1);
    const title = filename === 'index.tsx' ? parts.at(-2) : filename.replace(/\.(tsx|svg|mmd)$/, '');
    const target = !removed ? { asset, frame } : existsSync(path.join(config.root, source)) ? { asset } : { layer };
    return { layer: architecture ? 'Architecture' : readable(layer, true), chapter: chapters.get(asset), title: readable(title, true),
      frame: readable(frame), href: viewer ? previewURL(viewer.href, previewTarget(target)).href : null };
  };
}

function observeUnchanged(session) {
  return (row, theme) => {
    if (row.status !== 'matched' || row.previousSource || row.support || !row.source.endsWith('.tsx') ||
        !session.scheduled(row, theme) || session.assessments.get(impactRowKey(row, theme))?.unassessedReasons?.length) return null;
    return async page => {
      await page.evaluate(installFramePrimitives);
      return page.evaluate(observeFrame);
    };
  };
}

async function withReviewBrowser(launchBrowser, work) {
  let browser, failure;
  const sharedBrowser = () => browser ??= (async () => {
    const end = perfSpan('review-browser');
    try { return await launchBrowser(); }
    finally { end?.(); }
  })();
  try { return await work(sharedBrowser); }
  catch (error) { failure = error; throw error; }
  finally { await cleanup(async () => (await browser?.catch(() => null))?.close(), failure); }
}

const maxEmbedCards = 8;
const defaultHtmlCards = 16;
const codexEmbedByteLimit = 1_000_000;

// Priority order shared by embed and capped HTML: proposed additions, additions,
// direct changes, then inherited representatives (and, for embed, outliers).
function selectEntries(model, comparisons, groups, limit, { outliers = true } = {}) {
  const byId = new Map([...model.sections.added, ...model.sections.changed].map(entry => [identity(entry), entry]));
  const selected = [], seen = new Set();
  const push = entry => {
    if (!entry || selected.length >= limit) return;
    const key = identity(entry);
    if (seen.has(key)) return;
    seen.add(key);
    selected.push(entry);
  };
  for (const entry of model.sections.added) if (comparisons.get(identity(entry))?.proposed) push(entry);
  for (const entry of model.sections.added) push(entry);
  for (const entry of model.sections.changed) if (entry.change?.kind !== 'inherited') push(entry);
  for (const group of groups ?? []) {
    if (group.representative) push(byId.get(identity(group.representative)));
    if (outliers) for (const outlier of group.outliers ?? []) push(byId.get(identity(outlier)));
  }
  return selected;
}

function buildHtmlReview(model, data, built, theme, locate, format, target, omitDifference = false, maxFrames = defaultHtmlCards) {
  const comparisons = new Map(data.comparisons.filter(row => row.theme === theme).map(row => [identity(row), row]));
  const allEntries = [...model.sections.added, ...model.sections.changed];
  const embed = format === 'embed';
  const full = [
    ...model.sections.added,
    ...model.sections.changed.filter(entry => entry.change?.kind !== 'inherited'),
    ...model.groups.map(group => group.representative),
  ];
  // Large refactors would otherwise inline every frame's markup into one document.
  const selected = embed ? selectEntries(model, comparisons, data.review.groups, maxEmbedCards)
    : maxFrames && full.length > maxFrames
      ? selectEntries(model, comparisons, data.review.groups, maxFrames, { outliers: false }) : full;
  const chosen = new Set(selected.map(identity));
  const unpreviewed = embed ? [] : full.filter(entry => !chosen.has(identity(entry)))
    .map(entry => ({ source: entry.source, frame: entry.frame, status: entry.status, change: entry.change, origin: locate(entry) }));

  function render(entries) {
    const { compileFrame, assets } = compileSpecimens({ built, theme, inlineArt: !embed });
    const cards = entries.map((entry, index) => {
      const row = comparisons.get(identity(entry));
      const changed = entry.status === 'changed';
      const before = changed ? compileFrame(row.before, row.beforeSize, 'before') : null;
      const after = compileFrame(row.after, row.afterSize, 'after');
      const difference = !embed && !omitDifference && changed ? entry.themes.find(item => item.theme === theme)?.images.difference : null;
      return { index, source: entry.source, frame: entry.frame, status: entry.status, change: entry.change, origin: locate(entry),
        previousOrigin: entry.previousSource && locate(row.before), before, after, difference, differentPixels: row.pixels?.differentPixels,
        proposed: row?.proposed ?? null, note: row?.note?.after ?? row?.note?.before ?? null };
    });
    const report = { title: model.label, theme, base: model.base.sha, head: model.current.head, counts: model.counts, cards,
      omitted: allEntries.length - entries.length, unpreviewed,
      groups: data.review.groups, removed: model.sections.removed.map(entry => ({ ...entry, origin: locate(entry, true) })),
      moved: model.movePairs.map(({ before, after }) => ({ before: locate(before, true), after: locate(after) })), failures: model.failures,
      captureExemptions: model.captureExemptions };
    return embed ? reviewEmbedDocument(report, assets(), target) : reviewDocument(report, assets());
  }

  let document = render(selected);
  if (target !== 'codex' || Buffer.byteLength(document) < codexEmbedByteLimit) return { document, unpreviewed: unpreviewed.length };
  for (let count = selected.length; count > 0 && Buffer.byteLength(document) >= codexEmbedByteLimit; count--) {
    document = render(selected.slice(0, count - 1));
  }
  return { unpreviewed: 0, document: Buffer.byteLength(document) < codexEmbedByteLimit ? document
    : '<p>The review exceeds the Codex embed size limit. Generate the full review with <code>--format=html</code>.</p>' };
}

/** Generate a standalone, single-theme review without starting a viewer. */
export function review(config, values, { log = console.log, stateDirectory, launchBrowser = launch } = {}) {
  return withReviewBrowser(launchBrowser, sharedBrowser => runReview(config, values, { log, stateDirectory, sharedBrowser }));
}

async function runReview(config, values, { log, stateDirectory, sharedBrowser }) {
  const started = performance.now();
  const format = values.format ?? 'html';
  const target = format === 'embed' ? (values.target ?? 'antigravity') : undefined;
  const htmlLike = format === 'html' || format === 'embed';
  const [theme] = resolveThemes(values.theme ?? 'system');
  const filename = target === 'codex' ? 'review-codex-embed.html' : target ? 'review-embed.html' : `review.${format}`;
  const destination = path.resolve(config.root, values.out ?? path.join(config.output, filename));
  let locate, localUrl = null;
  if (htmlLike) {
    const location = await hubProjectLocation(config.root, stateDirectory);
    const projectURL = values['viewer-url'] ?? location?.url ?? null;
    const viewer = projectURL ? previewURL(projectURL, previewTarget({})) : null;
    if (viewer) viewer.search = '';
    locate = sourceLocator(config, viewer);
    localUrl = hubReviewURL(location, destination, config.output);
  }
  const omitDifference = Boolean(values['no-difference']);
  const livePreview = !values.exact && (format === 'embed' || (format === 'html' && omitDifference));
  const options = { base: values.base, theme, impacted: true, json: true, 'state-dir': stateDirectory,
    scale: values.scale ?? (livePreview ? 1 : 2), partScale: values.scale ?? 2, confirmRounding: livePreview && values.scale === undefined };
  let model, built, baseConfig;
  const { data, warnings } = await withImpacted(config, [], options, 'diff', async session => {
    baseConfig = session.diffInputs.before.config;
    let result;
    try {
      result = await diff(config, [], options, { session, sharedBrowser, reviewFormat: format, omitDifference, livePreview,
        observe: values.exact ? null : observeUnchanged(session), onBuilt: value => { built = value; }, onReview: value => { model = value; } });
    } catch (error) {
      if (error.code !== 'DIFF_FAILED' && !error.partialSourceFailures) throw error;
      result = { data: error.data, warnings: error.warnings };
    }
    const current = session.views[1];
    if (current.map.captureExemptions?.length) {
      const selected = [...new Set(current.map.captureExemptions.map(({ source }) => source))].filter(source => current.built.has(source));
      const sources = current.index.inventory.tsx;
      const { bindings } = await validateImplementationMap(current.config, current.map, {
        sources, selected, getBuild: source => current.built.get(source),
      });
      model.captureExemptions = inspectCaptureExemptions(current.config, current.map, { sources, built: current.built, bindings }).active;
    }
    if (model.failures.length) model.complete = false;
    return result;
  });

  const temporary = `${destination}.${randomUUID()}.tmp`;
  await mkdir(path.dirname(destination), { recursive: true });
  let bytes, unpreviewed = null;
  try {
    if (format === 'png') {
      const browser = await sharedBrowser();
      const designDirs = { before: relative(baseConfig, baseConfig.design), after: relative(config, config.design) };
      await renderReviewSheet(browser, model, theme, temporary, data.comparisons, designDirs);
    } else {
      const html = buildHtmlReview(model, data, built, theme, locate, format, target, omitDifference,
        values['max-frames'] === undefined ? defaultHtmlCards : Number(values['max-frames']));
      if (format === 'html') unpreviewed = html.unpreviewed;
      await writeFile(temporary, html.document);
    }
    ({ size: bytes } = await stat(temporary));
    await rename(temporary, destination);
  } finally {
    await rm(temporary, { force: true });
  }
  const result = { path: destination, ...(localUrl ? { localUrl } : {}), format, ...(target ? { target } : {}), base: model.base, current: model.current, theme, counts: model.counts, groups: data.review.groups,
    mode: values.exact ? 'exact' : 'hybrid', structureMatches: data.structureMatches ?? 0, pixelComparisons: data.summary.comparisons,
    complete: model.complete, failures: model.failures, bytes, timings: { ...data.impact?.timings, workMs: data.timings?.workMs }, ...(unpreviewed !== null ? { unpreviewed } : {}), generationMs: performance.now() - started };
  if (model.captureExemptions?.length) {
    result.captureExemptions = model.captureExemptions;
    result.counts.captureExemptions = model.captureExemptions.length;
  }
  if (!values.json) {
    log(`${destination}\n${result.counts.added} added, ${result.counts.changed} changed, ${result.counts.removed} removed, ${result.counts.moved} moved.`);
    if (result.captureExemptions) log(`Capture exemptions: ${result.captureExemptions.length}.`);
  }
  if (!result.complete) throw new CliError('SOURCE_BUILD_FAILED', 'Review contains source build failures.', { data: result, warnings });
  return { data: result, warnings };
}

// Project the same two-theme visual verdicts into rows before generating any report or image assets.
export function reviewFrameChanges(config, options, { launchBrowser = launch } = {}) {
  return withReviewBrowser(launchBrowser, sharedBrowser => runFrameChanges(config, options, sharedBrowser));
}

async function runFrameChanges(config, options, sharedBrowser) {
  const values = { ...options, theme: 'both', impacted: true, json: true,
    scale: options.scale ?? (options.exact ? 2 : 1), partScale: options.scale ?? 2, confirmRounding: !options.exact && options.scale === undefined };
  let model;
  let dependencies;
  options.onProgress?.({phase:'Resolving frame inputs'});
  const { data } = await withImpacted(config, [], values, 'diff', async session => {
    options.onProgress?.({phase:'Comparing frame images'});
    dependencies = await liveDependencies(session.views,options.temporaryDirectory);
    try {
      return await diff(session.diffInputs.after.config, [], values, {
        session, sharedBrowser, reviewFormat: 'rows', livePreview: !options.exact,
        observe: options.exact ? null : observeUnchanged(session), onReview: value => { model = value; }
      });
    } catch (error) {
      if (error.code !== 'DIFF_FAILED' && !error.partialSourceFailures) throw error;
      return { data: error.data, warnings: error.warnings ?? [] };
    }
  });
  const rows = Object.values(model.sections).flat().map(({source,frame,status,previousSource}) => {
    const former = previousSource && data.comparisons.find(c => c.source === source && c.frame === frame)?.before;
    return { source,frame,status, ...(former ? {former} : {}) };
  });
  for (const {before,after} of model.movePairs) rows.push({...after,status:'moved',former:before});
  return { rows, complete:model.complete, failures:model.failures, dependencies };
}
