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

export {
  rgbaText,
  scaledRgbaText,
  canonicalBlendName,
  glBlendFactors,
  hsvShaderHelpers,
  shaderBlendBodies,
  effectParameterTypes,
  canvasBlendNames
};
