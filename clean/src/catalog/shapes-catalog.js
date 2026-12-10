import shapeCatalogData from '../../shape-catalog.json' with { type: 'json' };
import shapeIndexData from '../../shape-index.json' with { type: 'json' };
import projectPresetsData from '../../project-presets.json' with { type: 'json' };

function capitalizedLabel(slug) {
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

function shapeDisplayName(indexKey) {
  const bareKey = indexKey.slice(1);
  const slug = bareKey.split('.').pop();
  const catalogEntry = shapeCatalogData[slug] || shapeCatalogData[bareKey];
  return catalogEntry && catalogEntry.name ? catalogEntry.name : capitalizedLabel(slug);
}

function buildShapeNameTable() {
  const table = Object.create(null);
  for (const indexKey of Object.keys(shapeIndexData)) {
    if (indexKey.startsWith('.')) table[indexKey] = shapeDisplayName(indexKey);
  }
  return table;
}

const shapeNames = buildShapeNameTable();
const aspectRatios = projectPresetsData.ratios;
const resolutionHeights = projectPresetsData.resolutions;
const frameRateOptions = projectPresetsData.fpsOptions;
const backgroundOptions = projectPresetsData.backgrounds;

function evenDimension(value) {
  const rounded = Math.max(2, Math.round(value));
  return rounded % 2 ? rounded + 1 : rounded;
}

function sizeForRatio(ratioKey, resolutionHeight) {
  const [ratioWidth, ratioHeight] = aspectRatios[ratioKey] || [16, 9];
  if (ratioWidth >= ratioHeight) {
    return {
      w: evenDimension(resolutionHeight * ratioWidth / ratioHeight),
      h: evenDimension(resolutionHeight)
    };
  }
  return {
    w: evenDimension(resolutionHeight),
    h: evenDimension(resolutionHeight * ratioHeight / ratioWidth)
  };
}

export {
  shapeNames as MC_SHAPES,
  aspectRatios as MC_RATIOS,
  resolutionHeights as MC_RES,
  frameRateOptions as MC_FPS,
  backgroundOptions as MC_BGS,
  evenDimension as mcEven,
  sizeForRatio as mcSizeFromRatio
};
