// Isolated importer for external project documents.
//
// This is the only module that understands the external XML project
// schema: its element and attribute names, its effect and shape
// identifiers, its media URI schemes, and its easing names. Everything it
// returns is a MotionCraft native project document (see
// native-project.js), so the rest of the editor never sees the external
// schema. Import sources are a picked file, a direct link, a Drive file,
// an installed addon handler, and projects saved by older MotionCraft
// versions; all of them pass through here exactly once and are saved back
// in the native format.

import {
  componentCounts,
  readNumberList,
  readHexColor,
  fitVectorLength,
  directChildren,
} from '../easing/easing-values.js';
import { readPathElement, readStrokeElement } from '../easing/svg-path.js';
import {
  NATIVE_PROJECT_FORMAT,
  NATIVE_PROJECT_VERSION,
  nativeMediaUri,
  parseNativeProjectText,
  sceneFromNativeProject,
} from './native-project.js';
import {
  EXTERNAL_EFFECT_NUMBERS,
  EXTERNAL_SHAPE_NUMBERS,
} from './external-id-map.js';

const LAYER_TAGS = new Set([
  'shape', 'embedScene', 'group', 'text', 'nullobj', 'camera', 'audio',
  'drawing',
]);
const TAG_TO_KIND = {
  shape: 'shape',
  embedScene: 'composition',
  group: 'group',
  text: 'text',
  nullobj: 'null',
  camera: 'camera',
  audio: 'audio',
  drawing: 'drawing',
};
const PROPERTY_COMPONENT_COUNTS = {
  ...componentCounts,
  point: 2,
  size: 2,
  offset: 2,
};

// --- identifier and easing mapping ---------------------------------------

// External setting keys whose native names differ.
const SETTING_KEY_MAP = {
  highLimit: 'upperLimit',
  lowLimit: 'lowerLimit',
};

export function mapExternalSettingKey(value) {
  const text = String(value || '');
  return SETTING_KEY_MAP[text] || text;
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unknown';
}

function lookupNumber(table, alias) {
  if (!alias) return null;
  if (table[alias]) return table[alias];
  const parts = alias.split('.');
  for (let start = 1; start < parts.length; start += 1) {
    const suffix = parts.slice(start).join('.');
    if (table[suffix]) return table[suffix];
  }
  return null;
}

export function mapExternalEffectId(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (/^motioncraft\.effect\./.test(text)) return text;
  const alias = text.replace(/^com\.[^.]+\./, '');
  const number = lookupNumber(EXTERNAL_EFFECT_NUMBERS, alias)
    || lookupNumber(EXTERNAL_EFFECT_NUMBERS, text);
  if (number) return `motioncraft.effect.${number}`;
  return `motioncraft.effect.unknown-${slugify(text.split('.').pop())}`;
}

export function mapExternalShapeId(value) {
  const text = String(value || '').trim();
  if (!text || text === 'vector') return text;
  if (/^motioncraft\.shape\./.test(text)) return text;
  const alias = text
    .replace(/^\./, '')
    .replace(/^com\.[^.]+\.shapes\./, '')
    .replace(/^shapes\./, '');
  const number = lookupNumber(EXTERNAL_SHAPE_NUMBERS, alias)
    || lookupNumber(EXTERNAL_SHAPE_NUMBERS, text.replace(/^\./, ''));
  if (number) return `motioncraft.shape.${number}`;
  return `motioncraft.shape.unknown-${slugify(alias.split('.').pop())}`;
}

const EASING_NAME_MAP = {
  cubicBezier: 'bezier',
  elastic: 'spring',
  cyclic: 'cycle',
  bounce: 'bounce',
  'bounce-reverse': 'bounce-reverse',
  step: 'steps',
  elasticStep: 'spring-steps',
  random: 'noise',
  linear: 'linear',
  none: 'linear',
  bezier: 'bezier',
  spring: 'spring',
  'spring-reverse': 'spring-reverse',
  cycle: 'cycle',
  steps: 'steps',
  'spring-steps': 'spring-steps',
  noise: 'noise',
};

export function mapExternalEasing(value) {
  if (!value) return null;
  const words = String(value).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const local = words[0] === 'local';
  const rest = local ? words.slice(1) : words;
  let name;
  let params;
  if (rest[0] === 'reverse' && (rest[1] === 'elastic' || rest[1] === 'bounce')) {
    name = rest[1] === 'elastic' ? 'spring-reverse' : 'bounce-reverse';
    params = rest.slice(2);
  } else if (rest[0] === 'reverse') {
    name = EASING_NAME_MAP[rest[1]];
    params = rest.slice(2);
  } else {
    name = EASING_NAME_MAP[rest[0]];
    params = rest.slice(1);
  }
  if (!name) return 'linear';
  const numbers = params.filter((token) => Number.isFinite(parseFloat(token)));
  return [local ? 'local' : '', name, ...numbers].filter(Boolean).join(' ');
}

// Clean any legacy identifiers a runtime scene may still carry (for
// example an effect added from an older catalog) before it is saved in
// the native format.
export function normalizeSceneIdentifiers(scene) {
  if (!scene) return scene;
  const visitChannel = (channel) => {
    for (const frame of channel?.kfs || []) {
      if (frame.e) frame.e = mapExternalEasing(frame.e);
    }
  };
  const visitLayer = (layer) => {
    if (layer.shapeType) layer.shapeType = mapExternalShapeId(layer.shapeType);
    if (layer.fillImage) layer.fillImage = nativeMediaUri(layer.fillImage);
    if (layer.fillVideo) layer.fillVideo = nativeMediaUri(layer.fillVideo);
    if (layer.src) layer.src = nativeMediaUri(layer.src);
    for (const channel of Object.values(layer.transform || {})) visitChannel(channel);
    visitChannel(layer.gain);
    visitChannel(layer.size);
    visitChannel(layer.startAngle);
    visitChannel(layer.endAngle);
    if (layer.shapeProps) {
      for (const [name, property] of Object.entries(layer.shapeProps)) {
        const nativeName = mapExternalSettingKey(name);
        if (nativeName !== name && !(nativeName in layer.shapeProps)) {
          layer.shapeProps[nativeName] = property;
          delete layer.shapeProps[name];
        }
        visitChannel(property?.channel);
      }
    }
    for (const effect of layer.effects || []) {
      effect.id = mapExternalEffectId(effect.id);
      effect.shortId = String(effect.id).split('.').pop();
      if (effect.applyLocally === undefined) effect.applyLocally = true;
      for (const parameter of effect.params || []) {
        parameter.id = mapExternalSettingKey(parameter.id);
        visitChannel(parameter.channel);
      }
    }
    for (const child of layer.children || []) visitLayer(child);
    if (layer.scene) visitScene(layer.scene);
  };
  const visitScene = (container) => {
    for (const media of container.media || []) {
      if (media.uri) media.uri = nativeMediaUri(media.uri);
    }
    for (const entry of container.audio || []) {
      if (entry.src) entry.src = nativeMediaUri(entry.src);
    }
    for (const layer of container.layers || []) visitLayer(layer);
  };
  visitScene(scene);
  return scene;
}

// --- minimal XML reader ---------------------------------------------------
// Enough for project documents: elements, attributes, text, CDATA,
// comments, and processing instructions. Works in the browser and Node.

function decodeEntities(text) {
  return String(text)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function createNode(tagName, attributes) {
  return {
    tagName,
    attributes,
    children: [],
    textParts: [],
    get textContent() {
      return this.textParts.join('')
        + this.children.map((child) => child.textContent).join('');
    },
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attributes, name)
        ? this.attributes[name]
        : null;
    },
  };
}

export function parseXmlDocument(xmlText) {
  const text = String(xmlText || '');
  const root = createNode('#document', {});
  const stack = [root];
  let index = 0;
  const top = () => stack[stack.length - 1];

  while (index < text.length) {
    const open = text.indexOf('<', index);
    if (open === -1) {
      top().textParts.push(decodeEntities(text.slice(index)));
      break;
    }
    if (open > index) top().textParts.push(decodeEntities(text.slice(index, open)));

    if (text.startsWith('<!--', open)) {
      const end = text.indexOf('-->', open + 4);
      index = end === -1 ? text.length : end + 3;
      continue;
    }
    if (text.startsWith('<![CDATA[', open)) {
      const end = text.indexOf(']]>', open + 9);
      top().textParts.push(text.slice(open + 9, end === -1 ? text.length : end));
      index = end === -1 ? text.length : end + 3;
      continue;
    }
    if (text.startsWith('<?', open) || text.startsWith('<!', open)) {
      const end = text.indexOf('>', open + 2);
      index = end === -1 ? text.length : end + 1;
      continue;
    }
    if (text.startsWith('</', open)) {
      const end = text.indexOf('>', open + 2);
      if (end === -1) break;
      const tagName = text.slice(open + 2, end).trim();
      for (let depth = stack.length - 1; depth > 0; depth -= 1) {
        if (stack[depth].tagName === tagName) {
          stack.length = depth;
          break;
        }
      }
      index = end + 1;
      continue;
    }

    const end = text.indexOf('>', open + 1);
    if (end === -1) break;
    let inner = text.slice(open + 1, end);
    const selfClosing = /\/\s*$/.test(inner);
    if (selfClosing) inner = inner.replace(/\/\s*$/, '');
    const nameMatch = inner.match(/^\s*([^\s/>]+)/);
    if (!nameMatch) {
      index = end + 1;
      continue;
    }
    const attributes = {};
    const attributePattern = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let attributeMatch;
    while ((attributeMatch = attributePattern.exec(inner)) !== null) {
      attributes[attributeMatch[1]] = decodeEntities(
        attributeMatch[2] !== undefined ? attributeMatch[2] : attributeMatch[3],
      );
    }
    const node = createNode(nameMatch[1], attributes);
    top().children.push(node);
    if (!selfClosing) stack.push(node);
    index = end + 1;
  }
  return root;
}

function findFirst(node, tagName) {
  if (!node) return null;
  if (node.tagName === tagName) return node;
  for (const child of node.children || []) {
    const found = findFirst(child, tagName);
    if (found) return found;
  }
  return null;
}

export function looksLikeExternalProject(text) {
  return /<scene[\s>]|<element[\s>]/.test(String(text || ''));
}

// --- external document to native document --------------------------------

function attrText(node, name, fallback = '') {
  const value = node.getAttribute(name);
  return value == null ? fallback : value;
}

function attrNumber(node, name, fallback = 0) {
  const value = parseFloat(node.getAttribute(name));
  return Number.isFinite(value) ? value : fallback;
}

function firstChild(node, tagName) {
  return directChildren(node, tagName)[0] || null;
}

function childValueNumber(node, tagName, fallback) {
  const child = firstChild(node, tagName);
  if (!child) return fallback;
  const value = parseFloat(child.getAttribute('value'));
  return Number.isFinite(value) ? value : fallback;
}

function channelFromNode(node, componentCount = 1, fallback = [0]) {
  const frames = directChildren(node, 'kf')
    .map((frameNode) => {
      const time = parseFloat(frameNode.getAttribute('t'));
      if (Number.isNaN(time)) return null;
      const values = readNumberList(frameNode.getAttribute('v'));
      const entry = {
        time,
        value: fitVectorLength(
          values.length ? values : [0],
          componentCount,
          fallback,
        ),
      };
      const easing = mapExternalEasing(frameNode.getAttribute('e'));
      if (easing) entry.easing = easing;
      return entry;
    })
    .filter(Boolean)
    .sort((a, b) => a.time - b.time);
  const declared = readNumberList(node.getAttribute('value'));
  const starting = declared.length
    ? declared
    : frames.length
      ? frames[0].value
      : fallback;
  const native = { value: fitVectorLength(starting, componentCount, fallback) };
  if (frames.length) {
    native.keyframes = frames.map((frame) => ({
      ...frame,
      value: fitVectorLength(frame.value, componentCount, native.value),
    }));
  }
  return native;
}

function fixedNativeChannel(value) {
  return { value: value.slice() };
}

function channelForType(node, dataType, componentCounts, booleanTypes) {
  if (dataType === 'color') {
    return fixedNativeChannel(readHexColor(node.getAttribute('value')));
  }
  if (booleanTypes.has(dataType)) {
    const raw = node.getAttribute('value');
    return fixedNativeChannel([raw === 'true' || raw === '1' ? 1 : 0]);
  }
  return channelFromNode(node, componentCounts[dataType] || 1, [0]);
}

function transformFromNode(node) {
  const specs = [
    ['location', 'position', 3, [0, 0, 0]],
    ['scale', 'scale', 2, [1, 1]],
    ['rotation', 'rotation', 1, [0]],
    ['opacity', 'opacity', 1, [1]],
    ['pivot', 'pivot', 2, [0, 0]],
    ['skew', 'skew', 2, [0, 0]],
  ];
  const transform = {};
  for (const [externalName, nativeName, count, fallback] of specs) {
    const child = node ? firstChild(node, externalName) : null;
    transform[nativeName] = child
      ? channelFromNode(child, count, fallback)
      : fixedNativeChannel(fallback);
  }
  return transform;
}

function gradientFromNode(node) {
  return {
    type: attrText(node, 'type', 'linear'),
    startColor: readHexColor(node.getAttribute('startColor')),
    endColor: readHexColor(node.getAttribute('endColor')),
    start: readNumberList(node.getAttribute('start')),
    end: readNumberList(node.getAttribute('end')),
    radius: readNumberList(node.getAttribute('radius')),
    stops: directChildren(node, 'stop').map((stopNode) => ({
      position: attrNumber(stopNode, 't'),
      color: readHexColor(stopNode.getAttribute('color') || stopNode.getAttribute('value')),
    })),
  };
}

function shadowFromNode(node) {
  const colorNode = firstChild(node, 'color');
  const opacityNode = firstChild(node, 'opacity');
  const offsetValues = readNumberList(firstChild(node, 'offset')?.getAttribute('value') || '');
  const color = colorNode
    ? readHexColor(colorNode.getAttribute('value'))
    : [0, 0, 0, 1];
  const opacity = opacityNode ? parseFloat(opacityNode.getAttribute('value')) : NaN;
  if (Number.isFinite(opacity)) color[3] *= opacity;
  else if (!colorNode) color[3] = 0.5;
  return {
    enabled: node.getAttribute('enabled') !== 'false',
    direction: attrText(node, 'direction', 'outside'),
    color,
    size: childValueNumber(node, 'size', 0),
    offset: [offsetValues[0] || 0, offsetValues[1] || 0],
  };
}

function borderFromNode(node) {
  const colorNode = firstChild(node, 'color');
  return {
    direction: attrText(node, 'direction', 'outside'),
    color: colorNode ? readHexColor(colorNode.getAttribute('value')) : [1, 1, 1, 1],
    size: childValueNumber(node, 'size', 0),
  };
}

function strokePointsFromText(pointsText) {
  if (!pointsText) return [];
  const points = [];
  for (const segment of String(pointsText).split(';')) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    const numbers = trimmed.split(',').map((token) => parseFloat(token));
    if (numbers.length < 2 || !Number.isFinite(numbers[0]) || !Number.isFinite(numbers[1])) {
      continue;
    }
    points.push([numbers[0], numbers[1], Number.isFinite(numbers[2]) ? numbers[2] : 1]);
  }
  return points;
}

function effectFromNode(node) {
  return {
    id: mapExternalEffectId(node.getAttribute('id') || ''),
    applyLocally: node.getAttribute('locallyApplied') !== 'false',
    hidden: node.getAttribute('hidden') === 'true',
    properties: directChildren(node, 'property').map((propertyNode) => {
      const dataType = propertyNode.getAttribute('type');
      return {
        id: mapExternalSettingKey(propertyNode.getAttribute('name')),
        type: dataType || 'float',
        channel: channelForType(
          propertyNode,
          dataType,
          componentCounts,
          new Set(['bool']),
        ),
      };
    }),
  };
}

function layerFromNode(node) {
  const kind = TAG_TO_KIND[node.tagName] || node.tagName;
  const layer = {
    id: attrText(node, 'id'),
    kind,
    name: attrText(node, 'label'),
    startMs: attrNumber(node, 'startTime'),
    endMs: attrNumber(node, 'endTime'),
    trimStartMs: attrNumber(node, 'inTime'),
    trimEndMs: attrNumber(node, 'outTime'),
    parentId: attrText(node, 'parent'),
    hidden: node.getAttribute('hidden') === 'true',
    blendMode: node.getAttribute('blending') || node.getAttribute('blendMode') || 'normal',
    speed: attrNumber(node, 'speed', 1),
    source: nativeMediaUri(attrText(node, 'src')),
    fill: {
      mode: attrText(node, 'fillType'),
      image: nativeMediaUri(attrText(node, 'fillImage')),
      video: nativeMediaUri(attrText(node, 'fillVideo')),
      mediaScale: attrText(node, 'mediaFillMode', 'fill'),
      color: [1, 1, 1, 1],
      gradient: undefined,
    },
    shape: {
      type: mapExternalShapeId(attrText(node, 's').trim()),
      cornerRadius: 0,
      size: fixedNativeChannel([100, 100]),
      properties: {},
    },
    text: {
      content: '',
      font: attrText(node, 'font'),
      size: attrNumber(node, 'size', 18),
      align: attrText(node, 'align', 'center'),
      wrapWidth: attrNumber(node, 'wrapWidth'),
      letterSpacing: attrNumber(node, 'letterSpacing'),
      lineSpacing: attrNumber(node, 'lineSpacing', 1),
    },
    transform: transformFromNode(null),
    gain: fixedNativeChannel([1]),
    camera: {
      type: attrText(node, 'type', 'perspective'),
      fieldOfView: node.tagName === 'camera' ? 60 : 0,
      focusBlur: undefined,
      fog: undefined,
    },
    border: undefined,
    shadow: undefined,
    path: undefined,
    pathStroke: undefined,
    strokes: [],
    effects: [],
    children: [],
    composition: undefined,
    editor: undefined,
  };
  if (layer.endMs <= layer.startMs) layer.endMs = layer.startMs + 1;

  const editor = {};
  if (attrText(node, 'link')) editor.link = attrText(node, 'link');
  const mask = attrText(node, 'mask');
  if (mask) {
    editor.mask = true;
    editor.maskType = mask;
  }

  const readers = {
    content: (child) => { layer.text.content = child.textContent || ''; },
    transform: (child) => { layer.transform = transformFromNode(child); },
    fillType: (child) => {
      const declaredFill = child.getAttribute('value');
      if (declaredFill) layer.fill.mode = declaredFill;
      const colorNode = firstChild(child, 'fillColor');
      if (colorNode) layer.fill.color = readHexColor(colorNode.getAttribute('value'));
    },
    fillColor: (child) => {
      layer.fill.color = readHexColor(child.getAttribute('value'));
    },
    gradient: (child) => { layer.fill.gradient = gradientFromNode(child); },
    path: (child) => {
      layer.path = { commands: readPathElement(child).commands };
    },
    'path-stroke': (child) => { layer.pathStroke = readStrokeElement(child); },
    shadow: (child) => { layer.shadow = shadowFromNode(child); },
    border: (child) => { layer.border = borderFromNode(child); },
    effect: (child) => { layer.effects.push(effectFromNode(child)); },
    stroke: (child) => {
      if (node.tagName === 'drawing') {
        layer.strokes.push({
          color: readHexColor(child.getAttribute('color')),
          width: attrNumber(child, 'width'),
          type: attrText(child, 'type', 'pen'),
          points: strokePointsFromText(child.getAttribute('points')),
        });
      }
    },
    gain: (child) => { layer.gain = channelFromNode(child, 1, [1]); },
    fov: (child) => {
      const fieldOfView = parseFloat(child.getAttribute('value'));
      if (Number.isFinite(fieldOfView) && fieldOfView > 0) {
        layer.camera.fieldOfView = fieldOfView;
      }
    },
    'focus-blur': (child) => {
      layer.camera.focusBlur = {
        enabled: child.getAttribute('enabled') !== 'false',
        distance: childValueNumber(child, 'distance', 500),
        depthOfField: childValueNumber(child, 'depth-of-field', 100),
        strength: childValueNumber(child, 'strength', 0.5),
      };
    },
    fog: (child) => {
      const colorNode = firstChild(child, 'color');
      layer.camera.fog = {
        enabled: child.getAttribute('enabled') !== 'false',
        color: colorNode ? readHexColor(colorNode.getAttribute('value')) : [1, 1, 1, 1],
        nearZ: childValueNumber(child, 'near-z', 0),
        farZ: childValueNumber(child, 'far-z', 500),
      };
    },
    property: (child) => {
      const name = child.getAttribute('name');
      if (!name) return;
      const dataType = child.getAttribute('type') || 'float';
      const channel = channelForType(
        child,
        dataType,
        PROPERTY_COMPONENT_COUNTS,
        new Set(['bool', 'switch']),
      );
      layer.shape.properties[mapExternalSettingKey(name)] = { type: dataType, channel };
      if (name === 'size') {
        layer.shape.size = channelFromNode(child, 2, [0, 0]);
      } else if (name === 'cornerRadius') {
        layer.shape.cornerRadius = attrNumber(child, 'value');
      } else if (name === 'blendMode' || name === 'blending' || name === 'blend') {
        const blendMode = child.getAttribute('value');
        if (blendMode) layer.blendMode = blendMode;
      }
    },
    scene: (child) => { layer.composition = sceneFromNode(child); },
  };

  for (const child of directChildren(node)) {
    const reader = readers[child.tagName];
    if (reader) reader(child);
    else if (node.tagName === 'group' && LAYER_TAGS.has(child.tagName)) {
      layer.children.push(layerFromNode(child));
    }
  }
  if (Object.keys(editor).length) layer.editor = editor;
  return layer;
}

function sceneFromNode(node) {
  const document = {
    format: NATIVE_PROJECT_FORMAT,
    version: NATIVE_PROJECT_VERSION,
    title: attrText(node, 'title'),
    canvas: {
      width: attrNumber(node, 'width', 1080),
      height: attrNumber(node, 'height', 1920),
      exportWidth: attrNumber(node, 'exportWidth'),
      exportHeight: attrNumber(node, 'exportHeight'),
      background: readHexColor(node.getAttribute('bgcolor')),
    },
    timeline: {
      durationMs: attrNumber(node, 'totalTime'),
      framesPerSecond: attrNumber(node, 'fps', 30),
      bookmarks: [],
    },
    media: [],
    audio: [],
    layers: [],
  };

  for (const child of directChildren(node)) {
    if (child.tagName === 'media') {
      document.media.push({
        uri: nativeMediaUri(attrText(child, 'uri')),
        mimeType: attrText(child, 'type'),
        fileName: attrText(child, 'filename'),
        title: attrText(child, 'title'),
        durationMs: attrNumber(child, 'duration'),
        width: attrNumber(child, 'width'),
        height: attrNumber(child, 'height'),
        orientation: attrNumber(child, 'orientation'),
      });
    } else if (child.tagName === 'audio') {
      document.audio.push({
        id: attrText(child, 'id'),
        label: attrText(child, 'label'),
        source: nativeMediaUri(attrText(child, 'src')),
        startMs: attrNumber(child, 'startTime'),
        endMs: attrNumber(child, 'endTime'),
        trimStartMs: attrNumber(child, 'inTime'),
        trimEndMs: attrNumber(child, 'outTime'),
      });
      document.layers.push(layerFromNode(child));
    } else if (child.tagName === 'bookmark') {
      document.timeline.bookmarks.push(attrNumber(child, 't'));
    } else if (LAYER_TAGS.has(child.tagName)) {
      document.layers.push(layerFromNode(child));
    }
  }
  return document;
}

export function importExternalProject(xmlText, filename = '', options = {}) {
  const parsed = parseXmlDocument(xmlText);
  const sceneNode = findFirst(parsed, 'scene');
  if (sceneNode) return sceneFromNode(sceneNode);

  // A fragment without a scene element (for example a group file) becomes
  // a document with the caller's canvas and timeline settings.
  const fallback = options.fallback || {};
  const document = {
    format: NATIVE_PROJECT_FORMAT,
    version: NATIVE_PROJECT_VERSION,
    title: fallback.title || filename.replace(/\.[^.]+$/, ''),
    canvas: {
      width: fallback.width || 1080,
      height: fallback.height || 1920,
      exportWidth: fallback.exportWidth || fallback.width || 1080,
      exportHeight: fallback.exportHeight || fallback.height || 1920,
      background: [0, 0, 0, 0],
    },
    timeline: {
      durationMs: fallback.durationMs || fallback.totalTime || 10000,
      framesPerSecond: fallback.framesPerSecond || fallback.fps || 30,
      bookmarks: [],
    },
    media: [],
    audio: [],
    layers: [],
  };
  const collectLayers = (node) => {
    for (const child of directChildren(node)) {
      if (LAYER_TAGS.has(child.tagName)) document.layers.push(layerFromNode(child));
      else collectLayers(child);
    }
  };
  collectLayers(parsed);
  if (!document.layers.length) {
    throw new Error(`${filename || 'project'}: could not find a scene element.`);
  }
  return document;
}

// Open a project document of either kind: a native document is used as
// stored, an external document is translated once into the native format.
export function sceneFromImportedText(text, filename = '', options = {}) {
  const native = parseNativeProjectText(text);
  const document = native || importExternalProject(text, filename, options);
  const scene = sceneFromNativeProject(document);
  scene.filename = filename;
  if (!scene.title && filename) scene.title = filename.replace(/\.[^.]+$/, '');
  return scene;
}

export function projectDocumentFromImportedText(text, filename = '', options = {}) {
  return parseNativeProjectText(text)
    || importExternalProject(text, filename, options);
}
