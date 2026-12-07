import { CliError } from '../cli-output.mjs';

const sceneId = /^[a-z0-9][a-z0-9._-]{0,95}$/;
const invalid = message => { throw new CliError('CONFIG_INVALID', 'sceneProvider: ' + message); };

export function normalizeSceneProvider(provider) {
  if (provider === undefined) return;
  if (provider?.version !== 1 || typeof provider.start !== 'function' || !Array.isArray(provider.scenes))
    invalid('Expected version 1, a scenes array, and a start function.');
  const ids = new Set();
  const scenes = provider.scenes.map(scene => {
    if (typeof scene?.id !== 'string' || !sceneId.test(scene.id) || ids.has(scene.id))
      invalid('Every scene needs a unique lowercase ID (letters, digits, dots, underscores or hyphens).');
    ids.add(scene.id);
    if (typeof scene.title !== 'string' || !scene.title.trim()) invalid('Set a title for ' + scene.id + '.');
    if (scene.board !== undefined && (typeof scene.board !== 'string' || !scene.board.trim()))
      invalid('Set board to a non-empty string for ' + scene.id + '.');
    const match = typeof (scene.viewport ?? '1440x900') === 'string' && /^(\d{1,4})x(\d{1,4})$/.exec(scene.viewport ?? '1440x900');
    if (!match || match.slice(1).some(value => Number(value) < 1 || Number(value) > 4096))
      invalid('Set viewport to WIDTHxHEIGHT (1–4096 pixels per side) for ' + scene.id + '.');
    return { id: scene.id, title: scene.title, board: scene.board ?? 'Implementation', width: Number(match[1]), height: Number(match[2]) };
  });
  return { scenes, start: options => provider.start(options) };
}

export const scenePath = id => 'implementation/' + id + '.scene';

export function sceneCatalog(provider) {
  const assets = [], boards = new Map();
  for (const { id, title, board, width, height } of provider?.scenes ?? []) {
    const path = scenePath(id), full = { x: 0, y: 0, width, height };
    assets.push({ path, name: title, layer: 'implementation', format: 'scene', version: '1',
      full, component: false, parts: [{ ...full, id, name: id, kind: 'screen' }] });
    if (!boards.has(board)) boards.set(board, { title: board, assets: [] });
    boards.get(board).assets.push(path);
  }
  return { assets, groups: [...boards.values()] };
}

export function sceneTarget(target) {
  const url = new URL(target?.url);
  if (!['http:', 'https:'].includes(url.protocol) || !['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname) || url.username || url.password)
    throw new Error('The scene needs a loopback HTTP(S) URL without credentials.');
  const selector = target.ready?.selector;
  if (target.ready !== undefined && (typeof selector !== 'string' || !selector.trim()))
    throw new Error('Set ready.selector to a non-empty CSS selector.');
  return { url, selector };
}
