import { evaluateChannelInto } from '../../../core/geometry/geometry.js';

// Shared readers for utility effects that have no shader or script program
// (drawing reveal, stroke colour, stroke taper, frame time steps,
// keyframe trail, parent link helper). Their parameters live on the effect
// instance as keyframed channels, evaluated at the layer progress.

export function findUtilityEffect(layer, suffix) {
  if (!layer || !layer.effects) return null;
  for (const effect of layer.effects) {
    if (!effect || !effect.id) continue;
    if (effect.disabled || effect.hidden === true || effect.hidden === 'true') continue;
    if (effect.id === suffix || effect.id.endsWith('.' + suffix)) return effect;
  }
  return null;
}

const scratch = [0, 0, 0, 0];

export function utilityParamValues(effect, progress) {
  const values = {};
  if (!effect) return values;
  for (const param of effect.params || []) {
    if (!param || !param.id) continue;
    if (param.channel) {
      evaluateChannelInto(param.channel, progress, scratch);
      values[param.id] = [scratch[0], scratch[1], scratch[2], scratch[3]];
    } else if (Array.isArray(param.value)) {
      values[param.id] = param.value.slice();
    } else if (param.value !== undefined) {
      values[param.id] = [param.value];
    }
  }
  return values;
}

export function utilityNumber(values, key, fallback) {
  const value = values[key] && values[key][0];
  return Number.isFinite(value) ? value : fallback;
}

export function layerLocalProgress(layer) {
  const durationMs = layer.durationMs
    || (layer.endTime !== undefined && layer.startTime !== undefined
      ? layer.endTime - layer.startTime
      : 0);
  if (!(durationMs > 0)) return 0;
  const localMs = layer.localTimeMs || 0;
  return Math.max(0, Math.min(1, localMs / durationMs));
}

// Visible arc-length window of a stroke outline, as fractions 0..1.
// Returns null when the effect is absent or shows the whole outline.
export function drawingRevealWindow(layer, progress) {
  const effect = findUtilityEffect(layer, 'drawing-reveal');
  if (!effect) return null;
  const values = utilityParamValues(
    effect,
    progress === undefined ? layerLocalProgress(layer) : progress,
  );
  const from = Math.max(0, Math.min(1, utilityNumber(values, 'startingPoint', 0) / 100));
  const to = Math.max(0, Math.min(1, utilityNumber(values, 'endingPoint', 100) / 100));
  if (from <= 0 && to >= 1) return null;
  return { from, to };
}

// Replacement stroke colour as an rgba array, or null when absent.
export function strokeColourOverride(layer, progress) {
  const effect = findUtilityEffect(layer, 'stroke-colour');
  if (!effect) return null;
  const values = utilityParamValues(
    effect,
    progress === undefined ? layerLocalProgress(layer) : progress,
  );
  const colour = values.chosenColour;
  if (!colour || !Number.isFinite(colour[0])) return null;
  return [
    colour[0],
    Number.isFinite(colour[1]) ? colour[1] : 0,
    Number.isFinite(colour[2]) ? colour[2] : 0,
    Number.isFinite(colour[3]) ? colour[3] : 1,
  ];
}

// Stroke taper settings, or null when absent / squeeze is zero.
export function strokeTaperSettings(layer, progress) {
  const effect = findUtilityEffect(layer, 'stroke-tapering');
  if (!effect) return null;
  const values = utilityParamValues(
    effect,
    progress === undefined ? layerLocalProgress(layer) : progress,
  );
  const squeeze = utilityNumber(values, 'squeezeAmount', 0);
  if (!(squeeze > 0)) return null;
  return {
    from: Math.max(0, Math.min(1, utilityNumber(values, 'startingPoint', 0))),
    to: Math.max(0, Math.min(1, utilityNumber(values, 'endingPoint', 1))),
    squeeze: Math.min(1, squeeze / 100),
  };
}

// Width multiplier at a fraction along a stroke: full width up to the taper
// start, then narrowing towards the taper end by the squeeze amount.
export function taperWidthFactor(taper, fraction) {
  if (!taper) return 1;
  const span = taper.to - taper.from;
  let ramp;
  if (span > 0) ramp = (fraction - taper.from) / span;
  else ramp = fraction >= taper.to ? 1 : 0;
  ramp = Math.max(0, Math.min(1, ramp));
  return Math.max(0, 1 - taper.squeeze * ramp);
}

// Cumulative arc lengths for a polyline of [x, y] points.
export function polylineLengths(points) {
  const lengths = [0];
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    total += Math.hypot(
      points[index][0] - points[index - 1][0],
      points[index][1] - points[index - 1][1],
    );
    lengths.push(total);
  }
  return { lengths, total };
}

export function pointAtLength(points, lengths, target) {
  if (points.length === 0) return [0, 0];
  if (target <= 0) return points[0].slice();
  const total = lengths[lengths.length - 1];
  if (target >= total) return points[points.length - 1].slice();
  let index = 1;
  while (index < lengths.length - 1 && lengths[index] < target) index += 1;
  const segment = lengths[index] - lengths[index - 1] || 1;
  const mix = (target - lengths[index - 1]) / segment;
  const before = points[index - 1];
  const after = points[index];
  const point = [
    before[0] + (after[0] - before[0]) * mix,
    before[1] + (after[1] - before[1]) * mix,
  ];
  if (before[2] !== undefined || after[2] !== undefined) {
    const pressureBefore = Number.isFinite(before[2]) ? before[2] : 1;
    const pressureAfter = Number.isFinite(after[2]) ? after[2] : 1;
    point[2] = pressureBefore + (pressureAfter - pressureBefore) * mix;
  }
  return point;
}

// Sub-polyline covering arc lengths [fromLength, toLength] of the input.
export function slicePolyline(points, lengths, fromLength, toLength) {
  if (points.length < 2 || toLength <= fromLength) return [];
  const sliced = [pointAtLength(points, lengths, fromLength)];
  for (let index = 0; index < points.length; index += 1) {
    if (lengths[index] > fromLength && lengths[index] < toLength) {
      sliced.push(points[index].slice());
    }
  }
  sliced.push(pointAtLength(points, lengths, toLength));
  return sliced;
}
