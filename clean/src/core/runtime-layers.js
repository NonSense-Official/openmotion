import { rt, registerRt } from './runtime-shared.js';
import { handle, max, ref8 } from './geometry.js';
import { OM_SHAPES } from '../catalog/shapes-catalog.js';

export function initRuntimeLayers() {
function replaceMediaForLayer(a, file2) {
  if (!a || !file2) return Promise.resolve(false);
  const snap0 = rt.sceneSnapshot ? rt.sceneSnapshot() : null;
  const uniqueId = Date.now().toString(36) + "_" + Math.floor(Math.random() * 1e5);
  const cleanBase = (file2.name || "media").replace(/[^a-zA-Z0-9._-]/g, "_");
  const uniqueName = uniqueId + "_" + cleanBase;
  let url2 = URL.createObjectURL(file2),
    newUri2 = "am:user:" + uniqueId,
    isVid2 = /^video\//.test(file2.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(file2.name);

  rt.Et.set(uniqueName, {
    name: uniqueName,
    src: url2
  });
  if (!rt.ce.some(x => x.name === uniqueName)) rt.ce.push(rt.Et.get(uniqueName));
  if (!rt.ke.includes(uniqueName)) rt.ke.push(uniqueName);
  rt.Y.set(newUri2, uniqueName);

  if (!rt.val.media) rt.val.media = [];
  rt.val.media.push({
    uri: newUri2,
    type: file2.type || (isVid2 ? "video/mp4" : "image/png"),
    filename: uniqueName,
    title: file2.name,
    duration: 0,
    width: 0,
    height: 0,
    orientation: 0
  });

  const targetLayers = [];
  if (a.tag === "embedScene" && a.scene && a.scene.layers) {
    for (const sub of a.scene.layers) {
      if (sub.fillType === "media" || sub.fillImage || sub.fillVideo) {
        targetLayers.push(sub);
      }
    }
  } else {
    targetLayers.push(a);
  }

  for (const l of targetLayers) {
    l.fillType = "media";
    if (isVid2) {
      l.fillVideo = newUri2;
      l.fillImage = '';
    } else {
      l.fillImage = newUri2;
      l.fillVideo = '';
    }
    l.mediaUrl = url2;
    if (l.sourceXml) {
      if (/\sfillImage="[^"]*"/.test(l.sourceXml)) l.sourceXml = l.sourceXml.replace(/\sfillImage="[^"]*"/g, ` fillImage="${newUri2}"`);
      if (/\sfillVideo="[^"]*"/.test(l.sourceXml)) l.sourceXml = l.sourceXml.replace(/\sfillVideo="[^"]*"/g, ` fillVideo="${newUri2}"`);
    }
  }

  return rt.apply11(uniqueName).then(() => {
    rt.val2.setImages(rt.get10());
    rt.V = true;
    rt.compute10();
    rt.bind8();
    if (snap0 && rt.pushUndo) rt.pushUndo(snap0);
    rt.handle9("[REPLACE] Layer \"" + (a.label || a.id) + "\" diganti: " + file2.name);
    rt.omUploadFile(file2, uniqueName).then(up => {
      if (!up) return;
      rt.omUploads = rt.omUploads.filter(x => x.uri !== newUri2);
      rt.omUploads.push({
        uri: newUri2,
        name: uniqueName,
        file: up.name,
        url: up.url
      });
      const ent = rt.Et.get(uniqueName);
      ent && (ent.src = up.url);
      rt.val2.setImages(rt.get10());
      rt.omScheduleSave();
    }).catch(() => {});
    return true;
  }).catch(a3 => {
    rt.handle9("[REPLACE] " + a3.message);
    return false;
  });
}
var ctxTarget = null,
  ctxMenu = null,
  ctxInput = null;
function closeLayerCtx() {
  ctxMenu && (ctxMenu.remove(), ctxMenu = null), ctxTarget = null;
}
function cloneLayerSafe(layer) {
  try {
    return structuredClone(layer);
  } catch (e) {
    return JSON.parse(JSON.stringify(layer));
  }
}
function splitLayerAt(layer) {
  const ids = rt.omMulti.size ? rt.omMultiIds() : [];
  const targets = ids.length ? ids.map(id => rt.omResolveLayer(id)).filter(Boolean) : [layer || rt.omLayerCur()].filter(Boolean);
  if (!targets.length) return rt.handle9("[EDIT] split: pilih layer terlebih dahulu");
  const snap = rt.sceneSnapshot();
  let count = 0;
  let lastCopy = null;
  for (const l of targets) {
    const arr = rt.findParentArray(l);
    if (!arr) continue;
    const s = l.startTime || 0,
      e = l.endTime != null ? l.endTime : (rt.val ? rt.val.totalTime : 0),
      t = rt.H;
    if (t <= s + 50 || t >= e - 50) continue;
    const copy = cloneLayerSafe(l);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    copy.startTime = t;
    l.endTime = t;
    const cut = t - s;
    if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
      copy.inTime = (l.inTime || 0) + cut;
      l.outTime = (l.inTime || 0) + cut;
    }
    const i = arr.indexOf(l);
    if (i >= 0) {
      arr.splice(i + 1, 0, copy);
      count++;
      lastCopy = copy;
    }
  }
  if (!count) return rt.handle9("[EDIT] split: geser playhead dulu ke dalam layer (±50ms dari ujung)");
  rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] Split " + count + " layer di " + Math.round(rt.H) + " ms");
  rt.bind4(), rt.val2 && rt.val2.renderAt(rt.H);
  if (lastCopy) rt.apply13(lastCopy);
}
function duplicateLayer(layer) {
  const ids = rt.omMulti.size ? rt.omMultiIds() : [];
  const targets = ids.length ? ids.map(id => rt.omResolveLayer(id)).filter(Boolean) : [layer || rt.omLayerCur()].filter(Boolean);
  if (!targets.length) return;
  const snap = rt.sceneSnapshot();
  const newLayers = [];
  targets.forEach(target => {
    const arr = rt.findParentArray(target);
    if (!arr) return;
    const copy = cloneLayerSafe(target);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const i = arr.indexOf(target);
    i >= 0 ? arr.splice(i + 1, 0, copy) : arr.push(copy);
    newLayers.push(copy);
  });
  if (!newLayers.length) return;
  rt.pushUndo(snap), rt.V = true;
  rt.handle9(newLayers.length === 1 ? "Duplikat 1 lapisan" : `Duplikat ${newLayers.length} lapisan`);
  rt.bind4(), rt.val2 && rt.val2.renderAt(rt.H);
  if (newLayers.length === 1) {
    rt.apply13(newLayers[0]);
  } else {
    rt.omMulti.clear();
    newLayers.forEach(l => rt.omMulti.add(l.id));
    rt.omMultiRefresh();
  }
  rt.omScheduleSave();
  return newLayers;
}
function omCopyLayers(layers) {
  const ids = rt.omMulti.size ? rt.omMultiIds() : [];
  const targets = (layers && layers.length) ? layers : (ids.length ? ids.map(id => rt.omResolveLayer(id)).filter(Boolean) : [rt.omLayerCur()].filter(Boolean));
  if (!targets.length) return [];
  window.__omClipboardLayers = targets.map(l => cloneLayerSafe(l));
  const count = window.__omClipboardLayers.length;
  rt.handle9(count === 1 ? "1 Lapisan disalin ke papan klip" : `${count} Lapisan disalin ke papan klip`);
  return window.__omClipboardLayers;
}
function omPasteLayers() {
  if (!window.__omClipboardLayers || !window.__omClipboardLayers.length) return;
  const arr = (rt.val && rt.val.layers) || [];
  if (!arr) return;
  const snap = rt.sceneSnapshot();
  const minStart = Math.min(...window.__omClipboardLayers.map(l => l.startTime || 0));
  const offset = rt.H - minStart;
  const newLayers = [];
  window.__omClipboardLayers.forEach(orig => {
    const copy = cloneLayerSafe(orig);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const dur = (copy.endTime != null ? copy.endTime : (rt.val ? rt.val.totalTime : 0)) - (copy.startTime || 0);
    copy.startTime = Math.max(0, (copy.startTime || 0) + offset);
    copy.endTime = copy.startTime + Math.max(100, dur);
    arr.push(copy);
    newLayers.push(copy);
  });
  rt.pushUndo(snap), rt.V = true;
  rt.bind4(), rt.val2 && rt.val2.renderAt(rt.H);
  if (newLayers.length === 1) {
    rt.apply13(newLayers[0]);
  } else if (newLayers.length > 1) {
    rt.omMulti.clear();
    newLayers.forEach(l => rt.omMulti.add(l.id));
    rt.omMultiRefresh();
  }
  rt.handle9(newLayers.length === 1 ? "1 Lapisan ditempel" : `${newLayers.length} Lapisan ditempel`);
  rt.omScheduleSave();
  return newLayers;
}
function omCopyStyle(layer) {
  const target = layer || rt.omLayerCur();
  if (!target) return;
  window.__omClipboardStyle = {
    sourceId: target.id,
    sourceLabel: target.label || target.id,
    colorFill: {
      fillColor: target.fillColor,
      fillType: target.fillType,
      fillImage: target.fillImage,
      fillVideo: target.fillVideo,
      gradient: target.gradient ? cloneLayerSafe(target.gradient) : null,
      src: target.src
    },
    borderShadow: {
      strokeEnabled: target.strokeEnabled,
      strokeColor: target.strokeColor,
      strokeWidth: target.strokeWidth,
      strokeCap: target.strokeCap,
      strokeJoin: target.strokeJoin,
      strokePosition: target.strokePosition,
      strokeAlign: target.strokeAlign,
      strokeDash: target.strokeDash,
      shadowEnabled: target.shadowEnabled,
      shadowColor: target.shadowColor,
      shadowRadius: target.shadowRadius,
      shadowX: target.shadowX,
      shadowY: target.shadowY,
      shadowAlpha: target.shadowAlpha,
      border: target.border ? cloneLayerSafe(target.border) : null,
      shadow: target.shadow ? cloneLayerSafe(target.shadow) : null
    },
    blendingOpacity: {
      opacity: target.opacity != null ? target.opacity : 1,
      blendMode: target.blendMode || "normal",
      maskType: target.maskType
    },
    moveTransform: {
      transform: target.transform ? cloneLayerSafe(target.transform) : null,
      location: target.location ? cloneLayerSafe(target.location) : null,
      scale: target.scale ? cloneLayerSafe(target.scale) : null,
      rotation: target.rotation != null ? target.rotation : null,
      skew: target.skew != null ? target.skew : null,
      pivot: target.pivot ? cloneLayerSafe(target.pivot) : null
    },
    text: target.text != null ? {
      text: target.text,
      fontFamily: target.fontFamily,
      fontSize: target.fontSize,
      textAlign: target.textAlign,
      textColor: target.textColor,
      lineHeight: target.lineHeight,
      letterSpacing: target.letterSpacing
    } : null,
    effects: Array.isArray(target.effects) ? cloneLayerSafe(target.effects) : (target.visualEffects ? cloneLayerSafe(target.visualEffects) : []),
    speed: target.speed != null ? target.speed : (target.timeScale != null ? target.timeScale : 1.0)
  };
  rt.handle9("Gaya lapisan disalin");
  return window.__omClipboardStyle;
}
function omPasteStyle(options = {}) {
  if (!window.__omClipboardStyle) {
    rt.handle9("Belum ada gaya lapisan yang disalin");
    return;
  }
  const targets = rt.omMulti.size ? rt.omMultiIds().map(rt.omResolveLayer).filter(Boolean) : [rt.omLayerCur()].filter(Boolean);
  if (!targets.length) {
    rt.handle9("Pilih layer tujuan terlebih dahulu");
    return;
  }
  const style = window.__omClipboardStyle;
  const snap = rt.sceneSnapshot();
  targets.forEach(layer => {
    if (options.colorFill !== false && style.colorFill) {
      if (style.colorFill.fillColor !== undefined) layer.fillColor = style.colorFill.fillColor;
      if (style.colorFill.fillType !== undefined) layer.fillType = style.colorFill.fillType;
      if (style.colorFill.fillImage !== undefined) layer.fillImage = style.colorFill.fillImage;
      if (style.colorFill.fillVideo !== undefined) layer.fillVideo = style.colorFill.fillVideo;
      if (style.colorFill.gradient) layer.gradient = cloneLayerSafe(style.colorFill.gradient);
      if (style.colorFill.src !== undefined) layer.src = style.colorFill.src;
    }
    if (options.borderShadow !== false && style.borderShadow) {
      Object.assign(layer, cloneLayerSafe(style.borderShadow));
    }
    if (options.blendingOpacity !== false && style.blendingOpacity) {
      if (style.blendingOpacity.opacity !== undefined) layer.opacity = style.blendingOpacity.opacity;
      if (style.blendingOpacity.blendMode !== undefined) layer.blendMode = style.blendingOpacity.blendMode;
      if (style.blendingOpacity.maskType !== undefined) layer.maskType = style.blendingOpacity.maskType;
    }
    if (options.moveTransform !== false && style.moveTransform) {
      if (style.moveTransform.transform) layer.transform = cloneLayerSafe(style.moveTransform.transform);
      if (style.moveTransform.location) layer.location = cloneLayerSafe(style.moveTransform.location);
      if (style.moveTransform.scale) layer.scale = cloneLayerSafe(style.moveTransform.scale);
      if (style.moveTransform.rotation !== null) layer.rotation = style.moveTransform.rotation;
      if (style.moveTransform.skew !== null) layer.skew = style.moveTransform.skew;
      if (style.moveTransform.pivot) layer.pivot = cloneLayerSafe(style.moveTransform.pivot);
    }
    if (options.text !== false && style.text && (layer.text != null || layer.type === 'text')) {
      if (style.text.fontFamily) layer.fontFamily = style.text.fontFamily;
      if (style.text.fontSize) layer.fontSize = style.text.fontSize;
      if (style.text.textAlign) layer.textAlign = style.text.textAlign;
      if (style.text.textColor) layer.textColor = style.text.textColor;
      if (style.text.lineHeight) layer.lineHeight = style.text.lineHeight;
      if (style.text.letterSpacing) layer.letterSpacing = style.text.letterSpacing;
    }
    if (options.effects !== false && style.effects) {
      layer.effects = cloneLayerSafe(style.effects);
      if (layer.visualEffects) layer.visualEffects = cloneLayerSafe(style.effects);
    }
    if (options.speed !== false && style.speed != null) {
      layer.speed = style.speed;
      layer.timeScale = style.speed;
    }
  });
  rt.pushUndo(snap), rt.V = true;
  rt.bind4(), rt.val2 && rt.val2.renderAt(rt.H);
  rt.handle9("Gaya lapisan ditempel");
  rt.omScheduleSave();
}
function omMultiSelectAll() {
  const currentLayers = (rt.val && rt.val.layers) || [];
  rt.omMulti.clear();
  currentLayers.forEach(l => {
    if (l && l.id) rt.omMulti.add(l.id);
  });
  rt.omMultiRefresh();
}
function deleteLayer(layer) {
  const arr = rt.findParentArray(layer);
  if (!arr) return;
  const i = arr.indexOf(layer);
  if (i < 0) return;
  const snap = rt.sceneSnapshot();
  arr.splice(i, 1), rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] Hapus layer \"" + (layer.label || layer.id) + "\"");
  try { rt.render8(); } catch(e){}
  rt.bind4(), rt.val2 && rt.val2.renderAt(rt.H);
}
function openLayerCtx(a, x2, y2) {
  closeLayerCtx(), ctxTarget = a;
  let menu = document.createElement("div");
  menu.className = "tl-ctx", menu.style.left = Math.max(4, Math.min(x2, innerWidth - 220)) + 'px', menu.style.top = Math.max(4, Math.min(y2, innerHeight - 220)) + 'px';
  const add = (label, fn) => {
    const b = document.createElement("button");
    b.type = "button", b.textContent = label;
    b.addEventListener("click", () => {
      closeLayerCtx();
      try { fn(); } catch (e) { rt.handle9("[EDIT] " + e.message); }
    });
    menu.appendChild(b);
  };
  if (a.fillType === "media") add("Ganti foto/video…", () => {
    ctxInput || (ctxInput = document.createElement("input"), ctxInput.type = "file", ctxInput.accept = "image/*,video/*", ctxInput.classList.add("tl-ctx-input"), ctxInput.style.display = "none", ctxInput.addEventListener("change", () => {
      let f = ctxInput.files && ctxInput.files[0];
      if (f) replaceMediaForLayer(a, f).then(() => ctxInput.value = '');
    }), document.body.appendChild(ctxInput));
    ctxTarget = a, ctxInput.click();
  });
  add("Split di playhead", () => splitLayerAt(a));
  add("Duplikat layer", () => duplicateLayer(a));
  add("Hapus layer", () => deleteLayer(a));
  if (rt.get13(a)) add("Buka grup", () => rt.compute13(a));
  if (rt.Te.length) add("Kembali ke grup induk", () => rt.render13());
  if (!rt.get13(a) && !rt.Te.length) add("Masukkan ke grup…", () => {
    const groups = [];
    omWalkScenes(rt.val, sc => {
      (sc.layers || []).forEach(l => {
        if (l.tag === "embedScene") groups.push(l);
      });
    });
    if (!groups.length) return rt.handle9("[GRUP] belum ada grup untuk dimasukkan");
    const dlg = document.createElement("div");
    dlg.id = "om-move-group-back";
    dlg.style.cssText = "position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
    dlg.innerHTML = '<div class="om-dialog" style="max-width:320px;width:100%"><h2>Masukkan ke grup</h2><label class="field">Pilih grup<select id="om-move-grp"></select></label><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn" type="button" id="om-move-cancel">Batal</button><button class="btn primary" type="button" id="om-move-ok">Masukkan</button></div></div>';
    document.body.appendChild(dlg);
    const sel = dlg.querySelector("#om-move-grp");
    groups.forEach((g, i) => { const o = document.createElement("option"); o.value = g.id || String(i); o.textContent = g.label || g.id || ("Grup " + (i+1)); sel.appendChild(o); });
    dlg.querySelector("#om-move-cancel").addEventListener("click", () => dlg.remove());
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.remove(); });
    dlg.querySelector("#om-move-ok").addEventListener("click", () => {
      const gid = sel.value;
      const g = groups.find(x => x.id === gid) || groups[Number(gid)] || groups[0];
      if (!g || !g.scene || !Array.isArray(g.scene.layers)) return dlg.remove();
      const snap = rt.sceneSnapshot();
      const par = rt.findParentArray(a);
      if (par) { const idx = par.indexOf(a); if (idx >= 0) par.splice(idx, 1); }
      g.scene.layers.push(a);
      rt.pushUndo(snap), rt.V = true;
      dlg.remove();
      rt.handle9("[GRUP] " + (a.label || a.id) + " dimasukkan ke grup");
      omHandle21InContext().then(() => rt.val2 && rt.val2.renderAt(rt.H));
    });
  });
  document.body.appendChild(menu), ctxMenu = menu, setTimeout(() => {
    let once = ev => {
      if (ev && ev.target && ctxMenu && ctxMenu.contains(ev.target)) return;
      closeLayerCtx(), window.removeEventListener("pointerdown", once), window.removeEventListener("scroll", once, true), window.removeEventListener("contextmenu", once);
    };
    window.addEventListener("pointerdown", once), window.addEventListener("scroll", once, true), window.addEventListener("contextmenu", once);
  }, 0);
}
(function injectFeatureStyles() {
  if (document.getElementById("om-feature-style")) return;
  const s = document.createElement("style");
  s.id = "om-feature-style";
  s.textContent = `
.tl-track.tl-drop { outline: 2px dashed var(--accent); outline-offset: -2px; border-radius: 8px; box-shadow: inset 0 0 0 999px rgba(31,200,238,.08); }
.tl-ctx { position: fixed; z-index: 9999; background: var(--card); border: 1px solid var(--line2); border-radius: 10px; padding: 4px; box-shadow: 0 8px 24px rgba(0,0,0,.5); min-width: 200px; }
.tl-ctx button { display: block; width: 100%; text-align: left; background: none; border: 0; color: var(--text); padding: 8px 10px; border-radius: 6px; cursor: pointer; font-size: 13px; }
.tl-ctx button:hover { background: var(--card2); color: var(--accent); }
.tl-edge { position: absolute; top: 0; bottom: 0; width: 9px; cursor: col-resize; touch-action: none; z-index: 3; }
.tl-edge-l { left: 0; }
.tl-edge-r { right: 0; }
.tl-edge:hover, .tl-edge:active { background: rgba(31,200,238,.4); }
.tl-track.tl-reorder { outline: 2px dashed var(--accent); outline-offset: -2px; opacity: .92; box-shadow: 0 6px 18px rgba(0,0,0,.45); }
.tl-block { cursor: move; touch-action: none; }
.tl-label { cursor: grab; touch-action: none; }
.tl-label:active { cursor: grabbing; }`;
  document.head.appendChild(s);
})();
(function omStyles() {
  const s = document.getElementById("om-feature-style");
  if (!s) return;
  s.textContent += `
#om-landing { position: fixed; inset: 0; z-index: 100000; background: linear-gradient(160deg,#090a0e,#121524 60%,#0b1418); display: flex; align-items: center; justify-content: center; }
.om-card { text-align: center; padding: 36px; max-width: 420px; }
.om-logo { font-size: 2.1rem; font-weight: 700; letter-spacing: .5px; background: linear-gradient(90deg,#1fc8ee,#a793ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.om-sub { color: var(--muted); margin: 10px 0 26px; font-size: .9rem; }
.om-btn { display: block; width: 100%; padding: 13px; border: 0; border-radius: 12px; font-weight: 700; font-size: 1rem; cursor: pointer; }
.om-btn.primary { background: var(--accent); color: var(--accent-ink); }
#om-dialog-back { position: fixed; inset: 0; z-index: 100001; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; padding: 16px; }
.om-dialog { width: 100%; max-width: 460px; max-height: 88vh; overflow: auto; background: var(--panel); border: 1px solid var(--line2); border-radius: 16px; padding: 18px; }
.om-dialog h2 { font-size: 1.05rem; margin-bottom: 14px; }
.om-field { margin-bottom: 14px; }
.om-field > label { display: block; font-size: .78rem; color: var(--muted); margin-bottom: 6px; }
.om-row { display: flex; gap: 6px; align-items: center; }
.om-row input[type="text"], .om-row input[type="number"] { flex: 1; min-width: 0; background: var(--card); border: 1px solid var(--line2); border-radius: 9px; color: var(--text); padding: 9px 10px; }
.om-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.om-chip { padding: 7px 11px; border-radius: 9px; border: 1px solid var(--line2); background: var(--card); color: var(--text); font-size: .78rem; cursor: pointer; }
.om-chip.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; font-weight: 700; }
.om-sw { width: 34px; height: 34px; border-radius: 9px; border: 2px solid var(--line2); cursor: pointer; padding: 0; }
.om-sw.on { border-color: #fff; outline: 2px solid var(--accent); }
.iconbtn { border: 1px solid var(--line2); background: var(--card); color: var(--text); border-radius: 9px; width: 36px; height: 36px; cursor: pointer; flex: none; }
.iconbtn.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; }
.om-sizeinfo { font-size: .8rem; color: var(--muted); margin-top: 8px; }
.om-sizeinfo b { color: var(--text); }
#om-add-menu { position: fixed; z-index: 9999; background: var(--panel); border: 1px solid var(--line2); border-radius: 14px; box-shadow: 0 12px 34px rgba(0,0,0,.5); padding: 10px; width: 330px; max-height: 72vh; overflow: auto; }
#om-add-menu h4 { font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: 10px 2px 6px; }
.om-shapes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.om-shapes button { padding: 8px 3px; font-size: .68rem; }
.om-items { display: flex; flex-direction: column; gap: 6px; }
.om-items button { text-align: left; padding: 9px 10px; }
.om-recent { margin-top: 22px; text-align: left; max-height: 32vh; overflow: auto; }
.om-recent h4 { font-size: .72rem; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 0 0 8px; }
.om-recent button { width: 100%; text-align: left; margin-bottom: 6px; }`;
})();
(function bindTimelineWheelZoom() {
  const wrap = document.getElementById("timeline-wrap");
  if (!wrap || wrap.__zoomWheel) return;
  wrap.__zoomWheel = true;
  wrap.addEventListener("wheel", e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    rt.get11(rt.je * (e.deltaY < 0 ? 1.25 : 0.8), true);
  }, { passive: false });
})();
function omId() {
  return "om" + Math.random().toString(36).slice(2, 9);
}
function omMeta() {
  const ctx = typeof rt.obj21 === "function" ? rt.obj21() : null;
  const sc = ctx && ctx.scene || null;
  return {
    w: Math.round(sc && sc.width || rt.val && rt.val.width || 1080),
    h: Math.round(sc && sc.height || rt.val && rt.val.height || 1920),
    total: Math.round(sc && sc.totalTime || rt.val && rt.val.totalTime || 10000),
    fps: Math.round(sc && sc.fps || rt.val && rt.val.fps || 30)
  };
}
function omCurrentLayers() {
  const ctx = typeof rt.obj21 === "function" ? rt.obj21() : null;
  if (ctx && ctx.scene && Array.isArray(ctx.scene.layers)) return ctx.scene.layers;
  return rt.val ? rt.val.layers : [];
}
function omCurrentScene() {
  const ctx = typeof rt.obj21 === "function" ? rt.obj21() : null;
  return ctx && ctx.scene && Array.isArray(ctx.scene.layers) ? ctx.scene : rt.val;
}
async function omHandle21InContext() {
  const teSave = rt.Te.slice(), ieSave = new Set(rt.Ie);
  await rt.handle21();
  if (teSave.length) {
    rt.Te = teSave, rt.Ie = ieSave, rt.handle18();
  }
}
function omWalkScenes(sc, cb) {
  if (!sc) return;
  cb(sc);
  (sc.layers || []).forEach(l => {
    l.scene && omWalkScenes(l.scene, cb);
    (l.children || []).forEach(ch => {
      ch.scene && omWalkScenes(ch.scene, cb);
    });
  });
}
function omTransformXml(cx, cy, scale) {
  return '<transform><location value="' + cx + ',' + cy + ',0" /><scale value="' + scale + ',' + scale + '" /><rotation value="0" /><opacity value="1" /></transform>';
}
function omParseLayer(xml) {
  try {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    if (!doc.documentElement || doc.querySelector("parsererror")) return null;
    return ref8(doc.documentElement);
  } catch (e) {
    return null;
  }
}
async function omAddLayer(layer, label) {
  if (!rt.val) return rt.handle9("[EDIT] belum ada proyek");
  if (!layer) return rt.handle9("[EDIT] gagal membuat layer");
  const snap = rt.sceneSnapshot();
  omCurrentLayers().push(layer), rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] Tambah layer \"" + (layer.label || label || layer.id) + "\"" + (rt.Te.length ? " (di dalam grup)" : ""));
  await omHandle21InContext();
  return layer;
}
function omAddShape(key) {
  const m = omMeta(), s = Math.round(Math.min(m.w, m.h) * 0.6), label = OM_SHAPES[key] || key;
  const xml = '<shape id="' + omId() + '" label="' + label + '" startTime="0" endTime="' + m.total + '" fillType="color" s="' + key + '"><property name="size" type="vec2" value="' + s + ',' + s + '" /><fillColor value="#ff3366ff" />' + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</shape>';
  return omAddLayer(omParseLayer(xml), label);
}
function omAddText() {
  const m = omMeta();
  const xml = '<text id="' + omId() + '" label="Teks" startTime="0" endTime="' + m.total + '" size="' + Math.round(Math.min(m.w, m.h) * 0.12) + '" align="center"><content>Teks</content><fillColor value="#ffffffff" />' + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</text>';
  return omAddLayer(omParseLayer(xml), "Teks");
}
function omAddSimple(tag, label, child) {
  const m = omMeta();
  const xml = '<' + tag + ' id="' + omId() + '" label="' + label + '" startTime="0" endTime="' + m.total + '">' + (child || '') + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</' + tag + '>';
  return omAddLayer(omParseLayer(xml), label);
}
function omAddCamera() {
  const m = omMeta();
  const fov = 60;
  const wh = rt.val2 && rt.val2.workHeight ? rt.val2.workHeight : m.h;
  const val9 = wh / m.h;
  const Z = +(wh / (2 * Math.tan(fov * Math.PI / 360))).toFixed(2);
  const X = +(m.w / 2 * val9).toFixed(2);
  const Y = +(m.h / 2 * val9).toFixed(2);
  const xml = '<camera id="' + omId() + '" label="Kamera" type="perspective" startTime="0" endTime="' + m.total + '"><fov value="' + fov + '" /><transform><location value="' + X + ',' + Y + ',' + Z + '" /><scale value="1,1" /><rotation value="0" /></transform><focus-blur enabled="false"><distance value="' + Z + '" /><depth-of-field value="100" /><strength value="0.5" /></focus-blur><fog enabled="false"><color value="#ffffffff" /><near-z value="0" /><far-z value="' + Math.round(Z * 1.5) + '" /></fog></camera>';
  const layer = omParseLayer(xml);
  if (!layer) return omAddLayer(layer, "Kamera");
  layer.fillType = "none";
  layer.opaque = false;
  layer.cameraType = "perspective";
  layer.fov = 60;
  layer.cameraZoom = parseFloat(Z) || 500;
  layer.focusBlur = { enabled: false, distance: parseFloat(Z) || 500, depthOfField: 100, strength: 0.5 };
  layer.fog = { enabled: false, color: [1, 1, 1, 1], nearZ: 0, farZ: Math.round((parseFloat(Z) || 500) * 1.5) };
  return omAddLayer(layer, "Kamera");
}
function omAddNull() {
  return omAddSimple("nullobj", "Objek Null");
}
function omAddGroup() {
  const m = omMeta();
  const inner = '<scene title="Grup" width="' + m.w + '" height="' + m.h + '" exportWidth="' + m.w + '" exportHeight="' + m.h + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + m.total + '" fps="' + m.fps + '"></scene>';
  return omAddSimple("embedScene", "Grup", inner);
}
async function omAddMediaFile(file) {
  if (!rt.val) return;
  const m = omMeta(), isVid = /^video\//.test(file.type || '');
  const uri = "am:user:" + Date.now() + ":" + Math.floor(Math.random() * 1e5);
  const up = await rt.omUploadFile(file);
  const srcUrl = up ? up.url : URL.createObjectURL(file);
  if (up) rt.omUploads.push({
    uri,
    name: file.name,
    file: up.name,
    url: up.url
  });
  rt.Et.set(file.name, {
    name: file.name,
    src: srcUrl
  }), rt.ce.push(rt.Et.get(file.name)), rt.ke.includes(file.name) || rt.ke.push(file.name), rt.Y.set(uri, file.name), rt.val.media.push({
    uri,
    type: file.type || "image/png",
    filename: file.name,
    title: file.name,
    duration: 0,
    width: 0,
    height: 0,
    orientation: 0
  });
  const s = Math.round(Math.min(m.w, m.h) * 0.7);
  const xml = '<shape id="' + omId() + '" label="' + file.name + '" startTime="0" endTime="' + m.total + '" fillType="media" fillImage="' + uri + '" mediaFillMode="' + (isVid ? "fit" : "fill") + '" s=".rect"><property name="size" type="vec2" value="' + s + ',' + s + '" />' + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</shape>';
  const layer = omParseLayer(xml);
  if (!layer) return rt.handle9("[EDIT] gagal membuat layer media");
  try {
    await rt.apply11(file.name);
  } catch {}
  await omAddLayer(layer, file.name);
}
async function omAddAudioFile(file) {
  if (!rt.val) return;
  const m = omMeta(), src = URL.createObjectURL(file);
  const layer = omParseLayer('<audio id="' + omId() + '" label="' + file.name + '" startTime="0" endTime="' + m.total + '" src="' + src + '" />');
  if (!layer) return rt.handle9("[EDIT] gagal menambah audio");
  const sc = omCurrentScene();
  if (!Array.isArray(sc.audio)) sc.audio = [];
  const snap = rt.sceneSnapshot();
  const entry = {
    id: layer.id,
    label: file.name,
    src: src,
    startTime: 0,
    endTime: m.total,
    inTime: 0,
    outTime: 0
  };
  omCurrentLayers().push(layer), sc.audio.push(entry), sc !== rt.val && rt.val.audio.push({ ...entry }), rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] Tambah audio \"" + file.name + "\"" + (rt.Te.length ? " (di dalam grup)" : ""));
  await omHandle21InContext();
  rt.omUploadFile(file).then(up => {
    if (!up) return;
    rt.omUploads.push({
      kind: "audio",
      layerId: layer.id,
      name: file.name,
      file: up.name,
      url: up.url
    });
    omWalkScenes(rt.val, s => {
      (s.layers || []).forEach(l => {
        if (l.id === layer.id) l.src = up.url;
      });
      (s.audio || []).forEach(e => {
        if (e.id === layer.id) e.src = up.url;
      });
    }), rt.omScheduleSave();
  }).catch(() => {});
}
async function omAddElementFile(file) {
  try {
    const text = await file.text();
    const doc = new DOMParser().parseFromString(text, "text/xml");
    if (!doc.documentElement || doc.querySelector("parsererror")) throw new Error("XML tidak valid");
    const sc = handle(doc.documentElement);
    const m = omMeta();
    const wrapper = omParseLayer('<embedScene id="' + omId() + '" label="' + (sc.title || file.name) + '" startTime="0" endTime="' + m.total + '">' + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</embedScene>');
    if (!wrapper) throw new Error("gagal memuat elemen");
    wrapper.scene = sc, await omAddLayer(wrapper, sc.title || file.name);
  } catch (e) {
    rt.handle9("[EDIT] Elemen gagal: " + e.message);
  }
}
let omAddMenu = null;
function omCloseAddMenu() {
  omAddMenu && (omAddMenu.remove(), omAddMenu = null);
}
function omPickInput(cls, accept, cb) {
  let inp = document.querySelector("input.om-" + cls);
  if (!inp) {
    inp = document.createElement("input");
    inp.type = "file", inp.accept = accept, inp.className = "om-" + cls, inp.style.display = "none";
    document.body.appendChild(inp);
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      inp.value = "";
      if (f) cb(f);
    });
  }
  inp.click();
}
function omOpenAddMenu(btn) {
  omCloseAddMenu();
  const menu = document.createElement("div");
  menu.id = "om-add-menu";
  menu.innerHTML = '<h4>Bentuk</h4><div class="om-shapes"></div><h4>Lapisan</h4><div class="om-items"></div>';
  const shapes = menu.querySelector(".om-shapes");
  Object.keys(OM_SHAPES).forEach(key => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = OM_SHAPES[key];
    b.addEventListener("click", () => {
      omCloseAddMenu(), omAddShape(key);
    });
    shapes.appendChild(b);
  });
  const items = menu.querySelector(".om-items");
  const item = (label, fn) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = label;
    b.addEventListener("click", () => {
      omCloseAddMenu(), fn();
    });
    items.appendChild(b);
  };
  item("Teks", () => omAddText());
  item("Media (Gambar / Video)", () => omPickInput("media", "image/*,video/*", f => omAddMediaFile(f)));
  item("Audio / Musik", () => omPickInput("audio", "audio/*", f => omAddAudioFile(f)));
  item("Kamera", () => omAddCamera());
  item("Null Object", () => omAddNull());
  item("Grup Kosong", () => omAddGroup());
  item("Elemen / Proyek (XML)", () => omPickInput("elem", ".xml,text/xml", f => omAddElementFile(f)));
  document.body.appendChild(menu);
  const r = btn.getBoundingClientRect();
  menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 344)) + 'px';
  menu.style.top = Math.max(4, Math.min(r.bottom + 6, innerHeight - 430)) + 'px';
  omAddMenu = menu;
  setTimeout(() => {
    const once = e => {
      if (e && e.target && menu.contains(e.target)) return;
      omCloseAddMenu(), window.removeEventListener("pointerdown", once);
    };
    window.addEventListener("pointerdown", once);
  }, 0);
}
window.omInitAddButton = function omInitAddButton() {
  const bar = document.querySelector("#pane-layer .tl-toolbar");
  if (!bar || document.getElementById("om-add")) return;
  const b = document.createElement("button");
  b.id = "om-add", b.type = "button", b.className = "btn sm", b.textContent = "＋ Tambah";
  b.addEventListener("click", e => {
    e.stopPropagation(), omOpenAddMenu(b);
  });
  const count = bar.querySelector("#layers-count");
  count && count.parentNode ? count.parentNode.insertBefore(b, count.nextSibling) : bar.insertBefore(b, bar.firstChild);
}





  registerRt({ replaceMediaForLayer, cloneLayerSafe, splitLayerAt, duplicateLayer, omCopyLayers, omPasteLayers, omCopyStyle, omPasteStyle, omMultiSelectAll, deleteLayer, openLayerCtx, omId, omMeta, omHandle21InContext, omWalkScenes, omTransformXml, omParseLayer, omAddLayer, omAddCamera, omAddNull, omAddGroup, omAddMediaFile });
}
