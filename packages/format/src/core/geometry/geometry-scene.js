export {
  evaluateChannel,
  evaluateChannelInto,
  evaluateScalarChannel
} from '../scene/scene-channels.js';

export {
  findActiveCamera,
  collectActiveAudioLayers,
  evaluateLayerGain,
  computeNormalizedLayerProgress,
  computeDrawingBounds,
  attachMediaMetadataToLayers,
  indexSceneHierarchy
} from '../scene/scene-layers.js';

export {
  parseShapeXml,
  getDefaultShapeParamValue,
  assignShapeParamValue,
  compileShapeScript,
  evaluateShapeParams,
  convertPointsToPathCommands
} from '../scene/scene-shape.js';

export {
  NATIVE_PROJECT_FORMAT,
  NATIVE_PROJECT_VERSION,
  nativeMediaUri,
  isNativeProject,
  parseNativeProjectText,
  sceneToNativeProject,
  sceneFromNativeProject,
  blankNativeProject,
  createRuntimeLayer,
  createRuntimeScene
} from '../native/native-project.js';

export {
  importExternalProject,
  sceneFromImportedText,
  projectDocumentFromImportedText,
  normalizeSceneIdentifiers,
  mapExternalEffectId,
  mapExternalShapeId,
  mapExternalEasing,
  looksLikeExternalProject
} from '../native/external-project-import.js';
