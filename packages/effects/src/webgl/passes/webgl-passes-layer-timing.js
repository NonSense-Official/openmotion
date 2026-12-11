import { clamp01, parentOf } from './webgl-passes-shared.js';

function shapedProgress(layer, rawProgress) {
  let progress = clamp01(rawProgress);
  if (layer && layer.freezeTime != null) {
    return Math.max(0, Math.min(1, layer.freezeTime));
  }
  if (layer && layer.speedCurve && typeof layer.speedCurve.evaluate === 'function') {
    progress = layer.speedCurve.evaluate(progress);
  }
  if (layer && layer.reversed) progress = 1 - progress;
  return progress;
}

export const layerTimingMethods = {
  getLayerParentChain(layer) {
    const chain = [layer];
    let ancestor = parentOf(this, layer, true);
    let depth = 0;
    while (ancestor && depth < 16) {
      depth += 1;
      chain.push(ancestor);
      ancestor = parentOf(this, ancestor, false);
    }
    chain.reverse();
    return chain.length === 1 ? null : chain;
  },

  resolveEffectTime(layer, timeMs) {
    const durationMs = layer.endTime - layer.startTime;
    if (durationMs <= 0) return 0;
    return shapedProgress(layer, (timeMs - layer.startTime) / durationMs);
  },

  layerProgressAtTime(layer, timeMs) {
    if (timeMs < layer.startTime || timeMs > layer.endTime) return null;
    const durationMs = layer.endTime - layer.startTime;
    const rawProgress = durationMs > 0
      ? (timeMs - layer.startTime) / durationMs
      : 0;
    return shapedProgress(layer, rawProgress);
  },
};
