import { sharedRuntimeState as state } from '../state/runtime-shared.js';
import { parseEasingExpression } from '../easing/easing.js';
import { evaluateChannel } from '../geometry/geometry.js';

export function initRuntimeKf(ctx) {
  const log = (message) => state.appendLogMessage(message);
  const markDirty = () => { state.isDirty = true; };
  const renderPreview = (...args) => ctx.renderPreview(...args);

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
        ? `KF active (${channel.kfs.length})`
        : 'Add keyframe';
    });
    const curveButton = panel.querySelector('#mc-open-curve');
    const hasCurve = transform && ['loc', 'rot', 'sc', 'op'].some((propertyName) => {
      const channel = keyableChannel(transform, propertyName);
      return channel && channel.kfs && channel.kfs.length >= 2;
    });
    if (curveButton) curveButton.disabled = !hasCurve;
  }

  // Keyframe time is seconds relative to the layer start.
  function layerLocalSeconds(layer) {
    return state.playheadTimeMs / 1000 - ((layer && layer.startTime) || 0) / 1000;
  }

  function upsertKeyframe(layer, channel, value, toleranceSec) {
    if (!channel.kfs) channel.kfs = [];
    const timeSec = layerLocalSeconds(layer);
    const existingIndex = channel.kfs.findIndex(
      (keyframe) => Math.abs(Number(keyframe.t) - timeSec) < toleranceSec,
    );
    if (existingIndex >= 0) {
      channel.kfs[existingIndex].v = value;
    } else {
      // A new keyframe captures the channel value at the playhead,
      // interpolated from the surrounding keyframes, so inserting
      // it does not change the animation. The resting channel value
      // is only the fallback for a channel with no keyframes yet.
      const captured = channel.kfs.length
        ? evaluateChannel(channel, timeSec)
        : value;
      channel.kfs.push({ t: timeSec, v: captured.slice(), e: null, easing: null });
    }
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
    if (propertyName === 'color') {
      const color = Array.isArray(layer.fillColor) ? layer.fillColor.slice() : [1, 1, 1, 1];
      if (!layer.fillColorKeyable) layer.fillColorKeyable = { value: color.slice(), kfs: [] };
      return {
        channel: layer.fillColorKeyable,
        value: color,
        label: 'color',
        syncValue: () => { layer.fillColorKeyable.value = color.slice(); },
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
      const timeSec = upsertKeyframe(layer, special.channel, special.value, 0.002);
      finishKeyframeEdit(snapshot, `[EDIT] Keyframe ${special.label} @ ${timeSec.toFixed(3)}s`);
      return;
    }
    if (propertyName === 'gain' || propertyName === 'color'
      || propertyName === 'stroke' || propertyName === 'strokeWidth'
      || propertyName === 'shadow' || propertyName === 'shadowRadius') {
      return;
    }

    const transform = (layer && layer.transform) || currentTransform();
    if (!transform) return;
    const channel = keyableChannel(transform, propertyName);
    if (!channel) return;
    const snapshot = state.sceneSnapshot();
    const value = Array.isArray(channel.value)
      ? channel.value.concat()
      : [Number(channel.value) || 0];
    const timeSec = upsertKeyframe(layer || currentPropsLayer(), channel, value, 0.001);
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
    if (propertyName === 'color') {
      return { channel: layer.fillColorKeyable, label: 'color' };
    }
    return null;
  }

  function removeKeyframeAtPlayhead(propertyName, explicitLayer) {
    const specialNames = ['gain', 'color', 'stroke', 'strokeWidth', 'shadow', 'shadowRadius'];
    const layer = explicitLayer || currentPropsLayer();
    let channel;
    let label;
    let toleranceSec;

    if (specialNames.includes(propertyName)) {
      const special = existingSpecialChannel(layer, propertyName);
      channel = special && special.channel;
      label = special && special.label;
      toleranceSec = 0.002;
    } else {
      const transform = (layer && layer.transform) || currentTransform();
      if (!transform) return;
      channel = keyableChannel(transform, propertyName);
      label = propertyName;
      toleranceSec = 0.001;
    }

    if (!channel || !channel.kfs || !channel.kfs.length) return;
    const timeSec = layerLocalSeconds(layer);
    const index = channel.kfs.findIndex(
      (keyframe) => Math.abs(Number(keyframe.t) - timeSec) < toleranceSec,
    );
    if (index < 0) {
      log('[EDIT] no keyframe at the playhead');
      return;
    }
    const snapshot = state.sceneSnapshot();
    const [removed] = channel.kfs.splice(index, 1);
    // Removing the last keyframe leaves the channel at that
    // keyframe's value instead of jumping back to a stale resting
    // value.
    if (!channel.kfs.length && removed && Array.isArray(removed.v)) {
      channel.value = removed.v.slice();
    }
    finishKeyframeEdit(snapshot, `[EDIT] Keyframe ${label} deleted @ ${timeSec.toFixed(3)}s`);
  }

  function setKeyframeEasing(propertyName, token) {
    const transform = currentTransform();
    if (!transform) return;
    const channel = keyableChannel(transform, propertyName);
    if (!channel || !channel.kfs || !channel.kfs.length) return;
    // Easing lives on the keyframe ending the segment at the
    // playhead: the first keyframe strictly after it. At or after
    // the last keyframe there is no segment to change.
    const layer = currentPropsLayer();
    const timeSec = layerLocalSeconds(layer);
    const target = [...channel.kfs]
      .sort((left, right) => left.t - right.t)
      .find((keyframe) => keyframe.t > timeSec);
    if (!target) return;
    const snapshot = state.sceneSnapshot();
    target.e = token;
    target.easing = parseEasingExpression(token);
    state.pushUndo(snapshot);
    markDirty();
    log(`[EDIT] Easing ${propertyName} → ${token}`);
    try {
      state.renderEngine.renderAt(state.playheadTimeMs);
    } catch {}
  }

  return {
    currentPropsLayer,
    currentTransform,
    keyableChannel,
    refreshKeyframeButtons,
    insertKeyframe,
    removeKeyframeAtPlayhead,
    setKeyframeEasing,
  };
}
