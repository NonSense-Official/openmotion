import { clamp01, parentOf } from './webgl-passes-shared.js';
import {
  findUtilityEffect,
  utilityNumber,
  utilityParamValues,
} from './webgl-passes-utility-effects.js';

function shapedProgress(layer, rawProgress) {
  let progress = clamp01(rawProgress);
  if (layer && layer.freezeTime != null) {
    return Math.max(0, Math.min(1, layer.freezeTime));
  }
  if (layer && layer.speedCurve && typeof layer.speedCurve.evaluate === 'function') {
    progress = layer.speedCurve.evaluate(progress);
  }
  if (layer && layer.reversed) progress = 1 - progress;
  return quantizeProgress(layer, progress);
}

// Frame Time Steps: hold the layer animation on a coarse time grid with a
// fixed number of steps per second, measured from the layer start.
function quantizeProgress(layer, progress) {
  if (!layer) return progress;
  const effect = findUtilityEffect(layer, 'frame-time-steps');
  if (!effect) return progress;
  const durationSec = (layer.endTime - layer.startTime) / 1000;
  if (!(durationSec > 0)) return progress;
  const values = utilityParamValues(effect, progress * durationSec);
  const stepsPerSecond = utilityNumber(values, 'stepsPerSecond', 5);
  if (!(stepsPerSecond > 0)) return progress;
  const stepCount = durationSec * stepsPerSecond;
  if (progress >= 1) return 1;
  return Math.floor(progress * stepCount) / stepCount;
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
