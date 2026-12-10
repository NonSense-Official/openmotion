var IDENTITY_MAT4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function parseNumberList(a, b) {
  let items = String(a).split(',').map(secondaryCanvasCtx => parseFloat(secondaryCanvasCtx.trim())),
    primaryEndMs = [];
  for (let n = 0; n < b; n++) primaryEndMs.push(Number.isFinite(items[n]) ? items[n] : 0);
  return primaryEndMs;
}
function parseEffectXml(a, b = '') {
  let parseFromString = new DOMParser().parseFromString(a, "text/xml"),
    querySelector = parseFromString.querySelector("parsererror");
  if (querySelector) throw new Error("XML parsing error in " + b + ':\x20' + querySelector.textContent);
  let querySelector2 = parseFromString.querySelector("effect");
  if (!querySelector2) throw new Error("No <effect> root tag found in " + b);
  let obj = {
      id: querySelector2.getAttribute('id') || '',
      name: querySelector2.getAttribute("name") || '',
      category: querySelector2.getAttribute("category") || '',
      overdraw: querySelector2.getAttribute("overdraw") === "true",
      maxOverdraw: querySelector2.getAttribute("max-overdraw") !== null ? parseFloat(querySelector2.getAttribute("max-overdraw")) : 0,
      filename: b,
      params: [],
      passes: [],
      shader: null,
      vertexShader: null,
      script: null
    },
    querySelector3 = parseFromString.querySelector("params");
  if (querySelector3) for (let val of querySelector3.children) {
    let toLowerCase = val.tagName.toLowerCase();
    if (toLowerCase === "section" || toLowerCase === "tip") continue;
    let attr = val.getAttribute('id');
    if (!attr) continue;
    let secondarySpanMs = val.getAttribute("default") ?? val.getAttribute("value"),
      secondaryParentRef = {
        type: toLowerCase,
        id: attr,
        label: val.getAttribute("label") || val.getAttribute('id'),
        srcType: val.getAttribute("srcType") || null,
        defaultValue: resolveDefaultValue(secondarySpanMs, toLowerCase),
        min: val.getAttribute("min") !== null ? parseFloat(val.getAttribute("min")) : null,
        max: val.getAttribute("max") !== null ? parseFloat(val.getAttribute("max")) : null,
        step: val.getAttribute("step") !== null ? parseFloat(val.getAttribute("step")) : 0.01,
        valueType: val.getAttribute("type") || null,
        choices: []
      };
    for (let secondaryNotifyFn of val.querySelectorAll("choice")) secondaryParentRef.choices.push({
      label: secondaryNotifyFn.getAttribute("label") || secondaryNotifyFn.getAttribute("value"),
      value: secondaryNotifyFn.getAttribute("value")
    });
    obj.params.push(secondaryParentRef);
  }
  let querySelector4 = parseFromString.querySelector("passes");
  if (querySelector4) {
    for (let val of querySelector4.querySelectorAll("pass")) obj.passes.push({
      target: val.getAttribute("target") || null
    });
  }
  let from = Array.from(parseFromString.querySelectorAll("shader[type=\"fragment\"]"));
  from.length && (obj.shaders = from.map(secondaryCanvasCtx => ({
    type: "fragment",
    group: secondaryCanvasCtx.getAttribute("group") || '0',
    precision: secondaryCanvasCtx.getAttribute("precision") || "mediump",
    code: secondaryCanvasCtx.textContent.trim()
  })), obj.shader = obj.shaders[0]);
  let from2 = Array.from(parseFromString.querySelectorAll("script"));
  if (from2.length) {
    let val = null,
      pendingButtonEl = 'js',
      primaryEndMs = [];
    for (let secondarySpanMs of from2) {
      pendingButtonEl = secondarySpanMs.getAttribute("lang") || pendingButtonEl;
      let attr = secondarySpanMs.getAttribute("external");
      if (attr) {
        val = val || attr;
        continue;
      }
      let trim = secondarySpanMs.textContent.trim();
      trim && primaryEndMs.push(trim);
    }
    obj.script = {
      lang: pendingButtonEl,
      external: val,
      code: primaryEndMs.length ? primaryEndMs.join('\x0a\x0a') : null
    };
  }
  let querySelector5 = parseFromString.querySelector("shader[type=\"vertex\"]");
  if (querySelector5) {
    obj.vertexShader = {
      type: "vertex",
      precision: querySelector5.getAttribute("precision") || (obj.shader && obj.shader.precision) || "mediump",
      code: querySelector5.textContent.trim()
    };
  }
  obj.isNative = !obj.shader && !obj.script;
  return obj;
}
function resolveDefaultValue(a, b) {
  if (a == null) return b === "switch" ? false : b === "selector" ? 0 : b === "point" ? [0, 0] : b === "xyz" ? [0, 0, 0] : b === "hue-disc" ? [0, 1, 0] : b === "color" ? [1, 1, 1, 1] : b === "orient" ? IDENTITY_MAT4.slice() : 0;
  if (b === "switch") return String(a).toLowerCase() === "true";
  if (b === "selector") {
    let res = parseInt(a, 10);
    return Number.isFinite(res) ? res : 0;
  }
  if (b === "point") return parseNumberList(a, 2);
  if (b === "xyz" || b === "hue-disc") return parseNumberList(a, 3);
  if (b === "orient") return IDENTITY_MAT4.slice();
  if (b === "color") {
    let replace = String(a).replace('#', '');
    if (replace.length === 8) {
      let val = parseInt(replace.substring(0, 2), 16) / 255,
        secondarySpanMs = parseInt(replace.substring(2, 4), 16) / 255,
        secondaryNotifyFn = parseInt(replace.substring(4, 6), 16) / 255,
        secondaryCancelFn = parseInt(replace.substring(6, 8), 16) / 255;
      return [secondarySpanMs, secondaryNotifyFn, secondaryCancelFn, val];
    } else {
      if (replace.length === 6) {
        let val = parseInt(replace.substring(0, 2), 16) / 255,
          secondarySpanMs = parseInt(replace.substring(2, 4), 16) / 255,
          secondaryNotifyFn = parseInt(replace.substring(4, 6), 16) / 255;
        return [val, secondarySpanMs, secondaryNotifyFn, 1];
      }
    }
    return [1, 1, 1, 1];
  }
  return parseFloat(a);
}
var arr = [65, 77, 70, 88],
  textEncoder = typeof TextEncoder < 'u' ? new TextEncoder() : null,
  textDecoder = typeof TextDecoder < 'u' ? new TextDecoder() : null,
  CHACHA_CONSTANTS = new Uint32Array([1634760805, 857760878, 2036477234, 1797285236]),
  CHACHA_ROUND_KEYS = new Uint32Array([2654435769, 2246822507, 3266489909, 668265263, 374761393, 3550635116, 4251993797, 3042594569]),
  chachaState = new Uint32Array(16),
  chachaBlockWords = new Uint32Array(16),
  chachaKeystream = new Uint8Array(64);
function rotl32(a, b) {
  return (a << b | a >>> 32 - b) >>> 0;
}
function chachaQuarterRound(a, b, c, d, primaryResolveFn) {
  a[b] = a[b] + a[c] >>> 0, a[primaryResolveFn] = rotl32(a[primaryResolveFn] ^ a[b], 16), a[d] = a[d] + a[primaryResolveFn] >>> 0, a[c] = rotl32(a[c] ^ a[d], 12), a[b] = a[b] + a[c] >>> 0, a[primaryResolveFn] = rotl32(a[primaryResolveFn] ^ a[b], 8), a[d] = a[d] + a[primaryResolveFn] >>> 0, a[c] = rotl32(a[c] ^ a[d], 7);
}
function chachaBlock(a, b) {
  for (let n = 0; n < 16; n++) b[n] = a[n];
  for (let n = 0; n < 10; n++) chachaQuarterRound(b, 0, 4, 8, 12), chachaQuarterRound(b, 1, 5, 9, 13), chachaQuarterRound(b, 2, 6, 10, 14), chachaQuarterRound(b, 3, 7, 11, 15), chachaQuarterRound(b, 0, 5, 10, 15), chachaQuarterRound(b, 1, 6, 11, 12), chachaQuarterRound(b, 2, 7, 8, 13), chachaQuarterRound(b, 3, 4, 9, 14);
  for (let n = 0; n < 16; n++) b[n] = b[n] + a[n] >>> 0;
}
function chachaXor(a, b) {
  let uint8Array2 = new Uint8Array(a.length);
  chachaState[0] = CHACHA_CONSTANTS[0], chachaState[1] = CHACHA_CONSTANTS[1], chachaState[2] = CHACHA_CONSTANTS[2], chachaState[3] = CHACHA_CONSTANTS[3];
  for (let n = 0; n < 8; n++) chachaState[4 + n] = CHACHA_ROUND_KEYS[n];
  chachaState[12] = 0, chachaState[13] = b >>> 0, chachaState[14] = 0, chachaState[15] = 0;
  for (let n = 0; n < a.length; n += 64) {
    chachaBlock(chachaState, chachaBlockWords);
    for (let n2 = 0; n2 < 16; n2++) {
      let val = chachaBlockWords[n2];
      chachaKeystream[n2 * 4] = val & 255, chachaKeystream[n2 * 4 + 1] = val >>> 8 & 255, chachaKeystream[n2 * 4 + 2] = val >>> 16 & 255, chachaKeystream[n2 * 4 + 3] = val >>> 24 & 255;
    }
    let min = Math.min(64, a.length - n);
    for (let n2 = 0; n2 < min; n2++) uint8Array2[n + n2] = a[n + n2] ^ chachaKeystream[n2];
    chachaState[12] = chachaState[12] + 1 >>> 0;
  }
  return uint8Array2;
}
function fail(a) {
  throw new Error("efek: " + a);
}
function parseAmfxBinary(a) {
  textDecoder || fail("TextDecoder tidak tersedia");
  let val = a instanceof Uint8Array ? a : new Uint8Array(a);
  val.length < 8 && fail("data efek terlalu pendek"), (val[0] !== arr[0] || val[1] !== arr[1] || val[2] !== arr[2] || val[3] !== arr[3]) && fail("header efek tidak dikenal (bukan MCFX)");
  let dataView = new DataView(val.buffer, val.byteOffset, val.byteLength),
    n = 4,
    getUint16 = dataView.getUint16(n, true);
  n += 2, getUint16 !== 3 && fail("versi format efek " + getUint16 + " tidak didukung (butuh 3)"), n += 2;
  let getUint32 = dataView.getUint32(n, true);
  n += 4;
  let array = new Array(getUint32);
  for (let primaryComputeFn = 0; primaryComputeFn < getUint32; primaryComputeFn++) {
    let getUint322 = dataView.getUint32(n, true);
    n += 4, n + getUint322 > val.length && fail("tabel string efek terpotong"), array[primaryComputeFn] = textDecoder.decode(val.subarray(n, n + getUint322)), n += getUint322;
  }
  let fn = secondaryCanvasCtx => {
      n + secondaryCanvasCtx > val.length && fail("data efek terpotong");
    },
    primaryLookupMap = secondaryCanvasCtx => secondaryCanvasCtx === 65535 ? null : array[secondaryCanvasCtx],
    primaryErrorList = () => {
      fn(1);
      let getUint8 = dataView.getUint8(n);
      return n += 1, getUint8;
    },
    primaryWarningList = () => {
      fn(2);
      let getUint162 = dataView.getUint16(n, true);
      return n += 2, getUint162;
    },
    primaryFormatFn = () => {
      fn(8);
      let getFloat64 = dataView.getFloat64(n, true);
      return n += 8, getFloat64;
    },
    n2 = 0,
    primaryCacheMap = () => {
      fn(4);
      let getUint322 = dataView.getUint32(n, true);
      if (n += 4, getUint322 === 4294967295) return null;
      fn(getUint322);
      let subarray = val.subarray(n, n + getUint322);
      return n += getUint322, textDecoder.decode(chachaXor(subarray, n2++));
    },
    primaryUpdateFn = () => {
      let primaryToolbarEl = primaryErrorList();
      if (primaryToolbarEl === 0) return false;
      if (primaryToolbarEl === 1) return true;
      if (primaryToolbarEl === 2) return primaryFormatFn();
      if (primaryToolbarEl === 3) {
        let primaryDockEl = primaryErrorList(),
          array5 = new Array(primaryDockEl);
        for (let primaryComputeFn = 0; primaryComputeFn < primaryDockEl; primaryComputeFn++) array5[primaryComputeFn] = primaryFormatFn();
        return array5;
      }
      return fail("tag nilai efek tidak dikenal: " + primaryToolbarEl), null;
    },
    primaryIndexMap = () => primaryErrorList() === 1 ? primaryFormatFn() : null,
    res = primaryLookupMap(primaryWarningList()),
    primaryHeaderEl = primaryLookupMap(primaryWarningList()),
    primaryBadgeEl = primaryLookupMap(primaryWarningList()),
    primaryRowEl = primaryLookupMap(primaryWarningList()),
    secondarySpanMs = primaryErrorList() === 1,
    primaryEntryList = primaryFormatFn(),
    primaryColumnEl = primaryWarningList(),
    array2 = new Array(primaryColumnEl);
  for (let primaryComputeFn = 0; primaryComputeFn < primaryColumnEl; primaryComputeFn++) {
    let primaryToolbarEl = primaryLookupMap(primaryWarningList()),
      primaryDockEl = primaryLookupMap(primaryWarningList()),
      primaryStageEl = primaryLookupMap(primaryWarningList()),
      primaryRulerEl = primaryLookupMap(primaryWarningList()),
      primaryInputList = primaryLookupMap(primaryWarningList()),
      primaryTrackEl = primaryUpdateFn(),
      primaryThumbEl = primaryIndexMap(),
      primaryOverlayEl = primaryIndexMap(),
      primaryModalEl = primaryFormatFn(),
      primaryPreviewEl = primaryWarningList(),
      array5 = new Array(primaryPreviewEl);
    for (let pendingSiblingEl = 0; pendingSiblingEl < primaryPreviewEl; pendingSiblingEl++) array5[pendingSiblingEl] = {
      label: primaryLookupMap(primaryWarningList()),
      value: primaryLookupMap(primaryWarningList())
    };
    array2[primaryComputeFn] = {
      type: primaryToolbarEl,
      id: primaryDockEl,
      label: primaryStageEl,
      srcType: primaryRulerEl,
      defaultValue: primaryTrackEl,
      min: primaryThumbEl,
      max: primaryOverlayEl,
      step: primaryModalEl,
      valueType: primaryInputList,
      choices: array5
    };
  }
  let primaryOutputList = primaryWarningList(),
    array3 = new Array(primaryOutputList);
  for (let primaryComputeFn = 0; primaryComputeFn < primaryOutputList; primaryComputeFn++) array3[primaryComputeFn] = {
    target: primaryLookupMap(primaryWarningList())
  };
  let primaryFooterEl = primaryWarningList(),
    array4 = new Array(primaryFooterEl);
  for (let primaryComputeFn = 0; primaryComputeFn < primaryFooterEl; primaryComputeFn++) array4[primaryComputeFn] = {
    type: "fragment",
    group: primaryLookupMap(primaryWarningList()),
    precision: primaryLookupMap(primaryWarningList()),
    code: primaryCacheMap()
  };
  let obj = {
    id: res,
    name: primaryHeaderEl,
    category: primaryBadgeEl,
    overdraw: secondarySpanMs,
    maxOverdraw: primaryEntryList,
    filename: primaryRowEl,
    params: array2,
    passes: array3,
    shader: null,
    vertexShader: null,
    script: null
  };
  return array4.length && (obj.shaders = array4, obj.shader = array4[0]), primaryErrorList() === 1 && (obj.vertexShader = {
    type: "vertex",
    precision: primaryLookupMap(primaryWarningList()),
    code: primaryCacheMap()
  }), primaryErrorList() === 1 && (obj.script = {
    lang: primaryLookupMap(primaryWarningList()),
    external: primaryLookupMap(primaryWarningList()),
    code: primaryCacheMap()
  }), obj;
}
var PARAM_TO_GLSL_TYPE = {
    spinner: "float",
    slider: "float",
    float: "float",
    switch: "bool",
    selector: "int",
    point: "vec2",
    xyz: "vec3",
    'hue-disc': "vec3",
    color: "vec4",
    orient: "mat4"
  },
  GLSL_RESERVED_WORDS = ["sample", "filter", "smooth", "flat", "centroid", "patch", "buffer", "shared", "coherent", "restrict", "readonly", "writeonly", "precise", "layout", "atomic_uint", "image2D", "image3D", "imageCube", "image2DArray", "imageBuffer", "input", "output", "half", "fixed", "long", "short", "double", "unsigned", "superp", "this", "resource", "cast", "sizeof", "namespace", "using", "class", "union", "enum", "typedef", "template", "goto", "inline", "noinline", "public", "static", "extern", "external", "interface", "packed", "asm", "common", "partition", "active", "sampler1D", "sampler3D", "sampler2DRect", "sampler1DShadow", "sampler2DShadow", "sampler2DRectShadow", "hvec2", "hvec3", "hvec4", "dvec2", "dvec3", "dvec4", "fvec2", "fvec3", "fvec4"],
  GLSL_BUILTINS = ["radians", "degrees", "sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "pow", "exp", "log", "exp2", "log2", "sqrt", "inversesqrt", "abs", "sign", "floor", "trunc", "round", "roundEven", "ceil", "fract", "mod", "modf", "min", "max", "clamp", "mix", "step", "smoothstep", "isnan", "isinf", "floatBitsToInt", "floatBitsToUint", "intBitsToFloat", "uintBitsToFloat", "packSnorm2x16", "unpackSnorm2x16", "packUnorm2x16", "unpackUnorm2x16", "packHalf2x16", "unpackHalf2x16", "length", "distance", "dot", "cross", "normalize", "faceforward", "reflect", "refract", "matrixCompMult", "outerProduct", "transpose", "determinant", "inverse", "lessThan", "lessThanEqual", "greaterThan", "greaterThanEqual", "equal", "notEqual", "any", "all", "not", "texture", "textureProj", "textureLod", "textureOffset", "texelFetch", "texelFetchOffset", "textureProjOffset", "textureLodOffset", "textureProjLod", "textureProjLodOffset", "textureGrad", "textureGradOffset", "textureProjGrad", "textureProjGradOffset", "textureSize", "dFdx", "dFdy", "fwidth"],
  GLSL_TYPE_PATTERN = "(?:lowp|mediump|highp)?\\s*(?:void|bool|int|uint|float|vec[234]|ivec[234]|bvec[234]|uvec[234]|mat[234](?:x[234])?)",
  forcedPrecision = null;
function setDefaultPrecision(a) {
  forcedPrecision = a === "mediump" ? "mediump" : null;
}
function pickPrecision(a) {
  return forcedPrecision || (a === "high" ? "highp" : a === "medium" ? "mediump" : a === "low" ? "lowp" : a || "mediump");
}
function collectShaderReserved(a, ...b) {
  let join = b.filter(Boolean).join('\x0a'),
    set = new Set((a || []).map(secondaryCanvasCtx => secondaryCanvasCtx.id)),
    map = new Map(),
    set2 = new Set([...GLSL_RESERVED_WORDS, ...GLSL_BUILTINS]);
  for (let val of set2) {
    let test = new RegExp('\x5cb' + GLSL_TYPE_PATTERN + "\\s+" + val + "\\s*\\(").test(join),
      test2 = new RegExp(GLSL_TYPE_PATTERN + "\\s+" + val + '\x5cb').test(join);
    !set.has(val) && !test && !test2 || map.set(val, {
      name: '_' + val,
      renameCalls: test
    });
  }
  return map;
}
function renameShaderReserved(a, b) {
  let secondaryCanvasCtx = a;
  for (let [val, {
    name: secondarySpanMs,
    renameCalls: secondaryNotifyFn
  }] of b) secondaryCanvasCtx = secondaryCanvasCtx.replace(new RegExp("([.])?\\b" + val + "\\b(\\s*\\()?", 'g'), (primaryFrameTime, activeLayerItem, c) => activeLayerItem || c && !secondaryNotifyFn ? primaryFrameTime : secondarySpanMs + (c || ''));
  return secondaryCanvasCtx;
}
var paramNameCache = new WeakMap();
function buildParamNameMap(a) {
  if (!a) return new Map();
  if (paramNameCache.has(a)) return paramNameCache.get(a);
  let primaryEndMs = [a.shader && a.shader.code, a.vertexShader && a.vertexShader.code],
    res = collectShaderReserved(a.params, ...primaryEndMs),
    map = new Map();
  for (let val of a.params || []) {
    let get = res.get(val.id);
    map.set(val.id, get ? get.name : val.id);
  }
  return paramNameCache.set(a, map), map;
}
function buildUniformDecls(a, b) {
  let res = buildParamNameMap(a),
    pendingButtonEl = '';
  for (let val of a.params || []) {
    let secondarySpanMs = res.get(val.id) || val.id;
    if (val.type === "texture") pendingButtonEl += "uniform sampler2D u_" + secondarySpanMs + "_texture;\n", pendingButtonEl += "uniform vec2 u_" + secondarySpanMs + "_size;\n";else {
      let secondaryNotifyFn = PARAM_TO_GLSL_TYPE[val.type];
      secondaryNotifyFn ? pendingButtonEl += "uniform " + secondaryNotifyFn + '\x20' + secondarySpanMs + ';\x0a' : b && b("[SHADER] Param type \"" + val.type + "\" (" + val.id + ") belum didukung, uniform dilewati.");
    }
  }
  return pendingButtonEl;
}
function transpileShaderSource(a, b, c, d) {
  let res = renameShaderReserved(a, d);
  return b >= 2 && (res = res.replace(/\bvarying\b/g, c === "vertex" ? "out" : 'in').replace(/\battribute\b/g, 'in')), b >= 2 ? res.replace(/\btexture2DProjLod\s*\(/g, "textureProjLod(").replace(/\btexture2DLod\s*\(/g, "textureLod(").replace(/\btextureCubeLod\s*\(/g, "textureLod(").replace(/\btexture2DProj\s*\(/g, "textureProj(").replace(/\btexture2D\s*\(/g, "texture(").replace(/\btextureCube\s*\(/g, "texture(") : res.replace(/\btextureLod\s*\(/g, "texture2DLod(").replace(/\btextureProj\s*\(/g, "texture2DProj(").replace(/\btexture\s*\(/g, "texture2D(");
}
function buildShaderPreamble(a, b, c) {
  let val = a >= 2 ? "texture" : "texture2D",
    secondarySpanMs = a >= 2 ? b === "vertex" ? "out vec2 v_texCoord;" : "in vec2 v_texCoord;" : "varying vec2 v_texCoord;",
    secondaryNotifyFn = a >= 2 && b === "fragment" ? "out vec4 acFragColor;\n#define gl_FragColor acFragColor\n" : '',
    secondaryCancelFn = a >= 2 ? '' : "\n// GLSL ES 1.00 belum punya varian integer dari max/min/clamp/abs/sign/mod/\n// step/smoothstep/pow; semua itu baru ada di ES 3.00. Shader dari MC memakainya\n// (mis. max(1,int(radius)), min(dist, i), clamp(abs(to-from)/30,1,3)),\n// jadi di WebGL1 kita sediakan overload-nya. GLSL ES membolehkan overloading\n// fungsi built-in, dan signature di bawah ini meniru ES 3.00.\nint abs(int x) { return x < 0 ? -x : x; }\nint sign(int x) { return x > 0 ? 1 : (x < 0 ? -1 : 0); }\nint max(int a, int b) { return a > b ? a : b; }\nint min(int a, int b) { return a < b ? a : b; }\nint clamp(int x, int lo, int hi) { return min(max(x, lo), hi); }\nfloat max(float a, int b) { return max(a, float(b)); }\nfloat max(int a, float b) { return max(float(a), b); }\nfloat min(float a, int b) { return min(a, float(b)); }\nfloat min(int a, float b) { return min(float(a), b); }\nfloat clamp(float x, int lo, int hi) { return clamp(x, float(lo), float(hi)); }\nfloat clamp(int x, float lo, float hi) { return clamp(float(x), lo, hi); }\nfloat clamp(int x, int lo, float hi) { return clamp(float(x), float(lo), hi); }\nfloat clamp(float x, float lo, int hi) { return clamp(x, lo, float(hi)); }\nfloat clamp(float x, int lo, float hi) { return clamp(x, float(lo), hi); }\nfloat mod(float a, int b) { return mod(a, float(b)); }\nfloat mod(int a, float b) { return mod(float(a), b); }\nfloat step(float edge, int x) { return step(edge, float(x)); }\nfloat step(int edge, float x) { return step(float(edge), x); }\nfloat smoothstep(float a, float b, int x) { return smoothstep(a, b, float(x)); }\nfloat pow(float a, int b) { return pow(a, float(b)); }\nfloat floor(int x) { return float(x); }\nfloat ceil(int x) { return float(x); }\n";
  return "precision " + c + " float;\nprecision " + c + " int;\n" + secondarySpanMs + '\x0a' + secondaryNotifyFn + "\nuniform vec2 acOutputOrigin;\nuniform vec2 acOutputSize;\nuniform vec2 acInputOrigin;\nuniform vec2 acInputSize;\nuniform vec2 acCompOrigin;\nuniform vec2 acCompSize;\n\n#define acScreenNorm (acOutputOrigin + v_texCoord * acOutputSize)\n// acLayerNorm = posisi fragmen di ruang layer: (0,0) pojok kiri-bawah kotak\n// konten, (1,1) pojok kanan-atas. Ini yang dipakai efek geometris (tile,\n// mirror, bend, polar, ...) untuk menghitung koordinat, lalu hasilnya dipetakan\n// balik ke layar lewat acLayerToScreen.\n#define acLayerNorm ((vec4(acScreenNorm, 0.0, 1.0) * acScreenToLayer).xy)\n\nuniform vec2 acLayerSize;\nuniform vec2 acScreenSize;\nuniform vec2 acLayerCenter;\nuniform vec2 acLayerCenterNorm;\nuniform vec2 acLayerSizeNorm;\nuniform vec2 acLayerPivot;\nuniform mat4 acLayerToScreen;\nuniform mat4 acScreenToLayer;\nuniform vec2 acPreviewSize;\nuniform vec2 acProjectSize;\nuniform int acPass;\nuniform float acTime;\nuniform float acAngularVelocity;\nuniform vec2 acVelocity;\nuniform float acScaleVelocity;\nuniform bool acShowGuides;\n\n#define getTexSize(sz) (sz)\n\nvec4 texture2DCv(sampler2D tex, vec2 uv) {\n    return " + val + "(tex, uv);\n}\n\nfloat saturate(float x) { return clamp(x, 0.0, 1.0); }\nvec2 saturate(vec2 x) { return clamp(x, vec2(0.0), vec2(1.0)); }\nvec3 saturate(vec3 x) { return clamp(x, vec3(0.0), vec3(1.0)); }\nvec4 saturate(vec4 x) { return clamp(x, vec4(0.0), vec4(1.0)); }\n// Safe math helper for shaders with power calculations\nvec4 safe_pow(vec4 x, vec4 y) { return pow(max(x, vec4(0.0001)), clamp(y, vec4(0.0), vec4(8.0))); }\nvec4 safe_pow(vec4 x, float y) { return pow(max(x, vec4(0.0001)), vec4(clamp(y, 0.0, 8.0))); }\nfloat safe_pow(float x, float y) { return pow(max(x, 0.0001), clamp(y, 0.0, 8.0)); }\n" + secondaryCancelFn + '\x0a';
}
function rewriteBufferTextureCalls(a, b) {
  if (!b.length) return {
    code: a,
    used: false
  };
  let items = b.map(secondaryCanvasCtx => 'u_' + secondaryCanvasCtx + "_texture"),
    regex = new RegExp("\\b(?:" + items.join('|') + ")\\b", 'g'),
    primaryEndMs = [],
    val;
  for (; (val = regex.exec(a)) !== null;) {
    let n2 = 0,
      secondarySpanMs = -1;
    for (let secondaryCancelFn = val.index - 1; secondaryCancelFn >= 0; secondaryCancelFn--) {
      let secondaryCharOffset = a[secondaryCancelFn];
      if (secondaryCharOffset === ')') n2++;else {
        if (secondaryCharOffset === '(') {
          if (n2 === 0) {
            secondarySpanMs = secondaryCancelFn;
            break;
          }
          n2--;
        } else {
          if (secondaryCharOffset === ';' || secondaryCharOffset === '{' || secondaryCharOffset === '}') break;
        }
      }
    }
    if (secondarySpanMs < 0) continue;
    n2 = 0;
    let secondaryNotifyFn = -1;
    for (let secondaryPassCount = secondarySpanMs; secondaryPassCount < a.length; secondaryPassCount++) {
      let secondaryCancelFn = a[secondaryPassCount];
      if (secondaryCancelFn === '(') n2++;else {
        if (secondaryCancelFn === ')' && (n2--, n2 === 0)) {
          secondaryNotifyFn = secondaryPassCount;
          break;
        }
      }
    }
    secondaryNotifyFn > secondarySpanMs && primaryEndMs.push([secondarySpanMs, secondaryNotifyFn]);
  }
  if (!primaryEndMs.length) return {
    code: a,
    used: false
  };
  primaryEndMs.sort((secondaryCanvasCtx, activeLayerItem) => secondaryCanvasCtx[0] - activeLayerItem[0]);
  let primaryCleanupFn = [];
  for (let secondarySpanMs of primaryEndMs) {
    let secondaryNotifyFn = primaryCleanupFn[primaryCleanupFn.length - 1];
    secondaryNotifyFn && secondarySpanMs[0] <= secondaryNotifyFn[1] ? secondaryNotifyFn[1] = Math.max(secondaryNotifyFn[1], secondarySpanMs[1]) : primaryCleanupFn.push([secondarySpanMs[0], secondarySpanMs[1]]);
  }
  let pendingButtonEl = '',
    n = 0,
    flag = false;
  for (let [secondarySpanMs, secondaryNotifyFn] of primaryCleanupFn) {
    pendingButtonEl += a.slice(n, secondarySpanMs);
    let slice = a.slice(secondarySpanMs, secondaryNotifyFn + 1),
      primaryStartMs = [],
      str2 = '';
    for (let n2 = 0; n2 < slice.length;) {
      let secondaryCancelFn = slice[n2];
      if (secondaryCancelFn === '(') {
        let exec = /^\(\s*u_(\w+)_texture\b/.exec(slice.slice(n2));
        primaryStartMs.push(!!exec && !b.includes(exec[1])), str2 += secondaryCancelFn, n2++;
      } else secondaryCancelFn === ')' ? (primaryStartMs.pop(), str2 += secondaryCancelFn, n2++) : slice.startsWith("acScreenNorm", n2) && !/\w/.test(slice[n2 - 1] || '') && !/\w/.test(slice[n2 + 12] || '') && !primaryStartMs.some(Boolean) ? (str2 += "acBufNorm", n2 += 12, flag = true) : (str2 += secondaryCancelFn, n2++);
    }
    pendingButtonEl += str2, n = secondaryNotifyFn + 1;
  }
  return pendingButtonEl += a.slice(n), {
    code: pendingButtonEl,
    used: flag
  };
}
function buildFragmentShaderSource(a, b = console.log, c = {}) {
  let val = c.webglVersion || 1,
    res = pickPrecision(a.shader.precision),
    primaryHeaderEl = buildUniformDecls(a, b),
    primaryBadgeEl = collectShaderReserved(a.params, a.shader.code, a.vertexShader && a.vertexShader.code),
    secondarySpanMs = a.shader.code;
  a.id === "com.motioncraft.effects.glowscan" && (secondarySpanMs = secondarySpanMs.replace("vec4 glow = pow(mix(baseColor, fillColor*luma, blend*0.99), vec4(power) * pow(linearPos, 2.0));", "float safeExp = clamp(power * pow(clamp(linearPos, 0.0, 1.0), 2.0), 0.0, 8.0);\nvec4 safeBase = max(mix(baseColor, fillColor*luma, clamp(blend*0.99, 0.0, 0.99)), vec4(0.0001));\nvec4 glow = pow(safeBase, vec4(safeExp));"));
  for (let secondaryCleanupFn of a.params || []) if (secondaryCleanupFn.type === "texture") {
    let secondarySlotIndex = secondaryCleanupFn.id,
      regex2 = new RegExp('\x5cb' + secondarySlotIndex + "\\.texture\\b", 'g'),
      regex3 = new RegExp('\x5cb' + secondarySlotIndex + "\\.size\\b", 'g');
    secondarySpanMs = secondarySpanMs.replace(regex2, 'u_' + secondarySlotIndex + "_texture"), secondarySpanMs = secondarySpanMs.replace(regex3, 'u_' + secondarySlotIndex + "_size");
  }
  let items = (a.params || []).filter(secondaryCanvasCtx => secondaryCanvasCtx.type === "texture" && secondaryCanvasCtx.srcType === "buffer").map(secondaryCanvasCtx => secondaryCanvasCtx.id),
    primaryRowEl = rewriteBufferTextureCalls(secondarySpanMs, items);
  secondarySpanMs = primaryRowEl.code;
  let secondaryNotifyFn = primaryRowEl.used ? "\n#define acBufNorm ((acScreenNorm - acOutputOrigin) / max(acOutputSize, vec2(0.000001)))\n" : '',
    flag = false;
  for (let secondaryCleanupFn of a.params || []) if (secondaryCleanupFn.type === "texture" && secondaryCleanupFn.srcType === "comp") {
    let regex2 = new RegExp("\\b(?:texture2DCv|texture2D|texture)\\s*\\(\\s*(u_" + secondaryCleanupFn.id + "_texture)\\s*,", 'g');
    regex2.test(secondarySpanMs) && (regex2.lastIndex = 0, secondarySpanMs = secondarySpanMs.replace(regex2, "acCompTexture2DCv($1,"), flag = true);
  }
  let secondaryCancelFn = flag ? "\nvec4 acCompTexture2DCv(sampler2D t, vec2 screenUv) {\n    vec2 uv = (screenUv - acCompOrigin) / max(acCompSize, vec2(0.000001));\n    return " + (val >= 2 ? "texture" : "texture2D") + "(t, uv);\n}\n" : '',
    regex = /\b(?:texture2DCv|texture2D|texture)\s*\(\s*u_inputImg_texture\s*,/g,
    test = regex.test(secondarySpanMs);
  regex.lastIndex = 0, test && (secondarySpanMs = secondarySpanMs.replace(regex, "acInputTexture2DCv("));
  let secondaryCharOffset = test ? "\nvec4 acInputTexture2DCv(vec2 screenUv) {\n    vec2 size = max(acInputSize, vec2(0.000001));\n    vec2 uv = (screenUv - acInputOrigin) / size;\n    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);\n    return " + (val >= 2 ? "texture" : "texture2D") + "(u_inputImg_texture, uv);\n}\n" : '';
  return '' + (val >= 2 ? "#version 300 es\n" : '') + buildShaderPreamble(val, "fragment", res) + '\x0a' + primaryHeaderEl + '\x0a' + secondaryNotifyFn + secondaryCharOffset + secondaryCancelFn + '\x0a' + transpileShaderSource(secondarySpanMs, val, "fragment", primaryBadgeEl) + '\x0a';
}
function buildBlitVertexSource(a = 1, b = "highp") {
  return a >= 2 ? "#version 300 es\nprecision " + b + " float;\n\nin vec2 a_position;\nin vec2 a_texCoord;\n\nout vec2 v_texCoord;\n\nvoid main() {\n    gl_Position = vec4(a_position, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n" : "precision " + b + " float;\n\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\n\nvarying vec2 v_texCoord;\n\nvoid main() {\n    gl_Position = vec4(a_position, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n";
}
var BLIT_VERTEX_SOURCE = buildBlitVertexSource(1);
function buildVertexShaderSource(a, b = console.log, c = {}) {
  let val = c.webglVersion || 1,
    res = pickPrecision(a.shader && a.shader.precision);
  if (!a.vertexShader || !a.vertexShader.code) return buildBlitVertexSource(val, res);
  let primaryHeaderEl = buildUniformDecls(a, b),
    primaryBadgeEl = collectShaderReserved(a.params, a.shader && a.shader.code, a.vertexShader && a.vertexShader.code),
    replace = a.vertexShader.code.replace(/^\s*(?:lowp|mediump|highp)?\s*vec2\s+v_texCoord\s*;\s*$/gm, '').replace(/^\s*attribute\s+vec2\s+a_(position|texCoord)\s*;\s*$/gm, '').replace(/^\s*(?:varying|in|out)\s+vec2\s+v_texCoord\s*;\s*$/gm, ''),
    secondarySpanMs = val >= 2 ? "#version 300 es\n" : '',
    secondaryNotifyFn = val >= 2 ? 'in' : "attribute";
  return '' + secondarySpanMs + buildShaderPreamble(val, "vertex", res) + '\x0a' + secondaryNotifyFn + " vec2 a_position;\n" + secondaryNotifyFn + " vec2 a_texCoord;\n\n" + primaryHeaderEl + "\n\nvoid vertShaderInit() {\n    gl_Position = vec4(a_position, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n\n" + transpileShaderSource(replace, val, "vertex", primaryBadgeEl) + '\x0a';
}
function buildTransformVertexSource(a = 1) {
  return a >= 2 ? "#version 300 es\nprecision highp float;\n\nin vec2 a_position;\nin vec2 a_texCoord;\n\nout vec2 v_texCoord;\n\nuniform mat3 u_transform;\n\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n" : "precision highp float;\n\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\n\nvarying vec2 v_texCoord;\n\nuniform mat3 u_transform;\n\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n";
}
function buildBlitFragmentSource(a = 1) {
  return a >= 2 ? "#version 300 es\nprecision highp float;\n\nin vec2 v_texCoord;\nout vec4 acFragColor;\n\nuniform sampler2D u_image;\nuniform float u_alpha;\n\nvoid main() {\n    vec4 color = texture(u_image, v_texCoord);\n    acFragColor = vec4(color.rgb, color.a * u_alpha);\n}\n" : "precision highp float;\n\nvarying vec2 v_texCoord;\n\nuniform sampler2D u_image;\nuniform float u_alpha;\n\nvoid main() {\n    vec4 color = texture2D(u_image, v_texCoord);\n    gl_FragColor = vec4(color.rgb, color.a * u_alpha);\n}\n";
}
function triangleWave(a) {
  let val = a - Math.floor(a);
  return 4 * Math.abs(val - 0.5) - 1;
}
var NOISE_GRAD3 = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]),
  uint8Array = new Uint8Array(512);
{
  let primaryEndMs = [151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148, 247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64, 52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213, 119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180];
  for (let n = 0; n < 512; n++) uint8Array[n] = primaryEndMs[n & 255];
}
function simplexNoise3D(a, b, c) {
  let val = Number(a) || 0,
    secondarySpanMs = Number(b) || 0,
    secondaryNotifyFn = (c === void 0 ? 0 : Number(c)) || 0,
    secondaryCancelFn = (val + secondarySpanMs + secondaryNotifyFn) * (1 / 3),
    floor = Math.floor(val + secondaryCancelFn),
    floor2 = Math.floor(secondarySpanMs + secondaryCancelFn),
    floor3 = Math.floor(secondaryNotifyFn + secondaryCancelFn),
    secondaryCharOffset = (floor + floor2 + floor3) * (1 / 6),
    secondaryCleanupFn = val - (floor - secondaryCharOffset),
    secondarySlotIndex = secondarySpanMs - (floor2 - secondaryCharOffset),
    secondaryDeltaMs = secondaryNotifyFn - (floor3 - secondaryCharOffset),
    secondaryRateVal,
    secondaryGainVal,
    secondaryWidthPx,
    secondaryHeightPx,
    secondaryByteOffset,
    secondaryByteCount;
  secondaryCleanupFn >= secondarySlotIndex ? secondarySlotIndex >= secondaryDeltaMs ? (secondaryRateVal = 1, secondaryGainVal = 0, secondaryWidthPx = 0, secondaryHeightPx = 1, secondaryByteOffset = 1, secondaryByteCount = 0) : secondaryCleanupFn >= secondaryDeltaMs ? (secondaryRateVal = 1, secondaryGainVal = 0, secondaryWidthPx = 0, secondaryHeightPx = 1, secondaryByteOffset = 0, secondaryByteCount = 1) : (secondaryRateVal = 0, secondaryGainVal = 0, secondaryWidthPx = 1, secondaryHeightPx = 1, secondaryByteOffset = 0, secondaryByteCount = 1) : secondarySlotIndex < secondaryDeltaMs ? (secondaryRateVal = 0, secondaryGainVal = 0, secondaryWidthPx = 1, secondaryHeightPx = 0, secondaryByteOffset = 1, secondaryByteCount = 1) : secondaryCleanupFn < secondaryDeltaMs ? (secondaryRateVal = 0, secondaryGainVal = 1, secondaryWidthPx = 0, secondaryHeightPx = 0, secondaryByteOffset = 1, secondaryByteCount = 1) : (secondaryRateVal = 0, secondaryGainVal = 1, secondaryWidthPx = 0, secondaryHeightPx = 1, secondaryByteOffset = 1, secondaryByteCount = 0);
  let secondaryFrameCount = secondaryCleanupFn - secondaryRateVal + 1 / 6,
    secondaryRetryCount = secondarySlotIndex - secondaryGainVal + 1 / 6,
    secondaryPassIndex = secondaryDeltaMs - secondaryWidthPx + 1 / 6,
    secondaryItemIndex = secondaryCleanupFn - secondaryHeightPx + 1 / 3,
    secondaryColIndex = secondarySlotIndex - secondaryByteOffset + 1 / 3,
    secondarySampleCount = secondaryDeltaMs - secondaryByteCount + 1 / 3,
    secondaryCommitFn = secondaryCleanupFn - 0.5,
    secondaryPassCount = secondarySlotIndex - 0.5,
    secondaryStrideBytes = secondaryDeltaMs - 0.5,
    secondaryLayerCount = floor & 255,
    secondaryDepthLevel = floor2 & 255,
    secondaryRowIndex = floor3 & 255,
    fn = (secondaryCanvasCtx, activeLayerItem, c2, d) => {
      let secondaryEndMs = 0.6 - activeLayerItem * activeLayerItem - c2 * c2 - d * d;
      if (secondaryEndMs < 0) return 0;
      secondaryEndMs *= secondaryEndMs;
      let secondaryStartMs = secondaryCanvasCtx * 3;
      return secondaryEndMs * secondaryEndMs * (NOISE_GRAD3[secondaryStartMs] * activeLayerItem + NOISE_GRAD3[secondaryStartMs + 1] * c2 + NOISE_GRAD3[secondaryStartMs + 2] * d);
    },
    res = fn(uint8Array[secondaryLayerCount + uint8Array[secondaryDepthLevel + uint8Array[secondaryRowIndex]]] % 12, secondaryCleanupFn, secondarySlotIndex, secondaryDeltaMs),
    primaryHeaderEl = fn(uint8Array[secondaryLayerCount + secondaryRateVal + uint8Array[secondaryDepthLevel + secondaryGainVal + uint8Array[secondaryRowIndex + secondaryWidthPx]]] % 12, secondaryFrameCount, secondaryRetryCount, secondaryPassIndex),
    primaryBadgeEl = fn(uint8Array[secondaryLayerCount + secondaryHeightPx + uint8Array[secondaryDepthLevel + secondaryByteOffset + uint8Array[secondaryRowIndex + secondaryByteCount]]] % 12, secondaryItemIndex, secondaryColIndex, secondarySampleCount),
    primaryRowEl = fn(uint8Array[secondaryLayerCount + 1 + uint8Array[secondaryDepthLevel + 1 + uint8Array[secondaryRowIndex + 1]]] % 12, secondaryCommitFn, secondaryPassCount, secondaryStrideBytes);
  return 32 * (res + primaryHeaderEl + primaryBadgeEl + primaryRowEl);
}
function compileScriptEffect(a, b) {
  if (!a.script || !a.script.code) throw new Error("Efek ini tidak punya shader maupun script yang bisa dijalankan.");
  let obj = {
      log: secondaryCanvasCtx => b("[SCRIPT] " + secondaryCanvasCtx),
      triangle: triangleWave,
      simplexNoise: simplexNoise3D
    },
    val = null;
  try {
    val = new Function('MC', a.script.code + "\n;return typeof animate === 'function' ? animate : null;")(obj);
  } catch (secondarySpanMs) {
    throw new Error("Script error (" + (a.filename || a.id) + "): " + secondarySpanMs.message);
  }
  if (typeof val != "function") throw new Error("Script di " + (a.filename || a.id) + " tidak mendefinisikan animate(env, el, p).");
  return {
    animate: val
  };
}
function makeTextState(a = '') {
  return {
    alpha: 1,
    text: a,
    transform: {
      angle: 0,
      location: {
        x: 0,
        y: 0,
        z: 0
      },
      scale: {
        x: 1,
        y: 1
      }
    }
  };
}
function makeTimeEnv(a) {
  return {
    time: a % 5 / 5,
    duration: 5,
    frame: Math.round(a * 30),
    fps: 30,
    absTime: a,
    inTime: 0,
    velocity: {
      x: 0,
      y: 0
    }
  };
}
function buildParamValueMap(a, b) {
  let obj = {};
  for (let val of a.params || []) {
    let secondarySpanMs = b[val.id];
    val.type === "point" ? obj[val.id] = {
      x: secondarySpanMs[0],
      y: secondarySpanMs[1]
    } : val.type === "xyz" ? obj[val.id] = {
      x: secondarySpanMs[0],
      y: secondarySpanMs[1],
      z: secondarySpanMs[2]
    } : val.type === "color" ? obj[val.id] = {
      r: secondarySpanMs[0],
      g: secondarySpanMs[1],
      b: secondarySpanMs[2],
      a: secondarySpanMs[3]
    } : obj[val.id] = secondarySpanMs;
  }
  return obj;
}
export { parseEffectXml as a, parseAmfxBinary as b, setDefaultPrecision as c, buildParamNameMap as d, buildFragmentShaderSource as e, buildVertexShaderSource as f, buildTransformVertexSource as g, buildBlitFragmentSource as h, compileScriptEffect as i, makeTextState as j, makeTimeEnv as k, buildParamValueMap as l };
