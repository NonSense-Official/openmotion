import { rt, registerRt, defineRtProp } from './runtime-shared.js';
import { parseHexColor, on } from './easing.js';
import { max, process5 } from './geometry.js';

export function initRuntimeProps() {
var omPropsLayerId = null,
  omPropsSnap = null;
var OM_BLENDS = [
  ["Normal", ["normal"]],
  ["Darken", ["multiply", "darken", "color-burn", "linear-burn", "darker-color"]],
  ["Lighten", ["screen", "lighten", "color-dodge", "linear-dodge", "lighter-color", "add", "plus"]],
  ["Difference", ["difference", "diff", "exclusion", "subtract", "divide"]],
  ["Contrast", ["overlay", "soft-overlay", "soft-light", "hard-light", "vivid-light", "pin-light", "linear-light"]],
  ["Color", ["hue", "saturation", "color", "luminance"]],
  ["Mask", ["mask", "clipping-mask", "mask-fill", "mask-exclude", "exclude", "dst-in", "dst-out"]]
];
var OM_PALETTE = ["#ffff00", "#ff9900", "#ff0000", "#ff00cc", "#9900ff", "#0066ff", "#00ccff", "#00cc66", "#ffffff", "#999999", "#000000"];
function omResolveLayer(id) {
  let f = null;
  if (!rt.val) return null;
  rt.omWalkScenes(rt.val, sc => {
    (sc.layers || []).forEach(l => {
      if (!f && String(l.id) === String(id)) f = l;
    });
  });
  return f;
}
function omPropsBegin() {
  if (!omPropsSnap) omPropsSnap = rt.sceneSnapshot();
}
function omPropsCommit() {
  if (omPropsSnap) rt.pushUndo(omPropsSnap), omPropsSnap = null;
  rt.V = true;
  try {
    rt.val2 && rt.val2.renderAt(rt.H);
  } catch (e) {}
  try {
    rt.omKfRefresh();
  } catch (e) {}
}
function omSetKeyable(prop, v) {
  if (!prop) return;
  prop.kfs = prop.kfs || [];
  const arr = Array.isArray(v) ? v : [v];
  prop.value = arr;
  if (prop.kfs.length) {
    const t = rt.H / 1000;
    const i = prop.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.001);
    if (i >= 0) prop.kfs[i].v = arr;
    else prop.kfs.push({
      t,
      v: arr,
      e: null,
      easing: null
    });
    prop.kfs.sort((x, y) => x.t - y.t);
  }
}
const OM_DEFAULT_FONTS = [
  "Roboto", "Space Grotesk", "Montserrat", "Poppins", "Oswald", "Bebas Neue",
  "Inter", "Playfair Display", "Anton", "Pacifico", "Caveat", "Dancing Script",
  "Cinzel", "Permanent Marker", "Raleway", "Merriweather", "Lobster", "Roboto Mono",
  "Comic Neue", "Fredoka", "Kanit", "Outfit", "Comfortaa", "Rubik", "Righteous",
  "Bungee", "Abril Fatface", "Titan One", "Alfa Slab One", "Archivo Black",
  "Syne", "Work Sans", "Plus Jakarta Sans", "DM Sans", "Urbanist"
];

function omGetFontList() {
  const custom = (rt.val2 && rt.val2.customFonts ? Array.from(rt.val2.customFonts.keys()) : []).filter(f => !f.includes("/"));
  const extra = (typeof window !== "undefined" && window.AM_FONTS ? window.AM_FONTS.map(f => f.name) : []);
  const set = new Set([...custom, ...extra, ...OM_DEFAULT_FONTS]);
  return Array.from(set);
}

function omEnsureGoogleFont(fontName) {
  if (!fontName || fontName === "Roboto" || fontName === "sans-serif") return;
  if (rt.val2 && rt.val2.customFonts && rt.val2.customFonts.has(fontName)) return;
  if (typeof document !== "undefined" && document.querySelector(`link[data-font="${fontName}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.dataset.font = fontName;
  link.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(fontName).replace(/%20/g, "+") + ":wght@300;400;500;600;700;800;900&display=swap";
  document.head.appendChild(link);
  if (document.fonts && document.fonts.load) {
    document.fonts.load(`16px "${fontName}"`).then(() => {
      rt.V = true;
      try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e) {}
    }).catch(() => {});
  }
}

async function omImportFontFile(file) {
  if (!file) return null;
  const fontName = file.name.replace(/\.[^/.]+$/, "");
  await window.AM.loadFont(fontName, file);
  if (rt.val2) {
    rt.val2.customFonts.set(fontName, fontName);
  }
  if (typeof window !== "undefined" && window.AM_FONTS) {
    window.AM_FONTS.unshift({ name: fontName, family: fontName, popular: true });
  }
  omEnsureGoogleFont(fontName);
  return fontName;
}

function omPropsRefresh() {
  const panel = document.getElementById("om-props");
  if (!panel) return;
  const layer = omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null;
  if (!layer) {
    panel.classList.remove("on");
    const bar0 = document.getElementById("om-elembar");
    bar0 && bar0.classList.remove("on");
    try {
      rt.omBarUpdate(null);
    } catch (e) {}
    return;
  }
  panel.classList.add("on");
  const bar0 = document.getElementById("om-elembar");
  bar0 && bar0.classList.add("on");
  try {
    rt.omBarUpdate(layer);
  } catch (e) {}
  const q = sel => panel.querySelector(sel);
  const xf = layer.transform || {};
  const loc = (xf.location && xf.location.value) || [0, 0];
  const rot = (xf.rotation && xf.rotation.value) || [0];
  const sc = (xf.scale && xf.scale.value) || [1, 1];
  q("#om-propX").value = Math.round(Number(loc[0]) || 0);
  q("#om-propY").value = Math.round(Number(loc[1]) || 0);
  q("#om-propR").value = (Number(rot[0]) || 0).toFixed(1);
  q("#om-propSX").value = (Number(sc[0]) * 100).toFixed(1);
  q("#om-propSY").value = (Number(sc[1]) * 100).toFixed(1);
  try { rt.omKfRefresh(); } catch (e) {}
  const bd = layer.border;
  q("#om-propBord").checked = !!(bd && bd.size > 0);
  q("#om-propBordRow").style.display = q("#om-propBord").checked ? "" : "none";
  if (bd) {
    q("#om-propBordSize").value = bd.size || 0;
    q("#om-propBordDir").value = bd.direction || "outside";
    const c = rt.omHexFrom(bd.color);
    q("#om-propBordColor").value = /^#[0-9a-f]{9}$/i.test(c) ? "#" + c.slice(3) : c;
  }
  const sh = layer.shadow;
  q("#om-propShad").checked = !!(sh && sh.enabled !== false && (sh.size > 0 || (sh.offset && (sh.offset[0] || sh.offset[1]))));
  q("#om-propShadRow").style.display = q("#om-propShad").checked ? "" : "none";
  if (sh) {
    q("#om-propShadSize").value = sh.size || 0;
    q("#om-propShadX").value = (sh.offset || [0, 0])[0];
    q("#om-propShadY").value = (sh.offset || [0, 0])[1];
    const c2 = rt.omHexFrom(sh.color);
    q("#om-propShadColor").value = /^#[0-9a-f]{9}$/i.test(c2) ? "#" + c2.slice(3) : c2;
  }
  panel.querySelector("#om-pname2").textContent = layer.label || layer.id || "Layer";
  panel.querySelector("#om-ptype2").textContent = (layer.tag || "") + (layer.shapeType ? " · " + layer.shapeType : "");
  const opv = layer.transform && layer.transform.opacity && layer.transform.opacity.value ? Number(layer.transform.opacity.value[0]) : 1;
  panel.querySelector("#om-propOp").value = Math.round(opv * 100);
  panel.querySelector("#om-propOpv").textContent = Math.round(opv * 100) + "%";
  panel.querySelector("#om-propBlend").value = process5(layer.blendMode);

  // Teks & Tipografi
  const isText = layer.tag === "text";
  const secText = panel.querySelector("#om-sec-text");
  const rowText = panel.querySelector("#om-propTextRow");
  if (secText) secText.style.display = isText ? "" : "none";
  if (rowText) rowText.style.display = isText ? "" : "none";
  if (isText) {
    const pt = panel.querySelector("#om-propText");
    if (pt) pt.value = layer.textContent || "";
    const ps = panel.querySelector("#om-propFontSize");
    if (ps) ps.value = layer.fontSize || 28;
    const pa = panel.querySelector("#om-propTextAlign");
    if (pa) pa.value = layer.align || "center";
    const pl = panel.querySelector("#om-propLetterSpacing");
    if (pl) pl.value = layer.letterSpacing !== undefined ? layer.letterSpacing : 0;
    const pm = panel.querySelector("#om-propLineSpacing");
    if (pm) pm.value = layer.lineSpacing !== undefined ? layer.lineSpacing : 1;

    let curFont = layer.font || "Roboto";
    if (curFont.includes("name=")) {
      const m = curFont.match(/name=([^&]+)/);
      if (m) curFont = decodeURIComponent(m[1]).replace(/\.[^/.]+$/, "");
    }
    const fontSel = panel.querySelector("#om-propFont");
    if (fontSel) {
      const fonts = omGetFontList();
      if (!fonts.includes(curFont)) fonts.unshift(curFont);
      fontSel.innerHTML = fonts.map(f => '<option value="' + f + '"' + (f === curFont ? ' selected' : '') + '>' + f + '</option>').join("");
    }
    omEnsureGoogleFont(curFont);
  }

  const noFill = layer.tag === "audio" || layer.fillType === "media";
  panel.querySelector("#om-propFillRow").style.display = noFill ? "none" : "";
  if (!noFill) {
    const hex = rt.omHexFrom(layer.fillColor);
    panel.querySelector("#om-propFill").value = hex;
    const ci = panel.querySelector("#om-propColor");
    if (/^#[0-9a-f]{8}$/i.test(hex)) ci.value = hex.slice(0, 3) === "#ff" || hex.length === 9 ? "#" + hex.slice(3) : hex;
  }
}
function omInitPropsPanel() {
  if (document.getElementById("om-props")) return;
  const st = document.createElement("style");
  st.textContent = "#om-props{position:fixed;top:56px;right:8px;width:268px;max-height:calc(100vh - 200px);overflow:auto;background:var(--panel);border:1px solid var(--line2);border-radius:14px;z-index:9998;display:none;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:10px 12px 14px}#om-props.on{display:block}.om-props-head{display:flex;gap:6px;align-items:center;justify-content:space-between}.om-props-head strong{font-size:.9rem}.om-props-head span{font-size:.64rem;color:var(--muted);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.om-props-sec{font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:12px 0 6px;border-top:1px solid var(--line2);padding-top:10px}.om-props-sec:first-of-type{border-top:0;padding-top:0;margin-top:4px}.om-props-row{display:flex;gap:6px;align-items:center}.om-props-row input[type=text]{flex:1;min-width:0;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:7px 8px;font-size:.8rem}#om-propColor{width:36px;height:32px;padding:0;border:1px solid var(--line2);border-radius:8px;background:var(--card);cursor:pointer}#om-propBlend,#om-propOp{width:100%}#om-propSw{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#om-propSw i{width:20px;height:20px;border-radius:5px;cursor:pointer;border:1px solid rgba(255,255,255,.3);display:block}#om-propOpv{font-size:.78rem;min-width:38px;text-align:right}";
  document.head.appendChild(st);
  const panel = document.createElement("div");
  panel.id = "om-props";
  const blendOpts = OM_BLENDS.map(([g, list]) => '<optgroup label="' + g + '">' + list.map(v => '<option value="' + v + '">' + v + "</option>").join("") + "</optgroup>").join("");
  panel.innerHTML = '<div class="om-props-head"><strong id="om-pname2">-</strong><span id="om-ptype2"></span><button class="iconbtn" type="button" id="om-pclose" style="width:28px;height:28px">✕</button></div>' +
    '<div class="om-props-sec" id="om-sec-text" style="display:none">Teks &amp; Tipografi</div>' +
    '<div id="om-propTextRow" style="display:none">' +
      '<label class="field">Isi Teks<textarea id="om-propText" rows="2" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px;font-size:.82rem" spellcheck="false"></textarea></label>' +
      '<label class="field" style="margin-top:6px">Pilihan Fon<div style="display:flex;gap:6px"><select id="om-propFont" style="flex:1"></select><input type="file" id="om-propFontFile" accept=".ttf,.otf,.woff,.woff2" style="display:none"><button type="button" class="btn sm" id="om-propFontImport" title="Impor file fon (.ttf, .otf, .woff)" style="white-space:nowrap">+ Impor</button></div></label>' +
      '<div class="om-props-row" style="margin-top:6px"><label class="field" style="flex:1">Ukuran<input type="number" id="om-propFontSize" min="6" max="600" step="1"></label><label class="field" style="flex:1">Align<select id="om-propTextAlign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label></div>' +
      '<div class="om-props-row" style="margin-top:6px"><label class="field" style="flex:1">Spasi Huruf<input type="number" id="om-propLetterSpacing" step="0.05" value="0"></label><label class="field" style="flex:1">Spasi Baris<input type="number" id="om-propLineSpacing" step="0.05" value="1"></label></div>' +
    '</div>' +
    '<div class="om-props-sec" id="om-sec-blend">Blending &amp; Opacity</div>' + '<label class="field om-props-row"><span style="width:56px">Opacity</span><input type="range" id="om-propOp" min="0" max="100" step="1" value="100"><span id="om-propOpv">100%</span></label>' + '<label class="field">Blend mode<select id="om-propBlend">' + blendOpts + '</select></label>' + '<div class="om-props-sec" id="om-sec-fill">Color &amp; Fill</div>' + '<div id="om-propFillRow"><div class="om-props-row"><input type="color" id="om-propColor" title="Pilih warna"><input type="text" id="om-propFill" placeholder="#ff000000" spellcheck="false"></div><div id="om-propSw"></div></div>' + '<div class="om-props-sec" id="om-sec-xf">Move &amp; Transform</div>' + '<div class="om-props-row"><label class="field" style="flex:1">X<input type="number" id="om-propX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="om-propY" step="1"></label></div>' + '<div class="om-props-row"><label class="field" style="flex:1">Rot °<input type="number" id="om-propR" step="0.1"></label><label class="field" style="flex:1">Skala X %<input type="number" id="om-propSX" step="0.1"></label></div>' + '<div class="om-props-row"><label class="field" style="flex:1">Skala Y %<input type="number" id="om-propSY" step="0.1"></label><button class="iconbtn on" type="button" id="om-propLink" title="Kunci skala X &amp; Y biar selaras" style="width:44px;height:34px">🔗</button></div>' + '<div class="om-props-sec" id="om-sec-bord">Border &amp; Shadow</div>' + '<label class="check"><input type="checkbox" id="om-propBord"><span>Border (stroke)</span></label>' + '<div class="om-props-row" id="om-propBordRow"><label class="field" style="flex:1">Lebar<input type="number" id="om-propBordSize" min="0" step="1"></label><input type="color" id="om-propBordColor" title="Warna border"><select id="om-propBordDir" style="width:92px"><option value="outside">Luar</option><option value="center">Tengah</option><option value="inside">Dalam</option></select></div>' + '<label class="check"><input type="checkbox" id="om-propShad"><span>Bayangan</span></label>' + '<div class="om-props-row" id="om-propShadRow"><label class="field" style="flex:1">Size<input type="number" id="om-propShadSize" min="0" step="1"></label><input type="color" id="om-propShadColor" title="Warna bayangan"><label class="field" style="flex:1">X<input type="number" id="om-propShadX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="om-propShadY" step="1"></label></div>';
  document.body.appendChild(panel);
  const sw = panel.querySelector("#om-propSw");
  OM_PALETTE.forEach(c => {
    const i = document.createElement("i");
    i.style.background = c;
    i.title = c;
    i.addEventListener("click", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l) return;
      omPropsBegin(), l.fillColor = parseHexColor("ff" + c.slice(1)), panel.querySelector("#om-propFill").value = "#ff" + c.slice(1), panel.querySelector("#om-propColor").value = c, omPropsCommit();
    });
    sw.appendChild(i);
  });
  panel.querySelector("#om-pclose").addEventListener("click", () => {
    omPropsLayerId = null, panel.classList.remove("on");
  });
  const op = panel.querySelector("#om-propOp");
  op.addEventListener("input", () => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l || !l.transform) return;
    rt.omActProp = "op", omPropsBegin(), l.transform.opacity = l.transform.opacity || {
      value: [1],
      kfs: []
    }, omSetKeyable(l.transform.opacity, Number(op.value) / 100), panel.querySelector("#om-propOpv").textContent = op.value + "%", rt.V = true;
    try {
      rt.val2 && rt.val2.renderAt(rt.H);
    } catch (e) {}
  });
  op.addEventListener("change", () => omPropsCommit());
  panel.querySelector("#om-propBlend").addEventListener("change", e => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin(), l.blendMode = e.target.value, omPropsCommit();
  });
  const fillText = panel.querySelector("#om-propFill");
  fillText.addEventListener("change", () => {
    const v = String(fillText.value || "").trim();
    if (!/^#?[0-9a-f]{6,8}$/i.test(v)) return omPropsRefresh();
    const hex = (v[0] === "#" ? v.slice(1) : v);
    const full = hex.length === 6 ? "ff" + hex : hex.length === 7 ? "ff" + hex.slice(1) : hex;
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin(), l.fillColor = parseHexColor("#" + full), omPropsCommit();
  });
  panel.querySelector("#om-propColor").addEventListener("input", e => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin(), l.fillColor = parseHexColor("ff" + String(e.target.value).slice(1)), rt.V = true;
    try {
      rt.val2 && rt.val2.renderAt(rt.H);
    } catch (e) {}
    fillText.value = "#ff" + String(e.target.value).slice(1);
  });
  panel.querySelector("#om-propColor").addEventListener("change", () => omPropsCommit());
  // ---- Move & Transform (numerik, gaya desktop) ----
  let xfLink = true;
  const num = sel => panel.querySelector(sel);
  const readT = () => {
    const l = omResolveLayer(omPropsLayerId);
    return l && l.transform ? l.transform : null;
  };
  num("#om-propLink").addEventListener("click", () => {
    xfLink = !xfLink, num("#om-propLink").classList.toggle("on", xfLink);
  });
  num("#om-propX").addEventListener("change", () => {
    rt.omActProp = "loc"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    omPropsBegin(), omSetKeyable(t.location, [Number(num("#om-propX").value) || 0, Number(num("#om-propY").value) || 0, (t.location.value && t.location.value[2]) || 0]), omPropsCommit();
  });
  num("#om-propY").addEventListener("change", () => {
    rt.omActProp = "loc"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    omPropsBegin(), omSetKeyable(t.location, [Number(num("#om-propX").value) || 0, Number(num("#om-propY").value) || 0, (t.location.value && t.location.value[2]) || 0]), omPropsCommit();
  });
  num("#om-propR").addEventListener("change", () => {
    rt.omActProp = "rot"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    omPropsBegin(), omSetKeyable(t.rotation, Number(num("#om-propR").value) || 0), omPropsCommit();
  });
  num("#om-propSX").addEventListener("change", () => {
    rt.omActProp = "sc"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    const v = (Number(num("#om-propSX").value) || 0) / 100;
    xfLink && (num("#om-propSY").value = num("#om-propSX").value);
    omPropsBegin(), omSetKeyable(t.scale, [v, xfLink ? v : (Number(num("#om-propSY").value) || 0) / 100]), omPropsCommit();
  });
  num("#om-propSY").addEventListener("change", () => {
    rt.omActProp = "sc"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    const v = (Number(num("#om-propSY").value) || 0) / 100;
    xfLink && (num("#om-propSX").value = num("#om-propSY").value);
    omPropsBegin(), omSetKeyable(t.scale, [xfLink ? v : (Number(num("#om-propSX").value) || 0) / 100, v]), omPropsCommit();
  });
  // ---- Border & Shadow ----
  const bordChk = panel.querySelector("#om-propBord");
  const applyBord = live => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin();
    if (bordChk.checked) {
      const size = Math.max(0, Number(num("#om-propBordSize").value) || 4);
      const col = String(num("#om-propBordColor").value || "#ffffff");
      const dir = num("#om-propBordDir").value || "outside";
      l.border = {
        direction: dir,
        color: parseHexColor("ff" + col.slice(1)),
        size: size,
        enabled: true
      };
      num("#om-propBordSize").value = size;
    } else delete l.border;
    if (live) rt.V = true;
    try {
      rt.val2 && rt.val2.renderAt(rt.H);
    } catch (e) {}
    live && omPropsCommit();
  };
  bordChk.addEventListener("change", () => {
    num("#om-propBordRow").style.display = bordChk.checked ? "" : "none", applyBord(true);
  });
  num("#om-propBordSize").addEventListener("change", () => applyBord(true));
  num("#om-propBordDir").addEventListener("change", () => applyBord(true));
  num("#om-propBordColor").addEventListener("input", () => applyBord(false));
  num("#om-propBordColor").addEventListener("change", () => omPropsCommit());
  const shadChk = panel.querySelector("#om-propShad");
  const applyShad = live => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin();
    if (shadChk.checked) {
      const size = Math.max(0, Number(num("#om-propShadSize").value) || 8);
      const ox = Number(num("#om-propShadX").value) || 0;
      const oy = Number(num("#om-propShadY").value) || 4;
      const col = String(num("#om-propShadColor").value || "#000000");
      l.shadow = {
        enabled: true,
        direction: "outside",
        color: parseHexColor("80" + col.slice(1)),
        size: size,
        offset: [ox, oy]
      };
      num("#om-propShadSize").value = size;
    } else delete l.shadow;
    if (live) rt.V = true;
    try {
      rt.val2 && rt.val2.renderAt(rt.H);
    } catch (e) {}
    live && omPropsCommit();
  };
  shadChk.addEventListener("change", () => {
    num("#om-propShadRow").style.display = shadChk.checked ? "" : "none", applyShad(true);
  });
  num("#om-propShadSize").addEventListener("change", () => applyShad(true));
  num("#om-propShadX").addEventListener("change", () => applyShad(true));
  num("#om-propShadY").addEventListener("change", () => applyShad(true));
  num("#om-propShadColor").addEventListener("input", () => applyShad(false));
  num("#om-propShadColor").addEventListener("change", () => omPropsCommit());

  // ---- Text & Typography event listeners ----
  const txtContent = num("#om-propText");
  if (txtContent) {
    txtContent.addEventListener("input", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.textContent = txtContent.value;
      rt.V = true;
      try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e) {}
    });
    txtContent.addEventListener("change", () => omPropsCommit());
  }

  const txtFont = num("#om-propFont");
  if (txtFont) {
    txtFont.addEventListener("change", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      const sel = txtFont.value;
      omEnsureGoogleFont(sel);
      l.font = (rt.val2 && rt.val2.customFonts && rt.val2.customFonts.has(sel)) ? sel : "googlefonts?name=" + encodeURIComponent(sel);
      rt.V = true;
      try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e) {}
      omPropsCommit();
    });
  }

  const txtFontImport = num("#om-propFontImport");
  const txtFontFile = num("#om-propFontFile");
  if (txtFontImport && txtFontFile) {
    txtFontImport.addEventListener("click", () => txtFontFile.click());
    txtFontFile.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const fontName = await omImportFontFile(file);
        if (fontName) {
          const l = omResolveLayer(omPropsLayerId);
          if (l && l.tag === "text") {
            omPropsBegin();
            l.font = "imported?name=" + encodeURIComponent(file.name);
            omPropsCommit();
          }
          omPropsRefresh();
          rt.handle9("[FONT] Font " + fontName + " berhasil diimpor.");
        }
      } catch (err) {
        alert("Gagal impor font: " + err.message);
      }
    });
  }

  const txtFontSize = num("#om-propFontSize");
  if (txtFontSize) {
    txtFontSize.addEventListener("input", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.fontSize = Math.max(1, Number(txtFontSize.value) || 28);
      rt.V = true;
      try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e) {}
    });
    txtFontSize.addEventListener("change", () => omPropsCommit());
  }

  const txtAlign = num("#om-propTextAlign");
  if (txtAlign) {
    txtAlign.addEventListener("change", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.align = txtAlign.value;
      omPropsCommit();
    });
  }

  const txtLetSp = num("#om-propLetterSpacing");
  if (txtLetSp) {
    txtLetSp.addEventListener("input", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.letterSpacing = Number(txtLetSp.value) || 0;
      rt.V = true;
      try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e) {}
    });
    txtLetSp.addEventListener("change", () => omPropsCommit());
  }

  const txtLineSp = num("#om-propLineSpacing");
  if (txtLineSp) {
    txtLineSp.addEventListener("input", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.lineSpacing = Math.max(0.1, Number(txtLineSp.value) || 1);
      rt.V = true;
      try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e) {}
    });
    txtLineSp.addEventListener("change", () => omPropsCommit());
  }

  const kfSec = document.createElement("div");
  kfSec.className = "om-props-sec", kfSec.id = "om-sec-kf", kfSec.textContent = "Keyframe";
  const kfRow = document.createElement("div");
  kfRow.className = "om-props-row", kfRow.style.cssText = "flex-wrap:wrap;gap:5px";
  [["P", "loc"], ["R", "rot"], ["S", "sc"], ["O", "op"]].forEach(([lab, prop2]) => {
    const b = document.createElement("button");
    b.type = "button", b.dataset.kfp = prop2, b.textContent = "◇ " + lab, b.title = "Tambah keyframe";
    b.addEventListener("click", () => {
      rt.omActProp = prop2, rt.omKfInsert(prop2);
    });
    kfRow.appendChild(b);
  });
  const cvb = document.createElement("button");
  cvb.type = "button", cvb.className = "btn sm", cvb.id = "om-open-curve", cvb.textContent = "Curve…", cvb.disabled = true, cvb.title = "Buka curve editor";
  cvb.addEventListener("click", () => rt.omOpenCurve());
  kfRow.appendChild(cvb), panel.appendChild(kfSec), panel.appendChild(kfRow);
}
omInitPropsPanel();
// hook seleksi layer (rt.apply13 dipanggil tiap ada layer dipilih rt.di timeline/scene-tree)
rt.apply13 = (function(orig) {
  return function(a, b) {
    const r = orig(a, b);
    try {
      omPropsLayerId = a ? a.id : null, omPropsRefresh();
      if (typeof window.omOnLayerSelected === "function") window.omOnLayerSelected(a);
    } catch (e) {}
    return r;
  };
})(rt.apply13);
// refresh panel saat timeline rt.di-rebuild (undo/reorder/dll)
rt.bind4 = (function(orig) {
  return function() {
    const r = orig.apply(this, arguments);
    try {
      omPropsRefresh();
    } catch (e) {}
    return r;
  };
})(rt.bind4);
// ---------- Element Edit Panel (strip bawah, gaya AM) ----------

  defineRtProp('omPropsLayerId', () => omPropsLayerId, v => { omPropsLayerId = v; });
  registerRt({ omResolveLayer, omSetKeyable, omGetFontList, omEnsureGoogleFont, omImportFontFile, omPropsRefresh });
}
