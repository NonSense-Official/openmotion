import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { lerpScalar } from './easing.js';
import { evaluateLayerGain, parseSceneXml } from './geometry.js';
import { WebGLRenderEngine, detectExportApis, probeExportCapabilities } from '../effects/webgl-engine.js';

export function initRuntimeRender() {
function entryList(a, b) {
  for (let [secondaryNotifyFn, secondaryCancelFn] of sharedRuntimeState.uploadedFileUrlMap) if (secondaryCancelFn === a) return secondaryNotifyFn;
  return b || String(a).split('/').pop();
}
function primaryLabelEl() {
  if (sharedRuntimeState.audioElement) {
    try {
      sharedRuntimeState.audioElement.pause();
    } catch {}
    sharedRuntimeState.audioElement.removeAttribute("src");
    try {
      sharedRuntimeState.audioElement.load();
    } catch {}
    sharedRuntimeState.audioElement = null;
  }
  sharedRuntimeState.playheadTimeBadgeEl = false;
}
function viewportBox(a, b) {
  if (!a) {
    primaryLabelEl();
    return;
  }
  sharedRuntimeState.activeCursorPos = a, sharedRuntimeState.activeWarningList = b || String(a).split('/').pop(), primaryLabelEl();
  let secondaryNotifyFn = ++sharedRuntimeState.activeChildNode;
  sharedRuntimeState.pendingKeyframeRec("audio", "Memuat audio: " + sharedRuntimeState.activeWarningList);
  let audio = new Audio(a);
  audio.preload = "auto";
  let primaryIndexMap = () => {
    secondaryNotifyFn === sharedRuntimeState.activeChildNode && sharedRuntimeState.activeLayerCount("audio");
  };
  audio.addEventListener("loadeddata", primaryIndexMap, {
    once: true
  }), audio.addEventListener("canplay", primaryIndexMap, {
    once: true
  }), audio.addEventListener("error", primaryIndexMap, {
    once: true
  }), setTimeout(primaryIndexMap, 30000), audio.addEventListener("error", () => {
    sharedRuntimeState.audioElement === audio && (primaryIndexMap(), sharedRuntimeState.playheadTimeBadgeEl = true, sharedRuntimeState.appendLogMessage("[AUDIO] Gagal memuat \"" + sharedRuntimeState.activeWarningList + '\x22' + (audio.error ? " kode " + audio.error.code : '') + "; timeline jalan tanpa suara."));
  }), audio.addEventListener("canplaythrough", () => {
    sharedRuntimeState.audioElement === audio && sharedRuntimeState.appendLogMessage("[AUDIO] Audio siap diputar.");
  }), audio.addEventListener("ended", () => {
    sharedRuntimeState.audioElement === audio && (sharedRuntimeState.isLoopEnabled || primaryShapeDef(false));
  }), audio.addEventListener("loadedmetadata", () => {
    if (sharedRuntimeState.audioElement !== audio) return;
    sharedRuntimeState.activeDockEl();
    let primaryEntryList = sharedRuntimeState.activeEffectSpec(),
      secondaryCancelFn = audio.duration * 1000;
    if (!Number.isFinite(secondaryCancelFn) || secondaryCancelFn <= 0) return;
    let secondaryCharOffset = secondaryCancelFn / primaryEntryList;
    Math.abs(secondaryCancelFn - primaryEntryList) > 100 ? (sharedRuntimeState.appendLogMessage("[SYNC] PERINGATAN: file audio " + (secondaryCancelFn / 1000).toFixed(2) + "s != audio project " + (primaryEntryList / 1000).toFixed(2) + "s (selisih " + ((secondaryCancelFn - primaryEntryList) / 1000).toFixed(2) + "s)."), sharedRuntimeState.appendLogMessage("[SYNC] Beat tidak akan pernah pas kalau begini. Pakai audio asli dari MC, atau tekan tombol \"Cocokkan kecepatan audio ke project\" (kecepatan " + secondaryCharOffset.toFixed(3) + "x).")) : sharedRuntimeState.appendLogMessage("[SYNC] Durasi audio cocok dengan project.");
  }), sharedRuntimeState.audioElement = audio, sharedRuntimeState.audioElement.load(), sharedRuntimeState.pendingCurveSpec(sharedRuntimeState.audioPlaybackRate, true), sharedRuntimeState.activeDialogEl(), sharedRuntimeState.activeDockEl(), sharedRuntimeState.appendLogMessage("[AUDIO] Sumber: " + new URL(a, location.href).href);
}
async function secondaryZoomRatio() {
  if (location.protocol === "file:") {
    sharedRuntimeState.appendLogMessage("Halaman ini harus dibuka lewat web server (bukan file://) karena fetch() diblokir. Jalankan \"npm start\" lalu buka http://localhost:3000/runtime/preset.html"), sharedRuntimeState.audioDecodeContext.textContent = "Buka lewat http://, bukan file://";
    return;
  }
  sharedRuntimeState.pendingKeyframeRec("boot", "Menyiapkan player…");
  try {
    let params = new URLSearchParams(location.search),
      secondaryNotifyFn = params.get("motioncraft") || params.get("url") || params.get("drive") || params.get("project") || params.get("xml") || params.get("preset");
    if (!secondaryNotifyFn && /\/proyek\//.test(location.pathname)) {
      sharedRuntimeState.renderEngine = new WebGLRenderEngine(sharedRuntimeState.stageCanvasEl, sharedRuntimeState.appendLogMessage), sharedRuntimeState.renderEngine.effectsEnabled = sharedRuntimeState.effectsEnabledToggle.checked, sharedRuntimeState.renderEngine.debugCanvas = sharedRuntimeState.debugCanvasEl, sharedRuntimeState.stageFitSize = sharedRuntimeState.fitStageViewport(), sharedRuntimeState.effectIndexPromise = fetch("./effect-index.json").then(a => a.json()), fieldList();
      sharedRuntimeState.appendLogMessage("[BOOT] Membuka proyek dari URL: " + location.pathname);
      return;
    }
    if (sharedRuntimeState.isSimpleMode && !secondaryNotifyFn) {
      sharedRuntimeState.renderEngine = new WebGLRenderEngine(sharedRuntimeState.stageCanvasEl, sharedRuntimeState.appendLogMessage), sharedRuntimeState.renderEngine.effectsEnabled = sharedRuntimeState.effectsEnabledToggle.checked, sharedRuntimeState.renderEngine.debugCanvas = sharedRuntimeState.debugCanvasEl, sharedRuntimeState.stageFitSize = sharedRuntimeState.fitStageViewport(), sharedRuntimeState.effectIndexPromise = fetch("./effect-index.json").then(a => a.json()), fieldList(), sharedRuntimeState.setLandingVisible(true);
      return;
    }
    if (secondaryNotifyFn) {
      sharedRuntimeState.appendLogMessage("[BOOT] Deteksi query parameter (" + secondaryNotifyFn + "), membatalkan muat default preset bawaan..."), sharedRuntimeState.renderEngine = new WebGLRenderEngine(sharedRuntimeState.stageCanvasEl, sharedRuntimeState.appendLogMessage), sharedRuntimeState.renderEngine.effectsEnabled = sharedRuntimeState.effectsEnabledToggle.checked, sharedRuntimeState.renderEngine.debugCanvas = sharedRuntimeState.debugCanvasEl, sharedRuntimeState.stageFitSize = sharedRuntimeState.fitStageViewport(), sharedRuntimeState.effectIndexPromise = fetch("./effect-index.json").then(a => a.json()), sharedRuntimeState.resetSceneWorkspace(), fieldList();
      let secondaryCancelFn = /^https?:\/\//i.test(secondaryNotifyFn) || secondaryNotifyFn.length >= 25 && !secondaryNotifyFn.includes('.') ? secondaryNotifyFn : "/proyek/" + secondaryNotifyFn;
      await window.MC.loadPreset(secondaryCancelFn);
    } else await secondaryStateMap();
  } finally {
    sharedRuntimeState.activeLayerCount("boot");
  }
}
async function secondaryStateMap() {
  sharedRuntimeState.renderEngine = new WebGLRenderEngine(sharedRuntimeState.stageCanvasEl, sharedRuntimeState.appendLogMessage), sharedRuntimeState.renderEngine.effectsEnabled = sharedRuntimeState.effectsEnabledToggle.checked, sharedRuntimeState.renderEngine.debugCanvas = sharedRuntimeState.debugCanvasEl, sharedRuntimeState.stageFitSize = sharedRuntimeState.fitStageViewport(), sharedRuntimeState.effectIndexPromise = fetch("./effect-index.json").then(a => a.json()), sharedRuntimeState.loadedSceneXmlText = await (await fetch(sharedRuntimeState.activePresetUrl)).text(), sharedRuntimeState.loadedSceneFilename = sharedRuntimeState.activePresetUrl.split('/').pop(), sharedRuntimeState.activeScene = parseSceneXml(sharedRuntimeState.loadedSceneXmlText, sharedRuntimeState.loadedSceneFilename), await sharedRuntimeState.preloadSampleMedia(), sharedRuntimeState.appendLogMessage("[MEDIA] " + sharedRuntimeState.sampleImageNames.length + " gambar contoh di preset/: " + sharedRuntimeState.sampleImageNames.join(', ')), sharedRuntimeState.populateLayerSelector(), await sharedRuntimeState.initSceneMediaElements(), !sharedRuntimeState.missingMediaList.length && !sharedRuntimeState.isInstantMode && viewportBox(sharedRuntimeState.defaultPresetUrl, sharedRuntimeState.defaultPresetUrl.split('/').pop()), sharedRuntimeState.appendLogMessage("[SCENE] Siap. Tekan Putar. (" + sharedRuntimeState.renderEngine.failedEffects.size + " efek dilewati)");
  try { sharedRuntimeState.pendingParamEntry(); } catch(e) {}
  let primaryEntryList = detectExportApis();
  sharedRuntimeState.appendLogMessage("[EXPORT] WebCodecs: " + (primaryEntryList.webcodecs ? "ada" : "TIDAK ada") + (primaryEntryList.webcodecs ? '' : " -> ekspor pakai MediaRecorder real-time")), sharedRuntimeState.appendLogMessage("[EXPORT] Audio track (AAC): " + (primaryEntryList.audioEncoder ? "siap" : "render audio lewat Mediabunny AAC")), sharedRuntimeState.audioTrackListEl.textContent = primaryEntryList.webcodecs ? "siap - ekspor MP4 H.264 + AAC" : "siap - browser ini tidak punya WebCodecs, fallback hanya WebM real-time", sharedRuntimeState.resetSceneWorkspace(), fieldList();
}
var Il = 0,
  os = false;
function cursorPos(a) {
  Il = a, os = false;
}
function primaryShapeDef(a) {
  if (a && sharedRuntimeState.activeEffectFilter) {
    sharedRuntimeState.sceneResolutionEl = true, sharedRuntimeState.appendLogMessage("[LOAD] Tombol Putar masih terkunci sampai proses loading selesai.");
    return;
  }
  if (a && (!sharedRuntimeState.activeScene || !sharedRuntimeState.renderEngine)) {
    sharedRuntimeState.appendLogMessage("[LOAD] Player belum siap: scene/renderer belum selesai dibuat.");
    return;
  }
  if (a && sharedRuntimeState.activeRetryCount().length) {
    sharedRuntimeState.sceneResolutionEl = true, sharedRuntimeState.sceneLayerCountEl.has("video") || sharedRuntimeState.updateClock(sharedRuntimeState.activeRetryCount());
    return;
  }
  if (sharedRuntimeState.isPlayingState = a, a && setTimeout(() => {
    if (sharedRuntimeState.isPlayingState) try {
      sharedRuntimeState.activeLabelEl("play");
    } catch (secondaryNotifyFn) {
      sharedRuntimeState.appendLogMessage("[AUDIO][diag] error: " + (secondaryNotifyFn && secondaryNotifyFn.message));
    }
  }, 900), sharedRuntimeState.playButtonEl.classList.toggle("is-playing", a), sharedRuntimeState.isDirty = true, sharedRuntimeState.playButtonLabelEl.innerHTML = a ? sharedRuntimeState.iconMarkupMap.pause + "Jeda" : sharedRuntimeState.iconMarkupMap.play + "Putar", sharedRuntimeState.renderEngine && (a ? sharedRuntimeState.renderEngine.playMedia(sharedRuntimeState.audioPlaybackRate) : sharedRuntimeState.renderEngine.pauseMedia()), !!sharedRuntimeState.activeScene) {
    if (a) sharedRuntimeState.playheadTimeMs >= sharedRuntimeState.activeScene.totalTime - 5 && (sharedRuntimeState.playheadTimeMs = 0), cursorPos(sharedRuntimeState.playheadTimeMs), sharedRuntimeState.showRuntimeToast({
      force: true
    });else {
      for (let secondaryNotifyFn of sharedRuntimeState.missingMediaList) try {
        secondaryNotifyFn.el.pause();
      } catch {}
      sharedRuntimeState.audioElement && !sharedRuntimeState.playheadTimeBadgeEl && sharedRuntimeState.audioElement.pause();
    }
  }
  if (typeof window.mcOnPlayStateChanged === "function") window.mcOnPlayStateChanged(sharedRuntimeState.isPlayingState);
}
var To = 0;
async function pendingOverlayEl(a) {
  if (!sharedRuntimeState.activeScene || sharedRuntimeState.activeEffectFilter || (sharedRuntimeState.playheadTimeMs = Math.max(0, Math.min(sharedRuntimeState.activeScene.totalTime, a)), cursorPos(sharedRuntimeState.playheadTimeMs), sharedRuntimeState.showRuntimeToast({
    force: true
  }), sharedRuntimeState.isDirty = true, sharedRuntimeState.activeButtonEl(), sharedRuntimeState.isPlayingState || !sharedRuntimeState.renderEngine)) return;
  if (typeof window.mcOnTimeUpdate === "function") window.mcOnTimeUpdate(sharedRuntimeState.playheadTimeMs, sharedRuntimeState.activeScene.totalTime, sharedRuntimeState.activeScene.fps || 30);
  let secondaryNotifyFn = ++To,
    secondaryCancelFn = await sharedRuntimeState.renderEngine.prepareMedia(sharedRuntimeState.playheadTimeMs);
  secondaryNotifyFn !== To || sharedRuntimeState.isPlayingState || secondaryCancelFn && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
}
function fieldList(a) {
  let secondaryNotifyFn = sharedRuntimeState.lastFrameTimestamp ? Math.min(100, a - sharedRuntimeState.lastFrameTimestamp) : 0;
  if (sharedRuntimeState.lastFrameTimestamp = a, sharedRuntimeState.isPlayingState && sharedRuntimeState.activeScene && (os = false, sharedRuntimeState.renderErrorCount = 0, sharedRuntimeState.playheadTimeMs += secondaryNotifyFn * (sharedRuntimeState.audioPlaybackRate || 1), sharedRuntimeState.playheadTimeMs >= sharedRuntimeState.activeScene.totalTime && (sharedRuntimeState.playheadTimeMs = sharedRuntimeState.isLoopEnabled ? sharedRuntimeState.playheadTimeMs % sharedRuntimeState.activeScene.totalTime : sharedRuntimeState.activeScene.totalTime, cursorPos(sharedRuntimeState.playheadTimeMs), sharedRuntimeState.isLoopEnabled ? sharedRuntimeState.showRuntimeToast({
    force: true
  }) : primaryShapeDef(false)), sharedRuntimeState.isPlayingState && sharedRuntimeState.showRuntimeToast()), !sharedRuntimeState.activeOffsetVec) {
    let primaryEntryList = String(Math.round(sharedRuntimeState.playheadTimeMs));
    sharedRuntimeState.videoExportActive.value !== primaryEntryList && (sharedRuntimeState.videoExportActive.value = primaryEntryList, sharedRuntimeState.syncRangeInputFill(sharedRuntimeState.videoExportActive));
  }
  let secondaryCancelFn = 1000 / sharedRuntimeState.stageFitSize,
    secondaryCharOffset = !!(sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.videoFramePending);
  if (sharedRuntimeState.renderEngine && !sharedRuntimeState.timelineTracksEl && !sharedRuntimeState.activeEffectFilter && (sharedRuntimeState.isPlayingState || sharedRuntimeState.isDirty || secondaryCharOffset) && a - sharedRuntimeState.pendingLayerItem >= secondaryCancelFn - 1) {
    sharedRuntimeState.pendingLayerItem = a, sharedRuntimeState.isDirty = false, sharedRuntimeState.renderEngine && typeof sharedRuntimeState.renderEngine.consumeVideoFrame == "function" && sharedRuntimeState.renderEngine.consumeVideoFrame();
    let now = performance.now();
    try {
      sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
      let secondarySlotIndex = sharedRuntimeState.renderEngine.stats.layers + " layer - " + sharedRuntimeState.renderEngine.stats.passes + " pass" + (sharedRuntimeState.renderEngine.stats.videoPasses ? " - " + sharedRuntimeState.renderEngine.stats.videoPasses + " video (" + sharedRuntimeState.renderEngine.stats.videoUploads + " upload)" : '') + (sharedRuntimeState.renderEngine.stats.videoAudioOnly ? " - " + sharedRuntimeState.renderEngine.stats.videoAudioOnly + " audio-only" : '');
      sharedRuntimeState.activeBlendSpec.textContent !== secondarySlotIndex && (sharedRuntimeState.activeBlendSpec.textContent = secondarySlotIndex), sharedRuntimeState.activeBlendSpec.style.color !== "rgb(143, 216, 160)" && (sharedRuntimeState.activeBlendSpec.style.color = "#8fd8a0");
    } catch (secondarySlotIndex) {
      secondarySlotIndex.message !== sharedRuntimeState.pendingFrameData && (sharedRuntimeState.pendingFrameData = secondarySlotIndex.message, sharedRuntimeState.appendLogMessage("[ERROR] Render: " + secondarySlotIndex.message), sharedRuntimeState.pendingScrollOffset("Render gagal: " + secondarySlotIndex.message)), sharedRuntimeState.activeBlendSpec.textContent = secondarySlotIndex.message.slice(0, 60), sharedRuntimeState.activeBlendSpec.style.color = "#ff8888", primaryShapeDef(false);
    }
    let secondaryCleanupFn = performance.now() - now;
    for (sharedRuntimeState.activeCurveSpec = sharedRuntimeState.activeCurveSpec ? sharedRuntimeState.activeCurveSpec * 0.8 + secondaryCleanupFn * 0.2 : secondaryCleanupFn, sharedRuntimeState.pendingPathCmds.push(a); sharedRuntimeState.pendingPathCmds.length && a - sharedRuntimeState.pendingPathCmds[0] > 1000;) sharedRuntimeState.pendingPathCmds.shift();
    sharedRuntimeState.activeCodecInfo = "fps " + sharedRuntimeState.pendingPathCmds.length + " (target " + sharedRuntimeState.stageFitSize + ") | frame " + sharedRuntimeState.activeCurveSpec.toFixed(0) + "ms | budget " + secondaryCancelFn.toFixed(0) + 'ms', primarySliderEl(a, secondaryCancelFn);
  }
  if (a - sharedRuntimeState.activeBoundsBox >= 250) {
    sharedRuntimeState.activeBoundsBox = a;
    let secondaryCleanupFn = sharedRuntimeState.activeScene ? sharedRuntimeState.activeScene.totalTime : 0;
    sharedRuntimeState.activeComputeFn.textContent = (sharedRuntimeState.playheadTimeMs / 1000).toFixed(2) + "s / " + (secondaryCleanupFn / 1000).toFixed(2) + 's', sharedRuntimeState.activeScrollOffset.textContent = sharedRuntimeState.activeTrackItem(), sharedRuntimeState.activeCancelFn.textContent = sharedRuntimeState.isPlayingState ? sharedRuntimeState.activeCodecInfo + " | drift " + sharedRuntimeState.renderErrorCount.toFixed(0) + 'ms' : sharedRuntimeState.activeCodecInfo, sharedRuntimeState.activeUpdateFn();
  }
  if ((sharedRuntimeState.isPlayingState || sharedRuntimeState.isDirty) && typeof window.mcOnTimeUpdate === "function") window.mcOnTimeUpdate(sharedRuntimeState.playheadTimeMs, sharedRuntimeState.activeScene ? sharedRuntimeState.activeScene.totalTime : 0, sharedRuntimeState.activeScene ? sharedRuntimeState.activeScene.fps || 30 : 30);
  (sharedRuntimeState.isPlayingState || sharedRuntimeState.isDirty) && sharedRuntimeState.activeButtonEl(), requestAnimationFrame(fieldList);
}
var ma = [960, 640, 480, 360, 270];
function primarySliderEl(a, b) {
  if (!sharedRuntimeState.pendingBoundsBox.checked || !sharedRuntimeState.renderEngine || a - sharedRuntimeState.activeDeltaMs < 2000 || sharedRuntimeState.activeCurveSpec <= b * 1.25) return;
  let indexOf = ma.indexOf(sharedRuntimeState.renderEngine.workHeight);
  if (indexOf < 0 || indexOf >= ma.length - 1) return;
  let secondaryNotifyFn = ma[indexOf + 1];
  sharedRuntimeState.activeDeltaMs = a, sharedRuntimeState.activeCurveSpec = 0, sharedRuntimeState.renderEngine.setResolution(secondaryNotifyFn), sharedRuntimeState.activeScaleVal.value = String(secondaryNotifyFn), sharedRuntimeState.pendingExportCfg.textContent = sharedRuntimeState.renderEngine.workWidth + 'x' + sharedRuntimeState.renderEngine.workHeight + " (canvas " + sharedRuntimeState.stageCanvasEl.width + 'x' + sharedRuntimeState.stageCanvasEl.height + ')', sharedRuntimeState.getPos(), sharedRuntimeState.appendLogMessage("[PERF] Ngelag (frame " + sharedRuntimeState.activeCurveSpec.toFixed(0) + "ms > budget " + b.toFixed(0) + "ms), kualitas diturunkan ke " + secondaryNotifyFn + 'p.');
}
sharedRuntimeState.playButtonLabelEl.addEventListener("click", () => primaryShapeDef(!sharedRuntimeState.isPlayingState));
function retryCount() {
  if (sharedRuntimeState.exportProgressEl.value !== "custom") return Number(sharedRuntimeState.exportProgressEl.value) || 30;
  let number = Number(sharedRuntimeState.pendingColorRgba.value);
  return !Number.isFinite(number) || number <= 0 ? 30 : Math.min(120, Math.max(1, number));
}
function secondaryBlendSpec() {
  return (sharedRuntimeState.activeFilterFn ? sharedRuntimeState.activeFilterFn.value : "h264") === "h265" ? "h265" : "h264";
}
var Pa = '';
function _l(a) {
  let formatFn = Math.max(1, Math.round(Number(a) || 0)),
    secondaryNotifyFn = sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.height ? sharedRuntimeState.activeScene.width / sharedRuntimeState.activeScene.height : 1,
    primaryEndMs = [],
    secondaryCancelFn = sharedRuntimeState.renderEngine.gl;
  if (secondaryCancelFn && typeof secondaryCancelFn.getParameter == "function") for (let secondaryCharOffset of ["MAX_TEXTURE_SIZE", "MAX_RENDERBUFFER_SIZE"]) {
    let secondaryCleanupFn = secondaryCancelFn[secondaryCharOffset] !== void 0 ? secondaryCancelFn.getParameter(secondaryCancelFn[secondaryCharOffset]) : 0;
    Number.isFinite(secondaryCleanupFn) && secondaryCleanupFn > 0 && primaryEndMs.push(secondaryCleanupFn);
  }
  Pa = '';
  let primaryIndexMap = secondaryCanvasCtx => Math.round(secondaryCanvasCtx * Math.max(1, secondaryNotifyFn)),
    handlerFn = formatFn;
  if (primaryEndMs.length) {
    let min = Math.min(...primaryEndMs);
    primaryIndexMap(handlerFn) > min && (handlerFn = Math.max(180, Math.floor(min / Math.max(1, secondaryNotifyFn))), Pa = "GPU hanya mendukung sisi terpanjang " + min + 'px');
  }
  return handlerFn % 2 && (handlerFn -= 1), Math.max(180, handlerFn);
}
function secondaryErrorList(a) {
  if (!Number.isFinite(a) || a < 0) return '-';
  let round = Math.round(a / 1000),
    floor = Math.floor(round / 60),
    secondaryNotifyFn = round % 60;
  return floor ? floor + 'm ' + String(secondaryNotifyFn).padStart(2, '0') + 's' : secondaryNotifyFn + 's';
}
var Dl = "▁▂▃▄▅▆▇█";
function join2(a) {
  if (!a.length) return '';
  let formatFn = Math.max(...a),
    min = Math.min(...a),
    lookupMap = Math.max(1, formatFn - min);
  return a.map(secondaryCanvasCtx => Dl[Math.min(7, Math.round((secondaryCanvasCtx - min) / lookupMap * 7))]).join('');
}
function primaryCursorPos(a) {
  return a ? a < 1048576 ? (a / 1024).toFixed(0) + " KB" : (a / 1048576).toFixed(1) + " MB" : "0 MB";
}
function pendingDockEl(a) {
  sharedRuntimeState.audioTrackListEl.textContent = a;
}
async function thumbEl() {
  if (sharedRuntimeState.timelineTracksEl || sharedRuntimeState.activeEffectFilter || !sharedRuntimeState.renderEngine || !sharedRuntimeState.activeScene) return;
  sharedRuntimeState.timelineTracksEl = true, sharedRuntimeState.timelineContentWidth = false, sharedRuntimeState.activeAudioTracks = "running", sharedRuntimeState.playheadLineEl = '', sharedRuntimeState.activeStateMap.disabled = true, sharedRuntimeState.isDirty = false, sharedRuntimeState.isPlayingState && primaryShapeDef(false), sharedRuntimeState.audioElement && !sharedRuntimeState.audioElement.paused && sharedRuntimeState.audioElement.pause(), sharedRuntimeState.activeViewportBox.textContent = '', sharedRuntimeState.timelinePixelsPerSec && (URL.revokeObjectURL(sharedRuntimeState.timelinePixelsPerSec), sharedRuntimeState.timelinePixelsPerSec = null), sharedRuntimeState.pendingKeyframeRec("export", "Mengekspor video…");
  let secondaryNotifyFn = sharedRuntimeState.renderEngine.workHeight,
    primaryEntryList = retryCount(),
    secondaryCancelFn = sharedRuntimeState.exportDialogEl.value,
    secondaryCharOffset = sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.height ? sharedRuntimeState.activeScene.width / sharedRuntimeState.activeScene.height : 1,
    secondaryCleanupFn = secondaryCharOffset < 1,
    secondarySlotIndex = secondaryCancelFn === "same" ? secondaryNotifyFn : secondaryCleanupFn ? Number(secondaryCancelFn) / secondaryCharOffset : Number(secondaryCancelFn),
    primaryColumnEl = _l(secondarySlotIndex);
  primaryColumnEl !== secondarySlotIndex && sharedRuntimeState.appendLogMessage("[EXPORT] Resolusi diturunkan ke tinggi " + primaryColumnEl + "px: " + Pa);
  let secondaryDeltaMs = Number(sharedRuntimeState.exportCancelBtn.value) || 0.08,
    round = Math.round(primaryColumnEl * secondaryCharOffset),
    primaryOutputList = sharedRuntimeState.activeFormatFn();
  sharedRuntimeState.appendLogMessage("[EXPORT][AUDIO] " + (primaryOutputList ? primaryOutputList.length : 0) + " track suara dikumpulkan"), sharedRuntimeState.renderEngine.exp && sharedRuntimeState.appendLogMessage("[EXPORT][EXP] EKSPERIMEN AKTIF: " + sharedRuntimeState.renderEngine.exp.active.join(" | "));
  try {
    sharedRuntimeState.activeLabelEl("export");
  } catch (secondarySampleCount) {
    sharedRuntimeState.appendLogMessage("[AUDIO][diag] error: " + (secondarySampleCount && secondarySampleCount.message));
  }
  let secondaryRateVal = !!primaryOutputList || !!sharedRuntimeState.audioElement || !!sharedRuntimeState.activeCursorPos;
  pendingDockEl("memeriksa dukungan encoder perangkat…");
  let primaryFooterEl = secondaryBlendSpec(),
    secondaryGainVal = await probeExportCapabilities({
      width: round,
      height: primaryColumnEl,
      bitrate: 6000000,
      fps: primaryEntryList,
      needAudio: secondaryRateVal,
      codec: primaryFooterEl
    });
  sharedRuntimeState.appendLogMessage("[EXPORT] Probe: mode=" + secondaryGainVal.mode + ", video.ok=" + secondaryGainVal.video.ok + (secondaryGainVal.video.reason ? ' (' + secondaryGainVal.video.reason + ')' : '') + ", audio.diminta=" + secondaryRateVal + ", audio.ok=" + secondaryGainVal.audio.ok + (secondaryGainVal.audio.reason ? ' (' + secondaryGainVal.audio.reason + ')' : ''));
  let secondaryWidthPx = globalThis.MC_DISABLE_FFMPEG_FALLBACK !== true,
    siblingEl = false,
    secondaryHeightPx = secondaryRateVal && secondaryGainVal.audio.ok;
  if (primaryFooterEl === "h265" && (sharedRuntimeState.appendLogMessage("[EXPORT] Codec H.265 dipilih: memakai FFmpeg WASM (fallback)."), siblingEl = true), secondaryGainVal.mode === "none") {
    if (secondaryWidthPx) sharedRuntimeState.appendLogMessage("[EXPORT] Tidak ada jalur ekspor primer (" + (secondaryGainVal.reason || "tidak didukung") + "); memakai FFmpeg WASM."), siblingEl = true;else {
      let secondarySampleCount = secondaryGainVal.reason || "perangkat ini tidak punya jalur ekspor yang didukung";
      sharedRuntimeState.appendLogMessage("[EXPORT] Tidak bisa mengekspor: " + secondarySampleCount), sharedRuntimeState.activeAudioTracks = "failed", sharedRuntimeState.playheadLineEl = secondarySampleCount, pendingDockEl("GAGAL: " + secondarySampleCount), sharedRuntimeState.pendingScrollOffset("Ekspor tidak didukung di perangkat ini: " + secondarySampleCount), sharedRuntimeState.timelineTracksEl = false, sharedRuntimeState.activeLayerCount("export"), sharedRuntimeState.activeStateMap.disabled = false;
      return;
    }
  } else secondaryGainVal.mode !== "webcodecs" && secondaryRateVal && secondaryWidthPx && (sharedRuntimeState.appendLogMessage("[EXPORT] WebCodecs tidak tersedia untuk audio; memakai FFmpeg WASM."), siblingEl = true);
  if (secondaryRateVal && !secondaryGainVal.audio.ok) {
    if (secondaryWidthPx) sharedRuntimeState.appendLogMessage("[EXPORT] WebCodecs audio failed: " + (secondaryGainVal.audio.reason || "encoder audio tidak siap")), sharedRuntimeState.appendLogMessage("[EXPORT] Falling back to FFmpeg WASM"), secondaryGainVal.mode !== "webcodecs" && (siblingEl = true), secondaryHeightPx = secondaryRateVal;else {
      let secondarySampleCount = secondaryGainVal.audio.reason || "encoder audio tidak siap";
      if (sharedRuntimeState.appendLogMessage("[EXPORT] Audio diminta tapi tidak didukung: " + secondarySampleCount), !((await sharedRuntimeState.pendingLoopState({
        intro: "Encoder audio (AAC) tidak didukung di perangkat ini. Video bisa tetap diekspor tanpa suara.",
        lines: [secondarySampleCount],
        canPartial: false
      })) === "noaudio")) {
        sharedRuntimeState.activeAudioTracks = "cancelled", sharedRuntimeState.playheadLineEl = "dibatalkan user: audio tidak didukung", pendingDockEl("dibatalkan: audio tidak didukung (" + secondarySampleCount + ')'), sharedRuntimeState.appendLogMessage("[EXPORT] Dibatalkan user: audio tidak didukung."), sharedRuntimeState.timelineTracksEl = false, sharedRuntimeState.activeLayerCount("export"), sharedRuntimeState.activeStateMap.disabled = false;
        return;
      }
      secondaryHeightPx = false, pendingDockEl("audio tidak didukung - ekspor tanpa audio");
    }
  }
  let primaryCharOffset = primaryOutputList;
  if (secondaryHeightPx) {
    pendingDockEl("memeriksa file audio…");
    let secondarySampleCount = primaryOutputList ? primaryOutputList.map(a => ({
        url: a.url,
        label: a.label || "layer audio"
      })) : [{
        url: sharedRuntimeState.activeCursorPos,
        label: "Audio project"
      }],
      secondaryLabelEl = {
        ok: [],
        failed: []
      };
    try {
      secondaryLabelEl = await sharedRuntimeState.activeOutputList(secondarySampleCount, {
        sampleRate: 48000,
        onProgress: a => {
          a.message && pendingDockEl(a.message);
        },
        isCancelled: () => sharedRuntimeState.timelineContentWidth
      });
    } catch (secondaryCommitFn) {
      sharedRuntimeState.appendLogMessage("[EXPORT][AUDIO] Preflight error (dilewati): " + (secondaryCommitFn && secondaryCommitFn.message));
    }
    if (sharedRuntimeState.timelineContentWidth) {
      sharedRuntimeState.activeAudioTracks = "cancelled", pendingDockEl("dibatalkan saat memeriksa audio"), sharedRuntimeState.pendingAudioBuf(), sharedRuntimeState.timelineTracksEl = false, sharedRuntimeState.activeLayerCount("export"), sharedRuntimeState.activeStateMap.disabled = false;
      return;
    }
    if (secondaryLabelEl.failed.length) {
      let secondaryCommitFn = secondaryLabelEl.ok.length === 0;
      sharedRuntimeState.appendLogMessage("[EXPORT][AUDIO] Preflight: " + secondaryLabelEl.failed.length + " sumber gagal, " + secondaryLabelEl.ok.length + " ok");
      for (let secondaryStrideBytes of secondaryLabelEl.failed) sharedRuntimeState.appendLogMessage("[EXPORT][AUDIO] Gagal: " + secondaryStrideBytes.label + ': ' + secondaryStrideBytes.reason);
      let secondaryPassCount = await sharedRuntimeState.pendingLoopState({
        intro: secondaryCommitFn ? "Semua sumber audio gagal di-decode di perangkat ini, jadi video akan tanpa suara kalau dilanjutkan. Belum ada frame yang dirender." : secondaryLabelEl.failed.length + " dari " + (secondaryLabelEl.failed.length + secondaryLabelEl.ok.length) + " sumber audio gagal di-decode. Belum ada frame yang dirender.",
        lines: secondaryLabelEl.failed.map(a => '• ' + a.label + ': ' + a.reason),
        canPartial: !secondaryCommitFn
      });
      if (secondaryPassCount === "cancel") {
        sharedRuntimeState.activeAudioTracks = "cancelled", sharedRuntimeState.playheadLineEl = "dibatalkan user: audio gagal di-decode", pendingDockEl("dibatalkan: audio gagal di-decode"), sharedRuntimeState.appendLogMessage("[EXPORT] Dibatalkan user: audio gagal di-decode."), sharedRuntimeState.pendingAudioBuf(), sharedRuntimeState.timelineTracksEl = false, sharedRuntimeState.activeLayerCount("export"), sharedRuntimeState.activeStateMap.disabled = false;
        return;
      }
      if (secondaryPassCount === "noaudio" || secondaryCommitFn) secondaryHeightPx = false, sharedRuntimeState.pendingAudioBuf(), pendingDockEl("ekspor tanpa audio"), sharedRuntimeState.appendLogMessage("[EXPORT][AUDIO] User memilih ekspor tanpa audio.");else {
        let set = new Set(secondaryLabelEl.ok.map(a => a.url));
        primaryCharOffset = primaryOutputList && primaryOutputList.filter(a => set.has(a.url)), sharedRuntimeState.appendLogMessage("[EXPORT][AUDIO] Lanjut dengan " + secondaryLabelEl.ok.length + " sumber; " + secondaryLabelEl.failed.length + " dilewati.");
      }
    }
  }
  sharedRuntimeState.appendLogMessage("[EXPORT] Mulai: " + round + 'x' + primaryColumnEl + " @ " + primaryEntryList + "fps, codec " + primaryFooterEl.toUpperCase() + ", mode " + (siblingEl ? "FFmpeg WASM (fallback)" : secondaryGainVal.mode === "webcodecs" ? "WebCodecs" : "MediaRecorder (real-time)")), secondaryHeightPx && sharedRuntimeState.audioPlaybackRate !== 1 && sharedRuntimeState.appendLogMessage(sharedRuntimeState.preservePitchCheckbox.checked ? "[EXPORT] Kecepatan audio " + sharedRuntimeState.audioPlaybackRate.toFixed(3) + "x: pitch di preview dipertahankan, tapi di file hasil ekspor ikut turun (belum ada time-stretch)." : "[EXPORT] Kecepatan audio " + sharedRuntimeState.audioPlaybackRate.toFixed(3) + "x dipakai di track audio hasil ekspor."), sharedRuntimeState.renderEngine.setResolution(primaryColumnEl), sharedRuntimeState.getPos();
  let secondaryByteOffset = sharedRuntimeState.renderEngine.workWidth,
    secondaryByteCount = sharedRuntimeState.renderEngine.workHeight,
    min = Math.min(80000000, Math.round(secondaryByteOffset * secondaryByteCount * primaryEntryList * secondaryDeltaMs)),
    secondaryFrameCount = (sharedRuntimeState.activeScene.totalTime || 0) / 1000,
    formatFn = Math.max(0, Number(document.getElementById("expStartSec")?.["value"]) || 0),
    number = Number(document.getElementById("expEndSec")?.["value"]),
    secondaryRetryCount = number >= secondaryFrameCount - 0.05 ? secondaryFrameCount : number,
    min2 = Math.min(sharedRuntimeState.activeScene.totalTime, formatFn * 1000),
    secondaryPassIndex = secondaryRetryCount <= 0 ? sharedRuntimeState.activeScene.totalTime : Math.min(sharedRuntimeState.activeScene.totalTime, Math.max(min2 + 100, secondaryRetryCount * 1000)),
    lookupMap = Math.max(100, secondaryPassIndex - min2),
    updateFn = Math.max(1, Math.round(lookupMap / (1000 / primaryEntryList)) + 1),
    primaryEndMs = [];
  sharedRuntimeState.sharedRuntimeState.value = 0, sharedRuntimeState.sharedRuntimeState.max = updateFn;
  let now = performance.now(),
    secondaryItemIndex = secondaryGainVal.mode !== "webcodecs" && !siblingEl;
  sharedRuntimeState.renderEngine.setMediaMode(secondaryItemIndex ? "preview" : "export");
  let secondaryColIndex = sharedRuntimeState.renderEngine.directVideoEnabled;
  secondaryItemIndex ? sharedRuntimeState.renderEngine.playMedia(1) : sharedRuntimeState.renderEngine.pauseMedia();
  try {
    let secondaryLabelEl = {
        canvas: sharedRuntimeState.stageCanvasEl,
        prepareFrame: secondaryItemIndex ? null : a => sharedRuntimeState.renderEngine.prepareMedia(Math.min(a, sharedRuntimeState.activeScene.totalTime)),
        renderFrame: a => sharedRuntimeState.renderEngine.renderAt(Math.min(a, sharedRuntimeState.activeScene.totalTime)),
        startMs: min2,
        endMs: secondaryPassIndex,
        fps: primaryEntryList,
        bitrate: min,
        codec: primaryFooterEl,
        forceFFmpeg: siblingEl,
        audio: secondaryHeightPx ? {
          tracks: primaryCharOffset,
          url: primaryCharOffset ? '' : sharedRuntimeState.activeCursorPos,
          rate: sharedRuntimeState.audioPlaybackRate,
          offsetMs: sharedRuntimeState.activeExportCfg,
          inTimeMs: sharedRuntimeState.pendingFrameTime(),
          sampleRate: (() => {
            let expAudioSr = document.getElementById("expAudioSr"),
              secondaryStrideBytes = expAudioSr ? expAudioSr.value : "auto";
            return secondaryStrideBytes === "auto" ? 44100 : Number(secondaryStrideBytes) || 44100;
          })(),
          bitrate: 128000
        } : null,
        isCancelled: () => sharedRuntimeState.timelineContentWidth,
        onProgress: a => {
          let secondaryStrideBytes = {
            prepare: "Menyiapkan proyek",
            assets: "Memuat aset",
            media: "Memuat media",
            mulai: "Mulai encoding",
            render: "Merender frame",
            encode: "Encoding video",
            audio: "Memproses audio",
            mux: "Menggabungkan (mux)",
            finalize: "Menyelesaikan file",
            fallback: "Fallback FFmpeg",
            selesai: "Selesai",
            batal: "Dibatalkan",
            gagal: "Gagal"
          }[a.phase] || a.phase;
          try {
            let pctCalc = a.total && a.frame ? Math.min(100, Math.round((a.frame / a.total) * 100)) : (a.phase === "selesai" ? 100 : 0);
            let etaCalc = a.avgMs && a.total && a.frame ? Math.max(0, a.avgMs * (a.total - a.frame)) : 0;
            window.dispatchEvent(new CustomEvent("mc-export-progress", {
              detail: {
                phase: a.phase,
                frame: a.frame || 0,
                total: a.total || 0,
                pct: pctCalc,
                etaMs: etaCalc,
                avgMs: a.avgMs || 0,
                status: secondaryStrideBytes,
                message: a.message || ''
              }
            }));
          } catch(e){}
          if (a.phase !== "render" && sharedRuntimeState.activeFooterEl("export", "Mengekspor video…", secondaryStrideBytes), a.phase === "prepare" || a.phase === "mux" || a.phase === "finalize" || a.phase === "encode") {
            a.message && sharedRuntimeState.appendLogMessage("[EXPORT] " + secondaryStrideBytes + ': ' + a.message), pendingDockEl('' + secondaryStrideBytes + (a.message ? " - " + a.message : ''));
            return;
          }
          if (a.phase === "fallback") {
            let secondaryLayerCount = a.message || (a.stage ? '(' + a.stage + ')' : '');
            sharedRuntimeState.activeFooterEl("export", "Mengekspor video…", '' + secondaryStrideBytes + (secondaryLayerCount ? " - " + secondaryLayerCount : '')), a.stage === "ffmpeg-core" || a.stage === "ffmpeg-wasm" || a.stage === "encode-progress" || sharedRuntimeState.appendLogMessage("[EXPORT] " + (secondaryLayerCount || secondaryStrideBytes)), pendingDockEl('' + secondaryStrideBytes + (secondaryLayerCount ? " - " + secondaryLayerCount : ''));
            return;
          }
          if (a.phase === "mulai") {
            sharedRuntimeState.activeFooterEl("export", "Mengekspor video…", "codec " + a.codec.toUpperCase() + " | " + a.total + " frame"), pendingDockEl("codec " + a.codec.toUpperCase() + " | " + a.width + 'x' + a.height + " | " + (a.bitrate / 1000000).toFixed(1) + " Mbps | " + a.total + " frame");
            return;
          }
          if (a.phase === "render") {
            sharedRuntimeState.activeFooterEl("export", "Mengekspor video…", "frame " + a.frame + '/' + a.total + ' (' + (a.frame / a.total * 100).toFixed(0) + '%)'), primaryEndMs.push(a.msPerFrame), primaryEndMs.length > 48 && primaryEndMs.shift(), sharedRuntimeState.sharedRuntimeState.value = a.frame;
            let secondaryLayerCount = a.avgMs * (a.total - a.frame),
              secondaryDepthLevel = a.frame / a.total * 100;
            pendingDockEl("frame " + a.frame + '/' + a.total + ' (' + secondaryDepthLevel.toFixed(1) + "%)  " + a.msPerFrame.toFixed(1) + " ms/frame  | total " + (a.elapsedMs / 1000).toFixed(1) + "s  (avg " + a.avgMs.toFixed(1) + ", min " + a.minMs.toFixed(1) + ", max " + a.maxMs.toFixed(1) + ")\nrender " + a.renderFps.toFixed(1) + " fps | " + primaryCursorPos(a.encodedBytes) + " | ETA " + (a.realtime ? "real-time" : secondaryErrorList(secondaryLayerCount)) + '\x0a' + join2(primaryEndMs));
            return;
          }
          if (a.phase === "audio") {
            sharedRuntimeState.activeFooterEl("export", "Menyiapkan track audio (AAC)…", a.stage || ''), (a.stage === "skip" || a.stage === "fallback" || a.stage === "gagal" || a.stage === "info") && sharedRuntimeState.appendLogMessage("[EXPORT][AUDIO] " + a.stage + ': ' + (a.message || a.error || ''));
            let secondaryLayerCount = a.total ? ' (' + ((a.frames || 0) / a.total * 100).toFixed(0) + '%)' : '',
              secondaryDepthLevel = {
                prepare: "menyiapkan audio",
                decode: "membaca file audio",
                render: "memotong audio di grid waktu project",
                encode: "encode AAC",
                ok: "audio siap",
                gagal: "audio GAGAL"
              }[a.stage] || a.stage;
            pendingDockEl("audio: " + secondaryDepthLevel + secondaryLayerCount + (a.packets ? "  | " + a.packets + " paket" : '') + (a.stage === 'ok' ? "  | " + a.channels + "ch " + a.sampleRate + "Hz, " + a.seconds.toFixed(2) + "s, " + primaryCursorPos(a.bytes) : '') + (a.message ? '\x0a' + a.message : ''));
            return;
          }
        }
      },
      secondarySampleCount;
    try {
      secondarySampleCount = await sharedRuntimeState.activeModalEl(secondaryLabelEl);
    } catch (secondaryStrideBytes) {
      let flag4 = false;
      if (secondaryStrideBytes.audioFailure && !sharedRuntimeState.timelineContentWidth && (flag4 = (await sharedRuntimeState.pendingLoopState({
        intro: "Audio gagal diproses di tengah ekspor. Video bisa diulang tanpa suara.",
        lines: [secondaryStrideBytes.message],
        canPartial: false
      })) === "noaudio"), flag4) sharedRuntimeState.appendLogMessage("[EXPORT] Audio gagal; user memilih lanjut tanpa audio."), secondaryHeightPx = false, pendingDockEl("audio gagal - melanjutkan tanpa audio"), secondarySampleCount = await sharedRuntimeState.activeModalEl({
        ...secondaryBadgeEl,
        audio: null,
        forceFFmpeg: false
      });else throw secondaryStrideBytes;
    }
    let secondaryCommitFn = performance.now() - now,
      secondaryPassCount = (sharedRuntimeState.activeScene.title || "preset").replace(/[^\w.-]+/g, '_') + '-' + secondaryByteCount + 'p' + primaryEntryList + "fps.mp4";
    if (sharedRuntimeState.timelineContentWidth || secondarySampleCount.status === "cancelled" || secondarySampleCount.cancelled) {
      sharedRuntimeState.activeAudioTracks = "cancelled", pendingDockEl("dibatalkan di frame " + secondarySampleCount.frames + ' (' + secondaryErrorList(secondaryCommitFn) + ')'), sharedRuntimeState.appendLogMessage("[EXPORT] Dibatalkan setelah " + secondarySampleCount.frames + " frame.");
      try { window.dispatchEvent(new CustomEvent("mc-export-cancelled")); } catch(e){}
    } else {
      if (secondarySampleCount.status !== "success" || !secondarySampleCount.blob) throw new Error("Ekspor tidak selesai dengan benar (status: " + (secondarySampleCount.status || "tidak diketahui") + ').');
      {
        sharedRuntimeState.timelinePixelsPerSec = URL.createObjectURL(secondarySampleCount.blob);
        let linkEl = document.createElement('a');
        if (linkEl.href = sharedRuntimeState.timelinePixelsPerSec, linkEl.download = secondaryPassCount, linkEl.className = "btn primary block", linkEl.innerHTML = sharedRuntimeState.activeFontEntry("download", 'sm') + "<span></span>", linkEl.lastChild.textContent = "Unduh " + secondaryPassCount + ' (' + primaryCursorPos(secondarySampleCount.blob.size) + ')', sharedRuntimeState.activeViewportBox.textContent = '', secondarySampleCount.audio) {
          let videoEl = document.createElement("video");
          videoEl.controls = true, videoEl.playsInline = true, videoEl.preload = "metadata", videoEl.load(), videoEl.addEventListener("loadedmetadata", () => {
            sharedRuntimeState.appendLogMessage("[PREVIEW] metadata: " + videoEl.videoWidth + 'x' + videoEl.videoHeight + ', ' + videoEl.duration.toFixed(2) + 's');
          }), videoEl.addEventListener("canplay", () => {
            sharedRuntimeState.appendLogMessage("[PREVIEW] canplay");
          }), videoEl.addEventListener("error", () => {
            let secondaryLayerCount = videoEl.error;
            sharedRuntimeState.appendLogMessage("[PREVIEW] ERROR code=" + secondaryLayerCount?.["code"] + " message=" + (secondaryLayerCount?.["message"] || '-'));
          }), videoEl.style.touchAction = "pan-y", videoEl.src = sharedRuntimeState.timelinePixelsPerSec;
          let divEl = document.createElement("div");
          divEl.className = "mono";
          let secondaryStrideBytes = secondarySampleCount.codec === "h265" ? "H.265" : "H.264";
          divEl.textContent = "preview file hasil ekspor (MP4/" + secondaryStrideBytes + " + AAC, " + secondarySampleCount.audio.channels + "ch " + secondarySampleCount.audio.sampleRate + "Hz)", sharedRuntimeState.activeViewportBox.appendChild(videoEl), sharedRuntimeState.activeViewportBox.appendChild(divEl);
        }
        sharedRuntimeState.activeViewportBox.appendChild(linkEl), sharedRuntimeState.activeAudioTracks = "success", pendingDockEl("selesai: " + secondarySampleCount.frames + " frame, " + primaryCursorPos(secondarySampleCount.blob.size) + ', ' + secondaryErrorList(secondaryCommitFn) + "\nfile: " + secondarySampleCount.width + 'x' + secondarySampleCount.height + " @ " + secondarySampleCount.fps + "fps, " + (secondarySampleCount.bitrate ? (secondarySampleCount.bitrate / 1000000).toFixed(1) + " Mbps" : '-') + " (diminta " + secondaryByteOffset + 'x' + secondaryByteCount + ')' + (secondarySampleCount.profile ? "\nper frame: seek video " + secondarySampleCount.profile.prepare.toFixed(0) + " ms | render " + secondarySampleCount.profile.render.toFixed(0) + " | ambil+encode " + secondarySampleCount.profile.encode.toFixed(0) + " | antre " + secondarySampleCount.profile.queue.toFixed(0) : '') + ("\ntrack audio: " + (secondarySampleCount.audio ? "AAC " + secondarySampleCount.audio.channels + "ch " + secondarySampleCount.audio.sampleRate + 'Hz' : "tidak ada") + "\nrata-rata " + (secondaryCommitFn / secondarySampleCount.frames).toFixed(1) + " ms/frame (" + (secondarySampleCount.frames / (secondaryCommitFn / 1000)).toFixed(1) + " frame/detik saat ekspor)\n" + join2(primaryEndMs))), secondarySampleCount.profile && sharedRuntimeState.appendLogMessage("[EXPORT] Profil per frame (ms): " + JSON.stringify(secondarySampleCount.profile, (a, b) => typeof b == "number" ? Math.round(b) : b) + "; file " + secondarySampleCount.width + 'x' + secondarySampleCount.height), sharedRuntimeState.appendLogMessage("[EXPORT] Selesai: " + secondarySampleCount.frames + " frame, " + primaryCursorPos(secondarySampleCount.blob.size) + ", codec " + secondarySampleCount.codec + ", mode " + secondarySampleCount.mode + ", audio " + (secondarySampleCount.audio ? "AAC" : "tidak ada") + ', ' + secondaryErrorList(secondaryCommitFn) + '.');
        try {
          if (window.__MC_INTERNAL) {
            window.__MC_INTERNAL._lastExport = {
              blob: secondarySampleCount.blob,
              url: sharedRuntimeState.timelinePixelsPerSec,
              filename: secondaryPassCount,
              frames: secondarySampleCount.frames,
              width: secondarySampleCount.width,
              height: secondarySampleCount.height,
              fps: secondarySampleCount.fps,
              bitrate: secondarySampleCount.bitrate,
              codec: secondarySampleCount.codec,
              duration: (sharedRuntimeState.activeScene?.totalTime || 0) / 1000
            };
          }
          window.dispatchEvent(new CustomEvent("mc-export-complete", {
            detail: {
              blob: secondarySampleCount.blob,
              url: sharedRuntimeState.timelinePixelsPerSec,
              filename: secondaryPassCount,
              frames: secondarySampleCount.frames,
              width: secondarySampleCount.width,
              height: secondarySampleCount.height,
              fps: secondarySampleCount.fps,
              bitrate: secondarySampleCount.bitrate,
              codec: secondarySampleCount.codec,
              duration: (sharedRuntimeState.activeScene?.totalTime || 0) / 1000
            }
          }));
        } catch(e){}
      }
    }
  } catch (secondarySampleCount) {
    sharedRuntimeState.activeAudioTracks = sharedRuntimeState.timelineContentWidth ? "cancelled" : "failed", sharedRuntimeState.playheadLineEl = secondarySampleCount.message, secondarySampleCount.audioFailure ? (pendingDockEl("GAGAL (audio): " + secondarySampleCount.message), sharedRuntimeState.appendLogMessage("[EXPORT] Audio gagal -> ekspor dibatalkan: " + secondarySampleCount.message), sharedRuntimeState.pendingScrollOffset("Audio diminta, tetapi gagal diproses. Ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.\n\n" + secondarySampleCount.message)) : sharedRuntimeState.timelineContentWidth ? (pendingDockEl("dibatalkan: " + secondarySampleCount.message), sharedRuntimeState.appendLogMessage("[EXPORT] Dibatalkan: " + secondarySampleCount.message)) : (pendingDockEl("GAGAL: " + secondarySampleCount.message), sharedRuntimeState.appendLogMessage("[EXPORT] Gagal: " + secondarySampleCount.message), sharedRuntimeState.pendingScrollOffset("Ekspor gagal: " + secondarySampleCount.message));
    try {
      window.dispatchEvent(new CustomEvent("mc-export-error", { detail: { message: secondarySampleCount.message || String(secondarySampleCount) } }));
    } catch(e){}
  } finally {
    sharedRuntimeState.pendingAudioBuf(), sharedRuntimeState.timelineTracksEl = false, sharedRuntimeState.activeLayerCount("export"), sharedRuntimeState.activeStateMap.disabled = false, sharedRuntimeState.renderEngine.directVideoEnabled = secondaryColIndex, sharedRuntimeState.renderEngine.setMediaMode("preview"), sharedRuntimeState.renderEngine.pauseMedia(), sharedRuntimeState.renderEngine.setResolution(secondaryNotifyFn), sharedRuntimeState.getPos(), sharedRuntimeState.isDirty = true, sharedRuntimeState.pendingExportCfg.textContent = sharedRuntimeState.renderEngine.workWidth + 'x' + sharedRuntimeState.renderEngine.workHeight + " (canvas " + sharedRuntimeState.stageCanvasEl.width + 'x' + sharedRuntimeState.stageCanvasEl.height + ')';
  }
}
sharedRuntimeState.activeResolveFn.addEventListener("change", a => {
  let primaryEndMs = [...a.target.files];
  if (a.target.value = '', !sharedRuntimeState.renderEngine) {
    sharedRuntimeState.appendLogMessage("[IMPORT] Harap tunggu renderer selesai diinisialisasi.");
    return;
  }
  sharedRuntimeState.activeDepthLevel(primaryEndMs).catch(secondaryCanvasCtx => sharedRuntimeState.appendLogMessage("[IMPORT] " + secondaryCanvasCtx.message));
}), sharedRuntimeState.activeKeyframeRec.addEventListener("change", a => {
  let primaryEndMs = [...a.target.files];
  a.target.value = '', sharedRuntimeState.pendingPlayState(primaryEndMs).catch(secondaryCanvasCtx => sharedRuntimeState.appendLogMessage("[IMPORT] " + secondaryCanvasCtx.message));
}), sharedRuntimeState.activeLoopState.addEventListener("change", () => {
  sharedRuntimeState.activeTrackEl(Number(sharedRuntimeState.activeLoopState.value), []).catch(a => sharedRuntimeState.appendLogMessage("[IMPORT] " + a.message));
}), sharedRuntimeState.activeStrideBytes.addEventListener("click", () => {
  sharedRuntimeState.activeStatusEl().catch(a => sharedRuntimeState.appendLogMessage("[IMPORT] " + a.message));
}), sharedRuntimeState.activeNotifyFn.addEventListener("click", () => sharedRuntimeState.loadTikTokMedia()), sharedRuntimeState.activeCleanupFn.addEventListener("click", () => sharedRuntimeState.activePassIndex()), sharedRuntimeState.layerInspectorEl.addEventListener("change", () => sharedRuntimeState.activePassIndex(sharedRuntimeState.layerInspectorEl.value)), sharedRuntimeState.pendingTileSize.addEventListener("click", () => sharedRuntimeState.pendingDirtyFlag()), sharedRuntimeState.audioMasterGain.addEventListener("keydown", a => {
  a.key === "Enter" && sharedRuntimeState.pendingDirtyFlag();
}), document.getElementById("tl-bm").addEventListener("click", () => sharedRuntimeState.activeMatrixBuf()), document.getElementById("tl-bm-next").addEventListener("click", () => sharedRuntimeState.activePanelEl(1)), document.getElementById("tl-bm-prev").addEventListener("click", () => sharedRuntimeState.activePanelEl(-1)), sharedRuntimeState.activeMuteState.addEventListener("click", () => sharedRuntimeState.loadDriveMedia()), sharedRuntimeState.driveLinkInputEl.addEventListener("keydown", a => {
  a.key === "Enter" && sharedRuntimeState.loadDriveMedia();
});
function primaryChildNode(a, b) {
  if (!a) return;
  let secondaryNotifyFn = a.getAttribute("data-default") ?? b;
  a.value = String(secondaryNotifyFn ?? a.min), a.dispatchEvent(new Event("input", {
    bubbles: true
  }));
}
document.querySelectorAll(".range-reset[data-reset]").forEach(a => {
  a.addEventListener("click", () => primaryChildNode(document.getElementById(a.dataset.reset), a.dataset.default));
}), document.getElementById("seekReset").addEventListener("click", () => {
  pendingOverlayEl(0), primaryShapeDef(false);
});
var Ul = document.getElementById("expBitrateLabel");
function computeFn() {
  let secondaryNotifyFn = Number(sharedRuntimeState.exportCancelBtn.value) || 0.08,
    secondaryCancelFn = secondaryNotifyFn <= 0.05 ? "Burik Enteng" : secondaryNotifyFn <= 0.1 ? "Hemat" : secondaryNotifyFn <= 0.2 ? "Rendah" : secondaryNotifyFn <= 0.35 ? "Sedang" : secondaryNotifyFn <= 0.5 ? "Lumayan" : secondaryNotifyFn <= 0.75 ? "Jernih" : secondaryNotifyFn <= 1 ? "Makan Memory" : secondaryNotifyFn <= 1.25 ? "Boros Memory" : secondaryNotifyFn <= 1.5 ? "Ketinggian" : secondaryNotifyFn <= 2 ? "Ekstrem" : "File Jumbo";
  Ul.textContent = secondaryCancelFn + ' (' + secondaryNotifyFn.toFixed(2) + '×)';
}
sharedRuntimeState.exportCancelBtn.addEventListener("input", computeFn), computeFn();
var me = document.getElementById("expStartSec"),
  he = document.getElementById("expEndSec"),
  Ao = document.getElementById("expStartSecLabel"),
  Co = document.getElementById("expEndSecLabel");
function secondaryKeyframeRec() {
  if (!sharedRuntimeState.activeScene) return;
  let secondaryNotifyFn = sharedRuntimeState.activeScene.totalTime / 1000;
  me && (me.max = secondaryNotifyFn, me.step = Math.max(0.01, secondaryNotifyFn / 1000).toFixed(3)), he && (he.max = secondaryNotifyFn, he.step = Math.max(0.01, secondaryNotifyFn / 1000).toFixed(3), he.value = secondaryNotifyFn), secondaryIndexMap();
}
function secondaryIndexMap() {
  let secondaryNotifyFn = sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.totalTime / 1000 || 0,
    secondaryCancelFn = Number(me?.["value"]) || 0,
    secondaryCharOffset = Number(he?.["value"]) || secondaryNotifyFn;
  Ao && (Ao.textContent = secondaryCancelFn.toFixed(1) + ' s'), Co && (Co.textContent = secondaryCharOffset >= secondaryNotifyFn - 0.05 ? "full" : secondaryCharOffset.toFixed(1) + ' s'), me && sharedRuntimeState.syncRangeInputFill(me), he && sharedRuntimeState.syncRangeInputFill(he);
}
me?.["addEventListener"]("input", () => {
  he && Number(me.value) >= Number(he.value) && (me.value = Math.max(0, Number(he.value) - 0.1)), secondaryIndexMap();
}), he?.["addEventListener"]("input", () => {
  me && Number(he.value) <= Number(me.value) && (he.value = Math.min(Number(me.max) || 100, Number(me.value) + 0.1)), secondaryIndexMap();
}), document.getElementById("expStartReset")?.["addEventListener"]("click", () => {
  me && (me.value = 0, secondaryIndexMap());
}), document.getElementById("expEndReset")?.["addEventListener"]("click", () => {
  let secondaryNotifyFn = sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.totalTime / 1000 || 100;
  he && (he.value = secondaryNotifyFn, secondaryIndexMap());
});
function trackItem(a) {
  sharedRuntimeState.activeScene && pendingOverlayEl(Math.max(0, Math.min(sharedRuntimeState.activeScene.totalTime, sharedRuntimeState.playheadTimeMs + a)));
}

  defineRuntimeProperty('isRenderLoopIdle', () => os, v => { os = v; });
  registerRuntimeExports({ pendingFontEntry: entryList, activeThumbEl: primaryLabelEl, loadPresetFromUrl: viewportBox, pendingActiveItem: secondaryZoomRatio, updatePlayheadCursor: cursorPos, activeColorRgba: primaryShapeDef, seekPlayheadMs: pendingOverlayEl, activeRowIndex: retryCount, pendingShapeDef: thumbEl, pendingChildNode: secondaryKeyframeRec, pendingShaderProg: trackItem });
}
