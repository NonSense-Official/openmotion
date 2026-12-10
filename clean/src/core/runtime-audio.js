import { rt as _rt, registerRt, defineRtProp } from './runtime-shared.js';
import { on } from './easing.js';
import { res, rc, flag } from './geometry.js';

export function initRuntimeAudio() {
function bind2() {
  let audioRows = document.getElementById("audioRows");
  if (!audioRows) return;
  audioRows.innerHTML = '';
  let arr2 = [];
  _rt.val && _rt.val.audio && _rt.val.audio.length ? _rt.val.audio.forEach((a, b) => {
    arr2.push({
      id: a.id || "audio-" + b,
      label: a.label || "Track Audio " + (b + 1),
      src: a.src,
      startTime: a.startTime,
      endTime: a.endTime,
      inTime: a.inTime || 0
    });
  }) : arr2.push({
    id: "main-audio",
    label: "Audio utama",
    src: _rt.kt,
    startTime: 0,
    endTime: _rt.val ? _rt.val.totalTime : 0
  }), arr2.forEach((a, b) => {
    let {
      url: res5,
      name: res6
    } = _rt.obj19(a);
    !_rt.fe.has(a.id) && res6 && _rt.fe.set(a.id, res6);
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
    for (let val3 of _rt.Me) {
      let optionEl = document.createElement("option");
      optionEl.value = val3.name, optionEl.textContent = val3.name, selectEl.appendChild(optionEl);
    }
    selectEl.value = _rt.fe.get(a.id) || _rt.Me[0]?.["name"] || '', selectEl.addEventListener("change", () => {
      let val3 = selectEl.value;
      _rt.fe.set(a.id, val3), _rt.render8(), _rt.handle12({
        force: true
      }), _rt.handle9("[AUDIO] Layer Audio " + (b + 1) + " (\"" + a.label + "\") menggunakan: " + val3);
    });
    let labelEl = document.createElement("label");
    labelEl.className = "btn sm", labelEl.innerHTML = _rt.ut.upload + "<span>Unggah audio baru</span>";
    let inputEl = document.createElement("input");
    inputEl.type = "file", inputEl.accept = "audio/*,video/*", inputEl.hidden = true, inputEl.addEventListener("change", a2 => {
      let val3 = a2.target.files[0];
      a2.target.value = '', val3 && (_rt.fe.set(a.id, val3.name), _rt.handle22(val3), _rt.handle9("[AUDIO] Layer Audio " + (b + 1) + " (\"" + a.label + "\") diganti file: " + val3.name));
    }), labelEl.appendChild(inputEl), divEl.appendChild(divEl2), divEl.appendChild(selectEl), divEl.appendChild(labelEl), audioRows.appendChild(divEl);
  }), _rt.Tn && _rt.bind15(arr2);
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
  let max5 = Math.max(1, c - b),
    set = new Set(),
    fn8 = a2 => {
      if (!(!a2 || !Array.isArray(a2.kfs))) {
        for (let val4 of a2.kfs) Number.isFinite(val4.t) && set.add(Math.round(b + val4.t * max5));
      }
    },
    val3 = a.transform || {};
  fn8(val3.location), fn8(val3.scale), fn8(val3.rotation), fn8(val3.opacity), fn8(a.size), fn8(a.startAngle), fn8(a.endAngle);
  for (let val4 of a.effects || []) for (let val5 of val4.params || []) fn8(val5.channel);
  return [...set].sort((a2, b2) => a2 - b2);
}
function update13(a) {
  let fn8 = a2 => Math.max(0, Math.min(255, Math.round((Number(a2) || 0) * 255))).toString(16).padStart(2, '0');
  return '#' + fn8(a[0]) + fn8(a[1]) + fn8(a[2]) + (a[3] === void 0 ? 'ff' : fn8(a[3]));
}
function build12(a) {
  let val3 = a.fillVideo || a.fillImage || a.src || '';
  if (val3 && _rt.val2 && _rt.val2.images && _rt.val2.images.get) {
    let get23 = _rt.val2.images.get(val3);
    if (get23) return get23;
  }
  return val3 ? '' : a.tag === "camera" ? "camera" : a.tag === "text" ? "text" : get13(a) ? "group" : a.fillColor && a.fillColor.length >= 3 ? update13(a.fillColor) : '';
}
var gi = [],
  nl = 26,
  il = 24;
function handle15(a, b) {
  let val3 = a.getContext && a.getContext('2d');
  if (!val3) return;
  let val4 = a.width,
    val5 = a.height;
  if (val3.clearRect(0, 0, val4, val5), typeof b == "string" && b !== "text" && b !== "group" && b !== "camera" && b.charAt(0) === '#') {
    val3.fillStyle = b, val3.fillRect(0, 0, val4, val5), val3.strokeStyle = "rgba(255,255,255,.2)", val3.strokeRect(2.5, 2.5, val4 - 5, val5 - 5);
    return;
  }
  if (b === "camera") {
    val3.fillStyle = "#2d1607", val3.fillRect(0, 0, val4, val5);
    val3.fillStyle = "#ff9a3c", val3.beginPath();
    val3.roundRect ? val3.roundRect(4, 7, 11, 10, 2) : val3.rect(4, 7, 11, 10);
    val3.fill();
    val3.beginPath(), val3.moveTo(16, 9.5), val3.lineTo(21, 7), val3.lineTo(21, 17), val3.lineTo(16, 14.5), val3.closePath(), val3.fill();
    return;
  }
  if (b === "text" || b === "group") {
    val3.fillStyle = "#1a1f2c", val3.fillRect(0, 0, val4, val5), val3.fillStyle = "#c8d0e8", val3.font = "bold 12px ui-sans-serif, system-ui", val3.textBaseline = "middle", val3.fillText(b === "text" ? 'T' : 'es', b === "text" ? 9 : 6, val5 / 2 + 1);
    return;
  }
  if (!b || typeof b != "object") {
    val3.fillStyle = "#12151d", val3.fillRect(0, 0, val4, val5);
    return;
  }
  let val6 = b.videoWidth || b.naturalWidth || b.width || 0,
    val7 = b.videoHeight || b.naturalHeight || b.height || 0;
  if (!val6 || !val7) {
    val3.fillStyle = "#12151d", val3.fillRect(0, 0, val4, val5);
    return;
  }
  let max5 = Math.max(val4 / val6, val5 / val7),
    val8 = val6 * max5,
    val9 = val7 * max5;
  try {
    val3.drawImage(b, (val4 - val8) / 2, (val5 - val9) / 2, val8, val9);
  } catch {
    val3.fillStyle = "#12151d", val3.fillRect(0, 0, val4, val5);
  }
}
function process13(a) {
  let toLowerCase = (a.fillType || '').toLowerCase(),
    toLowerCase2 = (a.tag || '').toLowerCase();
  return toLowerCase2 === "camera" ? ht.camera : toLowerCase2 === "audio" || toLowerCase === "audio" ? ht.audio : toLowerCase === "image" || toLowerCase === "photo" ? ht.image : toLowerCase === "video" ? ht.video : toLowerCase2 === "text" ? ht.text : toLowerCase2 === "embedscene" ? ht.embedScene : toLowerCase2 === "shape" ? ht.shape : ht.default;
}
var je = 3,
  Bn = false,
  yt = null,
  ri = false,
  te = a => String(a).replace(/[&<>"']/g, a2 => ({
    '&': "&amp;",
    '<': "&lt;",
    '>': "&gt;",
    '\x22': "&quot;",
    '\x27': "&#39;"
  })[a2]),
  Nn = (a, b) => String(a.id || b);
function compute11() {
  return je / 100;
}
function getEl() {
  return document.getElementById("timeline-body");
}
function apply12(a) {
  return !!(_rt.val2 && _rt.val2.hiddenLayers && _rt.val2.hiddenLayers.has(a.id));
}
function get11(a, b) {
  je = Math.min(20, Math.max(0.2, a)), b && (Bn = true);
  let tlZoom = document.getElementById("tl-zoom");
  tlZoom.value = String(je), _rt.update8(tlZoom), document.getElementById("tl-zoom-label").textContent = je.toFixed(1) + 'x', _rt.val && _rt.bind4();
}
function update14() {
  let res5 = getEl();
  if (!_rt.val || !res5 || res5.clientWidth < 160) return false;
  let val3 = res5.clientWidth - dt - 6;
  return Bn = false, get11(val3 / Math.max(1, _rt.val.totalTime / 100), false), true;
}
function build13(a) {
  !_rt.val || !_rt.val2 || !Bn && update14() || (_rt.bind4(), a && _n());
}
function _n() {
  let res5 = getEl();
  if (!res5 || res5.clientWidth < 40) return;
  let val3 = dt + Math.round(_rt.H * compute11());
  (val3 < res5.scrollLeft + dt || val3 > res5.scrollLeft + res5.clientWidth - 16) && (res5.scrollLeft = Math.max(0, val3 - dt - 32));
}
function handle16() {
  let items3 = obj21().layers.map((a, b) => ({
    layer: a,
    key: Nn(a, b)
  })).filter(a => get13(a.layer)).map(a => a.key);
  if (!items3.length) return false;
  let some2 = items3.some(a => !Ie.has(a));
  return items3.forEach(a => {
    some2 ? Ie.add(a) : Ie.delete(a);
  }), _rt.bind4(), some2;
}
function process14(a) {
  let tlGroups = document.getElementById("tl-groups");
  if (!tlGroups) return;
  let items3 = (a || []).filter(get13);
  if (tlGroups.hidden = items3.length === 0, !items3.length) return;
  let every = items3.every((a2, b) => Ie.has(Nn(a2, (a || []).indexOf(a2))));
  tlGroups.textContent = every ? "Tutup Semua Grup" : "Buka Semua Grup", tlGroups.title = every ? "Kembali " + items3.length + " grup ke tampilan ringkas" : "Tampilkan isi " + items3.length + " grup sekaligus", tlGroups.classList.toggle('on', every);
}
function compute12() {
  let layerInfo = document.getElementById("layer-info");
  layerInfo && (layerInfo.innerHTML = "<div class=\"empty\">Ketuk blok layer untuk melihat detail dan preview medianya.</div>");
}
function render11(a) {
  if (_rt.val2) {
    _rt.val2.hiddenLayers || (_rt.val2.hiddenLayers = new Set()), _rt.val2.hiddenLayers.has(a.id) ? _rt.val2.hiddenLayers.delete(a.id) : _rt.val2.hiddenLayers.add(a.id);
    try {
      _rt.handle12();
    } catch {}
    _rt.bind4(), _rt.V = true;
  }
}
function apply13(a, b) {
  yt = a ? Nn(a, b) : null, _rt.val2 && (_rt.val2.debugSelectedLayerId = a ? a.id : null), document.querySelectorAll(".tl-block").forEach(a2 => a2.classList.toggle("tl-selected", yt && a2.dataset.key === yt)), document.querySelectorAll(".tl-label").forEach(a2 => a2.classList.toggle("sel", yt && a2.dataset.key === yt)), document.querySelectorAll(".st-row").forEach(a2 => a2.classList.toggle("st-sel", yt && a2.dataset.key === yt));
  if (a) _rt.bind6(a, b, a.ce || 0); else compute12();
  _rt.V = true;
  try { if (typeof window.omOnLayerSelected === "function") window.omOnLayerSelected(a); } catch (e) {}
}
var be = [],
  kn = [];
function get12() {
  be = [...new Set(be.map(a => Math.round(Number(a) || 0)).filter(a => a >= 0))].sort((a, b) => a - b);
}
function update15() {
  be = (_rt.val && Array.isArray(_rt.val.bookmarks) ? _rt.val.bookmarks : []).slice(), get12();
}
function build14(a) {
  let val3 = a / 1000,
    floor = Math.floor(val3 / 60);
  return floor ? floor + ':' + String(Math.floor(val3 % 60)).padStart(2, '0') + '.' + String(Math.round(val3 % 1 * 100)).padStart(2, '0') : val3.toFixed(2) + 's';
}
function handle17() {
  if (!_rt.val) return false;
  let round = Math.round(_rt.H),
    findIndex = be.findIndex(a => Math.abs(a - round) < 60);
  if (findIndex >= 0) be.splice(findIndex, 1);
  else be.push(round);
  get12();
  if (_rt.val) _rt.val.bookmarks = be.slice();
  bind3();
  _rt.handle9(findIndex >= 0 ? "[BOOKMARK] Penanda " + build14(round) + " dihapus (" + be.length + " tersisa)." : "[BOOKMARK] Penanda " + build14(round) + " dibuat (" + be.length + " total).");
  return true;
}
function jumpPrevKeyframeOrBookmark(layer) {
  if (!_rt.val) return false;
  const points = new Set([0]);
  for (const b of be) points.add(b);
  const l = layer || (typeof _rt.omLayerCur === "function" ? _rt.omLayerCur() : null);
  if (l) {
    points.add(l.startTime || 0);
    if (l.endTime != null) points.add(l.endTime);
    const kfs = sort(l, l.startTime || 0, l.endTime != null ? l.endTime : _rt.val.totalTime);
    for (const k of kfs) points.add(k);
  } else if (_rt.val.layers) {
    for (const lyr of _rt.val.layers) {
      points.add(lyr.startTime || 0);
      if (lyr.endTime != null) points.add(lyr.endTime);
    }
  }
  const sorted = [...points].filter(p => p < _rt.H - 20).sort((a, b) => b - a);
  const target = sorted.length ? sorted[0] : 0;
  _rt.process22(target);
  _n();
  return true;
}
function jumpNextKeyframeOrBookmark(layer) {
  if (!_rt.val) return false;
  const points = new Set([_rt.val.totalTime || 0]);
  for (const b of be) points.add(b);
  const l = layer || (typeof _rt.omLayerCur === "function" ? _rt.omLayerCur() : null);
  if (l) {
    points.add(l.startTime || 0);
    if (l.endTime != null) points.add(l.endTime);
    const kfs = sort(l, l.startTime || 0, l.endTime != null ? l.endTime : _rt.val.totalTime);
    for (const k of kfs) points.add(k);
  } else if (_rt.val.layers) {
    for (const lyr of _rt.val.layers) {
      points.add(lyr.startTime || 0);
      if (lyr.endTime != null) points.add(lyr.endTime);
    }
  }
  const sorted = [...points].filter(p => p > _rt.H + 20).sort((a, b) => a - b);
  const target = sorted.length ? sorted[0] : (_rt.val.totalTime || 0);
  _rt.process22(target);
  _n();
  return true;
}
function process15(a) {
  return a > 0 ? jumpNextKeyframeOrBookmark() : jumpPrevKeyframeOrBookmark();
}
function bind3() {
  let timelineRuler = document.getElementById("timeline-ruler");
  let timelineTracks = document.getElementById("timeline-tracks");
  if (!timelineRuler) return;
  timelineRuler.querySelectorAll(".tl-bm-flag").forEach(a => a.remove());
  if (timelineTracks) timelineTracks.querySelectorAll(".tl-bm-line").forEach(a => a.remove());
  if (!_rt.val) {
    kn = [];
    return;
  }
  let res5 = compute11();
  kn = [];
  for (let val3 of be) {
    let pxLeft = dt + Math.round(val3 * res5);
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "tl-bm-flag", buttonEl.style.left = pxLeft + 'px', buttonEl.dataset.time = build14(val3), buttonEl.dataset.ms = String(val3), buttonEl.title = "Ke " + build14(val3) + " - klik kanan untuk membuang penanda", buttonEl.setAttribute("aria-label", buttonEl.title), buttonEl.addEventListener("click", a => {
      a.stopPropagation(), _rt.process22(val3), _n();
    }), buttonEl.addEventListener("contextmenu", a => {
      a.preventDefault(), a.stopPropagation();
      let indexOf = be.indexOf(val3);
      indexOf >= 0 && be.splice(indexOf, 1);
      if (_rt.val) _rt.val.bookmarks = be.slice();
      bind3();
      _rt.handle9("[BOOKMARK] Penanda " + build14(val3) + " dihapus.");
    }), timelineRuler.appendChild(buttonEl), kn.push(buttonEl);

    if (timelineTracks) {
      let lineEl = document.createElement("div");
      lineEl.className = "tl-bm-line";
      lineEl.style.left = pxLeft + 'px';
      lineEl.dataset.ms = String(val3);
      timelineTracks.appendChild(lineEl);
    }
  }
  render12();
  if (typeof window.omOnBookmarksChanged === "function") window.omOnBookmarksChanged(be, _rt.H);
}
function render12() {
  let hasNear = false;
  for (let n = 0; n < kn.length; n++) {
    let val3 = be[n];
    let isAct = val3 !== void 0 && Math.abs(val3 - _rt.H) < 60;
    kn[n].classList.toggle("active", isAct);
    if (isAct) hasNear = true;
  }
  let timelineTracks = document.getElementById("timeline-tracks");
  if (timelineTracks) {
    timelineTracks.querySelectorAll(".tl-bm-line").forEach(line => {
      let ms = Number(line.dataset.ms);
      line.classList.toggle("active", Math.abs(ms - _rt.H) < 60);
    });
  }
  if (typeof window.omOnPlayheadBookmarkState === "function") window.omOnPlayheadBookmarkState(hasNear, _rt.H);
}
var wo = 0;
function apply14(a) {
  if (!gi.length) return;
  let now = performance.now();
  if (!(!a && now - wo < 250)) {
    wo = now;
    for (let val3 of gi) val3.canvas.isConnected && handle15(val3.canvas, val3.source);
  }
}
function renderWaveformSvgBars(layer, w, h) {
  let bars = [];
  const barSpacing = 4;
  const barWidth = 2.5;
  const count = Math.max(1, Math.floor(w / barSpacing));
  const midY = h / 2;
  let str = (layer.id || "") + (layer.label || "") + (layer.src || "");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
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
    if (!window.__AM_AUDIO_CTX) {
      const ACtx = window.AudioContext || window.webkitAudioContext;
      if (ACtx) window.__AM_AUDIO_CTX = new ACtx();
    }
    const actx = window.__AM_AUDIO_CTX;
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
        if (_rt.bind4) _rt.bind4();
      })
      .catch(() => {});
  } catch (e) {}
}
function bind4() {
  let timelineTracks = document.getElementById("timeline-tracks"),
    timelineInner = document.getElementById("timeline-inner"),
    layersCount = document.getElementById("layers-count");
  if (!timelineTracks || !timelineInner) return;
  update16(), timelineTracks.innerHTML = '';
  let res5 = obj21(),
    val3 = res5.layers;
  if (!val3.length) {
    timelineTracks.innerHTML = "<div class=\"empty\">Scene ini tidak punya layer.</div>", layersCount && (layersCount.textContent = ''), compute12();
    return;
  }
  gi = [];
  let val4 = _rt.val.totalTime || 1;
  layersCount && (layersCount.textContent = val3.length + " layer" + (Te.length ? " (scene " + Te.length + ')' : '')), _rt.val2 && !_rt.val2.hiddenLayers && (_rt.val2.hiddenLayers = new Set());
  let res6 = compute11(),
    max5 = Math.max(160, Math.round(val4 * res6));
  timelineInner.style.width = dt + max5 + 'px';
  let reverse = [...val3].reverse(),
    val5 = null;
  function bind5(a, b, c, d) {
    let res7 = Nn(a, b),
      res8 = apply12(a),
      val6 = res7 === yt;
    val6 && (val5 = {
      layer: a,
      xmlIndex: b
    }), a.ce = d;
    let divEl = document.createElement("div");
    divEl.className = "tl-track" + (c > 0 ? " tl-sub-track" : '');
    divEl.__layer = a;
    let divEl2 = document.createElement("div");
    divEl2.className = "tl-label" + (res8 ? " tl-hidden" : '') + (val6 ? " sel" : '') + (c > 0 ? " tl-sub-label" : ''), divEl2.dataset.key = res7, divEl2.title = a.label || a.id || "Layer " + (b + 1), c > 0 && (divEl2.style.paddingLeft = c * 14 + 'px');
    let buttonEl = document.createElement("button");
    if (buttonEl.type = "button", buttonEl.className = "tl-eye" + (res8 ? " off" : ''), buttonEl.setAttribute("aria-label", res8 ? "Tampilkan layer" : "Sembunyikan layer"), buttonEl.innerHTML = res8 ? _rt.ut.eyeOff : _rt.ut.eye, buttonEl.addEventListener("click", a2 => {
      a2.stopPropagation(), render11(a);
    }), divEl2.appendChild(buttonEl), get13(a)) {
      let has = Ie.has(res7),
        buttonEl2 = document.createElement("button");
      buttonEl2.type = "button", buttonEl2.className = "tl-chev" + (has ? '' : " closed"), buttonEl2.textContent = has ? '▾' : '▸', buttonEl2.title = has ? "Tutup isi grup" : "Lihat isi grup", buttonEl2.setAttribute("aria-label", buttonEl2.title), buttonEl2.addEventListener("click", a2 => {
        a2.stopPropagation(), apply15(res7);
      }), divEl2.appendChild(buttonEl2);
    }
    let spanEl = document.createElement("span");
    spanEl.className = "tl-thumb", spanEl.title = "Lihat isi layer di posisi ini";
    if (a.tag === "audio") {
      spanEl.innerHTML = `<img src="./icons/ac_ic_audio.svg" style="width:18px;height:18px;filter:brightness(0) invert(1) drop-shadow(0 0 2px #00ffa8);" alt="Audio">`;
      spanEl.addEventListener("click", a2 => {
        a2.stopPropagation(), _rt.apply13(a, b), _rt.process22(val7);
      });
    } else {
      let canvasEl = document.createElement("canvas");
      canvasEl.width = nl, canvasEl.height = il, spanEl.appendChild(canvasEl);
      let res9 = build12(a);
      handle15(canvasEl, res9), res9 && typeof res9 == "object" && (canvasEl.dataset.thumb = "live", gi.push({
        canvas: canvasEl,
        source: res9
      })), spanEl.addEventListener("click", a2 => {
        a2.stopPropagation(), _rt.apply13(a, b), _rt.process22(val7);
      });
    }
    divEl2.appendChild(spanEl);
    let spanEl2 = document.createElement("span");
    spanEl2.textContent = a.label || a.id || 'L' + (b + 1), divEl2.appendChild(spanEl2);
    let divEl3 = document.createElement("div");
    divEl3.className = "tl-canvas-area", divEl3.style.width = max5 + 'px';
    let val7 = d + (a.startTime || 0),
      val8 = d + (a.endTime || val4),
      max6 = Math.max(0, val8 - val7),
      round = Math.round(val7 * res6),
      max7 = Math.max(4, Math.round(max6 * res6)),
      res10 = process13(a),
      divEl4 = document.createElement("div");
    divEl4.className = "tl-block" + (res8 ? " tl-hidden-block" : '') + (val6 ? " tl-selected" : '') + (c > 0 ? " tl-sub-block" : '') + (a.tag === "audio" ? " tl-audio-block" : ''), divEl4.dataset.key = res7;
    let val9 = c > 0 ? res10.bg + 'bb' : res10.bg;
    divEl4.style.cssText = "left:" + round + "px;width:" + max7 + "px;background:" + val9 + ";color:" + res10.text + ';';
    let setDrop = a2 => {
        if (!a2 || !a2.dataTransfer || ![...a2.dataTransfer.types].includes("Files")) return;
        a2.preventDefault(), a2.dataTransfer.dropEffect = "copy", divEl.classList.add("tl-drop");
      },
      clearDrop = () => divEl.classList.remove("tl-drop"),
      dropReplace = a2 => {
        clearDrop(), _rt.vn = 0, document.body.classList.remove("dragging");
        if (!a2 || !a2.dataTransfer) return;
        let files2 = [...(a2.dataTransfer.files || [])];
        if (!files2.length || a.fillType !== "media") return;
        let uri2 = a.fillVideo || a.fillImage,
          slot2 = (_rt.val.media || []).find(a3 => a3.uri === uri2);
        if (!slot2) return;
        a2.preventDefault(), a2.stopPropagation(), _rt.replaceMediaForLayer(a, files2[0]);
      };
    for (let el of [divEl, divEl2, divEl4, spanEl]) el.addEventListener("dragover", setDrop), el.addEventListener("dragleave", clearDrop), el.addEventListener("drop", dropReplace);
    let val10 = a.label || a.id || '';
    if (a.tag === "audio") {
      let durSec = Math.max(0, ((a.endTime || 0) - (a.startTime || 0)) / 1000);
      let mins = Math.floor(durSec / 60);
      let secs = Math.floor(durSec % 60);
      let timeStr = (mins < 10 ? "0" : "") + mins + ":" + (secs < 10 ? "0" : "") + secs;
      divEl4.innerHTML = `
        <div class="tl-audio-header">
          <span class="tl-audio-title">${te(val10)}</span>
          <span class="tl-audio-dur">[${timeStr}]</span>
        </div>
        <svg class="tl-audio-waveform-svg" viewBox="0 0 ${Math.max(50, max7)} 28" preserveAspectRatio="none">
          ${renderWaveformSvgBars(a, Math.max(50, max7), 28)}
        </svg>
      `;
      divEl4.title = `${val10} [${timeStr}]`;
      let { url: aUrl } = _rt.obj19(a);
      if (aUrl && !a.peaks) decodeAudioPeaks(a, aUrl);
    } else {
      max7 > 28 ? divEl4.textContent = val10 : divEl4.title = val10;
    }
    let res11 = sort(a, val7, val8),
      val11 = res11.length > 60 ? res11.filter((a2, b2) => b2 % Math.ceil(res11.length / 60) === 0) : res11;
    for (let val12 of val11) {
      let val13 = Math.round((val12 - d) * res6) - round;
      if (val13 < 0 || val13 > max7) continue;
      let iEl = document.createElement('i');
      iEl.className = "tl-kf" + (val12 <= val7 || val12 >= val8 ? " tl-kf-edge" : ''), iEl.style.left = val13 + 'px', divEl4.appendChild(iEl);
    }
    let dragBase0 = d,
      dragStart0 = a.startTime || 0,
      dragEnd0 = a.endTime != null ? a.endTime : (_rt.val.totalTime || 0),
      mkEdge = (cls, side) => {
        let edgeEl = document.createElement("i");
        edgeEl.className = "tl-edge " + cls;
        edgeEl.title = side === "r" ? "Geser akhir layer" : "Geser awal layer";
        edgeEl.addEventListener("click", ev2 => ev2.stopPropagation());
        edgeEl.addEventListener("pointerdown", ev2 => {
          if (ev2.button != null && ev2.button !== 0) return;
          ev2.preventDefault(), ev2.stopPropagation();
          try { edgeEl.setPointerCapture(ev2.pointerId); } catch {}
          let snapBefore = _rt.sceneSnapshot();
          let x0 = ev2.clientX, scale0 = compute11(), s0 = a.startTime || dragStart0,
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
            _rt.pushUndo(snapBefore);
            _rt.V = true;
            _rt.omExtendTotal(Math.max(a.startTime || 0, a.endTime || 0));
            _rt.handle9("[EDIT] Layer \"" + (a.label || a.id) + "\" durasi " + Math.round(s0) + "→" + Math.round(e0) + " ms  (" + Math.round(a.startTime) + "–" + Math.round(a.endTime) + " ms)");
            _rt.bind4(), _rt.val2 && _rt.val2.renderAt(_rt.H);
          };
          window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp), window.addEventListener("pointercancel", onUp);
        }, { passive: false });
        return edgeEl;
      };
    divEl4.appendChild(mkEdge("tl-edge-l", "l")), divEl4.appendChild(mkEdge("tl-edge-r", "r"));
    divEl4.addEventListener("pointerdown", ev2 => {
      if (ev2.button != null && ev2.button !== 0) return;
      if (ev2.target && ev2.target.classList && ev2.target.classList.contains("tl-edge")) return;
      let snapT = _rt.sceneSnapshot(), x0 = ev2.clientX, scaleT = compute11(),
        s0 = a.startTime || 0, e0 = a.endTime != null ? a.endTime : (_rt.val.totalTime || 0), moved = false;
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
        _rt.pushUndo(snapT), _rt.V = true;
        _rt.omExtendTotal(Math.max(a.startTime || 0, a.endTime || 0));
        _rt.handle9("[EDIT] Layer \"" + (a.label || a.id) + "\" dipindah ke " + Math.round(a.startTime) + " ms");
        _rt.bind4(), _rt.val2 && _rt.val2.renderAt(_rt.H);
      };
      window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp);
    }, { passive: false });
    divEl2.addEventListener("pointerdown", ev2 => {
      if (ev2.button != null && ev2.button !== 0) return;
      if (ev2.target && ev2.target.closest && ev2.target.closest("button, .tl-thumb, .tl-edge")) return;
      let snapT = _rt.sceneSnapshot(), y0 = ev2.clientY, active = false;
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
        let arr = _rt.findParentArray(a);
        if (!arr || arr.length < 2) return;
        let rows = [...document.querySelectorAll(".tl-track")].filter(r => r.__layer && _rt.findParentArray(r.__layer) === arr && r !== divEl);
        if (!rows.length) return;
        let pos = 0;
        for (; pos < rows.length; pos++) {
          let rc = rows[pos].getBoundingClientRect();
          if (m.clientY < rc.top + rc.height / 2) break;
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
        _rt.pushUndo(snapT), arr.splice(0, arr.length, ...newArr), _rt.V = true;
        _rt.handle9("[EDIT] Layer \"" + (a.label || a.id) + "\" urutan " + (oldIdx + 1) + " → " + (newIdx + 1));
        _rt.bind4(), _rt.val2 && _rt.val2.renderAt(_rt.H);
      };
      window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp);
    }, { passive: false });
    divEl4.addEventListener("dblclick", ev3 => {
      if (ev3.target && ev3.target.classList && ev3.target.classList.contains("tl-edge")) return;
      if (get13(a)) {
        ev3.preventDefault(), compute13(a);
      }
    });
    divEl2.addEventListener("dblclick", ev3 => {
      if (ev3.target && ev3.target.closest && ev3.target.closest("button, .tl-thumb")) return;
      if (get13(a)) {
        ev3.preventDefault(), compute13(a);
      }
    });
    res11.length && (divEl4.title = val10 + " - " + res11.length + " keyframe"), divEl4.addEventListener("click", () => _rt.apply13(a, b)), divEl2.addEventListener("click", () => {
      _rt.apply13(a, b), _rt.process22(val7);
    }), divEl3.appendChild(divEl4), divEl.appendChild(divEl2), divEl.appendChild(divEl3), timelineTracks.appendChild(divEl), get13(a) && Ie.has(res7) && [...a.scene.layers].reverse().forEach((a2, b2) => {
      let val12 = a.scene.layers.length - 1 - b2;
      bind5(a2, val12, c + 1, val7);
    });
  }
  reverse.forEach((a, b) => {
    let val6 = val3.length - 1 - b;
    bind5(a, val6, 0, res5.offsetMs);
  }), handle19(), bind3(), apply14(), val5 ? _rt.bind6(val5.layer, val5.xmlIndex) : compute12();
}
var Te = [],
  Ie = new Set();
function obj21() {
  if (!_rt.val) return {
    scene: null,
    layers: [],
    offsetMs: 0
  };
  let n = 0,
    val3 = _rt.val;
  for (let val4 of Te) if (n += val4.layer.startTime || 0, val3 = val4.layer.scene, !val3) break;
  return {
    scene: val3,
    layers: val3 && val3.layers || [],
    offsetMs: n
  };
}
function handle18() {
  _rt.bind4();
}
function join() {
  let arr2 = [_rt.val && _rt.val.title || "Proyek"];
  for (let val3 of Te) arr2.push(val3.layer.label || val3.layer.id || "Scene");
  return arr2.join(" › ");
}
function compute13(a) {
  !a || !a.scene || (a.scene.Sn = a.label || a.id || "Scene", Te.push({
    layer: a
  }), handle18());
}
function render13() {
  Te.length && (Te.pop(), handle18());
}
function apply15(a) {
  Ie.has(a) ? Ie.delete(a) : Ie.add(a), _rt.bind4();
}
function get13(a) {
  let val3 = a && a.scene;
  const tag = (a && a.tag || '').toLowerCase();
  return (tag === "embedscene" || tag === "group") && !!val3 && Array.isArray(val3.layers);
}
function update16() {
  let sceneTreeList = document.getElementById("scene-tree-list"),
    sceneTreeBreadcrumb = document.getElementById("scene-tree-breadcrumb"),
    sceneTreeUp = document.getElementById("scene-tree-up");
  if (!sceneTreeList || !sceneTreeBreadcrumb || !sceneTreeUp) return;
  sceneTreeBreadcrumb.textContent = join(), sceneTreeBreadcrumb.title = sceneTreeBreadcrumb.textContent, sceneTreeUp.style.display = Te.length ? '' : "none", sceneTreeUp.onclick = render13;
  let sceneTreePanel = document.getElementById("scene-tree-panel"),
    res5 = obj21(),
    val3 = Te.length > 0 || res5.layers.some(get13);
  if (sceneTreePanel && (sceneTreePanel.style.display = val3 ? '' : "none"), process14(res5.layers), sceneTreeList.innerHTML = '', !_rt.val) {
    sceneTreeList.innerHTML = "<div class=\"st-empty\">Belum ada scene.</div>";
    return;
  }
  if (!res5.layers.length) {
    sceneTreeList.innerHTML = "<div class=\"st-empty\">Scene ini tidak punya layer.</div>";
    return;
  }
  let val4 = res5.layers;
  [...val4].reverse().forEach((a, b) => bind5(sceneTreeList, a, res5.offsetMs, 0, val4.length - 1 - b));
}
function bind5(a, b, c, d, arg) {
  let res5 = Nn(b, arg),
    val3 = c + (b.startTime || 0);
  b.ce = c;
  let res6 = get13(b),
    res7 = apply12(b),
    has = Ie.has(res5),
    divEl = document.createElement("div");
  divEl.className = "st-row" + (d > 0 ? " st-sub-row" : '') + (res5 === yt ? " st-sel" : ''), divEl.dataset.key = res5;
  for (let n = 0; n < d; n++) {
    let divEl3 = document.createElement("div");
    divEl3.className = "st-indent-line", divEl.appendChild(divEl3);
  }
  let buttonEl = document.createElement("button");
  buttonEl.type = "button", buttonEl.className = "st-chevron" + (res6 ? has ? " open" : '' : " leaf"), buttonEl.textContent = '▶', res6 && (buttonEl.title = has ? "Tutup isi scene" : "Lihat isi scene", buttonEl.addEventListener("click", a2 => {
    a2.stopPropagation(), apply15(res5);
  })), divEl.appendChild(buttonEl);
  let divEl2 = document.createElement("div");
  divEl2.className = "st-icon", divEl2.style.background = process13(b).bg, divEl.appendChild(divEl2);
  let spanEl = document.createElement("span");
  spanEl.className = "st-name", spanEl.textContent = b.label || b.id || "Layer " + (arg + 1), spanEl.title = spanEl.textContent, divEl.appendChild(spanEl);
  let spanEl2 = document.createElement("span");
  if (spanEl2.className = "st-tag", spanEl2.textContent = res6 ? "Scene " + b.scene.layers.length : b.tag || b.fillType || '?', divEl.appendChild(spanEl2), res6) {
    let buttonEl3 = document.createElement("button");
    buttonEl3.type = "button", buttonEl3.className = "st-open-btn", buttonEl3.textContent = "Buka", buttonEl3.title = "Masuk ke scene ini", buttonEl3.addEventListener("click", a2 => {
      a2.stopPropagation(), compute13(b);
    }), divEl.appendChild(buttonEl3);
  }
  let buttonEl2 = document.createElement("button");
  if (buttonEl2.type = "button", buttonEl2.className = "st-eye" + (res7 ? '' : " on"), buttonEl2.title = res7 ? "Tampilkan layer" : "Sembunyikan layer", buttonEl2.innerHTML = res7 ? _rt.ut.eyeOff : _rt.ut.eye, buttonEl2.addEventListener("click", a2 => {
    a2.stopPropagation(), render11(b);
  }), divEl.appendChild(buttonEl2), divEl.addEventListener("click", () => {
    _rt.apply13(b, arg), _rt.process22(val3);
  }), a.appendChild(divEl), res6 && has) {
    let val4 = b.scene.layers;
    [...val4].reverse().forEach((a2, b2) => bind5(a, a2, val3, d + 1, val4.length - 1 - b2));
  }
}
function handle19() {
  let timelineRulerCanvas = document.getElementById("timeline-ruler-canvas");
  if (!timelineRulerCanvas || !_rt.val) return;
  let val3 = _rt.val.totalTime || 1,
    res5 = compute11(),
    max5 = Math.max(160, Math.round(val3 * res5)),
    min = Math.min(2, window.devicePixelRatio || 1);
  timelineRulerCanvas.width = Math.round(max5 * min), timelineRulerCanvas.height = Math.round(26 * min), timelineRulerCanvas.style.width = max5 + 'px';
  let ctx = timelineRulerCanvas.getContext('2d');
  ctx.setTransform(min, 0, 0, min, 0, 0), ctx.fillStyle = "#0f1117", ctx.fillRect(0, 0, max5, 26);
  let n = 30000;
  for (let val4 of [100, 200, 500, 1000, 2000, 5000, 10000, 30000]) if (val4 * res5 >= 48) {
    n = val4;
    break;
  }
  ctx.font = "10px ui-monospace, Menlo, monospace", ctx.textBaseline = "top";
  for (let n3 = 0; n3 <= val3; n3 += n) {
    let round = Math.round(n3 * res5);
    ctx.fillStyle = "#343b4d", ctx.fillRect(round, 16, 1, 10), ctx.fillStyle = "#8c93a7";
    let val4 = n3 >= 60000 ? Math.floor(n3 / 60000) + 'm' + String(Math.round(n3 % 60000 / 1000)).padStart(2, '0') + 's' : (n3 / 1000).toFixed(n < 1000 ? 1 : 0) + 's';
    ctx.fillText(val4, round + 3, 4);
  }
}
function process16() {
  if (!_rt.val) return;
  let tlPlayhead = document.getElementById("tl-playhead"),
    tlCap = document.getElementById("tl-cap"),
    res5 = getEl();
  if (!tlPlayhead || !tlCap || !res5) return;
  render12(), apply14();
  let val3 = dt + Math.round(_rt.H * compute11());
  tlPlayhead.style.left = val3 + 'px', tlCap.style.left = val3 + 'px', _rt.flag2 && !ri && _n();
}
function items(a) {
  return (a.effects || []).map(a2 => {
    let val3 = _rt.Vt.get(a2.id) || null;
    return {
      name: val3 && val3.name || a2.shortId || String(a2.id).split('.').pop(),
      state: a2.hidden ? "mati" : _rt.val2 && _rt.val2.failedEffects && _rt.val2.failedEffects.has(a2.id) ? "dilewati" : '',
      definition: val3,
      params: a2.params || []
    };
  });
}
function render14(a, b, c) {
  if (!a || !a.channel) return '';
  let val3 = b && b.params.find(a2 => a2.id === a.id),
    res5 = res(a.channel, c),
    val4 = a.dataType || val3 && val3.type || '',
    val5;
  return val4 === "color" ? val5 = '#' + res5.slice(0, 4).map(a2 => Math.round(Math.max(0, Math.min(255, a2 * 255))).toString(16).padStart(2, '0')).join('') : val4 === "bool" ? val5 = res5[0] >= 0.5 ? 'ya' : "tidak" : val5 = res5.filter(a2 => Number.isFinite(a2)).map(a2 => Math.abs(a2) >= 100 ? a2.toFixed(0) : a2.toFixed(2)).join(', '), (val3 && val3.label ? val3.label : a.id) + ' ' + val5;
}
var li = [],
  bn = null,
  Ya = 0;

  defineRtProp('dt', () => dt, v => { dt = v; });
  defineRtProp('gi', () => gi, v => { gi = v; });
  defineRtProp('je', () => je, v => { je = v; });
  defineRtProp('Bn', () => Bn, v => { Bn = v; });
  defineRtProp('yt', () => yt, v => { yt = v; });
  defineRtProp('ri', () => ri, v => { ri = v; });
  defineRtProp('te', () => te, v => { te = v; });
  defineRtProp('be', () => be, v => { be = v; });
  defineRtProp('Te', () => Te, v => { Te = v; });
  defineRtProp('Ie', () => Ie, v => { Ie = v; });
  defineRtProp('li', () => li, v => { li = v; });
  defineRtProp('bn', () => bn, v => { bn = v; });
  defineRtProp('Ya', () => Ya, v => { Ya = v; });
  registerRt({ bind2, process13, compute11, apply12, get11, build13, _n, handle16, render11, apply13, get12, update15, handle17, jumpPrevKeyframeOrBookmark, jumpNextKeyframeOrBookmark, process15, bind3, decodeAudioPeaks, bind4, obj21, handle18, compute13, render13, get13, process16, render14, join });
  registerRt({ items });
}
