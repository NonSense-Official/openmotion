const PARAM_GLSL_TYPES = {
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

const RESERVED_WORDS = new Set([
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
]);

const BUILTIN_NAMES = new Set([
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
]);

const TYPE_SOURCE = '(?:lowp|mediump|highp)?\\s*(?:void|bool|int|uint|float|vec[234]|ivec[234]|bvec[234]|uvec[234]|mat[234](?:x[234])?)';
const PRECISION_ALIASES = { high: 'highp', medium: 'mediump', low: 'lowp' };

let precisionOverride = null;
const paramNamesByEffect = new WeakMap();

export function setDefaultPrecision(precision) {
  precisionOverride = precision === 'mediump' ? 'mediump' : null;
}

function resolvePrecision(requested) {
  return precisionOverride || PRECISION_ALIASES[requested] || requested || 'mediump';
}

function findNameCollisions(params, sources) {
  const text = sources.filter(Boolean).join('\n');
  const paramIds = new Set((params || []).map((param) => param.id));
  const collisions = new Map();

  for (const word of new Set([...RESERVED_WORDS, ...BUILTIN_NAMES])) {
    const declaresFunction = new RegExp('\\b' + TYPE_SOURCE + '\\s+' + word + '\\s*\\(').test(text);
    const declaresValue = new RegExp(TYPE_SOURCE + '\\s+' + word + '\\b').test(text);
    if (paramIds.has(word) || declaresFunction || declaresValue) {
      collisions.set(word, { replacement: '_' + word, renameCalls: declaresFunction });
    }
  }
  return collisions;
}

function applyNameCollisions(source, collisions) {
  let output = source;
  for (const [word, collision] of collisions) {
    output = output.replace(
      new RegExp('(\\.)?\\b' + word + '\\b(\\s*\\()?', 'g'),
      (whole, memberDot, callOpening) => {
        if (memberDot || (callOpening && !collision.renameCalls)) return whole;
        return collision.replacement + (callOpening || '');
      }
    );
  }
  return output;
}

export function buildParamNameMap(effect) {
  if (!effect) return new Map();
  const cached = paramNamesByEffect.get(effect);
  if (cached) return cached;

  const collisions = findNameCollisions(effect.params, [
    effect.shader && effect.shader.code,
    effect.vertexShader && effect.vertexShader.code
  ]);
  const names = new Map();
  for (const param of effect.params || []) {
    const collision = collisions.get(param.id);
    names.set(param.id, collision ? collision.replacement : param.id);
  }
  paramNamesByEffect.set(effect, names);
  return names;
}

function uniformDeclarations(effect, log) {
  const names = buildParamNameMap(effect);
  const lines = [];

  for (const param of effect.params || []) {
    const uniformName = names.get(param.id) || param.id;
    if (param.type === 'texture') {
      lines.push('uniform sampler2D u_' + uniformName + '_texture;');
      lines.push('uniform vec2 u_' + uniformName + '_size;');
    } else if (PARAM_GLSL_TYPES[param.type]) {
      lines.push('uniform ' + PARAM_GLSL_TYPES[param.type] + ' ' + uniformName + ';');
    } else if (log) {
      log('[SHADER] Unsupported param type "' + param.type + '" (' + param.id + '), skipping uniform.');
    }
  }
  return lines.length ? lines.join('\n') + '\n' : '';
}

const TEXTURE_CALL_UPGRADES = [
  ['texture2DProjLod', 'textureProjLod'],
  ['texture2DLod', 'textureLod'],
  ['textureCubeLod', 'textureLod'],
  ['texture2DProj', 'textureProj'],
  ['texture2D', 'texture'],
  ['textureCube', 'texture']
];

const TEXTURE_CALL_DOWNGRADES = [
  ['textureLod', 'texture2DLod'],
  ['textureProj', 'texture2DProj'],
  ['texture', 'texture2D']
];

function convertEffectSource(source, webglVersion, stage, collisions) {
  let code = applyNameCollisions(source, collisions);
  if (webglVersion >= 2) {
    code = code
      .replace(/\bvarying\b/g, stage === 'vertex' ? 'out' : 'in')
      .replace(/\battribute\b/g, 'in');
  }
  const renames = webglVersion >= 2 ? TEXTURE_CALL_UPGRADES : TEXTURE_CALL_DOWNGRADES;
  for (const [from, to] of renames) {
    code = code.replace(new RegExp('\\b' + from + '\\s*\\(', 'g'), to + '(');
  }
  return code;
}

const FRAME_UNIFORMS = [
  ['vec2', 'mcOutputOrigin'], ['vec2', 'mcOutputSize'],
  ['vec2', 'mcInputOrigin'], ['vec2', 'mcInputSize'],
  ['vec2', 'mcCompOrigin'], ['vec2', 'mcCompSize']
];

const LAYER_UNIFORMS = [
  ['vec2', 'mcLayerPx'], ['vec2', 'mcScreenPx'],
  ['vec2', 'mcLayerCenterPx'], ['vec2', 'mcLayerCenterUv'],
  ['vec2', 'mcLayerSizeUv'], ['vec2', 'mcLayerPivotUv'],
  ['mat4', 'mcLayerToScreenMat'], ['mat4', 'mcScreenToLayerMat'],
  ['vec2', 'mcPreviewPx'], ['vec2', 'mcProjectPx'],
  ['int', 'mcPassIndex'], ['float', 'mcTimeSec'],
  ['float', 'mcAngularVel'], ['vec2', 'mcLinearVel'],
  ['float', 'mcScaleVel'], ['bool', 'mcGuidesVisible']
];

const ES1_INTEGER_OVERLOADS = [
  'int abs(int x) { return x < 0 ? -x : x; }',
  'int sign(int x) { return x > 0 ? 1 : (x < 0 ? -1 : 0); }',
  'int max(int a, int b) { return a > b ? a : b; }',
  'int min(int a, int b) { return a < b ? a : b; }',
  'int clamp(int x, int lo, int hi) { return min(max(x, lo), hi); }',
  'float max(float a, int b) { return max(a, float(b)); }',
  'float max(int a, float b) { return max(float(a), b); }',
  'float min(float a, int b) { return min(a, float(b)); }',
  'float min(int a, float b) { return min(float(a), b); }',
  'float clamp(float x, int lo, int hi) { return clamp(x, float(lo), float(hi)); }',
  'float clamp(int x, float lo, float hi) { return clamp(float(x), lo, hi); }',
  'float clamp(int x, int lo, float hi) { return clamp(float(x), float(lo), hi); }',
  'float clamp(float x, float lo, int hi) { return clamp(x, lo, float(hi)); }',
  'float clamp(float x, int lo, float hi) { return clamp(x, float(lo), hi); }',
  'float mod(float a, int b) { return mod(a, float(b)); }',
  'float mod(int a, float b) { return mod(float(a), b); }',
  'float step(float edge, int x) { return step(edge, float(x)); }',
  'float step(int edge, float x) { return step(float(edge), x); }',
  'float smoothstep(float a, float b, int x) { return smoothstep(a, b, float(x)); }',
  'float pow(float a, int b) { return pow(a, float(b)); }',
  'float floor(int x) { return float(x); }',
  'float ceil(int x) { return float(x); }'
];

function samplingFunction(webglVersion) {
  return webglVersion >= 2 ? 'texture' : 'texture2D';
}

function sharedPreamble(webglVersion, stage, precision) {
  const texCoord = webglVersion >= 2
    ? (stage === 'vertex' ? 'out' : 'in') + ' vec2 v_texCoord;'
    : 'varying vec2 v_texCoord;';
  const lines = [
    'precision ' + precision + ' float;',
    'precision ' + precision + ' int;',
    texCoord
  ];

  if (webglVersion >= 2 && stage === 'fragment') {
    lines.push('out vec4 mcFragColor;', '#define gl_FragColor mcFragColor');
  }
  lines.push('');
  for (const [type, name] of FRAME_UNIFORMS) lines.push('uniform ' + type + ' ' + name + ';');
  lines.push(
    '',
    '#define mcScreenUv (mcOutputOrigin + v_texCoord * mcOutputSize)',
    '#define mcLayerUv ((vec4(mcScreenUv, 0.0, 1.0) * mcScreenToLayerMat).xy)',
    ''
  );
  for (const [type, name] of LAYER_UNIFORMS) lines.push('uniform ' + type + ' ' + name + ';');
  lines.push(
    '',
    '#define mcTexSize(sz) (sz)',
    '',
    'vec4 mcSampleTex(sampler2D tex, vec2 uv) {',
    '    return ' + samplingFunction(webglVersion) + '(tex, uv);',
    '}',
    '',
    'float saturate(float x) { return clamp(x, 0.0, 1.0); }',
    'vec2 saturate(vec2 x) { return clamp(x, vec2(0.0), vec2(1.0)); }',
    'vec3 saturate(vec3 x) { return clamp(x, vec3(0.0), vec3(1.0)); }',
    'vec4 saturate(vec4 x) { return clamp(x, vec4(0.0), vec4(1.0)); }',
    '',
    'vec4 safe_pow(vec4 x, vec4 y) { return pow(max(x, vec4(0.0001)), clamp(y, vec4(0.0), vec4(8.0))); }',
    'vec4 safe_pow(vec4 x, float y) { return pow(max(x, vec4(0.0001)), vec4(clamp(y, 0.0, 8.0))); }',
    'float safe_pow(float x, float y) { return pow(max(x, 0.0001), clamp(y, 0.0, 8.0)); }'
  );
  if (webglVersion < 2) lines.push('', ...ES1_INTEGER_OVERLOADS);
  lines.push('');
  return lines.join('\n');
}

function enclosingCallSpan(code, position) {
  let depth = 0;
  let opening = -1;
  for (let i = position - 1; i >= 0; i--) {
    const ch = code[i];
    if (ch === ')') {
      depth++;
    } else if (ch === '(') {
      if (depth === 0) {
        opening = i;
        break;
      }
      depth--;
    } else if (ch === ';' || ch === '{' || ch === '}') {
      break;
    }
  }
  if (opening < 0) return null;

  depth = 0;
  for (let i = opening; i < code.length; i++) {
    if (code[i] === '(') depth++;
    else if (code[i] === ')' && --depth === 0) return [opening, i];
  }
  return null;
}

function mergeSpans(spans) {
  const merged = [];
  for (const span of spans.sort((a, b) => a[0] - b[0])) {
    const previous = merged[merged.length - 1];
    if (previous && span[0] <= previous[1]) {
      previous[1] = Math.max(previous[1], span[1]);
    } else {
      merged.push([...span]);
    }
  }
  return merged;
}

function rewriteBufferSpan(segment, bufferParamIds) {
  const insidePlainTextureCall = [];
  let output = '';
  let replaced = false;
  let i = 0;

  while (i < segment.length) {
    const ch = segment[i];
    if (ch === '(') {
      const firstArg = /^\(\s*u_(\w+)_texture\b/.exec(segment.slice(i));
      insidePlainTextureCall.push(Boolean(firstArg) && !bufferParamIds.includes(firstArg[1]));
      output += ch;
      i++;
    } else if (ch === ')') {
      insidePlainTextureCall.pop();
      output += ch;
      i++;
    } else if (
      segment.startsWith('mcScreenUv', i) &&
      !/\w/.test(segment[i - 1] || '') &&
      !/\w/.test(segment[i + 10] || '') &&
      !insidePlainTextureCall.some(Boolean)
    ) {
      output += 'mcBufferUv';
      i += 10;
      replaced = true;
    } else {
      output += ch;
      i++;
    }
  }
  return { text: output, replaced };
}

function rewriteBufferSamples(code, bufferParamIds) {
  if (!bufferParamIds.length) return { code, used: false };

  const samplerPattern = new RegExp(
    '\\b(?:' + bufferParamIds.map((id) => 'u_' + id + '_texture').join('|') + ')\\b',
    'g'
  );
  const spans = [];
  let match;
  while ((match = samplerPattern.exec(code)) !== null) {
    const span = enclosingCallSpan(code, match.index);
    if (span) spans.push(span);
  }
  if (!spans.length) return { code, used: false };

  let output = '';
  let cursor = 0;
  let used = false;
  for (const [start, end] of mergeSpans(spans)) {
    const rewritten = rewriteBufferSpan(code.slice(start, end + 1), bufferParamIds);
    output += code.slice(cursor, start) + rewritten.text;
    used = used || rewritten.replaced;
    cursor = end + 1;
  }
  return { code: output + code.slice(cursor), used };
}

export function buildFragmentShaderSource(effect, log = console.log, options = {}) {
  const webglVersion = options.webglVersion || 1;
  const params = effect.params || [];
  let body = effect.shader.code;

  for (const param of params) {
    if (param.type !== 'texture') continue;
    body = body
      .replace(new RegExp('\\b' + param.id + '\\.texture\\b', 'g'), 'u_' + param.id + '_texture')
      .replace(new RegExp('\\b' + param.id + '\\.size\\b', 'g'), 'u_' + param.id + '_size');
  }

  const bufferIds = params
    .filter((param) => param.type === 'texture' && param.srcType === 'buffer')
    .map((param) => param.id);
  const bufferPass = rewriteBufferSamples(body, bufferIds);
  body = bufferPass.code;

  let needsCompSampler = false;
  for (const param of params) {
    if (param.type !== 'texture' || param.srcType !== 'comp') continue;
    const callPattern = new RegExp(
      '\\b(?:mcSampleTex|texture2D|texture)\\s*\\(\\s*(u_' + param.id + '_texture)\\s*,',
      'g'
    );
    if (callPattern.test(body)) {
      callPattern.lastIndex = 0;
      body = body.replace(callPattern, 'mcSampleComp($1,');
      needsCompSampler = true;
    }
  }

  const inputCallPattern = /\b(?:mcSampleTex|texture2D|texture)\s*\(\s*u_inputImg_texture\s*,/g;
  const needsInputSampler = inputCallPattern.test(body);
  inputCallPattern.lastIndex = 0;
  if (needsInputSampler) body = body.replace(inputCallPattern, 'mcSampleInput(');

  const sample = samplingFunction(webglVersion);
  const sections = [
    webglVersion >= 2 ? '#version 300 es' : '',
    sharedPreamble(webglVersion, 'fragment', resolvePrecision(effect.shader.precision)),
    uniformDeclarations(effect, log),
    bufferPass.used
      ? '#define mcBufferUv ((mcScreenUv - mcOutputOrigin) / max(mcOutputSize, vec2(0.000001)))'
      : '',
    needsInputSampler
      ? 'vec4 mcSampleInput(vec2 screenUv) {\n' +
        '    vec2 size = max(mcInputSize, vec2(0.000001));\n' +
        '    vec2 uv = (screenUv - mcInputOrigin) / size;\n' +
        '    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);\n' +
        '    return ' + sample + '(u_inputImg_texture, uv);\n}'
      : '',
    needsCompSampler
      ? 'vec4 mcSampleComp(sampler2D t, vec2 screenUv) {\n' +
        '    vec2 uv = (screenUv - mcCompOrigin) / max(mcCompSize, vec2(0.000001));\n' +
        '    return ' + sample + '(t, uv);\n}'
      : '',
    convertEffectSource(body, webglVersion, 'fragment', findNameCollisions(params, [
      effect.shader.code,
      effect.vertexShader && effect.vertexShader.code
    ]))
  ];
  return sections.filter(Boolean).join('\n') + '\n';
}

function attributeDeclarations(webglVersion) {
  const qualifier = webglVersion >= 2 ? 'in' : 'attribute';
  return qualifier + ' vec2 a_position;\n' + qualifier + ' vec2 a_texCoord;';
}

function fullscreenVertexSource(webglVersion, precision) {
  const varying = webglVersion >= 2 ? 'out vec2 v_texCoord;' : 'varying vec2 v_texCoord;';
  return [
    webglVersion >= 2 ? '#version 300 es' : '',
    'precision ' + precision + ' float;',
    '',
    attributeDeclarations(webglVersion),
    '',
    varying,
    '',
    'void main() {',
    '    gl_Position = vec4(a_position, 0.0, 1.0);',
    '    v_texCoord = a_texCoord;',
    '}'
  ].filter((line, index) => line || index > 0).join('\n') + '\n';
}

export function buildVertexShaderSource(effect, log = console.log, options = {}) {
  const webglVersion = options.webglVersion || 1;
  const precision = resolvePrecision(effect.shader && effect.shader.precision);
  if (!effect.vertexShader || !effect.vertexShader.code) {
    return fullscreenVertexSource(webglVersion, precision);
  }

  const body = effect.vertexShader.code
    .replace(/^\s*(?:lowp|mediump|highp)?\s*vec2\s+v_texCoord\s*;\s*$/gm, '')
    .replace(/^\s*attribute\s+vec2\s+a_(position|texCoord)\s*;\s*$/gm, '')
    .replace(/^\s*(?:varying|in|out)\s+vec2\s+v_texCoord\s*;\s*$/gm, '');

  const sections = [
    webglVersion >= 2 ? '#version 300 es' : '',
    sharedPreamble(webglVersion, 'vertex', precision),
    attributeDeclarations(webglVersion),
    uniformDeclarations(effect, log),
    'void mcInitVertex() {\n' +
      '    gl_Position = vec4(a_position, 0.0, 1.0);\n' +
      '    v_texCoord = a_texCoord;\n}',
    convertEffectSource(body, webglVersion, 'vertex', findNameCollisions(effect.params, [
      effect.shader && effect.shader.code,
      effect.vertexShader && effect.vertexShader.code
    ]))
  ];
  return sections.filter(Boolean).join('\n') + '\n';
}

export function buildTransformVertexSource(webglVersion = 1) {
  const varying = webglVersion >= 2 ? 'out vec2 v_texCoord;' : 'varying vec2 v_texCoord;';
  return [
    webglVersion >= 2 ? '#version 300 es' : '',
    'precision highp float;',
    '',
    attributeDeclarations(webglVersion),
    '',
    varying,
    '',
    'uniform mat3 u_transform;',
    '',
    'void main() {',
    '    vec3 pos = u_transform * vec3(a_position, 1.0);',
    '    gl_Position = vec4(pos.xy, 0.0, 1.0);',
    '    v_texCoord = a_texCoord;',
    '}'
  ].filter((line, index) => line || index > 0).join('\n') + '\n';
}

export function buildBlitFragmentSource(webglVersion = 1) {
  const modern = webglVersion >= 2;
  return [
    modern ? '#version 300 es' : '',
    'precision highp float;',
    '',
    modern ? 'in vec2 v_texCoord;' : 'varying vec2 v_texCoord;',
    modern ? 'out vec4 mcFragColor;' : '',
    '',
    'uniform sampler2D u_image;',
    'uniform float u_alpha;',
    '',
    'void main() {',
    '    vec4 color = ' + samplingFunction(webglVersion) + '(u_image, v_texCoord);',
    '    ' + (modern ? 'mcFragColor' : 'gl_FragColor') + ' = vec4(color.rgb, color.a * u_alpha);',
    '}'
  ].filter((line, index) => line || index > 0).join('\n') + '\n';
}
