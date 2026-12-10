import { rt as _rt, registerRt, defineRtProp } from './runtime-shared.js';
import { render } from './easing.js';
import { max, update2 } from './geometry.js';
import { Lt, obj15, handle6 } from '../effects/webgl-engine.js';

export function initRuntimeRender() {
function compute18(a, b) {
  for (let [val3, val4] of _rt.ye) if (val4 === a) return val3;
  return b || String(a).split('/').pop();
}
function render18() {
  if (_rt.D) {
    try {
      _rt.D.pause();
    } catch {}
    _rt.D.removeAttribute("src");
    try {
      _rt.D.load();
    } catch {}
    _rt.D = null;
  }
  _rt.qe = false;
}
function bind9(a, b) {
  if (!a) {
    render18();
    return;
  }
  _rt.kt = a, _rt.sa = b || String(a).split('/').pop(), render18();
  let val3 = ++_rt.po;
  _rt.compute7("audio", "Memuat audio: " + _rt.sa);
  let audio = new Audio(a);
  audio.preload = "auto";
  let fn8 = () => {
    val3 === _rt.po && _rt.apply7("audio");
  };
  audio.addEventListener("loadeddata", fn8, {
    once: true
  }), audio.addEventListener("canplay", fn8, {
    once: true
  }), audio.addEventListener("error", fn8, {
    once: true
  }), setTimeout(fn8, 30000), audio.addEventListener("error", () => {
    _rt.D === audio && (fn8(), _rt.qe = true, _rt.handle9("[AUDIO] Gagal memuat \"" + _rt.sa + '\x22' + (audio.error ? " kode " + audio.error.code : '') + "; timeline jalan tanpa suara."));
  }), audio.addEventListener("canplaythrough", () => {
    _rt.D === audio && _rt.handle9("[AUDIO] Audio siap diputar.");
  }), audio.addEventListener("ended", () => {
    _rt.D === audio && (_rt.et || handle24(false));
  }), audio.addEventListener("loadedmetadata", () => {
    if (_rt.D !== audio) return;
    _rt.render9();
    let res5 = _rt.handle10(),
      val4 = audio.duration * 1000;
    if (!Number.isFinite(val4) || val4 <= 0) return;
    let val5 = val4 / res5;
    Math.abs(val4 - res5) > 100 ? (_rt.handle9("[SYNC] PERINGATAN: file audio " + (val4 / 1000).toFixed(2) + "s != audio project " + (res5 / 1000).toFixed(2) + "s (selisih " + ((val4 - res5) / 1000).toFixed(2) + "s)."), _rt.handle9("[SYNC] Beat tidak akan pernah pas kalau begini. Pakai audio asli dari AM, atau tekan tombol \"Cocokkan kecepatan audio ke project\" (kecepatan " + val5.toFixed(3) + "x).")) : _rt.handle9("[SYNC] Durasi audio cocok dengan project.");
  }), _rt.D = audio, _rt.D.load(), _rt.compute8(_rt.Q, true), _rt.process10(), _rt.render9(), _rt.handle9("[AUDIO] Sumber: " + new URL(a, location.href).href);
}
async function get19() {
  if (location.protocol === "file:") {
    _rt.handle9("Halaman ini harus dibuka lewat web server (bukan file://) karena fetch() diblokir. Jalankan \"npm start\" lalu buka http://localhost:3000/runtime/preset.html"), _rt.Ba.textContent = "Buka lewat http://, bukan file://";
    return;
  }
  _rt.compute7("boot", "Menyiapkan player…");
  try {
    let params = new URLSearchParams(location.search),
      val3 = params.get("alight") || params.get("url") || params.get("drive") || params.get("project") || params.get("xml") || params.get("preset");
    if (!val3 && /\/proyek\//.test(location.pathname)) {
      _rt.val2 = new Lt(_rt.re, _rt.handle9), _rt.val2.effectsEnabled = _rt.Ot.checked, _rt.val2.debugCanvas = _rt.Re, _rt.Ge = _rt.apply10(), _rt.qt = fetch("./effect-index.json").then(a => a.json()), compute19();
      _rt.handle9("[BOOT] Membuka proyek dari URL: " + location.pathname);
      return;
    }
    if (_rt.Tn && !val3) {
      _rt.val2 = new Lt(_rt.re, _rt.handle9), _rt.val2.effectsEnabled = _rt.Ot.checked, _rt.val2.debugCanvas = _rt.Re, _rt.Ge = _rt.apply10(), _rt.qt = fetch("./effect-index.json").then(a => a.json()), compute19(), _rt.handle29(true);
      return;
    }
    if (val3) {
      _rt.handle9("[BOOT] Deteksi query parameter (" + val3 + "), membatalkan muat default preset bawaan..."), _rt.val2 = new Lt(_rt.re, _rt.handle9), _rt.val2.effectsEnabled = _rt.Ot.checked, _rt.val2.debugCanvas = _rt.Re, _rt.Ge = _rt.apply10(), _rt.qt = fetch("./effect-index.json").then(a => a.json()), _rt.process19(), compute19();
      let val4 = /^https?:\/\//i.test(val3) || val3.length >= 25 && !val3.includes('.') ? val3 : "https://alight.link/" + val3;
      await window.AM.loadPreset(val4);
    } else await update22();
  } finally {
    _rt.apply7("boot");
  }
}
async function update22() {
  _rt.val2 = new Lt(_rt.re, _rt.handle9), _rt.val2.effectsEnabled = _rt.Ot.checked, _rt.val2.debugCanvas = _rt.Re, _rt.Ge = _rt.apply10(), _rt.qt = fetch("./effect-index.json").then(a => a.json()), _rt.pi = await (await fetch(_rt.ya)).text(), _rt.Kt = _rt.ya.split('/').pop(), _rt.val = update2(_rt.pi, _rt.Kt), await _rt.build15(), _rt.handle9("[MEDIA] " + _rt.ke.length + " gambar contoh di preset/: " + _rt.ke.join(', ')), _rt.bind8(), await _rt.handle21(), !_rt.ee.length && !_rt.bt && bind9(_rt.vt, _rt.vt.split('/').pop()), _rt.handle9("[SCENE] Siap. Tekan Putar. (" + _rt.val2.failedEffects.size + " efek dilewati)");
  try { _rt.build13(); } catch(e) {}
  let res5 = obj15();
  _rt.handle9("[EXPORT] WebCodecs: " + (res5.webcodecs ? "ada" : "TIDAK ada") + (res5.webcodecs ? '' : " -> ekspor pakai MediaRecorder real-time")), _rt.handle9("[EXPORT] Audio track (AAC): " + (res5.audioEncoder ? "siap" : "render audio lewat Mediabunny AAC")), _rt.Nt.textContent = res5.webcodecs ? "siap - ekspor MP4 H.264 + AAC" : "siap - browser ini tidak punya WebCodecs, fallback hanya WebM real-time", _rt.process19(), compute19();
}
var Il = 0,
  os = false;
function build19(a) {
  Il = a, os = false;
}
function handle24(a) {
  if (a && _rt.ge) {
    _rt.Ht = true, _rt.handle9("[LOAD] Tombol Putar masih terkunci sampai proses loading selesai.");
    return;
  }
  if (a && (!_rt.val || !_rt.val2)) {
    _rt.handle9("[LOAD] Player belum siap: scene/renderer belum selesai dibuat.");
    return;
  }
  if (a && _rt.apply17().length) {
    _rt.Ht = true, _rt.ct.has("video") || _rt.updateClock(_rt.apply17());
    return;
  }
  if (_rt.flag2 = a, a && setTimeout(() => {
    if (_rt.flag2) try {
      _rt.process18("play");
    } catch (val3) {
      _rt.handle9("[AUDIO][diag] error: " + (val3 && val3.message));
    }
  }, 900), _rt.wi.classList.toggle("is-playing", a), _rt.V = true, _rt.di.innerHTML = a ? _rt.ut.pause + "Jeda" : _rt.ut.play + "Putar", _rt.val2 && (a ? _rt.val2.playMedia(_rt.Q) : _rt.val2.pauseMedia()), !!_rt.val) {
    if (a) _rt.H >= _rt.val.totalTime - 5 && (_rt.H = 0), build19(_rt.H), _rt.handle12({
      force: true
    });else {
      for (let val3 of _rt.ee) try {
        val3.el.pause();
      } catch {}
      _rt.D && !_rt.qe && _rt.D.pause();
    }
  }
  if (typeof window.omOnPlayStateChanged === "function") window.omOnPlayStateChanged(_rt.flag2);
}
var To = 0;
async function process22(a) {
  if (!_rt.val || _rt.ge || (_rt.H = Math.max(0, Math.min(_rt.val.totalTime, a)), build19(_rt.H), _rt.handle12({
    force: true
  }), _rt.V = true, _rt.process16(), _rt.flag2 || !_rt.val2)) return;
  if (typeof window.omOnTimeUpdate === "function") window.omOnTimeUpdate(_rt.H, _rt.val.totalTime, _rt.val.fps || 30);
  let val3 = ++To,
    val4 = await _rt.val2.prepareMedia(_rt.H);
  val3 !== To || _rt.flag2 || val4 && _rt.val2.renderAt(_rt.H);
}
function compute19(a) {
  let val3 = _rt.ca ? Math.min(100, a - _rt.ca) : 0;
  if (_rt.ca = a, _rt.flag2 && _rt.val && (os = false, _rt.Eo = 0, _rt.H += val3 * (_rt.Q || 1), _rt.H >= _rt.val.totalTime && (_rt.H = _rt.et ? _rt.H % _rt.val.totalTime : _rt.val.totalTime, build19(_rt.H), _rt.et ? _rt.handle12({
    force: true
  }) : handle24(false)), _rt.flag2 && _rt.handle12()), !_rt.Rn) {
    let res5 = String(Math.round(_rt.H));
    _rt.Ee.value !== res5 && (_rt.Ee.value = res5, _rt.update8(_rt.Ee));
  }
  let val4 = 1000 / _rt.Ge,
    val5 = !!(_rt.val2 && _rt.val2.videoFramePending);
  if (_rt.val2 && !_rt.se && !_rt.ge && (_rt.flag2 || _rt.V || val5) && a - _rt.bo >= val4 - 1) {
    _rt.bo = a, _rt.V = false, _rt.val2 && typeof _rt.val2.consumeVideoFrame == "function" && _rt.val2.consumeVideoFrame();
    let now = performance.now();
    try {
      _rt.val2.renderAt(_rt.H);
      let val7 = _rt.val2.stats.layers + " layer - " + _rt.val2.stats.passes + " pass" + (_rt.val2.stats.videoPasses ? " - " + _rt.val2.stats.videoPasses + " video (" + _rt.val2.stats.videoUploads + " upload)" : '') + (_rt.val2.stats.videoAudioOnly ? " - " + _rt.val2.stats.videoAudioOnly + " audio-only" : '');
      _rt.Rt.textContent !== val7 && (_rt.Rt.textContent = val7), _rt.Rt.style.color !== "rgb(143, 216, 160)" && (_rt.Rt.style.color = "#8fd8a0");
    } catch (val7) {
      val7.message !== _rt.go && (_rt.go = val7.message, _rt.handle9("[ERROR] Render: " + val7.message), _rt.get7("Render gagal: " + val7.message)), _rt.Rt.textContent = val7.message.slice(0, 60), _rt.Rt.style.color = "#ff8888", handle24(false);
    }
    let val6 = performance.now() - now;
    for (_rt.it = _rt.it ? _rt.it * 0.8 + val6 * 0.2 : val6, _rt.It.push(a); _rt.It.length && a - _rt.It[0] > 1000;) _rt.It.shift();
    _rt.la = "fps " + _rt.It.length + " (target " + _rt.Ge + ") | frame " + _rt.it.toFixed(0) + "ms | budget " + val4.toFixed(0) + 'ms', render19(a, val4);
  }
  if (a - _rt.ko >= 250) {
    _rt.ko = a;
    let val6 = _rt.val ? _rt.val.totalTime : 0;
    _rt.Ac.textContent = (_rt.H / 1000).toFixed(2) + "s / " + (val6 / 1000).toFixed(2) + 's', _rt.Sc.textContent = _rt.handle23(), _rt.Bc.textContent = _rt.flag2 ? _rt.la + " | drift " + _rt.Eo.toFixed(0) + 'ms' : _rt.la, _rt.update17();
  }
  if ((_rt.flag2 || _rt.V) && typeof window.omOnTimeUpdate === "function") window.omOnTimeUpdate(_rt.H, _rt.val ? _rt.val.totalTime : 0, _rt.val ? _rt.val.fps || 30 : 30);
  (_rt.flag2 || _rt.V) && _rt.process16(), requestAnimationFrame(compute19);
}
var ma = [960, 640, 480, 360, 270];
function render19(a, b) {
  if (!_rt.Ic.checked || !_rt.val2 || a - _rt.yo < 2000 || _rt.it <= b * 1.25) return;
  let indexOf = ma.indexOf(_rt.val2.workHeight);
  if (indexOf < 0 || indexOf >= ma.length - 1) return;
  let val3 = ma[indexOf + 1];
  _rt.yo = a, _rt.it = 0, _rt.val2.setResolution(val3), _rt.ka.value = String(val3), _rt.Mi.textContent = _rt.val2.workWidth + 'x' + _rt.val2.workHeight + " (canvas " + _rt.re.width + 'x' + _rt.re.height + ')', _rt.getPos(), _rt.handle9("[PERF] Ngelag (frame " + _rt.it.toFixed(0) + "ms > budget " + b.toFixed(0) + "ms), kualitas diturunkan ke " + val3 + 'p.');
}
_rt.di.addEventListener("click", () => handle24(!_rt.flag2));
function apply20() {
  if (_rt.Dt.value !== "custom") return Number(_rt.Dt.value) || 30;
  let number = Number(_rt.Io.value);
  return !Number.isFinite(number) || number <= 0 ? 30 : Math.min(120, Math.max(1, number));
}
function get20() {
  return (_rt.uo ? _rt.uo.value : "h264") === "h265" ? "h265" : "h264";
}
var Pa = '';
function _l(a) {
  let max5 = Math.max(1, Math.round(Number(a) || 0)),
    val3 = _rt.val && _rt.val.height ? _rt.val.width / _rt.val.height : 1,
    arr2 = [],
    val4 = _rt.val2.gl;
  if (val4 && typeof val4.getParameter == "function") for (let val5 of ["MAX_TEXTURE_SIZE", "MAX_RENDERBUFFER_SIZE"]) {
    let val6 = val4[val5] !== void 0 ? val4.getParameter(val4[val5]) : 0;
    Number.isFinite(val6) && val6 > 0 && arr2.push(val6);
  }
  Pa = '';
  let fn8 = a2 => Math.round(a2 * Math.max(1, val3)),
    max52 = max5;
  if (arr2.length) {
    let min = Math.min(...arr2);
    fn8(max52) > min && (max52 = Math.max(180, Math.floor(min / Math.max(1, val3))), Pa = "GPU hanya mendukung sisi terpanjang " + min + 'px');
  }
  return max52 % 2 && (max52 -= 1), Math.max(180, max52);
}
function update23(a) {
  if (!Number.isFinite(a) || a < 0) return '-';
  let round = Math.round(a / 1000),
    floor = Math.floor(round / 60),
    val3 = round % 60;
  return floor ? floor + 'm ' + String(val3).padStart(2, '0') + 's' : val3 + 's';
}
var Dl = "▁▂▃▄▅▆▇█";
function join2(a) {
  if (!a.length) return '';
  let max5 = Math.max(...a),
    min = Math.min(...a),
    max6 = Math.max(1, max5 - min);
  return a.map(a2 => Dl[Math.min(7, Math.round((a2 - min) / max6 * 7))]).join('');
}
function handle25(a) {
  return a ? a < 1048576 ? (a / 1024).toFixed(0) + " KB" : (a / 1048576).toFixed(1) + " MB" : "0 MB";
}
function process23(a) {
  _rt.Nt.textContent = a;
}
async function compute20() {
  if (_rt.se || _rt.ge || !_rt.val2 || !_rt.val) return;
  _rt.se = true, _rt.De = false, _rt.ae = "running", _rt.pt = '', _rt.Ze.disabled = true, _rt.V = false, _rt.flag2 && handle24(false), _rt.D && !_rt.D.paused && _rt.D.pause(), _rt.mn.textContent = '', _rt.Ve && (URL.revokeObjectURL(_rt.Ve), _rt.Ve = null), _rt.compute7("export", "Mengekspor video…");
  let val3 = _rt.val2.workHeight,
    res5 = apply20(),
    val4 = _rt.Po.value,
    val5 = _rt.val && _rt.val.height ? _rt.val.width / _rt.val.height : 1,
    val6 = val5 < 1,
    val7 = val4 === "same" ? val3 : val6 ? Number(val4) / val5 : Number(val4),
    res6 = _l(val7);
  res6 !== val7 && _rt.handle9("[EXPORT] Resolusi diturunkan ke tinggi " + res6 + "px: " + Pa);
  let val8 = Number(_rt.Si.value) || 0.08,
    round = Math.round(res6 * val5),
    res7 = _rt.update19();
  _rt.handle9("[EXPORT][AUDIO] " + (res7 ? res7.length : 0) + " track suara dikumpulkan"), _rt.val2.exp && _rt.handle9("[EXPORT][EXP] EKSPERIMEN AKTIF: " + _rt.val2.exp.active.join(" | "));
  try {
    _rt.process18("export");
  } catch (val20) {
    _rt.handle9("[AUDIO][diag] error: " + (val20 && val20.message));
  }
  let val9 = !!res7 || !!_rt.D || !!_rt.kt;
  process23("memeriksa dukungan encoder perangkat…");
  let res8 = get20(),
    val10 = await handle6({
      width: round,
      height: res6,
      bitrate: 6000000,
      fps: res5,
      needAudio: val9,
      codec: res8
    });
  _rt.handle9("[EXPORT] Probe: mode=" + val10.mode + ", video.ok=" + val10.video.ok + (val10.video.reason ? ' (' + val10.video.reason + ')' : '') + ", audio.diminta=" + val9 + ", audio.ok=" + val10.audio.ok + (val10.audio.reason ? ' (' + val10.audio.reason + ')' : ''));
  let val11 = globalThis.AM_DISABLE_FFMPEG_FALLBACK !== true,
    flag3 = false,
    val12 = val9 && val10.audio.ok;
  if (res8 === "h265" && (_rt.handle9("[EXPORT] Codec H.265 dipilih: memakai FFmpeg WASM (fallback)."), flag3 = true), val10.mode === "none") {
    if (val11) _rt.handle9("[EXPORT] Tidak ada jalur ekspor primer (" + (val10.reason || "tidak didukung") + "); memakai FFmpeg WASM."), flag3 = true;else {
      let val20 = val10.reason || "perangkat ini tidak punya jalur ekspor yang didukung";
      _rt.handle9("[EXPORT] Tidak bisa mengekspor: " + val20), _rt.ae = "failed", _rt.pt = val20, process23("GAGAL: " + val20), _rt.get7("Ekspor tidak didukung di perangkat ini: " + val20), _rt.se = false, _rt.apply7("export"), _rt.Ze.disabled = false;
      return;
    }
  } else val10.mode !== "webcodecs" && val9 && val11 && (_rt.handle9("[EXPORT] WebCodecs tidak tersedia untuk audio; memakai FFmpeg WASM."), flag3 = true);
  if (val9 && !val10.audio.ok) {
    if (val11) _rt.handle9("[EXPORT] WebCodecs audio failed: " + (val10.audio.reason || "encoder audio tidak siap")), _rt.handle9("[EXPORT] Falling back to FFmpeg WASM"), val10.mode !== "webcodecs" && (flag3 = true), val12 = val9;else {
      let val20 = val10.audio.reason || "encoder audio tidak siap";
      if (_rt.handle9("[EXPORT] Audio diminta tapi tidak didukung: " + val20), !((await _rt.get16({
        intro: "Encoder audio (AAC) tidak didukung di perangkat ini. Video bisa tetap diekspor tanpa suara.",
        lines: [val20],
        canPartial: false
      })) === "noaudio")) {
        _rt.ae = "cancelled", _rt.pt = "dibatalkan user: audio tidak didukung", process23("dibatalkan: audio tidak didukung (" + val20 + ')'), _rt.handle9("[EXPORT] Dibatalkan user: audio tidak didukung."), _rt.se = false, _rt.apply7("export"), _rt.Ze.disabled = false;
        return;
      }
      val12 = false, process23("audio tidak didukung - ekspor tanpa audio");
    }
  }
  let ref24 = res7;
  if (val12) {
    process23("memeriksa file audio…");
    let val20 = res7 ? res7.map(a => ({
        url: a.url,
        label: a.label || "layer audio"
      })) : [{
        url: _rt.kt,
        label: "Audio project"
      }],
      obj23 = {
        ok: [],
        failed: []
      };
    try {
      obj23 = await _rt.ref14(val20, {
        sampleRate: 48000,
        onProgress: a => {
          a.message && process23(a.message);
        },
        isCancelled: () => _rt.De
      });
    } catch (val21) {
      _rt.handle9("[EXPORT][AUDIO] Preflight error (dilewati): " + (val21 && val21.message));
    }
    if (_rt.De) {
      _rt.ae = "cancelled", process23("dibatalkan saat memeriksa audio"), _rt.compute5(), _rt.se = false, _rt.apply7("export"), _rt.Ze.disabled = false;
      return;
    }
    if (obj23.failed.length) {
      let val21 = obj23.ok.length === 0;
      _rt.handle9("[EXPORT][AUDIO] Preflight: " + obj23.failed.length + " sumber gagal, " + obj23.ok.length + " ok");
      for (let val23 of obj23.failed) _rt.handle9("[EXPORT][AUDIO] Gagal: " + val23.label + ': ' + val23.reason);
      let val22 = await _rt.get16({
        intro: val21 ? "Semua sumber audio gagal di-decode di perangkat ini, jadi video akan tanpa suara kalau dilanjutkan. Belum ada frame yang dirender." : obj23.failed.length + " dari " + (obj23.failed.length + obj23.ok.length) + " sumber audio gagal di-decode. Belum ada frame yang dirender.",
        lines: obj23.failed.map(a => '• ' + a.label + ': ' + a.reason),
        canPartial: !val21
      });
      if (val22 === "cancel") {
        _rt.ae = "cancelled", _rt.pt = "dibatalkan user: audio gagal di-decode", process23("dibatalkan: audio gagal di-decode"), _rt.handle9("[EXPORT] Dibatalkan user: audio gagal di-decode."), _rt.compute5(), _rt.se = false, _rt.apply7("export"), _rt.Ze.disabled = false;
        return;
      }
      if (val22 === "noaudio" || val21) val12 = false, _rt.compute5(), process23("ekspor tanpa audio"), _rt.handle9("[EXPORT][AUDIO] User memilih ekspor tanpa audio.");else {
        let set = new Set(obj23.ok.map(a => a.url));
        ref24 = res7 && res7.filter(a => set.has(a.url)), _rt.handle9("[EXPORT][AUDIO] Lanjut dengan " + obj23.ok.length + " sumber; " + obj23.failed.length + " dilewati.");
      }
    }
  }
  _rt.handle9("[EXPORT] Mulai: " + round + 'x' + res6 + " @ " + res5 + "fps, codec " + res8.toUpperCase() + ", mode " + (flag3 ? "FFmpeg WASM (fallback)" : val10.mode === "webcodecs" ? "WebCodecs" : "MediaRecorder (real-time)")), val12 && _rt.Q !== 1 && _rt.handle9(_rt.tt.checked ? "[EXPORT] Kecepatan audio " + _rt.Q.toFixed(3) + "x: pitch di preview dipertahankan, tapi di file hasil ekspor ikut turun (belum ada time-stretch)." : "[EXPORT] Kecepatan audio " + _rt.Q.toFixed(3) + "x dipakai di track audio hasil ekspor."), _rt.val2.setResolution(res6), _rt.getPos();
  let val13 = _rt.val2.workWidth,
    val14 = _rt.val2.workHeight,
    min = Math.min(80000000, Math.round(val13 * val14 * res5 * val8)),
    val15 = (_rt.val.totalTime || 0) / 1000,
    max5 = Math.max(0, Number(document.getElementById("expStartSec")?.["value"]) || 0),
    number = Number(document.getElementById("expEndSec")?.["value"]),
    val16 = number >= val15 - 0.05 ? val15 : number,
    min2 = Math.min(_rt.val.totalTime, max5 * 1000),
    val17 = val16 <= 0 ? _rt.val.totalTime : Math.min(_rt.val.totalTime, Math.max(min2 + 100, val16 * 1000)),
    max6 = Math.max(100, val17 - min2),
    max7 = Math.max(1, Math.round(max6 / (1000 / res5)) + 1),
    arr2 = [];
  _rt.rt.value = 0, _rt.rt.max = max7;
  let now = performance.now(),
    val18 = val10.mode !== "webcodecs" && !flag3;
  _rt.val2.setMediaMode(val18 ? "preview" : "export");
  let val19 = _rt.val2.directVideoEnabled;
  val18 ? _rt.val2.playMedia(1) : _rt.val2.pauseMedia();
  try {
    let obj23 = {
        canvas: _rt.re,
        prepareFrame: val18 ? null : a => _rt.val2.prepareMedia(Math.min(a, _rt.val.totalTime)),
        renderFrame: a => _rt.val2.renderAt(Math.min(a, _rt.val.totalTime)),
        startMs: min2,
        endMs: val17,
        fps: res5,
        bitrate: min,
        codec: res8,
        forceFFmpeg: flag3,
        audio: val12 ? {
          tracks: ref24,
          url: ref24 ? '' : _rt.kt,
          rate: _rt.Q,
          offsetMs: _rt.lt,
          inTimeMs: _rt.build8(),
          sampleRate: (() => {
            let expAudioSr = document.getElementById("expAudioSr"),
              val23 = expAudioSr ? expAudioSr.value : "auto";
            return val23 === "auto" ? 44100 : Number(val23) || 44100;
          })(),
          bitrate: 128000
        } : null,
        isCancelled: () => _rt.De,
        onProgress: a => {
          let val23 = {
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
            window.dispatchEvent(new CustomEvent("am-export-progress", {
              detail: {
                phase: a.phase,
                frame: a.frame || 0,
                total: a.total || 0,
                pct: pctCalc,
                etaMs: etaCalc,
                avgMs: a.avgMs || 0,
                status: val23,
                message: a.message || ''
              }
            }));
          } catch(e){}
          if (a.phase !== "render" && _rt.render6("export", "Mengekspor video…", val23), a.phase === "prepare" || a.phase === "mux" || a.phase === "finalize" || a.phase === "encode") {
            a.message && _rt.handle9("[EXPORT] " + val23 + ': ' + a.message), process23('' + val23 + (a.message ? " - " + a.message : ''));
            return;
          }
          if (a.phase === "fallback") {
            let val24 = a.message || (a.stage ? '(' + a.stage + ')' : '');
            _rt.render6("export", "Mengekspor video…", '' + val23 + (val24 ? " - " + val24 : '')), a.stage === "ffmpeg-core" || a.stage === "ffmpeg-wasm" || a.stage === "encode-progress" || _rt.handle9("[EXPORT] " + (val24 || val23)), process23('' + val23 + (val24 ? " - " + val24 : ''));
            return;
          }
          if (a.phase === "mulai") {
            _rt.render6("export", "Mengekspor video…", "codec " + a.codec.toUpperCase() + " | " + a.total + " frame"), process23("codec " + a.codec.toUpperCase() + " | " + a.width + 'x' + a.height + " | " + (a.bitrate / 1000000).toFixed(1) + " Mbps | " + a.total + " frame");
            return;
          }
          if (a.phase === "render") {
            _rt.render6("export", "Mengekspor video…", "frame " + a.frame + '/' + a.total + ' (' + (a.frame / a.total * 100).toFixed(0) + '%)'), arr2.push(a.msPerFrame), arr2.length > 48 && arr2.shift(), _rt.rt.value = a.frame;
            let val24 = a.avgMs * (a.total - a.frame),
              val25 = a.frame / a.total * 100;
            process23("frame " + a.frame + '/' + a.total + ' (' + val25.toFixed(1) + "%)  " + a.msPerFrame.toFixed(1) + " ms/frame  | total " + (a.elapsedMs / 1000).toFixed(1) + "s  (avg " + a.avgMs.toFixed(1) + ", min " + a.minMs.toFixed(1) + ", max " + a.maxMs.toFixed(1) + ")\nrender " + a.renderFps.toFixed(1) + " fps | " + handle25(a.encodedBytes) + " | ETA " + (a.realtime ? "real-time" : update23(val24)) + '\x0a' + join2(arr2));
            return;
          }
          if (a.phase === "audio") {
            _rt.render6("export", "Menyiapkan track audio (AAC)…", a.stage || ''), (a.stage === "skip" || a.stage === "fallback" || a.stage === "gagal" || a.stage === "info") && _rt.handle9("[EXPORT][AUDIO] " + a.stage + ': ' + (a.message || a.error || ''));
            let val24 = a.total ? ' (' + ((a.frames || 0) / a.total * 100).toFixed(0) + '%)' : '',
              val25 = {
                prepare: "menyiapkan audio",
                decode: "membaca file audio",
                render: "memotong audio di grid waktu project",
                encode: "encode AAC",
                ok: "audio siap",
                gagal: "audio GAGAL"
              }[a.stage] || a.stage;
            process23("audio: " + val25 + val24 + (a.packets ? "  | " + a.packets + " paket" : '') + (a.stage === 'ok' ? "  | " + a.channels + "ch " + a.sampleRate + "Hz, " + a.seconds.toFixed(2) + "s, " + handle25(a.bytes) : '') + (a.message ? '\x0a' + a.message : ''));
            return;
          }
        }
      },
      val20;
    try {
      val20 = await _rt.res2(obj23);
    } catch (val23) {
      let flag4 = false;
      if (val23.audioFailure && !_rt.De && (flag4 = (await _rt.get16({
        intro: "Audio gagal diproses di tengah ekspor. Video bisa diulang tanpa suara.",
        lines: [val23.message],
        canPartial: false
      })) === "noaudio"), flag4) _rt.handle9("[EXPORT] Audio gagal; user memilih lanjut tanpa audio."), val12 = false, process23("audio gagal - melanjutkan tanpa audio"), val20 = await _rt.res2({
        ...obj23,
        audio: null,
        forceFFmpeg: false
      });else throw val23;
    }
    let val21 = performance.now() - now,
      val22 = (_rt.val.title || "preset").replace(/[^\w.-]+/g, '_') + '-' + val14 + 'p' + res5 + "fps.mp4";
    if (_rt.De || val20.status === "cancelled" || val20.cancelled) {
      _rt.ae = "cancelled", process23("dibatalkan di frame " + val20.frames + ' (' + update23(val21) + ')'), _rt.handle9("[EXPORT] Dibatalkan setelah " + val20.frames + " frame.");
      try { window.dispatchEvent(new CustomEvent("am-export-cancelled")); } catch(e){}
    } else {
      if (val20.status !== "success" || !val20.blob) throw new Error("Ekspor tidak selesai dengan benar (status: " + (val20.status || "tidak diketahui") + ').');
      {
        _rt.Ve = URL.createObjectURL(val20.blob);
        let linkEl = document.createElement('a');
        if (linkEl.href = _rt.Ve, linkEl.download = val22, linkEl.className = "btn primary block", linkEl.innerHTML = _rt.Pt("download", 'sm') + "<span></span>", linkEl.lastChild.textContent = "Unduh " + val22 + ' (' + handle25(val20.blob.size) + ')', _rt.mn.textContent = '', val20.audio) {
          let videoEl = document.createElement("video");
          videoEl.controls = true, videoEl.playsInline = true, videoEl.preload = "metadata", videoEl.load(), videoEl.addEventListener("loadedmetadata", () => {
            _rt.handle9("[PREVIEW] metadata: " + videoEl.videoWidth + 'x' + videoEl.videoHeight + ', ' + videoEl.duration.toFixed(2) + 's');
          }), videoEl.addEventListener("canplay", () => {
            _rt.handle9("[PREVIEW] canplay");
          }), videoEl.addEventListener("error", () => {
            let val24 = videoEl.error;
            _rt.handle9("[PREVIEW] ERROR code=" + val24?.["code"] + " message=" + (val24?.["message"] || '-'));
          }), videoEl.style.touchAction = "pan-y", videoEl.src = _rt.Ve;
          let divEl = document.createElement("div");
          divEl.className = "mono";
          let val23 = val20.codec === "h265" ? "H.265" : "H.264";
          divEl.textContent = "preview file hasil ekspor (MP4/" + val23 + " + AAC, " + val20.audio.channels + "ch " + val20.audio.sampleRate + "Hz)", _rt.mn.appendChild(videoEl), _rt.mn.appendChild(divEl);
        }
        _rt.mn.appendChild(linkEl), _rt.ae = "success", process23("selesai: " + val20.frames + " frame, " + handle25(val20.blob.size) + ', ' + update23(val21) + "\nfile: " + val20.width + 'x' + val20.height + " @ " + val20.fps + "fps, " + (val20.bitrate ? (val20.bitrate / 1000000).toFixed(1) + " Mbps" : '-') + " (diminta " + val13 + 'x' + val14 + ')' + (val20.profile ? "\nper frame: seek video " + val20.profile.prepare.toFixed(0) + " ms | render " + val20.profile.render.toFixed(0) + " | ambil+encode " + val20.profile.encode.toFixed(0) + " | antre " + val20.profile.queue.toFixed(0) : '') + ("\ntrack audio: " + (val20.audio ? "AAC " + val20.audio.channels + "ch " + val20.audio.sampleRate + 'Hz' : "tidak ada") + "\nrata-rata " + (val21 / val20.frames).toFixed(1) + " ms/frame (" + (val20.frames / (val21 / 1000)).toFixed(1) + " frame/detik saat ekspor)\n" + join2(arr2))), val20.profile && _rt.handle9("[EXPORT] Profil per frame (ms): " + JSON.stringify(val20.profile, (a, b) => typeof b == "number" ? Math.round(b) : b) + "; file " + val20.width + 'x' + val20.height), _rt.handle9("[EXPORT] Selesai: " + val20.frames + " frame, " + handle25(val20.blob.size) + ", codec " + val20.codec + ", mode " + val20.mode + ", audio " + (val20.audio ? "AAC" : "tidak ada") + ', ' + update23(val21) + '.');
        try {
          if (window.__AM_INTERNAL) {
            window.__AM_INTERNAL._lastExport = {
              blob: val20.blob,
              url: _rt.Ve,
              filename: val22,
              frames: val20.frames,
              width: val20.width,
              height: val20.height,
              fps: val20.fps,
              bitrate: val20.bitrate,
              codec: val20.codec,
              duration: (_rt.val?.totalTime || 0) / 1000
            };
          }
          window.dispatchEvent(new CustomEvent("am-export-complete", {
            detail: {
              blob: val20.blob,
              url: _rt.Ve,
              filename: val22,
              frames: val20.frames,
              width: val20.width,
              height: val20.height,
              fps: val20.fps,
              bitrate: val20.bitrate,
              codec: val20.codec,
              duration: (_rt.val?.totalTime || 0) / 1000
            }
          }));
        } catch(e){}
      }
    }
  } catch (val20) {
    _rt.ae = _rt.De ? "cancelled" : "failed", _rt.pt = val20.message, val20.audioFailure ? (process23("GAGAL (audio): " + val20.message), _rt.handle9("[EXPORT] Audio gagal -> ekspor dibatalkan: " + val20.message), _rt.get7("Audio diminta, tetapi gagal diproses. Ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.\n\n" + val20.message)) : _rt.De ? (process23("dibatalkan: " + val20.message), _rt.handle9("[EXPORT] Dibatalkan: " + val20.message)) : (process23("GAGAL: " + val20.message), _rt.handle9("[EXPORT] Gagal: " + val20.message), _rt.get7("Ekspor gagal: " + val20.message));
    try {
      window.dispatchEvent(new CustomEvent("am-export-error", { detail: { message: val20.message || String(val20) } }));
    } catch(e){}
  } finally {
    _rt.compute5(), _rt.se = false, _rt.apply7("export"), _rt.Ze.disabled = false, _rt.val2.directVideoEnabled = val19, _rt.val2.setMediaMode("preview"), _rt.val2.pauseMedia(), _rt.val2.setResolution(val3), _rt.getPos(), _rt.V = true, _rt.Mi.textContent = _rt.val2.workWidth + 'x' + _rt.val2.workHeight + " (canvas " + _rt.re.width + 'x' + _rt.re.height + ')';
  }
}
_rt.Bo.addEventListener("change", a => {
  let arr2 = [...a.target.files];
  if (a.target.value = '', !_rt.val2) {
    _rt.handle9("[IMPORT] Harap tunggu renderer selesai diinisialisasi.");
    return;
  }
  _rt.apply18(arr2).catch(a2 => _rt.handle9("[IMPORT] " + a2.message));
}), _rt.Nc.addEventListener("change", a => {
  let arr2 = [...a.target.files];
  a.target.value = '', _rt.get17(arr2).catch(a2 => _rt.handle9("[IMPORT] " + a2.message));
}), _rt.Ut.addEventListener("change", () => {
  _rt.render16(Number(_rt.Ut.value), []).catch(a => _rt.handle9("[IMPORT] " + a.message));
}), _rt._c.addEventListener("click", () => {
  _rt.process20().catch(a => _rt.handle9("[IMPORT] " + a.message));
}), _rt.va.addEventListener("click", () => _rt.render17()), _rt.wa.addEventListener("click", () => _rt.apply19()), _rt.nt.addEventListener("change", () => _rt.apply19(_rt.nt.value)), _rt.Ma.addEventListener("click", () => _rt.get18()), _rt.Do.addEventListener("keydown", a => {
  a.key === "Enter" && _rt.get18();
}), document.getElementById("tl-bm").addEventListener("click", () => _rt.handle17()), document.getElementById("tl-bm-next").addEventListener("click", () => _rt.process15(1)), document.getElementById("tl-bm-prev").addEventListener("click", () => _rt.process15(-1)), _rt.Ta.addEventListener("click", () => _rt.build18()), _rt.Na.addEventListener("keydown", a => {
  a.key === "Enter" && _rt.build18();
});
function render20(a, b) {
  if (!a) return;
  let val3 = a.getAttribute("data-default") ?? b;
  a.value = String(val3 ?? a.min), a.dispatchEvent(new Event("input", {
    bubbles: true
  }));
}
document.querySelectorAll(".range-reset[data-reset]").forEach(a => {
  a.addEventListener("click", () => render20(document.getElementById(a.dataset.reset), a.dataset.default));
}), document.getElementById("seekReset").addEventListener("click", () => {
  process22(0), handle24(false);
});
var Ul = document.getElementById("expBitrateLabel");
function apply21() {
  let val3 = Number(_rt.Si.value) || 0.08,
    val4 = val3 <= 0.05 ? "Burik Enteng" : val3 <= 0.1 ? "Hemat" : val3 <= 0.2 ? "Rendah" : val3 <= 0.35 ? "Sedang" : val3 <= 0.5 ? "Lumayan" : val3 <= 0.75 ? "Jernih" : val3 <= 1 ? "Makan Memory" : val3 <= 1.25 ? "Boros Memory" : val3 <= 1.5 ? "Ketinggian" : val3 <= 2 ? "Ekstrem" : "File Jumbo";
  Ul.textContent = val4 + ' (' + val3.toFixed(2) + '×)';
}
_rt.Si.addEventListener("input", apply21), apply21();
var me = document.getElementById("expStartSec"),
  he = document.getElementById("expEndSec"),
  Ao = document.getElementById("expStartSecLabel"),
  Co = document.getElementById("expEndSecLabel");
function get21() {
  if (!_rt.val) return;
  let val3 = _rt.val.totalTime / 1000;
  me && (me.max = val3, me.step = Math.max(0.01, val3 / 1000).toFixed(3)), he && (he.max = val3, he.step = Math.max(0.01, val3 / 1000).toFixed(3), he.value = val3), update24();
}
function update24() {
  let val3 = _rt.val && _rt.val.totalTime / 1000 || 0,
    val4 = Number(me?.["value"]) || 0,
    val5 = Number(he?.["value"]) || val3;
  Ao && (Ao.textContent = val4.toFixed(1) + ' s'), Co && (Co.textContent = val5 >= val3 - 0.05 ? "full" : val5.toFixed(1) + ' s'), me && _rt.update8(me), he && _rt.update8(he);
}
me?.["addEventListener"]("input", () => {
  he && Number(me.value) >= Number(he.value) && (me.value = Math.max(0, Number(he.value) - 0.1)), update24();
}), he?.["addEventListener"]("input", () => {
  me && Number(he.value) <= Number(me.value) && (he.value = Math.min(Number(me.max) || 100, Number(me.value) + 0.1)), update24();
}), document.getElementById("expStartReset")?.["addEventListener"]("click", () => {
  me && (me.value = 0, update24());
}), document.getElementById("expEndReset")?.["addEventListener"]("click", () => {
  let val3 = _rt.val && _rt.val.totalTime / 1000 || 100;
  he && (he.value = val3, update24());
});
function build20(a) {
  _rt.val && process22(Math.max(0, Math.min(_rt.val.totalTime, _rt.H + a)));
}

  defineRtProp('os', () => os, v => { os = v; });
  registerRt({ compute18, render18, bind9, get19, build19, handle24, process22, apply20, compute20, get21, build20 });
}
