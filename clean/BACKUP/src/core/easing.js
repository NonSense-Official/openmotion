const easingCurveCache = new Map();

const VECTOR_COMPONENT_COUNTS = {
  vec2: 2,
  vec3: 3,
  vec4: 4
};

function parseNumberList(input) {
  if (input == null) return [];
  return String(input)
    .trim()
    .split(/[,\s]+/)
    .map(token => parseFloat(token))
    .filter(num => !Number.isNaN(num));
}

function parseHexColor(input) {
  if (!input) return [0, 0, 0, 1];
  let hex = String(input).trim().replace(/^#/, '');
  if (hex.length === 3) {
    hex = hex.split('').map(ch => ch + ch).join('');
  }
  if (hex.length === 6) {
    hex = 'ff' + hex;
  }
  if (hex.length !== 8) return [0, 0, 0, 1];
  const channels = [0, 2, 4, 6].map(offset => parseInt(hex.substr(offset, 2), 16) / 255);
  return [channels[1], channels[2], channels[3], channels[0]];
}

function createCubicBezierEasing(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleCurveX = tParam => ((ax * tParam + bx) * tParam + cx) * tParam;
  const sampleCurveY = tParam => ((ay * tParam + by) * tParam + cy) * tParam;
  const sampleDerivativeX = tParam => (3 * ax * tParam + 2 * bx) * tParam + cx;

  return progress => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;

    let guess = progress;
    for (let iter = 0; iter < 8; iter++) {
      const err = sampleCurveX(guess) - progress;
      if (Math.abs(err) < 0.00001) return sampleCurveY(guess);
      const deriv = sampleDerivativeX(guess);
      if (Math.abs(deriv) < 0.000001) break;
      guess -= err / deriv;
    }

    let lo = 0;
    let hi = 1;
    guess = progress;
    for (let iter = 0; iter < 24; iter++) {
      const err = sampleCurveX(guess) - progress;
      if (Math.abs(err) < 0.00001) break;
      if (err > 0) {
        hi = guess;
      } else {
        lo = guess;
      }
      guess = (lo + hi) / 2;
    }
    return sampleCurveY(guess);
  };
}

function lerpScalar(startVal, endVal, factor) {
  return startVal * (1 - factor) + endVal * factor;
}

function smoothStepRange(edge0, edge1, value) {
  const span = edge1 - edge0;
  if (Math.abs(span) < 1e-12) return value < edge0 ? 0 : 1;
  let norm = (value - edge0) / span;
  norm = norm < 0 ? 0 : norm > 1 ? 1 : norm;
  return norm * norm * (3 - 2 * norm);
}

function createElasticEasing(period, unusedParam, decay, amplitude, isReverse) {
  const safePeriod = Number.isFinite(period) && period > 0 ? period : 0.5;
  const safeDecay = Number.isFinite(decay) ? decay : 0.5;
  const safeAmp = Number.isFinite(amplitude) ? amplitude : 0;

  const computeOscillation = tParam => {
    const wave = Math.cos((Math.PI * tParam) / Math.max(safePeriod, 0.01));
    const envelopeBase = 1 - Math.max(tParam, 0.005);
    return wave * Math.abs(Math.pow(envelopeBase, safeDecay * safeDecay * 15 + 1));
  };

  const evaluateForward = tParam => {
    if (tParam >= safePeriod) {
      return 1 - computeOscillation(tParam) * safeAmp;
    }
    const clampedPeriod = Math.max(safePeriod, 0.01);
    const intro = ((1 - Math.cos((Math.PI * tParam) / clampedPeriod)) / 2) * (1 - computeOscillation(safePeriod) * safeAmp);
    const tail = 1 - computeOscillation(tParam) * safeAmp;
    return lerpScalar(intro, tail, Math.pow(tParam / clampedPeriod, 3));
  };

  return isReverse ? tParam => 1 - evaluateForward(1 - tParam) : evaluateForward;
}

function createCyclicEasing(period, shapeMix, midpoint, drift, unusedPhase = 0) {
  const safePeriod = Number.isFinite(period) ? period : 0.5;
  const clampedPeriod = Math.max(safePeriod, 0.001);
  const safeMix = Number.isFinite(shapeMix) ? shapeMix : 0;
  const safeMid = Number.isFinite(midpoint) ? midpoint : 0.5;
  const safeDrift = Number.isFinite(drift) ? drift : 0;

  const cyclePhase = tParam => (tParam % clampedPeriod) / clampedPeriod;
  const sineWave = tParam => 1 - (Math.cos((tParam / clampedPeriod) * Math.PI * 2) + 1) / 2;
  const triangleWave = tParam => 1 - Math.abs(cyclePhase(tParam) - 0.5) * 2;
  const warpTime = tParam => {
    const phase = cyclePhase(tParam);
    let warped = 0.5;
    if (phase < safeMid) {
      warped = (0.5 * phase) / (safeMid || 0.000001);
    } else if (phase > safeMid) {
      warped = 0.5 + (phase - safeMid) / (1 - safeMid || 0.000001) / 2;
    }
    return tParam - phase * clampedPeriod + clampedPeriod * warped;
  };

  return tParam => {
    const warped = warpTime(tParam);
    let value = lerpScalar(sineWave(warped), triangleWave(warped), safeMix);
    const cycleStart = tParam - (tParam % clampedPeriod);
    if (clampedPeriod / 4 + cycleStart > 1) {
      value = 0;
    } else if (clampedPeriod / 2 + cycleStart < 1 && cycleStart + (clampedPeriod * 3) / 4 > 1 && cyclePhase(tParam) > safeMid) {
      value = 1;
    }
    return value * (1 - tParam * safeDrift) + tParam * safeDrift;
  };
}

function createBounceEasing(initialWidth, decayFactor) {
  const safeWidth = Number.isFinite(initialWidth) ? initialWidth : 0.3;
  const safeDecay = Number.isFinite(decayFactor) ? decayFactor : 0.8;

  return tParam => {
    let segWidth = safeWidth;
    const shiftedTime = tParam + safeWidth / 2;
    let segStart = 0;
    if (safeWidth === 0) return 1;
    let bounceHeight = 1;
    for (;;) {
      const segEnd = segStart + segWidth;
      if (shiftedTime <= segEnd) {
        if (segWidth / 3 + segStart > safeWidth / 2 + 1 || (segWidth < 0.1 && segEnd > safeWidth / 2 + 1)) {
          return 1;
        }
        const localNorm = ((shiftedTime - segStart) / segWidth - 0.5) * 2;
        return Math.pow(Math.abs(localNorm), 2) * bounceHeight + (1 - bounceHeight);
      }
      segWidth *= safeDecay;
      bounceHeight *= safeDecay;
      if (bounceHeight < 0.005) return 1;
      segStart = segEnd;
    }
  };
}

function createStepEasing(stepSize, smoothness) {
  const safeStep = Number.isFinite(stepSize) && stepSize > 0.000001 ? stepSize : 0.25;
  const safeSmooth = Number.isFinite(smoothness) ? smoothness : 0;
  return tParam => {
    const rem = tParam % safeStep;
    return tParam - rem + smoothStepRange(safeStep - safeSmooth * safeStep, safeStep, rem) * safeStep;
  };
}

function createElasticStepEasing(stepSize, stiffness) {
  const safeStep = Number.isFinite(stepSize) && stepSize > 0.000001 ? stepSize : 0.2;
  const safeStiff = Number.isFinite(stiffness) ? stiffness : 0.5;
  const elasticCurve = createElasticEasing(0.5 - 0.45 * safeStiff, 1, 1 - safeStiff * 0.5, (1 - safeStiff) * 0.5 + 0.5, false);
  return tParam => {
    if (tParam < safeStep) return 0;
    const rem = tParam % safeStep;
    return tParam - rem + safeStep * (elasticCurve(rem / safeStep) - 1);
  };
}

const SIMPLEX_PERM_TABLE = new Uint8Array(512);
const SIMPLEX_GRAD_INDICES = new Uint8Array(512);
const SIMPLEX_GRADIENTS_2D = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [1, 0], [-1, 0],
  [0, 1], [0, -1], [0, 1], [0, -1]
];
const PERM_SEED_256 = [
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
for (let idx = 0; idx < 512; idx++) {
  SIMPLEX_PERM_TABLE[idx] = PERM_SEED_256[idx % 256];
  SIMPLEX_GRAD_INDICES[idx] = SIMPLEX_PERM_TABLE[idx] % 12;
}

const SIMPLEX_SKEW_F2 = (Math.sqrt(3) - 1) * 0.5;
const SIMPLEX_UNSKEW_G2 = (3 - Math.sqrt(3)) / 6;

function simplexNoise2D(coordX, coordY) {
  const skew = (coordX + coordY) * SIMPLEX_SKEW_F2;
  const cellI = Math.floor(coordX + skew);
  const cellJ = Math.floor(coordY + skew);
  const unskew = (cellI + cellJ) * SIMPLEX_UNSKEW_G2;
  const x0 = coordX - (cellI - unskew);
  const y0 = coordY - (cellJ - unskew);

  const stepI1 = x0 > y0 ? 1 : 0;
  const stepJ1 = x0 > y0 ? 0 : 1;

  const x1 = x0 - stepI1 + SIMPLEX_UNSKEW_G2;
  const y1 = y0 - stepJ1 + SIMPLEX_UNSKEW_G2;
  const x2 = x0 - 1 + 2 * SIMPLEX_UNSKEW_G2;
  const y2 = y0 - 1 + 2 * SIMPLEX_UNSKEW_G2;

  const permI = cellI & 255;
  const permJ = cellJ & 255;
  const grad0 = SIMPLEX_GRAD_INDICES[permI + SIMPLEX_PERM_TABLE[permJ]];
  const grad1 = SIMPLEX_GRAD_INDICES[stepI1 + permI + SIMPLEX_PERM_TABLE[stepJ1 + permJ]];
  const grad2 = SIMPLEX_GRAD_INDICES[permI + 1 + SIMPLEX_PERM_TABLE[permJ + 1]];

  let contrib0 = 0;
  let contrib1 = 0;
  let contrib2 = 0;

  let falloff0 = 0.5 - x0 * x0 - y0 * y0;
  if (falloff0 >= 0) {
    falloff0 *= falloff0;
    contrib0 = falloff0 * falloff0 * (SIMPLEX_GRADIENTS_2D[grad0][0] * x0 + SIMPLEX_GRADIENTS_2D[grad0][1] * y0);
  }
  let falloff1 = 0.5 - x1 * x1 - y1 * y1;
  if (falloff1 >= 0) {
    falloff1 *= falloff1;
    contrib1 = falloff1 * falloff1 * (SIMPLEX_GRADIENTS_2D[grad1][0] * x1 + SIMPLEX_GRADIENTS_2D[grad1][1] * y1);
  }
  let falloff2 = 0.5 - x2 * x2 - y2 * y2;
  if (falloff2 >= 0) {
    falloff2 *= falloff2;
    contrib2 = falloff2 * falloff2 * (SIMPLEX_GRADIENTS_2D[grad2][0] * x2 + SIMPLEX_GRADIENTS_2D[grad2][1] * y2);
  }

  return (contrib0 + contrib1 + contrib2) * 70;
}

function createRandomEasing(frequency, detail, seed, bias, curveShape, invertMix) {
  const safeFreq = Number.isFinite(frequency) ? frequency : 0.5;
  const safeDetail = Number.isFinite(detail) ? detail : 0.5;
  const safeSeed = Number.isFinite(seed) ? seed : 0.5;
  const safeBias = Number.isFinite(bias) ? bias : 0.5;
  const safeCurve = Number.isFinite(curveShape) ? curveShape : 0.5;
  const safeInvert = Number.isFinite(invertMix) ? invertMix : 0.5;

  const ampScale = 1 - Math.abs(1 - safeDetail);
  const biasStrength = Math.abs(safeBias - 0.5) * 2;
  const curvePower = Math.abs(safeCurve - 0.5) * 2;

  return tParam => {
    const centered = tParam * 2 - 1;
    const windowEnvelope = 1 - Math.pow(Math.abs(centered), 3);
    const noiseVal =
      windowEnvelope * simplexNoise2D(safeFreq * 30 * tParam, safeSeed * 10) * ampScale +
      windowEnvelope * simplexNoise2D(safeFreq * 60 * tParam, safeSeed * 10 + 23453.234534) * ampScale * 0.5;
    const biasEnvelope =
      safeBias > 0.5
        ? lerpScalar(1, 1 - tParam, biasStrength)
        : safeBias < 0.5
          ? lerpScalar(1, tParam, biasStrength)
          : 1;
    let baseT = tParam;
    if (safeCurve < 0.5) {
      baseT = Math.pow(tParam, curvePower * 5 + 1);
    } else if (safeCurve > 0.5) {
      baseT = 1 - Math.pow(1 - tParam, curvePower * 5 + 1);
    }
    return lerpScalar(baseT, 1 - baseT, safeInvert) + noiseVal * biasEnvelope * biasEnvelope;
  };
}

function parseEasingExpression(expr) {
  if (!expr) return null;
  const trimmed = String(expr).trim();
  if (!trimmed) return null;
  const tokens = trimmed.split(/\s+/);
  const isLocal = tokens[0] === 'local';
  const head = isLocal ? tokens[1] : tokens[0];
  const isReverseElastic = head === 'reverse' && tokens[1] === 'elastic';
  const type = isReverseElastic ? 'elastic' : head;
  const params = tokens.slice(isReverseElastic || isLocal ? 2 : 1).map(parseFloat);
  return {
    type,
    params,
    raw: trimmed,
    reverse: isReverseElastic,
    local: isLocal
  };
}

const LINEAR_EASING_MAP = {
  linear: tParam => (tParam <= 0 ? 0 : tParam >= 1 ? 1 : tParam),
  none: tParam => (tParam <= 0 ? 0 : tParam >= 1 ? 1 : tParam)
};

function resolveEasingFunction(expr) {
  const parsed = parseEasingExpression(expr);
  if (!parsed) return null;
  const cacheKey = parsed.raw;
  if (easingCurveCache.has(cacheKey)) {
    return easingCurveCache.get(cacheKey);
  }

  const params = parsed.params;
  const hasFiniteCount = count => params.length >= count && params.slice(0, count).every(num => Number.isFinite(num));
  const type = parsed.type;
  let curveFn = null;

  if (type === 'cubicBezier' && hasFiniteCount(4)) {
    curveFn = createCubicBezierEasing(params[0], params[1], params[2], params[3]);
  } else if (type === 'elastic' && hasFiniteCount(3)) {
    curveFn = createElasticEasing(params[0], params[1], params[2], params[3], parsed.reverse);
  } else if (type === 'cyclic' && hasFiniteCount(5)) {
    curveFn = createCyclicEasing(params[0], params[1], params[2], params[3], params[4]);
  } else if (type === 'bounce') {
    curveFn = createBounceEasing(params[0], params[1]);
  } else if (type === 'step') {
    curveFn = createStepEasing(params[0], params[1]);
  } else if (type === 'elasticStep') {
    curveFn = createElasticStepEasing(params[0], params[1]);
  } else if (type === 'random' && hasFiniteCount(2)) {
    curveFn = createRandomEasing(params[0], params[1], params[2], params[3], params[4], params[5]);
  } else if (LINEAR_EASING_MAP[type]) {
    curveFn = LINEAR_EASING_MAP[type];
  }

  easingCurveCache.set(cacheKey, curveFn);
  return curveFn;
}

function normalizeVectorComponents(values, targetLength, fallbackValues) {
  const result = [];
  for (let idx = 0; idx < targetLength; idx++) {
    const val = values[idx];
    result.push(val === undefined ? (fallbackValues[idx] === undefined ? 0 : fallbackValues[idx]) : val);
  }
  return result;
}

function getDirectChildElements(parentEl, tagName) {
  if (!parentEl || !parentEl.children) return [];
  return Array.from(parentEl.children).filter(child => !tagName || child.tagName === tagName);
}

const SVG_PATH_TOKEN_REGEX = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;

function parseSvgPathData(pathData) {
  const commands = [];
  if (!pathData) return commands;

  const tokens = [];
  let match;
  SVG_PATH_TOKEN_REGEX.lastIndex = 0;
  while ((match = SVG_PATH_TOKEN_REGEX.exec(pathData)) !== null) {
    tokens.push(match[1] ? match[1] : parseFloat(match[2]));
  }

  const argCounts = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 };
  let cursor = 0;
  let activeCmd = null;
  let prevUpperCmd = '';
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  let lastCtrlX = 0;
  let lastCtrlY = 0;

  const nextNum = () => (typeof tokens[cursor] === 'number' ? tokens[cursor++] : 0);

  while (cursor < tokens.length) {
    if (typeof tokens[cursor] === 'string') {
      activeCmd = tokens[cursor++];
    } else if (activeCmd) {
      if (activeCmd === 'M') activeCmd = 'L';
      else if (activeCmd === 'm') activeCmd = 'l';
    } else {
      cursor++;
      continue;
    }

    const upperCmd = activeCmd.toUpperCase();
    const isRelative = activeCmd !== upperCmd;

    if (upperCmd === 'Z') {
      commands.push(['Z']);
      curX = startX;
      curY = startY;
      prevUpperCmd = 'Z';
      continue;
    }

    const count = argCounts[upperCmd] || 0;
    const args = [];
    for (let idx = 0; idx < count; idx++) {
      args.push(nextNum());
    }

    switch (upperCmd) {
      case 'M':
        curX = isRelative ? curX + args[0] : args[0];
        curY = isRelative ? curY + args[1] : args[1];
        startX = curX;
        startY = curY;
        commands.push(['M', curX, curY]);
        break;
      case 'L':
        curX = isRelative ? curX + args[0] : args[0];
        curY = isRelative ? curY + args[1] : args[1];
        commands.push(['L', curX, curY]);
        break;
      case 'H':
        curX = isRelative ? curX + args[0] : args[0];
        commands.push(['L', curX, curY]);
        break;
      case 'V':
        curY = isRelative ? curY + args[0] : args[0];
        commands.push(['L', curX, curY]);
        break;
      case 'C': {
        const x1 = isRelative ? curX + args[0] : args[0];
        const y1 = isRelative ? curY + args[1] : args[1];
        const x2 = isRelative ? curX + args[2] : args[2];
        const y2 = isRelative ? curY + args[3] : args[3];
        const x3 = isRelative ? curX + args[4] : args[4];
        const y3 = isRelative ? curY + args[5] : args[5];
        commands.push(['C', x1, y1, x2, y2, x3, y3]);
        lastCtrlX = x2;
        lastCtrlY = y2;
        curX = x3;
        curY = y3;
        break;
      }
      case 'S': {
        const x1 = prevUpperCmd === 'C' || prevUpperCmd === 'S' ? 2 * curX - lastCtrlX : curX;
        const y1 = prevUpperCmd === 'C' || prevUpperCmd === 'S' ? 2 * curY - lastCtrlY : curY;
        const x2 = isRelative ? curX + args[0] : args[0];
        const y2 = isRelative ? curY + args[1] : args[1];
        const x3 = isRelative ? curX + args[2] : args[2];
        const y3 = isRelative ? curY + args[3] : args[3];
        commands.push(['C', x1, y1, x2, y2, x3, y3]);
        lastCtrlX = x2;
        lastCtrlY = y2;
        curX = x3;
        curY = y3;
        break;
      }
      case 'Q': {
        const qx = isRelative ? curX + args[0] : args[0];
        const qy = isRelative ? curY + args[1] : args[1];
        const endX = isRelative ? curX + args[2] : args[2];
        const endY = isRelative ? curY + args[3] : args[3];
        commands.push([
          'C',
          curX + (2 / 3) * (qx - curX),
          curY + (2 / 3) * (qy - curY),
          endX + (2 / 3) * (qx - endX),
          endY + (2 / 3) * (qy - endY),
          endX,
          endY
        ]);
        lastCtrlX = qx;
        lastCtrlY = qy;
        curX = endX;
        curY = endY;
        break;
      }
      case 'T': {
        const qx = prevUpperCmd === 'Q' || prevUpperCmd === 'T' ? 2 * curX - lastCtrlX : curX;
        const qy = prevUpperCmd === 'Q' || prevUpperCmd === 'T' ? 2 * curY - lastCtrlY : curY;
        const endX = isRelative ? curX + args[0] : args[0];
        const endY = isRelative ? curY + args[1] : args[1];
        commands.push([
          'C',
          curX + (2 / 3) * (qx - curX),
          curY + (2 / 3) * (qy - curY),
          endX + (2 / 3) * (qx - endX),
          endY + (2 / 3) * (qy - endY),
          endX,
          endY
        ]);
        lastCtrlX = qx;
        lastCtrlY = qy;
        curX = endX;
        curY = endY;
        break;
      }
      case 'A': {
        const endX = isRelative ? curX + args[5] : args[5];
        const endY = isRelative ? curY + args[6] : args[6];
        commands.push(['L', endX, endY]);
        curX = endX;
        curY = endY;
        break;
      }
      default:
        break;
    }

    prevUpperCmd = upperCmd;
    if (upperCmd !== 'C' && upperCmd !== 'S' && upperCmd !== 'Q' && upperCmd !== 'T') {
      lastCtrlX = curX;
      lastCtrlY = curY;
    }
  }

  return commands;
}

function computePathBoundingBox(commands) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const includePoint = (px, py) => {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  };

  let curX = 0;
  let curY = 0;

  for (const cmd of commands) {
    if (cmd[0] === 'M' || cmd[0] === 'L') {
      includePoint(cmd[1], cmd[2]);
      curX = cmd[1];
      curY = cmd[2];
    } else if (cmd[0] === 'C') {
      const c1x = cmd[1];
      const c1y = cmd[2];
      const c2x = cmd[3];
      const c2y = cmd[4];
      const endX = cmd[5];
      const endY = cmd[6];
      for (let step = 0; step <= 16; step++) {
        const tVal = step / 16;
        const inv = 1 - tVal;
        const bx = inv * inv * inv * curX + 3 * inv * inv * tVal * c1x + 3 * inv * tVal * tVal * c2x + tVal * tVal * tVal * endX;
        const by = inv * inv * inv * curY + 3 * inv * inv * tVal * c1y + 3 * inv * tVal * tVal * c2y + tVal * tVal * tVal * endY;
        includePoint(bx, by);
      }
      curX = endX;
      curY = endY;
    }
  }

  if (!(minX <= maxX)) {
    return {
      minX: 0,
      minY: 0,
      maxX: 0,
      maxY: 0,
      cx: 0,
      cy: 0,
      hx: 1,
      hy: 1,
      w: 2,
      h: 2
    };
  }

  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    minY,
    maxX,
    maxY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    hx: width / 2,
    hy: height / 2,
    w: width,
    h: height
  };
}

function parsePathElement(pathEl) {
  const commands = parseSvgPathData(pathEl.getAttribute('d'));
  return {
    commands,
    bounds: computePathBoundingBox(commands)
  };
}

function parsePathStrokeElement(strokeEl) {
  const colorEl = getDirectChildElements(strokeEl, 'color')[0];
  const sizeEl = getDirectChildElements(strokeEl, 'size')[0];
  return {
    enabled: strokeEl.getAttribute('enabled') !== 'false',
    direction: strokeEl.getAttribute('direction') || 'centered',
    cap: strokeEl.getAttribute('cap') || 'round',
    endSize: parseFloat(strokeEl.getAttribute('end-size')) || 1,
    color: parseHexColor(colorEl ? colorEl.getAttribute('value') : null),
    size: parseFloat(sizeEl ? sizeEl.getAttribute('value') : '') || 0
  };
}

export {
  easingCurveCache,
  VECTOR_COMPONENT_COUNTS,
  parseNumberList,
  parseHexColor,
  createCubicBezierEasing,
  lerpScalar,
  smoothStepRange,
  createElasticEasing,
  createCyclicEasing,
  createBounceEasing,
  createStepEasing,
  createElasticStepEasing,
  SIMPLEX_PERM_TABLE,
  SIMPLEX_SKEW_F2,
  simplexNoise2D,
  createRandomEasing,
  parseEasingExpression,
  LINEAR_EASING_MAP,
  resolveEasingFunction,
  normalizeVectorComponents,
  getDirectChildElements,
  SVG_PATH_TOKEN_REGEX,
  parseSvgPathData,
  computePathBoundingBox,
  parsePathElement,
  parsePathStrokeElement,
  SIMPLEX_GRAD_INDICES,
  SIMPLEX_GRADIENTS_2D,
  SIMPLEX_UNSKEW_G2
};
