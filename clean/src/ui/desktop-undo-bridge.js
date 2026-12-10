import { registerRt } from '../core/runtime-shared.js';
import { parseHexColor, get, on, obj, _r } from '../core/easing.js';
import { max, get2, handle5 } from '../core/geometry.js';
import { Lt, handle6 } from '../effects/webgl-engine.js';
import { getVal, TeRef, getLiveState } from '../core/engine-runtime.js';
import { assignInternalState, assignPublicApi } from '../core/state.js';

export function createDesktopUndoBridge(ctx) {
  const _rtLive = ctx.liveState;
  const undoStack = [], redoStack = [];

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
  undoStack.push(snap), undoStack.length > 60 && undoStack.shift(), redoStack.length = 0, _rtLive.omScheduleSave();
}
function applySceneSnapshot(s) {
  if (!getVal() || !s) return false;
  for (const k of Object.keys(getVal())) delete getVal()[k];
  for (const k of Object.keys(s)) getVal()[k] = s[k];
  if (TeRef.value.length) {
    const map = new Map();
    _rtLive.omWalkScenes(getVal(), sc => (sc.layers || []).forEach(l => map.set(l.id, l)));
    TeRef.value = TeRef.value.map(t => {
      const l = t.layer && map.get(t.layer.id);
      return l ? {
        layer: l
      } : null;
    }).filter(Boolean);
    if (!TeRef.value.length) _rtLive.handle18();
  }
  try {
    _rtLive.val2 && _rtLive.val2.setScene(getVal());
  } catch {}
  try {
    _rtLive.val2 && _rtLive.val2.setImages(_rtLive.get10());
  } catch {}
  _rtLive.V = true;
  try {
    _rtLive.bind4(), _rtLive.compute10(), _rtLive.bind8();
  } catch {}
  try {
    _rtLive.val2 && _rtLive.val2.renderAt(_rtLive.H);
  } catch {}
  _rtLive.omScheduleSave();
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
  if (!undoStack.length) return _rtLive.handle9("[UNDO] tidak ada langkah untuk dibatalkan");
  const cur = sceneSnapshot(), prev = undoStack.pop();
  cur && redoStack.push(cur), applySceneSnapshot(prev), _rtLive.handle9("[UNDO] batalkan (" + undoStack.length + " tersisa)");
}
function redoScene() {
  if (!redoStack.length) return _rtLive.handle9("[REDO] tidak ada langkah untuk diulang");
  const cur = sceneSnapshot(), next = redoStack.pop();
  cur && undoStack.push(cur), applySceneSnapshot(next), _rtLive.handle9("[REDO] ulangi (" + redoStack.length + " tersisa)");
}
window.addEventListener("keydown", a => {
  if (!(a.ctrlKey || a.metaKey)) return;
  const k = (a.key || "").toLowerCase();
  if (k !== "z" && k !== "y") return;
  const tgt = a.target, tn = tgt && tgt.tagName;
  if (["INPUT", "SELECT", "TEXTAREA"].includes(tn) || tgt && tgt.isContentEditable) return;
  a.preventDefault(), (k === "y" || a.shiftKey) ? redoScene() : undoScene();
});
_rtLive.ui.addEventListener("change", _rtLive.build7), _rtLive.build7(), _rtLive._a("proyek"), window.addEventListener("error", a => {
  !a || !a.message || (_rtLive.handle9("[ERROR] " + a.message), _rtLive.get7(a.message));
}), window.addEventListener("unhandledrejection", a => {
  let val3 = a && a.reason,
    val4 = val3 && val3.message ? val3.message : String(val3);
  _rtLive.handle9("[ERROR] " + val4), _rtLive.get7(val4);
}), assignPublicApi({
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
      busyLabel: _rtLive.fi ? _rtLive.fi.textContent : '',
      busyDetail: _rtLive.yn ? _rtLive.yn.textContent : '',
      title: getVal() ? getVal().title || _rtLive.Kt : '',
      width: getVal() ? getVal().width : 0,
      height: getVal() ? getVal().height : 0,
      durationMs: getVal() ? getVal().totalTime : 0,
      fps: getVal() && getVal().fps || 30,
      hasAudio: !!(_rtLive.D && !_rtLive.qe),
      exporting: !!_rtLive.se,
      availableProjects: this.getAvailableProjects()
    };
  },
  stopDefaultLoad() {
    if (typeof _rtLive.update18 == "function" && _rtLive.update18(), _rtLive.D) {
      try {
        _rtLive.D.pause();
      } catch {}
      _rtLive.D = null;
    }
    _rtLive.apply7("boot"), _rtLive.apply7("xml"), _rtLive.apply7("media"), _rtLive.apply7('fx'), _rtLive.apply7("video"), _rtLive.apply7("audio"), _rtLive.handle9("[AM] Default preset load cancelled for automation.");
  },
  async loadFont(a, b) {
    if (!a) throw new Error("Nama font tidak boleh kosong");
    let str = '';
    if (typeof b == "string") str = b;else {
      if (b instanceof File || b instanceof Blob) str = URL.createObjectURL(b);else throw new Error("Sumber font tidak valid");
    }
    let replace = a.replace(/\.[^/.]+$/, ''),
      fontFace = new FontFace(replace, "url(\"" + str + '\x22)');
    return await fontFace.load(), document.fonts.add(fontFace), _rtLive.val2 && (_rtLive.val2.customFonts.set(replace, replace), _rtLive.val2.customFonts.set(a, replace), _rtLive.V = true), _rtLive.handle9("[FONT] Font kustom \"" + replace + "\" berhasil dimuat."), {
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
        await _rtLive.apply18([file]);
      } else trim.includes("drive.google.com") || trim.includes("/api/drive-xml") || /^[a-zA-Z0-9_-]{25,50}$/.test(trim) ? await _rtLive.get18(trim) : (_rtLive.xa && (_rtLive.xa.value = trim), await _rtLive.apply19(b, trim));
    } else {
      if (a instanceof File) await _rtLive.apply18([a]);else throw new Error("Invalid preset source: must be URL string or File object");
    }
    return await this.waitReady(), this.getState();
  },
  getAvailableProjects() {
    return !_rtLive.nt || _rtLive.nt.options.length === 0 ? [] : [..._rtLive.nt.options].map(a => ({
      name: a.value,
      title: a.textContent,
      selected: a.selected
    }));
  },
  async selectProject(a) {
    if (await this.waitReady(), !_rtLive.xa.value) throw new Error("Belum ada link Alight Motion yang dimuat");
    return _rtLive.nt.value = a, await _rtLive.apply19(a), await this.waitReady(), this.getState();
  },
  getMediaSlots() {
    return getVal() ? (getVal().media || []).filter(a => {
      let toLowerCase = (a.type || '').toLowerCase();
      return toLowerCase.startsWith("audio") ? false : toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || !!a.uri;
    }).map((a, b) => {
      let val3 = _rtLive.Y.get(a.uri) || _rtLive.ke && _rtLive.ke[0] || a.uri,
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
    return _rtLive.Et.set(val4.name, obj23), _rtLive.ce.push(obj23), _rtLive.ke.includes(val4.name) || _rtLive.ke.push(val4.name), _rtLive.Y.set(val3.id, val4.name), await _rtLive.update9("media:pick", "Memuat " + val4.name + '…', async () => {
      await _rtLive.apply11(val4.name), _rtLive.val2.setImages(_rtLive.get10()), _rtLive.V = true;
    }), _rtLive.compute10(), _rtLive.bind8(), await this.waitReady(), {
      success: true,
      slotId: val3.id
    };
  },
  async setAudio(a) {
    if (await this.waitReady(), typeof a == "string") {
      let trim = a.trim();
      trim.includes("tiktok.com") || trim.includes("/api/tiktok") ? (_rtLive._o.value = trim, await _rtLive.render17()) : trim.includes("drive.google.com") || trim.includes("/api/drive-media") ? (_rtLive.Na.value = trim, await _rtLive.build18()) : _rtLive.bind9(trim, trim.split('/').pop());
    } else {
      if (a instanceof File || a instanceof Blob) {
        let url = URL.createObjectURL(a),
          val3 = a.name || "custom-audio.mp3";
        _rtLive.Me.push({
          name: val3,
          src: url
        }), _rtLive.ye.set(val3, url), _rtLive.bind9(url, val3);
      } else throw new Error("Invalid audio input");
    }
    return await this.waitReady(), {
      success: true,
      audioSrc: _rtLive.kt
    };
  },
  $e: [],
  onLog(a) {
    typeof a == "function" && this.$e.push(a);
  },
  getRenderProgress() {
    let obj23 = {
      status: _rtLive.ae,
      error: _rtLive.pt || null,
      statsText: _rtLive.Nt ? _rtLive.Nt.textContent : ''
    };
    if (!_rtLive.se) return {
      exporting: false,
      progressPct: _rtLive.ae === "success" ? 100 : 0,
      currentFrame: 0,
      totalFrames: 0,
      phase: _rtLive.ae === "idle" ? "idle" : _rtLive.ae,
      ...obj23
    };
    let val3 = Number(_rtLive.rt.max) || 1,
      val4 = Number(_rtLive.rt.value) || 0;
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
      val7 = a.needAudio !== void 0 ? !!a.needAudio : !!(_rtLive.ee.length > 0 || _rtLive.kt);
    return handle6({
      width: round,
      height: val6,
      bitrate: a.bitrate || 6000000,
      fps: val4,
      needAudio: val7
    });
  },
  cancelRender() {
    return _rtLive.se ? (_rtLive.De = true, _rtLive.Ea && _rtLive.Ea.click(), _rtLive.handle9("[AM] Rendering video dibatalkan via API window.AM.cancelRender()"), true) : false;
  },
  async renderVideo(a = {}) {
    if (await this.waitReady(), !getVal()) throw new Error("No scene loaded");
    let val3 = a.resolution || 720,
      val4 = a.fps || 30,
      val5 = typeof a.quality == "number" ? Math.min(2, Math.max(0.04, a.quality)) : a.quality === "high" ? 0.12 : a.quality === "low" ? 0.04 : 0.08;
    _rtLive.Po.value = String(val3), _rtLive.Dt.value = String(val4), _rtLive.Si.value = String(val5);
    let val6 = typeof a.onProgress == "function" ? a.onProgress : null,
      res5 = _rtLive.compute20();
    for (; _rtLive.se;) {
      if (val6) try {
        val6(this.getRenderProgress());
      } catch {}
      await new Promise(a2 => setTimeout(a2, 100));
    }
    if (await res5, _rtLive.ae === "cancelled") throw new Error("Render video dibatalkan oleh pengguna/skrip");
    if (_rtLive.ae === "failed") throw new Error(_rtLive.pt || "Render video gagal");
    if (_rtLive.ae !== "success" || !_rtLive.Ve) throw new Error("Render video gagal: status " + _rtLive.ae);
    let val7 = await (await fetch(_rtLive.Ve)).blob(),
      reader = new FileReader(),
      promise = new Promise((a2, b) => {
        reader.onloadend = () => a2(reader.result), reader.onerror = b;
      });
    reader.readAsDataURL(val7);
    let val8 = await promise,
      obj23 = {
        success: true,
        durationSec: getVal().totalTime / 1000,
        blobUrl: _rtLive.Ve,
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
});
assignInternalState({
  get val() { return getVal(); },
  get val2() { return _rtLive.val2; },
  get w() { return getVal() ? getVal().width : (typeof _rtLive.re !== 'undefined' && _rtLive.re ? _rtLive.re.width : 0); },
  set w(v) {
    if (getVal()) {
      const num = Math.round(v);
      getVal().width = num;
      getVal().exportWidth = num;
      if (typeof _rtLive.re !== 'undefined' && _rtLive.re) _rtLive.re.width = num;
      if (typeof _rtLive.val2 !== 'undefined' && _rtLive.val2 && typeof _rtLive.val2.setResolution === 'function') {
        _rtLive.val2.setResolution(getVal().height || 720);
      }
    }
  },
  get h() { return getVal() ? getVal().height : (typeof _rtLive.re !== 'undefined' && _rtLive.re ? _rtLive.re.height : 0); },
  set h(v) {
    if (getVal()) {
      const num = Math.round(v);
      getVal().height = num;
      getVal().exportHeight = num;
      if (typeof _rtLive.re !== 'undefined' && _rtLive.re) _rtLive.re.height = num;
      if (typeof _rtLive.val2 !== 'undefined' && _rtLive.val2 && typeof _rtLive.val2.setResolution === 'function') {
        _rtLive.val2.setResolution(num);
      }
    }
  },
  get H() { return _rtLive.H; },
  set H(v) {
    _rtLive.H = v;
    _rtLive.V = true;
    if (typeof _rtLive.build19 === 'function') _rtLive.build19(_rtLive.H);
    if (typeof _rtLive.process16 === 'function') _rtLive.process16();
    if (typeof window.omOnTimeUpdate === 'function') {
      const sc = getVal();
      window.omOnTimeUpdate(_rtLive.H, sc ? sc.totalTime : 0, sc ? sc.fps || 30 : 30);
    }
  },
  get V() { return _rtLive.V; },
  set V(v) { _rtLive.V = v; },
  get omMulti() { return _rtLive.omMulti; },
  sceneSnapshot,
  undoScene,
  redoScene,
  pushUndo,
  applySceneSnapshot,
  parseHexColor,
  handle5,
  omHexFrom: (...a) => _rtLive.omHexFrom(...a),
  omLayerCur: (...a) => _rtLive.omLayerCur(...a),
  omPropsRefresh: (...a) => _rtLive.omPropsRefresh(...a),
  omSetKeyable: (...a) => _rtLive.omSetKeyable(...a),
  omKfInsert: (...a) => _rtLive.omKfInsert(...a),
  omKfRemoveAt: (...a) => _rtLive.omKfRemoveAt(...a),
  omKfSetEasing: (...a) => _rtLive.omKfSetEasing(...a),
  omOpenCurve: (...a) => _rtLive.omOpenCurve(...a),
  omKeyableOf: (...a) => _rtLive.omKeyableOf(...a),
  obj,
  _r,
  handle9: (...a) => _rtLive.handle9(...a),
  bind4: (...a) => _rtLive.bind4(...a),
  render8: (...a) => _rtLive.render8(...a),
  findParentArray,
  omId: (...a) => _rtLive.omId(...a),
  omMeta: (...a) => _rtLive.omMeta(...a),
  omParseLayer: (...a) => _rtLive.omParseLayer(...a),
  omAddLayer: (...a) => _rtLive.omAddLayer(...a),
  omTransformXml: (...a) => _rtLive.omTransformXml(...a),
  omHandle21InContext: (...a) => _rtLive.omHandle21InContext(...a),
  omScheduleSave: (...a) => _rtLive.omScheduleSave(...a),
  selectLayer: l => _rtLive.apply13(l),
  deselectLayer: () => _rtLive.apply13(null),
  get isPlaying() { return _rtLive.flag2; },
  togglePlay: () => _rtLive.handle24(!_rtLive.flag2),
  play: () => _rtLive.handle24(true),
  pause: () => _rtLive.handle24(false),
  seek: (t) => _rtLive.process22(t),
  splitLayerAt: (...a) => _rtLive.splitLayerAt(...a),
  deleteLayer: (...a) => _rtLive.deleteLayer(...a),
  duplicateLayer: (...a) => _rtLive.duplicateLayer(...a),
  omAddMediaFile: (file) => _rtLive.omAddMediaFile(file),
  omAddNull: () => _rtLive.omAddNull(),
  omAddCamera: () => _rtLive.omAddCamera(),
  setCameraViewEnabled: (enabled) => {
    if (_rtLive.val2) {
      _rtLive.val2.cameraViewEnabled = !!enabled;
      _rtLive.V = true;
      if (_rtLive.val2.renderAt) _rtLive.val2.renderAt(_rtLive.H);
    }
  },
  omAddGroup: () => _rtLive.omAddGroup(),
  resolveHierarchy: (sc) => get2(sc || getVal()),
  setLayerParent: (layer, parentId) => {
    if (!layer) return;
    const snap = sceneSnapshot ? sceneSnapshot() : null;
    layer.parentId = parentId || '';
    if (getVal()) get2(getVal());
    if (snap && pushUndo) pushUndo(snap);
    _rtLive.V = true;
    if (_rtLive.val2 && _rtLive.val2.renderAt) _rtLive.val2.renderAt(_rtLive.H);
    if (typeof _rtLive.omScheduleSave === "function") _rtLive.omScheduleSave();
  },
  omCopyLayers: (layers) => _rtLive.omCopyLayers(layers),
  omPasteLayers: () => _rtLive.omPasteLayers(),
  omCopyStyle: (layer) => _rtLive.omCopyStyle(layer),
  omPasteStyle: (options) => _rtLive.omPasteStyle(options),
  omMultiSelectAll: () => _rtLive.omMultiSelectAll(),
  omTrimSide: (...a) => _rtLive.omTrimSide(...a),
  omSetLayerSpeed: (...a) => _rtLive.omSetLayerSpeed(...a),
  omRetime: (...a) => _rtLive.omRetime(...a),
  omToggleFreezeFrame: (...a) => _rtLive.omToggleFreezeFrame(...a),
  omToggleReverse: (...a) => _rtLive.omToggleReverse(...a),
  omSetSpeedCurve: (...a) => _rtLive.omSetSpeedCurve(...a),
  omMuteToggle: (...a) => _rtLive.omMuteToggle(...a),
  omOpenTextDlg: (...a) => _rtLive.omOpenTextDlg(...a),
  get bookmarks() { return _rtLive.be; },
  addBookmark: (t) => { _rtLive.be.push(t); _rtLive.get12(); _rtLive.V = true; if (getVal()) getVal().bookmarks = _rtLive.be.slice(); _rtLive.bind3(); },
  removeBookmark: (t) => { _rtLive.be = _rtLive.be.filter(b => Math.abs(b - t) > 100); _rtLive.get12(); _rtLive.V = true; if (getVal()) getVal().bookmarks = _rtLive.be.slice(); _rtLive.bind3(); },
  toggleBookmark: () => _rtLive.handle17(),
  jumpPrevKeyframeOrBookmark: (l) => _rtLive.jumpPrevKeyframeOrBookmark(l),
  jumpNextKeyframeOrBookmark: (l) => _rtLive.jumpNextKeyframeOrBookmark(l),
  omMultiGroup: (mode) => _rtLive.omMultiGroup(mode),
  omUngroup: (l) => _rtLive.omUngroup(l),
  omEnterGroup: (l) => _rtLive.omEnterGroup(l),
  omExitGroup: () => _rtLive.omExitGroup(),
  omMultiToggle: (id) => _rtLive.omMultiToggle(id),
  omMultiClear: () => _rtLive.omMultiClear(),
  omMultiIds: () => _rtLive.omMultiIds(),
  omMultiDelete: () => _rtLive.omMultiDelete(),
  omMultiAlignScreen: (mode) => _rtLive.omMultiAlignScreen(mode),
  omMultiAlignTimeline: (mode) => _rtLive.omMultiAlignTimeline(mode),
  omMultiTrimLeft: () => _rtLive.omTrimSide("l"),
  omMultiTrimRight: () => _rtLive.omTrimSide("r"),
  omMultiSplit: () => _rtLive.splitLayerAt(),
  isGroup: (l) => _rtLive.get13(l),
  get Te() { return TeRef.value; },
  stepFrame: (delta) => {
    let fps = getVal() ? getVal().fps || 30 : 30;
    _rtLive.process22(Math.max(0, Math.min(getVal() ? getVal().totalTime : 0, _rtLive.H + (delta * 1000 / fps))));
  },
  buildTimeline: () => { try { _rtLive.build13(); } catch(e){} },
  fitCanvas: () => { try { _rtLive.getPos(); } catch(e){} },
  refreshScene: () => { try { _rtLive.handle21(); } catch(e){} },
  omSerializeScene: () => { try { return _rtLive.omSerializeScene(); } catch(e){ return ''; } },
  omOpenProject: (id) => _rtLive.omOpenProject(id),
  omProjectXml: (cfg) => _rtLive.omProjectXml(cfg),
  omNewId: () => _rtLive.omNewId(),
  omSaveProject: () => _rtLive.omSaveProject(),
  openEffectPicker: (layer) => _rtLive.get14(layer, 0, 0),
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
    _rtLive.ye.set(audioName, audioUrl);
    _rtLive.ye.set(audioUrl, audioUrl);
    _rtLive.Me.push({ name: audioName, src: audioUrl });
    _rtLive.fe.set(audioId, audioName);
    const tempAudio = new Audio(audioUrl);
    const commitLayer = (durMs) => {
      const newLayer = {
        id: audioId,
        tag: "audio",
        label: audioName.replace(/\.[^/.]+$/, "") || "Audio",
        src: audioUrl,
        startTime: _rtLive.H || 0,
        endTime: (_rtLive.H || 0) + (durMs || 5000),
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
        _rtLive.V = true;
        if (getVal().totalTime < newLayer.endTime) {
          getVal().totalTime = newLayer.endTime;
        }
        try { _rtLive.render8(); } catch(e){}
        try { _rtLive.handle12({ force: true }); } catch(e){}
        if (_rtLive.bind4) _rtLive.bind4();
        if (_rtLive.apply13) _rtLive.apply13(newLayer);
        if (_rtLive.val2 && _rtLive.val2.renderAt) _rtLive.val2.renderAt(_rtLive.H);
        _rtLive.decodeAudioPeaks(newLayer, audioUrl);
        _rtLive.handle9("[AUDIO] Layer audio ditambahkan: " + audioName);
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
    for (let tr of _rtLive.ee) {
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
    _rtLive.V = true;
  },
  replaceMediaForLayer: (layer, file) => _rtLive.replaceMediaForLayer(layer, file),
  get omProjectId() { return _rtLive.omProjectId; },
  set omProjectId(v) { _rtLive.omProjectId = v; },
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
    return _rtLive.compute20();
  },
  cancelVideoExport: () => {
    _rtLive.De = true;
    const ea = document.getElementById("expCancel");
    if (ea) ea.click();
  },
  exportCurrentFrameBlob: async () => {
    if (!_rtLive.val2) return null;
    _rtLive.val2.renderAt(_rtLive.H);
    const canvas = _rtLive.re || document.getElementById("view");
    if (!canvas) return null;
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  },
  exportImageSequenceZip: async (onProg, isCanc) => {
    if (!_rtLive.val2 || !getVal()) return null;
    const total = getVal().totalTime || 0;
    const fps = _rtLive.apply20() || 30;
    const stepMs = 1000 / fps;
    const framesCount = Math.max(1, Math.round(total / stepMs));
    const entries = [];
    const origH = _rtLive.H;
    const cancelFn = isCanc || (() => _rtLive.De);
    try {
      _rtLive.val2.setMediaMode("export");
      for (let i = 0; i < framesCount; i++) {
        if (cancelFn()) break;
        const curMs = Math.min(total, i * stepMs);
        _rtLive.val2.renderAt(curMs);
        const canvas = _rtLive.re || document.getElementById("view");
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
  omEffectObjFromXml: (...a) => _rtLive.omEffectObjFromXml(...a),
  omAddFxToLayer: (...a) => _rtLive.omAddFxToLayer(...a),
  omFxWriteChannel: (...a) => _rtLive.omFxWriteChannel(...a),
  omFxParamDef: (...a) => _rtLive.omFxParamDef(...a),
  loadEffect: async (id) => {
    if (_rtLive.val2 && typeof _rtLive.val2.loadEffect === "function") return await _rtLive.val2.loadEffect(id);
    return false;
  },
  getLastExport: () => window.__AM_INTERNAL._lastExport || null
});
window.omKfInsert = (...a) => _rtLive.omKfInsert(...a);
window.omKfRemoveAt = (...a) => _rtLive.omKfRemoveAt(...a);
window.omResolveLayer = (...a) => _rtLive.omResolveLayer(...a);
window.omMultiDelete = (...a) => _rtLive.omMultiDelete(...a);
window.omMultiClear = (...a) => _rtLive.omMultiClear(...a);
Object.defineProperty(window, 'omPropsLayerId', {
  get: () => _rtLive.omPropsLayerId,
  set: v => { _rtLive.omPropsLayerId = v; },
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
  const origRenderAt = Lt.prototype.renderAt;
  Lt.prototype.renderAt = function() {
    const r = origRenderAt.apply(this, arguments);
    try { if (typeof window.omOnRender === "function") window.omOnRender(arguments[0]); } catch (e) {}
    return r;
  };
} catch (e) {}
var ed = _rtLive.handle9;
_rtLive.handle9 = function (a) {
  if (ed(a), window.AM && Array.isArray(window.AM.$e)) {
    for (let val3 of window.AM.$e) try {
      val3(a);
    } catch {}
  }
};

  registerRt({ sceneSnapshot, pushUndo, findParentArray });
  return { sceneSnapshot, pushUndo, findParentArray, applySceneSnapshot, undoScene, redoScene };
}
