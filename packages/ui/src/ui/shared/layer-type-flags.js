// Capability flags per layer tag, mirroring the element type impls in
// the reference app (Shape/Drawing/Scene/Text/Audio/Camera/NullObject).
// Only the flags the element panel and subpanels consult are listed.
const VISUAL = {
  hasTransform: true,
  hasFill: true,
  hasBorderAndShadow: true,
  hasBlendingMode: true,
  hasOpacity: true,
  hasVisualEffects: true,
  hasGain: true,
  hasVolume: false,
  hasText: false,
};

const FLAGS_BY_TAG = {
  shape: VISUAL,
  drawing: VISUAL,
  vector: VISUAL,
  embedScene: VISUAL,
  group: VISUAL,
  text: { ...VISUAL, hasText: true },
  audio: {
    hasTransform: false,
    hasFill: false,
    hasBorderAndShadow: false,
    hasBlendingMode: false,
    hasOpacity: false,
    hasVisualEffects: false,
    hasGain: true,
    hasVolume: true,
    hasText: false,
  },
  camera: {
    hasTransform: true,
    hasFill: false,
    hasBorderAndShadow: false,
    hasBlendingMode: false,
    hasOpacity: false,
    hasVisualEffects: true,
    hasGain: false,
    hasVolume: false,
    hasText: false,
  },
  nullobj: {
    hasTransform: true,
    hasFill: false,
    hasBorderAndShadow: false,
    hasBlendingMode: false,
    hasOpacity: false,
    hasVisualEffects: true,
    hasGain: false,
    hasVolume: false,
    hasText: false,
  },
};

export function layerTypeFlags(layer) {
  if (!layer) return VISUAL;
  return FLAGS_BY_TAG[layer.tag] || VISUAL;
}
