import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction } from './ui-store.js';
import { createValueSpinner, createRotateView } from './live-shape-widgets.js';
import {
  editPointsState, computePathBounds, commandsToPoints,
  openEditPoints, closeEditPoints, applyPointsToLayer, updateEditPointsUI,
  removeEditPointsCanvasOverlay, renderCanvasOverlay
} from './edit-points.js';

const editor = {
  layer: null,
  snapshotBefore: null,
  lockRatio: true,
  fromCenter: true,
  selectedParam: null,
  selectedAxis: 'x'
};

const sizeParam = (label = 'Ukuran') => ({ tag: 'point', id: 'size', label, default: [100, 100], type: 'size' });
const numberParam = (id, label, fallback, extra = {}) => ({
  tag: 'spinner', id, label, min: 0, max: 2000, default: fallback, step: 1, unit: 'px', ...extra
});
const angleParam = (id, label, fallback) => ({
  tag: 'spinner', id, label, min: -3600, max: 3600, default: fallback, step: 1, unit: '°', isAngle: true
});
const countParam = (id, label, fallback) => ({
  tag: 'slider', id, label, min: 3, max: 32, default: fallback, step: 1, unit: ''
});
const pointParam = (id, label, fallback) => ({ tag: 'point', id, label, default: fallback });
const toggleParam = (fallback) => ({ tag: 'switch', id: 'closed', label: 'Tertutup', default: fallback });

const SHAPES = {
  rect: { name: 'Kotak', params: [sizeParam()] },
  roundrect: { name: 'Kotak Persegi', params: [sizeParam(), numberParam('cornerRadius', 'Radius', 25)] },
  circle: { name: 'Lingkaran', params: [numberParam('radius', 'Radius', 100)] },
  star: {
    name: 'Bintang',
    params: [
      countParam('pointCount', 'Titik', 5),
      numberParam('outerRadius', 'Radius 1', 100),
      numberParam('innerRadius', 'Radius 2', 50),
      angleParam('offsetAngle', 'Sudut', 0)
    ]
  },
  poly: {
    name: 'Poligon',
    params: [countParam('sideCount', 'Sisi', 6), numberParam('radius', 'Radius', 100), angleParam('offsetAngle', 'Sudut', 0)]
  },
  penta: {
    name: 'Pentagon',
    params: [countParam('sideCount', 'Sisi', 5), numberParam('radius', 'Radius', 100), angleParam('offsetAngle', 'Sudut', 0)]
  },
  triangle: {
    name: 'Segitiga',
    params: [
      pointParam('p1', 'Titik 1', [-100, 100]),
      pointParam('p2', 'Titik 2', [0, -100]),
      pointParam('p3', 'Titik 3', [100, 100]),
      toggleParam(true)
    ]
  },
  plus: { name: 'Tanda Tambah', params: [sizeParam(), numberParam('stemSize', 'Tebal', 50)] },
  arrow: {
    name: 'Panah',
    params: [
      numberParam('length', 'Panjang', 200),
      numberParam('width', 'Lebar', 80),
      numberParam('headLength', 'Kepala', 100)
    ]
  },
  pie: {
    name: 'Pie',
    params: [angleParam('startAngle', 'Mulai', 45), angleParam('endAngle', 'Selesai', 90), numberParam('radius', 'Radius', 100)]
  },
  arc: {
    name: 'Busur',
    params: [
      angleParam('startAngle', 'Mulai', 0),
      angleParam('endAngle', 'Selesai', 90),
      numberParam('radius', 'Radius', 100),
      toggleParam(false)
    ]
  },
  wideline: {
    name: 'Garis Tebal',
    params: [
      pointParam('start', 'Mulai', [0, 0]),
      pointParam('end', 'Selesai', [250, -250]),
      numberParam('lineWidth', 'Tebal', 40)
    ]
  }
};

const byId = (id) => document.getElementById(id);
const playheadSeconds = () => (mcInternal.playheadTimeMs || 0) / 1000;

function refreshCanvas() {
  mcInternal.isDirty = true;
  if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) {
    mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }
}

function refreshDock() {
  if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
}

function log(message) {
  if (mcInternal.appendLogMessage) mcInternal.appendLogMessage(message);
}

function shapeDefinition(layer) {
  if (!layer) return SHAPES.rect;
  const key = (layer.shapeType || '.rect').replace('com.motioncraft.shapes.', '').replace('.', '');
  return SHAPES[key] || SHAPES.rect;
}

function isSizeAxis(paramId) {
  return paramId === 'size.x' || paramId === 'sizeX' || paramId === 'size.y' || paramId === 'sizeY';
}

function sizeAxisIndex(paramId) {
  return paramId === 'size.y' || paramId === 'sizeY' ? 1 : 0;
}

function ensureSize(layer) {
  if (!layer.size) layer.size = { value: [100, 100], kfs: [] };
  if (!Array.isArray(layer.size.value)) layer.size.value = [100, 100];
  return layer.size;
}

function ensureCorner(layer) {
  if (!layer.cornerRadiusKeyable) {
    layer.cornerRadiusKeyable = {
      value: [layer.cornerRadius !== undefined ? layer.cornerRadius : 25],
      kfs: []
    };
  }
  return layer.cornerRadiusKeyable;
}

function storedEntry(layer, paramId) {
  return layer.shapeProps ? layer.shapeProps[paramId] : undefined;
}

function entryChannel(entry) {
  return entry ? entry.channel || entry : null;
}

function ensureStoredChannel(layer, paramId, fallback = 100) {
  if (!layer.shapeProps) layer.shapeProps = {};
  if (!layer.shapeProps[paramId]) {
    layer.shapeProps[paramId] = { channel: { value: [fallback], kfs: [] } };
  }
  return entryChannel(layer.shapeProps[paramId]);
}

function channelFor(layer, paramId) {
  if (paramId.startsWith('size')) return ensureSize(layer);
  if (paramId === 'cornerRadius') return ensureCorner(layer);
  return ensureStoredChannel(layer, paramId);
}

function existingChannel(layer, paramId) {
  if (paramId.startsWith('size')) return layer.size || null;
  if (paramId === 'cornerRadius') return layer.cornerRadiusKeyable || null;
  return entryChannel(storedEntry(layer, paramId));
}

function recordKeyframe(channel, value) {
  if (!channel || !channel.kfs || !channel.kfs.length) return;
  const time = playheadSeconds();
  const found = channel.kfs.find((frame) => Math.abs(frame.t - time) < 0.001);
  if (found) {
    found.v = value.slice();
  } else {
    channel.kfs.push({ t: time, v: value.slice() });
    channel.kfs.sort((a, b) => a.t - b.t);
  }
}

function readParam(layer, paramId, fallback) {
  if (!layer) return fallback;
  if (isSizeAxis(paramId)) {
    const index = sizeAxisIndex(paramId);
    if (layer.size && layer.size.value && layer.size.value[index] !== undefined) return layer.size.value[index];
    return Array.isArray(fallback) ? fallback[index] : fallback;
  }
  if (paramId === 'size') return layer.size && layer.size.value ? layer.size.value : fallback;
  if (paramId === 'cornerRadius') return layer.cornerRadius !== undefined ? layer.cornerRadius : fallback;

  const entry = storedEntry(layer, paramId);
  if (entry) {
    if (entry.channel && Array.isArray(entry.channel.value)) return entry.channel.value[0];
    if (Array.isArray(entry.value)) return entry.value[0];
    if (typeof entry === 'number') return entry;
  }
  return fallback;
}

function writeParam(layer, paramId, value) {
  if (!layer) return;

  if (isSizeAxis(paramId)) {
    const size = ensureSize(layer);
    size.value[sizeAxisIndex(paramId)] = value;
    recordKeyframe(size, size.value);
  } else if (paramId === 'cornerRadius') {
    layer.cornerRadius = value;
    const corner = ensureCorner(layer);
    corner.value = [value];
    recordKeyframe(corner, corner.value);
  } else {
    const existed = Boolean(storedEntry(layer, paramId));
    const channel = ensureStoredChannel(layer, paramId, value);
    if (existed) {
      channel.value = [value];
      recordKeyframe(channel, channel.value);
    }
  }

  delete layer.mt;
  delete layer.cachedLayerSize;
  delete layer.cachedSizeFrame;
  refreshCanvas();
}

function keyableFor(layer, paramId) {
  if (!layer) return null;
  return channelFor(layer, paramId);
}

function hasKeyframeHere(layer, paramId) {
  if (!layer) return false;
  const channel = existingChannel(layer, paramId);
  if (!channel || !channel.kfs) return false;
  const time = playheadSeconds();
  return channel.kfs.some((frame) => Math.abs(frame.t - time) < 0.001);
}

function toggleKeyframe(layer, paramId) {
  if (!layer) return;
  const channel = channelFor(layer, paramId);
  if (!channel.kfs) channel.kfs = [];

  const time = playheadSeconds();
  const index = channel.kfs.findIndex((frame) => Math.abs(frame.t - time) < 0.001);
  if (index >= 0) {
    channel.kfs.splice(index, 1);
  } else {
    let value;
    if (paramId.startsWith('size')) value = channel.value.slice();
    else if (paramId === 'cornerRadius') value = [layer.cornerRadius || 25];
    else value = channel.value ? channel.value.slice() : [100];
    channel.kfs.push({ t: time, v: value });
    channel.kfs.sort((a, b) => a.t - b.t);
  }
  refreshCanvas();
}

function setDisplay(element, display) {
  if (element) element.style.display = display;
}

function bindToggleButton(button, image, enabled, onFlip) {
  if (!button) return;
  button.classList.toggle('active', enabled);
  button.onclick = () => {
    const next = onFlip();
    button.classList.toggle('active', next);
    if (image) image(next);
  };
}

function openLiveShape(layer) {
  if (!layer) return;
  editor.layer = layer;
  editor.snapshotBefore = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;

  setDisplay(byId('mc-navbar-default'), 'none');
  setDisplay(byId('mc-navbar-element'), 'none');
  setDisplay(byId('mc-navbar-editpoints'), 'none');
  setDisplay(byId('mc-navbar-liveshape'), 'flex');
  setDisplay(byId('mc-element-edit-panel'), 'none');

  const subpanel = byId('mc-subpanel-container');
  if (subpanel) subpanel.classList.remove('open');
  const pointsPanel = byId('mc-editpoints-panel');
  if (pointsPanel) pointsPanel.classList.remove('open');
  const shapePanel = byId('mc-liveshape-panel');
  if (shapePanel) shapePanel.classList.add('open');

  const definition = shapeDefinition(layer);
  const title = byId('mc-liveshape-title');
  if (title) title.textContent = definition.name || 'Edit Bentuk';

  const offersSize = definition.params.some((param) => param.tag === 'point' && (param.id === 'size' || param.type === 'size'));

  const ratioButton = byId('mc-btn-liveshape-aspect');
  const ratioImage = byId('mc-img-liveshape-aspect');
  const paintRatio = (locked) => {
    if (ratioImage) ratioImage.src = locked ? './icons/mc_shape_aspect_lock.svg' : './icons/mc_shape_aspect_unlock.svg';
  };
  setDisplay(ratioButton, offersSize ? 'flex' : 'none');
  paintRatio(editor.lockRatio);
  bindToggleButton(ratioButton, paintRatio, editor.lockRatio, () => {
    editor.lockRatio = !editor.lockRatio;
    log(editor.lockRatio ? '[BENTUK] Kunci Rasio Aspek Aktif' : '[BENTUK] Kunci Rasio Aspek Nonaktif');
    return editor.lockRatio;
  });

  const centerButton = byId('mc-btn-liveshape-center');
  setDisplay(centerButton, offersSize ? 'flex' : 'none');
  bindToggleButton(centerButton, null, editor.fromCenter, () => {
    editor.fromCenter = !editor.fromCenter;
    log(editor.fromCenter ? '[BENTUK] Ubah Ukuran Dari Tengah' : '[BENTUK] Ubah Ukuran Bebas');
    return editor.fromCenter;
  });

  const backButton = byId('mc-btn-liveshape-back');
  if (backButton) backButton.onclick = () => closeLiveShape(true);

  renderLiveShapeSettings(byId('mc-liveshape-list'), layer);
  refreshDock();
}

function closeLiveShape(commit) {
  if (!editor.layer) return;

  setDisplay(byId('mc-navbar-liveshape'), 'none');
  const shapePanel = byId('mc-liveshape-panel');
  if (shapePanel) shapePanel.classList.remove('open');
  if (uiState.currentSelectedLayer) {
    setDisplay(byId('mc-navbar-element'), 'flex');
    setDisplay(byId('mc-element-edit-panel'), 'flex');
  }

  if (commit) {
    if (editor.snapshotBefore && mcInternal.pushUndo) mcInternal.pushUndo(editor.snapshotBefore);
    if (mcInternal.scheduleProjectSave) mcInternal.scheduleProjectSave();
    refreshCanvas();
  }

  editor.layer = null;
  editor.snapshotBefore = null;
  editor.selectedParam = null;
  refreshDock();
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function labelButton(param, selected, hasKeyframe) {
  const button = makeElement('button', `mc-ls-prop-label${selected ? ' active' : ''}`);
  button.type = 'button';
  const marker = makeElement('img', `mc-ls-kf-indicator${hasKeyframe ? ' has-kf' : ''}`);
  marker.src = './icons/mc_keyframe_sign.svg';
  marker.alt = 'KF';
  button.append(marker, makeElement('span', '', param.label || param.id));
  return button;
}

function spinnerSlot() {
  const wrap = makeElement('div', 'mc-ls-spinner-wrap');
  const canvas = makeElement('canvas', 'mc-ls-spinner-canvas');
  wrap.appendChild(canvas);
  return { wrap, canvas };
}

function renderLiveShapeSettings(container, layer) {
  if (!container || !layer) return;
  container.replaceChildren();

  const params = shapeDefinition(layer).params || [];
  if (!editor.selectedParam || !params.some((param) => param.id === editor.selectedParam)) {
    editor.selectedParam = params[0] ? params[0].id : 'size';
  }

  const railBack = byId('mc-btn-liveshape-panel-back');
  const railKeyframe = byId('mc-btn-liveshape-kf');
  const railCurve = byId('mc-btn-liveshape-curve');
  const railOverflow = byId('mc-btn-liveshape-overflow');
  const railKeyframeImage = byId('mc-img-liveshape-kf');

  const targetParam = () => {
    const selected = editor.selectedParam;
    if (selected === 'size' || selected === 'sizeX' || selected === 'sizeY') {
      return editor.selectedAxis === 'y' ? 'size.y' : 'size.x';
    }
    return selected;
  };

  const syncSelection = () => {
    const activeHasKeyframe = hasKeyframeHere(layer, targetParam());
    if (railKeyframe) railKeyframe.classList.toggle('active', activeHasKeyframe);
    if (railKeyframeImage) {
      railKeyframeImage.src = activeHasKeyframe ? './icons/mc_delete_keyframe.svg' : './icons/mc_add_keyframe.svg';
    }
    container.querySelectorAll('.mc-ls-row').forEach((row) => {
      const selected = row.dataset.paramId === editor.selectedParam;
      row.classList.toggle('selected', selected);
      const label = row.querySelector('.mc-ls-prop-label');
      if (label) label.classList.toggle('active', selected);
      const marker = row.querySelector('.mc-ls-kf-indicator');
      if (marker) marker.classList.toggle('has-kf', hasKeyframeHere(layer, row.dataset.paramId));
    });
  };

  const select = (paramId) => {
    editor.selectedParam = paramId;
    syncSelection();
  };

  if (railBack) railBack.onclick = () => closeLiveShape(true);
  if (railKeyframe) {
    railKeyframe.onclick = () => {
      toggleKeyframe(layer, targetParam());
      syncSelection();
    };
  }
  if (railCurve) {
    railCurve.onclick = () => {
      if (typeof window.openAnimationCurvePanel !== 'function') return;
      const paramId = targetParam();
      window.openAnimationCurvePanel({
        prop: `shape:${paramId}`,
        layer,
        keyable: keyableFor(layer, paramId),
        title: 'EDIT BENTUK',
        onBack: () => {
          const panel = byId('mc-liveshape-panel');
          if (panel) panel.classList.add('open');
          syncSelection();
        }
      });
    };
  }
  if (railOverflow) {
    railOverflow.onclick = () => log('[BENTUK] Opsi: Nilai Parameter Direset');
  }

  const axisParamId = (param, axis) => (param.id === 'size' ? `size.${axis}` : `${param.id}.${axis}`);

  const buildPointRow = (param, selected) => {
    const row = makeElement('div', `mc-ls-row mc-ls-row-pos${selected ? ' selected' : ''}`);
    row.dataset.paramId = param.id;

    const heading = labelButton(
      { ...param, label: param.label || 'Ukuran' },
      selected,
      hasKeyframeHere(layer, param.id === 'size' ? 'size.x' : param.id)
    );
    const { wrap, canvas } = spinnerSlot();

    const values = makeElement('div', 'mc-pos-vals');
    const axisButtons = {};
    for (const axis of ['x', 'y']) {
      const line = makeElement('div', 'mc-pos-axis-row');
      const caption = makeElement('span', 'mc-pos-axis-lbl', `${axis.toUpperCase()}:`);
      const fallback = param.default ? param.default[axis === 'x' ? 0 : 1] : 100;
      const current = Math.round(readParam(layer, axisParamId(param, axis), fallback));
      const button = makeElement(
        'div',
        `mc-pos-val-btn${editor.selectedAxis === axis ? ' selected' : ''}`,
        `${current} px`
      );
      button.dataset.axis = axis;
      axisButtons[axis] = button;
      line.append(caption, button);
      values.appendChild(line);
    }

    const chooseAxis = (axis) => {
      editor.selectedParam = param.id;
      editor.selectedAxis = axis;
      axisButtons.x.classList.toggle('selected', axis === 'x');
      axisButtons.y.classList.toggle('selected', axis === 'y');
      syncSelection();
    };

    heading.addEventListener('click', () => chooseAxis(editor.selectedAxis));
    axisButtons.x.addEventListener('click', (event) => {
      event.stopPropagation();
      chooseAxis('x');
    });
    axisButtons.y.addEventListener('click', (event) => {
      event.stopPropagation();
      chooseAxis('y');
    });
    row.addEventListener('click', () => chooseAxis(editor.selectedAxis));

    createValueSpinner(canvas, {
      min: 1,
      max: 4000,
      step: 1,
      getVal: () => Math.round(readParam(layer, axisParamId(param, editor.selectedAxis), 100)),
      setVal: (value) => {
        const axis = editor.selectedAxis;
        const otherAxis = axis === 'x' ? 'y' : 'x';
        const previous = readParam(layer, axisParamId(param, axis), 100);
        const ratio = previous > 0 ? value / previous : 1;

        writeParam(layer, axisParamId(param, axis), value);
        axisButtons[axis].textContent = `${Math.round(value)} px`;

        if (editor.lockRatio) {
          const scaled = Math.round(readParam(layer, axisParamId(param, otherAxis), 100) * ratio);
          writeParam(layer, axisParamId(param, otherAxis), Math.max(1, scaled));
          axisButtons[otherAxis].textContent = `${scaled} px`;
        }
      },
      onChange: syncSelection
    });

    row.append(heading, wrap, values);
    return row;
  };

  const buildSpinnerRow = (param, selected) => {
    const unit = param.unit || (param.isAngle ? '°' : 'px');
    const current = Math.round(readParam(layer, param.id, param.default !== undefined ? Number(param.default) : 100));

    const row = makeElement('div', `mc-ls-row mc-ls-row-spinner${selected ? ' selected' : ''}`);
    row.dataset.paramId = param.id;
    const heading = labelButton(param, selected, hasKeyframeHere(layer, param.id));
    const { wrap, canvas } = spinnerSlot();
    const valueBox = makeElement('div', 'mc-ls-prop-value', `${current}${unit ? ` ${unit}` : ''}`);

    heading.addEventListener('click', () => select(param.id));
    row.addEventListener('click', () => select(param.id));

    createValueSpinner(canvas, {
      min: param.min !== undefined ? Number(param.min) : 0,
      max: param.max !== undefined ? Number(param.max) : 3600,
      step: param.step ? Number(param.step) : 1,
      isAngle: Boolean(param.isAngle),
      getVal: () => Math.round(readParam(layer, param.id, Number(param.default || 0))),
      setVal: (value) => {
        writeParam(layer, param.id, value);
        valueBox.textContent = `${value}${unit ? ` ${unit}` : ''}`;
      },
      onChange: syncSelection
    });

    row.append(heading, wrap, valueBox);
    return row;
  };

  const buildSliderRow = (param, selected) => {
    const current = Math.round(readParam(layer, param.id, param.default ? Number(param.default) : 5));
    const row = makeElement('div', `mc-ls-row mc-ls-row-slider${selected ? ' selected' : ''}`);
    row.dataset.paramId = param.id;

    const heading = labelButton(param, selected, hasKeyframeHere(layer, param.id));
    const sliderWrap = makeElement('div', 'mc-ls-slider-wrap');
    const slider = makeElement('input', 'mc-ls-slider');
    slider.type = 'range';
    slider.min = param.min !== undefined ? Number(param.min) : 3;
    slider.max = param.max !== undefined ? Number(param.max) : 32;
    slider.step = param.step || 1;
    slider.value = current;
    sliderWrap.appendChild(slider);
    const valueBox = makeElement('div', 'mc-ls-prop-value', String(current));

    heading.addEventListener('click', () => select(param.id));
    row.addEventListener('click', (event) => {
      if (event.target !== slider) select(param.id);
    });
    slider.addEventListener('input', () => {
      editor.selectedParam = param.id;
      const value = Number(slider.value);
      valueBox.textContent = value;
      writeParam(layer, param.id, value);
      syncSelection();
    });

    row.append(heading, sliderWrap, valueBox);
    return row;
  };

  const buildSwitchRow = (param, selected) => {
    const checked = Boolean(readParam(layer, param.id, param.default === 'true' || param.default === true));
    const row = makeElement('div', `mc-ls-row mc-ls-row-switch${selected ? ' selected' : ''}`);
    row.dataset.paramId = param.id;

    const heading = makeElement('div', `mc-ls-prop-label${selected ? ' active' : ''}`);
    heading.appendChild(makeElement('span', '', param.label || param.id));
    const switchWrap = makeElement('div', 'mc-ls-switch-wrap');
    const input = makeElement('input', 'mc-ls-switch');
    input.type = 'checkbox';
    input.checked = checked;
    input.addEventListener('change', () => writeParam(layer, param.id, input.checked));
    switchWrap.appendChild(input);

    row.append(heading, switchWrap);
    return row;
  };

  for (const param of params) {
    const selected = param.id === editor.selectedParam;
    if (param.tag === 'point' || param.type === 'size') container.appendChild(buildPointRow(param, selected));
    else if (param.tag === 'spinner' || param.isAngle) container.appendChild(buildSpinnerRow(param, selected));
    else if (param.tag === 'slider' || param.type === 'integer') container.appendChild(buildSliderRow(param, selected));
    else if (param.tag === 'switch') container.appendChild(buildSwitchRow(param, selected));
  }

  syncSelection();
}

export const liveShapeState = {
  get activeLiveShapeLayer() { return editor.layer; },
  set activeLiveShapeLayer(value) { editor.layer = value; },
  get isShapeRatioLocked() { return editor.lockRatio; },
  set isShapeRatioLocked(value) { editor.lockRatio = value; },
  get isShapeFromCenter() { return editor.fromCenter; },
  set isShapeFromCenter(value) { editor.fromCenter = value; },
  get activeEditPointsLayer() { return editPointsState.activeEditPointsLayer; },
  set activeEditPointsLayer(value) { editPointsState.activeEditPointsLayer = value; },
  get editPoints() { return editPointsState.editPoints; },
  set editPoints(value) { editPointsState.editPoints = value; },
  get isEditPathClosed() { return editPointsState.isEditPathClosed; },
  set isEditPathClosed(value) { editPointsState.isEditPathClosed = value; },
  get activeEditPointIndex() { return editPointsState.activeEditPointIndex; },
  set activeEditPointIndex(value) { editPointsState.activeEditPointIndex = value; },
  get isEditPointsKeyframeMode() { return editPointsState.isEditPointsKeyframeMode; },
  set isEditPointsKeyframeMode(value) { editPointsState.isEditPointsKeyframeMode = value; }
};

registerUiAction('openLiveShape', openLiveShape);
registerUiAction('closeLiveShape', closeLiveShape);

export {
  openLiveShape, closeLiveShape, openEditPoints, closeEditPoints, renderLiveShapeSettings,
  computePathBounds, commandsToPoints, createValueSpinner, createRotateView,
  removeEditPointsCanvasOverlay, applyPointsToLayer, updateEditPointsUI, renderCanvasOverlay
};
