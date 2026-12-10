import { getInternalState } from '../core/state.js';
import { injectMoveTransformStyles } from './move-transform-styles.js';
import { createGizmoController } from './move-transform-gizmo.js';

export function initMoveTransform() {
  const I = getInternalState();
  let curTab = "pos";
  let linkAspect = true;

  injectMoveTransformStyles();

  const stageEl = document.getElementById("stage");
  let gizmoCanvas = document.getElementById("omGizmoCanvas");
  if (!gizmoCanvas && stageEl) {
    gizmoCanvas = document.createElement("canvas");
    gizmoCanvas.id = "omGizmoCanvas";
    stageEl.appendChild(gizmoCanvas);
  }

  let mtPanel = document.getElementById("omMtPanel");
  if (!mtPanel) {
    mtPanel = document.createElement("div");
    mtPanel.id = "omMtPanel";
    mtPanel.innerHTML = `
      <div class="om-mt-header">
        <div class="om-mt-title-row">
          <button type="button" class="om-mt-close" id="omMtClose" title="Selesai">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </button>
          <span class="om-mt-title">Move &amp; Transform</span>
          <span class="om-mt-layer-name" id="omMtLayerName">-</span>
        </div>
        <div class="om-mt-readout" id="omMtReadout"></div>
      </div>
      <div class="om-mt-body">
        <div class="om-mt-left-rail" id="omMtTabs">
          <button type="button" class="om-mt-tab-btn active" data-tab="pos" title="Posisi / Lokasi (Klik lagi untuk Jangkar / Pivot)">
            <img id="omMtPosIcon" src="./icons/ac_ic_move.svg" alt="Posisi">
            <span id="omMtPosLabel">Posisi</span>
          </button>
          <button type="button" class="om-mt-tab-btn" data-tab="rot" title="Rotasi">
            <img src="./icons/ac_ic_rotate.svg" alt="Rotasi">
            <span>Rotasi</span>
          </button>
          <button type="button" class="om-mt-tab-btn" data-tab="scale" title="Skala">
            <img src="./icons/ac_ic_scale.svg" alt="Skala">
            <span>Skala</span>
          </button>
          <button type="button" class="om-mt-tab-btn" data-tab="skew" title="Skew">
            <img src="./icons/ac_ic_skew.svg" alt="Skew">
            <span>Skew</span>
          </button>
        </div>
        <div class="om-mt-center" id="omMtCenter"></div>
        <div class="om-mt-right-rail">
          <button type="button" class="om-mt-rail-btn" id="omMtKfBtn" title="Tambah / Hapus Keyframe">
            <img id="omMtKfIcon" src="./icons/ic_keyframe_add_big.svg" alt="Keyframe">
          </button>
          <button type="button" class="om-mt-rail-btn" id="omMtKfPrevBtn" title="Keyframe Sebelumnya">
            <img src="./icons/ic_prev_element.svg" alt="Prev">
          </button>
          <button type="button" class="om-mt-rail-btn" id="omMtKfNextBtn" title="Keyframe Berikutnya">
            <img src="./icons/ic_next_element.svg" alt="Next">
          </button>
          <button type="button" class="om-mt-rail-btn" id="omMtCurveBtn" title="Kurva Animasi (Easing)">
            <img src="./icons/ac_ic_anim_curve.svg" alt="Kurva">
          </button>
          <button type="button" class="om-mt-rail-btn" id="omMtResetBtn" title="Reset Transform">
            <img src="./icons/ic_reset_transform.svg" alt="Reset">
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(mtPanel);
  }

  function getCurLayer() {
    if (I.omLayerCur) return I.omLayerCur();
    if (typeof window.omPropsLayerId !== "undefined" && typeof window.omResolveLayer === "function") {
      return window.omResolveLayer(window.omPropsLayerId);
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
    const tt = (I.H || 0) / 1000;
    if (prop.kfs && prop.kfs.length && I.omSetKeyable) {
      I.omSetKeyable(prop, valArr);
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
    if (snap && I.pushUndo) I.pushUndo(snap);
    if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H || 0);
    if (I.omScheduleSave) I.omScheduleSave();
    updateMtReadouts();
    drawGizmo();
  }

  const { getLayerMatrix, transformPoint, drawGizmo, pointInQuad, startGizmoDrag } = createGizmoController({
    I, stageEl, gizmoCanvas, getCurLayer, getActiveProp, ensureTransform, setPropValue, commitTransformChange, updateMtReadouts, getLinkAspect: () => linkAspect
  });
  function openMoveTransform(layer) {
    let l = layer || getCurLayer();
    if (!l) {
      if (I.handle9) I.handle9("[EDIT] Pilih layer terlebih dahulu");
      return;
    }
    ensureTransform(l);
    mtPanel.classList.add("on");
    const propsPanel = document.getElementById("om-props");
    if (propsPanel) propsPanel.classList.remove("on");
    const elemBar = document.getElementById("om-elembar");
    if (elemBar) elemBar.classList.remove("on");
    const simpleHint = document.getElementById("simpleHint");
    if (simpleHint) simpleHint.remove();

    document.getElementById("omMtLayerName").textContent = l.label || l.id;
    updateMtCenter();
    updateMtReadouts();
    updateMtKfButton();
    drawGizmo();
  }

  function closeMoveTransform() {
    mtPanel.classList.remove("on");
    const elemBar = document.getElementById("om-elembar");
    if (elemBar && getCurLayer()) elemBar.classList.add("on");
    drawGizmo();
  }

  function updateMtCenter() {
    const center = document.getElementById("omMtCenter");
    if (!center) return;
    center.innerHTML = "";

    const layer = getCurLayer();
    if (!layer) return;
    const tr = ensureTransform(layer);

    if (curTab === "pos" || curTab === "pivot") {
      const isPivot = curTab === "pivot";
      const pad = document.createElement("div");
      pad.className = "om-mt-pad";
      pad.innerHTML = `
        <div class="om-mt-corner nw"><img src="./icons/ic_transform_guide_topleft.svg" alt=""></div>
        <div class="om-mt-corner ne"><img src="./icons/ic_transform_guide_topright.svg" alt=""></div>
        <div class="om-mt-corner sw"><img src="./icons/ic_transform_guide_bottomleft.svg" alt=""></div>
        <div class="om-mt-corner se"><img src="./icons/ic_transform_guide_bottomright.svg" alt=""></div>
        <div class="om-mt-axis-h"></div>
        <div class="om-mt-axis-v"></div>
        <span class="om-mt-axis-tag-x">X</span>
        <span class="om-mt-axis-tag-y">Y</span>
        <div class="om-mt-pad-guide">
          <img src="${isPivot ? "./icons/ac_ic_move_pivot.svg" : "./icons/ac_ic_move.svg"}" width="24" height="24" style="opacity:0.7">
          <span>${isPivot ? "Geser untuk memindahkan titik jangkar (pivot)" : "Geser ke mana saja untuk memindahkan layer"}</span>
        </div>
      `;
      setupPadDrag(pad, (dx, dy) => {
        const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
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
      wrap.className = "om-mt-wheel-wrap";
      const deg = Number(tr.rotation.value ? tr.rotation.value[0] : 0);
      wrap.innerHTML = `
        <div class="om-mt-wheel-val" id="omMtWheelVal">${deg.toFixed(1)}°</div>
        <div class="om-mt-wheel" id="omMtWheel">
          <div class="om-mt-needle" id="omMtNeedle" style="transform: rotate(${deg}deg)"></div>
          <div class="om-mt-wheel-center"></div>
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
      const wheel = wrap.querySelector("#omMtWheel");
      setupWheelDrag(wheel, angle => {
        const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
        setPropValue(layer, "rotation", [Math.round(angle * 10) / 10]);
        commitTransformChange(layer, snap);
      });
      center.appendChild(wrap);
    } else if (curTab === "scale") {
      const pad = document.createElement("div");
      pad.className = "om-mt-pad";
      pad.innerHTML = `
        <div class="om-mt-corner nw"><img src="./icons/ic_transform_guide_topleft.svg" alt=""></div>
        <div class="om-mt-corner ne"><img src="./icons/ic_transform_guide_topright.svg" alt=""></div>
        <div class="om-mt-corner sw"><img src="./icons/ic_transform_guide_bottomleft.svg" alt=""></div>
        <div class="om-mt-corner se"><img src="./icons/ic_transform_guide_bottomright.svg" alt=""></div>
        <div class="om-mt-axis-h"></div>
        <div class="om-mt-axis-v"></div>
        <span class="om-mt-axis-tag-x">X</span>
        <span class="om-mt-axis-tag-y">Y</span>
        <div class="om-mt-pad-guide">
          <img src="./icons/ac_ic_scale.svg" width="24" height="24" style="opacity:0.7">
          <span>Geser ke atas/kanan untuk memperbesar, ke bawah/kiri untuk memperkecil</span>
        </div>
      `;
      setupPadDrag(pad, (dx, dy) => {
        const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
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
      pad.className = "om-mt-pad";
      pad.innerHTML = `
        <div class="om-mt-corner nw"><img src="./icons/ic_transform_guide_topleft.svg" alt=""></div>
        <div class="om-mt-corner ne"><img src="./icons/ic_transform_guide_topright.svg" alt=""></div>
        <div class="om-mt-corner sw"><img src="./icons/ic_transform_guide_bottomleft.svg" alt=""></div>
        <div class="om-mt-corner se"><img src="./icons/ic_transform_guide_bottomright.svg" alt=""></div>
        <div class="om-mt-axis-h"></div>
        <div class="om-mt-axis-v"></div>
        <span class="om-mt-axis-tag-x">X</span>
        <span class="om-mt-axis-tag-y">Y</span>
        <div class="om-mt-pad-guide">
          <img src="./icons/ac_ic_skew.svg" width="24" height="24" style="opacity:0.7">
          <span>Geser horizontal untuk Skew X, vertikal untuk Skew Y</span>
        </div>
      `;
      setupPadDrag(pad, (dx, dy) => {
        const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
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
      const needle = el.querySelector("#omMtNeedle");
      if (needle) needle.style.transform = `rotate(${deg}deg)`;
      const valEl = document.getElementById("omMtWheelVal");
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
    const r = document.getElementById("omMtReadout");
    if (!r) return;
    const layer = getCurLayer();
    if (!layer) return;
    const tr = ensureTransform(layer);

    if (curTab === "pos") {
      const loc = tr.location.value || [0, 0, 0];
      r.innerHTML = `
        <label class="om-mt-pill"><span>X</span><input type="number" id="omMtInpX" value="${Math.round(loc[0])}">px</label>
        <label class="om-mt-pill"><span>Y</span><input type="number" id="omMtInpY" value="${Math.round(loc[1])}">px</label>
        <label class="om-mt-pill"><span>Z</span><input type="number" id="omMtInpZ" value="${Math.round(loc[2] || 0)}"></label>
        <button type="button" class="om-mt-btn-toggle" id="omMtTogglePivotBtn">Titik Jangkar (Pivot)</button>
      `;
      bindPillInput("omMtInpX", v => setPropValue(layer, "location", [v, loc[1], loc[2] || 0]));
      bindPillInput("omMtInpY", v => setPropValue(layer, "location", [loc[0], v, loc[2] || 0]));
      bindPillInput("omMtInpZ", v => setPropValue(layer, "location", [loc[0], loc[1], v]));
      r.querySelector("#omMtTogglePivotBtn").addEventListener("click", () => switchTab("pivot"));
    } else if (curTab === "pivot") {
      const p = tr.pivot.value || [0, 0];
      r.innerHTML = `
        <label class="om-mt-pill"><span>Jangkar X</span><input type="number" id="omMtInpPX" value="${Math.round(p[0])}">px</label>
        <label class="om-mt-pill"><span>Jangkar Y</span><input type="number" id="omMtInpPY" value="${Math.round(p[1])}">px</label>
        <button type="button" class="om-mt-btn-toggle active" id="omMtBackPosBtn">Kembali ke Posisi</button>
      `;
      bindPillInput("omMtInpPX", v => setPropValue(layer, "pivot", [v, p[1]]));
      bindPillInput("omMtInpPY", v => setPropValue(layer, "pivot", [p[0], v]));
      r.querySelector("#omMtBackPosBtn").addEventListener("click", () => switchTab("pos"));
    } else if (curTab === "rot") {
      const deg = Number(tr.rotation.value ? tr.rotation.value[0] : 0);
      r.innerHTML = `
        <label class="om-mt-pill"><span>Sudut</span><input type="number" step="0.5" id="omMtInpRot" value="${deg}">°</label>
        <button type="button" class="om-mt-btn-toggle" id="omMtResetRot">Reset 0°</button>
      `;
      bindPillInput("omMtInpRot", v => setPropValue(layer, "rotation", [v]));
      r.querySelector("#omMtResetRot").addEventListener("click", () => {
        setPropValue(layer, "rotation", [0]);
        commitTransformChange(layer, I.sceneSnapshot ? I.sceneSnapshot() : null);
        updateMtCenter();
      });
    } else if (curTab === "scale") {
      const sc = tr.scale.value || [1, 1];
      r.innerHTML = `
        <label class="om-mt-pill"><span>Skala X</span><input type="number" step="0.1" id="omMtInpSX" value="${sc[0]}"></label>
        <button type="button" class="om-mt-btn-toggle ${linkAspect ? "active" : ""}" id="omMtLinkAspect" title="Kunci perbandingan aspek">
          ${linkAspect ? "🔗 Terkunci" : "🔓 Bebas"}
        </button>
        <label class="om-mt-pill"><span>Skala Y</span><input type="number" step="0.1" id="omMtInpSY" value="${sc[1]}"></label>
      `;
      bindPillInput("omMtInpSX", v => {
        const ny = linkAspect ? v : sc[1];
        setPropValue(layer, "scale", [v, ny]);
      });
      bindPillInput("omMtInpSY", v => {
        const nx = linkAspect ? v : sc[0];
        setPropValue(layer, "scale", [nx, v]);
      });
      r.querySelector("#omMtLinkAspect").addEventListener("click", () => {
        linkAspect = !linkAspect;
        updateMtReadouts();
      });
    } else if (curTab === "skew") {
      const sk = tr.skew.value || [0, 0];
      r.innerHTML = `
        <label class="om-mt-pill"><span>Skew X</span><input type="number" step="0.5" id="omMtInpSKX" value="${sk[0]}">°</label>
        <label class="om-mt-pill"><span>Skew Y</span><input type="number" step="0.5" id="omMtInpSKY" value="${sk[1]}">°</label>
        <button type="button" class="om-mt-btn-toggle" id="omMtResetSkew">Reset 0°</button>
      `;
      bindPillInput("omMtInpSKX", v => setPropValue(layer, "skew", [v, sk[1]]));
      bindPillInput("omMtInpSKY", v => setPropValue(layer, "skew", [sk[0], v]));
      r.querySelector("#omMtResetSkew").addEventListener("click", () => {
        setPropValue(layer, "skew", [0, 0]);
        commitTransformChange(layer, I.sceneSnapshot ? I.sceneSnapshot() : null);
        updateMtCenter();
      });
    }
  }

  function bindPillInput(id, onChange) {
    const inp = document.getElementById(id);
    if (!inp) return;
    inp.addEventListener("change", () => {
      const v = Number(inp.value) || 0;
      const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
      onChange(v);
      commitTransformChange(getCurLayer(), snap);
    });
  }

  function switchTab(tab) {
    if (tab === "pos" && curTab === "pos") curTab = "pivot";
    else if (tab === "pos" && curTab === "pivot") curTab = "pos";
    else curTab = tab;

    document.querySelectorAll("#omMtTabs .om-mt-tab-btn").forEach(btn => {
      const t = btn.dataset.tab;
      btn.classList.toggle("active", t === (curTab === "pivot" ? "pos" : curTab));
      btn.classList.toggle("pivot-mode", curTab === "pivot" && t === "pos");
    });
    const posLabel = document.getElementById("omMtPosLabel");
    if (posLabel) posLabel.textContent = curTab === "pivot" ? "Jangkar" : "Posisi";
    const posIcon = document.getElementById("omMtPosIcon");
    if (posIcon) posIcon.src = curTab === "pivot" ? "./icons/ac_ic_move_pivot.svg" : "./icons/ac_ic_move.svg";

    updateMtCenter();
    updateMtReadouts();
    updateMtKfButton();
  }

  function updateMtKfButton() {
    const kfBtn = document.getElementById("omMtKfBtn");
    if (!kfBtn) return;
    const prop = getActiveProp();
    const tt = (I.H || 0) / 1000;
    const hasKfAtPlayhead = prop && prop.kfs && prop.kfs.some(k => Math.abs(Number(k.t) - tt) < 0.002);
    kfBtn.classList.toggle("active", !!hasKfAtPlayhead);
    const img = kfBtn.querySelector("img");
    if (img) {
      img.src = hasKfAtPlayhead ? "./icons/ic_keyframe_delete_big.svg" : "./icons/ic_keyframe_add_big.svg";
    }
  }

  function stepToKeyframe(direction) {
    const prop = getActiveProp();
    if (!prop || !prop.kfs || !prop.kfs.length) {
      if (I.handle9) I.handle9("[KEYFRAME] Tidak ada keyframe pada properti aktif");
      return;
    }
    const curT = (I.H || 0) / 1000;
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
    if (I.seek) {
      I.seek(targetMs);
    } else {
      I.H = targetMs;
      if (I.val2 && I.val2.renderAt) I.val2.renderAt(targetMs);
    }
    updateMtKfButton();
    updateMtReadouts();
    drawGizmo();
  }

  function resetCurrentTransform() {
    const layer = getCurLayer();
    if (!layer || !layer.transform) return;
    const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;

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
    if (I.handle9) I.handle9("[TRANSFORM] Properti di-reset");
  }

  function upgradeMultiSelectBar() {
    let bar = document.getElementById("omMultiBar");
    if (!I.omMulti || !I.omMulti.size) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "omMultiBar";
      document.body.appendChild(bar);
    }
    const count = I.omMulti.size;
    bar.innerHTML = `
      <span id="omMultiCount">${count} dipilih</span>
      <button type="button" id="omMGroup" title="Gabung jadi Grup biasa">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>
        <span>Grup</span>
      </button>
      <button type="button" id="omMMask" title="Grup Mask (layer atas memotong layer bawah)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6" stroke-dasharray="2 2"/></svg>
        <span>Mask</span>
      </button>
      <button type="button" id="omMExclude" title="Grup Exclude">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="12" height="12"/><rect x="9" y="9" width="12" height="12"/></svg>
        <span>Exclude</span>
      </button>
      <button type="button" class="danger" id="omMDelete" title="Hapus layer terpilih">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/></svg>
        <span>Hapus</span>
      </button>
      <button type="button" class="ghost-cancel" id="omMClear" title="Batal">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    `;

    bar.querySelector("#omMGroup").addEventListener("click", () => executeGroup("group"));
    bar.querySelector("#omMMask").addEventListener("click", () => executeGroup("mask"));
    bar.querySelector("#omMExclude").addEventListener("click", () => executeGroup("exclude"));
    bar.querySelector("#omMDelete").addEventListener("click", () => {
      if (typeof window.omMultiDelete === "function") window.omMultiDelete();
    });
    bar.querySelector("#omMClear").addEventListener("click", () => {
      if (typeof window.omMultiClear === "function") window.omMultiClear();
    });
  }

  function executeGroup(type) {
    if (!I.val || !I.omMulti || !I.omMulti.size) return;
    const ids = [...I.omMulti];
    const layers = ids.map(id => typeof window.omResolveLayer === "function" ? window.omResolveLayer(id) : null).filter(Boolean);
    if (!layers.length) return;

    const m = I.omMeta ? I.omMeta() : { w: 720, h: 1280, total: 10000, fps: 30 };
    const parents = new Set(layers.map(l => I.findParentArray ? I.findParentArray(l) : null));
    if (parents.size > 1) {
      if (I.handle9) I.handle9("[GRUP] Pilih layer dari level grup yang sama");
      return;
    }
    const par = parents.values().next().value;
    if (!par) return;

    const xmls = layers.map(l => l.sourceXml || "").filter(Boolean);
    if (!xmls.length) return;

    const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
    const title = type === "mask" ? "Grup Masker" : (type === "exclude" ? "Grup Exclude" : "Grup");
    const maskAttr = type === "mask" ? ' mask="alpha"' : (type === "exclude" ? ' blendMode="exclude"' : "");

    const inner = `<scene title="${title}" width="${m.w}" height="${m.h}" exportWidth="${m.w}" exportHeight="${m.h}" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="${m.total}" fps="${m.fps}">${xmls.join('')}</scene>`;
    const gXml = `<embedScene id="${I.omId()}" label="${title}" startTime="0" endTime="${m.total}"${maskAttr}>${inner}${I.omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1)}</embedScene>`;

    const g = I.omParseLayer(gXml);
    if (!g) return;

    layers.forEach(l => {
      const p = I.findParentArray ? I.findParentArray(l) : null;
      if (p) p.splice(p.indexOf(l), 1);
    });
    par.push(g);

    if (I.pushUndo) I.pushUndo(snap);
    I.V = true;
    I.omMulti.clear();
    if (I.handle9) I.handle9(`[GRUP] ${xmls.length} layer digabung jadi "${title}"`);
    upgradeMultiSelectBar();

    if (I.omHandle21InContext) {
      I.omHandle21InContext().then(() => {
        upgradeMultiSelectBar();
        drawGizmo();
      });
    }
  }

  document.getElementById("omMtClose").addEventListener("click", closeMoveTransform);

  document.querySelectorAll("#omMtTabs .om-mt-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("omMtKfBtn").addEventListener("click", () => {
    const layer = getCurLayer();
    if (!layer || !layer.transform) return;
    const propKey = getActivePropKey();
    const prop = getActiveProp();
    const tt = (I.H || 0) / 1000;
    const hasKfAtPlayhead = prop && prop.kfs && prop.kfs.some(k => Math.abs(Number(k.t) - tt) < 0.002);
    if (hasKfAtPlayhead) {
      if (I.omKfRemoveAt) I.omKfRemoveAt(propKey);
    } else {
      if (I.omKfInsert) I.omKfInsert(propKey);
    }
    updateMtKfButton();
    drawGizmo();
  });

  document.getElementById("omMtKfPrevBtn").addEventListener("click", () => stepToKeyframe(-1));
  document.getElementById("omMtKfNextBtn").addEventListener("click", () => stepToKeyframe(1));
  document.getElementById("omMtResetBtn").addEventListener("click", resetCurrentTransform);

  document.getElementById("omMtCurveBtn").addEventListener("click", () => {
    if (typeof window.omOpenCurveEditor === "function") {
      const curL = getCurLayer();
      const pKey = getActivePropKey();
      const pPanel = document.getElementById("omMtPanel");
      if (pPanel) pPanel.classList.remove("on");
      window.omOpenCurveEditor({
        prop: pKey,
        layer: curL,
        onBack: () => {
          if (pPanel) pPanel.classList.add("on");
        }
      });
    } else if (I.omOpenCurve) {
      I.omOpenCurve();
    }
  });

  window.omOpenMoveTransform = openMoveTransform;
  window.omCloseMoveTransform = closeMoveTransform;
  window.omDrawGizmo = drawGizmo;
  window.omUpgradeMultiSelectBar = upgradeMultiSelectBar;

  const prevOnLayerSelected = window.omOnLayerSelected;
  window.omOnLayerSelected = function(l) {
    if (typeof prevOnLayerSelected === "function") prevOnLayerSelected(l);
    if (mtPanel.classList.contains("on")) {
      if (!l) closeMoveTransform();
      else {
        document.getElementById("omMtLayerName").textContent = l.label || l.id;
        updateMtCenter();
        updateMtReadouts();
        updateMtKfButton();
      }
    }
    drawGizmo();
  };

  window.omOnRender = function() {
    drawGizmo();
    if (mtPanel.classList.contains("on")) {
      updateMtKfButton();
    }
  };

  setInterval(() => {
    if (I.omMulti) upgradeMultiSelectBar();
  }, 300);

  window.addEventListener("resize", drawGizmo);
}
