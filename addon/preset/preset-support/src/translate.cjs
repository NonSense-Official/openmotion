"use strict";

// Preset support translator: external preset XML in, MotionCraft
// native project document out. This is the only module that understands
// the external schema: its element and attribute names, its effect and
// shape identifiers, its parameter names, its media URI schemes, its
// easing names, and its alpha-first hex colours. Everything it returns
// is a native document, so the editor never sees the external schema.

const {
  EXTERNAL_EFFECT_IDS,
  EXTERNAL_SHAPE_IDS,
  EFFECT_KEY_MAPS,
  SHAPE_KEY_MAPS,
  GLOBAL_KEY_MAP,
} = require('./id-map.cjs');

const NATIVE_PROJECT_FORMAT = 'motioncraft-project';
const NATIVE_PROJECT_VERSION = 2;
const NATIVE_MEDIA_SCHEME = 'motioncraft-media:';

const componentCounts = { vec2: 2, vec3: 3, vec4: 4 };

function readNumberList(value) {
  if (value == null) return [];
  const numbers = [];
  for (const piece of String(value).trim().split(/[,\s]+/)) {
    const parsed = parseFloat(piece);
    if (!Number.isNaN(parsed)) numbers.push(parsed);
  }
  return numbers;
}

// External documents write colours alpha-first (#AARRGGBB); MotionCraft
// channels are [red, green, blue, alpha] regardless of source format.
function readExternalHexColor(value) {
  if (!value) return [0, 0, 0, 1];
  let digits = String(value).trim().replace(/^#/, '');
  if (digits.length === 3) digits = [...digits].map((digit) => digit + digit).join('');
  if (digits.length === 6) digits = `ff${digits}`;
  if (digits.length !== 8) return [0, 0, 0, 1];
  const byteAt = (offset) => parseInt(digits.substr(offset, 2), 16) / 255;
  return [byteAt(2), byteAt(4), byteAt(6), byteAt(0)];
}

function fitVectorLength(values, wantedLength, fallback) {
  const fitted = new Array(wantedLength);
  for (let index = 0; index < wantedLength; index += 1) {
    fitted[index] = values[index] !== undefined
      ? values[index]
      : fallback[index] !== undefined ? fallback[index] : 0;
  }
  return fitted;
}

function directChildren(parent, tagName) {
  if (!parent || !parent.children) return [];
  const found = [];
  for (const child of parent.children) {
    if (!tagName || child.tagName === tagName) found.push(child);
  }
  return found;
}

function nativeMediaUri(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (text.startsWith(NATIVE_MEDIA_SCHEME)) return text;
  if (/^(https?:|blob:|data:|\/|\.\/)/i.test(text)) return text;
  const withoutScheme = text.replace(/^[a-z][a-z0-9+.-]*:(\/\/)?/i, '');
  return NATIVE_MEDIA_SCHEME + withoutScheme;
}

const pathTokenPattern = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;

function readPathCommands(pathData) {
  const commands = [];
  if (!pathData) return commands;
  const tokens = [];
  pathTokenPattern.lastIndex = 0;
  let match = pathTokenPattern.exec(pathData);
  while (match !== null) {
    tokens.push(match[1] ? match[1] : parseFloat(match[2]));
    match = pathTokenPattern.exec(pathData);
  }
  const argumentCounts = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 };
  let cursor = 0;
  let currentCommand = null;
  let previousKind = '';
  let pointX = 0;
  let pointY = 0;
  let subpathX = 0;
  let subpathY = 0;
  let controlX = 0;
  let controlY = 0;
  const takeNumber = () => (typeof tokens[cursor] === 'number' ? tokens[cursor++] : 0);
  const place = (relative, baseX, baseY, rawX, rawY) => [
    relative ? baseX + rawX : rawX,
    relative ? baseY + rawY : rawY
  ];
  const quadraticAsCubic = (quadX, quadY, endX, endY) => {
    commands.push([
      'C',
      pointX + (2 / 3) * (quadX - pointX),
      pointY + (2 / 3) * (quadY - pointY),
      endX + (2 / 3) * (quadX - endX),
      endY + (2 / 3) * (quadY - endY),
      endX,
      endY
    ]);
    controlX = quadX;
    controlY = quadY;
    pointX = endX;
    pointY = endY;
  };

  while (cursor < tokens.length) {
    if (typeof tokens[cursor] === 'string') {
      currentCommand = tokens[cursor++];
    } else if (currentCommand) {
      if (currentCommand === 'M') currentCommand = 'L';
      else if (currentCommand === 'm') currentCommand = 'l';
    } else {
      cursor += 1;
      continue;
    }
    const kind = currentCommand.toUpperCase();
    const relative = currentCommand !== kind;
    if (kind === 'Z') {
      commands.push(['Z']);
      pointX = subpathX;
      pointY = subpathY;
      previousKind = 'Z';
      continue;
    }
    const values = [];
    for (let index = 0; index < (argumentCounts[kind] || 0); index += 1) {
      values.push(takeNumber());
    }

    if (kind === 'M' || kind === 'L') {
      [pointX, pointY] = place(relative, pointX, pointY, values[0], values[1]);
      if (kind === 'M') {
        subpathX = pointX;
        subpathY = pointY;
      }
      commands.push([kind, pointX, pointY]);
    } else if (kind === 'H') {
      pointX = relative ? pointX + values[0] : values[0];
      commands.push(['L', pointX, pointY]);
    } else if (kind === 'V') {
      pointY = relative ? pointY + values[0] : values[0];
      commands.push(['L', pointX, pointY]);
    } else if (kind === 'C' || kind === 'S') {
      let firstX;
      let firstY;
      let secondX;
      let secondY;
      let endX;
      let endY;
      if (kind === 'C') {
        [firstX, firstY] = place(relative, pointX, pointY, values[0], values[1]);
        [secondX, secondY] = place(relative, pointX, pointY, values[2], values[3]);
        [endX, endY] = place(relative, pointX, pointY, values[4], values[5]);
      } else {
        const reflected = previousKind === 'C' || previousKind === 'S';
        firstX = reflected ? 2 * pointX - controlX : pointX;
        firstY = reflected ? 2 * pointY - controlY : pointY;
        [secondX, secondY] = place(relative, pointX, pointY, values[0], values[1]);
        [endX, endY] = place(relative, pointX, pointY, values[2], values[3]);
      }
      commands.push(['C', firstX, firstY, secondX, secondY, endX, endY]);
      controlX = secondX;
      controlY = secondY;
      pointX = endX;
      pointY = endY;
    } else if (kind === 'Q' || kind === 'T') {
      let quadX;
      let quadY;
      let endX;
      let endY;
      if (kind === 'Q') {
        [quadX, quadY] = place(relative, pointX, pointY, values[0], values[1]);
        [endX, endY] = place(relative, pointX, pointY, values[2], values[3]);
      } else {
        const reflected = previousKind === 'Q' || previousKind === 'T';
        quadX = reflected ? 2 * pointX - controlX : pointX;
        quadY = reflected ? 2 * pointY - controlY : pointY;
        [endX, endY] = place(relative, pointX, pointY, values[0], values[1]);
      }
      quadraticAsCubic(quadX, quadY, endX, endY);
    } else if (kind === 'A') {
      [pointX, pointY] = place(relative, pointX, pointY, values[5], values[6]);
      commands.push(['L', pointX, pointY]);
    }

    previousKind = kind;
    if (kind !== 'C' && kind !== 'S' && kind !== 'Q' && kind !== 'T') {
      controlX = pointX;
      controlY = pointY;
    }
  }
  return commands;
}

function pathBounds(commands) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  let pointX = 0;
  let pointY = 0;
  const widen = (x, y) => {
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  };
  for (const command of commands) {
    if (command[0] === 'M' || command[0] === 'L') {
      widen(command[1], command[2]);
      pointX = command[1];
      pointY = command[2];
    } else if (command[0] === 'C') {
      for (let sample = 0; sample <= 16; sample += 1) {
        const t = sample / 16;
        const rest = 1 - t;
        const x = rest * rest * rest * pointX
          + 3 * rest * rest * t * command[1]
          + 3 * rest * t * t * command[3]
          + t * t * t * command[5];
        const y = rest * rest * rest * pointY
          + 3 * rest * rest * t * command[2]
          + 3 * rest * t * t * command[4]
          + t * t * t * command[6];
        widen(x, y);
      }
      pointX = command[5];
      pointY = command[6];
    }
  }
  if (!(left <= right)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, cx: 0, cy: 0, hx: 1, hy: 1, w: 2, h: 2 };
  }
  const width = right - left;
  const height = bottom - top;
  return {
    minX: left,
    minY: top,
    maxX: right,
    maxY: bottom,
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
    hx: width / 2,
    hy: height / 2,
    w: width,
    h: height
  };
}

function readPathElement(element) {
  const commands = readPathCommands(element.getAttribute('d'));
  return { commands, bounds: pathBounds(commands) };
}

function readStrokeElement(element) {
  const colorElement = directChildren(element, 'color')[0];
  const sizeElement = directChildren(element, 'size')[0];
  return {
    enabled: element.getAttribute('enabled') !== 'false',
    direction: element.getAttribute('direction') || 'centered',
    cap: element.getAttribute('cap') || 'round',
    endSize: parseFloat(element.getAttribute('end-size')) || 1,
    color: readExternalHexColor(colorElement ? colorElement.getAttribute('value') : null),
    size: parseFloat(sizeElement ? sizeElement.getAttribute('value') : '') || 0
  };
}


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

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unknown';
}

function lookupId(table, alias) {
  if (!alias) return null;
  if (table[alias]) return table[alias];
  const parts = alias.split('.');
  for (let start = 1; start < parts.length; start += 1) {
    const suffix = parts.slice(start).join('.');
    if (table[suffix]) return table[suffix];
  }
  return null;
}

function mapExternalEffectId(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (EXTERNAL_EFFECT_IDS[text]) return EXTERNAL_EFFECT_IDS[text];
  if (/^motioncraft\.effect\.[a-z]/.test(text)) return text;
  const alias = text.replace(/^com\.[^.]+\./, '');
  const mapped = lookupId(EXTERNAL_EFFECT_IDS, alias)
    || lookupId(EXTERNAL_EFFECT_IDS, text);
  if (mapped) return mapped;
  return `motioncraft.effect.unknown-${slugify(text.split('.').pop())}`;
}

function mapExternalShapeId(value) {
  const text = String(value || '').trim();
  if (!text || text === 'vector') return text;
  if (EXTERNAL_SHAPE_IDS[text]) return EXTERNAL_SHAPE_IDS[text];
  if (/^motioncraft\.shape\.[a-z]/.test(text)) return text;
  const alias = text
    .replace(/^\./, '')
    .replace(/^com\.[^.]+\.shapes\./, '')
    .replace(/^shapes\./, '');
  const mapped = lookupId(EXTERNAL_SHAPE_IDS, alias)
    || lookupId(EXTERNAL_SHAPE_IDS, text.replace(/^\./, ''));
  if (mapped) return mapped;
  return `motioncraft.shape.unknown-${slugify(alias.split('.').pop())}`;
}

// External parameter names become the label-synced MotionCraft keys of
// the owning effect or shape; names the definition does not declare
// fall back to the unambiguous global table.
function mapExternalSettingKey(value, ownerId) {
  const text = String(value || '');
  const perOwner = (EFFECT_KEY_MAPS[ownerId] || SHAPE_KEY_MAPS[ownerId] || {});
  return perOwner[text] || GLOBAL_KEY_MAP[text] || text;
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

function mapExternalEasing(value) {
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
  const reversed = rest[0] === 'reverse';
  // A reversed easing is 1 - base(1 - t). Elastic and bounce have
  // dedicated native reverse names (handled above); a reversed cubic
  // bezier is the same curve with mirrored handles; every other kind
  // keeps an explicit reverse prefix the native curve reader applies.
  if (reversed && name === 'bezier' && numbers.length >= 4) {
    const [x1, y1, x2, y2] = numbers.map(parseFloat);
    const mirrored = [1 - x2, 1 - y2, 1 - x1, 1 - y1, ...numbers.slice(4)];
    return [local ? 'local' : '', name, ...mirrored].filter(Boolean).join(' ');
  }
  if (reversed && name !== 'spring-reverse' && name !== 'bounce-reverse'
      && name !== 'linear') {
    return [local ? 'local' : '', 'reverse', name, ...numbers]
      .filter(Boolean).join(' ');
  }
  return [local ? 'local' : '', name, ...numbers].filter(Boolean).join(' ');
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

function parseXmlDocument(xmlText) {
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

function looksLikeExternalProject(text) {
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

function channelFromNode(node, componentCount = 1, fallback = [0], layerDurationSeconds = 0) {
  const frames = directChildren(node, 'kf')
    .map((frameNode) => {
      const time = parseFloat(frameNode.getAttribute('t'));
      if (Number.isNaN(time)) return null;
      const values = readNumberList(frameNode.getAttribute('v'));
      const entry = {
        time: time * layerDurationSeconds,
        value: fitVectorLength(
          values.length ? values : [0],
          componentCount,
          fallback,
        ),
      };
      const easing = mapExternalEasing(frameNode.getAttribute('e'));
      if (easing) entry.easing = easing;
      const smoothing = frameNode.getAttribute('s');
      if (smoothing && smoothing !== 'none') entry.smoothing = smoothing;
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

function keyframesFromNode(node, layerDurationSeconds, readValue) {
  return directChildren(node, 'kf')
    .map((frameNode) => {
      const time = parseFloat(frameNode.getAttribute('t'));
      if (Number.isNaN(time)) return null;
      const entry = {
        time: time * layerDurationSeconds,
        value: readValue(frameNode.getAttribute('v')),
      };
      const easing = mapExternalEasing(frameNode.getAttribute('e'));
      if (easing) entry.easing = easing;
      const smoothing = frameNode.getAttribute('s');
      if (smoothing && smoothing !== 'none') entry.smoothing = smoothing;
      return entry;
    })
    .filter(Boolean)
    .sort((a, b) => a.time - b.time);
}

// Colour keyframe values arrive either as alpha-first hex or as a
// numeric channel list; both become [red, green, blue, alpha].
function readColorValue(value) {
  const text = String(value || '').trim();
  if (text.startsWith('#')) return readExternalHexColor(text);
  const numbers = readNumberList(text);
  return numbers.length ? fitVectorLength(numbers, 4, [0, 0, 0, 1]) : [0, 0, 0, 1];
}

function colorChannelFromNode(node, layerDurationSeconds = 0) {
  const channel = { value: readColorValue(node.getAttribute('value')) };
  const keyframes = keyframesFromNode(node, layerDurationSeconds, readColorValue);
  if (keyframes.length) channel.keyframes = keyframes;
  return channel;
}

function channelForType(node, dataType, componentCounts, booleanTypes, layerDurationSeconds = 0) {
  if (dataType === 'color') {
    return colorChannelFromNode(node, layerDurationSeconds);
  }
  if (booleanTypes.has(dataType)) {
    const readBoolean = (raw) => [raw === 'true' || raw === '1' ? 1 : 0];
    const channel = { value: readBoolean(node.getAttribute('value')) };
    const keyframes = keyframesFromNode(node, layerDurationSeconds, readBoolean);
    if (keyframes.length) channel.keyframes = keyframes;
    return channel;
  }
  return channelFromNode(node, componentCounts[dataType] || 1, [0], layerDurationSeconds);
}

function transformFromNode(node, layerDurationSeconds = 0) {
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
      ? channelFromNode(child, count, fallback, layerDurationSeconds)
      : fixedNativeChannel(fallback);
  }
  return transform;
}

function gradientFromNode(node) {
  return {
    type: attrText(node, 'type', 'linear'),
    startColor: readExternalHexColor(node.getAttribute('startColor')),
    endColor: readExternalHexColor(node.getAttribute('endColor')),
    start: readNumberList(node.getAttribute('start')),
    end: readNumberList(node.getAttribute('end')),
    radius: readNumberList(node.getAttribute('radius')),
    stops: directChildren(node, 'stop').map((stopNode) => ({
      position: attrNumber(stopNode, 't'),
      color: readExternalHexColor(stopNode.getAttribute('color') || stopNode.getAttribute('value')),
    })),
  };
}

function shadowFromNode(node) {
  const colorNode = firstChild(node, 'color');
  const opacityNode = firstChild(node, 'opacity');
  const offsetValues = readNumberList(firstChild(node, 'offset')?.getAttribute('value') || '');
  const color = colorNode
    ? readExternalHexColor(colorNode.getAttribute('value'))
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
    color: colorNode ? readExternalHexColor(colorNode.getAttribute('value')) : [1, 1, 1, 1],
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

function effectFromNode(node, layerDurationSeconds = 0) {
  const effectId = mapExternalEffectId(node.getAttribute('id') || '');
  return {
    id: effectId,
    applyLocally: node.getAttribute('locallyApplied') !== 'false',
    hidden: node.getAttribute('hidden') === 'true',
    properties: directChildren(node, 'property').map((propertyNode) => {
      const dataType = propertyNode.getAttribute('type');
      return {
        id: mapExternalSettingKey(propertyNode.getAttribute('name'), effectId),
        type: dataType || 'float',
        channel: channelForType(
          propertyNode,
          dataType,
          componentCounts,
          new Set(['bool']),
          layerDurationSeconds,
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
  const layerDurationSeconds = (layer.endMs - layer.startMs) / 1000;

  const editor = {};
  if (attrText(node, 'link')) editor.link = attrText(node, 'link');
  const mask = attrText(node, 'mask');
  if (mask) {
    editor.mask = true;
    editor.maskType = mask;
  }

  const readers = {
    content: (child) => { layer.text.content = child.textContent || ''; },
    transform: (child) => { layer.transform = transformFromNode(child, layerDurationSeconds); },
    fillType: (child) => {
      const declaredFill = child.getAttribute('value');
      if (declaredFill) layer.fill.mode = declaredFill;
      const colorNode = firstChild(child, 'fillColor');
      if (colorNode) readers.fillColor(colorNode);
    },
    fillColor: (child) => {
      const channel = colorChannelFromNode(child, layerDurationSeconds);
      layer.fill.color = channel.value;
      if (channel.keyframes) {
        layer.keyable = { ...(layer.keyable || {}), fillColor: channel };
      }
    },
    gradient: (child) => { layer.fill.gradient = gradientFromNode(child); },
    path: (child) => {
      layer.path = { commands: readPathElement(child).commands };
    },
    'path-stroke': (child) => { layer.pathStroke = readStrokeElement(child); },
    shadow: (child) => {
      layer.shadow = shadowFromNode(child);
      const sizeNode = firstChild(child, 'size');
      if (sizeNode && directChildren(sizeNode, 'kf').length) {
        layer.keyable = {
          ...(layer.keyable || {}),
          shadow: channelFromNode(sizeNode, 1, [layer.shadow.size], layerDurationSeconds),
        };
      }
    },
    border: (child) => {
      layer.border = borderFromNode(child);
      const sizeNode = firstChild(child, 'size');
      if (sizeNode && directChildren(sizeNode, 'kf').length) {
        layer.keyable = {
          ...(layer.keyable || {}),
          stroke: channelFromNode(sizeNode, 1, [layer.border.size], layerDurationSeconds),
        };
      }
    },
    effect: (child) => { layer.effects.push(effectFromNode(child, layerDurationSeconds)); },
    stroke: (child) => {
      if (node.tagName === 'drawing') {
        layer.strokes.push({
          color: readExternalHexColor(child.getAttribute('color')),
          width: attrNumber(child, 'width'),
          type: attrText(child, 'type', 'pen'),
          points: strokePointsFromText(child.getAttribute('points')),
        });
      }
    },
    speedMap: (child) => {
      // Speed keyframes sit on the source timeline: t is a
      // source position in milliseconds (not a layer fraction
      // like every other keyframe), v is the playback speed at
      // that position, and the segment easing is linear or
      // cubic bezier. A single keyframe is written as the
      // scalar speed attribute instead of this element.
      const keyframes = directChildren(child, 'kf')
        .map((frameNode) => {
          const sourceMs = parseFloat(frameNode.getAttribute('t'));
          const speed = parseFloat(frameNode.getAttribute('v'));
          if (!Number.isFinite(sourceMs) || !Number.isFinite(speed)) return null;
          const entry = { sourceMs, speed };
          const easing = mapExternalEasing(frameNode.getAttribute('e'));
          if (easing && easing !== 'linear') entry.easing = easing;
          return entry;
        })
        .filter(Boolean)
        .sort((a, b) => a.sourceMs - b.sourceMs);
      if (keyframes.length > 1) layer.speedMap = { keyframes };
      else if (keyframes.length === 1) layer.speed = keyframes[0].speed;
    },
    gain: (child) => { layer.gain = channelFromNode(child, 1, [1], layerDurationSeconds); },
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
        color: colorNode ? readExternalHexColor(colorNode.getAttribute('value')) : [1, 1, 1, 1],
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
        layerDurationSeconds,
      );
      layer.shape.properties[mapExternalSettingKey(name, layer.shape.type)] = { type: dataType, channel };
      if (name === 'size') {
        layer.shape.size = channelFromNode(child, 2, [0, 0], layerDurationSeconds);
      } else if (name === 'cornerRadius') {
        layer.shape.cornerRadius = attrNumber(child, 'value');
        if (directChildren(child, 'kf').length) {
          layer.keyable = {
            ...(layer.keyable || {}),
            cornerRadius: channelFromNode(
              child, 1, [layer.shape.cornerRadius], layerDurationSeconds,
            ),
          };
        }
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
      exportWidth: attrNumber(node, 'exportWidth') || attrNumber(node, 'width', 1080),
      exportHeight: attrNumber(node, 'exportHeight') || attrNumber(node, 'height', 1920),
      background: readExternalHexColor(node.getAttribute('bgcolor')),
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
        // External media duration is in microseconds (a 27.456s clip
        // is written as 27456006); native durationMs is milliseconds.
        durationMs: attrNumber(child, 'duration') / 1000,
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

function importExternalProject(xmlText, filename = '', options = {}) {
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


module.exports = {
  importExternalProject,
  mapExternalEffectId,
  mapExternalShapeId,
  mapExternalSettingKey,
  mapExternalEasing,
  looksLikeExternalProject,
};
