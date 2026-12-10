import { getInternalState } from '../core/state.js';
import { injectMoveTransformStyles } from './move-transform-styles.js';
import { createGizmoController } from './move-transform-gizmo.js';

const TAB_CHOICES = [
  { tab: 'pos', title: 'Posisi / Lokasi (Klik lagi untuk Jangkar / Pivot)', icon: './icons/mc_move.svg', alt: 'Posisi', label: 'Posisi', iconId: 'mcMtPosIcon', labelId: 'mcMtPosLabel' },
  { tab: 'rot', title: 'Rotasi', icon: './icons/mc_rotate.svg', alt: 'Rotasi', label: 'Rotasi' },
  { tab: 'scale', title: 'Skala', icon: './icons/mc_scale.svg', alt: 'Skala', label: 'Skala' },
  { tab: 'skew', title: 'Skew', icon: './icons/mc_skew.svg', alt: 'Skew', label: 'Skew' }
];

const RAIL_CHOICES = [
  { id: 'mcMtKfBtn', title: 'Tambah / Hapus Keyframe', icon: './icons/mc_keyframe_add_big.svg', alt: 'Keyframe', iconId: 'mcMtKfIcon' },
  { id: 'mcMtKfPrevBtn', title: 'Keyframe Sebelumnya', icon: './icons/mc_prev_element.svg', alt: 'Prev' },
  { id: 'mcMtKfNextBtn', title: 'Keyframe Berikutnya', icon: './icons/mc_next_element.svg', alt: 'Next' },
  { id: 'mcMtCurveBtn', title: 'Kurva Animasi (Easing)', icon: './icons/mc_anim_curve.svg', alt: 'Kurva' },
  { id: 'mcMtResetBtn', title: 'Reset Transform', icon: './icons/mc_reset_transform.svg', alt: 'Reset' }
];

const TRANSFORM_DEFAULTS = {
  location: [0, 0, 0],
  scale: [1, 1],
  rotation: [0],
  pivot: [0, 0],
  skew: [0, 0]
};

const TAB_PROPERTIES = {
  pos: { field: 'location', key: 'loc', reset: [0, 0, 0] },
  pivot: { field: 'pivot', key: 'pivot', reset: [0, 0] },
  rot: { field: 'rotation', key: 'rot', reset: [0] },
  scale: { field: 'scale', key: 'sc', reset: [1, 1] },
  skew: { field: 'skew', key: 'skew', reset: [0, 0] }
};

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function iconImage(src, alt, id) {
  const image = node('img');
  image.src = src;
  image.alt = alt;
  if (id) image.id = id;
  return image;
}

function buildPanel() {
  const panel = node('div');
  panel.id = 'mcMtPanel';

  const header = node('div', 'mc-mt-header');
  const titleRow = node('div', 'mc-mt-title-row');
  const closeButton = node('button', 'mc-mt-close');
  closeButton.type = 'button';
  closeButton.id = 'mcMtClose';
  closeButton.title = 'Selesai';
  closeButton.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>';
  const layerName = node('span', 'mc-mt-layer-name', '-');
  layerName.id = 'mcMtLayerName';
  titleRow.append(closeButton, node('span', 'mc-mt-title', 'Move & Transform'), layerName);
  const readout = node('div', 'mc-mt-readout');
  readout.id = 'mcMtReadout';
  header.append(titleRow, readout);

  const body = node('div', 'mc-mt-body');
  const tabs = node('div', 'mc-mt-left-rail');
  tabs.id = 'mcMtTabs';
  for (const choice of TAB_CHOICES) {
    const button = node('button', `mc-mt-tab-btn${choice.tab === 'pos' ? ' active' : ''}`);
    button.type = 'button';
    button.dataset.tab = choice.tab;
    button.title = choice.title;
    const label = node('span', '', choice.label);
    if (choice.labelId) label.id = choice.labelId;
    button.append(iconImage(choice.icon, choice.alt, choice.iconId), label);
    tabs.appendChild(button);
  }

  const center = node('div', 'mc-mt-center');
  center.id = 'mcMtCenter';

  const rail = node('div', 'mc-mt-right-rail');
  for (const choice of RAIL_CHOICES) {
    const button = node('button', 'mc-mt-rail-btn');
    button.type = 'button';
    button.id = choice.id;
    button.title = choice.title;
    button.appendChild(iconImage(choice.icon, choice.alt, choice.iconId));
    rail.appendChild(button);
  }

  body.append(tabs, center, rail);
  panel.append(header, body);
  return panel;
}

export function initMoveTransform() {
  const internal = getInternalState();
  const view = { tab: 'pos', linkAspect: true };

  injectMoveTransformStyles();

  const stageElement = document.getElementById('stage');
  let gizmoCanvas = document.getElementById('mcGizmoCanvas');
  if (!gizmoCanvas && stageElement) {
    gizmoCanvas = document.createElement('canvas');
    gizmoCanvas.id = 'mcGizmoCanvas';
    stageElement.appendChild(gizmoCanvas);
  }

  let panel = document.getElementById('mcMtPanel');
  if (!panel) {
    panel = buildPanel();
    document.body.appendChild(panel);
  }

  const log = (message) => {
    if (internal.appendLogMessage) internal.appendLogMessage(message);
  };
  const snapshot = () => (internal.sceneSnapshot ? internal.sceneSnapshot() : null);
  const playheadSeconds = () => (internal.playheadTimeMs || 0) / 1000;
  const activeSpec = () => TAB_PROPERTIES[view.tab] || TAB_PROPERTIES.pos;

  function currentLayer() {
    if (internal.currentLayer) return internal.currentLayer();
    if (typeof window.selectedLayerId !== 'undefined' && typeof window.resolveLayer === 'function') {
      return window.resolveLayer(window.selectedLayerId);
    }
    return null;
  }

  function ensureTransform(layer) {
    if (!layer) return null;
    layer.transform = layer.transform || {};
    for (const [field, fallback] of Object.entries(TRANSFORM_DEFAULTS)) {
      if (!layer.transform[field]) layer.transform[field] = { value: [...fallback], kfs: [] };
    }
    return layer.transform;
  }

  function activeProperty() {
    const layer = currentLayer();
    if (!layer || !layer.transform) return null;
    return layer.transform[activeSpec().field];
  }

  function activePropertyKey() {
    return activeSpec().key;
  }

  function writeProperty(layer, field, values) {
    const property = ensureTransform(layer)[field];
    if (!property) return;
    if (property.kfs && property.kfs.length && internal.setKeyableValue) {
      internal.setKeyableValue(property, values);
      return;
    }
    if (property.kfs && property.kfs.length) {
      const time = playheadSeconds();
      const frame = property.kfs.find((entry) => Math.abs(Number(entry.t) - time) < 0.002);
      const copy = Array.isArray(values) ? [...values] : [values];
      if (frame) frame.v = copy;
      else {
        property.kfs.push({ t: time, v: copy, e: null, easing: null });
        property.kfs.sort((a, b) => Number(a.t) - Number(b.t));
      }
    }
    property.value = values;
  }

  function commitChange(layer, before) {
    if (!layer) return;
    layer.userTouched = true;
    if (before && internal.pushUndo) internal.pushUndo(before);
    if (internal.renderEngine && internal.renderEngine.renderAt) {
      internal.renderEngine.renderAt(internal.playheadTimeMs || 0);
    }
    if (internal.scheduleProjectSave) internal.scheduleProjectSave();
    refreshReadout();
    drawGizmo();
  }

  const { drawGizmo } = createGizmoController({
    mcInternal: internal,
    stageElement: stageElement,
    gizmoCanvas,
    getCurrentLayer: currentLayer,
    getActiveProp: activeProperty,
    ensureTransform,
    setTransformPropertyValue: writeProperty,
    commitTransformChange: commitChange,
    updateMoveTransformReadouts: refreshReadout,
    isAspectRatioLinked: () => view.linkAspect
  });

  function dragPad(element, onDelta) {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const finish = (event) => {
      dragging = false;
      try { element.releasePointerCapture(event.pointerId); } catch (error) {}
    };
    element.addEventListener('pointerdown', (event) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      element.setPointerCapture(event.pointerId);
    });
    element.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const deltaX = event.clientX - lastX;
      const deltaY = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      onDelta(deltaX, deltaY);
    });
    element.addEventListener('pointerup', finish);
    element.addEventListener('pointercancel', finish);
  }

  function dragWheel(element, onAngle) {
    let dragging = false;
    const measure = (event) => {
      const rect = element.getBoundingClientRect();
      const radians = Math.atan2(
        event.clientY - (rect.top + rect.height / 2),
        event.clientX - (rect.left + rect.width / 2)
      );
      let degrees = radians * (180 / Math.PI) + 90;
      if (degrees < 0) degrees += 360;
      onAngle(degrees);
      const needle = element.querySelector('#mcMtNeedle');
      if (needle) needle.style.transform = `rotate(${degrees}deg)`;
      const value = document.getElementById('mcMtWheelVal');
      if (value) value.textContent = `${degrees.toFixed(1)}°`;
    };
    const finish = (event) => {
      dragging = false;
      try { element.releasePointerCapture(event.pointerId); } catch (error) {}
    };
    element.addEventListener('pointerdown', (event) => {
      dragging = true;
      element.setPointerCapture(event.pointerId);
      measure(event);
    });
    element.addEventListener('pointermove', (event) => {
      if (dragging) measure(event);
    });
    element.addEventListener('pointerup', finish);
    element.addEventListener('pointercancel', finish);
  }

  function guidePad(icon, guideText, onDelta) {
    const pad = node('div', 'mc-mt-pad');
    const corners = [
      ['nw', './icons/mc_transform_guide_topleft.svg'],
      ['ne', './icons/mc_transform_guide_topright.svg'],
      ['sw', './icons/mc_transform_guide_bottomleft.svg'],
      ['se', './icons/mc_transform_guide_bottomright.svg']
    ];
    for (const [position, src] of corners) {
      const corner = node('div', `mc-mt-corner ${position}`);
      corner.appendChild(iconImage(src, ''));
      pad.appendChild(corner);
    }
    const guide = node('div', 'mc-mt-pad-guide');
    const guideIcon = iconImage(icon, '');
    guideIcon.width = 24;
    guideIcon.height = 24;
    guideIcon.style.opacity = '0.7';
    guide.append(guideIcon, node('span', '', guideText));
    pad.append(
      node('div', 'mc-mt-axis-h'),
      node('div', 'mc-mt-axis-v'),
      node('span', 'mc-mt-axis-tag-x', 'X'),
      node('span', 'mc-mt-axis-tag-y', 'Y'),
      guide
    );
    dragPad(pad, onDelta);
    return pad;
  }

  function rotationWheel(transform, layer) {
    const wrap = node('div', 'mc-mt-wheel-wrap');
    const degrees = Number(transform.rotation.value ? transform.rotation.value[0] : 0);
    const value = node('div', 'mc-mt-wheel-val', `${degrees.toFixed(1)}°`);
    value.id = 'mcMtWheelVal';
    const wheel = node('div', 'mc-mt-wheel');
    wheel.id = 'mcMtWheel';
    const needle = node('div', 'mc-mt-needle');
    needle.id = 'mcMtNeedle';
    needle.style.transform = `rotate(${degrees}deg)`;
    const dial = node('div');
    dial.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%" style="position:absolute;inset:0;pointer-events:none"><circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1" stroke-dasharray="2 6"/><line x1="50" y1="4" x2="50" y2="10" stroke="#00ffa8" stroke-width="2"/><line x1="96" y1="50" x2="90" y2="50" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/><line x1="50" y1="96" x2="50" y2="90" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/><line x1="4" y1="50" x2="10" y2="50" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/></svg>';
    wheel.append(needle, node('div', 'mc-mt-wheel-center'), dial.firstChild);
    wrap.append(value, wheel);
    dragWheel(wheel, (angle) => {
      const before = snapshot();
      writeProperty(layer, 'rotation', [Math.round(angle * 10) / 10]);
      commitChange(layer, before);
    });
    return wrap;
  }

  function refreshCenter() {
    const center = document.getElementById('mcMtCenter');
    if (!center) return;
    center.replaceChildren();
    const layer = currentLayer();
    if (!layer) return;
    const transform = ensureTransform(layer);

    if (view.tab === 'pos' || view.tab === 'pivot') {
      const pivotMode = view.tab === 'pivot';
      center.appendChild(guidePad(
        pivotMode ? './icons/mc_move_pivot.svg' : './icons/mc_move.svg',
        pivotMode ? 'Geser untuk memindahkan titik jangkar (pivot)' : 'Geser ke mana saja untuk memindahkan layer',
        (deltaX, deltaY) => {
          const before = snapshot();
          if (pivotMode) {
            const point = transform.pivot.value || [0, 0];
            writeProperty(layer, 'pivot', [Math.round(point[0] + deltaX), Math.round(point[1] + deltaY)]);
          } else {
            const point = transform.location.value || [0, 0, 0];
            writeProperty(layer, 'location', [
              Math.round(point[0] + deltaX),
              Math.round(point[1] + deltaY),
              point[2] || 0
            ]);
          }
          commitChange(layer, before);
        }
      ));
    } else if (view.tab === 'rot') {
      center.appendChild(rotationWheel(transform, layer));
    } else if (view.tab === 'scale') {
      center.appendChild(guidePad(
        './icons/mc_scale.svg',
        'Geser ke atas/kanan untuk memperbesar, ke bawah/kiri untuk memperkecil',
        (deltaX, deltaY) => {
          const before = snapshot();
          const current = transform.scale.value || [1, 1];
          const factor = (deltaX - deltaY) / 120;
          const nextX = Math.max(0.01, Math.round((current[0] + factor) * 100) / 100);
          const nextY = Math.max(
            0.01,
            Math.round((current[1] + (view.linkAspect ? factor : -deltaY / 120)) * 100) / 100
          );
          writeProperty(layer, 'scale', [nextX, nextY]);
          commitChange(layer, before);
        }
      ));
    } else if (view.tab === 'skew') {
      center.appendChild(guidePad(
        './icons/mc_skew.svg',
        'Geser horizontal untuk Skew X, vertikal untuk Skew Y',
        (deltaX, deltaY) => {
          const before = snapshot();
          const current = transform.skew.value || [0, 0];
          writeProperty(layer, 'skew', [
            Math.round((current[0] + deltaX * 0.2) * 10) / 10,
            Math.round((current[1] + deltaY * 0.2) * 10) / 10
          ]);
          commitChange(layer, before);
        }
      ));
    }
  }

  function pill(id, label, value, suffix, step) {
    const wrap = node('label', 'mc-mt-pill');
    const input = node('input');
    input.type = 'number';
    input.id = id;
    input.value = value;
    if (step !== undefined) input.step = step;
    wrap.append(node('span', '', label), input);
    if (suffix) wrap.appendChild(document.createTextNode(suffix));
    return wrap;
  }

  function toggleButton(id, label, active, title) {
    const button = node('button', `mc-mt-btn-toggle${active ? ' active' : ''}`, label);
    button.type = 'button';
    button.id = id;
    if (title) button.title = title;
    return button;
  }

  function bindPill(id, apply) {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('change', () => {
      const value = Number(input.value) || 0;
      const before = snapshot();
      apply(value);
      commitChange(currentLayer(), before);
    });
  }

  function refreshReadout() {
    const readout = document.getElementById('mcMtReadout');
    if (!readout) return;
    const layer = currentLayer();
    if (!layer) return;
    const transform = ensureTransform(layer);
    readout.replaceChildren();

    if (view.tab === 'pos') {
      const location = transform.location.value || [0, 0, 0];
      const pivotButton = toggleButton('mcMtTogglePivotBtn', 'Titik Jangkar (Pivot)', false);
      readout.append(
        pill('mcMtInpX', 'X', Math.round(location[0]), 'px'),
        pill('mcMtInpY', 'Y', Math.round(location[1]), 'px'),
        pill('mcMtInpZ', 'Z', Math.round(location[2] || 0)),
        pivotButton
      );
      bindPill('mcMtInpX', (value) => writeProperty(layer, 'location', [value, location[1], location[2] || 0]));
      bindPill('mcMtInpY', (value) => writeProperty(layer, 'location', [location[0], value, location[2] || 0]));
      bindPill('mcMtInpZ', (value) => writeProperty(layer, 'location', [location[0], location[1], value]));
      pivotButton.addEventListener('click', () => switchTab('pivot'));
    } else if (view.tab === 'pivot') {
      const point = transform.pivot.value || [0, 0];
      const backButton = toggleButton('mcMtBackPosBtn', 'Kembali ke Posisi', true);
      readout.append(
        pill('mcMtInpPX', 'Jangkar X', Math.round(point[0]), 'px'),
        pill('mcMtInpPY', 'Jangkar Y', Math.round(point[1]), 'px'),
        backButton
      );
      bindPill('mcMtInpPX', (value) => writeProperty(layer, 'pivot', [value, point[1]]));
      bindPill('mcMtInpPY', (value) => writeProperty(layer, 'pivot', [point[0], value]));
      backButton.addEventListener('click', () => switchTab('pos'));
    } else if (view.tab === 'rot') {
      const degrees = Number(transform.rotation.value ? transform.rotation.value[0] : 0);
      const resetButton = toggleButton('mcMtResetRot', 'Reset 0°', false);
      readout.append(pill('mcMtInpRot', 'Sudut', degrees, '°', 0.5), resetButton);
      bindPill('mcMtInpRot', (value) => writeProperty(layer, 'rotation', [value]));
      resetButton.addEventListener('click', () => {
        writeProperty(layer, 'rotation', [0]);
        commitChange(layer, snapshot());
        refreshCenter();
      });
    } else if (view.tab === 'scale') {
      const scale = transform.scale.value || [1, 1];
      const linkButton = toggleButton(
        'mcMtLinkAspect',
        view.linkAspect ? '🔗 Terkunci' : '🔓 Bebas',
        view.linkAspect,
        'Kunci perbandingan aspek'
      );
      readout.append(
        pill('mcMtInpSX', 'Skala X', scale[0], '', 0.1),
        linkButton,
        pill('mcMtInpSY', 'Skala Y', scale[1], '', 0.1)
      );
      bindPill('mcMtInpSX', (value) => writeProperty(layer, 'scale', [value, view.linkAspect ? value : scale[1]]));
      bindPill('mcMtInpSY', (value) => writeProperty(layer, 'scale', [view.linkAspect ? value : scale[0], value]));
      linkButton.addEventListener('click', () => {
        view.linkAspect = !view.linkAspect;
        refreshReadout();
      });
    } else if (view.tab === 'skew') {
      const skew = transform.skew.value || [0, 0];
      const resetButton = toggleButton('mcMtResetSkew', 'Reset 0°', false);
      readout.append(
        pill('mcMtInpSKX', 'Skew X', skew[0], '°', 0.5),
        pill('mcMtInpSKY', 'Skew Y', skew[1], '°', 0.5),
        resetButton
      );
      bindPill('mcMtInpSKX', (value) => writeProperty(layer, 'skew', [value, skew[1]]));
      bindPill('mcMtInpSKY', (value) => writeProperty(layer, 'skew', [skew[0], value]));
      resetButton.addEventListener('click', () => {
        writeProperty(layer, 'skew', [0, 0]);
        commitChange(layer, snapshot());
        refreshCenter();
      });
    }
  }

  function refreshKeyframeButton() {
    const button = document.getElementById('mcMtKfBtn');
    if (!button) return;
    const property = activeProperty();
    const time = playheadSeconds();
    const present = Boolean(property && property.kfs
      && property.kfs.some((entry) => Math.abs(Number(entry.t) - time) < 0.002));
    button.classList.toggle('active', present);
    const image = button.querySelector('img');
    if (image) image.src = present ? './icons/mc_keyframe_delete_big.svg' : './icons/mc_keyframe_add_big.svg';
  }

  function switchTab(tab) {
    if (tab === 'pos' && view.tab === 'pos') view.tab = 'pivot';
    else if (tab === 'pos' && view.tab === 'pivot') view.tab = 'pos';
    else view.tab = tab;

    document.querySelectorAll('#mcMtTabs .mc-mt-tab-btn').forEach((button) => {
      button.classList.toggle('active', button.dataset.tab === (view.tab === 'pivot' ? 'pos' : view.tab));
      button.classList.toggle('pivot-mode', view.tab === 'pivot' && button.dataset.tab === 'pos');
    });
    const label = document.getElementById('mcMtPosLabel');
    if (label) label.textContent = view.tab === 'pivot' ? 'Jangkar' : 'Posisi';
    const icon = document.getElementById('mcMtPosIcon');
    if (icon) icon.src = view.tab === 'pivot' ? './icons/mc_move_pivot.svg' : './icons/mc_move.svg';

    refreshCenter();
    refreshReadout();
    refreshKeyframeButton();
  }

  function openPanel(layer) {
    const target = layer || currentLayer();
    if (!target) {
      log('[EDIT] Pilih layer terlebih dahulu');
      return;
    }
    ensureTransform(target);
    panel.classList.add('on');
    const propsPanel = document.getElementById('mc-props');
    if (propsPanel) propsPanel.classList.remove('on');
    const elementBar = document.getElementById('mc-elembar');
    if (elementBar) elementBar.classList.remove('on');
    const hint = document.getElementById('simpleHint');
    if (hint) hint.remove();

    document.getElementById('mcMtLayerName').textContent = target.label || target.id;
    refreshCenter();
    refreshReadout();
    refreshKeyframeButton();
    drawGizmo();
  }

  function closePanel() {
    panel.classList.remove('on');
    const elementBar = document.getElementById('mc-elembar');
    if (elementBar && currentLayer()) elementBar.classList.add('on');
    drawGizmo();
  }

  function jumpToKeyframe(direction) {
    const property = activeProperty();
    if (!property || !property.kfs || !property.kfs.length) {
      log('[KEYFRAME] Tidak ada keyframe pada properti aktif');
      return;
    }
    const now = playheadSeconds();
    const candidates = property.kfs.filter((entry) => (
      direction < 0 ? Number(entry.t) < now - 0.005 : Number(entry.t) > now + 0.005
    ));
    if (!candidates.length) return;
    const target = candidates.reduce((best, entry) => (
      direction < 0
        ? (Number(entry.t) > Number(best.t) ? entry : best)
        : (Number(entry.t) < Number(best.t) ? entry : best)
    ));

    const targetMs = Math.round(Number(target.t) * 1000);
    if (internal.seek) internal.seek(targetMs);
    else {
      internal.playheadTimeMs = targetMs;
      if (internal.renderEngine && internal.renderEngine.renderAt) internal.renderEngine.renderAt(targetMs);
    }
    refreshKeyframeButton();
    refreshReadout();
    drawGizmo();
  }

  function resetActiveProperty() {
    const layer = currentLayer();
    if (!layer || !layer.transform) return;
    const before = snapshot();
    const spec = activeSpec();
    writeProperty(layer, spec.field, [...spec.reset]);
    commitChange(layer, before);
    refreshCenter();
    refreshReadout();
    refreshKeyframeButton();
    drawGizmo();
    log('[TRANSFORM] Properti di-reset');
  }

  const MULTI_ACTIONS = [
    {
      id: 'mcMGroup', title: 'Gabung jadi Grup biasa', label: 'Grup',
      artwork: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>',
      run: () => combineSelection('group')
    },
    {
      id: 'mcMMask', title: 'Grup Mask (layer atas memotong layer bawah)', label: 'Mask',
      artwork: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6" stroke-dasharray="2 2"/></svg>',
      run: () => combineSelection('mask')
    },
    {
      id: 'mcMExclude', title: 'Grup Exclude', label: 'Exclude',
      artwork: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="12" height="12"/><rect x="9" y="9" width="12" height="12"/></svg>',
      run: () => combineSelection('exclude')
    },
    {
      id: 'mcMDelete', title: 'Hapus layer terpilih', label: 'Hapus', className: 'danger',
      artwork: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/></svg>',
      run: () => { if (typeof window.deleteSelectedLayers === 'function') window.deleteSelectedLayers(); }
    },
    {
      id: 'mcMClear', title: 'Batal', className: 'ghost-cancel',
      artwork: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
      run: () => { if (typeof window.clearSelection === 'function') window.clearSelection(); }
    }
  ];

  function refreshMultiBar() {
    let bar = document.getElementById('mcMultiBar');
    if (!internal.selectedLayerIds || !internal.selectedLayerIds.size) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = node('div');
      bar.id = 'mcMultiBar';
      document.body.appendChild(bar);
    }

    const count = node('span', '', `${internal.selectedLayerIds.size} dipilih`);
    count.id = 'mcMultiCount';
    const buttons = MULTI_ACTIONS.map((action) => {
      const button = node('button', action.className || '');
      button.type = 'button';
      button.id = action.id;
      button.title = action.title;
      button.innerHTML = action.artwork;
      if (action.label) button.appendChild(node('span', '', action.label));
      button.addEventListener('click', action.run);
      return button;
    });
    bar.replaceChildren(count, ...buttons);
  }

  function combineSelection(kind) {
    if (!internal.activeScene || !internal.selectedLayerIds || !internal.selectedLayerIds.size) return;
    const layers = [...internal.selectedLayerIds]
      .map((id) => (typeof window.resolveLayer === 'function' ? window.resolveLayer(id) : null))
      .filter(Boolean);
    if (!layers.length) return;

    const meta = internal.currentSceneDimensions ? internal.currentSceneDimensions() : { width: 720, height: 1280, totalTimeMs: 10000, fps: 30 };
    const parentOf = (layer) => (internal.findParentArray ? internal.findParentArray(layer) : null);
    const parents = new Set(layers.map(parentOf));
    if (parents.size > 1) {
      log('[GRUP] Pilih layer dari level grup yang sama');
      return;
    }
    const parent = parents.values().next().value;
    if (!parent) return;

    const sources = layers.map((layer) => layer.sourceXml || '').filter(Boolean);
    if (!sources.length) return;

    const before = snapshot();
    const title = kind === 'mask' ? 'Grup Masker' : kind === 'exclude' ? 'Grup Exclude' : 'Grup';
    const attribute = kind === 'mask' ? ' mask="alpha"' : kind === 'exclude' ? ' blendMode="exclude"' : '';
    const innerScene = `<scene title="${title}" width="${meta.width}" height="${meta.height}" exportWidth="${meta.width}" exportHeight="${meta.height}" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="${meta.totalTimeMs}" fps="${meta.fps}">${sources.join('')}</scene>`;
    const groupMarkup = `<embedScene id="${internal.shortLayerId()}" label="${title}" startTime="0" endTime="${meta.totalTimeMs}"${attribute}>${innerScene}${internal.centeredTransformMarkup(Math.round(meta.width / 2), Math.round(meta.height / 2), 1)}</embedScene>`;

    const group = internal.layerFromMarkup(groupMarkup);
    if (!group) return;

    for (const layer of layers) {
      const holder = parentOf(layer);
      if (holder) holder.splice(holder.indexOf(layer), 1);
    }
    parent.push(group);

    if (internal.pushUndo) internal.pushUndo(before);
    internal.isDirty = true;
    internal.selectedLayerIds.clear();
    log(`[GRUP] ${sources.length} layer digabung jadi "${title}"`);
    refreshMultiBar();

    if (internal.refreshMediaKeepingGroup) {
      internal.refreshMediaKeepingGroup().then(() => {
        refreshMultiBar();
        drawGizmo();
      });
    }
  }

  document.getElementById('mcMtClose').addEventListener('click', closePanel);
  document.querySelectorAll('#mcMtTabs .mc-mt-tab-btn').forEach((button) => {
    button.addEventListener('click', () => switchTab(button.dataset.tab));
  });

  document.getElementById('mcMtKfBtn').addEventListener('click', () => {
    const layer = currentLayer();
    if (!layer || !layer.transform) return;
    const property = activeProperty();
    const time = playheadSeconds();
    const present = property && property.kfs
      && property.kfs.some((entry) => Math.abs(Number(entry.t) - time) < 0.002);
    if (present) {
      if (internal.removeKeyframeAtPlayhead) internal.removeKeyframeAtPlayhead(activePropertyKey());
    } else if (internal.insertKeyframe) {
      internal.insertKeyframe(activePropertyKey());
    }
    refreshKeyframeButton();
    drawGizmo();
  });
  document.getElementById('mcMtKfPrevBtn').addEventListener('click', () => jumpToKeyframe(-1));
  document.getElementById('mcMtKfNextBtn').addEventListener('click', () => jumpToKeyframe(1));
  document.getElementById('mcMtResetBtn').addEventListener('click', resetActiveProperty);
  document.getElementById('mcMtCurveBtn').addEventListener('click', () => {
    if (typeof window.openAnimationCurvePanel === 'function') {
      const layer = currentLayer();
      const key = activePropertyKey();
      const transformPanel = document.getElementById('mcMtPanel');
      if (transformPanel) transformPanel.classList.remove('on');
      window.openAnimationCurvePanel({
        prop: key,
        layer,
        onBack: () => {
          if (transformPanel) transformPanel.classList.add('on');
        }
      });
    } else if (internal.openCurveEditor) {
      internal.openCurveEditor();
    }
  });

  window.openMoveTransform = openPanel;
  window.closeMoveTransform = closePanel;
  window.drawGizmo = drawGizmo;
  window.refreshMultiBar = refreshMultiBar;

  const previousSelectionHandler = window.mcOnLayerSelected;
  window.mcOnLayerSelected = function (layer) {
    if (typeof previousSelectionHandler === 'function') previousSelectionHandler(layer);
    if (panel.classList.contains('on')) {
      if (!layer) closePanel();
      else {
        document.getElementById('mcMtLayerName').textContent = layer.label || layer.id;
        refreshCenter();
        refreshReadout();
        refreshKeyframeButton();
      }
    }
    drawGizmo();
  };

  window.mcOnRender = function () {
    drawGizmo();
    if (panel.classList.contains('on')) refreshKeyframeButton();
  };

  setInterval(() => {
    if (internal.selectedLayerIds) refreshMultiBar();
  }, 300);
  window.addEventListener('resize', drawGizmo);
}
