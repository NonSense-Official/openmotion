function parseHexColor(a) {
  if (!a) return [0, 0, 0, 1];
  let replace = String(a).trim().replace(/^#/, '');
  if (replace.length === 3 && (replace = replace.split('').map(a2 => a2 + a2).join('')), replace.length === 6 && (replace = 'ff' + replace), replace.length !== 8) return [0, 0, 0, 1];
  let items3 = [0, 2, 4, 6].map(a2 => parseInt(replace.substr(a2, 2), 16) / 255);
  return [items3[1], items3[2], items3[3], items3[0]];
}

function omColorToRgba(color, alpha = 1) {
  if (!color) return `rgba(0,0,0,${alpha})`;
  if (Array.isArray(color)) {
    let r = Math.round(Math.max(0, Math.min(1, color[0] || 0)) * 255);
    let g = Math.round(Math.max(0, Math.min(1, color[1] || 0)) * 255);
    let b = Math.round(Math.max(0, Math.min(1, color[2] || 0)) * 255);
    let a = (color[3] !== undefined ? color[3] : 1) * alpha;
    return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }
  if (typeof color === "string") {
    let hex = color.trim().replace(/^#/, "");
    if (hex.length === 3) hex = hex.split("").map(c => c + c).join("") + "ff";
    else if (hex.length === 6) hex += "ff";
    if (hex.length === 8) {
      let r = parseInt(hex.slice(0, 2), 16) || 0;
      let g = parseInt(hex.slice(2, 4), 16) || 0;
      let b = parseInt(hex.slice(4, 6), 16) || 0;
      let a = ((parseInt(hex.slice(6, 8), 16) || 255) / 255) * alpha;
      return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
    }
    if (color.startsWith("rgb")) return color;
  }
  return `rgba(0,0,0,${alpha})`;
}
var zs = {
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
  },
  Ws = ["vec3 blendRgb2hsv(vec3 c) {", "    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);", "    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));", "    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));", "    float d = q.x - min(q.w, q.y);", "    float e = 1.0e-10;", "    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);", '}', "vec3 blendHsv2rgb(vec3 c) {", "    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);", "    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);", "    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);", '}'].join('\x0a'),
  Vs = {
    'soft-overlay': "vec3 t = step(0.5, bot); vec3 result = t * (1. - (1.-bot) * (1.-(top-0.5))) + (1.-t) * (bot * (top+0.5));",
    'soft-light': "vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (1.-(top-0.5))) + (1.-t) * (bot * (top+0.5));",
    overlay: "vec3 t = step(0.5, bot); vec3 result = t * (1. - (1.-2.*(bot-0.5)) * (1.-top)) + (1.-t) * ((2.*bot) * top);",
    'hard-light': "vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (1.-2.*(top-0.5))) + (1.-t) * (bot * (2.*top));",
    'linear-light': "vec3 t = step(0.5, top); vec3 result = t * (bot + 2.*(top-0.5)) + (1.-t) * (bot + 2.*top - 1.);",
    'vivid-light': "vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (2.*(top-0.5))) + (1.-t) * (bot * (1.-2.*top));",
    'pin-light': "vec3 t = step(0.5, top); vec3 result = t * max(bot, 2.*(top-0.5)) + (1.-t) * min(bot, 2.*top);",
    darken: "vec3 result = min(top, bot);",
    lighten: "vec3 result = max(top, bot);",
    diff: "vec3 result = abs(bot - top);",
    difference: "vec3 result = abs(bot - top);",
    exclusion: "vec3 result = 0.5 - 2.*(bot-0.5)*(top-0.5);",
    'color-dodge': "vec3 result = bot / max(1. - top, 1e-4);",
    'color-burn': "vec3 result = 1. - (1.-bot) / max(top, 1e-4);",
    'linear-burn': "vec3 result = top + bot - 1.;",
    subtract: "vec3 result = bot - top;",
    divide: "vec3 result = bot / max(top, 1e-4);",
    'lighter-color': "vec3 lw = vec3(0.2126, 0.7152, 0.0722); vec3 result = length(lw * top) > length(lw * bot) ? top : bot;",
    'darker-color': "vec3 lw = vec3(0.2126, 0.7152, 0.0722); vec3 result = length(lw * top) > length(lw * bot) ? bot : top;",
    hue: {
      header: Ws,
      body: "vec3 result = blendHsv2rgb(vec3(blendRgb2hsv(top).r, blendRgb2hsv(bot).gb));"
    },
    saturation: {
      header: Ws,
      body: "vec3 botHsv = blendRgb2hsv(bot); vec3 result = blendHsv2rgb(vec3(botHsv.r, blendRgb2hsv(top).g, botHsv.b));"
    },
    color: "mat3 rgb2yuv = mat3(0.299, 0.587, 0.114, -0.14713, -0.28886, 0.436, 0.615, -0.51499, -0.10001); mat3 yuv2rgb = mat3(1.0, 0.0, 1.13983, 1.0, -0.39465, -0.58060, 1.0, 2.03211, 0.0); vec3 result = vec3((bot * rgb2yuv).r, (top * rgb2yuv).gb) * yuv2rgb;",
    luminance: "mat3 rgb2yuv = mat3(0.299, 0.587, 0.114, -0.14713, -0.28886, 0.436, 0.615, -0.51499, -0.10001); mat3 yuv2rgb = mat3(1.0, 0.0, 1.13983, 1.0, -0.39465, -0.58060, 1.0, 2.03211, 0.0); vec3 result = vec3((top * rgb2yuv).r, (bot * rgb2yuv).gb) * yuv2rgb;"
  };

export { parseHexColor, omColorToRgba };
