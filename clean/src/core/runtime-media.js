import { rt as _rt, registerRt, defineRtProp } from './runtime-shared.js';
import { vs } from './easing.js';
import { ref7, max, ref12 } from './geometry.js';

export function initRuntimeMedia() {
var Yn = class {
  constructor() {
    this.refs = [], this.byName = new Map(), this.alias = new Map();
  }
  ["add"](a) {
    let val3 = a && (a.url || a.src),
      val4 = a && (a.name || String(val3 || '').split('/').pop());
    if (!val3 || !val4) return false;
    let get23 = this.byName.get(val4);
    if (get23) return get23.url = val3, false;
    let res5 = _rt.process8(a.mime, val4),
      obj23 = {
        name: val4,
        url: val3,
        mime: String(a && a.mime || ''),
        kind: res5,
        isVideo: res5 === "video",
        isAudio: res5 === "audio"
      };
    this.refs.push(obj23), this.byName.set(val4, obj23);
    for (let val5 of _rt.compute6(val4)) this.alias.has(val5) || this.alias.set(val5, val4);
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
    let get23 = this.byName.get(trim);
    if (get23) return get23;
    for (let val3 of _rt.compute6(trim)) {
      let get24 = this.alias.get(val3);
      if (get24) return this.byName.get(get24) || null;
    }
    return null;
  }
  ["candidates"](a, b) {
    let val3 = b || new Set();
    return this.refs.filter(a2 => a2.kind === a && !val3.has(a2.name));
  }
  ["clear"]() {
    this.refs = [], this.byName.clear(), this.alias.clear();
  }
};
function apply6(a, b, c) {
  let find = a.find(b);
  if (find) return find;
  for (let val3 of _rt.arr(c, b)) {
    let find2 = a.find(val3);
    if (find2) return find2;
  }
  return null;
}
function get6(a, b, c = {}) {
  if (!b) return '';
  let val3 = c.mediaEntries || [],
    val4 = c.used || new Set(),
    val5 = apply6(a, b.uri, val3) || apply6(a, b.filename, val3);
  if (val5) return val5.name;
  let res5 = _rt.process8(b.type, b.filename || b.uri);
  if (!res5 || res5 === "audio") return '';
  let candidates = a.candidates(res5, val4);
  return candidates.length === 1 ? candidates[0].name : '';
}
var le = ref12(),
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
  rt = document.getElementById("expBar"),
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
  xa = document.getElementById("urlAm"),
  wa = document.getElementById("urlAmGo"),
  Jn = document.getElementById("urlAmState"),
  nt = document.getElementById("urlAmPick"),
  fo = document.getElementById("urlAmPickRow"),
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
function update8(a) {
  let val3 = Number(a.min) || 0,
    val4 = Number(a.max) || 100,
    val5 = (Number(a.value) - val3) / (val4 - val3 || 1) * 100;
  a.style.setProperty("--pct", Math.max(0, Math.min(100, val5)) + '%');
}
function _a(a) {
  Sa[a] || (a = "proyek"), a === "layer" && ui.matches && (a = "proyek"), Ca = a;
  for (let [val3, val4] of Object.entries(Sa)) val3 === "layer" && ui.matches || val4.classList.toggle("active", val3 === a);
  for (let val3 of Oo) {
    let val4 = val3.dataset.tab === a;
    val3.classList.toggle("active", val4), val3.setAttribute("aria-selected", val4 ? "true" : "false");
  }
  Aa.scrollTop = 0, a === "layer" && requestAnimationFrame(() => _rt.build13());
}
for (let val3 of Oo) val3.addEventListener("click", () => _a(val3.dataset.tab));
function build7() {
  let val3 = Sa.layer;
  ui.matches ? (val3.parentElement !== mo && mo.appendChild(val3), val3.classList.add("active"), Ca === "layer" && _a("proyek")) : (val3.parentElement !== Aa && Aa.appendChild(val3), val3.classList.toggle("active", Ca === "layer")), getPos(), requestAnimationFrame(() => {
    val && _rt.build13();
  });
}
var gn = [];
function handle9(a) {
  gn.push(a), gn.length > 400 && gn.shift(), oa.textContent = gn.join('\x0a'), oa.scrollTop = oa.scrollHeight;
}
document.getElementById("copyLogBtn")?.["addEventListener"]("click", async a => {
  let val3 = a.currentTarget,
    join3 = gn.join('\x0a'),
    flag3 = false;
  try {
    await navigator.clipboard.writeText(join3), flag3 = true;
  } catch {}
  if (!flag3) {
    let textareaEl = document.createElement("textarea");
    textareaEl.value = join3, textareaEl.style.position = "fixed", textareaEl.style.opacity = '0', document.body.appendChild(textareaEl), textareaEl.select();
    try {
      flag3 = document.execCommand("copy");
    } catch {
      flag3 = false;
    }
    textareaEl.remove();
  }
  let val4 = val3.textContent;
  val3.textContent = flag3 ? "Tersalin ✓" : "Gagal salin", setTimeout(() => {
    val3.textContent = val4;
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
function process9() {
  let arr2 = [...ct.values()];
  ge = arr2.length > 0;
  let val3 = ge || !!Oe;
  if (ho.hidden = !val3, ho.classList.toggle("error", !!Oe), Oe) fi.textContent = "Gagal", yn.textContent = Oe;else {
    if (arr2.length) {
      let val4 = arr2[arr2.length - 1];
      fi.textContent = val4.label;
      let items3 = arr2.slice(0, -1).map(a => '• ' + a.label + (a.detail ? ': ' + a.detail : ''));
      yn.textContent = [val4.detail, ...items3].filter(Boolean).join('\x0a');
    } else yn.textContent = '';
  }
  $a.hidden = !(Oe || ct.has("video")), $a.textContent = Oe ? "Tutup pesan" : "Putar tanpa menunggu", di.disabled = ge, di.title = ge ? "Tunggu loading selesai" : '', Ze.disabled = ge || se, Ee.disabled = ge, ge && flag2 && (Ht = true, _rt.handle24(false), handle9("[LOAD] Putar dihentikan karena masih ada proses loading.")), !ge && !Oe && Ht && val && (Ht = false, _rt.handle24(true));
}
function compute7(a, b) {
  ct.set(a, {
    label: b,
    detail: ''
  }), process9();
}
function render6(a, b, c = '') {
  let get23 = ct.get(a);
  get23 && (get23.label = b, get23.detail = c, ct.delete(a), ct.set(a, get23), process9());
}
function apply7(a) {
  ct.delete(a) && process9();
}
function get7(a) {
  Oe = String(a || "kesalahan tidak diketahui"), flag2 && _rt.handle24(false), process9();
}
$a.addEventListener("click", () => {
  if (Oe) {
    Oe = '', process9();
    return;
  }
  Ai = true;
  for (let val3 of _rt.ref20()) val3.readyState < 2 && _rt.Za.add(val3);
  Ht = true, apply7("video");
});
var Cn = () => new Promise(a => requestAnimationFrame(() => setTimeout(a, 0)));
async function update9(a, b, c) {
  compute7(a, b);
  try {
    return await Cn(), await c();
  } finally {
    apply7(a);
  }
}
function build8() {
  let val3 = val && val.audio && val.audio[0];
  return val3 && val3.inTime || 0;
}
function handle10() {
  let val3 = val && val.audio && val.audio[0];
  return val3 && val3.endTime > val3.startTime ? val3.endTime - val3.startTime : val ? val.totalTime : 0;
}
function max3(a) {
  let res5 = build8();
  return Math.max(0, res5 + (a - lt) * (Q || 1));
}
var ee = [],
  Xo = new Map();
function max4(a) {
  let val3 = a && Number.isFinite(a.speed) && a.speed > 0 ? a.speed : 1;
  return Math.max(0.0625, Math.min(4, val3 * (Q || 1)));
}
function render7() {
  if (!val) return null;
  let res5 = ref7(val, H);
  return res5.length ? res5[0] : null;
}
function apply8(a) {
  let res5 = render7();
  return res5 ? Math.max(0, build8() + (a - res5.startTime - lt) * max4(res5)) : max3(a);
}
function get8() {
  for (let val3 of ee) {
    try {
      val3.el.pause();
    } catch {}
    try {
      val3.el.removeAttribute("src"), val3.el.load();
    } catch {}
  }
  ee.length = 0, Xo.clear();
}
function update10() {
  if (!Me.length) return null;
  let fn8 = a => String(a.name || '').replace(/\.[^.]+$/, '').toLowerCase(),
    toLowerCase = String(val && val.filename || '').replace(/\.[^./\\]+$/, '').toLowerCase(),
    toLowerCase2 = String(val && val.title || '').toLowerCase();
  if (toLowerCase) {
    let find = Me.find(a => fn8(a) === toLowerCase);
    if (find) return find;
    let find2 = Me.find(a => fn8(a).length >= 3 && toLowerCase2.includes(fn8(a)));
    if (find2) return find2;
  }
  return Me.find(a => {
    let res5 = fn8(a);
    return res5.length >= 3 && toLowerCase2.includes(res5);
  }) || null;
}
function obj19(a) {
  let get23 = fe.get(a.id),
    val3 = (get23 ? ye.get(get23) : '') || _rt.process21(a.src);
  if (!val3) {
    let res5 = update10();
    res5 && (val3 = res5.src, handle9("[AUDIO] Sumber \"" + (a.src || "(kosong)") + "\" tidak ada di package; layer \"" + (a.label || a.id) + "\" memakai \"" + res5.name + '\x22.'));
  }
  let val4 = get23 || _rt.compute18(val3, a.src);
  return {
    url: val3,
    name: val4
  };
}
function handle11(a) {
  let get23 = Y.get(a),
    res5 = process11(get23 || a);
  if (res5) return {
    url: res5.src || res5.url,
    name: res5.name || get23 || a
  };
  let res6 = String(a || '');
  return res6 ? /^[a-z][a-z0-9+.-]*:/i.test(res6) ? {
    url: '',
    name: res6
  } : {
    url: Sn + encodeURIComponent(res6),
    name: res6
  } : {
    url: '',
    name: ''
  };
}
function ref16(a, b, c) {
  if (!a || !a.layers) return c;
  for (let val3 of a.layers) {
    if (val3.scene) {
      ref16(val3.scene, b + (val3.startTime || 0), c);
      continue;
    }
    if (val3.tag === "audio" || val3.fillType !== "media") continue;
    let val4 = val3.fillVideo || val3.fillImage;
    val4 && c.push({
      layer: val3,
      offsetMs: b,
      key: val4
    });
  }
  return c;
}
function ref17(a, b, c) {
  if (!a || !a.layers) return c;
  for (let val3 of a.layers) {
    if (val3.tag === "embedScene" && val3.scene) {
      ref17(val3.scene, b + (val3.startTime || 0), c);
      continue;
    }
    val3.tag === "audio" && c.push({
      layer: val3,
      offsetMs: b
    });
  }
  return c;
}
function render8() {
  if (get8(), !val) return 0;
  let res5 = ref17(val, 0, []);
  for (let n = 0; n < res5.length; n++) {
    let {
        layer: val3,
        offsetMs: val4
      } = res5[n],
      {
        url: res6,
        name: res7
      } = obj19(val3),
      val5 = val3.id || "audio-" + n;
    if (!res6) {
      handle9("[AUDIO] Layer \"" + (val3.label || val5) + "\" tidak punya sumber yang bisa diputar.");
      continue;
    }
    let audio = new Audio(res6);
    audio.preload = "auto", audio.loop = false;
    let gainNode = null;
    try {
      if (!window.__AM_AUDIO_CTX) {
        const ACtx = window.AudioContext || window.webkitAudioContext;
        if (ACtx) window.__AM_AUDIO_CTX = new ACtx();
      }
      const actx = window.__AM_AUDIO_CTX;
      if (actx) {
        if (/^https?:\/\//i.test(res6)) {
          audio.crossOrigin = "anonymous";
        }
        const srcNode = actx.createMediaElementSource(audio);
        gainNode = actx.createGain();
        srcNode.connect(gainNode);
        gainNode.connect(actx.destination);
      }
    } catch(e) {}
    let obj23 = {
      id: val5,
      layer: val3,
      offsetMs: val4,
      el: audio,
      gainNode: gainNode,
      src: res6,
      label: res7 || val3.src,
      broken: false,
      ready: false,
      durationMs: 0
    };
    audio.addEventListener("error", () => {
      obj23.broken = true, handle9("[AUDIO] Gagal memuat \"" + obj23.label + '\"' + (audio.error ? " kode " + audio.error.code : '') + "; layer ini senyap.");
    }), audio.addEventListener("loadedmetadata", () => {
      obj23.durationMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 0, obj23.ready = true;
    }), audio.load(), ee.push(obj23), Xo.set(val5, obj23);
  }
  window.__AM_AUDIO_EE = ee;
  return Go = ee.length > 0, handle9("[AUDIO] " + ee.length + " layer audio scene (" + res5.length + " ditemukan, timeline project independen)."), ee.length;
}
function apply9(a) {
  return !!(!a || a.hidden === true || a.hidden === "true" || a.re || val2 && val2.hiddenLayers && val2.hiddenLayers.has(a.id));
}
function obj20(a) {
  return {
    start: a.offsetMs + (a.layer.startTime || 0),
    end: a.offsetMs + (a.layer.endTime || 0)
  };
}
function update11(a, b) {
  let {
      start: res5
    } = obj20(a),
    res6 = max4(a.layer);
  return (a.layer.inTime || 0) + (b - lt - res5) * res6;
}
function build9(a, b, c) {
  let val3 = a.el;
  if (a.broken) return;
  let res5 = apply9(a.layer);
  if (val3.muted !== res5 && (val3.muted = res5), res5) {
    val3.paused || val3.pause(), val3.volume !== 0 && (val3.volume = 0), a.D = false;
    return;
  }
  let {
    start: res6,
    end: res7
  } = obj20(a);
  if (!(b >= res6 && b < res7)) {
    val3.paused || val3.pause(), a.D = false;
    return;
  }
  let res8 = max4(a.layer);
  Math.abs(val3.playbackRate - res8) > 0.0001 && (val3.playbackRate = res8), val3.preservesPitch !== void 0 && (val3.preservesPitch = tt ? tt.checked : true), "mozPreservesPitch" in val3 && (val3.mozPreservesPitch = val3.preservesPitch), "webkitPreservesPitch" in val3 && (val3.webkitPreservesPitch = val3.preservesPitch);
  let res9 = update11(a, b),
    val4 = a.durationMs || (Number.isFinite(val3.duration) ? val3.duration * 1000 : 0);
  if (res9 < 0 || val4 > 0 && res9 >= val4) {
    val3.volume !== 0 && (val3.volume = 0), val3.paused || val3.pause(), a.D = false;
    return;
  }
  let max5 = Math.max(0, max(a.layer, b - a.offsetMs));
  if (a.gainNode) {
    try {
      if (window.__AM_AUDIO_CTX && window.__AM_AUDIO_CTX.state === "suspended" && flag2) {
        window.__AM_AUDIO_CTX.resume();
      }
      a.gainNode.gain.value = max5;
      val3.volume = 1;
    } catch(e) {
      val3.volume = Math.max(0, Math.min(1, max5));
    }
  } else {
    let volClamp = Math.max(0, Math.min(1, max5));
    Math.abs(val3.volume - volClamp) > 0.001 && (val3.volume = volClamp);
  }
  let val5 = res9 / 1000;
  if (flag2) {
    if (val3.paused && !a.D) {
      a.D = true;
      try {
        val3.currentTime = val5;
      } catch {}
      val3.play().then(() => {
        a.D = false;
      }).catch(() => {
        a.D = false;
      });
    } else {
      if ((c || Math.abs(val3.currentTime - val5) > 0.12) && !a.D) try {
        val3.currentTime = val5;
      } catch {}
    }
  } else {
    if (a.D = false, c || Math.abs(val3.currentTime - val5) * 1000 > 10) try {
      val3.currentTime = val5;
    } catch {}
  }
}
function handle12({
  force: a = false
} = {}) {
  if (!val) return;
  for (let val3 of ee) build9(val3, H, a);
  if (_rt.handle20(H, a), ee.length || !D || qe) return;
  if (!Go) {
    D.volume = 1;
    return;
  }
  let res5 = render7();
  if (res5) {
    let res6 = max(res5, H);
    Math.abs(D.volume - res6) > 0.001 && (D.volume = res6);
    let res7 = max4(res5);
    Math.abs(D.playbackRate - res7) > 0.0001 && (D.playbackRate = res7), flag2 && D.paused && !qe && D.readyState >= 2 && (process10(), D.play().catch(() => {}));
  } else flag2 && !D.paused && D.pause();
}
function process10() {
  if (ee.length) {
    handle12({
      force: true
    });
    return;
  }
  !D || qe || (D.currentTime = apply8(H) / 1000);
}
function compute8(a, b) {
  Q = Math.min(1.5, Math.max(0.5, a)), jt.value = String(Q), update8(jt), Lc.textContent = Q.toFixed(3) + 'x', D && (D.playbackRate = Q, D.preservesPitch = tt.checked, "mozPreservesPitch" in D && (D.mozPreservesPitch = tt.checked), "webkitPreservesPitch" in D && (D.webkitPreservesPitch = tt.checked)), process10(), _rt.build19(H), V = true, render9(), b || handle9("[SYNC] Kecepatan audio " + Q.toFixed(3) + "x (pitch " + (tt.checked ? "dipertahankan" : "ikut turun") + ')');
}
function render9() {
  if (!val) return;
  let val3 = val.totalTime;
  if (ee.length) {
    let join3 = ee.map(a => (a.durationMs / 1000).toFixed(2) + 's').join(', ');
    fn.textContent = "sync: project " + (val3 / 1000).toFixed(2) + "s, " + ee.length + " layer audio (" + (join3 || "memuat") + ')', fn.style.color = "#8fd8a0";
    return;
  }
  let val4 = D && Number.isFinite(D.duration) ? D.duration * 1000 : 0,
    val5 = val4 ? val4 / val3 : 0;
  if (!val4) {
    fn.textContent = "sync: project " + (val3 / 1000).toFixed(2) + "s, durasi file belum terbaca";
    return;
  }
  let val6 = val4 / Q,
    val7 = Math.abs(val6 - val3) < 100;
  fn.textContent = val7 ? "sync: COCOK - file " + (val4 / 1000).toFixed(2) + "s @" + Q.toFixed(3) + "x = project " + (val3 / 1000).toFixed(2) + 's' : "sync: BEDA - file " + (val4 / 1000).toFixed(2) + "s vs project " + (val3 / 1000).toFixed(2) + "s, butuh " + val5.toFixed(3) + 'x', fn.style.color = val7 ? "#8fd8a0" : "#e8b96a";
}
function apply10() {
  if (Gt.value !== "custom") return Number(Gt.value) || 30;
  let number = Number(Ti.value);
  return !Number.isFinite(number) || number <= 0 ? 30 : Math.min(120, Math.max(1, number));
}
var val = null,
  val2 = null,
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
  flag2 = false,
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
  Kt = ya.split('/').pop(),
  Bt = -1,
  zt = null;
function get9(a) {
  ce = a, update12();
}
function update12() {
  Et.clear();
  for (let val3 of ce) Et.set(val3.name, val3);
  for (let val3 of Pe.list()) Et.set(val3.name, val3);
  let items3 = Pe.list().filter(a => a.kind).map(a => a.name);
  ke = [...new Set([...ce.map(a => a.name), ...items3])];
}
function build10(a) {
  if (!Array.isArray(a) || !a.length) return 0;
  let n = 0;
  for (let val3 of a) {
    let val4 = val3 || {};
    Pe.add(val4) && n++;
    let val5 = val4.name || String(val4.url || '').split('/').pop(),
      val6 = val5 ? Pe.byFileName(val5) : null;
    val6 && (val6.isVideo || val6.isAudio) && !ye.has(val6.name) && (Me.push({
      name: val6.name,
      src: val6.url
    }), ye.set(val6.name, val6.url));
  }
  return n && update12(), handle9("[API] " + n + " media package didaftarkan (" + Pe.list().length + " total)."), n;
}
function handle13() {
  for (let val3 of Pe.list()) {
    ye.delete(val3.name);
    let findIndex = Me.findIndex(a => a.name === val3.name);
    findIndex >= 0 && Me.splice(findIndex, 1);
  }
  Pe.clear(), update12();
}
function process11(a) {
  return a ? Et.get(a) || apply6(Pe, a, hi) : null;
}
function compute9() {
  hi = [];
  let fn8 = a => {
    for (let val3 of a.media || []) hi.push(val3);
    for (let val3 of a.layers || []) val3.scene && fn8(val3.scene);
  };
  val && fn8(val);
}
function render10(a) {
  let res5 = process11(a),
    val3 = res5 ? res5.src || res5.url : Sn + encodeURIComponent(a);
  if (at.has(val3)) return at.get(val3);
  if (/\.(mp4|webm|ogv|mov|m4v)$/i.test(a) || res5 && res5.isVideo) {
    let videoEl = document.createElement("video");
    return videoEl.src = val3, videoEl.muted = true, videoEl.loop = true, videoEl.playsInline = true, videoEl.preload = "auto", at.set(val3, videoEl), _rt.build16(), videoEl;
  }
  let image = new Image();
  return image.src = val3, at.set(val3, image), image;
}
function apply11(a) {
  let res5 = render10(a);
  return res5.tagName === "VIDEO" ? res5.readyState >= 1 ? Promise.resolve(res5) : new Promise(a2 => {
    res5.addEventListener("loadedmetadata", () => a2(res5), {
      once: true
    }), res5.addEventListener("error", () => a2(res5), {
      once: true
    });
  }) : res5.complete && res5.naturalWidth ? Promise.resolve(res5) : new Promise(a2 => {
    res5.addEventListener("load", () => a2(res5), {
      once: true
    }), res5.addEventListener("error", () => {
      handle9("[MEDIA] Gagal memuat " + a), a2(res5);
    }, {
      once: true
    });
  });
}
function get10() {
  let map = new Map();
  if (!val) return map;
  let fn8 = a => {
      if (!a) return '';
      let get23 = Y.get(a);
      if (get23) return get23;
      let res5 = process11(a);
      return res5 ? res5.name : '';
    },
    fn9 = a => {
      for (let val3 of a.media || []) {
        if ((val3.type || '').toLowerCase().startsWith("audio")) continue;
        let res5 = fn8(val3.uri);
        res5 && map.set(val3.uri, render10(res5));
      }
      for (let val3 of a.layers || []) {
        for (let val4 of [val3.fillVideo, val3.fillImage]) {
          if (!val4 || map.has(val4)) continue;
          let res5 = fn8(val4);
          res5 && map.set(val4, render10(res5));
        }
        val3.scene && fn9(val3.scene);
      }
    };
  return fn9(val), map;
}
function getPos() {
  let container = document.getElementById("am-preview-stage") || (typeof wi !== 'undefined' ? wi : null) || document.getElementById("stage");
  if (!container || typeof re === 'undefined' || !re) return;
  let getBoundingClientRect = container.getBoundingClientRect(),
    val3 = (re.width && re.height) ? (re.width / re.height) : (9 / 16),
    n = 24,
    max5 = Math.max(100, getBoundingClientRect.width - n),
    max6 = Math.max(100, getBoundingClientRect.height - n),
    val4 = max6 * val3;
  val4 > max5 && (val4 = max5, max6 = val4 / val3);
  re.style.width = Math.round(val4) + 'px';
  re.style.height = Math.round(max6) + 'px';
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
function build11(a, b) {
  return !!(b && b.isVideo) || Yc.test(a || '');
}
function handle14(a, b = "thumb", {
  preview: c = true
} = {}) {
  let val3 = a ? process11(a) : null,
    val4 = val3 ? val3.src || val3.url : '';
  if (!val4) {
    let divEl = document.createElement("div");
    return divEl.className = b + " thumb-empty", divEl.textContent = '?', divEl;
  }
  let val5;
  return build11(a, val3) ? (val5 = document.createElement("video"), val5.muted = true, val5.playsInline = true, val5.preload = "metadata", val5.src = val4.includes('#') ? val4 : val4 + "#t=0.1") : (val5 = document.createElement("img"), val5.alt = a, val5.loading = "lazy", val5.src = val4), val5.className = b, val5.title = a, c && val5.addEventListener("click", a2 => {
    a2.stopPropagation(), process12(a);
  }), val5;
}
function process12(a) {
  let res5 = process11(a);
  if (!res5) return;
  let val3 = res5.src || res5.url,
    lightboxBody = document.getElementById("lightboxBody");
  lightboxBody.innerHTML = '';
  let val4;
  build11(a, res5) ? (val4 = document.createElement("video"), val4.controls = true, val4.loop = true, val4.muted = true, val4.playsInline = true, val4.autoplay = true) : (val4 = document.createElement("img"), val4.alt = a), val4.src = val3, lightboxBody.appendChild(val4), document.getElementById("lightboxTitle").textContent = a, document.getElementById("lightbox").showModal();
}
function compute10() {
  ra.innerHTML = '';
  let slotCount = document.getElementById("slotCount"),
    items3 = val.media.filter(a => {
      let toLowerCase = (a.type || '').toLowerCase();
      return toLowerCase.startsWith("audio") ? false : toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || !!a.uri;
    });
  if (slotCount && (slotCount.textContent = items3.length ? items3.length + " slot" : ''), Tn && _rt.bind14(items3), !items3.length) {
    ra.innerHTML = "<div class=\"empty\">Preset ini tidak memakai foto atau video.</div>";
    return;
  }
  items3.forEach((a, b) => {
    let startsWith = (a.type || '').toLowerCase().startsWith("video"),
      divEl = document.createElement("div");
    divEl.className = "slot";
    let divEl2 = document.createElement("div");
    divEl2.className = "thumb-holder";
    let fn8 = a2 => {
        divEl2.innerHTML = '', divEl2.appendChild(handle14(a2));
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
    let val3 = Y.get(a.uri) || ke[0] || '',
      fn9 = async a2 => {
        val3 = a2, Y.set(a.uri, a2), fn8(a2), _rt.bind8(), await update9("media:pick", "Memuat " + a2 + '…', async () => {
          await apply11(a2), val2.setImages(get10()), V = true;
        });
      };
    Y.set(a.uri, val3), fn8(val3), buttonEl.addEventListener("click", () => bind(val3, fn9, "Ganti media — Slot " + (b + 1))), divEl3.appendChild(divEl4), divEl3.appendChild(divEl5), divEl3.appendChild(buttonEl), divEl.appendChild(divEl2), divEl.appendChild(divEl3), ra.appendChild(divEl);
  });
}
var vo = document.getElementById("mediaPickerDlg"),
  da = document.getElementById("mediaPickerGrid"),
  Zc = document.getElementById("mediaPickerTitle");
function bind(a, b, c) {
  c && (Zc.textContent = c), da.innerHTML = '', ke.length || (da.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada foto/video. Impor dulu lewat \"Galeri media\".</div>");
  for (let val3 of ke) {
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "g-item pick-btn" + (val3 === a ? " g-current" : ''), buttonEl.appendChild(handle14(val3, "g-thumb", {
      preview: false
    }));
    let divEl = document.createElement("div");
    divEl.className = "g-meta", divEl.textContent = val3, divEl.title = val3, buttonEl.appendChild(divEl), buttonEl.addEventListener("click", () => {
      vo.close(), b(val3);
    }), da.appendChild(buttonEl);
  }
  vo.showModal();
}

  defineRtProp('le', () => le, v => { le = v; });
  defineRtProp('Tn', () => Tn, v => { Tn = v; });
  defineRtProp('ya', () => ya, v => { ya = v; });
  defineRtProp('vt', () => vt, v => { vt = v; });
  defineRtProp('Sn', () => Sn, v => { Sn = v; });
  defineRtProp('co', () => co, v => { co = v; });
  defineRtProp('kt', () => kt, v => { kt = v; });
  defineRtProp('sa', () => sa, v => { sa = v; });
  defineRtProp('Me', () => Me, v => { Me = v; });
  defineRtProp('ye', () => ye, v => { ye = v; });
  defineRtProp('fe', () => fe, v => { fe = v; });
  defineRtProp('wi', () => wi, v => { wi = v; });
  defineRtProp('Ba', () => Ba, v => { Ba = v; });
  defineRtProp('Rt', () => Rt, v => { Rt = v; });
  defineRtProp('Sc', () => Sc, v => { Sc = v; });
  defineRtProp('Ac', () => Ac, v => { Ac = v; });
  defineRtProp('Ee', () => Ee, v => { Ee = v; });
  defineRtProp('di', () => di, v => { di = v; });
  defineRtProp('ai', () => ai, v => { ai = v; });
  defineRtProp('gt', () => gt, v => { gt = v; });
  defineRtProp('Cc', () => Cc, v => { Cc = v; });
  defineRtProp('ka', () => ka, v => { ka = v; });
  defineRtProp('Mi', () => Mi, v => { Mi = v; });
  defineRtProp('re', () => re, v => { re = v; });
  defineRtProp('Re', () => Re, v => { Re = v; });
  defineRtProp('si', () => si, v => { si = v; });
  defineRtProp('Gt', () => Gt, v => { Gt = v; });
  defineRtProp('Ti', () => Ti, v => { Ti = v; });
  defineRtProp('$c', () => $c, v => { $c = v; });
  defineRtProp('jt', () => jt, v => { jt = v; });
  defineRtProp('Fc', () => Fc, v => { Fc = v; });
  defineRtProp('tt', () => tt, v => { tt = v; });
  defineRtProp('lo', () => lo, v => { lo = v; });
  defineRtProp('Rc', () => Rc, v => { Rc = v; });
  defineRtProp('Po', () => Po, v => { Po = v; });
  defineRtProp('uo', () => uo, v => { uo = v; });
  defineRtProp('Dt', () => Dt, v => { Dt = v; });
  defineRtProp('Io', () => Io, v => { Io = v; });
  defineRtProp('Pc', () => Pc, v => { Pc = v; });
  defineRtProp('Si', () => Si, v => { Si = v; });
  defineRtProp('Ze', () => Ze, v => { Ze = v; });
  defineRtProp('Ea', () => Ea, v => { Ea = v; });
  defineRtProp('rt', () => rt, v => { rt = v; });
  defineRtProp('Nt', () => Nt, v => { Nt = v; });
  defineRtProp('mn', () => mn, v => { mn = v; });
  defineRtProp('Ic', () => Ic, v => { Ic = v; });
  defineRtProp('Ot', () => Ot, v => { Ot = v; });
  defineRtProp('Bc', () => Bc, v => { Bc = v; });
  defineRtProp('Bo', () => Bo, v => { Bo = v; });
  defineRtProp('Nc', () => Nc, v => { Nc = v; });
  defineRtProp('Ut', () => Ut, v => { Ut = v; });
  defineRtProp('No', () => No, v => { No = v; });
  defineRtProp('_c', () => _c, v => { _c = v; });
  defineRtProp('Dc', () => Dc, v => { Dc = v; });
  defineRtProp('_o', () => _o, v => { _o = v; });
  defineRtProp('va', () => va, v => { va = v; });
  defineRtProp('Zn', () => Zn, v => { Zn = v; });
  defineRtProp('xa', () => xa, v => { xa = v; });
  defineRtProp('wa', () => wa, v => { wa = v; });
  defineRtProp('Jn', () => Jn, v => { Jn = v; });
  defineRtProp('nt', () => nt, v => { nt = v; });
  defineRtProp('fo', () => fo, v => { fo = v; });
  defineRtProp('Do', () => Do, v => { Do = v; });
  defineRtProp('Ma', () => Ma, v => { Ma = v; });
  defineRtProp('ei', () => ei, v => { ei = v; });
  defineRtProp('Na', () => Na, v => { Na = v; });
  defineRtProp('Ta', () => Ta, v => { Ta = v; });
  defineRtProp('ti', () => ti, v => { ti = v; });
  defineRtProp('ni', () => ni, v => { ni = v; });
  defineRtProp('Oc', () => Oc, v => { Oc = v; });
  defineRtProp('Pt', () => Pt, v => { Pt = v; });
  defineRtProp('ut', () => ut, v => { ut = v; });
  defineRtProp('ui', () => ui, v => { ui = v; });
  defineRtProp('fi', () => fi, v => { fi = v; });
  defineRtProp('yn', () => yn, v => { yn = v; });
  defineRtProp('ct', () => ct, v => { ct = v; });
  defineRtProp('ge', () => ge, v => { ge = v; });
  defineRtProp('Ht', () => Ht, v => { Ht = v; });
  defineRtProp('Ai', () => Ai, v => { Ai = v; });
  defineRtProp('oi', () => oi, v => { oi = v; });
  defineRtProp('Cn', () => Cn, v => { Cn = v; });
  defineRtProp('ee', () => ee, v => { ee = v; });
  defineRtProp('val', () => val, v => { val = v; });
  defineRtProp('val2', () => val2, v => { val2 = v; });
  defineRtProp('D', () => D, v => { D = v; });
  defineRtProp('po', () => po, v => { po = v; });
  defineRtProp('bt', () => bt, v => { bt = v; });
  defineRtProp('jo', () => jo, v => { jo = v; });
  defineRtProp('xt', () => xt, v => { xt = v; });
  defineRtProp('H', () => H, v => { H = v; });
  defineRtProp('ca', () => ca, v => { ca = v; });
  defineRtProp('go', () => go, v => { go = v; });
  defineRtProp('Ge', () => Ge, v => { Ge = v; });
  defineRtProp('V', () => V, v => { V = v; });
  defineRtProp('bo', () => bo, v => { bo = v; });
  defineRtProp('it', () => it, v => { it = v; });
  defineRtProp('yo', () => yo, v => { yo = v; });
  defineRtProp('It', () => It, v => { It = v; });
  defineRtProp('flag2', () => flag2, v => { flag2 = v; });
  defineRtProp('et', () => et, v => { et = v; });
  defineRtProp('qe', () => qe, v => { qe = v; });
  defineRtProp('Rn', () => Rn, v => { Rn = v; });
  defineRtProp('ko', () => ko, v => { ko = v; });
  defineRtProp('la', () => la, v => { la = v; });
  defineRtProp('Eo', () => Eo, v => { Eo = v; });
  defineRtProp('se', () => se, v => { se = v; });
  defineRtProp('De', () => De, v => { De = v; });
  defineRtProp('Ve', () => Ve, v => { Ve = v; });
  defineRtProp('ae', () => ae, v => { ae = v; });
  defineRtProp('pt', () => pt, v => { pt = v; });
  defineRtProp('Q', () => Q, v => { Q = v; });
  defineRtProp('lt', () => lt, v => { lt = v; });
  defineRtProp('qt', () => qt, v => { qt = v; });
  defineRtProp('ke', () => ke, v => { ke = v; });
  defineRtProp('Y', () => Y, v => { Y = v; });
  defineRtProp('at', () => at, v => { at = v; });
  defineRtProp('ce', () => ce, v => { ce = v; });
  defineRtProp('Et', () => Et, v => { Et = v; });
  defineRtProp('Pe', () => Pe, v => { Pe = v; });
  defineRtProp('hi', () => hi, v => { hi = v; });
  defineRtProp('Je', () => Je, v => { Je = v; });
  defineRtProp('Ha', () => Ha, v => { Ha = v; });
  defineRtProp('Xt', () => Xt, v => { Xt = v; });
  defineRtProp('pi', () => pi, v => { pi = v; });
  defineRtProp('Kt', () => Kt, v => { Kt = v; });
  defineRtProp('Bt', () => Bt, v => { Bt = v; });
  defineRtProp('zt', () => zt, v => { zt = v; });
  registerRt({ get6, update8, _a, build7, handle9, compute7, render6, apply7, get7, update9, build8, handle10, get8, obj19, handle11, ref16, ref17, render8, apply9, obj20, handle12, process10, compute8, render9, apply10, get9, build10, handle13, process11, compute9, apply11, get10, getPos, build11, handle14, compute10, bind });
  defineRtProp('fn', () => fn, v => { fn = v; });
}
