const EFFECT_CATEGORY_IDS = [
  'distort',
  'color',
  'procedural',
  'blur',
  '3d',
  'transform',
  'drawing',
  'matte',
  'opacity',
  'repeat',
  'text',
  'other'
];
const EXP_CONFIG_STORAGE_KEY = 'mc.exp.config';
const DEFAULT_EXP_CONFIG = Object.freeze({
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
const EXP_CONFIG_FIELDS = [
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
const EXP_CONFIG_PRESETS = {
  aman: {
    invalidateTargets: true,
    domainBucket: '64'
  },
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
  profil: {
    profiler: true
  }
};

function loadExpConfig() {
  const result = {
    ...DEFAULT_EXP_CONFIG,
    categorySet: []
  };
  try {
    if (typeof localStorage === 'undefined') return result;
    const raw = localStorage.getItem(EXP_CONFIG_STORAGE_KEY);
    if (!raw) return result;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const key of Object.keys(DEFAULT_EXP_CONFIG)) {
        if (key in parsed) {
          result[key] = parsed[key];
        }
      }
    }
  } catch {}
  return result;
}

function saveExpConfig(config) {
  try {
    localStorage.setItem(EXP_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {}
}

function compileExpProfile(config) {
  if (!config || !config.enabled) return null;
  const activeFlags = [];
  const capEnabled = Boolean(config.overdrawCapOn);
  const overdrawCap = capEnabled ? Math.max(0, Math.min(0.5, Number(config.overdrawCap))) : Infinity;
  if (capEnabled && Number.isFinite(overdrawCap)) {
    activeFlags.push('overdraw<=' + overdrawCap);
  }
  const categoryMode = config.categoryMode === 'only' || config.categoryMode === 'skip' ? config.categoryMode : 'off';
  const categorySet = new Set(Array.isArray(config.categorySet) ? config.categorySet : []);
  const categoryActive = categoryMode !== 'off' && (categoryMode === 'skip' ? categorySet.size > 0 : true);
  if (categoryActive) {
    activeFlags.push('kategori ' + categoryMode + ': ' + ([...categorySet].join(',') || '(kosong)'));
  }
  const bucket = Number(config.domainBucket) || 0;
  if (bucket > 0) {
    activeFlags.push('bucket ' + bucket + 'px');
  }
  if (config.invalidateTargets) {
    activeFlags.push('invalidate');
  }
  const fragPrecision = config.fragPrecision === 'mediump' ? 'mediump' : 'highp';
  if (fragPrecision === 'mediump') {
    activeFlags.push('mediump');
  }
  if (config.profiler) {
    activeFlags.push('profiler');
  }
  if (!activeFlags.length) return null;
  return Object.freeze({
    profiler: Boolean(config.profiler),
    overdrawCap,
    categoryMode: categoryActive ? categoryMode : 'off',
    categorySet,
    invalidate: Boolean(config.invalidateTargets),
    bucket,
    fragPrecision,
    active: activeFlags
  });
}

function shouldRunEffectCategory(effect, profile) {
  if (profile.categoryMode === 'off') return true;
  const category = (effect && effect.category) || 'other';
  return profile.categoryMode === 'only' ? profile.categorySet.has(category) : !profile.categorySet.has(category);
}

function snapBoundsToBucket(bounds, bucketSize, canvasWidth, canvasHeight, padX, padY) {
  if (!bucketSize || bounds.empty) return bounds;
  const maxRight = Math.ceil(canvasWidth + padX);
  const maxBottom = Math.ceil(canvasHeight + padY);
  const curRight = bounds.x + bounds.w;
  const curBottom = bounds.y + bounds.h;
  const snappedRight = Math.max(curRight, Math.min(bounds.x + Math.ceil(bounds.w / bucketSize) * bucketSize, maxRight));
  const snappedBottom = Math.max(curBottom, Math.min(bounds.y + Math.ceil(bounds.h / bucketSize) * bucketSize, maxBottom));
  bounds.w = snappedRight - bounds.x;
  bounds.h = snappedBottom - bounds.y;
  bounds.origin[0] = bounds.x / canvasWidth;
  bounds.origin[1] = (canvasHeight - snappedBottom) / canvasHeight;
  bounds.size[0] = bounds.w / canvasWidth;
  bounds.size[1] = bounds.h / canvasHeight;
  return bounds;
}

const IDENTITY_MAT3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
const IDENTITY_MAT4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const UNIT_SCALE_2D = [1, 1];
const COLOR_ATTACHMENT_0 = [36064];
const IDENTITY_AFFINE_2D = new Float64Array([1, 0, 0, 1, 0, 0]);
const SCRATCH_AFFINE_A = new Float64Array(6);
const SCRATCH_AFFINE_B = new Float64Array(6);

function getMaxVertexTextureUnits() {
  return 2;
}

function multiplyAffine2D(outMatrix, leftMatrix, rightMatrix) {
  const m0 = leftMatrix[0] * rightMatrix[0] + leftMatrix[2] * rightMatrix[1];
  const m1 = leftMatrix[1] * rightMatrix[0] + leftMatrix[3] * rightMatrix[1];
  const m2 = leftMatrix[0] * rightMatrix[2] + leftMatrix[2] * rightMatrix[3];
  const m3 = leftMatrix[1] * rightMatrix[2] + leftMatrix[3] * rightMatrix[3];
  const m4 = leftMatrix[0] * rightMatrix[4] + leftMatrix[2] * rightMatrix[5] + leftMatrix[4];
  const m5 = leftMatrix[1] * rightMatrix[4] + leftMatrix[3] * rightMatrix[5] + leftMatrix[5];
  outMatrix[0] = m0;
  outMatrix[1] = m1;
  outMatrix[2] = m2;
  outMatrix[3] = m3;
  outMatrix[4] = m4;
  outMatrix[5] = m5;
}

function estimateTextureBudgetBytes() {
  let megabytes = 192;
  try {
    const devMem = Number(globalThis.navigator && globalThis.navigator.deviceMemory);
    if (Number.isFinite(devMem) && devMem > 0) {
      megabytes = devMem <= 2 ? 128 : devMem <= 4 ? 192 : 256;
    }
  } catch {}
  return megabytes * 1048576;
}

function computeTransformedBounds(matrix, width, height, canvasWidth, canvasHeight, overdrawRatio = 0, padX = 0, padY = 0) {
  const ratio = Math.max(0, Number.isFinite(overdrawRatio) ? overdrawRatio : 0);
  const halfW = (width * (1 + ratio * 2)) / 2;
  const halfH = (height * (1 + ratio * 2)) / 2;
  const m0 = matrix[0];
  const m1 = matrix[1];
  const m2 = matrix[2];
  const m3 = matrix[3];
  const tx = matrix[4];
  const ty = matrix[5];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (let corner = 0; corner < 4; corner++) {
    const localX = corner & 1 ? halfW : -halfW;
    const localY = corner & 2 ? halfH : -halfH;
    const px = m0 * localX + m2 * localY + tx;
    const py = m1 * localX + m3 * localY + ty;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }

  minX = Math.max(Math.floor(minX), Math.floor(-padX));
  minY = Math.max(Math.floor(minY), Math.floor(-padY));
  maxX = Math.min(Math.ceil(maxX), Math.ceil(canvasWidth + padX));
  maxY = Math.min(Math.ceil(maxY), Math.ceil(canvasHeight + padY));

  const empty = !(maxX > minX && maxY > minY);
  if (empty) {
    maxX = minX + 1;
    maxY = minY + 1;
  }

  return {
    x: minX,
    y: minY,
    w: maxX - minX,
    h: maxY - minY,
    empty,
    origin: [minX / canvasWidth, (canvasHeight - maxY) / canvasHeight],
    size: [(maxX - minX) / canvasWidth, (maxY - minY) / canvasHeight]
  };
}

function computeLayerScreenSpace(target, matrix, width, height, canvasWidth, canvasHeight) {
  const m0 = matrix[0];
  const m1 = matrix[1];
  const m2 = matrix[2];
  const m3 = matrix[3];
  const tx = matrix[4];
  const ty = matrix[5];

  const s00 = (m0 * width) / canvasWidth;
  const s01 = (-m2 * height) / canvasWidth;
  const s03 = ((-m0 * width) / 2 + (m2 * height) / 2 + tx) / canvasWidth;
  const s10 = (-m1 * width) / canvasHeight;
  const s11 = (m3 * height) / canvasHeight;
  const s13 = 1 - ((-m1 * width) / 2 + (m3 * height) / 2 + ty) / canvasHeight;

  const toScreen = target.toScreen;
  toScreen[0] = s00;
  toScreen[1] = s01;
  toScreen[2] = 0;
  toScreen[3] = s03;
  toScreen[4] = s10;
  toScreen[5] = s11;
  toScreen[6] = 0;
  toScreen[7] = s13;
  toScreen[8] = 0;
  toScreen[9] = 0;
  toScreen[10] = 1;
  toScreen[11] = 0;
  toScreen[12] = 0;
  toScreen[13] = 0;
  toScreen[14] = 0;
  toScreen[15] = 1;

  let det = s00 * s11 - s01 * s10;
  if (Math.abs(det) < 1e-12) {
    det = det < 0 ? -1e-12 : 1e-12;
  }
  const inv00 = s11 / det;
  const inv10 = -s10 / det;
  const inv01 = -s01 / det;
  const inv11 = s00 / det;

  const toLayer = target.toLayer;
  toLayer[0] = inv00;
  toLayer[1] = inv01;
  toLayer[2] = 0;
  toLayer[3] = -(inv00 * s03 + inv01 * s13);
  toLayer[4] = inv10;
  toLayer[5] = inv11;
  toLayer[6] = 0;
  toLayer[7] = -(inv10 * s03 + inv11 * s13);
  toLayer[8] = 0;
  toLayer[9] = 0;
  toLayer[10] = 1;
  toLayer[11] = 0;
  toLayer[12] = 0;
  toLayer[13] = 0;
  toLayer[14] = 0;
  toLayer[15] = 1;

  target.sizePx[0] = width * Math.hypot(m0, m1);
  target.sizePx[1] = height * Math.hypot(m2, m3);
  target.sizeNorm[0] = Math.hypot(s00, s10);
  target.sizeNorm[1] = Math.hypot(s01, s11);
  target.centerPx[0] = tx;
  target.centerPx[1] = ty;
  target.centerNorm[0] = tx / canvasWidth;
  target.centerNorm[1] = 1 - ty / canvasHeight;
  target.valid = true;
}

function formatRgbaString(color) {
  if (typeof color === 'string') return color;
  if (!color) return 'rgba(0,0,0,1)';
  const r = Math.round(Math.max(0, Math.min(1, color[0] || 0)) * 255);
  const g = Math.round(Math.max(0, Math.min(1, color[1] || 0)) * 255);
  const b = Math.round(Math.max(0, Math.min(1, color[2] || 0)) * 255);
  const alpha = color[3] === undefined ? 1 : Math.max(0, Math.min(1, color[3]));
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
}

function mcColorToRgba(color, alphaMultiplier = 1) {
  if (!color) return `rgba(0,0,0,${alphaMultiplier})`;
  if (Array.isArray(color)) {
    const r = Math.round(Math.max(0, Math.min(1, color[0] || 0)) * 255);
    const g = Math.round(Math.max(0, Math.min(1, color[1] || 0)) * 255);
    const b = Math.round(Math.max(0, Math.min(1, color[2] || 0)) * 255);
    const a = (color[3] !== undefined ? color[3] : 1) * alphaMultiplier;
    return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }
  if (typeof color === 'string') {
    let hex = color.trim().replace(/^#/, '');
    if (hex.length === 3) {
      hex = hex.split('').map(ch => ch + ch).join('') + 'ff';
    } else if (hex.length === 6) {
      hex += 'ff';
    }
    if (hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16) || 0;
      const g = parseInt(hex.slice(2, 4), 16) || 0;
      const b = parseInt(hex.slice(4, 6), 16) || 0;
      const a = ((parseInt(hex.slice(6, 8), 16) || 255) / 255) * alphaMultiplier;
      return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
    }
    if (color.startsWith('rgb')) return color;
  }
  return `rgba(0,0,0,${alphaMultiplier})`;
}

const WEBGL_BLEND_FACTORS = {
  normal: [1, 771],
  add: [1, 1],
  plus: [1, 1],
  'linear-dodge': [1, 1],
  screen: [1, 769],
  multiply: [774, 771],
  mask: [0, 770],
  'clipping-mask': [0, 770],
  'mask-fill': [1, 771],
  'mask-exclude': [0, 771],
  exclude: [0, 771],
  'dst-in': [0, 770],
  'dst-out': [0, 771]
};

const GLSL_HSV_HELPERS = [
  'vec3 blendRgb2hsv(vec3 c) {',
  '    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);',
  '    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));',
  '    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));',
  '    float d = q.x - min(q.w, q.y);',
  '    float e = 1.0e-10;',
  '    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);',
  '}',
  'vec3 blendHsv2rgb(vec3 c) {',
  '    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);',
  '    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);',
  '    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);',
  '}'
].join('\n');

const GLSL_BLEND_MODES = {
  'soft-overlay': 'vec3 t = step(0.5, bot); vec3 result = t * (1. - (1.-bot) * (1.-(top-0.5))) + (1.-t) * (bot * (top+0.5));',
  'soft-light': 'vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (1.-(top-0.5))) + (1.-t) * (bot * (top+0.5));',
  overlay: 'vec3 t = step(0.5, bot); vec3 result = t * (1. - (1.-2.*(bot-0.5)) * (1.-top)) + (1.-t) * ((2.*bot) * top);',
  'hard-light': 'vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (1.-2.*(top-0.5))) + (1.-t) * (bot * (2.*top));',
  'linear-light': 'vec3 t = step(0.5, top); vec3 result = t * (bot + 2.*(top-0.5)) + (1.-t) * (bot + 2.*top - 1.);',
  'vivid-light': 'vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (2.*(top-0.5))) + (1.-t) * (bot * (1.-2.*top));',
  'pin-light': 'vec3 t = step(0.5, top); vec3 result = t * max(bot, 2.*(top-0.5)) + (1.-t) * min(bot, 2.*top);',
  darken: 'vec3 result = min(top, bot);',
  lighten: 'vec3 result = max(top, bot);',
  diff: 'vec3 result = abs(bot - top);',
  difference: 'vec3 result = abs(bot - top);',
  exclusion: 'vec3 result = 0.5 - 2.*(bot-0.5)*(top-0.5);',
  'color-dodge': 'vec3 result = bot / max(1. - top, 1e-4);',
  'color-burn': 'vec3 result = 1. - (1.-bot) / max(top, 1e-4);',
  'linear-burn': 'vec3 result = top + bot - 1.;',
  subtract: 'vec3 result = bot - top;',
  divide: 'vec3 result = bot / max(top, 1e-4);',
  'lighter-color': 'vec3 lw = vec3(0.2126, 0.7152, 0.0722); vec3 result = length(lw * top) > length(lw * bot) ? top : bot;',
  'darker-color': 'vec3 lw = vec3(0.2126, 0.7152, 0.0722); vec3 result = length(lw * top) > length(lw * bot) ? bot : top;',
  hue: {
    header: GLSL_HSV_HELPERS,
    body: 'vec3 result = blendHsv2rgb(vec3(blendRgb2hsv(top).r, blendRgb2hsv(bot).gb));'
  },
  saturation: {
    header: GLSL_HSV_HELPERS,
    body: 'vec3 botHsv = blendRgb2hsv(bot); vec3 result = blendHsv2rgb(vec3(botHsv.r, blendRgb2hsv(top).g, botHsv.b));'
  },
  color: 'mat3 rgb2yuv = mat3(0.299, 0.587, 0.114, -0.14713, -0.28886, 0.436, 0.615, -0.51499, -0.10001); mat3 yuv2rgb = mat3(1.0, 0.0, 1.13983, 1.0, -0.39465, -0.58060, 1.0, 2.03211, 0.0); vec3 result = vec3((bot * rgb2yuv).r, (top * rgb2yuv).gb) * yuv2rgb;',
  luminance: 'mat3 rgb2yuv = mat3(0.299, 0.587, 0.114, -0.14713, -0.28886, 0.436, 0.615, -0.51499, -0.10001); mat3 yuv2rgb = mat3(1.0, 0.0, 1.13983, 1.0, -0.39465, -0.58060, 1.0, 2.03211, 0.0); vec3 result = vec3((top * rgb2yuv).r, (bot * rgb2yuv).gb) * yuv2rgb;'
};

function normalizeBlendMode(mode) {
  if (typeof mode !== 'string' || !mode) return 'normal';
  return mode
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
}

const EFFECT_PARAM_GLSL_TYPES = {
  spinner: 'float',
  slider: 'float',
  float: 'float',
  switch: 'bool',
  selector: 'int',
  point: 'vec2',
  xyz: 'vec3',
  'hue-disc': 'vec3',
  color: 'vec4',
  orient: 'mat4'
};

const CANVAS_BLEND_MODES = {
  normal: 'source-over',
  mask: 'destination-in',
  'clipping-mask': 'destination-in',
  'mask-fill': 'source-over',
  'mask-exclude': 'destination-out',
  exclude: 'destination-out',
  multiply: 'multiply',
  screen: 'screen',
  add: 'lighter',
  plus: 'lighter',
  'linear-dodge': 'lighter',
  overlay: 'overlay',
  'soft-overlay': 'overlay',
  'soft-light': 'soft-light',
  'hard-light': 'hard-light',
  'linear-light': 'hard-light',
  'vivid-light': 'hard-light',
  'pin-light': 'hard-light',
  darken: 'darken',
  lighten: 'lighten',
  'lighter-color': 'lighten',
  'darker-color': 'darken',
  'color-dodge': 'color-dodge',
  'color-burn': 'color-burn',
  'linear-burn': 'multiply',
  diff: 'difference',
  difference: 'difference',
  exclusion: 'exclusion',
  subtract: 'difference',
  divide: 'screen',
  hue: 'hue',
  saturation: 'saturation',
  color: 'color',
  luminance: 'luminosity'
};

function resolveMediaTrimRange(layer, durationSec) {
  const startMs = Math.max(0, Number(layer.inTime) || 0);
  const rawOutMs = Number(layer.outTime) || 0;
  const hasExplicitOut = rawOutMs > startMs;
  const hasDuration = Number.isFinite(durationSec) && durationSec > 0;
  const endMs = hasExplicitOut ? rawOutMs : hasDuration ? durationSec * 1000 : Infinity;
  return {
    startMs,
    endMs,
    spanMs: Math.max(1, layer.endTime - layer.startTime)
  };
}

function evaluateMediaTimeSec(layer, localTimeMs, durationSec) {
  if (!(Number.isFinite(durationSec) && durationSec > 0)) return null;
  const { startMs, endMs, spanMs } = resolveMediaTrimRange(layer, durationSec);
  const trimDurationMs = endMs - startMs;
  if (!(trimDurationMs > 1)) return startMs / 1000;
  if (layer && layer.freezeTime != null) {
    return Math.max(0, Math.min(durationSec - 0.001, (startMs + layer.freezeTime * trimDurationMs) / 1000));
  }
  const speed =
    layer && typeof layer.speed === 'number' && layer.speed > 0
      ? layer.speed
      : layer && typeof layer.timeScale === 'number' && layer.timeScale > 0
        ? layer.timeScale
        : 1;
  let progress = spanMs > 0 ? Math.max(0, Math.min(1, localTimeMs / spanMs)) : 0;
  if (layer && layer.speedCurve && typeof layer.speedCurve.evaluate === 'function') {
    progress = layer.speedCurve.evaluate(progress);
  }
  if (layer && layer.reversed) {
    progress = 1 - progress;
  }
  const useNormalizedProgress = Boolean(layer && (layer.speedCurve || layer.reversed || layer.timeStretchMode === 'keep'));
  let mediaOffsetMs = useNormalizedProgress ? progress * trimDurationMs : localTimeMs * speed;
  if (mediaOffsetMs >= trimDurationMs) {
    mediaOffsetMs = spanMs > trimDurationMs + 1 ? mediaOffsetMs % trimDurationMs : trimDurationMs;
  }
  const sec = (startMs + mediaOffsetMs) / 1000;
  return Math.max(0, Math.min(durationSec - 0.001, sec));
}

function resolveSceneDimensions(scene) {
  const positiveOrZero = val => (Number(val) > 0 ? Number(val) : 0);
  const w = positiveOrZero(scene && scene.width) || positiveOrZero(scene && scene.exportWidth) || 1080;
  const h = positiveOrZero(scene && scene.height) || positiveOrZero(scene && scene.exportHeight) || 1920;
  return { w, h };
}

function normalizeMediaOrientation(layer) {
  const deg = (((Number(layer && layer.mediaOrientation) || 0) % 360) + 360) % 360;
  return deg === 90 || deg === 180 || deg === 270 ? deg : 0;
}

function resolveEffectiveRotationDeg(layer, videoWidth, videoHeight) {
  const orientation = normalizeMediaOrientation(layer);
  if (!orientation) return 0;
  const nativeW = Number(layer && layer.mediaNativeWidth) || 0;
  const nativeH = Number(layer && layer.mediaNativeHeight) || 0;
  const alreadyRotated =
    (orientation === 90 || orientation === 270) &&
    nativeW > 0 &&
    nativeH > 0 &&
    nativeW !== nativeH &&
    videoWidth === nativeW &&
    videoHeight === nativeH;
  return alreadyRotated ? 0 : (360 - orientation) % 360;
}

function computeMediaDrawSize(rotationDeg, srcWidth, srcHeight, boxWidth, boxHeight, fitMode) {
  const swapped = rotationDeg === 90 || rotationDeg === 270;
  const orientedW = swapped ? srcHeight : srcWidth;
  const orientedH = swapped ? srcWidth : srcHeight;
  let drawW = boxWidth;
  let drawH = boxHeight;
  if (fitMode !== 'stretch') {
    const scale =
      fitMode === 'fit'
        ? Math.min(boxWidth / orientedW, boxHeight / orientedH)
        : Math.max(boxWidth / orientedW, boxHeight / orientedH);
    if (scale > 0) {
      drawW = orientedW * scale;
      drawH = orientedH * scale;
    }
  }
  return {
    dw: swapped ? drawH : drawW,
    dh: swapped ? drawW : drawH
  };
}

function computeMediaSourceCrop(fitMode, srcWidth, srcHeight, boxWidth, boxHeight) {
  if (fitMode === 'stretch' || !(srcWidth > 0) || !(srcHeight > 0)) {
    return { sx: 0, sy: 0, sw: srcWidth, sh: srcHeight };
  }
  const scale =
    fitMode === 'fit'
      ? Math.min(boxWidth / srcWidth, boxHeight / srcHeight)
      : Math.max(boxWidth / srcWidth, boxHeight / srcHeight);
  if (!(scale > 0)) {
    return { sx: 0, sy: 0, sw: srcWidth, sh: srcHeight };
  }
  const sw = Math.min(srcWidth, boxWidth / scale);
  const sh = Math.min(srcHeight, boxHeight / scale);
  return {
    sx: (srcWidth - sw) / 2,
    sy: (srcHeight - sh) / 2,
    sw,
    sh
  };
}

function waitForMediaMetadata(mediaEl, timeoutMs = 1500) {
  if (!mediaEl || mediaEl.readyState >= 2) {
    return Promise.resolve();
  }
  return new Promise(resolve => {
    let timerId = null;
    function finish() {
      clearTimeout(timerId);
      mediaEl.removeEventListener('loadedmetadata', finish);
      mediaEl.removeEventListener('loadeddata', finish);
      mediaEl.removeEventListener('canplay', finish);
      mediaEl.removeEventListener('error', finish);
      resolve();
    }
    timerId = setTimeout(finish, timeoutMs);
    mediaEl.addEventListener('loadedmetadata', finish, { once: true });
    mediaEl.addEventListener('loadeddata', finish, { once: true });
    mediaEl.addEventListener('canplay', finish, { once: true });
    mediaEl.addEventListener('error', finish, { once: true });
  });
}

function isTimeSeekable(mediaEl, timeSec) {
  const ranges = mediaEl.seekable;
  if (!ranges || !ranges.length) return true;
  for (let idx = 0; idx < ranges.length; idx++) {
    if (timeSec >= ranges.start(idx) - 0.05 && timeSec <= ranges.end(idx) + 0.05) {
      return true;
    }
  }
  return false;
}

function parseFixedNumberList(raw, count) {
  const parts = String(raw).split(',').map(item => parseFloat(item.trim()));
  const result = [];
  for (let idx = 0; idx < count; idx++) {
    result.push(Number.isFinite(parts[idx]) ? parts[idx] : 0);
  }
  return result;
}

export {
  EFFECT_CATEGORY_IDS,
  loadExpConfig,
  saveExpConfig,
  compileExpProfile,
  shouldRunEffectCategory,
  snapBoundsToBucket,
  IDENTITY_MAT3,
  getMaxVertexTextureUnits,
  IDENTITY_MAT4,
  multiplyAffine2D,
  UNIT_SCALE_2D,
  estimateTextureBudgetBytes,
  computeTransformedBounds,
  computeLayerScreenSpace,
  formatRgbaString,
  mcColorToRgba,
  WEBGL_BLEND_FACTORS,
  normalizeBlendMode,
  EFFECT_PARAM_GLSL_TYPES,
  CANVAS_BLEND_MODES,
  resolveMediaTrimRange,
  evaluateMediaTimeSec,
  resolveSceneDimensions,
  normalizeMediaOrientation,
  resolveEffectiveRotationDeg,
  computeMediaDrawSize,
  computeMediaSourceCrop,
  waitForMediaMetadata,
  isTimeSeekable,
  EXP_CONFIG_STORAGE_KEY,
  DEFAULT_EXP_CONFIG,
  EXP_CONFIG_FIELDS,
  EXP_CONFIG_PRESETS,
  COLOR_ATTACHMENT_0,
  IDENTITY_AFFINE_2D,
  SCRATCH_AFFINE_A,
  SCRATCH_AFFINE_B,
  GLSL_HSV_HELPERS,
  GLSL_BLEND_MODES,
  parseFixedNumberList
};
