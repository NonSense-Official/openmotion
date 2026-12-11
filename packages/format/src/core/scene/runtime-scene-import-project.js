import { sharedRuntimeState as runtime } from '../state/runtime-shared.js';
import {
  sceneFromImportedText,
  looksLikeExternalProject,
} from '../native/external-project-import.js';
import { parseNativeProjectText } from '../native/native-project.js';

export function initRuntimeSceneImportProject(ctx) {
  const prepareScene = (...args) => ctx.prepareScene(...args);

  function updateImportSummary(extraMessage) {
    const parts = [];
    if (ctx.presetSummary) parts.push(`preset: ${ctx.presetSummary}`);
    if (ctx.audioSummary) parts.push(`audio: ${ctx.audioSummary}`);
    if (ctx.mediaSummary) parts.push(`photo: ${ctx.mediaSummary}`);
    if (runtime.activeScene) {
      const scene = runtime.activeScene;
      parts.push(`${scene.layers.length} layer, ${(scene.totalTime / 1000).toFixed(1)}s, ${scene.width}x${scene.height}`);
    }
    if (extraMessage) parts.push(extraMessage);
    runtime.importStateEl.textContent = parts.join('\n')
      || 'choose project files (native .json or external .xml, up to 2: preset + group), audio (mp4 allowed), and your own photos';
  }

  function uploadedPresetAt(index) {
    return index >= 0 && runtime.uploadedSceneFiles[index]
      ? runtime.uploadedSceneFiles[index]
      : null;
  }

  async function assembleScene(selectedIndex, extraMessages) {
    const problems = [];
    runtime.startBusyTask('scene', 'Arrange scene…');
    try {
      await runtime.waitNextFrame();

      const uploaded = uploadedPresetAt(selectedIndex) || uploadedPresetAt(runtime.selectedSceneFileIndex);
      let scene;
      let chosenName = '';
      if (uploaded) {
        chosenName = uploaded.name;
        scene = sceneFromImportedText(uploaded.text, uploaded.name);
        if (!scene.title) scene.title = uploaded.name.replace(/\.[^.]+$/, '');
      } else {
        chosenName = runtime.loadedProjectFilename;
        scene = sceneFromImportedText(runtime.loadedProjectText, runtime.loadedProjectFilename);
      }

      let addedGroupLayers = 0;
      for (const groupFile of runtime.uploadedGroupFiles) {
        if (groupFile.name === chosenName) continue;
        try {
          const groupScene = sceneFromImportedText(groupFile.text, groupFile.name, {
            fallback: {
              title: groupFile.name,
              width: scene.width,
              height: scene.height,
              durationMs: scene.totalTime,
              framesPerSecond: scene.fps,
            },
          });
          scene.layers.push(...groupScene.layers);
          for (const media of groupScene.media) {
            if (!scene.media.some((existing) => existing.uri === media.uri)) {
              scene.media.push(media);
            }
          }
          addedGroupLayers += groupScene.layers.length;
        } catch (error) {
          problems.push(`${groupFile.name}: ${error.message}`);
        }
      }

      runtime.setPlaying(false);
      runtime.activeScene = scene;
      runtime.selectedSceneFileIndex = selectedIndex >= 0 ? selectedIndex : runtime.selectedSceneFileIndex;
      runtime.mediaChoiceByUri.clear();
      runtime.chosenAudioByLayerId.clear();
      if (runtime.uploadedFiles && runtime.uploadedFiles.length
        && typeof runtime.restoreUploadedMedia === 'function') {
        runtime.restoreUploadedMedia(runtime.uploadedFiles);
      }
      runtime.playheadTimeMs = 0;
      runtime.updatePlayheadCursor(0);
      await prepareScene();
      if (runtime.mainAudioEl && !runtime.mainAudioBlocked) runtime.seekMainAudioToPlayhead();
      if (runtime.renderEngine) runtime.renderEngine.renderAt(0);
      runtime.isDirty = true;

      ctx.presetSummary = chosenName;
      if (runtime.uploadedSceneFiles.length > 1) {
        ctx.presetSummary += ` + ${runtime.uploadedSceneFiles.length - 1} other project`;
      }
      if (addedGroupLayers) ctx.presetSummary += ` + ${addedGroupLayers} group layers`;
      updateImportSummary(problems.concat(extraMessages || []).join('\n'));
      runtime.appendLogMessage(`[IMPORT] "${scene.title}" loaded: ${scene.layers.length} layer, ${scene.media.length} media, ${scene.audio.length} audio.`);
      return true;
    } catch (error) {
      updateImportSummary(`failed to load: ${error.message}`);
      runtime.appendLogMessage(`[IMPORT] Failed: ${error.message}`);
      runtime.showBusyError(`Failed to arrange scene: ${error.message}`);
      return false;
    } finally {
      runtime.finishBusyTask('scene');
    }
  }

  async function importProjectFiles(files) {
    const list = [...files];
    if (!list.length) return;

    runtime.startBusyTask('read', 'Reading project files…');
    const sceneFiles = [];
    const groupFiles = [];
    const problems = [];
    try {
      await runtime.waitNextFrame();
      let done = 0;
      for (const file of list) {
        done += 1;
        runtime.updateBusyTask('read', 'Reading project files…', `${done}/${list.length} ${file.name}`);
        let text = '';
        try {
          text = await file.text();
        } catch (error) {
          problems.push(`${file.name}: ${error.message}`);
          continue;
        }
        const entry = { name: file.name, text };
        if (parseNativeProjectText(text) || looksLikeExternalProject(text)) {
          sceneFiles.push(entry);
        } else {
          groupFiles.push(entry);
        }
      }
    } finally {
      runtime.finishBusyTask('read');
    }

    if (!sceneFiles.length && !groupFiles.length) {
      updateImportSummary(problems.join('\n') || 'no readable project file');
      return;
    }

    runtime.uploadedSceneFiles = sceneFiles;
    runtime.uploadedGroupFiles = groupFiles;
    runtime.importPickEl.innerHTML = '';
    sceneFiles.forEach((entry, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = entry.name;
      runtime.importPickEl.appendChild(option);
    });
    runtime.importPickRowEl.style.display = sceneFiles.length > 1 ? '' : 'none';

    let bestIndex = -1;
    let bestShapeCount = -1;
    sceneFiles.forEach((entry, index) => {
      const shapeCount = (entry.text.match(/<shape |"kind":\s*"shape"/g) || []).length;
      if (shapeCount > bestShapeCount) {
        bestShapeCount = shapeCount;
        bestIndex = index;
      }
    });
    if (bestIndex >= 0) runtime.importPickEl.value = String(bestIndex);
    runtime.appendLogMessage(`[IMPORT] ${sceneFiles.length} preset + ${groupFiles.length} group project files read.`);
    await assembleScene(bestIndex, problems);
  }
  return { updateImportSummary, assembleScene, importProjectFiles };
}
