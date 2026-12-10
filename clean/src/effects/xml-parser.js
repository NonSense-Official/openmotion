import { IDENTITY_MAT4, parseFixedNumberList } from '../utils/math.js';

function parseEffectXml(xmlText, filename = '') {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error('XML parsing error in ' + filename + ': ' + parserError.textContent);
  }
  const effectEl = doc.querySelector('effect');
  if (!effectEl) {
    throw new Error('No <effect> root tag found in ' + filename);
  }

  const effect = {
    id: effectEl.getAttribute('id') || '',
    name: effectEl.getAttribute('name') || '',
    category: effectEl.getAttribute('category') || '',
    overdraw: effectEl.getAttribute('overdraw') === 'true',
    maxOverdraw: effectEl.getAttribute('max-overdraw') !== null ? parseFloat(effectEl.getAttribute('max-overdraw')) : 0,
    filename,
    params: [],
    passes: [],
    shader: null,
    vertexShader: null,
    script: null
  };

  const paramsEl = doc.querySelector('params');
  if (paramsEl) {
    for (const paramEl of paramsEl.children) {
      const paramType = paramEl.tagName.toLowerCase();
      if (paramType === 'section' || paramType === 'tip') continue;
      const paramId = paramEl.getAttribute('id');
      if (!paramId) continue;

      const rawDefault = paramEl.getAttribute('default') ?? paramEl.getAttribute('value');
      const param = {
        type: paramType,
        id: paramId,
        label: paramEl.getAttribute('label') || paramEl.getAttribute('id'),
        srcType: paramEl.getAttribute('srcType') || null,
        defaultValue: resolveDefaultValue(rawDefault, paramType),
        min: paramEl.getAttribute('min') !== null ? parseFloat(paramEl.getAttribute('min')) : null,
        max: paramEl.getAttribute('max') !== null ? parseFloat(paramEl.getAttribute('max')) : null,
        step: paramEl.getAttribute('step') !== null ? parseFloat(paramEl.getAttribute('step')) : 0.01,
        valueType: paramEl.getAttribute('type') || null,
        choices: []
      };

      for (const choiceEl of paramEl.querySelectorAll('choice')) {
        param.choices.push({
          label: choiceEl.getAttribute('label') || choiceEl.getAttribute('value'),
          value: choiceEl.getAttribute('value')
        });
      }
      effect.params.push(param);
    }
  }

  const passesEl = doc.querySelector('passes');
  if (passesEl) {
    for (const passEl of passesEl.querySelectorAll('pass')) {
      effect.passes.push({
        target: passEl.getAttribute('target') || null
      });
    }
  }

  const fragmentShaderEls = Array.from(doc.querySelectorAll('shader[type="fragment"]'));
  if (fragmentShaderEls.length) {
    effect.shaders = fragmentShaderEls.map((shaderEl) => ({
      type: 'fragment',
      group: shaderEl.getAttribute('group') || '0',
      precision: shaderEl.getAttribute('precision') || 'mediump',
      code: shaderEl.textContent.trim()
    }));
    effect.shader = effect.shaders[0];
  }

  const scriptEls = Array.from(doc.querySelectorAll('script'));
  if (scriptEls.length) {
    let external = null;
    let lang = 'js';
    const codeBlocks = [];
    for (const scriptEl of scriptEls) {
      lang = scriptEl.getAttribute('lang') || lang;
      const extAttr = scriptEl.getAttribute('external');
      if (extAttr) {
        external = external || extAttr;
        continue;
      }
      const trimmed = scriptEl.textContent.trim();
      if (trimmed) {
        codeBlocks.push(trimmed);
      }
    }
    effect.script = {
      lang,
      external,
      code: codeBlocks.length ? codeBlocks.join('\n\n') : null
    };
  }

  const vertexShaderEl = doc.querySelector('shader[type="vertex"]');
  if (vertexShaderEl) {
    effect.vertexShader = {
      type: 'vertex',
      precision: vertexShaderEl.getAttribute('precision') || (effect.shader && effect.shader.precision) || 'mediump',
      code: vertexShaderEl.textContent.trim()
    };
  }

  effect.isNative = !effect.shader && !effect.script;
  return effect;
}

function resolveDefaultValue(rawValue, paramType) {
  if (rawValue == null) {
    if (paramType === 'switch') return false;
    if (paramType === 'selector') return 0;
    if (paramType === 'point') return [0, 0];
    if (paramType === 'xyz') return [0, 0, 0];
    if (paramType === 'hue-disc') return [0, 1, 0];
    if (paramType === 'color') return [1, 1, 1, 1];
    if (paramType === 'orient') return IDENTITY_MAT4.slice();
    return 0;
  }
  if (paramType === 'switch') {
    return String(rawValue).toLowerCase() === 'true';
  }
  if (paramType === 'selector') {
    const parsed = parseInt(rawValue, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (paramType === 'point') {
    return parseFixedNumberList(rawValue, 2);
  }
  if (paramType === 'xyz' || paramType === 'hue-disc') {
    return parseFixedNumberList(rawValue, 3);
  }
  if (paramType === 'orient') {
    return IDENTITY_MAT4.slice();
  }
  if (paramType === 'color') {
    const hex = String(rawValue).replace('#', '');
    if (hex.length === 8) {
      const a = parseInt(hex.substring(0, 2), 16) / 255;
      const r = parseInt(hex.substring(2, 4), 16) / 255;
      const g = parseInt(hex.substring(4, 6), 16) / 255;
      const b = parseInt(hex.substring(6, 8), 16) / 255;
      return [r, g, b, a];
    } else if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16) / 255;
      const g = parseInt(hex.substring(2, 4), 16) / 255;
      const b = parseInt(hex.substring(4, 6), 16) / 255;
      return [r, g, b, 1];
    }
    return [1, 1, 1, 1];
  }
  return parseFloat(rawValue);
}

const AMFX_MAGIC = [65, 77, 70, 88];
const textEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
const textDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
const CHACHA_CONSTANTS = new Uint32Array([1634760805, 857760878, 2036477234, 1797285236]);
const CHACHA_ROUND_KEYS = new Uint32Array([2654435769, 2246822507, 3266489909, 668265263, 374761393, 3550635116, 4251993797, 3042594569]);
const chachaState = new Uint32Array(16);
const chachaBlockWords = new Uint32Array(16);
const chachaKeystream = new Uint8Array(64);

function rotl32(value, shift) {
  return ((value << shift) | (value >>> (32 - shift))) >>> 0;
}

function chachaQuarterRound(state, a, b, c, d) {
  state[a] = (state[a] + state[b]) >>> 0;
  state[d] = rotl32(state[d] ^ state[a], 16);
  state[c] = (state[c] + state[d]) >>> 0;
  state[b] = rotl32(state[b] ^ state[c], 12);
  state[a] = (state[a] + state[b]) >>> 0;
  state[d] = rotl32(state[d] ^ state[a], 8);
  state[c] = (state[c] + state[d]) >>> 0;
  state[b] = rotl32(state[b] ^ state[c], 7);
}

function chachaBlock(input, output) {
  for (let i = 0; i < 16; i++) {
    output[i] = input[i];
  }
  for (let i = 0; i < 10; i++) {
    chachaQuarterRound(output, 0, 4, 8, 12);
    chachaQuarterRound(output, 1, 5, 9, 13);
    chachaQuarterRound(output, 2, 6, 10, 14);
    chachaQuarterRound(output, 3, 7, 11, 15);
    chachaQuarterRound(output, 0, 5, 10, 15);
    chachaQuarterRound(output, 1, 6, 11, 12);
    chachaQuarterRound(output, 2, 7, 8, 13);
    chachaQuarterRound(output, 3, 4, 9, 14);
  }
  for (let i = 0; i < 16; i++) {
    output[i] = (output[i] + input[i]) >>> 0;
  }
}

function chachaXor(data, nonce) {
  const output = new Uint8Array(data.length);
  chachaState[0] = CHACHA_CONSTANTS[0];
  chachaState[1] = CHACHA_CONSTANTS[1];
  chachaState[2] = CHACHA_CONSTANTS[2];
  chachaState[3] = CHACHA_CONSTANTS[3];
  for (let i = 0; i < 8; i++) {
    chachaState[4 + i] = CHACHA_ROUND_KEYS[i];
  }
  chachaState[12] = 0;
  chachaState[13] = nonce >>> 0;
  chachaState[14] = 0;
  chachaState[15] = 0;

  for (let offset = 0; offset < data.length; offset += 64) {
    chachaBlock(chachaState, chachaBlockWords);
    for (let i = 0; i < 16; i++) {
      const word = chachaBlockWords[i];
      chachaKeystream[i * 4] = word & 255;
      chachaKeystream[i * 4 + 1] = (word >>> 8) & 255;
      chachaKeystream[i * 4 + 2] = (word >>> 16) & 255;
      chachaKeystream[i * 4 + 3] = (word >>> 24) & 255;
    }
    const blockLen = Math.min(64, data.length - offset);
    for (let i = 0; i < blockLen; i++) {
      output[offset + i] = data[offset + i] ^ chachaKeystream[i];
    }
    chachaState[12] = (chachaState[12] + 1) >>> 0;
  }
  return output;
}

function fail(message) {
  throw new Error('efek: ' + message);
}

function parseAmfxBinary(input) {
  if (!textDecoder) {
    fail('TextDecoder tidak tersedia');
  }
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length < 8) {
    fail('data efek terlalu pendek');
  }
  if (bytes[0] !== AMFX_MAGIC[0] || bytes[1] !== AMFX_MAGIC[1] || bytes[2] !== AMFX_MAGIC[2] || bytes[3] !== AMFX_MAGIC[3]) {
    fail('header efek tidak dikenal (bukan AMFX)');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 4;
  const version = view.getUint16(offset, true);
  offset += 2;
  if (version !== 3) {
    fail('versi format efek ' + version + ' tidak didukung (butuh 3)');
  }
  offset += 2;

  const stringCount = view.getUint32(offset, true);
  offset += 4;
  const stringTable = new Array(stringCount);
  for (let i = 0; i < stringCount; i++) {
    const byteLen = view.getUint32(offset, true);
    offset += 4;
    if (offset + byteLen > bytes.length) {
      fail('tabel string efek terpotong');
    }
    stringTable[i] = textDecoder.decode(bytes.subarray(offset, offset + byteLen));
    offset += byteLen;
  }

  const ensureBytes = (count) => {
    if (offset + count > bytes.length) {
      fail('data efek terpotong');
    }
  };
  const getString = (index) => (index === 65535 ? null : stringTable[index]);
  const readUint8 = () => {
    ensureBytes(1);
    const value = view.getUint8(offset);
    offset += 1;
    return value;
  };
  const readUint16 = () => {
    ensureBytes(2);
    const value = view.getUint16(offset, true);
    offset += 2;
    return value;
  };
  const readFloat64 = () => {
    ensureBytes(8);
    const value = view.getFloat64(offset, true);
    offset += 8;
    return value;
  };

  let cipherStreamIndex = 0;
  const readEncryptedString = () => {
    ensureBytes(4);
    const byteLen = view.getUint32(offset, true);
    offset += 4;
    if (byteLen === 4294967295) return null;
    ensureBytes(byteLen);
    const slice = bytes.subarray(offset, offset + byteLen);
    offset += byteLen;
    return textDecoder.decode(chachaXor(slice, cipherStreamIndex++));
  };

  const readDefaultValue = () => {
    const tag = readUint8();
    if (tag === 0) return false;
    if (tag === 1) return true;
    if (tag === 2) return readFloat64();
    if (tag === 3) {
      const length = readUint8();
      const arr = new Array(length);
      for (let i = 0; i < length; i++) {
        arr[i] = readFloat64();
      }
      return arr;
    }
    fail('tag nilai efek tidak dikenal: ' + tag);
    return null;
  };

  const readOptionalFloat64 = () => (readUint8() === 1 ? readFloat64() : null);

  const id = getString(readUint16());
  const name = getString(readUint16());
  const category = getString(readUint16());
  const filename = getString(readUint16());
  const overdraw = readUint8() === 1;
  const maxOverdraw = readFloat64();

  const paramCount = readUint16();
  const params = new Array(paramCount);
  for (let i = 0; i < paramCount; i++) {
    const type = getString(readUint16());
    const paramId = getString(readUint16());
    const label = getString(readUint16());
    const srcType = getString(readUint16());
    const valueType = getString(readUint16());
    const defaultValue = readDefaultValue();
    const min = readOptionalFloat64();
    const max = readOptionalFloat64();
    const step = readFloat64();
    const choiceCount = readUint16();
    const choices = new Array(choiceCount);
    for (let j = 0; j < choiceCount; j++) {
      choices[j] = {
        label: getString(readUint16()),
        value: getString(readUint16())
      };
    }
    params[i] = {
      type,
      id: paramId,
      label,
      srcType,
      defaultValue,
      min,
      max,
      step,
      valueType,
      choices
    };
  }

  const passCount = readUint16();
  const passes = new Array(passCount);
  for (let i = 0; i < passCount; i++) {
    passes[i] = {
      target: getString(readUint16())
    };
  }

  const shaderCount = readUint16();
  const shaders = new Array(shaderCount);
  for (let i = 0; i < shaderCount; i++) {
    shaders[i] = {
      type: 'fragment',
      group: getString(readUint16()),
      precision: getString(readUint16()),
      code: readEncryptedString()
    };
  }

  const effect = {
    id,
    name,
    category,
    overdraw,
    maxOverdraw,
    filename,
    params,
    passes,
    shader: null,
    vertexShader: null,
    script: null
  };

  if (shaders.length) {
    effect.shaders = shaders;
    effect.shader = shaders[0];
  }
  if (readUint8() === 1) {
    effect.vertexShader = {
      type: 'vertex',
      precision: getString(readUint16()),
      code: readEncryptedString()
    };
  }
  if (readUint8() === 1) {
    effect.script = {
      lang: getString(readUint16()),
      external: getString(readUint16()),
      code: readEncryptedString()
    };
  }
  return effect;
}

export { parseEffectXml, parseAmfxBinary };
