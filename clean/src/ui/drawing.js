import { computePathBounds, commandsToPoints } from './live-shape.js';
import { mcInternal, uiState, registerUiAction, callUiAction } from './ui-store.js';

const STROKE_WIDTHS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  22, 24, 26, 28, 30, 33, 36, 40, 45, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 250, 300,
];
const SWATCH_COLORS = ['#ffffff', '#00ffa8', '#00c2ff', '#ffcc00', '#ff3b30', '#af52de', '#5856d6', '#191a1c'];
const TOOL_BUTTONS = [
  ['mc-draw-tool-pen', 'pen'],
  ['mc-draw-tool-brush', 'brush'],
  ['mc-draw-tool-fill', 'fill'],
  ['mc-draw-tool-eraser', 'eraser'],
];

const drawing = {
  sourceLayer: null,
  strokes: [],
  redoStack: [],
  tool: 'pen',
  widthIndex: 11,
  width: 12,
  smoothing: 35,
  color: '#00ffa8',
  surface: null,
  context: null,
  inProgress: null,
  pointerActive: false,
  controlsReady: false,
};

const byId = (id) => document.getElementById(id);
const rounded = (value) => Math.round(value * 100) / 100;

function simplifyPolyline(points, tolerance) {
  if (!points || points.length <= 2) return points || [];
  const start = points[0];
  const end = points[points.length - 1];
  const spanX = end.x - start.x;
  const spanY = end.y - start.y;
  const spanLengthSquared = spanX * spanX + spanY * spanY;
  let farthestIndex = 0;
  let farthestDistance = 0;
  for (let index = 1; index < points.length - 1; index += 1) {
    const point = points[index];
    let distance;
    if (spanLengthSquared === 0) {
      distance = Math.hypot(point.x - start.x, point.y - start.y);
    } else {
      const projection = Math.max(0, Math.min(1,
        ((point.x - start.x) * spanX + (point.y - start.y) * spanY) / spanLengthSquared));
      distance = Math.hypot(
        point.x - (start.x + projection * spanX),
        point.y - (start.y + projection * spanY),
      );
    }
    if (distance > farthestDistance) {
      farthestDistance = distance;
      farthestIndex = index;
    }
  }
  if (farthestDistance <= tolerance) return [start, end];
  const before = simplifyPolyline(points.slice(0, farthestIndex + 1), tolerance);
  const after = simplifyPolyline(points.slice(farthestIndex), tolerance);
  return before.slice(0, -1).concat(after);
}

function smoothingTolerance(amount) {
  return 0.5 + (amount / 100) * 3.5;
}

function polylineToPathCommands(points, closed) {
  if (!points || points.length === 0) return [];
  const [first] = points;
  if (points.length === 1) return [['M', first.x, first.y], ['L', first.x + 0.1, first.y]];
  if (points.length === 2) return [['M', first.x, first.y], ['L', points[1].x, points[1].y]];

  const commands = [['M', first.x, first.y]];
  const count = points.length;
  const segments = closed ? count : count - 1;
  const at = (index) => points[(index + count) % count];
  for (let index = 0; index < segments; index += 1) {
    const previous = at(index - 1);
    const current = at(index);
    const next = at(index + 1);
    const following = at(index + 2);
    const beforeCurrent = closed || index > 0 ? previous : current;
    const afterNext = closed || index + 1 < count - 1 ? following : next;
    commands.push([
      'C',
      rounded(current.x + (next.x - beforeCurrent.x) / 6),
      rounded(current.y + (next.y - beforeCurrent.y) / 6),
      rounded(next.x - (afterNext.x - current.x) / 6),
      rounded(next.y - (afterNext.y - current.y) / 6),
      rounded(next.x),
      rounded(next.y),
    ]);
  }
  if (closed) commands.push(['Z']);
  return commands;
}

function stageGeometry() {
  const stage = byId('mc-preview-stage');
  const preview = byId('view') || (stage ? stage.querySelector('canvas') : null);
  if (!stage || !preview) return null;
  const previewRect = preview.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const sceneWidth = (mcInternal.activeScene && mcInternal.activeScene.width) || 1280;
  return {
    previewRect,
    stageRect,
    scale: previewRect.width / sceneWidth,
  };
}

function pointerToScene(event) {
  const geometry = stageGeometry();
  if (!geometry) return { x: 0, y: 0, p: 0.5 };
  const { previewRect, scale } = geometry;
  return {
    x: (event.clientX - (previewRect.left + previewRect.width / 2)) / scale,
    y: (event.clientY - (previewRect.top + previewRect.height / 2)) / scale,
    p: typeof event.pressure === 'number' && event.pressure > 0 ? event.pressure : 0.5,
  };
}

function sceneToStage(x, y) {
  const geometry = stageGeometry();
  if (!geometry) return { x: 0, y: 0, scale: 1 };
  const { previewRect, stageRect, scale } = geometry;
  return {
    x: previewRect.left - stageRect.left + previewRect.width / 2 + x * scale,
    y: previewRect.top - stageRect.top + previewRect.height / 2 + y * scale,
    scale,
  };
}

function paintFilledStroke(context, stroke, screenPoints, lineWidth) {
  context.beginPath();
  screenPoints.forEach((point, index) => {
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  });
  context.closePath();
  context.fillStyle = stroke.color;
  context.fill();
  context.strokeStyle = stroke.color;
  context.lineWidth = Math.max(1, lineWidth * 0.5);
  context.stroke();
}

function paintBrushStroke(context, stroke, screenPoints, lineWidth) {
  if (screenPoints.length === 1) {
    const only = screenPoints[0];
    context.beginPath();
    context.arc(only.x, only.y, Math.max(1, (lineWidth * only.p) / 2), 0, Math.PI * 2);
    context.fillStyle = stroke.color;
    context.fill();
    return;
  }
  const edgePoint = (index, side) => {
    const point = screenPoints[index];
    const before = screenPoints[Math.max(0, index - 1)];
    const after = screenPoints[Math.min(screenPoints.length - 1, index + 1)];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    const normalX = (-(after.y - before.y) / length) * ((lineWidth * point.p) / 2);
    const normalY = ((after.x - before.x) / length) * ((lineWidth * point.p) / 2);
    return { x: point.x + side * normalX, y: point.y + side * normalY };
  };
  context.beginPath();
  screenPoints.forEach((unused, index) => {
    const point = edgePoint(index, 1);
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  });
  for (let index = screenPoints.length - 1; index >= 0; index -= 1) {
    const point = edgePoint(index, -1);
    context.lineTo(point.x, point.y);
  }
  context.closePath();
  context.fillStyle = stroke.color;
  context.fill();
}

function paintLineStroke(context, stroke, screenPoints, lineWidth) {
  context.beginPath();
  context.strokeStyle = stroke.color;
  context.lineWidth = lineWidth;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  if (screenPoints.length === 1) {
    context.arc(screenPoints[0].x, screenPoints[0].y, Math.max(0.5, lineWidth / 4), 0, Math.PI * 2);
    context.fillStyle = stroke.color;
    context.fill();
    return;
  }
  context.moveTo(screenPoints[0].x, screenPoints[0].y);
  if (screenPoints.length === 2) {
    context.lineTo(screenPoints[1].x, screenPoints[1].y);
  } else {
    for (let index = 1; index < screenPoints.length - 1; index += 1) {
      const midpointX = (screenPoints[index].x + screenPoints[index + 1].x) / 2;
      const midpointY = (screenPoints[index].y + screenPoints[index + 1].y) / 2;
      context.quadraticCurveTo(screenPoints[index].x, screenPoints[index].y, midpointX, midpointY);
    }
    const last = screenPoints[screenPoints.length - 1];
    context.lineTo(last.x, last.y);
  }
  context.stroke();
}

function paintStroke(context, stroke) {
  if (!stroke || !stroke.points || stroke.points.length === 0) return;
  const screenPoints = stroke.points.map((point) => ({
    ...sceneToStage(point.x, point.y),
    p: point.p || 0.5,
  }));
  const lineWidth = Math.max(1, stroke.width * screenPoints[0].scale);
  context.save();
  if (stroke.tool === 'fill') paintFilledStroke(context, stroke, screenPoints, lineWidth);
  else if (stroke.tool === 'brush') paintBrushStroke(context, stroke, screenPoints, lineWidth);
  else paintLineStroke(context, stroke, screenPoints, lineWidth);
  context.restore();
}

function repaintSurface() {
  if (!drawing.context || !drawing.surface) return;
  drawing.context.save();
  drawing.context.setTransform(1, 0, 0, 1, 0, 0);
  drawing.context.clearRect(0, 0, drawing.surface.width, drawing.surface.height);
  drawing.context.restore();
  drawing.strokes.forEach((stroke) => paintStroke(drawing.context, stroke));
  if (drawing.inProgress) paintStroke(drawing.context, drawing.inProgress);
}

function fitSurfaceToStage() {
  if (!drawing.surface) return;
  const stage = byId('mc-preview-stage');
  if (!stage) return;
  const rect = stage.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  drawing.surface.width = Math.round(rect.width * ratio);
  drawing.surface.height = Math.round(rect.height * ratio);
  drawing.surface.style.width = `${rect.width}px`;
  drawing.surface.style.height = `${rect.height}px`;
  drawing.context = drawing.surface.getContext('2d');
  drawing.context.setTransform(ratio, 0, 0, ratio, 0, 0);
  repaintSurface();
}

function syncHistoryButtons() {
  const undo = byId('mc-btn-draw-undo');
  const redo = byId('mc-btn-draw-redo');
  if (undo) undo.disabled = drawing.strokes.length === 0;
  if (redo) redo.disabled = drawing.redoStack.length === 0;
}

function eraseAt(scenePoint) {
  const reach = Math.max(12, drawing.width / 2);
  let removedAny = false;
  for (let index = drawing.strokes.length - 1; index >= 0; index -= 1) {
    const stroke = drawing.strokes[index];
    const limit = reach + (stroke.width || 0) / 2;
    if (stroke.points.some((point) => Math.hypot(point.x - scenePoint.x, point.y - scenePoint.y) <= limit)) {
      drawing.redoStack.push(drawing.strokes.splice(index, 1)[0]);
      removedAny = true;
    }
  }
  if (removedAny) {
    syncHistoryButtons();
    repaintSurface();
  }
}

function detachSurface() {
  if (drawing.surface && drawing.surface.parentNode) {
    drawing.surface.parentNode.removeChild(drawing.surface);
  }
  drawing.surface = null;
  drawing.context = null;
  window.removeEventListener('resize', fitSurfaceToStage);
}

function attachSurface() {
  detachSurface();
  const stage = byId('mc-preview-stage');
  if (!stage) return;
  drawing.surface = document.createElement('canvas');
  drawing.surface.id = 'mc-drawing-canvas';
  stage.appendChild(drawing.surface);
  fitSurfaceToStage();
  window.addEventListener('resize', fitSurfaceToStage);

  drawing.surface.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    drawing.surface.setPointerCapture(event.pointerId);
    drawing.pointerActive = true;
    const point = pointerToScene(event);
    if (drawing.tool === 'eraser') {
      eraseAt(point);
      return;
    }
    drawing.inProgress = {
      tool: drawing.tool,
      color: drawing.color,
      width: drawing.width,
      smoothing: drawing.smoothing,
      points: [point],
    };
    repaintSurface();
  });

  drawing.surface.addEventListener('pointermove', (event) => {
    if (!drawing.pointerActive) return;
    event.preventDefault();
    event.stopPropagation();
    const point = pointerToScene(event);
    if (drawing.tool === 'eraser') {
      eraseAt(point);
      return;
    }
    if (!drawing.inProgress) return;
    const previous = drawing.inProgress.points[drawing.inProgress.points.length - 1];
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 1) return;
    drawing.inProgress.points.push(point);
    repaintSurface();
  });

  const finishPointer = (event) => {
    if (!drawing.pointerActive) return;
    drawing.pointerActive = false;
    try { drawing.surface.releasePointerCapture(event.pointerId); } catch { /* capture already released */ }
    if (drawing.tool === 'eraser') {
      drawing.inProgress = null;
      return;
    }
    if (drawing.inProgress && drawing.inProgress.points.length > 0) {
      if (drawing.smoothing > 0 && drawing.inProgress.points.length > 2) {
        drawing.inProgress.points = simplifyPolyline(
          drawing.inProgress.points,
          smoothingTolerance(drawing.smoothing),
        );
      }
      drawing.strokes.push(drawing.inProgress);
      drawing.redoStack = [];
      syncHistoryButtons();
    }
    drawing.inProgress = null;
    repaintSurface();
  };
  drawing.surface.addEventListener('pointerup', finishPointer);
  drawing.surface.addEventListener('pointercancel', finishPointer);
}

function onClick(id, handler) {
  const node = byId(id);
  if (node) node.addEventListener('click', handler);
}

function initDrawingUI() {
  if (drawing.controlsReady) return;
  drawing.controlsReady = true;

  onClick('mc-btn-drawing-back', () => {
    if (drawing.strokes.length > 0) commitDrawing();
    else closeDrawingMode(false);
  });
  onClick('mc-btn-draw-done', commitDrawing);
  onClick('mc-btn-draw-undo', () => {
    if (drawing.strokes.length === 0) return;
    drawing.redoStack.push(drawing.strokes.pop());
    syncHistoryButtons();
    repaintSurface();
  });
  onClick('mc-btn-draw-redo', () => {
    if (drawing.redoStack.length === 0) return;
    drawing.strokes.push(drawing.redoStack.pop());
    syncHistoryButtons();
    repaintSurface();
  });

  const sizeSlider = byId('mc-draw-size-slider');
  const sizeBadge = byId('mc-draw-size-badge');
  if (sizeSlider && sizeBadge) {
    sizeSlider.addEventListener('input', () => {
      drawing.widthIndex = parseInt(sizeSlider.value, 10);
      drawing.width = STROKE_WIDTHS[drawing.widthIndex] || 12;
      sizeBadge.textContent = `${drawing.width} px`;
    });
  }

  const smoothingSlider = byId('mc-draw-smooth-slider');
  const smoothingBadge = byId('mc-draw-smooth-badge');
  if (smoothingSlider && smoothingBadge) {
    smoothingSlider.addEventListener('input', () => {
      drawing.smoothing = parseInt(smoothingSlider.value, 10);
      smoothingBadge.textContent = `${drawing.smoothing}%`;
    });
  }

  TOOL_BUTTONS.forEach(([id, tool]) => {
    onClick(id, () => {
      drawing.tool = tool;
      TOOL_BUTTONS.forEach(([otherId, otherTool]) => {
        const button = byId(otherId);
        if (button) button.classList.toggle('active', otherTool === tool);
      });
    });
  });

  const swatchHost = byId('mc-draw-swatches');
  const colorInput = byId('mc-draw-color-picker');
  if (swatchHost) {
    swatchHost.innerHTML = '';
    SWATCH_COLORS.forEach((color) => {
      const swatch = document.createElement('div');
      swatch.className = `mc-draw-swatch${color === drawing.color ? ' active' : ''}`;
      swatch.style.backgroundColor = color;
      swatch.dataset.color = color;
      swatch.addEventListener('click', () => {
        drawing.color = color;
        swatchHost.querySelectorAll('.mc-draw-swatch').forEach((node) => node.classList.remove('active'));
        swatch.classList.add('active');
        if (colorInput) colorInput.value = color;
      });
      swatchHost.appendChild(swatch);
    });
  }
  if (colorInput) {
    colorInput.addEventListener('input', (event) => {
      drawing.color = event.target.value;
      if (!swatchHost) return;
      swatchHost.querySelectorAll('.mc-draw-swatch').forEach((node) => {
        node.classList.toggle('active', node.dataset.color.toLowerCase() === drawing.color.toLowerCase());
      });
    });
  }
}

function setDisplay(id, display) {
  const node = byId(id);
  if (node) node.style.display = display;
}

function setOpen(id, open) {
  const node = byId(id);
  if (node) node.classList.toggle('open', open);
}

function openDrawingMode(existingLayer) {
  initDrawingUI();
  drawing.sourceLayer = existingLayer || null;
  drawing.redoStack = [];
  drawing.inProgress = null;
  drawing.strokes = existingLayer && Array.isArray(existingLayer.strokes)
    ? existingLayer.strokes.map((stroke) => ({
      tool: stroke.type || 'pen',
      color: typeof stroke.color === 'string' ? stroke.color : '#00ffa8',
      width: stroke.width || 12,
      smoothing: 35,
      points: (stroke.points || []).map((point) => ({
        x: point[0],
        y: point[1],
        p: point[2] != null ? point[2] : 0.5,
      })),
    }))
    : [];

  ['mc-navbar-default', 'mc-navbar-element', 'mc-navbar-liveshape', 'mc-navbar-editpoints']
    .forEach((id) => setDisplay(id, 'none'));
  setDisplay('mc-navbar-drawing', 'flex');
  setDisplay('mc-timeline-view', 'none');
  setDisplay('mc-element-edit-panel', 'none');
  setOpen('mc-subpanel-container', false);
  setOpen('mc-liveshape-panel', false);
  setOpen('mc-editpoints-panel', false);
  setOpen('mc-drawing-panel', true);

  callUiAction('closeAddPopup');
  attachSurface();
  syncHistoryButtons();
  repaintSurface();
}

function closeDrawingMode(commit) {
  setDisplay('mc-navbar-drawing', 'none');
  setOpen('mc-drawing-panel', false);
  detachSurface();
  if (uiState.currentSelectedLayer) {
    setDisplay('mc-navbar-element', 'flex');
    setDisplay('mc-element-edit-panel', 'flex');
  } else {
    setDisplay('mc-navbar-default', 'flex');
    setDisplay('mc-timeline-view', 'flex');
  }
  drawing.sourceLayer = null;
  drawing.strokes = [];
  drawing.redoStack = [];
  drawing.inProgress = null;
}

function shiftCommands(commands, offsetX, offsetY) {
  return commands.map((command) => {
    if (command[0] === 'M' || command[0] === 'L') {
      return [command[0], rounded(command[1] - offsetX), rounded(command[2] - offsetY)];
    }
    if (command[0] === 'C') {
      return [
        'C',
        rounded(command[1] - offsetX), rounded(command[2] - offsetY),
        rounded(command[3] - offsetX), rounded(command[4] - offsetY),
        rounded(command[5] - offsetX), rounded(command[6] - offsetY),
      ];
    }
    return command;
  });
}

function commitDrawing() {
  if (!drawing.strokes || drawing.strokes.length === 0) {
    closeDrawingMode(false);
    return;
  }
  const host = window.__MC_INTERNAL;
  if (!host || !host.activeScene) {
    closeDrawingMode(false);
    return;
  }
  const snapshot = host.sceneSnapshot ? host.sceneSnapshot() : null;

  let commands = [];
  let containsFill = false;
  drawing.strokes.forEach((stroke) => {
    if (!stroke.points || stroke.points.length === 0) return;
    if (stroke.tool === 'fill') containsFill = true;
    const simplified = simplifyPolyline(stroke.points, smoothingTolerance(stroke.smoothing));
    commands = commands.concat(polylineToPathCommands(simplified, stroke.tool === 'fill'));
  });
  if (commands.length === 0) {
    closeDrawingMode(false);
    return;
  }

  const rawBounds = computePathBounds(commands);
  const centeredCommands = shiftCommands(commands, rawBounds.cx, rawBounds.cy);
  const lastStroke = drawing.strokes[drawing.strokes.length - 1];
  const finalColor = lastStroke ? lastStroke.color : drawing.color;
  const finalWidth = lastStroke ? lastStroke.width : drawing.width;
  const layerCount = host.activeScene.layers ? host.activeScene.layers.length : 0;
  const startTime = host.playheadTimeMs || 0;

  const layer = {
    id: `vector_${Date.now().toString(36)}`,
    tag: 'shape',
    shapeType: 'vector',
    label: `Vector Drawing ${layerCount + 1}`,
    startTime,
    endTime: startTime + 3000,
    path: {
      commands: centeredCommands,
      bounds: computePathBounds(centeredCommands),
    },
    points: commandsToPoints(centeredCommands).points,
    strokes: drawing.strokes.map((stroke) => ({
      type: stroke.tool,
      color: stroke.color,
      width: stroke.width,
      points: stroke.points.map((point) => [
        rounded(point.x - rawBounds.cx),
        rounded(point.y - rawBounds.cy),
        point.p != null ? rounded(point.p) : 1,
      ]),
    })),
    pathStroke: {
      enabled: !containsFill,
      size: finalWidth,
      color: finalColor,
      cap: 'round',
      direction: 'centered',
    },
    fillType: containsFill ? 'color' : 'none',
    fillColor: finalColor,
    color: finalColor,
    transform: {
      location: { value: [Math.round(rawBounds.cx), Math.round(rawBounds.cy), 0], kfs: [] },
      scale: { value: [100, 100], kfs: [] },
      rotation: { value: [0], kfs: [] },
      opacity: { value: [1], kfs: [] },
    },
    effects: [],
  };

  if (host.activeScene.layers) {
    host.activeScene.layers.push(layer);
    if (snapshot && host.pushUndo) host.pushUndo(snapshot);
    host.isDirty = true;
    if (host.renderTimeline) host.renderTimeline();
    if (host.selectLayer) host.selectLayer(layer);
    if (host.renderEngine) host.renderEngine.renderAt(host.playheadTimeMs);
  }
  uiState.currentSelectedLayer = layer;
  closeDrawingMode(true);
  if (typeof window.mcOnLayerSelected === 'function') window.mcOnLayerSelected(layer);
}

window.openDrawingMode = openDrawingMode;
if (window.__MC_INTERNAL) window.__MC_INTERNAL.openDrawingMode = openDrawingMode;

registerUiAction('openDrawingMode', openDrawingMode);
export { initDrawingUI, openDrawingMode, closeDrawingMode };
