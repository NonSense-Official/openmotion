import { rt as _rt, registerRt, defineRtProp } from './runtime-shared.js';
import { on } from './easing.js';
import { _s, build4, handle4, $t, Vi, Os } from './geometry.js';

export function initRuntimeControls() {
var Hl = [["Spasi", "putar / jeda"], ["<- / ->", "mundur / maju 1 frame (Shift 1 detik, Ctrl 10 detik)"], ["Home / End", "ke awal / akhir"], ["+ / -", "zoom timeline"], ['L', "loop"], ['F', "gulir timeline ke playhead"], ['R', "reset posisi ke 0"], ['M', "bisukan suara layer"], ['B', "pasang / buang penanda (bookmark) di posisi ini"], ["N / Shift+N", "lompat ke penanda berikutnya / sebelumnya"]];
{
  let shortcutRows = document.getElementById("shortcutRows");
  shortcutRows && (shortcutRows.innerHTML = Hl.map(([a, a2]) => "<tr><td><kbd>" + _rt.te(a) + "</kbd></td><td>" + _rt.te(a2) + "</td></tr>").join(''));
}
function handle26(a) {
  if (a.ctrlKey || a.metaKey || a.altKey) return;
  let val3 = a.target,
    val4 = val3 && val3.tagName;
  if (["INPUT", "SELECT", "TEXTAREA", "DIALOG", "BUTTON"].includes(val4) || val3 && val3.isContentEditable || _rt.se || !_rt.val) return;
  let val5 = 1000 / (_rt.val.fps || 30),
    val6 = a.shiftKey ? 1000 : a.ctrlKey || a.metaKey ? 10000 : val5;
  switch (a.key) {
    case ' ':
    case "Spacebar":
      a.preventDefault(), _rt.handle24(!_rt.flag2);
      break;
    case "ArrowLeft":
      a.preventDefault(), _rt.handle24(false), _rt.build20(-val6);
      break;
    case "ArrowRight":
      a.preventDefault(), _rt.handle24(false), _rt.build20(val6);
      break;
    case "Home":
      a.preventDefault(), _rt.build20(-_rt.H);
      break;
    case "End":
      a.preventDefault(), _rt.process22(_rt.val.totalTime);
      break;
    case '+':
    case '=':
      a.preventDefault(), _rt.get11(_rt.je * 1.5, true);
      break;
    case '-':
    case '_':
      a.preventDefault(), _rt.get11(_rt.je / 1.5, true);
      break;
    case 'l':
    case 'L':
      a.preventDefault(), _rt.ai.click();
      break;
    case 'b':
    case 'B':
      _rt.handle17();
      break;
    case 'n':
    case 'N':
      _rt.process15(a.shiftKey ? -1 : 1);
      break;
    case 'f':
    case 'F':
      a.preventDefault(), _rt.Bn = false, _rt.build13(true);
      break;
    case 'r':
    case 'R':
      a.preventDefault(), _rt.handle24(false), _rt.process22(0);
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
window.addEventListener("keydown", handle26), _rt.Ze.addEventListener("click", () => _rt.compute20()), _rt.Ea.addEventListener("click", () => {
  _rt.De = true;
}), _rt.Dt.addEventListener("change", () => {
  _rt.Pc.style.display = _rt.Dt.value === "custom" ? '' : "none", _rt.Dt.value === "custom" && (_rt.Io.value = String(_rt.apply20()));
}), _rt.jt.addEventListener("input", () => _rt.compute8(Number(_rt.jt.value), true)), _rt.jt.addEventListener("change", () => _rt.compute8(Number(_rt.jt.value), false)), _rt.tt.addEventListener("change", () => _rt.compute8(_rt.Q, false)), document.getElementById("videoAudioMute")?.["addEventListener"]("change", a => {
  _rt.build16(), _rt.handle9("[AUDIO] Suara video layer: " + (a.target.checked ? "Unmuted (suara video aktif)" : "Muted (di-bisu)") + (_rt.bt ? " - suara project tetap dari layer video" : ''));
}), _rt.Fc.addEventListener("click", () => {
  if (!_rt.D || !Number.isFinite(_rt.D.duration) || _rt.D.duration <= 0) {
    _rt.handle9("[SYNC] Durasi file audio belum terbaca; tunggu audio siap dulu.");
    return;
  }
  let res5 = _rt.handle10(),
    val3 = _rt.D.duration * 1000;
  _rt.compute8(val3 / res5, true), _rt.render9(), _rt.handle9("[SYNC] Dicocokkan: file " + (val3 / 1000).toFixed(2) + "s -> project " + (res5 / 1000).toFixed(2) + "s, kecepatan audio " + _rt.Q.toFixed(3) + 'x');
}), _rt.lo.addEventListener("input", () => {
  _rt.lt = Number(_rt.lo.value), _rt.Rc.textContent = '' + (_rt.lt > 0 ? '+' : '') + _rt.lt + " ms", _rt.process10(), _rt.build19(_rt.H), _rt.V = true;
}), document.getElementById("restart").addEventListener("click", () => {
  _rt.process22(0);
}), _rt.ai.addEventListener("click", () => {
  _rt.et = !_rt.et, _rt.ai.classList.toggle('on', _rt.et), _rt.ai.title = _rt.et ? "Ulangi otomatis: nyala" : "Ulangi otomatis: mati", _rt.Oc.textContent = _rt.et ? "Loop" : "Loop mati";
}), _rt.Ee.addEventListener("pointerdown", () => {
  _rt.Rn = true;
}), _rt.Ee.addEventListener("pointerup", () => {
  _rt.Rn = false;
}), _rt.Ee.addEventListener("pointercancel", () => {
  _rt.Rn = false;
}), window.addEventListener("pointerup", () => {
  _rt.Rn = false;
}), _rt.Ee.addEventListener("input", () => {
  _rt.process22(Number(_rt.Ee.value));
}), _rt.gt.addEventListener("input", () => {
  _rt.val2.mediaScale = Number(_rt.gt.value), _rt.Cc.textContent = Number(_rt.gt.value).toFixed(2) + 'x', _rt.V = true;
}), _rt.si.addEventListener("change", () => {
  _rt.val2.sizeScale = _rt.si.value === "auto" ? _rt.val2.autoSizeScale : Number(_rt.si.value), _rt.handle9("[SCENE] Ukuran kotak layer: x" + _rt.val2.sizeScale + (_rt.val2.sizeScale === 2 ? " -> size XML dikali 2, jadi layer yang size-nya setengah layar akan menutupi seluruh layar (efek tile/mirror jadi tidak kelihatan)." : " -> size XML dipakai apa adanya, jadi kotak layer setengah layar kalau size = setengah comp (efek tile/mirror kelihatan).") + " Kalau hasilnya tidak sama dengan AM, tukar pilihannya."), _rt.V = true;
}), document.getElementById("debugModeToggle")?.["addEventListener"]("change", a => {
  if (_rt.val2) {
    if (_rt.val2.debugMode = a.target.checked, !a.target.checked && _rt.Re) {
      let ctx = _rt.Re.getContext('2d');
      ctx && ctx.clearRect(0, 0, _rt.Re.width, _rt.Re.height);
    }
    _rt.V = true, _rt.handle9("[DEBUG] Mode Debug Visual: " + (_rt.val2.debugMode ? "AKTIF (border hijau/merah)" : "NONAKTIF"));
  }
});
function process24(a) {
  _rt.Ge = _rt.apply10(), _rt.Gt.value === "custom" && !a && (_rt.Ti.value = String(_rt.Ge)), _rt.it = 0, _rt.It.length = 0, _rt.handle9("[PERF] Target FPS: " + _rt.Ge + (_rt.Gt.value === "custom" ? " (custom)" : ''));
}
_rt.Gt.addEventListener("change", () => {
  _rt.$c.style.display = _rt.Gt.value === "custom" ? '' : "none", process24(false);
}), _rt.Ti.addEventListener("input", () => {
  _rt.Ge = _rt.apply10();
}), _rt.Ti.addEventListener("change", () => process24(true)), _rt.Ot.addEventListener("change", () => {
  _rt.val2.effectsEnabled = _rt.Ot.checked, _rt.handle9("[PERF] Rantai efek: " + (_rt.Ot.checked ? 'ON' : "OFF")), _rt.V = true;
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
function compute21() {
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
  if (st.style.display = "block", !a || !_rt.val2) {
    pn.innerHTML = "<div>Pilih layer pada timeline untuk inspect efek & transform.</div>";
    return;
  }
  let val3, val4;
  try {
    let max5 = Math.max(0, _rt.H - (a.ce || 0)),
      x = _rt.val2.X(a, max5);
    val3 = _rt.val2.te(a, x ?? 0, max5 / 1000);
    let se2 = _rt.val2.se(a, a.N || _rt.val);
    val4 = _rt.val2.fe(a, se2);
  } catch (val12) {
    pn.innerHTML = "<div style=\"color:#ff8a8a;\">Gagal baca state layer: " + _rt.te(String(val12.message || val12)) + "</div>";
    return;
  }
  let val5 = val3.transform?.["location"] || {
      x: 0,
      y: 0
    },
    val6 = val3.transform?.["scale"] || {
      x: 1,
      y: 1
    },
    val7 = val3.transform?.["angle"] ?? 0,
    val8 = val3.alpha ?? 1,
    val9 = val4?.[0] ?? '?',
    val10 = val4?.[1] ?? '?',
    val11 = "<div style=\"border-bottom:1px solid rgba(255,255,255,0.15); padding-bottom:4px;\">\n        <strong style=\"color:var(--accent);\">" + _rt.te(a.label || a.id) + "</strong> (" + _rt.te(a.tag || "layer") + ")\n        <br><span style=\"color:#aaa;\">Ukuran Content:</span> " + val9 + 'x' + val10 + " px\n        <br><span style=\"color:#aaa;\">Opacity:</span> " + (val8 * 100).toFixed(0) + "%\n        <br><span style=\"color:#aaa;\">Posisi:</span> (" + val5.x.toFixed(1) + ', ' + val5.y.toFixed(1) + ") | Rotasi: " + val7.toFixed(1) + "°\n        <br><span style=\"color:#aaa;\">Skala:</span> (" + val6.x.toFixed(2) + ', ' + val6.y.toFixed(2) + ")\n    </div>";
  val11 += "<div style=\"font-weight:bold; margin-top:4px; color:#a793ff;\">Rantai Efek & Status:</div>", !a.effects || !a.effects.length ? val11 += "<div style=\"color:#888;\">(Layer ini tidak memiliki efek)</div>" : a.effects.forEach((a2, b) => {
    let get23 = _rt.Vt.get(a2.id),
      val12 = a2.disabled || a2.hidden === true || a2.hidden === "true",
      val13 = get23 && get23.name || a2.id;
    val11 += "<div style=\"background:rgba(255,255,255,0.06); padding:4px 6px; border-radius:4px; margin-top:2px; display:flex; justify-content:space-between; align-items:center;\">\n                <div>\n                    <span style=\"color:" + (val12 ? "#ff8a8a" : "#79dc98") + ";\">" + (val12 ? "OFF" : 'ON') + "</span>\n                    <strong>#" + (b + 1) + ' ' + _rt.te(val13) + "</strong>\n                </div>\n                <button type=\"button\" class=\"btn sm dbg-fx-btn\" data-fx-idx=\"" + b + "\" style=\"min-height:22px; padding:0 6px; font-size:10px;\">" + (val12 ? "Aktifkan" : "Matikan") + "</button>\n            </div>";
  }), pn.innerHTML = val11, pn.querySelectorAll(".dbg-fx-btn").forEach(a2 => {
    a2.addEventListener("click", a3 => {
      let number = Number(a3.target.dataset.fxIdx);
      if (a.effects && a.effects[number]) {
        let val12 = a.effects[number].disabled || a.effects[number].hidden === true || a.effects[number].hidden === "true";
        a.effects[number].disabled = !val12, a.effects[number].hidden = !val12, _rt.V = true, _t(a), _rt.bind6(a, _rt.Ya || 0, a.ce || 0);
      }
    });
  });
}
oe?.["addEventListener"]("change", () => {
  if (_rt.handle9("[DEBUG] Mode Debug Visual & Inspector: " + (oe.checked ? 'ON' : "OFF")), _rt.val2 && (_rt.val2.debugMode = oe.checked), !oe.checked && _rt.Re) {
    let ctx = _rt.Re.getContext('2d');
    ctx && ctx.clearRect(0, 0, _rt.Re.width, _rt.Re.height);
  }
  _rt.V = true, _rt.bn ? (_t(_rt.bn), _rt.bind6(_rt.bn, _rt.Ya, _rt.bn.ce || 0)) : st && (st.style.display = oe.checked ? "block" : "none");
}), _rt.ka.addEventListener("change", () => {
  _rt.val2.setResolution(Number(_rt.ka.value)), _rt.Mi.textContent = _rt.val2.workWidth + 'x' + _rt.val2.workHeight + " (canvas " + _rt.re.width + 'x' + _rt.re.height + ')', _rt.getPos(), _rt.V = true;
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
    store: "am.forceWebGL1",
    def: false,
    reload: true
  }, {
    key: "engineAntialias",
    label: "Antialias kanvas",
    kind: "bool",
    store: "am.engineAntialias",
    def: false,
    reload: true
  }, {
    key: "engineOpaque",
    label: "Kanvas opaque (tanpa alpha)",
    kind: "bool",
    store: "am.engineOpaque",
    def: false,
    reload: true
  }, {
    key: "enginePower",
    label: "Power preference GPU",
    kind: "select",
    store: "am.enginePower",
    options: ["high-performance", "low-power", "default"],
    def: "high-performance",
    reload: true
  }];
function render21(a) {
  try {
    return localStorage.getItem(a.store);
  } catch {
    return null;
  }
}
function apply22(a, b) {
  try {
    localStorage.setItem(a.store, b);
  } catch {}
}
function get22(a) {
  if (a.store) {
    let res5 = render21(a);
    return res5 === null ? a.def : a.kind === "bool" ? res5 === '1' : res5;
  }
  return _rt.val2 ? a.get(_rt.val2) : a.def;
}
function bind10() {
  if (pa) {
    pa.innerHTML = '';
    for (let val3 of rs) {
      let labelEl = document.createElement("label");
      labelEl.className = val3.kind === "bool" ? "check" : "field";
      let val4;
      if (val3.kind === "select") {
        val4 = document.createElement("select");
        for (let val5 of val3.options) {
          let optionEl = document.createElement("option");
          optionEl.value = val5, optionEl.textContent = val5, val4.appendChild(optionEl);
        }
      } else val4 = document.createElement("input"), val4.type = val3.kind === "bool" ? "checkbox" : "number", val3.kind === "num" && (val4.inputMode = "numeric", val4.min = String(val3.min), val4.max = String(val3.max), val4.step = String(val3.step));
      val4.id = "eng-" + val3.key;
      let spanEl = document.createElement("span");
      spanEl.innerHTML = "<b>" + _rt.te(val3.label) + (val3.reload ? " <small>(perlu muat ulang)</small>" : '') + "</b>" + (val3.hint ? "<small>" + _rt.te(val3.hint) + "</small>" : ''), val3.kind === "bool" && labelEl.appendChild(val4), labelEl.appendChild(spanEl), val3.kind !== "bool" && labelEl.appendChild(val4), val4.addEventListener("change", () => build21(val3, val4)), pa.appendChild(labelEl);
    }
  }
}
function build21(a, b) {
  if (a.store) {
    let val4 = a.kind === "bool" ? b.checked : null;
    apply22(a, a.kind === "bool" ? val4 ? '1' : '0' : b.value), _rt.handle9("[ENGINE] " + a.label + ': ' + (a.kind === "bool" ? val4 ? 'ON' : "OFF" : b.value) + (a.reload ? " (muat ulang halaman untuk menerapkan)" : ''));
    return;
  }
  if (!_rt.val2) return;
  let val3 = a.kind === "bool" ? b.checked : Number(b.value);
  a.kind === "num" && (Number.isFinite(val3) || (val3 = a.def), val3 = Math.max(a.min, Math.min(a.max, val3)), b.value = String(val3)), a.set(_rt.val2, val3), a.key === "mediaScale" && typeof _rt.gt !== 'undefined' && _rt.gt && (_rt.gt.value = String(val3), _rt.update8(_rt.gt)), _rt.handle9("[ENGINE] " + a.label + ': ' + (a.kind === "bool" ? val3 ? 'ON' : "OFF" : val3)), handle27(), _rt.V = true;
}
function handle27() {
  !Lo || !_rt.val2 || (Lo.textContent = "WebGL" + _rt.val2.webglVersion + " - efek " + (_rt.val2.effectsEnabled ? 'ON' : "OFF") + " - video " + (_rt.val2.directVideoEnabled ? "tekstur GPU" : "kanvas 2D (fallback)") + " - embedScene " + (_rt.val2.force2DSubScene ? "kanvas 2D (fallback)" : "GPU") + " - overscan " + _rt.val2.overscanMax + " - media " + _rt.val2.mediaScale + "x - drift " + _rt.val2.videoDriftMs + "ms - cache FBO " + Math.round((_rt.val2.targetBudget || 0) / 1048576) + " MB" + (_rt.val2.exp ? " - EKSPERIMEN: " + _rt.val2.exp.active.length : ''));
}
function process25() {
  for (let val3 of rs) {
    let element = document.getElementById("eng-" + val3.key);
    if (!element) continue;
    let res5 = get22(val3);
    val3.kind === "bool" ? element.checked = !!res5 : element.value = String(res5);
  }
  handle27(), typeof build22 == "function" && build22();
}
document.getElementById("engineReset")?.["addEventListener"]("click", () => {
  for (let val3 of rs) val3.store ? apply22(val3, val3.kind === "bool" ? val3.def ? '1' : '0' : val3.def) : _rt.val2 && val3.set(_rt.val2, val3.def);
  process25(), _rt.handle9("[ENGINE] Konfigurasi renderer dikembalikan ke bawaan."), _rt.V = true;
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
function compute22() {
  build4(_rt.le), _rt.val2 && _rt.val2.setExperimental(handle4(_rt.le)), _rt.V = true, render22(), handle27();
}
function render22() {
  if (!Fo) return;
  let val3 = _rt.val2 && _rt.val2.exp;
  Fo.textContent = val3 ? "EKSPERIMEN AKTIF: " + val3.active.join(" | ") + " - efek dilewati: " + (_rt.val2.W ? _rt.val2.W.skipped : 0) : "Eksperimen mati (perilaku normal)";
}
function bind11() {
  if (ga) {
    ga.innerHTML = '';
    for (let val3 of Vi) {
      let labelEl = document.createElement("label");
      labelEl.className = val3.kind === "bool" ? "check" : "field";
      let val4;
      if (val3.kind === "select") {
        val4 = document.createElement("select");
        for (let val5 of val3.options) {
          let optionEl = document.createElement("option");
          optionEl.value = val5, optionEl.textContent = val5, val4.appendChild(optionEl);
        }
      } else val4 = document.createElement("input"), val4.type = val3.kind === "bool" ? "checkbox" : "number", val3.kind === "num" && (val4.inputMode = "decimal", val4.min = String(val3.min), val4.max = String(val3.max), val4.step = String(val3.step));
      val4.id = "exp-" + val3.key;
      let spanEl = document.createElement("span");
      spanEl.innerHTML = "<b>" + _rt.te(val3.label) + " <small>[" + _rt.te(jl[val3.fidelity] || val3.fidelity) + "]</small></b>" + (val3.hint ? "<small>" + _rt.te(val3.hint) + "</small>" : ''), val3.kind === "bool" && labelEl.appendChild(val4), labelEl.appendChild(spanEl), val3.kind !== "bool" && labelEl.appendChild(val4), val4.addEventListener("change", () => {
        if (val3.kind === "bool") _rt.le[val3.key] = val4.checked;else {
          if (val3.kind === "num") {
            let number = Number(val4.value);
            Number.isFinite(number) || (number = $t[val3.key]), number = Math.max(val3.min, Math.min(val3.max, number)), val4.value = String(number), _rt.le[val3.key] = number;
          } else _rt.le[val3.key] = val4.value;
        }
        compute22();
      }), ga.appendChild(labelEl);
    }
  }
}
function ref22() {
  let obj23 = {};
  if (_rt.val2 && _rt.val2.programs) for (let val3 of _rt.val2.programs.values()) {
    let val4 = val3.definition && val3.definition.category || "other";
    obj23[val4] = (obj23[val4] || 0) + 1;
  }
  return obj23;
}
function bind12() {
  if (!ba) return;
  let res5 = ref22();
  ba.innerHTML = '';
  for (let val3 of _s) {
    let labelEl = document.createElement("label");
    labelEl.className = "check";
    let inputEl = document.createElement("input");
    inputEl.type = "checkbox", inputEl.id = "exp-cat-" + val3, inputEl.checked = _rt.le.categorySet.includes(val3), inputEl.addEventListener("change", () => {
      let set = new Set(_rt.le.categorySet);
      inputEl.checked ? set.add(val3) : set.delete(val3), _rt.le.categorySet = [...set], compute22();
    });
    let spanEl = document.createElement("span"),
      val4 = val3 === "matte" || val3 === "opacity" ? " <small>(ubah komposisi)</small>" : '';
    spanEl.innerHTML = "<b>" + _rt.te(val3) + ' (' + (res5[val3] || 0) + ")</b>" + val4, labelEl.appendChild(inputEl), labelEl.appendChild(spanEl), ba.appendChild(labelEl);
  }
}
function build22() {
  xi && (xi.checked = !!_rt.le.enabled);
  for (let val3 of Vi) {
    let element = document.getElementById("exp-" + val3.key);
    element && (val3.kind === "bool" ? element.checked = !!_rt.le[val3.key] : element.value = String(_rt.le[val3.key]));
  }
  bind12(), render22();
}
xi?.["addEventListener"]("change", () => {
  _rt.le.enabled = xi.checked, compute22();
});
for (let [val3, val4] of [["expPresetAman", "aman"], ["expPresetCepat", "cepat"], ["expPresetEkstrem", "ekstrem"], ["expPresetProfil", "profil"]]) document.getElementById(val3)?.["addEventListener"]("click", () => {
  let val5 = Os[val4];
  _rt.le = {
    ...$t,
    ...val5,
    categorySet: [...(val5.categorySet || [])],
    enabled: true
  }, build22(), compute22(), _rt.handle9("[EXP] Preset " + val4 + " diterapkan.");
});
document.getElementById("expReset")?.["addEventListener"]("click", () => {
  _rt.le = {
    ...$t,
    categorySet: []
  }, build22(), compute22(), _rt.handle9("[EXP] Eksperimen direset (mati).");
}), document.getElementById("expProfReset")?.["addEventListener"]("click", () => {
  _rt.val2 && _rt.val2.resetProfile(), _rt.handle9("[EXP] Profil direset.");
}), document.getElementById("expProfCopy")?.["addEventListener"]("click", async () => {
  let val3 = _rt.val2 ? _rt.val2.profileSummary() : null;
  if (!val3) {
    _rt.handle9("[EXP] Belum ada profil: aktifkan Profiler lalu putar/ekspor beberapa frame.");
    return;
  }
  let stringify = JSON.stringify(val3, null, 2);
  try {
    await navigator.clipboard.writeText(stringify), _rt.handle9("[EXP] Profil disalin ke clipboard.");
  } catch {
    _rt.handle9("[EXP] Clipboard ditolak, profil:\n" + stringify);
  }
}), bind10(), bind11(), build22(), _rt.bind7(), document.addEventListener("input", a => {
  a.target && a.target.type === "range" && _rt.update8(a.target);
}), document.querySelectorAll("input[type=range]").forEach(_rt.update8);
var vr = document.getElementById("settingsDlg");
function some(a) {
  return document.cookie.split('; ').some(a2 => a2.startsWith(a + '='));
}
function process26(a, b, c) {
  document.cookie = encodeURIComponent(a) + '=' + encodeURIComponent(b) + "; Max-Age=" + c + "; Path=/; SameSite=Lax";
}
function bind13() {
  let modeToggleBtn = document.getElementById("modeToggleBtn"),
    simpleHint = document.getElementById("simpleHint"),
    simpleHintClose = document.getElementById("simpleHintClose");
  if (!modeToggleBtn || !simpleHint || document.documentElement.classList.contains("simple")) return;
  let str = "am_simple_hint_seen",
    fn8 = () => {
      simpleHint.hidden = true, process26(str, '1', 3600 * 24 * 365);
    };
  some(str) || (simpleHint.hidden = false), simpleHintClose?.["addEventListener"]("click", a => {
    a.stopPropagation(), fn8();
  }), modeToggleBtn.addEventListener("click", () => {
    fn8(), _rt.build24(true);
  });
}
document.getElementById("openSettings").addEventListener("click", () => {
  process25(), vr.showModal();
}), bind13();
for (let val3 of document.querySelectorAll("dialog")) val3.addEventListener("click", a => {
  a.target === val3 && val3.close();
}), val3.querySelectorAll("[data-close]").forEach(a => a.addEventListener("click", () => val3.close()));
document.getElementById("lightbox").addEventListener("close", () => {
  document.getElementById("lightboxBody").innerHTML = '';
}), document.getElementById("hdrOpen").addEventListener("click", () => _rt.Bo.click()), _rt.wi.addEventListener("click", a => {
  a.target.closest("#stageBusy, .stage-btn") || _rt.handle24(!_rt.flag2);
}), document.getElementById("stageBtnSize").addEventListener("click", a => {
  a.stopPropagation(), document.body.classList.toggle("stage-big");
}), typeof ResizeObserver == "function" && new ResizeObserver(() => _rt.getPos()).observe(_rt.wi);
var vn = 0;

  defineRtProp('st', () => st, v => { st = v; });
  defineRtProp('vr', () => vr, v => { vr = v; });
  defineRtProp('vn', () => vn, v => { vn = v; });
  registerRt({ compute21, _t, process25 });
  defineRtProp('pa', () => pa, v => { pa = v; });
}
