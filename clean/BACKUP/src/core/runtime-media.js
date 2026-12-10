import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { collectActiveAudioLayers, evaluateLayerGain, loadExpConfig } from './geometry.js';

export function initRuntimeMedia() {
var Yn = class {
  constructor() {
    this.refs = [], this.byName = new Map(), this.alias = new Map();
  }
  ["add"](a) {
    let secondaryNotifyFn = a && (a.url || a.src),
      secondaryCancelFn = a && (a.name || String(secondaryNotifyFn || '').split('/').pop());
    if (!secondaryNotifyFn || !secondaryCancelFn) return false;
    let secondaryOffsetVec = this.byName.get(secondaryCancelFn);
    if (secondaryOffsetVec) return secondaryOffsetVec.url = secondaryNotifyFn, false;
    let primaryEntryList = sharedRuntimeState.activeSiblingEl(a.mime, secondaryCancelFn),
      secondaryLabelEl = {
        name: secondaryCancelFn,
        url: secondaryNotifyFn,
        mime: String(a && a.mime || ''),
        kind: primaryEntryList,
        isVideo: primaryEntryList === "video",
        isAudio: primaryEntryList === "audio"
      };
    this.refs.push(secondaryLabelEl), this.byName.set(secondaryCancelFn, secondaryLabelEl);
    for (let secondaryCharOffset of sharedRuntimeState.pendingTrackItem(secondaryCancelFn)) this.alias.has(secondaryCharOffset) || this.alias.set(secondaryCharOffset, secondaryCancelFn);
    return true;
  }
  ["list"]() {
    return this.refs;
  }
  ["has"](a) {
    return this.byName.has(String(a ?? ''));
  }
  ["byFileName"](a) {
    return this.byName.get(String(a ?? '')) || null;
  }
  ["find"](a) {
    let trim = String(a ?? '').trim();
    if (!trim) return null;
    let secondaryOffsetVec = this.byName.get(trim);
    if (secondaryOffsetVec) return secondaryOffsetVec;
    for (let secondaryNotifyFn of sharedRuntimeState.pendingTrackItem(trim)) {
      let secondaryCodecInfo = this.alias.get(secondaryNotifyFn);
      if (secondaryCodecInfo) return this.byName.get(secondaryCodecInfo) || null;
    }
    return null;
  }
  ["candidates"](a, b) {
    let secondaryNotifyFn = b || new Set();
    return this.refs.filter(secondaryCanvasCtx => secondaryCanvasCtx.kind === a && !secondaryNotifyFn.has(secondaryCanvasCtx.name));
  }
  ["clear"]() {
    this.refs = [], this.byName.clear(), this.alias.clear();
  }
};
function notifyFn(a, b, c) {
  let find = a.find(b);
  if (find) return find;
  for (let secondaryNotifyFn of sharedRuntimeState.arr(c, b)) {
    let find2 = a.find(secondaryNotifyFn);
    if (find2) return find2;
  }
  return null;
}
function secondaryMediaAsset(a, b, c = {}) {
  if (!b) return '';
  let secondaryNotifyFn = c.mediaEntries || [],
    secondaryCancelFn = c.used || new Set(),
    secondaryCharOffset = notifyFn(a, b.uri, secondaryNotifyFn) || notifyFn(a, b.filename, secondaryNotifyFn);
  if (secondaryCharOffset) return secondaryCharOffset.name;
  let primaryEntryList = sharedRuntimeState.activeSiblingEl(b.type, b.filename || b.uri);
  if (!primaryEntryList || primaryEntryList === "audio") return '';
  let candidates = a.candidates(primaryEntryList, secondaryCancelFn);
  return candidates.length === 1 ? candidates[0].name : '';
}
var le = loadExpConfig(),
  Tn = document.documentElement.classList.contains("simple"),
  ya = "../preset/Beraksi.xml",
  vt = "../preset/Beraksi.mp3",
  Sn = "../preset/",
  co = vt,
  kt = vt,
  sa = vt.split('/').pop(),
  Me = [{
    name: "Beraksi.mp3",
    src: vt
  }],
  ye = new Map([["Beraksi.mp3", vt]]),
  fe = new Map(),
  oa = document.getElementById("log"),
  wi = document.getElementById("stage"),
  Ba = document.getElementById("subtitle"),
  Rt = document.getElementById("status"),
  Sc = document.getElementById("audioState"),
  Ac = document.getElementById("timeLabel"),
  Ee = document.getElementById("seek"),
  di = document.getElementById("play"),
  ai = document.getElementById("loopBtn"),
  gt = document.getElementById("scale"),
  Cc = document.getElementById("scaleLabel"),
  ra = document.getElementById("mediaRows"),
  ka = document.getElementById("quality"),
  Mi = document.getElementById("resLabel"),
  re = document.getElementById("view"),
  Re = document.getElementById("debugCanvas"),
  si = document.getElementById("sizeScale"),
  Gt = document.getElementById("fpsTarget"),
  Ti = document.getElementById("fpsCustom"),
  $c = document.getElementById("fpsCustomRow"),
  fn = document.getElementById("syncState"),
  jt = document.getElementById("rate"),
  Lc = document.getElementById("rateLabel"),
  Fc = document.getElementById("rateAuto"),
  tt = document.getElementById("pitchKeep"),
  lo = document.getElementById("offset"),
  Rc = document.getElementById("offsetLabel"),
  Po = document.getElementById("expRes"),
  uo = document.getElementById("expCodec"),
  Dt = document.getElementById("expFps"),
  Io = document.getElementById("expFpsCustom"),
  Pc = document.getElementById("expFpsCustomRow"),
  Si = document.getElementById("expBitrate"),
  Ze = document.getElementById("expStart"),
  Ea = document.getElementById("expCancel"),
  runtimeRef = document.getElementById("expBar"),
  Nt = document.getElementById("expStats"),
  mn = document.getElementById("expResult"),
  Ic = document.getElementById("autoQuality"),
  Ot = document.getElementById("fxToggle"),
  Bc = document.getElementById("perfLabel"),
  Bo = document.getElementById("impXml"),
  Nc = document.getElementById("impPhoto"),
  Ut = document.getElementById("impPick"),
  No = document.getElementById("impPickRow"),
  _c = document.getElementById("impReset"),
  Dc = document.getElementById("impState"),
  _o = document.getElementById("urlTiktok"),
  va = document.getElementById("urlTiktokGo"),
  Zn = document.getElementById("urlTiktokState"),
  xa = document.getElementById("urlShare"),
  wa = document.getElementById("urlShareGo"),
  Jn = document.getElementById("urlShareState"),
  nt = document.getElementById("urlSharePick"),
  fo = document.getElementById("urlSharePickRow"),
  Do = document.getElementById("urlDrive"),
  Ma = document.getElementById("urlDriveGo"),
  ei = document.getElementById("urlDriveState"),
  Na = document.getElementById("urlDriveAudio"),
  Ta = document.getElementById("urlDriveAudioGo"),
  ti = document.getElementById("urlDriveAudioState"),
  ni = document.getElementById("photoGallery"),
  Oc = document.getElementById("loopLabel"),
  Pt = (a, b = '') => "<svg class=\"i " + b + "\" aria-hidden=\"true\"><use href=\"#i-" + a + "\"/></svg>",
  ut = {
    play: Pt("play", 'sm'),
    pause: Pt("pause", 'sm'),
    upload: Pt("upload", 'sm'),
    eye: Pt("eye"),
    eyeOff: Pt("eyeoff")
  },
  Oo = [...document.querySelectorAll(".tab-btn")],
  Uc = ["proyek", "media", "audio", "layer", "ekspor"],
  Sa = Object.fromEntries(Uc.map(a => [a, document.getElementById("pane-" + a)])),
  Aa = document.getElementById("panes"),
  mo = document.getElementById("timelineDock"),
  ui = window.matchMedia("(min-width: 900px) and (min-height: 620px)"),
  Ca = "proyek";
function secondaryInputList(a) {
  let secondaryNotifyFn = Number(a.min) || 0,
    secondaryCancelFn = Number(a.max) || 100,
    secondaryCharOffset = (Number(a.value) - secondaryNotifyFn) / (secondaryCancelFn - secondaryNotifyFn || 1) * 100;
  a.style.setProperty("--pct", Math.max(0, Math.min(100, secondaryCharOffset)) + '%');
}
function _a(a) {
  Sa[a] || (a = "proyek"), a === "layer" && ui.matches && (a = "proyek"), Ca = a;
  for (let [secondaryNotifyFn, secondaryCancelFn] of Object.entries(Sa)) secondaryNotifyFn === "layer" && ui.matches || secondaryCancelFn.classList.toggle("active", secondaryNotifyFn === a);
  for (let secondaryNotifyFn of Oo) {
    let secondaryCancelFn = secondaryNotifyFn.dataset.tab === a;
    secondaryNotifyFn.classList.toggle("active", secondaryCancelFn), secondaryNotifyFn.setAttribute("aria-selected", secondaryCancelFn ? "true" : "false");
  }
  Aa.scrollTop = 0, a === "layer" && requestAnimationFrame(() => sharedRuntimeState.pendingParamEntry());
}
for (let secondaryNotifyFn of Oo) secondaryNotifyFn.addEventListener("click", () => _a(secondaryNotifyFn.dataset.tab));
function boundsBox() {
  let secondaryNotifyFn = Sa.layer;
  ui.matches ? (secondaryNotifyFn.parentElement !== mo && mo.appendChild(secondaryNotifyFn), secondaryNotifyFn.classList.add("active"), Ca === "layer" && _a("proyek")) : (secondaryNotifyFn.parentElement !== Aa && Aa.appendChild(secondaryNotifyFn), secondaryNotifyFn.classList.toggle("active", Ca === "layer")), getPos(), requestAnimationFrame(() => {
    val && sharedRuntimeState.pendingParamEntry();
  });
}
var gn = [];
function primaryCanvasCtx(a) {
  gn.push(a), gn.length > 400 && gn.shift(), oa.textContent = gn.join('\x0a'), oa.scrollTop = oa.scrollHeight;
}
document.getElementById("copyLogBtn")?.["addEventListener"]("click", async a => {
  let secondaryNotifyFn = a.currentTarget,
    join3 = gn.join('\x0a'),
    siblingEl = false;
  try {
    await navigator.clipboard.writeText(join3), siblingEl = true;
  } catch {}
  if (!siblingEl) {
    let textareaEl = document.createElement("textarea");
    textareaEl.value = join3, textareaEl.style.position = "fixed", textareaEl.style.opacity = '0', document.body.appendChild(textareaEl), textareaEl.select();
    try {
      siblingEl = document.execCommand("copy");
    } catch {
      siblingEl = false;
    }
    textareaEl.remove();
  }
  let secondaryCancelFn = secondaryNotifyFn.textContent;
  secondaryNotifyFn.textContent = siblingEl ? "Tersalin ✓" : "Gagal salin", setTimeout(() => {
    secondaryNotifyFn.textContent = secondaryCancelFn;
  }, 1500);
});
var ho = document.getElementById("stageBusy"),
  fi = document.getElementById("busyLabel"),
  yn = document.getElementById("busyDetail"),
  $a = document.getElementById("busyDismiss"),
  ct = new Map(),
  ge = false,
  Oe = '',
  Ht = false,
  Ai = false,
  oi = 0;
function pendingColumnEl() {
  let primaryEndMs = [...ct.values()];
  ge = primaryEndMs.length > 0;
  let secondaryNotifyFn = ge || !!Oe;
  if (ho.hidden = !secondaryNotifyFn, ho.classList.toggle("error", !!Oe), Oe) fi.textContent = "Gagal", yn.textContent = Oe;else {
    if (primaryEndMs.length) {
      let secondaryCancelFn = primaryEndMs[primaryEndMs.length - 1];
      fi.textContent = secondaryCancelFn.label;
      let primaryCommitFn = primaryEndMs.slice(0, -1).map(a => '• ' + a.label + (a.detail ? ': ' + a.detail : ''));
      yn.textContent = [secondaryCancelFn.detail, ...primaryCommitFn].filter(Boolean).join('\x0a');
    } else yn.textContent = '';
  }
  $a.hidden = !(Oe || ct.has("video")), $a.textContent = Oe ? "Tutup pesan" : "Putar tanpa menunggu", di.disabled = ge, di.title = ge ? "Tunggu loading selesai" : '', Ze.disabled = ge || se, Ee.disabled = ge, ge && activeFrameTime && (Ht = true, sharedRuntimeState.activeColorRgba(false), primaryCanvasCtx("[LOAD] Putar dihentikan karena masih ada proses loading.")), !ge && !Oe && Ht && val && (Ht = false, sharedRuntimeState.activeColorRgba(true));
}
function tokenList(a, b) {
  ct.set(a, {
    label: b,
    detail: ''
  }), pendingColumnEl();
}
function primaryZoomRatio(a, b, c = '') {
  let secondaryOffsetVec = ct.get(a);
  secondaryOffsetVec && (secondaryOffsetVec.label = b, secondaryOffsetVec.detail = c, ct.delete(a), ct.set(a, secondaryOffsetVec), pendingColumnEl());
}
function charOffset(a) {
  ct.delete(a) && pendingColumnEl();
}
function secondaryScrollOffset(a) {
  Oe = String(a || "kesalahan tidak diketahui"), activeFrameTime && sharedRuntimeState.activeColorRgba(false), pendingColumnEl();
}
$a.addEventListener("click", () => {
  if (Oe) {
    Oe = '', pendingColumnEl();
    return;
  }
  Ai = true;
  for (let secondaryNotifyFn of sharedRuntimeState.activeOptionList()) secondaryNotifyFn.readyState < 2 && sharedRuntimeState.activeIndexMap.add(secondaryNotifyFn);
  Ht = true, charOffset("video");
});
var Cn = () => new Promise(a => requestAnimationFrame(() => setTimeout(a, 0)));
async function secondaryEntryList(a, b, c) {
  tokenList(a, b);
  try {
    return await Cn(), await c();
  } finally {
    charOffset(a);
  }
}
function matrixBuf() {
  let secondaryNotifyFn = val && val.audio && val.audio[0];
  return secondaryNotifyFn && secondaryNotifyFn.inTime || 0;
}
function primaryAudioBuf() {
  let secondaryNotifyFn = val && val.audio && val.audio[0];
  return secondaryNotifyFn && secondaryNotifyFn.endTime > secondaryNotifyFn.startTime ? secondaryNotifyFn.endTime - secondaryNotifyFn.startTime : val ? val.totalTime : 0;
}
function warningList(a) {
  let primaryEntryList = matrixBuf();
  return Math.max(0, primaryEntryList + (a - lt) * (Q || 1));
}
var ee = [],
  Xo = new Map();
function cacheMap(a) {
  let secondaryNotifyFn = a && Number.isFinite(a.speed) && a.speed > 0 ? a.speed : 1;
  return Math.max(0.0625, Math.min(4, secondaryNotifyFn * (Q || 1)));
}
function primaryDialogEl() {
  if (!val) return null;
  let primaryEntryList = collectActiveAudioLayers(val, H);
  return primaryEntryList.length ? primaryEntryList[0] : null;
}
function deltaMs(a) {
  let primaryEntryList = primaryDialogEl();
  return primaryEntryList ? Math.max(0, matrixBuf() + (a - primaryEntryList.startTime - lt) * cacheMap(primaryEntryList)) : warningList(a);
}
function secondaryShapeDef() {
  for (let secondaryNotifyFn of ee) {
    try {
      secondaryNotifyFn.el.pause();
    } catch {}
    try {
      secondaryNotifyFn.el.removeAttribute("src"), secondaryNotifyFn.el.load();
    } catch {}
  }
  ee.length = 0, Xo.clear();
}
function secondaryTokenList() {
  if (!Me.length) return null;
  let primaryIndexMap = a => String(a.name || '').replace(/\.[^.]+$/, '').toLowerCase(),
    toLowerCase = String(val && val.filename || '').replace(/\.[^./\\]+$/, '').toLowerCase(),
    toLowerCase2 = String(val && val.title || '').toLowerCase();
  if (toLowerCase) {
    let find = Me.find(a => primaryIndexMap(a) === toLowerCase);
    if (find) return find;
    let find2 = Me.find(a => primaryIndexMap(a).length >= 3 && toLowerCase2.includes(primaryIndexMap(a)));
    if (find2) return find2;
  }
  return Me.find(a => {
    let primaryEntryList = primaryIndexMap(a);
    return primaryEntryList.length >= 3 && toLowerCase2.includes(primaryEntryList);
  }) || null;
}
function secondaryStageEl(a) {
  let secondaryOffsetVec = fe.get(a.id),
    secondaryNotifyFn = (secondaryOffsetVec ? ye.get(secondaryOffsetVec) : '') || sharedRuntimeState.activeBadgeEl(a.src);
  if (!secondaryNotifyFn) {
    let primaryEntryList = secondaryTokenList();
    primaryEntryList && (secondaryNotifyFn = primaryEntryList.src, primaryCanvasCtx("[AUDIO] Sumber \"" + (a.src || "(kosong)") + "\" tidak ada di package; layer \"" + (a.label || a.id) + "\" memakai \"" + primaryEntryList.name + '\x22.'));
  }
  let secondaryCancelFn = secondaryOffsetVec || sharedRuntimeState.pendingFontEntry(secondaryNotifyFn, a.src);
  return {
    url: secondaryNotifyFn,
    name: secondaryCancelFn
  };
}
function primaryTrackItem(a) {
  let secondaryOffsetVec = Y.get(a),
    primaryEntryList = pendingFooterEl(secondaryOffsetVec || a);
  if (primaryEntryList) return {
    url: primaryEntryList.src || primaryEntryList.url,
    name: primaryEntryList.name || secondaryOffsetVec || a
  };
  let primaryColumnEl = String(a || '');
  return primaryColumnEl ? /^[a-z][a-z0-9+.-]*:/i.test(primaryColumnEl) ? {
    url: '',
    name: primaryColumnEl
  } : {
    url: Sn + encodeURIComponent(primaryColumnEl),
    name: primaryColumnEl
  } : {
    url: '',
    name: ''
  };
}
function secondaryLayerItem(a, b, c) {
  if (!a || !a.layers) return c;
  for (let secondaryNotifyFn of a.layers) {
    if (secondaryNotifyFn.scene) {
      secondaryLayerItem(secondaryNotifyFn.scene, b + (secondaryNotifyFn.startTime || 0), c);
      continue;
    }
    if (secondaryNotifyFn.tag === "audio" || secondaryNotifyFn.fillType !== "media") continue;
    let secondaryCancelFn = secondaryNotifyFn.fillVideo || secondaryNotifyFn.fillImage;
    secondaryCancelFn && c.push({
      layer: secondaryNotifyFn,
      offsetMs: b,
      key: secondaryCancelFn
    });
  }
  return c;
}
function secondaryFrameTime(a, b, c) {
  if (!a || !a.layers) return c;
  for (let secondaryNotifyFn of a.layers) {
    if (secondaryNotifyFn.tag === "embedScene" && secondaryNotifyFn.scene) {
      secondaryFrameTime(secondaryNotifyFn.scene, b + (secondaryNotifyFn.startTime || 0), c);
      continue;
    }
    secondaryNotifyFn.tag === "audio" && c.push({
      layer: secondaryNotifyFn,
      offsetMs: b
    });
  }
  return c;
}
function primaryMuteState() {
  if (secondaryShapeDef(), !val) return 0;
  let primaryEntryList = secondaryFrameTime(val, 0, []);
  for (let n = 0; n < primaryEntryList.length; n++) {
    let {
        layer: secondaryNotifyFn,
        offsetMs: secondaryCancelFn
      } = primaryEntryList[n],
      {
        url: primaryColumnEl,
        name: primaryOutputList
      } = secondaryStageEl(secondaryNotifyFn),
      secondaryCharOffset = secondaryNotifyFn.id || "audio-" + n;
    if (!primaryColumnEl) {
      primaryCanvasCtx("[AUDIO] Layer \"" + (secondaryNotifyFn.label || secondaryCharOffset) + "\" tidak punya sumber yang bisa diputar.");
      continue;
    }
    let audio = new Audio(primaryColumnEl);
    audio.preload = "auto", audio.loop = false;
    let gainNode = null;
    try {
      if (!window.__MC_AUDIO_CTX) {
        const ACtx = window.AudioContext || window.webkitAudioContext;
        if (ACtx) window.__MC_AUDIO_CTX = new ACtx();
      }
      const actx = window.__MC_AUDIO_CTX;
      if (actx) {
        if (/^https?:\/\//i.test(primaryColumnEl)) {
          audio.crossOrigin = "anonymous";
        }
        const srcNode = actx.createMediaElementSource(audio);
        gainNode = actx.createGain();
        srcNode.connect(gainNode);
        gainNode.connect(actx.destination);
      }
    } catch(e) {}
    let secondaryLabelEl = {
      id: secondaryCharOffset,
      layer: secondaryNotifyFn,
      offsetMs: secondaryCancelFn,
      el: audio,
      gainNode: gainNode,
      src: primaryColumnEl,
      label: primaryOutputList || secondaryNotifyFn.src,
      broken: false,
      ready: false,
      durationMs: 0
    };
    audio.addEventListener("error", () => {
      secondaryLabelEl.broken = true, primaryCanvasCtx("[AUDIO] Gagal memuat \"" + secondaryLabelEl.label + '\"' + (audio.error ? " kode " + audio.error.code : '') + "; layer ini senyap.");
    }), audio.addEventListener("loadedmetadata", () => {
      secondaryLabelEl.durationMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 0, secondaryLabelEl.ready = true;
    }), audio.load(), ee.push(secondaryLabelEl), Xo.set(secondaryCharOffset, secondaryLabelEl);
  }
  window.__MC_AUDIO_BUS = ee;
  return Go = ee.length > 0, primaryCanvasCtx("[AUDIO] " + ee.length + " layer audio scene (" + primaryEntryList.length + " ditemukan, timeline project independen)."), ee.length;
}
function rateVal(a) {
  return !!(!a || a.hidden === true || a.hidden === "true" || a.re || secondarySpanMs && secondarySpanMs.hiddenLayers && secondarySpanMs.hiddenLayers.has(a.id));
}
function secondarySliderEl(a) {
  return {
    start: a.offsetMs + (a.layer.startTime || 0),
    end: a.offsetMs + (a.layer.endTime || 0)
  };
}
function secondaryFieldList(a, b) {
  let {
      start: primaryEntryList
    } = secondarySliderEl(a),
    primaryColumnEl = cacheMap(a.layer);
  return (a.layer.inTime || 0) + (b - lt - primaryEntryList) * primaryColumnEl;
}
function paramEntry(a, b, c) {
  let secondaryNotifyFn = a.el;
  if (a.broken) return;
  let primaryEntryList = rateVal(a.layer);
  if (secondaryNotifyFn.muted !== primaryEntryList && (secondaryNotifyFn.muted = primaryEntryList), primaryEntryList) {
    secondaryNotifyFn.paused || secondaryNotifyFn.pause(), secondaryNotifyFn.volume !== 0 && (secondaryNotifyFn.volume = 0), a.D = false;
    return;
  }
  let {
    start: primaryColumnEl,
    end: primaryOutputList
  } = secondarySliderEl(a);
  if (!(b >= primaryColumnEl && b < primaryOutputList)) {
    secondaryNotifyFn.paused || secondaryNotifyFn.pause(), a.D = false;
    return;
  }
  let primaryFooterEl = cacheMap(a.layer);
  Math.abs(secondaryNotifyFn.playbackRate - primaryFooterEl) > 0.0001 && (secondaryNotifyFn.playbackRate = primaryFooterEl), secondaryNotifyFn.preservesPitch !== void 0 && (secondaryNotifyFn.preservesPitch = tt ? tt.checked : true), "mozPreservesPitch" in secondaryNotifyFn && (secondaryNotifyFn.mozPreservesPitch = secondaryNotifyFn.preservesPitch), "webkitPreservesPitch" in secondaryNotifyFn && (secondaryNotifyFn.webkitPreservesPitch = secondaryNotifyFn.preservesPitch);
  let primaryToolbarEl = secondaryFieldList(a, b),
    secondaryCancelFn = a.durationMs || (Number.isFinite(secondaryNotifyFn.duration) ? secondaryNotifyFn.duration * 1000 : 0);
  if (primaryToolbarEl < 0 || secondaryCancelFn > 0 && primaryToolbarEl >= secondaryCancelFn) {
    secondaryNotifyFn.volume !== 0 && (secondaryNotifyFn.volume = 0), secondaryNotifyFn.paused || secondaryNotifyFn.pause(), a.D = false;
    return;
  }
  let formatFn = Math.max(0, evaluateLayerGain(a.layer, b - a.offsetMs));
  if (a.gainNode) {
    try {
      if (window.__MC_AUDIO_CTX && window.__MC_AUDIO_CTX.state === "suspended" && activeFrameTime) {
        window.__MC_AUDIO_CTX.resume();
      }
      a.gainNode.gain.value = formatFn;
      secondaryNotifyFn.volume = 1;
    } catch(e) {
      secondaryNotifyFn.volume = Math.max(0, Math.min(1, formatFn));
    }
  } else {
    let volClamp = Math.max(0, Math.min(1, formatFn));
    Math.abs(secondaryNotifyFn.volume - volClamp) > 0.001 && (secondaryNotifyFn.volume = volClamp);
  }
  let secondaryCharOffset = primaryToolbarEl / 1000;
  if (activeFrameTime) {
    if (secondaryNotifyFn.paused && !a.D) {
      a.D = true;
      try {
        secondaryNotifyFn.currentTime = secondaryCharOffset;
      } catch {}
      secondaryNotifyFn.play().then(() => {
        a.D = false;
      }).catch(() => {
        a.D = false;
      });
    } else {
      if ((c || Math.abs(secondaryNotifyFn.currentTime - secondaryCharOffset) > 0.12) && !a.D) try {
        secondaryNotifyFn.currentTime = secondaryCharOffset;
      } catch {}
    }
  } else {
    if (a.D = false, c || Math.abs(secondaryNotifyFn.currentTime - secondaryCharOffset) * 1000 > 10) try {
      secondaryNotifyFn.currentTime = secondaryCharOffset;
    } catch {}
  }
}
function primaryKeyframeRec({
  force: a = false
} = {}) {
  if (!val) return;
  for (let secondaryNotifyFn of ee) paramEntry(secondaryNotifyFn, H, a);
  if (sharedRuntimeState.activeCanvasCtx(H, a), ee.length || !D || qe) return;
  if (!Go) {
    D.volume = 1;
    return;
  }
  let primaryEntryList = primaryDialogEl();
  if (primaryEntryList) {
    let primaryColumnEl = evaluateLayerGain(primaryEntryList, H);
    Math.abs(D.volume - primaryColumnEl) > 0.001 && (D.volume = primaryColumnEl);
    let primaryOutputList = cacheMap(primaryEntryList);
    Math.abs(D.playbackRate - primaryOutputList) > 0.0001 && (D.playbackRate = primaryOutputList), activeFrameTime && D.paused && !qe && D.readyState >= 2 && (pendingHeaderEl(), D.play().catch(() => {}));
  } else activeFrameTime && !D.paused && D.pause();
}
function pendingHeaderEl() {
  if (ee.length) {
    primaryKeyframeRec({
      force: true
    });
    return;
  }
  !D || qe || (D.currentTime = deltaMs(H) / 1000);
}
function columnEl(a, b) {
  Q = Math.min(1.5, Math.max(0.5, a)), jt.value = String(Q), secondaryInputList(jt), Lc.textContent = Q.toFixed(3) + 'x', D && (D.playbackRate = Q, D.preservesPitch = tt.checked, "mozPreservesPitch" in D && (D.mozPreservesPitch = tt.checked), "webkitPreservesPitch" in D && (D.webkitPreservesPitch = tt.checked)), pendingHeaderEl(), sharedRuntimeState.updatePlayheadCursor(H), V = true, primaryLoopState(), b || primaryCanvasCtx("[SYNC] Kecepatan audio " + Q.toFixed(3) + "x (pitch " + (tt.checked ? "dipertahankan" : "ikut turun") + ')');
}
function primaryLoopState() {
  if (!val) return;
  let secondaryNotifyFn = val.totalTime;
  if (ee.length) {
    let join3 = ee.map(a => (a.durationMs / 1000).toFixed(2) + 's').join(', ');
    fn.textContent = "sync: project " + (secondaryNotifyFn / 1000).toFixed(2) + "s, " + ee.length + " layer audio (" + (join3 || "memuat") + ')', fn.style.color = "#8fd8a0";
    return;
  }
  let secondaryCancelFn = D && Number.isFinite(D.duration) ? D.duration * 1000 : 0,
    secondaryCharOffset = secondaryCancelFn ? secondaryCancelFn / secondaryNotifyFn : 0;
  if (!secondaryCancelFn) {
    fn.textContent = "sync: project " + (secondaryNotifyFn / 1000).toFixed(2) + "s, durasi file belum terbaca";
    return;
  }
  let secondaryCleanupFn = secondaryCancelFn / Q,
    secondarySlotIndex = Math.abs(secondaryCleanupFn - secondaryNotifyFn) < 100;
  fn.textContent = secondarySlotIndex ? "sync: COCOK - file " + (secondaryCancelFn / 1000).toFixed(2) + "s @" + Q.toFixed(3) + "x = project " + (secondaryNotifyFn / 1000).toFixed(2) + 's' : "sync: BEDA - file " + (secondaryCancelFn / 1000).toFixed(2) + "s vs project " + (secondaryNotifyFn / 1000).toFixed(2) + "s, butuh " + secondaryCharOffset.toFixed(3) + 'x', fn.style.color = secondarySlotIndex ? "#8fd8a0" : "#e8b96a";
}
function widthPx() {
  if (Gt.value !== "custom") return Number(Gt.value) || 30;
  let number = Number(Ti.value);
  return !Number.isFinite(number) || number <= 0 ? 30 : Math.min(120, Math.max(1, number));
}
var val = null,
  secondarySpanMs = null,
  D = null,
  po = 0,
  bt = false,
  Go = false,
  jo = [],
  xt = [],
  H = 0,
  ca = 0,
  go = null,
  Ge = 30,
  V = true,
  bo = 0,
  it = 0,
  yo = 0,
  It = [],
  activeFrameTime = false,
  et = true,
  qe = false,
  Rn = false,
  ko = 0,
  la = "fps - | frame -",
  Eo = 0,
  se = false,
  De = false,
  Ve = null,
  ae = "idle",
  pt = '',
  Q = 1,
  lt = 0,
  qt = null,
  ke = [],
  Y = new Map(),
  at = new Map(),
  ce = [],
  Et = new Map(),
  Pe = new Yn(),
  hi = [],
  Je = [],
  Ha = [],
  Xt = [],
  pi = '',
  sceneFilename = ya.split('/').pop(),
  Bt = -1,
  zt = null;
function secondaryPathCmds(a) {
  ce = a, secondaryOptionList();
}
function secondaryOptionList() {
  Et.clear();
  for (let secondaryNotifyFn of ce) Et.set(secondaryNotifyFn.name, secondaryNotifyFn);
  for (let secondaryNotifyFn of Pe.list()) Et.set(secondaryNotifyFn.name, secondaryNotifyFn);
  let primaryCommitFn = Pe.list().filter(a => a.kind).map(a => a.name);
  ke = [...new Set([...ce.map(a => a.name), ...primaryCommitFn])];
}
function effectSpec(a) {
  if (!Array.isArray(a) || !a.length) return 0;
  let n = 0;
  for (let secondaryNotifyFn of a) {
    let secondaryCancelFn = secondaryNotifyFn || {};
    Pe.add(secondaryCancelFn) && n++;
    let secondaryCharOffset = secondaryCancelFn.name || String(secondaryCancelFn.url || '').split('/').pop(),
      secondaryCleanupFn = secondaryCharOffset ? Pe.byFileName(secondaryCharOffset) : null;
    secondaryCleanupFn && (secondaryCleanupFn.isVideo || secondaryCleanupFn.isAudio) && !ye.has(secondaryCleanupFn.name) && (Me.push({
      name: secondaryCleanupFn.name,
      src: secondaryCleanupFn.url
    }), ye.set(secondaryCleanupFn.name, secondaryCleanupFn.url));
  }
  return n && secondaryOptionList(), primaryCanvasCtx("[API] " + n + " media package didaftarkan (" + Pe.list().length + " total)."), n;
}
function primaryFrameData() {
  for (let secondaryNotifyFn of Pe.list()) {
    ye.delete(secondaryNotifyFn.name);
    let findIndex = Me.findIndex(a => a.name === secondaryNotifyFn.name);
    findIndex >= 0 && Me.splice(findIndex, 1);
  }
  Pe.clear(), secondaryOptionList();
}
function pendingFooterEl(a) {
  return a ? Et.get(a) || notifyFn(Pe, a, hi) : null;
}
function headerEl() {
  hi = [];
  let primaryIndexMap = a => {
    for (let secondaryNotifyFn of a.media || []) hi.push(secondaryNotifyFn);
    for (let secondaryNotifyFn of a.layers || []) secondaryNotifyFn.scene && primaryIndexMap(secondaryNotifyFn.scene);
  };
  val && primaryIndexMap(val);
}
function primaryPlayState(a) {
  let primaryEntryList = pendingFooterEl(a),
    secondaryNotifyFn = primaryEntryList ? primaryEntryList.src || primaryEntryList.url : Sn + encodeURIComponent(a);
  if (at.has(secondaryNotifyFn)) return at.get(secondaryNotifyFn);
  if (/\.(mp4|webm|ogv|mov|m4v)$/i.test(a) || primaryEntryList && primaryEntryList.isVideo) {
    let videoEl = document.createElement("video");
    return videoEl.src = secondaryNotifyFn, videoEl.muted = true, videoEl.loop = true, videoEl.playsInline = true, videoEl.preload = "auto", at.set(secondaryNotifyFn, videoEl), sharedRuntimeState.pendingTargetRect(), videoEl;
  }
  let image = new Image();
  return image.src = secondaryNotifyFn, at.set(secondaryNotifyFn, image), image;
}
function heightPx(a) {
  let primaryEntryList = primaryPlayState(a);
  return primaryEntryList.tagName === "VIDEO" ? primaryEntryList.readyState >= 1 ? Promise.resolve(primaryEntryList) : new Promise(secondaryCanvasCtx => {
    primaryEntryList.addEventListener("loadedmetadata", () => secondaryCanvasCtx(primaryEntryList), {
      once: true
    }), primaryEntryList.addEventListener("error", () => secondaryCanvasCtx(primaryEntryList), {
      once: true
    });
  }) : primaryEntryList.complete && primaryEntryList.naturalWidth ? Promise.resolve(primaryEntryList) : new Promise(secondaryCanvasCtx => {
    primaryEntryList.addEventListener("load", () => secondaryCanvasCtx(primaryEntryList), {
      once: true
    }), primaryEntryList.addEventListener("error", () => {
      primaryCanvasCtx("[MEDIA] Gagal memuat " + a), secondaryCanvasCtx(primaryEntryList);
    }, {
      once: true
    });
  });
}
function secondaryBoundsBox() {
  let map = new Map();
  if (!val) return map;
  let primaryIndexMap = a => {
      if (!a) return '';
      let secondaryOffsetVec = Y.get(a);
      if (secondaryOffsetVec) return secondaryOffsetVec;
      let primaryEntryList = pendingFooterEl(a);
      return primaryEntryList ? primaryEntryList.name : '';
    },
    primaryStateMap = a => {
      for (let secondaryNotifyFn of a.media || []) {
        if ((secondaryNotifyFn.type || '').toLowerCase().startsWith("audio")) continue;
        let primaryEntryList = primaryIndexMap(secondaryNotifyFn.uri);
        primaryEntryList && map.set(secondaryNotifyFn.uri, primaryPlayState(primaryEntryList));
      }
      for (let secondaryNotifyFn of a.layers || []) {
        for (let secondaryCancelFn of [secondaryNotifyFn.fillVideo, secondaryNotifyFn.fillImage]) {
          if (!secondaryCancelFn || map.has(secondaryCancelFn)) continue;
          let primaryEntryList = primaryIndexMap(secondaryCancelFn);
          primaryEntryList && map.set(secondaryCancelFn, primaryPlayState(primaryEntryList));
        }
        secondaryNotifyFn.scene && primaryStateMap(secondaryNotifyFn.scene);
      }
    };
  return primaryStateMap(val), map;
}
function getPos() {
  let container = document.getElementById("mc-preview-stage") || (typeof wi !== 'undefined' ? wi : null) || document.getElementById("stage");
  if (!container || typeof re === 'undefined' || !re) return;
  let getBoundingClientRect = container.getBoundingClientRect(),
    secondaryNotifyFn = (re.width && re.height) ? (re.width / re.height) : (9 / 16),
    n = 24,
    formatFn = Math.max(100, getBoundingClientRect.width - n),
    lookupMap = Math.max(100, getBoundingClientRect.height - n),
    secondaryCancelFn = lookupMap * secondaryNotifyFn;
  secondaryCancelFn > formatFn && (secondaryCancelFn = formatFn, lookupMap = secondaryCancelFn / secondaryNotifyFn);
  re.style.width = Math.round(secondaryCancelFn) + 'px';
  re.style.height = Math.round(lookupMap) + 'px';
  let dbg = document.getElementById("debugCanvas");
  if (dbg) {
    dbg.style.width = re.style.width;
    dbg.style.height = re.style.height;
  }
  try {
    V = true;
  } catch {}
}
window.addEventListener("resize", getPos), window.addEventListener("orientationchange", () => setTimeout(getPos, 150));
var Yc = /\.(mp4|webm|ogv|mov|m4v)$/i;
function shaderProg(a, b) {
  return !!(b && b.isVideo) || Yc.test(a || '');
}
function primaryGroupNode(a, b = "thumb", {
  preview: c = true
} = {}) {
  let secondaryNotifyFn = a ? pendingFooterEl(a) : null,
    secondaryCancelFn = secondaryNotifyFn ? secondaryNotifyFn.src || secondaryNotifyFn.url : '';
  if (!secondaryCancelFn) {
    let divEl = document.createElement("div");
    return divEl.className = b + " thumb-empty", divEl.textContent = '?', divEl;
  }
  let secondaryCharOffset;
  return shaderProg(a, secondaryNotifyFn) ? (secondaryCharOffset = document.createElement("video"), secondaryCharOffset.muted = true, secondaryCharOffset.playsInline = true, secondaryCharOffset.preload = "metadata", secondaryCharOffset.src = secondaryCancelFn.includes('#') ? secondaryCancelFn : secondaryCancelFn + "#t=0.1") : (secondaryCharOffset = document.createElement("img"), secondaryCharOffset.alt = a, secondaryCharOffset.loading = "lazy", secondaryCharOffset.src = secondaryCancelFn), secondaryCharOffset.className = b, secondaryCharOffset.title = a, c && secondaryCharOffset.addEventListener("click", secondaryCanvasCtx => {
    secondaryCanvasCtx.stopPropagation(), pendingToolbarEl(a);
  }), secondaryCharOffset;
}
function pendingToolbarEl(a) {
  let primaryEntryList = pendingFooterEl(a);
  if (!primaryEntryList) return;
  let secondaryNotifyFn = primaryEntryList.src || primaryEntryList.url,
    lightboxBody = document.getElementById("lightboxBody");
  lightboxBody.innerHTML = '';
  let secondaryCancelFn;
  shaderProg(a, primaryEntryList) ? (secondaryCancelFn = document.createElement("video"), secondaryCancelFn.controls = true, secondaryCancelFn.loop = true, secondaryCancelFn.muted = true, secondaryCancelFn.playsInline = true, secondaryCancelFn.autoplay = true) : (secondaryCancelFn = document.createElement("img"), secondaryCancelFn.alt = a), secondaryCancelFn.src = secondaryNotifyFn, lightboxBody.appendChild(secondaryCancelFn), document.getElementById("lightboxTitle").textContent = a, document.getElementById("lightbox").showModal();
}
function footerEl() {
  ra.innerHTML = '';
  let slotCount = document.getElementById("slotCount"),
    primaryCommitFn = val.media.filter(a => {
      let toLowerCase = (a.type || '').toLowerCase();
      return toLowerCase.startsWith("audio") ? false : toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || !!a.uri;
    });
  if (slotCount && (slotCount.textContent = primaryCommitFn.length ? primaryCommitFn.length + " slot" : ''), Tn && sharedRuntimeState.activeByteOffset(primaryCommitFn), !primaryCommitFn.length) {
    ra.innerHTML = "<div class=\"empty\">Preset ini tidak memakai foto atau video.</div>";
    return;
  }
  primaryCommitFn.forEach((a, b) => {
    let startsWith = (a.type || '').toLowerCase().startsWith("video"),
      divEl = document.createElement("div");
    divEl.className = "slot";
    let divEl2 = document.createElement("div");
    divEl2.className = "thumb-holder";
    let primaryIndexMap = secondaryCanvasCtx => {
        divEl2.innerHTML = '', divEl2.appendChild(primaryGroupNode(secondaryCanvasCtx));
      },
      divEl3 = document.createElement("div");
    divEl3.className = "slot-body";
    let divEl4 = document.createElement("div");
    divEl4.className = "slot-title";
    let spanEl = document.createElement("span");
    spanEl.className = "badge" + (startsWith ? " video" : ''), spanEl.textContent = startsWith ? "Video" : "Gambar";
    let spanEl2 = document.createElement("span");
    spanEl2.textContent = "Slot " + (b + 1), divEl4.appendChild(spanEl), divEl4.appendChild(spanEl2);
    let divEl5 = document.createElement("div");
    divEl5.className = "slot-sub", divEl5.textContent = String(a.uri || '').split('/').pop(), divEl5.title = a.uri || '';
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn swap-btn", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-loop\"/></svg><span>Ganti media</span>";
    let secondaryNotifyFn = Y.get(a.uri) || ke[0] || '',
      primaryStateMap = async secondaryCanvasCtx => {
        secondaryNotifyFn = secondaryCanvasCtx, Y.set(a.uri, secondaryCanvasCtx), primaryIndexMap(secondaryCanvasCtx), sharedRuntimeState.populateLayerSelector(), await secondaryEntryList("media:pick", "Memuat " + secondaryCanvasCtx + '…', async () => {
          await heightPx(secondaryCanvasCtx), secondarySpanMs.setImages(secondaryBoundsBox()), V = true;
        });
      };
    Y.set(a.uri, secondaryNotifyFn), primaryIndexMap(secondaryNotifyFn), buttonEl.addEventListener("click", () => bind(secondaryNotifyFn, primaryStateMap, "Ganti media — Slot " + (b + 1))), divEl3.appendChild(divEl4), divEl3.appendChild(divEl5), divEl3.appendChild(buttonEl), divEl.appendChild(divEl2), divEl.appendChild(divEl3), ra.appendChild(divEl);
  });
}
var vo = document.getElementById("mediaPickerDlg"),
  da = document.getElementById("mediaPickerGrid"),
  Zc = document.getElementById("mediaPickerTitle");
function bind(a, b, c) {
  c && (Zc.textContent = c), da.innerHTML = '', ke.length || (da.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada foto/video. Impor dulu lewat \"Galeri media\".</div>");
  for (let secondaryNotifyFn of ke) {
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "g-item pick-btn" + (secondaryNotifyFn === a ? " g-current" : ''), buttonEl.appendChild(primaryGroupNode(secondaryNotifyFn, "g-thumb", {
      preview: false
    }));
    let divEl = document.createElement("div");
    divEl.className = "g-meta", divEl.textContent = secondaryNotifyFn, divEl.title = secondaryNotifyFn, buttonEl.appendChild(divEl), buttonEl.addEventListener("click", () => {
      vo.close(), b(secondaryNotifyFn);
    }), da.appendChild(buttonEl);
  }
  vo.showModal();
}

  defineRuntimeProperty('activePixelSpan', () => le, v => { le = v; });
  defineRuntimeProperty('isSimpleMode', () => Tn, v => { Tn = v; });
  defineRuntimeProperty('activePresetUrl', () => ya, v => { ya = v; });
  defineRuntimeProperty('defaultPresetUrl', () => vt, v => { vt = v; });
  defineRuntimeProperty('activeTileSize', () => Sn, v => { Sn = v; });
  defineRuntimeProperty('pendingCanvasCtx', () => co, v => { co = v; });
  defineRuntimeProperty('activeCursorPos', () => kt, v => { kt = v; });
  defineRuntimeProperty('activeWarningList', () => sa, v => { sa = v; });
  defineRuntimeProperty('mediaSlotListEl', () => Me, v => { Me = v; });
  defineRuntimeProperty('uploadedFileUrlMap', () => ye, v => { ye = v; });
  defineRuntimeProperty('pendingBlendSpec', () => fe, v => { fe = v; });
  defineRuntimeProperty('playButtonEl', () => wi, v => { wi = v; });
  defineRuntimeProperty('audioDecodeContext', () => Ba, v => { Ba = v; });
  defineRuntimeProperty('activeBlendSpec', () => Rt, v => { Rt = v; });
  defineRuntimeProperty('activeScrollOffset', () => Sc, v => { Sc = v; });
  defineRuntimeProperty('activeComputeFn', () => Ac, v => { Ac = v; });
  defineRuntimeProperty('videoExportActive', () => Ee, v => { Ee = v; });
  defineRuntimeProperty('playButtonLabelEl', () => di, v => { di = v; });
  defineRuntimeProperty('activeFrameCount', () => ai, v => { ai = v; });
  defineRuntimeProperty('pendingPixelSpan', () => gt, v => { gt = v; });
  defineRuntimeProperty('activeStartMs', () => Cc, v => { Cc = v; });
  defineRuntimeProperty('activeScaleVal', () => ka, v => { ka = v; });
  defineRuntimeProperty('pendingExportCfg', () => Mi, v => { Mi = v; });
  defineRuntimeProperty('stageCanvasEl', () => re, v => { re = v; });
  defineRuntimeProperty('debugCanvasEl', () => Re, v => { Re = v; });
  defineRuntimeProperty('activeErrorList', () => si, v => { si = v; });
  defineRuntimeProperty('activeColIndex', () => Gt, v => { Gt = v; });
  defineRuntimeProperty('activeZoomRatio', () => Ti, v => { Ti = v; });
  defineRuntimeProperty('activeHeaderEl', () => $c, v => { $c = v; });
  defineRuntimeProperty('audioSpeedSlider', () => jt, v => { jt = v; });
  defineRuntimeProperty('activeSampleCount', () => Fc, v => { Fc = v; });
  defineRuntimeProperty('preservePitchCheckbox', () => tt, v => { tt = v; });
  defineRuntimeProperty('activeAlphaVal', () => lo, v => { lo = v; });
  defineRuntimeProperty('activeFrameData', () => Rc, v => { Rc = v; });
  defineRuntimeProperty('exportDialogEl', () => Po, v => { Po = v; });
  defineRuntimeProperty('activeFilterFn', () => uo, v => { uo = v; });
  defineRuntimeProperty('exportProgressEl', () => Dt, v => { Dt = v; });
  defineRuntimeProperty('pendingColorRgba', () => Io, v => { Io = v; });
  defineRuntimeProperty('activeShapeDef', () => Pc, v => { Pc = v; });
  defineRuntimeProperty('exportCancelBtn', () => Si, v => { Si = v; });
  defineRuntimeProperty('activeStateMap', () => Ze, v => { Ze = v; });
  defineRuntimeProperty('exportStatusTextEl', () => Ea, v => { Ea = v; });
  defineRuntimeProperty('playbackRafId', () => runtimeRef, v => { runtimeRef = v; });
  defineRuntimeProperty('audioTrackListEl', () => Nt, v => { Nt = v; });
  defineRuntimeProperty('activeViewportBox', () => mn, v => { mn = v; });
  defineRuntimeProperty('pendingBoundsBox', () => Ic, v => { Ic = v; });
  defineRuntimeProperty('effectsEnabledToggle', () => Ot, v => { Ot = v; });
  defineRuntimeProperty('activeCancelFn', () => Bc, v => { Bc = v; });
  defineRuntimeProperty('activeResolveFn', () => Bo, v => { Bo = v; });
  defineRuntimeProperty('activeKeyframeRec', () => Nc, v => { Nc = v; });
  defineRuntimeProperty('activeLoopState', () => Ut, v => { Ut = v; });
  defineRuntimeProperty('activeSourceVec', () => No, v => { No = v; });
  defineRuntimeProperty('activeStrideBytes', () => _c, v => { _c = v; });
  defineRuntimeProperty('activeSpanMs', () => Dc, v => { Dc = v; });
  defineRuntimeProperty('tiktokLinkInputEl', () => _o, v => { _o = v; });
  defineRuntimeProperty('activeNotifyFn', () => va, v => { va = v; });
  defineRuntimeProperty('activeLookupMap', () => Zn, v => { Zn = v; });
  defineRuntimeProperty('linkInputEl', () => xa, v => { xa = v; });
  defineRuntimeProperty('activeCleanupFn', () => wa, v => { wa = v; });
  defineRuntimeProperty('pendingCursorPos', () => Jn, v => { Jn = v; });
  defineRuntimeProperty('layerInspectorEl', () => nt, v => { nt = v; });
  defineRuntimeProperty('pendingAlphaVal', () => fo, v => { fo = v; });
  defineRuntimeProperty('audioMasterGain', () => Do, v => { Do = v; });
  defineRuntimeProperty('pendingTileSize', () => Ma, v => { Ma = v; });
  defineRuntimeProperty('pendingOffsetVec', () => ei, v => { ei = v; });
  defineRuntimeProperty('driveLinkInputEl', () => Na, v => { Na = v; });
  defineRuntimeProperty('activeMuteState', () => Ta, v => { Ta = v; });
  defineRuntimeProperty('activeCacheMap', () => ti, v => { ti = v; });
  defineRuntimeProperty('activePitchFlag', () => ni, v => { ni = v; });
  defineRuntimeProperty('activeGroupNode', () => Oc, v => { Oc = v; });
  defineRuntimeProperty('activeFontEntry', () => Pt, v => { Pt = v; });
  defineRuntimeProperty('iconMarkupMap', () => ut, v => { ut = v; });
  defineRuntimeProperty('timelineContainerEl', () => ui, v => { ui = v; });
  defineRuntimeProperty('layerSelectEl', () => fi, v => { fi = v; });
  defineRuntimeProperty('sceneStatusEl', () => yn, v => { yn = v; });
  defineRuntimeProperty('sceneLayerCountEl', () => ct, v => { ct = v; });
  defineRuntimeProperty('activeEffectFilter', () => ge, v => { ge = v; });
  defineRuntimeProperty('sceneResolutionEl', () => Ht, v => { Ht = v; });
  defineRuntimeProperty('sceneTitleEl', () => Ai, v => { Ai = v; });
  defineRuntimeProperty('sceneTotalTimeEl', () => oi, v => { oi = v; });
  defineRuntimeProperty('sceneFpsEl', () => Cn, v => { Cn = v; });
  defineRuntimeProperty('missingMediaList', () => ee, v => { ee = v; });
  defineRuntimeProperty('activeScene', () => val, v => { val = v; });
  defineRuntimeProperty('renderEngine', () => secondarySpanMs, v => { secondarySpanMs = v; });
  defineRuntimeProperty('audioElement', () => D, v => { D = v; });
  defineRuntimeProperty('activeChildNode', () => po, v => { po = v; });
  defineRuntimeProperty('isInstantMode', () => bt, v => { bt = v; });
  defineRuntimeProperty('activeMediaAsset', () => jo, v => { jo = v; });
  defineRuntimeProperty('activeEndMs', () => xt, v => { xt = v; });
  defineRuntimeProperty('playheadTimeMs', () => H, v => { H = v; });
  defineRuntimeProperty('lastFrameTimestamp', () => ca, v => { ca = v; });
  defineRuntimeProperty('pendingFrameData', () => go, v => { go = v; });
  defineRuntimeProperty('stageFitSize', () => Ge, v => { Ge = v; });
  defineRuntimeProperty('isDirty', () => V, v => { V = v; });
  defineRuntimeProperty('pendingLayerItem', () => bo, v => { bo = v; });
  defineRuntimeProperty('activeCurveSpec', () => it, v => { it = v; });
  defineRuntimeProperty('activeDeltaMs', () => yo, v => { yo = v; });
  defineRuntimeProperty('pendingPathCmds', () => It, v => { It = v; });
  defineRuntimeProperty('isPlayingState', () => activeFrameTime, v => { activeFrameTime = v; });
  defineRuntimeProperty('isLoopEnabled', () => et, v => { et = v; });
  defineRuntimeProperty('playheadTimeBadgeEl', () => qe, v => { qe = v; });
  defineRuntimeProperty('activeOffsetVec', () => Rn, v => { Rn = v; });
  defineRuntimeProperty('activeBoundsBox', () => ko, v => { ko = v; });
  defineRuntimeProperty('activeCodecInfo', () => la, v => { la = v; });
  defineRuntimeProperty('renderErrorCount', () => Eo, v => { Eo = v; });
  defineRuntimeProperty('timelineTracksEl', () => se, v => { se = v; });
  defineRuntimeProperty('timelineContentWidth', () => De, v => { De = v; });
  defineRuntimeProperty('timelinePixelsPerSec', () => Ve, v => { Ve = v; });
  defineRuntimeProperty('activeAudioTracks', () => ae, v => { ae = v; });
  defineRuntimeProperty('playheadLineEl', () => pt, v => { pt = v; });
  defineRuntimeProperty('audioPlaybackRate', () => Q, v => { Q = v; });
  defineRuntimeProperty('activeExportCfg', () => lt, v => { lt = v; });
  defineRuntimeProperty('effectIndexPromise', () => qt, v => { qt = v; });
  defineRuntimeProperty('sampleImageNames', () => ke, v => { ke = v; });
  defineRuntimeProperty('mediaUriMap', () => Y, v => { Y = v; });
  defineRuntimeProperty('activeAudioBufferMap', () => at, v => { at = v; });
  defineRuntimeProperty('layerTimeOffsetMs', () => ce, v => { ce = v; });
  defineRuntimeProperty('activeRateVal', () => Et, v => { Et = v; });
  defineRuntimeProperty('activePathCmds', () => Pe, v => { Pe = v; });
  defineRuntimeProperty('activeTargetRect', () => hi, v => { hi = v; });
  defineRuntimeProperty('pendingScaleVal', () => Je, v => { Je = v; });
  defineRuntimeProperty('pendingTexHandle', () => Ha, v => { Ha = v; });
  defineRuntimeProperty('activeColumnEl', () => Xt, v => { Xt = v; });
  defineRuntimeProperty('loadedSceneXmlText', () => pi, v => { pi = v; });
  defineRuntimeProperty('loadedSceneFilename', () => sceneFilename, v => { sceneFilename = v; });
  defineRuntimeProperty('activeCommitFn', () => Bt, v => { Bt = v; });
  defineRuntimeProperty('activeByteCount', () => zt, v => { zt = v; });
  registerRuntimeExports({ pendingViewportBox: secondaryMediaAsset, syncRangeInputFill: secondaryInputList, activeHeightPx: _a, pendingSceneNode: boundsBox, appendLogMessage: primaryCanvasCtx, pendingKeyframeRec: tokenList, activeFooterEl: primaryZoomRatio, activeLayerCount: charOffset, pendingScrollOffset: secondaryScrollOffset, runBusyIndicatorTask: secondaryEntryList, pendingFrameTime: matrixBuf, activeEffectSpec: primaryAudioBuf, pendingZoomRatio: secondaryShapeDef, activeDirtyFlag: secondaryStageEl, activeShaderProg: primaryTrackItem, activeInputList: secondaryLayerItem, activeEntryList: secondaryFrameTime, activeToolbarEl: primaryMuteState, activePassCount: rateVal, activeActiveItem: secondarySliderEl, showRuntimeToast: primaryKeyframeRec, activeDialogEl: pendingHeaderEl, pendingCurveSpec: columnEl, activeDockEl: primaryLoopState, fitStageViewport: widthPx, pendingPitchFlag: secondaryPathCmds, pendingSourceVec: effectSpec, activeTexHandle: primaryFrameData, activeSliderEl: pendingFooterEl, pendingGroupNode: headerEl, activeItemIndex: heightPx, collectImageMediaMap: secondaryBoundsBox, getPos, pendingMatrixBuf: shaderProg, createMediaThumbnail: primaryGroupNode, updateGroupBreadcrumbs: footerEl, bind });
  defineRuntimeProperty('audioSyncStatusEl', () => fn, v => { fn = v; });
}
