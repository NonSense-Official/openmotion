export {
  getChildElementsByTag,
  serializeXmlNode,
} from './geometry-scene.js';

export {
  parseSceneXml,
  parseSceneElement,
  parseLayerElement,
  SUPPORTED_LAYER_TAGS,
  indexSceneHierarchy,
  findActiveCamera,
  collectActiveAudioLayers,
  attachMediaMetadataToLayers,
} from './geometry-scene.js';

export {
  parseTransformElement,
  parseShadowElement,
  parseEffectElement,
  parseGradientElement,
  parseShapePropertyElement,
  parseStrokeElement,
  parseStrokePoints,
  PROPERTY_COMPONENT_COUNTS,
} from './geometry-scene.js';

export {
  evaluateChannel,
  evaluateChannelInto,
  evaluateScalarChannel,
  evaluateLayerGain,
  computeNormalizedLayerProgress,
  computeDrawingBounds,
} from './geometry-scene.js';

export {
  parseShapeXml,
  getDefaultShapeParamValue,
  assignShapeParamValue,
  compileShapeScript,
  evaluateShapeParams,
  convertPointsToPathCommands,
} from './geometry-scene.js';

export {
  EXP_CONFIG_STORAGE_KEY,
  DEFAULT_EXP_CONFIG,
  EXP_CONFIG_FIELDS,
  EXP_CONFIG_PRESETS,
  loadExpConfig,
  saveExpConfig,
  compileExpProfile,
  EFFECT_CATEGORY_IDS,
  shouldRunEffectCategory,
} from './geometry-math.js';

export {
  IDENTITY_MAT3,
  IDENTITY_MAT4,
  IDENTITY_AFFINE_2D,
  SCRATCH_AFFINE_A,
  SCRATCH_AFFINE_B,
  UNIT_SCALE_2D,
  multiplyAffine2D,
  snapBoundsToBucket,
  computeTransformedBounds,
  computeLayerScreenSpace,
} from './geometry-math.js';

export {
  resolveAutoLayerSizeScale,
  estimateTextureBudgetBytes,
  COLOR_ATTACHMENT_0,
  formatRgbaString,
  mcColorToRgba,
  WEBGL_BLEND_FACTORS,
  CANVAS_BLEND_MODES,
  normalizeBlendMode,
  EFFECT_PARAM_GLSL_TYPES,
  GLSL_HSV_HELPERS,
  GLSL_BLEND_MODES,
} from './geometry-math.js';

export {
  resolveMediaTrimRange,
  evaluateMediaTimeSec,
  resolveSceneDimensions,
  normalizeMediaOrientation,
  resolveEffectiveRotationDeg,
  computeMediaDrawSize,
  computeMediaSourceCrop,
  waitForMediaMetadata,
  isTimeSeekable,
} from './geometry-math.js';
