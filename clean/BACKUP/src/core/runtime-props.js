import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { parseHexColor } from './easing.js';
import { normalizeBlendMode } from './geometry.js';

export function initRuntimeProps() {
var mcPropsLayerId = null,
  mcPropsSnap = null;
var MC_BLENDS = [
  ["Normal", ["normal"]],
  ["Darken", ["multiply", "darken", "color-burn", "linear-burn", "darker-color"]],
  ["Lighten", ["screen", "lighten", "color-dodge", "linear-dodge", "lighter-color", "add", "plus"]],
  ["Difference", ["difference", "diff", "exclusion", "subtract", "divide"]],
  ["Contrast", ["overlay", "soft-overlay", "soft-light", "hard-light", "vivid-light", "pin-light", "linear-light"]],
  ["Color", ["hue", "saturation", "color", "luminance"]],
  ["Mask", ["mask", "clipping-mask", "mask-fill", "mask-exclude", "exclude", "dst-in", "dst-out"]]
];
var MC_PALETTE = ["#ffff00", "#ff9900", "#ff0000", "#ff00cc", "#9900ff", "#0066ff", "#00ccff", "#00cc66", "#ffffff", "#999999", "#000000"];
function mcResolveLayer(id) {
  let f = null;
  if (!sharedRuntimeState.activeScene) return null;
  sharedRuntimeState.mcWalkScenes(sharedRuntimeState.activeScene, sc => {
    (sc.layers || []).forEach(l => {
      if (!f && String(l.id) === String(id)) f = l;
    });
  });
  return f;
}
function mcPropsBegin() {
  if (!mcPropsSnap) mcPropsSnap = sharedRuntimeState.sceneSnapshot();
}
function mcPropsCommit() {
  if (mcPropsSnap) sharedRuntimeState.pushUndo(mcPropsSnap), mcPropsSnap = null;
  sharedRuntimeState.isDirty = true;
  try {
    sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
  } catch (e) {}
  try {
    sharedRuntimeState.mcKfRefresh();
  } catch (e) {}
}
function mcSetKeyable(prop, v) {
  if (!prop) return;
  prop.kfs = prop.kfs || [];
  const arr = Array.isArray(v) ? v : [v];
  prop.value = arr;
  if (prop.kfs.length) {
    const t = sharedRuntimeState.playheadTimeMs / 1000;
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
const MC_DEFAULT_FONTS = [
  "Roboto", "Space Grotesk", "Montserrat", "Poppins", "Oswald", "Bebas Neue",
  "Inter", "Playfair Display", "Anton", "Pacifico", "Caveat", "Dancing Script",
  "Cinzel", "Permanent Marker", "Raleway", "Merriweather", "Lobster", "Roboto Mono",
  "Comic Neue", "Fredoka", "Kanit", "Outfit", "Comfortaa", "Rubik", "Righteous",
  "Bungee", "Abril Fatface", "Titan One", "Alfa Slab One", "Archivo Black",
  "Syne", "Work Sans", "Plus Jakarta Sans", "DM Sans", "Urbanist"
];

function mcGetFontList() {
  const custom = (sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.customFonts ? Array.from(sharedRuntimeState.renderEngine.customFonts.keys()) : []).filter(f => !f.includes("/"));
  const extra = (typeof window !== "undefined" && window.MC_FONTS ? window.MC_FONTS.map(f => f.name) : []);
  const set = new Set([...custom, ...extra, ...MC_DEFAULT_FONTS]);
  return Array.from(set);
}

function mcEnsureGoogleFont(fontName) {
  if (!fontName || fontName === "Roboto" || fontName === "sans-serif") return;
  if (sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.customFonts && sharedRuntimeState.renderEngine.customFonts.has(fontName)) return;
  if (typeof document !== "undefined" && document.querySelector(`link[data-font="${fontName}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.dataset.font = fontName;
  link.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(fontName).replace(/%20/g, "+") + ":wght@300;400;500;600;700;800;900&display=swap";
  document.head.appendChild(link);
  if (document.fonts && document.fonts.load) {
    document.fonts.load(`16px "${fontName}"`).then(() => {
      sharedRuntimeState.isDirty = true;
      try { sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs); } catch (e) {}
    }).catch(() => {});
  }
}

async function mcImportFontFile(file) {
  if (!file) return null;
  const fontName = file.name.replace(/\.[^/.]+$/, "");
  await window.MC.loadFont(fontName, file);
  if (sharedRuntimeState.renderEngine) {
    sharedRuntimeState.renderEngine.customFonts.set(fontName, fontName);
  }
  if (typeof window !== "undefined" && window.MC_FONTS) {
    window.MC_FONTS.unshift({ name: fontName, family: fontName, popular: true });
  }
  mcEnsureGoogleFont(fontName);
  return fontName;
}

function mcPropsRefresh() {
  const panel = document.getElementById("mc-props");
  if (!panel) return;
  const layer = mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null;
  if (!layer) {
    panel.classList.remove("on");
    const bar0 = document.getElementById("mc-elembar");
    bar0 && bar0.classList.remove("on");
    try {
      sharedRuntimeState.mcBarUpdate(null);
    } catch (e) {}
    return;
  }
  panel.classList.add("on");
  const bar0 = document.getElementById("mc-elembar");
  bar0 && bar0.classList.add("on");
  try {
    sharedRuntimeState.mcBarUpdate(layer);
  } catch (e) {}
  const q = sel => panel.querySelector(sel);
  const xf = layer.transform || {};
  const loc = (xf.location && xf.location.value) || [0, 0];
  const rot = (xf.rotation && xf.rotation.value) || [0];
  const sc = (xf.scale && xf.scale.value) || [1, 1];
  q("#mc-propX").value = Math.round(Number(loc[0]) || 0);
  q("#mc-propY").value = Math.round(Number(loc[1]) || 0);
  q("#mc-propR").value = (Number(rot[0]) || 0).toFixed(1);
  q("#mc-propSX").value = (Number(sc[0]) * 100).toFixed(1);
  q("#mc-propSY").value = (Number(sc[1]) * 100).toFixed(1);
  try { sharedRuntimeState.mcKfRefresh(); } catch (e) {}
  const bd = layer.border;
  q("#mc-propBord").checked = !!(bd && bd.size > 0);
  q("#mc-propBordRow").style.display = q("#mc-propBord").checked ? "" : "none";
  if (bd) {
    q("#mc-propBordSize").value = bd.size || 0;
    q("#mc-propBordDir").value = bd.direction || "outside";
    const c = sharedRuntimeState.mcHexFrom(bd.color);
    q("#mc-propBordColor").value = /^#[0-9a-f]{9}$/i.test(c) ? "#" + c.slice(3) : c;
  }
  const sh = layer.shadow;
  q("#mc-propShad").checked = !!(sh && sh.enabled !== false && (sh.size > 0 || (sh.offset && (sh.offset[0] || sh.offset[1]))));
  q("#mc-propShadRow").style.display = q("#mc-propShad").checked ? "" : "none";
  if (sh) {
    q("#mc-propShadSize").value = sh.size || 0;
    q("#mc-propShadX").value = (sh.offset || [0, 0])[0];
    q("#mc-propShadY").value = (sh.offset || [0, 0])[1];
    const c2 = sharedRuntimeState.mcHexFrom(sh.color);
    q("#mc-propShadColor").value = /^#[0-9a-f]{9}$/i.test(c2) ? "#" + c2.slice(3) : c2;
  }
  panel.querySelector("#mc-pname2").textContent = layer.label || layer.id || "Layer";
  panel.querySelector("#mc-ptype2").textContent = (layer.tag || "") + (layer.shapeType ? " · " + layer.shapeType : "");
  const opv = layer.transform && layer.transform.opacity && layer.transform.opacity.value ? Number(layer.transform.opacity.value[0]) : 1;
  panel.querySelector("#mc-propOp").value = Math.round(opv * 100);
  panel.querySelector("#mc-propOpv").textContent = Math.round(opv * 100) + "%";
  panel.querySelector("#mc-propBlend").value = normalizeBlendMode(layer.blendMode);

  const isText = layer.tag === "text";
  const secText = panel.querySelector("#mc-sec-text");
  const rowText = panel.querySelector("#mc-propTextRow");
  if (secText) secText.style.display = isText ? "" : "none";
  if (rowText) rowText.style.display = isText ? "" : "none";
  if (isText) {
    const pt = panel.querySelector("#mc-propText");
    if (pt) pt.value = layer.textContent || "";
    const ps = panel.querySelector("#mc-propFontSize");
    if (ps) ps.value = layer.fontSize || 28;
    const pa = panel.querySelector("#mc-propTextAlign");
    if (pa) pa.value = layer.align || "center";
    const pl = panel.querySelector("#mc-propLetterSpacing");
    if (pl) pl.value = layer.letterSpacing !== undefined ? layer.letterSpacing : 0;
    const pm = panel.querySelector("#mc-propLineSpacing");
    if (pm) pm.value = layer.lineSpacing !== undefined ? layer.lineSpacing : 1;

    let curFont = layer.font || "Roboto";
    if (curFont.includes("name=")) {
      const m = curFont.match(/name=([^&]+)/);
      if (m) curFont = decodeURIComponent(m[1]).replace(/\.[^/.]+$/, "");
    }
    const fontSel = panel.querySelector("#mc-propFont");
    if (fontSel) {
      const fonts = mcGetFontList();
      if (!fonts.includes(curFont)) fonts.unshift(curFont);
      fontSel.innerHTML = fonts.map(f => '<option value="' + f + '"' + (f === curFont ? ' selected' : '') + '>' + f + '</option>').join("");
    }
    mcEnsureGoogleFont(curFont);
  }

  const noFill = layer.tag === "audio" || layer.fillType === "media";
  panel.querySelector("#mc-propFillRow").style.display = noFill ? "none" : "";
  if (!noFill) {
    const hex = sharedRuntimeState.mcHexFrom(layer.fillColor);
    panel.querySelector("#mc-propFill").value = hex;
    const ci = panel.querySelector("#mc-propColor");
    if (/^#[0-9a-f]{8}$/i.test(hex)) ci.value = hex.slice(0, 3) === "#ff" || hex.length === 9 ? "#" + hex.slice(3) : hex;
  }
}
function mcInitPropsPanel() {
  if (document.getElementById("mc-props")) return;
  const st = document.createElement("style");
  st.textContent = "#mc-props{position:fixed;top:56px;right:8px;width:268px;max-height:calc(100vh - 200px);overflow:auto;background:var(--panel);border:1px solid var(--line2);border-radius:14px;z-index:9998;display:none;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:10px 12px 14px}#mc-props.on{display:block}.mc-props-head{display:flex;gap:6px;align-items:center;justify-content:space-between}.mc-props-head strong{font-size:.9rem}.mc-props-head span{font-size:.64rem;color:var(--muted);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mc-props-sec{font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:12px 0 6px;border-top:1px solid var(--line2);padding-top:10px}.mc-props-sec:first-of-type{border-top:0;padding-top:0;margin-top:4px}.mc-props-row{display:flex;gap:6px;align-items:center}.mc-props-row input[type=text]{flex:1;min-width:0;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:7px 8px;font-size:.8rem}#mc-propColor{width:36px;height:32px;padding:0;border:1px solid var(--line2);border-radius:8px;background:var(--card);cursor:pointer}#mc-propBlend,#mc-propOp{width:100%}#mc-propSw{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#mc-propSw i{width:20px;height:20px;border-radius:5px;cursor:pointer;border:1px solid rgba(255,255,255,.3);display:block}#mc-propOpv{font-size:.78rem;min-width:38px;text-align:right}";
  document.head.appendChild(st);
  const panel = document.createElement("div");
  panel.id = "mc-props";
  const blendOpts = MC_BLENDS.map(([g, list]) => '<optgroup label="' + g + '">' + list.map(v => '<option value="' + v + '">' + v + "</option>").join("") + "</optgroup>").join("");
  panel.innerHTML = '<div class="mc-props-head"><strong id="mc-pname2">-</strong><span id="mc-ptype2"></span><button class="iconbtn" type="button" id="mc-pclose" style="width:28px;height:28px">✕</button></div>' +
    '<div class="mc-props-sec" id="mc-sec-text" style="display:none">Teks &amp; Tipografi</div>' +
    '<div id="mc-propTextRow" style="display:none">' +
      '<label class="field">Isi Teks<textarea id="mc-propText" rows="2" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px;font-size:.82rem" spellcheck="false"></textarea></label>' +
      '<label class="field" style="margin-top:6px">Pilihan Fon<div style="display:flex;gap:6px"><select id="mc-propFont" style="flex:1"></select><input type="file" id="mc-propFontFile" accept=".ttf,.otf,.woff,.woff2" style="display:none"><button type="button" class="btn sm" id="mc-propFontImport" title="Impor file fon (.ttf, .otf, .woff)" style="white-space:nowrap">+ Impor</button></div></label>' +
      '<div class="mc-props-row" style="margin-top:6px"><label class="field" style="flex:1">Ukuran<input type="number" id="mc-propFontSize" min="6" max="600" step="1"></label><label class="field" style="flex:1">Align<select id="mc-propTextAlign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label></div>' +
      '<div class="mc-props-row" style="margin-top:6px"><label class="field" style="flex:1">Spasi Huruf<input type="number" id="mc-propLetterSpacing" step="0.05" value="0"></label><label class="field" style="flex:1">Spasi Baris<input type="number" id="mc-propLineSpacing" step="0.05" value="1"></label></div>' +
    '</div>' +
    '<div class="mc-props-sec" id="mc-sec-blend">Blending &amp; Opacity</div>' + '<label class="field mc-props-row"><span style="width:56px">Opacity</span><input type="range" id="mc-propOp" min="0" max="100" step="1" value="100"><span id="mc-propOpv">100%</span></label>' + '<label class="field">Blend mode<select id="mc-propBlend">' + blendOpts + '</select></label>' + '<div class="mc-props-sec" id="mc-sec-fill">Color &amp; Fill</div>' + '<div id="mc-propFillRow"><div class="mc-props-row"><input type="color" id="mc-propColor" title="Pilih warna"><input type="text" id="mc-propFill" placeholder="#ff000000" spellcheck="false"></div><div id="mc-propSw"></div></div>' + '<div class="mc-props-sec" id="mc-sec-xf">Move &amp; Transform</div>' + '<div class="mc-props-row"><label class="field" style="flex:1">X<input type="number" id="mc-propX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="mc-propY" step="1"></label></div>' + '<div class="mc-props-row"><label class="field" style="flex:1">Rot °<input type="number" id="mc-propR" step="0.1"></label><label class="field" style="flex:1">Skala X %<input type="number" id="mc-propSX" step="0.1"></label></div>' + '<div class="mc-props-row"><label class="field" style="flex:1">Skala Y %<input type="number" id="mc-propSY" step="0.1"></label><button class="iconbtn on" type="button" id="mc-propLink" title="Kunci skala X &amp; Y biar selaras" style="width:44px;height:34px">🔗</button></div>' + '<div class="mc-props-sec" id="mc-sec-bord">Border &amp; Shadow</div>' + '<label class="check"><input type="checkbox" id="mc-propBord"><span>Border (stroke)</span></label>' + '<div class="mc-props-row" id="mc-propBordRow"><label class="field" style="flex:1">Lebar<input type="number" id="mc-propBordSize" min="0" step="1"></label><input type="color" id="mc-propBordColor" title="Warna border"><select id="mc-propBordDir" style="width:92px"><option value="outside">Luar</option><option value="center">Tengah</option><option value="inside">Dalam</option></select></div>' + '<label class="check"><input type="checkbox" id="mc-propShad"><span>Bayangan</span></label>' + '<div class="mc-props-row" id="mc-propShadRow"><label class="field" style="flex:1">Size<input type="number" id="mc-propShadSize" min="0" step="1"></label><input type="color" id="mc-propShadColor" title="Warna bayangan"><label class="field" style="flex:1">X<input type="number" id="mc-propShadX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="mc-propShadY" step="1"></label></div>';
  document.body.appendChild(panel);
  const sw = panel.querySelector("#mc-propSw");
  MC_PALETTE.forEach(c => {
    const i = document.createElement("i");
    i.style.background = c;
    i.title = c;
    i.addEventListener("click", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l) return;
      mcPropsBegin(), l.fillColor = parseHexColor("ff" + c.slice(1)), panel.querySelector("#mc-propFill").value = "#ff" + c.slice(1), panel.querySelector("#mc-propColor").value = c, mcPropsCommit();
    });
    sw.appendChild(i);
  });
  panel.querySelector("#mc-pclose").addEventListener("click", () => {
    mcPropsLayerId = null, panel.classList.remove("on");
  });
  const op = panel.querySelector("#mc-propOp");
  op.addEventListener("input", () => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l || !l.transform) return;
    sharedRuntimeState.mcActProp = "op", mcPropsBegin(), l.transform.opacity = l.transform.opacity || {
      value: [1],
      kfs: []
    }, mcSetKeyable(l.transform.opacity, Number(op.value) / 100), panel.querySelector("#mc-propOpv").textContent = op.value + "%", sharedRuntimeState.isDirty = true;
    try {
      sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
    } catch (e) {}
  });
  op.addEventListener("change", () => mcPropsCommit());
  panel.querySelector("#mc-propBlend").addEventListener("change", e => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin(), l.blendMode = e.target.value, mcPropsCommit();
  });
  const fillText = panel.querySelector("#mc-propFill");
  fillText.addEventListener("change", () => {
    const v = String(fillText.value || "").trim();
    if (!/^#?[0-9a-f]{6,8}$/i.test(v)) return mcPropsRefresh();
    const hex = (v[0] === "#" ? v.slice(1) : v);
    const full = hex.length === 6 ? "ff" + hex : hex.length === 7 ? "ff" + hex.slice(1) : hex;
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin(), l.fillColor = parseHexColor("#" + full), mcPropsCommit();
  });
  panel.querySelector("#mc-propColor").addEventListener("input", e => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin(), l.fillColor = parseHexColor("ff" + String(e.target.value).slice(1)), sharedRuntimeState.isDirty = true;
    try {
      sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
    } catch (e) {}
    fillText.value = "#ff" + String(e.target.value).slice(1);
  });
  panel.querySelector("#mc-propColor").addEventListener("change", () => mcPropsCommit());

  let xfLink = true;
  const num = sel => panel.querySelector(sel);
  const readT = () => {
    const l = mcResolveLayer(mcPropsLayerId);
    return l && l.transform ? l.transform : null;
  };
  num("#mc-propLink").addEventListener("click", () => {
    xfLink = !xfLink, num("#mc-propLink").classList.toggle("on", xfLink);
  });
  num("#mc-propX").addEventListener("change", () => {
    sharedRuntimeState.mcActProp = "loc"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    mcPropsBegin(), mcSetKeyable(t.location, [Number(num("#mc-propX").value) || 0, Number(num("#mc-propY").value) || 0, (t.location.value && t.location.value[2]) || 0]), mcPropsCommit();
  });
  num("#mc-propY").addEventListener("change", () => {
    sharedRuntimeState.mcActProp = "loc"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    mcPropsBegin(), mcSetKeyable(t.location, [Number(num("#mc-propX").value) || 0, Number(num("#mc-propY").value) || 0, (t.location.value && t.location.value[2]) || 0]), mcPropsCommit();
  });
  num("#mc-propR").addEventListener("change", () => {
    sharedRuntimeState.mcActProp = "rot"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    mcPropsBegin(), mcSetKeyable(t.rotation, Number(num("#mc-propR").value) || 0), mcPropsCommit();
  });
  num("#mc-propSX").addEventListener("change", () => {
    sharedRuntimeState.mcActProp = "sc"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    const v = (Number(num("#mc-propSX").value) || 0) / 100;
    xfLink && (num("#mc-propSY").value = num("#mc-propSX").value);
    mcPropsBegin(), mcSetKeyable(t.scale, [v, xfLink ? v : (Number(num("#mc-propSY").value) || 0) / 100]), mcPropsCommit();
  });
  num("#mc-propSY").addEventListener("change", () => {
    sharedRuntimeState.mcActProp = "sc"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    const v = (Number(num("#mc-propSY").value) || 0) / 100;
    xfLink && (num("#mc-propSX").value = num("#mc-propSY").value);
    mcPropsBegin(), mcSetKeyable(t.scale, [xfLink ? v : (Number(num("#mc-propSX").value) || 0) / 100, v]), mcPropsCommit();
  });

  const bordChk = panel.querySelector("#mc-propBord");
  const applyBord = live => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin();
    if (bordChk.checked) {
      const size = Math.max(0, Number(num("#mc-propBordSize").value) || 4);
      const col = String(num("#mc-propBordColor").value || "#ffffff");
      const dir = num("#mc-propBordDir").value || "outside";
      l.border = {
        direction: dir,
        color: parseHexColor("ff" + col.slice(1)),
        size: size,
        enabled: true
      };
      num("#mc-propBordSize").value = size;
    } else delete l.border;
    if (live) sharedRuntimeState.isDirty = true;
    try {
      sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
    } catch (e) {}
    live && mcPropsCommit();
  };
  bordChk.addEventListener("change", () => {
    num("#mc-propBordRow").style.display = bordChk.checked ? "" : "none", applyBord(true);
  });
  num("#mc-propBordSize").addEventListener("change", () => applyBord(true));
  num("#mc-propBordDir").addEventListener("change", () => applyBord(true));
  num("#mc-propBordColor").addEventListener("input", () => applyBord(false));
  num("#mc-propBordColor").addEventListener("change", () => mcPropsCommit());
  const shadChk = panel.querySelector("#mc-propShad");
  const applyShad = live => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin();
    if (shadChk.checked) {
      const size = Math.max(0, Number(num("#mc-propShadSize").value) || 8);
      const ox = Number(num("#mc-propShadX").value) || 0;
      const oy = Number(num("#mc-propShadY").value) || 4;
      const col = String(num("#mc-propShadColor").value || "#000000");
      l.shadow = {
        enabled: true,
        direction: "outside",
        color: parseHexColor("80" + col.slice(1)),
        size: size,
        offset: [ox, oy]
      };
      num("#mc-propShadSize").value = size;
    } else delete l.shadow;
    if (live) sharedRuntimeState.isDirty = true;
    try {
      sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
    } catch (e) {}
    live && mcPropsCommit();
  };
  shadChk.addEventListener("change", () => {
    num("#mc-propShadRow").style.display = shadChk.checked ? "" : "none", applyShad(true);
  });
  num("#mc-propShadSize").addEventListener("change", () => applyShad(true));
  num("#mc-propShadX").addEventListener("change", () => applyShad(true));
  num("#mc-propShadY").addEventListener("change", () => applyShad(true));
  num("#mc-propShadColor").addEventListener("input", () => applyShad(false));
  num("#mc-propShadColor").addEventListener("change", () => mcPropsCommit());

  const txtContent = num("#mc-propText");
  if (txtContent) {
    txtContent.addEventListener("input", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.textContent = txtContent.value;
      sharedRuntimeState.isDirty = true;
      try { sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs); } catch (e) {}
    });
    txtContent.addEventListener("change", () => mcPropsCommit());
  }

  const txtFont = num("#mc-propFont");
  if (txtFont) {
    txtFont.addEventListener("change", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      const sel = txtFont.value;
      mcEnsureGoogleFont(sel);
      l.font = (sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.customFonts && sharedRuntimeState.renderEngine.customFonts.has(sel)) ? sel : "googlefonts?name=" + encodeURIComponent(sel);
      sharedRuntimeState.isDirty = true;
      try { sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs); } catch (e) {}
      mcPropsCommit();
    });
  }

  const txtFontImport = num("#mc-propFontImport");
  const txtFontFile = num("#mc-propFontFile");
  if (txtFontImport && txtFontFile) {
    txtFontImport.addEventListener("click", () => txtFontFile.click());
    txtFontFile.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const fontName = await mcImportFontFile(file);
        if (fontName) {
          const l = mcResolveLayer(mcPropsLayerId);
          if (l && l.tag === "text") {
            mcPropsBegin();
            l.font = "imported?name=" + encodeURIComponent(file.name);
            mcPropsCommit();
          }
          mcPropsRefresh();
          sharedRuntimeState.appendLogMessage("[FONT] Font " + fontName + " berhasil diimpor.");
        }
      } catch (err) {
        alert("Gagal impor font: " + err.message);
      }
    });
  }

  const txtFontSize = num("#mc-propFontSize");
  if (txtFontSize) {
    txtFontSize.addEventListener("input", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.fontSize = Math.max(1, Number(txtFontSize.value) || 28);
      sharedRuntimeState.isDirty = true;
      try { sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs); } catch (e) {}
    });
    txtFontSize.addEventListener("change", () => mcPropsCommit());
  }

  const txtAlign = num("#mc-propTextAlign");
  if (txtAlign) {
    txtAlign.addEventListener("change", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.align = txtAlign.value;
      mcPropsCommit();
    });
  }

  const txtLetSp = num("#mc-propLetterSpacing");
  if (txtLetSp) {
    txtLetSp.addEventListener("input", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.letterSpacing = Number(txtLetSp.value) || 0;
      sharedRuntimeState.isDirty = true;
      try { sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs); } catch (e) {}
    });
    txtLetSp.addEventListener("change", () => mcPropsCommit());
  }

  const txtLineSp = num("#mc-propLineSpacing");
  if (txtLineSp) {
    txtLineSp.addEventListener("input", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.lineSpacing = Math.max(0.1, Number(txtLineSp.value) || 1);
      sharedRuntimeState.isDirty = true;
      try { sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs); } catch (e) {}
    });
    txtLineSp.addEventListener("change", () => mcPropsCommit());
  }

  const kfSec = document.createElement("div");
  kfSec.className = "mc-props-sec", kfSec.id = "mc-sec-kf", kfSec.textContent = "Keyframe";
  const kfRow = document.createElement("div");
  kfRow.className = "mc-props-row", kfRow.style.cssText = "flex-wrap:wrap;gap:5px";
  [["P", "loc"], ["R", "rot"], ["S", "sc"], ["O", "op"]].forEach(([lab, prop2]) => {
    const b = document.createElement("button");
    b.type = "button", b.dataset.kfp = prop2, b.textContent = "◇ " + lab, b.title = "Tambah keyframe";
    b.addEventListener("click", () => {
      sharedRuntimeState.mcActProp = prop2, sharedRuntimeState.mcKfInsert(prop2);
    });
    kfRow.appendChild(b);
  });
  const cvb = document.createElement("button");
  cvb.type = "button", cvb.className = "btn sm", cvb.id = "mc-open-curve", cvb.textContent = "Curve…", cvb.disabled = true, cvb.title = "Buka curve editor";
  cvb.addEventListener("click", () => sharedRuntimeState.mcOpenCurve());
  kfRow.appendChild(cvb), panel.appendChild(kfSec), panel.appendChild(kfRow);
}
mcInitPropsPanel();

sharedRuntimeState.activeSlotIndex = (function(orig) {
  return function(a, b) {
    const r = orig(a, b);
    try {
      mcPropsLayerId = a ? a.id : null, mcPropsRefresh();
      if (typeof window.mcOnLayerSelected === "function") window.mcOnLayerSelected(a);
    } catch (e) {}
    return r;
  };
})(sharedRuntimeState.activeSlotIndex);

sharedRuntimeState.renderTimeline = (function(orig) {
  return function() {
    const r = orig.apply(this, arguments);
    try {
      mcPropsRefresh();
    } catch (e) {}
    return r;
  };
})(sharedRuntimeState.renderTimeline);

  defineRuntimeProperty('mcPropsLayerId', () => mcPropsLayerId, v => { mcPropsLayerId = v; });
  registerRuntimeExports({ mcResolveLayer, mcSetKeyable, mcGetFontList, mcEnsureGoogleFont, mcImportFontFile, mcPropsRefresh });
}
