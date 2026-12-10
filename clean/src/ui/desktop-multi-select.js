import { registerRt } from '../core/runtime-shared.js';
import { parseHexColor, get, on, obj, _r } from '../core/easing.js';
import { max, get2, handle5 } from '../core/geometry.js';
import { Lt, handle6 } from '../effects/webgl-engine.js';
import { getVal, TeRef, getLiveState } from '../core/engine-runtime.js';

export function initDesktopMultiSelect(ctx) {
  const _rtLive = ctx.liveState;
  const { sceneSnapshot, pushUndo, findParentArray } = ctx.undoBridge;

// ===== P0: Multi-select (tahan ikon EYE) → toolbar Grup / Hapus =====
var omMulti = new Set(),
  omMultiTimer = null,
  omMultiTrack = null;
var omMultiSuppress = 0;
// dbg => ({ ids: [...omMulti], suppress: omMultiSuppress - Date.now(), fireAt: window.__fireAt || -1, clickAt: window.__clickAt || -1, supVal: window.__supVal || -1, log: (//log||[]).slice(-30) });
function omMultiRefreshStyles() {
  const st = document.getElementById("om-am-style") || document.getElementById("om-feature-style");
  if (!st) return;
  if (st.textContent.indexOf("#omMultiBar") < 0) st.textContent += `
#omMultiBar{position:fixed;top:52px;left:50%;transform:translateX(-50%);z-index:902;display:flex;gap:8px;background:var(--panel);border:1px solid var(--line2);border-radius:12px;padding:8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
#omMultiBar button{background:var(--card);border:1px solid var(--line2);color:var(--text);border-radius:8px;padding:7px 12px;font-size:13px;cursor:pointer}
#omMultiBar button:hover{background:var(--card2)}
#omMultiBar .primary{background:var(--accent)!important;color:#03231A!important;border-color:transparent!important}
.tl-label.om-multi{outline:2px solid var(--accent);border-radius:6px;background:rgba(0,255,169,.08)}
.tl-eye.om-multi{color:var(--accent)}
.tl-block.om-multi{outline:1px solid var(--accent);box-shadow:0 0 0 1px var(--accent)}
`;
}
function omMultiTc(id) {
  const rows = [...document.querySelectorAll(".tl-label")].concat([...document.querySelectorAll(".tl-block")]);
  rows.forEach(r => {
    if (r.dataset && r.dataset.key === id) r.classList.toggle("om-multi", omMulti.has(id));
  });
  const eyes = [...document.querySelectorAll(".tl-eye")].forEach(ey => {
    const lb = ey.closest(".tl-label");
    if (lb && lb.dataset && lb.dataset.key === id) ey.classList.toggle("om-multi", omMulti.has(id));
  });
}
function omMultiRefresh() {
  omMultiRefreshStyles();
  let bar = document.getElementById("omMultiBar");
  const isMobileUi = !!document.getElementById("am-mobile-root");
  if (omMulti.size && !isMobileUi) {
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "omMultiBar";
      bar.innerHTML = '<button type="button" class="primary" id="omMGroup">Grup</button><button type="button" id="omMDelete">Hapus</button><button type="button" id="omMClear">Batal</button>';
      document.body.appendChild(bar);
      bar.querySelector("#omMGroup").addEventListener("click", omMultiGroup);
      bar.querySelector("#omMDelete").addEventListener("click", omMultiDelete);
      bar.querySelector("#omMClear").addEventListener("click", () => omMultiClear());
    }
  } else if (bar) {
    bar.remove();
    bar = null;
  }
  document.body.classList.toggle("om-in-multiselect", omMulti.size > 0);
  document.querySelectorAll(".tl-label, .tl-block, .tl-eye").forEach(el => {
    const id = el.closest && el.closest(".tl-label") ? (el.closest(".tl-label").dataset && el.closest(".tl-label").dataset.key) : (el.dataset && el.dataset.key);
    if (el.classList.contains("tl-label") || el.classList.contains("tl-block")) el.classList.toggle("om-multi", !!(id && omMulti.has(id)));
    else if (el.classList.contains("tl-eye") && id) el.classList.toggle("om-multi", omMulti.has(id));
  });
  if (typeof window.omOnMultiSelectChanged === "function") window.omOnMultiSelectChanged([...omMulti]);
}
function omMultiToggle(id) {
  if (!id) return;
  omMulti.has(id) ? omMulti.delete(id) : omMulti.add(id);
  omMultiRefresh();
}
function omMultiClear() {
  omMulti.clear(), omMultiRefresh();
}
function omMultiIds() {
  return [...omMulti];
}
function omMultiGroup(mode) {
  if (!getVal()) return omMultiClear();
  const ids = omMultiIds();
  const layers = ids.map(id => _rtLive.omResolveLayer(id)).filter(Boolean);
  if (!layers.length) return omMultiClear();
  const m = _rtLive.omMeta();
  const parents = new Set(layers.map(l => findParentArray(l)));
  if (parents.size > 1) {
    _rtLive.handle9("[GRUP] pilih layer dari tempat yang sama dulu");
    return;
  }
  const par = parents.values().next().value;
  if (!par) return omMultiClear();
  const snap = sceneSnapshot();
  const minStart = Math.min(...layers.map(l => l.startTime || 0));
  const maxEnd = Math.max(...layers.map(l => l.endTime != null ? l.endTime : m.total));

  let g = null;
  const xmls = layers.map(l => l.sourceXml || "").filter(Boolean);
  if (xmls.length === layers.length) {
    const inner = '<scene title="Grup" width="' + m.w + '" height="' + m.h + '" exportWidth="' + m.w + '" exportHeight="' + m.h + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + (maxEnd - minStart) + '" fps="' + m.fps + '">' + xmls.join('') + '</scene>';
    const gXml = '<embedScene id="' + _rtLive.omId() + '" label="Grup" startTime="' + minStart + '" endTime="' + maxEnd + '">' + inner + _rtLive.omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</embedScene>';
    g = _rtLive.omParseLayer(gXml);
  }
  if (!g) {
    const groupId = "group_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    g = {
      id: groupId,
      tag: "group",
      label: "Grup",
      startTime: minStart,
      endTime: maxEnd,
      inTime: 0,
      outTime: maxEnd - minStart,
      transform: {
        location: { value: [m.w / 2, m.h / 2, 0], kfs: [] },
        scale: { value: [1, 1], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      scene: {
        title: "Grup",
        width: m.w,
        height: m.h,
        totalTime: maxEnd - minStart,
        fps: m.fps,
        layers: layers.map(l => {
          const cl = _rtLive.cloneLayerSafe(l);
          cl.startTime = Math.max(0, (cl.startTime || 0) - minStart);
          if (cl.endTime != null) cl.endTime = Math.max(0, cl.endTime - minStart);
          return cl;
        })
      },
      effects: []
    };
  }
  if (mode === "mask") {
    g.mask = true;
    g.label = "Masking Grup";
    if (g.scene && g.scene.layers && g.scene.layers.length > 0) {
      g.scene.layers[0].mask = true;
      g.scene.layers[0].maskType = "alpha";
    }
  } else if (mode === "exclude") {
    g.blendMode = "exclude";
    g.label = "Exclude Grup";
  }
  const firstIndex = par.indexOf(layers[0]);
  layers.forEach(l => {
    const p = findParentArray(l);
    if (p) {
      const idx = p.indexOf(l);
      if (idx >= 0) p.splice(idx, 1);
    }
  });
  if (firstIndex >= 0) par.splice(firstIndex, 0, g);
  else par.push(g);

  pushUndo(snap), _rtLive.V = true, omMulti.clear();
  _rtLive.handle9("[GRUP] " + layers.length + " layer digabung jadi \"" + g.label + "\"");
  omMultiRefresh();
  _rtLive.bind4(), _rtLive.val2 && _rtLive.val2.renderAt(_rtLive.H);
  _rtLive.apply13(g);
}
function omMultiAlignScreen(type) {
  if (!getVal()) return;
  const ids = omMulti.size ? omMultiIds() : [];
  const layers = ids.length ? ids.map(_rtLive.omResolveLayer).filter(Boolean) : [_rtLive.omLayerCur()].filter(Boolean);
  if (!layers.length) return _rtLive.handle9("[ALIGN] Pilih layer terlebih dahulu");

  const m = _rtLive.omMeta();
  const snap = sceneSnapshot();

  function getBounds(layer) {
    let w = 100, h = 100;
    try {
      if (_rtLive.val2 && typeof _rtLive.val2.se === "function") {
        const se2 = _rtLive.val2.se(layer, layer.N || getVal());
        const fe2 = typeof _rtLive.val2.fe === "function" ? _rtLive.val2.fe(layer, se2) : se2;
        if (fe2 && fe2[0] > 0 && fe2[1] > 0) {
          w = fe2[0];
          h = fe2[1];
        }
      }
    } catch {}
    if ((!w || !h || (w === 100 && h === 100)) && layer.size) {
      if (Array.isArray(layer.size.value)) {
        w = layer.size.value[0] || w;
        h = layer.size.value[1] || h;
      } else if (Array.isArray(layer.size)) {
        w = layer.size[0] || w;
        h = layer.size[1] || h;
      }
    }
    let cx = m.w / 2, cy = m.h / 2;
    if (layer.transform && layer.transform.location) {
      const loc = layer.transform.location;
      if (Array.isArray(loc.value)) {
        cx = loc.value[0];
        cy = loc.value[1];
      } else if (Array.isArray(loc)) {
        cx = loc[0];
        cy = loc[1];
      }
    }
    return {
      layer,
      w,
      h,
      cx,
      cy,
      left: cx - w / 2,
      right: cx + w / 2,
      top: cy - h / 2,
      bottom: cy + h / 2
    };
  }

  function translateLayer(layer, dx, dy) {
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return;
    layer.transform = layer.transform || {};
    if (!layer.transform.location) {
      layer.transform.location = { value: [Math.round(m.w / 2 + dx), Math.round(m.h / 2 + dy), 0], kfs: [] };
      return;
    }
    const loc = layer.transform.location;
    if (Array.isArray(loc.value)) {
      loc.value[0] = Math.round(loc.value[0] + dx);
      loc.value[1] = Math.round(loc.value[1] + dy);
      if (Array.isArray(loc.kfs)) {
        loc.kfs.forEach(kf => {
          if (Array.isArray(kf.value)) {
            kf.value[0] = Math.round(kf.value[0] + dx);
            kf.value[1] = Math.round(kf.value[1] + dy);
          }
        });
      }
    } else if (Array.isArray(loc)) {
      loc[0] = Math.round(loc[0] + dx);
      loc[1] = Math.round(loc[1] + dy);
    }
  }

  const items = layers.map(getBounds);

  if (type === "left") {
    if (layers.length === 1) {
      translateLayer(layers[0], -items[0].left, 0);
    } else {
      const minLeft = Math.min(...items.map(it => it.left));
      items.forEach(it => translateLayer(it.layer, minLeft - it.left, 0));
    }
    _rtLive.handle9("[ALIGN] Rata Kiri Layar");
  } else if (type === "center-h") {
    if (layers.length === 1) {
      translateLayer(layers[0], (m.w / 2) - items[0].cx, 0);
    } else {
      const minLeft = Math.min(...items.map(it => it.left));
      const maxRight = Math.max(...items.map(it => it.right));
      const targetCx = (minLeft + maxRight) / 2;
      items.forEach(it => translateLayer(it.layer, targetCx - it.cx, 0));
    }
    _rtLive.handle9("[ALIGN] Tengah Horizontal Layar");
  } else if (type === "right") {
    if (layers.length === 1) {
      translateLayer(layers[0], m.w - items[0].right, 0);
    } else {
      const maxRight = Math.max(...items.map(it => it.right));
      items.forEach(it => translateLayer(it.layer, maxRight - it.right, 0));
    }
    _rtLive.handle9("[ALIGN] Rata Kanan Layar");
  } else if (type === "top") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, -items[0].top);
    } else {
      const minTop = Math.min(...items.map(it => it.top));
      items.forEach(it => translateLayer(it.layer, 0, minTop - it.top));
    }
    _rtLive.handle9("[ALIGN] Rata Atas Layar");
  } else if (type === "center-v") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, (m.h / 2) - items[0].cy);
    } else {
      const minTop = Math.min(...items.map(it => it.top));
      const maxBottom = Math.max(...items.map(it => it.bottom));
      const targetCy = (minTop + maxBottom) / 2;
      items.forEach(it => translateLayer(it.layer, 0, targetCy - it.cy));
    }
    _rtLive.handle9("[ALIGN] Tengah Vertikal Layar");
  } else if (type === "bottom") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, m.h - items[0].bottom);
    } else {
      const maxBottom = Math.max(...items.map(it => it.bottom));
      items.forEach(it => translateLayer(it.layer, 0, maxBottom - it.bottom));
    }
    _rtLive.handle9("[ALIGN] Rata Bawah Layar");
  } else if (type === "distribute-h") {
    if (layers.length <= 2) {
      if (layers.length === 1) translateLayer(layers[0], (m.w / 2) - items[0].cx, 0);
    } else {
      const sorted = [...items].sort((a, b) => a.cx - b.cx);
      const firstCx = sorted[0].cx;
      const lastCx = sorted[sorted.length - 1].cx;
      const step = (lastCx - firstCx) / (sorted.length - 1);
      sorted.forEach((it, idx) => {
        if (idx > 0 && idx < sorted.length - 1) {
          const target = firstCx + idx * step;
          translateLayer(it.layer, target - it.cx, 0);
        }
      });
    }
    _rtLive.handle9("[ALIGN] Distribusi Horizontal Layar");
  } else if (type === "distribute-v") {
    if (layers.length <= 2) {
      if (layers.length === 1) translateLayer(layers[0], 0, (m.h / 2) - items[0].cy);
    } else {
      const sorted = [...items].sort((a, b) => a.cy - b.cy);
      const firstCy = sorted[0].cy;
      const lastCy = sorted[sorted.length - 1].cy;
      const step = (lastCy - firstCy) / (sorted.length - 1);
      sorted.forEach((it, idx) => {
        if (idx > 0 && idx < sorted.length - 1) {
          const target = firstCy + idx * step;
          translateLayer(it.layer, 0, target - it.cy);
        }
      });
    }
    _rtLive.handle9("[ALIGN] Distribusi Vertikal Layar");
  }

  pushUndo(snap);
  _rtLive.V = true;
  _rtLive.val2 && _rtLive.val2.renderAt(_rtLive.H);
  _rtLive.omScheduleSave();
}
function omMultiAlignTimeline(mode) {
  if (!getVal()) return;
  const ids = omMulti.size ? omMultiIds() : [];
  const layers = ids.length ? ids.map(_rtLive.omResolveLayer).filter(Boolean) : [_rtLive.omLayerCur()].filter(Boolean);
  if (!layers.length) return _rtLive.handle9("[ALIGN] Pilih layer terlebih dahulu");
  const m = _rtLive.omMeta();
  const total = m.total || (getVal() ? getVal().totalTime : 3000);
  const snap = sceneSnapshot();

  if (mode === "left") {
    const minStart = Math.min(...layers.map(l => l.startTime || 0));
    layers.forEach(l => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      l.startTime = minStart;
      l.endTime = minStart + dur;
    });
    _rtLive.handle9("[TIMELINE] Rata Kiri Timeline (" + minStart + " ms)");
  } else if (mode === "right") {
    const maxEnd = Math.max(...layers.map(l => l.endTime != null ? l.endTime : total));
    layers.forEach(l => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      l.endTime = maxEnd;
      l.startTime = Math.max(0, maxEnd - dur);
    });
    _rtLive.handle9("[TIMELINE] Rata Kanan Timeline (" + maxEnd + " ms)");
  } else if (mode === "distribute") {
    if (layers.length <= 2) {
      _rtLive.handle9("[TIMELINE] Distribusi memerlukan minimal 3 layer");
      return;
    }
    const sorted = [...layers].sort((a, b) => (a.startTime || 0) - (b.startTime || 0));
    const firstStart = sorted[0].startTime || 0;
    const lastStart = sorted[sorted.length - 1].startTime || 0;
    const step = (lastStart - firstStart) / (sorted.length - 1);
    sorted.forEach((l, idx) => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      const newStart = Math.round(firstStart + idx * step);
      l.startTime = newStart;
      l.endTime = newStart + dur;
    });
    _rtLive.handle9("[TIMELINE] Distribusi Timeline Selesai");
  }

  pushUndo(snap);
  _rtLive.V = true;
  _rtLive.bind4();
  _rtLive.val2 && _rtLive.val2.renderAt(_rtLive.H);
  _rtLive.omScheduleSave();
}
function omUngroup(groupLayer) {
  const g = groupLayer || _rtLive.omLayerCur();
  if (!g || !_rtLive.get13(g)) return _rtLive.handle9("[GRUP] Pilih layer grup terlebih dahulu");
  const par = findParentArray(g);
  if (!par) return;
  const snap = sceneSnapshot();
  const children = (g.scene && g.scene.layers) || [];
  const gStart = g.startTime || 0;
  const idx = par.indexOf(g);
  if (idx < 0) return;
  par.splice(idx, 1);
  children.forEach((c, i) => {
    const cl = _rtLive.cloneLayerSafe(c);
    cl.startTime = (cl.startTime || 0) + gStart;
    if (cl.endTime != null) cl.endTime += gStart;
    par.splice(idx + i, 0, cl);
  });
  pushUndo(snap), _rtLive.V = true;
  _rtLive.handle9("[GRUP] Grup dibubarkan menjadi " + children.length + " layer");
  _rtLive.bind4(), _rtLive.val2 && _rtLive.val2.renderAt(_rtLive.H);
  _rtLive.apply13(null);
}
function omEnterGroup(groupLayer) {
  const g = groupLayer || _rtLive.omLayerCur();
  if (!g || !_rtLive.get13(g)) return;
  _rtLive.compute13(g);
  if (typeof window.omOnGroupStateChanged === "function") window.omOnGroupStateChanged(TeRef.value.length, _rtLive.join());
}
function omExitGroup() {
  if (!TeRef.value.length) return;
  _rtLive.render13();
  if (typeof window.omOnGroupStateChanged === "function") window.omOnGroupStateChanged(TeRef.value.length, _rtLive.join());
}
function omMultiDelete() {
  if (!getVal()) return omMultiClear();
  const ids = omMultiIds();
  const layers = ids.map(id => _rtLive.omResolveLayer(id)).filter(Boolean);
  if (!layers.length) return omMultiClear();
  const snap = sceneSnapshot();
  layers.forEach(l => {
    const p = findParentArray(l);
    if (p) p.splice(p.indexOf(l), 1);
  });
  pushUndo(snap), _rtLive.V = true, omMulti.clear();
  _rtLive.handle9("[EDIT] " + layers.length + " layer dihapus");
  omMultiRefresh();
  _rtLive.val2 && _rtLive.val2.renderAt(_rtLive.H);
  _rtLive.bind4();
}
function omBindMulti() {
  if (omMultiBound) return;
  omMultiBound = true;
  omMultiRefreshStyles();
  document.addEventListener("pointerdown", e => {
    const label = e.target && e.target.closest && (e.target.closest(".tl-label") || e.target.closest(".tl-block"));
    if (!label || !label.dataset || !label.dataset.key) return;
    const id = label.dataset.key;
    const rec = omMultiTrack = { id, x: e.clientX, y: e.clientY, moved: false };
    clearTimeout(omMultiTimer);
    omMultiTimer = setTimeout(() => {
      const cur = omMultiTrack;
      if (cur && cur.id === id && !cur.moved) {
        omMultiSuppress = Date.now() + 1600;
        omMultiToggle(id);
      }
    }, 420);
  }, true);
  document.addEventListener("pointermove", e => {
    if (omMultiTrack && Math.abs(e.clientX - omMultiTrack.x) + Math.abs(e.clientY - omMultiTrack.y) > 6) omMultiTrack.moved = true;
  }, true);
  const cancelTrack = e => {
    if (omMultiTrack) clearTimeout(omMultiTimer), omMultiTrack = null;
  };
  document.addEventListener("pointerup", cancelTrack, true);
  document.addEventListener("pointercancel", cancelTrack, true);
  document.addEventListener("click", e => {
    if (Date.now() < omMultiSuppress) {
      const eye = e.target && e.target.closest && (e.target.closest(".tl-eye") || e.target.closest(".tl-thumb"));
      if (eye) {
        e.preventDefault(), e.stopPropagation(), e.stopImmediatePropagation();
      }
    }
    if (omMulti.size) {
      if (e.target.closest("#omMultiBar") || e.target.closest("#am-navbar-select") || e.target.closest("#am-select-bottom-bar")) {
        return;
      }
      const targetLabel = e.target.closest && (e.target.closest(".tl-label") || e.target.closest(".tl-block"));
      if (targetLabel && targetLabel.dataset && targetLabel.dataset.key) {
        e.preventDefault(), e.stopPropagation(), e.stopImmediatePropagation();
        omMultiToggle(targetLabel.dataset.key);
        return;
      }
      const insideTimeline = e.target.closest && (e.target.closest("#am-bottom-container") || e.target.closest("#pane-layer") || e.target.closest(".tl-timeline"));
      if (!insideTimeline) {
        omMultiClear();
      }
    }
  }, true);
  // Delete / Backspace hapus seleksi banyak
  document.addEventListener("keydown", e => {
    if (!omMulti.size) return;
    const tgt = e.target, tn = tgt && tgt.tagName;
    if (["INPUT", "SELECT", "TEXTAREA"].includes(tn) || tgt && tgt.isContentEditable) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault(), omMultiDelete();
    } else if (e.key === "Escape") omMultiClear();
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") omMultiClear(); }, true);
}
var omMultiBound = false;


omBindMulti();





setInterval(()=>{ if(document.querySelector("#pane-layer .tl-toolbar") && !document.getElementById("om-add") && typeof window.omInitAddButton==="function"){ try{window.omInitAddButton()}catch(e){} } },1200);

  registerRt({ omMulti, omMultiRefresh, omMultiIds, omMultiToggle, omMultiClear, omMultiGroup, omMultiAlignScreen, omMultiAlignTimeline, omUngroup, omEnterGroup, omExitGroup, omMultiDelete });
}
