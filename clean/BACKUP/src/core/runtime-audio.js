import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { evaluateChannel, EFFECT_PARAM_GLSL_TYPES } from './geometry.js';

export function initRuntimeAudio() {
function frameData() {
  let audioRows = document.getElementById("audioRows");
  if (!audioRows) return;
  audioRows.innerHTML = '';
  let primaryEndMs = [];
  sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.audio && sharedRuntimeState.activeScene.audio.length ? sharedRuntimeState.activeScene.audio.forEach((a, b) => {
    primaryEndMs.push({
      id: a.id || "audio-" + b,
      label: a.label || "Track Audio " + (b + 1),
      src: a.src,
      startTime: a.startTime,
      endTime: a.endTime,
      inTime: a.inTime || 0
    });
  }) : primaryEndMs.push({
    id: "main-audio",
    label: "Audio utama",
    src: sharedRuntimeState.activeCursorPos,
    startTime: 0,
    endTime: sharedRuntimeState.activeScene ? sharedRuntimeState.activeScene.totalTime : 0
  }), primaryEndMs.forEach((a, b) => {
    let {
      url: primaryEntryList,
      name: primaryColumnEl
    } = sharedRuntimeState.activeDirtyFlag(a);
    !sharedRuntimeState.pendingBlendSpec.has(a.id) && primaryColumnEl && sharedRuntimeState.pendingBlendSpec.set(a.id, primaryColumnEl);
    let divEl = document.createElement("div");
    divEl.className = "track";
    let divEl2 = document.createElement("div");
    divEl2.className = "track-head";
    let spanEl = document.createElement("span");
    spanEl.className = "badge audio", spanEl.textContent = "Audio " + (b + 1);
    let strongEl = document.createElement("strong");
    strongEl.textContent = a.label, strongEl.title = a.label;
    let spanEl2 = document.createElement("span");
    spanEl2.className = "track-time", spanEl2.textContent = (a.startTime / 1000).toFixed(1) + "s - " + (a.endTime / 1000).toFixed(1) + 's', divEl2.appendChild(spanEl), divEl2.appendChild(strongEl), divEl2.appendChild(spanEl2);
    let selectEl = document.createElement("select");
    selectEl.setAttribute("aria-label", "File audio untuk track " + (b + 1));
    for (let secondaryNotifyFn of sharedRuntimeState.mediaSlotListEl) {
      let optionEl = document.createElement("option");
      optionEl.value = secondaryNotifyFn.name, optionEl.textContent = secondaryNotifyFn.name, selectEl.appendChild(optionEl);
    }
    selectEl.value = sharedRuntimeState.pendingBlendSpec.get(a.id) || sharedRuntimeState.mediaSlotListEl[0]?.["name"] || '', selectEl.addEventListener("change", () => {
      let secondaryNotifyFn = selectEl.value;
      sharedRuntimeState.pendingBlendSpec.set(a.id, secondaryNotifyFn), sharedRuntimeState.activeToolbarEl(), sharedRuntimeState.showRuntimeToast({
        force: true
      }), sharedRuntimeState.appendLogMessage("[AUDIO] Layer Audio " + (b + 1) + " (\"" + a.label + "\") menggunakan: " + secondaryNotifyFn);
    });
    let labelEl = document.createElement("label");
    labelEl.className = "btn sm", labelEl.innerHTML = sharedRuntimeState.iconMarkupMap.upload + "<span>Unggah audio baru</span>";
    let inputEl = document.createElement("input");
    inputEl.type = "file", inputEl.accept = "audio/*,video/*", inputEl.hidden = true, inputEl.addEventListener("change", secondaryCanvasCtx => {
      let secondaryNotifyFn = secondaryCanvasCtx.target.files[0];
      secondaryCanvasCtx.target.value = '', secondaryNotifyFn && (sharedRuntimeState.pendingBlendSpec.set(a.id, secondaryNotifyFn.name), sharedRuntimeState.activeAudioBuf(secondaryNotifyFn), sharedRuntimeState.appendLogMessage("[AUDIO] Layer Audio " + (b + 1) + " (\"" + a.label + "\") diganti file: " + secondaryNotifyFn.name));
    }), labelEl.appendChild(inputEl), divEl.appendChild(divEl2), divEl.appendChild(selectEl), divEl.appendChild(labelEl), audioRows.appendChild(divEl);
  }), sharedRuntimeState.isSimpleMode && sharedRuntimeState.activeCharOffset(primaryEndMs);
}
var dt = 112,
  ht = {
    image: {
      bg: "#1f6f9f",
      text: "#a6e3ff"
    },
    video: {
      bg: "#2d5fb0",
      text: "#b7d0ff"
    },
    audio: {
      bg: "#2a7a4b",
      text: "#a8f0c8"
    },
    text: {
      bg: "#7245a3",
      text: "#e2c6ff"
    },
    shape: {
      bg: "#3d4f9a",
      text: "#c1ceff"
    },
    camera: {
      bg: "#8c4414",
      text: "#ffd2b3"
    },
    embedScene: {
      bg: "#8a6a1f",
      text: "#ffe2a0"
    },
    default: {
      bg: "#3a3f55",
      text: "#c9cde0"
    }
  };
function sort(a, b, c) {
  let formatFn = Math.max(1, c - b),
    set = new Set(),
    primaryIndexMap = secondaryCanvasCtx => {
      if (!(!secondaryCanvasCtx || !Array.isArray(secondaryCanvasCtx.kfs))) {
        for (let secondaryCancelFn of secondaryCanvasCtx.kfs) Number.isFinite(secondaryCancelFn.t) && set.add(Math.round(b + secondaryCancelFn.t * formatFn));
      }
    },
    secondaryNotifyFn = a.transform || {};
  primaryIndexMap(secondaryNotifyFn.location), primaryIndexMap(secondaryNotifyFn.scale), primaryIndexMap(secondaryNotifyFn.rotation), primaryIndexMap(secondaryNotifyFn.opacity), primaryIndexMap(a.size), primaryIndexMap(a.startAngle), primaryIndexMap(a.endAngle);
  for (let secondaryCancelFn of a.effects || []) for (let secondaryCharOffset of secondaryCancelFn.params || []) primaryIndexMap(secondaryCharOffset.channel);
  return [...set].sort((secondaryCanvasCtx, activeLayerItem) => secondaryCanvasCtx - activeLayerItem);
}
function secondaryComputeFn(a) {
  let primaryIndexMap = secondaryCanvasCtx => Math.max(0, Math.min(255, Math.round((Number(secondaryCanvasCtx) || 0) * 255))).toString(16).padStart(2, '0');
  return '#' + primaryIndexMap(a[0]) + primaryIndexMap(a[1]) + primaryIndexMap(a[2]) + (a[3] === void 0 ? 'ff' : primaryIndexMap(a[3]));
}
function texHandle(a) {
  let secondaryNotifyFn = a.fillVideo || a.fillImage || a.src || '';
  if (secondaryNotifyFn && sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.images && sharedRuntimeState.renderEngine.images.get) {
    let secondaryOffsetVec = sharedRuntimeState.renderEngine.images.get(secondaryNotifyFn);
    if (secondaryOffsetVec) return secondaryOffsetVec;
  }
  return secondaryNotifyFn ? '' : a.tag === "camera" ? "camera" : a.tag === "text" ? "text" : secondaryPitchFlag(a) ? "group" : a.fillColor && a.fillColor.length >= 3 ? secondaryComputeFn(a.fillColor) : '';
}
var gi = [],
  nl = 26,
  il = 24;
function primaryFontEntry(a, b) {
  let secondaryNotifyFn = a.getContext && a.getContext('2d');
  if (!secondaryNotifyFn) return;
  let secondaryCancelFn = a.width,
    secondaryCharOffset = a.height;
  if (secondaryNotifyFn.clearRect(0, 0, secondaryCancelFn, secondaryCharOffset), typeof b == "string" && b !== "text" && b !== "group" && b !== "camera" && b.charAt(0) === '#') {
    secondaryNotifyFn.fillStyle = b, secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset), secondaryNotifyFn.strokeStyle = "rgba(255,255,255,.2)", secondaryNotifyFn.strokeRect(2.5, 2.5, secondaryCancelFn - 5, secondaryCharOffset - 5);
    return;
  }
  if (b === "camera") {
    secondaryNotifyFn.fillStyle = "#2d1607", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset);
    secondaryNotifyFn.fillStyle = "#ff9a3c", secondaryNotifyFn.beginPath();
    secondaryNotifyFn.roundRect ? secondaryNotifyFn.roundRect(4, 7, 11, 10, 2) : secondaryNotifyFn.rect(4, 7, 11, 10);
    secondaryNotifyFn.fill();
    secondaryNotifyFn.beginPath(), secondaryNotifyFn.moveTo(16, 9.5), secondaryNotifyFn.lineTo(21, 7), secondaryNotifyFn.lineTo(21, 17), secondaryNotifyFn.lineTo(16, 14.5), secondaryNotifyFn.closePath(), secondaryNotifyFn.fill();
    return;
  }
  if (b === "text" || b === "group") {
    secondaryNotifyFn.fillStyle = "#1a1f2c", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset), secondaryNotifyFn.fillStyle = "#c8d0e8", secondaryNotifyFn.font = "bold 12px ui-sans-serif, system-ui", secondaryNotifyFn.textBaseline = "middle", secondaryNotifyFn.fillText(b === "text" ? 'T' : 'es', b === "text" ? 9 : 6, secondaryCharOffset / 2 + 1);
    return;
  }
  if (!b || typeof b != "object") {
    secondaryNotifyFn.fillStyle = "#12151d", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset);
    return;
  }
  let secondaryCleanupFn = b.videoWidth || b.naturalWidth || b.width || 0,
    secondarySlotIndex = b.videoHeight || b.naturalHeight || b.height || 0;
  if (!secondaryCleanupFn || !secondarySlotIndex) {
    secondaryNotifyFn.fillStyle = "#12151d", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset);
    return;
  }
  let formatFn = Math.max(secondaryCancelFn / secondaryCleanupFn, secondaryCharOffset / secondarySlotIndex),
    secondaryDeltaMs = secondaryCleanupFn * formatFn,
    secondaryRateVal = secondarySlotIndex * formatFn;
  try {
    secondaryNotifyFn.drawImage(b, (secondaryCancelFn - secondaryDeltaMs) / 2, (secondaryCharOffset - secondaryRateVal) / 2, secondaryDeltaMs, secondaryRateVal);
  } catch {
    secondaryNotifyFn.fillStyle = "#12151d", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset);
  }
}
function pendingOptionList(a) {
  let toLowerCase = (a.fillType || '').toLowerCase(),
    toLowerCase2 = (a.tag || '').toLowerCase();
  return toLowerCase2 === "camera" ? ht.camera : toLowerCase2 === "audio" || toLowerCase === "audio" ? ht.audio : toLowerCase === "image" || toLowerCase === "photo" ? ht.image : toLowerCase === "video" ? ht.video : toLowerCase2 === "text" ? ht.text : toLowerCase2 === "embedscene" ? ht.embedScene : toLowerCase2 === "shape" ? ht.shape : ht.default;
}
var je = 3,
  Bn = false,
  yt = null,
  ri = false,
  te = a => String(a).replace(/[&<>"']/g, secondaryCanvasCtx => ({
    '&': "&amp;",
    '<': "&lt;",
    '>': "&gt;",
    '\x22': "&quot;",
    '\x27': "&#39;"
  })[secondaryCanvasCtx]),
  Nn = (a, b) => String(a.id || b);
function toolbarEl() {
  return je / 100;
}
function getEl() {
  return document.getElementById("timeline-body");
}
function strideBytes(a) {
  return !!(sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.hiddenLayers && sharedRuntimeState.renderEngine.hiddenLayers.has(a.id));
}
function secondaryCursorPos(a, b) {
  je = Math.min(20, Math.max(0.2, a)), b && (Bn = true);
  let tlZoom = document.getElementById("tl-zoom");
  tlZoom.value = String(je), sharedRuntimeState.syncRangeInputFill(tlZoom), document.getElementById("tl-zoom-label").textContent = je.toFixed(1) + 'x', sharedRuntimeState.activeScene && sharedRuntimeState.renderTimeline();
}
function secondaryWarningList() {
  let primaryEntryList = getEl();
  if (!sharedRuntimeState.activeScene || !primaryEntryList || primaryEntryList.clientWidth < 160) return false;
  let secondaryNotifyFn = primaryEntryList.clientWidth - dt - 6;
  return Bn = false, secondaryCursorPos(secondaryNotifyFn / Math.max(1, sharedRuntimeState.activeScene.totalTime / 100), false), true;
}
function scaleVal(a) {
  !sharedRuntimeState.activeScene || !sharedRuntimeState.renderEngine || !Bn && secondaryWarningList() || (sharedRuntimeState.renderTimeline(), a && _n());
}
function _n() {
  let primaryEntryList = getEl();
  if (!primaryEntryList || primaryEntryList.clientWidth < 40) return;
  let secondaryNotifyFn = dt + Math.round(sharedRuntimeState.playheadTimeMs * toolbarEl());
  (secondaryNotifyFn < primaryEntryList.scrollLeft + dt || secondaryNotifyFn > primaryEntryList.scrollLeft + primaryEntryList.clientWidth - 16) && (primaryEntryList.scrollLeft = Math.max(0, secondaryNotifyFn - dt - 32));
}
function primaryBoundsBox() {
  let primaryCommitFn = secondaryLoopState().layers.map((a, b) => ({
    layer: a,
    key: Nn(a, b)
  })).filter(a => secondaryPitchFlag(a.layer)).map(a => a.key);
  if (!primaryCommitFn.length) return false;
  let some2 = primaryCommitFn.some(a => !Ie.has(a));
  return primaryCommitFn.forEach(a => {
    some2 ? Ie.add(a) : Ie.delete(a);
  }), sharedRuntimeState.renderTimeline(), some2;
}
function pendingStageEl(a) {
  let tlGroups = document.getElementById("tl-groups");
  if (!tlGroups) return;
  let primaryCommitFn = (a || []).filter(secondaryPitchFlag);
  if (tlGroups.hidden = primaryCommitFn.length === 0, !primaryCommitFn.length) return;
  let every = primaryCommitFn.every((secondaryCanvasCtx, b) => Ie.has(Nn(secondaryCanvasCtx, (a || []).indexOf(secondaryCanvasCtx))));
  tlGroups.textContent = every ? "Tutup Semua Grup" : "Buka Semua Grup", tlGroups.title = every ? "Kembali " + primaryCommitFn.length + " grup ke tampilan ringkas" : "Tampilkan isi " + primaryCommitFn.length + " grup sekaligus", tlGroups.classList.toggle('SIMPLEX_PERM_TABLE', every);
}
function dockEl() {
  let layerInfo = document.getElementById("layer-info");
  layerInfo && (layerInfo.innerHTML = "<div class=\"empty\">Ketuk blok layer untuk melihat detail dan preview medianya.</div>");
}
function primaryDirtyFlag(a) {
  if (sharedRuntimeState.renderEngine) {
    sharedRuntimeState.renderEngine.hiddenLayers || (sharedRuntimeState.renderEngine.hiddenLayers = new Set()), sharedRuntimeState.renderEngine.hiddenLayers.has(a.id) ? sharedRuntimeState.renderEngine.hiddenLayers.delete(a.id) : sharedRuntimeState.renderEngine.hiddenLayers.add(a.id);
    try {
      sharedRuntimeState.showRuntimeToast();
    } catch {}
    sharedRuntimeState.renderTimeline(), sharedRuntimeState.isDirty = true;
  }
}
function primaryLayerItem(a, b) {
  yt = a ? Nn(a, b) : null, sharedRuntimeState.renderEngine && (sharedRuntimeState.renderEngine.debugSelectedLayerId = a ? a.id : null), document.querySelectorAll(".tl-block").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.toggle("tl-selected", yt && secondaryCanvasCtx.dataset.key === yt)), document.querySelectorAll(".tl-label").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.toggle("sel", yt && secondaryCanvasCtx.dataset.key === yt)), document.querySelectorAll(".st-row").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.toggle("st-sel", yt && secondaryCanvasCtx.dataset.key === yt));
  if (a) sharedRuntimeState.inspectLayerDetails(a, b, a.ce || 0); else dockEl();
  sharedRuntimeState.isDirty = true;
  try { if (typeof window.mcOnLayerSelected === "function") window.mcOnLayerSelected(a); } catch (e) {}
}
var be = [],
  kn = [];
function secondaryScaleVal() {
  be = [...new Set(be.map(a => Math.round(Number(a) || 0)).filter(a => a >= 0))].sort((a, b) => a - b);
}
function secondaryLookupMap() {
  be = (sharedRuntimeState.activeScene && Array.isArray(sharedRuntimeState.activeScene.bookmarks) ? sharedRuntimeState.activeScene.bookmarks : []).slice(), secondaryScaleVal();
}
function canvasCtx(a) {
  let secondaryNotifyFn = a / 1000,
    floor = Math.floor(secondaryNotifyFn / 60);
  return floor ? floor + ':' + String(Math.floor(secondaryNotifyFn % 60)).padStart(2, '0') + '.' + String(Math.round(secondaryNotifyFn % 1 * 100)).padStart(2, '0') : secondaryNotifyFn.toFixed(2) + 's';
}
function primaryScaleVal() {
  if (!sharedRuntimeState.activeScene) return false;
  let round = Math.round(sharedRuntimeState.playheadTimeMs),
    findIndex = be.findIndex(a => Math.abs(a - round) < 60);
  if (findIndex >= 0) be.splice(findIndex, 1);
  else be.push(round);
  secondaryScaleVal();
  if (sharedRuntimeState.activeScene) sharedRuntimeState.activeScene.bookmarks = be.slice();
  blendSpec();
  sharedRuntimeState.appendLogMessage(findIndex >= 0 ? "[BOOKMARK] Penanda " + canvasCtx(round) + " dihapus (" + be.length + " tersisa)." : "[BOOKMARK] Penanda " + canvasCtx(round) + " dibuat (" + be.length + " total).");
  return true;
}
function jumpPrevKeyframeOrBookmark(layer) {
  if (!sharedRuntimeState.activeScene) return false;
  const points = new Set([0]);
  for (const b of be) points.add(b);
  const l = layer || (typeof sharedRuntimeState.mcLayerCur === "function" ? sharedRuntimeState.mcLayerCur() : null);
  if (l) {
    points.add(l.startTime || 0);
    if (l.endTime != null) points.add(l.endTime);
    const kfs = sort(l, l.startTime || 0, l.endTime != null ? l.endTime : sharedRuntimeState.activeScene.totalTime);
    for (const k of kfs) points.add(k);
  } else if (sharedRuntimeState.activeScene.layers) {
    for (const lyr of sharedRuntimeState.activeScene.layers) {
      points.add(lyr.startTime || 0);
      if (lyr.endTime != null) points.add(lyr.endTime);
    }
  }
  const sorted = [...points].filter(p => p < sharedRuntimeState.playheadTimeMs - 20).sort((a, b) => b - a);
  const target = sorted.length ? sorted[0] : 0;
  sharedRuntimeState.seekPlayheadMs(target);
  _n();
  return true;
}
function jumpNextKeyframeOrBookmark(layer) {
  if (!sharedRuntimeState.activeScene) return false;
  const points = new Set([sharedRuntimeState.activeScene.totalTime || 0]);
  for (const b of be) points.add(b);
  const l = layer || (typeof sharedRuntimeState.mcLayerCur === "function" ? sharedRuntimeState.mcLayerCur() : null);
  if (l) {
    points.add(l.startTime || 0);
    if (l.endTime != null) points.add(l.endTime);
    const kfs = sort(l, l.startTime || 0, l.endTime != null ? l.endTime : sharedRuntimeState.activeScene.totalTime);
    for (const k of kfs) points.add(k);
  } else if (sharedRuntimeState.activeScene.layers) {
    for (const lyr of sharedRuntimeState.activeScene.layers) {
      points.add(lyr.startTime || 0);
      if (lyr.endTime != null) points.add(lyr.endTime);
    }
  }
  const sorted = [...points].filter(p => p > sharedRuntimeState.playheadTimeMs + 20).sort((a, b) => a - b);
  const target = sorted.length ? sorted[0] : (sharedRuntimeState.activeScene.totalTime || 0);
  sharedRuntimeState.seekPlayheadMs(target);
  _n();
  return true;
}
function pendingTrackEl(a) {
  return a > 0 ? jumpNextKeyframeOrBookmark() : jumpPrevKeyframeOrBookmark();
}
function blendSpec() {
  let timelineRuler = document.getElementById("timeline-ruler");
  let timelineTracks = document.getElementById("timeline-tracks");
  if (!timelineRuler) return;
  timelineRuler.querySelectorAll(".tl-bm-flag").forEach(a => a.remove());
  if (timelineTracks) timelineTracks.querySelectorAll(".tl-bm-line").forEach(a => a.remove());
  if (!sharedRuntimeState.activeScene) {
    kn = [];
    return;
  }
  let primaryEntryList = toolbarEl();
  kn = [];
  for (let secondaryNotifyFn of be) {
    let pxLeft = dt + Math.round(secondaryNotifyFn * primaryEntryList);
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "tl-bm-flag", buttonEl.style.left = pxLeft + 'px', buttonEl.dataset.time = canvasCtx(secondaryNotifyFn), buttonEl.dataset.ms = String(secondaryNotifyFn), buttonEl.title = "Ke " + canvasCtx(secondaryNotifyFn) + " - klik kanan untuk membuang penanda", buttonEl.setAttribute("aria-label", buttonEl.title), buttonEl.addEventListener("click", a => {
      a.stopPropagation(), sharedRuntimeState.seekPlayheadMs(secondaryNotifyFn), _n();
    }), buttonEl.addEventListener("contextmenu", a => {
      a.preventDefault(), a.stopPropagation();
      let indexOf = be.indexOf(secondaryNotifyFn);
      indexOf >= 0 && be.splice(indexOf, 1);
      if (sharedRuntimeState.activeScene) sharedRuntimeState.activeScene.bookmarks = be.slice();
      blendSpec();
      sharedRuntimeState.appendLogMessage("[BOOKMARK] Penanda " + canvasCtx(secondaryNotifyFn) + " dihapus.");
    }), timelineRuler.appendChild(buttonEl), kn.push(buttonEl);

    if (timelineTracks) {
      let lineEl = document.createElement("div");
      lineEl.className = "tl-bm-line";
      lineEl.style.left = pxLeft + 'px';
      lineEl.dataset.ms = String(secondaryNotifyFn);
      timelineTracks.appendChild(lineEl);
    }
  }
  primaryActiveItem();
  if (typeof window.mcOnBookmarksChanged === "function") window.mcOnBookmarksChanged(be, sharedRuntimeState.playheadTimeMs);
}
function primaryActiveItem() {
  let hasNear = false;
  for (let n = 0; n < kn.length; n++) {
    let secondaryNotifyFn = be[n];
    let isAct = secondaryNotifyFn !== void 0 && Math.abs(secondaryNotifyFn - sharedRuntimeState.playheadTimeMs) < 60;
    kn[n].classList.toggle("active", isAct);
    if (isAct) hasNear = true;
  }
  let timelineTracks = document.getElementById("timeline-tracks");
  if (timelineTracks) {
    timelineTracks.querySelectorAll(".tl-bm-line").forEach(line => {
      let ms = Number(line.dataset.ms);
      line.classList.toggle("active", Math.abs(ms - sharedRuntimeState.playheadTimeMs) < 60);
    });
  }
  if (typeof window.mcOnPlayheadBookmarkState === "function") window.mcOnPlayheadBookmarkState(hasNear, sharedRuntimeState.playheadTimeMs);
}
var wo = 0;
function sampleCount(a) {
  if (!gi.length) return;
  let now = performance.now();
  if (!(!a && now - wo < 250)) {
    wo = now;
    for (let secondaryNotifyFn of gi) secondaryNotifyFn.canvas.isConnected && primaryFontEntry(secondaryNotifyFn.canvas, secondaryNotifyFn.source);
  }
}
function renderWaveformSvgBars(layer, w, h) {
  let bars = [];
  const barSpacing = 4;
  const barWidth = 2.5;
  const count = Math.max(1, Math.floor(w / barSpacing));
  const midY = h / 2;
  let pendingButtonEl = (layer.id || "") + (layer.label || "") + (layer.src || "");
  let hash = 0;
  for (let i = 0; i < pendingButtonEl.length; i++) {
    hash = ((hash << 5) - hash) + pendingButtonEl.charCodeAt(i);
    hash |= 0;
  }
  for (let i = 0; i < count; i++) {
    let x = i * barSpacing + 1;
    let norm = (i / Math.max(1, count));
    let amplitude = 0.4;
    if (layer.peaks && layer.peaks.length > 0) {
      let pIdx = Math.floor(norm * layer.peaks.length);
      amplitude = Math.max(0.12, Math.min(1, layer.peaks[pIdx] || 0.12));
    } else {
      let s1 = Math.sin(norm * 18.0 + hash * 0.1);
      let s2 = Math.cos(norm * 42.0 + hash * 0.05);
      let s3 = Math.sin(norm * 90.0 + (i % 7));
      amplitude = Math.abs(s1 * 0.45 + s2 * 0.35 + s3 * 0.2);
      let env = Math.sin(Math.min(1, Math.max(0, norm)) * Math.PI);
      amplitude = Math.min(1, Math.max(0.12, amplitude * (0.4 + 0.6 * env)));
    }
    let barH = Math.max(3, Math.round(amplitude * (h - 6)));
    let y = Math.round(midY - barH / 2);
    bars.push(`<rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="1.2" fill="#00ffa8" opacity="0.85" />`);
  }
  return bars.join("");
}
function decodeAudioPeaks(layer, url) {
  if (!url || layer.peaks) return;
  try {
    if (!window.__MC_AUDIO_CTX) {
      const ACtx = window.AudioContext || window.webkitAudioContext;
      if (ACtx) window.__MC_AUDIO_CTX = new ACtx();
    }
    const actx = window.__MC_AUDIO_CTX;
    if (!actx) return;
    fetch(url)
      .then(res => res.arrayBuffer())
      .then(buf => actx.decodeAudioData(buf))
      .then(audioBuf => {
        const rawData = audioBuf.getChannelData(0);
        const samples = 120;
        const blockSize = Math.floor(rawData.length / samples);
        const peaks = [];
        for (let i = 0; i < samples; i++) {
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(rawData[i * blockSize + j]);
          }
          peaks.push(Math.min(1, (sum / blockSize) * 2.8));
        }
        layer.peaks = peaks;
        if (sharedRuntimeState.renderTimeline) sharedRuntimeState.renderTimeline();
      })
      .catch(() => {});
  } catch (e) {}
}
function exportCfg() {
  let timelineTracks = document.getElementById("timeline-tracks"),
    timelineInner = document.getElementById("timeline-inner"),
    layersCount = document.getElementById("layers-count");
  if (!timelineTracks || !timelineInner) return;
  secondaryHandlerFn(), timelineTracks.innerHTML = '';
  let primaryEntryList = secondaryLoopState(),
    secondaryNotifyFn = primaryEntryList.layers;
  if (!secondaryNotifyFn.length) {
    timelineTracks.innerHTML = "<div class=\"empty\">Scene ini tidak punya layer.</div>", layersCount && (layersCount.textContent = ''), dockEl();
    return;
  }
  gi = [];
  let secondaryCancelFn = sharedRuntimeState.activeScene.totalTime || 1;
  layersCount && (layersCount.textContent = secondaryNotifyFn.length + " layer" + (groupStack.length ? " (scene " + groupStack.length + ')' : '')), sharedRuntimeState.renderEngine && !sharedRuntimeState.renderEngine.hiddenLayers && (sharedRuntimeState.renderEngine.hiddenLayers = new Set());
  let primaryColumnEl = toolbarEl(),
    formatFn = Math.max(160, Math.round(secondaryCancelFn * primaryColumnEl));
  timelineInner.style.width = dt + formatFn + 'px';
  let reverse = [...secondaryNotifyFn].reverse(),
    secondaryCharOffset = null;
  function childNode(a, b, c, d) {
    let primaryOutputList = Nn(a, b),
      primaryFooterEl = strideBytes(a),
      secondaryCleanupFn = primaryOutputList === yt;
    secondaryCleanupFn && (secondaryCharOffset = {
      layer: a,
      xmlIndex: b
    }), a.ce = d;
    let divEl = document.createElement("div");
    divEl.className = "tl-track" + (c > 0 ? " tl-sub-track" : '');
    divEl.__layer = a;
    let divEl2 = document.createElement("div");
    divEl2.className = "tl-label" + (primaryFooterEl ? " tl-hidden" : '') + (secondaryCleanupFn ? " sel" : '') + (c > 0 ? " tl-sub-label" : ''), divEl2.dataset.key = primaryOutputList, divEl2.title = a.label || a.id || "Layer " + (b + 1), c > 0 && (divEl2.style.paddingLeft = c * 14 + 'px');
    let buttonEl = document.createElement("button");
    if (buttonEl.type = "button", buttonEl.className = "tl-eye" + (primaryFooterEl ? " off" : ''), buttonEl.setAttribute("aria-label", primaryFooterEl ? "Tampilkan layer" : "Sembunyikan layer"), buttonEl.innerHTML = primaryFooterEl ? sharedRuntimeState.iconMarkupMap.eyeOff : sharedRuntimeState.iconMarkupMap.eye, buttonEl.addEventListener("click", secondaryCanvasCtx => {
      secondaryCanvasCtx.stopPropagation(), primaryDirtyFlag(a);
    }), divEl2.appendChild(buttonEl), secondaryPitchFlag(a)) {
      let has = Ie.has(primaryOutputList),
        buttonEl2 = document.createElement("button");
      buttonEl2.type = "button", buttonEl2.className = "tl-chev" + (has ? '' : " closed"), buttonEl2.textContent = has ? '▾' : '▸', buttonEl2.title = has ? "Tutup isi grup" : "Lihat isi grup", buttonEl2.setAttribute("aria-label", buttonEl2.title), buttonEl2.addEventListener("click", secondaryCanvasCtx => {
        secondaryCanvasCtx.stopPropagation(), depthLevel(primaryOutputList);
      }), divEl2.appendChild(buttonEl2);
    }
    let spanEl = document.createElement("span");
    spanEl.className = "tl-thumb", spanEl.title = "Lihat isi layer di posisi ini";
    if (a.tag === "audio") {
      spanEl.innerHTML = `<img src="./icons/mc_audio.svg" style="width:18px;height:18px;filter:brightness(0) invert(1) drop-shadow(0 0 2px #00ffa8);" alt="Audio">`;
      spanEl.addEventListener("click", secondaryCanvasCtx => {
        secondaryCanvasCtx.stopPropagation(), sharedRuntimeState.activeSlotIndex(a, b), sharedRuntimeState.seekPlayheadMs(secondarySlotIndex);
      });
    } else {
      let canvasEl = document.createElement("canvas");
      canvasEl.width = nl, canvasEl.height = il, spanEl.appendChild(canvasEl);
      let primaryToolbarEl = texHandle(a);
      primaryFontEntry(canvasEl, primaryToolbarEl), primaryToolbarEl && typeof primaryToolbarEl == "object" && (canvasEl.dataset.thumb = "live", gi.push({
        canvas: canvasEl,
        source: primaryToolbarEl
      })), spanEl.addEventListener("click", secondaryCanvasCtx => {
        secondaryCanvasCtx.stopPropagation(), sharedRuntimeState.activeSlotIndex(a, b), sharedRuntimeState.seekPlayheadMs(secondarySlotIndex);
      });
    }
    divEl2.appendChild(spanEl);
    let spanEl2 = document.createElement("span");
    spanEl2.textContent = a.label || a.id || 'L' + (b + 1), divEl2.appendChild(spanEl2);
    let divEl3 = document.createElement("div");
    divEl3.className = "tl-canvas-area", divEl3.style.width = formatFn + 'px';
    let secondarySlotIndex = d + (a.startTime || 0),
      secondaryDeltaMs = d + (a.endTime || secondaryCancelFn),
      lookupMap = Math.max(0, secondaryDeltaMs - secondarySlotIndex),
      round = Math.round(secondarySlotIndex * primaryColumnEl),
      updateFn = Math.max(4, Math.round(lookupMap * primaryColumnEl)),
      primaryDockEl = pendingOptionList(a),
      divEl4 = document.createElement("div");
    divEl4.className = "tl-block" + (primaryFooterEl ? " tl-hidden-block" : '') + (secondaryCleanupFn ? " tl-selected" : '') + (c > 0 ? " tl-sub-block" : '') + (a.tag === "audio" ? " tl-audio-block" : ''), divEl4.dataset.key = primaryOutputList;
    let secondaryRateVal = c > 0 ? primaryDockEl.bg + 'bb' : primaryDockEl.bg;
    divEl4.style.cssText = "left:" + round + "px;width:" + updateFn + "px;background:" + secondaryRateVal + ";color:" + primaryDockEl.text + ';';
    let setDrop = secondaryCanvasCtx => {
        if (!secondaryCanvasCtx || !secondaryCanvasCtx.dataTransfer || ![...secondaryCanvasCtx.dataTransfer.types].includes("Files")) return;
        secondaryCanvasCtx.preventDefault(), secondaryCanvasCtx.dataTransfer.dropEffect = "copy", divEl.classList.add("tl-drop");
      },
      clearDrop = () => divEl.classList.remove("tl-drop"),
      dropReplace = secondaryCanvasCtx => {
        clearDrop(), sharedRuntimeState.inspectorToggleBtn = 0, document.body.classList.remove("dragging");
        if (!secondaryCanvasCtx || !secondaryCanvasCtx.dataTransfer) return;
        let files2 = [...(secondaryCanvasCtx.dataTransfer.files || [])];
        if (!files2.length || a.fillType !== "media") return;
        let uri2 = a.fillVideo || a.fillImage,
          slot2 = (sharedRuntimeState.activeScene.media || []).find(primaryFrameTime => primaryFrameTime.uri === uri2);
        if (!slot2) return;
        secondaryCanvasCtx.preventDefault(), secondaryCanvasCtx.stopPropagation(), sharedRuntimeState.replaceMediaForLayer(a, files2[0]);
      };
    for (let el of [divEl, divEl2, divEl4, spanEl]) el.addEventListener("dragover", setDrop), el.addEventListener("dragleave", clearDrop), el.addEventListener("drop", dropReplace);
    let secondaryGainVal = a.label || a.id || '';
    if (a.tag === "audio") {
      let durSec = Math.max(0, ((a.endTime || 0) - (a.startTime || 0)) / 1000);
      let mins = Math.floor(durSec / 60);
      let secs = Math.floor(durSec % 60);
      let timeStr = (mins < 10 ? "0" : "") + mins + ":" + (secs < 10 ? "0" : "") + secs;
      divEl4.innerHTML = `
        <div class="tl-audio-header">
          <span class="tl-audio-title">${te(secondaryRateVal)}</span>
          <span class="tl-audio-dur">[${timeStr}]</span>
        </div>
        <svg class="tl-audio-waveform-svg" viewBox="0 0 ${Math.max(50, updateFn)} 28" preserveAspectRatio="none">
          ${renderWaveformSvgBars(a, Math.max(50, updateFn), 28)}
        </svg>
      `;
      divEl4.title = `${secondaryRateVal} [${timeStr}]`;
      let { url: aUrl } = sharedRuntimeState.activeDirtyFlag(a);
      if (aUrl && !a.peaks) decodeAudioPeaks(a, aUrl);
    } else {
      updateFn > 28 ? divEl4.textContent = secondaryGainVal : divEl4.title = secondaryGainVal;
    }
    let primaryStageEl = sort(a, secondarySlotIndex, secondaryDeltaMs),
      secondaryWidthPx = primaryStageEl.length > 60 ? primaryStageEl.filter((secondaryCanvasCtx, activeLayerItem) => activeLayerItem % Math.ceil(primaryStageEl.length / 60) === 0) : primaryStageEl;
    for (let secondaryHeightPx of secondaryWidthPx) {
      let secondaryByteOffset = Math.round((secondaryHeightPx - d) * primaryColumnEl) - round;
      if (secondaryByteOffset < 0 || secondaryByteOffset > updateFn) continue;
      let iEl = document.createElement('i');
      iEl.className = "tl-kf" + (secondaryHeightPx <= secondarySlotIndex || secondaryHeightPx >= secondaryDeltaMs ? " tl-kf-edge" : ''), iEl.style.left = secondaryByteOffset + 'px', divEl4.appendChild(iEl);
    }
    let dragBase0 = d,
      dragStart0 = a.startTime || 0,
      dragEnd0 = a.endTime != null ? a.endTime : (sharedRuntimeState.activeScene.totalTime || 0),
      mkEdge = (cls, side) => {
        let edgeEl = document.createElement("i");
        edgeEl.className = "tl-edge " + cls;
        edgeEl.title = side === "r" ? "Geser akhir layer" : "Geser awal layer";
        edgeEl.addEventListener("click", ev2 => ev2.stopPropagation());
        edgeEl.addEventListener("pointerdown", ev2 => {
          if (ev2.button != null && ev2.button !== 0) return;
          ev2.preventDefault(), ev2.stopPropagation();
          try { edgeEl.setPointerCapture(ev2.pointerId); } catch {}
          let snapBefore = sharedRuntimeState.sceneSnapshot();
          let x0 = ev2.clientX, scale0 = toolbarEl(), s0 = a.startTime || dragStart0,
            e0 = a.endTime != null ? a.endTime : dragEnd0, moved = false;
          let applyLive = () => {
            divEl4.style.left = Math.round((dragBase0 + (a.startTime || 0)) * scale0) + 'px';
            divEl4.style.width = Math.max(4, Math.round(((a.endTime || 0) - (a.startTime || 0)) * scale0)) + 'px';
          };
          let onMove = m => {
            let dx = (m.clientX - x0) / scale0;
            moved = Math.abs(m.clientX - x0) > 2;
            if (side === "r") a.endTime = Math.max(s0 + 100, e0 + dx);
            else a.startTime = Math.max(0, Math.min(e0 - 100, s0 + dx));
            moved && applyLive();
          };
          let onUp = () => {
            window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp), window.removeEventListener("pointercancel", onUp);
            if (!moved) {
              a.startTime = s0, a.endTime = e0;
              return;
            }
            sharedRuntimeState.pushUndo(snapBefore);
            sharedRuntimeState.isDirty = true;
            sharedRuntimeState.mcExtendTotal(Math.max(a.startTime || 0, a.endTime || 0));
            sharedRuntimeState.appendLogMessage("[EDIT] Layer \"" + (a.label || a.id) + "\" durasi " + Math.round(s0) + "→" + Math.round(e0) + " ms  (" + Math.round(a.startTime) + "–" + Math.round(a.endTime) + " ms)");
            sharedRuntimeState.renderTimeline(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
          };
          window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp), window.addEventListener("pointercancel", onUp);
        }, { passive: false });
        return edgeEl;
      };
    divEl4.appendChild(mkEdge("tl-edge-l", "l")), divEl4.appendChild(mkEdge("tl-edge-r", "r"));
    divEl4.addEventListener("pointerdown", ev2 => {
      if (ev2.button != null && ev2.button !== 0) return;
      if (ev2.target && ev2.target.classList && ev2.target.classList.contains("tl-edge")) return;
      let snapT = sharedRuntimeState.sceneSnapshot(), x0 = ev2.clientX, scaleT = toolbarEl(),
        s0 = a.startTime || 0, e0 = a.endTime != null ? a.endTime : (sharedRuntimeState.activeScene.totalTime || 0), moved = false;
      const onMove = m => {
        let dx = m.clientX - x0;
        if (!moved && Math.abs(dx) < 5) return;
        moved = Math.abs(dx) >= 5;
        if (!moved) return;
        let dur = e0 - s0,
          ns = Math.max(0, s0 + dx / scaleT);
        a.startTime = ns, a.endTime = ns + dur;
        divEl4.style.left = Math.round((dragBase0 + ns) * scaleT) + "px";
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp);
        if (!moved) return;
        sharedRuntimeState.pushUndo(snapT), sharedRuntimeState.isDirty = true;
        sharedRuntimeState.mcExtendTotal(Math.max(a.startTime || 0, a.endTime || 0));
        sharedRuntimeState.appendLogMessage("[EDIT] Layer \"" + (a.label || a.id) + "\" dipindah ke " + Math.round(a.startTime) + " ms");
        sharedRuntimeState.renderTimeline(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
      };
      window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp);
    }, { passive: false });
    divEl2.addEventListener("pointerdown", ev2 => {
      if (ev2.button != null && ev2.button !== 0) return;
      if (ev2.target && ev2.target.closest && ev2.target.closest("button, .tl-thumb, .tl-edge")) return;
      let snapT = sharedRuntimeState.sceneSnapshot(), y0 = ev2.clientY, active = false;
      const onMove = m => {
        let dy = m.clientY - y0;
        if (!active && Math.abs(dy) < 7) return;
        if (!active) {
          active = true, divEl.classList.add("tl-reorder"), divEl.style.zIndex = "6";
        }
        divEl.style.transform = "translateY(" + dy + "px)";
      };
      const onUp = m => {
        window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp);
        divEl.classList.remove("tl-reorder"), divEl.style.transform = "", divEl.style.zIndex = "";
        if (!active) return;
        let arr = sharedRuntimeState.findParentArray(a);
        if (!arr || arr.length < 2) return;
        let rows = [...document.querySelectorAll(".tl-track")].filter(r => r.__layer && sharedRuntimeState.findParentArray(r.__layer) === arr && r !== divEl);
        if (!rows.length) return;
        let pos = 0;
        for (; pos < rows.length; pos++) {
          let EFFECT_PARAM_GLSL_TYPES = rows[pos].getBoundingClientRect();
          if (m.clientY < EFFECT_PARAM_GLSL_TYPES.top + EFFECT_PARAM_GLSL_TYPES.height / 2) break;
        }
        let domOrder = rows.map(r => r.__layer);
        domOrder.splice(pos, 0, a);
        let newArr = domOrder.slice().reverse().filter(l => arr.indexOf(l) >= 0);
        arr.forEach(l => {
          newArr.indexOf(l) < 0 && newArr.push(l);
        });
        if (newArr.length !== arr.length) return;
        let oldIdx = arr.indexOf(a), newIdx = newArr.indexOf(a);
        if (oldIdx === newIdx) return;
        sharedRuntimeState.pushUndo(snapT), arr.splice(0, arr.length, ...newArr), sharedRuntimeState.isDirty = true;
        sharedRuntimeState.appendLogMessage("[EDIT] Layer \"" + (a.label || a.id) + "\" urutan " + (oldIdx + 1) + " → " + (newIdx + 1));
        sharedRuntimeState.renderTimeline(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
      };
      window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp);
    }, { passive: false });
    divEl4.addEventListener("dblclick", ev3 => {
      if (ev3.target && ev3.target.classList && ev3.target.classList.contains("tl-edge")) return;
      if (secondaryPitchFlag(a)) {
        ev3.preventDefault(), optionList(a);
      }
    });
    divEl2.addEventListener("dblclick", ev3 => {
      if (ev3.target && ev3.target.closest && ev3.target.closest("button, .tl-thumb")) return;
      if (secondaryPitchFlag(a)) {
        ev3.preventDefault(), optionList(a);
      }
    });
    primaryStageEl.length && (divEl4.title = secondaryGainVal + " - " + primaryStageEl.length + " keyframe"), divEl4.addEventListener("click", () => sharedRuntimeState.activeSlotIndex(a, b)), divEl2.addEventListener("click", () => {
      sharedRuntimeState.activeSlotIndex(a, b), sharedRuntimeState.seekPlayheadMs(secondarySlotIndex);
    }), divEl3.appendChild(divEl4), divEl.appendChild(divEl2), divEl.appendChild(divEl3), timelineTracks.appendChild(divEl), secondaryPitchFlag(a) && Ie.has(primaryOutputList) && [...a.scene.layers].reverse().forEach((secondaryCanvasCtx, activeLayerItem) => {
      let secondaryHeightPx = a.scene.layers.length - 1 - activeLayerItem;
      childNode(secondaryCanvasCtx, secondaryHeightPx, c + 1, secondarySlotIndex);
    });
  }
  reverse.forEach((a, b) => {
    let secondaryCleanupFn = secondaryNotifyFn.length - 1 - b;
    childNode(a, secondaryCleanupFn, 0, primaryEntryList.offsetMs);
  }), primaryCodecInfo(), blendSpec(), sampleCount(), secondaryCharOffset ? sharedRuntimeState.inspectLayerDetails(secondaryCharOffset.layer, secondaryCharOffset.xmlIndex) : dockEl();
}
var groupStack = [],
  Ie = new Set();
function secondaryLoopState() {
  if (!sharedRuntimeState.activeScene) return {
    scene: null,
    layers: [],
    offsetMs: 0
  };
  let n = 0,
    secondaryNotifyFn = sharedRuntimeState.activeScene;
  for (let secondaryCancelFn of groupStack) if (n += secondaryCancelFn.layer.startTime || 0, secondaryNotifyFn = secondaryCancelFn.layer.scene, !secondaryNotifyFn) break;
  return {
    scene: secondaryNotifyFn,
    layers: secondaryNotifyFn && secondaryNotifyFn.layers || [],
    offsetMs: n
  };
}
function primaryAlphaVal() {
  sharedRuntimeState.renderTimeline();
}
function join() {
  let primaryEndMs = [sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.title || "Proyek"];
  for (let secondaryNotifyFn of groupStack) primaryEndMs.push(secondaryNotifyFn.layer.label || secondaryNotifyFn.layer.id || "Scene");
  return primaryEndMs.join(" › ");
}
function optionList(a) {
  !a || !a.scene || (a.scene.Sn = a.label || a.id || "Scene", groupStack.push({
    layer: a
  }), primaryAlphaVal());
}
function primarySelectEl() {
  groupStack.length && (groupStack.pop(), primaryAlphaVal());
}
function depthLevel(a) {
  Ie.has(a) ? Ie.delete(a) : Ie.add(a), sharedRuntimeState.renderTimeline();
}
function secondaryPitchFlag(a) {
  let secondaryNotifyFn = a && a.scene;
  const tag = (a && a.tag || '').toLowerCase();
  return (tag === "embedscene" || tag === "group") && !!secondaryNotifyFn && Array.isArray(secondaryNotifyFn.layers);
}
function secondaryHandlerFn() {
  let sceneTreeList = document.getElementById("scene-tree-list"),
    sceneTreeBreadcrumb = document.getElementById("scene-tree-breadcrumb"),
    sceneTreeUp = document.getElementById("scene-tree-up");
  if (!sceneTreeList || !sceneTreeBreadcrumb || !sceneTreeUp) return;
  sceneTreeBreadcrumb.textContent = join(), sceneTreeBreadcrumb.title = sceneTreeBreadcrumb.textContent, sceneTreeUp.style.display = groupStack.length ? '' : "none", sceneTreeUp.onclick = primarySelectEl;
  let sceneTreePanel = document.getElementById("scene-tree-panel"),
    primaryEntryList = secondaryLoopState(),
    secondaryNotifyFn = groupStack.length > 0 || primaryEntryList.layers.some(secondaryPitchFlag);
  if (sceneTreePanel && (sceneTreePanel.style.display = secondaryNotifyFn ? '' : "none"), pendingStageEl(primaryEntryList.layers), sceneTreeList.innerHTML = '', !sharedRuntimeState.activeScene) {
    sceneTreeList.innerHTML = "<div class=\"st-empty\">Belum ada scene.</div>";
    return;
  }
  if (!primaryEntryList.layers.length) {
    sceneTreeList.innerHTML = "<div class=\"st-empty\">Scene ini tidak punya layer.</div>";
    return;
  }
  let secondaryCancelFn = primaryEntryList.layers;
  [...secondaryCancelFn].reverse().forEach((a, b) => childNode(sceneTreeList, a, primaryEntryList.offsetMs, 0, secondaryCancelFn.length - 1 - b));
}
function childNode(a, b, c, d, primaryResolveFn) {
  let primaryEntryList = Nn(b, primaryResolveFn),
    secondaryNotifyFn = c + (b.startTime || 0);
  b.ce = c;
  let primaryColumnEl = secondaryPitchFlag(b),
    primaryOutputList = strideBytes(b),
    has = Ie.has(primaryEntryList),
    divEl = document.createElement("div");
  divEl.className = "st-row" + (d > 0 ? " st-sub-row" : '') + (primaryEntryList === yt ? " st-sel" : ''), divEl.dataset.key = primaryEntryList;
  for (let n = 0; n < d; n++) {
    let divEl3 = document.createElement("div");
    divEl3.className = "st-indent-line", divEl.appendChild(divEl3);
  }
  let buttonEl = document.createElement("button");
  buttonEl.type = "button", buttonEl.className = "st-chevron" + (primaryColumnEl ? has ? " open" : '' : " leaf"), buttonEl.textContent = '▶', primaryColumnEl && (buttonEl.title = has ? "Tutup isi scene" : "Lihat isi scene", buttonEl.addEventListener("click", secondaryCanvasCtx => {
    secondaryCanvasCtx.stopPropagation(), depthLevel(primaryEntryList);
  })), divEl.appendChild(buttonEl);
  let divEl2 = document.createElement("div");
  divEl2.className = "st-icon", divEl2.style.background = pendingOptionList(b).bg, divEl.appendChild(divEl2);
  let spanEl = document.createElement("span");
  spanEl.className = "st-name", spanEl.textContent = b.label || b.id || "Layer " + (primaryResolveFn + 1), spanEl.title = spanEl.textContent, divEl.appendChild(spanEl);
  let spanEl2 = document.createElement("span");
  if (spanEl2.className = "st-tag", spanEl2.textContent = primaryColumnEl ? "Scene " + b.scene.layers.length : b.tag || b.fillType || '?', divEl.appendChild(spanEl2), primaryColumnEl) {
    let buttonEl3 = document.createElement("button");
    buttonEl3.type = "button", buttonEl3.className = "st-open-btn", buttonEl3.textContent = "Buka", buttonEl3.title = "Masuk ke scene ini", buttonEl3.addEventListener("click", secondaryCanvasCtx => {
      secondaryCanvasCtx.stopPropagation(), optionList(b);
    }), divEl.appendChild(buttonEl3);
  }
  let buttonEl2 = document.createElement("button");
  if (buttonEl2.type = "button", buttonEl2.className = "st-eye" + (primaryOutputList ? '' : " on"), buttonEl2.title = primaryOutputList ? "Tampilkan layer" : "Sembunyikan layer", buttonEl2.innerHTML = primaryOutputList ? sharedRuntimeState.iconMarkupMap.eyeOff : sharedRuntimeState.iconMarkupMap.eye, buttonEl2.addEventListener("click", secondaryCanvasCtx => {
    secondaryCanvasCtx.stopPropagation(), primaryDirtyFlag(b);
  }), divEl.appendChild(buttonEl2), divEl.addEventListener("click", () => {
    sharedRuntimeState.activeSlotIndex(b, primaryResolveFn), sharedRuntimeState.seekPlayheadMs(secondaryNotifyFn);
  }), a.appendChild(divEl), primaryColumnEl && has) {
    let secondaryCancelFn = b.scene.layers;
    [...secondaryCancelFn].reverse().forEach((secondaryCanvasCtx, activeLayerItem) => childNode(a, secondaryCanvasCtx, secondaryNotifyFn, d + 1, secondaryCancelFn.length - 1 - activeLayerItem));
  }
}
function primaryCodecInfo() {
  let timelineRulerCanvas = document.getElementById("timeline-ruler-canvas");
  if (!timelineRulerCanvas || !sharedRuntimeState.activeScene) return;
  let secondaryNotifyFn = sharedRuntimeState.activeScene.totalTime || 1,
    primaryEntryList = toolbarEl(),
    formatFn = Math.max(160, Math.round(secondaryNotifyFn * primaryEntryList)),
    min = Math.min(2, window.devicePixelRatio || 1);
  timelineRulerCanvas.width = Math.round(formatFn * min), timelineRulerCanvas.height = Math.round(26 * min), timelineRulerCanvas.style.width = formatFn + 'px';
  let ctx = timelineRulerCanvas.getContext('2d');
  ctx.setTransform(min, 0, 0, min, 0, 0), ctx.fillStyle = "#0f1117", ctx.fillRect(0, 0, formatFn, 26);
  let n = 30000;
  for (let secondaryCancelFn of [100, 200, 500, 1000, 2000, 5000, 10000, 30000]) if (secondaryCancelFn * primaryEntryList >= 48) {
    n = secondaryCancelFn;
    break;
  }
  ctx.font = "10px ui-monospace, Menlo, monospace", ctx.textBaseline = "top";
  for (let primaryComputeFn = 0; primaryComputeFn <= secondaryNotifyFn; primaryComputeFn += n) {
    let round = Math.round(primaryComputeFn * primaryEntryList);
    ctx.fillStyle = "#343b4d", ctx.fillRect(round, 16, 1, 10), ctx.fillStyle = "#8c93a7";
    let secondaryCancelFn = primaryComputeFn >= 60000 ? Math.floor(primaryComputeFn / 60000) + 'm' + String(Math.round(primaryComputeFn % 60000 / 1000)).padStart(2, '0') + 's' : (primaryComputeFn / 1000).toFixed(n < 1000 ? 1 : 0) + 's';
    ctx.fillText(secondaryCancelFn, round + 3, 4);
  }
}
function pendingModalEl() {
  if (!sharedRuntimeState.activeScene) return;
  let tlPlayhead = document.getElementById("tl-playhead"),
    tlCap = document.getElementById("tl-cap"),
    primaryEntryList = getEl();
  if (!tlPlayhead || !tlCap || !primaryEntryList) return;
  primaryActiveItem(), sampleCount();
  let secondaryNotifyFn = dt + Math.round(sharedRuntimeState.playheadTimeMs * toolbarEl());
  tlPlayhead.style.left = secondaryNotifyFn + 'px', tlCap.style.left = secondaryNotifyFn + 'px', sharedRuntimeState.isPlayingState && !ri && _n();
}
function items(a) {
  return (a.effects || []).map(secondaryCanvasCtx => {
    let secondaryNotifyFn = sharedRuntimeState.activeRowEl.get(secondaryCanvasCtx.id) || null;
    return {
      name: secondaryNotifyFn && secondaryNotifyFn.name || secondaryCanvasCtx.shortId || String(secondaryCanvasCtx.id).split('.').pop(),
      state: secondaryCanvasCtx.hidden ? "mati" : sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.failedEffects && sharedRuntimeState.renderEngine.failedEffects.has(secondaryCanvasCtx.id) ? "dilewati" : '',
      definition: secondaryNotifyFn,
      params: secondaryCanvasCtx.params || []
    };
  });
}
function primaryParentRef(a, b, c) {
  if (!a || !a.channel) return '';
  let secondaryNotifyFn = b && b.params.find(secondaryCanvasCtx => secondaryCanvasCtx.id === a.id),
    primaryEntryList = evaluateChannel(a.channel, c),
    secondaryCancelFn = a.dataType || secondaryNotifyFn && secondaryNotifyFn.type || '',
    secondaryCharOffset;
  return secondaryCancelFn === "color" ? secondaryCharOffset = '#' + primaryEntryList.slice(0, 4).map(secondaryCanvasCtx => Math.round(Math.max(0, Math.min(255, secondaryCanvasCtx * 255))).toString(16).padStart(2, '0')).join('') : secondaryCancelFn === "bool" ? secondaryCharOffset = primaryEntryList[0] >= 0.5 ? 'ya' : "tidak" : secondaryCharOffset = primaryEntryList.filter(secondaryCanvasCtx => Number.isFinite(secondaryCanvasCtx)).map(secondaryCanvasCtx => Math.abs(secondaryCanvasCtx) >= 100 ? secondaryCanvasCtx.toFixed(0) : secondaryCanvasCtx.toFixed(2)).join(', '), (secondaryNotifyFn && secondaryNotifyFn.label ? secondaryNotifyFn.label : a.id) + ' ' + secondaryCharOffset;
}
var li = [],
  bn = null,
  Ya = 0;

  defineRuntimeProperty('timelineLeftPadPx', () => dt, v => { dt = v; });
  defineRuntimeProperty('pendingCodecInfo', () => gi, v => { gi = v; });
  defineRuntimeProperty('timelineZoomLevel', () => je, v => { je = v; });
  defineRuntimeProperty('autoFitZoomEnabled', () => Bn, v => { Bn = v; });
  defineRuntimeProperty('activeWidthPx', () => yt, v => { yt = v; });
  defineRuntimeProperty('isScrubbingRuler', () => ri, v => { ri = v; });
  defineRuntimeProperty('activeHandlerFn', () => te, v => { te = v; });
  defineRuntimeProperty('bookmarkList', () => be, v => { be = v; });
  defineRuntimeProperty('groupStack', () => groupStack, v => { groupStack = v; });
  defineRuntimeProperty('hiddenLayerIds', () => Ie, v => { Ie = v; });
  defineRuntimeProperty('liveInspectorBindings', () => li, v => { li = v; });
  defineRuntimeProperty('inspectedLayer', () => bn, v => { bn = v; });
  defineRuntimeProperty('inspectedLayerIndex', () => Ya, v => { Ya = v; });
  registerRuntimeExports({ refreshTimelineAndInspector: frameData, getLayerPreviewStyle: pendingOptionList, getPixelsPerMs: toolbarEl, isLayerHidden: strideBytes, pendingParentRef: secondaryCursorPos, pendingParamEntry: scaleVal, activeStepMs: _n, openGroupsDialog: primaryBoundsBox, toggleLayerVisibility: primaryDirtyFlag, activeSlotIndex: primaryLayerItem, syncBookmarkList: secondaryScaleVal, activeRenderFn: secondaryLookupMap, activeMatrixBuf: primaryScaleVal, jumpPrevKeyframeOrBookmark, jumpNextKeyframeOrBookmark, activePanelEl: pendingTrackEl, refreshBookmarkIndicators: blendSpec, decodeAudioPeaks, renderTimeline: exportCfg, activeParentRef: secondaryLoopState, activeParamEntry: primaryAlphaVal, enterGroupScene: optionList, activeOverlayEl: primarySelectEl, isGroupContainerLayer: secondaryPitchFlag, activeButtonEl: pendingModalEl, activeStageEl: primaryParentRef, join });
  registerRuntimeExports({ collectLayerEffectSummaries: items });
}
