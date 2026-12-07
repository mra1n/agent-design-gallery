import { access } from 'node:fs/promises';
import { normalizeSceneProvider } from '../src/toolkit/scene-provider.mjs';
import { uiScenes } from './ui-scenes.mjs';
import migration from '../design/scene-migration.json' with { type: 'json' };

// 采集和动作只由生产 scene CLI 执行；此处仅检查迁移数据的完整性。
const provider = normalizeSceneProvider(uiScenes);
const scenes = new Set(provider.scenes.map(scene => scene.id));
for (const layer of ['components', 'modules', 'surfaces']) {
  if (!provider.scenes.some(scene => scene.layer === layer)) throw new Error('正式场景分类为空：' + layer);
}
if (provider.scenes.some(scene => !['components', 'modules', 'surfaces'].includes(scene.layer)))
  throw new Error('当前仓库的正式场景必须明确归入组件、模块或页面。');
if (!scenes.has('hub.empty') || !scenes.has('hub.populated') || scenes.has('hub.no-roots') || scenes.has('hub.home'))
  throw new Error('Hub 初始稳定场景 ID 必须保留 hub.empty 与 hub.populated。');
const frames = new Set();
const files = new Set();
for (const entry of migration.legacyFrames) {
  const key = entry.source + '#' + entry.frame;
  if (frames.has(key) || !entry.reason?.trim()) throw new Error('迁移记录重复或缺少依据：' + key);
  if (entry.scene !== null && !scenes.has(entry.scene)) throw new Error('迁移场景不存在：' + key);
  if (entry.coveredBy?.some(id => !scenes.has(id))) throw new Error('关联场景不存在：' + key);
  frames.add(key);
  files.add(entry.source);
}
if (frames.size !== 140 || files.size !== 30) throw new Error('旧正式 UI 盘点数量变化，请复核迁移记录。');
if (provider.legacyFrames.length !== migration.legacyFrames.filter(entry => entry.scene).length)
  throw new Error('provider 的兼容映射与迁移索引不一致。');
for (const scene of migration.scenes) {
  if (!scene.sources?.length) throw new Error('场景缺少真实 source 索引：' + scene.id);
  for (const source of scene.sources) await access(source);
}
for (const file of migration.retiredFiles) {
  if (!file.reason?.trim()) throw new Error('文件缺少删除依据：' + file.path);
  try { await access(file.path); } catch (error) { if (error.code === 'ENOENT') continue; throw error; }
  throw new Error('旧镜像或旧接线仍存在：' + file.path);
}
if (process.argv.includes('--list')) console.log(JSON.stringify({ scenes: provider.scenes, legacyFrames: provider.legacyFrames }, null, 2));
else console.log('迁移索引通过：30 个旧 TSX / 140 个 Frame；' + provider.legacyFrames.length + ' 个迁移映射 / ' +
  migration.legacyFrames.filter(entry => entry.scene === null).length + ' 个撤除依据；' + scenes.size + ' 个真实场景。');
