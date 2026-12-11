export {
  serializeXmlNode,
  getChildElementsByTag
} from '../scene/scene-xml-helpers.js';

export {
  PROPERTY_COMPONENT_COUNTS,
  parseShadowElement,
  evaluateChannel,
  evaluateChannelInto,
  evaluateScalarChannel,
  parseEffectElement,
  parseShapePropertyElement
} from '../scene/scene-channels.js';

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
  parseLayerElement,
  attachMediaMetadataToLayers,
  parseSceneElement,
  indexSceneHierarchy,
  parseSceneXml,
  computeNormalizedLayerProgress
} from '../scene/scene-layers.js';

export {
  parseShapeXml,
  getDefaultShapeParamValue,
  assignShapeParamValue,
  compileShapeScript,
  evaluateShapeParams,
  convertPointsToPathCommands
} from '../scene/scene-shape.js';
