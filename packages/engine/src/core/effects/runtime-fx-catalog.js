import { sharedRuntimeState as state } from '../state/runtime-shared.js';
import { parseHexColor } from '../easing/easing.js';

export function initRuntimeFxCatalog(ctx) {
  const log = (message) => state.appendLogMessage(message);
  const markDirty = () => { state.isDirty = true; };

  function renderPreview() {
    try {
      if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
    } catch {}
  }

  async function loadEffectCatalog() {
    if (ctx.effectCatalogCache) return ctx.effectCatalogCache;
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

    ctx.effectCatalogCache = {
      list: catalog,
      byId: new Map(catalog.map((entry) => [entry.id, entry])),
    };
    return ctx.effectCatalogCache;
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
      log(`[FX] failed to parse effect ${entry.id}`);
      return;
    }
    const snapshot = state.sceneSnapshot();
    layer.effects.push(effect);
    state.pushUndo(snapshot);
    markDirty();
    log(`[FX] Added effect "${entry.name}" to "${layer.label || layer.id}"`);
    await state.refreshMediaKeepingGroup();
    if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
  }

  return {
    renderPreview,
    loadEffectCatalog,
    buildEffectFromXml,
    readParamDefinition,
    writeChannelValue,
    addEffectToLayer,
  };
}
