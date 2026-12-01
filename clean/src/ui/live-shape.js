import { I, uiState, registerUiAction, callUiAction, getUiAction } from './ui-store.js';

  function computePathBounds(commands) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    function addPt(x, y) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    let curX = 0, curY = 0;
    for (const cmd of commands) {
      const type = cmd[0];
      if (type === 'M' || type === 'L') {
        curX = cmd[1]; curY = cmd[2];
        addPt(curX, curY);
      } else if (type === 'C') {
        const cp1x = cmd[1], cp1y = cmd[2], cp2x = cmd[3], cp2y = cmd[4], endX = cmd[5], endY = cmd[6];
        for (let s = 0; s <= 16; s++) {
          const t = s / 16;
          const it = 1 - t;
          const x = it*it*it*curX + 3*it*it*t*cp1x + 3*it*t*t*cp2x + t*t*t*endX;
          const y = it*it*it*curY + 3*it*it*t*cp1y + 3*it*t*t*cp2y + t*t*t*endY;
          addPt(x, y);
        }
        curX = endX; curY = endY;
      }
    }
    if (!isFinite(minX) || !isFinite(maxX)) {
      return { minX: -50, minY: -50, maxX: 50, maxY: 50, cx: 0, cy: 0, hx: 50, hy: 50, w: 100, h: 100 };
    }
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);
    return {
      minX, minY, maxX, maxY,
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      hx: w / 2,
      hy: h / 2,
      w, h
    };
  }

  function pointsToCommands(points, isClosed) {
    if (!points || !points.length) return [];
    const cmds = [];
    cmds.push(['M', points[0].x, points[0].y]);
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      if (prev.type === 'curved' || curr.type === 'curved') {
        const cp1x = prev.out ? prev.out[0] : prev.x;
        const cp1y = prev.out ? prev.out[1] : prev.y;
        const cp2x = curr.in ? curr.in[0] : curr.x;
        const cp2y = curr.in ? curr.in[1] : curr.y;
        cmds.push(['C', cp1x, cp1y, cp2x, cp2y, curr.x, curr.y]);
      } else {
        cmds.push(['L', curr.x, curr.y]);
      }
    }
    if (isClosed && points.length > 2) {
      const last = points[points.length - 1];
      const first = points[0];
      if (last.type === 'curved' || first.type === 'curved') {
        const cp1x = last.out ? last.out[0] : last.x;
        const cp1y = last.out ? last.out[1] : last.y;
        const cp2x = first.in ? first.in[0] : first.x;
        const cp2y = first.in ? first.in[1] : first.y;
        cmds.push(['C', cp1x, cp1y, cp2x, cp2y, first.x, first.y]);
      } else {
        cmds.push(['L', first.x, first.y]);
      }
      cmds.push(['Z']);
    }
    return cmds;
  }

  function commandsToPoints(commands) {
    const points = [];
    let isClosed = false;
    let prevPt = null;
    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i];
      const type = cmd[0];
      if (type === 'M' || type === 'L') {
        const pt = { x: cmd[1], y: cmd[2], type: 'corner', in: [cmd[1], cmd[2]], out: [cmd[1], cmd[2]] };
        points.push(pt);
        prevPt = pt;
      } else if (type === 'C') {
        const cp1x = cmd[1], cp1y = cmd[2], cp2x = cmd[3], cp2y = cmd[4], x = cmd[5], y = cmd[6];
        if (prevPt) {
          prevPt.type = 'curved';
          prevPt.out = [cp1x, cp1y];
        }
        const pt = { x, y, type: 'curved', in: [cp2x, cp2y], out: [x + (x - cp2x), y + (y - cp2y)] };
        points.push(pt);
        prevPt = pt;
      } else if (type === 'Z') {
        isClosed = true;
      }
    }
    return { points, isClosed };
  }

  function defaultPointsForLayer(layer) {
    const st = (layer.shapeType || '').replace('com.alightcreative.shapes.', '').replace('.', '');
    const w = ((layer.size && layer.size.value && layer.size.value[0]) || 100) / 2;
    const h = ((layer.size && layer.size.value && layer.size.value[1]) || 100) / 2;

    if (st === 'circle' || st === 'ellipse') {
      const cw = w * 0.551915;
      const ch = h * 0.551915;
      return {
        isClosed: true,
        points: [
          { x: 0, y: -h, type: 'curved', in: [-cw, -h], out: [cw, -h] },
          { x: w, y: 0, type: 'curved', in: [w, -ch], out: [w, ch] },
          { x: 0, y: h, type: 'curved', in: [cw, h], out: [-cw, h] },
          { x: -w, y: 0, type: 'curved', in: [-w, ch], out: [-w, -ch] }
        ]
      };
    }
    if (st === 'star') {
      const pts = [];
      const outerR = Math.max(w, h);
      const innerR = outerR * 0.5;
      const count = 5;
      for (let i = 0; i < count; i++) {
        const a1 = (i * 2 * Math.PI) / count - Math.PI / 2;
        pts.push({ x: Math.round(outerR * Math.cos(a1)), y: Math.round(outerR * Math.sin(a1)), type: 'corner', in: null, out: null });
        const a2 = a1 + Math.PI / count;
        pts.push({ x: Math.round(innerR * Math.cos(a2)), y: Math.round(innerR * Math.sin(a2)), type: 'corner', in: null, out: null });
      }
      return { isClosed: true, points: pts };
    }
    if (st === 'triangle') {
      return {
        isClosed: true,
        points: [
          { x: 0, y: -h, type: 'corner', in: null, out: null },
          { x: w, y: h, type: 'corner', in: null, out: null },
          { x: -w, y: h, type: 'corner', in: null, out: null }
        ]
      };
    }
    return {
      isClosed: true,
      points: [
        { x: -w, y: -h, type: 'corner', in: null, out: null },
        { x: w, y: -h, type: 'corner', in: null, out: null },
        { x: w, y: h, type: 'corner', in: null, out: null },
        { x: -w, y: h, type: 'corner', in: null, out: null }
      ]
    };
  }

  let activeLiveShapeLayer = null;
  let liveShapeSnapBefore = null;
  let isShapeRatioLocked = true;
  let isShapeFromCenter = true;
  let selectedLiveShapeParamId = null;
  let selectedLiveShapeSubAxis = "x"; // for point params: "x" or "y"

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
  function createValueSpinner(canvas, opts) {
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    let isDragging = false;
    let startX = 0;
    let startVal = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round((rect.width || 120) * dpr);
      const h = Math.round((rect.height || 45) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw();
    }

    function draw() {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (!w || !h) return;

      const dpr = window.devicePixelRatio || 1;
      const cx = w / 2;
      const tickSpacing = 5.5 * dpr;
      const tickWidth = 1 * dpr;
      const needleWidth = 1.5 * dpr;
      const step = opts.step || 1;
      const curVal = opts.getVal();
      const offset = (curVal / step) * tickSpacing;

      const halfTicks = Math.ceil(cx / tickSpacing) + 2;
      const centerIndex = Math.round(curVal / step);

      ctx.lineWidth = tickWidth;
      ctx.lineCap = "round";

      for (let i = centerIndex - halfTicks; i <= centerIndex + halfTicks; i++) {
        const x = cx + (i * tickSpacing - offset);
        if (x < 0 || x > w) continue;

        const dist = Math.abs(x - cx);
        const alpha = Math.max(0, 1.0 - (dist / cx));
        const isMajor = (i % 10 === 0) || (i === 0);

        ctx.beginPath();
        if (isMajor) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
          ctx.moveTo(x, 6 * dpr);
          ctx.lineTo(x, h - 6 * dpr);
        } else {
          ctx.strokeStyle = `rgba(112, 121, 140, ${alpha * 0.65})`;
          ctx.moveTo(x, 14 * dpr);
          ctx.lineTo(x, h - 14 * dpr);
        }
        ctx.stroke();
      }

      // Center cyan needle line (app:needleColor="@color/C1" #00e5ff)
      ctx.beginPath();
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = needleWidth;
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();
    }

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    setTimeout(resize, 0);

    canvas.addEventListener("pointerdown", (e) => {
      isDragging = true;
      startX = e.clientX;
      startVal = opts.getVal();
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const step = opts.step || 1;
      const sensitivity = opts.isAngle ? 0.5 : 0.8;
      const dVal = -dx * step * sensitivity;
      let newVal = startVal + dVal;
      if (opts.min !== undefined) newVal = Math.max(opts.min, newVal);
      if (opts.max !== undefined) newVal = Math.min(opts.max, newVal);
      if (step >= 1) newVal = Math.round(newVal);
      else newVal = Math.round(newVal * 10) / 10;
      opts.setVal(newVal);
      draw();
      if (opts.onChange) opts.onChange(newVal);
    });

    const onUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      draw();
      if (opts.onEnd) opts.onEnd(opts.getVal());
    };

    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return { redraw: draw, resize };
  }

  // 1:1 RotateView canvas engine (matching com.alightcreative.widget.RotateView)
  function createRotateView(canvas, opts) {
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    let isDragging = false;
    let startAngle = 0;
    let initAngle = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round((rect.width || 180) * dpr);
      const h = Math.round((rect.height || 180) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw();
    }

    function draw() {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (!w || !h) return;

      const dpr = window.devicePixelRatio || 1;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(cx, cy) - (20 * dpr);
      if (radius <= 0) return;

      const curAngle = opts.getVal();
      const turns = Math.floor(Math.abs(curAngle) / 360);

      // 1. Background Track Circle (@color/Bl1_a30: rgba(255, 255, 255, 0.12))
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 3.5 * dpr;
      ctx.stroke();

      // 2. Active Arc (@color/C1: #00e5ff)
      if (Math.abs(curAngle) > 0.01) {
        ctx.beginPath();
        const startRad = -Math.PI / 2;
        const angleRad = (curAngle * Math.PI) / 180;
        ctx.arc(cx, cy, radius, startRad, startRad + angleRad, curAngle < 0);
        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = (turns > 0 ? 5.5 : 3.5) * dpr;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // 3. Outer needle/knob at current angle
      const headRad = -Math.PI / 2 + (curAngle * Math.PI) / 180;
      const hx = cx + radius * Math.cos(headRad);
      const hy = cy + radius * Math.sin(headRad);

      ctx.beginPath();
      ctx.arc(hx, hy, 7 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = "#00e5ff";
      ctx.shadowColor = "rgba(0, 229, 255, 0.5)";
      ctx.shadowBlur = 8 * dpr;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.beginPath();
      ctx.arc(hx, hy, 3.5 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      // 4. Center Rounded Rect Badge (@color/S9: #1e222d)
      const badgeW = 90 * dpr;
      const badgeH = 32 * dpr;
      const bx = cx - badgeW / 2;
      const by = cy - badgeH / 2;
      const bRad = 6 * dpr;

      ctx.beginPath();
      ctx.roundRect(bx, by, badgeW, badgeH, bRad);
      ctx.fillStyle = "#1e222d";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1 * dpr;
      ctx.stroke();

      // 5. Center Text (@color/Y1: #00ffa8, @color/P6: #8c93a7)
      ctx.textBaseline = "middle";

      const angleDisplay = (Math.round(curAngle * 10) / 10).toFixed(1) + "°";
      if (turns > 0) {
        const sign = curAngle < 0 ? "-" : "+";
        const turnStr = `${sign}${turns}× `;
        ctx.font = `bold ${10 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        const turnW = ctx.measureText(turnStr).width;

        ctx.font = `bold ${12 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        const remStr = `${Math.abs(Math.round((curAngle % 360) * 10) / 10).toFixed(1)}°`;
        const remW = ctx.measureText(remStr).width;

        const totalW = turnW + remW;
        const startX = cx - totalW / 2;

        ctx.textAlign = "left";
        ctx.fillStyle = "#8c93a7";
        ctx.font = `bold ${10 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        ctx.fillText(turnStr, startX, cy);

        ctx.fillStyle = "#00ffa8";
        ctx.font = `bold ${12 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        ctx.fillText(remStr, startX + turnW, cy);
      } else {
        ctx.textAlign = "center";
        ctx.font = `bold ${12 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        ctx.fillStyle = "#00ffa8";
        ctx.fillText(angleDisplay, cx, cy);
      }
    }

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    setTimeout(resize, 0);

    canvas.addEventListener("pointerdown", (e) => {
      isDragging = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
      initAngle = opts.getVal();
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const cur = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
      let diff = cur - startAngle;
      if (diff > 180) diff -= 360;
      else if (diff < -180) diff += 360;

      let newAngle = Math.round((initAngle + diff) * 10) / 10;
      opts.setVal(newAngle);
      draw();
      if (opts.onChange) opts.onChange(newAngle);
    });

    const onUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      draw();
      if (opts.onEnd) opts.onEnd(opts.getVal());
    };

    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return { redraw: draw, resize };
  }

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
        railImgKf.src = activeHasKf ? "./icons/ic_keyframe_del.svg" : "./icons/ac_ic_add_keyframe.svg";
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

  let activeEditPointsLayer = null;
  let editPointsSnapBefore = null;
  let epPoints = [];
  let epIsClosed = true;
  let epActiveIdx = 0;
  let epIsKeyframeMode = false;
  let epOverlayEl = null;

  function openEditPoints(layer) {
    if (!layer) return;
    activeEditPointsLayer = layer;
    editPointsSnapBefore = I.sceneSnapshot ? I.sceneSnapshot() : null;

    if (layer.path && layer.path.commands && layer.path.commands.length) {
      const parsed = commandsToPoints(layer.path.commands);
      epPoints = parsed.points;
      epIsClosed = parsed.isClosed;
    } else {
      const def = defaultPointsForLayer(layer);
      epPoints = def.points;
      epIsClosed = def.isClosed;
      applyPointsToLayer();
    }
    epActiveIdx = 0;
    epIsKeyframeMode = false;

    const navDefault = document.getElementById("am-navbar-default");
    const navElem = document.getElementById("am-navbar-element");
    const navLiveShape = document.getElementById("am-navbar-liveshape");
    const navEditPoints = document.getElementById("am-navbar-editpoints");
    const elemPanel = document.getElementById("am-element-edit-panel");
    const subpanel = document.getElementById("am-subpanel-container");
    const liveShapePanel = document.getElementById("am-liveshape-panel");
    const editPointsPanel = document.getElementById("am-editpoints-panel");

    if (navDefault) navDefault.style.display = "none";
    if (navElem) navElem.style.display = "none";
    if (navLiveShape) navLiveShape.style.display = "none";
    if (navEditPoints) navEditPoints.style.display = "flex";
    if (elemPanel) elemPanel.style.display = "none";
    if (subpanel) subpanel.classList.remove("open");
    if (liveShapePanel) liveShapePanel.classList.remove("open");
    if (editPointsPanel) editPointsPanel.classList.add("open");

    updateEditPointsUI();
    initEditPointsCanvasOverlay();
    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
  }

  function applyPointsToLayer() {
    if (!activeEditPointsLayer || !epPoints.length) return;
    const cmds = pointsToCommands(epPoints, epIsClosed);
    const bounds = computePathBounds(cmds);
    activeEditPointsLayer.path = { commands: cmds, bounds: bounds };
    activeEditPointsLayer.tag = "shape";
    if (!Array.isArray(activeEditPointsLayer.effects)) activeEditPointsLayer.effects = [];
    if (!activeEditPointsLayer.fillType) activeEditPointsLayer.fillType = "color";
    if (!activeEditPointsLayer.fillColor) activeEditPointsLayer.fillColor = [0, 1, 0.66, 1];
    delete activeEditPointsLayer.mt;
    delete activeEditPointsLayer.an;
    delete activeEditPointsLayer.tn;
    I.V = true;
    if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
  }

  function closeEditPoints(commit) {
    if (!activeEditPointsLayer) return;
    const navEditPoints = document.getElementById("am-navbar-editpoints");
    const navElem = document.getElementById("am-navbar-element");
    const editPointsPanel = document.getElementById("am-editpoints-panel");
    const elemPanel = document.getElementById("am-element-edit-panel");

    if (navEditPoints) navEditPoints.style.display = "none";
    if (editPointsPanel) editPointsPanel.classList.remove("open");
    if (uiState.currentSelectedLayer && navElem) navElem.style.display = "flex";
    if (uiState.currentSelectedLayer && elemPanel) elemPanel.style.display = "flex";

    removeEditPointsCanvasOverlay();

    if (commit) {
      applyPointsToLayer();
      if (editPointsSnapBefore && I.pushUndo) I.pushUndo(editPointsSnapBefore);
      if (I.omScheduleSave) I.omScheduleSave();
      I.V = true;
      if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
    }
    activeEditPointsLayer = null;
    editPointsSnapBefore = null;
    epPoints = [];
    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
  }

  function updateEditPointsUI() {
    const scroller = document.getElementById("am-ep-outline-scroller");
    const info = document.getElementById("am-ep-contour-info");
    const imgOpenClose = document.getElementById("am-ep-img-openclose");
    const imgCurveType = document.getElementById("am-ep-img-curvetype");
    const imgAddDel = document.getElementById("am-ep-img-adddelpoint");

    if (imgOpenClose) {
      imgOpenClose.src = epIsClosed ? "./icons/ac_ic_path_close.svg" : "./icons/ac_ic_path_open.svg";
    }
    if (imgCurveType && epPoints[epActiveIdx]) {
      imgCurveType.src = epPoints[epActiveIdx].type === "curved" ? "./icons/ac_ic_vertex_curved.svg" : "./icons/ac_ic_vertex_sharp.svg";
    }
    if (imgAddDel) {
      imgAddDel.src = epPoints.length > 3 ? "./icons/ac_ic_delete_point_filled.svg" : "./icons/ac_ic_add_point_filled.svg";
    }
    if (info) {
      info.textContent = `Titik ${epActiveIdx + 1} / ${epPoints.length}`;
    }

    if (scroller) {
      scroller.innerHTML = "";
      epPoints.forEach((pt, i) => {
        const node = document.createElement("div");
        node.className = `am-ep-point-node ${i === epActiveIdx ? "active" : ""}`;
        node.textContent = String(i + 1);
        node.addEventListener("click", () => {
          epActiveIdx = i;
          updateEditPointsUI();
          renderCanvasOverlay();
        });
        scroller.appendChild(node);
        if (i === epActiveIdx) {
          node.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      });
    }
  }

  function initEditPointsCanvasOverlay() {
    removeEditPointsCanvasOverlay();
    const stage = document.getElementById("am-preview-stage");
    if (!stage) return;
    epOverlayEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    epOverlayEl.id = "am-ep-canvas-overlay";
    epOverlayEl.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:9000;";
    stage.appendChild(epOverlayEl);
    renderCanvasOverlay();
  }

  function removeEditPointsCanvasOverlay() {
    if (epOverlayEl && epOverlayEl.parentNode) {
      epOverlayEl.parentNode.removeChild(epOverlayEl);
    }
    epOverlayEl = null;
  }

  function renderCanvasOverlay() {
    if (!epOverlayEl || !activeEditPointsLayer || !epPoints.length) return;
    epOverlayEl.innerHTML = "";

    const stage = document.getElementById("am-preview-stage");
    const canvasEl = document.getElementById("view") || (stage ? stage.querySelector("canvas") : null);
    if (!stage || !canvasEl) return;

    const cr = canvasEl.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const sceneW = (I.val && I.val.width) || 1280;
    const canvasScale = cr.width / sceneW;

    const layerX = (activeEditPointsLayer.transform && activeEditPointsLayer.transform.location && activeEditPointsLayer.transform.location.value[0]) || 0;
    const layerY = (activeEditPointsLayer.transform && activeEditPointsLayer.transform.location && activeEditPointsLayer.transform.location.value[1]) || 0;

    function toScreen(px, py) {
      return {
        x: (cr.left - sr.left) + (cr.width / 2) + (layerX + px) * canvasScale,
        y: (cr.top - sr.top) + (cr.height / 2) + (layerY + py) * canvasScale
      };
    }

    let d = "";
    epPoints.forEach((pt, i) => {
      const sp = toScreen(pt.x, pt.y);
      if (i === 0) d += `M ${sp.x} ${sp.y} `;
      else {
        const prev = epPoints[i - 1];
        if (prev.type === "curved" || pt.type === "curved") {
          const cp1 = toScreen(prev.out ? prev.out[0] : prev.x, prev.out ? prev.out[1] : prev.y);
          const cp2 = toScreen(pt.in ? pt.in[0] : pt.x, pt.in ? pt.in[1] : pt.y);
          d += `C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${sp.x} ${sp.y} `;
        } else {
          d += `L ${sp.x} ${sp.y} `;
        }
      }
    });
    if (epIsClosed && epPoints.length > 2) {
      const last = epPoints[epPoints.length - 1];
      const first = epPoints[0];
      const sp = toScreen(first.x, first.y);
      if (last.type === "curved" || first.type === "curved") {
        const cp1 = toScreen(last.out ? last.out[0] : last.x, last.out ? last.out[1] : last.y);
        const cp2 = toScreen(first.in ? first.in[0] : first.x, first.in ? first.in[1] : first.y);
        d += `C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${sp.x} ${sp.y} Z`;
      } else {
        d += `L ${sp.x} ${sp.y} Z`;
      }
    }

    const pathEl = document.createElementNS("http://www.w3.org/2000/svg", "path");
    pathEl.setAttribute("d", d);
    pathEl.setAttribute("fill", "none");
    pathEl.setAttribute("stroke", "#00ffa8");
    pathEl.setAttribute("stroke-width", "2");
    pathEl.setAttribute("stroke-dasharray", "4,3");
    epOverlayEl.appendChild(pathEl);

    const actPt = epPoints[epActiveIdx];
    if (actPt && actPt.type === "curved") {
      const sp = toScreen(actPt.x, actPt.y);
      if (actPt.in) {
        const sin = toScreen(actPt.in[0], actPt.in[1]);
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", sp.x); line.setAttribute("y1", sp.y);
        line.setAttribute("x2", sin.x); line.setAttribute("y2", sin.y);
        line.setAttribute("stroke", "#ffffff"); line.setAttribute("stroke-width", "1.5");
        epOverlayEl.appendChild(line);

        const sq = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        sq.setAttribute("x", sin.x - 4); sq.setAttribute("y", sin.y - 4);
        sq.setAttribute("width", "8"); sq.setAttribute("height", "8");
        sq.setAttribute("fill", "#00ffa8"); sq.setAttribute("stroke", "#ffffff"); sq.setAttribute("stroke-width", "1");
        sq.style.cursor = "crosshair"; sq.style.pointerEvents = "auto";
        sq.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          let sx = e.clientX, sy = e.clientY;
          function onHMove(ev) {
            const dx = (ev.clientX - sx) / canvasScale;
            const dy = (ev.clientY - sy) / canvasScale;
            sx = ev.clientX; sy = ev.clientY;
            actPt.in[0] += dx; actPt.in[1] += dy;
            applyPointsToLayer();
            renderCanvasOverlay();
          }
          function onHUp() {
            window.removeEventListener("pointermove", onHMove);
            window.removeEventListener("pointerup", onHUp);
          }
          window.addEventListener("pointermove", onHMove);
          window.addEventListener("pointerup", onHUp);
        });
        epOverlayEl.appendChild(sq);
      }
      if (actPt.out) {
        const sout = toScreen(actPt.out[0], actPt.out[1]);
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", sp.x); line.setAttribute("y1", sp.y);
        line.setAttribute("x2", sout.x); line.setAttribute("y2", sout.y);
        line.setAttribute("stroke", "#ffffff"); line.setAttribute("stroke-width", "1.5");
        epOverlayEl.appendChild(line);

        const sq = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        sq.setAttribute("x", sout.x - 4); sq.setAttribute("y", sout.y - 4);
        sq.setAttribute("width", "8"); sq.setAttribute("height", "8");
        sq.setAttribute("fill", "#00ffa8"); sq.setAttribute("stroke", "#ffffff"); sq.setAttribute("stroke-width", "1");
        sq.style.cursor = "crosshair"; sq.style.pointerEvents = "auto";
        sq.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          let sx = e.clientX, sy = e.clientY;
          function onHMove(ev) {
            const dx = (ev.clientX - sx) / canvasScale;
            const dy = (ev.clientY - sy) / canvasScale;
            sx = ev.clientX; sy = ev.clientY;
            actPt.out[0] += dx; actPt.out[1] += dy;
            applyPointsToLayer();
            renderCanvasOverlay();
          }
          function onHUp() {
            window.removeEventListener("pointermove", onHMove);
            window.removeEventListener("pointerup", onHUp);
          }
          window.addEventListener("pointermove", onHMove);
          window.addEventListener("pointerup", onHUp);
        });
        epOverlayEl.appendChild(sq);
      }
    }

    epPoints.forEach((pt, i) => {
      const sp = toScreen(pt.x, pt.y);
      const isAct = i === epActiveIdx;
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", sp.x);
      c.setAttribute("cy", sp.y);
      c.setAttribute("r", isAct ? "8" : "6");
      c.setAttribute("fill", isAct ? "#00ffa8" : "#ffffff");
      c.setAttribute("stroke", isAct ? "#ffffff" : "#11131c");
      c.setAttribute("stroke-width", "2");
      c.style.cursor = "pointer";
      c.style.pointerEvents = "auto";

      c.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        epActiveIdx = i;
        updateEditPointsUI();
        renderCanvasOverlay();

        let sx = e.clientX, sy = e.clientY;
        function onPointMove(ev) {
          const dx = (ev.clientX - sx) / canvasScale;
          const dy = (ev.clientY - sy) / canvasScale;
          sx = ev.clientX; sy = ev.clientY;
          pt.x += dx; pt.y += dy;
          if (pt.in) { pt.in[0] += dx; pt.in[1] += dy; }
          if (pt.out) { pt.out[0] += dx; pt.out[1] += dy; }
          applyPointsToLayer();
          renderCanvasOverlay();
        }
        function onPointUp() {
          window.removeEventListener("pointermove", onPointMove);
          window.removeEventListener("pointerup", onPointUp);
        }
        window.addEventListener("pointermove", onPointMove);
        window.addEventListener("pointerup", onPointUp);
      });
      epOverlayEl.appendChild(c);
    });
  }


registerUiAction('openLiveShape', openLiveShape);
registerUiAction('closeLiveShape', closeLiveShape);
registerUiAction('openEditPoints', openEditPoints);
registerUiAction('closeEditPoints', closeEditPoints);
export { openLiveShape, closeLiveShape, openEditPoints, closeEditPoints, renderLiveShapeSettings };

export const liveShapeState = {
  get activeLiveShapeLayer() { return activeLiveShapeLayer; },
  set activeLiveShapeLayer(v) { activeLiveShapeLayer = v; },
  get isShapeRatioLocked() { return isShapeRatioLocked; },
  set isShapeRatioLocked(v) { isShapeRatioLocked = v; },
  get isShapeFromCenter() { return isShapeFromCenter; },
  set isShapeFromCenter(v) { isShapeFromCenter = v; },
  get activeEditPointsLayer() { return activeEditPointsLayer; },
  set activeEditPointsLayer(v) { activeEditPointsLayer = v; },
  get epPoints() { return epPoints; },
  set epPoints(v) { epPoints = v; },
  get epIsClosed() { return epIsClosed; },
  set epIsClosed(v) { epIsClosed = v; },
  get epActiveIdx() { return epActiveIdx; },
  set epActiveIdx(v) { epActiveIdx = v; },
  get epIsKeyframeMode() { return epIsKeyframeMode; },
  set epIsKeyframeMode(v) { epIsKeyframeMode = v; }
};
export {
  computePathBounds,
  commandsToPoints,
  createValueSpinner,
  createRotateView,
  removeEditPointsCanvasOverlay,
  applyPointsToLayer,
  updateEditPointsUI,
  renderCanvasOverlay
};
