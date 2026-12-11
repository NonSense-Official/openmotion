import fontCatalogData from '../../../fonts-catalog.json' with { type: 'json' };

const fontCatalog = fontCatalogData;

window.MC_FONTS = fontCatalog;

export { fontCatalog as MC_FONTS };
