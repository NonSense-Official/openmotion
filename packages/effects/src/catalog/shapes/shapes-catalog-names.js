import shapeCatalogData from '../../../shape-catalog.json' with { type: 'json' };
import shapeIndexData from '../../../shape-index.json' with { type: 'json' };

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

export { shapeNames as MC_SHAPES };
