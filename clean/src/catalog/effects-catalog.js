import effectCategoryData from '../../effect-categories.json' with { type: 'json' };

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

function stripLeadingHashMark(text) {
  const hashPosition = text.indexOf('#');
  const withoutHash = hashPosition === -1 ? text : text.slice(0, hashPosition) + text.slice(hashPosition + 1);
  return withoutHash.trim();
}

function hexToRgba(hex) {
  const digits = stripLeadingHashMark(String(hex || ''));
  const withAlpha = digits.length === 6 ? digits + 'ff' : digits;
  if (withAlpha.length !== 8) return [1, 1, 1, 1];
  const channels = [];
  for (let offset = 0; offset < 8; offset += 2) {
    channels.push(parseInt(withAlpha.slice(offset, offset + 2), 16) / 255);
  }
  return channels;
}

function channelToHexByte(channelValue) {
  const clamped = Math.max(0, Math.min(1, channelValue || 0));
  return Math.round(clamped * 255).toString(16).padStart(2, '0');
}

function rgbaToHex(channels) {
  if (!Array.isArray(channels)) return '#ffffff';
  return '#' + channelToHexByte(channels[0]) + channelToHexByte(channels[1]) + channelToHexByte(channels[2]);
}

export { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex };
