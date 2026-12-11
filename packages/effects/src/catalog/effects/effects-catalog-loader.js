import effectCategoryData from '../../../effect-categories.json' with { type: 'json' };

const EFFECT_CATEGORIES = effectCategoryData;
const FALLBACK_THUMBNAIL = './icons/mc_effects.svg';

let rememberedCatalog = null;

async function requestJsonDocument(address) {
  try {
    const response = await fetch(address);
    if (!response.ok) return { succeeded: false, payload: null };
    return { succeeded: true, payload: await response.json() };
  } catch {
    return { succeeded: false, payload: null };
  }
}

function titleFromEffectId(effectId) {
  const lastSegment = effectId.split('.').pop();
  const spaced = lastSegment.split('-').join(' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function descriptionFromFileName(fileName) {
  return fileName.toLowerCase().endsWith('.xml') ? fileName.slice(0, -4) : fileName;
}

function catalogEntryFromIndexPair([effectId, fileName]) {
  return {
    id: effectId,
    file: fileName,
    name: titleFromEffectId(effectId),
    category: 'other',
    categoryLabel: 'Lainnya',
    desc: descriptionFromFileName(fileName),
    tags: [],
    thumb: FALLBACK_THUMBNAIL,
    params: []
  };
}

async function buildCatalogFromIndex() {
  const indexReply = await requestJsonDocument('/effect-index.json');
  if (!indexReply.succeeded) return null;
  try {
    return Object.entries(indexReply.payload).map(catalogEntryFromIndexPair);
  } catch {
    return null;
  }
}

async function loadEffectCatalog() {
  if (rememberedCatalog) return rememberedCatalog;

  const catalogReply = await requestJsonDocument('/effects-catalog.json');
  if (catalogReply.succeeded) rememberedCatalog = catalogReply.payload;

  if (!rememberedCatalog || !Array.isArray(rememberedCatalog)) {
    const rebuilt = await buildCatalogFromIndex();
    if (rebuilt) rememberedCatalog = rebuilt;
  }

  if (!rememberedCatalog) rememberedCatalog = [];
  return rememberedCatalog;
}

export { loadEffectCatalog, EFFECT_CATEGORIES };
