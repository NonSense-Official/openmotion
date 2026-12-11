import {
  getDirectChildElements,
  parseHexColor,
  parsePathElement,
  parsePathStrokeElement
} from '../easing/easing.js';
import {
  attributeText,
  attributeNumber,
  firstChildNamed,
  loadXmlRoot
} from './scene-xml-helpers.js';
import {
  parseShadowElement,
  parseAnimatedChannel,
  parseEffectElement
} from './scene-channels.js';
import {
  SUPPORTED_LAYER_TAGS,
  parseStrokeElement,
  parseTransformElement,
  parseGradientElement,
  blankLayer,
  readBorder,
  readFocusBlur,
  readFog,
  applyLayerProperty
} from './scene-layer-helpers.js';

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

function parseSceneXml(xmlText, filename = '') {
  const scene = parseSceneElement(loadXmlRoot(xmlText, filename, 'scene', ': invalid XML.'));
  indexSceneHierarchy(scene);
  scene.filename = filename;
  return scene;
}

function computeNormalizedLayerProgress(layer, timeMs) {
  const span = layer.endTime - layer.startTime;
  return span <= 0 ? 0 : (timeMs - layer.startTime) / span;
}

export {
  parseLayerElement,
  attachMediaMetadataToLayers,
  parseSceneElement,
  indexSceneHierarchy,
  parseSceneXml,
  computeNormalizedLayerProgress
};
