import { rt, registerRt, defineRtProp } from './runtime-shared.js';
import { parseHexColor, render, on } from './easing.js';
import { res, max } from './geometry.js';
import { OM_RATIOS, OM_RES, OM_FPS, OM_BGS, omEven, omSizeFromRatio } from '../catalog/shapes-catalog.js';

export function initRuntimeProject() {
function omProjectXml(cfg) {
  return '<?xml version=\'1.0\' encoding=\'UTF-8\' ?><scene title="' + cfg.name + '" width="' + cfg.w + '" height="' + cfg.h + '" exportWidth="' + cfg.w + '" exportHeight="' + cfg.h + '" precompose="dynamicResolution" bgcolor="' + cfg.bg + '" totalTime="10000" fps="' + cfg.fps + '" modifiedTime="' + Date.now() + '" amver="1028425" ffver="106" am="com.alightcreative.motion/5.0.273.1028425" amplatform="android" retime="freeze" retimeAdaptFPS="false"></scene>';
}
function showOmProjectDialog() {
  if (document.getElementById("om-dialog-back")) return;
  const st = {
    name: "Proyek Baru",
    ratio: "9:16",
    res: 1080,
    custom: false,
    w: 1080,
    h: 1920,
    lock: true,
    fps: 30,
    bg: 0
  };
  const back = document.createElement("div");
  back.id = "om-dialog-back";
  back.innerHTML = `
    <div class="om-dialog">
      <h2>Buat Proyek</h2>
      <div class="om-field"><label>Nama Proyek</label>
        <div class="om-row"><input type="text" id="om-name" value="Proyek Baru" /><button class="iconbtn" type="button" id="om-name-x" aria-label="Bersihkan">✕</button></div>
      </div>
      <div class="om-field"><label>Aspect Ratio</label><div class="om-chips" id="om-aspect"></div></div>
      <div class="om-field"><label>Resolusi</label><div class="om-chips" id="om-res"></div></div>
      <div class="om-field" id="om-customrow" style="display:none"><label>Custom Resolution</label>
        <div class="om-row">
          <input type="number" id="om-w" min="16" max="7680" step="2" value="1080" aria-label="Width" />
          <button class="iconbtn" type="button" id="om-lock" title="Kunci rasio">🔗</button>
          <input type="number" id="om-h" min="16" max="7680" step="2" value="1920" aria-label="Height" />
        </div>
        <div class="om-sizeinfo">Komposisi: <b id="om-size">1080 × 1920</b></div>
      </div>
      <div class="om-field"><label>Frame Rate</label><div class="om-chips" id="om-fps"></div></div>
      <div class="om-field"><label>Latar Belakang</label><div class="om-row" id="om-bg"></div></div>
      <button class="om-btn primary" type="button" id="om-create">BUAT PROYEK</button>
      <button class="om-btn" type="button" id="om-cancel" style="margin-top:8px;background:var(--card);color:var(--text);border:1px solid var(--line2)">Batal</button>
    </div>`;
  document.body.appendChild(back);
  const $ = sel => back.querySelector(sel);
  const render = () => {
    back.querySelectorAll("#om-aspect .om-chip").forEach(c => c.classList.toggle("on", c.dataset.k === (st.custom ? "custom" : st.ratio)));
    back.querySelectorAll("#om-res .om-chip").forEach(c => c.classList.toggle("on", Number(c.dataset.k) === st.res));
    back.querySelectorAll("#om-fps .om-chip").forEach(c => c.classList.toggle("on", Number(c.dataset.k) === st.fps));
    back.querySelectorAll("#om-bg .om-sw").forEach((c, i) => c.classList.toggle("on", i === st.bg));
    $("#om-customrow").style.display = st.custom || st.res === 0 ? "" : "none";
    $("#om-lock").classList.toggle("on", st.lock);
    $("#om-w").value = st.w, $("#om-h").value = st.h;
    const sizeEl = $("#om-size");
    if (sizeEl) sizeEl.textContent = st.w + " × " + st.h;
  };
  const aspectBox = $("#om-aspect");
  Object.keys(OM_RATIOS).forEach(k => {
    const b = document.createElement("button");
    b.type = "button", b.className = "om-chip", b.dataset.k = k, b.textContent = k;
    b.addEventListener("click", () => {
      st.ratio = k, st.custom = false;
      if (st.res !== 0) {
        const sz = omSizeFromRatio(k, st.res);
        st.w = sz.w, st.h = sz.h;
      }
      render();
    });
    aspectBox.appendChild(b);
  });
  const customBtn = document.createElement("button");
  customBtn.type = "button", customBtn.className = "om-chip", customBtn.dataset.k = "custom", customBtn.textContent = "✎ Custom";
  customBtn.addEventListener("click", () => {
    st.custom = true, st.res = 0, render();
  });
  aspectBox.appendChild(customBtn);
  const resBox = $("#om-res");
  OM_RES.forEach(([n, label]) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "om-chip", b.dataset.k = String(n), b.textContent = label;
    b.addEventListener("click", () => {
      st.res = n, st.custom = false;
      const sz = omSizeFromRatio(st.ratio, n);
      st.w = sz.w, st.h = sz.h, render();
    });
    resBox.appendChild(b);
  });
  const resCustom = document.createElement("button");
  resCustom.type = "button", resCustom.className = "om-chip", resCustom.dataset.k = "0", resCustom.textContent = "Custom";
  resCustom.addEventListener("click", () => {
    st.custom = true, st.res = 0, render();
  });
  resBox.appendChild(resCustom);
  $("#om-w").addEventListener("input", e => {
    let w = omEven(Number(e.target.value) || 0);
    st.w = w;
    if (st.lock) st.h = st.res === 0 && st.custom ? omEven(w * (st.h / Math.max(1, st.w || 1)) || w) : omEven(w * (OM_RATIOS[st.ratio] ? OM_RATIOS[st.ratio][1] / OM_RATIOS[st.ratio][0] : 1));
    render();
  });
  $("#om-h").addEventListener("input", e => {
    let h = omEven(Number(e.target.value) || 0);
    st.h = h;
    if (st.lock) st.w = omEven(h * (OM_RATIOS[st.ratio] ? OM_RATIOS[st.ratio][0] / OM_RATIOS[st.ratio][1] : (st.w / Math.max(1, st.h))));
    render();
  });
  $("#om-lock").addEventListener("click", () => {
    st.lock = !st.lock, render();
  });
  const fpsBox = $("#om-fps");
  OM_FPS.forEach(f => {
    const b = document.createElement("button");
    b.type = "button", b.className = "om-chip", b.dataset.k = String(f), b.textContent = f + " fps";
    b.addEventListener("click", () => {
      st.fps = f, render();
    });
    fpsBox.appendChild(b);
  });
  const bgBox = $("#om-bg");
  OM_BGS.forEach(([, , hex], i) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "om-sw", b.style.background = hex, b.title = OM_BGS[i][0];
    b.addEventListener("click", () => {
      st.bg = i, render();
    });
    bgBox.appendChild(b);
  });
  $("#om-name-x").addEventListener("click", () => {
    $("#om-name").value = "";
    $("#om-name").focus();
  });
  const close = () => back.remove();
  $("#om-cancel").addEventListener("click", close);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) close();
  });
  $("#om-create").addEventListener("click", async () => {
    const cfg = {
      name: ($("#om-name").value || "").trim() || "Proyek Baru",
      w: st.res !== 0 && !st.custom ? omSizeFromRatio(st.ratio, st.res).w : st.w,
      h: st.res !== 0 && !st.custom ? omSizeFromRatio(st.ratio, st.res).h : st.h,
      fps: st.fps,
      bg: OM_BGS[st.bg][1]
    };
    const xml = omProjectXml(cfg);
    const file = new File([xml], cfg.name + ".xml", {
      type: "text/xml"
    });
    try {
      omProjectId = omNewId(), omUploads = [], history.replaceState({}, "", "/proyek/" + omProjectId);
      await window.AM.loadPreset(file);
      close();
      const land = document.getElementById("om-landing");
      land && land.remove();
      rt.handle9("[PROYEK] Dibuat: " + cfg.name + " (" + cfg.w + "×" + cfg.h + " @ " + cfg.fps + "fps) — id " + omProjectId);
      await omSaveProject();
    } catch (e) {
      rt.handle9("[PROYEK] Gagal: " + e.message);
    }
  });
  render();
}
function showOmLanding() {
  const home = document.getElementById("am-home-screen");
  const root = document.getElementById("am-mobile-root");
  if (home) {
    if (root) root.style.display = "none";
    home.classList.remove("hidden");
    if (history.replaceState && location.pathname !== "/") {
      history.replaceState({}, "", "/");
    }
    return;
  }
}
async function omFillRecent(wrap) {
  try {
    const r = await fetch("/api/projects");
    if (!r.ok) return;
    const data = await r.json(), list = data.projects || [];
    if (!list.length) return;
    const box = document.createElement("div");
    box.className = "om-recent";
    box.innerHTML = "<h4>Proyek terakhir (" + list.length + ")</h4>";
    list.slice(0, 8).forEach(p => {
      const b = document.createElement("button");
      b.type = "button", b.className = "btn sm", b.textContent = (p.hasPassword ? "🔒 " : "") + (p.name || p.id);
      b.addEventListener("click", () => {
        location.href = "/proyek/" + p.id;
      });
      box.appendChild(b);
    });
    const card = wrap.querySelector(".om-card");
    card && card.appendChild(box);
  } catch (e) {}
}
// ---------- Proyek: simpan, muat, proteksi, timeline tanpa batas ----------
var omProjectId = null,
  omUploads = [],
  omSaveTimer = null;
function omNewId() {
  const a = "ABCDEFghijklmnopqrstuvwxyz0123456789";
  const b = new Uint8Array(22);
  crypto.getRandomValues(b);
  let s = "";
  for (let i = 0; i < b.length; i++) s += a[b[i] % a.length];
  return s;
}
function omEnsureId() {
  if (omProjectId) return omProjectId;
  omProjectId = omNewId(), history.replaceState({}, "", "/proyek/" + omProjectId);
  rt.handle9("[PROYEK] id baru: " + omProjectId);
  return omProjectId;
}
function omPass() {
  try {
    return sessionStorage.getItem("om_pass_" + omProjectId) || "";
  } catch (e) {
    return "";
  }
}
function omScheduleSave() {
  if (!rt.val) return;
  clearTimeout(omSaveTimer);
  omSaveTimer = setTimeout(omSaveProject, 3000);
}
async function omSaveProject() {
  if (!rt.val) return;
  omEnsureId();
  try {
    const xml = omSerializeScene();
    const headers = {
      "content-type": "application/json"
    };
    if (omPass()) headers["x-om-pass"] = omPass();
    const view = document.getElementById("view");
    let thumb = null;
    if (view && typeof view.toDataURL === "function") {
      try {
        thumb = view.toDataURL("image/webp", 0.5);
      } catch (e) {}
    }
    const r = await fetch("/api/project/" + omProjectId, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: rt.val.title || "Proyek Baru",
        xml,
        width: rt.val.width || 720,
        height: rt.val.height || 1280,
        fps: rt.val.fps || 30,
        thumb,
        uploads: omUploads
      })
    });
    if (r.ok) rt.handle9("[SIMPAN] proyek tersimpan (" + new Date().toLocaleTimeString() + ")");
    else rt.handle9("[SIMPAN] gagal HTTP " + r.status);
  } catch (e) {
    rt.handle9("[SIMPAN] " + e.message);
  }
}
async function omUploadFile(file, customName) {
  if (!file) return null;
  try {
    const id = omEnsureId();
    const upName = customName || file.name;
    const r = await fetch("/api/project/" + id + "/upload?name=" + encodeURIComponent(upName), {
      method: "POST",
      body: file
    });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}
function omExtendTotal(ms) {
  if (!rt.val || !(ms > 0)) return;
  const cur = rt.val.totalTime || 0;
  if (ms <= cur) return;
  const nt = Math.ceil(ms / 1000) * 1000;
  rt.val.totalTime = nt;
  try {
    rt.Ee.max = String(nt);
  } catch (e) {}
  try {
    rt.Ba && (rt.Ba.textContent = rt.val.title + " - " + (rt.val.layers ? rt.val.layers.length : 0) + " layer - " + (nt / 1000).toFixed(1) + "s");
  } catch (e) {}
  rt.handle9("[PROYEK] Durasi timeline diperpanjang → " + (nt / 1000).toFixed(1) + "s");
  omScheduleSave();
}
// ---- serializer: objek scene → XML AM ----
function e2a(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function omHexFrom(c) {
  const to = v => Math.round(Math.max(0, Math.min(1, v == null ? 1 : v)) * 255).toString(16).padStart(2, "0");
  if (typeof c === "string") return c;
  if (!c) return "#ff000000";
  return "#" + to(c[3]) + to(c[0]) + to(c[1]) + to(c[2]);
}
function omKfs(k) {
  return (k && k.kfs || []).map(f => `<kf t="${f.t}" v="${(f.v || []).join(',')}"${f.e ? ` e="${e2a(f.e)}"` : ""}/>`).join("");
}
function omKeyable(tag, key) {
  if (!key || !key.value && !(key.kfs || []).length) return "";
  const inner = omKfs(key);
  const rawVal = (key.value || []).join(",");
  return inner ? `<${tag} value="${rawVal}">${inner}</${tag}>` : `<${tag} value="${rawVal}" />`;
}
function omProp(name, dataType, data) {
  const ch = data.channel || data;
  let rawVal;
  if (dataType === "color") rawVal = omHexFrom(ch.value);
  else if (dataType === "bool" || dataType === "switch") rawVal = (ch.value && ch.value[0]) ? "true" : "false";
  else rawVal = (ch.value || []).join(",");
  const inner = omKfs(ch);
  return inner ? `<property name="${e2a(name)}" type="${e2a(dataType || "float")}" value="${rawVal}">${inner}</property>` : `<property name="${e2a(name)}" type="${e2a(dataType || "float")}" value="${rawVal}" />`;
}
function omEffectXml(e) {
  const props = (e.params || []).map(p => omProp(p.id, p.dataType, p.channel ? {
    dataType: p.dataType,
    channel: p.channel
  } : p)).join("");
  return `<effect id="${e2a(e.id)}" locallyApplied="${e.locallyApplied !== false}"${e.hidden ? ' hidden="true"' : ""}>${props}</effect>`;
}
function omPatchSourceXml(layer) {
  let xml = layer.sourceXml || "";
  if (!xml) return "";
  xml = xml.replace(/\sstartTime="[^"]*"/, ` startTime="${layer.startTime || 0}"`);
  xml = xml.replace(/\sendTime="[^"]*"/, ` endTime="${layer.endTime || 0}"`);
  if (layer.label != null && /\slabel="[^"]*"/.test(xml)) xml = xml.replace(/\slabel="[^"]*"/, ` label="${e2a(layer.label)}"`);
  if (layer.fillType) {
    if (/\sfillType="[^"]*"/.test(xml)) xml = xml.replace(/\sfillType="[^"]*"/, ` fillType="${e2a(layer.fillType)}"`);
  }
  if (layer.fillImage) {
    if (/\sfillImage="[^"]*"/.test(xml)) xml = xml.replace(/\sfillImage="[^"]*"/, ` fillImage="${e2a(layer.fillImage)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 fillImage="${e2a(layer.fillImage)}"`);
  }
  if (layer.fillVideo) {
    if (/\sfillVideo="[^"]*"/.test(xml)) xml = xml.replace(/\sfillVideo="[^"]*"/, ` fillVideo="${e2a(layer.fillVideo)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 fillVideo="${e2a(layer.fillVideo)}"`);
  }
  if (layer.hidden) xml = /\shidden=/.test(xml) ? xml.replace(/\shidden="[^"]*"/, ' hidden="true"') : xml.replace(/^<([a-zA-Z]+)/, `<$1 hidden="true"`);
  if (layer.parentId) {
    if (/\sparent="[^"]*"/.test(xml)) xml = xml.replace(/\sparent="[^"]*"/, ` parent="${e2a(layer.parentId)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 parent="${e2a(layer.parentId)}"`);
  } else {
    xml = xml.replace(/\sparent="[^"]*"/, '');
  }
  return xml;
}
function omTransformXmlObj(tr) {
  if (!tr) return "";
  let out = "<transform>";
  out += omKeyable("location", tr.location), out += omKeyable("scale", tr.scale), out += omKeyable("rotation", tr.rotation), out += omKeyable("opacity", tr.opacity);
  if (tr.pivot && (tr.pivot.value && (tr.pivot.value[0] || tr.pivot.value[1]) || (tr.pivot.kfs || []).length)) out += omKeyable("pivot", tr.pivot);
  if (tr.skew && (tr.skew.value && (tr.skew.value[0] || tr.skew.value[1]) || (tr.skew.kfs || []).length)) out += omKeyable("skew", tr.skew);
  return out + "</transform>";
}
function omLayerXml(layer) {
  if (!layer) return "";
  if ((layer.path || layer.pathStroke || (layer.strokes && layer.strokes.length)) && layer.sourceXml) return omPatchSourceXml(layer);
  const tag = layer.tag || "shape";
  let attrs = ` id="${e2a(layer.id || rt.omId())}" label="${e2a(layer.label || '')}" startTime="${layer.startTime || 0}" endTime="${layer.endTime || 0}"`;
  if (layer.inTime) attrs += ` inTime="${layer.inTime}"`;
  if (layer.outTime) attrs += ` outTime="${layer.outTime}"`;
  if (layer.hidden) attrs += ' hidden="true"';
  if (layer.blendMode && layer.blendMode !== "normal") attrs += ` blending="${e2a(layer.blendMode)}"`;
  if (layer.speed && layer.speed !== 1) attrs += ` speed="${layer.speed}"`;
  if (layer.parentId) attrs += ` parent="${e2a(layer.parentId)}"`;
  if (tag === "shape") {
    if (layer.shapeType) attrs += ` s="${e2a(layer.shapeType)}"`;
    if (layer.fillType) attrs += ` fillType="${e2a(layer.fillType)}"`;
    if (layer.mediaFillMode && layer.fillType === "media") attrs += ` mediaFillMode="${e2a(layer.mediaFillMode)}"`;
    if (layer.fillType === "media") {
      if (layer.fillImage) attrs += ` fillImage="${e2a(layer.fillImage)}"`;
      if (layer.fillVideo) attrs += ` fillVideo="${e2a(layer.fillVideo)}"`;
    }
  }
  if (tag === "text") {
    if (layer.font) attrs += ` font="${e2a(layer.font)}"`;
    if (layer.fontSize) attrs += ` size="${layer.fontSize}"`;
    if (layer.align && layer.align !== "center") attrs += ` align="${e2a(layer.align)}"`;
    if (layer.wrapWidth) attrs += ` wrapWidth="${layer.wrapWidth}"`;
    if (layer.letterSpacing) attrs += ` letterSpacing="${layer.letterSpacing}"`;
    if (layer.lineSpacing && layer.lineSpacing !== 1) attrs += ` lineSpacing="${layer.lineSpacing}"`;
  }
  if (tag === "audio" && layer.src) attrs += ` src="${e2a(layer.src)}"`;
  if (tag === "camera") {
    attrs += ` type="${e2a(layer.cameraType || 'perspective')}"`;
  }
  let kids = omTransformXmlObj(layer.transform);
  if ((tag === "shape" || tag === "text") && layer.fillType !== "media" && layer.fillColor) kids += `<fillColor value="${omHexFrom(layer.fillColor)}" />`;
  if (tag === "shape" && layer.fillType === "gradient" && layer.gradient) {
    const g = layer.gradient;
    const sStr = (g.start || [0, 0]).join(",");
    const eStr = (g.end || [1, 0]).join(",");
    kids += `<gradient type="${e2a(g.type || 'linear')}" start="${sStr}" end="${eStr}" startColor="${omHexFrom(g.startColor)}" endColor="${omHexFrom(g.endColor)}">`;
    if (g.stops && g.stops.length) {
      for (const st of g.stops) {
        kids += `<stop t="${st.t}" color="${omHexFrom(st.color)}" />`;
      }
    }
    kids += `</gradient>`;
  }
  if (tag === "shape" && layer.size) kids += omProp("size", "vec2", {
    dataType: "vec2",
    channel: layer.size
  });
  if (layer.shapeProps) {
    for (const [name, data] of Object.entries(layer.shapeProps)) {
      if (name === "size" || name === "blendMode" || name === "blending" || !data) continue;
      const dt = data.dataType || (name === "cornerRadius" || name === "startAngle" || name === "endAngle" ? "float" : "float");
      kids += omProp(name, dt, data);
    }
  }
  if (tag === "text" || layer.textContent) kids += `<content>${e2a(layer.textContent || '')}</content>`;
  if (layer.gain && (layer.gain.value && layer.gain.value[0] !== 1 || (layer.gain.kfs || []).length)) kids += omKeyable("gain", layer.gain);
  if (tag === "camera") {
    if (layer.fov > 0) kids += `<fov value="${layer.fov}" />`;
    if (layer.focusBlur) {
      const fb = layer.focusBlur;
      kids += `<focus-blur enabled="${fb.enabled ? 'true' : 'false'}"><distance value="${fb.distance != null ? fb.distance : 500}" /><depth-of-field value="${fb.depthOfField != null ? fb.depthOfField : 100}" /><strength value="${fb.strength != null ? fb.strength : 0.5}" /></focus-blur>`;
    }
    if (layer.fog) {
      const fg = layer.fog;
      const cHex = fg.color ? omHexFrom(fg.color) : "#ffffffff";
      kids += `<fog enabled="${fg.enabled ? 'true' : 'false'}"><color value="${cHex}" /><near-z value="${fg.nearZ != null ? fg.nearZ : 0}" /><far-z value="${fg.farZ != null ? fg.farZ : 500}" /></fog>`;
    }
  } else if (layer.fov > 0) kids += `<fov value="${layer.fov}" />`;
  if (layer.border) kids += `<border direction="${e2a(layer.border.direction || 'outside')}"><color value="${omHexFrom(layer.border.color)}"/><size value="${layer.border.size || 0}" /></border>`;
  if (layer.shadow) kids += `<shadow ${layer.shadow.enabled === false ? 'enabled="false"' : ""} direction="${e2a(layer.shadow.direction || 'outside')}"><color value="${omHexFrom(layer.shadow.color)}"/><size value="${layer.shadow.size || 0}"/><offset value="${(layer.shadow.offset || [0, 0]).join(",")}" /></shadow>`;
  if (layer.path && layer.path.commands) {
    const dStr = layer.path.commands.map(c => c.join(' ')).join(' ');
    kids += `<path d="${e2a(dStr)}" />`;
  }
  if (layer.pathStroke) {
    kids += `<path-stroke enabled="${layer.pathStroke.enabled !== false}" direction="${e2a(layer.pathStroke.direction || 'centered')}" cap="${e2a(layer.pathStroke.cap || 'round')}"><color value="${omHexFrom(layer.pathStroke.color)}"/><size value="${layer.pathStroke.size || 0}"/></path-stroke>`;
  }
  if (layer.strokes && layer.strokes.length) {
    for (const s of layer.strokes) {
      const pts = (s.points || []).map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)},${(p[2] != null ? p[2] : 1).toFixed(2)}`).join(';');
      kids += `<stroke color="${omHexFrom(s.color)}" width="${s.width || 0}" type="${e2a(s.type || 'pen')}" points="${pts}" />`;
    }
  }
  (layer.effects || []).forEach(e => {
    kids += omEffectXml(e);
  });
  if (layer.scene) kids += omSceneXmlInner(layer.scene);
  (layer.children || []).forEach(c => {
    kids += omLayerXml(c);
  });
  const voidTags = ["nullobj", "camera", "audio"];
  if (!kids) return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${kids}</${tag}>`;
}
function omSceneXmlInner(sc) {
  const bg = omHexFrom(sc.bgcolor);
  let x = `<scene title="${e2a(sc.title || '')}" width="${sc.width || 1080}" height="${sc.height || 1920}" exportWidth="${sc.exportWidth || sc.width || 1080}" exportHeight="${sc.exportHeight || sc.height || 1920}"${sc.precompose ? ` precompose="${e2a(sc.precompose)}"` : ""} bgcolor="${bg}" totalTime="${sc.totalTime || 10000}" fps="${sc.fps || 30}" modifiedTime="${Date.now()}" amver="1028425" ffver="106" am="com.alightcreative.motion/5.0.273.1028425" amplatform="android" retime="freeze" retimeAdaptFPS="false">`;
  const mediaMap = new Map();
  (sc.media || []).forEach(m => m.uri && mediaMap.set(m.uri, m));
  (typeof omUploads !== "undefined" && omUploads || []).forEach(u => {
    if (u.uri && !mediaMap.has(u.uri)) {
      mediaMap.set(u.uri, { uri: u.uri, filename: u.name, title: u.name, type: "image/png" });
    }
  });
  for (const m of mediaMap.values()) {
    x += `<media uri="${e2a(m.uri)}" type="${e2a(m.type || '')}" filename="${e2a(m.filename || '')}" title="${e2a(m.title || '')}" duration="${m.duration || 0}" width="${m.width || 0}" height="${m.height || 0}" orientation="${m.orientation || 0}" />`;
  }
  (sc.bookmarks || []).forEach(t => {
    x += `<bookmark t="${t}" />`;
  });
  (sc.layers || []).forEach(l => {
    x += omLayerXml(l);
  });
  return x + "</scene>";
}
function omSerializeScene() {
  return '<?xml version=\'1.0\' encoding=\'UTF-8\' ?>' + omSceneXmlInner(rt.val);
}
function omRestoreMediaUploads(list) {
  (list || []).forEach(u => {
    if (u.uri && u.name && u.url) {
      rt.Et.set(u.name, {
        name: u.name,
        src: u.url
      }), rt.ce.push(rt.Et.get(u.name)), rt.ke.includes(u.name) || rt.ke.push(u.name), rt.Y.set(u.uri, u.name);
    }
  });
}
function omRewriteAudioSrcs(list) {
  const aud = (list || []).filter(u => u.kind === "audio" && u.url);
  if (!aud.length || !rt.val) return false;
  rt.omWalkScenes(rt.val, sc => {
    (sc.layers || []).forEach(l => {
      const u = aud.find(x => x.layerId === l.id);
      u && (l.src = u.url);
    });
    (sc.audio || []).forEach(e => {
      const u = aud.find(x => x.layerId === e.id);
      u && (e.src = u.url);
    });
  });
  return true;
}
async function omLoadProjectScene(meta) {
  const id = omProjectId, pass = omPass();
  try {
    const headers = {};
    if (pass) headers["x-om-pass"] = pass;
    const r = await fetch("/api/project/" + id + "/scene", {
      headers
    });
    if (r.status === 401) {
      sessionStorage.removeItem("om_pass_" + id);
      showOmPassword(meta, () => omLoadProjectScene(meta));
      return;
    }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const xml = await r.text();
    const uploads = meta.uploads || [];
    omUploads = uploads;
    await window.AM.loadPreset(new File([xml], (meta.name || "proyek") + ".xml", {
      type: "text/xml"
    }));
    omRestoreMediaUploads(uploads);
    if (rt.val2) {
      rt.val2.setImages(rt.get10());
      rt.V = true;
      rt.val2.renderAt(rt.H);
    }
    if (rt.val && meta && meta.name) {
      rt.val.title = meta.name;
    }
    const topTitle = document.getElementById("am-project-title");
    if (topTitle) topTitle.value = (rt.val && rt.val.title) || meta.name || id;
    if (omRewriteAudioSrcs(uploads)) await rt.handle21();
    rt.handle9("[PROYEK] terbuka: " + (meta.name || id));
    const land = document.getElementById("om-landing");
    land && land.remove();
    const passBack = document.getElementById("om-pass-back");
    passBack && passBack.remove();
  } catch (e) {
    rt.handle9("[PROYEK] gagal memuat: " + e.message);
  }
}
function showOmPassword(meta, onOk) {
  if (document.getElementById("om-pass-back")) return;
  const back = document.createElement("div");
  back.id = "om-pass-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px";
  back.innerHTML = `<div class="om-dialog" style="max-width:360px"><h2>Proyek terkunci</h2><div class="om-field"><label>Password untuk "${e2a(meta && meta.name || omProjectId)}"</label><div class="om-row"><input type="password" id="om-pass-input" placeholder="Password" /></div></div><button class="om-btn primary" type="button" id="om-pass-ok">Buka</button></div>`;
  document.body.appendChild(back);
  const input = back.querySelector("#om-pass-input");
  const submit = async () => {
    const v = input.value;
    if (!v) return;
    try {
      const r = await fetch("/api/project/" + omProjectId + "/unlock", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          password: v
        })
      });
      if (r.ok) {
        sessionStorage.setItem("om_pass_" + omProjectId, v);
        onOk();
      } else {
        input.value = "", input.placeholder = "Password salah";
      }
    } catch (e) {
      rt.handle9("[AKUN] " + e.message);
    }
  };
  back.querySelector("#om-pass-ok").addEventListener("click", submit);
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") submit();
  });
  setTimeout(() => input.focus(), 60);
}
async function omOpenProject(id) {
  omProjectId = id;
  let meta;
  try {
    const r = await fetch("/api/project/" + id);
    if (r.status === 404) {
      rt.handle9("[PROYEK] tidak ditemukan: " + id);
      showOmLanding();
      return;
    }
    meta = await r.json();
  } catch (e) {
    rt.handle9("[PROYEK] server tidak menjawab: " + e.message);
    showOmLanding();
    return;
  }
  if (meta.hasPassword && !sessionStorage.getItem("om_pass_" + id)) {
    showOmPassword(meta, () => omLoadProjectScene(meta));
    return;
  }
  await omLoadProjectScene(meta);
}
// init add button later
// ---------- Panel proyek di Setelan ----------
function omFillProjectSettings() {
  if (!rt.val) return;
  const g = id => document.getElementById(id);
  if (!g("om-pname")) return;
  g("om-pname").value = rt.val.title || "";
  g("om-pw").value = Math.round(rt.val.width || 0);
  g("om-ph").value = Math.round(rt.val.height || 0);
  g("om-pfps").value = String(Math.round(rt.val.fps || 30));
  g("om-pdur").value = ((rt.val.totalTime || 0) / 1000).toFixed(1);
  const hex = omHexFrom(rt.val.bgcolor).toLowerCase();
  g("om-pbg").querySelectorAll(".om-sw").forEach(b => b.classList.toggle("on", String(b.dataset.hex).toLowerCase() === hex));
  const hexIn = g("om-pbghex");
  hexIn && (hexIn.value = hex);
  const pid = g("om-projid");
  pid && (pid.textContent = omProjectId || "proyek lokal");
}
function omApplyProjectSettings() {
  if (!rt.val) return;
  const g = id => document.getElementById(id);
  const snap = rt.sceneSnapshot();
  const w = Math.max(16, Math.round(Number(g("om-pw").value) || rt.val.width));
  const h = Math.max(16, Math.round(Number(g("om-ph").value) || rt.val.height));
  const fps = Math.max(1, Math.min(120, Math.round(Number(g("om-pfps").value) || rt.val.fps)));
  const dur = Math.max(1, Number(g("om-pdur").value) || 10);
  const hex = String(g("om-pbghex").value || "").trim();
  const name = String(g("om-pname").value || "").trim() || rt.val.title;
  rt.val.title = name, rt.val.width = w, rt.val.height = h, rt.val.exportWidth = w, rt.val.exportHeight = h, rt.val.fps = fps, rt.val.totalTime = Math.round(dur * 1000);
  if (/^#[0-9a-f]{8}$/i.test(hex)) rt.val.bgcolor = parseHexColor(hex);
  rt.pushUndo(snap);
  rt.handle9("[PROYEK] Setelan: " + name + " · " + w + "×" + h + " @ " + fps + "fps · " + dur + "s");
  try {
    rt.handle21();
  } catch (e) {}
}
function omInitProjectSettingsCard() {
  const body = document.querySelector("#settingsDlg .dlg-body");
  if (!body || document.getElementById("om-projcard")) return;
  const fpsOpts = [12, 15, 18, 20, 24, 25, 30, 48, 60, 90, 120].map(f => '<option value="' + f + '">' + f + ' fps</option>').join("");
  const bgs = OM_BGS.map(([n, hexA, hex]) => '<button type="button" class="om-sw" data-hex="' + hexA + '" style="background:' + hex + '" title="' + n + '"></button>').join("");
  const card = document.createElement("div");
  card.className = "card", card.id = "om-projcard";
  card.innerHTML = '<div class="card-head"><h2>Proyek</h2><span class="hint" id="om-projid"></span></div>' + '<label class="field">Nama proyek <input type="text" id="om-pname" /></label>' + '<div class="row"><label class="field">Lebar <input type="number" id="om-pw" min="16" max="7680" step="2" /></label><label class="field">Tinggi <input type="number" id="om-ph" min="16" max="7680" step="2" /></label></div>' + '<label class="field">Frame rate <select id="om-pfps">' + fpsOpts + '</select></label>' + '<label class="field">Durasi (detik) <input type="number" id="om-pdur" min="1" max="3600" step="0.1" /></label>' + '<div class="field">Latar belakang<div class="row" id="om-pbg">' + bgs + '</div></div>' + '<label class="field">Warna latar (AARRGGBB) <input type="text" id="om-pbghex" /></label>' + '<button class="btn primary" type="button" id="om-papply">Terapkan setelan proyek</button>';
  body.insertBefore(card, body.firstChild);
  card.querySelectorAll(".om-sw").forEach(b => b.addEventListener("click", () => {
    card.querySelectorAll(".om-sw").forEach(x => x.classList.remove("on"));
    b.classList.add("on");
    const hexIn = card.querySelector("#om-pbghex");
    hexIn && (hexIn.value = b.dataset.hex);
  }));
  card.querySelector("#om-papply").addEventListener("click", () => omApplyProjectSettings());
  ["openSettings", "sSettingsBtn"].forEach(id => {
    const btn = document.getElementById(id);
    btn && btn.addEventListener("click", () => setTimeout(omFillProjectSettings, 60));
  });
}
omInitProjectSettingsCard();
// ---------- Panel properti layer (gaya AM: kanan, kontekstual) ----------

  defineRtProp('omProjectId', () => omProjectId, v => { omProjectId = v; });
  registerRt({ omProjectXml, showOmLanding, omUploads, omNewId, omScheduleSave, omSaveProject, omUploadFile, omExtendTotal, omHexFrom, omSerializeScene, omRestoreMediaUploads, omOpenProject });
}
