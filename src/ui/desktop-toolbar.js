import { parseHexColor, get, on, obj, _r } from '../core/easing.js';
import { max, get2, handle5 } from '../core/geometry.js';
import { Lt, handle6 } from '../effects/webgl-engine.js';
import { getVal, TeRef, getRuntimeBindings, getLiveState } from '../core/engine-runtime.js';

export function initDesktopToolbar() {
  let { update8, _a, build7, handle9, apply7, get7, update9, ee, ref17, render8, handle12, apply11, get10, getPos, handle14, compute10, bind2, build13, apply13, be, get12, handle17, jumpPrevKeyframeOrBookmark, jumpNextKeyframeOrBookmark, bind3, decodeAudioPeaks, bind4, handle18, compute13, render13, get13, get14, Za, update18, handle21, apply18, get17, bind8, handle22, process20, render17, apply19, get18, build18, bind9, get19, handle24, process22, apply20, compute20, get21, st, process25, vr, vn, replaceMediaForLayer, cloneLayerSafe, splitLayerAt, duplicateLayer, omCopyLayers, omPasteLayers, omCopyStyle, omPasteStyle, omMultiSelectAll, deleteLayer, openLayerCtx, omId, omMeta, omHandle21InContext, omWalkScenes, omTransformXml, omParseLayer, omAddCamera, omAddNull, omAddGroup, omAddMediaFile, omProjectXml, showOmLanding, omProjectId, omNewId, omScheduleSave, omSaveProject, omHexFrom, omSerializeScene, omOpenProject, omResolveLayer, omSetKeyable, omPropsRefresh, omLayerCur, omTrimSide, omMuteToggle, omSetLayerSpeed, omRetime, omToggleFreezeFrame, omToggleReverse, omSetSpeedCurve, omOpenTextDlg, omEffectObjFromXml, omFxParamDef, omFxWriteChannel, omAddFxToLayer, omKeyableOf, omKfInsert, omKfRemoveAt, omKfSetEasing, omOpenCurve, ea, Tn, kt, Me, ye, fe, Ba, Ee, di, re, Po, Dt, Si, Ea, rt, mn, No, _o, xa, nt, Do, Na, ui, fi, yn, D, H, go, V, it, qe, De, Ve, ae, pt, Y } = getRuntimeBindings();
  const _rtLive = getLiveState();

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
    omProjectId = m[1];
    setTimeout(() => omOpenProject(m[1]), 0);
    return;
  }
  const q = location.search || '';
  if (/mode=(simple|instant)/.test(q) || /alight=/.test(q) || /proj=/.test(q)) return;
  // showOmLanding();
})();
window.addEventListener("dragenter", a => {
  a.dataTransfer && [...a.dataTransfer.types].includes("Files") && (vn++, document.body.classList.add("dragging"));
}), window.addEventListener("dragleave", () => {
  vn = Math.max(0, vn - 1), vn || document.body.classList.remove("dragging");
}), window.addEventListener("dragover", a => a.preventDefault()), window.addEventListener("drop", a => {
  a.preventDefault(), vn = 0, document.body.classList.remove("dragging");
  let arr2 = [...(a.dataTransfer && a.dataTransfer.files || [])];
  if (!arr2.length || !_rtLive.val2) return;
  let items3 = arr2.filter(a2 => /\.xml$/i.test(a2.name) || /xml/.test(a2.type)),
    items4 = arr2.filter(a2 => !items3.includes(a2));
  (async () => {
    items3.length && (await apply18(items3)), items4.length && (await get17(items4));
  })().catch(a2 => handle9("[IMPORT] " + a2.message));
}), function bindTracksCtx() {
  let tracksButton = document.getElementById("timeline-tracks");
  if (!tracksButton || tracksButton.__ctxBound) return;
  tracksButton.__ctxBound = true;
  tracksButton.addEventListener("contextmenu", a => {
    let trackEl2 = a.target && a.target.closest && a.target.closest(".tl-track"),
      layerEl2 = trackEl2 && trackEl2.__layer;
    if (!layerEl2) return;
    a.preventDefault(), a.stopPropagation(), openLayerCtx(layerEl2, a.clientX, a.clientY);
  });
}();
var undoStack = [], redoStack = [];
function sceneSnapshot() {
  if (!getVal()) return null;
  try {
    return structuredClone(getVal());
  } catch (e) {
    try {
      return JSON.parse(JSON.stringify(getVal()));
    } catch (e2) {
      return null;
    }
  }
}
function pushUndo(snap) {
  if (!snap) return;
  undoStack.push(snap), undoStack.length > 60 && undoStack.shift(), redoStack.length = 0, omScheduleSave();
}
function applySceneSnapshot(s) {
  if (!getVal() || !s) return false;
  for (const k of Object.keys(getVal())) delete getVal()[k];
  for (const k of Object.keys(s)) getVal()[k] = s[k];
  if (TeRef.value.length) {
    const map = new Map();
    omWalkScenes(getVal(), sc => (sc.layers || []).forEach(l => map.set(l.id, l)));
    TeRef.value = TeRef.value.map(t => {
      const l = t.layer && map.get(t.layer.id);
      return l ? {
        layer: l
      } : null;
    }).filter(Boolean);
    if (!TeRef.value.length) handle18();
  }
  try {
    _rtLive.val2 && _rtLive.val2.setScene(getVal());
  } catch {}
  try {
    _rtLive.val2 && _rtLive.val2.setImages(get10());
  } catch {}
  V = true;
  try {
    bind4(), compute10(), bind8();
  } catch {}
  try {
    _rtLive.val2 && _rtLive.val2.renderAt(H);
  } catch {}
  omScheduleSave();
  return true;
}
function findParentArray(layer) {
  if (!layer || !getVal()) return null;
  if (getVal().layers && getVal().layers.indexOf(layer) >= 0) return getVal().layers;
  let found = null;
  const walk = scene => {
    if (found || !scene || !scene.layers) return;
    if (scene.layers.indexOf(layer) >= 0) {
      found = scene.layers;
      return;
    }
    for (const l of scene.layers) if (l.scene) walk(l.scene);
  };
  return walk(getVal()), found;
}
function undoScene() {
  if (!undoStack.length) return handle9("[UNDO] tidak ada langkah untuk dibatalkan");
  const cur = sceneSnapshot(), prev = undoStack.pop();
  cur && redoStack.push(cur), applySceneSnapshot(prev), handle9("[UNDO] batalkan (" + undoStack.length + " tersisa)");
}
function redoScene() {
  if (!redoStack.length) return handle9("[REDO] tidak ada langkah untuk diulang");
  const cur = sceneSnapshot(), next = redoStack.pop();
  cur && undoStack.push(cur), applySceneSnapshot(next), handle9("[REDO] ulangi (" + redoStack.length + " tersisa)");
}
window.addEventListener("keydown", a => {
  if (!(a.ctrlKey || a.metaKey)) return;
  const k = (a.key || "").toLowerCase();
  if (k !== "z" && k !== "y") return;
  const tgt = a.target, tn = tgt && tgt.tagName;
  if (["INPUT", "SELECT", "TEXTAREA"].includes(tn) || tgt && tgt.isContentEditable) return;
  a.preventDefault(), (k === "y" || a.shiftKey) ? redoScene() : undoScene();
});
ui.addEventListener("change", build7), build7(), _a("proyek"), window.addEventListener("error", a => {
  !a || !a.message || (handle9("[ERROR] " + a.message), get7(a.message));
}), window.addEventListener("unhandledrejection", a => {
  let val3 = a && a.reason,
    val4 = val3 && val3.message ? val3.message : String(val3);
  handle9("[ERROR] " + val4), get7(val4);
}), window.AM = {
  async waitReady(a = 60000) {
    let now = Date.now();
    for (; _rtLive.ge;) {
      if (Date.now() - now > a) throw new Error("Timeout waiting for player idle");
      await new Promise(a2 => setTimeout(a2, 50));
    }
    return this.getState();
  },
  getState() {
    return {
      isBusy: !!_rtLive.ge,
      busyLabel: fi ? fi.textContent : '',
      busyDetail: yn ? yn.textContent : '',
      title: getVal() ? getVal().title || _rtLive.Kt : '',
      width: getVal() ? getVal().width : 0,
      height: getVal() ? getVal().height : 0,
      durationMs: getVal() ? getVal().totalTime : 0,
      fps: getVal() && getVal().fps || 30,
      hasAudio: !!(D && !qe),
      exporting: !!_rtLive.se,
      availableProjects: this.getAvailableProjects()
    };
  },
  stopDefaultLoad() {
    if (typeof update18 == "function" && update18(), D) {
      try {
        D.pause();
      } catch {}
      D = null;
    }
    apply7("boot"), apply7("xml"), apply7("media"), apply7('fx'), apply7("video"), apply7("audio"), handle9("[AM] Default preset load cancelled for automation.");
  },
  async loadFont(a, b) {
    if (!a) throw new Error("Nama font tidak boleh kosong");
    let str = '';
    if (typeof b == "string") str = b;else {
      if (b instanceof File || b instanceof Blob) str = URL.createObjectURL(b);else throw new Error("Sumber font tidak valid");
    }
    let replace = a.replace(/\.[^/.]+$/, ''),
      fontFace = new FontFace(replace, "url(\"" + str + '\x22)');
    return await fontFace.load(), document.fonts.add(fontFace), _rtLive.val2 && (_rtLive.val2.customFonts.set(replace, replace), _rtLive.val2.customFonts.set(a, replace), V = true), handle9("[FONT] Font kustom \"" + replace + "\" berhasil dimuat."), {
      success: true,
      family: replace
    };
  },
  async loadPreset(a, b = null) {
    const land = document.getElementById("om-landing");
    if (land) land.remove();
    if (this.stopDefaultLoad(), await this.waitReady(), typeof a == "string") {
      let trim = a.trim();
      if (/\.xml$/i.test(trim) || trim.startsWith("blob:") || trim.startsWith("data:")) {
        let val3 = await fetch(trim);
        if (!val3.ok) throw new Error("HTTP " + val3.status + " fetching XML");
        let val4 = await val3.text(),
          file = new File([val4], "preset.xml", {
            type: "text/xml"
          });
        await apply18([file]);
      } else trim.includes("drive.google.com") || trim.includes("/api/drive-xml") || /^[a-zA-Z0-9_-]{25,50}$/.test(trim) ? await get18(trim) : (xa && (xa.value = trim), await apply19(b, trim));
    } else {
      if (a instanceof File) await apply18([a]);else throw new Error("Invalid preset source: must be URL string or File object");
    }
    return await this.waitReady(), this.getState();
  },
  getAvailableProjects() {
    return !nt || nt.options.length === 0 ? [] : [...nt.options].map(a => ({
      name: a.value,
      title: a.textContent,
      selected: a.selected
    }));
  },
  async selectProject(a) {
    if (await this.waitReady(), !xa.value) throw new Error("Belum ada link Alight Motion yang dimuat");
    return nt.value = a, await apply19(a), await this.waitReady(), this.getState();
  },
  getMediaSlots() {
    return getVal() ? (getVal().media || []).filter(a => {
      let toLowerCase = (a.type || '').toLowerCase();
      return toLowerCase.startsWith("audio") ? false : toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || !!a.uri;
    }).map((a, b) => {
      let val3 = Y.get(a.uri) || _rtLive.ke && _rtLive.ke[0] || a.uri,
        val4 = _rtLive.at.get(val3) || (_rtLive.val2 && _rtLive.val2.images ? _rtLive.val2.images.get(val3) : null),
        str = '';
      if (val4) try {
        if (val4.tagName === "IMG" && val4.src) str = val4.src;else {
          if (val4.tagName === "VIDEO") {
            let canvasEl = document.createElement("canvas");
            canvasEl.width = val4.videoWidth || 160, canvasEl.height = val4.videoHeight || 90;
            let ctx = canvasEl.getContext('2d');
            ctx && val4.readyState >= 2 && (ctx.drawImage(val4, 0, 0, canvasEl.width, canvasEl.height), str = canvasEl.toDataURL("image/jpeg", 0.6));
          }
        }
      } catch {}
      let startsWith = (a.type || '').toLowerCase().startsWith("video");
      return {
        index: b,
        id: a.uri || "slot-" + b,
        name: val3,
        type: startsWith ? "video" : "image",
        previewUrl: str,
        isReplaceable: true
      };
    }) : [];
  },
  async applyMedia(a, b) {
    if (await this.waitReady(), !getVal()) throw new Error("No scene loaded");
    let getMediaSlots = this.getMediaSlots(),
      val3 = null;
    if (typeof a == "number" ? val3 = getMediaSlots[a] : val3 = getMediaSlots.find(a2 => a2.id === a || a2.name === a), !val3) throw new Error("Slot media \"" + a + "\" tidak ditemukan");
    let val4 = null;
    if (b instanceof File) val4 = b;else {
      if (b instanceof Blob) val4 = new File([b], val3.name, {
        type: b.type || "image/png"
      });else {
        if (typeof b == "string") {
          if (b.startsWith("data:") || b.startsWith("blob:")) {
            let val5 = await (await fetch(b)).blob();
            val4 = new File([val5], val3.name, {
              type: val5.type || "image/png"
            });
          } else {
            let val5 = await fetch(b);
            if (!val5.ok) throw new Error("HTTP " + val5.status + " fetching media URL");
            let val6 = await val5.blob();
            val4 = new File([val6], val3.name, {
              type: val6.type || "image/png"
            });
          }
        }
      }
    }
    if (!val4) throw new Error("Invalid media input");
    let obj23 = {
      name: val4.name,
      src: URL.createObjectURL(val4)
    };
    return _rtLive.Et.set(val4.name, obj23), _rtLive.ce.push(obj23), _rtLive.ke.includes(val4.name) || _rtLive.ke.push(val4.name), Y.set(val3.id, val4.name), await update9("media:pick", "Memuat " + val4.name + '…', async () => {
      await apply11(val4.name), _rtLive.val2.setImages(get10()), V = true;
    }), compute10(), bind8(), await this.waitReady(), {
      success: true,
      slotId: val3.id
    };
  },
  async setAudio(a) {
    if (await this.waitReady(), typeof a == "string") {
      let trim = a.trim();
      trim.includes("tiktok.com") || trim.includes("/api/tiktok") ? (_o.value = trim, await render17()) : trim.includes("drive.google.com") || trim.includes("/api/drive-media") ? (Na.value = trim, await build18()) : bind9(trim, trim.split('/').pop());
    } else {
      if (a instanceof File || a instanceof Blob) {
        let url = URL.createObjectURL(a),
          val3 = a.name || "custom-audio.mp3";
        Me.push({
          name: val3,
          src: url
        }), ye.set(val3, url), bind9(url, val3);
      } else throw new Error("Invalid audio input");
    }
    return await this.waitReady(), {
      success: true,
      audioSrc: kt
    };
  },
  $e: [],
  onLog(a) {
    typeof a == "function" && this.$e.push(a);
  },
  getRenderProgress() {
    let obj23 = {
      status: ae,
      error: pt || null,
      statsText: _rtLive.Nt ? _rtLive.Nt.textContent : ''
    };
    if (!_rtLive.se) return {
      exporting: false,
      progressPct: ae === "success" ? 100 : 0,
      currentFrame: 0,
      totalFrames: 0,
      phase: ae === "idle" ? "idle" : ae,
      ...obj23
    };
    let val3 = Number(rt.max) || 1,
      val4 = Number(rt.value) || 0;
    return {
      exporting: true,
      phase: "running",
      progressPct: Math.min(100, Math.round(val4 / val3 * 100)),
      currentFrame: val4,
      totalFrames: val3,
      ...obj23
    };
  },
  async checkExportSupport(a = {}) {
    let val3 = a.resolution || 720,
      val4 = a.fps || 30,
      val5 = getVal() && getVal().height ? getVal().width / getVal().height : 1,
      val6 = val5 < 1 ? Math.round(val3 / val5) : val3,
      round = Math.round(val6 * val5),
      val7 = a.needAudio !== void 0 ? !!a.needAudio : !!(ee.length > 0 || kt);
    return handle6({
      width: round,
      height: val6,
      bitrate: a.bitrate || 6000000,
      fps: val4,
      needAudio: val7
    });
  },
  cancelRender() {
    return _rtLive.se ? (De = true, Ea && Ea.click(), handle9("[AM] Rendering video dibatalkan via API window.AM.cancelRender()"), true) : false;
  },
  async renderVideo(a = {}) {
    if (await this.waitReady(), !getVal()) throw new Error("No scene loaded");
    let val3 = a.resolution || 720,
      val4 = a.fps || 30,
      val5 = typeof a.quality == "number" ? Math.min(2, Math.max(0.04, a.quality)) : a.quality === "high" ? 0.12 : a.quality === "low" ? 0.04 : 0.08;
    Po.value = String(val3), Dt.value = String(val4), Si.value = String(val5);
    let val6 = typeof a.onProgress == "function" ? a.onProgress : null,
      res5 = compute20();
    for (; _rtLive.se;) {
      if (val6) try {
        val6(this.getRenderProgress());
      } catch {}
      await new Promise(a2 => setTimeout(a2, 100));
    }
    if (await res5, ae === "cancelled") throw new Error("Render video dibatalkan oleh pengguna/skrip");
    if (ae === "failed") throw new Error(pt || "Render video gagal");
    if (ae !== "success" || !Ve) throw new Error("Render video gagal: status " + ae);
    let val7 = await (await fetch(Ve)).blob(),
      reader = new FileReader(),
      promise = new Promise((a2, b) => {
        reader.onloadend = () => a2(reader.result), reader.onerror = b;
      });
    reader.readAsDataURL(val7);
    let val8 = await promise,
      obj23 = {
        success: true,
        durationSec: getVal().totalTime / 1000,
        blobUrl: Ve,
        base64: val8,
        sizeBytes: val7.size,
        type: val7.type
      };
    if (val6) try {
      val6({
        exporting: false,
        progressPct: 100,
        statsText: _rtLive.Nt ? _rtLive.Nt.textContent : ''
      });
    } catch {}
    return obj23;
  }
};
window.__AM_INTERNAL = {
  get val() { return getVal(); },
  get val2() { return _rtLive.val2; },
  get w() { return getVal() ? getVal().width : (typeof re !== 'undefined' && re ? re.width : 0); },
  set w(v) {
    if (getVal()) {
      const num = Math.round(v);
      getVal().width = num;
      getVal().exportWidth = num;
      if (typeof re !== 'undefined' && re) re.width = num;
      if (typeof _rtLive.val2 !== 'undefined' && _rtLive.val2 && typeof _rtLive.val2.setResolution === 'function') {
        _rtLive.val2.setResolution(getVal().height || 720);
      }
    }
  },
  get h() { return getVal() ? getVal().height : (typeof re !== 'undefined' && re ? re.height : 0); },
  set h(v) {
    if (getVal()) {
      const num = Math.round(v);
      getVal().height = num;
      getVal().exportHeight = num;
      if (typeof re !== 'undefined' && re) re.height = num;
      if (typeof _rtLive.val2 !== 'undefined' && _rtLive.val2 && typeof _rtLive.val2.setResolution === 'function') {
        _rtLive.val2.setResolution(num);
      }
    }
  },
  get H() { return H; },
  set H(v) { H = v; },
  set V(v) { V = v; },
  get omMulti() { return omMulti; },
  sceneSnapshot,
  undoScene,
  redoScene,
  pushUndo,
  applySceneSnapshot,
  parseHexColor,
  handle5,
  omHexFrom,
  omLayerCur,
  omPropsRefresh,
  omSetKeyable,
  omKfInsert,
  omKfRemoveAt,
  omKfSetEasing,
  omOpenCurve,
  omKeyableOf,
  obj,
  _r,
  handle9,
  bind4,
  findParentArray,
  omId,
  omMeta,
  omParseLayer,
  omTransformXml,
  omHandle21InContext,
  omScheduleSave,
  selectLayer: l => apply13(l),
  deselectLayer: () => apply13(null),
  get isPlaying() { return _rtLive.flag2; },
  togglePlay: () => handle24(!_rtLive.flag2),
  play: () => handle24(true),
  pause: () => handle24(false),
  seek: (t) => process22(t),
  splitLayerAt,
  deleteLayer,
  duplicateLayer,
  omAddMediaFile: (file) => omAddMediaFile(file),
  omAddNull: () => omAddNull(),
  omAddCamera: () => omAddCamera(),
  setCameraViewEnabled: (enabled) => {
    if (_rtLive.val2) {
      _rtLive.val2.cameraViewEnabled = !!enabled;
      V = true;
      if (_rtLive.val2.renderAt) _rtLive.val2.renderAt(H);
    }
  },
  omAddGroup: () => omAddGroup(),
  resolveHierarchy: (sc) => get2(sc || getVal()),
  setLayerParent: (layer, parentId) => {
    if (!layer) return;
    const snap = sceneSnapshot ? sceneSnapshot() : null;
    layer.parentId = parentId || '';
    if (getVal()) get2(getVal());
    if (snap && pushUndo) pushUndo(snap);
    V = true;
    if (_rtLive.val2 && _rtLive.val2.renderAt) _rtLive.val2.renderAt(H);
    if (typeof omScheduleSave === "function") omScheduleSave();
  },
  omCopyLayers: (layers) => omCopyLayers(layers),
  omPasteLayers: () => omPasteLayers(),
  omCopyStyle: (layer) => omCopyStyle(layer),
  omPasteStyle: (options) => omPasteStyle(options),
  omMultiSelectAll: () => omMultiSelectAll(),
  omTrimSide,
  omSetLayerSpeed,
  omRetime,
  omToggleFreezeFrame,
  omToggleReverse,
  omSetSpeedCurve,
  omMuteToggle,
  omOpenTextDlg,
  get bookmarks() { return be; },
  addBookmark: (t) => { be.push(t); get12(); V = true; if (getVal()) getVal().bookmarks = be.slice(); bind3(); },
  removeBookmark: (t) => { be = be.filter(b => Math.abs(b - t) > 100); get12(); V = true; if (getVal()) getVal().bookmarks = be.slice(); bind3(); },
  toggleBookmark: () => handle17(),
  jumpPrevKeyframeOrBookmark: (l) => jumpPrevKeyframeOrBookmark(l),
  jumpNextKeyframeOrBookmark: (l) => jumpNextKeyframeOrBookmark(l),
  omMultiGroup: (mode) => omMultiGroup(mode),
  omUngroup: (l) => omUngroup(l),
  omEnterGroup: (l) => omEnterGroup(l),
  omExitGroup: () => omExitGroup(),
  omMultiToggle: (id) => omMultiToggle(id),
  omMultiClear: () => omMultiClear(),
  omMultiIds: () => omMultiIds(),
  omMultiDelete: () => omMultiDelete(),
  omMultiAlignScreen: (mode) => omMultiAlignScreen(mode),
  omMultiAlignTimeline: (mode) => omMultiAlignTimeline(mode),
  omMultiTrimLeft: () => omTrimSide("l"),
  omMultiTrimRight: () => omTrimSide("r"),
  omMultiSplit: () => splitLayerAt(),
  isGroup: (l) => get13(l),
  get Te() { return TeRef.value; },
  stepFrame: (delta) => {
    let fps = getVal() ? getVal().fps || 30 : 30;
    process22(Math.max(0, Math.min(getVal() ? getVal().totalTime : 0, H + (delta * 1000 / fps))));
  },
  buildTimeline: () => { try { build13(); } catch(e){} },
  fitCanvas: () => { try { getPos(); } catch(e){} },
  refreshScene: () => { try { handle21(); } catch(e){} },
  omSerializeScene: () => { try { return omSerializeScene(); } catch(e){ return ''; } },
  omOpenProject: (id) => omOpenProject(id),
  omProjectXml: (cfg) => omProjectXml(cfg),
  omNewId: () => omNewId(),
  omSaveProject: () => omSaveProject(),
  openEffectPicker: (layer) => get14(layer, 0, 0),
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
    ye.set(audioName, audioUrl);
    ye.set(audioUrl, audioUrl);
    Me.push({ name: audioName, src: audioUrl });
    fe.set(audioId, audioName);
    const tempAudio = new Audio(audioUrl);
    const commitLayer = (durMs) => {
      const newLayer = {
        id: audioId,
        tag: "audio",
        label: audioName.replace(/\.[^/.]+$/, "") || "Audio",
        src: audioUrl,
        startTime: H || 0,
        endTime: (H || 0) + (durMs || 5000),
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
      if (getVal() && getVal().layers) {
        getVal().layers.push(newLayer);
        if (snap && pushUndo) pushUndo(snap);
        V = true;
        if (getVal().totalTime < newLayer.endTime) {
          getVal().totalTime = newLayer.endTime;
        }
        try { render8(); } catch(e){}
        try { handle12({ force: true }); } catch(e){}
        if (bind4) bind4();
        if (apply13) apply13(newLayer);
        if (_rtLive.val2 && _rtLive.val2.renderAt) _rtLive.val2.renderAt(H);
        decodeAudioPeaks(newLayer, audioUrl);
        handle9("[AUDIO] Layer audio ditambahkan: " + audioName);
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
  omSetAudioGain: (layer, gainVal) => {
    if (!layer) return;
    const g = Math.max(0, Number(gainVal) || 0);
    if (!layer.gain) layer.gain = { value: [g], kfs: [] };
    else if (Array.isArray(layer.gain.value)) layer.gain.value[0] = g;
    else layer.gain = { value: [g], kfs: [] };
    layer.userTouched = true;
    for (let tr of ee) {
      if (tr.layer === layer || tr.id === layer.id) {
        if (tr.gainNode) {
          try {
            if (window.__AM_AUDIO_CTX && window.__AM_AUDIO_CTX.state === "suspended") {
              window.__AM_AUDIO_CTX.resume();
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
    V = true;
  },
  replaceMediaForLayer: (layer, file) => replaceMediaForLayer(layer, file),
  get omProjectId() { return omProjectId; },
  set omProjectId(v) { omProjectId = v; },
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
    return compute20();
  },
  cancelVideoExport: () => {
    De = true;
    const ea = document.getElementById("expCancel");
    if (ea) ea.click();
  },
  exportCurrentFrameBlob: async () => {
    if (!_rtLive.val2) return null;
    _rtLive.val2.renderAt(H);
    const canvas = re || document.getElementById("view");
    if (!canvas) return null;
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  },
  exportImageSequenceZip: async (onProg, isCanc) => {
    if (!_rtLive.val2 || !getVal()) return null;
    const total = getVal().totalTime || 0;
    const fps = apply20() || 30;
    const stepMs = 1000 / fps;
    const framesCount = Math.max(1, Math.round(total / stepMs));
    const entries = [];
    const origH = H;
    const cancelFn = isCanc || (() => De);
    try {
      _rtLive.val2.setMediaMode("export");
      for (let i = 0; i < framesCount; i++) {
        if (cancelFn()) break;
        const curMs = Math.min(total, i * stepMs);
        _rtLive.val2.renderAt(curMs);
        const canvas = re || document.getElementById("view");
        const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
        const buf = new Uint8Array(await blob.arrayBuffer());
        const name = "frame_" + String(i + 1).padStart(5, "0") + ".png";
        entries.push({ name, data: buf });
        if (onProg) onProg({ frame: i + 1, total: framesCount, pct: Math.round(((i + 1) / framesCount) * 100) });
      }
    } finally {
      _rtLive.val2.setMediaMode("preview");
      _rtLive.val2.renderAt(origH);
    }
    if (!entries.length || cancelFn()) return null;
    return createZipFromEntries(entries);
  },
  parseHexColor,
  omEffectObjFromXml,
  omAddFxToLayer,
  omFxWriteChannel,
  omFxParamDef,
  loadEffect: async (id) => {
    if (_rtLive.val2 && typeof _rtLive.val2.loadEffect === "function") return await _rtLive.val2.loadEffect(id);
    return false;
  },
  getLastExport: () => window.__AM_INTERNAL._lastExport || null
};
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
  const origRenderAt = Lt.prototype.renderAt;
  Lt.prototype.renderAt = function() {
    const r = origRenderAt.apply(this, arguments);
    try { if (typeof window.omOnRender === "function") window.omOnRender(arguments[0]); } catch (e) {}
    return r;
  };
} catch (e) {}
var ed = handle9;
handle9 = function (a) {
  if (ed(a), window.AM && Array.isArray(window.AM.$e)) {
    for (let val3 of window.AM.$e) try {
      val3(a);
    } catch {}
  }
};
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
      let val3 = Y.get(a2.uri) || _rtLive.ke[0] || '';
      buttonEl.appendChild(handle14(val3, "s-thumb", {
        preview: false
      }));
      let spanEl = document.createElement("span");
      spanEl.className = "s-num", spanEl.textContent = String(b + 1);
      let spanEl2 = document.createElement("span");
      spanEl2.className = "s-swap", spanEl2.innerHTML = "<svg class=\"i\"><use href=\"#i-upload\"/></svg>", buttonEl.appendChild(spanEl), buttonEl.appendChild(spanEl2), buttonEl.addEventListener("click", () => {
        _i("image/*,video/*", false, ([a3]) => build23(a2, a3).catch(a4 => handle9("[SIMPLE] " + a4.message)));
      }), res5.appendChild(buttonEl);
    });
  }
}
async function update25(a, b) {
  Y.set(a.uri, b), await apply11(b);
}
async function build23(a, b) {
  let val3 = _rtLive.ce.length;
  await get17([b]);
  let val4 = _rtLive.ce[_rtLive.ce.length - 1];
  !val4 || _rtLive.ce.length === val3 || (await update9("media:pick", "Memuat " + val4.name + '…', async () => {
    await update25(a, val4.name), _rtLive.val2.setImages(get10()), V = true;
  }), compute10(), bind8());
}
async function handle28(a) {
  let val3 = _rtLive.ce.length;
  await get17(a);
  let slice = _rtLive.ce.slice(val3);
  slice.length && (await update9("media:pick", "Memasang media…", async () => {
    for (let n = 0; n < Ia.length && n < slice.length; n++) await update25(Ia[n], slice[n].name);
    _rtLive.val2.setImages(get10()), V = true;
  }), compute10(), bind8());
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
      let val3 = fe.get(a2.id) || '';
      divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-music\"/></svg>\n            <div class=\"s-row-body\">\n                <div class=\"s-row-title\"></div>\n                <div class=\"s-row-sub\"></div>\n            </div>", divEl.querySelector(".s-row-title").textContent = a.length > 1 ? "Audio " + (b + 1) : "Audio", divEl.querySelector(".s-row-sub").textContent = val3 || a2.label || '-';
      let buttonEl = document.createElement("button");
      buttonEl.type = "button", buttonEl.className = "btn sm", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>Ganti", buttonEl.addEventListener("click", () => {
        _i("audio/*,video/*", false, ([a3]) => {
          let val4 = getVal() ? ref17(getVal(), 0, [])[0] : null,
            val5 = val4 ? val4.layer.id || "audio-0" : "main-audio",
            get23 = fe.get(val5);
          fe.set(a2.id, a3.name), handle22(a3), a2.id !== val5 && (get23 ? fe.set(val5, get23) : fe.delete(val5), render8(), handle12({
            force: true
          }), bind2()), handle9("[SIMPLE] Audio " + (b + 1) + " diganti: " + a3.name);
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
      if (get13(val3)) {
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
  process22(val3.start + Math.min(800, max5 / 2));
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
    res6.textContent = "Gagal membuka preset: " + val4.message, res6.hidden = false, handle9("[SIMPLE] " + val4.message);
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
    process25(), vr.showModal();
  }), getEl2("sAlightLoad")?.["addEventListener"]("click", process27), getEl2("sAlightInput")?.["addEventListener"]("keydown", a => {
    a.key === "Enter" && process27();
  }), res6.addEventListener("click", () => handle24(!_rtLive.flag2)), res5.addEventListener("pointerdown", () => {
    flag3 = true;
  }), window.addEventListener("pointerup", () => {
    flag3 = false;
  }), res5.addEventListener("input", () => {
    update8(res5), Ee.value = res5.value, Ee.dispatchEvent(new Event("input", {
      bubbles: true
    }));
  }), getEl2("sFillAll").addEventListener("click", () => {
    _i("image/*,video/*", true, a => fn8(a));
  });
  let fn8 = a => handle28(a).catch(a2 => handle9("[SIMPLE] " + a2.message));
  getEl2("sTextEdit").addEventListener("input", a => {
    let val5 = Ni[ot];
    if (!val5) return;
    val5.layer.textContent = a.target.value;
    let val6 = getEl2("sTextStrip").children[ot];
    val6 && (val6.textContent = a.target.value.trim() || "(kosong)"), V = true;
  });
  let fn9 = () => val3.classList.remove("s-export");
  res8.addEventListener("click", () => {
    let res10 = getEl2("expCodec"),
      res11 = getEl2("expAudioSr");
    if (res10 && (res10.value = "h264"), res11 && (res11.value = "auto"), !_rtLive.se) {
      let res12 = getEl2("expStartSec");
      res12 && (res12.value = '0'), typeof get21 == "function" && get21();
    }
    val3.classList.add("s-export");
  }), getEl2("sExportClose").addEventListener("click", fn9), getEl2("panes").addEventListener("click", a => {
    a.target === getEl2("panes") && fn9();
  }), setInterval(() => {
    if (getVal()) {
      let round = Math.round(getVal().totalTime);
      res5.max !== String(round) && (res5.max = String(round)), flag3 || (res5.value = String(Math.round(H)), update8(res5));
      let fn10 = a => {
        let floor = Math.floor(a / 1000);
        return String(Math.floor(floor / 60)).padStart(2, '0') + ':' + String(floor % 60).padStart(2, '0');
      };
      res7.textContent = fn10(H) + " · " + fn10(getVal().totalTime);
    }
    val4 !== _rtLive.flag2 && (val4 = _rtLive.flag2, res6.innerHTML = "<svg class=\"i\"><use href=\"#i-" + (_rtLive.flag2 ? "pause" : "play") + "\"/></svg>");
    let val5 = _rtLive.se && rt.max ? Math.round(Number(rt.value) / Number(rt.max) * 100) : null,
      val6 = val5 === null ? "Ekspor" : val5 + '%';
    res9.textContent !== val6 && (res9.textContent = val6);
  }, 150);
}
Tn && updateClock2(), get19().catch(a => {
  handle9("[ERROR] " + a.message), Ba.textContent = "Gagal memuat preset", get7("Gagal memuat preset: " + a.message);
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
      omScheduleSave();
      handle9("[PROYEK] judul: " + nm);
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
    if (act === "save") return omSaveProject();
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
  handle9("[VIEW] " + term + (on ? " tampil" : " sembunyi"));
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
    '<button class="btn" type="button" id="om-imp-reset" style="width:100%;justify-content:center">Kembali _rtLive.ke preset contoh</button>' +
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
    if (fs.length && apply18) apply18(fs).catch(e6 => handle9("[IMPORT] " + e6.message)).then(() => {
      if (document.getElementById("om-import-back")) document.getElementById("om-import-back").remove();
    });
    fi.remove();
  });
  back.querySelector("#om-imp-am-go").addEventListener("click", () => {
    const v = back.querySelector("#om-imp-am").value.trim();
    if (!v) return;
    if (xa) xa.value = v;
    (apply19 ? apply19() : null);
  });
  back.querySelector("#om-imp-drive-go").addEventListener("click", () => {
    const v = back.querySelector("#om-imp-drive").value.trim();
    if (!v) return;
    if (Do) Do.value = v;
    (get18 ? get18() : null);
  });
  back.querySelector("#om-imp-reset").addEventListener("click", () => {
    if (typeof process20 == "function") process20();
  });
}
omInitTopbar();

// ===== P0: Multi-select (tahan ikon EYE) → toolbar Grup / Hapus =====
var omMulti = new Set(),
  omMultiTimer = null,
  omMultiTrack = null;
var omMultiSuppress = 0;
// dbg => ({ ids: [...omMulti], suppress: omMultiSuppress - Date.now(), fireAt: window.__fireAt || -1, clickAt: window.__clickAt || -1, supVal: window.__supVal || -1, log: (//log||[]).slice(-30) });
function omMultiRefreshStyles() {
  const st = document.getElementById("om-am-style") || document.getElementById("om-feature-style");
  if (!st) return;
  if (st.textContent.indexOf("#omMultiBar") < 0) st.textContent += `
#omMultiBar{position:fixed;top:52px;left:50%;transform:translateX(-50%);z-index:902;display:flex;gap:8px;background:var(--panel);border:1px solid var(--line2);border-radius:12px;padding:8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
#omMultiBar button{background:var(--card);border:1px solid var(--line2);color:var(--text);border-radius:8px;padding:7px 12px;font-size:13px;cursor:pointer}
#omMultiBar button:hover{background:var(--card2)}
#omMultiBar .primary{background:var(--accent)!important;color:#03231A!important;border-color:transparent!important}
.tl-label.om-multi{outline:2px solid var(--accent);border-radius:6px;background:rgba(0,255,169,.08)}
.tl-eye.om-multi{color:var(--accent)}
.tl-block.om-multi{outline:1px solid var(--accent);box-shadow:0 0 0 1px var(--accent)}
`;
}
function omMultiTc(id) {
  const rows = [...document.querySelectorAll(".tl-label")].concat([...document.querySelectorAll(".tl-block")]);
  rows.forEach(r => {
    if (r.dataset && r.dataset.key === id) r.classList.toggle("om-multi", omMulti.has(id));
  });
  const eyes = [...document.querySelectorAll(".tl-eye")].forEach(ey => {
    const lb = ey.closest(".tl-label");
    if (lb && lb.dataset && lb.dataset.key === id) ey.classList.toggle("om-multi", omMulti.has(id));
  });
}
function omMultiRefresh() {
  omMultiRefreshStyles();
  let bar = document.getElementById("omMultiBar");
  const isMobileUi = !!document.getElementById("am-mobile-root");
  if (omMulti.size && !isMobileUi) {
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "omMultiBar";
      bar.innerHTML = '<button type="button" class="primary" id="omMGroup">Grup</button><button type="button" id="omMDelete">Hapus</button><button type="button" id="omMClear">Batal</button>';
      document.body.appendChild(bar);
      bar.querySelector("#omMGroup").addEventListener("click", omMultiGroup);
      bar.querySelector("#omMDelete").addEventListener("click", omMultiDelete);
      bar.querySelector("#omMClear").addEventListener("click", () => omMultiClear());
    }
  } else if (bar) {
    bar.remove();
    bar = null;
  }
  document.body.classList.toggle("om-in-multiselect", omMulti.size > 0);
  document.querySelectorAll(".tl-label, .tl-block, .tl-eye").forEach(el => {
    const id = el.closest && el.closest(".tl-label") ? (el.closest(".tl-label").dataset && el.closest(".tl-label").dataset.key) : (el.dataset && el.dataset.key);
    if (el.classList.contains("tl-label") || el.classList.contains("tl-block")) el.classList.toggle("om-multi", !!(id && omMulti.has(id)));
    else if (el.classList.contains("tl-eye") && id) el.classList.toggle("om-multi", omMulti.has(id));
  });
  if (typeof window.omOnMultiSelectChanged === "function") window.omOnMultiSelectChanged([...omMulti]);
}
function omMultiToggle(id) {
  if (!id) return;
  omMulti.has(id) ? omMulti.delete(id) : omMulti.add(id);
  omMultiRefresh();
}
function omMultiClear() {
  omMulti.clear(), omMultiRefresh();
}
function omMultiIds() {
  return [...omMulti];
}
function omMultiGroup(mode) {
  if (!getVal()) return omMultiClear();
  const ids = omMultiIds();
  const layers = ids.map(id => omResolveLayer(id)).filter(Boolean);
  if (!layers.length) return omMultiClear();
  const m = omMeta();
  const parents = new Set(layers.map(l => findParentArray(l)));
  if (parents.size > 1) {
    handle9("[GRUP] pilih layer dari tempat yang sama dulu");
    return;
  }
  const par = parents.values().next().value;
  if (!par) return omMultiClear();
  const snap = sceneSnapshot();
  const minStart = Math.min(...layers.map(l => l.startTime || 0));
  const maxEnd = Math.max(...layers.map(l => l.endTime != null ? l.endTime : m.total));

  let g = null;
  const xmls = layers.map(l => l.sourceXml || "").filter(Boolean);
  if (xmls.length === layers.length) {
    const inner = '<scene title="Grup" width="' + m.w + '" height="' + m.h + '" exportWidth="' + m.w + '" exportHeight="' + m.h + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + (maxEnd - minStart) + '" fps="' + m.fps + '">' + xmls.join('') + '</scene>';
    const gXml = '<embedScene id="' + omId() + '" label="Grup" startTime="' + minStart + '" endTime="' + maxEnd + '">' + inner + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</embedScene>';
    g = omParseLayer(gXml);
  }
  if (!g) {
    const groupId = "group_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    g = {
      id: groupId,
      tag: "group",
      label: "Grup",
      startTime: minStart,
      endTime: maxEnd,
      inTime: 0,
      outTime: maxEnd - minStart,
      transform: {
        location: { value: [m.w / 2, m.h / 2, 0], kfs: [] },
        scale: { value: [1, 1], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      scene: {
        title: "Grup",
        width: m.w,
        height: m.h,
        totalTime: maxEnd - minStart,
        fps: m.fps,
        layers: layers.map(l => {
          const cl = cloneLayerSafe(l);
          cl.startTime = Math.max(0, (cl.startTime || 0) - minStart);
          if (cl.endTime != null) cl.endTime = Math.max(0, cl.endTime - minStart);
          return cl;
        })
      },
      effects: []
    };
  }
  if (mode === "mask") {
    g.mask = true;
    g.label = "Masking Grup";
    if (g.scene && g.scene.layers && g.scene.layers.length > 0) {
      g.scene.layers[0].mask = true;
      g.scene.layers[0].maskType = "alpha";
    }
  } else if (mode === "exclude") {
    g.blendMode = "exclude";
    g.label = "Exclude Grup";
  }
  const firstIndex = par.indexOf(layers[0]);
  layers.forEach(l => {
    const p = findParentArray(l);
    if (p) {
      const idx = p.indexOf(l);
      if (idx >= 0) p.splice(idx, 1);
    }
  });
  if (firstIndex >= 0) par.splice(firstIndex, 0, g);
  else par.push(g);

  pushUndo(snap), V = true, omMulti.clear();
  handle9("[GRUP] " + layers.length + " layer digabung jadi \"" + g.label + "\"");
  omMultiRefresh();
  bind4(), _rtLive.val2 && _rtLive.val2.renderAt(H);
  apply13(g);
}
function omMultiAlignScreen(type) {
  if (!getVal()) return;
  const ids = omMulti.size ? omMultiIds() : [];
  const layers = ids.length ? ids.map(omResolveLayer).filter(Boolean) : [omLayerCur()].filter(Boolean);
  if (!layers.length) return handle9("[ALIGN] Pilih layer terlebih dahulu");

  const m = omMeta();
  const snap = sceneSnapshot();

  function getBounds(layer) {
    let w = 100, h = 100;
    try {
      if (_rtLive.val2 && typeof _rtLive.val2.se === "function") {
        const se2 = _rtLive.val2.se(layer, layer.N || getVal());
        const fe2 = typeof _rtLive.val2.fe === "function" ? _rtLive.val2.fe(layer, se2) : se2;
        if (fe2 && fe2[0] > 0 && fe2[1] > 0) {
          w = fe2[0];
          h = fe2[1];
        }
      }
    } catch {}
    if ((!w || !h || (w === 100 && h === 100)) && layer.size) {
      if (Array.isArray(layer.size.value)) {
        w = layer.size.value[0] || w;
        h = layer.size.value[1] || h;
      } else if (Array.isArray(layer.size)) {
        w = layer.size[0] || w;
        h = layer.size[1] || h;
      }
    }
    let cx = m.w / 2, cy = m.h / 2;
    if (layer.transform && layer.transform.location) {
      const loc = layer.transform.location;
      if (Array.isArray(loc.value)) {
        cx = loc.value[0];
        cy = loc.value[1];
      } else if (Array.isArray(loc)) {
        cx = loc[0];
        cy = loc[1];
      }
    }
    return {
      layer,
      w,
      h,
      cx,
      cy,
      left: cx - w / 2,
      right: cx + w / 2,
      top: cy - h / 2,
      bottom: cy + h / 2
    };
  }

  function translateLayer(layer, dx, dy) {
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return;
    layer.transform = layer.transform || {};
    if (!layer.transform.location) {
      layer.transform.location = { value: [Math.round(m.w / 2 + dx), Math.round(m.h / 2 + dy), 0], kfs: [] };
      return;
    }
    const loc = layer.transform.location;
    if (Array.isArray(loc.value)) {
      loc.value[0] = Math.round(loc.value[0] + dx);
      loc.value[1] = Math.round(loc.value[1] + dy);
      if (Array.isArray(loc.kfs)) {
        loc.kfs.forEach(kf => {
          if (Array.isArray(kf.value)) {
            kf.value[0] = Math.round(kf.value[0] + dx);
            kf.value[1] = Math.round(kf.value[1] + dy);
          }
        });
      }
    } else if (Array.isArray(loc)) {
      loc[0] = Math.round(loc[0] + dx);
      loc[1] = Math.round(loc[1] + dy);
    }
  }

  const items = layers.map(getBounds);

  if (type === "left") {
    if (layers.length === 1) {
      translateLayer(layers[0], -items[0].left, 0);
    } else {
      const minLeft = Math.min(...items.map(it => it.left));
      items.forEach(it => translateLayer(it.layer, minLeft - it.left, 0));
    }
    handle9("[ALIGN] Rata Kiri Layar");
  } else if (type === "center-h") {
    if (layers.length === 1) {
      translateLayer(layers[0], (m.w / 2) - items[0].cx, 0);
    } else {
      const minLeft = Math.min(...items.map(it => it.left));
      const maxRight = Math.max(...items.map(it => it.right));
      const targetCx = (minLeft + maxRight) / 2;
      items.forEach(it => translateLayer(it.layer, targetCx - it.cx, 0));
    }
    handle9("[ALIGN] Tengah Horizontal Layar");
  } else if (type === "right") {
    if (layers.length === 1) {
      translateLayer(layers[0], m.w - items[0].right, 0);
    } else {
      const maxRight = Math.max(...items.map(it => it.right));
      items.forEach(it => translateLayer(it.layer, maxRight - it.right, 0));
    }
    handle9("[ALIGN] Rata Kanan Layar");
  } else if (type === "top") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, -items[0].top);
    } else {
      const minTop = Math.min(...items.map(it => it.top));
      items.forEach(it => translateLayer(it.layer, 0, minTop - it.top));
    }
    handle9("[ALIGN] Rata Atas Layar");
  } else if (type === "center-v") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, (m.h / 2) - items[0].cy);
    } else {
      const minTop = Math.min(...items.map(it => it.top));
      const maxBottom = Math.max(...items.map(it => it.bottom));
      const targetCy = (minTop + maxBottom) / 2;
      items.forEach(it => translateLayer(it.layer, 0, targetCy - it.cy));
    }
    handle9("[ALIGN] Tengah Vertikal Layar");
  } else if (type === "bottom") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, m.h - items[0].bottom);
    } else {
      const maxBottom = Math.max(...items.map(it => it.bottom));
      items.forEach(it => translateLayer(it.layer, 0, maxBottom - it.bottom));
    }
    handle9("[ALIGN] Rata Bawah Layar");
  } else if (type === "distribute-h") {
    if (layers.length <= 2) {
      if (layers.length === 1) translateLayer(layers[0], (m.w / 2) - items[0].cx, 0);
    } else {
      const sorted = [...items].sort((a, b) => a.cx - b.cx);
      const firstCx = sorted[0].cx;
      const lastCx = sorted[sorted.length - 1].cx;
      const step = (lastCx - firstCx) / (sorted.length - 1);
      sorted.forEach((it, idx) => {
        if (idx > 0 && idx < sorted.length - 1) {
          const target = firstCx + idx * step;
          translateLayer(it.layer, target - it.cx, 0);
        }
      });
    }
    handle9("[ALIGN] Distribusi Horizontal Layar");
  } else if (type === "distribute-v") {
    if (layers.length <= 2) {
      if (layers.length === 1) translateLayer(layers[0], 0, (m.h / 2) - items[0].cy);
    } else {
      const sorted = [...items].sort((a, b) => a.cy - b.cy);
      const firstCy = sorted[0].cy;
      const lastCy = sorted[sorted.length - 1].cy;
      const step = (lastCy - firstCy) / (sorted.length - 1);
      sorted.forEach((it, idx) => {
        if (idx > 0 && idx < sorted.length - 1) {
          const target = firstCy + idx * step;
          translateLayer(it.layer, 0, target - it.cy);
        }
      });
    }
    handle9("[ALIGN] Distribusi Vertikal Layar");
  }

  pushUndo(snap);
  V = true;
  _rtLive.val2 && _rtLive.val2.renderAt(H);
  omScheduleSave();
}
function omMultiAlignTimeline(mode) {
  if (!getVal()) return;
  const ids = omMulti.size ? omMultiIds() : [];
  const layers = ids.length ? ids.map(omResolveLayer).filter(Boolean) : [omLayerCur()].filter(Boolean);
  if (!layers.length) return handle9("[ALIGN] Pilih layer terlebih dahulu");
  const m = omMeta();
  const total = m.total || (getVal() ? getVal().totalTime : 3000);
  const snap = sceneSnapshot();

  if (mode === "left") {
    const minStart = Math.min(...layers.map(l => l.startTime || 0));
    layers.forEach(l => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      l.startTime = minStart;
      l.endTime = minStart + dur;
    });
    handle9("[TIMELINE] Rata Kiri Timeline (" + minStart + " ms)");
  } else if (mode === "right") {
    const maxEnd = Math.max(...layers.map(l => l.endTime != null ? l.endTime : total));
    layers.forEach(l => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      l.endTime = maxEnd;
      l.startTime = Math.max(0, maxEnd - dur);
    });
    handle9("[TIMELINE] Rata Kanan Timeline (" + maxEnd + " ms)");
  } else if (mode === "distribute") {
    if (layers.length <= 2) {
      handle9("[TIMELINE] Distribusi memerlukan minimal 3 layer");
      return;
    }
    const sorted = [...layers].sort((a, b) => (a.startTime || 0) - (b.startTime || 0));
    const firstStart = sorted[0].startTime || 0;
    const lastStart = sorted[sorted.length - 1].startTime || 0;
    const step = (lastStart - firstStart) / (sorted.length - 1);
    sorted.forEach((l, idx) => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      const newStart = Math.round(firstStart + idx * step);
      l.startTime = newStart;
      l.endTime = newStart + dur;
    });
    handle9("[TIMELINE] Distribusi Timeline Selesai");
  }

  pushUndo(snap);
  V = true;
  bind4();
  _rtLive.val2 && _rtLive.val2.renderAt(H);
  omScheduleSave();
}
function omUngroup(groupLayer) {
  const g = groupLayer || omLayerCur();
  if (!g || !get13(g)) return handle9("[GRUP] Pilih layer grup terlebih dahulu");
  const par = findParentArray(g);
  if (!par) return;
  const snap = sceneSnapshot();
  const children = (g.scene && g.scene.layers) || [];
  const gStart = g.startTime || 0;
  const idx = par.indexOf(g);
  if (idx < 0) return;
  par.splice(idx, 1);
  children.forEach((c, i) => {
    const cl = cloneLayerSafe(c);
    cl.startTime = (cl.startTime || 0) + gStart;
    if (cl.endTime != null) cl.endTime += gStart;
    par.splice(idx + i, 0, cl);
  });
  pushUndo(snap), V = true;
  handle9("[GRUP] Grup dibubarkan menjadi " + children.length + " layer");
  bind4(), _rtLive.val2 && _rtLive.val2.renderAt(H);
  apply13(null);
}
function omEnterGroup(groupLayer) {
  const g = groupLayer || omLayerCur();
  if (!g || !get13(g)) return;
  compute13(g);
  if (typeof window.omOnGroupStateChanged === "function") window.omOnGroupStateChanged(TeRef.value.length, join());
}
function omExitGroup() {
  if (!TeRef.value.length) return;
  render13();
  if (typeof window.omOnGroupStateChanged === "function") window.omOnGroupStateChanged(TeRef.value.length, join());
}
function omMultiDelete() {
  if (!getVal()) return omMultiClear();
  const ids = omMultiIds();
  const layers = ids.map(id => omResolveLayer(id)).filter(Boolean);
  if (!layers.length) return omMultiClear();
  const snap = sceneSnapshot();
  layers.forEach(l => {
    const p = findParentArray(l);
    if (p) p.splice(p.indexOf(l), 1);
  });
  pushUndo(snap), V = true, omMulti.clear();
  handle9("[EDIT] " + layers.length + " layer dihapus");
  omMultiRefresh();
  _rtLive.val2 && _rtLive.val2.renderAt(H);
  bind4();
}
function omBindMulti() {
  if (omMultiBound) return;
  omMultiBound = true;
  omMultiRefreshStyles();
  document.addEventListener("pointerdown", e => {
    const label = e.target && e.target.closest && (e.target.closest(".tl-label") || e.target.closest(".tl-block"));
    if (!label || !label.dataset || !label.dataset.key) return;
    const id = label.dataset.key;
    const rec = omMultiTrack = { id, x: e.clientX, y: e.clientY, moved: false };
    clearTimeout(omMultiTimer);
    omMultiTimer = setTimeout(() => {
      const cur = omMultiTrack;
      if (cur && cur.id === id && !cur.moved) {
        omMultiSuppress = Date.now() + 1600;
        omMultiToggle(id);
      }
    }, 420);
  }, true);
  document.addEventListener("pointermove", e => {
    if (omMultiTrack && Math.abs(e.clientX - omMultiTrack.x) + Math.abs(e.clientY - omMultiTrack.y) > 6) omMultiTrack.moved = true;
  }, true);
  const cancelTrack = e => {
    if (omMultiTrack) clearTimeout(omMultiTimer), omMultiTrack = null;
  };
  document.addEventListener("pointerup", cancelTrack, true);
  document.addEventListener("pointercancel", cancelTrack, true);
  document.addEventListener("click", e => {
    if (Date.now() < omMultiSuppress) {
      const eye = e.target && e.target.closest && (e.target.closest(".tl-eye") || e.target.closest(".tl-thumb"));
      if (eye) {
        e.preventDefault(), e.stopPropagation(), e.stopImmediatePropagation();
      }
    }
    if (omMulti.size) {
      if (e.target.closest("#omMultiBar") || e.target.closest("#am-navbar-select") || e.target.closest("#am-select-bottom-bar")) {
        return;
      }
      const targetLabel = e.target.closest && (e.target.closest(".tl-label") || e.target.closest(".tl-block"));
      if (targetLabel && targetLabel.dataset && targetLabel.dataset.key) {
        e.preventDefault(), e.stopPropagation(), e.stopImmediatePropagation();
        omMultiToggle(targetLabel.dataset.key);
        return;
      }
      const insideTimeline = e.target.closest && (e.target.closest("#am-bottom-container") || e.target.closest("#pane-layer") || e.target.closest(".tl-timeline"));
      if (!insideTimeline) {
        omMultiClear();
      }
    }
  }, true);
  // Delete / Backspace hapus seleksi banyak
  document.addEventListener("keydown", e => {
    if (!omMulti.size) return;
    const tgt = e.target, tn = tgt && tgt.tagName;
    if (["INPUT", "SELECT", "TEXTAREA"].includes(tn) || tgt && tgt.isContentEditable) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault(), omMultiDelete();
    } else if (e.key === "Escape") omMultiClear();
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") omMultiClear(); }, true);
}
var omMultiBound = false;


omBindMulti();





setInterval(()=>{ if(document.querySelector("#pane-layer .tl-toolbar") && !document.getElementById("om-add") && typeof window.omInitAddButton==="function"){ try{window.omInitAddButton()}catch(e){} } },1200);

}
