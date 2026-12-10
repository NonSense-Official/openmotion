import {
  VECTOR_COMPONENT_COUNTS,
  parseNumberList,
  parseHexColor,
  parseEasingExpression,
  resolveEasingFunction,
  normalizeVectorComponents,
  getDirectChildElements,
  parsePathElement,
  parsePathStrokeElement
} from './easing.js';

const PROPERTY_COMPONENT_COUNTS = {
  ...VECTOR_COMPONENT_COUNTS,
  point: 2,
  size: 2,
  offset: 2
};

const SUPPORTED_LAYER_TAGS = new Set([
  'shape',
  'embedScene',
  'group',
  'text',
  'nullobj',
  'camera',
  'audio',
  'drawing'
]);

const POINT_LIKE_TYPES = new Set(['point', 'vec2', 'size', 'offset']);

function attributeText(node, name, fallback = '') {
  return node.getAttribute(name) || fallback;
}

function attributeNumber(node, name, fallback = 0) {
  return parseFloat(node.getAttribute(name)) || fallback;
}

function firstChildNamed(node, tagName) {
  return getDirectChildElements(node, tagName)[0];
}

function childValueNumber(node, tagName, fallback) {
  const child = firstChildNamed(node, tagName);
  return child ? parseFloat(child.getAttribute('value')) || fallback : fallback;
}

function fixedChannel(value) {
  return { value, kfs: [] };
}

function booleanChannel(rawValue) {
  return fixedChannel([rawValue === 'true' || rawValue === '1' ? 1 : 0]);
}

function parseShadowElement(shadowNode) {
  const colorNode = firstChildNamed(shadowNode, 'color');
  const opacityNode = firstChildNamed(shadowNode, 'opacity');
  const offsetValues = parseNumberList(firstChildNamed(shadowNode, 'offset')?.getAttribute('value') || '');
  const opacity = opacityNode ? parseFloat(opacityNode.getAttribute('value')) : NaN;
  const color = colorNode ? parseHexColor(colorNode.getAttribute('value')) : [0, 0, 0, 1];

  if (Number.isFinite(opacity)) {
    color[3] *= opacity;
  } else if (!colorNode) {
    color[3] = 0.5;
  }

  return {
    enabled: shadowNode.getAttribute('enabled') !== 'false',
    direction: attributeText(shadowNode, 'direction', 'outside'),
    color,
    size: childValueNumber(shadowNode, 'size', 0),
    offset: [offsetValues[0] || 0, offsetValues[1] || 0]
  };
}

function readKeyframes(propertyNode) {
  const frames = [];
  for (const frameNode of getDirectChildElements(propertyNode, 'kf')) {
    const time = parseFloat(frameNode.getAttribute('t'));
    if (Number.isNaN(time)) continue;
    const values = parseNumberList(frameNode.getAttribute('v'));
    const easingText = frameNode.getAttribute('e') || null;
    frames.push({
      t: time,
      v: values.length ? values : [0],
      e: easingText,
      easing: parseEasingExpression(easingText)
    });
  }
  return frames.sort((earlier, later) => earlier.t - later.t);
}

function parseAnimatedChannel(propertyNode, componentCount = 1, defaultValue = [0]) {
  const frames = readKeyframes(propertyNode);
  const declaredValues = parseNumberList(propertyNode.getAttribute('value'));
  const startingValues = declaredValues.length
    ? declaredValues
    : frames.length
      ? frames[0].v.slice()
      : defaultValue.slice();
  const baseValue = normalizeVectorComponents(startingValues, componentCount, defaultValue);

  return {
    value: baseValue,
    kfs: frames.map(frame => ({
      ...frame,
      v: normalizeVectorComponents(frame.v, componentCount, baseValue)
    }))
  };
}

function copyFrameValues(values, destination) {
  values.forEach((value, index) => {
    destination[index] = value;
  });
  return destination;
}

function evaluateChannelInto(channel, timeNorm, outBuffer = [0, 0, 0, 0]) {
  if (!channel) {
    outBuffer[0] = 0;
    return outBuffer;
  }

  const frames = channel.kfs;
  if (!frames?.length) {
    return copyFrameValues(channel.value, outBuffer);
  }

  if (timeNorm <= frames[0].t) {
    return copyFrameValues(frames[0].v, outBuffer);
  }
  if (timeNorm >= frames[frames.length - 1].t) {
    return copyFrameValues(frames[frames.length - 1].v, outBuffer);
  }

  const segmentIndex = frames
    .slice(0, -1)
    .findIndex((frame, index) => timeNorm >= frame.t && timeNorm <= frames[index + 1].t);
  if (segmentIndex < 0) {
    return copyFrameValues(frames[0].v, outBuffer);
  }
  const startFrame = frames[segmentIndex];
  const endFrame = frames[segmentIndex + 1];
  const span = endFrame.t - startFrame.t;
  let blend = span > 1e-9 ? (timeNorm - startFrame.t) / span : 1;
  const easing = resolveEasingFunction(endFrame.e);
  if (easing) blend = easing(blend);

  startFrame.v.forEach((startValue, index) => {
    const endValue = endFrame.v[index] ?? startValue;
    outBuffer[index] = startValue + (endValue - startValue) * blend;
  });
  return outBuffer;
}

function evaluateChannel(channel, timeNorm) {
  return evaluateChannelInto(channel, timeNorm, []);
}

function evaluateScalarChannel(channel, timeNorm) {
  return evaluateChannel(channel, timeNorm)[0];
}

function channelForDeclaredType(node, dataType, componentCounts, booleanTypes) {
  if (dataType === 'color') {
    return fixedChannel(parseHexColor(node.getAttribute('value')));
  }
  if (booleanTypes.has(dataType)) {
    return booleanChannel(node.getAttribute('value'));
  }
  return parseAnimatedChannel(node, componentCounts[dataType] || 1, [0]);
}

function parseEffectElement(effectNode) {
  const params = getDirectChildElements(effectNode, 'property').map(propertyNode => {
    const dataType = propertyNode.getAttribute('type');
    return {
      id: propertyNode.getAttribute('name'),
      dataType,
      channel: channelForDeclaredType(
        propertyNode,
        dataType,
        VECTOR_COMPONENT_COUNTS,
        new Set(['bool'])
      )
    };
  });
  const effectId = effectNode.getAttribute('id') || '';

  return {
    id: effectId,
    shortId: effectId.split('.').pop(),
    locallyApplied: effectNode.getAttribute('locallyApplied') !== 'false',
    hidden: effectNode.getAttribute('hidden') === 'true',
    params
  };
}

function parseShapePropertyElement(propertyNode) {
  const dataType = propertyNode.getAttribute('type') || 'float';
  return {
    dataType,
    channel: channelForDeclaredType(
      propertyNode,
      dataType,
      PROPERTY_COMPONENT_COUNTS,
      new Set(['bool', 'switch'])
    )
  };
}

function parseStrokePoints(pointsText) {
  if (!pointsText) return [];
  const points = [];
  for (const segment of String(pointsText).split(';')) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    const numbers = trimmed.split(',').map(token => parseFloat(token));
    if (numbers.length < 2 || !Number.isFinite(numbers[0]) || !Number.isFinite(numbers[1])) continue;
    points.push([numbers[0], numbers[1], Number.isFinite(numbers[2]) ? numbers[2] : 1]);
  }
  return points;
}

function parseStrokeElement(strokeNode) {
  return {
    color: parseHexColor(strokeNode.getAttribute('color')),
    width: attributeNumber(strokeNode, 'width'),
    type: attributeText(strokeNode, 'type', 'pen'),
    points: parseStrokePoints(strokeNode.getAttribute('points'))
  };
}

function computeDrawingBounds(layer) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;

  for (const stroke of layer.strokes || []) {
    const reach = Math.max(0, stroke.width || 0) / 2;
    for (const [x, y] of stroke.points) {
      left = Math.min(left, x - reach);
      right = Math.max(right, x + reach);
      top = Math.min(top, y - reach);
      bottom = Math.max(bottom, y + reach);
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

function findActiveCamera(scene, timeMs) {
  const layers = scene?.layers || [];
  for (let index = layers.length - 1; index >= 0; index--) {
    const layer = layers[index];
    if (layer.tag === 'camera' && timeMs >= layer.startTime && timeMs <= layer.endTime) {
      return { camera: layer, index };
    }
  }
  return null;
}

const TRANSFORM_CHANNELS = [
  ['location', 3, [0, 0, 0]],
  ['scale', 2, [1, 1]],
  ['rotation', 1, [0]],
  ['opacity', 1, [1]],
  ['pivot', 2, [0, 0]],
  ['skew', 2, [0, 0]]
];

function restingTransform(includePivotAndSkew) {
  const channels = includePivotAndSkew ? TRANSFORM_CHANNELS : TRANSFORM_CHANNELS.slice(0, 4);
  return Object.fromEntries(
    channels.map(([name, , fallback]) => [name, fixedChannel(fallback.slice())])
  );
}

function parseTransformElement(transformNode) {
  const transform = restingTransform(true);
  if (!transformNode) return transform;

  const specs = new Map(TRANSFORM_CHANNELS.map(([name, count, fallback]) => [name, { count, fallback }]));
  for (const child of getDirectChildElements(transformNode)) {
    const spec = specs.get(child.tagName);
    if (spec) {
      transform[child.tagName] = parseAnimatedChannel(child, spec.count, spec.fallback);
    }
  }
  return transform;
}

function parseGradientElement(gradientNode) {
  if (!gradientNode) return null;
  return {
    type: attributeText(gradientNode, 'type', 'linear'),
    startColor: parseHexColor(gradientNode.getAttribute('startColor')),
    endColor: parseHexColor(gradientNode.getAttribute('endColor')),
    start: parseNumberList(gradientNode.getAttribute('start')),
    end: parseNumberList(gradientNode.getAttribute('end')),
    radius: parseNumberList(gradientNode.getAttribute('radius')),
    stops: getDirectChildElements(gradientNode, 'stop').map(stopNode => ({
      t: attributeNumber(stopNode, 't'),
      color: parseHexColor(stopNode.getAttribute('color') || stopNode.getAttribute('value'))
    }))
  };
}

function serializeXmlNode(node) {
  if (!node) return '';
  if (typeof node.outerHTML === 'string') return node.outerHTML;

  const attributes = Object.entries(node.attributes || {})
    .map(([name, value]) => ` ${name}="${String(value).replace(/"/g, '&quot;')}"`)
    .join('');
  const tagName = node.tagName || 'node';
  const innerMarkup = (node.children || []).map(serializeXmlNode).join('');
  const text = node.textContent ? node.textContent.trim() : '';
  return innerMarkup || text
    ? `<${tagName}${attributes}>${innerMarkup}${text}</${tagName}>`
    : `<${tagName}${attributes} />`;
}

function collectActiveAudioLayers(scene, timeMs) {
  if (!scene?.layers) return [];
  const time = Number(timeMs) || 0;
  return scene.layers.filter(
    layer => layer.tag === 'audio' && time >= layer.startTime && time < layer.endTime
  );
}

function evaluateLayerGain(layer, timeMs) {
  const carriesAudio = layer && (layer.tag === 'audio' || layer.tag === 'video' || layer.fillType === 'media');
  if (!carriesAudio) return 0;

  const time = Number(timeMs) || 0;
  if (time < layer.startTime || time >= layer.endTime) return 0;

  const duration = layer.endTime - layer.startTime;
  const progress = duration > 0
    ? Math.max(0, Math.min(1, (time - layer.startTime) / duration))
    : 0;
  const gain = evaluateScalarChannel(layer.gain, progress);
  return Math.max(0, Math.min(5, Number.isFinite(gain) ? gain : 1));
}

function blankLayer(layerNode) {
  return {
    tag: layerNode.tagName,
    id: attributeText(layerNode, 'id'),
    label: attributeText(layerNode, 'label'),
    startTime: attributeNumber(layerNode, 'startTime'),
    endTime: attributeNumber(layerNode, 'endTime'),
    inTime: attributeNumber(layerNode, 'inTime'),
    outTime: attributeNumber(layerNode, 'outTime'),
    src: attributeText(layerNode, 'src'),
    fillType: attributeText(layerNode, 'fillType'),
    fillImage: attributeText(layerNode, 'fillImage'),
    fillVideo: attributeText(layerNode, 'fillVideo'),
    mediaFillMode: attributeText(layerNode, 'mediaFillMode', 'fill'),
    hidden: layerNode.getAttribute('hidden') === 'true',
    shapeType: (layerNode.getAttribute('s') || '').trim(),
    cornerRadius: 0,
    shapeProps: {},
    strokes: [],
    cameraType: attributeText(layerNode, 'type', 'perspective'),
    fov: layerNode.tagName === 'camera' ? 60 : 0,
    parentId: attributeText(layerNode, 'parent'),
    parentLayer: null,
    blendMode: layerNode.getAttribute('blending') || layerNode.getAttribute('blendMode') || 'normal',
    speed: attributeNumber(layerNode, 'speed', 1),
    gain: fixedChannel([1]),
    sourceXml: serializeXmlNode(layerNode),
    link: attributeText(layerNode, 'link'),
    fontSize: attributeNumber(layerNode, 'size', 18),
    font: attributeText(layerNode, 'font'),
    wrapWidth: attributeNumber(layerNode, 'wrapWidth'),
    align: attributeText(layerNode, 'align', 'center'),
    letterSpacing: attributeNumber(layerNode, 'letterSpacing'),
    lineSpacing: attributeNumber(layerNode, 'lineSpacing', 1),
    textContent: '',
    transform: restingTransform(false),
    fillColor: [1, 1, 1, 1],
    gradient: null,
    path: null,
    pathStroke: null,
    shadow: null,
    size: fixedChannel([100, 100]),
    effects: [],
    children: [],
    scene: null
  };
}

function readBorder(borderNode) {
  const colorNode = firstChildNamed(borderNode, 'color');
  return {
    direction: attributeText(borderNode, 'direction', 'outside'),
    color: colorNode ? parseHexColor(colorNode.getAttribute('value')) : [1, 1, 1, 1],
    size: childValueNumber(borderNode, 'size', 0)
  };
}

function readFocusBlur(node) {
  return {
    enabled: node.getAttribute('enabled') !== 'false',
    distance: childValueNumber(node, 'distance', 500),
    depthOfField: childValueNumber(node, 'depth-of-field', 100),
    strength: childValueNumber(node, 'strength', 0.5)
  };
}

function readFog(node) {
  const colorNode = firstChildNamed(node, 'color');
  return {
    enabled: node.getAttribute('enabled') !== 'false',
    color: colorNode ? parseHexColor(colorNode.getAttribute('value')) : [1, 1, 1, 1],
    nearZ: childValueNumber(node, 'near-z', 0),
    farZ: childValueNumber(node, 'far-z', 500)
  };
}

function applyLayerProperty(layer, propertyNode) {
  const name = propertyNode.getAttribute('name');
  if (name === 'size') {
    layer.size = parseAnimatedChannel(propertyNode, 2, [0, 0]);
  } else if (name === 'cornerRadius') {
    layer.cornerRadius = attributeNumber(propertyNode, 'value');
  } else if (name === 'startAngle') {
    layer.startAngle = parseAnimatedChannel(propertyNode, 1, [0]);
  } else if (name === 'endAngle') {
    layer.endAngle = parseAnimatedChannel(propertyNode, 1, [360]);
  } else if (name === 'blendMode' || name === 'blending' || name === 'blend') {
    const blendMode = propertyNode.getAttribute('value');
    if (blendMode) layer.blendMode = blendMode;
  }
  if (name) {
    layer.shapeProps[name] = parseShapePropertyElement(propertyNode);
  }
}

function parseLayerElement(layerNode) {
  const layer = blankLayer(layerNode);
  if (layer.endTime <= layer.startTime) {
    layer.endTime = layer.startTime + 1;
  }

  const readers = {
    content: node => { layer.textContent = node.textContent || ''; },
    transform: node => { layer.transform = parseTransformElement(node); },
    fillType: node => {
      const declaredFill = node.getAttribute('value');
      if (declaredFill) layer.fillType = declaredFill;
      const colorNode = firstChildNamed(node, 'fillColor');
      if (colorNode) layer.fillColor = parseHexColor(colorNode.getAttribute('value'));
    },
    fillColor: node => { layer.fillColor = parseHexColor(node.getAttribute('value')); },
    gradient: node => { layer.gradient = parseGradientElement(node); },
    path: node => { layer.path = parsePathElement(node); },
    'path-stroke': node => { layer.pathStroke = parsePathStrokeElement(node); },
    shadow: node => { layer.shadow = parseShadowElement(node); },
    border: node => { layer.border = readBorder(node); },
    effect: node => { layer.effects.push(parseEffectElement(node)); },
    stroke: node => {
      if (layer.tag === 'drawing') layer.strokes.push(parseStrokeElement(node));
    },
    gain: node => { layer.gain = parseAnimatedChannel(node, 1, [1]); },
    fov: node => {
      const fieldOfView = parseFloat(node.getAttribute('value'));
      if (Number.isFinite(fieldOfView) && fieldOfView > 0) layer.fov = fieldOfView;
    },
    'focus-blur': node => { layer.focusBlur = readFocusBlur(node); },
    fog: node => { layer.fog = readFog(node); },
    property: node => applyLayerProperty(layer, node),
    scene: node => { layer.scene = parseSceneElement(node); }
  };

  for (const child of getDirectChildElements(layerNode)) {
    const reader = readers[child.tagName];
    if (reader) {
      reader(child);
    } else if (layer.tag === 'group' && SUPPORTED_LAYER_TAGS.has(child.tagName)) {
      layer.children.push(parseLayerElement(child));
    }
  }
  return layer;
}

function attachMediaMetadataToLayers(scene) {
  if (!scene || !Array.isArray(scene.media)) return scene;

  const mediaLookup = new Map();
  for (const item of scene.media) {
    for (const key of [item.uri, item.filename, item.title]) {
      if (key) mediaLookup.set(key, item);
    }
  }

  const visitScene = container => {
    if (!container || !Array.isArray(container.layers)) return;
    for (const layer of container.layers) {
      const mediaKey = layer.fillVideo || layer.fillImage || '';
      const mediaItem = mediaKey ? mediaLookup.get(mediaKey) : null;
      if (mediaItem) {
        layer.mediaNativeWidth = mediaItem.width || 0;
        layer.mediaNativeHeight = mediaItem.height || 0;
        layer.mediaOrientation = (((Number(mediaItem.orientation) || 0) % 360) + 360) % 360;
      }
      if (layer.scene) visitScene(layer.scene);
    }
  };

  visitScene(scene);
  return scene;
}

function readMediaEntry(node) {
  return {
    uri: attributeText(node, 'uri'),
    type: attributeText(node, 'type'),
    filename: attributeText(node, 'filename'),
    title: attributeText(node, 'title'),
    duration: attributeNumber(node, 'duration'),
    width: attributeNumber(node, 'width'),
    height: attributeNumber(node, 'height'),
    orientation: attributeNumber(node, 'orientation')
  };
}

function readAudioEntry(node) {
  return {
    id: attributeText(node, 'id'),
    label: attributeText(node, 'label'),
    src: attributeText(node, 'src'),
    startTime: attributeNumber(node, 'startTime'),
    endTime: attributeNumber(node, 'endTime'),
    inTime: attributeNumber(node, 'inTime'),
    outTime: attributeNumber(node, 'outTime')
  };
}

function parseSceneElement(sceneNode) {
  const scene = {
    title: attributeText(sceneNode, 'title'),
    width: attributeNumber(sceneNode, 'width', 1080),
    height: attributeNumber(sceneNode, 'height', 1920),
    totalTime: attributeNumber(sceneNode, 'totalTime'),
    fps: attributeNumber(sceneNode, 'fps', 30),
    bgcolor: parseHexColor(sceneNode.getAttribute('bgcolor')),
    exportWidth: attributeNumber(sceneNode, 'exportWidth'),
    exportHeight: attributeNumber(sceneNode, 'exportHeight'),
    precompose: attributeText(sceneNode, 'precompose'),
    media: [],
    audio: [],
    bookmarks: [],
    layers: []
  };

  for (const child of getDirectChildElements(sceneNode)) {
    if (child.tagName === 'media') {
      scene.media.push(readMediaEntry(child));
    } else if (child.tagName === 'audio') {
      scene.audio.push(readAudioEntry(child));
      scene.layers.push(parseLayerElement(child));
    } else if (child.tagName === 'bookmark') {
      scene.bookmarks.push(attributeNumber(child, 't'));
    } else if (SUPPORTED_LAYER_TAGS.has(child.tagName)) {
      scene.layers.push(parseLayerElement(child));
    }
  }

  attachMediaMetadataToLayers(scene);
  return scene;
}

function indexSceneHierarchy(scene) {
  const layerById = new Map();

  const collectIds = container => {
    for (const layer of container.layers || []) {
      if (layer.id) layerById.set(layer.id, layer);
      collectIds(layer);
      if (layer.scene) collectIds(layer.scene);
    }
  };
  collectIds(scene);

  const linkParents = container => {
    for (const layer of container.layers || []) {
      const parent = layer.parentId ? layerById.get(layer.parentId) : null;
      layer.parentLayer = parent && parent !== layer ? parent : null;
      linkParents(layer);
      if (layer.scene) linkParents(layer.scene);
    }
  };
  linkParents(scene);

  for (const layer of layerById.values()) {
    let depth = 0;
    let ancestor = layer.parentLayer;
    while (ancestor && depth++ < 64) {
      if (ancestor === layer) {
        layer.parentLayer = null;
        break;
      }
      ancestor = ancestor.parentLayer;
    }
  }

  scene.layerById = layerById;
  return layerById;
}

function loadXmlRoot(xmlText, filename, rootTag, invalidMessage) {
  const documentNode = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (documentNode.getElementsByTagName('parsererror').length) {
    throw new Error(filename + invalidMessage);
  }
  let root = documentNode.documentElement;
  if (!root || root.tagName !== rootTag) {
    root = documentNode.getElementsByTagName(rootTag)[0];
  }
  if (!root) {
    throw new Error(filename + ': tidak menemukan elemen <' + rootTag + '>.');
  }
  return root;
}

function parseSceneXml(xmlText, filename = '') {
  const scene = parseSceneElement(loadXmlRoot(xmlText, filename, 'scene', ': XML tidak valid.'));
  indexSceneHierarchy(scene);
  scene.filename = filename;
  return scene;
}

function computeNormalizedLayerProgress(layer, timeMs) {
  const span = layer.endTime - layer.startTime;
  return span <= 0 ? 0 : (timeMs - layer.startTime) / span;
}

function getChildElementsByTag(parentNode, tagName) {
  if (!parentNode?.children) return [];
  return Array.from(parentNode.children).filter(child => !tagName || child.tagName === tagName);
}

function parseShapeXml(xmlText, filename = '') {
  const shapeNode = loadXmlRoot(xmlText, filename, 'shape', ': XML bentuk tidak valid.');
  const paramsNode = getChildElementsByTag(shapeNode, 'params')[0];
  const params = paramsNode
    ? getChildElementsByTag(paramsNode)
        .filter(paramNode => paramNode.getAttribute('id'))
        .map(paramNode => ({
          id: paramNode.getAttribute('id'),
          type: paramNode.tagName,
          defaultValue: paramNode.getAttribute('default')
        }))
    : [];
  const scriptNode = getChildElementsByTag(shapeNode, 'script')[0];
  const code = scriptNode
    ? (scriptNode.textContent || '').replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '')
    : '';

  return {
    id: shapeNode.getAttribute('id') || '',
    filename,
    params,
    code
  };
}

function getDefaultShapeParamValue(paramDefinition) {
  const rawValue = paramDefinition.defaultValue;
  if (POINT_LIKE_TYPES.has(paramDefinition.type)) {
    const [x, y] = String(rawValue || '0,0').split(',').map(token => parseFloat(token));
    return {
      x: Number.isFinite(x) ? x : 0,
      y: Number.isFinite(y) ? y : 0
    };
  }
  if (paramDefinition.type === 'switch' || paramDefinition.type === 'bool') {
    return rawValue === 'true' || rawValue === '1';
  }
  if (paramDefinition.type === 'color') {
    return { r: 0, g: 0, b: 0, a: 1 };
  }
  const numericValue = parseFloat(rawValue);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function assignShapeParamValue(paramDefinition, channelValues, targetSlot) {
  if (POINT_LIKE_TYPES.has(paramDefinition.type)) {
    const point = targetSlot && typeof targetSlot === 'object' && targetSlot.x !== undefined
      ? targetSlot
      : { x: 0, y: 0 };
    point.x = channelValues[0] || 0;
    point.y = channelValues[1] || 0;
    return point;
  }
  if (paramDefinition.type === 'color') {
    const color = targetSlot && typeof targetSlot === 'object' && targetSlot.r !== undefined
      ? targetSlot
      : { r: 0, g: 0, b: 0, a: 1 };
    color.r = channelValues[0] || 0;
    color.g = channelValues[1] || 0;
    color.b = channelValues[2] || 0;
    color.a = channelValues[3] === undefined ? 1 : channelValues[3];
    return color;
  }
  if (paramDefinition.type === 'switch' || paramDefinition.type === 'bool') {
    return Boolean(channelValues[0]);
  }
  return Number.isFinite(channelValues[0]) ? channelValues[0] : 0;
}

function compileShapeScript(shapeDefinition) {
  if (!shapeDefinition?.code) {
    throw new Error('Bentuk ' + (shapeDefinition && shapeDefinition.id) + ': tidak punya script getPath.');
  }
  const getPath = new Function(
    shapeDefinition.code + "\n;return typeof getPath === 'function' ? getPath : null;"
  )();
  if (typeof getPath !== 'function') {
    throw new Error('Bentuk ' + shapeDefinition.id + ': script tidak mendefinisikan getPath(params).');
  }
  return { definition: shapeDefinition, getPath };
}

function evaluateShapeParams(compiledShape, layer, normTime) {
  const cache = layer.shapeParamCache || (layer.shapeParamCache = {});
  const valuesById = cache.valuesById || (cache.valuesById = {});
  const scratch = cache.scratchValues || (cache.scratchValues = [0, 0, 0, 0]);

  for (const paramDefinition of compiledShape.definition.params) {
    const property = layer.shapeProps?.[paramDefinition.id];
    if (!property) {
      if (valuesById[paramDefinition.id] === undefined) {
        valuesById[paramDefinition.id] = getDefaultShapeParamValue(paramDefinition);
      }
      continue;
    }
    const evaluated = property.channel
      ? evaluateChannelInto(property.channel, normTime, scratch)
      : scratch;
    valuesById[paramDefinition.id] = assignShapeParamValue(
      paramDefinition,
      evaluated,
      valuesById[paramDefinition.id]
    );
  }
  return valuesById;
}

function readAnchor(item) {
  if (Array.isArray(item)) {
    return { point: [item[0], item[1]], incoming: null, outgoing: null };
  }
  let point = null;
  if (item.p) {
    point = [item.p[0], item.p[1]];
  } else if (item.x !== undefined) {
    point = [item.x, item.y];
  }
  return {
    point,
    incoming: item.in ? [item.in[0], item.in[1]] : null,
    outgoing: item.out ? [item.out[0], item.out[1]] : null
  };
}

function samePoint(first, second) {
  return first[0] === second[0] && first[1] === second[1];
}

function convertPointsToPathCommands(points) {
  const commands = [];
  if (!points?.length) return commands;

  let previousPoint = null;
  let previousOutgoing = null;
  let openingPoint = null;
  let openingIncoming = null;
  let subpathOpen = false;

  const resetSubpath = () => {
    previousPoint = null;
    previousOutgoing = null;
    openingPoint = null;
    openingIncoming = null;
    subpathOpen = false;
  };

  for (const item of points) {
    if (!item) continue;

    if (item.closed) {
      if (subpathOpen && openingPoint) {
        const firstControl = previousOutgoing || previousPoint;
        const secondControl = openingIncoming || openingPoint;
        if (!samePoint(firstControl, previousPoint) || !samePoint(secondControl, openingPoint)) {
          commands.push([
            'C',
            firstControl[0], firstControl[1],
            secondControl[0], secondControl[1],
            openingPoint[0], openingPoint[1]
          ]);
        }
        commands.push(['Z']);
      }
      resetSubpath();
      continue;
    }

    const { point, incoming, outgoing } = readAnchor(item);
    if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;

    if (!subpathOpen) {
      commands.push(['M', point[0], point[1]]);
      subpathOpen = true;
      openingPoint = point;
      openingIncoming = incoming;
    } else {
      const firstControl = previousOutgoing || previousPoint;
      const secondControl = incoming || point;
      if (samePoint(firstControl, previousPoint) && samePoint(secondControl, point)) {
        commands.push(['L', point[0], point[1]]);
      } else {
        commands.push([
          'C',
          firstControl[0], firstControl[1],
          secondControl[0], secondControl[1],
          point[0], point[1]
        ]);
      }
    }

    previousPoint = point;
    previousOutgoing = outgoing;
  }

  return commands;
}

export {
  parseShadowElement,
  evaluateChannel,
  evaluateChannelInto,
  evaluateScalarChannel,
  parseEffectElement,
  PROPERTY_COMPONENT_COUNTS,
  parseShapePropertyElement,
  parseStrokePoints,
  parseStrokeElement,
  computeDrawingBounds,
  findActiveCamera,
  parseTransformElement,
  parseGradientElement,
  parseSceneElement,
  SUPPORTED_LAYER_TAGS,
  serializeXmlNode,
  collectActiveAudioLayers,
  evaluateLayerGain,
  parseLayerElement,
  indexSceneHierarchy,
  parseSceneXml,
  computeNormalizedLayerProgress,
  attachMediaMetadataToLayers,
  getChildElementsByTag,
  parseShapeXml,
  getDefaultShapeParamValue,
  assignShapeParamValue,
  compileShapeScript,
  evaluateShapeParams,
  convertPointsToPathCommands
};
