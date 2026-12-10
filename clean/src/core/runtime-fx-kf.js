import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { parseHexColor, parseEasingExpression, LINEAR_EASING_MAP } from './easing.js';
import { evaluateChannel } from './geometry.js';

export function initRuntimeFxKf() {
  const state = sharedRuntimeState;
  const log = (message) => state.appendLogMessage(message);
  const markDirty = () => { state.isDirty = true; };

  let effectCatalogCache = null;
  let dialogLayer = null;
  let activeCurveProperty = 'loc';

  function renderPreview() {
    try {
      if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
    } catch {}
  }

  async function loadEffectCatalog() {
    if (effectCatalogCache) return effectCatalogCache;
    const index = await (await fetch('./effect-index.json')).json();
    const seenFiles = new Set();
    const entries = [];
    for (const id of Object.keys(index)) {
      const fileName = index[id];
      if (typeof fileName !== 'string' || !fileName.endsWith('.xml')) continue;
      if (seenFiles.has(fileName)) continue;
      seenFiles.add(fileName);
      entries.push({ id, fileName });
    }

    const catalog = [];
    for (let start = 0; start < entries.length; start += 24) {
      const batch = entries.slice(start, start + 24);
      const loaded = await Promise.all(batch.map(async (entry) => {
        let xml = '';
        try {
          const response = await fetch(`./effects/${entry.fileName}`);
          if (response.ok) xml = await response.text();
        } catch {}
        const nameMatch = /<effect\b[^>]*\bname="([^"]*)"/.exec(xml);
        const categoryMatch = /<effect\b[^>]*\bcategory="([^"]*)"/.exec(xml);
        return {
          id: entry.id,
          fileName: entry.fileName,
          name: nameMatch ? nameMatch[1] : entry.id,
          category: categoryMatch ? categoryMatch[1] : 'other',
          xml,
        };
      }));
      catalog.push(...loaded);
    }

    effectCatalogCache = {
      list: catalog,
      byId: new Map(catalog.map((entry) => [entry.id, entry])),
    };
    return effectCatalogCache;
  }

  function buildEffectFromXml(xml, id) {
    try {
      const documentNode = new DOMParser().parseFromString(xml, 'text/xml');
      const effectElement = documentNode.querySelector('effect');
      if (!effectElement) return null;

      const params = [];
      effectElement.querySelectorAll('params > *').forEach((paramElement) => {
        const paramId = paramElement.getAttribute('id');
        if (!paramId) return;
        const tagName = paramElement.tagName;
        const defaultValue = paramElement.getAttribute('default');
        const numericList = (defaultValue || '').split(',').map(Number);

        let dataType;
        let value;
        if (tagName === 'spinner' || tagName === 'slider') {
          dataType = 'float';
          value = [Number(defaultValue) || 0];
        } else if (tagName === 'switch') {
          dataType = 'bool';
          value = [defaultValue === 'true' || defaultValue === '1' ? 1 : 0];
        } else if (tagName === 'color') {
          dataType = 'color';
          value = parseHexColor(defaultValue || '#ffffffff');
        } else if (tagName === 'point') {
          dataType = 'vec2';
          value = numericList;
        } else if (tagName === 'xyz' || tagName === 'hue-disc') {
          dataType = 'vec3';
          value = numericList;
        } else if (tagName === 'selector') {
          dataType = 'int';
          value = [parseInt(defaultValue) || 0];
        } else {
          return;
        }

        if (!Array.isArray(value)) value = [Number(value) || 0];
        while (dataType === 'vec2' && value.length < 2) value.push(0);
        while (dataType === 'vec3' && value.length < 3) value.push(0);
        params.push({
          id: paramId,
          dataType,
          channel: { value, kfs: [] },
        });
      });

      return {
        id,
        shortId: String(id).split('.').pop(),
        locallyApplied: true,
        hidden: false,
        params,
      };
    } catch {
      return null;
    }
  }

  function readParamDefinition(entry, paramId) {
    if (!entry || !entry.xml) return null;
    const escapedId = paramId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`<param\\s+[^>]*\\bid="${escapedId}"[^>]*>`, 'i').exec(entry.xml)
      || new RegExp(`<[a-z]+[^>]*\\bid="${escapedId}"[^>]*/?>`, 'i').exec(entry.xml);
    if (!match) return null;
    const tagText = match[0];
    const numberAttribute = (name, fallback) => {
      const attributeMatch = tagText.match(new RegExp(`${name}="(-?[\\d.]+)"`));
      return attributeMatch ? Number(attributeMatch[1]) : fallback;
    };
    return {
      min: numberAttribute('min', 0),
      max: numberAttribute('max', 100),
      step: numberAttribute('step', 0.01),
      choices: [...tagText.matchAll(/<choice\s+value="([^"]*)"/g)].map((choice) => choice[1]),
      isPercent: /\btype="percent"/.test(tagText),
      isAngleDegrees: /\btype="angle"/.test(tagText),
    };
  }

  function writeChannelValue(channel, value, animate) {
    channel.value = Array.isArray(value) ? value : [value];
    if (!animate && !(channel.kfs && channel.kfs.length)) return;
    if (!channel.kfs) channel.kfs = [];
    const timeSec = state.playheadTimeMs / 1000;
    const existingIndex = channel.kfs.findIndex(
      (keyframe) => Math.abs(Number(keyframe.t) - timeSec) < 0.001,
    );
    const keyframe = { t: timeSec, v: channel.value, e: null, easing: null };
    if (existingIndex >= 0) channel.kfs[existingIndex] = keyframe;
    else channel.kfs.push(keyframe);
    channel.kfs.sort((left, right) => left.t - right.t);
  }

  async function addEffectToLayer(layer, entry) {
    const effect = buildEffectFromXml(entry.xml, entry.id);
    if (!effect) {
      log(`[FX] gagal parse efek ${entry.id}`);
      return;
    }
    const snapshot = state.sceneSnapshot();
    layer.effects.push(effect);
    state.pushUndo(snapshot);
    markDirty();
    log(`[FX] Tambah efek "${entry.name}" ke "${layer.label || layer.id}"`);
    await state.refreshMediaKeepingGroup();
    if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
  }

  function effectParamAt(effectIndex, paramIndex) {
    const layer = dialogLayer;
    const effect = layer && layer.effects && layer.effects[effectIndex];
    const param = effect && effect.params && effect.params[paramIndex];
    return { layer, effect, param };
  }

  function openEffectDialog() {
    const layer = state.currentLayer();
    if (!layer || document.getElementById('mc-fx-back')) return;
    dialogLayer = layer;

    const backdrop = document.createElement('div');
    backdrop.id = 'mc-fx-back';
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:100004;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    backdrop.innerHTML = '<div class="mc-dialog" style="max-width:560px;min-width:min(92vw,560px)"><h2>Efek — <span id="mc-fx-layer">'
      + (layer.label || layer.id) + '</span></h2>'
      + '<div class="mc-fx-tabs"><button type="button" class="mc-chip on" data-tab="browse">Tambah Efek</button><button type="button" class="mc-chip" data-tab="set">Efek Aktif ('
      + (layer.effects ? layer.effects.length : 0) + ')</button></div>'
      + '<div id="mc-fx-browse"><input type="search" id="mc-fx-q" placeholder="Cari efek…" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:9px 10px;margin:8px 0"><div id="mc-fx-cats" style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px"></div><div id="mc-fx-list" style="max-height:46vh;overflow:auto"></div></div>'
      + '<div id="mc-fx-set" style="display:none;max-height:52vh;overflow:auto"></div></div>';
    document.body.appendChild(backdrop);

    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) backdrop.remove();
    });

    backdrop.querySelector('.mc-fx-tabs').addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      backdrop.querySelectorAll('.mc-fx-tabs button').forEach((tab) => {
        tab.classList.toggle('on', tab === button);
      });
      const tabName = button.dataset.tab;
      backdrop.querySelector('#mc-fx-browse').style.display = tabName === 'browse' ? '' : 'none';
      backdrop.querySelector('#mc-fx-set').style.display = tabName === 'set' ? '' : 'none';
      if (tabName === 'set') renderActiveEffects();
    });

    const searchInput = backdrop.querySelector('#mc-fx-q');
    searchInput.addEventListener('input', () => renderEffectBrowser(searchInput.value));

    backdrop.querySelector('#mc-fx-list').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-effect-id]');
      if (!button) return;
      const entry = effectCatalogCache.byId.get(button.dataset.effectId);
      if (!entry) return;
      addEffectToLayer(dialogLayer, entry).then(() => {
        const activeTab = backdrop.querySelector(".mc-fx-tabs button[data-tab='set']");
        const count = dialogLayer.effects ? dialogLayer.effects.length : 0;
        activeTab.textContent = `Efek Aktif (${count})`;
        renderActiveEffects();
      });
    });

    const activeList = backdrop.querySelector('#mc-fx-set');

    activeList.addEventListener('click', (event) => {
      const removeButton = event.target.closest('button[data-fxrm]');
      if (!removeButton) {
        const toggle = event.target.closest('input[data-fxtg]');
        if (!toggle) return;
        const effectIndex = Number(toggle.dataset.fxtg);
        const currentLayer = dialogLayer;
        if (currentLayer && currentLayer.effects && currentLayer.effects[effectIndex]) {
          const snapshot = state.sceneSnapshot();
          currentLayer.effects[effectIndex].hidden = !toggle.checked;
          state.pushUndo(snapshot);
          markDirty();
          renderPreview();
        }
        return;
      }

      const effectIndex = Number(removeButton.dataset.fxrm);
      const currentLayer = dialogLayer;
      if (!currentLayer || !currentLayer.effects) return;
      const snapshot = state.sceneSnapshot();
      currentLayer.effects.splice(effectIndex, 1);
      state.pushUndo(snapshot);
      markDirty();
      log(`[FX] Efek dihapus dari "${currentLayer.label || currentLayer.id}"`);
      try {
        state.renderEngine.renderAt(state.playheadTimeMs);
      } catch {}
      renderActiveEffects();
    });

    activeList.addEventListener('input', (event) => {
      const wrapper = event.target.closest('[data-pi]');
      if (!wrapper) return;
      const [effectIndex, paramIndex] = String(wrapper.dataset.pi).split(':').map(Number);
      const { param } = effectParamAt(effectIndex, paramIndex);
      if (!param) return;
      if (!wrapper.pendingSnapshot) {
        wrapper.pendingSnapshot = state.sceneSnapshot();
      }

      let value;
      if (param.dataType === 'bool') value = event.target.checked ? 1 : 0;
      else if (param.dataType === 'color') value = parseHexColor(`ff${String(event.target.value).slice(1)}`);
      else if (param.dataType === 'int') value = parseInt(event.target.value) || 0;
      else value = Number(event.target.value) || 0;

      writeChannelValue(param.channel, value, Boolean(param.channel.kfs.length));
      markDirty();
      renderPreview();
    });

    activeList.addEventListener('change', (event) => {
      const wrapper = event.target.closest('[data-pi]');
      if (!wrapper) return;
      if (wrapper.pendingSnapshot) {
        state.pushUndo(wrapper.pendingSnapshot);
        wrapper.pendingSnapshot = null;
      }
      markDirty();
      renderPreview();
    });

    activeList.addEventListener('click', (event) => {
      const curveButton = event.target.closest('button[data-fxcurve]');
      if (curveButton) {
        const [effectIndex, paramIndex] = String(curveButton.dataset.fxcurve).split(':').map(Number);
        const { layer: currentLayer, effect, param } = effectParamAt(effectIndex, paramIndex);
        if (param && param.channel && typeof window.openAnimationCurvePanel === 'function') {
          window.openAnimationCurvePanel({
            layer: currentLayer,
            channel: param.channel,
            title: `${effect.name || effect.id} - ${param.id}`,
          });
        }
        return;
      }

      const keyframeButton = event.target.closest('button[data-fxkf]');
      if (!keyframeButton) return;
      const [effectIndex, paramIndex] = String(keyframeButton.dataset.fxkf).split(':').map(Number);
      const { param } = effectParamAt(effectIndex, paramIndex);
      if (!param) return;
      const snapshot = state.sceneSnapshot();
      writeChannelValue(param.channel, param.channel.value || [0], true);
      state.pushUndo(snapshot);
      markDirty();
      renderPreview();
      renderActiveEffects();
    });

    openEffectBrowser();
  }

  function openEffectBrowser() {
    const list = document.getElementById('mc-fx-list');
    if (!list) return;
    list.innerHTML = '<div class="hint">Menyiapkan katalog efek…</div>';
    loadEffectCatalog().then((catalog) => {
      const categoriesEl = document.getElementById('mc-fx-cats');
      const categories = [...new Set(catalog.list.map((entry) => entry.category))].sort();

      const allButton = document.createElement('button');
      allButton.type = 'button';
      allButton.className = 'mc-chip on';
      allButton.textContent = `Semua (${catalog.list.length})`;
      allButton.addEventListener('click', () => {
        categoriesEl.querySelectorAll('button').forEach((button) => {
          button.classList.toggle('on', button === allButton);
        });
        renderEffectBrowser('');
      });
      categoriesEl.appendChild(allButton);

      categories.forEach((category) => {
        const count = catalog.list.filter((entry) => entry.category === category).length;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mc-chip';
        button.dataset.category = category;
        button.textContent = `${category} (${count})`;
        button.addEventListener('click', () => {
          categoriesEl.querySelectorAll('button').forEach((chip) => {
            chip.classList.toggle('on', chip === button);
          });
          renderEffectBrowser(document.getElementById('mc-fx-q').value);
        });
        categoriesEl.appendChild(button);
      });

      renderEffectBrowser('');
    }).catch((error) => {
      list.innerHTML = `<div class="hint">Katalog gagal dimuat: ${error.message}</div>`;
    });
  }

  function renderEffectBrowser(query) {
    const list = document.getElementById('mc-fx-list');
    if (!list || !effectCatalogCache) return;
    const activeCategory = document.querySelector('#mc-fx-cats .mc-chip.on');
    const category = activeCategory && activeCategory.dataset.category;
    const needle = (query || '').toLowerCase().trim();
    const items = effectCatalogCache.list.filter((entry) => {
      if (category && entry.category !== category) return false;
      if (!needle) return true;
      return entry.name.toLowerCase().includes(needle)
        || entry.id.toLowerCase().includes(needle);
    });
    list.innerHTML = items.length
      ? items.map((entry) => `<button type="button" class="btn sm" data-effect-id="${entry.id}" style="width:100%;text-align:left;margin-bottom:5px">${entry.name} <span style="opacity:.6;font-size:.68rem">${entry.category}</span></button>`).join('')
      : '<div class="hint">Efek tidak ditemukan</div>';
  }

  function buildParamWidget(param, entry, effectIndex, paramIndex) {
    const channel = param.channel || { value: [0], kfs: [] };
    param.channel = channel;
    const firstValue = channel.value[0];
    const fieldKey = `${effectIndex}:${paramIndex}`;

    if (param.dataType === 'bool') {
      return `<label class="check"><input type="checkbox" data-pi="${fieldKey}"${firstValue ? ' checked' : ''}><span>aktif</span></label>`;
    }
    if (param.dataType === 'color') {
      const hex = state.colorChannelToHex(channel.value);
      return `<div class="mc-props-row"><input type="color" data-pi="${fieldKey}" value="${hex}" title="warna"></div>`;
    }
    if (param.dataType === 'int') {
      const definition = readParamDefinition(entry, param.id);
      if (definition && definition.choices && definition.choices.length) {
        const options = definition.choices.map((choice, choiceIndex) => {
          const selected = Math.round(Number(channel.value[0])) === choiceIndex ? ' selected' : '';
          return `<option value="${choiceIndex}"${selected}>${choice}</option>`;
        }).join('');
        return `<select data-pi="${fieldKey}">${options}</select>`;
      }
      return `<input type="number" data-pi="${fieldKey}" step="1" value="${Number(channel.value[0])}">`;
    }

    const definition = readParamDefinition(entry, param.id) || {};
    const step = definition.step || 0.01;
    const current = Number(channel.value[0]);
    return `<input type="range" data-pi="${fieldKey}" min="${definition.min}" max="${definition.max}" step="${step}" value="${current}"> <b data-v="${fieldKey}">${current.toFixed(2)}</b>`;
  }

  function renderActiveEffects() {
    const box = document.getElementById('mc-fx-set');
    const layer = dialogLayer;
    if (!box || !layer) return;
    box.innerHTML = '';

    (layer.effects || []).forEach((effect, effectIndex) => {
      const entry = effectCatalogCache && effectCatalogCache.byId.get(effect.id);
      const row = document.createElement('div');
      row.style.cssText = 'border:1px solid var(--line2);border-radius:10px;padding:8px;margin-bottom:8px';
      const title = entry ? entry.name : effect.shortId || effect.id;
      const checked = effect.hidden === true || effect.hidden === 'true' ? '' : ' checked';
      row.innerHTML = `<div class="mc-props-row" style="justify-content:space-between"><span style="font-weight:600;font-size:.82rem">${title}</span><span class="mc-props-row"><label class="check"><input type="checkbox" data-fxtg="${effectIndex}"${checked}><span>on</span></label><button type="button" class="btn sm" data-fxrm="${effectIndex}">✕ hapus</button></span></div>`;

      (effect.params || []).forEach((param, paramIndex) => {
        if (param.dataType === 'texture') return;
        const paramRow = document.createElement('div');
        paramRow.className = 'mc-props-row';
        paramRow.style.cssText = 'margin-top:6px;gap:6px';
        const hasCurve = param.channel && param.channel.kfs && param.channel.kfs.length >= 2;
        const keyframeStyle = param.channel.kfs && param.channel.kfs.length
          ? 'style="height:26px;border-color:var(--accent)"'
          : '';
        const curveButton = hasCurve
          ? `<button type="button" class="btn sm icon" style="height:26px;padding:0 6px;margin-left:2px" data-fxcurve="${effectIndex}:${paramIndex}" title="Kurva Easing Animasi"><img src="./icons/mc_anim_curve.svg" style="width:14px;height:14px;filter:brightness(0) invert(1);"></button>`
          : '';
        paramRow.innerHTML = `<span style="font-size:.72rem;min-width:80px;color:var(--muted)">${param.id}</span>`
          + buildParamWidget(param, entry, effectIndex, paramIndex)
          + `<button type="button" class="btn sm icon" style="height:26px;padding:0 6px" data-fxkf="${effectIndex}:${paramIndex}" title="Tambah keyframe" ${keyframeStyle}>◇</button>`
          + curveButton;
        if (!paramRow.querySelector('[data-v]')) {
          paramRow.addEventListener('input', (event) => {
            const valueLabel = paramRow.querySelector(`[data-v="${effectIndex}:${paramIndex}"]`);
            if (valueLabel) valueLabel.textContent = Number(event.target.value).toFixed(2);
          });
        }
        row.appendChild(paramRow);
      });

      box.appendChild(row);
    });

    if (!layer.effects || !layer.effects.length) {
      box.innerHTML = '<div class="hint">Belum ada efek. Buka tab Tambah Efek.</div>';
    }
  }

  const elementBar = document.getElementById('mc-elembar');
  if (elementBar) {
    const effectButton = [...document.querySelectorAll('#mc-elembar button')]
      .find((button) => button.dataset.role === 'Efek');
    if (effectButton) {
      effectButton.disabled = false;
      effectButton.title = 'Browser efek';
      effectButton.onclick = openEffectDialog;
    }
  }

  function currentPropsLayer() {
    if (state.selectedLayerId == null) return null;
    return state.resolveLayer(state.selectedLayerId);
  }

  function currentTransform() {
    const layer = currentPropsLayer();
    return layer && layer.transform ? layer.transform : null;
  }

  function keyableChannel(transform, propertyName) {
    if (propertyName === 'gain') {
      const layer = currentPropsLayer();
      return layer ? layer.gain : null;
    }
    switch (propertyName) {
      case 'loc': return transform.location;
      case 'rot': return transform.rotation;
      case 'sc': return transform.scale;
      case 'op': return transform.opacity;
      case 'skew': return transform.skew;
      case 'pivot': return transform.pivot;
      default: return null;
    }
  }

  function refreshKeyframeButtons() {
    const panel = document.getElementById('mc-props');
    if (!panel) return;
    const transform = currentTransform();
    panel.querySelectorAll('button[data-keyframe-property]').forEach((button) => {
      const channel = transform && keyableChannel(transform, button.dataset.keyframeProperty);
      const hasKeyframes = Boolean(channel && channel.kfs && channel.kfs.length);
      button.classList.toggle('on', hasKeyframes);
      button.title = hasKeyframes
        ? `KF aktif (${channel.kfs.length})`
        : 'Tambah keyframe';
    });
    const curveButton = panel.querySelector('#mc-open-curve');
    const hasCurve = transform && ['loc', 'rot', 'sc', 'op'].some((propertyName) => {
      const channel = keyableChannel(transform, propertyName);
      return channel && channel.kfs && channel.kfs.length >= 2;
    });
    if (curveButton) curveButton.disabled = !hasCurve;
  }

  function upsertKeyframe(channel, value, toleranceSec) {
    if (!channel.kfs) channel.kfs = [];
    const timeSec = state.playheadTimeMs / 1000;
    const existingIndex = channel.kfs.findIndex(
      (keyframe) => Math.abs(Number(keyframe.t) - timeSec) < toleranceSec,
    );
    if (existingIndex >= 0) channel.kfs[existingIndex].v = value;
    else channel.kfs.push({ t: timeSec, v: value, e: null, easing: null });
    channel.kfs.sort((left, right) => left.t - right.t);
    return timeSec;
  }

  function finishKeyframeEdit(snapshot, message) {
    state.pushUndo(snapshot);
    markDirty();
    log(message);
    renderPreview();
    refreshKeyframeButtons();
  }

  function specialChannel(layer, propertyName) {
    if (!layer) return null;
    if (propertyName === 'gain') {
      if (!layer.gain) layer.gain = { value: [1], kfs: [] };
      else if (typeof layer.gain === 'number') layer.gain = { value: [layer.gain], kfs: [] };
      return {
        channel: layer.gain,
        value: Array.isArray(layer.gain.value)
          ? layer.gain.value.concat()
          : [Number(layer.gain.value) || 1],
        label: 'gain',
      };
    }
    if (propertyName === 'stroke' || propertyName === 'strokeWidth') {
      const width = layer.strokeWidth !== undefined ? Number(layer.strokeWidth) : 10;
      if (!layer.strokeKeyable) layer.strokeKeyable = { value: [width], kfs: [] };
      return {
        channel: layer.strokeKeyable,
        value: [width],
        label: 'stroke',
        syncValue: () => { layer.strokeKeyable.value = [width]; },
      };
    }
    if (propertyName === 'shadow' || propertyName === 'shadowRadius') {
      const radius = layer.shadowRadius !== undefined ? Number(layer.shadowRadius) : 25;
      if (!layer.shadowKeyable) layer.shadowKeyable = { value: [radius], kfs: [] };
      return {
        channel: layer.shadowKeyable,
        value: [radius],
        label: 'shadow',
        syncValue: () => { layer.shadowKeyable.value = [radius]; },
      };
    }
    return null;
  }

  function insertKeyframe(propertyName, explicitLayer) {
    const layer = explicitLayer || currentPropsLayer();
    if (layer) layer.userTouched = true;

    const special = specialChannel(layer, propertyName);
    if (special) {
      const snapshot = state.sceneSnapshot();
      if (special.syncValue) special.syncValue();
      const timeSec = upsertKeyframe(special.channel, special.value, 0.002);
      finishKeyframeEdit(snapshot, `[EDIT] Keyframe ${special.label} @ ${timeSec.toFixed(3)}s`);
      return;
    }
    if (propertyName === 'gain'
      || propertyName === 'stroke' || propertyName === 'strokeWidth'
      || propertyName === 'shadow' || propertyName === 'shadowRadius') {
      return;
    }

    const transform = currentTransform();
    if (!transform) return;
    const channel = keyableChannel(transform, propertyName);
    if (!channel) return;
    const snapshot = state.sceneSnapshot();
    const value = Array.isArray(channel.value)
      ? channel.value.concat()
      : [Number(channel.value) || 0];
    const timeSec = upsertKeyframe(channel, value, 0.001);
    finishKeyframeEdit(snapshot, `[EDIT] Keyframe ${propertyName} @ ${timeSec.toFixed(3)}s`);
  }

  function existingSpecialChannel(layer, propertyName) {
    if (!layer) return null;
    if (propertyName === 'gain') return { channel: layer.gain, label: 'gain' };
    if (propertyName === 'stroke' || propertyName === 'strokeWidth') {
      return { channel: layer.strokeKeyable, label: 'stroke' };
    }
    if (propertyName === 'shadow' || propertyName === 'shadowRadius') {
      return { channel: layer.shadowKeyable, label: 'shadow' };
    }
    return null;
  }

  function removeKeyframeAtPlayhead(propertyName, explicitLayer) {
    const specialNames = ['gain', 'stroke', 'strokeWidth', 'shadow', 'shadowRadius'];
    let channel;
    let label;
    let toleranceSec;

    if (specialNames.includes(propertyName)) {
      const special = existingSpecialChannel(explicitLayer || currentPropsLayer(), propertyName);
      channel = special && special.channel;
      label = special && special.label;
      toleranceSec = 0.002;
    } else {
      const transform = currentTransform();
      if (!transform) return;
      channel = keyableChannel(transform, propertyName);
      label = propertyName;
      toleranceSec = 0.001;
    }

    if (!channel || !channel.kfs || !channel.kfs.length) return;
    const timeSec = state.playheadTimeMs / 1000;
    const index = channel.kfs.findIndex(
      (keyframe) => Math.abs(Number(keyframe.t) - timeSec) < toleranceSec,
    );
    if (index < 0) {
      log('[EDIT] tidak ada keyframe di playhead');
      return;
    }
    const snapshot = state.sceneSnapshot();
    channel.kfs.splice(index, 1);
    finishKeyframeEdit(snapshot, `[EDIT] Keyframe ${label} dihapus @ ${timeSec.toFixed(3)}s`);
  }

  function setKeyframeEasing(propertyName, token) {
    const transform = currentTransform();
    if (!transform) return;
    const channel = keyableChannel(transform, propertyName);
    if (!channel || !channel.kfs || !channel.kfs.length) return;
    const snapshot = state.sceneSnapshot();
    channel.kfs.forEach((keyframe) => {
      keyframe.e = token;
      keyframe.easing = parseEasingExpression(token);
    });
    state.pushUndo(snapshot);
    markDirty();
    log(`[EDIT] Easing ${propertyName} → ${token}`);
    try {
      state.renderEngine.renderAt(state.playheadTimeMs);
    } catch {}
  }

  function openCurveEditor(options) {
    if (typeof window.openAnimationCurvePanel === 'function') {
      window.openAnimationCurvePanel(options);
      return;
    }
    const layer = currentPropsLayer();
    if (!layer || !layer.transform || document.getElementById('mc-curve-back')) return;

    const properties = [
      ['loc', 'Posisi'],
      ['rot', 'Rotasi'],
      ['sc', 'Skala'],
      ['op', 'Opacity'],
    ];
    const available = properties.filter(([propertyName]) => {
      const channel = keyableChannel(layer.transform, propertyName);
      return channel && channel.kfs && channel.kfs.length >= 2;
    });
    if (!available.length) {
      log('[EDIT] tambah keyframe dulu (tombol ◇ di panel transform)');
      return;
    }
    const initialProperty = activeCurveProperty
      && available.some(([propertyName]) => propertyName === activeCurveProperty)
      ? activeCurveProperty
      : available[0][0];

    const backdrop = document.createElement('div');
    backdrop.id = 'mc-curve-back';
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:100005;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    const propertyOptions = available
      .map(([propertyName, label]) => `<option value="${propertyName}">${label}</option>`)
      .join('');
    backdrop.innerHTML = '<div class="mc-dialog" style="max-width:460px"><h2>Curve Editor</h2>'
      + `<label class="field">Properti<select id="mc-curve-prop">${propertyOptions}</select></label>`
      + '<canvas id="mc-curve-canvas" width="420" height="150" style="width:100%;background:#0c0e14;border:1px solid var(--line2);border-radius:8px"></canvas>'
      + '<div class="mc-props-sec">Easing preset</div><div class="mc-chips" id="mc-curve-presets" style="margin-bottom:8px"><button type="button" class="mc-chip" data-easing="linear">Linear</button><button type="button" class="mc-chip" data-easing="cubicBezier 0.42 0.0 1.0 1.0">Ease In</button><button type="button" class="mc-chip" data-easing="cubicBezier 0.0 0.0 0.58 1.0">Ease Out</button><button type="button" class="mc-chip" data-easing="cubicBezier 0.42 0.0 0.58 1.0">Ease In-Out</button></div>'
      + '<button class="btn sm" type="button" id="mc-curve-delkf" style="margin-right:6px">✕ Hapus KF di playhead</button><button class="btn sm primary" type="button" id="mc-curve-close">Tutup</button></div>';
    document.body.appendChild(backdrop);

    const propertySelect = backdrop.querySelector('#mc-curve-prop');
    propertySelect.value = initialProperty;
    const canvas = backdrop.querySelector('#mc-curve-canvas');
    const context = canvas.getContext('2d');

    function drawCurve() {
      const transform = currentTransform();
      const channel = transform && keyableChannel(transform, propertySelect.value);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (!channel || !channel.kfs || channel.kfs.length < 2) return;

      const keyframes = [...channel.kfs].sort((left, right) => left.t - right.t);
      const firstTime = keyframes[0].t;
      const lastTime = keyframes[keyframes.length - 1].t;
      const timeSpan = Math.max(0.001, lastTime - firstTime);
      let minValue = Infinity;
      let maxValue = -Infinity;
      keyframes.forEach((keyframe) => {
        keyframe.v.forEach((value) => {
          minValue = Math.min(minValue, value);
          maxValue = Math.max(maxValue, value);
        });
      });
      if (maxValue === minValue) maxValue = minValue + 1;

      const xAt = (timeSec) => (timeSec - firstTime) / timeSpan * canvas.width;
      const yAt = (value) => canvas.height
        - (value - minValue) / (maxValue - minValue) * (canvas.height - 12) - 6;

      context.strokeStyle = 'rgba(255,255,255,.06)';
      context.beginPath();
      for (let index = 0; index <= 4; index += 1) {
        const x = index / 4 * canvas.width;
        context.moveTo(x, 0);
        context.lineTo(x, canvas.height);
      }
      context.stroke();

      context.strokeStyle = '#1fc8ee';
      context.beginPath();
      keyframes.forEach((keyframe, index) => {
        if (index) context.lineTo(xAt(keyframe.t), yAt(keyframe.v[0]));
        else context.moveTo(xAt(keyframe.t), yAt(keyframe.v[0]));
      });
      context.stroke();

      const playheadX = (state.playheadTimeMs / 1000 - firstTime) / timeSpan * canvas.width;
      context.strokeStyle = 'rgba(255,150,80,.9)';
      context.beginPath();
      context.moveTo(playheadX, 0);
      context.lineTo(playheadX, canvas.height);
      context.stroke();

      keyframes.forEach((keyframe) => {
        context.beginPath();
        context.arc(xAt(keyframe.t), yAt(keyframe.v[0]), 4, 0, 7);
        context.fillStyle = '#fff';
        context.fill();
      });
    }

    propertySelect.addEventListener('change', drawCurve);
    backdrop.querySelector('#mc-curve-presets').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-easing]');
      if (!button) return;
      setKeyframeEasing(propertySelect.value, button.dataset.easing);
      drawCurve();
    });
    backdrop.querySelector('#mc-curve-delkf').addEventListener('click', () => {
      removeKeyframeAtPlayhead(propertySelect.value);
      drawCurve();
    });
    backdrop.querySelector('#mc-curve-close').addEventListener('click', () => backdrop.remove());
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) backdrop.remove();
    });
    drawCurve();
  }

  defineRuntimeProperty('activeCurveProperty', () => activeCurveProperty, (value) => { activeCurveProperty = value; });
  registerRuntimeExports({
    buildEffectFromXml: buildEffectFromXml,
    readParamDefinition: readParamDefinition,
    writeChannelValue: writeChannelValue,
    addEffectToLayer: addEffectToLayer,
    keyableChannel: keyableChannel,
    refreshKeyframeButtons: refreshKeyframeButtons,
    insertKeyframe: insertKeyframe,
    removeKeyframeAtPlayhead: removeKeyframeAtPlayhead,
    setKeyframeEasing: setKeyframeEasing,
    openCurveEditor: openCurveEditor,
  });
}
