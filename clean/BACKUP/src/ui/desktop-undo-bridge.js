import { registerRuntimeExports } from '../core/runtime-shared.js';
import { parseHexColor, createElasticEasing, SIMPLEX_PERM_TABLE, parseEasingExpression, resolveEasingFunction } from '../core/easing.js';
import { evaluateLayerGain, indexSceneHierarchy, formatRgbaString } from '../core/geometry.js';
import { WebGLRenderEngine, probeExportCapabilities } from '../effects/webgl-engine.js';
import { getActiveScene, groupStackRef, getRuntimeState } from '../core/engine-runtime.js';
import { assignInternalState, assignPublicApi } from '../core/state.js';

export function createDesktopUndoBridge(ctx) {
  const _rtLive = ctx.liveState;
  const undoStack = [], redoStack = [];

function sceneSnapshot() {
  if (!getActiveScene()) return null;
  try {
    return structuredClone(getActiveScene());
  } catch (e) {
    try {
      return JSON.parse(JSON.stringify(getActiveScene()));
    } catch (e2) {
      return null;
    }
  }
}
function pushUndo(snap) {
  if (!snap) return;
  undoStack.push(snap), undoStack.length > 60 && undoStack.shift(), redoStack.length = 0, _rtLive.mcScheduleSave();
}
function applySceneSnapshot(s) {
  if (!getActiveScene() || !s) return false;
  for (const k of Object.keys(getActiveScene())) delete getActiveScene()[k];
  for (const k of Object.keys(s)) getActiveScene()[k] = s[k];
  if (groupStackRef.value.length) {
    const map = new Map();
    _rtLive.mcWalkScenes(getActiveScene(), sc => (sc.layers || []).forEach(l => map.set(l.id, l)));
    groupStackRef.value = groupStackRef.value.map(t => {
      const l = t.layer && map.get(t.layer.id);
      return l ? {
        layer: l
      } : null;
    }).filter(Boolean);
    if (!groupStackRef.value.length) _rtLive.activeParamEntry();
  }
  try {
    _rtLive.renderEngine && _rtLive.renderEngine.setScene(getActiveScene());
  } catch {}
  try {
    _rtLive.renderEngine && _rtLive.renderEngine.setImages(_rtLive.collectImageMediaMap());
  } catch {}
  _rtLive.isDirty = true;
  try {
    _rtLive.renderTimeline(), _rtLive.updateGroupBreadcrumbs(), _rtLive.populateLayerSelector();
  } catch {}
  try {
    _rtLive.renderEngine && _rtLive.renderEngine.renderAt(_rtLive.playheadTimeMs);
  } catch {}
  _rtLive.mcScheduleSave();
  return true;
}
function findParentArray(layer) {
  if (!layer || !getActiveScene()) return null;
  if (getActiveScene().layers && getActiveScene().layers.indexOf(layer) >= 0) return getActiveScene().layers;
  let found = null;
  const walk = scene => {
    if (found || !scene || !scene.layers) return;
    if (scene.layers.indexOf(layer) >= 0) {
      found = scene.layers;
      return;
    }
    for (const l of scene.layers) if (l.scene) walk(l.scene);
  };
  return walk(getActiveScene()), found;
}
function undoScene() {
  if (!undoStack.length) return _rtLive.appendLogMessage("[UNDO] tidak ada langkah untuk dibatalkan");
  const cur = sceneSnapshot(), prev = undoStack.pop();
  cur && redoStack.push(cur), applySceneSnapshot(prev), _rtLive.appendLogMessage("[UNDO] batalkan (" + undoStack.length + " tersisa)");
}
function redoScene() {
  if (!redoStack.length) return _rtLive.appendLogMessage("[REDO] tidak ada langkah untuk diulang");
  const cur = sceneSnapshot(), next = redoStack.pop();
  cur && undoStack.push(cur), applySceneSnapshot(next), _rtLive.appendLogMessage("[REDO] ulangi (" + redoStack.length + " tersisa)");
}
window.addEventListener("keydown", a => {
  if (!(a.ctrlKey || a.metaKey)) return;
  const k = (a.key || "").toLowerCase();
  if (k !== "z" && k !== "y") return;
  const tgt = a.target, tn = tgt && tgt.tagName;
  if (["INPUT", "SELECT", "TEXTAREA"].includes(tn) || tgt && tgt.isContentEditable) return;
  a.preventDefault(), (k === "y" || a.shiftKey) ? redoScene() : undoScene();
});
_rtLive.timelineContainerEl.addEventListener("change", _rtLive.pendingSceneNode), _rtLive.pendingSceneNode(), _rtLive.activeHeightPx("proyek"), window.addEventListener("error", a => {
  !a || !a.message || (_rtLive.appendLogMessage("[ERROR] " + a.message), _rtLive.pendingScrollOffset(a.message));
}), window.addEventListener("unhandledrejection", a => {
  let secondaryNotifyFn = a && a.reason,
    secondaryCancelFn = secondaryNotifyFn && secondaryNotifyFn.message ? secondaryNotifyFn.message : String(secondaryNotifyFn);
  _rtLive.appendLogMessage("[ERROR] " + secondaryCancelFn), _rtLive.pendingScrollOffset(secondaryCancelFn);
}), assignPublicApi({
  async waitReady(a = 60000) {
    let now = Date.now();
    for (; _rtLive.activeEffectFilter;) {
      if (Date.now() - now > a) throw new Error("Timeout waiting for player idle");
      await new Promise(secondaryCanvasCtx => setTimeout(secondaryCanvasCtx, 50));
    }
    return this.getState();
  },
  getState() {
    return {
      isBusy: !!_rtLive.activeEffectFilter,
      busyLabel: _rtLive.layerSelectEl ? _rtLive.layerSelectEl.textContent : '',
      busyDetail: _rtLive.sceneStatusEl ? _rtLive.sceneStatusEl.textContent : '',
      title: getActiveScene() ? getActiveScene().title || _rtLive.loadedSceneFilename : '',
      width: getActiveScene() ? getActiveScene().width : 0,
      height: getActiveScene() ? getActiveScene().height : 0,
      durationMs: getActiveScene() ? getActiveScene().totalTime : 0,
      fps: getActiveScene() && getActiveScene().fps || 30,
      hasAudio: !!(_rtLive.audioElement && !_rtLive.playheadTimeBadgeEl),
      exporting: !!_rtLive.timelineTracksEl,
      availableProjects: this.getAvailableProjects()
    };
  },
  stopDefaultLoad() {
    if (typeof _rtLive.activeParseFn == "function" && _rtLive.activeParseFn(), _rtLive.audioElement) {
      try {
        _rtLive.audioElement.pause();
      } catch {}
      _rtLive.audioElement = null;
    }
    _rtLive.activeLayerCount("boot"), _rtLive.activeLayerCount("xml"), _rtLive.activeLayerCount("media"), _rtLive.activeLayerCount('fx'), _rtLive.activeLayerCount("video"), _rtLive.activeLayerCount("audio"), _rtLive.appendLogMessage("[MC] Default preset load cancelled for automation.");
  },
  async loadFont(a, b) {
    if (!a) throw new Error("Nama font tidak boleh kosong");
    let pendingButtonEl = '';
    if (typeof b == "string") pendingButtonEl = b;else {
      if (b instanceof File || b instanceof Blob) pendingButtonEl = URL.createObjectURL(b);else throw new Error("Sumber font tidak valid");
    }
    let replace = a.replace(/\.[^/.]+$/, ''),
      fontFace = new FontFace(replace, "url(\"" + pendingButtonEl + '\x22)');
    return await fontFace.load(), document.fonts.add(fontFace), _rtLive.renderEngine && (_rtLive.renderEngine.customFonts.set(replace, replace), _rtLive.renderEngine.customFonts.set(a, replace), _rtLive.isDirty = true), _rtLive.appendLogMessage("[FONT] Font kustom \"" + replace + "\" berhasil dimuat."), {
      success: true,
      family: replace
    };
  },
  async loadPreset(a, b = null) {
    const land = document.getElementById("mc-landing");
    if (land) land.remove();
    if (this.stopDefaultLoad(), await this.waitReady(), typeof a == "string") {
      let trim = a.trim();
      if (/\.xml$/i.test(trim) || trim.startsWith("blob:") || trim.startsWith("data:")) {
        let secondaryNotifyFn = await fetch(trim);
        if (!secondaryNotifyFn.ok) throw new Error("HTTP " + secondaryNotifyFn.status + " fetching XML");
        let secondaryCancelFn = await secondaryNotifyFn.text(),
          file = new File([secondaryCancelFn], "preset.xml", {
            type: "text/xml"
          });
        await _rtLive.activeDepthLevel([file]);
      } else trim.includes("drive.google.com") || trim.includes("/api/drive-xml") || /^[a-zA-Z0-9_-]{25,50}$/.test(trim) ? await _rtLive.pendingDirtyFlag(trim) : (_rtLive.linkInputEl && (_rtLive.linkInputEl.value = trim), await _rtLive.activePassIndex(b, trim));
    } else {
      if (a instanceof File) await _rtLive.activeDepthLevel([a]);else throw new Error("Invalid preset source: must be URL string or File object");
    }
    return await this.waitReady(), this.getState();
  },
  getAvailableProjects() {
    return !_rtLive.layerInspectorEl || _rtLive.layerInspectorEl.options.length === 0 ? [] : [..._rtLive.layerInspectorEl.options].map(a => ({
      name: a.value,
      title: a.textContent,
      selected: a.selected
    }));
  },
  async selectProject(a) {
    if (await this.waitReady(), !_rtLive.linkInputEl.value) throw new Error("Belum ada link MotionCraft yang dimuat");
    return _rtLive.layerInspectorEl.value = a, await _rtLive.activePassIndex(a), await this.waitReady(), this.getState();
  },
  getMediaSlots() {
    return getActiveScene() ? (getActiveScene().media || []).filter(a => {
      let toLowerCase = (a.type || '').toLowerCase();
      return toLowerCase.startsWith("audio") ? false : toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || !!a.uri;
    }).map((a, b) => {
      let secondaryNotifyFn = _rtLive.mediaUriMap.get(a.uri) || _rtLive.sampleImageNames && _rtLive.sampleImageNames[0] || a.uri,
        secondaryCancelFn = _rtLive.activeAudioBufferMap.get(secondaryNotifyFn) || (_rtLive.renderEngine && _rtLive.renderEngine.images ? _rtLive.renderEngine.images.get(secondaryNotifyFn) : null),
        pendingButtonEl = '';
      if (secondaryCancelFn) try {
        if (secondaryCancelFn.tagName === "IMG" && secondaryCancelFn.src) pendingButtonEl = secondaryCancelFn.src;else {
          if (secondaryCancelFn.tagName === "VIDEO") {
            let canvasEl = document.createElement("canvas");
            canvasEl.width = secondaryCancelFn.videoWidth || 160, canvasEl.height = secondaryCancelFn.videoHeight || 90;
            let ctx = canvasEl.getContext('2d');
            ctx && secondaryCancelFn.readyState >= 2 && (ctx.drawImage(secondaryCancelFn, 0, 0, canvasEl.width, canvasEl.height), pendingButtonEl = canvasEl.toDataURL("image/jpeg", 0.6));
          }
        }
      } catch {}
      let startsWith = (a.type || '').toLowerCase().startsWith("video");
      return {
        index: b,
        id: a.uri || "slot-" + b,
        name: secondaryNotifyFn,
        type: startsWith ? "video" : "image",
        previewUrl: pendingButtonEl,
        isReplaceable: true
      };
    }) : [];
  },
  async applyMedia(a, b) {
    if (await this.waitReady(), !getActiveScene()) throw new Error("No scene loaded");
    let getMediaSlots = this.getMediaSlots(),
      secondaryNotifyFn = null;
    if (typeof a == "number" ? secondaryNotifyFn = getMediaSlots[a] : secondaryNotifyFn = getMediaSlots.find(secondaryCanvasCtx => secondaryCanvasCtx.id === a || secondaryCanvasCtx.name === a), !secondaryNotifyFn) throw new Error("Slot media \"" + a + "\" tidak ditemukan");
    let secondaryCancelFn = null;
    if (b instanceof File) secondaryCancelFn = b;else {
      if (b instanceof Blob) secondaryCancelFn = new File([b], secondaryNotifyFn.name, {
        type: b.type || "image/png"
      });else {
        if (typeof b == "string") {
          if (b.startsWith("data:") || b.startsWith("blob:")) {
            let secondaryCharOffset = await (await fetch(b)).blob();
            secondaryCancelFn = new File([secondaryCharOffset], secondaryNotifyFn.name, {
              type: secondaryCharOffset.type || "image/png"
            });
          } else {
            let secondaryCharOffset = await fetch(b);
            if (!secondaryCharOffset.ok) throw new Error("HTTP " + secondaryCharOffset.status + " fetching media URL");
            let secondaryCleanupFn = await secondaryCharOffset.blob();
            secondaryCancelFn = new File([secondaryCleanupFn], secondaryNotifyFn.name, {
              type: secondaryCleanupFn.type || "image/png"
            });
          }
        }
      }
    }
    if (!secondaryCancelFn) throw new Error("Invalid media input");
    let secondaryLabelEl = {
      name: secondaryCancelFn.name,
      src: URL.createObjectURL(secondaryCancelFn)
    };
    return _rtLive.activeRateVal.set(secondaryCancelFn.name, secondaryLabelEl), _rtLive.layerTimeOffsetMs.push(secondaryLabelEl), _rtLive.sampleImageNames.includes(secondaryCancelFn.name) || _rtLive.sampleImageNames.push(secondaryCancelFn.name), _rtLive.mediaUriMap.set(secondaryNotifyFn.id, secondaryCancelFn.name), await _rtLive.runBusyIndicatorTask("media:pick", "Memuat " + secondaryCancelFn.name + '…', async () => {
      await _rtLive.activeItemIndex(secondaryCancelFn.name), _rtLive.renderEngine.setImages(_rtLive.collectImageMediaMap()), _rtLive.isDirty = true;
    }), _rtLive.updateGroupBreadcrumbs(), _rtLive.populateLayerSelector(), await this.waitReady(), {
      success: true,
      slotId: secondaryNotifyFn.id
    };
  },
  async setAudio(a) {
    if (await this.waitReady(), typeof a == "string") {
      let trim = a.trim();
      trim.includes("tiktok.com") || trim.includes("/api/tiktok") ? (_rtLive.tiktokLinkInputEl.value = trim, await _rtLive.loadTikTokMedia()) : trim.includes("drive.google.com") || trim.includes("/api/drive-media") ? (_rtLive.driveLinkInputEl.value = trim, await _rtLive.loadDriveMedia()) : _rtLive.loadPresetFromUrl(trim, trim.split('/').pop());
    } else {
      if (a instanceof File || a instanceof Blob) {
        let url = URL.createObjectURL(a),
          secondaryNotifyFn = a.name || "custom-audio.mp3";
        _rtLive.mediaSlotListEl.push({
          name: secondaryNotifyFn,
          src: url
        }), _rtLive.uploadedFileUrlMap.set(secondaryNotifyFn, url), _rtLive.loadPresetFromUrl(url, secondaryNotifyFn);
      } else throw new Error("Invalid audio input");
    }
    return await this.waitReady(), {
      success: true,
      audioSrc: _rtLive.activeCursorPos
    };
  },
  $e: [],
  onLog(a) {
    typeof a == "function" && this.$e.push(a);
  },
  getRenderProgress() {
    let summary = {
      status: _rtLive.activeAudioTracks,
      error: _rtLive.playheadLineEl || null,
      statsText: _rtLive.audioTrackListEl ? _rtLive.audioTrackListEl.textContent : ''
    };
    if (!_rtLive.timelineTracksEl) return {
      exporting: false,
      progressPct: _rtLive.activeAudioTracks === "success" ? 100 : 0,
      currentFrame: 0,
      totalFrames: 0,
      phase: _rtLive.activeAudioTracks === "idle" ? "idle" : _rtLive.activeAudioTracks,
      ...summary
    };
    let secondaryNotifyFn = Number(_rtLive.playbackRafId.max) || 1,
      secondaryCancelFn = Number(_rtLive.playbackRafId.value) || 0;
    return {
      exporting: true,
      phase: "running",
      progressPct: Math.min(100, Math.round(secondaryCancelFn / secondaryNotifyFn * 100)),
      currentFrame: secondaryCancelFn,
      totalFrames: secondaryNotifyFn,
      ...summary
    };
  },
  async checkExportSupport(a = {}) {
    let secondaryNotifyFn = a.resolution || 720,
      secondaryCancelFn = a.fps || 30,
      secondaryCharOffset = getActiveScene() && getActiveScene().height ? getActiveScene().width / getActiveScene().height : 1,
      secondaryCleanupFn = secondaryCharOffset < 1 ? Math.round(secondaryNotifyFn / secondaryCharOffset) : secondaryNotifyFn,
      round = Math.round(secondaryCleanupFn * secondaryCharOffset),
      secondarySlotIndex = a.needAudio !== void 0 ? !!a.needAudio : !!(_rtLive.missingMediaList.length > 0 || _rtLive.activeCursorPos);
    return probeExportCapabilities({
      width: round,
      height: secondaryCleanupFn,
      bitrate: a.bitrate || 6000000,
      fps: secondaryCancelFn,
      needAudio: secondarySlotIndex
    });
  },
  cancelRender() {
    return _rtLive.timelineTracksEl ? (_rtLive.timelineContentWidth = true, _rtLive.exportStatusTextEl && _rtLive.exportStatusTextEl.click(), _rtLive.appendLogMessage("[MC] Rendering video dibatalkan via API window.MC.cancelRender()"), true) : false;
  },
  async renderVideo(a = {}) {
    if (await this.waitReady(), !getActiveScene()) throw new Error("No scene loaded");
    let secondaryNotifyFn = a.resolution || 720,
      secondaryCancelFn = a.fps || 30,
      secondaryCharOffset = typeof a.quality == "number" ? Math.min(2, Math.max(0.04, a.quality)) : a.quality === "high" ? 0.12 : a.quality === "low" ? 0.04 : 0.08;
    _rtLive.exportDialogEl.value = String(secondaryNotifyFn), _rtLive.exportProgressEl.value = String(secondaryCancelFn), _rtLive.exportCancelBtn.value = String(secondaryCharOffset);
    let secondaryCleanupFn = typeof a.onProgress == "function" ? a.onProgress : null,
      primaryEntryList = _rtLive.pendingShapeDef();
    for (; _rtLive.timelineTracksEl;) {
      if (secondaryCleanupFn) try {
        secondaryCleanupFn(this.getRenderProgress());
      } catch {}
      await new Promise(secondaryCanvasCtx => setTimeout(secondaryCanvasCtx, 100));
    }
    if (await primaryEntryList, _rtLive.activeAudioTracks === "cancelled") throw new Error("Render video dibatalkan oleh pengguna/skrip");
    if (_rtLive.activeAudioTracks === "failed") throw new Error(_rtLive.playheadLineEl || "Render video gagal");
    if (_rtLive.activeAudioTracks !== "success" || !_rtLive.timelinePixelsPerSec) throw new Error("Render video gagal: status " + _rtLive.activeAudioTracks);
    let secondarySlotIndex = await (await fetch(_rtLive.timelinePixelsPerSec)).blob(),
      reader = new FileReader(),
      promise = new Promise((secondaryCanvasCtx, b) => {
        reader.onloadend = () => secondaryCanvasCtx(reader.result), reader.onerror = b;
      });
    reader.readAsDataURL(secondarySlotIndex);
    let secondaryDeltaMs = await promise,
      secondaryLabelEl = {
        success: true,
        durationSec: getActiveScene().totalTime / 1000,
        blobUrl: _rtLive.timelinePixelsPerSec,
        base64: secondaryDeltaMs,
        sizeBytes: secondarySlotIndex.size,
        type: secondarySlotIndex.type
      };
    if (secondaryCleanupFn) try {
      secondaryCleanupFn({
        exporting: false,
        progressPct: 100,
        statsText: _rtLive.audioTrackListEl ? _rtLive.audioTrackListEl.textContent : ''
      });
    } catch {}
    return secondaryLabelEl;
  }
});
assignInternalState({
  get activeScene() { return getActiveScene(); },
  get renderEngine() { return _rtLive.renderEngine; },
  get canvasWidth() { return getActiveScene() ? getActiveScene().width : (typeof _rtLive.stageCanvasEl !== 'undefined' && _rtLive.stageCanvasEl ? _rtLive.stageCanvasEl.width : 0); },
  set canvasWidth(v) {
    if (getActiveScene()) {
      const num = Math.round(v);
      getActiveScene().width = num;
      getActiveScene().exportWidth = num;
      if (typeof _rtLive.stageCanvasEl !== 'undefined' && _rtLive.stageCanvasEl) _rtLive.stageCanvasEl.width = num;
      if (typeof _rtLive.renderEngine !== 'undefined' && _rtLive.renderEngine && typeof _rtLive.renderEngine.setResolution === 'function') {
        _rtLive.renderEngine.setResolution(getActiveScene().height || 720);
      }
    }
  },
  get canvasHeight() { return getActiveScene() ? getActiveScene().height : (typeof _rtLive.stageCanvasEl !== 'undefined' && _rtLive.stageCanvasEl ? _rtLive.stageCanvasEl.height : 0); },
  set canvasHeight(v) {
    if (getActiveScene()) {
      const num = Math.round(v);
      getActiveScene().height = num;
      getActiveScene().exportHeight = num;
      if (typeof _rtLive.stageCanvasEl !== 'undefined' && _rtLive.stageCanvasEl) _rtLive.stageCanvasEl.height = num;
      if (typeof _rtLive.renderEngine !== 'undefined' && _rtLive.renderEngine && typeof _rtLive.renderEngine.setResolution === 'function') {
        _rtLive.renderEngine.setResolution(num);
      }
    }
  },
  get playheadTimeMs() { return _rtLive.playheadTimeMs; },
  set playheadTimeMs(v) {
    _rtLive.playheadTimeMs = v;
    _rtLive.isDirty = true;
    if (typeof _rtLive.updatePlayheadCursor === 'function') _rtLive.updatePlayheadCursor(_rtLive.playheadTimeMs);
    if (typeof _rtLive.activeButtonEl === 'function') _rtLive.activeButtonEl();
    if (typeof window.mcOnTimeUpdate === 'function') {
      const sc = getActiveScene();
      window.mcOnTimeUpdate(_rtLive.playheadTimeMs, sc ? sc.totalTime : 0, sc ? sc.fps || 30 : 30);
    }
  },
  get isDirty() { return _rtLive.isDirty; },
  set isDirty(v) { _rtLive.isDirty = v; },
  get mcMulti() { return _rtLive.mcMulti; },
  sceneSnapshot,
  undoScene,
  redoScene,
  pushUndo,
  applySceneSnapshot,
  parseHexColor,
  formatRgbaString,
  mcHexFrom: (...a) => _rtLive.mcHexFrom(...a),
  mcLayerCur: (...a) => _rtLive.mcLayerCur(...a),
  mcPropsRefresh: (...a) => _rtLive.mcPropsRefresh(...a),
  mcSetKeyable: (...a) => _rtLive.mcSetKeyable(...a),
  mcKfInsert: (...a) => _rtLive.mcKfInsert(...a),
  mcKfRemoveAt: (...a) => _rtLive.mcKfRemoveAt(...a),
  mcKfSetEasing: (...a) => _rtLive.mcKfSetEasing(...a),
  mcOpenCurve: (...a) => _rtLive.mcOpenCurve(...a),
  mcKeyableOf: (...a) => _rtLive.mcKeyableOf(...a),
  parseEasingExpression,
  resolveEasingFunction,
  appendLogMessage: (...a) => _rtLive.appendLogMessage(...a),
  renderTimeline: (...a) => _rtLive.renderTimeline(...a),
  refreshInspector: (...a) => _rtLive.activeToolbarEl(...a),
  findParentArray,
  mcId: (...a) => _rtLive.mcId(...a),
  mcMeta: (...a) => _rtLive.mcMeta(...a),
  mcParseLayer: (...a) => _rtLive.mcParseLayer(...a),
  mcAddLayer: (...a) => _rtLive.mcAddLayer(...a),
  mcTransformXml: (...a) => _rtLive.mcTransformXml(...a),
  mcInitMediaInContext: (...a) => _rtLive.mcInitMediaInContext(...a),
  mcScheduleSave: (...a) => _rtLive.mcScheduleSave(...a),
  selectLayer: l => _rtLive.activeSlotIndex(l),
  deselectLayer: () => _rtLive.activeSlotIndex(null),
  get isPlaying() { return _rtLive.isPlayingState; },
  togglePlay: () => _rtLive.activeColorRgba(!_rtLive.isPlayingState),
  play: () => _rtLive.activeColorRgba(true),
  pause: () => _rtLive.activeColorRgba(false),
  seek: (t) => _rtLive.seekPlayheadMs(t),
  splitLayerAt: (...a) => _rtLive.splitLayerAt(...a),
  deleteLayer: (...a) => _rtLive.deleteLayer(...a),
  duplicateLayer: (...a) => _rtLive.duplicateLayer(...a),
  mcAddMediaFile: (file) => _rtLive.mcAddMediaFile(file),
  mcAddNull: () => _rtLive.mcAddNull(),
  mcAddCamera: () => _rtLive.mcAddCamera(),
  setCameraViewEnabled: (enabled) => {
    if (_rtLive.renderEngine) {
      _rtLive.renderEngine.cameraViewEnabled = !!enabled;
      _rtLive.isDirty = true;
      if (_rtLive.renderEngine.renderAt) _rtLive.renderEngine.renderAt(_rtLive.playheadTimeMs);
    }
  },
  mcAddGroup: () => _rtLive.mcAddGroup(),
  resolveHierarchy: (sc) => indexSceneHierarchy(sc || getActiveScene()),
  setLayerParent: (layer, parentId) => {
    if (!layer) return;
    const snap = sceneSnapshot ? sceneSnapshot() : null;
    layer.parentId = parentId || '';
    if (getActiveScene()) indexSceneHierarchy(getActiveScene());
    if (snap && pushUndo) pushUndo(snap);
    _rtLive.isDirty = true;
    if (_rtLive.renderEngine && _rtLive.renderEngine.renderAt) _rtLive.renderEngine.renderAt(_rtLive.playheadTimeMs);
    if (typeof _rtLive.mcScheduleSave === "function") _rtLive.mcScheduleSave();
  },
  mcCopyLayers: (layers) => _rtLive.mcCopyLayers(layers),
  mcPasteLayers: () => _rtLive.mcPasteLayers(),
  mcCopyStyle: (layer) => _rtLive.mcCopyStyle(layer),
  mcPasteStyle: (options) => _rtLive.mcPasteStyle(options),
  mcMultiSelectAll: () => _rtLive.mcMultiSelectAll(),
  mcTrimSide: (...a) => _rtLive.mcTrimSide(...a),
  mcSetLayerSpeed: (...a) => _rtLive.mcSetLayerSpeed(...a),
  mcRetime: (...a) => _rtLive.mcRetime(...a),
  mcToggleFreezeFrame: (...a) => _rtLive.mcToggleFreezeFrame(...a),
  mcToggleReverse: (...a) => _rtLive.mcToggleReverse(...a),
  mcSetSpeedCurve: (...a) => _rtLive.mcSetSpeedCurve(...a),
  mcMuteToggle: (...a) => _rtLive.mcMuteToggle(...a),
  mcOpenTextDlg: (...a) => _rtLive.mcOpenTextDlg(...a),
  get bookmarks() { return _rtLive.bookmarkList; },
  addBookmark: (t) => { _rtLive.bookmarkList.push(t); _rtLive.syncBookmarkList(); _rtLive.isDirty = true; if (getActiveScene()) getActiveScene().bookmarks = _rtLive.bookmarkList.slice(); _rtLive.refreshBookmarkIndicators(); },
  removeBookmark: (t) => { _rtLive.bookmarkList = _rtLive.bookmarkList.filter(b => Math.abs(b - t) > 100); _rtLive.syncBookmarkList(); _rtLive.isDirty = true; if (getActiveScene()) getActiveScene().bookmarks = _rtLive.bookmarkList.slice(); _rtLive.refreshBookmarkIndicators(); },
  toggleBookmark: () => _rtLive.activeMatrixBuf(),
  jumpPrevKeyframeOrBookmark: (l) => _rtLive.jumpPrevKeyframeOrBookmark(l),
  jumpNextKeyframeOrBookmark: (l) => _rtLive.jumpNextKeyframeOrBookmark(l),
  mcMultiGroup: (mode) => _rtLive.mcMultiGroup(mode),
  mcUngroup: (l) => _rtLive.mcUngroup(l),
  mcEnterGroup: (l) => _rtLive.mcEnterGroup(l),
  mcExitGroup: () => _rtLive.mcExitGroup(),
  mcMultiToggle: (id) => _rtLive.mcMultiToggle(id),
  mcMultiClear: () => _rtLive.mcMultiClear(),
  mcMultiIds: () => _rtLive.mcMultiIds(),
  mcMultiDelete: () => _rtLive.mcMultiDelete(),
  mcMultiAlignScreen: (mode) => _rtLive.mcMultiAlignScreen(mode),
  mcMultiAlignTimeline: (mode) => _rtLive.mcMultiAlignTimeline(mode),
  mcMultiTrimLeft: () => _rtLive.mcTrimSide("l"),
  mcMultiTrimRight: () => _rtLive.mcTrimSide("r"),
  mcMultiSplit: () => _rtLive.splitLayerAt(),
  isGroup: (l) => _rtLive.isGroupContainerLayer(l),
  get groupStack() { return groupStackRef.value; },
  stepFrame: (delta) => {
    let fps = getActiveScene() ? getActiveScene().fps || 30 : 30;
    _rtLive.seekPlayheadMs(Math.max(0, Math.min(getActiveScene() ? getActiveScene().totalTime : 0, _rtLive.playheadTimeMs + (delta * 1000 / fps))));
  },
  buildTimeline: () => { try { _rtLive.pendingParamEntry(); } catch(e){} },
  fitCanvas: () => { try { _rtLive.getPos(); } catch(e){} },
  refreshScene: () => { try { _rtLive.initSceneMediaElements(); } catch(e){} },
  mcSerializeScene: () => { try { return _rtLive.mcSerializeScene(); } catch(e){ return ''; } },
  mcOpenProject: (id) => _rtLive.mcOpenProject(id),
  mcProjectXml: (cfg) => _rtLive.mcProjectXml(cfg),
  mcNewId: () => _rtLive.mcNewId(),
  mcSaveProject: () => _rtLive.mcSaveProject(),
  openEffectPicker: (layer) => _rtLive.openAddEffectModal(layer, 0, 0),
  addAudioLayer: (file, optName, optDurMs) => {
    if (!file) return;
    const snap = sceneSnapshot ? sceneSnapshot() : null;
    const audioId = "audio_" + Date.now().toString(36);
    let audioUrl = "";
    let audioName = "";
    if (typeof file === "string") {
      audioUrl = file;
      audioName = optName || file.split("/").pop().replace(/\.[^/.]+$/, "") || "Audio";
    } else if (file && file.url) {
      audioUrl = file.url;
      audioName = file.name || optName || "Audio";
    } else if (file instanceof Blob || file instanceof File) {
      audioUrl = URL.createObjectURL(file);
      audioName = file.name || optName || "Audio";
    } else {
      return;
    }
    _rtLive.uploadedFileUrlMap.set(audioName, audioUrl);
    _rtLive.uploadedFileUrlMap.set(audioUrl, audioUrl);
    _rtLive.mediaSlotListEl.push({ name: audioName, src: audioUrl });
    _rtLive.pendingBlendSpec.set(audioId, audioName);
    const tempAudio = new Audio(audioUrl);
    const commitLayer = (durMs) => {
      const newLayer = {
        id: audioId,
        tag: "audio",
        label: audioName.replace(/\.[^/.]+$/, "") || "Audio",
        src: audioUrl,
        startTime: _rtLive.playheadTimeMs || 0,
        endTime: (_rtLive.playheadTimeMs || 0) + (durMs || 5000),
        inTime: 0,
        outTime: durMs || 5000,
        speed: 1,
        gain: { value: [1], kfs: [] },
        transform: {
          location: { value: [0, 0, 0], kfs: [] },
          scale: { value: [1, 1], kfs: [] },
          rotation: { value: [0], kfs: [] },
          opacity: { value: [1], kfs: [] }
        },
        effects: []
      };
      if (getActiveScene() && getActiveScene().layers) {
        getActiveScene().layers.push(newLayer);
        if (snap && pushUndo) pushUndo(snap);
        _rtLive.isDirty = true;
        if (getActiveScene().totalTime < newLayer.endTime) {
          getActiveScene().totalTime = newLayer.endTime;
        }
        try { _rtLive.activeToolbarEl(); } catch(e){}
        try { _rtLive.showRuntimeToast({ force: true }); } catch(e){}
        if (_rtLive.renderTimeline) _rtLive.renderTimeline();
        if (_rtLive.activeSlotIndex) _rtLive.activeSlotIndex(newLayer);
        if (_rtLive.renderEngine && _rtLive.renderEngine.renderAt) _rtLive.renderEngine.renderAt(_rtLive.playheadTimeMs);
        _rtLive.decodeAudioPeaks(newLayer, audioUrl);
        _rtLive.appendLogMessage("[AUDIO] Layer audio ditambahkan: " + audioName);
      }
    };
    if (optDurMs && optDurMs > 0) {
      commitLayer(optDurMs);
    } else {
      tempAudio.addEventListener("loadedmetadata", () => {
        const durSec = tempAudio.duration && !isNaN(tempAudio.duration) ? tempAudio.duration : 5;
        commitLayer(Math.round(durSec * 1000));
      });
      tempAudio.addEventListener("error", () => {
        commitLayer(5000);
      });
    }
  },
  mcSetAudioGain: (layer, gainVal) => {
    if (!layer) return;
    const g = Math.max(0, Number(gainVal) || 0);
    if (!layer.gain) layer.gain = { value: [g], kfs: [] };
    else if (Array.isArray(layer.gain.value)) layer.gain.value[0] = g;
    else layer.gain = { value: [g], kfs: [] };
    layer.userTouched = true;
    for (let tr of _rtLive.missingMediaList) {
      if (tr.layer === layer || tr.id === layer.id) {
        if (tr.gainNode) {
          try {
            if (window.__MC_AUDIO_CTX && window.__MC_AUDIO_CTX.state === "suspended") {
              window.__MC_AUDIO_CTX.resume();
            }
            tr.gainNode.gain.value = g;
            tr.el.volume = 1;
          } catch(e) {
            tr.el.volume = Math.max(0, Math.min(1, g));
          }
        } else {
          tr.el.volume = Math.max(0, Math.min(1, g));
        }
      }
    }
    _rtLive.isDirty = true;
  },
  replaceMediaForLayer: (layer, file) => _rtLive.replaceMediaForLayer(layer, file),
  get mcProjectId() { return _rtLive.mcProjectId; },
  set mcProjectId(v) { _rtLive.mcProjectId = v; },
  startVideoExport: async (opts = {}) => {
    if (opts.resolution) {
      const el = document.getElementById("expRes");
      if (el) el.value = String(opts.resolution);
    }
    if (opts.fps) {
      const el = document.getElementById("expFps");
      if (el) el.value = String(opts.fps);
    }
    if (opts.bitrate != null) {
      const el = document.getElementById("expBitrate");
      if (el) el.value = String(opts.bitrate);
    }
    if (opts.codec) {
      const el = document.getElementById("expCodec");
      if (el) el.value = String(opts.codec);
    }
    return _rtLive.pendingShapeDef();
  },
  cancelVideoExport: () => {
    _rtLive.timelineContentWidth = true;
    const ea = document.getElementById("expCancel");
    if (ea) ea.click();
  },
  exportCurrentFrameBlob: async () => {
    if (!_rtLive.renderEngine) return null;
    _rtLive.renderEngine.renderAt(_rtLive.playheadTimeMs);
    const canvas = _rtLive.stageCanvasEl || document.getElementById("view");
    if (!canvas) return null;
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  },
  exportImageSequenceZip: async (onProg, isCanc) => {
    if (!_rtLive.renderEngine || !getActiveScene()) return null;
    const total = getActiveScene().totalTime || 0;
    const fps = _rtLive.activeRowIndex() || 30;
    const stepMs = 1000 / fps;
    const framesCount = Math.max(1, Math.round(total / stepMs));
    const entries = [];
    const origH = _rtLive.playheadTimeMs;
    const cancelFn = isCanc || (() => _rtLive.timelineContentWidth);
    try {
      _rtLive.renderEngine.setMediaMode("export");
      for (let i = 0; i < framesCount; i++) {
        if (cancelFn()) break;
        const curMs = Math.min(total, i * stepMs);
        _rtLive.renderEngine.renderAt(curMs);
        const canvas = _rtLive.stageCanvasEl || document.getElementById("view");
        const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
        const buf = new Uint8Array(await blob.arrayBuffer());
        const name = "frame_" + String(i + 1).padStart(5, "0") + ".png";
        entries.push({ name, data: buf });
        if (onProg) onProg({ frame: i + 1, total: framesCount, pct: Math.round(((i + 1) / framesCount) * 100) });
      }
    } finally {
      _rtLive.renderEngine.setMediaMode("preview");
      _rtLive.renderEngine.renderAt(origH);
    }
    if (!entries.length || cancelFn()) return null;
    return createZipFromEntries(entries);
  },
  mcEffectObjFromXml: (...a) => _rtLive.mcEffectObjFromXml(...a),
  mcAddFxToLayer: (...a) => _rtLive.mcAddFxToLayer(...a),
  mcFxWriteChannel: (...a) => _rtLive.mcFxWriteChannel(...a),
  mcFxParamDef: (...a) => _rtLive.mcFxParamDef(...a),
  loadEffect: async (id) => {
    if (_rtLive.renderEngine && typeof _rtLive.renderEngine.loadEffect === "function") return await _rtLive.renderEngine.loadEffect(id);
    return false;
  },
  getLastExport: () => window.__MC_INTERNAL._lastExport || null
});
window.mcKfInsert = (...a) => _rtLive.mcKfInsert(...a);
window.mcKfRemoveAt = (...a) => _rtLive.mcKfRemoveAt(...a);
window.mcResolveLayer = (...a) => _rtLive.mcResolveLayer(...a);
window.mcMultiDelete = (...a) => _rtLive.mcMultiDelete(...a);
window.mcMultiClear = (...a) => _rtLive.mcMultiClear(...a);
Object.defineProperty(window, 'mcPropsLayerId', {
  get: () => _rtLive.mcPropsLayerId,
  set: v => { _rtLive.mcPropsLayerId = v; },
  configurable: true,
  enumerable: true
});
function createZipFromEntries(entries) {
  let totalSize = 0;
  for (const e of entries) {
    totalSize += 30 + e.name.length + e.data.length + 46 + e.name.length;
  }
  totalSize += 22;
  const buf = new Uint8Array(totalSize);
  const view = new DataView(buf.buffer);
  let offset = 0;
  const cdOffsets = [];

  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
    crcTable[i] = c;
  }
  function calcCrc(r) {
    let c = -1;
    for (let i = 0; i < r.length; i++) c = (c >>> 8) ^ crcTable[(c ^ r[i]) & 0xFF];
    return (c ^ -1) >>> 0;
  }

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const nameBytes = new TextEncoder().encode(e.name);
    const crc = calcCrc(e.data);
    cdOffsets.push({ offset, nameBytes, size: e.data.length, crc });

    view.setUint32(offset, 0x04034b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 0, true);
    view.setUint16(offset + 8, 0, true);
    view.setUint16(offset + 10, 0, true);
    view.setUint16(offset + 12, 0, true);
    view.setUint32(offset + 14, crc, true);
    view.setUint32(offset + 18, e.data.length, true);
    view.setUint32(offset + 22, e.data.length, true);
    view.setUint16(offset + 26, nameBytes.length, true);
    view.setUint16(offset + 28, 0, true);
    buf.set(nameBytes, offset + 30);
    offset += 30 + nameBytes.length;
    buf.set(e.data, offset);
    offset += e.data.length;
  }

  const cdStart = offset;
  for (let i = 0; i < cdOffsets.length; i++) {
    const item = cdOffsets[i];
    view.setUint32(offset, 0x02014b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 20, true);
    view.setUint16(offset + 8, 0, true);
    view.setUint16(offset + 10, 0, true);
    view.setUint16(offset + 12, 0, true);
    view.setUint16(offset + 14, 0, true);
    view.setUint32(offset + 16, item.crc, true);
    view.setUint32(offset + 20, item.size, true);
    view.setUint32(offset + 24, item.size, true);
    view.setUint16(offset + 28, item.nameBytes.length, true);
    view.setUint16(offset + 30, 0, true);
    view.setUint16(offset + 32, 0, true);
    view.setUint16(offset + 34, 0, true);
    view.setUint16(offset + 36, 0, true);
    view.setUint32(offset + 38, 0, true);
    view.setUint32(offset + 42, item.offset, true);
    buf.set(item.nameBytes, offset + 46);
    offset += 46 + item.nameBytes.length;
  }

  const cdSize = offset - cdStart;
  view.setUint32(offset, 0x06054b50, true);
  view.setUint16(offset + 4, 0, true);
  view.setUint16(offset + 6, 0, true);
  view.setUint16(offset + 8, cdOffsets.length, true);
  view.setUint16(offset + 10, cdOffsets.length, true);
  view.setUint32(offset + 12, cdSize, true);
  view.setUint32(offset + 16, cdStart, true);
  view.setUint16(offset + 20, 0, true);
  offset += 22;

  return new Blob([buf.subarray(0, offset)], { type: "application/zip" });
}
try {
  const origRenderAt = WebGLRenderEngine.prototype.renderAt;
  WebGLRenderEngine.prototype.renderAt = function() {
    const r = origRenderAt.apply(this, arguments);
    try { if (typeof window.mcOnRender === "function") window.mcOnRender(arguments[0]); } catch (e) {}
    return r;
  };
} catch (e) {}
var ed = _rtLive.appendLogMessage;
_rtLive.appendLogMessage = function (a) {
  if (ed(a), window.MC && Array.isArray(window.MC.$e)) {
    for (let secondaryNotifyFn of window.MC.$e) try {
      secondaryNotifyFn(a);
    } catch {}
  }
};

  registerRuntimeExports({ sceneSnapshot, pushUndo, findParentArray });
  return { sceneSnapshot, pushUndo, findParentArray, applySceneSnapshot, undoScene, redoScene };
}
