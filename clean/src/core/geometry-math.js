function mediaTrimWindow(layer, durationSec) {
  const startMs = Math.max(0, Number(layer.inTime) || 0);
  const requestedOutMs = Number(layer.outTime) || 0;
  let endMs = Infinity;
  if (requestedOutMs > startMs) endMs = requestedOutMs;
  else if (Number.isFinite(durationSec) && durationSec > 0) endMs = durationSec * 1000;
  return { startMs, endMs, spanMs: Math.max(1, layer.endTime - layer.startTime) };
}

function mediaTimeAt(layer, localTimeMs, durationSec) {
  if (!(Number.isFinite(durationSec) && durationSec > 0)) return null;
  const trimWindow = mediaTrimWindow(layer, durationSec);
  const trimLengthMs = trimWindow.endMs - trimWindow.startMs;
  if (!(trimLengthMs > 1)) return trimWindow.startMs / 1000;
  if (layer && layer.freezeTime != null) {
    const frozenSec = (trimWindow.startMs + layer.freezeTime * trimLengthMs) / 1000;
    return Math.max(0, Math.min(durationSec - 0.001, frozenSec));
  }
  let rate = 1;
  if (layer && typeof layer.speed === 'number' && layer.speed > 0) rate = layer.speed;
  else if (layer && typeof layer.timeScale === 'number' && layer.timeScale > 0) rate = layer.timeScale;
  let progress = trimWindow.spanMs > 0
    ? Math.max(0, Math.min(1, localTimeMs / trimWindow.spanMs))
    : 0;
  if (layer && layer.speedCurve && typeof layer.speedCurve.evaluate === 'function') {
    progress = layer.speedCurve.evaluate(progress);
  }
  if (layer && layer.reversed) progress = 1 - progress;
  const normalized = Boolean(
    layer && (layer.speedCurve || layer.reversed || layer.timeStretchMode === 'keep')
  );
  let offsetMs = normalized ? progress * trimLengthMs : localTimeMs * rate;
  if (offsetMs >= trimLengthMs) {
    offsetMs = trimWindow.spanMs > trimLengthMs + 1 ? offsetMs % trimLengthMs : trimLengthMs;
  }
  return Math.max(0, Math.min(durationSec - 0.001, (trimWindow.startMs + offsetMs) / 1000));
}

function sceneSize(scene) {
  const usable = (value) => (Number(value) > 0 ? Number(value) : 0);
  return {
    w: usable(scene && scene.width) || usable(scene && scene.exportWidth) || 1080,
    h: usable(scene && scene.height) || usable(scene && scene.exportHeight) || 1920
  };
}

function mediaOrientation(layer) {
  const wrapped = (((Number(layer && layer.mediaOrientation) || 0) % 360) + 360) % 360;
  return wrapped === 90 || wrapped === 180 || wrapped === 270 ? wrapped : 0;
}

function mediaRotation(layer, videoWidth, videoHeight) {
  const orientation = mediaOrientation(layer);
  if (!orientation) return 0;
  const nativeWidth = Number(layer && layer.mediaNativeWidth) || 0;
  const nativeHeight = Number(layer && layer.mediaNativeHeight) || 0;
  const dimensionsAlreadyTurned = (orientation === 90 || orientation === 270)
    && nativeWidth > 0
    && nativeHeight > 0
    && nativeWidth !== nativeHeight
    && videoWidth === nativeWidth
    && videoHeight === nativeHeight;
  return dimensionsAlreadyTurned ? 0 : (360 - orientation) % 360;
}

function mediaDrawSize(rotationDeg, srcWidth, srcHeight, boxWidth, boxHeight, fitMode) {
  const turnedSideways = rotationDeg === 90 || rotationDeg === 270;
  const orientedWidth = turnedSideways ? srcHeight : srcWidth;
  const orientedHeight = turnedSideways ? srcWidth : srcHeight;
  let drawWidth = boxWidth;
  let drawHeight = boxHeight;
  if (fitMode !== 'stretch') {
    const scale = fitMode === 'fit'
      ? Math.min(boxWidth / orientedWidth, boxHeight / orientedHeight)
      : Math.max(boxWidth / orientedWidth, boxHeight / orientedHeight);
    if (scale > 0) {
      drawWidth = orientedWidth * scale;
      drawHeight = orientedHeight * scale;
    }
  }
  return {
    dw: turnedSideways ? drawHeight : drawWidth,
    dh: turnedSideways ? drawWidth : drawHeight
  };
}

function mediaSourceCrop(fitMode, srcWidth, srcHeight, boxWidth, boxHeight) {
  const wholeFrame = { sx: 0, sy: 0, sw: srcWidth, sh: srcHeight };
  if (fitMode === 'stretch' || !(srcWidth > 0) || !(srcHeight > 0)) return wholeFrame;
  const scale = fitMode === 'fit'
    ? Math.min(boxWidth / srcWidth, boxHeight / srcHeight)
    : Math.max(boxWidth / srcWidth, boxHeight / srcHeight);
  if (!(scale > 0)) return wholeFrame;
  const cropWidth = Math.min(srcWidth, boxWidth / scale);
  const cropHeight = Math.min(srcHeight, boxHeight / scale);
  return {
    sx: (srcWidth - cropWidth) / 2,
    sy: (srcHeight - cropHeight) / 2,
    sw: cropWidth,
    sh: cropHeight
  };
}

function awaitMediaMetadata(mediaElement, timeoutMs = 1500) {
  if (!mediaElement || mediaElement.readyState >= 2) return Promise.resolve();
  return new Promise((resolve) => {
    let timerId = null;
    const settle = () => {
      clearTimeout(timerId);
      for (const eventName of ['loadedmetadata', 'loadeddata', 'canplay', 'error']) {
        mediaElement.removeEventListener(eventName, settle);
      }
      resolve();
    };
    timerId = setTimeout(settle, timeoutMs);
    for (const eventName of ['loadedmetadata', 'loadeddata', 'canplay', 'error']) {
      mediaElement.addEventListener(eventName, settle, { once: true });
    }
  });
}

function seekTimeAllowed(mediaElement, timeSec) {
  const ranges = mediaElement.seekable;
  if (!ranges || !ranges.length) return true;
  for (let index = 0; index < ranges.length; index += 1) {
    if (timeSec >= ranges.start(index) - 0.05 && timeSec <= ranges.end(index) + 0.05) {
      return true;
    }
  }
  return false;
}

function readFixedNumbers(raw, count) {
  const pieces = String(raw).split(',');
  const numbers = new Array(count);
  for (let index = 0; index < count; index += 1) {
    const parsed = index < pieces.length ? parseFloat(pieces[index].trim()) : NaN;
    numbers[index] = Number.isFinite(parsed) ? parsed : 0;
  }
  return numbers;
}

const identity3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
const identity4 = new Float32Array([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1
]);
const unitScale = [1, 1];
const firstColorAttachment = [36064];
const identityAffine = new Float64Array([1, 0, 0, 1, 0, 0]);
const affineScratchA = new Float64Array(6);
const affineScratchB = new Float64Array(6);

function vertexTextureUnitLimit() {
  return 2;
}

function composeAffine(destination, left, right) {
  const a = left[0] * right[0] + left[2] * right[1];
  const b = left[1] * right[0] + left[3] * right[1];
  const c = left[0] * right[2] + left[2] * right[3];
  const d = left[1] * right[2] + left[3] * right[3];
  const e = left[0] * right[4] + left[2] * right[5] + left[4];
  const f = left[1] * right[4] + left[3] * right[5] + left[5];
  destination[0] = a;
  destination[1] = b;
  destination[2] = c;
  destination[3] = d;
  destination[4] = e;
  destination[5] = f;
}

function textureBudgetBytes() {
  let megabytes = 192;
  try {
    const deviceMemory = Number(globalThis.navigator && globalThis.navigator.deviceMemory);
    if (Number.isFinite(deviceMemory) && deviceMemory > 0) {
      if (deviceMemory <= 2) megabytes = 128;
      else if (deviceMemory <= 4) megabytes = 192;
      else megabytes = 256;
    }
  } catch {}
  return megabytes * 1048576;
}

function transformedBounds(matrix, width, height, canvasWidth, canvasHeight, overdrawRatio = 0, padX = 0, padY = 0) {
  const ratio = Math.max(0, Number.isFinite(overdrawRatio) ? overdrawRatio : 0);
  const halfWidth = (width * (1 + ratio * 2)) / 2;
  const halfHeight = (height * (1 + ratio * 2)) / 2;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const [signX, signY] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const localX = signX * halfWidth;
    const localY = signY * halfHeight;
    const x = matrix[0] * localX + matrix[2] * localY + matrix[4];
    const y = matrix[1] * localX + matrix[3] * localY + matrix[5];
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  left = Math.max(Math.floor(left), Math.floor(-padX));
  top = Math.max(Math.floor(top), Math.floor(-padY));
  right = Math.min(Math.ceil(right), Math.ceil(canvasWidth + padX));
  bottom = Math.min(Math.ceil(bottom), Math.ceil(canvasHeight + padY));
  const empty = !(right > left && bottom > top);
  if (empty) {
    right = left + 1;
    bottom = top + 1;
  }
  return {
    x: left,
    y: top,
    w: right - left,
    h: bottom - top,
    empty,
    origin: [left / canvasWidth, (canvasHeight - bottom) / canvasHeight],
    size: [(right - left) / canvasWidth, (bottom - top) / canvasHeight]
  };
}

function fillLayerScreenSpace(target, matrix, width, height, canvasWidth, canvasHeight) {
  const [a, b, c, d, translateX, translateY] = matrix;
  const row0 = [
    (a * width) / canvasWidth,
    (-c * height) / canvasWidth,
    0,
    ((-a * width) / 2 + (c * height) / 2 + translateX) / canvasWidth
  ];
  const row1 = [
    (-b * width) / canvasHeight,
    (d * height) / canvasHeight,
    0,
    1 - ((-b * width) / 2 + (d * height) / 2 + translateY) / canvasHeight
  ];
  const screenValues = [...row0, ...row1, 0, 0, 1, 0, 0, 0, 0, 1];
  for (let index = 0; index < 16; index += 1) target.toScreen[index] = screenValues[index];

  let determinant = row0[0] * row1[1] - row0[1] * row1[0];
  if (Math.abs(determinant) < 1e-12) determinant = determinant < 0 ? -1e-12 : 1e-12;
  const inverse00 = row1[1] / determinant;
  const inverse10 = -row1[0] / determinant;
  const inverse01 = -row0[1] / determinant;
  const inverse11 = row0[0] / determinant;
  const layerValues = [
    inverse00,
    inverse01,
    0,
    -(inverse00 * row0[3] + inverse01 * row1[3]),
    inverse10,
    inverse11,
    0,
    -(inverse10 * row0[3] + inverse11 * row1[3]),
    0, 0, 1, 0,
    0, 0, 0, 1
  ];
  for (let index = 0; index < 16; index += 1) target.toLayer[index] = layerValues[index];

  target.sizePx[0] = width * Math.hypot(a, b);
  target.sizePx[1] = height * Math.hypot(c, d);
  target.sizeNorm[0] = Math.hypot(row0[0], row1[0]);
  target.sizeNorm[1] = Math.hypot(row0[1], row1[1]);
  target.centerPx[0] = translateX;
  target.centerPx[1] = translateY;
  target.centerNorm[0] = translateX / canvasWidth;
  target.centerNorm[1] = 1 - translateY / canvasHeight;
  target.valid = true;
}

function bucketedBounds(bounds, bucketSize, canvasWidth, canvasHeight, padX, padY) {
  if (!bucketSize || bounds.empty) return bounds;
  const limitRight = Math.ceil(canvasWidth + padX);
  const limitBottom = Math.ceil(canvasHeight + padY);
  const currentRight = bounds.x + bounds.w;
  const currentBottom = bounds.y + bounds.h;
  const grownRight = Math.max(
    currentRight,
    Math.min(bounds.x + Math.ceil(bounds.w / bucketSize) * bucketSize, limitRight)
  );
  const grownBottom = Math.max(
    currentBottom,
    Math.min(bounds.y + Math.ceil(bounds.h / bucketSize) * bucketSize, limitBottom)
  );
  bounds.w = grownRight - bounds.x;
  bounds.h = grownBottom - bounds.y;
  bounds.origin[0] = bounds.x / canvasWidth;
  bounds.origin[1] = (canvasHeight - grownBottom) / canvasHeight;
  bounds.size[0] = bounds.w / canvasWidth;
  bounds.size[1] = bounds.h / canvasHeight;
  return bounds;
}

function channelByte(value) {
  return Math.round(Math.max(0, Math.min(1, value || 0)) * 255);
}

function rgbaText(color) {
  if (typeof color === 'string') return color;
  if (!color) return 'rgba(0,0,0,1)';
  const alpha = color[3] === undefined ? 1 : Math.max(0, Math.min(1, color[3]));
  return `rgba(${channelByte(color[0])},${channelByte(color[1])},${channelByte(color[2])},${alpha.toFixed(3)})`;
}

function scaledRgbaText(color, alphaMultiplier = 1) {
  if (!color) return `rgba(0,0,0,${alphaMultiplier})`;
  if (Array.isArray(color)) {
    const alpha = (color[3] !== undefined ? color[3] : 1) * alphaMultiplier;
    const clampedAlpha = Math.max(0, Math.min(1, alpha)).toFixed(3);
    return `rgba(${channelByte(color[0])},${channelByte(color[1])},${channelByte(color[2])},${clampedAlpha})`;
  }
  if (typeof color === 'string') {
    let digits = color.trim().replace(/^#/, '');
    if (digits.length === 3) digits = [...digits].map((digit) => digit + digit).join('') + 'ff';
    else if (digits.length === 6) digits += 'ff';
    if (digits.length === 8) {
      const red = parseInt(digits.slice(0, 2), 16) || 0;
      const green = parseInt(digits.slice(2, 4), 16) || 0;
      const blue = parseInt(digits.slice(4, 6), 16) || 0;
      const alpha = ((parseInt(digits.slice(6, 8), 16) || 255) / 255) * alphaMultiplier;
      return `rgba(${red},${green},${blue},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
    }
    if (color.startsWith('rgb')) return color;
  }
  return `rgba(0,0,0,${alphaMultiplier})`;
}

function canonicalBlendName(mode) {
  if (typeof mode !== 'string' || !mode) return 'normal';
  return mode
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
}

const glBlendFactors = {
  'dst-out': [0, 771],
  exclude: [0, 771],
  'mask-exclude': [0, 771],
  'dst-in': [0, 770],
  'clipping-mask': [0, 770],
  mask: [0, 770],
  multiply: [774, 771],
  screen: [1, 769],
  'linear-dodge': [1, 1],
  plus: [1, 1],
  add: [1, 1],
  'mask-fill': [1, 771],
  normal: [1, 771]
};

const hsvShaderHelpers = [
  'vec3 rgbToHsv(vec3 color) {',
  '  vec4 offsets = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);',
  '  vec4 swapped = mix(vec4(color.bg, offsets.wz), vec4(color.gb, offsets.xy), step(color.b, color.g));',
  '  vec4 ordered = mix(vec4(swapped.xyw, color.r), vec4(color.r, swapped.yzx), step(swapped.x, color.r));',
  '  float spread = ordered.x - min(ordered.w, ordered.y);',
  '  float epsilon = 1.0e-10;',
  '  return vec3(abs(ordered.z + (ordered.w - ordered.y) / (6.0 * spread + epsilon)), spread / (ordered.x + epsilon), ordered.x);',
  '}',
  'vec3 hsvToRgb(vec3 color) {',
  '  vec4 offsets = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);',
  '  vec3 shifted = abs(fract(color.xxx + offsets.xyz) * 6.0 - offsets.www);',
  '  return color.z * mix(offsets.xxx, clamp(shifted - offsets.xxx, 0.0, 1.0), color.y);',
  '}'
].join('\n');

const yuvConversion = 'mat3 toYuv = mat3(0.299, 0.587, 0.114, -0.14713, -0.28886, 0.436, 0.615, -0.51499, -0.10001); '
  + 'mat3 fromYuv = mat3(1.0, 0.0, 1.13983, 1.0, -0.39465, -0.58060, 1.0, 2.03211, 0.0); ';

const shaderBlendBodies = {
  luminance: `${yuvConversion}vec3 result = vec3((top * toYuv).r, (bot * toYuv).gb) * fromYuv;`,
  color: `${yuvConversion}vec3 result = vec3((bot * toYuv).r, (top * toYuv).gb) * fromYuv;`,
  saturation: {
    header: hsvShaderHelpers,
    body: 'vec3 baseHsv = rgbToHsv(bot); vec3 result = hsvToRgb(vec3(baseHsv.r, rgbToHsv(top).g, baseHsv.b));'
  },
  hue: {
    header: hsvShaderHelpers,
    body: 'vec3 result = hsvToRgb(vec3(rgbToHsv(top).r, rgbToHsv(bot).gb));'
  },
  'darker-color': 'vec3 weights = vec3(0.2126, 0.7152, 0.0722); vec3 result = length(weights * top) > length(weights * bot) ? bot : top;',
  'lighter-color': 'vec3 weights = vec3(0.2126, 0.7152, 0.0722); vec3 result = length(weights * top) > length(weights * bot) ? top : bot;',
  divide: 'vec3 result = bot / max(top, 1e-4);',
  subtract: 'vec3 result = bot - top;',
  'linear-burn': 'vec3 result = top + bot - 1.;',
  'color-burn': 'vec3 result = 1. - (1. - bot) / max(top, 1e-4);',
  'color-dodge': 'vec3 result = bot / max(1. - top, 1e-4);',
  exclusion: 'vec3 result = 0.5 - 2. * (bot - 0.5) * (top - 0.5);',
  difference: 'vec3 result = abs(bot - top);',
  diff: 'vec3 result = abs(bot - top);',
  lighten: 'vec3 result = max(top, bot);',
  darken: 'vec3 result = min(top, bot);',
  'pin-light': 'vec3 pick = step(0.5, top); vec3 result = pick * max(bot, 2. * (top - 0.5)) + (1. - pick) * min(bot, 2. * top);',
  'vivid-light': 'vec3 pick = step(0.5, top); vec3 result = pick * (1. - (1. - bot) * (2. * (top - 0.5))) + (1. - pick) * (bot * (1. - 2. * top));',
  'linear-light': 'vec3 pick = step(0.5, top); vec3 result = pick * (bot + 2. * (top - 0.5)) + (1. - pick) * (bot + 2. * top - 1.);',
  'hard-light': 'vec3 pick = step(0.5, top); vec3 result = pick * (1. - (1. - bot) * (1. - 2. * (top - 0.5))) + (1. - pick) * (bot * (2. * top));',
  overlay: 'vec3 pick = step(0.5, bot); vec3 result = pick * (1. - (1. - 2. * (bot - 0.5)) * (1. - top)) + (1. - pick) * ((2. * bot) * top);',
  'soft-light': 'vec3 pick = step(0.5, top); vec3 result = pick * (1. - (1. - bot) * (1. - (top - 0.5))) + (1. - pick) * (bot * (top + 0.5));',
  'soft-overlay': 'vec3 pick = step(0.5, bot); vec3 result = pick * (1. - (1. - bot) * (1. - (top - 0.5))) + (1. - pick) * (bot * (top + 0.5));'
};

const effectParameterTypes = {
  orient: 'mat4',
  color: 'vec4',
  'hue-disc': 'vec3',
  xyz: 'vec3',
  point: 'vec2',
  selector: 'int',
  switch: 'bool',
  float: 'float',
  slider: 'float',
  spinner: 'float'
};

const canvasBlendNames = {
  luminance: 'luminosity',
  color: 'color',
  saturation: 'saturation',
  hue: 'hue',
  divide: 'screen',
  subtract: 'difference',
  exclusion: 'exclusion',
  difference: 'difference',
  diff: 'difference',
  'linear-burn': 'multiply',
  'color-burn': 'color-burn',
  'color-dodge': 'color-dodge',
  'darker-color': 'darken',
  'lighter-color': 'lighten',
  lighten: 'lighten',
  darken: 'darken',
  'pin-light': 'hard-light',
  'vivid-light': 'hard-light',
  'linear-light': 'hard-light',
  'hard-light': 'hard-light',
  'soft-light': 'soft-light',
  'soft-overlay': 'overlay',
  overlay: 'overlay',
  'linear-dodge': 'lighter',
  plus: 'lighter',
  add: 'lighter',
  screen: 'screen',
  multiply: 'multiply',
  exclude: 'destination-out',
  'mask-exclude': 'destination-out',
  'mask-fill': 'source-over',
  'clipping-mask': 'destination-in',
  mask: 'destination-in',
  normal: 'source-over'
};

const effectCategories = [
  'distort', 'color', 'procedural', 'blur', '3d', 'transform',
  'drawing', 'matte', 'opacity', 'repeat', 'text', 'other'
];
const experimentStorageKey = 'mc.exp.config';
const experimentDefaults = Object.freeze({
  enabled: false,
  profiler: false,
  overdrawCapOn: false,
  overdrawCap: 0.1,
  categoryMode: 'off',
  categorySet: [],
  invalidateTargets: false,
  domainBucket: '0',
  fragPrecision: 'highp'
});
const experimentFields = [
  {
    key: 'profiler',
    label: 'Profiler (CPU + GPU timer)',
    kind: 'bool',
    fidelity: 'identical',
    hint: 'Menambah overhead. Hasil lewat "Salin profil".'
  },
  {
    key: 'overdrawCapOn',
    label: 'Batasi overdraw efek',
    kind: 'bool',
    fidelity: 'edges',
    hint: 'Efek yang minta overdraw lebih besar diberi batas ini (dijepit, tidak ditolak).'
  },
  {
    key: 'overdrawCap',
    label: 'Batas overdraw',
    kind: 'num',
    min: 0,
    max: 0.5,
    step: 0.05,
    fidelity: 'edges',
    hint: '0 = tanpa overdraw sama sekali; permukaan overscan ikut mengecil.'
  },
  {
    key: 'categoryMode',
    label: 'Filter kategori efek',
    kind: 'select',
    options: ['off', 'only', 'skip'],
    fidelity: 'visible',
    hint: 'only = hanya kategori terpilih yang jalan; skip = kategori terpilih dilewati.'
  },
  {
    key: 'invalidateTargets',
    label: 'Invalidate framebuffer (GPU tile)',
    kind: 'bool',
    fidelity: 'identical',
    hint: 'WebGL2 saja. Lewati pass yang bisa discard.'
  },
  {
    key: 'domainBucket',
    label: 'Bulatkan ukuran domain efek (px)',
    kind: 'select',
    options: ['0', '16', '32', '64'],
    fidelity: 'edges',
    hint: 'Kurangi buat/buang tekstur per frame pada efek overdraw.'
  },
  {
    key: 'fragPrecision',
    label: 'Presisi fragment shader',
    kind: 'select',
    options: ['highp', 'mediump'],
    fidelity: 'visible',
    hint: 'mediump bisa bikin banding. Berlaku saat preset dimuat ulang.'
  }
];
const experimentPresets = {
  aman: { invalidateTargets: true, domainBucket: '64' },
  cepat: {
    invalidateTargets: true,
    domainBucket: '64',
    overdrawCapOn: true,
    overdrawCap: 0.1
  },
  ekstrem: {
    invalidateTargets: true,
    domainBucket: '64',
    overdrawCapOn: true,
    overdrawCap: 0,
    categoryMode: 'skip',
    categorySet: ['blur'],
    fragPrecision: 'mediump'
  },
  profil: { profiler: true }
};

function readExperimentConfig() {
  const config = { ...experimentDefaults, categorySet: [] };
  try {
    if (typeof localStorage === 'undefined') return config;
    const stored = localStorage.getItem(experimentStorageKey);
    if (!stored) return config;
    const parsed = JSON.parse(stored);
    if (parsed && typeof parsed === 'object') {
      for (const key of Object.keys(experimentDefaults)) {
        if (key in parsed) config[key] = parsed[key];
      }
    }
  } catch {}
  return config;
}

function writeExperimentConfig(config) {
  try {
    localStorage.setItem(experimentStorageKey, JSON.stringify(config));
  } catch {}
}

function buildExperimentProfile(config) {
  if (!config || !config.enabled) return null;
  const active = [];
  const capEnabled = Boolean(config.overdrawCapOn);
  const overdrawCap = capEnabled
    ? Math.max(0, Math.min(0.5, Number(config.overdrawCap)))
    : Infinity;
  if (capEnabled && Number.isFinite(overdrawCap)) active.push(`overdraw<=${overdrawCap}`);
  const requestedMode = config.categoryMode === 'only' || config.categoryMode === 'skip'
    ? config.categoryMode
    : 'off';
  const categorySet = new Set(Array.isArray(config.categorySet) ? config.categorySet : []);
  const filtering = requestedMode !== 'off'
    && (requestedMode === 'skip' ? categorySet.size > 0 : true);
  if (filtering) {
    active.push(`kategori ${requestedMode}: ${[...categorySet].join(',') || '(kosong)'}`);
  }
  const bucket = Number(config.domainBucket) || 0;
  if (bucket > 0) active.push(`bucket ${bucket}px`);
  if (config.invalidateTargets) active.push('invalidate');
  const fragPrecision = config.fragPrecision === 'mediump' ? 'mediump' : 'highp';
  if (fragPrecision === 'mediump') active.push('mediump');
  if (config.profiler) active.push('profiler');
  if (!active.length) return null;
  return Object.freeze({
    profiler: Boolean(config.profiler),
    overdrawCap,
    categoryMode: filtering ? requestedMode : 'off',
    categorySet,
    invalidate: Boolean(config.invalidateTargets),
    bucket,
    fragPrecision,
    active
  });
}

function categoryAllowed(effect, profile) {
  if (profile.categoryMode === 'off') return true;
  const category = (effect && effect.category) || 'other';
  return profile.categoryMode === 'only'
    ? profile.categorySet.has(category)
    : !profile.categorySet.has(category);
}

export {
  effectCategories as EFFECT_CATEGORY_IDS,
  readExperimentConfig as loadExpConfig,
  writeExperimentConfig as saveExpConfig,
  buildExperimentProfile as compileExpProfile,
  categoryAllowed as shouldRunEffectCategory,
  bucketedBounds as snapBoundsToBucket,
  identity3 as IDENTITY_MAT3,
  vertexTextureUnitLimit as getMaxVertexTextureUnits,
  identity4 as IDENTITY_MAT4,
  composeAffine as multiplyAffine2D,
  unitScale as UNIT_SCALE_2D,
  textureBudgetBytes as estimateTextureBudgetBytes,
  transformedBounds as computeTransformedBounds,
  fillLayerScreenSpace as computeLayerScreenSpace,
  rgbaText as formatRgbaString,
  scaledRgbaText as mcColorToRgba,
  glBlendFactors as WEBGL_BLEND_FACTORS,
  canonicalBlendName as normalizeBlendMode,
  effectParameterTypes as EFFECT_PARAM_GLSL_TYPES,
  canvasBlendNames as CANVAS_BLEND_MODES,
  mediaTrimWindow as resolveMediaTrimRange,
  mediaTimeAt as evaluateMediaTimeSec,
  sceneSize as resolveSceneDimensions,
  mediaOrientation as normalizeMediaOrientation,
  mediaRotation as resolveEffectiveRotationDeg,
  mediaDrawSize as computeMediaDrawSize,
  mediaSourceCrop as computeMediaSourceCrop,
  awaitMediaMetadata as waitForMediaMetadata,
  seekTimeAllowed as isTimeSeekable,
  experimentStorageKey as EXP_CONFIG_STORAGE_KEY,
  experimentDefaults as DEFAULT_EXP_CONFIG,
  experimentFields as EXP_CONFIG_FIELDS,
  experimentPresets as EXP_CONFIG_PRESETS,
  firstColorAttachment as COLOR_ATTACHMENT_0,
  identityAffine as IDENTITY_AFFINE_2D,
  affineScratchA as SCRATCH_AFFINE_A,
  affineScratchB as SCRATCH_AFFINE_B,
  hsvShaderHelpers as GLSL_HSV_HELPERS,
  shaderBlendBodies as GLSL_BLEND_MODES,
  readFixedNumbers as parseFixedNumberList
};
