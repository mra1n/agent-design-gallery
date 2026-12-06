import { createHash } from 'node:crypto';
import { restoreSpecimenAttributes } from './review-specimens.mjs';
import { renderCaptureExemptions } from './capture-exemptions.mjs';

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const label = ({ source, frame }) => `${source.replace(/^design\//, '').replace(/\.tsx$/, '')}#${frame}`;
const key = ({ source, frame }) => JSON.stringify([source, frame]);
const short = revision => revision?.slice(0, 10) ?? '—';
const countLabel = count => `${count} ${count === 1 ? 'frame' : 'frames'}`;
const formatCommitDate = value => value ? value.slice(0, 16).replace('T', ' ') : '';
const commitSummary = (counts, failures = 0) => [
  counts.added && `${counts.added} added`,
  counts.direct && `${counts.direct} direct`,
  counts.inherited && `${counts.inherited} inherited`,
  counts.removed && `${counts.removed} removed`,
  counts.moved && `${counts.moved} moved`,
  failures && `${failures} ${failures === 1 ? 'failure' : 'failures'}`,
].filter(Boolean).join(' · ') || 'No design changes';
const icons = {
  expand: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4m0 8v4h-4m-8 0H4v-4"/></svg>',
  external: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>',
  monitor: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
};
const themeMeta = {
  system: { icon: icons.monitor, label: 'System' },
  light: { icon: icons.sun, label: 'Light' },
  dark: { icon: icons.moon, label: 'Dark' },
};

function originHtml(origin) {
  const parts = [origin.layer, origin.chapter, origin.title].filter(Boolean);
  const breadcrumbs = parts.map(part => `<span>${escape(part)}</span>`).join('<span class="crumb-separator" aria-hidden="true">/</span>');
  const content = `<strong>${escape(origin.frame)}${origin.href ? icons.external : ''}</strong><span class="breadcrumbs">${breadcrumbs}</span>`;
  const title = escape([origin.frame, ...parts].join(' · '));
  return origin.href ? `<a class="origin" href="${escape(origin.href)}" target="_blank" rel="noopener" title="${title} · Open in ADG">${content}</a>` : `<span class="origin" title="${title}">${content}</span>`;
}

function changeSectionsHtml({ counts, cards, groups, removed, moved, unpreviewed = [], theme, prefix = '', groupOffset = 0, headingLevel = 2 }) {
  const byKey = new Map(cards.map(card => [key(card), card]));
  const added = cards.filter(card => card.status === 'added');
  const direct = cards.filter(card => card.status === 'changed' && card.change?.kind !== 'inherited');
  const sectionHeading = `h${headingLevel}`;
  const itemHeading = `h${headingLevel + 1}`;
  const sectionId = id => prefix ? `${prefix}-${id}` : id;
  const headingId = id => prefix ? `${prefix}-heading-${id}` : `heading-${id}`;
  const unpreviewedNames = kind => {
    const names = unpreviewed.filter(kind).map(frame => originHtml(frame.origin));
    return names.length ? `<p class="unpreviewed-label">Not previewed</p>${namesHtml(names)}` : '';
  };
  const sections = [
    { id: 'added', title: 'Added', count: counts.added, html: () => added.map(card => cardHtml(card, null, theme, itemHeading)).join('') + unpreviewedNames(frame => frame.status === 'added') },
    { id: 'direct', title: 'Direct changes', count: counts.direct, html: () => direct.map(card => cardHtml(card, null, theme, itemHeading)).join('') + unpreviewedNames(frame => frame.status === 'changed' && frame.change?.kind !== 'inherited') },
    { id: 'inherited', title: 'Inherited changes', count: counts.inherited, html: () => groups.map((group, index) => inheritedHtml(group, groupOffset + index, byKey, theme, itemHeading)).join('') },
    { id: 'removed', title: 'Removed', count: counts.removed, html: () => namesHtml(removed.map(frame => originHtml(frame.origin))) },
    { id: 'moved', title: 'Moved', count: counts.moved, html: () => namesHtml(moved.map(({ before, after }) =>
      `${originHtml(before)}<span aria-hidden="true">→</span>${originHtml(after)}`)) },
  ].filter(section => section.count > 0);
  return sections.map(({ id, title, count, html }) => `<section id="${escape(sectionId(id))}" data-section="${id}" aria-labelledby="${escape(headingId(id))}">
        <header class="section-head"><${sectionHeading} id="${escape(headingId(id))}">${title}</${sectionHeading}><span>${countLabel(count)}</span></header>
        <div class="section-body">${html()}</div>
      </section>`).join('');
}

function commitGroupHtml(item, theme) {
  const { commit, counts, cards, groups, removed, moved, unpreviewed, failures, groupOffset = 0 } = item;
  const shortSha = short(commit.sha);
  const anchor = `commit-${shortSha}`;
  const dateText = formatCommitDate(commit.date);
  const body = changeSectionsHtml({ counts, cards, groups, removed, moved, unpreviewed, theme, prefix: anchor, groupOffset, headingLevel: 3 });
  return `<section class="commit-group" id="${escape(anchor)}" data-commit="${escape(commit.sha)}" aria-labelledby="${escape(anchor)}-heading">
      <header class="commit-head">
        <div class="commit-title-row">
          <code class="commit-sha" title="${escape(commit.sha)}">${escape(shortSha)}</code>
          <h2 id="${escape(anchor)}-heading">${escape(commit.subject || shortSha)}</h2>
          <span class="commit-counts">${escape(commitSummary(counts, failures.length))}</span>
        </div>
        <div class="commit-meta">
          ${commit.author ? `<span>${escape(commit.author)}</span>` : ''}
          ${dateText ? `<span>${escape(dateText)}</span>` : ''}
          <span class="commit-range"><code title="Parent ${escape(commit.parent)}">${escape(short(commit.parent))}</code><span aria-hidden="true">→</span><code title="Commit ${escape(commit.sha)}">${escape(shortSha)}</code></span>
        </div>
      </header>
      ${failures.length ? `<section class="failures" role="alert"><h3>Some sources could not be built</h3><ul>${failures.map(failure =>
        `<li><code>${escape(failure.source)}</code> (${escape(failure.side)}) · ${escape(failure.message)}</li>`).join('')}</ul></section>` : ''}
      ${body ? `<div class="commit-sections">${body}</div>` : ''}
    </section>`;
}

function mastheadRevisions(report, activeCommits) {
  const { base, head, currentKind, commits, selection, counts } = report;
  if (selection) {
    return `<span class="selection-summary">${escape(selection.label)}</span><span class="revision-arrow" aria-hidden="true">·</span><span>${escape(countLabel(counts.selected ?? 0))}</span>`;
  }
  if (commits) {
    if (commits.length === 1) {
      const { parent, sha } = commits[0].commit;
      return `<code title="Parent ${escape(parent)}">${short(parent)}</code><span class="revision-arrow" aria-hidden="true">→</span>
        <code title="Commit ${escape(sha)}">${short(sha)}</code>`;
    }
    const labelText = activeCommits.length === commits.length
      ? `${commits.length} commits`
      : `${activeCommits.length} of ${commits.length} commits changed`;
    const tooltip = commits.map(({ commit }) => `${short(commit.sha)} ${commit.subject}`).join('\n');
    return `<span class="commit-count" title="${escape(tooltip)}">${escape(labelText)}</span>`;
  }
  const headLabel = currentKind === 'revision' ? 'Head' : 'Working tree';
  return `<code title="Base ${escape(base)}">${short(base)}</code><span class="revision-arrow" aria-hidden="true">→</span>
        <code title="${headLabel} ${escape(head)}">${short(head)}</code>`;
}

export function reviewDocument(report, { properties, styleChunks, styles, templates, attributes = [] }) {
  const { title, theme, cards, counts, groups, removed, moved, failures, unpreviewed = [], commits, selection } = report;
  const cssText = value => value.replace(/<\/style/gi, '<\\/style');
  const safeJson = value => JSON.stringify(value).replaceAll('<', '\\u003c');
  const stylesPayload = `{\n"chunks":[\n${styleChunks.map(chunk => safeJson(chunk)).join(',\n')}\n],\n"specs":${safeJson(styles)}\n}`;
  const activeCommits = commits ? commits.filter(item => item.changed || item.failures.length) : [];
  const unchangedCommits = commits ? commits.filter(item => !item.changed && !item.failures.length) : [];
  const selectionMarkup = selection
    ? (counts.selected
      ? `<section id="selected" data-section="selected" aria-labelledby="heading-selected">
        <header class="section-head"><h2 id="heading-selected">${escape(selection.label)}</h2><span>${countLabel(counts.selected)}</span></header>
        <div class="section-body">${cards.map(card => cardHtml(card, null, theme, 'h3')).join('')}${unpreviewed.length ? `<p class="unpreviewed-label">Not previewed</p>${namesHtml(unpreviewed.map(frame => originHtml(frame.origin)))}` : ''}</div>
      </section>`
      : '<p>No matching frames.</p>')
    : '';
  const sectionsMarkup = commits || selection ? '' : changeSectionsHtml({ counts, cards, groups, removed, moved, unpreviewed, theme });
  const previewedKeys = new Set(cards.map(key));
  const bottomExemptions = selection
    ? (report.captureExemptions ?? []).filter(entry => !previewedKeys.has(key(entry)))
    : report.captureExemptions;
  const commitIndexMarkup = activeCommits.length > 1
    ? `<nav class="commit-index" aria-label="Reviewed commits"><ul>${activeCommits.map(item => {
      const shortSha = short(item.commit.sha);
      return `<li><a href="#commit-${escape(shortSha)}"><code>${escape(shortSha)}</code><span class="commit-index-subject">${escape(item.commit.subject || shortSha)}</span><span class="commit-index-meta">${escape([item.commit.author, commitSummary(item.counts, item.failures.length)].filter(Boolean).join(' · '))}</span></a></li>`;
    }).join('')}</ul></nav>` : '';
  const commitsMarkup = commits
    ? `${commitIndexMarkup}${activeCommits.map(item => commitGroupHtml(item, theme)).join('')}${activeCommits.length ? '' : `<p>No changed frames across ${commits.length} ${commits.length === 1 ? 'commit' : 'commits'}.</p>`}${unchangedCommits.length ? `<section class="unchanged-commits" id="unchanged-commits" aria-labelledby="heading-unchanged-commits">
        <header class="section-head"><h2 id="heading-unchanged-commits">Unchanged commits</h2><span>${unchangedCommits.length} ${unchangedCommits.length === 1 ? 'commit' : 'commits'}</span></header>
        <ul class="names">${unchangedCommits.map(({ commit }) => {
          const dateText = formatCommitDate(commit.date);
          return `<li><code>${escape(short(commit.sha))}</code><strong>${escape(commit.subject || short(commit.sha))}</strong><span class="commit-author">${escape([commit.author, dateText].filter(Boolean).join(' · '))}</span></li>`;
        }).join('')}</ul>
      </section>` : ''}` : '';
  const script = `(${mountPreviews.toString()})(${restoreSpecimenAttributes.toString()});`;
  const hash = createHash('sha256').update(script).digest('base64');
  const framed = cards.some(card => card.before?.framed || card.after?.framed);
  const framesPolicy = framed ? 'frame-src about:; ' : '';
  const metadata = safeJson({ cards: cards.map(({ before, after, difference }) => ({ before, after, difference: Boolean(difference) })), attributes });
  const initialPreference = ['system', 'light', 'dark'].includes(report.themePreference) ? report.themePreference : theme;
  const initialMeta = themeMeta[initialPreference];
  return `<!doctype html>
<html lang="en" data-theme="${theme}" data-theme-preference="${initialPreference}" data-initial-theme="${theme}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; font-src data:; ${framesPolicy}base-uri 'none'; form-action 'none'">
  <title>${escape(title)} · Design review</title>
  <style>${cssText(properties.join('\n'))}${documentStyles}</style>
</head>
<body>
  <header id="top" class="masthead">
    <div class="shell masthead-inner">
      <h1 title="${escape(title)} · Design review">${escape(title)} <span>Review</span></h1>
      <div class="revisions" aria-label="Compared revisions">
        ${mastheadRevisions(report, activeCommits)}
      </div>
      <div class="theme-toggle" data-theme-toggle>
        <button type="button" class="theme-trigger" popovertarget="review-theme-menu" aria-label="Theme: ${initialMeta.label}" aria-expanded="false" aria-haspopup="menu" title="Theme: ${initialMeta.label}" data-theme-trigger>${initialMeta.icon}</button>
        <div id="review-theme-menu" class="theme-menu" popover role="menu" aria-label="Preview theme" data-theme-menu>
          <button type="button" role="menuitemradio" data-theme-choice="system" aria-checked="${initialPreference === 'system'}">${icons.monitor}<span>System</span><span class="theme-check">${icons.check}</span></button>
          <button type="button" role="menuitemradio" data-theme-choice="light" aria-checked="${initialPreference === 'light'}">${icons.sun}<span>Light</span><span class="theme-check">${icons.check}</span></button>
          <button type="button" role="menuitemradio" data-theme-choice="dark" aria-checked="${initialPreference === 'dark'}">${icons.moon}<span>Dark</span><span class="theme-check">${icons.check}</span></button>
        </div>
      </div>
    </div>
  </header>
  <div class="shell layout">
    <main>
      ${!commits && failures.length ? `<section class="failures" role="alert"><h2>Some sources could not be built</h2><ul>${failures.map(failure =>
        `<li><code>${escape(failure.source)}</code> (${escape(failure.side)}) · ${escape(failure.message)}</li>`).join('')}</ul></section>` : ''}
      ${unpreviewed.length ? `<p class="preview-limit" role="status">Showing ${cards.length} of ${cards.length + unpreviewed.length} frame previews. The rest are listed by name; rerun with <code>--max-frames=0</code> to preview every frame.</p>` : ''}
      ${selection ? `${selectionMarkup}${renderCaptureExemptions(bottomExemptions)}` : commits ? `${commitsMarkup}${renderCaptureExemptions(report.captureExemptions)}` : `${sectionsMarkup}${sectionsMarkup ? '' : '<p>No changed frames.</p>'}${renderCaptureExemptions(report.captureExemptions)}`}
    </main>
  </div>
  <dialog id="frame-zoom" aria-labelledby="zoom-title">
    <header class="zoom-header">
      <div id="zoom-title"></div>
      <div class="zoom-actions" aria-label="Zoom controls">
        <button type="button" data-zoom="out" aria-label="Zoom out">−</button>
        <output id="zoom-scale"></output>
        <button type="button" data-zoom="in" aria-label="Zoom in">+</button>
        <button type="button" data-zoom="fit">Fit</button>
        <button type="button" data-zoom="actual">100%</button>
        <button type="button" data-zoom="close" aria-label="Close enlarged frame">${icons.close}</button>
      </div>
    </header>
    <div class="zoom-modes" role="group" aria-label="Frame comparison" id="zoom-modes"></div>
    <div class="zoom-panes" id="zoom-panes"></div>
  </dialog>
  <script id="review-data" type="application/json">${metadata}</script>
  <script id="review-styles" type="application/json">${stylesPayload}</script>
  ${templates.join('\n')}
  ${cards.filter(card => card.difference).map(card => `<template id="difference-${card.index}"><img src="${escape(card.difference)}" alt="Changed pixels in ${escape(label(card))}"></template>`).join('\n')}
  <script>${script}</script>
</body>
</html>`;
}

function namesHtml(items) {
  return `<ul class="names">${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
}

function cardHtml(card, role, theme, headingTag = 'h3') {
  const id = `review-${card.index}`;
  const single = card.status === 'added' || card.status === 'selected';
  const panes = single ? ['after'] : ['before', 'after', ...(card.difference ? ['difference'] : [])];
  const enlargeLabel = escape(`Enlarge ${card.origin.frame}`);
  const noteParts = [
    card.exemptReason ? `<p><strong class="note-tag">Capture exemption</strong> ${escape(card.exemptReason)}</p>` : '',
    card.note ? `<p>${escape(card.note)}</p>` : '',
  ].filter(Boolean);
  return `<article class="frame-card" id="${id}" data-card="${card.index}" data-status="${card.status}"
    data-source="${escape(card.source)}" data-frame="${escape(card.frame)}" ${role ? `data-role="${role.toLowerCase()}"` : ''} aria-labelledby="${id}-title">
    <header class="card-head">
      <${headingTag} id="${id}-title">${originHtml(card.origin)}</${headingTag}>
      <div class="card-meta">${role ? `<span class="role-label">${role}</span>` : ''}
        ${card.kind === 'specimen' ? '<span class="role-label">Specimen</span>' : card.kind === 'host' ? '<span class="role-label">Host</span>' : ''}
        ${card.proposed ? `<span class="role-label">Proposed · ${escape(card.proposed)}</span>` : ''}
        ${card.exemptReason ? '<span class="role-label role-exempt">Exempt</span>' : ''}
        ${card.expressive ? `<span class="role-label">Signature moment · ${escape(card.expressive)}</span>` : ''}
        <button type="button" class="enlarge" data-enlarge="${single ? 'after' : 'compare'}" aria-label="${enlargeLabel}" title="${enlargeLabel}">${icons.expand}</button>
      </div>
    </header>
    <div class="panes" style="--panes:${panes.length}">
      ${panes.map(side => `<figure data-side="${side}">${single ? '' : `<figcaption>
        <span>${side[0].toUpperCase() + side.slice(1)}</span>
        ${side === 'before' && card.previousOrigin ? `<small>${escape(card.previousOrigin.title)} · ${escape(card.previousOrigin.frame)}</small>` : ''}
        ${side === 'difference' ? `<span class="diff-meta">${card.differentPixels ? `<small>${card.differentPixels.toLocaleString('en-US')} px changed</small>` : ''}<small class="diff-theme-note" data-diff-theme-note hidden>${theme === 'dark' ? 'Dark' : 'Light'} diff</small></span>` : ''}
      </figcaption>`}<div class="stage">${card[side] ? `<button type="button" class="pane-trigger" data-enlarge="${side}" aria-label="Enlarge ${side} · ${escape(card.origin.frame)}" title="Enlarge ${side}">${icons.expand}</button>` : '<span class="absent">Absent at base</span>'}</div></figure>`).join('')}
    </div>
    ${noteParts.length ? `<div class="card-note">${noteParts.join('')}</div>` : ''}
  </article>`;
}

function inheritedHtml(group, index, byKey, theme, headingTag = 'h3') {
  const representative = byKey.get(key(group.representative));
  const cards = group.frames.map(frame => byKey.get(key(frame))).filter(Boolean);
  const omitted = group.frames.length - cards.length;
  const causes = group.causes.length
    ? `<span class="cause-list" data-causes>${group.causes.map(cause => `<code>${escape(cause)}</code>`).join('')}</span><button type="button" class="cause-more" data-causes-more hidden aria-expanded="false"></button>`
    : 'Shared dependencies';
  return `<section class="inherited-group" data-group="${index}" aria-labelledby="group-${index}">
    <header class="group-head"><${headingTag} id="group-${index}">${causes}</${headingTag}><span>${countLabel(group.frames.length)}${omitted ? ` · ${omitted} omitted` : ''}</span></header>
    ${cards.length ? `<div class="group-body">${cards.map(card => cardHtml(card, card === representative ? 'Representative' : null, theme, headingTag)).join('')}</div>` : ''}
  </section>`;
}

function mountPreviews(restore) {
  const { cards: data, attributes } = JSON.parse(document.getElementById('review-data').textContent);
  const { chunks: styleChunks, specs: styleSpecs } = JSON.parse(document.getElementById('review-styles').textContent);
  const cards = [...document.querySelectorAll('[data-card]')];
  const cssCache = new Map();
  const sheetCache = new Map();
  const frameReady = new WeakMap();
  const pending = new Set();
  const zoom = document.getElementById('frame-zoom');
  const modes = document.getElementById('zoom-modes');
  const zoomPanes = document.getElementById('zoom-panes');
  const zoomTitle = document.getElementById('zoom-title');
  const zoomScale = document.getElementById('zoom-scale');
  const zoomNames = { compare: 'Compare', before: 'Before', after: 'After', difference: 'Difference' };
  const initialTheme = document.documentElement.dataset.initialTheme || document.documentElement.dataset.theme;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let themePreference = ['system', 'light', 'dark'].includes(document.documentElement.dataset.themePreference)
    ? document.documentElement.dataset.themePreference : 'system';
  const resolveTheme = preference => preference === 'system' ? (media.matches ? 'dark' : 'light') : preference;
  let activeTheme = resolveTheme(themePreference);
  document.documentElement.dataset.theme = activeTheme;
  document.documentElement.style.colorScheme = activeTheme;
  let activeZoom;
  const expandStyle = list => {
    let out = '';
    for (const item of list) {
      if (typeof item === 'number') out += styleChunks[item];
      else if (typeof item[0] === 'number') {
        for (let i = 0; i < item[1]; i++) out += styleChunks[item[0] + i];
      } else {
        out += item[0] + '{' + expandStyle(item[1]) + '}';
      }
    }
    return out;
  };
  const styleText = index => {
    if (!cssCache.has(index)) cssCache.set(index, expandStyle(styleSpecs[index]));
    return cssCache.get(index);
  };
  const escapeStyle = value => value.replace(/<\/style/gi, '<\\/style');
  const getSheet = (index, base = false) => {
    const cacheKey = base ? 'b:' + index : 'e:' + index;
    if (!sheetCache.has(cacheKey)) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync((base ? 'review-document,review-body{display:block}review-document{min-height:100%}' : '') + styleText(index));
      sheetCache.set(cacheKey, sheet);
    }
    return sheetCache.get(cacheKey);
  };
  function framedSpecimen(host, preview, body) {
    // Why: Chromium scopes @font-face to the document rather than Shadow DOM, so isolate conflicting revisions in iframes.
    for (const link of body.content.querySelectorAll('link[data-review-style]')) {
      const style = document.createElement('style');
      style.textContent = escapeStyle(styleText(Number(link.dataset.reviewStyle)));
      if (link.hasAttribute('media')) style.media = link.media;
      link.replaceWith(style);
    }
    host.title = 'Frame preview';
    host.tabIndex = -1;
    host.setAttribute('sandbox', 'allow-same-origin');
    host.style.border = '0';
    host.style.pointerEvents = 'none';
    frameReady.set(host, new Promise(resolve => host.addEventListener('load', resolve, { once: true })).then(async () => {
      const doc = host.contentDocument;
      if (doc) {
        doc.documentElement.dataset.theme = activeTheme;
        await Promise.allSettled([doc.fonts.ready, ...[...doc.images].map(image => image.decode())]);
      }
    }));
    const policy = "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-src 'none'; base-uri 'none'; form-action 'none'";
    host.srcdoc = `<!doctype html><html data-theme="${activeTheme}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${escapeStyle(styleText(preview.style))}</style></head><body>${body.innerHTML}</body></html>`;
  }
  function specimen(preview) {
    const host = document.createElement(preview.framed ? 'iframe' : 'div');
    host.className = 'specimen';
    const width = Math.ceil(preview.width), height = Math.ceil(preview.height);
    host.style.width = width + 'px';
    host.style.height = height + 'px';
    const body = document.getElementById('frame-' + preview.template);
    if (preview.framed) {
      const clone = body.cloneNode(true);
      restore(clone.content, attributes);
      framedSpecimen(host, preview, clone);
      return host;
    }
    for (const [unit, value] of Object.entries({ vw: width, vh: height, vmin: Math.min(width, height), vmax: Math.max(width, height) })) {
      host.style.setProperty('--review-' + unit, value / 100 + 'px');
    }
    const root = host.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [getSheet(preview.style, true), ...(preview.extraStyles ?? []).map(i => getSheet(i))];
    const fragment = restore(body.content.cloneNode(true), attributes);
    const reviewDoc = fragment.querySelector('review-document');
    if (reviewDoc) reviewDoc.dataset.theme = activeTheme;
    root.append(fragment);
    return host;
  }

  function makePlane(index, side) {
    const plane = document.createElement('div');
    plane.className = 'plane';
    if (side === 'difference') plane.append(document.getElementById('difference-' + index).content.cloneNode(true));
    else plane.append(specimen(data[index][side]));
    return plane;
  }

  function sizesFor(preview, side) {
    const pair = side === 'difference' || side === 'compare';
    const frames = pair ? [preview.before, preview.after].filter(Boolean) : [preview[side]];
    return { width: Math.ceil(Math.max(...frames.map(frame => frame.width))), height: Math.ceil(Math.max(...frames.map(frame => frame.height))) };
  }

  function fit(card) {
    const { before, after } = data[Number(card.dataset.card)];
    const stages = [...card.querySelectorAll('.stage')];
    const width = Math.ceil(Math.max(before?.width ?? 0, after?.width ?? 0));
    const height = Math.ceil(Math.max(before?.height ?? 0, after?.height ?? 0));
    const available = Math.min(...stages.map(stage => stage.clientWidth)) - 28;
    if (!width || !height || available <= 0) return;
    const scale = Math.min(1, available / width, 360 / height);
    card.style.setProperty('--preview-scale', scale);
    card.style.setProperty('--plane-width', Math.ceil(width * scale) + 'px');
    card.style.setProperty('--plane-height', Math.ceil(height * scale) + 'px');
  }

  function mount(card) {
    if (card.dataset.mounted) return;
    card.dataset.mounted = 'true';
    const index = Number(card.dataset.card), preview = data[index];
    const decodes = [];
    for (const pane of card.querySelectorAll('[data-side]')) {
      const side = pane.dataset.side;
      if (!preview[side]) continue;
      const plane = makePlane(index, side);
      if (frameReady.has(plane.firstElementChild)) decodes.push(frameReady.get(plane.firstElementChild));
      const images = plane.firstElementChild.shadowRoot?.querySelectorAll('img') ?? plane.querySelectorAll('img');
      decodes.push(...[...images].map(image => image.decode()));
      pane.querySelector('.stage').prepend(plane);
    }
    fit(card);
    Promise.allSettled([document.fonts.ready, ...decodes]).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => { card.dataset.ready = 'true'; }));
    });
  }

  let queued = false;
  const near = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) pending.add(entry.target);
      else pending.delete(entry.target);
    }
    if (!queued && pending.size) {
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        for (const card of pending) {
          mount(card);
          if (card.dataset.mounted) near.unobserve(card);
        }
        pending.clear();
      });
    }
  }, { rootMargin: '280px 0px' });
  const sizes = new ResizeObserver(entries => { for (const entry of entries) fit(entry.target); });
  for (const card of cards) { fit(card); sizes.observe(card); near.observe(card); }

  const groupHeads = [...document.querySelectorAll('.group-head')];
  function fitCauses(head) {
    const heading = head.querySelector('h3,h4');
    const list = heading?.querySelector('[data-causes]');
    const more = heading?.querySelector('[data-causes-more]');
    if (!list || !more) return;
    const items = [...list.children];
    if (head.dataset.expanded === 'true') {
      for (const item of items) item.hidden = false;
      more.hidden = false;
      more.textContent = 'Less';
      more.title = 'Collapse changed inputs to one line';
      more.setAttribute('aria-label', 'Show fewer changed inputs');
      more.setAttribute('aria-expanded', 'true');
      return;
    }
    for (const item of items) item.hidden = false;
    more.hidden = true;
    more.setAttribute('aria-expanded', 'false');
    if (items.length <= 1) return;
    const gap = parseFloat(getComputedStyle(list).columnGap) || 10;
    const widths = items.map(item => Math.ceil(item.scrollWidth));
    const total = widths.reduce((sum, w) => sum + w, 0) + gap * (items.length - 1);
    if (total <= heading.clientWidth) return;
    more.hidden = false;
    more.textContent = '+' + (items.length - 1);
    const headingGap = parseFloat(getComputedStyle(heading).columnGap) || 8;
    const limit = heading.clientWidth - more.offsetWidth - headingGap;
    let used = 0, shown = 0;
    for (let i = 0; i < items.length; i++) {
      const next = used + (shown ? gap : 0) + widths[i];
      if (shown === 0 || next <= limit) {
        used = next;
        shown++;
      } else {
        items[i].hidden = true;
      }
    }
    const hidden = items.length - shown;
    if (hidden <= 0) {
      more.hidden = true;
    } else {
      more.textContent = '+' + hidden;
      more.title = items.slice(shown).map(item => item.textContent).join('\n');
      more.setAttribute('aria-label', `${hidden} more changed ${hidden === 1 ? 'input' : 'inputs'}`);
    }
  }
  const groupSizes = new ResizeObserver(entries => { for (const entry of entries) fitCauses(entry.target); });
  for (const head of groupHeads) {
    fitCauses(head);
    groupSizes.observe(head);
    head.querySelector('[data-causes-more]')?.addEventListener('click', () => {
      head.dataset.expanded = head.dataset.expanded === 'true' ? 'false' : 'true';
      fitCauses(head);
    });
  }

  function fitZoom() {
    if (!zoom.open || !activeZoom) return;
    const preview = data[activeZoom.index];
    const { width, height } = sizesFor(preview, activeZoom.mode);
    const stages = [...zoomPanes.querySelectorAll('.zoom-stage')];
    const fit = Math.max(.02, Math.min(2, ...stages.flatMap(stage => [(stage.clientWidth - 18) / width, (stage.clientHeight - 18) / height])));
    const scale = activeZoom.scale ?? fit;
    activeZoom.shown = scale;
    zoomScale.value = Math.round(scale * 100) + '%';
    zoomPanes.style.setProperty('--preview-scale', scale);
    zoomPanes.style.setProperty('--plane-width', Math.ceil(width * scale) + 'px');
    zoomPanes.style.setProperty('--plane-height', Math.ceil(height * scale) + 'px');
  }

  function showMode(mode) {
    activeZoom.mode = mode;
    activeZoom.scale = null;
    for (const button of modes.children) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    const sides = mode === 'compare' ? activeZoom.sides : [mode];
    zoomPanes.style.setProperty('--zoom-panes', sides.length);
    zoomPanes.replaceChildren(...sides.map(side => {
      const pane = document.createElement('figure');
      pane.dataset.side = side;
      const caption = document.createElement('figcaption');
      const title = document.createElement('span');
      title.textContent = zoomNames[side];
      caption.append(title);
      if (side === 'difference') {
        const note = document.createElement('small');
        note.className = 'diff-theme-note';
        note.dataset.diffThemeNote = '';
        note.textContent = (initialTheme === 'dark' ? 'Dark' : 'Light') + ' diff';
        note.hidden = activeTheme === initialTheme;
        caption.append(note);
      }
      const stage = document.createElement('div'), surface = document.createElement('div');
      stage.className = 'zoom-stage';
      surface.className = 'zoom-surface';
      stage.setAttribute('tabindex', '0');
      stage.setAttribute('aria-label', zoomNames[side] + ' preview');
      surface.append(makePlane(activeZoom.index, side));
      stage.append(surface);
      pane.append(caption, stage);
      return pane;
    }));
    fitZoom();
  }

  function openZoom(card, control) {
    const index = Number(card.dataset.card);
    const sides = ['before', 'after', 'difference'].filter(side => data[index][side]);
    const allowed = sides.length > 1 ? ['compare', ...sides] : sides;
    activeZoom = { index, sides, control };
    zoomTitle.replaceChildren(card.querySelector('.origin').cloneNode(true));
    modes.replaceChildren(...allowed.map(mode => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.mode = mode;
      button.textContent = zoomNames[mode];
      button.addEventListener('click', () => showMode(mode));
      return button;
    }));
    modes.hidden = allowed.length === 1;
    if (!zoom.open) zoom.showModal();
    showMode(allowed.includes(control.dataset.enlarge) ? control.dataset.enlarge : allowed[0]);
    zoom.querySelector('[data-zoom="close"]').focus();
    document.documentElement.classList.add('zoom-open');
  }

  window.addEventListener('keydown', event => {
    if (!zoom.open || !activeZoom || cards.length < 2) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const position = cards.findIndex(item => Number(item.dataset.card) === activeZoom.index);
    if (position < 0) return;
    event.preventDefault();
    const nextCard = cards[(position + (event.key === 'ArrowRight' ? 1 : -1) + cards.length) % cards.length];
    openZoom(nextCard, activeZoom.control);
  });

  for (const card of cards) card.addEventListener('click', event => {
    const control = event.target.closest('[data-enlarge]');
    if (control) openZoom(card, control);
  });
  zoom.querySelector('.zoom-actions').addEventListener('click', event => {
    const control = event.target.closest('[data-zoom]');
    if (!control || !activeZoom) return;
    const { zoom: action } = control.dataset;
    if (action === 'close') { zoom.close(); return; }
    if (action === 'fit') activeZoom.scale = null;
    if (action === 'actual') activeZoom.scale = 1;
    if (action === 'in') activeZoom.scale = Math.min(4, activeZoom.shown * 1.25);
    if (action === 'out') activeZoom.scale = Math.max(.02, activeZoom.shown / 1.25);
    fitZoom();
  });
  zoom.addEventListener('close', () => {
    document.documentElement.classList.remove('zoom-open');
    zoomPanes.replaceChildren();
    activeZoom?.control.focus();
    activeZoom = null;
  });
  const zoomSizes = new ResizeObserver(fitZoom);
  zoomSizes.observe(zoomPanes);
  const themeTrigger = document.querySelector('[data-theme-trigger]');
  const themeMenu = document.querySelector('[data-theme-menu]');
  const themeLabels = { system: 'System', light: 'Light', dark: 'Dark' };
  function applyTheme(nextPreference) {
    if (!['system', 'light', 'dark'].includes(nextPreference)) return;
    themePreference = nextPreference;
    activeTheme = resolveTheme(themePreference);
    document.documentElement.dataset.themePreference = themePreference;
    document.documentElement.dataset.theme = activeTheme;
    document.documentElement.style.colorScheme = activeTheme;
    const labelText = 'Theme: ' + themeLabels[themePreference];
    if (themeTrigger) {
      themeTrigger.setAttribute('aria-label', labelText);
      themeTrigger.title = labelText;
    }
    for (const button of document.querySelectorAll('[data-theme-choice]')) {
      const selected = button.dataset.themeChoice === themePreference;
      button.setAttribute('aria-checked', String(selected));
      if (selected && themeTrigger) {
        const iconNode = button.querySelector('svg');
        if (iconNode) themeTrigger.replaceChildren(iconNode.cloneNode(true));
      }
    }
    for (const host of document.querySelectorAll('.specimen')) {
      if (host.shadowRoot) {
        const doc = host.shadowRoot.querySelector('review-document');
        if (doc) doc.dataset.theme = activeTheme;
      } else if (host.tagName === 'IFRAME' && host.contentDocument?.documentElement) {
        host.contentDocument.documentElement.dataset.theme = activeTheme;
      }
    }
    const switched = activeTheme !== initialTheme;
    for (const note of document.querySelectorAll('[data-diff-theme-note]')) note.hidden = !switched;
  }
  applyTheme(themePreference);
  media.addEventListener('change', () => { if (themePreference === 'system') applyTheme('system'); });
  if (themeMenu && themeTrigger) {
    const choices = [...themeMenu.querySelectorAll('[data-theme-choice]')];
    const placeMenu = () => {
      const rect = themeTrigger.getBoundingClientRect();
      themeMenu.style.top = Math.round(rect.bottom + 6) + 'px';
      themeMenu.style.left = Math.max(8, Math.round(rect.right - themeMenu.offsetWidth)) + 'px';
    };
    themeMenu.addEventListener('toggle', event => {
      themeTrigger.setAttribute('aria-expanded', String(event.newState === 'open'));
      if (event.newState === 'open') placeMenu();
    });
    window.addEventListener('resize', () => { if (themeMenu.matches(':popover-open')) placeMenu(); });
    themeMenu.addEventListener('click', event => {
      const button = event.target.closest('[data-theme-choice]');
      if (!button) return;
      applyTheme(button.dataset.themeChoice);
      themeMenu.hidePopover();
      themeTrigger.focus({ preventScroll: true });
    });
    themeMenu.addEventListener('keydown', event => {
      const index = choices.indexOf(document.activeElement);
      const next = event.key === 'ArrowDown' ? choices[index < 0 ? 0 : (index + 1) % choices.length]
        : event.key === 'ArrowUp' ? choices[index <= 0 ? choices.length - 1 : index - 1]
        : event.key === 'Home' ? choices[0]
        : event.key === 'End' ? choices.at(-1)
        : null;
      if (!next) return;
      event.preventDefault();
      next.focus();
    });
    themeTrigger.addEventListener('keydown', event => {
      if (!themeMenu.matches(':popover-open')) return;
      if (event.key === 'ArrowDown' || event.key === 'Home') { event.preventDefault(); choices[0]?.focus(); }
      else if (event.key === 'ArrowUp' || event.key === 'End') { event.preventDefault(); choices.at(-1)?.focus(); }
    });
  }
}

const documentStyles = `
  :root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color-scheme:light;
    --page:#f4f5f7;--top:#fff;--panel:#fff;--group:#eef0f3;--well:#edf0f4;--line:#d8dde5;--ink:#171d27;--muted:#596679;
    --accent:#284b9e;--nav-tint:#e7edf9;--positive:#266844;--warning:#a16207;--danger:#c2453b;}
  :root[data-theme="dark"]{color-scheme:dark;--page:#11141a;--top:#181c24;--panel:#1b2029;--group:#151a22;--well:#101319;
    --line:#313a49;--ink:#eff3f9;--muted:#a5b0c2;--accent:#afc4ff;--nav-tint:#232e47;--positive:#8ed2ab;--warning:#f2cc60;--danger:#f08b80;}
  *,*::before,*::after{box-sizing:border-box}
  body{margin:0;background:var(--page);color:var(--ink);font-size:14px;line-height:1.5}
  h1,h2,h3,h4,p,ul,figure{margin:0} a{color:inherit;text-decoration:none}
  code,#zoom-scale{font:12px/1.5 ui-monospace,"SF Mono",Menlo,monospace}
  :focus-visible{outline:2px solid var(--accent);outline-offset:3px}
  .shell{max-width:1680px;margin-inline:auto;padding-inline:clamp(16px,2.6vw,42px)}
  .masthead{background:var(--top);border-bottom:1px solid var(--line)}
  .masthead-inner{min-height:55px;padding-block:8px;display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:14px}
  h1{min-width:0;font-size:17px;letter-spacing:-.025em;line-height:1.3;font-weight:670;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  h1 span{font-size:13px;font-weight:500;letter-spacing:0;color:var(--muted);margin-left:7px}
  .revisions{display:flex;align-items:center;gap:9px;color:var(--muted);font-size:12px;white-space:nowrap}
  .revisions code{color:var(--muted)}
  .revision-arrow{color:var(--accent)}
  .theme-toggle{display:inline-flex;align-items:center;border-left:1px solid var(--line);padding-left:14px}
  .theme-trigger{display:grid;place-items:center;width:28px;height:28px;padding:0;
    border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--ink);cursor:pointer}
  .theme-trigger:hover,.theme-trigger[aria-expanded="true"]{background:var(--nav-tint);color:var(--accent)}
  .theme-menu{position:fixed;margin:0;padding:4px;width:148px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink);box-shadow:0 8px 24px rgb(0 0 0 / 18%)}
  .theme-menu button{display:flex;align-items:center;gap:8px;width:100%;height:30px;padding:0 8px;border:0;border-radius:6px;background:transparent;color:var(--ink);cursor:pointer;font-size:12px;text-align:left}
  .theme-menu button:hover{background:var(--group)}
  .theme-menu button svg{flex:none;color:var(--muted)}
  .theme-menu button .theme-check{margin-left:auto;display:inline-flex;opacity:0}
  .theme-menu button .theme-check svg{color:var(--accent)}
  .theme-menu button[aria-checked="true"] .theme-check{opacity:1}
  .diff-meta{display:inline-flex;align-items:baseline;gap:6px}
  .diff-theme-note{color:var(--warning)}
  .diff-theme-note[hidden]{display:none}
  .layout{padding-block:21px 72px}
  main{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:42px}
  [data-section],.commit-group,.frame-card{scroll-margin-top:24px}
  .commit-index ul{list-style:none;padding:8px 12px;display:grid;gap:4px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}
  .commit-index a{display:flex;align-items:baseline;gap:10px;padding:4px 6px;border-radius:6px;min-width:0}
  .commit-index a:hover{background:var(--group)}
  .commit-index code{color:var(--accent);flex:none}
  .commit-index-subject{flex:1;min-width:0;font-weight:560;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .commit-index-meta{flex:none;font-size:12px;color:var(--muted);white-space:nowrap}
  .commit-group{display:grid;grid-template-columns:minmax(0,1fr);gap:24px;min-width:0}
  .commit-head{display:grid;gap:5px;padding:12px 16px;border:1px solid var(--line);border-radius:11px;background:var(--panel)}
  .commit-title-row{display:flex;align-items:baseline;gap:10px;min-width:0}
  .commit-sha{flex:none;color:var(--accent);background:var(--nav-tint);border-radius:5px;padding:1px 7px}
  .commit-title-row h2{flex:1;min-width:0;font-size:18px;letter-spacing:-.02em;font-weight:650;overflow-wrap:anywhere}
  .commit-counts{flex:none;font-size:12px;color:var(--muted);white-space:nowrap}
  .commit-meta{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted)}
  .commit-range{display:inline-flex;align-items:baseline;gap:5px;margin-left:auto}
  .commit-sections{display:grid;grid-template-columns:minmax(0,1fr);gap:28px;min-width:0}
  .commit-author{margin-left:auto;font-size:12px;color:var(--muted)}
  .section-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:13px;padding-bottom:10px;border-bottom:1px solid var(--line)}
  .section-head h2{font-size:22px;letter-spacing:-.025em;font-weight:650}
  .section-head h3{font-size:16px;letter-spacing:-.015em;font-weight:640}
  [data-section="added"] .section-head :is(h2,h3){color:var(--positive)}
  [data-section="selected"] .section-head :is(h2,h3){color:var(--accent)}
  [data-section="direct"] .section-head :is(h2,h3),[data-section="inherited"] .section-head :is(h2,h3){color:var(--warning)}
  [data-section="removed"] .section-head :is(h2,h3){color:var(--danger)}
  .section-head>span,.group-head>span{color:var(--muted);font-size:12px;white-space:nowrap}
  .section-body{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0}
  [data-section="inherited"] .section-body{gap:22px}
  [data-section="added"] .section-body,[data-section="selected"] .section-body{grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch}
  [data-section="added"] .frame-card,[data-section="added"] .panes figure,[data-section="selected"] .frame-card,[data-section="selected"] .panes figure{display:flex;flex-direction:column}
  [data-section="added"] .panes,[data-section="selected"] .panes{flex:1;align-items:stretch}
  [data-section="added"] .stage,[data-section="selected"] .stage{flex:1}
  .selection-summary{color:var(--ink);font-weight:560}
  .card-note{padding:8px 12px 10px;border-top:1px solid var(--line);display:grid;gap:4px;font-size:12px;color:var(--muted);overflow-wrap:anywhere}
  .card-note .note-tag{color:var(--warning);font-weight:600;margin-right:4px}
  .frame-card{border:1px solid var(--line);border-radius:11px;min-width:0;overflow:hidden;background:var(--panel);--plane-height:0px}
  .frame-card:target{border-color:var(--accent)}
  .card-head{padding:6px 12px;display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--line)}
  .card-head :is(h3,h4){flex:1;min-width:0}
  .origin{display:grid;gap:3px;min-width:0;overflow-wrap:anywhere}
  .origin strong{color:var(--ink);font-size:15px;font-weight:640;line-height:1.25}
  .origin strong svg{display:inline-block;vertical-align:-2px;margin-left:5px;color:var(--accent)}
  a.origin:hover strong{color:var(--accent)}
  .breadcrumbs{display:flex;align-items:baseline;flex-wrap:wrap;gap:1px 7px;color:var(--muted);font-size:11px;font-weight:500;line-height:1.3}
  .crumb-separator{color:var(--muted);opacity:.65}
  .card-head .origin{display:flex;align-items:baseline;gap:8px}
  .card-head .breadcrumbs,.card-head .origin strong{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .card-head .crumb-separator{margin-inline:6px}
  .card-head .origin strong{flex:none;max-width:75%}
  .card-meta{display:flex;gap:8px;align-items:center;white-space:nowrap;flex:none}
  .role-label{font-size:10px;color:var(--accent);background:var(--nav-tint);border-radius:999px;padding:1px 7px}
  .role-exempt{color:var(--warning);background:color-mix(in srgb,var(--warning) 14%,transparent)}
  button{font:inherit;color:inherit}
  .enlarge,.zoom-actions button,.zoom-modes button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:30px;padding:4px 9px;
    border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--ink);cursor:pointer;font-size:12px;white-space:nowrap}
  .enlarge{width:28px;min-height:28px;padding:0}
  .enlarge:hover,.zoom-actions button:hover,.zoom-modes button:hover,.zoom-modes button[aria-pressed="true"]{background:var(--nav-tint);color:var(--accent)}
  .panes{display:grid;grid-template-columns:repeat(var(--panes),minmax(0,1fr));gap:10px;padding:11px 12px 12px;align-items:start}
  .panes figure{min-width:0}
  figcaption{display:flex;justify-content:space-between;align-items:baseline;gap:4px 8px;flex-wrap:wrap;font-size:11px;font-weight:630;color:var(--muted);padding:0 1px 6px}
  figcaption small{font-size:10px;font-weight:400;font-variant-numeric:tabular-nums}
  .stage{position:relative;display:grid;place-items:center;min-height:max(40px,calc(16px + var(--plane-height)));overflow:hidden;border-radius:7px;background:var(--well)}
  .pane-trigger{display:block;position:absolute;inset:0;border:0;background:transparent;color:var(--ink);cursor:zoom-in}
  .pane-trigger svg{position:absolute;top:7px;right:7px;box-sizing:content-box;border:1px solid var(--line);border-radius:6px;padding:5px;background:var(--panel);opacity:0}
  .pane-trigger:hover svg,.pane-trigger:focus-visible svg{opacity:1}
  .pane-trigger:focus-visible{outline-offset:-3px}
  .plane{position:relative;width:var(--plane-width);height:var(--plane-height)}
  .plane>img{display:block;width:100%;height:100%;object-fit:contain;object-position:top left}
  .specimen{position:absolute;inset:0 auto auto 0;overflow:hidden;transform:scale(var(--preview-scale));transform-origin:top left;font:16px/normal "Times New Roman",serif;color:initial}
  .absent{color:var(--muted);font-size:12px}
  .inherited-group{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;min-width:0}
  .group-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 2px;min-width:0}
  .group-head[data-expanded="true"]{align-items:flex-start}
  .group-head :is(h3,h4){display:flex;align-items:center;gap:8px;min-width:0;flex:1;font-size:13px}
  .group-head[data-expanded="true"] :is(h3,h4){align-items:flex-start;flex-wrap:wrap;gap:6px 8px}
  .cause-list{display:flex;align-items:baseline;gap:10px;min-width:0;overflow:hidden;white-space:nowrap}
  .group-head[data-expanded="true"] .cause-list{flex-wrap:wrap;white-space:normal;gap:5px 10px;overflow:visible}
  .group-head code{color:var(--muted);flex:none;white-space:nowrap}
  .cause-list code:first-child{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
  .group-head[data-expanded="true"] code{white-space:normal;overflow-wrap:anywhere;flex:none}
  .cause-more{flex:none;font:11px/1.4 ui-monospace,"SF Mono",Menlo,monospace;padding:1px 7px;border:0;border-radius:999px;background:var(--group);color:var(--muted);cursor:pointer;white-space:nowrap}
  .cause-more[hidden]{display:none}
  .cause-more:hover{background:var(--nav-tint);color:var(--accent)}
  .group-body{padding:0;min-width:0}
  .names{list-style:none;padding:10px 13px;display:grid;gap:9px;border:1px solid var(--line);border-radius:9px;background:var(--panel)}
  .names li{display:flex;gap:9px;flex-wrap:wrap;overflow-wrap:anywhere}
  .failures{padding:14px 17px;border:1px solid var(--warning);border-radius:9px}
  .failures :is(h2,h3){font-size:16px;color:var(--warning)}
  .zoom-open{overflow:hidden}
  #frame-zoom{padding:0;color:var(--ink);background:var(--top);border:1px solid var(--line);border-radius:12px;width:min(1640px,calc(100% - 34px));
    height:calc(100% - 34px);max-width:none;max-height:none;overflow:hidden}
  #frame-zoom[open]{display:flex;flex-direction:column}
  #frame-zoom::backdrop{background:rgb(5 8 13 / 78%)}
  .zoom-header{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 15px;border-bottom:1px solid var(--line)}
  #zoom-title{min-width:0}
  .zoom-actions{display:flex;align-items:center;gap:6px;flex:none}
  .zoom-actions button[data-zoom="close"]{margin-left:4px;min-width:32px}
  #zoom-scale{min-width:38px;text-align:center;color:var(--muted)}
  .zoom-modes{display:flex;gap:5px;flex-wrap:wrap;padding:9px 15px 0}
  .zoom-modes[hidden]{display:none}
  .zoom-modes button{min-height:28px}
  .zoom-panes{min-height:0;flex:1;display:grid;grid-template-columns:repeat(var(--zoom-panes,1),minmax(0,1fr));gap:10px;padding:12px 15px 15px}
  .zoom-panes figure{display:flex;flex-direction:column;min-width:0;min-height:0}
  .zoom-stage{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;background:var(--well);border-radius:7px}
  .zoom-surface{width:max(100%,calc(var(--plane-width) + 16px));min-height:max(100%,calc(var(--plane-height) + 16px));display:grid;place-items:center}
  @media(max-width:760px){.layout{padding-top:14px}.panes{gap:7px}.section-head h2{font-size:20px}.zoom-header{flex-wrap:wrap}}
  @media(max-width:540px){.panes,[data-section="added"] .section-body,[data-section="selected"] .section-body{grid-template-columns:minmax(0,1fr)}.masthead-inner{grid-template-columns:minmax(0,1fr) auto;gap:8px}
    .revisions,.commit-index-meta{display:none}.theme-toggle{border-left:0;padding-left:0}.commit-title-row{flex-wrap:wrap}.commit-range{margin-left:0}h1{font-size:15px}h1 span{font-size:11px}
    .section-head{margin-bottom:10px}.zoom-panes{grid-template-columns:1fr}.zoom-actions{flex-wrap:wrap}}
`;
