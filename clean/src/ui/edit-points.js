import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction } from './ui-store.js';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const session = {
  layer: null,
  snapshotBefore: null,
  anchors: [],
  closed: true,
  selectedIndex: 0,
  keyframeMode: false,
  overlay: null,
};

const byId = (id) => document.getElementById(id);

function refreshDock() {
  if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
}

function redrawPreview() {
  if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) {
    mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }
}

function computePathBounds(commands) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  const include = (x, y) => {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  };

  let cursorX = 0;
  let cursorY = 0;
  commands.forEach((command) => {
    if (command[0] === 'M' || command[0] === 'L') {
      cursorX = command[1];
      cursorY = command[2];
      include(cursorX, cursorY);
    } else if (command[0] === 'C') {
      const [, firstControlX, firstControlY, secondControlX, secondControlY, endX, endY] = command;
      for (let step = 0; step <= 16; step += 1) {
        const t = step / 16;
        const remaining = 1 - t;
        include(
          remaining ** 3 * cursorX
            + 3 * remaining ** 2 * t * firstControlX
            + 3 * remaining * t ** 2 * secondControlX
            + t ** 3 * endX,
          remaining ** 3 * cursorY
            + 3 * remaining ** 2 * t * firstControlY
            + 3 * remaining * t ** 2 * secondControlY
            + t ** 3 * endY,
        );
      }
      cursorX = endX;
      cursorY = endY;
    }
  });

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return { minX: -50, minY: -50, maxX: 50, maxY: 50, cx: 0, cy: 0, hx: 50, hy: 50, w: 100, h: 100 };
  }
  const width = Math.max(1, right - left);
  const height = Math.max(1, bottom - top);
  return {
    minX: left,
    minY: top,
    maxX: right,
    maxY: bottom,
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
    hx: width / 2,
    hy: height / 2,
    w: width,
    h: height,
  };
}

function segmentCommand(from, to) {
  if (from.type !== 'curved' && to.type !== 'curved') return ['L', to.x, to.y];
  return [
    'C',
    from.out ? from.out[0] : from.x,
    from.out ? from.out[1] : from.y,
    to.in ? to.in[0] : to.x,
    to.in ? to.in[1] : to.y,
    to.x,
    to.y,
  ];
}

function pointsToCommands(points, isClosed) {
  if (!points || points.length === 0) return [];
  const commands = [['M', points[0].x, points[0].y]];
  for (let index = 1; index < points.length; index += 1) {
    commands.push(segmentCommand(points[index - 1], points[index]));
  }
  if (isClosed && points.length > 2) {
    commands.push(segmentCommand(points[points.length - 1], points[0]));
    commands.push(['Z']);
  }
  return commands;
}

function commandsToPoints(commands) {
  const points = [];
  let isClosed = false;
  let previous = null;
  commands.forEach((command) => {
    if (command[0] === 'M' || command[0] === 'L') {
      previous = {
        x: command[1],
        y: command[2],
        type: 'corner',
        in: [command[1], command[2]],
        out: [command[1], command[2]],
      };
      points.push(previous);
    } else if (command[0] === 'C') {
      const [, outX, outY, inX, inY, x, y] = command;
      if (previous) {
        previous.type = 'curved';
        previous.out = [outX, outY];
      }
      previous = {
        x,
        y,
        type: 'curved',
        in: [inX, inY],
        out: [x + (x - inX), y + (y - inY)],
      };
      points.push(previous);
    } else if (command[0] === 'Z') {
      isClosed = true;
    }
  });
  return { points, isClosed };
}

function cornerAnchor(x, y) {
  return { x, y, type: 'corner', in: null, out: null };
}

function defaultPointsForLayer(layer) {
  const shapeKind = String(layer.shapeType || '').split('.').pop();
  const halfWidth = ((layer.size && layer.size.value && layer.size.value[0]) || 100) / 2;
  const halfHeight = ((layer.size && layer.size.value && layer.size.value[1]) || 100) / 2;

  if (shapeKind === 'circle' || shapeKind === 'ellipse') {
    const handleX = halfWidth * 0.551915;
    const handleY = halfHeight * 0.551915;
    return {
      isClosed: true,
      points: [
        { x: 0, y: -halfHeight, type: 'curved', in: [-handleX, -halfHeight], out: [handleX, -halfHeight] },
        { x: halfWidth, y: 0, type: 'curved', in: [halfWidth, -handleY], out: [halfWidth, handleY] },
        { x: 0, y: halfHeight, type: 'curved', in: [handleX, halfHeight], out: [-handleX, halfHeight] },
        { x: -halfWidth, y: 0, type: 'curved', in: [-halfWidth, handleY], out: [-halfWidth, -handleY] },
      ],
    };
  }

  if (shapeKind === 'star') {
    const outerRadius = Math.max(halfWidth, halfHeight);
    const innerRadius = outerRadius * 0.5;
    const points = [];
    for (let spike = 0; spike < 5; spike += 1) {
      const outerAngle = (spike * 2 * Math.PI) / 5 - Math.PI / 2;
      const innerAngle = outerAngle + Math.PI / 5;
      points.push(cornerAnchor(
        Math.round(outerRadius * Math.cos(outerAngle)),
        Math.round(outerRadius * Math.sin(outerAngle)),
      ));
      points.push(cornerAnchor(
        Math.round(innerRadius * Math.cos(innerAngle)),
        Math.round(innerRadius * Math.sin(innerAngle)),
      ));
    }
    return { isClosed: true, points };
  }

  if (shapeKind === 'triangle') {
    return {
      isClosed: true,
      points: [
        cornerAnchor(0, -halfHeight),
        cornerAnchor(halfWidth, halfHeight),
        cornerAnchor(-halfWidth, halfHeight),
      ],
    };
  }

  return {
    isClosed: true,
    points: [
      cornerAnchor(-halfWidth, -halfHeight),
      cornerAnchor(halfWidth, -halfHeight),
      cornerAnchor(halfWidth, halfHeight),
      cornerAnchor(-halfWidth, halfHeight),
    ],
  };
}

function applyPointsToLayer() {
  if (!session.layer || session.anchors.length === 0) return;
  const commands = pointsToCommands(session.anchors, session.closed);
  session.layer.path = { commands, bounds: computePathBounds(commands) };
  session.layer.tag = 'shape';
  if (!Array.isArray(session.layer.effects)) session.layer.effects = [];
  if (!session.layer.fillType) session.layer.fillType = 'color';
  if (!session.layer.fillColor) session.layer.fillColor = [0, 1, 0.66, 1];
  delete session.layer.mt;
  delete session.layer.cachedLayerSize;
  delete session.layer.cachedSizeFrame;
  mcInternal.isDirty = true;
  redrawPreview();
}

function showOnlyPointEditorChrome() {
  const display = (id, value) => { const node = byId(id); if (node) node.style.display = value; };
  const open = (id, value) => { const node = byId(id); if (node) node.classList.toggle('open', value); };
  display('mc-navbar-default', 'none');
  display('mc-navbar-element', 'none');
  display('mc-navbar-liveshape', 'none');
  display('mc-navbar-editpoints', 'flex');
  display('mc-element-edit-panel', 'none');
  open('mc-subpanel-container', false);
  open('mc-liveshape-panel', false);
  open('mc-editpoints-panel', true);
}

function openEditPoints(layer) {
  if (!layer) return;
  session.layer = layer;
  session.snapshotBefore = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
  if (layer.path && layer.path.commands && layer.path.commands.length) {
    const decoded = commandsToPoints(layer.path.commands);
    session.anchors = decoded.points;
    session.closed = decoded.isClosed;
  } else {
    const generated = defaultPointsForLayer(layer);
    session.anchors = generated.points;
    session.closed = generated.isClosed;
    applyPointsToLayer();
  }
  session.selectedIndex = 0;
  session.keyframeMode = false;
  showOnlyPointEditorChrome();
  updateEditPointsUI();
  initEditPointsCanvasOverlay();
  refreshDock();
}

function closeEditPoints(commit) {
  if (!session.layer) return;
  const navigation = byId('mc-navbar-editpoints');
  const elementNavigation = byId('mc-navbar-element');
  const panel = byId('mc-editpoints-panel');
  const elementPanel = byId('mc-element-edit-panel');
  if (navigation) navigation.style.display = 'none';
  if (panel) panel.classList.remove('open');
  if (uiState.currentSelectedLayer && elementNavigation) elementNavigation.style.display = 'flex';
  if (uiState.currentSelectedLayer && elementPanel) elementPanel.style.display = 'flex';
  removeEditPointsCanvasOverlay();

  if (commit) {
    applyPointsToLayer();
    if (session.snapshotBefore && mcInternal.pushUndo) mcInternal.pushUndo(session.snapshotBefore);
    if (mcInternal.scheduleProjectSave) mcInternal.scheduleProjectSave();
    mcInternal.isDirty = true;
    redrawPreview();
  }
  session.layer = null;
  session.snapshotBefore = null;
  session.anchors = [];
  refreshDock();
}

function updateEditPointsUI() {
  const selected = session.anchors[session.selectedIndex];
  const openCloseIcon = byId('mc-ep-img-openclose');
  const curveIcon = byId('mc-ep-img-curvetype');
  const addRemoveIcon = byId('mc-ep-img-adddelpoint');
  const summary = byId('mc-ep-contour-info');
  const strip = byId('mc-ep-outline-scroller');

  if (openCloseIcon) {
    openCloseIcon.src = session.closed ? './icons/mc_path_close.svg' : './icons/mc_path_open.svg';
  }
  if (curveIcon && selected) {
    curveIcon.src = selected.type === 'curved'
      ? './icons/mc_vertex_curved.svg'
      : './icons/mc_vertex_sharp.svg';
  }
  if (addRemoveIcon) {
    addRemoveIcon.src = session.anchors.length > 3
      ? './icons/mc_delete_point_filled.svg'
      : './icons/mc_add_point_filled.svg';
  }
  if (summary) summary.textContent = `Point ${session.selectedIndex + 1} / ${session.anchors.length}`;
  if (!strip) return;

  strip.innerHTML = '';
  session.anchors.forEach((anchor, index) => {
    const chip = document.createElement('div');
    chip.className = `mc-ep-point-node${index === session.selectedIndex ? ' active' : ''}`;
    chip.textContent = String(index + 1);
    chip.addEventListener('click', () => {
      session.selectedIndex = index;
      updateEditPointsUI();
      renderCanvasOverlay();
    });
    strip.appendChild(chip);
    if (index === session.selectedIndex) {
      chip.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
}

function initEditPointsCanvasOverlay() {
  removeEditPointsCanvasOverlay();
  const stage = byId('mc-preview-stage');
  if (!stage) return;
  session.overlay = document.createElementNS(SVG_NAMESPACE, 'svg');
  session.overlay.id = 'mc-ep-canvas-overlay';
  session.overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:9000;';
  stage.appendChild(session.overlay);
  renderCanvasOverlay();
}

function removeEditPointsCanvasOverlay() {
  if (session.overlay && session.overlay.parentNode) {
    session.overlay.parentNode.removeChild(session.overlay);
  }
  session.overlay = null;
}

function svgNode(name, attributes) {
  const node = document.createElementNS(SVG_NAMESPACE, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

function dragWithPointer(event, scale, onMove) {
  event.stopPropagation();
  let lastX = event.clientX;
  let lastY = event.clientY;
  const move = (moveEvent) => {
    const deltaX = (moveEvent.clientX - lastX) / scale;
    const deltaY = (moveEvent.clientY - lastY) / scale;
    lastX = moveEvent.clientX;
    lastY = moveEvent.clientY;
    onMove(deltaX, deltaY);
    applyPointsToLayer();
    renderCanvasOverlay();
  };
  const release = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', release);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', release);
}

function outlinePathData(toStage) {
  const parts = [];
  session.anchors.forEach((anchor, index) => {
    const point = toStage(anchor.x, anchor.y);
    if (index === 0) {
      parts.push(`M ${point.x} ${point.y}`);
      return;
    }
    const previous = session.anchors[index - 1];
    if (previous.type === 'curved' || anchor.type === 'curved') {
      const outgoing = toStage(
        previous.out ? previous.out[0] : previous.x,
        previous.out ? previous.out[1] : previous.y,
      );
      const incoming = toStage(
        anchor.in ? anchor.in[0] : anchor.x,
        anchor.in ? anchor.in[1] : anchor.y,
      );
      parts.push(`C ${outgoing.x} ${outgoing.y}, ${incoming.x} ${incoming.y}, ${point.x} ${point.y}`);
    } else {
      parts.push(`L ${point.x} ${point.y}`);
    }
  });

  if (session.closed && session.anchors.length > 2) {
    const last = session.anchors[session.anchors.length - 1];
    const first = session.anchors[0];
    const start = toStage(first.x, first.y);
    if (last.type === 'curved' || first.type === 'curved') {
      const outgoing = toStage(last.out ? last.out[0] : last.x, last.out ? last.out[1] : last.y);
      const incoming = toStage(first.in ? first.in[0] : first.x, first.in ? first.in[1] : first.y);
      parts.push(`C ${outgoing.x} ${outgoing.y}, ${incoming.x} ${incoming.y}, ${start.x} ${start.y} Z`);
    } else {
      parts.push(`L ${start.x} ${start.y} Z`);
    }
  }
  return parts.join(' ');
}

function renderCanvasOverlay() {
  if (!session.overlay || !session.layer || session.anchors.length === 0) return;
  session.overlay.innerHTML = '';
  const stage = byId('mc-preview-stage');
  const preview = byId('view') || (stage ? stage.querySelector('canvas') : null);
  if (!stage || !preview) return;

  const previewRect = preview.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const sceneWidth = (mcInternal.activeScene && mcInternal.activeScene.width) || 1280;
  const scale = previewRect.width / sceneWidth;
  const location = session.layer.transform && session.layer.transform.location;
  const layerX = (location && location.value[0]) || 0;
  const layerY = (location && location.value[1]) || 0;
  const toStage = (x, y) => ({
    x: previewRect.left - stageRect.left + previewRect.width / 2 + (layerX + x) * scale,
    y: previewRect.top - stageRect.top + previewRect.height / 2 + (layerY + y) * scale,
  });

  session.overlay.appendChild(svgNode('path', {
    d: outlinePathData(toStage),
    fill: 'none',
    stroke: '#00ffa8',
    'stroke-width': '2',
    'stroke-dasharray': '4,3',
  }));

  const selected = session.anchors[session.selectedIndex];
  if (selected && selected.type === 'curved') {
    const anchorStage = toStage(selected.x, selected.y);
    ['in', 'out'].forEach((side) => {
      if (!selected[side]) return;
      const handleStage = toStage(selected[side][0], selected[side][1]);
      session.overlay.appendChild(svgNode('line', {
        x1: anchorStage.x,
        y1: anchorStage.y,
        x2: handleStage.x,
        y2: handleStage.y,
        stroke: '#ffffff',
        'stroke-width': '1.5',
      }));
      const grip = svgNode('rect', {
        x: handleStage.x - 4,
        y: handleStage.y - 4,
        width: '8',
        height: '8',
        fill: '#00ffa8',
        stroke: '#ffffff',
        'stroke-width': '1',
      });
      grip.style.cursor = 'crosshair';
      grip.style.pointerEvents = 'auto';
      grip.addEventListener('pointerdown', (event) => {
        dragWithPointer(event, scale, (deltaX, deltaY) => {
          selected[side][0] += deltaX;
          selected[side][1] += deltaY;
        });
      });
      session.overlay.appendChild(grip);
    });
  }

  session.anchors.forEach((anchor, index) => {
    const point = toStage(anchor.x, anchor.y);
    const isSelected = index === session.selectedIndex;
    const marker = svgNode('circle', {
      cx: point.x,
      cy: point.y,
      r: isSelected ? '8' : '6',
      fill: isSelected ? '#00ffa8' : '#ffffff',
      stroke: isSelected ? '#ffffff' : '#11131c',
      'stroke-width': '2',
    });
    marker.style.cursor = 'pointer';
    marker.style.pointerEvents = 'auto';
    marker.addEventListener('pointerdown', (event) => {
      session.selectedIndex = index;
      updateEditPointsUI();
      renderCanvasOverlay();
      dragWithPointer(event, scale, (deltaX, deltaY) => {
        anchor.x += deltaX;
        anchor.y += deltaY;
        if (anchor.in) { anchor.in[0] += deltaX; anchor.in[1] += deltaY; }
        if (anchor.out) { anchor.out[0] += deltaX; anchor.out[1] += deltaY; }
      });
    });
    session.overlay.appendChild(marker);
  });
}

export const editPointsState = {
  get activeEditPointsLayer() { return session.layer; },
  set activeEditPointsLayer(value) { session.layer = value; },
  get editPoints() { return session.anchors; },
  set editPoints(value) { session.anchors = value; },
  get isEditPathClosed() { return session.closed; },
  set isEditPathClosed(value) { session.closed = value; },
  get activeEditPointIndex() { return session.selectedIndex; },
  set activeEditPointIndex(value) { session.selectedIndex = value; },
  get isEditPointsKeyframeMode() { return session.keyframeMode; },
  set isEditPointsKeyframeMode(value) { session.keyframeMode = value; },
};

registerUiAction('openEditPoints', openEditPoints);
registerUiAction('closeEditPoints', closeEditPoints);
export {
  computePathBounds,
  pointsToCommands,
  commandsToPoints,
  defaultPointsForLayer,
  openEditPoints,
  applyPointsToLayer,
  closeEditPoints,
  updateEditPointsUI,
  initEditPointsCanvasOverlay,
  removeEditPointsCanvasOverlay,
  renderCanvasOverlay,
};
