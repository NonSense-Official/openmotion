import { sharedRuntimeState as runtime } from '../state/runtime-shared.js';
import { sceneToNativeProject } from '../native/native-project.js';
import { normalizeSceneIdentifiers } from '../native/external-project-import.js';

export function initRuntimeProjectSerialize(ctx) {
  function escapeMarkup(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function colorChannelToHex(channel) {
    if (typeof channel === 'string') return channel;
    if (!channel) return '#ff000000';
    const byte = (component) =>
      Math.round(Math.max(0, Math.min(1, component == null ? 1 : component)) * 255)
        .toString(16)
        .padStart(2, '0');
    return '#' + byte(channel[3]) + byte(channel[0]) + byte(channel[1]) + byte(channel[2]);
  }

  function serializeActiveProject() {
    if (!runtime.activeScene) return null;
    normalizeSceneIdentifiers(runtime.activeScene);
    return sceneToNativeProject(runtime.activeScene, {
      uploadedFiles: ctx.uploadedFiles || [],
    });
  }

  function serializeActiveProjectText() {
    const document = serializeActiveProject();
    return document ? JSON.stringify(document, null, 2) : '';
  }

  return {
    escapeMarkup,
    colorChannelToHex,
    serializeActiveProject,
    serializeActiveProjectText,
  };
}
