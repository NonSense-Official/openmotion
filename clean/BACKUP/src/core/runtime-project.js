import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { parseHexColor } from './easing.js';
import { evaluateChannel, evaluateLayerGain } from './geometry.js';
import { MC_RATIOS, MC_RES, MC_FPS, MC_BGS, mcEven, mcSizeFromRatio } from '../catalog/shapes-catalog.js';

export function initRuntimeProject() {
function mcProjectXml(cfg) {
  return '<?xml version=\'1.0\' encoding=\'UTF-8\' ?><scene title="' + cfg.name + '" width="' + cfg.w + '" height="' + cfg.h + '" exportWidth="' + cfg.w + '" exportHeight="' + cfg.h + '" precompose="dynamicResolution" bgcolor="' + cfg.bg + '" totalTime="10000" fps="' + cfg.fps + '" modifiedTime="' + Date.now() + '" schema="1" format="motioncraft/1.0" retime="freeze" retimeAdaptFPS="false"></scene>';
}
function showMcProjectDialog() {
  if (document.getElementById("mc-dialog-back")) return;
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
  back.id = "mc-dialog-back";
  back.innerHTML = `
    <div class="mc-dialog">
      <h2>Buat Proyek</h2>
      <div class="mc-field"><label>Nama Proyek</label>
        <div class="mc-row"><input type="text" id="mc-name" value="Proyek Baru" /><button class="iconbtn" type="button" id="mc-name-x" aria-label="Bersihkan">✕</button></div>
      </div>
      <div class="mc-field"><label>Aspect Ratio</label><div class="mc-chips" id="mc-aspect"></div></div>
      <div class="mc-field"><label>Resolusi</label><div class="mc-chips" id="mc-res"></div></div>
      <div class="mc-field" id="mc-customrow" style="display:none"><label>Custom Resolution</label>
        <div class="mc-row">
          <input type="number" id="mc-w" min="16" max="7680" step="2" value="1080" aria-label="Width" />
          <button class="iconbtn" type="button" id="mc-lock" title="Kunci rasio">🔗</button>
          <input type="number" id="mc-h" min="16" max="7680" step="2" value="1920" aria-label="Height" />
        </div>
        <div class="mc-sizeinfo">Komposisi: <b id="mc-size">1080 × 1920</b></div>
      </div>
      <div class="mc-field"><label>Frame Rate</label><div class="mc-chips" id="mc-fps"></div></div>
      <div class="mc-field"><label>Latar Belakang</label><div class="mc-row" id="mc-bg"></div></div>
      <button class="mc-btn primary" type="button" id="mc-create">BUAT PROYEK</button>
      <button class="mc-btn" type="button" id="mc-cancel" style="margin-top:8px;background:var(--card);color:var(--text);border:1px solid var(--line2)">Batal</button>
    </div>`;
  document.body.appendChild(back);
  const $ = sel => back.querySelector(sel);
  const render = () => {
    back.querySelectorAll("#mc-aspect .mc-chip").forEach(c => c.classList.toggle("on", c.dataset.k === (st.custom ? "custom" : st.ratio)));
    back.querySelectorAll("#mc-res .mc-chip").forEach(c => c.classList.toggle("on", Number(c.dataset.k) === st.res));
    back.querySelectorAll("#mc-fps .mc-chip").forEach(c => c.classList.toggle("on", Number(c.dataset.k) === st.fps));
    back.querySelectorAll("#mc-bg .mc-sw").forEach((c, i) => c.classList.toggle("on", i === st.bg));
    $("#mc-customrow").style.display = st.custom || st.res === 0 ? "" : "none";
    $("#mc-lock").classList.toggle("on", st.lock);
    $("#mc-w").value = st.w, $("#mc-h").value = st.h;
    const sizeEl = $("#mc-size");
    if (sizeEl) sizeEl.textContent = st.w + " × " + st.h;
  };
  const aspectBox = $("#mc-aspect");
  Object.keys(MC_RATIOS).forEach(k => {
    const b = document.createElement("button");
    b.type = "button", b.className = "mc-chip", b.dataset.k = k, b.textContent = k;
    b.addEventListener("click", () => {
      st.ratio = k, st.custom = false;
      if (st.res !== 0) {
        const sz = mcSizeFromRatio(k, st.res);
        st.w = sz.w, st.h = sz.h;
      }
      render();
    });
    aspectBox.appendChild(b);
  });
  const customBtn = document.createElement("button");
  customBtn.type = "button", customBtn.className = "mc-chip", customBtn.dataset.k = "custom", customBtn.textContent = "✎ Custom";
  customBtn.addEventListener("click", () => {
    st.custom = true, st.res = 0, render();
  });
  aspectBox.appendChild(customBtn);
  const resBox = $("#mc-res");
  MC_RES.forEach(([n, label]) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "mc-chip", b.dataset.k = String(n), b.textContent = label;
    b.addEventListener("click", () => {
      st.res = n, st.custom = false;
      const sz = mcSizeFromRatio(st.ratio, n);
      st.w = sz.w, st.h = sz.h, render();
    });
    resBox.appendChild(b);
  });
  const resCustom = document.createElement("button");
  resCustom.type = "button", resCustom.className = "mc-chip", resCustom.dataset.k = "0", resCustom.textContent = "Custom";
  resCustom.addEventListener("click", () => {
    st.custom = true, st.res = 0, render();
  });
  resBox.appendChild(resCustom);
  $("#mc-w").addEventListener("input", e => {
    let w = mcEven(Number(e.target.value) || 0);
    st.w = w;
    if (st.lock) st.h = st.res === 0 && st.custom ? mcEven(w * (st.h / Math.max(1, st.w || 1)) || w) : mcEven(w * (MC_RATIOS[st.ratio] ? MC_RATIOS[st.ratio][1] / MC_RATIOS[st.ratio][0] : 1));
    render();
  });
  $("#mc-h").addEventListener("input", e => {
    let h = mcEven(Number(e.target.value) || 0);
    st.h = h;
    if (st.lock) st.w = mcEven(h * (MC_RATIOS[st.ratio] ? MC_RATIOS[st.ratio][0] / MC_RATIOS[st.ratio][1] : (st.w / Math.max(1, st.h))));
    render();
  });
  $("#mc-lock").addEventListener("click", () => {
    st.lock = !st.lock, render();
  });
  const fpsBox = $("#mc-fps");
  MC_FPS.forEach(f => {
    const b = document.createElement("button");
    b.type = "button", b.className = "mc-chip", b.dataset.k = String(f), b.textContent = f + " fps";
    b.addEventListener("click", () => {
      st.fps = f, render();
    });
    fpsBox.appendChild(b);
  });
  const bgBox = $("#mc-bg");
  MC_BGS.forEach(([, , hex], i) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "mc-sw", b.style.background = hex, b.title = MC_BGS[i][0];
    b.addEventListener("click", () => {
      st.bg = i, render();
    });
    bgBox.appendChild(b);
  });
  $("#mc-name-x").addEventListener("click", () => {
    $("#mc-name").value = "";
    $("#mc-name").focus();
  });
  const close = () => back.remove();
  $("#mc-cancel").addEventListener("click", close);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) close();
  });
  $("#mc-create").addEventListener("click", async () => {
    const cfg = {
      name: ($("#mc-name").value || "").trim() || "Proyek Baru",
      w: st.res !== 0 && !st.custom ? mcSizeFromRatio(st.ratio, st.res).w : st.w,
      h: st.res !== 0 && !st.custom ? mcSizeFromRatio(st.ratio, st.res).h : st.h,
      fps: st.fps,
      bg: MC_BGS[st.bg][1]
    };
    const xml = mcProjectXml(cfg);
    const file = new File([xml], cfg.name + ".xml", {
      type: "text/xml"
    });
    try {
      mcProjectId = mcNewId(), mcUploads = [], history.replaceState({}, "", "/proyek/" + mcProjectId);
      await window.MC.loadPreset(file);
      close();
      const land = document.getElementById("mc-landing");
      land && land.remove();
      sharedRuntimeState.appendLogMessage("[PROYEK] Dibuat: " + cfg.name + " (" + cfg.w + "×" + cfg.h + " @ " + cfg.fps + "fps) — id " + mcProjectId);
      await mcSaveProject();
    } catch (e) {
      sharedRuntimeState.appendLogMessage("[PROYEK] Gagal: " + e.message);
    }
  });
  render();
}
function showMcLanding() {
  const home = document.getElementById("mc-home-screen");
  const root = document.getElementById("mc-mobile-root");
  if (home) {
    if (root) root.style.display = "none";
    home.classList.remove("hidden");
    if (history.replaceState && location.pathname !== "/") {
      history.replaceState({}, "", "/");
    }
    return;
  }
}
async function mcFillRecent(wrap) {
  try {
    const r = await fetch("/api/projects");
    if (!r.ok) return;
    const data = await r.json(), list = data.projects || [];
    if (!list.length) return;
    const box = document.createElement("div");
    box.className = "mc-recent";
    box.innerHTML = "<h4>Proyek terakhir (" + list.length + ")</h4>";
    list.slice(0, 8).forEach(p => {
      const b = document.createElement("button");
      b.type = "button", b.className = "btn sm", b.textContent = (p.hasPassword ? "🔒 " : "") + (p.name || p.id);
      b.addEventListener("click", () => {
        location.href = "/proyek/" + p.id;
      });
      box.appendChild(b);
    });
    const card = wrap.querySelector(".mc-card");
    card && card.appendChild(box);
  } catch (e) {}
}

var mcProjectId = null,
  mcUploads = [],
  mcSaveTimer = null;
function mcNewId() {
  const a = "ABCDEFghijklmnopqrstuvwxyz0123456789";
  const b = new Uint8Array(22);
  crypto.getRandomValues(b);
  let s = "";
  for (let i = 0; i < b.length; i++) s += a[b[i] % a.length];
  return s;
}
function mcEnsureId() {
  if (mcProjectId) return mcProjectId;
  mcProjectId = mcNewId(), history.replaceState({}, "", "/proyek/" + mcProjectId);
  sharedRuntimeState.appendLogMessage("[PROYEK] id baru: " + mcProjectId);
  return mcProjectId;
}
function mcPass() {
  try {
    return sessionStorage.getItem("mc_pass_" + mcProjectId) || "";
  } catch (e) {
    return "";
  }
}
function mcScheduleSave() {
  if (!sharedRuntimeState.activeScene) return;
  clearTimeout(mcSaveTimer);
  mcSaveTimer = setTimeout(mcSaveProject, 3000);
}
async function mcSaveProject() {
  if (!sharedRuntimeState.activeScene) return;
  mcEnsureId();
  try {
    const xml = mcSerializeScene();
    const headers = {
      "content-type": "application/json"
    };
    if (mcPass()) headers["x-mc-pass"] = mcPass();
    const view = document.getElementById("view");
    let thumb = null;
    if (view && typeof view.toDataURL === "function") {
      try {
        thumb = view.toDataURL("image/webp", 0.5);
      } catch (e) {}
    }
    const r = await fetch("/api/project/" + mcProjectId, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: sharedRuntimeState.activeScene.title || "Proyek Baru",
        xml,
        width: sharedRuntimeState.activeScene.width || 720,
        height: sharedRuntimeState.activeScene.height || 1280,
        fps: sharedRuntimeState.activeScene.fps || 30,
        thumb,
        uploads: mcUploads
      })
    });
    if (r.ok) sharedRuntimeState.appendLogMessage("[SIMPAN] proyek tersimpan (" + new Date().toLocaleTimeString() + ")");
    else sharedRuntimeState.appendLogMessage("[SIMPAN] gagal HTTP " + r.status);
  } catch (e) {
    sharedRuntimeState.appendLogMessage("[SIMPAN] " + e.message);
  }
}
async function mcUploadFile(file, customName) {
  if (!file) return null;
  try {
    const id = mcEnsureId();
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
function mcExtendTotal(ms) {
  if (!sharedRuntimeState.activeScene || !(ms > 0)) return;
  const cur = sharedRuntimeState.activeScene.totalTime || 0;
  if (ms <= cur) return;
  const nt = Math.ceil(ms / 1000) * 1000;
  sharedRuntimeState.activeScene.totalTime = nt;
  try {
    sharedRuntimeState.videoExportActive.max = String(nt);
  } catch (e) {}
  try {
    sharedRuntimeState.audioDecodeContext && (sharedRuntimeState.audioDecodeContext.textContent = sharedRuntimeState.activeScene.title + " - " + (sharedRuntimeState.activeScene.layers ? sharedRuntimeState.activeScene.layers.length : 0) + " layer - " + (nt / 1000).toFixed(1) + "s");
  } catch (e) {}
  sharedRuntimeState.appendLogMessage("[PROYEK] Durasi timeline diperpanjang → " + (nt / 1000).toFixed(1) + "s");
  mcScheduleSave();
}

function e2a(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function mcHexFrom(c) {
  const to = v => Math.round(Math.max(0, Math.min(1, v == null ? 1 : v)) * 255).toString(16).padStart(2, "0");
  if (typeof c === "string") return c;
  if (!c) return "#ff000000";
  return "#" + to(c[3]) + to(c[0]) + to(c[1]) + to(c[2]);
}
function mcKfs(k) {
  return (k && k.kfs || []).map(f => `<kf t="${f.t}" v="${(f.v || []).join(',')}"${f.e ? ` e="${e2a(f.e)}"` : ""}/>`).join("");
}
function mcKeyable(tag, key) {
  if (!key || !key.value && !(key.kfs || []).length) return "";
  const inner = mcKfs(key);
  const rawVal = (key.value || []).join(",");
  return inner ? `<${tag} value="${rawVal}">${inner}</${tag}>` : `<${tag} value="${rawVal}" />`;
}
function mcProp(name, dataType, data) {
  const ch = data.channel || data;
  let rawVal;
  if (dataType === "color") rawVal = mcHexFrom(ch.value);
  else if (dataType === "bool" || dataType === "switch") rawVal = (ch.value && ch.value[0]) ? "true" : "false";
  else rawVal = (ch.value || []).join(",");
  const inner = mcKfs(ch);
  return inner ? `<property name="${e2a(name)}" type="${e2a(dataType || "float")}" value="${rawVal}">${inner}</property>` : `<property name="${e2a(name)}" type="${e2a(dataType || "float")}" value="${rawVal}" />`;
}
function mcEffectXml(e) {
  const props = (e.params || []).map(p => mcProp(p.id, p.dataType, p.channel ? {
    dataType: p.dataType,
    channel: p.channel
  } : p)).join("");
  return `<effect id="${e2a(e.id)}" locallyApplied="${e.locallyApplied !== false}"${e.hidden ? ' hidden="true"' : ""}>${props}</effect>`;
}
function mcPatchSourceXml(layer) {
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
function mcTransformXmlObj(tr) {
  if (!tr) return "";
  let out = "<transform>";
  out += mcKeyable("location", tr.location), out += mcKeyable("scale", tr.scale), out += mcKeyable("rotation", tr.rotation), out += mcKeyable("opacity", tr.opacity);
  if (tr.pivot && (tr.pivot.value && (tr.pivot.value[0] || tr.pivot.value[1]) || (tr.pivot.kfs || []).length)) out += mcKeyable("pivot", tr.pivot);
  if (tr.skew && (tr.skew.value && (tr.skew.value[0] || tr.skew.value[1]) || (tr.skew.kfs || []).length)) out += mcKeyable("skew", tr.skew);
  return out + "</transform>";
}
function mcLayerXml(layer) {
  if (!layer) return "";
  if ((layer.path || layer.pathStroke || (layer.strokes && layer.strokes.length)) && layer.sourceXml) return mcPatchSourceXml(layer);
  const tag = layer.tag || "shape";
  let attrs = ` id="${e2a(layer.id || sharedRuntimeState.mcId())}" label="${e2a(layer.label || '')}" startTime="${layer.startTime || 0}" endTime="${layer.endTime || 0}"`;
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
  let kids = mcTransformXmlObj(layer.transform);
  if ((tag === "shape" || tag === "text") && layer.fillType !== "media" && layer.fillColor) kids += `<fillColor value="${mcHexFrom(layer.fillColor)}" />`;
  if (tag === "shape" && layer.fillType === "gradient" && layer.gradient) {
    const g = layer.gradient;
    const sStr = (g.start || [0, 0]).join(",");
    const eStr = (g.end || [1, 0]).join(",");
    kids += `<gradient type="${e2a(g.type || 'linear')}" start="${sStr}" end="${eStr}" startColor="${mcHexFrom(g.startColor)}" endColor="${mcHexFrom(g.endColor)}">`;
    if (g.stops && g.stops.length) {
      for (const st of g.stops) {
        kids += `<stop t="${st.t}" color="${mcHexFrom(st.color)}" />`;
      }
    }
    kids += `</gradient>`;
  }
  if (tag === "shape" && layer.size) kids += mcProp("size", "vec2", {
    dataType: "vec2",
    channel: layer.size
  });
  if (layer.shapeProps) {
    for (const [name, data] of Object.entries(layer.shapeProps)) {
      if (name === "size" || name === "blendMode" || name === "blending" || !data) continue;
      const dt = data.dataType || (name === "cornerRadius" || name === "startAngle" || name === "endAngle" ? "float" : "float");
      kids += mcProp(name, dt, data);
    }
  }
  if (tag === "text" || layer.textContent) kids += `<content>${e2a(layer.textContent || '')}</content>`;
  if (layer.gain && (layer.gain.value && layer.gain.value[0] !== 1 || (layer.gain.kfs || []).length)) kids += mcKeyable("gain", layer.gain);
  if (tag === "camera") {
    if (layer.fov > 0) kids += `<fov value="${layer.fov}" />`;
    if (layer.focusBlur) {
      const fb = layer.focusBlur;
      kids += `<focus-blur enabled="${fb.enabled ? 'true' : 'false'}"><distance value="${fb.distance != null ? fb.distance : 500}" /><depth-of-field value="${fb.depthOfField != null ? fb.depthOfField : 100}" /><strength value="${fb.strength != null ? fb.strength : 0.5}" /></focus-blur>`;
    }
    if (layer.fog) {
      const fg = layer.fog;
      const cHex = fg.color ? mcHexFrom(fg.color) : "#ffffffff";
      kids += `<fog enabled="${fg.enabled ? 'true' : 'false'}"><color value="${cHex}" /><near-z value="${fg.nearZ != null ? fg.nearZ : 0}" /><far-z value="${fg.farZ != null ? fg.farZ : 500}" /></fog>`;
    }
  } else if (layer.fov > 0) kids += `<fov value="${layer.fov}" />`;
  if (layer.border) kids += `<border direction="${e2a(layer.border.direction || 'outside')}"><color value="${mcHexFrom(layer.border.color)}"/><size value="${layer.border.size || 0}" /></border>`;
  if (layer.shadow) kids += `<shadow ${layer.shadow.enabled === false ? 'enabled="false"' : ""} direction="${e2a(layer.shadow.direction || 'outside')}"><color value="${mcHexFrom(layer.shadow.color)}"/><size value="${layer.shadow.size || 0}"/><offset value="${(layer.shadow.offset || [0, 0]).join(",")}" /></shadow>`;
  if (layer.path && layer.path.commands) {
    const dStr = layer.path.commands.map(c => c.join(' ')).join(' ');
    kids += `<path d="${e2a(dStr)}" />`;
  }
  if (layer.pathStroke) {
    kids += `<path-stroke enabled="${layer.pathStroke.enabled !== false}" direction="${e2a(layer.pathStroke.direction || 'centered')}" cap="${e2a(layer.pathStroke.cap || 'round')}"><color value="${mcHexFrom(layer.pathStroke.color)}"/><size value="${layer.pathStroke.size || 0}"/></path-stroke>`;
  }
  if (layer.strokes && layer.strokes.length) {
    for (const s of layer.strokes) {
      const pts = (s.points || []).map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)},${(p[2] != null ? p[2] : 1).toFixed(2)}`).join(';');
      kids += `<stroke color="${mcHexFrom(s.color)}" width="${s.width || 0}" type="${e2a(s.type || 'pen')}" points="${pts}" />`;
    }
  }
  (layer.effects || []).forEach(e => {
    kids += mcEffectXml(e);
  });
  if (layer.scene) kids += mcSceneXmlInner(layer.scene);
  (layer.children || []).forEach(c => {
    kids += mcLayerXml(c);
  });
  const voidTags = ["nullobj", "camera", "audio"];
  if (!kids) return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${kids}</${tag}>`;
}
function mcSceneXmlInner(sc) {
  const bg = mcHexFrom(sc.bgcolor);
  let x = `<scene title="${e2a(sc.title || '')}" width="${sc.width || 1080}" height="${sc.height || 1920}" exportWidth="${sc.exportWidth || sc.width || 1080}" exportHeight="${sc.exportHeight || sc.height || 1920}"${sc.precompose ? ` precompose="${e2a(sc.precompose)}"` : ""} bgcolor="${bg}" totalTime="${sc.totalTime || 10000}" fps="${sc.fps || 30}" modifiedTime="${Date.now()}" schema="1" format="motioncraft/1.0" retime="freeze" retimeAdaptFPS="false">`;
  const mediaMap = new Map();
  (sc.media || []).forEach(m => m.uri && mediaMap.set(m.uri, m));
  (typeof mcUploads !== "undefined" && mcUploads || []).forEach(u => {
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
    x += mcLayerXml(l);
  });
  return x + "</scene>";
}
function mcSerializeScene() {
  return '<?xml version=\'1.0\' encoding=\'UTF-8\' ?>' + mcSceneXmlInner(sharedRuntimeState.activeScene);
}
function mcRestoreMediaUploads(list) {
  (list || []).forEach(u => {
    if (u.uri && u.name && u.url) {
      sharedRuntimeState.activeRateVal.set(u.name, {
        name: u.name,
        src: u.url
      }), sharedRuntimeState.layerTimeOffsetMs.push(sharedRuntimeState.activeRateVal.get(u.name)), sharedRuntimeState.sampleImageNames.includes(u.name) || sharedRuntimeState.sampleImageNames.push(u.name), sharedRuntimeState.mediaUriMap.set(u.uri, u.name);
    }
  });
}
function mcRewriteAudioSrcs(list) {
  const aud = (list || []).filter(u => u.kind === "audio" && u.url);
  if (!aud.length || !sharedRuntimeState.activeScene) return false;
  sharedRuntimeState.mcWalkScenes(sharedRuntimeState.activeScene, sc => {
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
async function mcLoadProjectScene(meta) {
  const id = mcProjectId, pass = mcPass();
  try {
    const headers = {};
    if (pass) headers["x-mc-pass"] = pass;
    const r = await fetch("/api/project/" + id + "/scene", {
      headers
    });
    if (r.status === 401) {
      sessionStorage.removeItem("mc_pass_" + id);
      showMcPassword(meta, () => mcLoadProjectScene(meta));
      return;
    }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const xml = await r.text();
    const uploads = meta.uploads || [];
    mcUploads = uploads;
    await window.MC.loadPreset(new File([xml], (meta.name || "proyek") + ".xml", {
      type: "text/xml"
    }));
    mcRestoreMediaUploads(uploads);
    if (sharedRuntimeState.renderEngine) {
      sharedRuntimeState.renderEngine.setImages(sharedRuntimeState.collectImageMediaMap());
      sharedRuntimeState.isDirty = true;
      sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
    }
    if (sharedRuntimeState.activeScene && meta && meta.name) {
      sharedRuntimeState.activeScene.title = meta.name;
    }
    const topTitle = document.getElementById("mc-project-title");
    if (topTitle) topTitle.value = (sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.title) || meta.name || id;
    if (mcRewriteAudioSrcs(uploads)) await sharedRuntimeState.initSceneMediaElements();
    sharedRuntimeState.appendLogMessage("[PROYEK] terbuka: " + (meta.name || id));
    const land = document.getElementById("mc-landing");
    land && land.remove();
    const passBack = document.getElementById("mc-pass-back");
    passBack && passBack.remove();
  } catch (e) {
    sharedRuntimeState.appendLogMessage("[PROYEK] gagal memuat: " + e.message);
  }
}
function showMcPassword(meta, onOk) {
  if (document.getElementById("mc-pass-back")) return;
  const back = document.createElement("div");
  back.id = "mc-pass-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px";
  back.innerHTML = `<div class="mc-dialog" style="max-width:360px"><h2>Proyek terkunci</h2><div class="mc-field"><label>Password untuk "${e2a(meta && meta.name || mcProjectId)}"</label><div class="mc-row"><input type="password" id="mc-pass-input" placeholder="Password" /></div></div><button class="mc-btn primary" type="button" id="mc-pass-ok">Buka</button></div>`;
  document.body.appendChild(back);
  const input = back.querySelector("#mc-pass-input");
  const submit = async () => {
    const v = input.value;
    if (!v) return;
    try {
      const r = await fetch("/api/project/" + mcProjectId + "/unlock", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          password: v
        })
      });
      if (r.ok) {
        sessionStorage.setItem("mc_pass_" + mcProjectId, v);
        onOk();
      } else {
        input.value = "", input.placeholder = "Password salah";
      }
    } catch (e) {
      sharedRuntimeState.appendLogMessage("[AKUN] " + e.message);
    }
  };
  back.querySelector("#mc-pass-ok").addEventListener("click", submit);
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") submit();
  });
  setTimeout(() => input.focus(), 60);
}
async function mcOpenProject(id) {
  mcProjectId = id;
  let meta;
  try {
    const r = await fetch("/api/project/" + id);
    if (r.status === 404) {
      sharedRuntimeState.appendLogMessage("[PROYEK] tidak ditemukan: " + id);
      showMcLanding();
      return;
    }
    meta = await r.json();
  } catch (e) {
    sharedRuntimeState.appendLogMessage("[PROYEK] server tidak menjawab: " + e.message);
    showMcLanding();
    return;
  }
  if (meta.hasPassword && !sessionStorage.getItem("mc_pass_" + id)) {
    showMcPassword(meta, () => mcLoadProjectScene(meta));
    return;
  }
  await mcLoadProjectScene(meta);
}

function mcFillProjectSettings() {
  if (!sharedRuntimeState.activeScene) return;
  const g = id => document.getElementById(id);
  if (!g("mc-pname")) return;
  g("mc-pname").value = sharedRuntimeState.activeScene.title || "";
  g("mc-pw").value = Math.round(sharedRuntimeState.activeScene.width || 0);
  g("mc-ph").value = Math.round(sharedRuntimeState.activeScene.height || 0);
  g("mc-pfps").value = String(Math.round(sharedRuntimeState.activeScene.fps || 30));
  g("mc-pdur").value = ((sharedRuntimeState.activeScene.totalTime || 0) / 1000).toFixed(1);
  const hex = mcHexFrom(sharedRuntimeState.activeScene.bgcolor).toLowerCase();
  g("mc-pbg").querySelectorAll(".mc-sw").forEach(b => b.classList.toggle("on", String(b.dataset.hex).toLowerCase() === hex));
  const hexIn = g("mc-pbghex");
  hexIn && (hexIn.value = hex);
  const pid = g("mc-projid");
  pid && (pid.textContent = mcProjectId || "proyek lokal");
}
function mcApplyProjectSettings() {
  if (!sharedRuntimeState.activeScene) return;
  const g = id => document.getElementById(id);
  const snap = sharedRuntimeState.sceneSnapshot();
  const w = Math.max(16, Math.round(Number(g("mc-pw").value) || sharedRuntimeState.activeScene.width));
  const h = Math.max(16, Math.round(Number(g("mc-ph").value) || sharedRuntimeState.activeScene.height));
  const fps = Math.max(1, Math.min(120, Math.round(Number(g("mc-pfps").value) || sharedRuntimeState.activeScene.fps)));
  const dur = Math.max(1, Number(g("mc-pdur").value) || 10);
  const hex = String(g("mc-pbghex").value || "").trim();
  const name = String(g("mc-pname").value || "").trim() || sharedRuntimeState.activeScene.title;
  sharedRuntimeState.activeScene.title = name, sharedRuntimeState.activeScene.width = w, sharedRuntimeState.activeScene.height = h, sharedRuntimeState.activeScene.exportWidth = w, sharedRuntimeState.activeScene.exportHeight = h, sharedRuntimeState.activeScene.fps = fps, sharedRuntimeState.activeScene.totalTime = Math.round(dur * 1000);
  if (/^#[0-9a-f]{8}$/i.test(hex)) sharedRuntimeState.activeScene.bgcolor = parseHexColor(hex);
  sharedRuntimeState.pushUndo(snap);
  sharedRuntimeState.appendLogMessage("[PROYEK] Setelan: " + name + " · " + w + "×" + h + " @ " + fps + "fps · " + dur + "s");
  try {
    sharedRuntimeState.initSceneMediaElements();
  } catch (e) {}
}
function mcInitProjectSettingsCard() {
  const body = document.querySelector("#settingsDlg .dlg-body");
  if (!body || document.getElementById("mc-projcard")) return;
  const fpsOpts = [12, 15, 18, 20, 24, 25, 30, 48, 60, 90, 120].map(f => '<option value="' + f + '">' + f + ' fps</option>').join("");
  const bgs = MC_BGS.map(([n, hexA, hex]) => '<button type="button" class="mc-sw" data-hex="' + hexA + '" style="background:' + hex + '" title="' + n + '"></button>').join("");
  const card = document.createElement("div");
  card.className = "card", card.id = "mc-projcard";
  card.innerHTML = '<div class="card-head"><h2>Proyek</h2><span class="hint" id="mc-projid"></span></div>' + '<label class="field">Nama proyek <input type="text" id="mc-pname" /></label>' + '<div class="row"><label class="field">Lebar <input type="number" id="mc-pw" min="16" max="7680" step="2" /></label><label class="field">Tinggi <input type="number" id="mc-ph" min="16" max="7680" step="2" /></label></div>' + '<label class="field">Frame rate <select id="mc-pfps">' + fpsOpts + '</select></label>' + '<label class="field">Durasi (detik) <input type="number" id="mc-pdur" min="1" max="3600" step="0.1" /></label>' + '<div class="field">Latar belakang<div class="row" id="mc-pbg">' + bgs + '</div></div>' + '<label class="field">Warna latar (AARRGGBB) <input type="text" id="mc-pbghex" /></label>' + '<button class="btn primary" type="button" id="mc-papply">Terapkan setelan proyek</button>';
  body.insertBefore(card, body.firstChild);
  card.querySelectorAll(".mc-sw").forEach(b => b.addEventListener("click", () => {
    card.querySelectorAll(".mc-sw").forEach(x => x.classList.remove("on"));
    b.classList.add("on");
    const hexIn = card.querySelector("#mc-pbghex");
    hexIn && (hexIn.value = b.dataset.hex);
  }));
  card.querySelector("#mc-papply").addEventListener("click", () => mcApplyProjectSettings());
  ["openSettings", "sSettingsBtn"].forEach(id => {
    const btn = document.getElementById(id);
    btn && btn.addEventListener("click", () => setTimeout(mcFillProjectSettings, 60));
  });
}
mcInitProjectSettingsCard();

  defineRuntimeProperty('mcProjectId', () => mcProjectId, v => { mcProjectId = v; });
  registerRuntimeExports({ mcProjectXml, showMcLanding, mcUploads, mcNewId, mcScheduleSave, mcSaveProject, mcUploadFile, mcExtendTotal, mcHexFrom, mcSerializeScene, mcRestoreMediaUploads, mcOpenProject });
}
