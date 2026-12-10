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

function parseShadowElement(shadowEl) {
  const colorEl = getDirectChildElements(shadowEl, 'color')[0];
  const sizeEl = getDirectChildElements(shadowEl, 'size')[0];
  const offsetEl = getDirectChildElements(shadowEl, 'offset')[0];
  const offsetList = parseNumberList(offsetEl ? offsetEl.getAttribute('value') : '');
  const opacityEl = getDirectChildElements(shadowEl, 'opacity')[0];
  const opacityVal = opacityEl ? parseFloat(opacityEl.getAttribute('value')) : NaN;
  const color = colorEl ? parseHexColor(colorEl.getAttribute('value')) : [0, 0, 0, 1];
  if (Number.isFinite(opacityVal)) {
    color[3] *= opacityVal;
  } else if (!colorEl) {
    color[3] = 0.5;
  }
  return {
    enabled: shadowEl.getAttribute('enabled') !== 'false',
    direction: shadowEl.getAttribute('direction') || 'outside',
    color,
    size: parseFloat(sizeEl ? sizeEl.getAttribute('value') : '') || 0,
    offset: [offsetList[0] || 0, offsetList[1] || 0]
  };
}

function parseAnimatedChannel(propEl, componentCount = 1, defaultValue = [0]) {
  const keyframes = [];
  for (const kfEl of getDirectChildElements(propEl, 'kf')) {
    const timeNorm = parseFloat(kfEl.getAttribute('t'));
    if (Number.isNaN(timeNorm)) continue;
    const rawValues = parseNumberList(kfEl.getAttribute('v'));
    const easingExpr = kfEl.getAttribute('e') || null;
    keyframes.push({
      t: timeNorm,
      v: rawValues.length ? rawValues : [0],
      e: easingExpr,
      easing: parseEasingExpression(easingExpr)
    });
  }
  keyframes.sort((leftKf, rightKf) => leftKf.t - rightKf.t);

  const staticValues = parseNumberList(propEl.getAttribute('value'));
  let baseValue;
  if (staticValues.length) {
    baseValue = staticValues;
  } else if (keyframes.length) {
    baseValue = keyframes[0].v.slice();
  } else {
    baseValue = defaultValue.slice();
  }
  baseValue = normalizeVectorComponents(baseValue, componentCount, defaultValue);

  const normalizedKeyframes = keyframes.map(kf => ({
    ...kf,
    v: normalizeVectorComponents(kf.v, componentCount, baseValue)
  }));

  return {
    value: baseValue,
    kfs: normalizedKeyframes
  };
}

function evaluateChannelInto(channel, timeNorm, outBuffer = [0, 0, 0, 0]) {
  if (!channel) {
    outBuffer[0] = 0;
    return outBuffer;
  }
  const keyframes = channel.kfs;
  if (!keyframes || !keyframes.length) {
    const base = channel.value;
    for (let idx = 0; idx < base.length; idx++) {
      outBuffer[idx] = base[idx];
    }
    return outBuffer;
  }

  let fromKf = keyframes[0];
  let toKf = null;
  let factor = 0;

  if (timeNorm <= keyframes[0].t) {
    fromKf = keyframes[0];
  } else if (timeNorm >= keyframes[keyframes.length - 1].t) {
    fromKf = keyframes[keyframes.length - 1];
  } else {
    for (let idx = 0; idx < keyframes.length - 1; idx++) {
      const kfA = keyframes[idx];
      const kfB = keyframes[idx + 1];
      if (timeNorm < kfA.t || timeNorm > kfB.t) continue;
      fromKf = kfA;
      toKf = kfB;
      const span = kfB.t - kfA.t;
      factor = span > 1e-9 ? (timeNorm - kfA.t) / span : 1;
      const easeFn = resolveEasingFunction(kfB.e);
      if (easeFn) {
        factor = easeFn(factor);
      }
      break;
    }
  }

  for (let idx = 0; idx < fromKf.v.length; idx++) {
    const startVal = fromKf.v[idx];
    outBuffer[idx] = toKf ? startVal + ((toKf.v[idx] ?? startVal) - startVal) * factor : startVal;
  }
  return outBuffer;
}

function evaluateChannel(channel, timeNorm) {
  return evaluateChannelInto(channel, timeNorm, []);
}

function evaluateScalarChannel(channel, timeNorm) {
  return evaluateChannel(channel, timeNorm)[0];
}

function parseEffectElement(effectEl) {
  const params = [];
  for (const propEl of getDirectChildElements(effectEl, 'property')) {
    const dataType = propEl.getAttribute('type');
    const rawValue = propEl.getAttribute('value');
    let channel;
    if (dataType === 'color') {
      channel = {
        value: parseHexColor(rawValue),
        kfs: []
      };
    } else if (dataType === 'bool') {
      channel = {
        value: [rawValue === 'true' || rawValue === '1' ? 1 : 0],
        kfs: []
      };
    } else {
      channel = parseAnimatedChannel(propEl, VECTOR_COMPONENT_COUNTS[dataType] || 1, [0]);
    }
    params.push({
      id: propEl.getAttribute('name'),
      dataType,
      channel
    });
  }
  const effectId = effectEl.getAttribute('id') || '';
  return {
    id: effectId,
    shortId: effectId.split('.').pop(),
    locallyApplied: effectEl.getAttribute('locallyApplied') !== 'false',
    hidden: effectEl.getAttribute('hidden') === 'true',
    params
  };
}

function parseShapePropertyElement(propEl) {
  const dataType = propEl.getAttribute('type') || 'float';
  if (dataType === 'color') {
    return {
      dataType,
      channel: {
        value: parseHexColor(propEl.getAttribute('value')),
        kfs: []
      }
    };
  }
  if (dataType === 'bool' || dataType === 'switch') {
    const rawValue = propEl.getAttribute('value');
    return {
      dataType,
      channel: {
        value: [rawValue === 'true' || rawValue === '1' ? 1 : 0],
        kfs: []
      }
    };
  }
  return {
    dataType,
    channel: parseAnimatedChannel(propEl, PROPERTY_COMPONENT_COUNTS[dataType] || 1, [0])
  };
}

function parseStrokePoints(pointsStr) {
  const points = [];
  if (!pointsStr) return points;
  for (const segment of String(pointsStr).split(';')) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    const nums = trimmed.split(',').map(token => parseFloat(token));
    if (nums.length < 2 || !Number.isFinite(nums[0]) || !Number.isFinite(nums[1])) continue;
    const pressure = Number.isFinite(nums[2]) ? nums[2] : 1;
    points.push([nums[0], nums[1], pressure]);
  }
  return points;
}

function parseStrokeElement(strokeEl) {
  return {
    color: parseHexColor(strokeEl.getAttribute('color')),
    width: parseFloat(strokeEl.getAttribute('width')) || 0,
    type: strokeEl.getAttribute('type') || 'pen',
    points: parseStrokePoints(strokeEl.getAttribute('points'))
  };
}

function computeDrawingBounds(layer) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const stroke of layer.strokes || []) {
    const halfWidth = Math.max(0, stroke.width || 0) / 2;
    for (const point of stroke.points) {
      if (point[0] - halfWidth < minX) minX = point[0] - halfWidth;
      if (point[0] + halfWidth > maxX) maxX = point[0] + halfWidth;
      if (point[1] - halfWidth < minY) minY = point[1] - halfWidth;
      if (point[1] + halfWidth > maxY) maxY = point[1] + halfWidth;
    }
  }

  if (!(minX <= maxX)) {
    return {
      minX: 0,
      minY: 0,
      maxX: 0,
      maxY: 0,
      cx: 0,
      cy: 0,
      hx: 1,
      hy: 1,
      w: 2,
      h: 2
    };
  }

  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    minY,
    maxX,
    maxY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    hx: width / 2,
    hy: height / 2,
    w: width,
    h: height
  };
}

function findActiveCamera(scene, timeMs) {
  const layers = (scene && scene.layers) || [];
  let active = null;
  for (let idx = 0; idx < layers.length; idx++) {
    const layer = layers[idx];
    if (layer.tag === 'camera' && timeMs >= layer.startTime && timeMs <= layer.endTime) {
      active = { camera: layer, index: idx };
    }
  }
  return active;
}

function parseTransformElement(transformEl) {
  const transform = {
    location: { value: [0, 0, 0], kfs: [] },
    scale: { value: [1, 1], kfs: [] },
    rotation: { value: [0], kfs: [] },
    opacity: { value: [1], kfs: [] },
    pivot: { value: [0, 0], kfs: [] },
    skew: { value: [0, 0], kfs: [] }
  };
  if (!transformEl) return transform;

  for (const childEl of getDirectChildElements(transformEl)) {
    switch (childEl.tagName) {
      case 'location':
        transform.location = parseAnimatedChannel(childEl, 3, [0, 0, 0]);
        break;
      case 'scale':
        transform.scale = parseAnimatedChannel(childEl, 2, [1, 1]);
        break;
      case 'rotation':
        transform.rotation = parseAnimatedChannel(childEl, 1, [0]);
        break;
      case 'opacity':
        transform.opacity = parseAnimatedChannel(childEl, 1, [1]);
        break;
      case 'pivot':
        transform.pivot = parseAnimatedChannel(childEl, 2, [0, 0]);
        break;
      case 'skew':
        transform.skew = parseAnimatedChannel(childEl, 2, [0, 0]);
        break;
      default:
        break;
    }
  }
  return transform;
}

function parseGradientElement(gradientEl) {
  if (!gradientEl) return null;
  return {
    type: gradientEl.getAttribute('type') || 'linear',
    startColor: parseHexColor(gradientEl.getAttribute('startColor')),
    endColor: parseHexColor(gradientEl.getAttribute('endColor')),
    start: parseNumberList(gradientEl.getAttribute('start')),
    end: parseNumberList(gradientEl.getAttribute('end')),
    radius: parseNumberList(gradientEl.getAttribute('radius')),
    stops: getDirectChildElements(gradientEl, 'stop').map(stopEl => ({
      t: parseFloat(stopEl.getAttribute('t')) || 0,
      color: parseHexColor(stopEl.getAttribute('color') || stopEl.getAttribute('value'))
    }))
  };
}

function serializeXmlNode(node) {
  if (!node) return '';
  if (typeof node.outerHTML === 'string') return node.outerHTML;
  const attrs = Object.entries(node.attributes || {})
    .map(([key, val]) => ' ' + key + '="' + String(val).replace(/"/g, '&quot;') + '"')
    .join('');
  const tag = node.tagName || 'node';
  const childrenXml = (node.children || []).map(serializeXmlNode).join('');
  const text = node.textContent ? node.textContent.trim() : '';
  return childrenXml || text ? `<${tag}${attrs}>${childrenXml}${text}</${tag}>` : `<${tag}${attrs} />`;
}

function collectActiveAudioLayers(scene, timeMs) {
  const active = [];
  if (!scene || !scene.layers) return active;
  const time = Number(timeMs) || 0;
  for (const layer of scene.layers) {
    if (layer.tag !== 'audio') continue;
    if (time >= layer.startTime && time < layer.endTime) {
      active.push(layer);
    }
  }
  return active;
}

function evaluateLayerGain(layer, timeMs) {
  if (!layer || (layer.tag !== 'audio' && layer.tag !== 'video' && layer.fillType !== 'media')) {
    return 0;
  }
  const time = Number(timeMs) || 0;
  if (time < layer.startTime || time >= layer.endTime) return 0;
  const duration = layer.endTime - layer.startTime;
  const normTime = duration > 0 ? Math.max(0, Math.min(1, (time - layer.startTime) / duration)) : 0;
  const gainValue = evaluateScalarChannel(layer.gain, normTime);
  return Math.max(0, Math.min(5, Number.isFinite(gainValue) ? gainValue : 1));
}

function parseLayerElement(layerEl) {
  const layer = {
    tag: layerEl.tagName,
    id: layerEl.getAttribute('id') || '',
    label: layerEl.getAttribute('label') || '',
    startTime: parseFloat(layerEl.getAttribute('startTime')) || 0,
    endTime: parseFloat(layerEl.getAttribute('endTime')) || 0,
    inTime: parseFloat(layerEl.getAttribute('inTime')) || 0,
    outTime: parseFloat(layerEl.getAttribute('outTime')) || 0,
    src: layerEl.getAttribute('src') || '',
    fillType: layerEl.getAttribute('fillType') || '',
    fillImage: layerEl.getAttribute('fillImage') || '',
    fillVideo: layerEl.getAttribute('fillVideo') || '',
    mediaFillMode: layerEl.getAttribute('mediaFillMode') || 'fill',
    hidden: layerEl.getAttribute('hidden') === 'true',
    shapeType: (layerEl.getAttribute('s') || '').trim(),
    cornerRadius: 0,
    shapeProps: {},
    strokes: [],
    cameraType: layerEl.getAttribute('type') || 'perspective',
    fov: layerEl.tagName === 'camera' ? 60 : 0,
    parentId: layerEl.getAttribute('parent') || '',
    parentLayer: null,
    blendMode: layerEl.getAttribute('blending') || layerEl.getAttribute('blendMode') || 'normal',
    speed: parseFloat(layerEl.getAttribute('speed')) || 1,
    gain: { value: [1], kfs: [] },
    sourceXml: serializeXmlNode(layerEl),
    link: layerEl.getAttribute('link') || '',
    fontSize: parseFloat(layerEl.getAttribute('size')) || 18,
    font: layerEl.getAttribute('font') || '',
    wrapWidth: parseFloat(layerEl.getAttribute('wrapWidth')) || 0,
    align: layerEl.getAttribute('align') || 'center',
    letterSpacing: parseFloat(layerEl.getAttribute('letterSpacing')) || 0,
    lineSpacing: parseFloat(layerEl.getAttribute('lineSpacing')) || 1,
    textContent: '',
    transform: {
      location: { value: [0, 0, 0], kfs: [] },
      scale: { value: [1, 1], kfs: [] },
      rotation: { value: [0], kfs: [] },
      opacity: { value: [1], kfs: [] }
    },
    fillColor: [1, 1, 1, 1],
    gradient: null,
    path: null,
    pathStroke: null,
    shadow: null,
    size: { value: [100, 100], kfs: [] },
    effects: [],
    children: [],
    scene: null
  };

  if (layer.endTime <= layer.startTime) {
    layer.endTime = layer.startTime + 1;
  }

  for (const childEl of getDirectChildElements(layerEl)) {
    switch (childEl.tagName) {
      case 'content':
        layer.textContent = childEl.textContent || '';
        break;
      case 'transform':
        layer.transform = parseTransformElement(childEl);
        break;
      case 'fillType': {
        const fillValue = childEl.getAttribute('value');
        if (fillValue) layer.fillType = fillValue;
        const fillColorEl = getDirectChildElements(childEl, 'fillColor')[0];
        if (fillColorEl) layer.fillColor = parseHexColor(fillColorEl.getAttribute('value'));
        break;
      }
      case 'fillColor':
        layer.fillColor = parseHexColor(childEl.getAttribute('value'));
        break;
      case 'gradient':
        layer.gradient = parseGradientElement(childEl);
        break;
      case 'path':
        layer.path = parsePathElement(childEl);
        break;
      case 'path-stroke':
        layer.pathStroke = parsePathStrokeElement(childEl);
        break;
      case 'shadow':
        layer.shadow = parseShadowElement(childEl);
        break;
      case 'border': {
        const colorEl = getDirectChildElements(childEl, 'color')[0];
        const sizeEl = getDirectChildElements(childEl, 'size')[0];
        layer.border = {
          direction: childEl.getAttribute('direction') || 'outside',
          color: colorEl ? parseHexColor(colorEl.getAttribute('value')) : [1, 1, 1, 1],
          size: parseFloat(sizeEl ? sizeEl.getAttribute('value') : '') || 0
        };
        break;
      }
      case 'effect':
        layer.effects.push(parseEffectElement(childEl));
        break;
      case 'stroke':
        if (layer.tag === 'drawing') {
          layer.strokes.push(parseStrokeElement(childEl));
        }
        break;
      case 'gain':
        layer.gain = parseAnimatedChannel(childEl, 1, [1]);
        break;
      case 'fov': {
        const fovVal = parseFloat(childEl.getAttribute('value'));
        if (Number.isFinite(fovVal) && fovVal > 0) layer.fov = fovVal;
        break;
      }
      case 'focus-blur': {
        const distEl = getDirectChildElements(childEl, 'distance')[0];
        const dofEl = getDirectChildElements(childEl, 'depth-of-field')[0];
        const strEl = getDirectChildElements(childEl, 'strength')[0];
        layer.focusBlur = {
          enabled: childEl.getAttribute('enabled') !== 'false',
          distance: distEl ? parseFloat(distEl.getAttribute('value')) || 500 : 500,
          depthOfField: dofEl ? parseFloat(dofEl.getAttribute('value')) || 100 : 100,
          strength: strEl ? parseFloat(strEl.getAttribute('value')) || 0.5 : 0.5
        };
        break;
      }
      case 'fog': {
        const colEl = getDirectChildElements(childEl, 'color')[0];
        const nearEl = getDirectChildElements(childEl, 'near-z')[0];
        const farEl = getDirectChildElements(childEl, 'far-z')[0];
        layer.fog = {
          enabled: childEl.getAttribute('enabled') !== 'false',
          color: colEl ? parseHexColor(colEl.getAttribute('value')) : [1, 1, 1, 1],
          nearZ: nearEl ? parseFloat(nearEl.getAttribute('value')) || 0 : 0,
          farZ: farEl ? parseFloat(farEl.getAttribute('value')) || 500 : 500
        };
        break;
      }
      case 'property': {
        const propName = childEl.getAttribute('name');
        if (propName === 'size') {
          layer.size = parseAnimatedChannel(childEl, 2, [0, 0]);
        } else if (propName === 'cornerRadius') {
          layer.cornerRadius = parseFloat(childEl.getAttribute('value')) || 0;
        } else if (propName === 'startAngle') {
          layer.startAngle = parseAnimatedChannel(childEl, 1, [0]);
        } else if (propName === 'endAngle') {
          layer.endAngle = parseAnimatedChannel(childEl, 1, [360]);
        } else if (propName === 'blendMode' || propName === 'blending' || propName === 'blend') {
          const blendVal = childEl.getAttribute('value');
          if (blendVal) layer.blendMode = blendVal;
        }
        if (propName) {
          layer.shapeProps[propName] = parseShapePropertyElement(childEl);
        }
        break;
      }
      case 'scene':
        layer.scene = parseSceneElement(childEl);
        break;
      default:
        if (layer.tag === 'group' && SUPPORTED_LAYER_TAGS.has(childEl.tagName)) {
          layer.children.push(parseLayerElement(childEl));
        }
        break;
    }
  }
  return layer;
}

function attachMediaMetadataToLayers(scene) {
  if (!scene || !Array.isArray(scene.media)) return scene;
  const mediaByKey = new Map();
  for (const item of scene.media) {
    for (const key of [item.uri, item.filename, item.title]) {
      if (key) mediaByKey.set(key, item);
    }
  }
  function walkLayers(container) {
    if (!container || !Array.isArray(container.layers)) return;
    for (const layer of container.layers) {
      const mediaKey = layer.fillVideo || layer.fillImage || '';
      const mediaItem = mediaKey ? mediaByKey.get(mediaKey) : null;
      if (mediaItem) {
        layer.mediaNativeWidth = mediaItem.width || 0;
        layer.mediaNativeHeight = mediaItem.height || 0;
        layer.mediaOrientation = (((Number(mediaItem.orientation) || 0) % 360) + 360) % 360;
      }
      if (layer.scene) walkLayers(layer.scene);
    }
  }
  walkLayers(scene);
  return scene;
}

function parseSceneElement(sceneEl) {
  const scene = {
    title: sceneEl.getAttribute('title') || '',
    width: parseFloat(sceneEl.getAttribute('width')) || 1080,
    height: parseFloat(sceneEl.getAttribute('height')) || 1920,
    totalTime: parseFloat(sceneEl.getAttribute('totalTime')) || 0,
    fps: parseFloat(sceneEl.getAttribute('fps')) || 30,
    bgcolor: parseHexColor(sceneEl.getAttribute('bgcolor')),
    exportWidth: parseFloat(sceneEl.getAttribute('exportWidth')) || 0,
    exportHeight: parseFloat(sceneEl.getAttribute('exportHeight')) || 0,
    precompose: sceneEl.getAttribute('precompose') || '',
    media: [],
    audio: [],
    bookmarks: [],
    layers: []
  };

  for (const childEl of getDirectChildElements(sceneEl)) {
    if (childEl.tagName === 'media') {
      scene.media.push({
        uri: childEl.getAttribute('uri') || '',
        type: childEl.getAttribute('type') || '',
        filename: childEl.getAttribute('filename') || '',
        title: childEl.getAttribute('title') || '',
        duration: parseFloat(childEl.getAttribute('duration')) || 0,
        width: parseFloat(childEl.getAttribute('width')) || 0,
        height: parseFloat(childEl.getAttribute('height')) || 0,
        orientation: parseFloat(childEl.getAttribute('orientation')) || 0
      });
    } else if (childEl.tagName === 'audio') {
      scene.audio.push({
        id: childEl.getAttribute('id') || '',
        label: childEl.getAttribute('label') || '',
        src: childEl.getAttribute('src') || '',
        startTime: parseFloat(childEl.getAttribute('startTime')) || 0,
        endTime: parseFloat(childEl.getAttribute('endTime')) || 0,
        inTime: parseFloat(childEl.getAttribute('inTime')) || 0,
        outTime: parseFloat(childEl.getAttribute('outTime')) || 0
      });
      scene.layers.push(parseLayerElement(childEl));
    } else if (childEl.tagName === 'bookmark') {
      scene.bookmarks.push(parseFloat(childEl.getAttribute('t')) || 0);
    } else if (SUPPORTED_LAYER_TAGS.has(childEl.tagName)) {
      scene.layers.push(parseLayerElement(childEl));
    }
  }

  attachMediaMetadataToLayers(scene);
  return scene;
}

function indexSceneHierarchy(scene) {
  const layerById = new Map();
  function collectIds(container) {
    for (const layer of container.layers || []) {
      if (layer.id) layerById.set(layer.id, layer);
      collectIds(layer);
      if (layer.scene) collectIds(layer.scene);
    }
  }
  collectIds(scene);

  function linkParents(container) {
    for (const layer of container.layers || []) {
      if (layer.parentId) {
        const targetParent = layerById.get(layer.parentId);
        layer.parentLayer = targetParent && targetParent !== layer ? targetParent : null;
      } else {
        layer.parentLayer = null;
      }
      linkParents(layer);
      if (layer.scene) linkParents(layer.scene);
    }
  }
  linkParents(scene);

  for (const layer of [...layerById.values()]) {
    let depth = 0;
    let cursor = layer.parentLayer;
    while (cursor && depth++ < 64) {
      if (cursor === layer) {
        layer.parentLayer = null;
        break;
      }
      cursor = cursor.parentLayer;
    }
  }

  scene.layerById = layerById;
  return layerById;
}

function parseSceneXml(xmlText, filename = '') {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length) {
    throw new Error(filename + ': XML tidak valid.');
  }
  let sceneEl = doc.documentElement;
  if (!sceneEl || sceneEl.tagName !== 'scene') {
    sceneEl = doc.getElementsByTagName('scene')[0];
  }
  if (!sceneEl) {
    throw new Error(filename + ': tidak menemukan elemen <scene>.');
  }
  const scene = parseSceneElement(sceneEl);
  indexSceneHierarchy(scene);
  scene.filename = filename;
  return scene;
}

function computeNormalizedLayerProgress(layer, timeMs) {
  const span = layer.endTime - layer.startTime;
  return span <= 0 ? 0 : (timeMs - layer.startTime) / span;
}

function getChildElementsByTag(parentEl, tagName) {
  if (!parentEl || !parentEl.children) return [];
  return Array.from(parentEl.children).filter(child => !tagName || child.tagName === tagName);
}

function parseShapeXml(xmlText, filename = '') {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length) {
    throw new Error(filename + ': XML bentuk tidak valid.');
  }
  let shapeEl = doc.documentElement;
  if (!shapeEl || shapeEl.tagName !== 'shape') {
    shapeEl = doc.getElementsByTagName('shape')[0];
  }
  if (!shapeEl) {
    throw new Error(filename + ': tidak menemukan elemen <shape>.');
  }

  const params = [];
  const paramsEl = getChildElementsByTag(shapeEl, 'params')[0];
  if (paramsEl) {
    for (const paramEl of getChildElementsByTag(paramsEl)) {
      const paramId = paramEl.getAttribute('id');
      if (paramId) {
        params.push({
          id: paramId,
          type: paramEl.tagName,
          defaultValue: paramEl.getAttribute('default')
        });
      }
    }
  }

  const scriptEl = getChildElementsByTag(shapeEl, 'script')[0];
  const code = scriptEl
    ? (scriptEl.textContent || '').replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '')
    : '';

  return {
    id: shapeEl.getAttribute('id') || '',
    filename,
    params,
    code
  };
}

function getDefaultShapeParamValue(paramDef) {
  const raw = paramDef.defaultValue;
  if (paramDef.type === 'point' || paramDef.type === 'vec2' || paramDef.type === 'size' || paramDef.type === 'offset') {
    const parts = String(raw || '0,0').split(',').map(token => parseFloat(token));
    return {
      x: Number.isFinite(parts[0]) ? parts[0] : 0,
      y: Number.isFinite(parts[1]) ? parts[1] : 0
    };
  }
  if (paramDef.type === 'switch' || paramDef.type === 'bool') {
    return raw === 'true' || raw === '1';
  }
  if (paramDef.type === 'color') {
    return { r: 0, g: 0, b: 0, a: 1 };
  }
  const num = parseFloat(raw);
  return Number.isFinite(num) ? num : 0;
}

function assignShapeParamValue(paramDef, channelVec, targetSlot) {
  const type = paramDef.type;
  if (type === 'point' || type === 'vec2' || type === 'size' || type === 'offset') {
    const out = targetSlot && typeof targetSlot === 'object' && targetSlot.x !== undefined ? targetSlot : { x: 0, y: 0 };
    out.x = channelVec[0] || 0;
    out.y = channelVec[1] || 0;
    return out;
  }
  if (type === 'color') {
    const out =
      targetSlot && typeof targetSlot === 'object' && targetSlot.r !== undefined
        ? targetSlot
        : { r: 0, g: 0, b: 0, a: 1 };
    out.r = channelVec[0] || 0;
    out.g = channelVec[1] || 0;
    out.b = channelVec[2] || 0;
    out.a = channelVec[3] === undefined ? 1 : channelVec[3];
    return out;
  }
  if (type === 'switch' || type === 'bool') {
    return Boolean(channelVec[0]);
  }
  return Number.isFinite(channelVec[0]) ? channelVec[0] : 0;
}

function compileShapeScript(shapeDef) {
  if (!shapeDef || !shapeDef.code) {
    throw new Error('Bentuk ' + (shapeDef && shapeDef.id) + ': tidak punya script getPath.');
  }
  const getPathFn = new Function(shapeDef.code + "\n;return typeof getPath === 'function' ? getPath : null;")();
  if (typeof getPathFn !== 'function') {
    throw new Error('Bentuk ' + shapeDef.id + ': script tidak mendefinisikan getPath(params).');
  }
  return {
    definition: shapeDef,
    getPath: getPathFn
  };
}

function evaluateShapeParams(compiledShape, layer, normTime) {
  const definition = compiledShape.definition;
  const cache = layer.mt || (layer.mt = {});
  const paramMap = cache.obj || (cache.obj = {});
  const vecScratch = cache.vec || (cache.vec = [0, 0, 0, 0]);

  for (const paramDef of definition.params) {
    const prop = layer.shapeProps && layer.shapeProps[paramDef.id];
    if (!prop) {
      if (paramMap[paramDef.id] === undefined) {
        paramMap[paramDef.id] = getDefaultShapeParamValue(paramDef);
      }
      continue;
    }
    const evaluated = prop.channel ? evaluateChannelInto(prop.channel, normTime, vecScratch) : vecScratch;
    paramMap[paramDef.id] = assignShapeParamValue(paramDef, evaluated, paramMap[paramDef.id]);
  }
  return paramMap;
}

function convertPointsToPathCommands(points) {
  const commands = [];
  if (!points || !points.length) return commands;

  let prevPoint = null;
  let prevOutHandle = null;
  let startPoint = null;
  let startInHandle = null;
  let subpathOpen = false;

  for (const item of points) {
    if (!item) continue;
    if (item.closed) {
      if (subpathOpen && startPoint) {
        const ctrlA = prevOutHandle || prevPoint;
        const ctrlB = startInHandle || startPoint;
        if (
          ctrlA[0] !== prevPoint[0] ||
          ctrlA[1] !== prevPoint[1] ||
          ctrlB[0] !== startPoint[0] ||
          ctrlB[1] !== startPoint[1]
        ) {
          commands.push(['C', ctrlA[0], ctrlA[1], ctrlB[0], ctrlB[1], startPoint[0], startPoint[1]]);
        }
        commands.push(['Z']);
      }
      prevPoint = null;
      prevOutHandle = null;
      startPoint = null;
      startInHandle = null;
      subpathOpen = false;
      continue;
    }

    let anchor = null;
    let inHandle = null;
    let outHandle = null;
    if (Array.isArray(item)) {
      anchor = [item[0], item[1]];
    } else {
      if (item.p) {
        anchor = [item.p[0], item.p[1]];
      } else if (item.x !== undefined) {
        anchor = [item.x, item.y];
      }
      if (item.in) inHandle = [item.in[0], item.in[1]];
      if (item.out) outHandle = [item.out[0], item.out[1]];
    }

    if (!anchor || !Number.isFinite(anchor[0]) || !Number.isFinite(anchor[1])) continue;

    if (!subpathOpen) {
      commands.push(['M', anchor[0], anchor[1]]);
      subpathOpen = true;
      startPoint = anchor;
      startInHandle = inHandle;
    } else {
      const ctrlA = prevOutHandle || prevPoint;
      const ctrlB = inHandle || anchor;
      if (
        ctrlA[0] === prevPoint[0] &&
        ctrlA[1] === prevPoint[1] &&
        ctrlB[0] === anchor[0] &&
        ctrlB[1] === anchor[1]
      ) {
        commands.push(['L', anchor[0], anchor[1]]);
      } else {
        commands.push(['C', ctrlA[0], ctrlA[1], ctrlB[0], ctrlB[1], anchor[0], anchor[1]]);
      }
    }

    prevPoint = anchor;
    prevOutHandle = outHandle;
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
