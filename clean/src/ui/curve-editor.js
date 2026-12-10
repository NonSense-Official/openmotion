import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction, isDockMode } from './ui-store.js';

const EASING_GROUPS = {
  bezier: [
    { label: 'LINEAR', value: 'linear', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_linear.svg' },
    { label: 'EASE IN', value: 'cubicBezier 0.42 0.0 1.0 1.0', from: [0.42, 0], to: [1, 1], icon: './icons/mc_easing_bezier_easein.svg' },
    { label: 'EASE OUT', value: 'cubicBezier 0.0 0.0 0.58 1.0', from: [0, 0], to: [0.58, 1], icon: './icons/mc_easing_bezier_easeout.svg' },
    { label: 'EASE IN OUT', value: 'cubicBezier 0.42 0.0 0.58 1.0', from: [0.42, 0], to: [0.58, 1], icon: './icons/mc_easing_bezier_easeinout.svg' },
  ],
  bounce: [
    { label: 'BOUNCE IN', value: 'bounce 0.3 0.8', from: [0.3, 0], to: [0.8, 1], icon: './icons/mc_easing_bouncein.svg' },
    { label: 'BOUNCE OUT', value: 'reverse bounce 0.3 0.8', from: [0.2, 0], to: [0.7, 1], icon: './icons/mc_easing_bouncein.svg' },
    { label: 'ELASTIC IN', value: 'elastic 0.5 0.5 0.5 0', from: [0.5, 0], to: [0.5, 1], icon: './icons/mc_easing_bouncein.svg' },
    { label: 'ELASTIC OUT', value: 'reverse elastic 0.5 0.5 0.5 0', from: [0.5, 0], to: [0.5, 1], icon: './icons/mc_easing_bouncein.svg' },
  ],
  steps: [
    { label: 'STEP 2', value: 'step 0.5 0', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_stairstep.svg' },
    { label: 'STEP 4', value: 'step 0.25 0', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_stairstep.svg' },
    { label: 'STEP 8', value: 'step 0.125 0', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_stairstep.svg' },
    { label: 'STEP 16', value: 'step 0.0625 0', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_stairstep.svg' },
  ],
  custom: [
    { label: 'CYCLIC SINE', value: 'cyclic 0.5 0.5 0.5 0 0', from: [0.5, 0], to: [0.5, 1], icon: './icons/mc_easing_oscillate.svg' },
    { label: 'FAST OSCILLATION', value: 'cyclic 0.25 0.8 0.5 0 0', from: [0.25, 0], to: [0.8, 1], icon: './icons/mc_easing_oscillate.svg' },
    { label: 'ELASTIC STEP', value: 'elasticStep 0.25 0.5', from: [0.25, 0], to: [0.5, 1], icon: './icons/mc_easing_oscillate.svg' },
    { label: 'RANDOM', value: 'random 0.2 0.8', from: [0.2, 0], to: [0.8, 1], icon: './icons/mc_easing_oscillate.svg' },
  ],
};

const editor = {
  property: 'loc',
  layer: null,
  channel: null,
  group: 'bezier',
  presetIndex: 3,
  firstHandle: { x: 0.42, y: 0 },
  secondHandle: { x: 0.58, y: 1 },
  easingValue: 'cubicBezier 0.42 0.0 0.58 1.0',
  returnHandler: null,
  draggingHandle: 0,
  clipboardValue: null,
};

const elementById = (id) => document.getElementById(id);
const playheadSeconds = () => (mcInternal.playheadTimeMs || 0) / 1000;
const internalFunction = (name) => (window.__MC_INTERNAL && window.__MC_INTERNAL[name]) || mcInternal[name];

function redrawPreview() {
  if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) {
    try { mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs); } catch { /* preview unavailable */ }
  }
}

function refreshDock() {
  if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
}

function logEdit(message) {
  if (mcInternal.appendLogMessage) mcInternal.appendLogMessage(message);
}

function readEasingValue(value) {
  const fallback = { first: { x: 0, y: 0 }, second: { x: 1, y: 1 } };
  if (!value) return fallback;
  const text = String(value).trim();
  if (text === 'linear' || text === 'none') return fallback;
  const bezier = text.match(/cubicBezier\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)/i);
  if (bezier) {
    return {
      first: { x: parseFloat(bezier[1]) || 0, y: parseFloat(bezier[2]) || 0 },
      second: { x: parseFloat(bezier[3]) || 1, y: parseFloat(bezier[4]) || 1 },
    };
  }
  if (text.startsWith('step')) return fallback;
  if (text.includes('bounce')) return { first: { x: 0.3, y: 0 }, second: { x: 0.8, y: 1 } };
  return { first: { x: 0.5, y: 0 }, second: { x: 0.5, y: 1 } };
}

function groupForValue(value) {
  if (value.startsWith('step')) return 'steps';
  if (value.includes('bounce') || value.includes('elastic')) return 'bounce';
  if (value.includes('cyclic') || value.includes('random')) return 'custom';
  return 'bezier';
}

function animatedProperty() {
  if (editor.channel && editor.channel.kfs) return editor.channel;
  const layer = editor.layer;
  if (!layer) return null;
  const transform = layer.transform || {};
  const named = {
    loc: transform.location,
    rot: transform.rotation,
    sc: transform.scale,
    op: transform.opacity || layer.opacity,
    skew: transform.skew,
    pivot: transform.pivot,
    points: layer.pointsKeyable,
  };
  if (Object.prototype.hasOwnProperty.call(named, editor.property) && named[editor.property]) {
    return named[editor.property];
  }
  if (transform[editor.property] && transform[editor.property].kfs) return transform[editor.property];
  if (layer[editor.property] && layer[editor.property].kfs) return layer[editor.property];
  return null;
}

function segmentAtPlayhead(property) {
  if (!property || !property.kfs || property.kfs.length < 2) return null;
  const frames = [...property.kfs].sort((a, b) => a.t - b.t);
  const now = playheadSeconds();
  let index = 0;
  frames.forEach((frame, i) => {
    if (i < frames.length - 1 && now >= frame.t - 0.001) index = i;
  });
  return { index, frames, start: frames[index], end: frames[index + 1] };
}

function writeEasing(property, value, everyFrame = false) {
  if (!property || !property.kfs || property.kfs.length === 0) return;
  const before = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
  const parse = internalFunction('parseEasingExpression');
  const parsed = parse ? parse(value) : null;
  const segment = segmentAtPlayhead(property);
  const targets = everyFrame || !segment ? property.kfs : [segment.end];
  targets.forEach((frame) => {
    frame.e = value;
    frame.easing = parsed;
  });
  if (before && mcInternal.pushUndo) mcInternal.pushUndo(before);
  mcInternal.isDirty = true;
  redrawPreview();
}

function easingLabel() {
  const value = editor.easingValue;
  if (value.startsWith('step')) return 'STEP';
  if (value.includes('bounce')) return 'BOUNCE';
  if (value.includes('elastic')) return 'ELASTIC';
  if (value.includes('cyclic')) return 'CYCLIC';
  if (value === 'linear' || value === 'none') return 'LINEAR';
  const near = (point, x, y) => Math.abs(point.x - x) < 0.03 && Math.abs(point.y - y) < 0.03;
  const first = editor.firstHandle;
  const second = editor.secondHandle;
  if (near(first, 0, 0) && near(second, 1, 1)) return 'LINEAR';
  if (near(first, 0.42, 0) && near(second, 1, 1)) return 'EASE IN';
  if (near(first, 0, 0) && near(second, 0.58, 1)) return 'EASE OUT';
  if (near(first, 0.42, 0) && near(second, 0.58, 1)) return 'EASE IN OUT';
  return 'CUSTOM BEZIER';
}

function paintCurve() {
  const label = elementById('mc-curve-label');
  if (label) label.textContent = easingLabel();
  const canvas = elementById('mc-curve-canvas');
  if (!canvas) return;
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * ratio);
  canvas.height = Math.round(bounds.height * ratio);
  const context = canvas.getContext('2d');
  const inset = 36 * ratio;
  const plotWidth = canvas.width - inset * 2;
  const plotHeight = canvas.height - inset * 2;
  const plotX = (u) => inset + u * plotWidth;
  const plotY = (v) => inset + (1 - v) * plotHeight;

  context.fillStyle = '#474d70';
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  context.lineWidth = ratio;
  context.beginPath();
  for (let division = 1; division < 4; division += 1) {
    context.moveTo(plotX(division / 4), plotY(0));
    context.lineTo(plotX(division / 4), plotY(1));
    context.moveTo(plotX(0), plotY(division / 4));
    context.lineTo(plotX(1), plotY(division / 4));
  }
  context.stroke();

  context.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  context.lineWidth = 1.2 * ratio;
  context.strokeRect(plotX(0), plotY(1), plotWidth, plotHeight);

  context.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  context.setLineDash([4 * ratio, 4 * ratio]);
  context.beginPath();
  context.moveTo(plotX(0), plotY(0));
  context.lineTo(plotX(1), plotY(1));
  context.stroke();
  context.setLineDash([]);

  context.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  context.lineWidth = 1.5 * ratio;
  context.beginPath();
  context.moveTo(plotX(0), plotY(0));
  context.lineTo(plotX(editor.firstHandle.x), plotY(editor.firstHandle.y));
  context.moveTo(plotX(1), plotY(1));
  context.lineTo(plotX(editor.secondHandle.x), plotY(editor.secondHandle.y));
  context.stroke();

  context.strokeStyle = '#00ffa8';
  context.lineWidth = 3.5 * ratio;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(plotX(0), plotY(0));
  const bezierPath = () => context.bezierCurveTo(
    plotX(editor.firstHandle.x), plotY(editor.firstHandle.y),
    plotX(editor.secondHandle.x), plotY(editor.secondHandle.y),
    plotX(1), plotY(1),
  );
  const evaluate = internalFunction('resolveEasingFunction');
  if (editor.group === 'bezier' || editor.easingValue.startsWith('cubicBezier') || editor.easingValue === 'linear' || !evaluate) {
    bezierPath();
  } else {
    const easingFunction = evaluate(editor.easingValue);
    if (!easingFunction) {
      bezierPath();
    } else {
      for (let sample = 1; sample <= 80; sample += 1) {
        const t = sample / 80;
        context.lineTo(plotX(t), plotY(easingFunction(t)));
      }
    }
  }
  context.stroke();

  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(plotX(0), plotY(0), 3.5 * ratio, 0, Math.PI * 2);
  context.arc(plotX(1), plotY(1), 3.5 * ratio, 0, Math.PI * 2);
  context.fill();

  [[editor.firstHandle, 1], [editor.secondHandle, 2]].forEach(([handle, slot]) => {
    const x = plotX(handle.x);
    const y = plotY(handle.y);
    if (editor.draggingHandle === slot) {
      context.fillStyle = 'rgba(0, 255, 168, 0.25)';
      context.beginPath();
      context.arc(x, y, 16 * ratio, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2.5 * ratio;
    context.fillStyle = '#00ffa8';
    context.beginPath();
    context.arc(x, y, 7.5 * ratio, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  });
}

function syncGroupControls() {
  document.querySelectorAll('.mc-curve-cat-btn').forEach((button) => {
    const selected = button.dataset.cat === editor.group;
    button.classList.toggle('active', selected);
    const holder = button.closest('.mc-curve-tab-holder');
    const marker = holder ? holder.querySelector('.mc-curve-cat-cue') : null;
    if (marker) marker.classList.toggle('active', selected);
  });

  const presets = EASING_GROUPS[editor.group] || EASING_GROUPS.bezier;
  presets.forEach((preset, index) => {
    const button = elementById(`mc-curve-preset-${index}`);
    if (!button) return;
    button.title = preset.label;
    const image = button.querySelector('img');
    if (image) image.src = preset.icon;
    const handlesMatch = editor.group === 'bezier'
      && Math.abs(preset.from[0] - editor.firstHandle.x) < 0.02
      && Math.abs(preset.from[1] - editor.firstHandle.y) < 0.02
      && Math.abs(preset.to[0] - editor.secondHandle.x) < 0.02
      && Math.abs(preset.to[1] - editor.secondHandle.y) < 0.02;
    button.classList.toggle('active', preset.value === editor.easingValue || handlesMatch);
  });
}

function syncPanel() {
  const property = animatedProperty();
  const warning = elementById('mc-curve-warning');
  const keyframeIcon = elementById('mc-curve-img-kf');
  if (!property || !property.kfs || property.kfs.length < 2) {
    if (warning) warning.style.display = 'flex';
    if (keyframeIcon) keyframeIcon.src = './icons/mc_add_keyframe.svg';
    paintCurve();
    return;
  }
  if (warning) warning.style.display = 'none';
  const now = playheadSeconds();
  const onKeyframe = property.kfs.some((frame) => Math.abs(Number(frame.t) - now) < 0.002);
  if (keyframeIcon) {
    keyframeIcon.src = onKeyframe ? './icons/mc_delete_keyframe.svg' : './icons/mc_add_keyframe.svg';
  }
  const segment = segmentAtPlayhead(property);
  if (segment) {
    editor.easingValue = segment.end.e || 'linear';
    const handles = readEasingValue(editor.easingValue);
    editor.firstHandle = { ...handles.first };
    editor.secondHandle = { ...handles.second };
    editor.group = groupForValue(editor.easingValue);
  }
  syncGroupControls();
  paintCurve();
}

function adoptPreset(preset) {
  editor.easingValue = preset.value;
  editor.firstHandle = { x: preset.from[0], y: preset.from[1] };
  editor.secondHandle = { x: preset.to[0], y: preset.to[1] };
  writeEasing(animatedProperty(), editor.easingValue);
  syncGroupControls();
  paintCurve();
}

function bindClick(id, handler) {
  const node = elementById(id);
  if (node) node.addEventListener('click', handler);
  return node;
}

function movePlayheadTo(seconds) {
  mcInternal.playheadTimeMs = Math.round(seconds * 1000);
  if (mcInternal.seek) mcInternal.seek(mcInternal.playheadTimeMs);
  else redrawPreview();
  syncPanel();
}

function initAnimationCurveEditor() {
  const canvas = elementById('mc-curve-canvas');
  if (!canvas) return;
  let snapshotBeforeDrag = null;

  const pointerPlotPosition = (event) => {
    const bounds = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const inset = 36 * ratio;
    return {
      ratio,
      inset,
      width: canvas.width - inset * 2,
      height: canvas.height - inset * 2,
      x: (event.clientX - bounds.left) * ratio,
      y: (event.clientY - bounds.top) * ratio,
    };
  };

  canvas.addEventListener('pointerdown', (event) => {
    const property = animatedProperty();
    if (!property || !property.kfs || property.kfs.length < 2) return;
    const pointer = pointerPlotPosition(event);
    const handlePosition = (handle) => ({
      x: pointer.inset + handle.x * pointer.width,
      y: pointer.inset + (1 - handle.y) * pointer.height,
    });
    const first = handlePosition(editor.firstHandle);
    const second = handlePosition(editor.secondHandle);
    const firstDistance = Math.hypot(pointer.x - first.x, pointer.y - first.y);
    const secondDistance = Math.hypot(pointer.x - second.x, pointer.y - second.y);
    const reach = 32 * pointer.ratio;
    if (firstDistance <= reach && firstDistance <= secondDistance) editor.draggingHandle = 1;
    else if (secondDistance <= reach) editor.draggingHandle = 2;
    else return;
    snapshotBeforeDrag = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
    canvas.setPointerCapture(event.pointerId);
    paintCurve();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!editor.draggingHandle) return;
    const pointer = pointerPlotPosition(event);
    const u = Math.max(0, Math.min(1, (pointer.x - pointer.inset) / pointer.width));
    const v = Math.max(-0.5, Math.min(1.5, 1 - (pointer.y - pointer.inset) / pointer.height));
    const handle = editor.draggingHandle === 1 ? editor.firstHandle : editor.secondHandle;
    handle.x = Number(u.toFixed(4));
    handle.y = Number(v.toFixed(4));
    editor.group = 'bezier';
    editor.easingValue = `cubicBezier ${editor.firstHandle.x} ${editor.firstHandle.y} ${editor.secondHandle.x} ${editor.secondHandle.y}`;
    const property = animatedProperty();
    const segment = segmentAtPlayhead(property);
    if (property && segment) {
      const parse = internalFunction('parseEasingExpression');
      segment.end.e = editor.easingValue;
      segment.end.easing = parse ? parse(editor.easingValue) : null;
      mcInternal.isDirty = true;
      redrawPreview();
    }
    syncGroupControls();
    paintCurve();
  });

  const endDrag = () => {
    if (!editor.draggingHandle) return;
    editor.draggingHandle = 0;
    if (snapshotBeforeDrag && mcInternal.pushUndo) mcInternal.pushUndo(snapshotBeforeDrag);
    snapshotBeforeDrag = null;
    paintCurve();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  document.querySelectorAll('.mc-curve-preset-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const index = parseInt(button.dataset.idx, 10) || 0;
      const preset = (EASING_GROUPS[editor.group] || EASING_GROUPS.bezier)[index];
      if (!preset) return;
      editor.presetIndex = index;
      adoptPreset(preset);
    });
  });

  document.querySelectorAll('.mc-curve-cat-btn').forEach((button) => {
    button.addEventListener('click', () => {
      if (!EASING_GROUPS[button.dataset.cat]) return;
      editor.group = button.dataset.cat;
      adoptPreset(EASING_GROUPS[editor.group][0]);
    });
  });

  bindClick('mc-curve-btn-reverse', () => {
    const property = animatedProperty();
    if (!property || !property.kfs || property.kfs.length < 2) return;
    if (editor.easingValue.startsWith('cubicBezier') || editor.easingValue === 'linear' || editor.group === 'bezier') {
      const mirroredFirst = {
        x: Number((1 - editor.secondHandle.x).toFixed(4)),
        y: Number((1 - editor.secondHandle.y).toFixed(4)),
      };
      const mirroredSecond = {
        x: Number((1 - editor.firstHandle.x).toFixed(4)),
        y: Number((1 - editor.firstHandle.y).toFixed(4)),
      };
      editor.firstHandle = mirroredFirst;
      editor.secondHandle = mirroredSecond;
      editor.easingValue = `cubicBezier ${mirroredFirst.x} ${mirroredFirst.y} ${mirroredSecond.x} ${mirroredSecond.y}`;
    } else if (editor.easingValue.startsWith('reverse ')) {
      editor.easingValue = editor.easingValue.replace(/^reverse\s+/, '');
    } else {
      editor.easingValue = `reverse ${editor.easingValue}`;
    }
    writeEasing(property, editor.easingValue);
    syncGroupControls();
    paintCurve();
    logEdit('[EDIT] Curve reversed');
  });

  const overflowButton = elementById('mc-curve-btn-overflow');
  const overflowMenu = elementById('mc-curve-overflow-menu');
  if (overflowButton && overflowMenu) {
    overflowButton.addEventListener('click', (event) => {
      event.stopPropagation();
      overflowMenu.style.display = overflowMenu.style.display === 'none' ? 'flex' : 'none';
    });
    document.addEventListener('pointerdown', (event) => {
      if (!overflowMenu.contains(event.target) && event.target !== overflowButton && !overflowButton.contains(event.target)) {
        overflowMenu.style.display = 'none';
      }
    });
  }
  const hideOverflow = () => { if (overflowMenu) overflowMenu.style.display = 'none'; };

  bindClick('mc-curve-menu-copy', () => {
    editor.clipboardValue = editor.easingValue;
    hideOverflow();
    logEdit('[EDIT] Curve copied');
  });

  bindClick('mc-curve-menu-paste', () => {
    hideOverflow();
    if (!editor.clipboardValue) {
      logEdit('[EDIT] No copied curve');
      return;
    }
    editor.easingValue = editor.clipboardValue;
    const handles = readEasingValue(editor.easingValue);
    editor.firstHandle = { ...handles.first };
    editor.secondHandle = { ...handles.second };
    writeEasing(animatedProperty(), editor.easingValue);
    syncGroupControls();
    paintCurve();
    logEdit('[EDIT] Curve pasted');
  });

  bindClick('mc-curve-menu-paste-all', () => {
    hideOverflow();
    writeEasing(animatedProperty(), editor.clipboardValue || editor.easingValue, true);
    syncGroupControls();
    paintCurve();
    logEdit('[EDIT] Curve pasted to every keyframe');
  });

  bindClick('mc-curve-btn-kf', () => {
    const property = animatedProperty();
    if (!property) return;
    const now = playheadSeconds();
    const existingIndex = property.kfs
      ? property.kfs.findIndex((frame) => Math.abs(Number(frame.t) - now) < 0.002)
      : -1;
    if (existingIndex >= 0) {
      if (mcInternal.removeKeyframeAtPlayhead && typeof editor.property === 'string') mcInternal.removeKeyframeAtPlayhead(editor.property);
      else property.kfs.splice(existingIndex, 1);
    } else if (mcInternal.insertKeyframe && typeof editor.property === 'string') {
      mcInternal.insertKeyframe(editor.property);
    } else if (property.kfs) {
      const value = Array.isArray(property.value) ? property.value.slice() : [Number(property.value) || 0];
      property.kfs.push({ t: now, v: value, e: editor.easingValue, easing: null });
      property.kfs.sort((a, b) => a.t - b.t);
    }
    mcInternal.isDirty = true;
    redrawPreview();
    syncPanel();
  });

  bindClick('mc-curve-btn-add-kf-prompt', () => {
    const property = animatedProperty();
    if (!property) return;
    property.kfs = property.kfs || [];
    const value = Array.isArray(property.value) ? property.value.slice() : [Number(property.value) || 0];
    if (property.kfs.length === 0) {
      property.kfs.push({ t: 0, v: value.slice(), e: null, easing: null });
      property.kfs.push({ t: 1, v: value.slice(), e: editor.easingValue, easing: null });
    } else if (property.kfs.length === 1) {
      const firstTime = property.kfs[0].t;
      const sceneSeconds = mcInternal.activeScene ? mcInternal.activeScene.totalTime / 1000 : 2;
      const secondTime = firstTime >= 1 ? 0 : Math.min(firstTime + 1, sceneSeconds);
      property.kfs.push({ t: secondTime, v: value.slice(), e: editor.easingValue, easing: null });
      property.kfs.sort((a, b) => a.t - b.t);
    }
    mcInternal.isDirty = true;
    redrawPreview();
    syncPanel();
  });

  bindClick('mc-curve-btn-prev', () => {
    const segment = segmentAtPlayhead(animatedProperty());
    if (!segment) return;
    const earlier = [...segment.frames].reverse().find((frame) => frame.t < playheadSeconds() - 0.01);
    movePlayheadTo(earlier ? earlier.t : segment.frames[0].t);
  });

  bindClick('mc-curve-btn-next', () => {
    const segment = segmentAtPlayhead(animatedProperty());
    if (!segment) return;
    const later = segment.frames.find((frame) => frame.t > playheadSeconds() + 0.01);
    movePlayheadTo(later ? later.t : segment.frames[segment.frames.length - 1].t);
  });

  bindClick('mc-curve-btn-back', () => closeAnimationCurvePanel());

  window.addEventListener('resize', () => {
    const panel = elementById('mc-animcurve-panel');
    if (panel && panel.classList.contains('open')) paintCurve();
  });
}

function openAnimationCurvePanel(options = {}) {
  editor.property = options.prop || 'loc';
  editor.layer = options.layer || uiState.currentSelectedLayer
    || (mcInternal.currentLayer && mcInternal.currentLayer()) || null;
  editor.channel = options.channel || null;
  editor.returnHandler = options.onBack || null;

  const panel = elementById('mc-animcurve-panel');
  if (!panel) return;
  const hide = (id) => { const node = elementById(id); if (node) node.style.display = 'none'; };
  const collapse = (id) => { const node = elementById(id); if (node) node.classList.remove('open'); };
  hide('mc-element-edit-panel');
  collapse('mc-subpanel-container');
  collapse('mc-liveshape-panel');
  collapse('mc-editpoints-panel');
  hide('mc-drawing-panel');
  const timeline = elementById('mc-timeline-view');
  if (timeline) timeline.style.display = isDockMode() ? 'flex' : 'none';

  const root = elementById('mc-mobile-root');
  panel.classList.toggle('mc-curve-floating', !(root && root.offsetWidth <= 920));
  panel.classList.add('open');
  syncPanel();
  refreshDock();
  setTimeout(syncPanel, 30);
}

function closeAnimationCurvePanel() {
  const panel = elementById('mc-animcurve-panel');
  if (panel) panel.classList.remove('open', 'mc-curve-floating');
  if (typeof editor.returnHandler === 'function') {
    const handler = editor.returnHandler;
    editor.returnHandler = null;
    handler();
    refreshDock();
    return;
  }
  const elementPanel = elementById('mc-element-edit-panel');
  const timeline = elementById('mc-timeline-view');
  if (uiState.currentSelectedLayer && elementPanel) elementPanel.style.display = 'flex';
  else if (timeline) timeline.style.display = 'flex';
  refreshDock();
}

registerUiAction('openAnimationCurvePanel', openAnimationCurvePanel);
registerUiAction('closeAnimationCurvePanel', closeAnimationCurvePanel);
export { initAnimationCurveEditor, openAnimationCurvePanel, closeAnimationCurvePanel };
