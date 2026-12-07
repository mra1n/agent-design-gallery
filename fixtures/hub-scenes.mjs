import { uiScenes } from './ui-scenes.mjs';

// 文档中的 Hub 示例保留同一套真实场景，不再单独维护接线。
export const hubScenes = {
  ...uiScenes,
  scenes: uiScenes.scenes.filter(scene => scene.id.startsWith('hub.')),
  legacyFrames: uiScenes.legacyFrames.filter(entry => entry.scene.startsWith('hub.')),
  legacyChapters: uiScenes.legacyChapters.filter(entry => uiScenes.scenes.some(scene =>
    scene.id.startsWith('hub.') && scene.layer === entry.to.layer && scene.board === entry.to.chapter)),
};
