import {
  parseNumberList,
  parseHexColor,
  getDirectChildElements
} from '../easing/easing.js';
import {
  attributeText,
  attributeNumber,
  firstChildNamed,
  childValueNumber,
  serializeXmlNode
} from './scene-xml-helpers.js';
import {
  fixedChannel,
  parseAnimatedChannel,
  evaluateScalarChannel,
  parseShapePropertyElement
} from './scene-channels.js';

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

export {
  SUPPORTED_LAYER_TAGS,
  parseStrokePoints,
  parseStrokeElement,
  computeDrawingBounds,
  findActiveCamera,
  parseTransformElement,
  parseGradientElement,
  collectActiveAudioLayers,
  evaluateLayerGain,
  blankLayer,
  readBorder,
  readFocusBlur,
  readFog,
  applyLayerProperty
};
