import { registerRt, defineRtProp } from '../core/runtime-shared.js';
import { parseHexColor, get, on, obj, _r } from '../core/easing.js';
import { max, get2, handle5 } from '../core/geometry.js';
import { Lt, handle6 } from '../effects/webgl-engine.js';
import { getVal, TeRef, getLiveState } from '../core/engine-runtime.js';
import { createDesktopUndoBridge } from './desktop-undo-bridge.js';
import { initDesktopMultiSelect } from './desktop-multi-select.js';

export function initDesktopToolbar() {
  const _rtLive = getLiveState();
  const undoBridge = createDesktopUndoBridge({ liveState: _rtLive });
  const { sceneSnapshot, pushUndo, applySceneSnapshot, undoScene, redoScene } = undoBridge;


// ===== Restyle 1:1 gaya AM (token dari riset piksel screenshot) =====
(function omAmStyle() {
  if (document.getElementById("om-am-style")) return;
  const s = document.createElement("style");
  s.id = "om-am-style";
  s.textContent = `
:root{--bg:#141720;--bg-deep:#0D1016;--bg-alt:#191B27;--panel:#202537;--surface:#1E2239;--card:#272D3D;--card2:#2F354D;--card3:#343851;--line:#2E3446;--line2:#3D4356;--text:#fff;--muted:#848C98;--hint:#9EA1A7;--accent:#00FFA9;--accent-ink:#03231A;--accent-blue:#5D9DCB;--danger:#FF4544;--radius:8px}
body{background:var(--bg);color:var(--text)}
dialog, .om-dialog, #om-props, #om-elembar, .tl-ctx, #om-add-menu{background:var(--panel);border-color:var(--line2);color:var(--text)}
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
.om-chip.on{background:var(--accent);color:#03231A!important;border-color:transparent!important}
.om-chip{background:var(--card);border-color:var(--line2);color:var(--text)}
.card{background:var(--surface);border-color:var(--line2)}
.status-box{background:var(--card);border-color:var(--line2)}
input,select,textarea{background:var(--card);border-color:var(--line2);color:var(--text)}
.om-sw{border-color:var(--line2)}
.om-sw.on{border-color:#fff;outline:2px solid var(--accent)}
/* home/landing: tema terang ala AM */
#om-landing{background:#F6F6F6}
#om-landing .om-logo{color:#202239;background:none;-webkit-background-clip:text;background-clip:text}
#om-landing .om-sub{color:#4F5858}
#om-landing .om-btn.primary{background:#00FFA9!important;color:#03231A!important}
.om-recent h4{color:#202239}
.om-recent button{background:#fff;color:#202239;border:1px solid #E3E6EC}
.om-dialog{background:#EDEEF0;border-color:#DFE2E8;color:#202239}
.om-dialog h2{color:#202239}
.om-dialog label{color:#4F5858}
.om-dialog input,.om-dialog select,.om-dialog textarea{background:#fff;border-color:#D9DDE4;color:#202239}
.om-dialog .om-chip{background:#fff;color:#202239;border-color:#D9DDE4}
.om-dialog .om-chip.on{background:#00FFA9;color:#03231A;border-color:transparent}
.om-dialog .btn.primary{background:#00FFA9!important;color:#03231A!important}
.om-dialog .om-btn{background:var(--card);color:var(--text)}
.om-props-sec{color:var(--muted)}
#om-elembar button:disabled{opacity:.4}`;
  document.head.appendChild(s);
})();
(function omBootGate() {
  const m = /\/proyek\/([A-Za-z0-9_-]{8,64})/.exec(location.pathname);
  if (m) {
    _rtLive.omProjectId = m[1];
    setTimeout(() => _rtLive.omOpenProject(m[1]), 0);
    return;
  }
  const q = location.search || '';
  if (/mode=(simple|instant)/.test(q) || /alight=/.test(q) || /proj=/.test(q)) return;
  // showOmLanding();
})();
window.addEventListener("dragenter", a => {
  a.dataTransfer && [...a.dataTransfer.types].includes("Files") && (_rtLive.vn++, document.body.classList.add("dragging"));
}), window.addEventListener("dragleave", () => {
  _rtLive.vn = Math.max(0, _rtLive.vn - 1), _rtLive.vn || document.body.classList.remove("dragging");
}), window.addEventListener("dragover", a => a.preventDefault()), window.addEventListener("drop", a => {
  a.preventDefault(), _rtLive.vn = 0, document.body.classList.remove("dragging");
  let arr2 = [...(a.dataTransfer && a.dataTransfer.files || [])];
  if (!arr2.length || !_rtLive.val2) return;
  let items3 = arr2.filter(a2 => /\.xml$/i.test(a2.name) || /xml/.test(a2.type)),
    items4 = arr2.filter(a2 => !items3.includes(a2));
  (async () => {
    items3.length && (await _rtLive.apply18(items3)), items4.length && (await _rtLive.get17(items4));
  })().catch(a2 => _rtLive.handle9("[IMPORT] " + a2.message));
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
    let arr2 = [...inputEl.files];
    arr2.length && c(arr2);
  }, inputEl.click();
}
function apply23(a) {
  document.querySelectorAll("#sTabs .s-tab").forEach(a2 => a2.classList.toggle("active", a2.dataset.s === a));
  for (let val3 of ["media", "audio", "text"]) getEl2("sp-" + val3).hidden = val3 !== a;
}
function bind14(a) {
  Ia = a;
  let res5 = getEl2("sMediaStrip");
  if (res5) {
    if (res5.innerHTML = '', getEl2("sFillAll").hidden = a.length < 2, !a.length) {
      res5.innerHTML = "<div class=\"s-empty\">Preset ini tidak memakai foto atau video.</div>";
      return;
    }
    a.forEach((a2, b) => {
      let buttonEl = document.createElement("button");
      buttonEl.type = "button", buttonEl.className = "s-tile", buttonEl.setAttribute("aria-label", "Ganti media " + (b + 1));
      let val3 = _rtLive.Y.get(a2.uri) || _rtLive.ke[0] || '';
      buttonEl.appendChild(_rtLive.handle14(val3, "s-thumb", {
        preview: false
      }));
      let spanEl = document.createElement("span");
      spanEl.className = "s-num", spanEl.textContent = String(b + 1);
      let spanEl2 = document.createElement("span");
      spanEl2.className = "s-swap", spanEl2.innerHTML = "<svg class=\"i\"><use href=\"#i-upload\"/></svg>", buttonEl.appendChild(spanEl), buttonEl.appendChild(spanEl2), buttonEl.addEventListener("click", () => {
        _i("image/*,video/*", false, ([a3]) => build23(a2, a3).catch(a4 => _rtLive.handle9("[SIMPLE] " + a4.message)));
      }), res5.appendChild(buttonEl);
    });
  }
}
async function update25(a, b) {
  _rtLive.Y.set(a.uri, b), await _rtLive.apply11(b);
}
async function build23(a, b) {
  let val3 = _rtLive.ce.length;
  await _rtLive.get17([b]);
  let val4 = _rtLive.ce[_rtLive.ce.length - 1];
  !val4 || _rtLive.ce.length === val3 || (await _rtLive.update9("media:pick", "Memuat " + val4.name + '…', async () => {
    await update25(a, val4.name), _rtLive.val2.setImages(_rtLive.get10()), _rtLive.V = true;
  }), _rtLive.compute10(), _rtLive.bind8());
}
async function handle28(a) {
  let val3 = _rtLive.ce.length;
  await _rtLive.get17(a);
  let slice = _rtLive.ce.slice(val3);
  slice.length && (await _rtLive.update9("media:pick", "Memasang media…", async () => {
    for (let n = 0; n < Ia.length && n < slice.length; n++) await update25(Ia[n], slice[n].name);
    _rtLive.val2.setImages(_rtLive.get10()), _rtLive.V = true;
  }), _rtLive.compute10(), _rtLive.bind8());
}
function bind15(a) {
  let res5 = getEl2("sAudioList");
  if (res5) {
    if (res5.innerHTML = '', !a.length) {
      res5.innerHTML = "<div class=\"s-empty\" style=\"padding-left:14px\">Preset ini tidak punya audio.</div>";
      return;
    }
    a.forEach((a2, b) => {
      let divEl = document.createElement("div");
      divEl.className = "s-row";
      let val3 = _rtLive.fe.get(a2.id) || '';
      divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-music\"/></svg>\n            <div class=\"s-row-body\">\n                <div class=\"s-row-title\"></div>\n                <div class=\"s-row-sub\"></div>\n            </div>", divEl.querySelector(".s-row-title").textContent = a.length > 1 ? "Audio " + (b + 1) : "Audio", divEl.querySelector(".s-row-sub").textContent = val3 || a2.label || '-';
      let buttonEl = document.createElement("button");
      buttonEl.type = "button", buttonEl.className = "btn sm", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>Ganti", buttonEl.addEventListener("click", () => {
        _i("audio/*,video/*", false, ([a3]) => {
          let val4 = getVal() ? _rtLive.ref17(getVal(), 0, [])[0] : null,
            val5 = val4 ? val4.layer.id || "audio-0" : "main-audio",
            get23 = _rtLive.fe.get(val5);
          _rtLive.fe.set(a2.id, a3.name), _rtLive.handle22(a3), a2.id !== val5 && (get23 ? _rtLive.fe.set(val5, get23) : _rtLive.fe.delete(val5), _rtLive.render8(), _rtLive.handle12({
            force: true
          }), _rtLive.bind2()), _rtLive.handle9("[SIMPLE] Audio " + (b + 1) + " diganti: " + a3.name);
        });
      }), divEl.appendChild(buttonEl), res5.appendChild(divEl);
    });
  }
}
function compute23(a, b, c, d) {
  for (let val3 of a || []) {
    if (!val3) continue;
    if (String(val3.tag || '').toLowerCase() === "text") {
      let val4 = b + (val3.startTime || 0);
      c.push({
        layer: val3,
        start: val4,
        end: b + (Number(val3.endTime) || (val3.startTime || 0) + 1000)
      });
    } else {
      if (_rtLive.get13(val3)) {
        if (d.has(val3.scene)) continue;
        d.add(val3.scene), compute23(val3.scene.layers, b + (val3.startTime || 0), c, d);
      }
    }
  }
}
function bind16() {
  if (!getVal()) return;
  let arr2 = [];
  compute23(getVal().layers, 0, arr2, new Set()), Ni = arr2, ot >= arr2.length && (ot = -1);
  let res5 = getEl2("sTextStrip");
  res5.innerHTML = '', arr2.length || (res5.innerHTML = "<div class=\"s-empty\">Preset ini tidak punya layer teks.</div>"), arr2.forEach((a, b) => {
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "s-chip" + (b === ot ? " on" : ''), buttonEl.textContent = String(a.layer.textContent || '').trim() || "(kosong)", buttonEl.addEventListener("click", () => apply24(b)), res5.appendChild(buttonEl);
  }), getEl2("sTextEditWrap").hidden = ot < 0, bind17();
}
function apply24(a) {
  let val3 = Ni[a];
  if (!val3) return;
  ot = a, [...getEl2("sTextStrip").children].forEach((a2, b) => a2.classList && a2.classList.toggle('on', b === a)), getEl2("sTextEditWrap").hidden = false, getEl2("sTextEdit").value = val3.layer.textContent || '';
  let max5 = Math.max(0, val3.end - val3.start);
  _rtLive.process22(val3.start + Math.min(800, max5 / 2));
}
function ref23() {
  let map = new Map();
  for (let val3 of Ni) {
    let val4 = val3.layer.font || '';
    if (!val4.includes("imported?name=")) continue;
    let match = val4.match(/name=([^&]+)/);
    if (!match) continue;
    let res5 = decodeURIComponent(match[1]);
    map.set(res5.replace(/\.[^/.]+$/, ''), res5);
  }
  return map;
}
function bind17() {
  let res5 = getEl2("sFontBox");
  if (!res5) return;
  res5.innerHTML = '';
  let res6 = ref23(),
    fn8 = (a, b) => !!(_rtLive.val2 && _rtLive.val2.customFonts && (_rtLive.val2.customFonts.has(a) || _rtLive.val2.customFonts.has(b))),
    fn9 = a => _i(".ttf,.otf,.woff,.woff2", false, async ([a2]) => {
      try {
        await window.AM.loadFont(a || a2.name, a2);
      } catch (val3) {
        alert("Gagal memuat font: " + val3.message);
      }
      bind17();
    });
  if (!res6.size) {
    let divEl = document.createElement("div");
    divEl.className = "s-row", divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-type\"/></svg><div class=\"s-row-body\"><div class=\"s-row-title\">Font kustom</div><div class=\"s-row-sub\">Preset ini tidak meminta font impor</div></div>";
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn sm", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>Import font", buttonEl.addEventListener("click", () => fn9(null)), divEl.appendChild(buttonEl), res5.appendChild(divEl);
    return;
  }
  for (let [val3, val4] of res6) {
    let res7 = fn8(val3, val4),
      divEl = document.createElement("div");
    divEl.className = "s-row", divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-type\"/></svg><div class=\"s-row-body\"><div class=\"s-row-title\"></div><div class=\"s-row-sub\"></div></div>", divEl.querySelector(".s-row-title").textContent = val3, divEl.querySelector(".s-row-sub").textContent = res7 ? "Font aktif" : "Belum diimport";
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn sm" + (res7 ? '' : " primary"), buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>" + (res7 ? "Ganti font" : "Import font"), buttonEl.addEventListener("click", () => fn9(val3)), divEl.appendChild(buttonEl), res5.appendChild(divEl);
  }
}
function build24(a) {
  let url = new URL(location.href);
  a ? url.searchParams.set("mode", "simple") : url.searchParams.delete("mode"), location.href = url.toString();
}
function handle29(a) {
  let res5 = getEl2("sp-start");
  if (res5) {
    res5.hidden = !a;
    for (let val3 of ["sp-media", "sp-audio", "sp-text", "sTabs", "sTransport"]) {
      let res6 = getEl2(val3);
      res6 && (res6.hidden = !!a);
    }
    a ? (getEl2("sTitle").textContent = "Masukkan link Alight Motion", getEl2("sAlightError").hidden = true, getEl2("sAlightInput").focus({
      preventScroll: true
    })) : (getEl2("sTabs").hidden = false, getEl2("sTransport").hidden = false);
  }
}
async function process27() {
  let res5 = getEl2("sAlightInput"),
    res6 = getEl2("sAlightError"),
    val3 = res5 ? res5.value.trim() : '';
  if (!val3) {
    res6.textContent = "Masukkan link Alight Motion dulu.", res6.hidden = false;
    return;
  }
  res6.hidden = true;
  let res7 = getEl2("sAlightLoad");
  res7 && (res7.disabled = true);
  try {
    await window.AM.loadPreset(val3), handle29(false), apply23("media");
  } catch (val4) {
    res6.textContent = "Gagal membuka preset: " + val4.message, res6.hidden = false, _rtLive.handle9("[SIMPLE] " + val4.message);
  } finally {
    res7 && (res7.disabled = false);
  }
}
function updateClock2() {
  let val3 = document.documentElement,
    res5 = getEl2("sSeek"),
    res6 = getEl2("sPlay"),
    res7 = getEl2("sTime"),
    res8 = getEl2("sExportBtn"),
    res9 = getEl2("sExportTxt"),
    flag3 = false,
    val4 = null;
  document.querySelectorAll("#sTabs .s-tab").forEach(a => a.addEventListener("click", () => apply23(a.dataset.s))), getEl2("sModeBtn")?.["addEventListener"]("click", () => build24(false)), getEl2("sSettingsBtn")?.["addEventListener"]("click", () => {
    _rtLive.process25(), _rtLive.vr.showModal();
  }), getEl2("sAlightLoad")?.["addEventListener"]("click", process27), getEl2("sAlightInput")?.["addEventListener"]("keydown", a => {
    a.key === "Enter" && process27();
  }), res6.addEventListener("click", () => _rtLive.handle24(!_rtLive.flag2)), res5.addEventListener("pointerdown", () => {
    flag3 = true;
  }), window.addEventListener("pointerup", () => {
    flag3 = false;
  }), res5.addEventListener("input", () => {
    _rtLive.update8(res5), _rtLive.Ee.value = res5.value, _rtLive.Ee.dispatchEvent(new Event("input", {
      bubbles: true
    }));
  }), getEl2("sFillAll").addEventListener("click", () => {
    _i("image/*,video/*", true, a => fn8(a));
  });
  let fn8 = a => handle28(a).catch(a2 => _rtLive.handle9("[SIMPLE] " + a2.message));
  getEl2("sTextEdit").addEventListener("input", a => {
    let val5 = Ni[ot];
    if (!val5) return;
    val5.layer.textContent = a.target.value;
    let val6 = getEl2("sTextStrip").children[ot];
    val6 && (val6.textContent = a.target.value.trim() || "(kosong)"), _rtLive.V = true;
  });
  let fn9 = () => val3.classList.remove("s-export");
  res8.addEventListener("click", () => {
    let res10 = getEl2("expCodec"),
      res11 = getEl2("expAudioSr");
    if (res10 && (res10.value = "h264"), res11 && (res11.value = "auto"), !_rtLive.se) {
      let res12 = getEl2("expStartSec");
      res12 && (res12.value = '0'), typeof _rtLive.get21 == "function" && _rtLive.get21();
    }
    val3.classList.add("s-export");
  }), getEl2("sExportClose").addEventListener("click", fn9), getEl2("panes").addEventListener("click", a => {
    a.target === getEl2("panes") && fn9();
  }), setInterval(() => {
    if (getVal()) {
      let round = Math.round(getVal().totalTime);
      res5.max !== String(round) && (res5.max = String(round)), flag3 || (res5.value = String(Math.round(_rtLive.H)), _rtLive.update8(res5));
      let fn10 = a => {
        let floor = Math.floor(a / 1000);
        return String(Math.floor(floor / 60)).padStart(2, '0') + ':' + String(floor % 60).padStart(2, '0');
      };
      res7.textContent = fn10(_rtLive.H) + " · " + fn10(getVal().totalTime);
    }
    val4 !== _rtLive.flag2 && (val4 = _rtLive.flag2, res6.innerHTML = "<svg class=\"i\"><use href=\"#i-" + (_rtLive.flag2 ? "pause" : "play") + "\"/></svg>");
    let val5 = _rtLive.se && _rtLive.rt.max ? Math.round(Number(_rtLive.rt.value) / Number(_rtLive.rt.max) * 100) : null,
      val6 = val5 === null ? "Ekspor" : val5 + '%';
    res9.textContent !== val6 && (res9.textContent = val6);
  }, 150);
}
_rtLive.Tn && updateClock2(), _rtLive.get19().catch(a => {
  _rtLive.handle9("[ERROR] " + a.message), _rtLive.Ba.textContent = "Gagal memuat preset", _rtLive.get7("Gagal memuat preset: " + a.message);
  let bootError = document.getElementById("bootError"),
    bootErrorText = document.getElementById("bootErrorText");
  bootError && bootErrorText && (bootErrorText.textContent = '\x0a' + (a.stack || a.message || String(a)), bootError.style.display = "block");
});
// ===== P0: Top bar AM (undo/redo/⋯/judul tap-rename) + Import dialog + add-btn FAB + grid/guides =====
function omInitTopbar() {
  const style = document.getElementById("om-am-style") || document.getElementById("om-feature-style") || document.createElement("style");
  if (!style.parentNode) document.head.appendChild(style);
  style.textContent += `
#om-top {position:relative}
#omTopUndo,#omTopRedo{border-radius:6px;padding:5px 7px}
#omTopMore{border-radius:6px;padding:5px 10px}
#omTopMenu{position:fixed;z-index:901;min-width:210px;background:var(--panel);border:1px solid var(--line2);border-radius:10px;padding:6px;display:none;flex-direction:column;gap:2px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
#omTopMenu.on{display:flex}
#omTopMenu button{display:flex;align-items:center;gap:8px;background:none;border:none;color:var(--text);padding:8px 10px;border-radius:6px;text-align:left;font-size:13px;cursor:pointer}
#omTopMenu button:hover{background:var(--card)}
#omTopMenu .om-top-sep{height:1px;background:var(--line2);margin:4px 4px}
#omTopMenu .om-mn-chk{width:16px;text-align:center;color:var(--accent)}
#om-add{position:fixed;right:18px;bottom:26px;z-index:900;padding:12px 20px;border-radius:14px;background:var(--accent);color:#03231A!important;border:none;font-weight:700;font-size:14px;box-shadow:0 6px 18px rgba(0,255,169,.25);transition:transform .1s}
#om-add:hover{transform:translateY(-1px)}
#omGridOverlay{position:absolute;inset:0;z-index:4;pointer-events:none;display:none;background-image:linear-gradient(rgba(0,255,169,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,169,.14) 1px,transparent 1px);background-size:18px 18px}
#omGridOverlay.on{display:block}
#omGuideOverlay{position:absolute;inset:0;z-index:4;pointer-events:none;display:none}
#omGuideOverlay.on{display:block}
#omGuideOverlay i{position:absolute;background:var(--accent-blue);opacity:.7}
#omTopTitleBtn{background:none;border:none;color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:4px 8px;border-radius:6px}
#omTopTitleBtn:hover{background:var(--card)}
#omTopTitleInput{background:var(--card);border:1px solid var(--accent);color:var(--text);border-radius:6px;padding:4px 8px;font-size:14px}
`;
  const actions = document.querySelector(".top-actions");
  if (!actions || document.getElementById("omTopUndo")) return;
  const mk = (id, html, title, fn) => {
    const b = document.createElement("button");
    b.id = id, b.type = "button", b.className = "btn ghost icon", b.title = title, b.innerHTML = html;
    b.addEventListener("click", fn);
    return b;
  };
  const undo = mk("omTopUndo", '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.5 15a9 9 0 1 0 2-9.5L1 10"/></svg>', "Batalkan (Ctrl+Z)", () => undoScene());
  const redo = mk("omTopRedo", '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2-9.5L23 10"/></svg>', "Ulangi (Ctrl+Y)", () => redoScene());
  const more = mk("omTopMore", "⋯", "Lainnya", e => {
    e.stopPropagation();
    const m = document.getElementById("omTopMenu");
    if (!m) return;
    m.classList.toggle("on");
    const r = more.getBoundingClientRect();
    m.style.top = r.bottom + 8 + "px";
    m.style.left = Math.max(8, r.right - 210) + "px";
  });
  actions.insertBefore(more, actions.querySelector("#openSettings"));
  actions.insertBefore(redo, more);
  actions.insertBefore(undo, redo);
  // judul proyek: tap = rename
  const sTitle = document.getElementById("sTitle");
  if (sTitle && !document.getElementById("omTopTitleBtn")) {
    const b = document.createElement("button");
    b.id = "omTopTitleBtn", b.type = "button", b.textContent = sTitle.textContent || "Proyek Baru";
    sTitle.replaceWith(b);
    const commit = () => {
      const inp = document.getElementById("omTopTitleInput");
      const nm = (inp && inp.value.trim()) || getVal() && getVal().title || "Proyek Baru";
      if (getVal()) getVal().title = nm;
      document.getElementById("omTopTitleBtn").textContent = nm;
      document.getElementById("omTopTitleBtn").style.display = "";
      window.__omTitleBtn = nm;
      _rtLive.omScheduleSave();
      _rtLive.handle9("[PROYEK] judul: " + nm);
    };
    b.addEventListener("click", () => {
      const cur = b.textContent;
      b.style.display = "none";
      const inp = document.createElement("input");
      inp.id = "omTopTitleInput", inp.type = "text", inp.value = cur, inp.maxLength = 60;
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
  // menu dropdown
  const menu = document.createElement("div");
  menu.id = "omTopMenu";
  menu.innerHTML =
    '<button data-act="import"><span>Impor…</span></button>' +
    '<button data-act="grid"><span class="om-mn-chk">ᗄ</span>Grid</button>' +
    '<button data-act="guide"><span class="om-mn-chk">ᗄ</span>Panduan</button>' +
    '<div class="om-top-sep"></div>' +
    '<button data-act="save">Simpan sekarang</button>' +
    '<button data-act="settings">Setelan</button>' +
    '<button data-act="home">Ke beranda</button>';
  document.body.appendChild(menu);
  menu.querySelectorAll("button[data-act]").forEach(b => b.addEventListener("click", () => {
    menu.classList.remove("on");
    const act = b.dataset.act;
    if (act === "import") return omOpenImportDlg();
    if (act === "grid") return omToggleStageOverlay("omGridOverlay");
    if (act === "guide") return omToggleStageOverlay("omGuideOverlay");
    if (act === "save") return _rtLive.omSaveProject();
    if (act === "settings") return document.getElementById("openSettings").click();
    if (act === "home") location.href = "/";
  }));
  // chek nonaktif awal
  menu.querySelector('[data-act="grid"] .om-mn-chk').style.opacity = "0";
  menu.querySelector('[data-act="guide"] .om-mn-chk').style.opacity = "0";
  document.addEventListener("click", e => {
    const m = document.getElementById("omTopMenu");
    if (m && m.classList.contains("on") && !e.target.closest("#omTopMenu") && !e.target.closest("#omTopMore")) m.classList.remove("on");
  });
  window.addEventListener("keydown", e => {
    const m = document.getElementById("omTopMenu");
    if (m && e.key === "Escape") m.classList.remove("on");
  });
  // FAB add menu: pasang overlay grid/guides di stage
  const st = document.getElementById("stage");
  if (st && !document.getElementById("omGridOverlay")) {
    const g = document.createElement("div"), gd = document.createElement("div");
    g.id = "omGridOverlay", gd.id = "omGuideOverlay";
    gd.innerHTML = '<i style="left:33.33%;top:0;bottom:0;width:1px"></i><i style="left:66.66%;top:0;bottom:0;width:1px"></i><i style="top:33.33%;left:0;right:0;height:1px"></i><i style="top:66.66%;left:0;right:0;height:1px"></i>';
    st.appendChild(g), st.appendChild(gd);
  }
  // label total layer sudah ada; perbarui judul kalau setting panel ganti nama
  const stObs = new MutationObserver(() => {
    if (!getVal() || !document.getElementById("omTopTitleBtn")) return;
    const s = getVal().title || "Proyek Baru";
    const b = document.getElementById("omTopTitleBtn");
    if (b.textContent !== s && !window.__omTitleEdit) b.textContent = s;
  });
  stObs.observe(document.querySelector("#sTop") || document.body, { subtree: true, childList: true, characterData: true });
}
function omToggleStageOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const on = !el.classList.contains("on");
  el.classList.toggle("on", on);
  const term = id === "omGridOverlay" ? "Grid" : "Panduan";
  _rtLive.handle9("[VIEW] " + term + (on ? " tampil" : " sembunyi"));
  const btn = document.querySelector('#omTopMenu button[data-act="' + (id === "omGridOverlay" ? "grid" : "guide") + '"] .om-mn-chk');
  btn && (btn.style.opacity = on ? "1" : "0");
}
function omOpenImportDlg() {
  if (document.getElementById("om-import-back")) return;
  const back = document.createElement("div");
  back.id = "om-import-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="om-dialog" style="max-width:440px;width:100%"><h2>Impor</h2>' +
    '<div class="om-props-sec">Dari file</div>' +
    '<button class="btn" type="button" id="om-imp-file" style="width:100%;justify-content:center">Pilih file XML (.xml / .xml2)</button>' +
    '<div class="om-props-sec">Link Alight Motion</div>' +
    '<div style="display:flex;gap:6px"><input id="om-imp-am" type="url" placeholder="https://alight.link/..." style="flex:1"><button class="btn" type="button" id="om-imp-am-go">Buka</button></div>' +
    '<div class="om-props-sec">Link Google Drive</div>' +
    '<div style="display:flex;gap:6px"><input id="om-imp-drive" type="url" placeholder="link berbagi Drive (file XML)" style="flex:1"><button class="btn" type="button" id="om-imp-drive-go">Ambil</button></div>' +
    '<div class="om-props-sec">Mulai ulang</div>' +
    '<button class="btn" type="button" id="om-imp-reset" style="width:100%;justify-content:center">Kembali ke preset contoh</button>' +
    '<div style="margin-top:14px;text-align:right"><button class="btn primary" type="button" id="om-imp-close">Tutup</button></div></div>';
  document.body.appendChild(back);
  back.addEventListener("click", e => { if (e.target === back) back.remove(); });
  back.querySelector("#om-imp-close").addEventListener("click", () => back.remove());
  const fi = document.createElement("input");
  fi.type = "file", fi.accept = ".xml,.xml2,text/xml,application/xml", fi.style.display = "none";
  document.body.appendChild(fi);
  back.querySelector("#om-imp-file").addEventListener("click", () => fi.click());
  fi.addEventListener("change", () => {
    const fs = [...fi.files];
    if (fs.length && _rtLive.apply18) _rtLive.apply18(fs).catch(e6 => _rtLive.handle9("[IMPORT] " + e6.message)).then(() => {
      if (document.getElementById("om-import-back")) document.getElementById("om-import-back").remove();
    });
    fi.remove();
  });
  back.querySelector("#om-imp-am-go").addEventListener("click", () => {
    const v = back.querySelector("#om-imp-am").value.trim();
    if (!v) return;
    if (_rtLive.xa) _rtLive.xa.value = v;
    (_rtLive.apply19 ? _rtLive.apply19() : null);
  });
  back.querySelector("#om-imp-drive-go").addEventListener("click", () => {
    const v = back.querySelector("#om-imp-drive").value.trim();
    if (!v) return;
    if (_rtLive.Do) _rtLive.Do.value = v;
    (_rtLive.get18 ? _rtLive.get18() : null);
  });
  back.querySelector("#om-imp-reset").addEventListener("click", () => {
    if (typeof _rtLive.process20 == "function") _rtLive.process20();
  });
}
omInitTopbar();


  defineRtProp('ot', () => ot, v => { ot = v; });
  registerRt({ bind14, bind15, bind16, build24, handle29 });
  initDesktopMultiSelect({ liveState: _rtLive, undoBridge });
}
