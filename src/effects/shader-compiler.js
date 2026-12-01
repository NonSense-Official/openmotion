const PARAM_TO_GLSL_TYPE = {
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

const GLSL_RESERVED_WORDS = [
  'sample', 'filter', 'smooth', 'flat', 'centroid', 'patch', 'buffer', 'shared',
  'coherent', 'restrict', 'readonly', 'writeonly', 'precise', 'layout', 'atomic_uint',
  'image2D', 'image3D', 'imageCube', 'image2DArray', 'imageBuffer', 'input', 'output',
  'half', 'fixed', 'long', 'short', 'double', 'unsigned', 'superp', 'this', 'resource',
  'cast', 'sizeof', 'namespace', 'using', 'class', 'union', 'enum', 'typedef',
  'template', 'goto', 'inline', 'noinline', 'public', 'static', 'extern', 'external',
  'interface', 'packed', 'asm', 'common', 'partition', 'active', 'sampler1D',
  'sampler3D', 'sampler2DRect', 'sampler1DShadow', 'sampler2DShadow',
  'sampler2DRectShadow', 'hvec2', 'hvec3', 'hvec4', 'dvec2', 'dvec3', 'dvec4',
  'fvec2', 'fvec3', 'fvec4'
];

const GLSL_BUILTINS = [
  'radians', 'degrees', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh',
  'tanh', 'asinh', 'acosh', 'atanh', 'pow', 'exp', 'log', 'exp2', 'log2', 'sqrt',
  'inversesqrt', 'abs', 'sign', 'floor', 'trunc', 'round', 'roundEven', 'ceil', 'fract',
  'mod', 'modf', 'min', 'max', 'clamp', 'mix', 'step', 'smoothstep', 'isnan', 'isinf',
  'floatBitsToInt', 'floatBitsToUint', 'intBitsToFloat', 'uintBitsToFloat',
  'packSnorm2x16', 'unpackSnorm2x16', 'packUnorm2x16', 'unpackUnorm2x16',
  'packHalf2x16', 'unpackHalf2x16', 'length', 'distance', 'dot', 'cross', 'normalize',
  'faceforward', 'reflect', 'refract', 'matrixCompMult', 'outerProduct', 'transpose',
  'determinant', 'inverse', 'lessThan', 'lessThanEqual', 'greaterThan',
  'greaterThanEqual', 'equal', 'notEqual', 'any', 'all', 'not', 'texture',
  'textureProj', 'textureLod', 'textureOffset', 'texelFetch', 'texelFetchOffset',
  'textureProjOffset', 'textureLodOffset', 'textureProjLod', 'textureProjLodOffset',
  'textureGrad', 'textureGradOffset', 'textureProjGrad', 'textureProjGradOffset',
  'textureSize', 'dFdx', 'dFdy', 'fwidth'
];

const GLSL_TYPE_PATTERN = '(?:lowp|mediump|highp)?\\s*(?:void|bool|int|uint|float|vec[234]|ivec[234]|bvec[234]|uvec[234]|mat[234](?:x[234])?)';
let forcedPrecision = null;

function setDefaultPrecision(precision) {
  forcedPrecision = precision === 'mediump' ? 'mediump' : null;
}

function pickPrecision(precision) {
  return forcedPrecision || (precision === 'high' ? 'highp' : precision === 'medium' ? 'mediump' : precision === 'low' ? 'lowp' : precision || 'mediump');
}

function collectShaderReserved(params, ...shaderCodes) {
  const combinedCode = shaderCodes.filter(Boolean).join('\n');
  const paramIds = new Set((params || []).map((param) => param.id));
  const reservedMap = new Map();
  const candidates = new Set([...GLSL_RESERVED_WORDS, ...GLSL_BUILTINS]);

  for (const word of candidates) {
    const isFuncDecl = new RegExp('\\b' + GLSL_TYPE_PATTERN + '\\s+' + word + '\\s*\\(').test(combinedCode);
    const isVarDecl = new RegExp(GLSL_TYPE_PATTERN + '\\s+' + word + '\\b').test(combinedCode);
    if (paramIds.has(word) || isFuncDecl || isVarDecl) {
      reservedMap.set(word, {
        name: '_' + word,
        renameCalls: isFuncDecl
      });
    }
  }
  return reservedMap;
}

function renameShaderReserved(source, reservedMap) {
  let result = source;
  for (const [word, { name, renameCalls }] of reservedMap) {
    result = result.replace(
      new RegExp('([.])?\\b' + word + '\\b(\\s*\\()?', 'g'),
      (match, dotPrefix, parenSuffix) => {
        if (dotPrefix || (parenSuffix && !renameCalls)) {
          return match;
        }
        return name + (parenSuffix || '');
      }
    );
  }
  return result;
}

const paramNameCache = new WeakMap();

function buildParamNameMap(effect) {
  if (!effect) return new Map();
  if (paramNameCache.has(effect)) return paramNameCache.get(effect);

  const shaderCodes = [effect.shader && effect.shader.code, effect.vertexShader && effect.vertexShader.code];
  const reservedMap = collectShaderReserved(effect.params, ...shaderCodes);
  const nameMap = new Map();

  for (const param of effect.params || []) {
    const entry = reservedMap.get(param.id);
    nameMap.set(param.id, entry ? entry.name : param.id);
  }
  paramNameCache.set(effect, nameMap);
  return nameMap;
}

function buildUniformDecls(effect, log) {
  const nameMap = buildParamNameMap(effect);
  let decls = '';

  for (const param of effect.params || []) {
    const uniformName = nameMap.get(param.id) || param.id;
    if (param.type === 'texture') {
      decls += 'uniform sampler2D u_' + uniformName + '_texture;\n';
      decls += 'uniform vec2 u_' + uniformName + '_size;\n';
    } else {
      const glslType = PARAM_TO_GLSL_TYPE[param.type];
      if (glslType) {
        decls += 'uniform ' + glslType + ' ' + uniformName + ';\n';
      } else if (log) {
        log('[SHADER] Param type "' + param.type + '" (' + param.id + ') belum didukung, uniform dilewati.');
      }
    }
  }
  return decls;
}

function transpileShaderSource(source, webglVersion, shaderType, reservedMap) {
  let code = renameShaderReserved(source, reservedMap);
  if (webglVersion >= 2) {
    code = code
      .replace(/\bvarying\b/g, shaderType === 'vertex' ? 'out' : 'in')
      .replace(/\battribute\b/g, 'in');
  }
  return webglVersion >= 2
    ? code
        .replace(/\btexture2DProjLod\s*\(/g, 'textureProjLod(')
        .replace(/\btexture2DLod\s*\(/g, 'textureLod(')
        .replace(/\btextureCubeLod\s*\(/g, 'textureLod(')
        .replace(/\btexture2DProj\s*\(/g, 'textureProj(')
        .replace(/\btexture2D\s*\(/g, 'texture(')
        .replace(/\btextureCube\s*\(/g, 'texture(')
    : code
        .replace(/\btextureLod\s*\(/g, 'texture2DLod(')
        .replace(/\btextureProj\s*\(/g, 'texture2DProj(')
        .replace(/\btexture\s*\(/g, 'texture2D(');
}

function buildShaderPreamble(webglVersion, shaderType, precision) {
  const texFn = webglVersion >= 2 ? 'texture' : 'texture2D';
  const texCoordDecl = webglVersion >= 2
    ? (shaderType === 'vertex' ? 'out vec2 v_texCoord;' : 'in vec2 v_texCoord;')
    : 'varying vec2 v_texCoord;';
  const fragOutDecl = webglVersion >= 2 && shaderType === 'fragment'
    ? 'out vec4 acFragColor;\n#define gl_FragColor acFragColor\n'
    : '';
  const es1Overloads = webglVersion >= 2
    ? ''
    : '\n// GLSL ES 1.00 belum punya varian integer dari max/min/clamp/abs/sign/mod/\n// step/smoothstep/pow; semua itu baru ada di ES 3.00. Shader dari AM memakainya\n// (mis. max(1,int(radius)), min(dist, i), clamp(abs(to-from)/30,1,3)),\n// jadi di WebGL1 kita sediakan overload-nya. GLSL ES membolehkan overloading\n// fungsi built-in, dan signature di bawah ini meniru ES 3.00.\nint abs(int x) { return x < 0 ? -x : x; }\nint sign(int x) { return x > 0 ? 1 : (x < 0 ? -1 : 0); }\nint max(int a, int b) { return a > b ? a : b; }\nint min(int a, int b) { return a < b ? a : b; }\nint clamp(int x, int lo, int hi) { return min(max(x, lo), hi); }\nfloat max(float a, int b) { return max(a, float(b)); }\nfloat max(int a, float b) { return max(float(a), b); }\nfloat min(float a, int b) { return min(a, float(b)); }\nfloat min(int a, float b) { return min(float(a), b); }\nfloat clamp(float x, int lo, int hi) { return clamp(x, float(lo), float(hi)); }\nfloat clamp(int x, float lo, float hi) { return clamp(float(x), lo, hi); }\nfloat clamp(int x, int lo, float hi) { return clamp(float(x), float(lo), hi); }\nfloat clamp(float x, float lo, int hi) { return clamp(x, lo, float(hi)); }\nfloat clamp(float x, int lo, float hi) { return clamp(x, float(lo), hi); }\nfloat mod(float a, int b) { return mod(a, float(b)); }\nfloat mod(int a, float b) { return mod(float(a), b); }\nfloat step(float edge, int x) { return step(edge, float(x)); }\nfloat step(int edge, float x) { return step(float(edge), x); }\nfloat smoothstep(float a, float b, int x) { return smoothstep(a, b, float(x)); }\nfloat pow(float a, int b) { return pow(a, float(b)); }\nfloat floor(int x) { return float(x); }\nfloat ceil(int x) { return float(x); }\n';

  return (
    'precision ' + precision + ' float;\nprecision ' + precision + ' int;\n' +
    texCoordDecl + '\n' + fragOutDecl +
    '\nuniform vec2 acOutputOrigin;\nuniform vec2 acOutputSize;\nuniform vec2 acInputOrigin;\nuniform vec2 acInputSize;\nuniform vec2 acCompOrigin;\nuniform vec2 acCompSize;\n\n#define acScreenNorm (acOutputOrigin + v_texCoord * acOutputSize)\n// acLayerNorm = posisi fragmen di ruang layer: (0,0) pojok kiri-bawah kotak\n// konten, (1,1) pojok kanan-atas. Ini yang dipakai efek geometris (tile,\n// mirror, bend, polar, ...) untuk menghitung koordinat, lalu hasilnya dipetakan\n// balik ke layar lewat acLayerToScreen.\n#define acLayerNorm ((vec4(acScreenNorm, 0.0, 1.0) * acScreenToLayer).xy)\n\nuniform vec2 acLayerSize;\nuniform vec2 acScreenSize;\nuniform vec2 acLayerCenter;\nuniform vec2 acLayerCenterNorm;\nuniform vec2 acLayerSizeNorm;\nuniform vec2 acLayerPivot;\nuniform mat4 acLayerToScreen;\nuniform mat4 acScreenToLayer;\nuniform vec2 acPreviewSize;\nuniform vec2 acProjectSize;\nuniform int acPass;\nuniform float acTime;\nuniform float acAngularVelocity;\nuniform vec2 acVelocity;\nuniform float acScaleVelocity;\nuniform bool acShowGuides;\n\n#define getTexSize(sz) (sz)\n\nvec4 texture2DCv(sampler2D tex, vec2 uv) {\n    return ' + texFn + '(tex, uv);\n}\n\nfloat saturate(float x) { return clamp(x, 0.0, 1.0); }\nvec2 saturate(vec2 x) { return clamp(x, vec2(0.0), vec2(1.0)); }\nvec3 saturate(vec3 x) { return clamp(x, vec3(0.0), vec3(1.0)); }\nvec4 saturate(vec4 x) { return clamp(x, vec4(0.0), vec4(1.0)); }\n// Safe math helper for shaders with power calculations\nvec4 safe_pow(vec4 x, vec4 y) { return pow(max(x, vec4(0.0001)), clamp(y, vec4(0.0), vec4(8.0))); }\nvec4 safe_pow(vec4 x, float y) { return pow(max(x, vec4(0.0001)), vec4(clamp(y, 0.0, 8.0))); }\nfloat safe_pow(float x, float y) { return pow(max(x, 0.0001), clamp(y, 0.0, 8.0)); }\n' +
    es1Overloads + '\n'
  );
}

function rewriteBufferTextureCalls(code, bufferParamIds) {
  if (!bufferParamIds.length) {
    return { code, used: false };
  }

  const uniformNames = bufferParamIds.map((id) => 'u_' + id + '_texture');
  const pattern = new RegExp('\\b(?:' + uniformNames.join('|') + ')\\b', 'g');
  const spans = [];
  let match;

  while ((match = pattern.exec(code)) !== null) {
    let depth = 0;
    let openParenIndex = -1;
    for (let i = match.index - 1; i >= 0; i--) {
      const ch = code[i];
      if (ch === ')') {
        depth++;
      } else if (ch === '(') {
        if (depth === 0) {
          openParenIndex = i;
          break;
        }
        depth--;
      } else if (ch === ';' || ch === '{' || ch === '}') {
        break;
      }
    }
    if (openParenIndex < 0) continue;

    depth = 0;
    let closeParenIndex = -1;
    for (let i = openParenIndex; i < code.length; i++) {
      const ch = code[i];
      if (ch === '(') {
        depth++;
      } else if (ch === ')') {
        depth--;
        if (depth === 0) {
          closeParenIndex = i;
          break;
        }
      }
    }
    if (closeParenIndex > openParenIndex) {
      spans.push([openParenIndex, closeParenIndex]);
    }
  }

  if (!spans.length) {
    return { code, used: false };
  }

  spans.sort((a, b) => a[0] - b[0]);
  const mergedSpans = [];
  for (const span of spans) {
    const lastSpan = mergedSpans[mergedSpans.length - 1];
    if (lastSpan && span[0] <= lastSpan[1]) {
      lastSpan[1] = Math.max(lastSpan[1], span[1]);
    } else {
      mergedSpans.push([span[0], span[1]]);
    }
  }

  let result = '';
  let cursor = 0;
  let used = false;

  for (const [start, end] of mergedSpans) {
    result += code.slice(cursor, start);
    const segment = code.slice(start, end + 1);
    const nonBufferCallStack = [];
    let rewrittenSegment = '';

    for (let i = 0; i < segment.length;) {
      const ch = segment[i];
      if (ch === '(') {
        const texArgMatch = /^\(\s*u_(\w+)_texture\b/.exec(segment.slice(i));
        nonBufferCallStack.push(!!texArgMatch && !bufferParamIds.includes(texArgMatch[1]));
        rewrittenSegment += ch;
        i++;
      } else if (ch === ')') {
        nonBufferCallStack.pop();
        rewrittenSegment += ch;
        i++;
      } else if (
        segment.startsWith('acScreenNorm', i) &&
        !/\w/.test(segment[i - 1] || '') &&
        !/\w/.test(segment[i + 12] || '') &&
        !nonBufferCallStack.some(Boolean)
      ) {
        rewrittenSegment += 'acBufNorm';
        i += 12;
        used = true;
      } else {
        rewrittenSegment += ch;
        i++;
      }
    }
    result += rewrittenSegment;
    cursor = end + 1;
  }

  result += code.slice(cursor);
  return { code: result, used };
}

function buildFragmentShaderSource(effect, log = console.log, options = {}) {
  const webglVersion = options.webglVersion || 1;
  const precision = pickPrecision(effect.shader.precision);
  const uniformDecls = buildUniformDecls(effect, log);
  const reservedMap = collectShaderReserved(effect.params, effect.shader.code, effect.vertexShader && effect.vertexShader.code);
  let code = effect.shader.code;

  if (effect.id === 'com.alightcreative.effects.glowscan') {
    code = code.replace(
      'vec4 glow = pow(mix(baseColor, fillColor*luma, blend*0.99), vec4(power) * pow(linearPos, 2.0));',
      'float safeExp = clamp(power * pow(clamp(linearPos, 0.0, 1.0), 2.0), 0.0, 8.0);\nvec4 safeBase = max(mix(baseColor, fillColor*luma, clamp(blend*0.99, 0.0, 0.99)), vec4(0.0001));\nvec4 glow = pow(safeBase, vec4(safeExp));'
    );
  }

  for (const param of effect.params || []) {
    if (param.type === 'texture') {
      const paramId = param.id;
      const texRegex = new RegExp('\\b' + paramId + '\\.texture\\b', 'g');
      const sizeRegex = new RegExp('\\b' + paramId + '\\.size\\b', 'g');
      code = code.replace(texRegex, 'u_' + paramId + '_texture');
      code = code.replace(sizeRegex, 'u_' + paramId + '_size');
    }
  }

  const bufferParamIds = (effect.params || [])
    .filter((param) => param.type === 'texture' && param.srcType === 'buffer')
    .map((param) => param.id);
  const bufferRewrite = rewriteBufferTextureCalls(code, bufferParamIds);
  code = bufferRewrite.code;

  const bufNormDefine = bufferRewrite.used
    ? '\n#define acBufNorm ((acScreenNorm - acOutputOrigin) / max(acOutputSize, vec2(0.000001)))\n'
    : '';

  let hasCompTexture = false;
  for (const param of effect.params || []) {
    if (param.type === 'texture' && param.srcType === 'comp') {
      const compRegex = new RegExp('\\b(?:texture2DCv|texture2D|texture)\\s*\\(\\s*(u_' + param.id + '_texture)\\s*,', 'g');
      if (compRegex.test(code)) {
        compRegex.lastIndex = 0;
        code = code.replace(compRegex, 'acCompTexture2DCv($1,');
        hasCompTexture = true;
      }
    }
  }

  const compTextureHelper = hasCompTexture
    ? '\nvec4 acCompTexture2DCv(sampler2D t, vec2 screenUv) {\n    vec2 uv = (screenUv - acCompOrigin) / max(acCompSize, vec2(0.000001));\n    return ' + (webglVersion >= 2 ? 'texture' : 'texture2D') + '(t, uv);\n}\n'
    : '';

  const inputTexRegex = /\b(?:texture2DCv|texture2D|texture)\s*\(\s*u_inputImg_texture\s*,/g;
  const hasInputTexture = inputTexRegex.test(code);
  inputTexRegex.lastIndex = 0;
  if (hasInputTexture) {
    code = code.replace(inputTexRegex, 'acInputTexture2DCv(');
  }

  const inputTextureHelper = hasInputTexture
    ? '\nvec4 acInputTexture2DCv(vec2 screenUv) {\n    vec2 size = max(acInputSize, vec2(0.000001));\n    vec2 uv = (screenUv - acInputOrigin) / size;\n    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);\n    return ' + (webglVersion >= 2 ? 'texture' : 'texture2D') + '(u_inputImg_texture, uv);\n}\n'
    : '';

  return (
    '' +
    (webglVersion >= 2 ? '#version 300 es\n' : '') +
    buildShaderPreamble(webglVersion, 'fragment', precision) +
    '\n' +
    uniformDecls +
    '\n' +
    bufNormDefine +
    inputTextureHelper +
    compTextureHelper +
    '\n' +
    transpileShaderSource(code, webglVersion, 'fragment', reservedMap) +
    '\n'
  );
}

function buildBlitVertexSource(webglVersion = 1, precision = 'highp') {
  return webglVersion >= 2
    ? '#version 300 es\nprecision ' + precision + ' float;\n\nin vec2 a_position;\nin vec2 a_texCoord;\n\nout vec2 v_texCoord;\n\nvoid main() {\n    gl_Position = vec4(a_position, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n'
    : 'precision ' + precision + ' float;\n\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\n\nvarying vec2 v_texCoord;\n\nvoid main() {\n    gl_Position = vec4(a_position, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n';
}

const BLIT_VERTEX_SOURCE = buildBlitVertexSource(1);

function buildVertexShaderSource(effect, log = console.log, options = {}) {
  const webglVersion = options.webglVersion || 1;
  const precision = pickPrecision(effect.shader && effect.shader.precision);
  if (!effect.vertexShader || !effect.vertexShader.code) {
    return buildBlitVertexSource(webglVersion, precision);
  }

  const uniformDecls = buildUniformDecls(effect, log);
  const reservedMap = collectShaderReserved(effect.params, effect.shader && effect.shader.code, effect.vertexShader && effect.vertexShader.code);
  const strippedCode = effect.vertexShader.code
    .replace(/^\s*(?:lowp|mediump|highp)?\s*vec2\s+v_texCoord\s*;\s*$/gm, '')
    .replace(/^\s*attribute\s+vec2\s+a_(position|texCoord)\s*;\s*$/gm, '')
    .replace(/^\s*(?:varying|in|out)\s+vec2\s+v_texCoord\s*;\s*$/gm, '');
  const versionDirective = webglVersion >= 2 ? '#version 300 es\n' : '';
  const attrQualifier = webglVersion >= 2 ? 'in' : 'attribute';

  return (
    '' +
    versionDirective +
    buildShaderPreamble(webglVersion, 'vertex', precision) +
    '\n' +
    attrQualifier + ' vec2 a_position;\n' +
    attrQualifier + ' vec2 a_texCoord;\n\n' +
    uniformDecls +
    '\n\nvoid vertShaderInit() {\n    gl_Position = vec4(a_position, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n\n' +
    transpileShaderSource(strippedCode, webglVersion, 'vertex', reservedMap) +
    '\n'
  );
}

function buildTransformVertexSource(webglVersion = 1) {
  return webglVersion >= 2
    ? '#version 300 es\nprecision highp float;\n\nin vec2 a_position;\nin vec2 a_texCoord;\n\nout vec2 v_texCoord;\n\nuniform mat3 u_transform;\n\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n'
    : 'precision highp float;\n\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\n\nvarying vec2 v_texCoord;\n\nuniform mat3 u_transform;\n\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n';
}

function buildBlitFragmentSource(webglVersion = 1) {
  return webglVersion >= 2
    ? '#version 300 es\nprecision highp float;\n\nin vec2 v_texCoord;\nout vec4 acFragColor;\n\nuniform sampler2D u_image;\nuniform float u_alpha;\n\nvoid main() {\n    vec4 color = texture(u_image, v_texCoord);\n    acFragColor = vec4(color.rgb, color.a * u_alpha);\n}\n'
    : 'precision highp float;\n\nvarying vec2 v_texCoord;\n\nuniform sampler2D u_image;\nuniform float u_alpha;\n\nvoid main() {\n    vec4 color = texture2D(u_image, v_texCoord);\n    gl_FragColor = vec4(color.rgb, color.a * u_alpha);\n}\n';
}

export {
  setDefaultPrecision,
  buildParamNameMap,
  buildFragmentShaderSource,
  buildVertexShaderSource,
  buildTransformVertexSource,
  buildBlitFragmentSource
};
