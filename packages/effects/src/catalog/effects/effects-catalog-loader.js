import effectCategoryData from '../../../effect-categories.json' with { type: 'json' };

const EFFECT_FAMILIES = effectCategoryData;
const FALLBACK_THUMBNAIL = './icons/icon-066.svg';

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
  return 'Effect ' + lastSegment;
}

function catalogEntryFromIndexPair([effectId, fileName]) {
  return {
    id: effectId,
    file: fileName,
    name: titleFromEffectId(effectId),
    category: 'other',
    categoryLabel: 'Other Effects',
    desc: '',
    tags: [],
    thumb: FALLBACK_THUMBNAIL,
    settings: []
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

export { loadEffectCatalog, EFFECT_FAMILIES };
