import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { startHub } from '../src/hub.mjs';
import { addRoot } from '../src/hub/registry.mjs';
import { prepareAtlas } from './hub-compare.mjs';

const cases = {
  'hub.empty': { title: 'No projects', ready: '#projects .hub-empty' },
  'hub.populated': { title: 'Projects available', ready: '#projects .project-row' },
};

export const hubScenes = {
  version: 1,
  scenes: Object.entries(cases).map(([id, { title }]) => ({ id, title, board: 'Hub home' })),
  async start({ signal }) {
    signal.throwIfAborted();
    const temporary = await mkdtemp(path.join(tmpdir(), 'adg-hub-scenes-'));
    const hubs = new Map();
    let closing;
    return {
      async open(id, { signal }) {
        signal.throwIfAborted();
        if (closing || !Object.hasOwn(cases, id)) throw new Error('Cannot open ' + id + '.');
        if (!hubs.has(id)) hubs.set(id, (async () => {
          const stateDirectory = path.join(temporary, id);
          if (id === 'hub.populated') {
            const projects = path.join(stateDirectory, 'projects');
            await prepareAtlas(projects);
            await addRoot(projects, 1, stateDirectory);
          }
          signal.throwIfAborted();
          return startHub({ port: 0, stateDirectory });
        })());
        const hub = await hubs.get(id);
        signal.throwIfAborted();
        return { url: hub.url, ready: { selector: cases[id].ready } };
      },
      close() {
        return closing ??= (async () => {
          try {
            const results = await Promise.allSettled([...hubs.values()].map(job => job.then(hub => hub.close(), () => {})));
            const failed = results.find(result => result.status === 'rejected');
            if (failed) throw failed.reason;
          } finally { await rm(temporary, { recursive: true, force: true }); }
        })();
      },
    };
  },
};
