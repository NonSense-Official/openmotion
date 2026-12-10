import { I, uiState, registerUiAction, callUiAction, getUiAction } from './ui-store.js';

import { createValueSpinner, createRotateView } from './live-shape-widgets.js';
import {
  editPointsState, computePathBounds, commandsToPoints,
  openEditPoints, closeEditPoints, applyPointsToLayer, updateEditPointsUI,
  removeEditPointsCanvasOverlay, renderCanvasOverlay
} from './edit-points.js';

  let activeLiveShapeLayer = null;
let liveShapeSnapBefore = null;
let isShapeRatioLocked = true;
let isShapeFromCenter = true;
let selectedLiveShapeParamId = null;
let selectedLiveShapeSubAxis = "x";

const AM_SHAPE_CATALOG = {
    "rect": { name: "Kotak", params: [{ tag: "point", id: "size", label: "Ukuran", default: [100, 100], type: "size" }] },
    "roundrect": { name: "Kotak Persegi", params: [{ tag: "point", id: "size", label: "Ukuran", default: [100, 100], type: "size" }, { tag: "spinner", id: "cornerRadius", label: "Radius", min: 0, max: 2000, default: 25, step: 1, unit: "px" }] },
    "circle": { name: "Lingkaran", params: [{ tag: "spinner", id: "radius", label: "Radius", min: 0, max: 2000, default: 100, step: 1, unit: "px" }] },
    "star": { name: "Bintang", params: [{ tag: "slider", id: "pointCount", label: "Titik", min: 3, max: 32, default: 5, step: 1, unit: "" }, { tag: "spinner", id: "outerRadius", label: "Radius 1", min: 0, max: 2000, default: 100, step: 1, unit: "px" }, { tag: "spinner", id: "innerRadius", label: "Radius 2", min: 0, max: 2000, default: 50, step: 1, unit: "px" }, { tag: "spinner", id: "offsetAngle", label: "Sudut", min: -3600, max: 3600, default: 0, step: 1, unit: "°", isAngle: true }] },
    "poly": { name: "Poligon", params: [{ tag: "slider", id: "sideCount", label: "Sisi", min: 3, max: 32, default: 6, step: 1, unit: "" }, { tag: "spinner", id: "radius", label: "Radius", min: 0, max: 2000, default: 100, step: 1, unit: "px" }, { tag: "spinner", id: "offsetAngle", label: "Sudut", min: -3600, max: 3600, default: 0, step: 1, unit: "°", isAngle: true }] },
    "penta": { name: "Pentagon", params: [{ tag: "slider", id: "sideCount", label: "Sisi", min: 3, max: 32, default: 5, step: 1, unit: "" }, { tag: "spinner", id: "radius", label: "Radius", min: 0, max: 2000, default: 100, step: 1, unit: "px" }, { tag: "spinner", id: "offsetAngle", label: "Sudut", min: -3600, max: 3600, default: 0, step: 1, unit: "°", isAngle: true }] },
    "triangle": { name: "Segitiga", params: [{ tag: "point", id: "p1", label: "Titik 1", default: [-100, 100] }, { tag: "point", id: "p2", label: "Titik 2", default: [0, -100] }, { tag: "point", id: "p3", label: "Titik 3", default: [100, 100] }, { tag: "switch", id: "closed", label: "Tertutup", default: true }] },
    "plus": { name: "Tanda Tambah", params: [{ tag: "point", id: "size", label: "Ukuran", default: [100, 100], type: "size" }, { tag: "spinner", id: "stemSize", label: "Tebal", min: 0, max: 2000, default: 50, step: 1, unit: "px" }] },
    "arrow": { name: "Panah", params: [{ tag: "spinner", id: "length", label: "Panjang", min: 0, max: 2000, default: 200, step: 1, unit: "px" }, { tag: "spinner", id: "width", label: "Lebar", min: 0, max: 2000, default: 80, step: 1, unit: "px" }, { tag: "spinner", id: "headLength", label: "Kepala", min: 0, max: 2000, default: 100, step: 1, unit: "px" }] },
    "pie": { name: "Pie", params: [{ tag: "spinner", id: "startAngle", label: "Mulai", min: -3600, max: 3600, default: 45, step: 1, unit: "°", isAngle: true }, { tag: "spinner", id: "endAngle", label: "Selesai", min: -3600, max: 3600, default: 90, step: 1, unit: "°", isAngle: true }, { tag: "spinner", id: "radius", label: "Radius", min: 0, max: 2000, default: 100, step: 1, unit: "px" }] },
    "arc": { name: "Busur", params: [{ tag: "spinner", id: "startAngle", label: "Mulai", min: -3600, max: 3600, default: 0, step: 1, unit: "°", isAngle: true }, { tag: "spinner", id: "endAngle", label: "Selesai", min: -3600, max: 3600, default: 90, step: 1, unit: "°", isAngle: true }, { tag: "spinner", id: "radius", label: "Radius", min: 0, max: 2000, default: 100, step: 1, unit: "px" }, { tag: "switch", id: "closed", label: "Tertutup", default: false }] },
    "wideline": { name: "Garis Tebal", params: [{ tag: "point", id: "start", label: "Mulai", default: [0, 0] }, { tag: "point", id: "end", label: "Selesai", default: [250, -250] }, { tag: "spinner", id: "lineWidth", label: "Tebal", min: 0, max: 2000, default: 40, step: 1, unit: "px" }] }
  };

  function getShapeDef(layer) {
    if (!layer) return AM_SHAPE_CATALOG["rect"];
    const st = (layer.shapeType || ".rect").replace("com.alightcreative.shapes.", "").replace(".", "");
    return AM_SHAPE_CATALOG[st] || AM_SHAPE_CATALOG["rect"];
  }

  function openLiveShape(layer) {
    if (!layer) return;
    activeLiveShapeLayer = layer;
    liveShapeSnapBefore = I.sceneSnapshot ? I.sceneSnapshot() : null;

    const navDefault = document.getElementById("am-navbar-default");
    const navElem = document.getElementById("am-navbar-element");
    const navLiveShape = document.getElementById("am-navbar-liveshape");
    const navEditPoints = document.getElementById("am-navbar-editpoints");
    const elemPanel = document.getElementById("am-element-edit-panel");
    const subpanel = document.getElementById("am-subpanel-container");
    const liveShapePanel = document.getElementById("am-liveshape-panel");
    const editPointsPanel = document.getElementById("am-editpoints-panel");
    const liveShapeList = document.getElementById("am-liveshape-list");
    const lsTitle = document.getElementById("am-liveshape-title");

    if (navDefault) navDefault.style.display = "none";
    if (navElem) navElem.style.display = "none";
    if (navEditPoints) navEditPoints.style.display = "none";
    if (navLiveShape) navLiveShape.style.display = "flex";
    if (elemPanel) elemPanel.style.display = "none";
    if (subpanel) subpanel.classList.remove("open");
    if (editPointsPanel) editPointsPanel.classList.remove("open");
    if (liveShapePanel) liveShapePanel.classList.add("open");

    const shapeDef = getShapeDef(layer);
    if (lsTitle) lsTitle.textContent = shapeDef.name || "Edit Bentuk";

    // Action bar buttons (fragment_liveshape_actionbar.xml)
    const btnLsBack = document.getElementById("am-btn-liveshape-back");
    const btnLsAspect = document.getElementById("am-btn-liveshape-aspect");
    const imgLsAspect = document.getElementById("am-img-liveshape-aspect");
    const btnLsCenter = document.getElementById("am-btn-liveshape-center");
    const imgLsCenter = document.getElementById("am-img-liveshape-center");

    const hasSizeParam = shapeDef.params.some(p => p.tag === "point" && (p.id === "size" || p.type === "size"));
    if (btnLsAspect) {
      btnLsAspect.style.display = hasSizeParam ? "flex" : "none";
      btnLsAspect.classList.toggle("active", isShapeRatioLocked);
      if (imgLsAspect) imgLsAspect.src = isShapeRatioLocked ? "./icons/ic_shape_aspect_lock.svg" : "./icons/ic_shape_aspect_unlock.svg";
      btnLsAspect.onclick = () => {
        isShapeRatioLocked = !isShapeRatioLocked;
        btnLsAspect.classList.toggle("active", isShapeRatioLocked);
        if (imgLsAspect) imgLsAspect.src = isShapeRatioLocked ? "./icons/ic_shape_aspect_lock.svg" : "./icons/ic_shape_aspect_unlock.svg";
        if (I.handle9) I.handle9(isShapeRatioLocked ? "[BENTUK] Kunci Rasio Aspek Aktif" : "[BENTUK] Kunci Rasio Aspek Nonaktif");
      };
    }
    if (btnLsCenter) {
      btnLsCenter.style.display = hasSizeParam ? "flex" : "none";
      btnLsCenter.classList.toggle("active", isShapeFromCenter);
      btnLsCenter.onclick = () => {
        isShapeFromCenter = !isShapeFromCenter;
        btnLsCenter.classList.toggle("active", isShapeFromCenter);
        if (I.handle9) I.handle9(isShapeFromCenter ? "[BENTUK] Ubah Ukuran Dari Tengah" : "[BENTUK] Ubah Ukuran Bebas");
      };
    }
    if (btnLsBack) btnLsBack.onclick = () => closeLiveShape(true);

    renderLiveShapeSettings(liveShapeList, layer);
    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
  }

  function closeLiveShape(commit) {
    if (!activeLiveShapeLayer) return;
    const navLiveShape = document.getElementById("am-navbar-liveshape");
    const navElem = document.getElementById("am-navbar-element");
    const liveShapePanel = document.getElementById("am-liveshape-panel");
    const elemPanel = document.getElementById("am-element-edit-panel");

    if (navLiveShape) navLiveShape.style.display = "none";
    if (liveShapePanel) liveShapePanel.classList.remove("open");
    if (uiState.currentSelectedLayer && navElem) navElem.style.display = "flex";
    if (uiState.currentSelectedLayer && elemPanel) elemPanel.style.display = "flex";

    if (commit) {
      if (liveShapeSnapBefore && I.pushUndo) I.pushUndo(liveShapeSnapBefore);
      if (I.omScheduleSave) I.omScheduleSave();
      I.V = true;
      if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
    }
    activeLiveShapeLayer = null;
    liveShapeSnapBefore = null;
    selectedLiveShapeParamId = null;
    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
  }

  function getShapeParam(layer, paramId, defVal) {
    if (!layer) return defVal;
    if (paramId === "size.x" || paramId === "sizeX") {
      return (layer.size && layer.size.value && layer.size.value[0] !== undefined) ? layer.size.value[0] : (Array.isArray(defVal) ? defVal[0] : defVal);
    }
    if (paramId === "size.y" || paramId === "sizeY") {
      return (layer.size && layer.size.value && layer.size.value[1] !== undefined) ? layer.size.value[1] : (Array.isArray(defVal) ? defVal[1] : defVal);
    }
    if (paramId === "size") {
      return (layer.size && layer.size.value) ? layer.size.value : defVal;
    }
    if (paramId === "cornerRadius") {
      return layer.cornerRadius !== undefined ? layer.cornerRadius : defVal;
    }
    if (layer.shapeProps && layer.shapeProps[paramId]) {
      const p = layer.shapeProps[paramId];
      if (p.channel && Array.isArray(p.channel.value)) return p.channel.value[0];
      if (Array.isArray(p.value)) return p.value[0];
      if (typeof p === "number") return p;
    }
    return defVal;
  }

  function setShapeParam(layer, paramId, val) {
    if (!layer) return;
    if (paramId === "size.x" || paramId === "sizeX") {
      if (!layer.size) layer.size = { value: [100, 100], kfs: [] };
      if (!Array.isArray(layer.size.value)) layer.size.value = [100, 100];
      layer.size.value[0] = val;
      if (layer.size.kfs && layer.size.kfs.length) {
        const tt = (I.H || 0) / 1000;
        const idx = layer.size.kfs.findIndex(x => Math.abs(x.t - tt) < 0.001);
        if (idx >= 0) layer.size.kfs[idx].v = layer.size.value.slice();
        else {
          layer.size.kfs.push({ t: tt, v: layer.size.value.slice() });
          layer.size.kfs.sort((a, b) => a.t - b.t);
        }
      }
    } else if (paramId === "size.y" || paramId === "sizeY") {
      if (!layer.size) layer.size = { value: [100, 100], kfs: [] };
      if (!Array.isArray(layer.size.value)) layer.size.value = [100, 100];
      layer.size.value[1] = val;
      if (layer.size.kfs && layer.size.kfs.length) {
        const tt = (I.H || 0) / 1000;
        const idx = layer.size.kfs.findIndex(x => Math.abs(x.t - tt) < 0.001);
        if (idx >= 0) layer.size.kfs[idx].v = layer.size.value.slice();
        else {
          layer.size.kfs.push({ t: tt, v: layer.size.value.slice() });
          layer.size.kfs.sort((a, b) => a.t - b.t);
        }
      }
    } else if (paramId === "cornerRadius") {
      layer.cornerRadius = val;
      if (!layer.cornerRadiusKeyable) layer.cornerRadiusKeyable = { value: [val], kfs: [] };
      layer.cornerRadiusKeyable.value = [val];
      if (layer.cornerRadiusKeyable.kfs && layer.cornerRadiusKeyable.kfs.length) {
        const tt = (I.H || 0) / 1000;
        const idx = layer.cornerRadiusKeyable.kfs.findIndex(x => Math.abs(x.t - tt) < 0.001);
        if (idx >= 0) layer.cornerRadiusKeyable.kfs[idx].v = [val];
        else {
          layer.cornerRadiusKeyable.kfs.push({ t: tt, v: [val] });
          layer.cornerRadiusKeyable.kfs.sort((a, b) => a.t - b.t);
        }
      }
    } else {
      if (!layer.shapeProps) layer.shapeProps = {};
      if (!layer.shapeProps[paramId]) {
        layer.shapeProps[paramId] = { channel: { value: [val], kfs: [] } };
      } else {
        const p = layer.shapeProps[paramId];
        const ch = p.channel || p;
        ch.value = [val];
        if (ch.kfs && ch.kfs.length) {
          const tt = (I.H || 0) / 1000;
          const idx = ch.kfs.findIndex(x => Math.abs(x.t - tt) < 0.001);
          if (idx >= 0) ch.kfs[idx].v = [val];
          else {
            ch.kfs.push({ t: tt, v: [val] });
            ch.kfs.sort((a, b) => a.t - b.t);
          }
        }
      }
    }
    delete layer.mt;
    delete layer.an;
    delete layer.tn;
    I.V = true;
    if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
  }

  function getShapeKeyable(layer, paramId) {
    if (!layer) return null;
    if (paramId.startsWith("size")) {
      if (!layer.size) layer.size = { value: [100, 100], kfs: [] };
      return layer.size;
    }
    if (paramId === "cornerRadius") {
      if (!layer.cornerRadiusKeyable) {
        const cur = layer.cornerRadius !== undefined ? layer.cornerRadius : 25;
        layer.cornerRadiusKeyable = { value: [cur], kfs: [] };
      }
      return layer.cornerRadiusKeyable;
    }
    if (!layer.shapeProps) layer.shapeProps = {};
    if (!layer.shapeProps[paramId]) {
      const def = 100;
      layer.shapeProps[paramId] = { channel: { value: [def], kfs: [] } };
    }
    return layer.shapeProps[paramId].channel || layer.shapeProps[paramId];
  }

  function hasShapeKfAtPlayhead(layer, paramId) {
    if (!layer) return false;
    const tt = (I.H || 0) / 1000;
    if (paramId.startsWith("size")) {
      return !!(layer.size && layer.size.kfs && layer.size.kfs.some(x => Math.abs(x.t - tt) < 0.001));
    }
    if (paramId === "cornerRadius") {
      return !!(layer.cornerRadiusKeyable && layer.cornerRadiusKeyable.kfs && layer.cornerRadiusKeyable.kfs.some(x => Math.abs(x.t - tt) < 0.001));
    }
    if (layer.shapeProps && layer.shapeProps[paramId]) {
      const p = layer.shapeProps[paramId];
      const ch = p.channel || p;
      return !!(ch && ch.kfs && ch.kfs.some(x => Math.abs(x.t - tt) < 0.001));
    }
    return false;
  }

  function toggleShapeKf(layer, paramId) {
    if (!layer) return;
    const tt = (I.H || 0) / 1000;
    if (paramId.startsWith("size")) {
      if (!layer.size) layer.size = { value: [100, 100], kfs: [] };
      if (!layer.size.kfs) layer.size.kfs = [];
      const idx = layer.size.kfs.findIndex(x => Math.abs(x.t - tt) < 0.001);
      if (idx >= 0) {
        layer.size.kfs.splice(idx, 1);
      } else {
        layer.size.kfs.push({ t: tt, v: layer.size.value.slice() });
        layer.size.kfs.sort((a, b) => a.t - b.t);
      }
    } else if (paramId === "cornerRadius") {
      if (!layer.cornerRadiusKeyable) layer.cornerRadiusKeyable = { value: [layer.cornerRadius || 25], kfs: [] };
      if (!layer.cornerRadiusKeyable.kfs) layer.cornerRadiusKeyable.kfs = [];
      const idx = layer.cornerRadiusKeyable.kfs.findIndex(x => Math.abs(x.t - tt) < 0.001);
      if (idx >= 0) {
        layer.cornerRadiusKeyable.kfs.splice(idx, 1);
      } else {
        layer.cornerRadiusKeyable.kfs.push({ t: tt, v: [layer.cornerRadius || 25] });
        layer.cornerRadiusKeyable.kfs.sort((a, b) => a.t - b.t);
      }
    } else {
      if (!layer.shapeProps) layer.shapeProps = {};
      if (!layer.shapeProps[paramId]) layer.shapeProps[paramId] = { channel: { value: [100], kfs: [] } };
      const ch = layer.shapeProps[paramId].channel || layer.shapeProps[paramId];
      if (!ch.kfs) ch.kfs = [];
      const idx = ch.kfs.findIndex(x => Math.abs(x.t - tt) < 0.001);
      if (idx >= 0) {
        ch.kfs.splice(idx, 1);
      } else {
        ch.kfs.push({ t: tt, v: ch.value ? ch.value.slice() : [100] });
        ch.kfs.sort((a, b) => a.t - b.t);
      }
    }
    I.V = true;
    if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
  }

  // 1:1 ValueSpinner canvas engine (horizontal scrolling tick-mark ruler with needle)

  function renderLiveShapeSettings(container, layer) {
    if (!container || !layer) return;
    container.innerHTML = "";

    const shapeDef = getShapeDef(layer);
    const params = shapeDef.params || [];
    if (!selectedLiveShapeParamId || !params.some(p => p.id === selectedLiveShapeParamId)) {
      selectedLiveShapeParamId = params[0] ? params[0].id : "size";
    }

    const railBtnBack = document.getElementById("am-btn-liveshape-panel-back");
    const railBtnKf = document.getElementById("am-btn-liveshape-kf");
    const railBtnCurve = document.getElementById("am-btn-liveshape-curve");
    const railBtnOverflow = document.getElementById("am-btn-liveshape-overflow");
    const railImgKf = document.getElementById("am-img-liveshape-kf");

    function getActiveTargetParamId() {
      if (selectedLiveShapeParamId === "size" || selectedLiveShapeParamId === "sizeX" || selectedLiveShapeParamId === "sizeY") {
        return selectedLiveShapeSubAxis === "y" ? "size.y" : "size.x";
      }
      return selectedLiveShapeParamId;
    }

    function updateRailAndRows() {
      const targetParam = getActiveTargetParamId();
      const activeHasKf = hasShapeKfAtPlayhead(layer, targetParam);
      if (railBtnKf) railBtnKf.classList.toggle("active", activeHasKf);
      if (railImgKf) {
        railImgKf.src = activeHasKf ? "./icons/ac_ic_delete_keyframe.svg" : "./icons/ac_ic_add_keyframe.svg";
      }

      container.querySelectorAll(".am-ls-row").forEach(r => {
        const pid = r.dataset.paramId;
        const isSel = pid === selectedLiveShapeParamId;
        r.classList.toggle("selected", isSel);
        const lbl = r.querySelector(".am-ls-prop-label");
        if (lbl) lbl.classList.toggle("active", isSel);
        const ind = r.querySelector(".am-ls-kf-indicator");
        if (ind) ind.classList.toggle("has-kf", hasShapeKfAtPlayhead(layer, pid));
      });
    }

    if (railBtnBack) railBtnBack.onclick = () => closeLiveShape(true);
    if (railBtnKf) {
      railBtnKf.onclick = () => {
        toggleShapeKf(layer, getActiveTargetParamId());
        updateRailAndRows();
      };
    }
    if (railBtnCurve) {
      railBtnCurve.onclick = () => {
        if (typeof window.omOpenCurveEditor === "function") {
          const targetParam = getActiveTargetParamId();
          const kfObj = getShapeKeyable(layer, targetParam);
          window.omOpenCurveEditor({
            prop: "shape:" + targetParam,
            layer,
            keyable: kfObj,
            title: "EDIT BENTUK",
            onBack: () => {
              const liveShapePanel = document.getElementById("am-liveshape-panel");
              if (liveShapePanel) liveShapePanel.classList.add("open");
              updateRailAndRows();
            }
          });
        }
      };
    }
    if (railBtnOverflow) {
      railBtnOverflow.onclick = () => {
        if (I.handle9) I.handle9("[BENTUK] Opsi: Nilai Parameter Direset");
      };
    }

    params.forEach(p => {
      const isSel = p.id === selectedLiveShapeParamId;

      // ── TYPE 1: POINT / SIZE (effect_setting_pos.xml) ──
      if (p.tag === "point" || p.type === "size") {
        const curX = Math.round(getShapeParam(layer, p.id === "size" ? "size.x" : p.id + ".x", p.default ? p.default[0] : 100));
        const curY = Math.round(getShapeParam(layer, p.id === "size" ? "size.y" : p.id + ".y", p.default ? p.default[1] : 100));
        const hasKf = hasShapeKfAtPlayhead(layer, p.id === "size" ? "size.x" : p.id);

        const row = document.createElement("div");
        row.className = `am-ls-row am-ls-row-pos ${isSel ? 'selected' : ''}`;
        row.dataset.paramId = p.id;
        row.innerHTML = `
          <button type="button" class="am-ls-prop-label ${isSel ? 'active' : ''}">
            <img class="am-ls-kf-indicator ${hasKf ? 'has-kf' : ''}" src="./icons/ic_keyframe_sign.svg" alt="KF">
            <span>${p.label || "Ukuran"}</span>
          </button>
          <div class="am-ls-spinner-wrap">
            <canvas class="am-ls-spinner-canvas"></canvas>
          </div>
          <div class="am-pos-vals">
            <div class="am-pos-axis-row">
              <span class="am-pos-axis-lbl">X:</span>
              <div class="am-pos-val-btn ${selectedLiveShapeSubAxis === 'x' ? 'selected' : ''}" data-axis="x">${curX} px</div>
            </div>
            <div class="am-pos-axis-row">
              <span class="am-pos-axis-lbl">Y:</span>
              <div class="am-pos-val-btn ${selectedLiveShapeSubAxis === 'y' ? 'selected' : ''}" data-axis="y">${curY} px</div>
            </div>
          </div>
        `;

        const propLabel = row.querySelector(".am-ls-prop-label");
        const btnX = row.querySelector('.am-pos-val-btn[data-axis="x"]');
        const btnY = row.querySelector('.am-pos-val-btn[data-axis="y"]');
        const canvas = row.querySelector(".am-ls-spinner-canvas");

        function updateAxisSelection(axis) {
          selectedLiveShapeParamId = p.id;
          selectedLiveShapeSubAxis = axis;
          btnX.classList.toggle("selected", axis === "x");
          btnY.classList.toggle("selected", axis === "y");
          updateRailAndRows();
        }

        propLabel.addEventListener("click", () => updateAxisSelection(selectedLiveShapeSubAxis));
        btnX.addEventListener("click", (e) => { e.stopPropagation(); updateAxisSelection("x"); });
        btnY.addEventListener("click", (e) => { e.stopPropagation(); updateAxisSelection("y"); });

        row.addEventListener("click", () => updateAxisSelection(selectedLiveShapeSubAxis));

        createValueSpinner(canvas, {
          min: 1,
          max: 4000,
          step: 1,
          getVal: () => {
            const axis = selectedLiveShapeSubAxis === "y" ? "size.y" : "size.x";
            return Math.round(getShapeParam(layer, p.id === "size" ? axis : p.id + "." + selectedLiveShapeSubAxis, 100));
          },
          setVal: (v) => {
            const curOld = getShapeParam(layer, p.id === "size" ? (selectedLiveShapeSubAxis === "y" ? "size.y" : "size.x") : p.id + "." + selectedLiveShapeSubAxis, 100);
            const ratio = curOld > 0 ? v / curOld : 1;

            if (selectedLiveShapeSubAxis === "x") {
              setShapeParam(layer, p.id === "size" ? "size.x" : p.id + ".x", v);
              btnX.textContent = `${Math.round(v)} px`;
              if (isShapeRatioLocked) {
                const otherVal = Math.round(getShapeParam(layer, p.id === "size" ? "size.y" : p.id + ".y", 100) * ratio);
                setShapeParam(layer, p.id === "size" ? "size.y" : p.id + ".y", Math.max(1, otherVal));
                btnY.textContent = `${otherVal} px`;
              }
            } else {
              setShapeParam(layer, p.id === "size" ? "size.y" : p.id + ".y", v);
              btnY.textContent = `${Math.round(v)} px`;
              if (isShapeRatioLocked) {
                const otherVal = Math.round(getShapeParam(layer, p.id === "size" ? "size.x" : p.id + ".x", 100) * ratio);
                setShapeParam(layer, p.id === "size" ? "size.x" : p.id + ".x", Math.max(1, otherVal));
                btnX.textContent = `${otherVal} px`;
              }
            }
          },
          onChange: () => updateRailAndRows()
        });

        container.appendChild(row);
      }

      // ── TYPE 2: SPINNER / ANGLE (effect_setting_spinner.xml) ──
      else if (p.tag === "spinner" || p.isAngle) {
        const curVal = Math.round(getShapeParam(layer, p.id, p.default !== undefined ? Number(p.default) : 100));
        const hasKf = hasShapeKfAtPlayhead(layer, p.id);
        const unit = p.unit || (p.isAngle ? "°" : "px");

        const row = document.createElement("div");
        row.className = `am-ls-row am-ls-row-spinner ${isSel ? 'selected' : ''}`;
        row.dataset.paramId = p.id;
        row.innerHTML = `
          <button type="button" class="am-ls-prop-label ${isSel ? 'active' : ''}">
            <img class="am-ls-kf-indicator ${hasKf ? 'has-kf' : ''}" src="./icons/ic_keyframe_sign.svg" alt="KF">
            <span>${p.label || p.id}</span>
          </button>
          <div class="am-ls-spinner-wrap">
            <canvas class="am-ls-spinner-canvas"></canvas>
          </div>
          <div class="am-ls-prop-value">${curVal}${unit ? ' ' + unit : ''}</div>
        `;

        const propLabel = row.querySelector(".am-ls-prop-label");
        const valBox = row.querySelector(".am-ls-prop-value");
        const canvas = row.querySelector(".am-ls-spinner-canvas");

        propLabel.addEventListener("click", () => {
          selectedLiveShapeParamId = p.id;
          updateRailAndRows();
        });
        row.addEventListener("click", () => {
          selectedLiveShapeParamId = p.id;
          updateRailAndRows();
        });

        createValueSpinner(canvas, {
          min: p.min !== undefined ? Number(p.min) : 0,
          max: p.max !== undefined ? Number(p.max) : 3600,
          step: p.step ? Number(p.step) : 1,
          isAngle: !!p.isAngle,
          getVal: () => Math.round(getShapeParam(layer, p.id, Number(p.default || 0))),
          setVal: (v) => {
            setShapeParam(layer, p.id, v);
            valBox.textContent = `${v}${unit ? ' ' + unit : ''}`;
          },
          onChange: () => updateRailAndRows()
        });

        container.appendChild(row);
      }

      // ── TYPE 3: SLIDER / INTEGER (effect_setting_slider.xml) ──
      else if (p.tag === "slider" || p.type === "integer") {
        const minVal = p.min !== undefined ? Number(p.min) : 3;
        const maxVal = p.max !== undefined ? Number(p.max) : 32;
        const curVal = Math.round(getShapeParam(layer, p.id, p.default ? Number(p.default) : 5));
        const hasKf = hasShapeKfAtPlayhead(layer, p.id);

        const row = document.createElement("div");
        row.className = `am-ls-row am-ls-row-slider ${isSel ? 'selected' : ''}`;
        row.dataset.paramId = p.id;
        row.innerHTML = `
          <button type="button" class="am-ls-prop-label ${isSel ? 'active' : ''}">
            <img class="am-ls-kf-indicator ${hasKf ? 'has-kf' : ''}" src="./icons/ic_keyframe_sign.svg" alt="KF">
            <span>${p.label || p.id}</span>
          </button>
          <div class="am-ls-slider-wrap">
            <input type="range" class="am-ls-slider" min="${minVal}" max="${maxVal}" step="${p.step || 1}" value="${curVal}">
          </div>
          <div class="am-ls-prop-value">${curVal}</div>
        `;

        const propLabel = row.querySelector(".am-ls-prop-label");
        const slider = row.querySelector(".am-ls-slider");
        const valBox = row.querySelector(".am-ls-prop-value");

        propLabel.addEventListener("click", () => {
          selectedLiveShapeParamId = p.id;
          updateRailAndRows();
        });
        row.addEventListener("click", (e) => {
          if (e.target !== slider) {
            selectedLiveShapeParamId = p.id;
            updateRailAndRows();
          }
        });
        slider.addEventListener("input", () => {
          selectedLiveShapeParamId = p.id;
          const v = Number(slider.value);
          valBox.textContent = v;
          setShapeParam(layer, p.id, v);
          updateRailAndRows();
        });

        container.appendChild(row);
      }

      // ── TYPE 4: SWITCH (effect_setting_switch.xml) ──
      else if (p.tag === "switch") {
        const curChecked = !!getShapeParam(layer, p.id, p.default === "true" || p.default === true);

        const row = document.createElement("div");
        row.className = `am-ls-row am-ls-row-switch ${isSel ? 'selected' : ''}`;
        row.dataset.paramId = p.id;
        row.innerHTML = `
          <div class="am-ls-prop-label ${isSel ? 'active' : ''}">
            <span>${p.label || p.id}</span>
          </div>
          <div class="am-ls-switch-wrap">
            <input type="checkbox" class="am-ls-switch" ${curChecked ? 'checked' : ''}>
          </div>
        `;

        const sw = row.querySelector(".am-ls-switch");
        sw.addEventListener("change", () => {
          setShapeParam(layer, p.id, sw.checked);
        });

        container.appendChild(row);
      }
    });

    updateRailAndRows();
  }


export const liveShapeState = {
  get activeLiveShapeLayer() { return activeLiveShapeLayer; },
  set activeLiveShapeLayer(v) { activeLiveShapeLayer = v; },
  get isShapeRatioLocked() { return isShapeRatioLocked; },
  set isShapeRatioLocked(v) { isShapeRatioLocked = v; },
  get isShapeFromCenter() { return isShapeFromCenter; },
  set isShapeFromCenter(v) { isShapeFromCenter = v; },
  get activeEditPointsLayer() { return editPointsState.activeEditPointsLayer; },
  set activeEditPointsLayer(v) { editPointsState.activeEditPointsLayer = v; },
  get epPoints() { return editPointsState.epPoints; },
  set epPoints(v) { editPointsState.epPoints = v; },
  get epIsClosed() { return editPointsState.epIsClosed; },
  set epIsClosed(v) { editPointsState.epIsClosed = v; },
  get epActiveIdx() { return editPointsState.epActiveIdx; },
  set epActiveIdx(v) { editPointsState.epActiveIdx = v; },
  get epIsKeyframeMode() { return editPointsState.epIsKeyframeMode; },
  set epIsKeyframeMode(v) { editPointsState.epIsKeyframeMode = v; }
};

registerUiAction('openLiveShape', openLiveShape);
registerUiAction('closeLiveShape', closeLiveShape);
export {
  openLiveShape, closeLiveShape, openEditPoints, closeEditPoints, renderLiveShapeSettings,
  computePathBounds, commandsToPoints, createValueSpinner, createRotateView,
  removeEditPointsCanvasOverlay, applyPointsToLayer, updateEditPointsUI, renderCanvasOverlay
};
