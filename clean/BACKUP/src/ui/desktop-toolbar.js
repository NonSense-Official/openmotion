import { registerRuntimeExports, defineRuntimeProperty } from '../core/runtime-shared.js';
import { parseHexColor, createElasticEasing, SIMPLEX_PERM_TABLE, parseEasingExpression, resolveEasingFunction } from '../core/easing.js';
import { evaluateLayerGain, indexSceneHierarchy, formatRgbaString } from '../core/geometry.js';
import { WebGLRenderEngine, probeExportCapabilities } from '../effects/webgl-engine.js';
import { getActiveScene, groupStackRef, getRuntimeState } from '../core/engine-runtime.js';
import { createDesktopUndoBridge } from './desktop-undo-bridge.js';
import { initDesktopMultiSelect } from './desktop-multi-select.js';

export function initDesktopToolbar() {
  const _rtLive = getRuntimeState();
  const undoBridge = createDesktopUndoBridge({ liveState: _rtLive });
  const { sceneSnapshot, pushUndo, applySceneSnapshot, undoScene, redoScene } = undoBridge;

(function mcThemeStyle() {
  if (document.getElementById("mc-mc-style")) return;
  const s = document.createElement("style");
  s.id = "mc-mc-style";
  s.textContent = `
:root{--bg:#141720;--bg-deep:#0D1016;--bg-alt:#191B27;--panel:#202537;--surface:#1E2239;--card:#272D3D;--card2:#2F354D;--card3:#343851;--line:#2E3446;--line2:#3D4356;--text:#fff;--muted:#848C98;--hint:#9EA1A7;--accent:#00FFA9;--accent-ink:#03231A;--accent-blue:#5D9DCB;--danger:#FF4544;--radius:8px}
body{background:var(--bg);color:var(--text)}
dialog, .mc-dialog, #mc-props, #mc-elembar, .tl-ctx, #mc-add-menu{background:var(--panel);border-color:var(--line2);color:var(--text)}
#top{background:var(--panel);border-bottom:1px solid var(--line)}
#stage{background:var(--bg-deep)}
.tl-toolbar,#timeline-wrap,#panes,#transport{background:var(--bg-alt)}
#timeline-ruler{background:#151723}
#timeline-inner{background:var(--bg-alt)}
.tl-track{border-color:var(--line)}
.tl-label{color:#fff}
.tl-block{border-radius:5px;box-shadow:none}
#tl-playhead{background:#fff;width:2px}
.btn.primary{background:var(--accent)!important;color:#03231A!important;border-color:transparent!important}
.btn:not(.primary):not(.ghost){background:var(--card);border-color:var(--line2);color:var(--text)}
.btn.ghost{background:var(--card);border-color:var(--line2);color:var(--text)}
.mc-chip.on{background:var(--accent);color:#03231A!important;border-color:transparent!important}
.mc-chip{background:var(--card);border-color:var(--line2);color:var(--text)}
.card{background:var(--surface);border-color:var(--line2)}
.status-box{background:var(--card);border-color:var(--line2)}
input,select,textarea{background:var(--card);border-color:var(--line2);color:var(--text)}
.mc-sw{border-color:var(--line2)}
.mc-sw.on{border-color:#fff;outline:2px solid var(--accent)}
/* home/landing: tema terang ala MC */
#mc-landing{background:#F6F6F6}
#mc-landing .mc-logo{color:#202239;background:none;-webkit-background-clip:text;background-clip:text}
#mc-landing .mc-sub{color:#4F5858}
#mc-landing .mc-btn.primary{background:#00FFA9!important;color:#03231A!important}
.mc-recent h4{color:#202239}
.mc-recent button{background:#fff;color:#202239;border:1px solid #E3E6EC}
.mc-dialog{background:#EDEEF0;border-color:#DFE2E8;color:#202239}
.mc-dialog h2{color:#202239}
.mc-dialog label{color:#4F5858}
.mc-dialog input,.mc-dialog select,.mc-dialog textarea{background:#fff;border-color:#D9DDE4;color:#202239}
.mc-dialog .mc-chip{background:#fff;color:#202239;border-color:#D9DDE4}
.mc-dialog .mc-chip.on{background:#00FFA9;color:#03231A;border-color:transparent}
.mc-dialog .btn.primary{background:#00FFA9!important;color:#03231A!important}
.mc-dialog .mc-btn{background:var(--card);color:var(--text)}
.mc-props-sec{color:var(--muted)}
#mc-elembar button:disabled{opacity:.4}`;
  document.head.appendChild(s);
})();
(function mcBootGate() {
  const m = /\/proyek\/([A-Za-z0-9_-]{8,64})/.exec(location.pathname);
  if (m) {
    _rtLive.mcProjectId = m[1];
    setTimeout(() => _rtLive.mcOpenProject(m[1]), 0);
    return;
  }
  const q = location.search || '';
  if (/mode=(simple|instant)/.test(q) || /motioncraft=/.test(q) || /proj=/.test(q)) return;

})();
window.addEventListener("dragenter", a => {
  a.dataTransfer && [...a.dataTransfer.types].includes("Files") && (_rtLive.inspectorToggleBtn++, document.body.classList.add("dragging"));
}), window.addEventListener("dragleave", () => {
  _rtLive.inspectorToggleBtn = Math.max(0, _rtLive.inspectorToggleBtn - 1), _rtLive.inspectorToggleBtn || document.body.classList.remove("dragging");
}), window.addEventListener("dragover", a => a.preventDefault()), window.addEventListener("drop", a => {
  a.preventDefault(), _rtLive.inspectorToggleBtn = 0, document.body.classList.remove("dragging");
  let primaryEndMs = [...(a.dataTransfer && a.dataTransfer.files || [])];
  if (!primaryEndMs.length || !_rtLive.renderEngine) return;
  let primaryCommitFn = primaryEndMs.filter(secondaryCanvasCtx => /\.xml$/i.test(secondaryCanvasCtx.name) || /xml/.test(secondaryCanvasCtx.type)),
    primaryNotifyFn = primaryEndMs.filter(secondaryCanvasCtx => !primaryCommitFn.includes(secondaryCanvasCtx));
  (async () => {
    primaryCommitFn.length && (await _rtLive.activeDepthLevel(primaryCommitFn)), primaryNotifyFn.length && (await _rtLive.pendingPlayState(primaryNotifyFn));
  })().catch(secondaryCanvasCtx => _rtLive.appendLogMessage("[IMPORT] " + secondaryCanvasCtx.message));
}), function bindTracksCtx() {
  let tracksButton = document.getElementById("timeline-tracks");
  if (!tracksButton || tracksButton.__ctxBound) return;
  tracksButton.__ctxBound = true;
  tracksButton.addEventListener("contextmenu", a => {
    let trackEl2 = a.target && a.target.closest && a.target.closest(".tl-track"),
      layerEl2 = trackEl2 && trackEl2.__layer;
    if (!layerEl2) return;
    a.preventDefault(), a.stopPropagation(), _rtLive.openLayerCtx(layerEl2, a.clientX, a.clientY);
  });
}();
var Ia = [],
  Ni = [],
  ot = -1;
function getEl2(a) {
  return document.getElementById(a);
}
function _i(a, b, c) {
  let inputEl = document.createElement("input");
  inputEl.type = "file", inputEl.accept = a, inputEl.multiple = !!b, inputEl.onchange = () => {
    let primaryEndMs = [...inputEl.files];
    primaryEndMs.length && c(primaryEndMs);
  }, inputEl.click();
}
function byteCount(a) {
  document.querySelectorAll("#sTabs .s-tab").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.toggle("active", secondaryCanvasCtx.dataset.s === a));
  for (let secondaryNotifyFn of ["media", "audio", "text"]) getEl2("sp-" + secondaryNotifyFn).hidden = secondaryNotifyFn !== a;
}
function muteState(a) {
  Ia = a;
  let primaryEntryList = getEl2("sMediaStrip");
  if (primaryEntryList) {
    if (primaryEntryList.innerHTML = '', getEl2("sFillAll").hidden = a.length < 2, !a.length) {
      primaryEntryList.innerHTML = "<div class=\"s-empty\">Preset ini tidak memakai foto atau video.</div>";
      return;
    }
    a.forEach((secondaryCanvasCtx, b) => {
      let buttonEl = document.createElement("button");
      buttonEl.type = "button", buttonEl.className = "s-tile", buttonEl.setAttribute("aria-label", "Ganti media " + (b + 1));
      let secondaryNotifyFn = _rtLive.mediaUriMap.get(secondaryCanvasCtx.uri) || _rtLive.sampleImageNames[0] || '';
      buttonEl.appendChild(_rtLive.createMediaThumbnail(secondaryNotifyFn, "s-thumb", {
        preview: false
      }));
      let spanEl = document.createElement("span");
      spanEl.className = "s-num", spanEl.textContent = String(b + 1);
      let spanEl2 = document.createElement("span");
      spanEl2.className = "s-swap", spanEl2.innerHTML = "<svg class=\"i\"><use href=\"#i-upload\"/></svg>", buttonEl.appendChild(spanEl), buttonEl.appendChild(spanEl2), buttonEl.addEventListener("click", () => {
        _i("image/*,video/*", false, ([primaryFrameTime]) => colorRgba(secondaryCanvasCtx, primaryFrameTime).catch(a4 => _rtLive.appendLogMessage("[SIMPLE] " + a4.message)));
      }), primaryEntryList.appendChild(buttonEl);
    });
  }
}
async function secondaryFilterFn(a, b) {
  _rtLive.mediaUriMap.set(a.uri, b), await _rtLive.activeItemIndex(b);
}
async function colorRgba(a, b) {
  let secondaryNotifyFn = _rtLive.layerTimeOffsetMs.length;
  await _rtLive.pendingPlayState([b]);
  let secondaryCancelFn = _rtLive.layerTimeOffsetMs[_rtLive.layerTimeOffsetMs.length - 1];
  !secondaryCancelFn || _rtLive.layerTimeOffsetMs.length === secondaryNotifyFn || (await _rtLive.runBusyIndicatorTask("media:pick", "Memuat " + secondaryCancelFn.name + '…', async () => {
    await secondaryFilterFn(a, secondaryCancelFn.name), _rtLive.renderEngine.setImages(_rtLive.collectImageMediaMap()), _rtLive.isDirty = true;
  }), _rtLive.updateGroupBreadcrumbs(), _rtLive.populateLayerSelector());
}
async function primaryEffectSpec(a) {
  let secondaryNotifyFn = _rtLive.layerTimeOffsetMs.length;
  await _rtLive.pendingPlayState(a);
  let slice = _rtLive.layerTimeOffsetMs.slice(secondaryNotifyFn);
  slice.length && (await _rtLive.runBusyIndicatorTask("media:pick", "Memasang media…", async () => {
    for (let n = 0; n < Ia.length && n < slice.length; n++) await secondaryFilterFn(Ia[n], slice[n].name);
    _rtLive.renderEngine.setImages(_rtLive.collectImageMediaMap()), _rtLive.isDirty = true;
  }), _rtLive.updateGroupBreadcrumbs(), _rtLive.populateLayerSelector());
}
function loopState(a) {
  let primaryEntryList = getEl2("sAudioList");
  if (primaryEntryList) {
    if (primaryEntryList.innerHTML = '', !a.length) {
      primaryEntryList.innerHTML = "<div class=\"s-empty\" style=\"padding-left:14px\">Preset ini tidak punya audio.</div>";
      return;
    }
    a.forEach((secondaryCanvasCtx, b) => {
      let divEl = document.createElement("div");
      divEl.className = "s-row";
      let secondaryNotifyFn = _rtLive.pendingBlendSpec.get(secondaryCanvasCtx.id) || '';
      divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-music\"/></svg>\n            <div class=\"s-row-body\">\n                <div class=\"s-row-title\"></div>\n                <div class=\"s-row-sub\"></div>\n            </div>", divEl.querySelector(".s-row-title").textContent = a.length > 1 ? "Audio " + (b + 1) : "Audio", divEl.querySelector(".s-row-sub").textContent = secondaryNotifyFn || secondaryCanvasCtx.label || '-';
      let buttonEl = document.createElement("button");
      buttonEl.type = "button", buttonEl.className = "btn sm", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>Ganti", buttonEl.addEventListener("click", () => {
        _i("audio/*,video/*", false, ([primaryFrameTime]) => {
          let secondaryCancelFn = getActiveScene() ? _rtLive.activeEntryList(getActiveScene(), 0, [])[0] : null,
            secondaryCharOffset = secondaryCancelFn ? secondaryCancelFn.layer.id || "audio-0" : "main-audio",
            secondaryOffsetVec = _rtLive.pendingBlendSpec.get(secondaryCharOffset);
          _rtLive.pendingBlendSpec.set(secondaryCanvasCtx.id, primaryFrameTime.name), _rtLive.activeAudioBuf(primaryFrameTime), secondaryCanvasCtx.id !== secondaryCharOffset && (secondaryOffsetVec ? _rtLive.pendingBlendSpec.set(secondaryCharOffset, secondaryOffsetVec) : _rtLive.pendingBlendSpec.delete(secondaryCharOffset), _rtLive.activeToolbarEl(), _rtLive.showRuntimeToast({
            force: true
          }), _rtLive.refreshTimelineAndInspector()), _rtLive.appendLogMessage("[SIMPLE] Audio " + (b + 1) + " diganti: " + primaryFrameTime.name);
        });
      }), divEl.appendChild(buttonEl), primaryEntryList.appendChild(divEl);
    });
  }
}
function rulerEl(a, b, c, d) {
  for (let secondaryNotifyFn of a || []) {
    if (!secondaryNotifyFn) continue;
    if (String(secondaryNotifyFn.tag || '').toLowerCase() === "text") {
      let secondaryCancelFn = b + (secondaryNotifyFn.startTime || 0);
      c.push({
        layer: secondaryNotifyFn,
        start: secondaryCancelFn,
        end: b + (Number(secondaryNotifyFn.endTime) || (secondaryNotifyFn.startTime || 0) + 1000)
      });
    } else {
      if (_rtLive.isGroupContainerLayer(secondaryNotifyFn)) {
        if (d.has(secondaryNotifyFn.scene)) continue;
        d.add(secondaryNotifyFn.scene), rulerEl(secondaryNotifyFn.scene.layers, b + (secondaryNotifyFn.startTime || 0), c, d);
      }
    }
  }
}
function playState() {
  if (!getActiveScene()) return;
  let primaryEndMs = [];
  rulerEl(getActiveScene().layers, 0, primaryEndMs, new Set()), Ni = primaryEndMs, ot >= primaryEndMs.length && (ot = -1);
  let primaryEntryList = getEl2("sTextStrip");
  primaryEntryList.innerHTML = '', primaryEndMs.length || (primaryEntryList.innerHTML = "<div class=\"s-empty\">Preset ini tidak punya layer teks.</div>"), primaryEndMs.forEach((a, b) => {
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "s-chip" + (b === ot ? " on" : ''), buttonEl.textContent = String(a.layer.textContent || '').trim() || "(kosong)", buttonEl.addEventListener("click", () => passIndex(b)), primaryEntryList.appendChild(buttonEl);
  }), getEl2("sTextEditWrap").hidden = ot < 0, dirtyFlag();
}
function passIndex(a) {
  let secondaryNotifyFn = Ni[a];
  if (!secondaryNotifyFn) return;
  ot = a, [...getEl2("sTextStrip").children].forEach((secondaryCanvasCtx, b) => secondaryCanvasCtx.classList && secondaryCanvasCtx.classList.toggle('on', b === a)), getEl2("sTextEditWrap").hidden = false, getEl2("sTextEdit").value = secondaryNotifyFn.layer.textContent || '';
  let formatFn = Math.max(0, secondaryNotifyFn.end - secondaryNotifyFn.start);
  _rtLive.seekPlayheadMs(secondaryNotifyFn.start + Math.min(800, formatFn / 2));
}
function primarySlotIndex() {
  let map = new Map();
  for (let secondaryNotifyFn of Ni) {
    let secondaryCancelFn = secondaryNotifyFn.layer.font || '';
    if (!secondaryCancelFn.includes("imported?name=")) continue;
    let match = secondaryCancelFn.match(/name=([^&]+)/);
    if (!match) continue;
    let primaryEntryList = decodeURIComponent(match[1]);
    map.set(primaryEntryList.replace(/\.[^/.]+$/, ''), primaryEntryList);
  }
  return map;
}
function dirtyFlag() {
  let primaryEntryList = getEl2("sFontBox");
  if (!primaryEntryList) return;
  primaryEntryList.innerHTML = '';
  let primaryColumnEl = primarySlotIndex(),
    primaryIndexMap = (a, b) => !!(_rtLive.renderEngine && _rtLive.renderEngine.customFonts && (_rtLive.renderEngine.customFonts.has(a) || _rtLive.renderEngine.customFonts.has(b))),
    primaryStateMap = a => _i(".ttf,.otf,.woff,.woff2", false, async ([secondaryCanvasCtx]) => {
      try {
        await window.MC.loadFont(a || secondaryCanvasCtx.name, secondaryCanvasCtx);
      } catch (secondaryNotifyFn) {
        alert("Gagal memuat font: " + secondaryNotifyFn.message);
      }
      dirtyFlag();
    });
  if (!primaryColumnEl.size) {
    let divEl = document.createElement("div");
    divEl.className = "s-row", divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-type\"/></svg><div class=\"s-row-body\"><div class=\"s-row-title\">Font kustom</div><div class=\"s-row-sub\">Preset ini tidak meminta font impor</div></div>";
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn sm", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>Import font", buttonEl.addEventListener("click", () => primaryStateMap(null)), divEl.appendChild(buttonEl), primaryEntryList.appendChild(divEl);
    return;
  }
  for (let [secondaryNotifyFn, secondaryCancelFn] of primaryColumnEl) {
    let primaryOutputList = primaryIndexMap(secondaryNotifyFn, secondaryCancelFn),
      divEl = document.createElement("div");
    divEl.className = "s-row", divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-type\"/></svg><div class=\"s-row-body\"><div class=\"s-row-title\"></div><div class=\"s-row-sub\"></div></div>", divEl.querySelector(".s-row-title").textContent = secondaryNotifyFn, divEl.querySelector(".s-row-sub").textContent = primaryOutputList ? "Font aktif" : "Belum diimport";
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn sm" + (primaryOutputList ? '' : " primary"), buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>" + (primaryOutputList ? "Ganti font" : "Import font"), buttonEl.addEventListener("click", () => primaryStateMap(secondaryNotifyFn)), divEl.appendChild(buttonEl), primaryEntryList.appendChild(divEl);
  }
}
function curveSpec(a) {
  let url = new URL(location.href);
  a ? url.searchParams.set("mode", "simple") : url.searchParams.delete("mode"), location.href = url.toString();
}
function primaryOffsetVec(a) {
  let primaryEntryList = getEl2("sp-start");
  if (primaryEntryList) {
    primaryEntryList.hidden = !a;
    for (let secondaryNotifyFn of ["sp-media", "sp-audio", "sp-text", "sTabs", "sTransport"]) {
      let primaryColumnEl = getEl2(secondaryNotifyFn);
      primaryColumnEl && (primaryColumnEl.hidden = !!a);
    }
    a ? (getEl2("sTitle").textContent = "Masukkan link MotionCraft", getEl2("sMotionCraftError").hidden = true, getEl2("sMotionCraftInput").focus({
      preventScroll: true
    })) : (getEl2("sTabs").hidden = false, getEl2("sTransport").hidden = false);
  }
}
async function pendingStatusEl() {
  let primaryEntryList = getEl2("sMotionCraftInput"),
    primaryColumnEl = getEl2("sMotionCraftError"),
    secondaryNotifyFn = primaryEntryList ? primaryEntryList.value.trim() : '';
  if (!secondaryNotifyFn) {
    primaryColumnEl.textContent = "Masukkan link MotionCraft dulu.", primaryColumnEl.hidden = false;
    return;
  }
  primaryColumnEl.hidden = true;
  let primaryOutputList = getEl2("sMotionCraftLoad");
  primaryOutputList && (primaryOutputList.disabled = true);
  try {
    await window.MC.loadPreset(secondaryNotifyFn), primaryOffsetVec(false), byteCount("media");
  } catch (secondaryCancelFn) {
    primaryColumnEl.textContent = "Gagal membuka preset: " + secondaryCancelFn.message, primaryColumnEl.hidden = false, _rtLive.appendLogMessage("[SIMPLE] " + secondaryCancelFn.message);
  } finally {
    primaryOutputList && (primaryOutputList.disabled = false);
  }
}
function updateClock2() {
  let secondaryNotifyFn = document.documentElement,
    primaryEntryList = getEl2("sSeek"),
    primaryColumnEl = getEl2("sPlay"),
    primaryOutputList = getEl2("sTime"),
    primaryFooterEl = getEl2("sExportBtn"),
    primaryToolbarEl = getEl2("sExportTxt"),
    siblingEl = false,
    secondaryCancelFn = null;
  document.querySelectorAll("#sTabs .s-tab").forEach(a => a.addEventListener("click", () => byteCount(a.dataset.s))), getEl2("sModeBtn")?.["addEventListener"]("click", () => curveSpec(false)), getEl2("sSettingsBtn")?.["addEventListener"]("click", () => {
    _rtLive.activeSelectEl(), _rtLive.inspectorPanelEl.showModal();
  }), getEl2("sMotionCraftLoad")?.["addEventListener"]("click", pendingStatusEl), getEl2("sMotionCraftInput")?.["addEventListener"]("keydown", a => {
    a.key === "Enter" && pendingStatusEl();
  }), primaryColumnEl.addEventListener("click", () => _rtLive.activeColorRgba(!_rtLive.isPlayingState)), primaryEntryList.addEventListener("pointerdown", () => {
    siblingEl = true;
  }), window.addEventListener("pointerup", () => {
    siblingEl = false;
  }), primaryEntryList.addEventListener("input", () => {
    _rtLive.syncRangeInputFill(primaryEntryList), _rtLive.videoExportActive.value = primaryEntryList.value, _rtLive.videoExportActive.dispatchEvent(new Event("input", {
      bubbles: true
    }));
  }), getEl2("sFillAll").addEventListener("click", () => {
    _i("image/*,video/*", true, a => primaryIndexMap(a));
  });
  let primaryIndexMap = a => primaryEffectSpec(a).catch(secondaryCanvasCtx => _rtLive.appendLogMessage("[SIMPLE] " + secondaryCanvasCtx.message));
  getEl2("sTextEdit").addEventListener("input", a => {
    let secondaryCharOffset = Ni[ot];
    if (!secondaryCharOffset) return;
    secondaryCharOffset.layer.textContent = a.target.value;
    let secondaryCleanupFn = getEl2("sTextStrip").children[ot];
    secondaryCleanupFn && (secondaryCleanupFn.textContent = a.target.value.trim() || "(kosong)"), _rtLive.isDirty = true;
  });
  let primaryStateMap = () => secondaryNotifyFn.classList.remove("s-export");
  primaryFooterEl.addEventListener("click", () => {
    let primaryDockEl = getEl2("expCodec"),
      primaryStageEl = getEl2("expAudioSr");
    if (primaryDockEl && (primaryDockEl.value = "h264"), primaryStageEl && (primaryStageEl.value = "auto"), !_rtLive.timelineTracksEl) {
      let primaryRulerEl = getEl2("expStartSec");
      primaryRulerEl && (primaryRulerEl.value = '0'), typeof _rtLive.pendingChildNode == "function" && _rtLive.pendingChildNode();
    }
    secondaryNotifyFn.classList.add("s-export");
  }), getEl2("sExportClose").addEventListener("click", primaryStateMap), getEl2("panes").addEventListener("click", a => {
    a.target === getEl2("panes") && primaryStateMap();
  }), setInterval(() => {
    if (getActiveScene()) {
      let round = Math.round(getActiveScene().totalTime);
      primaryEntryList.max !== String(round) && (primaryEntryList.max = String(round)), siblingEl || (primaryEntryList.value = String(Math.round(_rtLive.playheadTimeMs)), _rtLive.syncRangeInputFill(primaryEntryList));
      let primaryHandlerFn = a => {
        let floor = Math.floor(a / 1000);
        return String(Math.floor(floor / 60)).padStart(2, '0') + ':' + String(floor % 60).padStart(2, '0');
      };
      primaryOutputList.textContent = primaryHandlerFn(_rtLive.playheadTimeMs) + " · " + primaryHandlerFn(getActiveScene().totalTime);
    }
    secondaryCancelFn !== _rtLive.isPlayingState && (secondaryCancelFn = _rtLive.isPlayingState, primaryColumnEl.innerHTML = "<svg class=\"i\"><use href=\"#i-" + (_rtLive.isPlayingState ? "pause" : "play") + "\"/></svg>");
    let secondaryCharOffset = _rtLive.timelineTracksEl && _rtLive.playbackRafId.max ? Math.round(Number(_rtLive.playbackRafId.value) / Number(_rtLive.playbackRafId.max) * 100) : null,
      secondaryCleanupFn = secondaryCharOffset === null ? "Ekspor" : secondaryCharOffset + '%';
    primaryToolbarEl.textContent !== secondaryCleanupFn && (primaryToolbarEl.textContent = secondaryCleanupFn);
  }, 150);
}
_rtLive.isSimpleMode && updateClock2(), _rtLive.pendingActiveItem().catch(a => {
  _rtLive.appendLogMessage("[ERROR] " + a.message), _rtLive.audioDecodeContext.textContent = "Gagal memuat preset", _rtLive.pendingScrollOffset("Gagal memuat preset: " + a.message);
  let bootError = document.getElementById("bootError"),
    bootErrorText = document.getElementById("bootErrorText");
  bootError && bootErrorText && (bootErrorText.textContent = '\x0a' + (a.stack || a.message || String(a)), bootError.style.display = "block");
});

function mcInitTopbar() {
  const style = document.getElementById("mc-mc-style") || document.getElementById("mc-feature-style") || document.createElement("style");
  if (!style.parentNode) document.head.appendChild(style);
  style.textContent += `
#mc-top {position:relative}
#mcTopUndo,#mcTopRedo{border-radius:6px;padding:5px 7px}
#mcTopMore{border-radius:6px;padding:5px 10px}
#mcTopMenu{position:fixed;z-index:901;min-width:210px;background:var(--panel);border:1px solid var(--line2);border-radius:10px;padding:6px;display:none;flex-direction:column;gap:2px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
#mcTopMenu.on{display:flex}
#mcTopMenu button{display:flex;align-items:center;gap:8px;background:none;border:none;color:var(--text);padding:8px 10px;border-radius:6px;text-align:left;font-size:13px;cursor:pointer}
#mcTopMenu button:hover{background:var(--card)}
#mcTopMenu .mc-top-sep{height:1px;background:var(--line2);margin:4px 4px}
#mcTopMenu .mc-mn-chk{width:16px;text-align:center;color:var(--accent)}
#mc-add{position:fixed;right:18px;bottom:26px;z-index:900;padding:12px 20px;border-radius:14px;background:var(--accent);color:#03231A!important;border:none;font-weight:700;font-size:14px;box-shadow:0 6px 18px rgba(0,255,169,.25);transition:transform .1s}
#mc-add:hover{transform:translateY(-1px)}
#mcGridOverlay{position:absolute;inset:0;z-index:4;pointer-events:none;display:none;background-image:linear-gradient(rgba(0,255,169,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,169,.14) 1px,transparent 1px);background-size:18px 18px}
#mcGridOverlay.on{display:block}
#mcGuideOverlay{position:absolute;inset:0;z-index:4;pointer-events:none;display:none}
#mcGuideOverlay.on{display:block}
#mcGuideOverlay i{position:absolute;background:var(--accent-blue);opacity:.7}
#mcTopTitleBtn{background:none;border:none;color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:4px 8px;border-radius:6px}
#mcTopTitleBtn:hover{background:var(--card)}
#mcTopTitleInput{background:var(--card);border:1px solid var(--accent);color:var(--text);border-radius:6px;padding:4px 8px;font-size:14px}
`;
  const actions = document.querySelector(".top-actions");
  if (!actions || document.getElementById("mcTopUndo")) return;
  const mk = (id, html, title, fn) => {
    const b = document.createElement("button");
    b.id = id, b.type = "button", b.className = "btn ghost icon", b.title = title, b.innerHTML = html;
    b.addEventListener("click", fn);
    return b;
  };
  const undo = mk("mcTopUndo", '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.5 15a9 9 0 1 0 2-9.5L1 10"/></svg>', "Batalkan (Ctrl+Z)", () => undoScene());
  const redo = mk("mcTopRedo", '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2-9.5L23 10"/></svg>', "Ulangi (Ctrl+Y)", () => redoScene());
  const more = mk("mcTopMore", "⋯", "Lainnya", e => {
    e.stopPropagation();
    const m = document.getElementById("mcTopMenu");
    if (!m) return;
    m.classList.toggle("on");
    const r = more.getBoundingClientRect();
    m.style.top = r.bottom + 8 + "px";
    m.style.left = Math.max(8, r.right - 210) + "px";
  });
  actions.insertBefore(more, actions.querySelector("#openSettings"));
  actions.insertBefore(redo, more);
  actions.insertBefore(undo, redo);

  const sTitle = document.getElementById("sTitle");
  if (sTitle && !document.getElementById("mcTopTitleBtn")) {
    const b = document.createElement("button");
    b.id = "mcTopTitleBtn", b.type = "button", b.textContent = sTitle.textContent || "Proyek Baru";
    sTitle.replaceWith(b);
    const commit = () => {
      const inp = document.getElementById("mcTopTitleInput");
      const nm = (inp && inp.value.trim()) || getActiveScene() && getActiveScene().title || "Proyek Baru";
      if (getActiveScene()) getActiveScene().title = nm;
      document.getElementById("mcTopTitleBtn").textContent = nm;
      document.getElementById("mcTopTitleBtn").style.display = "";
      window.__mcTitleBtn = nm;
      _rtLive.mcScheduleSave();
      _rtLive.appendLogMessage("[PROYEK] judul: " + nm);
    };
    b.addEventListener("click", () => {
      const cur = b.textContent;
      b.style.display = "none";
      const inp = document.createElement("input");
      inp.id = "mcTopTitleInput", inp.type = "text", inp.value = cur, inp.maxLength = 60;
      b.parentNode.insertBefore(inp, b);
      inp.focus();
      inp.select();
      const done = () => {
        commit();
        inp.remove();
      };
      inp.addEventListener("keydown", ev => {
        if (ev.key === "Enter") done();
        if (ev.key === "Escape") {
          b.style.display = "";
          inp.remove();
        }
      });
      inp.addEventListener("blur", done);
    });
  }

  const menu = document.createElement("div");
  menu.id = "mcTopMenu";
  menu.innerHTML =
    '<button data-act="import"><span>Impor…</span></button>' +
    '<button data-act="grid"><span class="mc-mn-chk">ᗄ</span>Grid</button>' +
    '<button data-act="guide"><span class="mc-mn-chk">ᗄ</span>Panduan</button>' +
    '<div class="mc-top-sep"></div>' +
    '<button data-act="save">Simpan sekarang</button>' +
    '<button data-act="settings">Setelan</button>' +
    '<button data-act="home">Ke beranda</button>';
  document.body.appendChild(menu);
  menu.querySelectorAll("button[data-act]").forEach(b => b.addEventListener("click", () => {
    menu.classList.remove("on");
    const act = b.dataset.act;
    if (act === "import") return mcOpenImportDlg();
    if (act === "grid") return mcToggleStageOverlay("mcGridOverlay");
    if (act === "guide") return mcToggleStageOverlay("mcGuideOverlay");
    if (act === "save") return _rtLive.mcSaveProject();
    if (act === "settings") return document.getElementById("openSettings").click();
    if (act === "home") location.href = "/";
  }));

  menu.querySelector('[data-act="grid"] .mc-mn-chk').style.opacity = "0";
  menu.querySelector('[data-act="guide"] .mc-mn-chk').style.opacity = "0";
  document.addEventListener("click", e => {
    const m = document.getElementById("mcTopMenu");
    if (m && m.classList.contains("on") && !e.target.closest("#mcTopMenu") && !e.target.closest("#mcTopMore")) m.classList.remove("on");
  });
  window.addEventListener("keydown", e => {
    const m = document.getElementById("mcTopMenu");
    if (m && e.key === "Escape") m.classList.remove("on");
  });

  const st = document.getElementById("stage");
  if (st && !document.getElementById("mcGridOverlay")) {
    const g = document.createElement("div"), gd = document.createElement("div");
    g.id = "mcGridOverlay", gd.id = "mcGuideOverlay";
    gd.innerHTML = '<i style="left:33.33%;top:0;bottom:0;width:1px"></i><i style="left:66.66%;top:0;bottom:0;width:1px"></i><i style="top:33.33%;left:0;right:0;height:1px"></i><i style="top:66.66%;left:0;right:0;height:1px"></i>';
    st.appendChild(g), st.appendChild(gd);
  }

  const stObs = new MutationObserver(() => {
    if (!getActiveScene() || !document.getElementById("mcTopTitleBtn")) return;
    const s = getActiveScene().title || "Proyek Baru";
    const b = document.getElementById("mcTopTitleBtn");
    if (b.textContent !== s && !window.__mcTitleEdit) b.textContent = s;
  });
  stObs.observe(document.querySelector("#sTop") || document.body, { subtree: true, childList: true, characterData: true });
}
function mcToggleStageOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const on = !el.classList.contains("on");
  el.classList.toggle("on", on);
  const term = id === "mcGridOverlay" ? "Grid" : "Panduan";
  _rtLive.appendLogMessage("[VIEW] " + term + (on ? " tampil" : " sembunyi"));
  const btn = document.querySelector('#mcTopMenu button[data-act="' + (id === "mcGridOverlay" ? "grid" : "guide") + '"] .mc-mn-chk');
  btn && (btn.style.opacity = on ? "1" : "0");
}
function mcOpenImportDlg() {
  if (document.getElementById("mc-import-back")) return;
  const back = document.createElement("div");
  back.id = "mc-import-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="mc-dialog" style="max-width:440px;width:100%"><h2>Impor</h2>' +
    '<div class="mc-props-sec">Dari file</div>' +
    '<button class="btn" type="button" id="mc-imp-file" style="width:100%;justify-content:center">Pilih file XML (.xml / .xml2)</button>' +
    '<div class="mc-props-sec">Link MotionCraft</div>' +
    '<div style="display:flex;gap:6px"><input id="mc-imp-am" type="url" placeholder="https://example.com/scene.xml" style="flex:1"><button class="btn" type="button" id="mc-imp-mc-go">Buka</button></div>' +
    '<div class="mc-props-sec">Link Google Drive</div>' +
    '<div style="display:flex;gap:6px"><input id="mc-imp-drive" type="url" placeholder="link berbagi Drive (file XML)" style="flex:1"><button class="btn" type="button" id="mc-imp-drive-go">Ambil</button></div>' +
    '<div class="mc-props-sec">Mulai ulang</div>' +
    '<button class="btn" type="button" id="mc-imp-reset" style="width:100%;justify-content:center">Kembali ke preset contoh</button>' +
    '<div style="margin-top:14px;text-align:right"><button class="btn primary" type="button" id="mc-imp-close">Tutup</button></div></div>';
  document.body.appendChild(back);
  back.addEventListener("click", e => { if (e.target === back) back.remove(); });
  back.querySelector("#mc-imp-close").addEventListener("click", () => back.remove());
  const fi = document.createElement("input");
  fi.type = "file", fi.accept = ".xml,.xml2,text/xml,application/xml", fi.style.display = "none";
  document.body.appendChild(fi);
  back.querySelector("#mc-imp-file").addEventListener("click", () => fi.click());
  fi.addEventListener("change", () => {
    const fs = [...fi.files];
    if (fs.length && _rtLive.activeDepthLevel) _rtLive.activeDepthLevel(fs).catch(e6 => _rtLive.appendLogMessage("[IMPORT] " + e6.message)).then(() => {
      if (document.getElementById("mc-import-back")) document.getElementById("mc-import-back").remove();
    });
    fi.remove();
  });
  back.querySelector("#mc-imp-mc-go").addEventListener("click", () => {
    const v = back.querySelector("#mc-imp-am").value.trim();
    if (!v) return;
    if (_rtLive.linkInputEl) _rtLive.linkInputEl.value = v;
    (_rtLive.activePassIndex ? _rtLive.activePassIndex() : null);
  });
  back.querySelector("#mc-imp-drive-go").addEventListener("click", () => {
    const v = back.querySelector("#mc-imp-drive").value.trim();
    if (!v) return;
    if (_rtLive.audioMasterGain) _rtLive.audioMasterGain.value = v;
    (_rtLive.pendingDirtyFlag ? _rtLive.pendingDirtyFlag() : null);
  });
  back.querySelector("#mc-imp-reset").addEventListener("click", () => {
    if (typeof _rtLive.activeStatusEl == "function") _rtLive.activeStatusEl();
  });
}
mcInitTopbar();

  defineRuntimeProperty('activePlayState', () => ot, v => { ot = v; });
  registerRuntimeExports({ activeByteOffset: muteState, activeCharOffset: loopState, activeLineOffset: playState, pendingEffectSpec: curveSpec, setLandingVisible: primaryOffsetVec });
  initDesktopMultiSelect({ liveState: _rtLive, undoBridge });
}
