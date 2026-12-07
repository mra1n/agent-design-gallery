import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { startServer } from '../src/server.mjs';
import { startHub } from '../src/hub.mjs';
import { addRoot } from '../src/hub/registry.mjs';
import { commentFile } from '../src/comments.mjs';
import migration from '../design/scene-migration.json' with { type: 'json' };
import { startFixtureHub } from './hub-compare.mjs';
import { startReviewFixture } from './review-compare.mjs';
import { stableHub } from './stable-hub.mjs';
import { startComponentPreview } from './component-scenes.mjs';

const exec = promisify(execFile);
const root = path.resolve(import.meta.dirname, '..');
const clock = '2026-12-07T00:00:00Z';
const cases = new Map(migration.scenes.map(scene => [scene.id, scene]));

async function prepareViewer(directory) {
  await cp(path.join(root, 'fixtures/ui-project'), directory, { recursive: true });
  for (const file of ['tokens.css', 'motion-patterns.json'])
    await cp(path.join(root, 'design', file), path.join(directory, 'design', file));
  await writeFile(path.join(directory, 'adg.config.mjs'), "export default { name: '南岸监测站' };\n");
  // Git 历史仅属于临时合成项目，让最近变更界面读取真实数据。
  const git = args => exec('git', ['-C', directory, ...args], { env: { ...process.env,
    GIT_AUTHOR_DATE: '2026-12-06T23:50:00Z', GIT_COMMITTER_DATE: '2026-12-06T23:50:00Z' } });
  await git(['init', '-q', '-b', 'fixture/observations']);
  await git(['add', '.']);
  await git(['-c', 'user.name=场景夹具', '-c', 'user.email=scene@example.invalid',
    '-c', 'commit.gpgsign=false', 'commit', '-qm', 'feat: 建立观测样例']);
  const source = path.join(directory, 'design/components/signal.tsx');
  await writeFile(source, (await readFile(source, 'utf8')).replace('风速稳定', '风向稳定'));
  await git(['add', '.']);
  await git(['-c', 'user.name=场景夹具', '-c', 'user.email=scene@example.invalid',
    '-c', 'commit.gpgsign=false', 'commit', '-qm', 'feat: 更新观测信号']);
  return path.join(directory, 'design');
}

async function seedComments(directory, stateDirectory) {
  const file = await commentFile(path.dirname(directory), stateDirectory);
  const at = '2026-12-06T23:58:00Z';
  const thread = (id, number, status, x) => ({
    id, number, status, revision: null,
    anchor: { kind: 'chapter', source: null, frame: null, layer: 'modules', chapter: '观测',
      element: null, x, y: 96, frameX: null, frameY: null },
    target: { label: '观测', tag: null, text: null, owner: null, displayName: '观测' },
    messages: [{ id: id + '-message', author: { kind: 'user' }, text: '确认观测信息的阅读顺序。', at, editedAt: null },
      { id: id + '-reply', author: { kind: 'agent', name: 'Codex' }, text: '已保留信号与操作的对应关系。', at, editedAt: null }],
    createdAt: at, updatedAt: at, resolvedAt: status === 'resolved' ? at : null,
    resolvedBy: status === 'resolved' ? { kind: 'user' } : null,
  });
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ nextNumber: 3,
    threads: [thread('scene-open', 1, 'open', 180), thread('scene-resolved', 2, 'resolved', 310)] }));
}

export const uiScenes = {
  version: 1,
  scenes: migration.scenes.map(({ id, title, layer, board, viewport, sources }) =>
    ({ id, title, layer, board, sources, ...(viewport ? { viewport } : {}) })),
  legacyFrames: migration.legacyFrames.filter(entry => entry.scene).map(({ source, frame, scene }) => ({ source, frame, scene })),
  legacyChapters: migration.legacyChapters,
  async start({ signal }) {
    signal.throwIfAborted();
    const temporary = await mkdtemp(path.join(tmpdir(), 'adg-ui-scenes-'));
    const resources = new Map();
    let project, closing;
    const resource = (key, create) => {
      if (!resources.has(key)) resources.set(key, create());
      return resources.get(key);
    };
    return {
      async open(id, { signal, theme = 'light' }) {
        signal.throwIfAborted();
        const scene = cases.get(id);
        if (closing || !scene) throw new Error('未知或已关闭的 UI 场景：' + id);
        let server, url, initial;
        if (scene.family === 'component') {
          server = await resource('components', startComponentPreview);
          url = '/?id=' + encodeURIComponent(id);
          initial = '#preview[data-ready="true"]';
        } else if (scene.family === 'viewer') {
          project ??= prepareViewer(path.join(temporary, 'viewer-project'));
          const directory = await project;
          const key = (scene.comments ? id : 'viewer') + '-' + theme;
          server = await resource(key, async () => {
            const stateDirectory = path.join(temporary, key);
            if (scene.comments) await seedComments(directory, stateDirectory);
            const states = Object.fromEntries(migration.scenes.filter(row => row.family === 'viewer').map(row =>
              [row.id, { ...row.state, theme, themeChoice: theme }]));
            return startServer({ directory, stateDirectory, fixtures: { label: '南岸监测站', states, recent: [],
              assetModifiedAt: Date.parse(clock) - 600000 } });
          });
          url = scene.url ?? '/?fixture=' + encodeURIComponent(id);
          initial = scene.url ? '#app-bar:not([hidden])' : '[data-fixture-ready="' + id + '"]';
        } else if (scene.family === 'hub') {
          server = await resource('hub-' + scene.kind, async () => {
            const stateDirectory = path.join(temporary, 'hub-' + scene.kind);
            if (scene.kind === 'populated') return stableHub(await startFixtureHub(0, stateDirectory), temporary);
            if (scene.kind === 'no-projects') {
              const empty = path.join(stateDirectory, 'empty-root');
              await mkdir(empty, { recursive: true });
              await addRoot(empty, 1, stateDirectory);
            }
            return stableHub(await startHub({ port: 0, stateDirectory }), temporary);
          });
          url = scene.url;
          initial = scene.headers ? '.access-card' : url === '/' ? '#projects .hub-empty, #projects .project-row' : '#app-directory[aria-controls="project-switcher"]';
        } else {
          server = await resource('review-' + theme, async () => {
            const directory = path.join(temporary, 'review-' + theme);
            await mkdir(directory, { recursive: true });
            const close = await startReviewFixture(0, directory, { theme });
            return { url: close.url, close };
          });
          url = '/' + scene.fixture;
          initial = scene.fixture.startsWith('embed-') ? '#embed-root' : '.masthead';
        }
        signal.throwIfAborted();
        const selector = scene.ready ?? initial;
        const healthy = 'html:not([data-fixture-error]):not(:has(#error:not([hidden])))';
        // fixtureReady 标在 html 本身；其余 ready 标在页面内，不能统一当作 body 后代。
        const ready = selector.startsWith('[data-fixture-ready=') ? healthy + selector : healthy + ' :is(' + selector + ')';
        return { url: new URL(url, server.url).href, clock, ...(scene.headers ? { headers: scene.headers } : {}),
          actions: [{ waitFor: initial }, ...scene.actions], ready: { selector: ready } };
      },
      close() {
        return closing ??= (async () => {
          try {
            await project?.catch(() => {});
            const results = await Promise.allSettled([...resources.values()].map(job => job.then(value => value.close())));
            const failed = results.find(result => result.status === 'rejected');
            if (failed) throw failed.reason;
          } finally { await rm(temporary, { recursive: true, force: true }); }
        })();
      },
    };
  },
};
