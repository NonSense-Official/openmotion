import { sharedRuntimeState as runtime } from '../state/runtime-shared.js';

export function initRuntimeLayersEditStyle(ops) {
  const { copyLayer, commitEdit, redrawTimeline } = ops;

  function pickFields(source, fields) {
    const picked = {};
    fields.forEach((field) => {
      picked[field] = source[field];
    });
    return picked;
  }

  function clonedOrNull(value) {
    return value ? copyLayer(value) : null;
  }

  function captureLayerStyle(layer) {
    const source = layer || runtime.currentLayer();
    if (!source) return;

    const paint = pickFields(source, ['fillColor', 'fillType', 'fillImage', 'fillVideo']);
    paint.gradient = clonedOrNull(source.gradient);
    paint.src = source.src;

    const outline = pickFields(source, [
      'strokeEnabled',
      'strokeColor',
      'strokeWidth',
      'strokeCap',
      'strokeJoin',
      'strokePosition',
      'strokeAlign',
      'strokeDash',
      'shadowEnabled',
      'shadowColor',
      'shadowRadius',
      'shadowX',
      'shadowY',
      'shadowAlpha',
    ]);
    outline.border = clonedOrNull(source.border);
    outline.shadow = clonedOrNull(source.shadow);

    const placement = {
      transform: clonedOrNull(source.transform),
      location: clonedOrNull(source.location),
      scale: clonedOrNull(source.scale),
      rotation: source.rotation != null ? source.rotation : null,
      skew: source.skew != null ? source.skew : null,
      pivot: clonedOrNull(source.pivot),
    };

    window.__mcClipboardStyle = {
      sourceId: source.id,
      sourceLabel: source.label || source.id,
      colorFill: paint,
      borderShadow: outline,
      blendingOpacity: {
        opacity: source.opacity != null ? source.opacity : 1,
        blendMode: source.blendMode || 'normal',
        maskType: source.maskType,
      },
      moveTransform: placement,
      text:
        source.text != null
          ? pickFields(source, [
              'text',
              'fontFamily',
              'fontSize',
              'textAlign',
              'textColor',
              'lineHeight',
              'letterSpacing',
            ])
          : null,
      effects: Array.isArray(source.effects)
        ? copyLayer(source.effects)
        : source.visualEffects
          ? copyLayer(source.visualEffects)
          : [],
      speed: source.speed != null ? source.speed : source.timeScale != null ? source.timeScale : 1.0,
    };
    runtime.appendLogMessage('Layer style copied');
    return window.__mcClipboardStyle;
  }

  function assignDefinedValues(layer, section, fields) {
    fields.forEach((field) => {
      if (section[field] !== undefined) layer[field] = section[field];
    });
  }

  function applyStyleToLayer(layer, style, options) {
    if (options.colorFill !== false && style.colorFill) {
      assignDefinedValues(layer, style.colorFill, ['fillColor', 'fillType', 'fillImage', 'fillVideo']);
      if (style.colorFill.gradient) layer.gradient = copyLayer(style.colorFill.gradient);
      assignDefinedValues(layer, style.colorFill, ['src']);
    }
    if (options.borderShadow !== false && style.borderShadow) {
      Object.assign(layer, copyLayer(style.borderShadow));
    }
    if (options.blendingOpacity !== false && style.blendingOpacity) {
      assignDefinedValues(layer, style.blendingOpacity, ['opacity', 'blendMode', 'maskType']);
    }
    if (options.moveTransform !== false && style.moveTransform) {
      const placement = style.moveTransform;
      if (placement.transform) layer.transform = copyLayer(placement.transform);
      if (placement.location) layer.location = copyLayer(placement.location);
      if (placement.scale) layer.scale = copyLayer(placement.scale);
      if (placement.rotation !== null) layer.rotation = placement.rotation;
      if (placement.skew !== null) layer.skew = placement.skew;
      if (placement.pivot) layer.pivot = copyLayer(placement.pivot);
    }
    if (options.text !== false && style.text && (layer.text != null || layer.type === 'text')) {
      ['fontFamily', 'fontSize', 'textAlign', 'textColor', 'lineHeight', 'letterSpacing'].forEach(
        (field) => {
          if (style.text[field]) layer[field] = style.text[field];
        },
      );
    }
    if (options.effects !== false && style.effects) {
      layer.effects = copyLayer(style.effects);
      if (layer.visualEffects) layer.visualEffects = copyLayer(style.effects);
    }
    if (options.speed !== false && style.speed != null) {
      layer.speed = style.speed;
      layer.timeScale = style.speed;
    }
  }

  function applyClipboardStyle(options = {}) {
    const style = window.__mcClipboardStyle;
    if (!style) {
      runtime.appendLogMessage('No layer style copied yet');
      return;
    }
    const targets = [runtime.currentLayer()].filter(Boolean);
    if (!targets.length) {
      runtime.appendLogMessage('Choose a target layer first');
      return;
    }

    const snapshot = runtime.sceneSnapshot();
    targets.forEach((layer) => applyStyleToLayer(layer, style, options));
    commitEdit(snapshot);
    redrawTimeline();
    runtime.appendLogMessage('Layer style pasted');
    runtime.scheduleProjectSave();
  }

  function selectEveryLayer() {
    const layers = (runtime.activeScene && runtime.activeScene.layers) || [];
    runtime.selectedLayerIds.clear();
    layers.forEach((layer) => {
      if (layer && layer.id) runtime.selectedLayerIds.add(layer.id);
    });
    runtime.refreshSelectionUi();
  }

  function toggleLayerSelection(layer) {
    if (!layer || !layer.id) return;
    if (!runtime.selectedLayerIds.size) {
      const current = runtime.currentLayer();
      if (current && current.id && current.id !== layer.id) {
        runtime.selectedLayerIds.add(current.id);
      }
    }
    if (runtime.selectedLayerIds.has(layer.id)) runtime.selectedLayerIds.delete(layer.id);
    else {
      runtime.selectedLayerIds.add(layer.id);
      if (runtime.selectLayer) runtime.selectLayer(layer);
    }
    runtime.refreshSelectionUi();
  }

  function removeLayer(layer) {
    const siblings = runtime.findParentArray(layer);
    if (!siblings) return;
    const position = siblings.indexOf(layer);
    if (position < 0) return;

    const snapshot = runtime.sceneSnapshot();
    siblings.splice(position, 1);
    commitEdit(snapshot);
    runtime.appendLogMessage('[EDIT] Delete layer "' + (layer.label || layer.id) + '"');
    try {
      runtime.rebuildAudioTracks();
    } catch {}
    redrawTimeline();
  }

  return {
    captureLayerStyle,
    applyClipboardStyle,
    selectEveryLayer,
    toggleLayerSelection,
    removeLayer,
  };
}
