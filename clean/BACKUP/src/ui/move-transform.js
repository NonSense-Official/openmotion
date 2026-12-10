import { getInternalState } from '../core/state.js';
import { injectMoveTransformStyles } from './move-transform-styles.js';
import { createGizmoController } from './move-transform-gizmo.js';

export function initMoveTransform() {
  const mcInternal = getInternalState();
  let curTab = "pos";
  let linkAspect = true;

  injectMoveTransformStyles();

  const stageEl = document.getElementById("stage");
  let gizmoCanvas = document.getElementById("mcGizmoCanvas");
  if (!gizmoCanvas && stageEl) {
    gizmoCanvas = document.createElement("canvas");
    gizmoCanvas.id = "mcGizmoCanvas";
    stageEl.appendChild(gizmoCanvas);
  }

  let mtPanel = document.getElementById("mcMtPanel");
  if (!mtPanel) {
    mtPanel = document.createElement("div");
    mtPanel.id = "mcMtPanel";
    mtPanel.innerHTML = `
      <div class="mc-mt-header">
        <div class="mc-mt-title-row">
          <button type="button" class="mc-mt-close" id="mcMtClose" title="Selesai">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </button>
          <span class="mc-mt-title">Move &amp; Transform</span>
          <span class="mc-mt-layer-name" id="mcMtLayerName">-</span>
        </div>
        <div class="mc-mt-readout" id="mcMtReadout"></div>
      </div>
      <div class="mc-mt-body">
        <div class="mc-mt-left-rail" id="mcMtTabs">
          <button type="button" class="mc-mt-tab-btn active" data-tab="pos" title="Posisi / Lokasi (Klik lagi untuk Jangkar / Pivot)">
            <img id="mcMtPosIcon" src="./icons/mc_move.svg" alt="Posisi">
            <span id="mcMtPosLabel">Posisi</span>
          </button>
          <button type="button" class="mc-mt-tab-btn" data-tab="rot" title="Rotasi">
            <img src="./icons/mc_rotate.svg" alt="Rotasi">
            <span>Rotasi</span>
          </button>
          <button type="button" class="mc-mt-tab-btn" data-tab="scale" title="Skala">
            <img src="./icons/mc_scale.svg" alt="Skala">
            <span>Skala</span>
          </button>
          <button type="button" class="mc-mt-tab-btn" data-tab="skew" title="Skew">
            <img src="./icons/mc_skew.svg" alt="Skew">
            <span>Skew</span>
          </button>
        </div>
        <div class="mc-mt-center" id="mcMtCenter"></div>
        <div class="mc-mt-right-rail">
          <button type="button" class="mc-mt-rail-btn" id="mcMtKfBtn" title="Tambah / Hapus Keyframe">
            <img id="mcMtKfIcon" src="./icons/mc_keyframe_add_big.svg" alt="Keyframe">
          </button>
          <button type="button" class="mc-mt-rail-btn" id="mcMtKfPrevBtn" title="Keyframe Sebelumnya">
            <img src="./icons/mc_prev_element.svg" alt="Prev">
          </button>
          <button type="button" class="mc-mt-rail-btn" id="mcMtKfNextBtn" title="Keyframe Berikutnya">
            <img src="./icons/mc_next_element.svg" alt="Next">
          </button>
          <button type="button" class="mc-mt-rail-btn" id="mcMtCurveBtn" title="Kurva Animasi (Easing)">
            <img src="./icons/mc_anim_curve.svg" alt="Kurva">
          </button>
          <button type="button" class="mc-mt-rail-btn" id="mcMtResetBtn" title="Reset Transform">
            <img src="./icons/mc_reset_transform.svg" alt="Reset">
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(mtPanel);
  }

  function getCurLayer() {
    if (mcInternal.mcLayerCur) return mcInternal.mcLayerCur();
    if (typeof window.mcPropsLayerId !== "undefined" && typeof window.mcResolveLayer === "function") {
      return window.mcResolveLayer(window.mcPropsLayerId);
    }
    return null;
  }

  function ensureTransform(l) {
    if (!l) return null;
    l.transform = l.transform || {};
    if (!l.transform.location) l.transform.location = { value: [0, 0, 0], kfs: [] };
    if (!l.transform.scale) l.transform.scale = { value: [1, 1], kfs: [] };
    if (!l.transform.rotation) l.transform.rotation = { value: [0], kfs: [] };
    if (!l.transform.pivot) l.transform.pivot = { value: [0, 0], kfs: [] };
    if (!l.transform.skew) l.transform.skew = { value: [0, 0], kfs: [] };
    return l.transform;
  }

  function getActiveProp() {
    const layer = getCurLayer();
    if (!layer || !layer.transform) return null;
    const tr = layer.transform;
    if (curTab === "rot") return tr.rotation;
    if (curTab === "scale") return tr.scale;
    if (curTab === "pivot") return tr.pivot;
    if (curTab === "skew") return tr.skew;
    return tr.location;
  }

  function getActivePropKey() {
    if (curTab === "rot") return "rot";
    if (curTab === "scale") return "sc";
    if (curTab === "pivot") return "pivot";
    if (curTab === "skew") return "skew";
    return "loc";
  }

  function setPropValue(layer, propName, valArr) {
    const tr = ensureTransform(layer);
    const prop = tr[propName];
    if (!prop) return;
    const tt = (mcInternal.playheadTimeMs || 0) / 1000;
    if (prop.kfs && prop.kfs.length && mcInternal.mcSetKeyable) {
      mcInternal.mcSetKeyable(prop, valArr);
    } else if (prop.kfs && prop.kfs.length) {
      let kf = prop.kfs.find(k => Math.abs(Number(k.t) - tt) < 0.002);
      const arr = Array.isArray(valArr) ? [...valArr] : [valArr];
      if (kf) {
        kf.v = arr;
      } else {
        prop.kfs.push({ t: tt, v: arr, e: null, easing: null });
        prop.kfs.sort((a, b) => Number(a.t) - Number(b.t));
      }
      prop.value = valArr;
    } else {
      prop.value = valArr;
    }
  }

  function commitTransformChange(layer, snap) {
    if (!layer) return;
    layer.userTouched = true;
    if (snap && mcInternal.pushUndo) mcInternal.pushUndo(snap);
    if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs || 0);
    if (mcInternal.mcScheduleSave) mcInternal.mcScheduleSave();
    updateMtReadouts();
    drawGizmo();
  }

  const { getLayerMatrix, transformPoint, drawGizmo, pointInQuad, startGizmoDrag } = createGizmoController({
    mcInternal, stageEl, gizmoCanvas, getCurLayer, getActiveProp, ensureTransform, setPropValue, commitTransformChange, updateMtReadouts, getLinkAspect: () => linkAspect
  });
  function openMoveTransform(layer) {
    let l = layer || getCurLayer();
    if (!l) {
      if (mcInternal.appendLogMessage) mcInternal.appendLogMessage("[EDIT] Pilih layer terlebih dahulu");
      return;
    }
    ensureTransform(l);
    mtPanel.classList.add("on");
    const propsPanel = document.getElementById("mc-props");
    if (propsPanel) propsPanel.classList.remove("on");
    const elemBar = document.getElementById("mc-elembar");
    if (elemBar) elemBar.classList.remove("on");
    const simpleHint = document.getElementById("simpleHint");
    if (simpleHint) simpleHint.remove();

    document.getElementById("mcMtLayerName").textContent = l.label || l.id;
    updateMtCenter();
    updateMtReadouts();
    updateMtKfButton();
    drawGizmo();
  }

  function closeMoveTransform() {
    mtPanel.classList.remove("on");
    const elemBar = document.getElementById("mc-elembar");
    if (elemBar && getCurLayer()) elemBar.classList.add("on");
    drawGizmo();
  }

  function updateMtCenter() {
    const center = document.getElementById("mcMtCenter");
    if (!center) return;
    center.innerHTML = "";

    const layer = getCurLayer();
    if (!layer) return;
    const tr = ensureTransform(layer);

    if (curTab === "pos" || curTab === "pivot") {
      const isPivot = curTab === "pivot";
      const pad = document.createElement("div");
      pad.className = "mc-mt-pad";
      pad.innerHTML = `
        <div class="mc-mt-corner nw"><img src="./icons/mc_transform_guide_topleft.svg" alt=""></div>
        <div class="mc-mt-corner ne"><img src="./icons/mc_transform_guide_topright.svg" alt=""></div>
        <div class="mc-mt-corner sw"><img src="./icons/mc_transform_guide_bottomleft.svg" alt=""></div>
        <div class="mc-mt-corner se"><img src="./icons/mc_transform_guide_bottomright.svg" alt=""></div>
        <div class="mc-mt-axis-h"></div>
        <div class="mc-mt-axis-v"></div>
        <span class="mc-mt-axis-tag-x">X</span>
        <span class="mc-mt-axis-tag-y">Y</span>
        <div class="mc-mt-pad-guide">
          <img src="${isPivot ? "./icons/mc_move_pivot.svg" : "./icons/mc_move.svg"}" width="24" height="24" style="opacity:0.7">
          <span>${isPivot ? "Geser untuk memindahkan titik jangkar (pivot)" : "Geser ke mana saja untuk memindahkan layer"}</span>
        </div>
      `;
      setupPadDrag(pad, (dx, dy) => {
        const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
        if (isPivot) {
          const p = tr.pivot.value || [0, 0];
          setPropValue(layer, "pivot", [Math.round(p[0] + dx), Math.round(p[1] + dy)]);
        } else {
          const l = tr.location.value || [0, 0, 0];
          setPropValue(layer, "location", [Math.round(l[0] + dx), Math.round(l[1] + dy), l[2] || 0]);
        }
        commitTransformChange(layer, snap);
      });
      center.appendChild(pad);
    } else if (curTab === "rot") {
      const wrap = document.createElement("div");
      wrap.className = "mc-mt-wheel-wrap";
      const deg = Number(tr.rotation.value ? tr.rotation.value[0] : 0);
      wrap.innerHTML = `
        <div class="mc-mt-wheel-val" id="mcMtWheelVal">${deg.toFixed(1)}°</div>
        <div class="mc-mt-wheel" id="mcMtWheel">
          <div class="mc-mt-needle" id="mcMtNeedle" style="transform: rotate(${deg}deg)"></div>
          <div class="mc-mt-wheel-center"></div>
          <svg viewBox="0 0 100 100" width="100%" height="100%" style="position:absolute;inset:0;pointer-events:none">
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
            <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1" stroke-dasharray="2 6"/>
            <line x1="50" y1="4" x2="50" y2="10" stroke="#00ffa8" stroke-width="2"/>
            <line x1="96" y1="50" x2="90" y2="50" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
            <line x1="50" y1="96" x2="50" y2="90" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
            <line x1="4" y1="50" x2="10" y2="50" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
          </svg>
        </div>
      `;
      const wheel = wrap.querySelector("#mcMtWheel");
      setupWheelDrag(wheel, angle => {
        const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
        setPropValue(layer, "rotation", [Math.round(angle * 10) / 10]);
        commitTransformChange(layer, snap);
      });
      center.appendChild(wrap);
    } else if (curTab === "scale") {
      const pad = document.createElement("div");
      pad.className = "mc-mt-pad";
      pad.innerHTML = `
        <div class="mc-mt-corner nw"><img src="./icons/mc_transform_guide_topleft.svg" alt=""></div>
        <div class="mc-mt-corner ne"><img src="./icons/mc_transform_guide_topright.svg" alt=""></div>
        <div class="mc-mt-corner sw"><img src="./icons/mc_transform_guide_bottomleft.svg" alt=""></div>
        <div class="mc-mt-corner se"><img src="./icons/mc_transform_guide_bottomright.svg" alt=""></div>
        <div class="mc-mt-axis-h"></div>
        <div class="mc-mt-axis-v"></div>
        <span class="mc-mt-axis-tag-x">X</span>
        <span class="mc-mt-axis-tag-y">Y</span>
        <div class="mc-mt-pad-guide">
          <img src="./icons/mc_scale.svg" width="24" height="24" style="opacity:0.7">
          <span>Geser ke atas/kanan untuk memperbesar, ke bawah/kiri untuk memperkecil</span>
        </div>
      `;
      setupPadDrag(pad, (dx, dy) => {
        const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
        const cur = tr.scale.value || [1, 1];
        const factor = (dx - dy) / 120;
        const nsx = Math.max(0.01, Math.round((cur[0] + factor) * 100) / 100);
        const nsy = Math.max(0.01, Math.round((cur[1] + (linkAspect ? factor : -dy / 120)) * 100) / 100);
        setPropValue(layer, "scale", [nsx, nsy]);
        commitTransformChange(layer, snap);
      });
      center.appendChild(pad);
    } else if (curTab === "skew") {
      const pad = document.createElement("div");
      pad.className = "mc-mt-pad";
      pad.innerHTML = `
        <div class="mc-mt-corner nw"><img src="./icons/mc_transform_guide_topleft.svg" alt=""></div>
        <div class="mc-mt-corner ne"><img src="./icons/mc_transform_guide_topright.svg" alt=""></div>
        <div class="mc-mt-corner sw"><img src="./icons/mc_transform_guide_bottomleft.svg" alt=""></div>
        <div class="mc-mt-corner se"><img src="./icons/mc_transform_guide_bottomright.svg" alt=""></div>
        <div class="mc-mt-axis-h"></div>
        <div class="mc-mt-axis-v"></div>
        <span class="mc-mt-axis-tag-x">X</span>
        <span class="mc-mt-axis-tag-y">Y</span>
        <div class="mc-mt-pad-guide">
          <img src="./icons/mc_skew.svg" width="24" height="24" style="opacity:0.7">
          <span>Geser horizontal untuk Skew X, vertikal untuk Skew Y</span>
        </div>
      `;
      setupPadDrag(pad, (dx, dy) => {
        const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
        const cur = tr.skew.value || [0, 0];
        const nx = Math.round((cur[0] + dx * 0.2) * 10) / 10;
        const ny = Math.round((cur[1] + dy * 0.2) * 10) / 10;
        setPropValue(layer, "skew", [nx, ny]);
        commitTransformChange(layer, snap);
      });
      center.appendChild(pad);
    }
  }

  function setupPadDrag(el, onDelta) {
    let lastX = 0, lastY = 0, isDragging = false;
    el.addEventListener("pointerdown", e => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", e => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      onDelta(dx, dy);
    });
    const end = e => {
      isDragging = false;
      try { el.releasePointerCapture(e.pointerId); } catch {}
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  function setupWheelDrag(el, onAngle) {
    let isDragging = false;
    const compute = e => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
      let deg = rad * (180 / Math.PI) + 90;
      if (deg < 0) deg += 360;
      onAngle(deg);
      const needle = el.querySelector("#mcMtNeedle");
      if (needle) needle.style.transform = `rotate(${deg}deg)`;
      const valEl = document.getElementById("mcMtWheelVal");
      if (valEl) valEl.textContent = `${deg.toFixed(1)}°`;
    };
    el.addEventListener("pointerdown", e => {
      isDragging = true;
      el.setPointerCapture(e.pointerId);
      compute(e);
    });
    el.addEventListener("pointermove", e => {
      if (!isDragging) return;
      compute(e);
    });
    const end = e => {
      isDragging = false;
      try { el.releasePointerCapture(e.pointerId); } catch {}
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  function updateMtReadouts() {
    const r = document.getElementById("mcMtReadout");
    if (!r) return;
    const layer = getCurLayer();
    if (!layer) return;
    const tr = ensureTransform(layer);

    if (curTab === "pos") {
      const loc = tr.location.value || [0, 0, 0];
      r.innerHTML = `
        <label class="mc-mt-pill"><span>X</span><input type="number" id="mcMtInpX" value="${Math.round(loc[0])}">px</label>
        <label class="mc-mt-pill"><span>Y</span><input type="number" id="mcMtInpY" value="${Math.round(loc[1])}">px</label>
        <label class="mc-mt-pill"><span>Z</span><input type="number" id="mcMtInpZ" value="${Math.round(loc[2] || 0)}"></label>
        <button type="button" class="mc-mt-btn-toggle" id="mcMtTogglePivotBtn">Titik Jangkar (Pivot)</button>
      `;
      bindPillInput("mcMtInpX", v => setPropValue(layer, "location", [v, loc[1], loc[2] || 0]));
      bindPillInput("mcMtInpY", v => setPropValue(layer, "location", [loc[0], v, loc[2] || 0]));
      bindPillInput("mcMtInpZ", v => setPropValue(layer, "location", [loc[0], loc[1], v]));
      r.querySelector("#mcMtTogglePivotBtn").addEventListener("click", () => switchTab("pivot"));
    } else if (curTab === "pivot") {
      const p = tr.pivot.value || [0, 0];
      r.innerHTML = `
        <label class="mc-mt-pill"><span>Jangkar X</span><input type="number" id="mcMtInpPX" value="${Math.round(p[0])}">px</label>
        <label class="mc-mt-pill"><span>Jangkar Y</span><input type="number" id="mcMtInpPY" value="${Math.round(p[1])}">px</label>
        <button type="button" class="mc-mt-btn-toggle active" id="mcMtBackPosBtn">Kembali ke Posisi</button>
      `;
      bindPillInput("mcMtInpPX", v => setPropValue(layer, "pivot", [v, p[1]]));
      bindPillInput("mcMtInpPY", v => setPropValue(layer, "pivot", [p[0], v]));
      r.querySelector("#mcMtBackPosBtn").addEventListener("click", () => switchTab("pos"));
    } else if (curTab === "rot") {
      const deg = Number(tr.rotation.value ? tr.rotation.value[0] : 0);
      r.innerHTML = `
        <label class="mc-mt-pill"><span>Sudut</span><input type="number" step="0.5" id="mcMtInpRot" value="${deg}">°</label>
        <button type="button" class="mc-mt-btn-toggle" id="mcMtResetRot">Reset 0°</button>
      `;
      bindPillInput("mcMtInpRot", v => setPropValue(layer, "rotation", [v]));
      r.querySelector("#mcMtResetRot").addEventListener("click", () => {
        setPropValue(layer, "rotation", [0]);
        commitTransformChange(layer, mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null);
        updateMtCenter();
      });
    } else if (curTab === "scale") {
      const sc = tr.scale.value || [1, 1];
      r.innerHTML = `
        <label class="mc-mt-pill"><span>Skala X</span><input type="number" step="0.1" id="mcMtInpSX" value="${sc[0]}"></label>
        <button type="button" class="mc-mt-btn-toggle ${linkAspect ? "active" : ""}" id="mcMtLinkAspect" title="Kunci perbandingan aspek">
          ${linkAspect ? "🔗 Terkunci" : "🔓 Bebas"}
        </button>
        <label class="mc-mt-pill"><span>Skala Y</span><input type="number" step="0.1" id="mcMtInpSY" value="${sc[1]}"></label>
      `;
      bindPillInput("mcMtInpSX", v => {
        const ny = linkAspect ? v : sc[1];
        setPropValue(layer, "scale", [v, ny]);
      });
      bindPillInput("mcMtInpSY", v => {
        const nx = linkAspect ? v : sc[0];
        setPropValue(layer, "scale", [nx, v]);
      });
      r.querySelector("#mcMtLinkAspect").addEventListener("click", () => {
        linkAspect = !linkAspect;
        updateMtReadouts();
      });
    } else if (curTab === "skew") {
      const sk = tr.skew.value || [0, 0];
      r.innerHTML = `
        <label class="mc-mt-pill"><span>Skew X</span><input type="number" step="0.5" id="mcMtInpSKX" value="${sk[0]}">°</label>
        <label class="mc-mt-pill"><span>Skew Y</span><input type="number" step="0.5" id="mcMtInpSKY" value="${sk[1]}">°</label>
        <button type="button" class="mc-mt-btn-toggle" id="mcMtResetSkew">Reset 0°</button>
      `;
      bindPillInput("mcMtInpSKX", v => setPropValue(layer, "skew", [v, sk[1]]));
      bindPillInput("mcMtInpSKY", v => setPropValue(layer, "skew", [sk[0], v]));
      r.querySelector("#mcMtResetSkew").addEventListener("click", () => {
        setPropValue(layer, "skew", [0, 0]);
        commitTransformChange(layer, mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null);
        updateMtCenter();
      });
    }
  }

  function bindPillInput(id, onChange) {
    const inp = document.getElementById(id);
    if (!inp) return;
    inp.addEventListener("change", () => {
      const v = Number(inp.value) || 0;
      const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
      onChange(v);
      commitTransformChange(getCurLayer(), snap);
    });
  }

  function switchTab(tab) {
    if (tab === "pos" && curTab === "pos") curTab = "pivot";
    else if (tab === "pos" && curTab === "pivot") curTab = "pos";
    else curTab = tab;

    document.querySelectorAll("#mcMtTabs .mc-mt-tab-btn").forEach(btn => {
      const t = btn.dataset.tab;
      btn.classList.toggle("active", t === (curTab === "pivot" ? "pos" : curTab));
      btn.classList.toggle("pivot-mode", curTab === "pivot" && t === "pos");
    });
    const posLabel = document.getElementById("mcMtPosLabel");
    if (posLabel) posLabel.textContent = curTab === "pivot" ? "Jangkar" : "Posisi";
    const posIcon = document.getElementById("mcMtPosIcon");
    if (posIcon) posIcon.src = curTab === "pivot" ? "./icons/mc_move_pivot.svg" : "./icons/mc_move.svg";

    updateMtCenter();
    updateMtReadouts();
    updateMtKfButton();
  }

  function updateMtKfButton() {
    const kfBtn = document.getElementById("mcMtKfBtn");
    if (!kfBtn) return;
    const prop = getActiveProp();
    const tt = (mcInternal.playheadTimeMs || 0) / 1000;
    const hasKfAtPlayhead = prop && prop.kfs && prop.kfs.some(k => Math.abs(Number(k.t) - tt) < 0.002);
    kfBtn.classList.toggle("active", !!hasKfAtPlayhead);
    const img = kfBtn.querySelector("img");
    if (img) {
      img.src = hasKfAtPlayhead ? "./icons/mc_keyframe_delete_big.svg" : "./icons/mc_keyframe_add_big.svg";
    }
  }

  function stepToKeyframe(direction) {
    const prop = getActiveProp();
    if (!prop || !prop.kfs || !prop.kfs.length) {
      if (mcInternal.appendLogMessage) mcInternal.appendLogMessage("[KEYFRAME] Tidak ada keyframe pada properti aktif");
      return;
    }
    const curT = (mcInternal.playheadTimeMs || 0) / 1000;
    let targetKf = null;
    if (direction < 0) {
      const prevs = prop.kfs.filter(k => Number(k.t) < curT - 0.005);
      if (!prevs.length) return;
      targetKf = prevs.reduce((p, c) => (Number(c.t) > Number(p.t) ? c : p));
    } else {
      const nexts = prop.kfs.filter(k => Number(k.t) > curT + 0.005);
      if (!nexts.length) return;
      targetKf = nexts.reduce((p, c) => (Number(c.t) < Number(p.t) ? c : p));
    }
    if (!targetKf) return;
    const targetMs = Math.round(Number(targetKf.t) * 1000);
    if (mcInternal.seek) {
      mcInternal.seek(targetMs);
    } else {
      mcInternal.playheadTimeMs = targetMs;
      if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(targetMs);
    }
    updateMtKfButton();
    updateMtReadouts();
    drawGizmo();
  }

  function resetCurrentTransform() {
    const layer = getCurLayer();
    if (!layer || !layer.transform) return;
    const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;

    if (curTab === "pos") {
      setPropValue(layer, "location", [0, 0, 0]);
    } else if (curTab === "pivot") {
      setPropValue(layer, "pivot", [0, 0]);
    } else if (curTab === "rot") {
      setPropValue(layer, "rotation", [0]);
    } else if (curTab === "scale") {
      setPropValue(layer, "scale", [1, 1]);
    } else if (curTab === "skew") {
      setPropValue(layer, "skew", [0, 0]);
    }
    commitTransformChange(layer, snap);
    updateMtCenter();
    updateMtReadouts();
    updateMtKfButton();
    drawGizmo();
    if (mcInternal.appendLogMessage) mcInternal.appendLogMessage("[TRANSFORM] Properti di-reset");
  }

  function upgradeMultiSelectBar() {
    let bar = document.getElementById("mcMultiBar");
    if (!mcInternal.mcMulti || !mcInternal.mcMulti.size) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "mcMultiBar";
      document.body.appendChild(bar);
    }
    const count = mcInternal.mcMulti.size;
    bar.innerHTML = `
      <span id="mcMultiCount">${count} dipilih</span>
      <button type="button" id="mcMGroup" title="Gabung jadi Grup biasa">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>
        <span>Grup</span>
      </button>
      <button type="button" id="mcMMask" title="Grup Mask (layer atas memotong layer bawah)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6" stroke-dasharray="2 2"/></svg>
        <span>Mask</span>
      </button>
      <button type="button" id="mcMExclude" title="Grup Exclude">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="12" height="12"/><rect x="9" y="9" width="12" height="12"/></svg>
        <span>Exclude</span>
      </button>
      <button type="button" class="danger" id="mcMDelete" title="Hapus layer terpilih">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/></svg>
        <span>Hapus</span>
      </button>
      <button type="button" class="ghost-cancel" id="mcMClear" title="Batal">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    `;

    bar.querySelector("#mcMGroup").addEventListener("click", () => executeGroup("group"));
    bar.querySelector("#mcMMask").addEventListener("click", () => executeGroup("mask"));
    bar.querySelector("#mcMExclude").addEventListener("click", () => executeGroup("exclude"));
    bar.querySelector("#mcMDelete").addEventListener("click", () => {
      if (typeof window.mcMultiDelete === "function") window.mcMultiDelete();
    });
    bar.querySelector("#mcMClear").addEventListener("click", () => {
      if (typeof window.mcMultiClear === "function") window.mcMultiClear();
    });
  }

  function executeGroup(type) {
    if (!mcInternal.activeScene || !mcInternal.mcMulti || !mcInternal.mcMulti.size) return;
    const ids = [...I.mcMulti];
    const layers = ids.map(id => typeof window.mcResolveLayer === "function" ? window.mcResolveLayer(id) : null).filter(Boolean);
    if (!layers.length) return;

    const m = mcInternal.mcMeta ? mcInternal.mcMeta() : { w: 720, h: 1280, total: 10000, fps: 30 };
    const parents = new Set(layers.map(l => mcInternal.findParentArray ? mcInternal.findParentArray(l) : null));
    if (parents.size > 1) {
      if (mcInternal.appendLogMessage) mcInternal.appendLogMessage("[GRUP] Pilih layer dari level grup yang sama");
      return;
    }
    const par = parents.values().next().value;
    if (!par) return;

    const xmls = layers.map(l => l.sourceXml || "").filter(Boolean);
    if (!xmls.length) return;

    const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
    const title = type === "mask" ? "Grup Masker" : (type === "exclude" ? "Grup Exclude" : "Grup");
    const maskAttr = type === "mask" ? ' mask="alpha"' : (type === "exclude" ? ' blendMode="exclude"' : "");

    const inner = `<scene title="${title}" width="${m.w}" height="${m.h}" exportWidth="${m.w}" exportHeight="${m.h}" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="${m.total}" fps="${m.fps}">${xmls.join('')}</scene>`;
    const gXml = `<embedScene id="${mcInternal.mcId()}" label="${title}" startTime="0" endTime="${m.total}"${maskAttr}>${inner}${mcInternal.mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1)}</embedScene>`;

    const g = mcInternal.mcParseLayer(gXml);
    if (!g) return;

    layers.forEach(l => {
      const p = mcInternal.findParentArray ? mcInternal.findParentArray(l) : null;
      if (p) p.splice(p.indexOf(l), 1);
    });
    par.push(g);

    if (mcInternal.pushUndo) mcInternal.pushUndo(snap);
    mcInternal.isDirty = true;
    mcInternal.mcMulti.clear();
    if (mcInternal.appendLogMessage) mcInternal.appendLogMessage(`[GRUP] ${xmls.length} layer digabung jadi "${title}"`);
    upgradeMultiSelectBar();

    if (mcInternal.mcInitMediaInContext) {
      mcInternal.mcInitMediaInContext().then(() => {
        upgradeMultiSelectBar();
        drawGizmo();
      });
    }
  }

  document.getElementById("mcMtClose").addEventListener("click", closeMoveTransform);

  document.querySelectorAll("#mcMtTabs .mc-mt-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("mcMtKfBtn").addEventListener("click", () => {
    const layer = getCurLayer();
    if (!layer || !layer.transform) return;
    const propKey = getActivePropKey();
    const prop = getActiveProp();
    const tt = (mcInternal.playheadTimeMs || 0) / 1000;
    const hasKfAtPlayhead = prop && prop.kfs && prop.kfs.some(k => Math.abs(Number(k.t) - tt) < 0.002);
    if (hasKfAtPlayhead) {
      if (mcInternal.mcKfRemoveAt) mcInternal.mcKfRemoveAt(propKey);
    } else {
      if (mcInternal.mcKfInsert) mcInternal.mcKfInsert(propKey);
    }
    updateMtKfButton();
    drawGizmo();
  });

  document.getElementById("mcMtKfPrevBtn").addEventListener("click", () => stepToKeyframe(-1));
  document.getElementById("mcMtKfNextBtn").addEventListener("click", () => stepToKeyframe(1));
  document.getElementById("mcMtResetBtn").addEventListener("click", resetCurrentTransform);

  document.getElementById("mcMtCurveBtn").addEventListener("click", () => {
    if (typeof window.mcOpenCurveEditor === "function") {
      const curL = getCurLayer();
      const pKey = getActivePropKey();
      const pPanel = document.getElementById("mcMtPanel");
      if (pPanel) pPanel.classList.remove("on");
      window.mcOpenCurveEditor({
        prop: pKey,
        layer: curL,
        onBack: () => {
          if (pPanel) pPanel.classList.add("on");
        }
      });
    } else if (mcInternal.mcOpenCurve) {
      mcInternal.mcOpenCurve();
    }
  });

  window.mcOpenMoveTransform = openMoveTransform;
  window.mcCloseMoveTransform = closeMoveTransform;
  window.mcDrawGizmo = drawGizmo;
  window.mcUpgradeMultiSelectBar = upgradeMultiSelectBar;

  const prevOnLayerSelected = window.mcOnLayerSelected;
  window.mcOnLayerSelected = function(l) {
    if (typeof prevOnLayerSelected === "function") prevOnLayerSelected(l);
    if (mtPanel.classList.contains("on")) {
      if (!l) closeMoveTransform();
      else {
        document.getElementById("mcMtLayerName").textContent = l.label || l.id;
        updateMtCenter();
        updateMtReadouts();
        updateMtKfButton();
      }
    }
    drawGizmo();
  };

  window.mcOnRender = function() {
    drawGizmo();
    if (mtPanel.classList.contains("on")) {
      updateMtKfButton();
    }
  };

  setInterval(() => {
    if (mcInternal.mcMulti) upgradeMultiSelectBar();
  }, 300);

  window.addEventListener("resize", drawGizmo);
}
