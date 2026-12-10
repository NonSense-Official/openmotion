import { mcInternal, uiState, registerUiAction } from './ui-store.js';
import { MC_FONTS } from '../catalog/fonts-catalog.js';

const ALIGNMENT_ICONS = {
  left: './icons/mc_textalign_left.svg',
  center: './icons/mc_textalign_center.svg',
  right: './icons/mc_textalign_right.svg',
  justify: './icons/mc_textalign_justify.svg',
};
const ALIGNMENT_ORDER = ['left', 'center', 'right', 'justify'];
const TEXT_SWATCHES = [
  '#ffffff', '#000000', '#808080', '#c0c0c0',
  '#ff3b30', '#ff9500', '#ffcc00', '#34c759',
  '#00ffa8', '#00c7be', '#30b0c7', '#007aff',
  '#5856d6', '#af52de', '#ff2d55', '#a2845e',
];
const POPUP_IDS = {
  font: 'mc-text-font-popup',
  size: 'mc-text-size-popup',
  spacing: 'mc-text-spacing-popup',
  color: 'mc-text-color-popup',
};

const editing = {
  layer: null,
  snapshotBefore: null,
  openPopup: null,
};

const byId = (id) => document.getElementById(id);

function markChanged() {
  mcInternal.isDirty = true;
  if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
}

function setText(id, value) {
  const node = byId(id);
  if (node) node.textContent = value;
}

function setInputValue(id, value) {
  const node = byId(id);
  if (node) node.value = value;
}

function ensureGoogleFont(fontName) {
  if (!fontName || fontName === 'Roboto' || fontName === 'sans-serif') return;
  if (document.querySelector(`link[data-font="${fontName}"]`)) return;
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.dataset.font = fontName;
  const family = encodeURIComponent(fontName).replace(/%20/g, '+');
  stylesheet.href = `https://fonts.googleapis.com/css2?family=${family}:wght@300;400;500;600;700;800;900&display=swap`;
  document.head.appendChild(stylesheet);
  if (document.fonts && document.fonts.load) {
    document.fonts.load(`16px "${fontName}"`).then(() => {
      if (mcInternal && mcInternal.renderEngine) {
        mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
      }
    }).catch(() => {});
  }
}

function closeTextPopups() {
  document.querySelectorAll('.mc-text-popup').forEach((popup) => popup.classList.remove('open'));
  const backdrop = byId('mc-text-popup-backdrop');
  if (backdrop) backdrop.style.display = 'none';
  editing.openPopup = null;
}

function openTextPopup(kind, trigger) {
  if (editing.openPopup === kind) {
    closeTextPopups();
    return;
  }
  closeTextPopups();
  if (kind === 'font') buildQuickFontList();
  const popup = byId(POPUP_IDS[kind]);
  if (!popup) return;
  if (trigger) {
    const connector = popup.querySelector('.mc-text-popup-connector');
    if (connector) {
      const triggerRect = trigger.getBoundingClientRect();
      const center = triggerRect.left + triggerRect.width / 2 - 8;
      connector.style.left = `${Math.max(12, Math.min(window.innerWidth - 30, center))}px`;
    }
  }
  const backdrop = byId('mc-text-popup-backdrop');
  if (backdrop) backdrop.style.display = 'block';
  popup.classList.add('open');
  editing.openPopup = kind;
}

function fontChoiceNode(font, className, previewClass, nameClass, previewText, onPick) {
  ensureGoogleFont(font.family);
  const activeName = (editing.layer && editing.layer.font) || 'Roboto';
  const node = document.createElement('div');
  node.className = `${className}${font.name === activeName ? ' active' : ''}`;
  const preview = document.createElement('div');
  preview.className = previewClass;
  preview.style.fontFamily = `'${font.family}', sans-serif`;
  preview.textContent = previewText;
  const name = document.createElement('div');
  name.className = nameClass;
  name.textContent = font.name;
  node.append(preview, name);
  node.addEventListener('click', onPick);
  return node;
}

function buildQuickFontList() {
  const host = byId('mc-text-minifont-list');
  if (!host) return;
  host.innerHTML = '';
  MC_FONTS.slice(0, 12).forEach((font) => {
    host.appendChild(fontChoiceNode(
      font,
      'mc-mini-font-item',
      'mc-mini-font-preview',
      'mc-mini-font-name',
      'Ag',
      () => {
        chooseFont(font.name);
        closeTextPopups();
      },
    ));
  });
}

function buildFontBrowser(filterText = '') {
  const grid = byId('mc-fb-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const query = filterText.toLowerCase().trim();
  MC_FONTS
    .filter((font) => !query || font.name.toLowerCase().includes(query))
    .forEach((font) => {
      grid.appendChild(fontChoiceNode(
        font,
        'mc-fb-card',
        'mc-fb-card-preview',
        'mc-fb-card-name',
        'Sample',
        () => {
          chooseFont(font.name);
          const modal = byId('mc-font-browser-modal');
          if (modal) modal.classList.remove('open');
        },
      ));
    });
}

function chooseFont(fontName) {
  if (!editing.layer) return;
  editing.layer.font = fontName;
  ensureGoogleFont(fontName);
  setText('mc-text-font-label', fontName);
  buildQuickFontList();
  markChanged();
}

function chooseFontSize(size) {
  if (!editing.layer) return;
  const bounded = Math.max(6, Math.min(300, size));
  editing.layer.fontSize = bounded;
  setText('mc-text-size-label', `${bounded} pt`);
  setText('mc-text-size-stepper-val', `${bounded} pt`);
  setInputValue('mc-text-size-slider', bounded);
  markChanged();
}

function chooseAlignment(alignment) {
  if (!editing.layer) return;
  editing.layer.align = alignment;
  const icon = byId('mc-img-text-align');
  if (icon) icon.src = ALIGNMENT_ICONS[alignment] || ALIGNMENT_ICONS.center;
  markChanged();
}

function chooseLetterSpacing(value) {
  if (!editing.layer) return;
  editing.layer.letterSpacing = value;
  setText('mc-letter-spacing-val', `${value > 0 ? '+' : ''}${value.toFixed(2)} em`);
  setInputValue('mc-letter-spacing-slider', value);
  markChanged();
}

function chooseLineSpacing(value) {
  if (!editing.layer) return;
  editing.layer.lineSpacing = value;
  setText('mc-line-spacing-val', `${value.toFixed(2)}×`);
  setInputValue('mc-line-spacing-slider', value);
  markChanged();
}

function hexToRgba(hexValue) {
  let digits = String(hexValue || '#ffffffff').trim().replace(/^#/, '');
  if (digits.length === 3) digits = `${digits.split('').map((digit) => digit + digit).join('')}ff`;
  else if (digits.length === 6) digits += 'ff';
  else if (digits.length !== 8) digits = 'ffffffff';
  const channel = (start, fallback) => (parseInt(digits.slice(start, start + 2), 16) || fallback) / 255;
  return [channel(0, 0), channel(2, 0), channel(4, 0), channel(6, 255)];
}

function chooseTextColor(hex) {
  if (!editing.layer) return;
  editing.layer.color = hex;
  editing.layer.fillColor = hexToRgba(hex);
  const preview = byId('mc-text-color-swatch');
  if (preview) preview.style.background = hex;
  setInputValue('mc-text-hex-input', hex.toUpperCase());
  setInputValue('mc-text-native-picker', hex.slice(0, 7));
  document.querySelectorAll('.mc-text-swatch').forEach((swatch) => {
    swatch.classList.toggle('active', swatch.dataset.color.toLowerCase() === hex.toLowerCase());
  });
  markChanged();
}

function buildColorSwatches() {
  const grid = byId('mc-text-swatches-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const current = ((editing.layer && editing.layer.color) || '#ffffff').toLowerCase();
  TEXT_SWATCHES.forEach((color) => {
    const swatch = document.createElement('div');
    swatch.className = `mc-text-swatch${color.toLowerCase() === current ? ' active' : ''}`;
    swatch.dataset.color = color;
    swatch.style.background = color;
    swatch.addEventListener('click', () => chooseTextColor(color));
    grid.appendChild(swatch);
  });
}

function layerColorAsHex(layer) {
  if (layer.color) return layer.color;
  if (!Array.isArray(layer.fillColor)) return '#ffffff';
  const part = (value) => Math.round((value || 0) * 255).toString(16).padStart(2, '0');
  return `#${part(layer.fillColor[0])}${part(layer.fillColor[1])}${part(layer.fillColor[2])}`;
}

function setDisplay(id, display) {
  const node = byId(id);
  if (node) node.style.display = display;
}

function openTextEditor(layer) {
  if (!layer || layer.tag !== 'text') return;
  editing.layer = layer;
  editing.snapshotBefore = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;

  ['mc-navbar-default', 'mc-navbar-element', 'mc-navbar-liveshape', 'mc-navbar-editpoints', 'mc-navbar-drawing']
    .forEach((id) => setDisplay(id, 'none'));
  setDisplay('mc-navbar-textedit', 'flex');
  setDisplay('mc-element-edit-panel', 'none');
  setDisplay('mc-timeline-view', 'none');
  setDisplay('mc-text-edit-bar', 'block');

  const input = byId('mc-text-input-box');
  if (input) {
    input.value = layer.textContent || '';
    setTimeout(() => {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }, 50);
  }

  chooseAlignment(layer.align || 'center');
  const fontName = layer.font || 'Roboto';
  ensureGoogleFont(fontName);
  setText('mc-text-font-label', fontName);
  chooseFontSize(layer.fontSize || 28);
  chooseLetterSpacing(layer.letterSpacing !== undefined ? layer.letterSpacing : 0);
  chooseLineSpacing(layer.lineSpacing !== undefined ? layer.lineSpacing : 1);
  chooseTextColor(layerColorAsHex(layer));
  buildQuickFontList();
  buildColorSwatches();
  closeTextPopups();
}

function closeTextEditor(commit = true) {
  if (!editing.layer) return;
  if (commit && editing.snapshotBefore && mcInternal.pushUndo) {
    mcInternal.pushUndo(editing.snapshotBefore);
    if (mcInternal.appendLogMessage) {
      mcInternal.appendLogMessage(`[EDIT] Text editing finished: ${editing.layer.label || 'Text'}`);
    }
  }
  closeTextPopups();
  const modal = byId('mc-font-browser-modal');
  if (modal) modal.classList.remove('open');
  setDisplay('mc-navbar-textedit', 'none');
  setDisplay('mc-text-edit-bar', 'none');
  if (uiState.currentSelectedLayer) {
    setDisplay('mc-navbar-element', 'flex');
    setDisplay('mc-element-edit-panel', 'flex');
  } else {
    setDisplay('mc-navbar-default', 'flex');
    setDisplay('mc-timeline-view', 'flex');
  }
  editing.layer = null;
  editing.snapshotBefore = null;
}

function onClick(id, handler) {
  const node = byId(id);
  if (node) node.addEventListener('click', handler);
  return node;
}

function onInput(id, handler) {
  const node = byId(id);
  if (node) node.addEventListener('input', handler);
  return node;
}

function importFontFile(file, modal) {
  if (!file) return;
  const fontName = file.name.replace(/\.[^/.]+$/, '');
  const reader = new FileReader();
  reader.onload = async (event) => {
    try {
      const face = new FontFace(fontName, event.target.result);
      await face.load();
      document.fonts.add(face);
      if (mcInternal.renderEngine) {
        if (!mcInternal.renderEngine.customFonts) mcInternal.renderEngine.customFonts = new Map();
        mcInternal.renderEngine.customFonts.set(fontName, fontName);
      }
      MC_FONTS.unshift({ name: fontName, family: fontName, popular: true });
      chooseFont(fontName);
      if (modal) modal.classList.remove('open');
    } catch (error) {
      alert(`Could not load the font file: ${error.message}`);
    }
  };
  reader.readAsArrayBuffer(file);
}

function initTextEditorEvents() {
  onClick('mc-btn-text-align', () => {
    if (!editing.layer) return;
    const current = ALIGNMENT_ORDER.indexOf(editing.layer.align || 'center');
    chooseAlignment(ALIGNMENT_ORDER[(current + 1) % ALIGNMENT_ORDER.length]);
  });
  [['mc-btn-text-font', 'font'], ['mc-btn-text-size', 'size'], ['mc-btn-text-spacing', 'spacing'], ['mc-btn-text-color', 'color']]
    .forEach(([id, kind]) => {
      const button = byId(id);
      if (button) button.addEventListener('click', () => openTextPopup(kind, button));
    });
  onClick('mc-text-popup-backdrop', closeTextPopups);
  onClick('mc-btn-text-ok', () => closeTextEditor(true));

  onInput('mc-text-input-box', (event) => {
    if (!editing.layer) return;
    editing.layer.textContent = event.target.value;
    markChanged();
  });

  onClick('mc-btn-size-minus', () => {
    if (editing.layer) chooseFontSize((editing.layer.fontSize || 28) - 2);
  });
  onClick('mc-btn-size-plus', () => {
    if (editing.layer) chooseFontSize((editing.layer.fontSize || 28) + 2);
  });
  onInput('mc-text-size-slider', (event) => chooseFontSize(parseInt(event.target.value, 10)));
  onInput('mc-letter-spacing-slider', (event) => chooseLetterSpacing(parseFloat(event.target.value)));
  onInput('mc-line-spacing-slider', (event) => chooseLineSpacing(parseFloat(event.target.value)));
  onClick('mc-btn-spacing-reset', () => {
    chooseLetterSpacing(0);
    chooseLineSpacing(1);
  });

  const nativePicker = byId('mc-text-native-picker');
  onClick('mc-btn-text-eyedropper', async () => {
    if (window.EyeDropper) {
      try {
        const picked = await new window.EyeDropper().open();
        if (picked && picked.sRGBHex) chooseTextColor(picked.sRGBHex);
      } catch { /* picker dismissed */ }
    } else if (nativePicker) {
      nativePicker.click();
    }
  });
  if (nativePicker) {
    nativePicker.addEventListener('input', (event) => chooseTextColor(event.target.value));
  }
  onInput('mc-text-hex-input', (event) => {
    let value = event.target.value.trim();
    if (!value.startsWith('#')) value = `#${value}`;
    if (/^#[0-9a-fA-F]{6}$/.test(value) || /^#[0-9a-fA-F]{8}$/.test(value)) {
      chooseTextColor(value);
    }
  });

  const fontBrowser = byId('mc-font-browser-modal');
  onClick('mc-btn-view-all-fonts', () => {
    closeTextPopups();
    if (fontBrowser) {
      fontBrowser.classList.add('open');
      buildFontBrowser();
    }
  });
  onClick('mc-btn-fb-back', () => {
    if (fontBrowser) fontBrowser.classList.remove('open');
  });
  onInput('mc-fb-search-input', (event) => buildFontBrowser(event.target.value));

  const fileInput = byId('mc-fb-file-input');
  if (fileInput) {
    onClick('mc-btn-fb-import', () => fileInput.click());
    fileInput.addEventListener('change', (event) => {
      importFontFile(event.target.files && event.target.files[0], fontBrowser);
    });
  }
}

export function getActiveTextEditorLayer() {
  return editing.layer;
}

registerUiAction('openTextEditor', openTextEditor);
registerUiAction('closeTextEditor', closeTextEditor);
export { closeTextPopups, openTextEditor, closeTextEditor, initTextEditorEvents, ensureGoogleFont };
