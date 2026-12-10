import {
  uiState,
  registerUiAction,
  callUiAction,
  getUiAction,
  isDockMode,
  updateParentButtonState,
} from './ui-store.js';
import { escapeHtml } from './dom-formatting.js';
import {
  liveShapeState,
  closeLiveShape,
  createValueSpinner,
  closeEditPoints,
  removeEditPointsCanvasOverlay,
} from './live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from './text-editor.js';
import { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

const appState = () => window.__MC_INTERNAL || {};
const playheadSeconds = (app) => (app.playheadTimeMs || 0) / 1000;
const isEffectOff = (effect) => Boolean(effect.disabled || effect.hidden === true || effect.hidden === 'true');

function repaint(app) {
  app.isDirty = true;
  app.renderEngine?.renderAt(app.playheadTimeMs || 0);
}

function snapshotForUndo(app) {
  if (app.pushUndo && app.sceneSnapshot) app.pushUndo(app.sceneSnapshot());
}

async function ensureEffectLoaded(app, effectId) {
  try {
    if (app.loadEffect) await app.loadEffect(effectId);
    else if (typeof app.renderEngine?.loadEffect === 'function') await app.renderEngine.loadEffect(effectId);
  } catch {}
}

function startingValue(definition) {
  const raw = definition.default;
  if (definition.dataType === 'color') {
    if (typeof raw === 'string') return hexToRgba(raw);
    return Array.isArray(raw) ? raw : [1, 1, 1, 1];
  }
  return Array.isArray(raw) ? raw : [Number(raw) || 0];
}

function freshParameter(definition) {
  return {
    id: definition.id,
    dataType: definition.dataType,
    channel: { value: startingValue(definition), kfs: [] },
  };
}

function recordValueAtPlayhead(app, parameter, value) {
  const frames = parameter.channel.kfs;
  if (!frames?.length) return;
  const at = playheadSeconds(app);
  const existing = frames.find((frame) => Math.abs(Number(frame.t) - at) < 0.002);
  if (existing) {
    existing.v = value;
    return;
  }
  frames.push({ t: at, v: value, e: null, easing: null });
  frames.sort((left, right) => left.t - right.t);
}

async function openMobileEffectPicker(layer, onAdded) {
  const app = appState();
  const catalog = await loadEffectCatalog();
  const filter = { category: 'all', text: '' };

  const sheet = document.createElement('div');
  sheet.id = 'mc-effect-picker-sheet';
  sheet.innerHTML = `<div class="mc-fx-picker-box">
    <div class="mc-fx-picker-header">
      <span style="font-size:15px;font-weight:700;color:#fff;">Tambah Efek</span>
      <button id="mc-fx-picker-close" style="background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer;padding:4px 8px;">✕</button>
    </div>
    <div class="mc-fx-search-bar" style="display:flex;align-items:center;gap:8px;">
      <input type="text" id="mc-fx-picker-search" placeholder="Cari efek..." class="mc-import-input" style="flex:1;background:#090a0e;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:8px 12px;color:#fff;font-size:13px;box-sizing:border-box;">
      <button id="mc-fx-search-clear" style="background:transparent;border:0;color:#8c93a7;cursor:pointer;font-size:14px;display:none;padding:4px;">✕</button>
    </div>
    <div class="mc-fx-cats-bar">${EFFECT_CATEGORIES.map((category) => `
      <button class="mc-fx-cat-chip ${category.id === 'all' ? 'active' : ''}" data-cat="${category.id}">${category.label}</button>`).join('')}
    </div>
    <div id="mc-fx-grid" class="mc-fx-picker-grid"></div>
  </div>`;
  document.body.appendChild(sheet);

  const grid = sheet.querySelector('#mc-fx-grid');
  const searchField = sheet.querySelector('#mc-fx-picker-search');
  const clearButton = sheet.querySelector('#mc-fx-search-clear');

  sheet.querySelector('#mc-fx-picker-close').onclick = () => sheet.remove();
  sheet.onclick = (event) => {
    if (event.target === sheet) sheet.remove();
  };
  searchField.oninput = () => {
    filter.text = searchField.value.trim().toLowerCase();
    clearButton.style.display = filter.text ? 'block' : 'none';
    drawCards();
  };
  clearButton.onclick = () => {
    searchField.value = '';
    filter.text = '';
    clearButton.style.display = 'none';
    searchField.focus();
    drawCards();
  };
  const chips = [...sheet.querySelectorAll('.mc-fx-cat-chip')];
  chips.forEach((chip) => {
    chip.onclick = () => {
      chips.forEach((other) => other.classList.remove('active'));
      chip.classList.add('active');
      filter.category = chip.dataset.cat;
      drawCards();
    };
  });

  function matchingEffects() {
    return catalog.filter((effect) => {
      if (filter.category !== 'all' && effect.category !== filter.category) return false;
      if (!filter.text) return true;
      const fields = [effect.name, effect.id, effect.desc, ...(effect.tags || [])];
      return fields.some((field) => field?.toLowerCase().includes(filter.text));
    });
  }

  function drawCards() {
    const matches = matchingEffects();
    if (!matches.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#8c93a7;padding:30px;font-size:12px;">Tidak ada efek yang cocok</div>';
      return;
    }
    grid.innerHTML = matches.slice(0, 100).map((effect) => {
      const badges = [
        `<span class="mc-fx-tag-badge cat">${escapeHtml(effect.categoryLabel || effect.category || 'Efek')}</span>`,
        ...(effect.tags || []).slice(0, 2).map((tag) => `<span class="mc-fx-tag-badge">${escapeHtml(tag)}</span>`),
      ].join('');
      return `<div class="mc-fx-card" data-id="${escapeHtml(effect.id)}">
        <div class="mc-fx-card-thumb">
          <img src="${effect.thumb || './icons/mc_effects.svg'}" onerror="this.src='./icons/mc_effects.svg';this.style.width='36px';this.style.height='36px';" alt="${escapeHtml(effect.name)}">
        </div>
        <div class="mc-fx-card-title">${escapeHtml(effect.name)}</div>
        <div class="mc-fx-card-tags">${badges}</div>
        ${effect.desc ? `<div class="mc-fx-card-desc">${escapeHtml(effect.desc)}</div>` : ''}
      </div>`;
    }).join('');

    grid.querySelectorAll('.mc-fx-card').forEach((card) => {
      card.onclick = () => addChosenEffect(card.dataset.id);
    });
  }

  async function addChosenEffect(effectId) {
    const definition = catalog.find((effect) => effect.id === effectId);
    sheet.remove();
    layer.effects = layer.effects || [];
    const created = {
      id: effectId,
      name: definition ? definition.name : effectId.split('.').pop(),
      shortId: effectId.split('.').pop(),
      enabled: true,
      hidden: false,
      locallyApplied: true,
      params: (definition?.params || [])
        .filter((parameter) => parameter.tag !== 'tip')
        .map(freshParameter),
      _meta: definition,
    };
    layer.effects.push(created);
    await ensureEffectLoaded(app, effectId);
    snapshotForUndo(app);
    repaint(app);
    onAdded?.(created);
  }

  drawCards();
}

function renderEffects(host, layer, selectedEffect = null) {
  const app = appState();
  layer.effects = layer.effects || [];
  if (selectedEffect) {
    renderEffectInspector(host, layer, selectedEffect);
    return;
  }

  host.innerHTML = `<div style="display:flex;flex-direction:column;gap:12px;">
    <button id="mc-btn-add-fx" class="mc-btn-add-fx">
      <img src="./icons/mc_add_mini.svg" style="width:18px;height:18px;filter:brightness(0) invert(1);" alt="+">
      <span>TAMBAH EFEK</span>
    </button>
    <div id="mc-fx-list-container" class="mc-fx-list"></div>
  </div>`;

  const list = host.querySelector('#mc-fx-list-container');
  if (!layer.effects.length) {
    list.innerHTML = '<div style="text-align:center;color:#8c93a7;padding:24px 16px;font-size:12px;">Belum ada efek ditambahkan ke layer ini</div>';
  }

  layer.effects.forEach((effect, index) => {
    const row = document.createElement('div');
    row.className = 'mc-fx-item';
    row.style.cursor = 'pointer';
    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex:1;overflow:hidden;">
        <button class="mc-fx-toggle" style="background:transparent;border:0;cursor:pointer;padding:4px;display:flex;align-items:center;">
          <img src="./icons/mc_visibility.svg" style="width:18px;height:18px;filter:brightness(0) invert(${isEffectOff(effect) ? '0.4' : '1'});">
        </button>
        <div style="display:flex;flex-direction:column;gap:2px;overflow:hidden;">
          <span class="mc-fx-name" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(effect.name || effect.id || `Efek ${index + 1}`)}</span>
          <span style="font-size:10px;color:#8c93a7;">${(effect.params || []).length} parameter</span>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <button class="mc-fx-del" data-idx="${index}" style="background:transparent;border:0;cursor:pointer;padding:4px;">
          <img src="./icons/mc_delete.svg" alt="Hapus">
        </button>
      </div>`;

    row.querySelector('.mc-fx-toggle').addEventListener('click', (event) => {
      event.stopPropagation();
      const nextOff = !isEffectOff(effect);
      effect.disabled = nextOff;
      effect.hidden = nextOff;
      renderEffects(host, layer);
      repaint(app);
    });
    row.querySelector('.mc-fx-del').addEventListener('click', (event) => {
      event.stopPropagation();
      layer.effects.splice(index, 1);
      renderEffects(host, layer);
      snapshotForUndo(app);
      repaint(app);
    });
    row.addEventListener('click', () => renderEffects(host, layer, effect));
    list.appendChild(row);
  });

  host.querySelector('#mc-btn-add-fx').addEventListener('click', () => {
    callUiAction('openMobileEffectPicker', layer, (created) => renderEffects(host, layer, created));
  });
}

async function renderEffectInspector(host, layer, effect) {
  const app = appState();
  const catalog = await loadEffectCatalog();
  const definition = effect._meta || catalog.find((entry) => entry.id === effect.id) || {
    id: effect.id,
    name: effect.name || effect.id.split('.').pop(),
    params: [],
  };
  await ensureEffectLoaded(app, effect.id);

  const seconds = playheadSeconds(app);
  const markedHere = (effect.params || []).some((parameter) =>
    parameter.channel?.kfs?.some((frame) => Math.abs(Number(frame.t) - seconds) < 0.002));

  host.innerHTML = `<div class="mc-fx-inspector">
    <div class="mc-fx-inspector-header">
      <button id="mc-fx-insp-back" class="mc-fx-inspector-back">
        <span>←</span><span>${escapeHtml(effect.name || definition.name || 'Efek')}</span>
      </button>
      <div class="mc-fx-inspector-actions">
        <button id="mc-fx-insp-toggle" class="mc-fx-inspector-btn" title="Toggle Efek">
          <img src="./icons/mc_visibility.svg" style="filter:brightness(0) invert(${isEffectOff(effect) ? '0.4' : '1'});">
        </button>
        <button id="mc-fx-insp-delete" class="mc-fx-inspector-btn" title="Hapus Efek">
          <img src="./icons/mc_delete.svg" alt="Hapus">
        </button>
      </div>
    </div>
    <div class="mc-fx-kf-toolbar">
      <div style="font-size:11px;font-weight:600;color:#8c93a7;">Playhead: <span style="color:#fff;">${seconds.toFixed(2)}s</span></div>
      <button id="mc-fx-insp-kf-btn" class="mc-fx-kf-btn ${markedHere ? 'active' : ''}">
        <span>${markedHere ? '◆− Hapus Keyframe' : '◆+ Tambah Keyframe'}</span>
      </button>
    </div>
    <div id="mc-fx-params-box" class="mc-fx-param-list"></div>
  </div>`;

  host.querySelector('#mc-fx-insp-back').onclick = () => renderEffects(host, layer, null);
  host.querySelector('#mc-fx-insp-toggle').onclick = () => {
    const nextOff = !isEffectOff(effect);
    effect.disabled = nextOff;
    effect.hidden = nextOff;
    repaint(app);
    renderEffectInspector(host, layer, effect);
  };
  host.querySelector('#mc-fx-insp-delete').onclick = () => {
    const index = layer.effects.indexOf(effect);
    if (index >= 0) layer.effects.splice(index, 1);
    snapshotForUndo(app);
    repaint(app);
    renderEffects(host, layer, null);
  };
  host.querySelector('#mc-fx-insp-kf-btn').onclick = () => {
    const at = playheadSeconds(app);
    for (const parameter of effect.params || []) {
      if (!parameter.channel) continue;
      parameter.channel.kfs = parameter.channel.kfs || [];
      const frames = parameter.channel.kfs;
      const found = frames.findIndex((frame) => Math.abs(Number(frame.t) - at) < 0.002);
      if (found >= 0) frames.splice(found, 1);
      else {
        frames.push({ t: at, v: parameter.channel.value.slice(), e: null, easing: null });
        frames.sort((left, right) => left.t - right.t);
      }
    }
    snapshotForUndo(app);
    repaint(app);
    renderEffectInspector(host, layer, effect);
  };

  const box = host.querySelector('#mc-fx-params-box');
  const definitions = definition.params || [];
  if (!definitions.length && !effect.params?.length) {
    box.innerHTML = '<div style="text-align:center;color:#8c93a7;padding:16px;font-size:12px;">Efek ini tidak memiliki parameter yang dapat diubah</div>';
    return;
  }

  effect.params = effect.params || [];
  for (const parameterDefinition of definitions) {
    box.appendChild(parameterCard(app, effect, parameterDefinition));
  }
}

function parameterCard(app, effect, definition) {
  if (definition.tag === 'tip') {
    const tip = document.createElement('div');
    tip.className = 'mc-fx-tip-card';
    tip.textContent = definition.default || definition.label || '';
    return tip;
  }

  let parameter = effect.params.find((entry) => entry.id === definition.id);
  if (!parameter) {
    parameter = freshParameter(definition);
    effect.params.push(parameter);
  }

  const card = document.createElement('div');
  card.className = 'mc-fx-param-card';
  const title = escapeHtml(definition.label || definition.id);

  if (definition.dataType === 'bool' || definition.tag === 'switch') {
    const on = Boolean(parameter.channel.value?.[0]);
    card.innerHTML = `<div class="mc-fx-switch-row">
      <span class="mc-fx-param-title">${title}</span>
      <label class="mc-switch" style="position:relative;display:inline-block;width:38px;height:22px;margin:0;">
        <input type="checkbox" ${on ? 'checked' : ''} style="opacity:0;width:0;height:0;">
        <span class="mc-switch-slider" style="position:absolute;cursor:pointer;inset:0;background:${on ? 'var(--mc-accent-gray)' : '#252a3b'};border-radius:22px;transition:0.2s;"></span>
      </label>
    </div>`;
    const checkbox = card.querySelector('input[type="checkbox"]');
    const track = card.querySelector('.mc-switch-slider');
    checkbox.onchange = () => {
      const value = checkbox.checked ? 1 : 0;
      track.style.background = checkbox.checked ? 'var(--mc-accent-gray)' : '#252a3b';
      parameter.channel.value = [value];
      recordValueAtPlayhead(app, parameter, [value]);
      repaint(app);
    };
    return card;
  }

  if (definition.dataType === 'color' || definition.tag === 'color') {
    const currentHex = rgbaToHex(parameter.channel.value);
    const presets = ['#ffffff', '#000000', '#ff3b30', '#34c759', '#007aff', '#5856d6', '#ff9500', '#1fc8ee'];
    card.innerHTML = `<div class="mc-fx-color-row">
        <span class="mc-fx-param-title">${title}</span>
        <div class="mc-fx-color-preview-box">
          <input type="color" class="mc-fx-native-color" value="${currentHex}" style="width:32px;height:32px;border:0;padding:0;background:transparent;cursor:pointer;">
          <span class="mc-fx-color-hex">${currentHex.toUpperCase()}</span>
        </div>
      </div>
      <div class="mc-fx-palette">${presets.map((hex) => `
        <div class="mc-fx-palette-chip" data-color="${hex}" style="background:${hex};"></div>`).join('')}
      </div>`;
    const picker = card.querySelector('.mc-fx-native-color');
    const readout = card.querySelector('.mc-fx-color-hex');
    const applyHex = (hex) => {
      const rgba = hexToRgba(hex);
      parameter.channel.value = rgba;
      picker.value = hex;
      readout.textContent = hex.toUpperCase();
      recordValueAtPlayhead(app, parameter, rgba.slice());
      repaint(app);
    };
    picker.oninput = () => applyHex(picker.value);
    card.querySelectorAll('.mc-fx-palette-chip').forEach((chip) => {
      chip.onclick = () => applyHex(chip.dataset.color);
    });
    return card;
  }

  if (definition.choices?.length) {
    const current = parameter.channel.value?.[0] || 0;
    card.innerHTML = `<div class="mc-fx-selector-row">
      <span class="mc-fx-param-title">${title}</span>
      <select class="mc-fx-select">${definition.choices.map((choice) => `
        <option value="${choice.value}" ${choice.value === current ? 'selected' : ''}>${escapeHtml(choice.label)}</option>`).join('')}
      </select>
    </div>`;
    const dropdown = card.querySelector('.mc-fx-select');
    dropdown.onchange = () => {
      parameter.channel.value = [parseInt(dropdown.value) || 0];
      repaint(app);
    };
    return card;
  }

  const bounds = {
    min: definition.min !== undefined ? definition.min : 0,
    max: definition.max !== undefined ? definition.max : definition.isPercent ? 1 : definition.isAngle ? 360 : 10,
    step: definition.step !== undefined ? definition.step : 0.01,
  };
  const numericValue = () => {
    const value = Number(parameter.channel.value?.[0]);
    return Number.isFinite(value) ? value : Number(definition.default) || 0;
  };
  const format = (value) => {
    if (definition.isPercent) return `${(value * 100).toFixed(0)}%`;
    if (definition.isAngle) return `${value.toFixed(1)}°`;
    if (definition.dataType === 'int') return `${Math.round(value)}`;
    return value.toFixed(2);
  };

  card.innerHTML = `<div class="mc-ls-row mc-ls-row-spinner" style="margin:0;padding:6px 0;">
    <span class="mc-ls-prop-label">${title}</span>
    <div class="mc-ls-spinner-wrap"><canvas class="mc-ls-spinner-canvas"></canvas></div>
    <div class="mc-ls-prop-value">${format(numericValue())}</div>
  </div>`;
  const readout = card.querySelector('.mc-ls-prop-value');
  createValueSpinner(card.querySelector('.mc-ls-spinner-canvas'), {
    ...bounds,
    getVal: numericValue,
    setVal: (next) => {
      const clamped = Math.max(bounds.min, Math.min(bounds.max, next));
      readout.textContent = format(clamped);
      parameter.channel.value = [clamped];
      recordValueAtPlayhead(app, parameter, [clamped]);
      repaint(app);
    },
    onChange: () => snapshotForUndo(app),
  });
  return card;
}

let previousOnLayerSelected = null;

function setDisplay(element, display) {
  if (element) element.style.display = display;
}

function setEnabledLook(element, enabled) {
  if (!element) return;
  element.style.opacity = enabled ? '1' : '0.3';
  element.style.pointerEvents = enabled ? 'auto' : 'none';
}

function initLayerSelectionHook() {
  previousOnLayerSelected = window.mcOnLayerSelected;
  window.mcOnLayerSelected = (layer) => {
    const app = appState();
    if (app.selectedLayerIds?.size > 0) return;

    if (liveShapeState.activeLiveShapeLayer && liveShapeState.activeLiveShapeLayer !== layer) closeLiveShape(false);
    if (liveShapeState.activeEditPointsLayer && liveShapeState.activeEditPointsLayer !== layer) closeEditPoints(false);
    const editingText = getActiveTextEditorLayer();
    if (editingText && editingText !== layer) closeTextEditor(false);

    uiState.currentSelectedLayer = layer;
    if (typeof previousOnLayerSelected === 'function') previousOnLayerSelected(layer);

    const byId = (id) => document.getElementById(id);
    const parts = {
      defaultBar: byId('mc-navbar-default'),
      elementBar: byId('mc-navbar-element'),
      timeline: byId('mc-timeline-view'),
      elementPanel: byId('mc-element-edit-panel'),
      contextLabel: byId('mc-context-text'),
      contextIcon: byId('mc-context-icon'),
      cameraButton: byId('mc-btn-camera'),
      contextButton: byId('mc-btn-editcontext'),
      colorButton: byId('mc-btn-colorfill'),
      borderButton: byId('mc-btn-bordershadow'),
    };
    setDisplay(byId('mc-navbar-liveshape'), 'none');
    setDisplay(byId('mc-navbar-editpoints'), 'none');
    setDisplay(byId('mc-navbar-textedit'), 'none');

    if (layer) {
      const camera = layer.tag === 'camera';
      setDisplay(parts.cameraButton, camera ? 'flex' : 'none');
      setDisplay(parts.contextButton, camera ? 'none' : 'flex');
      setEnabledLook(parts.colorButton, !camera);
      setEnabledLook(parts.borderButton, !camera);
      setDisplay(parts.defaultBar, 'none');
      setDisplay(parts.elementBar, 'flex');
      const titleField = byId('mc-elem-title');
      if (titleField) titleField.value = layer.label || layer.id || 'Layer';
      updateParentButtonState(layer);
      setDisplay(parts.timeline, isDockMode() ? 'flex' : 'none');
      setDisplay(parts.elementPanel, 'flex');

      if (parts.contextLabel && parts.contextIcon) {
        const contexts = [
          [Boolean(app.isGroup?.(layer)), 'Edit Grup', './icons/mc_groupelements.svg'],
          [layer.tag === 'text', 'Edit Teks', './icons/mc_edit_text.svg'],
          [Boolean(layer.path || layer.points || layer.tag === 'drawing' || layer.tag === 'vector'), 'Edit Poin', './icons/mc_editpoint.svg'],
          [true, 'Edit Bentuk', './icons/mc_add_shape.svg'],
        ];
        const [, label, icon] = contexts.find(([matches]) => matches);
        parts.contextLabel.textContent = label;
        parts.contextIcon.src = icon;
      }
    } else {
      setDisplay(parts.cameraButton, 'none');
      setDisplay(parts.contextButton, 'flex');
      setEnabledLook(parts.colorButton, true);
      setEnabledLook(parts.borderButton, true);
      setDisplay(parts.defaultBar, 'flex');
      setDisplay(parts.elementBar, 'none');
      setDisplay(byId('mc-navbar-setting'), 'none');
      setDisplay(parts.timeline, 'flex');
      setDisplay(parts.elementPanel, 'none');
      byId('mc-subpanel-container')?.classList.remove('open');
      byId('mc-liveshape-panel')?.classList.remove('open');
      byId('mc-editpoints-panel')?.classList.remove('open');
      setDisplay(byId('mc-text-edit-bar'), 'none');
      if (typeof closeTextPopups === 'function') closeTextPopups();
      removeEditPointsCanvasOverlay();
    }

    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
  };
}

registerUiAction('openMobileEffectPicker', openMobileEffectPicker);
registerUiAction('loadEffectCatalog', loadEffectCatalog);

export { openMobileEffectPicker, renderEffects, renderEffectInspector, previousOnLayerSelected, previousOnLayerSelected as origOnLayerSelected, initLayerSelectionHook };
