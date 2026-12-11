import { sharedRuntimeState as runtime } from '../state/runtime-shared.js';

export function initRuntimeScenePrepare(ctx) {
  const renderGallery = (...args) => ctx.renderGallery(...args);
  const refreshSceneAudio = (...args) => ctx.refreshSceneAudio(...args);

  async function loadLibrary({ kind, heading, ids, loadOne, labelFor }) {
    if (kind !== 'fx' && !ids.length) return;
    runtime.startBusyTask(kind, heading);
    try {
      let done = 0;
      const loader = kind === 'fx'
        ? runtime.renderEngine.loadEffectLibrary
        : runtime.renderEngine.loadShapeLibrary;
      await loader.call(runtime.renderEngine, ids, async (id) => {
        const loaded = await loadOne(id);
        done += 1;
        runtime.updateBusyTask(kind, heading, `${done}/${ids.length} ${labelFor(id)}`);
        return loaded;
      });
    } finally {
      runtime.finishBusyTask(kind);
    }
  }

  async function prepareScene() {
    const scene = runtime.activeScene;
    runtime.collectSceneMediaEntries();
    await runtime.preloadSceneMedia();
    runtime.groupStack = [];
    runtime.expandedGroupKeys.clear();
    runtime.appendLogMessage(`[SCENE] "${scene.title}" ${scene.width}x${scene.height} ${(scene.totalTime / 1000).toFixed(2)}s @ ${scene.fps}fps`);
    runtime.loadBookmarksFromScene();
    runtime.appendLogMessage(`[SCENE] ${scene.layers.length} layer, ${scene.media.length} media, ${scene.audio.length} audio, ${scene.bookmarks.length} bookmark`);
    runtime.subtitleEl.textContent = `${scene.title} - ${scene.layers.length} layer - ${(scene.totalTime / 1000).toFixed(1)}s`;
    runtime.renderEngine.setScene(scene);
    runtime.renderEngine.setImages(runtime.buildImageMediaMap());

    const effectIds = [...runtime.collectEffectIds(scene, new Set())];
    runtime.appendLogMessage(`[SCENE] ${effectIds.length} unique effects used by this preset`);
    await loadLibrary({
      kind: 'fx',
      heading: 'Preparing effect shader…',
      ids: effectIds,
      loadOne: (id) => runtime.fetchEffectDefinition(id),
      labelFor: (id) => String(id).split('.').pop(),
    });

    let shapeIds = [...runtime.collectShapeIds(scene, new Set())];
    try {
      const shapeIndex = await (await fetch('./shape-index.json')).json();
      shapeIds = [...new Set([...Object.keys(shapeIndex), ...shapeIds])];
    } catch {}
    await loadLibrary({
      kind: 'shape',
      heading: 'Preparing built-in shapes…',
      ids: shapeIds,
      loadOne: (id) => runtime.fetchShapeDefinition(id),
      labelFor: (id) => id,
    });

    runtime.renderMediaSlots();
    runtime.renderAudioTrackRows();
    renderGallery();
    if (runtime.isSimpleMode) {
      runtime.setLandingVisible(false);
      runtime.selectedTextIndex = -1;
      runtime.renderTextSlots();
      const titleEl = document.getElementById('sTitle');
      if (titleEl) titleEl.textContent = scene.title || 'Preset';
    }

    runtime.selectedLayerKey = null;
    runtime.refreshTimelineLayout();
    refreshSceneAudio();
    runtime.cancelVideoWait();
    runtime.skipVideoWait = false;

    const blockers = runtime.listPendingVideoElements();
    if (blockers.length) runtime.waitForVideosReady(blockers);
    runtime.seekEl.max = String(Math.round(scene.totalTime));
    if (runtime.playheadTimeMs > scene.totalTime) runtime.playheadTimeMs = 0;
    runtime.seekEl.value = String(Math.round(runtime.playheadTimeMs));
    runtime.syncRangeFill(runtime.seekEl);
    runtime.isRenderLoopIdle = false;
    runtime.fitPreviewStage();
    const frameMs = Math.min(runtime.playheadTimeMs, scene.totalTime);
    await runtime.renderEngine.prepareMedia(frameMs);
    runtime.renderEngine.renderAt(frameMs);
    runtime.fitPreviewStage();
    runtime.resolutionLabelEl.textContent = `${runtime.renderEngine.workWidth}x${runtime.renderEngine.workHeight} (canvas ${runtime.viewCanvasEl.width}x${runtime.viewCanvasEl.height})`;
    runtime.sizeScaleEl.value = 'auto';
    runtime.isDirty = true;
    runtime.updatePlayheadPosition();
    if (typeof runtime.syncExportRange === 'function') runtime.syncExportRange();
  }
  return { prepareScene };
}
