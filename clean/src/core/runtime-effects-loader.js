import { rt as _rt, registerRt, defineRtProp } from './runtime-shared.js';
import { parseEffectXml, parseAmfxBinary } from '../effects/xml-parser.js';
import { max, build3, compute2, get3, max2 } from './geometry.js';
import { setEffectFetcher } from '../effects/webgl-engine.js';

export function initRuntimeEffectsLoader() {
function bind6(a, b, c = 0) {
  let layerInfo = document.getElementById("layer-info");
  if (!layerInfo || !_rt.val) return;
  _rt.li = [], _rt.bn = a, _rt.Ya = b;
  let res5 = _rt.obj21(),
    val3 = res5.scene && res5.scene.totalTime ? res5.scene.totalTime : _rt.val.totalTime || 1,
    val4 = a.startTime || 0,
    val5 = a.endTime || val3,
    res6 = _rt.process13(a),
    val6 = a.fillVideo || a.fillImage || '',
    val7 = val6 ? _rt.process11(_rt.Y.get(val6) || val6) : null,
    val8 = val6 && (_rt.Y.get(val6) || val7 && val7.name) || '',
    res7 = _rt.apply12(a),
    val9 = c > 0 || _rt.Te.length > 0,
    res8 = _rt.items(a),
    arr2 = [["Urutan", b + 1 + " dari " + res5.layers.length + (_rt.Te.length ? " (scene " + _rt.Te.length + ')' : '')], ["Jenis", a.tag || '-'], ["Isi", a.fillType || '-'], ["Mulai", (val4 / 1000).toFixed(2) + 's' + (val9 ? " (lokal)" : '')], ["Selesai", (val5 / 1000).toFixed(2) + 's' + (val9 ? " (lokal)" : '')], ["Durasi", ((val5 - val4) / 1000).toFixed(2) + 's'], ["Blend", a.blendMode && a.blendMode !== "normal" ? a.blendMode : "normal"]];
  if (a.shapeType && a.shapeType !== ".rect" && arr2.push(["Bentuk", a.shapeType]), a.tag === "text" && arr2.push(["Teks", (a.textContent || '').slice(0, 140) || '-']), (a.inTime || a.outTime) && arr2.push(["Potong sumber", (a.inTime || 0) / 1000 + "s - " + (a.outTime || 0) / 1000 + 's']), val6 && arr2.push([a.fillVideo ? "Video" : "Gambar", val8 || val6]), a.fillAudio && arr2.push(["Audio", a.fillAudio]), a.tag === "audio") {
    let slice = (a.src || '').replace(/^content:\/\/.*\//, '').replace(/^am:/, "am:").slice(0, 60);
    arr2.push(["Sumber audio", slice || '-']), (a.inTime || a.outTime) && arr2.push(["Potong audio", (a.inTime || 0) / 1000 + "s → " + (a.outTime || 0) / 1000 + 's']);
  }
  let val10 = null,
    flag3 = false;
  if (a.tag === "text") {
    let val13 = a.font || '';
    if (val13.includes("imported?name=")) {
      let match = val13.match(/name=([^&]+)/);
      match && (val10 = decodeURIComponent(match[1]).replace(/\.[^/.]+$/, ''), flag3 = _rt.val2 && _rt.val2.customFonts && (_rt.val2.customFonts.has(val10) || _rt.val2.customFonts.has(match[1])), arr2.push(["Font", '\x22' + val10 + '\x22 ' + (flag3 ? "(Font kustom aktif)" : "(Font kustom — perlu diimport)")]));
    } else val13 && arr2.push(["Font", val13]);
  }
  let val11 = _rt.get13(a) ? "<div class=\"li-group\"><div class=\"li-group-head\"><span>Isi grup</span><b>" + a.scene.layers.length + " layer</b></div></div>" : '',
    val12 = res8.length ? "<div class=\"li-fx\">" + res8.map((a2, b2) => "\n              <div class=\"li-fx-item\" data-fx-idx=\"" + b2 + "\">\n                <div class=\"li-fx-name\">\n                  <label class=\"check\" style=\"margin:0;font-size:inherit;display:inline-flex;align-items:center;gap:4px\">\n                    <input type=\"checkbox\" class=\"fx-toggle-cb\" data-fx-i=\"" + b2 + '\x22 ' + (a.effects[b2] && (a.effects[b2].disabled || a.effects[b2].hidden === true || a.effects[b2].hidden === "true") ? '' : "checked") + ">\n                    <span>" + _rt.te(a2.name) + "</span>\n                  </label>\n                  <span class=\"li-fx-state\" data-state=\"" + b2 + "\"></span>\n                </div>\n                " + (a2.params.length ? "<div class=\"li-fx-params\">" + a2.params.map((a3, b3) => "<span data-pi=\"" + b2 + ':' + b3 + "\"></span>").join(" · ") + "</div>" : '') + "\n              </div>").join('') + "</div>" : '';
  layerInfo.innerHTML = "\n        <div class=\"li-head\"><span class=\"li-dot\" style=\"background:" + res6.bg + "\"></span><strong>" + _rt.te(a.label || a.id || "Layer") + "</strong></div>\n        <div class=\"li-thumb\"></div>\n        <table class=\"li-table\">" + arr2.map(([a2, a3]) => "<tr><td>" + _rt.te(a2) + "</td><td>" + _rt.te(a3) + "</td></tr>").join('') + "</table>\n        " + val11 + "\n        " + val12 + "\n        <div class=\"li-actions\">\n            " + (_rt.compute21() ? "<button type=\"button\" class=\"btn sm primary\" data-act=\"addFx\">+ Tambah Efek</button>" : '') + "\n            <button type=\"button\" class=\"btn sm\" data-act=\"seek\">Ke awal layer</button>\n            <button type=\"button\" class=\"btn sm\" data-act=\"toggle\">" + (res7 ? "Tampilkan layer" : "Sembunyikan layer") + "</button>\n            " + (val6 ? "<button type=\"button\" class=\"btn sm\" data-act=\"replaceMedia\">Ganti media</button>" : '') + "\n            " + (_rt.compute21() ? "<button type=\"button\" class=\"btn sm\" data-act=\"viewXml\">Lihat XML</button>" : '') + "\n            " + (val10 ? "<button type=\"button\" class=\"btn sm primary\" data-act=\"uploadFont\" data-font=\"" + _rt.te(val10) + '\x22>' + (flag3 ? "Ganti Font" : "Import Font (.ttf/.otf)") + "</button>" : '') + "\n            " + (_rt.get13(a) ? "<button type=\"button\" class=\"btn sm\" data-act=\"open\">Buka grup</button>" : '') + "\n        </div>";
  let querySelector = layerInfo.querySelector("[data-act=\"addFx\"]");
  querySelector && querySelector.addEventListener("click", () => get14(a, b, c));
  let querySelector2 = layerInfo.querySelector(".li-thumb");
  val8 ? querySelector2.appendChild(_rt.handle14(val8, "thumb lg")) : querySelector2.remove(), layerInfo.querySelector("[data-act=\"seek\"]").addEventListener("click", () => _rt.process22(c + val4)), layerInfo.querySelector("[data-act=\"toggle\"]").addEventListener("click", () => _rt.render11(a));
  let querySelector3 = layerInfo.querySelector("[data-act=\"open\"]");
  querySelector3 && querySelector3.addEventListener("click", () => _rt.compute13(a));
  let querySelector4 = layerInfo.querySelector("[data-act=\"replaceMedia\"]");
  querySelector4 && querySelector4.addEventListener("click", () => {
    let val13 = _rt.Y.get(val6) || val6;
    _rt.bind(val13, a2 => {
      let newUri2 = "am:user:" + Date.now() + ":" + Math.floor(Math.random() * 1e5);
      _rt.Y.set(newUri2, a2);
      if (!_rt.val.media) _rt.val.media = [];
      _rt.val.media.push({ uri: newUri2, filename: a2, title: a2, type: "image/png" });
      if (a.fillVideo) { a.fillVideo = newUri2; a.fillImage = ''; }
      else { a.fillImage = newUri2; a.fillVideo = ''; }
      _rt.val2 && _rt.val2.setImages(_rt.get10()), _rt.V = true, _rt.handle9("[MEDIA] Layer \"" + (a.label || a.id) + "\" memakai media \"" + a2 + '\" (khusus kelompok/layer ini).'), bind6(a, b, c);
    }, "Ganti media — " + (a.label || a.id || "layer"));
  });
  let querySelector5 = layerInfo.querySelector("[data-act=\"viewXml\"]");
  querySelector5 && querySelector5.addEventListener("click", () => {
    let layerXmlDlg = document.getElementById("layerXmlDlg"),
      layerXmlBody = document.getElementById("layerXmlBody"),
      layerXmlTitle = document.getElementById("layerXmlTitle");
    layerXmlTitle && (layerXmlTitle.textContent = "XML — " + (a.label || a.id || a.tag)), layerXmlBody && (layerXmlBody.textContent = a.sourceXml || "(sumber XML tidak tersedia)"), layerXmlDlg && layerXmlDlg.showModal && layerXmlDlg.showModal();
  }), layerInfo.querySelectorAll(".fx-toggle-cb").forEach(a2 => {
    a2.addEventListener("change", a3 => {
      let number = Number(a3.target.dataset.fxI);
      if (a.effects && a.effects[number]) {
        let val13 = !a3.target.checked;
        a.effects[number].disabled = val13, a.effects[number].hidden = val13, _rt.V = true, _rt.handle9("[DEBUG FX] Efek \"" + (res8[number] ? res8[number].name : number) + "\" pada layer \"" + a.id + '\x22 ' + (val13 ? "DIMATIKAN" : "DIDAFTARKAN/DIAKTIFKAN") + '.'), typeof _rt._t == "function" && _rt._t(a);
      }
    });
  }), typeof _rt._t == "function" && _rt._t(a);
  let querySelector6 = layerInfo.querySelector("[data-act=\"uploadFont\"]");
  querySelector6 && querySelector6.addEventListener("click", () => {
    let val13 = querySelector6.dataset.font,
      inputEl = document.createElement("input");
    inputEl.type = "file", inputEl.accept = ".ttf,.otf,.woff,.woff2", inputEl.onchange = async a2 => {
      let val14 = a2.target.files[0];
      if (val14) try {
        await window.AM.loadFont(val13, val14), alert("Font \"" + val13 + "\" berhasil diupload dan dipakai."), bind6(a, b, c);
      } catch (val15) {
        console.error(val15), alert("Gagal mengupload font: " + val15.message);
      }
    }, inputEl.click();
  });
  for (let n = 0; n < res8.length; n++) {
    let val13 = res8[n],
      querySelector7 = layerInfo.querySelector("[data-state=\"" + n + '\x22]');
    querySelector7 && _rt.li.push({
      el: querySelector7,
      text: () => val13.state || (_rt.H - c >= val4 && _rt.H - c < val5 ? "aktif" : "luar waktu")
    });
    for (let n3 = 0; n3 < val13.params.length; n3++) {
      let querySelector8 = layerInfo.querySelector("[data-pi=\"" + n + ':' + n3 + '\x22]');
      querySelector8 && _rt.li.push({
        el: querySelector8,
        text: () => _rt.render14(val13.params[n3], val13.definition, build3(a, _rt.H - c))
      });
    }
  }
  update17();
}
async function get14(a, b, c) {
  let val3 = null;
  try {
    _rt.qt && (val3 = await _rt.qt);
  } catch {
    val3 = null;
  }
  if (!val3) try {
    val3 = await (await fetch("./effect-index.json")).json();
  } catch {
    _rt.handle9("[FX PICKER] Gagal memuat effect-index.json");
    return;
  }
  let divEl = document.createElement("div");
  divEl.className = "lightbox-bg", divEl.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
  let divEl2 = document.createElement("div");
  divEl2.style.cssText = "background:#1a1d24;border-radius:12px;width:100%;max-width:540px;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,0.1);";
  let divEl3 = document.createElement("div");
  divEl3.style.cssText = "padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.1);display:flex;justify-content:space-between;align-items:center;", divEl3.innerHTML = "<strong style=\"font-size:16px;color:#fff;\">Tambah Efek ke " + _rt.te(a.label || a.id) + "</strong><button type=\"button\" class=\"btn sm\" style=\"min-width:32px;\">✕</button>", divEl3.querySelector("button").onclick = () => divEl.remove();
  let divEl4 = document.createElement("div");
  divEl4.style.cssText = "padding:12px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;flex:1;";
  let entries = Object.entries(val3);
  for (let [val4, val5] of entries) {
    let divEl5 = document.createElement("div");
    divEl5.style.cssText = "background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;cursor:pointer;text-align:center;transition:background 0.15s;", divEl5.onmouseenter = () => divEl5.style.background = "rgba(255,255,255,0.12)", divEl5.onmouseleave = () => divEl5.style.background = "rgba(255,255,255,0.05)";
    let replace = val5.replace(/\.xml$/i, '').replace(/-/g, '_'),
      arr2 = ["./effect-thumb/" + replace + ".webp", "/effects/thumb/" + replace + ".webp", "./effect-thumb/" + replace + "_bg.webp", "/effects/thumb/" + replace + "_bg.webp"],
      n = 0,
      val6 = arr2[0],
      imgEl = document.createElement("img");
    imgEl.src = val6, imgEl.style.cssText = "width:64px;height:64px;object-fit:cover;border-radius:6px;background:#000;margin-bottom:6px;", imgEl.onerror = () => {
      n++, n < arr2.length ? imgEl.src = arr2[n] : imgEl.style.display = "none";
    };
    let spanEl = document.createElement("span");
    spanEl.style.cssText = "font-size:11px;color:#ddd;line-height:1.2;word-break:break-word;", spanEl.textContent = val4.split('.').pop(), divEl5.appendChild(imgEl), divEl5.appendChild(spanEl), divEl5.onclick = async () => {
      divEl.remove(), _rt.compute7('fx', "Menambahkan efek " + val4 + '…');
      try {
        a.effects || (a.effects = []);
        let obj23 = {
          id: val4,
          params: [],
          hidden: false,
          disabled: false
        };
        a.effects.push(obj23);
        let fn8 = a2 => get15(a2),
          set = new Set();
        ref18(_rt.val, set), await _rt.val2.loadEffectLibrary([...set], fn8);
        let val7 = _rt.val2.programs.get(val4)?.["definition"];
        val7 && val7.name && Vt.set(val4, val7), _rt.V = true, _rt.handle9("[FX] Efek \"" + val4 + "\" ditambahkan ke layer \"" + (a.label || a.id) + '\x22.'), bind6(a, b, c);
      } catch (val7) {
        _rt.handle9("[FX] Gagal menambah efek: " + val7.message), _rt.get7("Gagal menambah efek: " + val7.message);
      } finally {
        _rt.apply7('fx');
      }
    }, divEl4.appendChild(divEl5);
  }
  divEl2.appendChild(divEl3), divEl2.appendChild(divEl4), divEl.appendChild(divEl2), document.body.appendChild(divEl);
}
function update17() {
  for (let val3 of _rt.li) {
    let text = val3.text();
    text && val3.el.textContent !== text && (val3.el.textContent = text);
  }
}
function bind7() {
  let tlZoom = document.getElementById("tl-zoom");
  tlZoom.addEventListener("input", () => _rt.get11(Number(tlZoom.value), true)), document.getElementById("tl-zoom-in").addEventListener("click", () => _rt.get11(_rt.je * 1.5, true)), document.getElementById("tl-zoom-out").addEventListener("click", () => _rt.get11(_rt.je / 1.5, true)), document.getElementById("tl-fit").addEventListener("click", () => {
    _rt.Bn = false, _rt.build13();
  }), document.getElementById("tl-here").addEventListener("click", () => _rt._n()), document.getElementById("tl-groups").addEventListener("click", () => _rt.handle16());
  let timelineInner = document.getElementById("timeline-inner"),
    timelineRuler = document.getElementById("timeline-ruler"),
    fn8 = a => (a.clientX - timelineInner.getBoundingClientRect().left - _rt.dt) / _rt.compute11();
  timelineInner.addEventListener("click", a => {
    if (!_rt.val || a.target.closest(".tl-block, .tl-label, .tl-eye, #timeline-ruler")) return;
    let res5 = fn8(a);
    res5 >= 0 && _rt.process22(res5);
  });
  let scrubStartH = 0;
  timelineRuler.addEventListener("pointerdown", a => {
    if (!(!_rt.val || a.target.closest(".tl-corner"))) {
      _rt.ri = true;
      scrubStartH = _rt.H;
      try {
        timelineRuler.setPointerCapture(a.pointerId);
      } catch {}
      const targetTime = Math.max(0, fn8(a));
      _rt.process22(targetTime);
      if (typeof window.omOnScrubStateChanged === "function") {
        window.omOnScrubStateChanged(true, targetTime, scrubStartH);
      }
    }
  }), timelineRuler.addEventListener("pointermove", a => {
    if (_rt.ri) {
      const targetTime = Math.max(0, fn8(a));
      _rt.process22(targetTime);
      if (typeof window.omOnScrubStateChanged === "function") {
        window.omOnScrubStateChanged(true, targetTime, scrubStartH);
      }
    }
  });
  let fn9 = () => {
    if (_rt.ri) {
      _rt.ri = false;
      if (typeof window.omOnScrubStateChanged === "function") {
        window.omOnScrubStateChanged(false, _rt.H, scrubStartH);
      }
    }
  };
  timelineRuler.addEventListener("pointerup", fn9), timelineRuler.addEventListener("pointercancel", fn9), tlZoom.value = String(_rt.je), _rt.update8(tlZoom);
  let n = 0;
  window.addEventListener("resize", () => {
    clearTimeout(n), n = setTimeout(() => {
      _rt.val && _rt.build13();
    }, 180);
  });
}
function ref18(a, b) {
  for (let val3 of a.layers || []) {
    for (let val4 of val3.effects || []) b.add(val4.id);
    val3.scene && ref18(val3.scene, b);
  }
  return b;
}
function ref19(a, b) {
  for (let val3 of a.layers || []) val3.shapeType && val3.shapeType[0] === '.' && b.add(val3.shapeType), val3.scene && ref19(val3.scene, b);
  return b;
}
var ua = null;
function compute14() {
  return ua || (ua = fetch("./shape-index.json").then(a => a.json())), ua;
}
async function res3(a) {
  let val3 = await compute14(),
    val4 = val3[a] || val3[a.replace(/^\./, '')];
  if (!val4) throw new Error("file bentuk untuk " + a + " tidak ketemu");
  try {
    let val6 = await fetch("/api/shape-bin?id=" + encodeURIComponent(a));
    if (val6.ok) return get3(await val6.arrayBuffer());
  } catch {}
  try {
    let val6 = await fetch("/api/shape-xml?id=" + encodeURIComponent(a));
    if (val6.ok) return compute2(await val6.text(), val4);
  } catch {}
  let val5 = await fetch("../shapes/" + val4);
  if (!val5.ok) throw new Error("HTTP " + val5.status + " untuk " + val4);
  return compute2(await val5.text(), val4);
}
var Vt = new Map();
var badEffects = new Set();
async function apply16(a, b, c) {
  let ref24 = c;
  if (ref24 == null && _rt.le.enabled && _rt.le.categoryMode !== "off") try {
    let val3 = await fetch("/api/effect-xml?id=" + encodeURIComponent(b));
    if (val3.ok) {
      let val4 = await val3.text();
      /^\s*<(!doctype\s+html|html)/i.test(val4) || (ref24 = val4);
    }
  } catch {}
  if (!ref24) return;
  let exec = /<effect\b[^>]*\bcategory\s*=\s*"([^"]*)"/i.exec(ref24);
  a.category = exec ? exec[1].trim().toLowerCase() : "other";
}
setEffectFetcher(get15);
async function get15(a) {
  if (badEffects.has(a)) throw new Error("file efek untuk " + a + " tidak ketemu");
  if (Vt.has(a)) return Vt.get(a);
  let res5 = String(a),
    val3 = null,
    val4 = null;
  try {
    let val5 = await fetch("/api/effect-bin?id=" + encodeURIComponent(a));
    val5.ok && (res5 = val5.headers.get("X-Effect-File") || res5, val3 = parseAmfxBinary(await val5.arrayBuffer()));
  } catch {}
  if (!val3) {
    let val5 = null;
    try {
      let val6 = await fetch("/api/effect-xml?id=" + encodeURIComponent(a));
      if (val6.ok) {
        res5 = val6.headers.get("X-Effect-File") || res5;
        let val7 = await val6.text();
        /^\s*<(!doctype\s+html|html)/i.test(val7) || (val5 = val7);
      }
    } catch {}
    if (val5 !== null) val3 = parseEffectXml(val5, res5), val4 = val5;else {
      let val6 = await _rt.qt,
        val7 = val6[a] || val6[a.split('.').pop()];
      if (!val7) {
        badEffects.add(a);
        throw new Error("file efek untuk " + a + " tidak ketemu");
      }
      res5 = val7;
      let val8 = await fetch("../effects/" + val7);
      if (!val8.ok) {
        badEffects.add(a);
        throw new Error("HTTP " + val8.status + " untuk " + val7);
      }
      let val9 = await val8.text();
      if (/^\s*<(!doctype\s+html|html)/i.test(val9)) {
        badEffects.add(a);
        throw new Error("server membalas HTML (bukan XML) untuk ../effects/" + val7);
      }
      val3 = parseEffectXml(val9, res5), val4 = val9;
    }
  }
  return val3 && val3.category === void 0 && (await apply16(val3, a, val4)), Vt.set(a, val3), val3;
}
async function items2() {
  try {
    let val3 = await fetch("/api/presets");
    if (val3.ok) {
      let items3 = ((await val3.json()).images || []).map(a => a.name);
      if (items3.length) return items3;
    }
  } catch {}
  return [...(await (await fetch(_rt.Sn)).text()).matchAll(/href="([^"]+\.(?:jpe?g|png|webp))"/gi)].map(a => decodeURIComponent(a[1])).filter(a => !a.includes('/') && !a.startsWith('.'));
}
async function build15() {
  let sort2 = [...new Set(await items2())].sort();
  return _rt.get9(sort2.map(a => ({
    name: a,
    src: _rt.Sn + encodeURIComponent(a)
  }))), _rt.ke;
}
function res4(a) {
  return _rt.get6(_rt.Pe, a, {
    mediaEntries: _rt.hi,
    used: new Set(_rt.Y.values())
  });
}
async function process17() {
  let arr2 = [],
    fn8 = a => {
      for (let val3 of a.media || []) {
        let toLowerCase = (val3.type || '').toLowerCase();
        toLowerCase.startsWith("audio") || (toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || val3.uri) && arr2.push(val3);
      }
      for (let val3 of a.layers || []) val3.scene && fn8(val3.scene);
    };
  fn8(_rt.val), arr2.forEach((a, b) => {
    if (_rt.Y.has(a.uri)) return;
    let res5 = res4(a);
    _rt.Y.set(a.uri, res5 || _rt.ke[b % Math.max(1, _rt.ke.length)]);
  });
  let items3 = [...new Set(_rt.Y.values())].filter(Boolean);
  _rt.compute7("media", "Memuat media preset…");
  try {
    let n = 0;
    for (let val3 of items3) _rt.render6("media", "Memuat media preset…", n + '/' + items3.length + ' ' + val3), await _rt.apply11(val3), n++;
  } finally {
    _rt.apply7("media");
  }
}
function compute15(a) {
  let val3 = _rt.val2 && _rt.val2.images ? _rt.val2.images.get(a) : null;
  if (val3 && val3.tagName === "VIDEO") return val3;
  let val4 = _rt.process11(_rt.Y.get(a) || a) || _rt.process11(a);
  if (!val4) return null;
  let val5 = new URL(val4.src || val4.url, location.href).href;
  for (let [, val6] of _rt.at) if (val6 && val6.tagName === "VIDEO" && val6.src === val5) return val6;
  return null;
}
function ref20() {
  let arr2 = [];
  if (!_rt.val2 || !_rt.val2.images) return arr2;
  for (let val3 of _rt.val2.images.values()) val3 && val3.tagName === "VIDEO" && arr2.push(val3);
  return arr2;
}
var Za = new WeakSet();
function apply17() {
  return _rt.Ai ? [] : ref20().filter(a => a.readyState < 2 && !Za.has(a));
}
async function updateClock(a, b = 45000) {
  let items3 = [...a].filter(a2 => a2.readyState < 2);
  if (!items3.length) return 0;
  let val3 = ++_rt.oi,
    fn8 = () => val3 === _rt.oi && !_rt.Ai,
    now = performance.now(),
    n = 0,
    fn9 = a2 => {
      fn8() && _rt.render6("video", "Menunggu video siap…", a2 + '/' + items3.length + " video");
    };
  _rt.compute7("video", "Menunggu video siap…"), fn9(n);
  try {
    await new Promise(a2 => {
      let flag3 = false,
        fn10 = () => {
          if (!flag3) {
            flag3 = true, clearInterval(res5);
            for (let val4 of items3) val4.removeEventListener("loadeddata", fn11), val4.removeEventListener("canplay", fn11), val4.removeEventListener("error", fn11);
            a2();
          }
        },
        fn11 = () => {
          if (!fn8()) {
            fn10();
            return;
          }
          n++, fn9(n), n >= items3.length && fn10();
        };
      for (let val4 of items3) val4.addEventListener("loadeddata", fn11, {
        once: true
      }), val4.addEventListener("canplay", fn11, {
        once: true
      }), val4.addEventListener("error", fn11, {
        once: true
      });
      let res5 = setInterval(() => {
        fn8() ? (items3.every(a3 => a3.readyState >= 2) || performance.now() - now > b) && fn10() : fn10();
      }, 300);
    });
    let n3 = 0;
    for (let val4 of items3) val4.readyState < 2 && (Za.add(val4), n3++);
    return n3 && _rt.handle9("[LOAD] " + n3 + " video belum siap setelah " + (b / 1000).toFixed(0) + "s; lanjut dengan apa adanya (bisa muncul frame hitam)."), items3.length - n3;
  } finally {
    val3 === _rt.oi && _rt.apply7("video");
  }
}
function update18() {
  _rt.oi++, _rt.apply7("video");
}
function build16() {
  let videoAudioMute = document.getElementById("videoAudioMute"),
    val3 = videoAudioMute ? videoAudioMute.checked : true,
    set = new Set(_rt.xt.map(a => compute15(a.key)).filter(Boolean));
  for (let [, val4] of _rt.at) !val4 || val4.tagName !== "VIDEO" || (val4.muted = !(set.has(val4) && val3));
}
function handle20(a, b = false) {
  if (!_rt.xt.length) return;
  let videoAudioMute = document.getElementById("videoAudioMute"),
    val3 = videoAudioMute ? videoAudioMute.checked : true,
    val4 = (_rt.val2 && _rt.val2.videoDriftMs || 300) / 1000,
    map = new Map();
  for (let val5 of _rt.xt) {
    let val6 = val5.el || (val5.el = compute15(val5.key));
    if (!val6 || val6.tagName !== "VIDEO") continue;
    let {
        start: res5,
        end: res6
      } = _rt.obj20(val5),
      val7 = val3 && a >= res5 && a < res6,
      get23 = map.get(val6);
    if (get23 || (get23 = {
      active: false,
      vol: 0,
      driver: null
    }, map.set(val6, get23)), !val7) continue;
    let val8 = res6 - res5,
      val9 = val8 > 0 ? Math.max(0, Math.min(1, (a - res5) / val8)) : 0,
      max5 = Math.max(0, Math.min(1, _rt.render15(val5.layer, val9)));
    (!get23.active || max5 > get23.vol) && (get23.vol = max5), get23.driver || (get23.driver = {
      entry: val5,
      start: res5
    }), get23.active = true;
  }
  for (let [val5, val6] of map) {
    let val7 = !val6.active || val6.vol <= 0;
    if (val5.muted !== val7 && (val5.muted = val7), Math.abs(val5.volume - val6.vol) > 0.001 && (val5.volume = val6.vol), !val6.active) {
      val5.volume !== 0 && (val5.volume = 0);
      continue;
    }
    if (val5.readyState >= 2 && Number.isFinite(val5.duration)) {
      let {
          entry: val8,
          start: val9
        } = val6.driver,
        res5 = max2(val8.layer, Math.max(0, a - val9), val5.duration);
      if (res5 !== null && (b || Math.abs(val5.currentTime - res5) > val4)) try {
        val5.currentTime = res5;
      } catch {}
      if (_rt.flag2 && val5.paused) try {
        val5.play().catch(() => {});
      } catch {}
    }
  }
}
function process18(a = "diag") {
  if (!_rt.xt.length) {
    _rt.handle9("[AUDIO][" + a + "] tidak ada layer video sumber suara");
    return;
  }
  let videoAudioMute = document.getElementById("videoAudioMute");
  _rt.handle9("[AUDIO][" + a + "] t=" + (_rt.H / 1000).toFixed(2) + "s, opsi \"Putar suara dari layer video\"=" + (videoAudioMute ? videoAudioMute.checked : "n/a"));
  for (let val3 of _rt.xt) {
    let val4 = val3.el || compute15(val3.key),
      {
        start: res5,
        end: res6
      } = _rt.obj20(val3),
      res7 = _rt.render15(val3.layer, 0.5);
    if (!val4) {
      _rt.handle9("[AUDIO][" + a + "] \"" + (val3.layer.label || val3.layer.id) + "\": ELEMEN VIDEO TIDAK KETEMU (key " + val3.key + ')');
      continue;
    }
    if (val4.tagName !== "VIDEO") {
      _rt.handle9("[AUDIO][" + a + "] \"" + (val3.layer.label || val3.layer.id) + "\": slot \"" + val3.key + "\" berisi " + val4.tagName + " (gambar), bukan video -> tidak ada suara");
      continue;
    }
    _rt.handle9("[AUDIO][" + a + "] \"" + (val3.layer.label || val3.layer.id) + "\" win " + (res5 / 1000).toFixed(1) + '-' + (res6 / 1000).toFixed(1) + "s, gain@0.5=" + res7.toFixed(2) + ", ready=" + val4.readyState + ", paused=" + val4.paused + ", muted=" + val4.muted + ", vol=" + val4.volume.toFixed(2) + ", t=" + val4.currentTime.toFixed(2) + ", dur=" + (Number.isFinite(val4.duration) ? val4.duration.toFixed(1) : '?'));
  }
}

  defineRtProp('Vt', () => Vt, v => { Vt = v; });
  defineRtProp('Za', () => Za, v => { Za = v; });
  registerRt({ bind6, get14, update17, bind7, res3, ref18, ref19, get15, build15, process17, compute15, ref20, apply17, updateClock, update18, build16, handle20, process18 });
}
