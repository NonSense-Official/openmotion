import { computePathBounds, commandsToPoints } from './live-shape.js';
import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction } from './ui-store.js';

  const DRAWING_WIDTH_TABLE = [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    22, 24, 26, 28, 30, 33, 36, 40, 45, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 250, 300
  ];
  const DRAWING_PRESET_COLORS = [
    "#ffffff", "#00ffa8", "#00c2ff", "#ffcc00", "#ff3b30", "#af52de", "#5856d6", "#191a1c"
  ];

  let activeDrawingLayer = null;
  let drawingStrokes = [];
  let drawingRedoStrokes = [];
  let currentDrawTool = "pen";
  let currentStrokeWidthIndex = 11;
  let currentStrokeWidth = 12;
  let currentSmoothing = 35;
  let currentDrawColor = "#00ffa8";
  let activeDrawingCanvas = null;
  let activeDrawingCtx = null;
  let currentStroke = null;
  let isPointerDownOnDrawing = false;
  let drawingUIInitialized = false;

  function rdpPoints(points, epsilon) {
    if (!points || points.length <= 2) return points || [];
    let maxDist = 0;
    let index = 0;
    const p1 = points[0];
    const p2 = points[points.length - 1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenSq = dx * dx + dy * dy;

    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i];
      let dist;
      if (lenSq === 0) {
        dist = Math.hypot(p.x - p1.x, p.y - p1.y);
      } else {
        const u = Math.max(0, Math.min(1, ((p.x - p1.x) * dx + (p.y - p1.y) * dy) / lenSq));
        dist = Math.hypot(p.x - (p1.x + u * dx), p.y - (p1.y + u * dy));
      }
      if (dist > maxDist) {
        maxDist = dist;
        index = i;
      }
    }
    if (maxDist > epsilon) {
      const left = rdpPoints(points.slice(0, index + 1), epsilon);
      const right = rdpPoints(points.slice(index), epsilon);
      return left.slice(0, -1).concat(right);
    }
    return [p1, p2];
  }

  function pointsToSmoothCommands(pts, isClosed) {
    if (!pts || !pts.length) return [];
    if (pts.length === 1) {
      return [['M', pts[0].x, pts[0].y], ['L', pts[0].x + 0.1, pts[0].y]];
    }
    if (pts.length === 2) {
      return [['M', pts[0].x, pts[0].y], ['L', pts[1].x, pts[1].y]];
    }
    const cmds = [['M', pts[0].x, pts[0].y]];
    const n = pts.length;
    const maxIdx = isClosed ? n : n - 1;
    for (let i = 0; i < maxIdx; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];

      const cp1x = p1.x + (p2.x - (isClosed ? p0.x : (i === 0 ? p1.x : p0.x))) / 6;
      const cp1y = p1.y + (p2.y - (isClosed ? p0.y : (i === 0 ? p1.y : p0.y))) / 6;
      const cp2x = p2.x - ((isClosed ? p3.x : (i + 1 === n - 1 ? p2.x : p3.x)) - p1.x) / 6;
      const cp2y = p2.y - ((isClosed ? p3.y : (i + 1 === n - 1 ? p2.y : p3.y)) - p1.y) / 6;

      cmds.push([
        'C',
        Math.round(cp1x * 100) / 100, Math.round(cp1y * 100) / 100,
        Math.round(cp2x * 100) / 100, Math.round(cp2y * 100) / 100,
        Math.round(p2.x * 100) / 100, Math.round(p2.y * 100) / 100
      ]);
    }
    if (isClosed) cmds.push(['Z']);
    return cmds;
  }

  function screenToSceneDraw(e) {
    const stage = document.getElementById("mc-preview-stage");
    const canvasEl = document.getElementById("view") || (stage ? stage.querySelector("canvas") : null);
    if (!stage || !canvasEl) return { x: 0, y: 0, p: 0.5 };
    const cr = canvasEl.getBoundingClientRect();
    const sceneW = (mcInternal.activeScene && mcInternal.activeScene.width) || 1280;
    const canvasScale = cr.width / sceneW;
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height / 2;
    const p = typeof e.pressure === "number" && e.pressure > 0 ? e.pressure : 0.5;
    return {
      x: (e.clientX - cx) / canvasScale,
      y: (e.clientY - cy) / canvasScale,
      p
    };
  }

  function sceneToScreenDraw(px, py) {
    const stage = document.getElementById("mc-preview-stage");
    const canvasEl = document.getElementById("view") || (stage ? stage.querySelector("canvas") : null);
    if (!stage || !canvasEl) return { x: 0, y: 0, scale: 1 };
    const cr = canvasEl.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const sceneW = (mcInternal.activeScene && mcInternal.activeScene.width) || 1280;
    const canvasScale = cr.width / sceneW;
    const cx = (cr.left - sr.left) + (cr.width / 2);
    const cy = (cr.top - sr.top) + (cr.height / 2);
    return {
      x: cx + px * canvasScale,
      y: cy + py * canvasScale,
      scale: canvasScale
    };
  }

  function resizeDrawingCanvas() {
    if (!activeDrawingCanvas) return;
    const stage = document.getElementById("mc-preview-stage");
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    activeDrawingCanvas.width = Math.round(rect.width * dpr);
    activeDrawingCanvas.height = Math.round(rect.height * dpr);
    activeDrawingCanvas.style.width = rect.width + "px";
    activeDrawingCanvas.style.height = rect.height + "px";
    activeDrawingCtx = activeDrawingCanvas.getContext("2d");
    activeDrawingCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderAllStrokesToCanvas();
  }

  function drawSingleStroke(ctx, s) {
    if (!s || !s.points || s.points.length === 0) return;
    const pts = s.points;
    const sp0 = sceneToScreenDraw(pts[0].x, pts[0].y);
    const scale = sp0.scale;
    const strokeWidth = Math.max(1, s.width * scale);

    ctx.save();
    if (s.tool === "fill") {
      ctx.beginPath();
      ctx.moveTo(sp0.x, sp0.y);
      for (let i = 1; i < pts.length; i++) {
        const sp = sceneToScreenDraw(pts[i].x, pts[i].y);
        ctx.lineTo(sp.x, sp.y);
      }
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1, strokeWidth * 0.5);
      ctx.stroke();
    } else if (s.tool === "brush") {
      const count = pts.length;
      if (count === 1) {
        ctx.beginPath();
        const r = (strokeWidth * (pts[0].p || 0.5)) / 2;
        ctx.arc(sp0.x, sp0.y, Math.max(1, r), 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
      } else {
        const scrPts = pts.map(p => {
          const sp = sceneToScreenDraw(p.x, p.y);
          return { x: sp.x, y: sp.y, p: p.p || 0.5 };
        });
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const p = scrPts[i];
          const prev = scrPts[Math.max(0, i - 1)];
          const next = scrPts[Math.min(count - 1, i + 1)];
          let dx = next.x - prev.x;
          let dy = next.y - prev.y;
          const dist = Math.hypot(dx, dy) || 1;
          dx /= dist;
          dy /= dist;
          const halfW = (strokeWidth * p.p) / 2;
          const nx = -dy * halfW;
          const ny = dx * halfW;
          if (i === 0) ctx.moveTo(p.x + nx, p.y + ny);
          else ctx.lineTo(p.x + nx, p.y + ny);
        }
        for (let i = count - 1; i >= 0; i--) {
          const p = scrPts[i];
          const prev = scrPts[Math.max(0, i - 1)];
          const next = scrPts[Math.min(count - 1, i + 1)];
          let dx = next.x - prev.x;
          let dy = next.y - prev.y;
          const dist = Math.hypot(dx, dy) || 1;
          dx /= dist;
          dy /= dist;
          const halfW = (strokeWidth * p.p) / 2;
          const nx = -dy * halfW;
          const ny = dx * halfW;
          ctx.lineTo(p.x - nx, p.y - ny);
        }
        ctx.closePath();
        ctx.fillStyle = s.color;
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (pts.length === 1) {
        ctx.arc(sp0.x, sp0.y, Math.max(0.5, strokeWidth / 4), 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
      } else if (pts.length === 2) {
        const sp1 = sceneToScreenDraw(pts[1].x, pts[1].y);
        ctx.moveTo(sp0.x, sp0.y);
        ctx.lineTo(sp1.x, sp1.y);
        ctx.stroke();
      } else {
        const scrPts = pts.map(p => sceneToScreenDraw(p.x, p.y));
        ctx.moveTo(scrPts[0].x, scrPts[0].y);
        for (let i = 1; i < scrPts.length - 1; i++) {
          const midX = (scrPts[i].x + scrPts[i + 1].x) / 2;
          const midY = (scrPts[i].y + scrPts[i + 1].y) / 2;
          ctx.quadraticCurveTo(scrPts[i].x, scrPts[i].y, midX, midY);
        }
        const last = scrPts[scrPts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function renderAllStrokesToCanvas() {
    if (!activeDrawingCtx || !activeDrawingCanvas) return;
    const dpr = window.devicePixelRatio || 1;
    activeDrawingCtx.save();
    activeDrawingCtx.setTransform(1, 0, 0, 1, 0, 0);
    activeDrawingCtx.clearRect(0, 0, activeDrawingCanvas.width, activeDrawingCanvas.height);
    activeDrawingCtx.restore();

    for (const s of drawingStrokes) {
      drawSingleStroke(activeDrawingCtx, s);
    }
    if (currentStroke) {
      drawSingleStroke(activeDrawingCtx, currentStroke);
    }
  }

  function updateDrawingUndoRedoButtons() {
    const btnUndo = document.getElementById("mc-btn-draw-undo");
    const btnRedo = document.getElementById("mc-btn-draw-redo");
    if (btnUndo) btnUndo.disabled = drawingStrokes.length === 0;
    if (btnRedo) btnRedo.disabled = drawingRedoStrokes.length === 0;
  }

  function eraseStrokesNear(pt) {
    const radius = Math.max(12, currentStrokeWidth / 2);
    let erased = false;
    for (let i = drawingStrokes.length - 1; i >= 0; i--) {
      const s = drawingStrokes[i];
      const threshold = radius + (s.width || 0) / 2;
      for (const p of s.points) {
        if (Math.hypot(p.x - pt.x, p.y - pt.y) <= threshold) {
          drawingRedoStrokes.push(drawingStrokes.splice(i, 1)[0]);
          erased = true;
          break;
        }
      }
    }
    if (erased) {
      updateDrawingUndoRedoButtons();
      renderAllStrokesToCanvas();
    }
  }

  function initDrawingCanvas() {
    removeDrawingCanvas();
    const stage = document.getElementById("mc-preview-stage");
    if (!stage) return;
    activeDrawingCanvas = document.createElement("canvas");
    activeDrawingCanvas.id = "mc-drawing-canvas";
    stage.appendChild(activeDrawingCanvas);

    resizeDrawingCanvas();
    window.addEventListener("resize", resizeDrawingCanvas);

    activeDrawingCanvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      activeDrawingCanvas.setPointerCapture(e.pointerId);
      isPointerDownOnDrawing = true;
      const pt = screenToSceneDraw(e);

      if (currentDrawTool === "eraser") {
        eraseStrokesNear(pt);
        return;
      }

      currentStroke = {
        tool: currentDrawTool,
        color: currentDrawColor,
        width: currentStrokeWidth,
        smoothing: currentSmoothing,
        points: [pt]
      };
      renderAllStrokesToCanvas();
    });

    activeDrawingCanvas.addEventListener("pointermove", (e) => {
      if (!isPointerDownOnDrawing) return;
      e.preventDefault();
      e.stopPropagation();
      const pt = screenToSceneDraw(e);

      if (currentDrawTool === "eraser") {
        eraseStrokesNear(pt);
        return;
      }

      if (!currentStroke) return;
      const last = currentStroke.points[currentStroke.points.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.0) return;
      currentStroke.points.push(pt);
      renderAllStrokesToCanvas();
    });

    const onPointerEnd = (e) => {
      if (!isPointerDownOnDrawing) return;
      isPointerDownOnDrawing = false;
      try {
        activeDrawingCanvas.releasePointerCapture(e.pointerId);
      } catch {}

      if (currentDrawTool === "eraser") {
        currentStroke = null;
        return;
      }

      if (currentStroke && currentStroke.points && currentStroke.points.length > 0) {
        if (currentSmoothing > 0 && currentStroke.points.length > 2) {
          const eps = 0.5 + (currentSmoothing / 100) * 3.5;
          currentStroke.points = rdpPoints(currentStroke.points, eps);
        }
        drawingStrokes.push(currentStroke);
        drawingRedoStrokes = [];
        updateDrawingUndoRedoButtons();
      }
      currentStroke = null;
      renderAllStrokesToCanvas();
    };

    activeDrawingCanvas.addEventListener("pointerup", onPointerEnd);
    activeDrawingCanvas.addEventListener("pointercancel", onPointerEnd);
  }

  function removeDrawingCanvas() {
    if (activeDrawingCanvas && activeDrawingCanvas.parentNode) {
      activeDrawingCanvas.parentNode.removeChild(activeDrawingCanvas);
    }
    activeDrawingCanvas = null;
    activeDrawingCtx = null;
    window.removeEventListener("resize", resizeDrawingCanvas);
  }

  function initDrawingUI() {
    if (drawingUIInitialized) return;
    drawingUIInitialized = true;

    const btnBack = document.getElementById("mc-btn-drawing-back");
    const btnDone = document.getElementById("mc-btn-draw-done");
    const btnUndo = document.getElementById("mc-btn-draw-undo");
    const btnRedo = document.getElementById("mc-btn-draw-redo");

    if (btnBack) {
      btnBack.addEventListener("click", () => {
        if (drawingStrokes.length > 0) finishDrawingAndCommit();
        else closeDrawingMode(false);
      });
    }

    if (btnDone) {
      btnDone.addEventListener("click", finishDrawingAndCommit);
    }

    if (btnUndo) {
      btnUndo.addEventListener("click", () => {
        if (drawingStrokes.length > 0) {
          drawingRedoStrokes.push(drawingStrokes.pop());
          updateDrawingUndoRedoButtons();
          renderAllStrokesToCanvas();
        }
      });
    }

    if (btnRedo) {
      btnRedo.addEventListener("click", () => {
        if (drawingRedoStrokes.length > 0) {
          drawingStrokes.push(drawingRedoStrokes.pop());
          updateDrawingUndoRedoButtons();
          renderAllStrokesToCanvas();
        }
      });
    }

    const sizeSlider = document.getElementById("mc-draw-size-slider");
    const sizeBadge = document.getElementById("mc-draw-size-badge");
    if (sizeSlider && sizeBadge) {
      sizeSlider.addEventListener("input", () => {
        currentStrokeWidthIndex = parseInt(sizeSlider.value, 10);
        currentStrokeWidth = DRAWING_WIDTH_TABLE[currentStrokeWidthIndex] || 12;
        sizeBadge.textContent = `${currentStrokeWidth} px`;
      });
    }

    const smoothSlider = document.getElementById("mc-draw-smooth-slider");
    const smoothBadge = document.getElementById("mc-draw-smooth-badge");
    if (smoothSlider && smoothBadge) {
      smoothSlider.addEventListener("input", () => {
        currentSmoothing = parseInt(smoothSlider.value, 10);
        smoothBadge.textContent = `${currentSmoothing}%`;
      });
    }

    const toolBtns = [
      { id: "mc-draw-tool-pen", tool: "pen" },
      { id: "mc-draw-tool-brush", tool: "brush" },
      { id: "mc-draw-tool-fill", tool: "fill" },
      { id: "mc-draw-tool-eraser", tool: "eraser" }
    ];

    toolBtns.forEach(({ id, tool }) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener("click", () => {
          currentDrawTool = tool;
          toolBtns.forEach(t => {
            const b = document.getElementById(t.id);
            if (b) b.classList.toggle("active", t.tool === tool);
          });
        });
      }
    });

    const swatchesContainer = document.getElementById("mc-draw-swatches");
    const colorPicker = document.getElementById("mc-draw-color-picker");

    if (swatchesContainer) {
      swatchesContainer.innerHTML = "";
      DRAWING_PRESET_COLORS.forEach(c => {
        const sw = document.createElement("div");
        sw.className = "mc-draw-swatch" + (c === currentDrawColor ? " active" : "");
        sw.style.backgroundColor = c;
        sw.dataset.color = c;
        sw.addEventListener("click", () => {
          currentDrawColor = c;
          swatchesContainer.querySelectorAll(".mc-draw-swatch").forEach(s => s.classList.remove("active"));
          sw.classList.add("active");
          if (colorPicker) colorPicker.value = c;
        });
        swatchesContainer.appendChild(sw);
      });
    }

    if (colorPicker) {
      colorPicker.addEventListener("input", (e) => {
        currentDrawColor = e.target.value;
        if (swatchesContainer) {
          swatchesContainer.querySelectorAll(".mc-draw-swatch").forEach(s => {
            s.classList.toggle("active", s.dataset.color.toLowerCase() === currentDrawColor.toLowerCase());
          });
        }
      });
    }
  }

  function openDrawingMode(existingLayer) {
    initDrawingUI();
    activeDrawingLayer = existingLayer || null;
    drawingStrokes = [];
    drawingRedoStrokes = [];
    currentStroke = null;

    if (existingLayer && Array.isArray(existingLayer.strokes)) {
      drawingStrokes = existingLayer.strokes.map(s => ({
        tool: s.type || "pen",
        color: typeof s.color === "string" ? s.color : "#00ffa8",
        width: s.width || 12,
        smoothing: 35,
        points: (s.points || []).map(p => ({ x: p[0], y: p[1], p: p[2] != null ? p[2] : 0.5 }))
      }));
    }

    const navDefault = document.getElementById("mc-navbar-default");
    const navElem = document.getElementById("mc-navbar-element");
    const navLiveShape = document.getElementById("mc-navbar-liveshape");
    const navEditPoints = document.getElementById("mc-navbar-editpoints");
    const navDrawing = document.getElementById("mc-navbar-drawing");
    const tlView = document.getElementById("mc-timeline-view");
    const elemPanel = document.getElementById("mc-element-edit-panel");
    const liveShapePanel = document.getElementById("mc-liveshape-panel");
    const editPointsPanel = document.getElementById("mc-editpoints-panel");
    const drawPanel = document.getElementById("mc-drawing-panel");
    const subpanel = document.getElementById("mc-subpanel-container");

    if (navDefault) navDefault.style.display = "none";
    if (navElem) navElem.style.display = "none";
    if (navLiveShape) navLiveShape.style.display = "none";
    if (navEditPoints) navEditPoints.style.display = "none";
    if (navDrawing) navDrawing.style.display = "flex";

    if (tlView) tlView.style.display = "none";
    if (elemPanel) elemPanel.style.display = "none";
    if (subpanel) subpanel.classList.remove("open");
    if (liveShapePanel) liveShapePanel.classList.remove("open");
    if (editPointsPanel) editPointsPanel.classList.remove("open");
    if (drawPanel) drawPanel.classList.add("open");

    callUiAction('closeAddPopup', );
    initDrawingCanvas();
    updateDrawingUndoRedoButtons();
    renderAllStrokesToCanvas();
  }

  function closeDrawingMode(commit) {
    const navDefault = document.getElementById("mc-navbar-default");
    const navElem = document.getElementById("mc-navbar-element");
    const navDrawing = document.getElementById("mc-navbar-drawing");
    const drawPanel = document.getElementById("mc-drawing-panel");
    const elemPanel = document.getElementById("mc-element-edit-panel");
    const tlView = document.getElementById("mc-timeline-view");

    if (navDrawing) navDrawing.style.display = "none";
    if (drawPanel) drawPanel.classList.remove("open");

    removeDrawingCanvas();

    if (uiState.currentSelectedLayer) {
      if (navElem) navElem.style.display = "flex";
      if (elemPanel) elemPanel.style.display = "flex";
    } else {
      if (navDefault) navDefault.style.display = "flex";
      if (tlView) tlView.style.display = "flex";
    }

    activeDrawingLayer = null;
    drawingStrokes = [];
    drawingRedoStrokes = [];
    currentStroke = null;
  }

  function finishDrawingAndCommit() {
    if (!drawingStrokes || drawingStrokes.length === 0) {
      closeDrawingMode(false);
      return;
    }

    const mcInternal = window.__MC_INTERNAL;
    if (!mcInternal || !mcInternal.activeScene) {
      closeDrawingMode(false);
      return;
    }
    const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;

    let allCommands = [];
    let isAnyFill = false;

    for (const stroke of drawingStrokes) {
      if (!stroke.points || stroke.points.length === 0) continue;
      if (stroke.tool === "fill") isAnyFill = true;

      const eps = 0.5 + (stroke.smoothing / 100) * 3.5;
      const simplified = rdpPoints(stroke.points, eps);
      const isClosed = stroke.tool === "fill";
      const strokeCmds = pointsToSmoothCommands(simplified, isClosed);
      allCommands = allCommands.concat(strokeCmds);
    }

    if (allCommands.length === 0) {
      closeDrawingMode(false);
      return;
    }

    const rawBounds = computePathBounds(allCommands);
    const cx = rawBounds.cx;
    const cy = rawBounds.cy;

    const centeredCmds = allCommands.map(cmd => {
      const type = cmd[0];
      if (type === 'M' || type === 'L') {
        return [type, Math.round((cmd[1] - cx) * 100) / 100, Math.round((cmd[2] - cy) * 100) / 100];
      } else if (type === 'C') {
        return [
          'C',
          Math.round((cmd[1] - cx) * 100) / 100, Math.round((cmd[2] - cy) * 100) / 100,
          Math.round((cmd[3] - cx) * 100) / 100, Math.round((cmd[4] - cy) * 100) / 100,
          Math.round((cmd[5] - cx) * 100) / 100, Math.round((cmd[6] - cy) * 100) / 100
        ];
      }
      return cmd;
    });

    const centeredBounds = computePathBounds(centeredCmds);
    const parsed = commandsToPoints(centeredCmds);

    const lastStroke = drawingStrokes[drawingStrokes.length - 1];
    const strokeColor = lastStroke ? lastStroke.color : currentDrawColor;
    const strokeWidth = lastStroke ? lastStroke.width : currentStrokeWidth;

    const layerCount = mcInternal.activeScene.layers ? mcInternal.activeScene.layers.length : 0;
    const newLayer = {
      id: "vector_" + Date.now().toString(36),
      tag: "shape",
      shapeType: "vector",
      label: "Gambar Vektor " + (layerCount + 1),
      startTime: mcInternal.playheadTimeMs || 0,
      endTime: (mcInternal.playheadTimeMs || 0) + 3000,
      path: {
        commands: centeredCmds,
        bounds: centeredBounds
      },
      points: parsed.points,
      strokes: drawingStrokes.map(s => ({
        type: s.tool,
        color: s.color,
        width: s.width,
        points: s.points.map(p => [
          Math.round((p.x - cx) * 100) / 100,
          Math.round((p.y - cy) * 100) / 100,
          p.p != null ? Math.round(p.p * 100) / 100 : 1
        ])
      })),
      pathStroke: {
        enabled: !isAnyFill,
        size: strokeWidth,
        color: strokeColor,
        cap: "round",
        direction: "centered"
      },
      fillType: isAnyFill ? "color" : "none",
      fillColor: strokeColor,
      color: strokeColor,
      transform: {
        location: { value: [Math.round(cx), Math.round(cy), 0], kfs: [] },
        scale: { value: [100, 100], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      effects: []
    };

    if (mcInternal.activeScene.layers) {
      mcInternal.activeScene.layers.push(newLayer);
      if (snap && mcInternal.pushUndo) mcInternal.pushUndo(snap);
      mcInternal.isDirty = true;
      if (mcInternal.renderTimeline) mcInternal.renderTimeline();
      if (mcInternal.selectLayer) mcInternal.selectLayer(newLayer);
      if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
    }

    uiState.currentSelectedLayer = newLayer;
    closeDrawingMode(true);
    if (typeof window.mcOnLayerSelected === "function") {
      window.mcOnLayerSelected(newLayer);
    }
  }

  window.openDrawingMode = openDrawingMode;
  if (window.__MC_INTERNAL) window.__MC_INTERNAL.openDrawingMode = openDrawingMode;

registerUiAction('openDrawingMode', openDrawingMode);
export { initDrawingUI, openDrawingMode, closeDrawingMode };
