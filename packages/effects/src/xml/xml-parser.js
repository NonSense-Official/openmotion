import { IDENTITY_MAT4, parseFixedNumberList } from '../../core/geometry/geometry-math.js';

const EMPTY_VALUE_BUILDERS = {
  switch: () => false,
  selector: () => 0,
  point: () => [0, 0],
  xyz: () => [0, 0, 0],
  'hue-disc': () => [0, 1, 0],
  color: () => [1, 1, 1, 1],
  orient: () => IDENTITY_MAT4.slice()
};

function decodeHexColor(rawValue) {
  const hex = String(rawValue).replace('#', '');
  if (hex.length !== 6 && hex.length !== 8) return [1, 1, 1, 1];
  const channels = [];
  for (let offset = 0; offset < hex.length; offset += 2) {
    channels.push(parseInt(hex.substring(offset, offset + 2), 16) / 255);
  }
  if (channels.length === 3) return [...channels, 1];
  const [alpha, red, green, blue] = channels;
  return [red, green, blue, alpha];
}

function coerceParamValue(rawValue, paramType) {
  if (rawValue == null) {
    const buildEmpty = EMPTY_VALUE_BUILDERS[paramType];
    return buildEmpty ? buildEmpty() : 0;
  }
  switch (paramType) {
    case 'switch':
      return String(rawValue).toLowerCase() === 'true';
    case 'selector': {
      const parsed = parseInt(rawValue, 10);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    case 'point':
      return parseFixedNumberList(rawValue, 2);
    case 'xyz':
    case 'hue-disc':
      return parseFixedNumberList(rawValue, 3);
    case 'orient':
      return IDENTITY_MAT4.slice();
    case 'color':
      return decodeHexColor(rawValue);
    default:
      return parseFloat(rawValue);
  }
}

function numericAttribute(element, name, fallback) {
  const raw = element.getAttribute(name);
  return raw === null ? fallback : parseFloat(raw);
}

function readParamChoices(paramElement) {
  return Array.from(paramElement.querySelectorAll('choice'), (choiceElement) => ({
    label: choiceElement.getAttribute('label') || choiceElement.getAttribute('value'),
    value: choiceElement.getAttribute('value')
  }));
}

function readParams(documentNode) {
  const paramsElement = documentNode.querySelector('params');
  if (!paramsElement) return [];
  const params = [];
  for (const paramElement of paramsElement.children) {
    const paramType = paramElement.tagName.toLowerCase();
    if (paramType === 'section' || paramType === 'tip') continue;
    const paramId = paramElement.getAttribute('id');
    if (!paramId) continue;
    const rawDefault = paramElement.getAttribute('default') ?? paramElement.getAttribute('value');
    params.push({
      type: paramType,
      id: paramId,
      label: paramElement.getAttribute('label') || paramId,
      srcType: paramElement.getAttribute('srcType') || null,
      defaultValue: coerceParamValue(rawDefault, paramType),
      min: numericAttribute(paramElement, 'min', null),
      max: numericAttribute(paramElement, 'max', null),
      step: numericAttribute(paramElement, 'step', 0.01),
      valueType: paramElement.getAttribute('type') || null,
      choices: readParamChoices(paramElement)
    });
  }
  return params;
}

function readPasses(documentNode) {
  const passesElement = documentNode.querySelector('passes');
  if (!passesElement) return [];
  return Array.from(passesElement.querySelectorAll('pass'), (passElement) => ({
    target: passElement.getAttribute('target') || null
  }));
}

function readScript(documentNode) {
  const scriptElements = Array.from(documentNode.querySelectorAll('script'));
  if (!scriptElements.length) return null;
  let language = 'js';
  let external = null;
  const codeBlocks = [];
  for (const scriptElement of scriptElements) {
    language = scriptElement.getAttribute('lang') || language;
    const externalSource = scriptElement.getAttribute('external');
    if (externalSource) {
      external = external || externalSource;
      continue;
    }
    const code = scriptElement.textContent.trim();
    if (code) codeBlocks.push(code);
  }
  return {
    lang: language,
    external,
    code: codeBlocks.length ? codeBlocks.join('\n\n') : null
  };
}

function readFragmentShaders(documentNode) {
  return Array.from(documentNode.querySelectorAll('shader[type="fragment"]'), (shaderElement) => ({
    type: 'fragment',
    group: shaderElement.getAttribute('group') || '0',
    precision: shaderElement.getAttribute('precision') || 'mediump',
    code: shaderElement.textContent.trim()
  }));
}

function readVertexShader(documentNode, fragmentShader) {
  const vertexElement = documentNode.querySelector('shader[type="vertex"]');
  if (!vertexElement) return null;
  return {
    type: 'vertex',
    precision: vertexElement.getAttribute('precision') || (fragmentShader && fragmentShader.precision) || 'mediump',
    code: vertexElement.textContent.trim()
  };
}

function parseEffectXml(xmlText, filename = '') {
  const documentNode = new DOMParser().parseFromString(xmlText, 'text/xml');
  const parserError = documentNode.querySelector('parsererror');
  if (parserError) {
    throw new Error('XML parsing error in ' + filename + ': ' + parserError.textContent);
  }
  const effectElement = documentNode.querySelector('effect');
  if (!effectElement) {
    throw new Error('No <effect> root tag found in ' + filename);
  }

  const fragmentShaders = readFragmentShaders(documentNode);
  const effect = {
    id: effectElement.getAttribute('id') || '',
    name: effectElement.getAttribute('name') || '',
    category: effectElement.getAttribute('category') || '',
    overdraw: effectElement.getAttribute('overdraw') === 'true',
    maxOverdraw: numericAttribute(effectElement, 'max-overdraw', 0),
    filename,
    params: readParams(documentNode),
    passes: readPasses(documentNode),
    shader: fragmentShaders.length ? fragmentShaders[0] : null,
    vertexShader: null,
    script: readScript(documentNode)
  };
  if (fragmentShaders.length) effect.shaders = fragmentShaders;
  effect.vertexShader = readVertexShader(documentNode, effect.shader);
  effect.isNative = !effect.shader && !effect.script;
  return effect;
}

export { parseEffectXml };
