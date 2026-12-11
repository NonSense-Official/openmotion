import { callUiAction } from '../shared/ui-store.js';
import { escapeHtml } from '../shared/dom-formatting.js';
import { loadEffectCatalog } from '../../catalog/effects/effects-catalog.js';
import {
  appState,
  playheadSeconds,
  isEffectOff,
  repaint,
  snapshotForUndo,
  ensureEffectLoaded,
} from './inspector-effects-model.js';
import { parameterCard } from './inspector-effects-parameter.js';

export function renderEffects(host, layer, selectedEffect = null) {
  const app = appState();
  layer.effects = layer.effects || [];
  if (selectedEffect) {
    renderEffectInspector(host, layer, selectedEffect);
    return;
  }

  host.innerHTML = `<div style="display:flex;flex-direction:column;gap:12px;">
    <button id="mc-btn-add-fx" class="mc-btn-add-fx">
      <img src="./icons/mc_add_mini.svg" style="width:18px;height:18px;filter:brightness(0) invert(1);" alt="+">
      <span>ADD EFFECT</span>
    </button>
    <div id="mc-fx-list-container" class="mc-fx-list"></div>
  </div>`;

  const list = host.querySelector('#mc-fx-list-container');
  if (!layer.effects.length) {
    list.innerHTML = '<div style="text-align:center;color:#8c93a7;padding:24px 16px;font-size:12px;">No effects added to this layer yet</div>';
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
          <span class="mc-fx-name" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(effect.name || effect.id || `Effect ${index + 1}`)}</span>
          <span style="font-size:10px;color:#8c93a7;">${(effect.params || []).length} parameter</span>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <button class="mc-fx-del" data-idx="${index}" style="background:transparent;border:0;cursor:pointer;padding:4px;">
          <img src="./icons/mc_delete.svg" alt="Delete">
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

export async function renderEffectInspector(host, layer, effect) {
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
        <span>←</span><span>${escapeHtml(effect.name || definition.name || 'Effect')}</span>
      </button>
      <div class="mc-fx-inspector-actions">
        <button id="mc-fx-insp-toggle" class="mc-fx-inspector-btn" title="Toggle Effect">
          <img src="./icons/mc_visibility.svg" style="filter:brightness(0) invert(${isEffectOff(effect) ? '0.4' : '1'});">
        </button>
        <button id="mc-fx-insp-delete" class="mc-fx-inspector-btn" title="Delete Effect">
          <img src="./icons/mc_delete.svg" alt="Delete">
        </button>
      </div>
    </div>
    <div class="mc-fx-kf-toolbar">
      <div style="font-size:11px;font-weight:600;color:#8c93a7;">Playhead: <span style="color:#fff;">${seconds.toFixed(2)}s</span></div>
      <button id="mc-fx-insp-kf-btn" class="mc-fx-kf-btn ${markedHere ? 'active' : ''}">
        <span>${markedHere ? '◆− Delete Keyframe' : '◆+ Add Keyframe'}</span>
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
    box.innerHTML = '<div style="text-align:center;color:#8c93a7;padding:16px;font-size:12px;">This effect has no editable parameters</div>';
    return;
  }

  effect.params = effect.params || [];
  for (const parameterDefinition of definitions) {
    box.appendChild(parameterCard(app, effect, parameterDefinition));
  }
}
