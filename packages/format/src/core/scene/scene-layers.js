export {
  SUPPORTED_LAYER_TAGS,
  parseStrokePoints,
  parseStrokeElement,
  computeDrawingBounds,
  findActiveCamera,
  parseTransformElement,
  parseGradientElement,
  collectActiveAudioLayers,
  evaluateLayerGain
} from './scene-layer-helpers.js';
export {
  parseLayerElement,
  attachMediaMetadataToLayers,
  parseSceneElement,
  indexSceneHierarchy,
  parseSceneXml,
  computeNormalizedLayerProgress
} from './scene-layer-parse.js';
