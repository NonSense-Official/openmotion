import { mcInternal, uiState, registerUiAction, callUiAction } from './ui-store.js';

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
    const st = (layer.shapeType || '').replace('com.motioncraft.shapes.', '').replace('.', '');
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
        const secondaryCanvasCtx = a1 + Math.PI / count;
        pts.push({ x: Math.round(innerR * Math.cos(secondaryCanvasCtx)), y: Math.round(innerR * Math.sin(secondaryCanvasCtx)), type: 'corner', in: null, out: null });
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
    editPointsSnapBefore = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;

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

    const navDefault = document.getElementById("mc-navbar-default");
    const navElem = document.getElementById("mc-navbar-element");
    const navLiveShape = document.getElementById("mc-navbar-liveshape");
    const navEditPoints = document.getElementById("mc-navbar-editpoints");
    const elemPanel = document.getElementById("mc-element-edit-panel");
    const subpanel = document.getElementById("mc-subpanel-container");
    const liveShapePanel = document.getElementById("mc-liveshape-panel");
    const editPointsPanel = document.getElementById("mc-editpoints-panel");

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
    mcInternal.isDirty = true;
    if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }

  function closeEditPoints(commit) {
    if (!activeEditPointsLayer) return;
    const navEditPoints = document.getElementById("mc-navbar-editpoints");
    const navElem = document.getElementById("mc-navbar-element");
    const editPointsPanel = document.getElementById("mc-editpoints-panel");
    const elemPanel = document.getElementById("mc-element-edit-panel");

    if (navEditPoints) navEditPoints.style.display = "none";
    if (editPointsPanel) editPointsPanel.classList.remove("open");
    if (uiState.currentSelectedLayer && navElem) navElem.style.display = "flex";
    if (uiState.currentSelectedLayer && elemPanel) elemPanel.style.display = "flex";

    removeEditPointsCanvasOverlay();

    if (commit) {
      applyPointsToLayer();
      if (editPointsSnapBefore && mcInternal.pushUndo) mcInternal.pushUndo(editPointsSnapBefore);
      if (mcInternal.mcScheduleSave) mcInternal.mcScheduleSave();
      mcInternal.isDirty = true;
      if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
    }
    activeEditPointsLayer = null;
    editPointsSnapBefore = null;
    epPoints = [];
    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
  }

  function updateEditPointsUI() {
    const scroller = document.getElementById("mc-ep-outline-scroller");
    const info = document.getElementById("mc-ep-contour-info");
    const imgOpenClose = document.getElementById("mc-ep-img-openclose");
    const imgCurveType = document.getElementById("mc-ep-img-curvetype");
    const imgAddDel = document.getElementById("mc-ep-img-adddelpoint");

    if (imgOpenClose) {
      imgOpenClose.src = epIsClosed ? "./icons/mc_path_close.svg" : "./icons/mc_path_open.svg";
    }
    if (imgCurveType && epPoints[epActiveIdx]) {
      imgCurveType.src = epPoints[epActiveIdx].type === "curved" ? "./icons/mc_vertex_curved.svg" : "./icons/mc_vertex_sharp.svg";
    }
    if (imgAddDel) {
      imgAddDel.src = epPoints.length > 3 ? "./icons/mc_delete_point_filled.svg" : "./icons/mc_add_point_filled.svg";
    }
    if (info) {
      info.textContent = `Titik ${epActiveIdx + 1} / ${epPoints.length}`;
    }

    if (scroller) {
      scroller.innerHTML = "";
      epPoints.forEach((pt, i) => {
        const node = document.createElement("div");
        node.className = `mc-ep-point-node ${i === epActiveIdx ? "active" : ""}`;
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
    const stage = document.getElementById("mc-preview-stage");
    if (!stage) return;
    epOverlayEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    epOverlayEl.id = "mc-ep-canvas-overlay";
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

    const stage = document.getElementById("mc-preview-stage");
    const canvasEl = document.getElementById("view") || (stage ? stage.querySelector("canvas") : null);
    if (!stage || !canvasEl) return;

    const cr = canvasEl.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const sceneW = (mcInternal.activeScene && mcInternal.activeScene.width) || 1280;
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

export const editPointsState = {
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

registerUiAction('openEditPoints', openEditPoints);
registerUiAction('closeEditPoints', closeEditPoints);
export {
  computePathBounds, pointsToCommands, commandsToPoints, defaultPointsForLayer,
  openEditPoints, applyPointsToLayer, closeEditPoints, updateEditPointsUI,
  initEditPointsCanvasOverlay, removeEditPointsCanvasOverlay, renderCanvasOverlay
};
