import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { parseSceneElement, evaluateLayerGain, parseLayerElement } from './geometry.js';
import { MC_SHAPES } from '../catalog/shapes-catalog.js';

export function initRuntimeLayers() {
function replaceMediaForLayer(a, file2) {
  if (!a || !file2) return Promise.resolve(false);
  const snap0 = sharedRuntimeState.sceneSnapshot ? sharedRuntimeState.sceneSnapshot() : null;
  const uniqueId = Date.now().toString(36) + "_" + Math.floor(Math.random() * 1e5);
  const cleanBase = (file2.name || "media").replace(/[^a-zA-Z0-9._-]/g, "_");
  const uniqueName = uniqueId + "_" + cleanBase;
  let url2 = URL.createObjectURL(file2),
    newUri2 = "mc:user:" + uniqueId,
    isVid2 = /^video\//.test(file2.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(file2.name);

  sharedRuntimeState.activeRateVal.set(uniqueName, {
    name: uniqueName,
    src: url2
  });
  if (!sharedRuntimeState.layerTimeOffsetMs.some(x => x.name === uniqueName)) sharedRuntimeState.layerTimeOffsetMs.push(sharedRuntimeState.activeRateVal.get(uniqueName));
  if (!sharedRuntimeState.sampleImageNames.includes(uniqueName)) sharedRuntimeState.sampleImageNames.push(uniqueName);
  sharedRuntimeState.mediaUriMap.set(newUri2, uniqueName);

  if (!sharedRuntimeState.activeScene.media) sharedRuntimeState.activeScene.media = [];
  sharedRuntimeState.activeScene.media.push({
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

  return sharedRuntimeState.activeItemIndex(uniqueName).then(() => {
    sharedRuntimeState.renderEngine.setImages(sharedRuntimeState.collectImageMediaMap());
    sharedRuntimeState.isDirty = true;
    sharedRuntimeState.updateGroupBreadcrumbs();
    sharedRuntimeState.populateLayerSelector();
    if (snap0 && sharedRuntimeState.pushUndo) sharedRuntimeState.pushUndo(snap0);
    sharedRuntimeState.appendLogMessage("[REPLACE] Layer \"" + (a.label || a.id) + "\" diganti: " + file2.name);
    sharedRuntimeState.mcUploadFile(file2, uniqueName).then(up => {
      if (!up) return;
      sharedRuntimeState.mcUploads = sharedRuntimeState.mcUploads.filter(x => x.uri !== newUri2);
      sharedRuntimeState.mcUploads.push({
        uri: newUri2,
        name: uniqueName,
        file: up.name,
        url: up.url
      });
      const ent = sharedRuntimeState.activeRateVal.get(uniqueName);
      ent && (ent.src = up.url);
      sharedRuntimeState.renderEngine.setImages(sharedRuntimeState.collectImageMediaMap());
      sharedRuntimeState.mcScheduleSave();
    }).catch(() => {});
    return true;
  }).catch(primaryFrameTime => {
    sharedRuntimeState.appendLogMessage("[REPLACE] " + primaryFrameTime.message);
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
  const ids = sharedRuntimeState.mcMulti.size ? sharedRuntimeState.mcMultiIds() : [];
  const targets = ids.length ? ids.map(id => sharedRuntimeState.mcResolveLayer(id)).filter(Boolean) : [layer || sharedRuntimeState.mcLayerCur()].filter(Boolean);
  if (!targets.length) return sharedRuntimeState.appendLogMessage("[EDIT] split: pilih layer terlebih dahulu");
  const snap = sharedRuntimeState.sceneSnapshot();
  let count = 0;
  let lastCopy = null;
  for (const l of targets) {
    const arr = sharedRuntimeState.findParentArray(l);
    if (!arr) continue;
    const s = l.startTime || 0,
      e = l.endTime != null ? l.endTime : (sharedRuntimeState.activeScene ? sharedRuntimeState.activeScene.totalTime : 0),
      t = sharedRuntimeState.playheadTimeMs;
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
  if (!count) return sharedRuntimeState.appendLogMessage("[EDIT] split: geser playhead dulu ke dalam layer (±50ms dari ujung)");
  sharedRuntimeState.pushUndo(snap), sharedRuntimeState.isDirty = true;
  sharedRuntimeState.appendLogMessage("[EDIT] Split " + count + " layer di " + Math.round(sharedRuntimeState.playheadTimeMs) + " ms");
  sharedRuntimeState.renderTimeline(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
  if (lastCopy) sharedRuntimeState.activeSlotIndex(lastCopy);
}
function duplicateLayer(layer) {
  const ids = sharedRuntimeState.mcMulti.size ? sharedRuntimeState.mcMultiIds() : [];
  const targets = ids.length ? ids.map(id => sharedRuntimeState.mcResolveLayer(id)).filter(Boolean) : [layer || sharedRuntimeState.mcLayerCur()].filter(Boolean);
  if (!targets.length) return;
  const snap = sharedRuntimeState.sceneSnapshot();
  const newLayers = [];
  targets.forEach(target => {
    const arr = sharedRuntimeState.findParentArray(target);
    if (!arr) return;
    const copy = cloneLayerSafe(target);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const i = arr.indexOf(target);
    i >= 0 ? arr.splice(i + 1, 0, copy) : arr.push(copy);
    newLayers.push(copy);
  });
  if (!newLayers.length) return;
  sharedRuntimeState.pushUndo(snap), sharedRuntimeState.isDirty = true;
  sharedRuntimeState.appendLogMessage(newLayers.length === 1 ? "Duplikat 1 lapisan" : `Duplikat ${newLayers.length} lapisan`);
  sharedRuntimeState.renderTimeline(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
  if (newLayers.length === 1) {
    sharedRuntimeState.activeSlotIndex(newLayers[0]);
  } else {
    sharedRuntimeState.mcMulti.clear();
    newLayers.forEach(l => sharedRuntimeState.mcMulti.add(l.id));
    sharedRuntimeState.mcMultiRefresh();
  }
  sharedRuntimeState.mcScheduleSave();
  return newLayers;
}
function mcCopyLayers(layers) {
  const ids = sharedRuntimeState.mcMulti.size ? sharedRuntimeState.mcMultiIds() : [];
  const targets = (layers && layers.length) ? layers : (ids.length ? ids.map(id => sharedRuntimeState.mcResolveLayer(id)).filter(Boolean) : [sharedRuntimeState.mcLayerCur()].filter(Boolean));
  if (!targets.length) return [];
  window.__mcClipboardLayers = targets.map(l => cloneLayerSafe(l));
  const count = window.__mcClipboardLayers.length;
  sharedRuntimeState.appendLogMessage(count === 1 ? "1 Lapisan disalin ke papan klip" : `${count} Lapisan disalin ke papan klip`);
  return window.__mcClipboardLayers;
}
function mcPasteLayers() {
  if (!window.__mcClipboardLayers || !window.__mcClipboardLayers.length) return;
  const arr = (sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.layers) || [];
  if (!arr) return;
  const snap = sharedRuntimeState.sceneSnapshot();
  const minStart = Math.min(...window.__mcClipboardLayers.map(l => l.startTime || 0));
  const offset = sharedRuntimeState.playheadTimeMs - minStart;
  const newLayers = [];
  window.__mcClipboardLayers.forEach(orig => {
    const copy = cloneLayerSafe(orig);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const dur = (copy.endTime != null ? copy.endTime : (sharedRuntimeState.activeScene ? sharedRuntimeState.activeScene.totalTime : 0)) - (copy.startTime || 0);
    copy.startTime = Math.max(0, (copy.startTime || 0) + offset);
    copy.endTime = copy.startTime + Math.max(100, dur);
    arr.push(copy);
    newLayers.push(copy);
  });
  sharedRuntimeState.pushUndo(snap), sharedRuntimeState.isDirty = true;
  sharedRuntimeState.renderTimeline(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
  if (newLayers.length === 1) {
    sharedRuntimeState.activeSlotIndex(newLayers[0]);
  } else if (newLayers.length > 1) {
    sharedRuntimeState.mcMulti.clear();
    newLayers.forEach(l => sharedRuntimeState.mcMulti.add(l.id));
    sharedRuntimeState.mcMultiRefresh();
  }
  sharedRuntimeState.appendLogMessage(newLayers.length === 1 ? "1 Lapisan ditempel" : `${newLayers.length} Lapisan ditempel`);
  sharedRuntimeState.mcScheduleSave();
  return newLayers;
}
function mcCopyStyle(layer) {
  const target = layer || sharedRuntimeState.mcLayerCur();
  if (!target) return;
  window.__mcClipboardStyle = {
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
  sharedRuntimeState.appendLogMessage("Gaya lapisan disalin");
  return window.__mcClipboardStyle;
}
function mcPasteStyle(options = {}) {
  if (!window.__mcClipboardStyle) {
    sharedRuntimeState.appendLogMessage("Belum ada gaya lapisan yang disalin");
    return;
  }
  const targets = sharedRuntimeState.mcMulti.size ? sharedRuntimeState.mcMultiIds().map(sharedRuntimeState.mcResolveLayer).filter(Boolean) : [sharedRuntimeState.mcLayerCur()].filter(Boolean);
  if (!targets.length) {
    sharedRuntimeState.appendLogMessage("Pilih layer tujuan terlebih dahulu");
    return;
  }
  const style = window.__mcClipboardStyle;
  const snap = sharedRuntimeState.sceneSnapshot();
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
  sharedRuntimeState.pushUndo(snap), sharedRuntimeState.isDirty = true;
  sharedRuntimeState.renderTimeline(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
  sharedRuntimeState.appendLogMessage("Gaya lapisan ditempel");
  sharedRuntimeState.mcScheduleSave();
}
function mcMultiSelectAll() {
  const currentLayers = (sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.layers) || [];
  sharedRuntimeState.mcMulti.clear();
  currentLayers.forEach(l => {
    if (l && l.id) sharedRuntimeState.mcMulti.add(l.id);
  });
  sharedRuntimeState.mcMultiRefresh();
}
function deleteLayer(layer) {
  const arr = sharedRuntimeState.findParentArray(layer);
  if (!arr) return;
  const i = arr.indexOf(layer);
  if (i < 0) return;
  const snap = sharedRuntimeState.sceneSnapshot();
  arr.splice(i, 1), sharedRuntimeState.pushUndo(snap), sharedRuntimeState.isDirty = true;
  sharedRuntimeState.appendLogMessage("[EDIT] Hapus layer \"" + (layer.label || layer.id) + "\"");
  try { sharedRuntimeState.activeToolbarEl(); } catch(e){}
  sharedRuntimeState.renderTimeline(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs);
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
      try { fn(); } catch (e) { sharedRuntimeState.appendLogMessage("[EDIT] " + e.message); }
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
  if (sharedRuntimeState.isGroupContainerLayer(a)) add("Buka grup", () => sharedRuntimeState.enterGroupScene(a));
  if (sharedRuntimeState.groupStack.length) add("Kembali ke grup induk", () => sharedRuntimeState.activeOverlayEl());
  if (!sharedRuntimeState.isGroupContainerLayer(a) && !sharedRuntimeState.groupStack.length) add("Masukkan ke grup…", () => {
    const groups = [];
    mcWalkScenes(sharedRuntimeState.activeScene, sc => {
      (sc.layers || []).forEach(l => {
        if (l.tag === "embedScene") groups.push(l);
      });
    });
    if (!groups.length) return sharedRuntimeState.appendLogMessage("[GRUP] belum ada grup untuk dimasukkan");
    const dlg = document.createElement("div");
    dlg.id = "mc-move-group-back";
    dlg.style.cssText = "position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
    dlg.innerHTML = '<div class="mc-dialog" style="max-width:320px;width:100%"><h2>Masukkan ke grup</h2><label class="field">Pilih grup<select id="mc-move-grp"></select></label><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn" type="button" id="mc-move-cancel">Batal</button><button class="btn primary" type="button" id="mc-move-ok">Masukkan</button></div></div>';
    document.body.appendChild(dlg);
    const sel = dlg.querySelector("#mc-move-grp");
    groups.forEach((g, i) => { const o = document.createElement("option"); o.value = g.id || String(i); o.textContent = g.label || g.id || ("Grup " + (i+1)); sel.appendChild(o); });
    dlg.querySelector("#mc-move-cancel").addEventListener("click", () => dlg.remove());
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.remove(); });
    dlg.querySelector("#mc-move-ok").addEventListener("click", () => {
      const gid = sel.value;
      const g = groups.find(x => x.id === gid) || groups[Number(gid)] || groups[0];
      if (!g || !g.scene || !Array.isArray(g.scene.layers)) return dlg.remove();
      const snap = sharedRuntimeState.sceneSnapshot();
      const par = sharedRuntimeState.findParentArray(a);
      if (par) { const idx = par.indexOf(a); if (idx >= 0) par.splice(idx, 1); }
      g.scene.layers.push(a);
      sharedRuntimeState.pushUndo(snap), sharedRuntimeState.isDirty = true;
      dlg.remove();
      sharedRuntimeState.appendLogMessage("[GRUP] " + (a.label || a.id) + " dimasukkan ke grup");
      mcHandle21InContext().then(() => sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(sharedRuntimeState.playheadTimeMs));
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
  if (document.getElementById("mc-feature-style")) return;
  const s = document.createElement("style");
  s.id = "mc-feature-style";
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
(function mcStyles() {
  const s = document.getElementById("mc-feature-style");
  if (!s) return;
  s.textContent += `
#mc-landing { position: fixed; inset: 0; z-index: 100000; background: linear-gradient(160deg,#090a0e,#121524 60%,#0b1418); display: flex; align-items: center; justify-content: center; }
.mc-card { text-align: center; padding: 36px; max-width: 420px; }
.mc-logo { font-size: 2.1rem; font-weight: 700; letter-spacing: .5px; background: linear-gradient(90deg,#1fc8ee,#a793ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.mc-sub { color: var(--muted); margin: 10px 0 26px; font-size: .9rem; }
.mc-btn { display: block; width: 100%; padding: 13px; border: 0; border-radius: 12px; font-weight: 700; font-size: 1rem; cursor: pointer; }
.mc-btn.primary { background: var(--accent); color: var(--accent-ink); }
#mc-dialog-back { position: fixed; inset: 0; z-index: 100001; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; padding: 16px; }
.mc-dialog { width: 100%; max-width: 460px; max-height: 88vh; overflow: auto; background: var(--panel); border: 1px solid var(--line2); border-radius: 16px; padding: 18px; }
.mc-dialog h2 { font-size: 1.05rem; margin-bottom: 14px; }
.mc-field { margin-bottom: 14px; }
.mc-field > label { display: block; font-size: .78rem; color: var(--muted); margin-bottom: 6px; }
.mc-row { display: flex; gap: 6px; align-items: center; }
.mc-row input[type="text"], .mc-row input[type="number"] { flex: 1; min-width: 0; background: var(--card); border: 1px solid var(--line2); border-radius: 9px; color: var(--text); padding: 9px 10px; }
.mc-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.mc-chip { padding: 7px 11px; border-radius: 9px; border: 1px solid var(--line2); background: var(--card); color: var(--text); font-size: .78rem; cursor: pointer; }
.mc-chip.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; font-weight: 700; }
.mc-sw { width: 34px; height: 34px; border-radius: 9px; border: 2px solid var(--line2); cursor: pointer; padding: 0; }
.mc-sw.on { border-color: #fff; outline: 2px solid var(--accent); }
.iconbtn { border: 1px solid var(--line2); background: var(--card); color: var(--text); border-radius: 9px; width: 36px; height: 36px; cursor: pointer; flex: none; }
.iconbtn.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; }
.mc-sizeinfo { font-size: .8rem; color: var(--muted); margin-top: 8px; }
.mc-sizeinfo b { color: var(--text); }
#mc-add-menu { position: fixed; z-index: 9999; background: var(--panel); border: 1px solid var(--line2); border-radius: 14px; box-shadow: 0 12px 34px rgba(0,0,0,.5); padding: 10px; width: 330px; max-height: 72vh; overflow: auto; }
#mc-add-menu h4 { font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: 10px 2px 6px; }
.mc-shapes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.mc-shapes button { padding: 8px 3px; font-size: .68rem; }
.mc-items { display: flex; flex-direction: column; gap: 6px; }
.mc-items button { text-align: left; padding: 9px 10px; }
.mc-recent { margin-top: 22px; text-align: left; max-height: 32vh; overflow: auto; }
.mc-recent h4 { font-size: .72rem; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 0 0 8px; }
.mc-recent button { width: 100%; text-align: left; margin-bottom: 6px; }`;
})();
(function bindTimelineWheelZoom() {
  const wrap = document.getElementById("timeline-wrap");
  if (!wrap || wrap.__zoomWheel) return;
  wrap.__zoomWheel = true;
  wrap.addEventListener("wheel", e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    sharedRuntimeState.pendingParentRef(sharedRuntimeState.timelineZoomLevel * (e.deltaY < 0 ? 1.25 : 0.8), true);
  }, { passive: false });
})();
function mcId() {
  return "om" + Math.random().toString(36).slice(2, 9);
}
function mcMeta() {
  const ctx = typeof sharedRuntimeState.activeParentRef === "function" ? sharedRuntimeState.activeParentRef() : null;
  const sc = ctx && ctx.scene || null;
  return {
    w: Math.round(sc && sc.width || sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.width || 1080),
    h: Math.round(sc && sc.height || sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.height || 1920),
    total: Math.round(sc && sc.totalTime || sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.totalTime || 10000),
    fps: Math.round(sc && sc.fps || sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.fps || 30)
  };
}
function mcCurrentLayers() {
  const ctx = typeof sharedRuntimeState.activeParentRef === "function" ? sharedRuntimeState.activeParentRef() : null;
  if (ctx && ctx.scene && Array.isArray(ctx.scene.layers)) return ctx.scene.layers;
  return sharedRuntimeState.activeScene ? sharedRuntimeState.activeScene.layers : [];
}
function mcCurrentScene() {
  const ctx = typeof sharedRuntimeState.activeParentRef === "function" ? sharedRuntimeState.activeParentRef() : null;
  return ctx && ctx.scene && Array.isArray(ctx.scene.layers) ? ctx.scene : sharedRuntimeState.activeScene;
}
async function mcHandle21InContext() {
  const teSave = sharedRuntimeState.groupStack.slice(), ieSave = new Set(sharedRuntimeState.hiddenLayerIds);
  await sharedRuntimeState.initSceneMediaElements();
  if (teSave.length) {
    sharedRuntimeState.groupStack = teSave, sharedRuntimeState.hiddenLayerIds = ieSave, sharedRuntimeState.activeParamEntry();
  }
}
function mcWalkScenes(sc, cb) {
  if (!sc) return;
  cb(sc);
  (sc.layers || []).forEach(l => {
    l.scene && mcWalkScenes(l.scene, cb);
    (l.children || []).forEach(ch => {
      ch.scene && mcWalkScenes(ch.scene, cb);
    });
  });
}
function mcTransformXml(cx, cy, scale) {
  return '<transform><location value="' + cx + ',' + cy + ',0" /><scale value="' + scale + ',' + scale + '" /><rotation value="0" /><opacity value="1" /></transform>';
}
function mcParseLayer(xml) {
  try {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    if (!doc.documentElement || doc.querySelector("parsererror")) return null;
    return parseLayerElement(doc.documentElement);
  } catch (e) {
    return null;
  }
}
async function mcAddLayer(layer, label) {
  if (!sharedRuntimeState.activeScene) return sharedRuntimeState.appendLogMessage("[EDIT] belum ada proyek");
  if (!layer) return sharedRuntimeState.appendLogMessage("[EDIT] gagal membuat layer");
  const snap = sharedRuntimeState.sceneSnapshot();
  mcCurrentLayers().push(layer), sharedRuntimeState.pushUndo(snap), sharedRuntimeState.isDirty = true;
  sharedRuntimeState.appendLogMessage("[EDIT] Tambah layer \"" + (layer.label || label || layer.id) + "\"" + (sharedRuntimeState.groupStack.length ? " (di dalam grup)" : ""));
  await mcHandle21InContext();
  return layer;
}
function mcAddShape(key) {
  const m = mcMeta(), s = Math.round(Math.min(m.w, m.h) * 0.6), label = MC_SHAPES[key] || key;
  const xml = '<shape id="' + mcId() + '" label="' + label + '" startTime="0" endTime="' + m.total + '" fillType="color" s="' + key + '"><property name="size" type="vec2" value="' + s + ',' + s + '" /><fillColor value="#ff3366ff" />' + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</shape>';
  return mcAddLayer(mcParseLayer(xml), label);
}
function mcAddText() {
  const m = mcMeta();
  const xml = '<text id="' + mcId() + '" label="Teks" startTime="0" endTime="' + m.total + '" size="' + Math.round(Math.min(m.w, m.h) * 0.12) + '" align="center"><content>Teks</content><fillColor value="#ffffffff" />' + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</text>';
  return mcAddLayer(mcParseLayer(xml), "Teks");
}
function mcAddSimple(tag, label, child) {
  const m = mcMeta();
  const xml = '<' + tag + ' id="' + mcId() + '" label="' + label + '" startTime="0" endTime="' + m.total + '">' + (child || '') + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</' + tag + '>';
  return mcAddLayer(mcParseLayer(xml), label);
}
function mcAddCamera() {
  const m = mcMeta();
  const fov = 60;
  const wh = sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.workHeight ? sharedRuntimeState.renderEngine.workHeight : m.h;
  const secondaryRateVal = wh / m.h;
  const Z = +(wh / (2 * Math.tan(fov * Math.PI / 360))).toFixed(2);
  const X = +(m.w / 2 * secondaryRateVal).toFixed(2);
  const Y = +(m.h / 2 * secondaryRateVal).toFixed(2);
  const xml = '<camera id="' + mcId() + '" label="Kamera" type="perspective" startTime="0" endTime="' + m.total + '"><fov value="' + fov + '" /><transform><location value="' + X + ',' + Y + ',' + Z + '" /><scale value="1,1" /><rotation value="0" /></transform><focus-blur enabled="false"><distance value="' + Z + '" /><depth-of-field value="100" /><strength value="0.5" /></focus-blur><fog enabled="false"><color value="#ffffffff" /><near-z value="0" /><far-z value="' + Math.round(Z * 1.5) + '" /></fog></camera>';
  const layer = mcParseLayer(xml);
  if (!layer) return mcAddLayer(layer, "Kamera");
  layer.fillType = "none";
  layer.opaque = false;
  layer.cameraType = "perspective";
  layer.fov = 60;
  layer.cameraZoom = parseFloat(Z) || 500;
  layer.focusBlur = { enabled: false, distance: parseFloat(Z) || 500, depthOfField: 100, strength: 0.5 };
  layer.fog = { enabled: false, color: [1, 1, 1, 1], nearZ: 0, farZ: Math.round((parseFloat(Z) || 500) * 1.5) };
  return mcAddLayer(layer, "Kamera");
}
function mcAddNull() {
  return mcAddSimple("nullobj", "Objek Null");
}
function mcAddGroup() {
  const m = mcMeta();
  const inner = '<scene title="Grup" width="' + m.w + '" height="' + m.h + '" exportWidth="' + m.w + '" exportHeight="' + m.h + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + m.total + '" fps="' + m.fps + '"></scene>';
  return mcAddSimple("embedScene", "Grup", inner);
}
async function mcAddMediaFile(file) {
  if (!sharedRuntimeState.activeScene) return;
  const m = mcMeta(), isVid = /^video\//.test(file.type || '');
  const uri = "mc:user:" + Date.now() + ":" + Math.floor(Math.random() * 1e5);
  const up = await sharedRuntimeState.mcUploadFile(file);
  const srcUrl = up ? up.url : URL.createObjectURL(file);
  if (up) sharedRuntimeState.mcUploads.push({
    uri,
    name: file.name,
    file: up.name,
    url: up.url
  });
  sharedRuntimeState.activeRateVal.set(file.name, {
    name: file.name,
    src: srcUrl
  }), sharedRuntimeState.layerTimeOffsetMs.push(sharedRuntimeState.activeRateVal.get(file.name)), sharedRuntimeState.sampleImageNames.includes(file.name) || sharedRuntimeState.sampleImageNames.push(file.name), sharedRuntimeState.mediaUriMap.set(uri, file.name), sharedRuntimeState.activeScene.media.push({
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
  const xml = '<shape id="' + mcId() + '" label="' + file.name + '" startTime="0" endTime="' + m.total + '" fillType="media" fillImage="' + uri + '" mediaFillMode="' + (isVid ? "fit" : "fill") + '" s=".rect"><property name="size" type="vec2" value="' + s + ',' + s + '" />' + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</shape>';
  const layer = mcParseLayer(xml);
  if (!layer) return sharedRuntimeState.appendLogMessage("[EDIT] gagal membuat layer media");
  try {
    await sharedRuntimeState.activeItemIndex(file.name);
  } catch {}
  await mcAddLayer(layer, file.name);
}
async function mcAddAudioFile(file) {
  if (!sharedRuntimeState.activeScene) return;
  const m = mcMeta(), src = URL.createObjectURL(file);
  const layer = mcParseLayer('<audio id="' + mcId() + '" label="' + file.name + '" startTime="0" endTime="' + m.total + '" src="' + src + '" />');
  if (!layer) return sharedRuntimeState.appendLogMessage("[EDIT] gagal menambah audio");
  const sc = mcCurrentScene();
  if (!Array.isArray(sc.audio)) sc.audio = [];
  const snap = sharedRuntimeState.sceneSnapshot();
  const entry = {
    id: layer.id,
    label: file.name,
    src: src,
    startTime: 0,
    endTime: m.total,
    inTime: 0,
    outTime: 0
  };
  mcCurrentLayers().push(layer), sc.audio.push(entry), sc !== sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.audio.push({ ...entry }), sharedRuntimeState.pushUndo(snap), sharedRuntimeState.isDirty = true;
  sharedRuntimeState.appendLogMessage("[EDIT] Tambah audio \"" + file.name + "\"" + (sharedRuntimeState.groupStack.length ? " (di dalam grup)" : ""));
  await mcHandle21InContext();
  sharedRuntimeState.mcUploadFile(file).then(up => {
    if (!up) return;
    sharedRuntimeState.mcUploads.push({
      kind: "audio",
      layerId: layer.id,
      name: file.name,
      file: up.name,
      url: up.url
    });
    mcWalkScenes(sharedRuntimeState.activeScene, s => {
      (s.layers || []).forEach(l => {
        if (l.id === layer.id) l.src = up.url;
      });
      (s.audio || []).forEach(e => {
        if (e.id === layer.id) e.src = up.url;
      });
    }), sharedRuntimeState.mcScheduleSave();
  }).catch(() => {});
}
async function mcAddElementFile(file) {
  try {
    const text = await file.text();
    const doc = new DOMParser().parseFromString(text, "text/xml");
    if (!doc.documentElement || doc.querySelector("parsererror")) throw new Error("XML tidak valid");
    const sc = parseSceneElement(doc.documentElement);
    const m = mcMeta();
    const wrapper = mcParseLayer('<embedScene id="' + mcId() + '" label="' + (sc.title || file.name) + '" startTime="0" endTime="' + m.total + '">' + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</embedScene>');
    if (!wrapper) throw new Error("gagal memuat elemen");
    wrapper.scene = sc, await mcAddLayer(wrapper, sc.title || file.name);
  } catch (e) {
    sharedRuntimeState.appendLogMessage("[EDIT] Elemen gagal: " + e.message);
  }
}
let mcAddMenu = null;
function mcCloseAddMenu() {
  mcAddMenu && (mcAddMenu.remove(), mcAddMenu = null);
}
function mcPickInput(cls, accept, cb) {
  let inp = document.querySelector("input.mc-" + cls);
  if (!inp) {
    inp = document.createElement("input");
    inp.type = "file", inp.accept = accept, inp.className = "mc-" + cls, inp.style.display = "none";
    document.body.appendChild(inp);
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      inp.value = "";
      if (f) cb(f);
    });
  }
  inp.click();
}
function mcOpenAddMenu(btn) {
  mcCloseAddMenu();
  const menu = document.createElement("div");
  menu.id = "mc-add-menu";
  menu.innerHTML = '<h4>Bentuk</h4><div class="mc-shapes"></div><h4>Lapisan</h4><div class="mc-items"></div>';
  const shapes = menu.querySelector(".mc-shapes");
  Object.keys(MC_SHAPES).forEach(key => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = MC_SHAPES[key];
    b.addEventListener("click", () => {
      mcCloseAddMenu(), mcAddShape(key);
    });
    shapes.appendChild(b);
  });
  const items = menu.querySelector(".mc-items");
  const item = (label, fn) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = label;
    b.addEventListener("click", () => {
      mcCloseAddMenu(), fn();
    });
    items.appendChild(b);
  };
  item("Teks", () => mcAddText());
  item("Media (Gambar / Video)", () => mcPickInput("media", "image/*,video/*", f => mcAddMediaFile(f)));
  item("Audio / Musik", () => mcPickInput("audio", "audio/*", f => mcAddAudioFile(f)));
  item("Kamera", () => mcAddCamera());
  item("Null Object", () => mcAddNull());
  item("Grup Kosong", () => mcAddGroup());
  item("Elemen / Proyek (XML)", () => mcPickInput("elem", ".xml,text/xml", f => mcAddElementFile(f)));
  document.body.appendChild(menu);
  const r = btn.getBoundingClientRect();
  menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 344)) + 'px';
  menu.style.top = Math.max(4, Math.min(r.bottom + 6, innerHeight - 430)) + 'px';
  mcAddMenu = menu;
  setTimeout(() => {
    const once = e => {
      if (e && e.target && menu.contains(e.target)) return;
      mcCloseAddMenu(), window.removeEventListener("pointerdown", once);
    };
    window.addEventListener("pointerdown", once);
  }, 0);
}
window.mcInitAddButton = function mcInitAddButton() {
  const bar = document.querySelector("#pane-layer .tl-toolbar");
  if (!bar || document.getElementById("mc-add")) return;
  const b = document.createElement("button");
  b.id = "mc-add", b.type = "button", b.className = "btn sm", b.textContent = "＋ Tambah";
  b.addEventListener("click", e => {
    e.stopPropagation(), mcOpenAddMenu(b);
  });
  const count = bar.querySelector("#layers-count");
  count && count.parentNode ? count.parentNode.insertBefore(b, count.nextSibling) : bar.insertBefore(b, bar.firstChild);
}

  registerRuntimeExports({ replaceMediaForLayer, cloneLayerSafe, splitLayerAt, duplicateLayer, mcCopyLayers, mcPasteLayers, mcCopyStyle, mcPasteStyle, mcMultiSelectAll, deleteLayer, openLayerCtx, mcId, mcMeta, mcInitMediaInContext: mcHandle21InContext, mcWalkScenes, mcTransformXml, mcParseLayer, mcAddLayer, mcAddCamera, mcAddNull, mcAddGroup, mcAddMediaFile });
}
