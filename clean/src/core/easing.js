const curveCache = new Map();
const componentCounts = { vec2: 2, vec3: 3, vec4: 4 };
const pathTokenPattern = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;

function readNumberList(value) {
  if (value == null) return [];
  const numbers = [];
  for (const piece of String(value).trim().split(/[,\s]+/)) {
    const parsed = parseFloat(piece);
    if (!Number.isNaN(parsed)) numbers.push(parsed);
  }
  return numbers;
}

function readHexColor(value) {
  if (!value) return [0, 0, 0, 1];
  let digits = String(value).trim().replace(/^#/, '');
  if (digits.length === 3) digits = [...digits].map((digit) => digit + digit).join('');
  if (digits.length === 6) digits = `ff${digits}`;
  if (digits.length !== 8) return [0, 0, 0, 1];
  const byteAt = (offset) => parseInt(digits.substr(offset, 2), 16) / 255;
  return [byteAt(2), byteAt(4), byteAt(6), byteAt(0)];
}

function blendNumbers(from, to, amount) {
  return from * (1 - amount) + to * amount;
}

function smoothTransition(lowEdge, highEdge, value) {
  const width = highEdge - lowEdge;
  if (Math.abs(width) < 1e-12) return value < lowEdge ? 0 : 1;
  const unit = Math.min(1, Math.max(0, (value - lowEdge) / width));
  return unit * unit * (3 - 2 * unit);
}

function fitVectorLength(values, wantedLength, fallback) {
  const fitted = new Array(wantedLength);
  for (let index = 0; index < wantedLength; index += 1) {
    fitted[index] = values[index] !== undefined
      ? values[index]
      : fallback[index] !== undefined ? fallback[index] : 0;
  }
  return fitted;
}

function directChildren(parent, tagName) {
  if (!parent || !parent.children) return [];
  const found = [];
  for (const child of parent.children) {
    if (!tagName || child.tagName === tagName) found.push(child);
  }
  return found;
}

function cubicBezierCurve(controlX1, controlY1, controlX2, controlY2) {
  const xLinear = 3 * controlX1;
  const xQuadratic = 3 * (controlX2 - controlX1) - xLinear;
  const xCubic = 1 - xLinear - xQuadratic;
  const yLinear = 3 * controlY1;
  const yQuadratic = 3 * (controlY2 - controlY1) - yLinear;
  const yCubic = 1 - yLinear - yQuadratic;
  const xAt = (t) => ((xCubic * t + xQuadratic) * t + xLinear) * t;
  const yAt = (t) => ((yCubic * t + yQuadratic) * t + yLinear) * t;
  const slopeAt = (t) => (3 * xCubic * t + 2 * xQuadratic) * t + xLinear;

  return (progress) => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    let estimate = progress;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const error = xAt(estimate) - progress;
      if (Math.abs(error) < 0.00001) return yAt(estimate);
      const slope = slopeAt(estimate);
      if (Math.abs(slope) < 0.000001) break;
      estimate -= error / slope;
    }
    let lower = 0;
    let upper = 1;
    estimate = progress;
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const error = xAt(estimate) - progress;
      if (Math.abs(error) < 0.00001) break;
      if (error > 0) upper = estimate;
      else lower = estimate;
      estimate = (lower + upper) / 2;
    }
    return yAt(estimate);
  };
}

function elasticCurve(period, _reserved, decay, amplitude, reversed) {
  const cycleLength = Number.isFinite(period) && period > 0 ? period : 0.5;
  const falloff = Number.isFinite(decay) ? decay : 0.5;
  const strength = Number.isFinite(amplitude) ? amplitude : 0;
  const oscillation = (t) => {
    const wave = Math.cos((Math.PI * t) / Math.max(cycleLength, 0.01));
    const remaining = 1 - Math.max(t, 0.005);
    return wave * Math.abs(Math.pow(remaining, falloff * falloff * 15 + 1));
  };
  const forward = (t) => {
    if (t >= cycleLength) return 1 - oscillation(t) * strength;
    const guardedLength = Math.max(cycleLength, 0.01);
    const opening = ((1 - Math.cos((Math.PI * t) / guardedLength)) / 2)
      * (1 - oscillation(cycleLength) * strength);
    const settling = 1 - oscillation(t) * strength;
    return blendNumbers(opening, settling, Math.pow(t / guardedLength, 3));
  };
  return reversed ? (t) => 1 - forward(1 - t) : forward;
}

function cyclicCurve(period, shapeMix, midpoint, drift, _phase = 0) {
  const rawPeriod = Number.isFinite(period) ? period : 0.5;
  const cycleLength = Math.max(rawPeriod, 0.001);
  const mix = Number.isFinite(shapeMix) ? shapeMix : 0;
  const middle = Number.isFinite(midpoint) ? midpoint : 0.5;
  const driftAmount = Number.isFinite(drift) ? drift : 0;
  const phaseOf = (t) => (t % cycleLength) / cycleLength;
  const remappedTime = (t) => {
    const phase = phaseOf(t);
    let remappedPhase = 0.5;
    if (phase < middle) remappedPhase = (0.5 * phase) / (middle || 0.000001);
    else if (phase > middle) remappedPhase = 0.5 + (phase - middle) / (1 - middle || 0.000001) / 2;
    return t - phase * cycleLength + cycleLength * remappedPhase;
  };

  return (t) => {
    const shifted = remappedTime(t);
    const sineValue = 1 - (Math.cos((shifted / cycleLength) * Math.PI * 2) + 1) / 2;
    const triangleValue = 1 - Math.abs(phaseOf(shifted) - 0.5) * 2;
    let value = blendNumbers(sineValue, triangleValue, mix);
    const cycleStart = t - (t % cycleLength);
    if (cycleLength / 4 + cycleStart > 1) value = 0;
    else if (
      cycleLength / 2 + cycleStart < 1
      && cycleStart + (cycleLength * 3) / 4 > 1
      && phaseOf(t) > middle
    ) value = 1;
    return value * (1 - t * driftAmount) + t * driftAmount;
  };
}

function bounceCurve(startWidth, decayFactor) {
  const firstWidth = Number.isFinite(startWidth) ? startWidth : 0.3;
  const shrink = Number.isFinite(decayFactor) ? decayFactor : 0.8;
  return (t) => {
    if (firstWidth === 0) return 1;
    const position = t + firstWidth / 2;
    let segmentWidth = firstWidth;
    let segmentStart = 0;
    let height = 1;
    for (;;) {
      const segmentEnd = segmentStart + segmentWidth;
      if (position <= segmentEnd) {
        const pastEnd = segmentWidth / 3 + segmentStart > firstWidth / 2 + 1
          || (segmentWidth < 0.1 && segmentEnd > firstWidth / 2 + 1);
        if (pastEnd) return 1;
        const centered = ((position - segmentStart) / segmentWidth - 0.5) * 2;
        return Math.pow(Math.abs(centered), 2) * height + (1 - height);
      }
      segmentWidth *= shrink;
      height *= shrink;
      if (height < 0.005) return 1;
      segmentStart = segmentEnd;
    }
  };
}

function steppedCurve(stepSize, smoothness) {
  const interval = Number.isFinite(stepSize) && stepSize > 0.000001 ? stepSize : 0.25;
  const softness = Number.isFinite(smoothness) ? smoothness : 0;
  return (t) => {
    const withinStep = t % interval;
    const rise = smoothTransition(interval - softness * interval, interval, withinStep);
    return t - withinStep + rise * interval;
  };
}

function elasticSteppedCurve(stepSize, stiffness) {
  const interval = Number.isFinite(stepSize) && stepSize > 0.000001 ? stepSize : 0.2;
  const firmness = Number.isFinite(stiffness) ? stiffness : 0.5;
  const spring = elasticCurve(
    0.5 - 0.45 * firmness,
    1,
    1 - firmness * 0.5,
    (1 - firmness) * 0.5 + 0.5,
    false
  );
  return (t) => {
    if (t < interval) return 0;
    const withinStep = t % interval;
    return t - withinStep + interval * (spring(withinStep / interval) - 1);
  };
}

const noisePermutation = new Uint8Array(512);
const noiseGradientChoice = new Uint8Array(512);
const noiseGradients = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [1, 0], [-1, 0],
  [0, 1], [0, -1], [0, 1], [0, -1]
];
const permutationSeed = [
  151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225,
  140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148,
  247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32,
  57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175,
  74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122,
  60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54,
  65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169,
  200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64,
  52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212,
  207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213,
  119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9,
  129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104,
  218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241,
  81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157,
  184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93,
  222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180
];
for (let slot = 0; slot < 512; slot += 1) {
  noisePermutation[slot] = permutationSeed[slot % 256];
  noiseGradientChoice[slot] = noisePermutation[slot] % 12;
}
const skewFactor = (Math.sqrt(3) - 1) * 0.5;
const unskewFactor = (3 - Math.sqrt(3)) / 6;

function noise2d(x, y) {
  const skew = (x + y) * skewFactor;
  const cellX = Math.floor(x + skew);
  const cellY = Math.floor(y + skew);
  const unskew = (cellX + cellY) * unskewFactor;
  const cornerX = x - (cellX - unskew);
  const cornerY = y - (cellY - unskew);
  const middleStepX = cornerX > cornerY ? 1 : 0;
  const middleStepY = cornerX > cornerY ? 0 : 1;
  const offsets = [
    [cornerX, cornerY],
    [cornerX - middleStepX + unskewFactor, cornerY - middleStepY + unskewFactor],
    [cornerX - 1 + 2 * unskewFactor, cornerY - 1 + 2 * unskewFactor]
  ];
  const wrappedX = cellX & 255;
  const wrappedY = cellY & 255;
  const choices = [
    noiseGradientChoice[wrappedX + noisePermutation[wrappedY]],
    noiseGradientChoice[middleStepX + wrappedX + noisePermutation[middleStepY + wrappedY]],
    noiseGradientChoice[wrappedX + 1 + noisePermutation[wrappedY + 1]]
  ];
  let total = 0;
  for (let corner = 0; corner < 3; corner += 1) {
    const [offsetX, offsetY] = offsets[corner];
    let falloff = 0.5 - offsetX * offsetX - offsetY * offsetY;
    if (falloff >= 0) {
      falloff *= falloff;
      const gradient = noiseGradients[choices[corner]];
      total += falloff * falloff * (gradient[0] * offsetX + gradient[1] * offsetY);
    }
  }
  return total * 70;
}

function randomCurve(frequency, detail, seed, bias, curveShape, invertMix) {
  const pick = (value) => (Number.isFinite(value) ? value : 0.5);
  const rate = pick(frequency);
  const detailAmount = pick(detail);
  const seedValue = pick(seed);
  const biasValue = pick(bias);
  const shapeValue = pick(curveShape);
  const inversion = pick(invertMix);
  const noiseScale = 1 - Math.abs(1 - detailAmount);
  const biasWeight = Math.abs(biasValue - 0.5) * 2;
  const shapeWeight = Math.abs(shapeValue - 0.5) * 2;

  return (t) => {
    const envelope = 1 - Math.pow(Math.abs(t * 2 - 1), 3);
    const noise = envelope * noise2d(rate * 30 * t, seedValue * 10) * noiseScale
      + envelope * noise2d(rate * 60 * t, seedValue * 10 + 23453.234534) * noiseScale * 0.5;
    let biasEnvelope = 1;
    if (biasValue > 0.5) biasEnvelope = blendNumbers(1, 1 - t, biasWeight);
    else if (biasValue < 0.5) biasEnvelope = blendNumbers(1, t, biasWeight);
    let shaped = t;
    if (shapeValue < 0.5) shaped = Math.pow(t, shapeWeight * 5 + 1);
    else if (shapeValue > 0.5) shaped = 1 - Math.pow(1 - t, shapeWeight * 5 + 1);
    return blendNumbers(shaped, 1 - shaped, inversion) + noise * biasEnvelope * biasEnvelope;
  };
}

function readCurveExpression(expression) {
  if (!expression) return null;
  const text = String(expression).trim();
  if (!text) return null;
  const words = text.split(/\s+/);
  const local = words[0] === 'local';
  const headWord = local ? words[1] : words[0];
  const reversedElastic = headWord === 'reverse' && words[1] === 'elastic';
  return {
    type: reversedElastic ? 'elastic' : headWord,
    params: words.slice(reversedElastic || local ? 2 : 1).map(parseFloat),
    raw: text,
    reverse: reversedElastic,
    local
  };
}

const straightLineCurves = {
  linear: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t),
  none: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t)
};

function curveFromExpression(expression) {
  const parsed = readCurveExpression(expression);
  if (!parsed) return null;
  if (curveCache.has(parsed.raw)) return curveCache.get(parsed.raw);
  const { params, type } = parsed;
  const enoughNumbers = (count) => params.length >= count
    && params.slice(0, count).every((value) => Number.isFinite(value));
  let curve = null;
  switch (type) {
    case 'cubicBezier':
      if (enoughNumbers(4)) curve = cubicBezierCurve(params[0], params[1], params[2], params[3]);
      break;
    case 'elastic':
      if (enoughNumbers(3)) curve = elasticCurve(params[0], params[1], params[2], params[3], parsed.reverse);
      break;
    case 'cyclic':
      if (enoughNumbers(5)) curve = cyclicCurve(params[0], params[1], params[2], params[3], params[4]);
      break;
    case 'bounce':
      curve = bounceCurve(params[0], params[1]);
      break;
    case 'step':
      curve = steppedCurve(params[0], params[1]);
      break;
    case 'elasticStep':
      curve = elasticSteppedCurve(params[0], params[1]);
      break;
    case 'random':
      if (enoughNumbers(2)) {
        curve = randomCurve(params[0], params[1], params[2], params[3], params[4], params[5]);
      }
      break;
    default:
      curve = straightLineCurves[type] || null;
      break;
  }
  curveCache.set(parsed.raw, curve);
  return curve;
}

function readPathCommands(pathData) {
  const commands = [];
  if (!pathData) return commands;
  const tokens = [];
  pathTokenPattern.lastIndex = 0;
  let match = pathTokenPattern.exec(pathData);
  while (match !== null) {
    tokens.push(match[1] ? match[1] : parseFloat(match[2]));
    match = pathTokenPattern.exec(pathData);
  }
  const argumentCounts = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 };
  let cursor = 0;
  let currentCommand = null;
  let previousKind = '';
  let pointX = 0;
  let pointY = 0;
  let subpathX = 0;
  let subpathY = 0;
  let controlX = 0;
  let controlY = 0;
  const takeNumber = () => (typeof tokens[cursor] === 'number' ? tokens[cursor++] : 0);
  const place = (relative, baseX, baseY, rawX, rawY) => [
    relative ? baseX + rawX : rawX,
    relative ? baseY + rawY : rawY
  ];
  const quadraticAsCubic = (quadX, quadY, endX, endY) => {
    commands.push([
      'C',
      pointX + (2 / 3) * (quadX - pointX),
      pointY + (2 / 3) * (quadY - pointY),
      endX + (2 / 3) * (quadX - endX),
      endY + (2 / 3) * (quadY - endY),
      endX,
      endY
    ]);
    controlX = quadX;
    controlY = quadY;
    pointX = endX;
    pointY = endY;
  };

  while (cursor < tokens.length) {
    if (typeof tokens[cursor] === 'string') {
      currentCommand = tokens[cursor++];
    } else if (currentCommand) {
      if (currentCommand === 'M') currentCommand = 'L';
      else if (currentCommand === 'm') currentCommand = 'l';
    } else {
      cursor += 1;
      continue;
    }
    const kind = currentCommand.toUpperCase();
    const relative = currentCommand !== kind;
    if (kind === 'Z') {
      commands.push(['Z']);
      pointX = subpathX;
      pointY = subpathY;
      previousKind = 'Z';
      continue;
    }
    const values = [];
    for (let index = 0; index < (argumentCounts[kind] || 0); index += 1) {
      values.push(takeNumber());
    }

    if (kind === 'M' || kind === 'L') {
      [pointX, pointY] = place(relative, pointX, pointY, values[0], values[1]);
      if (kind === 'M') {
        subpathX = pointX;
        subpathY = pointY;
      }
      commands.push([kind, pointX, pointY]);
    } else if (kind === 'H') {
      pointX = relative ? pointX + values[0] : values[0];
      commands.push(['L', pointX, pointY]);
    } else if (kind === 'V') {
      pointY = relative ? pointY + values[0] : values[0];
      commands.push(['L', pointX, pointY]);
    } else if (kind === 'C' || kind === 'S') {
      let firstX;
      let firstY;
      let secondX;
      let secondY;
      let endX;
      let endY;
      if (kind === 'C') {
        [firstX, firstY] = place(relative, pointX, pointY, values[0], values[1]);
        [secondX, secondY] = place(relative, pointX, pointY, values[2], values[3]);
        [endX, endY] = place(relative, pointX, pointY, values[4], values[5]);
      } else {
        const reflected = previousKind === 'C' || previousKind === 'S';
        firstX = reflected ? 2 * pointX - controlX : pointX;
        firstY = reflected ? 2 * pointY - controlY : pointY;
        [secondX, secondY] = place(relative, pointX, pointY, values[0], values[1]);
        [endX, endY] = place(relative, pointX, pointY, values[2], values[3]);
      }
      commands.push(['C', firstX, firstY, secondX, secondY, endX, endY]);
      controlX = secondX;
      controlY = secondY;
      pointX = endX;
      pointY = endY;
    } else if (kind === 'Q' || kind === 'T') {
      let quadX;
      let quadY;
      let endX;
      let endY;
      if (kind === 'Q') {
        [quadX, quadY] = place(relative, pointX, pointY, values[0], values[1]);
        [endX, endY] = place(relative, pointX, pointY, values[2], values[3]);
      } else {
        const reflected = previousKind === 'Q' || previousKind === 'T';
        quadX = reflected ? 2 * pointX - controlX : pointX;
        quadY = reflected ? 2 * pointY - controlY : pointY;
        [endX, endY] = place(relative, pointX, pointY, values[0], values[1]);
      }
      quadraticAsCubic(quadX, quadY, endX, endY);
    } else if (kind === 'A') {
      [pointX, pointY] = place(relative, pointX, pointY, values[5], values[6]);
      commands.push(['L', pointX, pointY]);
    }

    previousKind = kind;
    if (kind !== 'C' && kind !== 'S' && kind !== 'Q' && kind !== 'T') {
      controlX = pointX;
      controlY = pointY;
    }
  }
  return commands;
}

function pathBounds(commands) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  let pointX = 0;
  let pointY = 0;
  const widen = (x, y) => {
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  };
  for (const command of commands) {
    if (command[0] === 'M' || command[0] === 'L') {
      widen(command[1], command[2]);
      pointX = command[1];
      pointY = command[2];
    } else if (command[0] === 'C') {
      for (let sample = 0; sample <= 16; sample += 1) {
        const t = sample / 16;
        const rest = 1 - t;
        const x = rest * rest * rest * pointX
          + 3 * rest * rest * t * command[1]
          + 3 * rest * t * t * command[3]
          + t * t * t * command[5];
        const y = rest * rest * rest * pointY
          + 3 * rest * rest * t * command[2]
          + 3 * rest * t * t * command[4]
          + t * t * t * command[6];
        widen(x, y);
      }
      pointX = command[5];
      pointY = command[6];
    }
  }
  if (!(left <= right)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, cx: 0, cy: 0, hx: 1, hy: 1, w: 2, h: 2 };
  }
  const width = right - left;
  const height = bottom - top;
  return {
    minX: left,
    minY: top,
    maxX: right,
    maxY: bottom,
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
    hx: width / 2,
    hy: height / 2,
    w: width,
    h: height
  };
}

function readPathElement(element) {
  const commands = readPathCommands(element.getAttribute('d'));
  return { commands, bounds: pathBounds(commands) };
}

function readStrokeElement(element) {
  const colorElement = directChildren(element, 'color')[0];
  const sizeElement = directChildren(element, 'size')[0];
  return {
    enabled: element.getAttribute('enabled') !== 'false',
    direction: element.getAttribute('direction') || 'centered',
    cap: element.getAttribute('cap') || 'round',
    endSize: parseFloat(element.getAttribute('end-size')) || 1,
    color: readHexColor(colorElement ? colorElement.getAttribute('value') : null),
    size: parseFloat(sizeElement ? sizeElement.getAttribute('value') : '') || 0
  };
}

export {
  curveCache as easingCurveCache,
  componentCounts as VECTOR_COMPONENT_COUNTS,
  readNumberList as parseNumberList,
  readHexColor as parseHexColor,
  cubicBezierCurve as createCubicBezierEasing,
  blendNumbers as lerpScalar,
  smoothTransition as smoothStepRange,
  elasticCurve as createElasticEasing,
  cyclicCurve as createCyclicEasing,
  bounceCurve as createBounceEasing,
  steppedCurve as createStepEasing,
  elasticSteppedCurve as createElasticStepEasing,
  noisePermutation as SIMPLEX_PERM_TABLE,
  skewFactor as SIMPLEX_SKEW_F2,
  noise2d as simplexNoise2D,
  randomCurve as createRandomEasing,
  readCurveExpression as parseEasingExpression,
  straightLineCurves as LINEAR_EASING_MAP,
  curveFromExpression as resolveEasingFunction,
  fitVectorLength as normalizeVectorComponents,
  directChildren as getDirectChildElements,
  pathTokenPattern as SVG_PATH_TOKEN_REGEX,
  readPathCommands as parseSvgPathData,
  pathBounds as computePathBoundingBox,
  readPathElement as parsePathElement,
  readStrokeElement as parsePathStrokeElement,
  noiseGradientChoice as SIMPLEX_GRAD_INDICES,
  noiseGradients as SIMPLEX_GRADIENTS_2D,
  unskewFactor as SIMPLEX_UNSKEW_G2
};
