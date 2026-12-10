function escapeHtml(input) {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateLayerId(length = 22) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let output = '';
  if (window.crypto && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let idx = 0; idx < length; idx++) {
      output += alphabet[bytes[idx] % alphabet.length];
    }
  } else {
    for (let idx = 0; idx < length; idx++) {
      output += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return output;
}

function getAspectClass(width, height) {
  if (!width || !height) return '9-16';
  const ratio = width / height;
  if (Math.abs(ratio - 16 / 9) < 0.15) return '16-9';
  if (Math.abs(ratio - 9 / 16) < 0.15) return '9-16';
  if (Math.abs(ratio - 4 / 5) < 0.15) return '4-5';
  if (Math.abs(ratio - 1) < 0.15) return '1-1';
  if (Math.abs(ratio - 4 / 3) < 0.15) return '4-3';
  return ratio > 1 ? '16-9' : '9-16';
}

function calcDimensions(aspect, resolution) {
  const base = parseInt(resolution, 10) || 720;
  switch (aspect) {
    case '16:9':
      return { w: Math.round((base * 16) / 9 / 2) * 2, h: base };
    case '9:16':
      return { w: base, h: Math.round((base * 16) / 9 / 2) * 2 };
    case '4:5':
      return { w: base, h: Math.round((base * 5) / 4 / 2) * 2 };
    case '1:1':
      return { w: base, h: base };
    case '4:3':
      return { w: Math.round((base * 4) / 3 / 2) * 2, h: base };
    default:
      return { w: 720, h: 1280 };
  }
}

export { escapeHtml, generateLayerId, getAspectClass, calcDimensions };
