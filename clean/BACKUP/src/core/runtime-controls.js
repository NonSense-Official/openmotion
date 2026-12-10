import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { EFFECT_CATEGORY_IDS, saveExpConfig, compileExpProfile, DEFAULT_EXP_CONFIG, EXP_CONFIG_FIELDS, EXP_CONFIG_PRESETS } from './geometry.js';

export function initRuntimeControls() {
var Hl = [["Spasi", "putar / jeda"], ["<- / ->", "mundur / maju 1 frame (Shift 1 detik, Ctrl 10 detik)"], ["Home / End", "ke awal / akhir"], ["+ / -", "zoom timeline"], ['L', "loop"], ['F', "gulir timeline ke playhead"], ['R', "reset posisi ke 0"], ['M', "bisukan suara layer"], ['B', "pasang / buang penanda (bookmark) di posisi ini"], ["N / Shift+N", "lompat ke penanda berikutnya / sebelumnya"]];
{
  let shortcutRows = document.getElementById("shortcutRows");
  shortcutRows && (shortcutRows.innerHTML = Hl.map(([a, secondaryCanvasCtx]) => "<tr><td><kbd>" + sharedRuntimeState.activeHandlerFn(a) + "</kbd></td><td>" + sharedRuntimeState.activeHandlerFn(secondaryCanvasCtx) + "</td></tr>").join(''));
}
function primaryExportCfg(a) {
  if (a.ctrlKey || a.metaKey || a.altKey) return;
  let secondaryNotifyFn = a.target,
    secondaryCancelFn = secondaryNotifyFn && secondaryNotifyFn.tagName;
  if (["INPUT", "SELECT", "TEXTAREA", "DIALOG", "BUTTON"].includes(secondaryCancelFn) || secondaryNotifyFn && secondaryNotifyFn.isContentEditable || sharedRuntimeState.timelineTracksEl || !sharedRuntimeState.activeScene) return;
  let secondaryCharOffset = 1000 / (sharedRuntimeState.activeScene.fps || 30),
    secondaryCleanupFn = a.shiftKey ? 1000 : a.ctrlKey || a.metaKey ? 10000 : secondaryCharOffset;
  switch (a.key) {
    case ' ':
    case "Spacebar":
      a.preventDefault(), sharedRuntimeState.activeColorRgba(!sharedRuntimeState.isPlayingState);
      break;
    case "ArrowLeft":
      a.preventDefault(), sharedRuntimeState.activeColorRgba(false), sharedRuntimeState.pendingShaderProg(-secondaryCleanupFn);
      break;
    case "ArrowRight":
      a.preventDefault(), sharedRuntimeState.activeColorRgba(false), sharedRuntimeState.pendingShaderProg(secondaryCleanupFn);
      break;
    case "Home":
      a.preventDefault(), sharedRuntimeState.pendingShaderProg(-sharedRuntimeState.playheadTimeMs);
      break;
    case "End":
      a.preventDefault(), sharedRuntimeState.seekPlayheadMs(sharedRuntimeState.activeScene.totalTime);
      break;
    case '+':
    case '=':
      a.preventDefault(), sharedRuntimeState.pendingParentRef(sharedRuntimeState.timelineZoomLevel * 1.5, true);
      break;
    case '-':
    case '_':
      a.preventDefault(), sharedRuntimeState.pendingParentRef(sharedRuntimeState.timelineZoomLevel / 1.5, true);
      break;
    case 'l':
    case 'L':
      a.preventDefault(), sharedRuntimeState.activeFrameCount.click();
      break;
    case 'b':
    case 'B':
      sharedRuntimeState.activeMatrixBuf();
      break;
    case 'n':
    case 'N':
      sharedRuntimeState.activePanelEl(a.shiftKey ? -1 : 1);
      break;
    case 'f':
    case 'F':
      a.preventDefault(), sharedRuntimeState.autoFitZoomEnabled = false, sharedRuntimeState.pendingParamEntry(true);
      break;
    case 'r':
    case 'R':
      a.preventDefault(), sharedRuntimeState.activeColorRgba(false), sharedRuntimeState.seekPlayheadMs(0);
      break;
    case 'm':
    case 'M':
      {
        let videoAudioMute = document.getElementById("videoAudioMute");
        videoAudioMute && (a.preventDefault(), videoAudioMute.checked = !videoAudioMute.checked, videoAudioMute.dispatchEvent(new Event("change", {
          bubbles: true
        })));
        break;
      }
    default:
      break;
  }
}
window.addEventListener("keydown", primaryExportCfg), sharedRuntimeState.activeStateMap.addEventListener("click", () => sharedRuntimeState.pendingShapeDef()), sharedRuntimeState.exportStatusTextEl.addEventListener("click", () => {
  sharedRuntimeState.timelineContentWidth = true;
}), sharedRuntimeState.exportProgressEl.addEventListener("change", () => {
  sharedRuntimeState.activeShapeDef.style.display = sharedRuntimeState.exportProgressEl.value === "custom" ? '' : "none", sharedRuntimeState.exportProgressEl.value === "custom" && (sharedRuntimeState.pendingColorRgba.value = String(sharedRuntimeState.activeRowIndex()));
}), sharedRuntimeState.audioSpeedSlider.addEventListener("input", () => sharedRuntimeState.pendingCurveSpec(Number(sharedRuntimeState.audioSpeedSlider.value), true)), sharedRuntimeState.audioSpeedSlider.addEventListener("change", () => sharedRuntimeState.pendingCurveSpec(Number(sharedRuntimeState.audioSpeedSlider.value), false)), sharedRuntimeState.preservePitchCheckbox.addEventListener("change", () => sharedRuntimeState.pendingCurveSpec(sharedRuntimeState.audioPlaybackRate, false)), document.getElementById("videoAudioMute")?.["addEventListener"]("change", a => {
  sharedRuntimeState.pendingTargetRect(), sharedRuntimeState.appendLogMessage("[AUDIO] Suara video layer: " + (a.target.checked ? "Unmuted (suara video aktif)" : "Muted (di-bisu)") + (sharedRuntimeState.isInstantMode ? " - suara project tetap dari layer video" : ''));
}), sharedRuntimeState.activeSampleCount.addEventListener("click", () => {
  if (!sharedRuntimeState.audioElement || !Number.isFinite(sharedRuntimeState.audioElement.duration) || sharedRuntimeState.audioElement.duration <= 0) {
    sharedRuntimeState.appendLogMessage("[SYNC] Durasi file audio belum terbaca; tunggu audio siap dulu.");
    return;
  }
  let primaryEntryList = sharedRuntimeState.activeEffectSpec(),
    secondaryNotifyFn = sharedRuntimeState.audioElement.duration * 1000;
  sharedRuntimeState.pendingCurveSpec(secondaryNotifyFn / primaryEntryList, true), sharedRuntimeState.activeDockEl(), sharedRuntimeState.appendLogMessage("[SYNC] Dicocokkan: file " + (secondaryNotifyFn / 1000).toFixed(2) + "s -> project " + (primaryEntryList / 1000).toFixed(2) + "s, kecepatan audio " + sharedRuntimeState.audioPlaybackRate.toFixed(3) + 'x');
}), sharedRuntimeState.activeAlphaVal.addEventListener("input", () => {
  sharedRuntimeState.activeExportCfg = Number(sharedRuntimeState.activeAlphaVal.value), sharedRuntimeState.activeFrameData.textContent = '' + (sharedRuntimeState.activeExportCfg > 0 ? '+' : '') + sharedRuntimeState.activeExportCfg + " ms", sharedRuntimeState.activeDialogEl(), sharedRuntimeState.updatePlayheadCursor(sharedRuntimeState.playheadTimeMs), sharedRuntimeState.isDirty = true;
}), document.getElementById("restart").addEventListener("click", () => {
  sharedRuntimeState.seekPlayheadMs(0);
}), sharedRuntimeState.activeFrameCount.addEventListener("click", () => {
  sharedRuntimeState.isLoopEnabled = !sharedRuntimeState.isLoopEnabled, sharedRuntimeState.activeFrameCount.classList.toggle('on', sharedRuntimeState.isLoopEnabled), sharedRuntimeState.activeFrameCount.title = sharedRuntimeState.isLoopEnabled ? "Ulangi otomatis: nyala" : "Ulangi otomatis: mati", sharedRuntimeState.activeGroupNode.textContent = sharedRuntimeState.isLoopEnabled ? "Loop" : "Loop mati";
}), sharedRuntimeState.videoExportActive.addEventListener("pointerdown", () => {
  sharedRuntimeState.activeOffsetVec = true;
}), sharedRuntimeState.videoExportActive.addEventListener("pointerup", () => {
  sharedRuntimeState.activeOffsetVec = false;
}), sharedRuntimeState.videoExportActive.addEventListener("pointercancel", () => {
  sharedRuntimeState.activeOffsetVec = false;
}), window.addEventListener("pointerup", () => {
  sharedRuntimeState.activeOffsetVec = false;
}), sharedRuntimeState.videoExportActive.addEventListener("input", () => {
  sharedRuntimeState.seekPlayheadMs(Number(sharedRuntimeState.videoExportActive.value));
}), sharedRuntimeState.pendingPixelSpan.addEventListener("input", () => {
  sharedRuntimeState.renderEngine.mediaScale = Number(sharedRuntimeState.pendingPixelSpan.value), sharedRuntimeState.activeStartMs.textContent = Number(sharedRuntimeState.pendingPixelSpan.value).toFixed(2) + 'x', sharedRuntimeState.isDirty = true;
}), sharedRuntimeState.activeErrorList.addEventListener("change", () => {
  sharedRuntimeState.renderEngine.sizeScale = sharedRuntimeState.activeErrorList.value === "auto" ? sharedRuntimeState.renderEngine.autoSizeScale : Number(sharedRuntimeState.activeErrorList.value), sharedRuntimeState.appendLogMessage("[SCENE] Ukuran kotak layer: x" + sharedRuntimeState.renderEngine.sizeScale + (sharedRuntimeState.renderEngine.sizeScale === 2 ? " -> size XML dikali 2, jadi layer yang size-nya setengah layar akan menutupi seluruh layar (efek tile/mirror jadi tidak kelihatan)." : " -> size XML dipakai apa adanya, jadi kotak layer setengah layar kalau size = setengah comp (efek tile/mirror kelihatan).") + " Kalau hasilnya tidak sama dengan MC, tukar pilihannya."), sharedRuntimeState.isDirty = true;
}), document.getElementById("debugModeToggle")?.["addEventListener"]("change", a => {
  if (sharedRuntimeState.renderEngine) {
    if (sharedRuntimeState.renderEngine.debugMode = a.target.checked, !a.target.checked && sharedRuntimeState.debugCanvasEl) {
      let ctx = sharedRuntimeState.debugCanvasEl.getContext('2d');
      ctx && ctx.clearRect(0, 0, sharedRuntimeState.debugCanvasEl.width, sharedRuntimeState.debugCanvasEl.height);
    }
    sharedRuntimeState.isDirty = true, sharedRuntimeState.appendLogMessage("[DEBUG] Mode Debug Visual: " + (sharedRuntimeState.renderEngine.debugMode ? "AKTIF (border hijau/merah)" : "NONAKTIF"));
  }
});
function pendingThumbEl(a) {
  sharedRuntimeState.stageFitSize = sharedRuntimeState.fitStageViewport(), sharedRuntimeState.activeColIndex.value === "custom" && !a && (sharedRuntimeState.activeZoomRatio.value = String(sharedRuntimeState.stageFitSize)), sharedRuntimeState.activeCurveSpec = 0, sharedRuntimeState.pendingPathCmds.length = 0, sharedRuntimeState.appendLogMessage("[PERF] Target FPS: " + sharedRuntimeState.stageFitSize + (sharedRuntimeState.activeColIndex.value === "custom" ? " (custom)" : ''));
}
sharedRuntimeState.activeColIndex.addEventListener("change", () => {
  sharedRuntimeState.activeHeaderEl.style.display = sharedRuntimeState.activeColIndex.value === "custom" ? '' : "none", pendingThumbEl(false);
}), sharedRuntimeState.activeZoomRatio.addEventListener("input", () => {
  sharedRuntimeState.stageFitSize = sharedRuntimeState.fitStageViewport();
}), sharedRuntimeState.activeZoomRatio.addEventListener("change", () => pendingThumbEl(true)), sharedRuntimeState.effectsEnabledToggle.addEventListener("change", () => {
  sharedRuntimeState.renderEngine.effectsEnabled = sharedRuntimeState.effectsEnabledToggle.checked, sharedRuntimeState.appendLogMessage("[PERF] Rantai efek: " + (sharedRuntimeState.effectsEnabledToggle.checked ? 'ON' : "OFF")), sharedRuntimeState.isDirty = true;
});
var oe = document.getElementById("debugModeToggle");
{
  let debugModeToggle2 = document.getElementById("debugModeToggle2");
  debugModeToggle2 && oe && (debugModeToggle2.addEventListener("change", () => {
    oe.checked = debugModeToggle2.checked, oe.dispatchEvent(new Event("change"));
  }), oe.addEventListener("change", () => {
    debugModeToggle2.checked = oe.checked;
  }));
}
function panelEl() {
  return !!(oe && oe.checked);
}
var st = document.getElementById("debugOverlay"),
  pn = document.getElementById("dbgContent");
document.getElementById("dbgCloseBtn")?.["addEventListener"]("click", () => {
  oe && (oe.checked = false), st && (st.style.display = "none");
});
function _t(a) {
  if (!oe || !oe.checked || !st || !pn) {
    st && (st.style.display = "none");
    return;
  }
  if (st.style.display = "block", !a || !sharedRuntimeState.renderEngine) {
    pn.innerHTML = "<div>Pilih layer pada timeline untuk inspect efek & transform.</div>";
    return;
  }
  let secondaryNotifyFn, secondaryCancelFn;
  try {
    let formatFn = Math.max(0, sharedRuntimeState.playheadTimeMs - (a.ce || 0)),
      x = sharedRuntimeState.renderEngine.X(a, formatFn);
    secondaryNotifyFn = sharedRuntimeState.renderEngine.te(a, x ?? 0, formatFn / 1000);
    let se2 = sharedRuntimeState.renderEngine.se(a, a.N || sharedRuntimeState.activeScene);
    secondaryCancelFn = sharedRuntimeState.renderEngine.fe(a, se2);
  } catch (secondaryHeightPx) {
    pn.innerHTML = "<div style=\"color:#ff8a8a;\">Gagal baca state layer: " + sharedRuntimeState.activeHandlerFn(String(secondaryHeightPx.message || secondaryHeightPx)) + "</div>";
    return;
  }
  let secondaryCharOffset = secondaryNotifyFn.transform?.["location"] || {
      x: 0,
      y: 0
    },
    secondaryCleanupFn = secondaryNotifyFn.transform?.["scale"] || {
      x: 1,
      y: 1
    },
    secondarySlotIndex = secondaryNotifyFn.transform?.["angle"] ?? 0,
    secondaryDeltaMs = secondaryNotifyFn.alpha ?? 1,
    secondaryRateVal = secondaryCancelFn?.[0] ?? '?',
    secondaryGainVal = secondaryCancelFn?.[1] ?? '?',
    secondaryWidthPx = "<div style=\"border-bottom:1px solid rgba(255,255,255,0.15); padding-bottom:4px;\">\n        <strong style=\"color:var(--accent);\">" + sharedRuntimeState.activeHandlerFn(a.label || a.id) + "</strong> (" + sharedRuntimeState.activeHandlerFn(a.tag || "layer") + ")\n        <br><span style=\"color:#aaa;\">Ukuran Content:</span> " + secondaryRateVal + 'x' + secondaryGainVal + " px\n        <br><span style=\"color:#aaa;\">Opacity:</span> " + (secondaryDeltaMs * 100).toFixed(0) + "%\n        <br><span style=\"color:#aaa;\">Posisi:</span> (" + secondaryCharOffset.x.toFixed(1) + ', ' + secondaryCharOffset.y.toFixed(1) + ") | Rotasi: " + secondarySlotIndex.toFixed(1) + "°\n        <br><span style=\"color:#aaa;\">Skala:</span> (" + secondaryCleanupFn.x.toFixed(2) + ', ' + secondaryCleanupFn.y.toFixed(2) + ")\n    </div>";
  secondaryWidthPx += "<div style=\"font-weight:bold; margin-top:4px; color:#a793ff;\">Rantai Efek & Status:</div>", !a.effects || !a.effects.length ? secondaryWidthPx += "<div style=\"color:#888;\">(Layer ini tidak memiliki efek)</div>" : a.effects.forEach((secondaryCanvasCtx, b) => {
    let secondaryOffsetVec = sharedRuntimeState.activeRowEl.get(secondaryCanvasCtx.id),
      secondaryHeightPx = secondaryCanvasCtx.disabled || secondaryCanvasCtx.hidden === true || secondaryCanvasCtx.hidden === "true",
      secondaryByteOffset = secondaryOffsetVec && secondaryOffsetVec.name || secondaryCanvasCtx.id;
    secondaryWidthPx += "<div style=\"background:rgba(255,255,255,0.06); padding:4px 6px; border-radius:4px; margin-top:2px; display:flex; justify-content:space-between; align-items:center;\">\n                <div>\n                    <span style=\"color:" + (secondaryHeightPx ? "#ff8a8a" : "#79dc98") + ";\">" + (secondaryHeightPx ? "OFF" : 'ON') + "</span>\n                    <strong>#" + (b + 1) + ' ' + sharedRuntimeState.activeHandlerFn(secondaryByteOffset) + "</strong>\n                </div>\n                <button type=\"button\" class=\"btn sm dbg-fx-btn\" data-fx-idx=\"" + b + "\" style=\"min-height:22px; padding:0 6px; font-size:10px;\">" + (secondaryHeightPx ? "Aktifkan" : "Matikan") + "</button>\n            </div>";
  }), pn.innerHTML = secondaryWidthPx, pn.querySelectorAll(".dbg-fx-btn").forEach(secondaryCanvasCtx => {
    secondaryCanvasCtx.addEventListener("click", primaryFrameTime => {
      let number = Number(primaryFrameTime.target.dataset.fxIdx);
      if (a.effects && a.effects[number]) {
        let secondaryHeightPx = a.effects[number].disabled || a.effects[number].hidden === true || a.effects[number].hidden === "true";
        a.effects[number].disabled = !secondaryHeightPx, a.effects[number].hidden = !secondaryHeightPx, sharedRuntimeState.isDirty = true, _t(a), sharedRuntimeState.inspectLayerDetails(a, sharedRuntimeState.inspectedLayerIndex || 0, a.ce || 0);
      }
    });
  });
}
oe?.["addEventListener"]("change", () => {
  if (sharedRuntimeState.appendLogMessage("[DEBUG] Mode Debug Visual & Inspector: " + (oe.checked ? 'ON' : "OFF")), sharedRuntimeState.renderEngine && (sharedRuntimeState.renderEngine.debugMode = oe.checked), !oe.checked && sharedRuntimeState.debugCanvasEl) {
    let ctx = sharedRuntimeState.debugCanvasEl.getContext('2d');
    ctx && ctx.clearRect(0, 0, sharedRuntimeState.debugCanvasEl.width, sharedRuntimeState.debugCanvasEl.height);
  }
  sharedRuntimeState.isDirty = true, sharedRuntimeState.inspectedLayer ? (_t(sharedRuntimeState.inspectedLayer), sharedRuntimeState.inspectLayerDetails(sharedRuntimeState.inspectedLayer, sharedRuntimeState.inspectedLayerIndex, sharedRuntimeState.inspectedLayer.ce || 0)) : st && (st.style.display = oe.checked ? "block" : "none");
}), sharedRuntimeState.activeScaleVal.addEventListener("change", () => {
  sharedRuntimeState.renderEngine.setResolution(Number(sharedRuntimeState.activeScaleVal.value)), sharedRuntimeState.pendingExportCfg.textContent = sharedRuntimeState.renderEngine.workWidth + 'x' + sharedRuntimeState.renderEngine.workHeight + " (canvas " + sharedRuntimeState.stageCanvasEl.width + 'x' + sharedRuntimeState.stageCanvasEl.height + ')', sharedRuntimeState.getPos(), sharedRuntimeState.isDirty = true;
});
var Lo = document.getElementById("engineHint"),
  pa = document.getElementById("engineRows"),
  rs = [{
    key: "directVideoEnabled",
    label: "Video lewat tekstur GPU",
    hint: "Mati = paksa kanvas 2D (fallback)",
    kind: "bool",
    def: true,
    get: a => a.directVideoEnabled,
    set: (a, b) => {
      a.directVideoEnabled = b;
    }
  }, {
    key: "force2DSubScene",
    label: "Paksa embedScene lewat kanvas 2D",
    kind: "bool",
    def: false,
    get: a => a.force2DSubScene,
    set: (a, b) => {
      a.force2DSubScene = b;
    }
  }, {
    key: "effectsEnabled",
    label: "Jalankan efek shader",
    kind: "bool",
    def: true,
    get: a => a.effectsEnabled,
    set: (a, b) => {
      a.effectsEnabled = b;
    }
  }, {
    key: "overscanMax",
    label: "Batas overscan efek",
    hint: "0-2; makin besar makin boros",
    kind: "num",
    min: 0,
    max: 2,
    step: 0.05,
    def: 0.5,
    get: a => a.overscanMax,
    set: (a, b) => {
      a.overscanMax = b;
    }
  }, {
    key: "mediaScale",
    label: "Skala media global",
    kind: "num",
    min: 0.1,
    max: 4,
    step: 0.05,
    def: 1,
    get: a => a.mediaScale,
    set: (a, b) => {
      a.mediaScale = b;
    }
  }, {
    key: "videoDriftMs",
    label: "Koreksi drift video (ms)",
    kind: "num",
    min: 10,
    max: 2000,
    step: 10,
    def: 300,
    get: a => a.videoDriftMs,
    set: (a, b) => {
      a.videoDriftMs = b;
    }
  }, {
    key: "targetBudgetMB",
    label: "Batas cache FBO (MB)",
    kind: "num",
    min: 32,
    max: 1024,
    step: 16,
    def: 192,
    get: a => Math.round((a.targetBudget || 0) / 1048576),
    set: (a, b) => {
      a.targetBudget = b * 1048576;
    }
  }, {
    key: "forceWebGL1",
    label: "Paksa WebGL1 (GLSL ES 1.00)",
    kind: "bool",
    store: "mc.forceWebGL1",
    def: false,
    reload: true
  }, {
    key: "engineAntialias",
    label: "Antialias kanvas",
    kind: "bool",
    store: "mc.engineAntialias",
    def: false,
    reload: true
  }, {
    key: "engineOpaque",
    label: "Kanvas opaque (tanpa alpha)",
    kind: "bool",
    store: "mc.engineOpaque",
    def: false,
    reload: true
  }, {
    key: "enginePower",
    label: "Power preference GPU",
    kind: "select",
    store: "mc.enginePower",
    options: ["high-performance", "low-power", "default"],
    def: "high-performance",
    reload: true
  }];
function primaryTileSize(a) {
  try {
    return localStorage.getItem(a.store);
  } catch {
    return null;
  }
}
function itemIndex(a, b) {
  try {
    localStorage.setItem(a.store, b);
  } catch {}
}
function secondaryFrameData(a) {
  if (a.store) {
    let primaryEntryList = primaryTileSize(a);
    return primaryEntryList === null ? a.def : a.kind === "bool" ? primaryEntryList === '1' : primaryEntryList;
  }
  return sharedRuntimeState.renderEngine ? a.get(sharedRuntimeState.renderEngine) : a.def;
}
function scrollOffset() {
  if (pa) {
    pa.innerHTML = '';
    for (let secondaryNotifyFn of rs) {
      let labelEl = document.createElement("label");
      labelEl.className = secondaryNotifyFn.kind === "bool" ? "check" : "field";
      let secondaryCancelFn;
      if (secondaryNotifyFn.kind === "select") {
        secondaryCancelFn = document.createElement("select");
        for (let secondaryCharOffset of secondaryNotifyFn.options) {
          let optionEl = document.createElement("option");
          optionEl.value = secondaryCharOffset, optionEl.textContent = secondaryCharOffset, secondaryCancelFn.appendChild(optionEl);
        }
      } else secondaryCancelFn = document.createElement("input"), secondaryCancelFn.type = secondaryNotifyFn.kind === "bool" ? "checkbox" : "number", secondaryNotifyFn.kind === "num" && (secondaryCancelFn.inputMode = "numeric", secondaryCancelFn.min = String(secondaryNotifyFn.min), secondaryCancelFn.max = String(secondaryNotifyFn.max), secondaryCancelFn.step = String(secondaryNotifyFn.step));
      secondaryCancelFn.id = "eng-" + secondaryNotifyFn.key;
      let spanEl = document.createElement("span");
      spanEl.innerHTML = "<b>" + sharedRuntimeState.activeHandlerFn(secondaryNotifyFn.label) + (secondaryNotifyFn.reload ? " <small>(perlu muat ulang)</small>" : '') + "</b>" + (secondaryNotifyFn.hint ? "<small>" + sharedRuntimeState.activeHandlerFn(secondaryNotifyFn.hint) + "</small>" : ''), secondaryNotifyFn.kind === "bool" && labelEl.appendChild(secondaryCancelFn), labelEl.appendChild(spanEl), secondaryNotifyFn.kind !== "bool" && labelEl.appendChild(secondaryCancelFn), secondaryCancelFn.addEventListener("change", () => layerItem(secondaryNotifyFn, secondaryCancelFn)), pa.appendChild(labelEl);
    }
  }
}
function layerItem(a, b) {
  if (a.store) {
    let secondaryCancelFn = a.kind === "bool" ? b.checked : null;
    itemIndex(a, a.kind === "bool" ? secondaryCancelFn ? '1' : '0' : b.value), sharedRuntimeState.appendLogMessage("[ENGINE] " + a.label + ': ' + (a.kind === "bool" ? secondaryCancelFn ? 'ON' : "OFF" : b.value) + (a.reload ? " (muat ulang halaman untuk menerapkan)" : ''));
    return;
  }
  if (!sharedRuntimeState.renderEngine) return;
  let secondaryNotifyFn = a.kind === "bool" ? b.checked : Number(b.value);
  a.kind === "num" && (Number.isFinite(secondaryNotifyFn) || (secondaryNotifyFn = a.def), secondaryNotifyFn = Math.max(a.min, Math.min(a.max, secondaryNotifyFn)), b.value = String(secondaryNotifyFn)), a.set(sharedRuntimeState.renderEngine, secondaryNotifyFn), a.key === "mediaScale" && typeof sharedRuntimeState.pendingPixelSpan !== 'undefined' && sharedRuntimeState.pendingPixelSpan && (sharedRuntimeState.pendingPixelSpan.value = String(secondaryNotifyFn), sharedRuntimeState.syncRangeInputFill(sharedRuntimeState.pendingPixelSpan)), sharedRuntimeState.appendLogMessage("[ENGINE] " + a.label + ': ' + (a.kind === "bool" ? secondaryNotifyFn ? 'ON' : "OFF" : secondaryNotifyFn)), primaryShaderProg(), sharedRuntimeState.isDirty = true;
}
function primaryShaderProg() {
  !Lo || !sharedRuntimeState.renderEngine || (Lo.textContent = "WebGL" + sharedRuntimeState.renderEngine.webglVersion + " - efek " + (sharedRuntimeState.renderEngine.effectsEnabled ? 'ON' : "OFF") + " - video " + (sharedRuntimeState.renderEngine.directVideoEnabled ? "tekstur GPU" : "kanvas 2D (fallback)") + " - embedScene " + (sharedRuntimeState.renderEngine.force2DSubScene ? "kanvas 2D (fallback)" : "GPU") + " - overscan " + sharedRuntimeState.renderEngine.overscanMax + " - media " + sharedRuntimeState.renderEngine.mediaScale + "x - drift " + sharedRuntimeState.renderEngine.videoDriftMs + "ms - cache FBO " + Math.round((sharedRuntimeState.renderEngine.targetBudget || 0) / 1048576) + " MB" + (sharedRuntimeState.renderEngine.exp ? " - EKSPERIMEN: " + sharedRuntimeState.renderEngine.exp.active.length : ''));
}
function pendingPreviewEl() {
  for (let secondaryNotifyFn of rs) {
    let element = document.getElementById("eng-" + secondaryNotifyFn.key);
    if (!element) continue;
    let primaryEntryList = secondaryFrameData(secondaryNotifyFn);
    secondaryNotifyFn.kind === "bool" ? element.checked = !!primaryEntryList : element.value = String(primaryEntryList);
  }
  primaryShaderProg(), typeof groupNode == "function" && groupNode();
}
document.getElementById("engineReset")?.["addEventListener"]("click", () => {
  for (let secondaryNotifyFn of rs) secondaryNotifyFn.store ? itemIndex(secondaryNotifyFn, secondaryNotifyFn.kind === "bool" ? secondaryNotifyFn.def ? '1' : '0' : secondaryNotifyFn.def) : sharedRuntimeState.renderEngine && secondaryNotifyFn.set(sharedRuntimeState.renderEngine, secondaryNotifyFn.def);
  pendingPreviewEl(), sharedRuntimeState.appendLogMessage("[ENGINE] Konfigurasi renderer dikembalikan ke bawaan."), sharedRuntimeState.isDirty = true;
});
var ga = document.getElementById("expRows"),
  ba = document.getElementById("expCats"),
  Fo = document.getElementById("expHint"),
  xi = document.getElementById("exp-enabled"),
  jl = {
    identical: "identik",
    edges: "beda di tepi",
    visible: "tampilan berubah"
  };
function modalEl() {
  saveExpConfig(sharedRuntimeState.activePixelSpan), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.setExperimental(compileExpProfile(sharedRuntimeState.activePixelSpan)), sharedRuntimeState.isDirty = true, primaryPanelEl(), primaryShaderProg();
}
function primaryPanelEl() {
  if (!Fo) return;
  let secondaryNotifyFn = sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.exp;
  Fo.textContent = secondaryNotifyFn ? "EKSPERIMEN AKTIF: " + secondaryNotifyFn.active.join(" | ") + " - efek dilewati: " + (sharedRuntimeState.renderEngine.W ? sharedRuntimeState.renderEngine.W.skipped : 0) : "Eksperimen mati (perilaku normal)";
}
function zoomRatio() {
  if (ga) {
    ga.innerHTML = '';
    for (let secondaryNotifyFn of EXP_CONFIG_FIELDS) {
      let labelEl = document.createElement("label");
      labelEl.className = secondaryNotifyFn.kind === "bool" ? "check" : "field";
      let secondaryCancelFn;
      if (secondaryNotifyFn.kind === "select") {
        secondaryCancelFn = document.createElement("select");
        for (let secondaryCharOffset of secondaryNotifyFn.options) {
          let optionEl = document.createElement("option");
          optionEl.value = secondaryCharOffset, optionEl.textContent = secondaryCharOffset, secondaryCancelFn.appendChild(optionEl);
        }
      } else secondaryCancelFn = document.createElement("input"), secondaryCancelFn.type = secondaryNotifyFn.kind === "bool" ? "checkbox" : "number", secondaryNotifyFn.kind === "num" && (secondaryCancelFn.inputMode = "decimal", secondaryCancelFn.min = String(secondaryNotifyFn.min), secondaryCancelFn.max = String(secondaryNotifyFn.max), secondaryCancelFn.step = String(secondaryNotifyFn.step));
      secondaryCancelFn.id = "exp-" + secondaryNotifyFn.key;
      let spanEl = document.createElement("span");
      spanEl.innerHTML = "<b>" + sharedRuntimeState.activeHandlerFn(secondaryNotifyFn.label) + " <small>[" + sharedRuntimeState.activeHandlerFn(jl[secondaryNotifyFn.fidelity] || secondaryNotifyFn.fidelity) + "]</small></b>" + (secondaryNotifyFn.hint ? "<small>" + sharedRuntimeState.activeHandlerFn(secondaryNotifyFn.hint) + "</small>" : ''), secondaryNotifyFn.kind === "bool" && labelEl.appendChild(secondaryCancelFn), labelEl.appendChild(spanEl), secondaryNotifyFn.kind !== "bool" && labelEl.appendChild(secondaryCancelFn), secondaryCancelFn.addEventListener("change", () => {
        if (secondaryNotifyFn.kind === "bool") sharedRuntimeState.activePixelSpan[secondaryNotifyFn.key] = secondaryCancelFn.checked;else {
          if (secondaryNotifyFn.kind === "num") {
            let number = Number(secondaryCancelFn.value);
            Number.isFinite(number) || (number = DEFAULT_EXP_CONFIG[secondaryNotifyFn.key]), number = Math.max(secondaryNotifyFn.min, Math.min(secondaryNotifyFn.max, number)), secondaryCancelFn.value = String(number), sharedRuntimeState.activePixelSpan[secondaryNotifyFn.key] = number;
          } else sharedRuntimeState.activePixelSpan[secondaryNotifyFn.key] = secondaryCancelFn.value;
        }
        modalEl();
      }), ga.appendChild(labelEl);
    }
  }
}
function primaryLineOffset() {
  let secondaryLabelEl = {};
  if (sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.programs) for (let secondaryNotifyFn of sharedRuntimeState.renderEngine.programs.values()) {
    let secondaryCancelFn = secondaryNotifyFn.definition && secondaryNotifyFn.definition.category || "other";
    secondaryLabelEl[secondaryCancelFn] = (secondaryLabelEl[secondaryCancelFn] || 0) + 1;
  }
  return secondaryLabelEl;
}
function pitchFlag() {
  if (!ba) return;
  let primaryEntryList = primaryLineOffset();
  ba.innerHTML = '';
  for (let secondaryNotifyFn of EFFECT_CATEGORY_IDS) {
    let labelEl = document.createElement("label");
    labelEl.className = "check";
    let inputEl = document.createElement("input");
    inputEl.type = "checkbox", inputEl.id = "exp-cat-" + secondaryNotifyFn, inputEl.checked = sharedRuntimeState.activePixelSpan.categorySet.includes(secondaryNotifyFn), inputEl.addEventListener("change", () => {
      let set = new Set(sharedRuntimeState.activePixelSpan.categorySet);
      inputEl.checked ? set.add(secondaryNotifyFn) : set.delete(secondaryNotifyFn), sharedRuntimeState.activePixelSpan.categorySet = [...set], modalEl();
    });
    let spanEl = document.createElement("span"),
      secondaryCancelFn = secondaryNotifyFn === "matte" || secondaryNotifyFn === "opacity" ? " <small>(ubah komposisi)</small>" : '';
    spanEl.innerHTML = "<b>" + sharedRuntimeState.activeHandlerFn(secondaryNotifyFn) + ' (' + (primaryEntryList[secondaryNotifyFn] || 0) + ")</b>" + secondaryCancelFn, labelEl.appendChild(inputEl), labelEl.appendChild(spanEl), ba.appendChild(labelEl);
  }
}
function groupNode() {
  xi && (xi.checked = !!sharedRuntimeState.activePixelSpan.enabled);
  for (let secondaryNotifyFn of EXP_CONFIG_FIELDS) {
    let element = document.getElementById("exp-" + secondaryNotifyFn.key);
    element && (secondaryNotifyFn.kind === "bool" ? element.checked = !!sharedRuntimeState.activePixelSpan[secondaryNotifyFn.key] : element.value = String(sharedRuntimeState.activePixelSpan[secondaryNotifyFn.key]));
  }
  pitchFlag(), primaryPanelEl();
}
xi?.["addEventListener"]("change", () => {
  sharedRuntimeState.activePixelSpan.enabled = xi.checked, modalEl();
});
for (let [secondaryNotifyFn, secondaryCancelFn] of [["expPresetAman", "aman"], ["expPresetCepat", "cepat"], ["expPresetEkstrem", "ekstrem"], ["expPresetProfil", "profil"]]) document.getElementById(secondaryNotifyFn)?.["addEventListener"]("click", () => {
  let secondaryCharOffset = EXP_CONFIG_PRESETS[secondaryCancelFn];
  sharedRuntimeState.activePixelSpan = {
    ...$t,
    ...secondaryCharOffset,
    categorySet: [...(secondaryCharOffset.categorySet || [])],
    enabled: true
  }, groupNode(), modalEl(), sharedRuntimeState.appendLogMessage("[EXP] Preset " + secondaryCancelFn + " diterapkan.");
});
document.getElementById("expReset")?.["addEventListener"]("click", () => {
  sharedRuntimeState.activePixelSpan = {
    ...$t,
    categorySet: []
  }, groupNode(), modalEl(), sharedRuntimeState.appendLogMessage("[EXP] Eksperimen direset (mati).");
}), document.getElementById("expProfReset")?.["addEventListener"]("click", () => {
  sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.resetProfile(), sharedRuntimeState.appendLogMessage("[EXP] Profil direset.");
}), document.getElementById("expProfCopy")?.["addEventListener"]("click", async () => {
  let secondaryNotifyFn = sharedRuntimeState.renderEngine ? sharedRuntimeState.renderEngine.profileSummary() : null;
  if (!secondaryNotifyFn) {
    sharedRuntimeState.appendLogMessage("[EXP] Belum ada profil: aktifkan Profiler lalu putar/ekspor beberapa frame.");
    return;
  }
  let stringify = JSON.stringify(secondaryNotifyFn, null, 2);
  try {
    await navigator.clipboard.writeText(stringify), sharedRuntimeState.appendLogMessage("[EXP] Profil disalin ke clipboard.");
  } catch {
    sharedRuntimeState.appendLogMessage("[EXP] Clipboard ditolak, profil:\n" + stringify);
  }
}), scrollOffset(), zoomRatio(), groupNode(), sharedRuntimeState.bindTimelineControls(), document.addEventListener("input", a => {
  a.target && a.target.type === "range" && sharedRuntimeState.syncRangeInputFill(a.target);
}), document.querySelectorAll("input[type=range]").forEach(sharedRuntimeState.syncRangeInputFill);
var vr = document.getElementById("settingsDlg");
function some(a) {
  return document.cookie.split('; ').some(secondaryCanvasCtx => secondaryCanvasCtx.startsWith(a + '='));
}
function pendingTokenList(a, b, c) {
  document.cookie = encodeURIComponent(a) + '=' + encodeURIComponent(b) + "; Max-Age=" + c + "; Path=/; SameSite=Lax";
}
function parentRef() {
  let modeToggleBtn = document.getElementById("modeToggleBtn"),
    simpleHint = document.getElementById("simpleHint"),
    simpleHintClose = document.getElementById("simpleHintClose");
  if (!modeToggleBtn || !simpleHint || document.documentElement.classList.contains("simple")) return;
  let pendingButtonEl = "mc_simple_hint_seen",
    primaryIndexMap = () => {
      simpleHint.hidden = true, pendingTokenList(pendingButtonEl, '1', 3600 * 24 * 365);
    };
  some(pendingButtonEl) || (simpleHint.hidden = false), simpleHintClose?.["addEventListener"]("click", a => {
    a.stopPropagation(), primaryIndexMap();
  }), modeToggleBtn.addEventListener("click", () => {
    primaryIndexMap(), sharedRuntimeState.pendingEffectSpec(true);
  });
}
document.getElementById("openSettings").addEventListener("click", () => {
  pendingPreviewEl(), vr.showModal();
}), parentRef();
for (let secondaryNotifyFn of document.querySelectorAll("dialog")) secondaryNotifyFn.addEventListener("click", a => {
  a.target === secondaryNotifyFn && secondaryNotifyFn.close();
}), secondaryNotifyFn.querySelectorAll("[data-close]").forEach(a => a.addEventListener("click", () => secondaryNotifyFn.close()));
document.getElementById("lightbox").addEventListener("close", () => {
  document.getElementById("lightboxBody").innerHTML = '';
}), document.getElementById("hdrOpen").addEventListener("click", () => sharedRuntimeState.activeResolveFn.click()), sharedRuntimeState.playButtonEl.addEventListener("click", a => {
  a.target.closest("#stageBusy, .stage-btn") || sharedRuntimeState.activeColorRgba(!sharedRuntimeState.isPlayingState);
}), document.getElementById("stageBtnSize").addEventListener("click", a => {
  a.stopPropagation(), document.body.classList.toggle("stage-big");
}), typeof ResizeObserver == "function" && new ResizeObserver(() => sharedRuntimeState.getPos()).observe(sharedRuntimeState.playButtonEl);
var vn = 0;

  defineRuntimeProperty('inspectorEmptyStateEl', () => st, v => { st = v; });
  defineRuntimeProperty('inspectorPanelEl', () => vr, v => { vr = v; });
  defineRuntimeProperty('inspectorToggleBtn', () => vn, v => { vn = v; });
  registerRuntimeExports({ isInspectorAdvanced: panelEl, activeGainVal: _t, activeSelectEl: pendingPreviewEl });
  defineRuntimeProperty('advancedModeCheckbox', () => pa, v => { pa = v; });
}
