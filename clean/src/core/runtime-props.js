import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { parseHexColor } from './easing.js';
import { normalizeBlendMode } from './geometry.js';

export function initRuntimeProps() {
  const runtime = sharedRuntimeState;
  let selectedLayerId = null;
  let pendingSnapshot = null;

  const blendGroups = [
    ['Normal', ['normal']],
    ['Darken', ['multiply', 'darken', 'color-burn', 'linear-burn', 'darker-color']],
    ['Lighten', ['screen', 'lighten', 'color-dodge', 'linear-dodge', 'lighter-color', 'add', 'plus']],
    ['Difference', ['difference', 'diff', 'exclusion', 'subtract', 'divide']],
    ['Contrast', ['overlay', 'soft-overlay', 'soft-light', 'hard-light', 'vivid-light', 'pin-light', 'linear-light']],
    ['Color', ['hue', 'saturation', 'color', 'luminance']],
    ['Mask', ['mask', 'clipping-mask', 'mask-fill', 'mask-exclude', 'exclude', 'dst-in', 'dst-out']],
  ];

  const colorPalette = [
    '#ffff00', '#ff9900', '#ff0000', '#ff00cc', '#9900ff', '#0066ff',
    '#00ccff', '#00cc66', '#ffffff', '#999999', '#000000',
  ];

  const defaultFonts = [
    'Roboto', 'Space Grotesk', 'Montserrat', 'Poppins', 'Oswald', 'Bebas Neue',
    'Inter', 'Playfair Display', 'Anton', 'Pacifico', 'Caveat', 'Dancing Script',
    'Cinzel', 'Permanent Marker', 'Raleway', 'Merriweather', 'Lobster', 'Roboto Mono',
    'Comic Neue', 'Fredoka', 'Kanit', 'Outfit', 'Comfortaa', 'Rubik', 'Righteous',
    'Bungee', 'Abril Fatface', 'Titan One', 'Alfa Slab One', 'Archivo Black',
    'Syne', 'Work Sans', 'Plus Jakarta Sans', 'DM Sans', 'Urbanist',
  ];

  function resolveLayer(id) {
    if (!runtime.activeScene) return null;
    let found = null;
    runtime.walkSceneTree(runtime.activeScene, (scene) => {
      for (const layer of scene.layers || []) {
        if (!found && String(layer.id) === String(id)) found = layer;
      }
    });
    return found;
  }

  function selectedLayer() {
    return resolveLayer(selectedLayerId);
  }

  function renderAtPlayhead() {
    if (runtime.renderEngine) runtime.renderEngine.renderAt(runtime.playheadTimeMs);
  }

  function beginEdit() {
    if (!pendingSnapshot) pendingSnapshot = runtime.sceneSnapshot();
  }

  function commitEdit() {
    if (pendingSnapshot) {
      runtime.pushUndo(pendingSnapshot);
      pendingSnapshot = null;
    }
    runtime.isDirty = true;
    try {
      renderAtPlayhead();
    } catch {}
    try {
      runtime.refreshKeyframeButtons();
    } catch {}
  }

  function setKeyableValue(property, value) {
    if (!property) return;
    property.kfs = property.kfs || [];
    const values = Array.isArray(value) ? value : [value];
    property.value = values;
    if (!property.kfs.length) return;

    const timeSeconds = runtime.playheadTimeMs / 1000;
    const existingIndex = property.kfs.findIndex(
      (keyframe) => Math.abs(Number(keyframe.t) - timeSeconds) < 0.001,
    );
    if (existingIndex >= 0) {
      property.kfs[existingIndex].v = values;
    } else {
      property.kfs.push({ t: timeSeconds, v: values, e: null, easing: null });
    }
    property.kfs.sort((left, right) => left.t - right.t);
  }

  function getFontList() {
    const customFonts = runtime.renderEngine && runtime.renderEngine.customFonts
      ? Array.from(runtime.renderEngine.customFonts.keys()).filter((font) => !font.includes('/'))
      : [];
    const windowFonts = typeof window !== 'undefined' && window.MC_FONTS
      ? window.MC_FONTS.map((font) => font.name)
      : [];
    return Array.from(new Set([...customFonts, ...windowFonts, ...defaultFonts]));
  }

  function ensureGoogleFont(fontName) {
    if (!fontName || fontName === 'Roboto' || fontName === 'sans-serif') return;
    if (runtime.renderEngine && runtime.renderEngine.customFonts
      && runtime.renderEngine.customFonts.has(fontName)) return;
    if (typeof document !== 'undefined' && document.querySelector(`link[data-font="${fontName}"]`)) return;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.dataset.font = fontName;
    const family = encodeURIComponent(fontName).replace(/%20/g, '+');
    link.href = `https://fonts.googleapis.com/css2?family=${family}:wght@300;400;500;600;700;800;900&display=swap`;
    document.head.appendChild(link);

    if (document.fonts && document.fonts.load) {
      document.fonts.load(`16px "${fontName}"`).then(() => {
        runtime.isDirty = true;
        try {
          renderAtPlayhead();
        } catch {}
      }).catch(() => {});
    }
  }

  async function importFontFile(file) {
    if (!file) return null;
    const fontName = file.name.replace(/\.[^/.]+$/, '');
    await window.MC.loadFont(fontName, file);
    if (runtime.renderEngine) runtime.renderEngine.customFonts.set(fontName, fontName);
    if (typeof window !== 'undefined' && window.MC_FONTS) {
      window.MC_FONTS.unshift({ name: fontName, family: fontName, popular: true });
    }
    ensureGoogleFont(fontName);
    return fontName;
  }

  function plainFontName(layer) {
    let name = layer.font || 'Roboto';
    if (name.includes('name=')) {
      const match = name.match(/name=([^&]+)/);
      if (match) name = decodeURIComponent(match[1]).replace(/\.[^/.]+$/, '');
    }
    return name;
  }

  function fontOptionsHtml(fonts, selectedFont) {
    return fonts
      .map((font) => `<option value="${font}"${font === selectedFont ? ' selected' : ''}>${font}</option>`)
      .join('');
  }

  function colorInputValue(hex) {
    return /^#[0-9a-f]{9}$/i.test(hex) ? `#${hex.slice(3)}` : hex;
  }

  function fillTransformFields(panel, layer) {
    const transform = layer.transform || {};
    const location = (transform.location && transform.location.value) || [0, 0];
    const rotation = (transform.rotation && transform.rotation.value) || [0];
    const scale = (transform.scale && transform.scale.value) || [1, 1];
    const field = (selector) => panel.querySelector(selector);
    field('#mc-propX').value = Math.round(Number(location[0]) || 0);
    field('#mc-propY').value = Math.round(Number(location[1]) || 0);
    field('#mc-propR').value = (Number(rotation[0]) || 0).toFixed(1);
    field('#mc-propSX').value = (Number(scale[0]) * 100).toFixed(1);
    field('#mc-propSY').value = (Number(scale[1]) * 100).toFixed(1);
  }

  function fillBorderAndShadowFields(panel, layer) {
    const field = (selector) => panel.querySelector(selector);
    const border = layer.border;
    field('#mc-propBord').checked = Boolean(border && border.size > 0);
    field('#mc-propBordRow').style.display = field('#mc-propBord').checked ? '' : 'none';
    if (border) {
      field('#mc-propBordSize').value = border.size || 0;
      field('#mc-propBordDir').value = border.direction || 'outside';
      field('#mc-propBordColor').value = colorInputValue(runtime.colorChannelToHex(border.color));
    }

    const shadow = layer.shadow;
    field('#mc-propShad').checked = Boolean(
      shadow && shadow.enabled !== false
      && (shadow.size > 0 || (shadow.offset && (shadow.offset[0] || shadow.offset[1]))),
    );
    field('#mc-propShadRow').style.display = field('#mc-propShad').checked ? '' : 'none';
    if (shadow) {
      field('#mc-propShadSize').value = shadow.size || 0;
      field('#mc-propShadX').value = (shadow.offset || [0, 0])[0];
      field('#mc-propShadY').value = (shadow.offset || [0, 0])[1];
      field('#mc-propShadColor').value = colorInputValue(runtime.colorChannelToHex(shadow.color));
    }
  }

  function fillTextFields(panel, layer) {
    const isText = layer.tag === 'text';
    const section = panel.querySelector('#mc-sec-text');
    const row = panel.querySelector('#mc-propTextRow');
    if (section) section.style.display = isText ? '' : 'none';
    if (row) row.style.display = isText ? '' : 'none';
    if (!isText) return;

    const setValue = (selector, value) => {
      const input = panel.querySelector(selector);
      if (input) input.value = value;
    };
    setValue('#mc-propText', layer.textContent || '');
    setValue('#mc-propFontSize', layer.fontSize || 28);
    setValue('#mc-propTextAlign', layer.align || 'center');
    setValue('#mc-propLetterSpacing', layer.letterSpacing !== undefined ? layer.letterSpacing : 0);
    setValue('#mc-propLineSpacing', layer.lineSpacing !== undefined ? layer.lineSpacing : 1);

    const currentFont = plainFontName(layer);
    const fontSelect = panel.querySelector('#mc-propFont');
    if (fontSelect) {
      const fonts = getFontList();
      if (!fonts.includes(currentFont)) fonts.unshift(currentFont);
      fontSelect.innerHTML = fontOptionsHtml(fonts, currentFont);
    }
    ensureGoogleFont(currentFont);
  }

  function fillFillFields(panel, layer) {
    const hideFill = layer.tag === 'audio' || layer.fillType === 'media';
    panel.querySelector('#mc-propFillRow').style.display = hideFill ? 'none' : '';
    if (hideFill) return;
    const hex = runtime.colorChannelToHex(layer.fillColor);
    panel.querySelector('#mc-propFill').value = hex;
    if (/^#[0-9a-f]{8}$/i.test(hex)) {
      panel.querySelector('#mc-propColor').value = hex.slice(0, 3) === '#ff' || hex.length === 9
        ? `#${hex.slice(3)}`
        : hex;
    }
  }

  function refreshPropsPanel() {
    const panel = document.getElementById('mc-props');
    if (!panel) return;
    const layer = selectedLayerId != null ? resolveLayer(selectedLayerId) : null;
    const elementBar = document.getElementById('mc-elembar');

    if (!layer) {
      panel.classList.remove('on');
      if (elementBar) elementBar.classList.remove('on');
      try {
        runtime.refreshElementBar(null);
      } catch {}
      return;
    }

    panel.classList.add('on');
    if (elementBar) elementBar.classList.add('on');
    try {
      runtime.refreshElementBar(layer);
    } catch {}

    fillTransformFields(panel, layer);
    try {
      runtime.refreshKeyframeButtons();
    } catch {}
    fillBorderAndShadowFields(panel, layer);

    panel.querySelector('#mc-pname2').textContent = layer.label || layer.id || 'Layer';
    panel.querySelector('#mc-ptype2').textContent = (layer.tag || '')
      + (layer.shapeType ? ` · ${layer.shapeType}` : '');

    const opacity = layer.transform && layer.transform.opacity && layer.transform.opacity.value
      ? Number(layer.transform.opacity.value[0])
      : 1;
    panel.querySelector('#mc-propOp').value = Math.round(opacity * 100);
    panel.querySelector('#mc-propOpv').textContent = `${Math.round(opacity * 100)}%`;
    panel.querySelector('#mc-propBlend').value = normalizeBlendMode(layer.blendMode);

    fillTextFields(panel, layer);
    fillFillFields(panel, layer);
  }

  function blendOptionsHtml() {
    return blendGroups.map(([group, modes]) => {
      const options = modes.map((mode) => `<option value="${mode}">${mode}</option>`).join('');
      return `<optgroup label="${group}">${options}</optgroup>`;
    }).join('');
  }

  function propsPanelHtml() {
    return `
      <div class="mc-props-head"><strong id="mc-pname2">-</strong><span id="mc-ptype2"></span><button class="iconbtn" type="button" id="mc-pclose" style="width:28px;height:28px">✕</button></div>
      <div class="mc-props-sec" id="mc-sec-text" style="display:none">Teks &amp; Tipografi</div>
      <div id="mc-propTextRow" style="display:none">
        <label class="field">Isi Teks<textarea id="mc-propText" rows="2" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px;font-size:.82rem" spellcheck="false"></textarea></label>
        <label class="field" style="margin-top:6px">Pilihan Fon<div style="display:flex;gap:6px"><select id="mc-propFont" style="flex:1"></select><input type="file" id="mc-propFontFile" accept=".ttf,.otf,.woff,.woff2" style="display:none"><button type="button" class="btn sm" id="mc-propFontImport" title="Impor file fon (.ttf, .otf, .woff)" style="white-space:nowrap">+ Impor</button></div></label>
        <div class="mc-props-row" style="margin-top:6px"><label class="field" style="flex:1">Ukuran<input type="number" id="mc-propFontSize" min="6" max="600" step="1"></label><label class="field" style="flex:1">Align<select id="mc-propTextAlign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label></div>
        <div class="mc-props-row" style="margin-top:6px"><label class="field" style="flex:1">Spasi Huruf<input type="number" id="mc-propLetterSpacing" step="0.05" value="0"></label><label class="field" style="flex:1">Spasi Baris<input type="number" id="mc-propLineSpacing" step="0.05" value="1"></label></div>
      </div>
      <div class="mc-props-sec" id="mc-sec-blend">Blending &amp; Opacity</div>
      <label class="field mc-props-row"><span style="width:56px">Opacity</span><input type="range" id="mc-propOp" min="0" max="100" step="1" value="100"><span id="mc-propOpv">100%</span></label>
      <label class="field">Blend mode<select id="mc-propBlend">${blendOptionsHtml()}</select></label>
      <div class="mc-props-sec" id="mc-sec-fill">Color &amp; Fill</div>
      <div id="mc-propFillRow"><div class="mc-props-row"><input type="color" id="mc-propColor" title="Pilih warna"><input type="text" id="mc-propFill" placeholder="#ff000000" spellcheck="false"></div><div id="mc-propSw"></div></div>
      <div class="mc-props-sec" id="mc-sec-xf">Move &amp; Transform</div>
      <div class="mc-props-row"><label class="field" style="flex:1">X<input type="number" id="mc-propX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="mc-propY" step="1"></label></div>
      <div class="mc-props-row"><label class="field" style="flex:1">Rot °<input type="number" id="mc-propR" step="0.1"></label><label class="field" style="flex:1">Skala X %<input type="number" id="mc-propSX" step="0.1"></label></div>
      <div class="mc-props-row"><label class="field" style="flex:1">Skala Y %<input type="number" id="mc-propSY" step="0.1"></label><button class="iconbtn on" type="button" id="mc-propLink" title="Kunci skala X &amp; Y biar selaras" style="width:44px;height:34px">🔗</button></div>
      <div class="mc-props-sec" id="mc-sec-bord">Border &amp; Shadow</div>
      <label class="check"><input type="checkbox" id="mc-propBord"><span>Border (stroke)</span></label>
      <div class="mc-props-row" id="mc-propBordRow"><label class="field" style="flex:1">Lebar<input type="number" id="mc-propBordSize" min="0" step="1"></label><input type="color" id="mc-propBordColor" title="Warna border"><select id="mc-propBordDir" style="width:92px"><option value="outside">Luar</option><option value="center">Tengah</option><option value="inside">Dalam</option></select></div>
      <label class="check"><input type="checkbox" id="mc-propShad"><span>Bayangan</span></label>
      <div class="mc-props-row" id="mc-propShadRow"><label class="field" style="flex:1">Size<input type="number" id="mc-propShadSize" min="0" step="1"></label><input type="color" id="mc-propShadColor" title="Warna bayangan"><label class="field" style="flex:1">X<input type="number" id="mc-propShadX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="mc-propShadY" step="1"></label></div>`;
  }

  function buildPropsPanel() {
    if (document.getElementById('mc-props')) return;

    const style = document.createElement('style');
    style.textContent = '#mc-props{position:fixed;top:56px;right:8px;width:268px;max-height:calc(100vh - 200px);overflow:auto;background:var(--panel);border:1px solid var(--line2);border-radius:14px;z-index:9998;display:none;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:10px 12px 14px}#mc-props.on{display:block}.mc-props-head{display:flex;gap:6px;align-items:center;justify-content:space-between}.mc-props-head strong{font-size:.9rem}.mc-props-head span{font-size:.64rem;color:var(--muted);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mc-props-sec{font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:12px 0 6px;border-top:1px solid var(--line2);padding-top:10px}.mc-props-sec:first-of-type{border-top:0;padding-top:0;margin-top:4px}.mc-props-row{display:flex;gap:6px;align-items:center}.mc-props-row input[type=text]{flex:1;min-width:0;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:7px 8px;font-size:.8rem}#mc-propColor{width:36px;height:32px;padding:0;border:1px solid var(--line2);border-radius:8px;background:var(--card);cursor:pointer}#mc-propBlend,#mc-propOp{width:100%}#mc-propSw{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#mc-propSw i{width:20px;height:20px;border-radius:5px;cursor:pointer;border:1px solid rgba(255,255,255,.3);display:block}#mc-propOpv{font-size:.78rem;min-width:38px;text-align:right}';
    document.head.appendChild(style);

    const panel = document.createElement('div');
    panel.id = 'mc-props';
    panel.innerHTML = propsPanelHtml();
    document.body.appendChild(panel);

    const field = (selector) => panel.querySelector(selector);
    const liveRender = () => {
      runtime.isDirty = true;
      try {
        renderAtPlayhead();
      } catch {}
    };

    const swatches = field('#mc-propSw');
    for (const color of colorPalette) {
      const swatch = document.createElement('i');
      swatch.style.background = color;
      swatch.title = color;
      swatch.addEventListener('click', () => {
        const layer = selectedLayer();
        if (!layer) return;
        beginEdit();
        layer.fillColor = parseHexColor(`ff${color.slice(1)}`);
        field('#mc-propFill').value = `#ff${color.slice(1)}`;
        field('#mc-propColor').value = color;
        commitEdit();
      });
      swatches.appendChild(swatch);
    }

    field('#mc-pclose').addEventListener('click', () => {
      selectedLayerId = null;
      panel.classList.remove('on');
    });

    const opacityInput = field('#mc-propOp');
    opacityInput.addEventListener('input', () => {
      const layer = selectedLayer();
      if (!layer || !layer.transform) return;
      runtime.activeCurveProperty = 'op';
      beginEdit();
      layer.transform.opacity = layer.transform.opacity || { value: [1], kfs: [] };
      setKeyableValue(layer.transform.opacity, Number(opacityInput.value) / 100);
      field('#mc-propOpv').textContent = `${opacityInput.value}%`;
      liveRender();
    });
    opacityInput.addEventListener('change', commitEdit);

    field('#mc-propBlend').addEventListener('change', (event) => {
      const layer = selectedLayer();
      if (!layer) return;
      beginEdit();
      layer.blendMode = event.target.value;
      commitEdit();
    });

    const fillTextInput = field('#mc-propFill');
    fillTextInput.addEventListener('change', () => {
      const rawValue = String(fillTextInput.value || '').trim();
      if (!/^#?[0-9a-f]{6,8}$/i.test(rawValue)) {
        refreshPropsPanel();
        return;
      }
      const hex = rawValue[0] === '#' ? rawValue.slice(1) : rawValue;
      const fullHex = hex.length === 6 ? `ff${hex}` : hex.length === 7 ? `ff${hex.slice(1)}` : hex;
      const layer = selectedLayer();
      if (!layer) return;
      beginEdit();
      layer.fillColor = parseHexColor(`#${fullHex}`);
      commitEdit();
    });

    const fillColorInput = field('#mc-propColor');
    fillColorInput.addEventListener('input', (event) => {
      const layer = selectedLayer();
      if (!layer) return;
      beginEdit();
      layer.fillColor = parseHexColor(`ff${String(event.target.value).slice(1)}`);
      liveRender();
      fillTextInput.value = `#ff${String(event.target.value).slice(1)}`;
    });
    fillColorInput.addEventListener('change', commitEdit);

    let scaleLinked = true;
    const selectedTransform = () => {
      const layer = selectedLayer();
      return layer && layer.transform ? layer.transform : null;
    };
    const bindTransformChange = (selector, activeProperty, applyChange) => {
      field(selector).addEventListener('change', () => {
        runtime.activeCurveProperty = activeProperty;
        const layer = selectedLayer();
        if (layer) layer.userTouched = true;
        const transform = selectedTransform();
        if (!transform) return;
        applyChange(transform);
      });
    };
    const locationValues = (transform) => [
      Number(field('#mc-propX').value) || 0,
      Number(field('#mc-propY').value) || 0,
      (transform.location.value && transform.location.value[2]) || 0,
    ];

    field('#mc-propLink').addEventListener('click', () => {
      scaleLinked = !scaleLinked;
      field('#mc-propLink').classList.toggle('on', scaleLinked);
    });
    bindTransformChange('#mc-propX', 'loc', (transform) => {
      beginEdit();
      setKeyableValue(transform.location, locationValues(transform));
      commitEdit();
    });
    bindTransformChange('#mc-propY', 'loc', (transform) => {
      beginEdit();
      setKeyableValue(transform.location, locationValues(transform));
      commitEdit();
    });
    bindTransformChange('#mc-propR', 'rot', (transform) => {
      beginEdit();
      setKeyableValue(transform.rotation, Number(field('#mc-propR').value) || 0);
      commitEdit();
    });
    bindTransformChange('#mc-propSX', 'sc', (transform) => {
      const scaleX = (Number(field('#mc-propSX').value) || 0) / 100;
      if (scaleLinked) field('#mc-propSY').value = field('#mc-propSX').value;
      beginEdit();
      setKeyableValue(transform.scale, [
        scaleX,
        scaleLinked ? scaleX : (Number(field('#mc-propSY').value) || 0) / 100,
      ]);
      commitEdit();
    });
    bindTransformChange('#mc-propSY', 'sc', (transform) => {
      const scaleY = (Number(field('#mc-propSY').value) || 0) / 100;
      if (scaleLinked) field('#mc-propSX').value = field('#mc-propSY').value;
      beginEdit();
      setKeyableValue(transform.scale, [
        scaleLinked ? scaleY : (Number(field('#mc-propSX').value) || 0) / 100,
        scaleY,
      ]);
      commitEdit();
    });

    const borderToggle = field('#mc-propBord');
    const applyBorder = (commitAfter) => {
      const layer = selectedLayer();
      if (!layer) return;
      beginEdit();
      if (borderToggle.checked) {
        const size = Math.max(0, Number(field('#mc-propBordSize').value) || 4);
        const color = String(field('#mc-propBordColor').value || '#ffffff');
        layer.border = {
          direction: field('#mc-propBordDir').value || 'outside',
          color: parseHexColor(`ff${color.slice(1)}`),
          size,
          enabled: true,
        };
        field('#mc-propBordSize').value = size;
      } else {
        delete layer.border;
      }
      if (commitAfter) runtime.isDirty = true;
      try {
        renderAtPlayhead();
      } catch {}
      if (commitAfter) commitEdit();
    };
    borderToggle.addEventListener('change', () => {
      field('#mc-propBordRow').style.display = borderToggle.checked ? '' : 'none';
      applyBorder(true);
    });
    field('#mc-propBordSize').addEventListener('change', () => applyBorder(true));
    field('#mc-propBordDir').addEventListener('change', () => applyBorder(true));
    field('#mc-propBordColor').addEventListener('input', () => applyBorder(false));
    field('#mc-propBordColor').addEventListener('change', commitEdit);

    const shadowToggle = field('#mc-propShad');
    const applyShadow = (commitAfter) => {
      const layer = selectedLayer();
      if (!layer) return;
      beginEdit();
      if (shadowToggle.checked) {
        const size = Math.max(0, Number(field('#mc-propShadSize').value) || 8);
        const color = String(field('#mc-propShadColor').value || '#000000');
        layer.shadow = {
          enabled: true,
          direction: 'outside',
          color: parseHexColor(`80${color.slice(1)}`),
          size,
          offset: [
            Number(field('#mc-propShadX').value) || 0,
            Number(field('#mc-propShadY').value) || 4,
          ],
        };
        field('#mc-propShadSize').value = size;
      } else {
        delete layer.shadow;
      }
      if (commitAfter) runtime.isDirty = true;
      try {
        renderAtPlayhead();
      } catch {}
      if (commitAfter) commitEdit();
    };
    shadowToggle.addEventListener('change', () => {
      field('#mc-propShadRow').style.display = shadowToggle.checked ? '' : 'none';
      applyShadow(true);
    });
    field('#mc-propShadSize').addEventListener('change', () => applyShadow(true));
    field('#mc-propShadX').addEventListener('change', () => applyShadow(true));
    field('#mc-propShadY').addEventListener('change', () => applyShadow(true));
    field('#mc-propShadColor').addEventListener('input', () => applyShadow(false));
    field('#mc-propShadColor').addEventListener('change', commitEdit);

    const selectedTextLayer = () => {
      const layer = selectedLayer();
      return layer && layer.tag === 'text' ? layer : null;
    };
    const bindLiveTextInput = (selector, applyValue) => {
      const input = field(selector);
      if (!input) return;
      input.addEventListener('input', () => {
        const layer = selectedTextLayer();
        if (!layer) return;
        beginEdit();
        applyValue(layer, input);
        liveRender();
      });
      input.addEventListener('change', commitEdit);
    };

    bindLiveTextInput('#mc-propText', (layer, input) => {
      layer.textContent = input.value;
    });

    const fontSelect = field('#mc-propFont');
    if (fontSelect) {
      fontSelect.addEventListener('change', () => {
        const layer = selectedTextLayer();
        if (!layer) return;
        beginEdit();
        const chosenFont = fontSelect.value;
        ensureGoogleFont(chosenFont);
        const isCustomFont = runtime.renderEngine
          && runtime.renderEngine.customFonts
          && runtime.renderEngine.customFonts.has(chosenFont);
        layer.font = isCustomFont ? chosenFont : `googlefonts?name=${encodeURIComponent(chosenFont)}`;
        runtime.isDirty = true;
        try {
          renderAtPlayhead();
        } catch {}
        commitEdit();
      });
    }

    const fontImportButton = field('#mc-propFontImport');
    const fontFileInput = field('#mc-propFontFile');
    if (fontImportButton && fontFileInput) {
      fontImportButton.addEventListener('click', () => fontFileInput.click());
      fontFileInput.addEventListener('change', async (event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        try {
          const fontName = await importFontFile(file);
          if (!fontName) return;
          const layer = selectedTextLayer();
          if (layer) {
            beginEdit();
            layer.font = `imported?name=${encodeURIComponent(file.name)}`;
            commitEdit();
          }
          refreshPropsPanel();
          runtime.appendLogMessage(`[FONT] Font ${fontName} berhasil diimpor.`);
        } catch (error) {
          alert(`Gagal impor font: ${error.message}`);
        }
      });
    }

    bindLiveTextInput('#mc-propFontSize', (layer, input) => {
      layer.fontSize = Math.max(1, Number(input.value) || 28);
    });

    const alignSelect = field('#mc-propTextAlign');
    if (alignSelect) {
      alignSelect.addEventListener('change', () => {
        const layer = selectedTextLayer();
        if (!layer) return;
        beginEdit();
        layer.align = alignSelect.value;
        commitEdit();
      });
    }

    bindLiveTextInput('#mc-propLetterSpacing', (layer, input) => {
      layer.letterSpacing = Number(input.value) || 0;
    });
    bindLiveTextInput('#mc-propLineSpacing', (layer, input) => {
      layer.lineSpacing = Math.max(0.1, Number(input.value) || 1);
    });

    const keyframeHeading = document.createElement('div');
    keyframeHeading.className = 'mc-props-sec';
    keyframeHeading.id = 'mc-sec-kf';
    keyframeHeading.textContent = 'Keyframe';

    const keyframeRow = document.createElement('div');
    keyframeRow.className = 'mc-props-row';
    keyframeRow.style.cssText = 'flex-wrap:wrap;gap:5px';

    const keyframeButtons = [
      ['P', 'loc'],
      ['R', 'rot'],
      ['S', 'sc'],
      ['O', 'op'],
    ];
    for (const [label, property] of keyframeButtons) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.keyframeProperty = property;
      button.textContent = `◇ ${label}`;
      button.title = 'Tambah keyframe';
      button.addEventListener('click', () => {
        runtime.activeCurveProperty = property;
        runtime.insertKeyframe(property);
      });
      keyframeRow.appendChild(button);
    }

    const curveButton = document.createElement('button');
    curveButton.type = 'button';
    curveButton.className = 'btn sm';
    curveButton.id = 'mc-open-curve';
    curveButton.textContent = 'Curve…';
    curveButton.disabled = true;
    curveButton.title = 'Buka curve editor';
    curveButton.addEventListener('click', () => runtime.openCurveEditor());
    keyframeRow.appendChild(curveButton);

    panel.appendChild(keyframeHeading);
    panel.appendChild(keyframeRow);
  }

  buildPropsPanel();

  const previousSelectionHandler = runtime.selectLayer;
  runtime.selectLayer = function wrappedSelectionHandler(layer, secondArgument) {
    const result = previousSelectionHandler(layer, secondArgument);
    try {
      selectedLayerId = layer ? layer.id : null;
      refreshPropsPanel();
      if (typeof window.mcOnLayerSelected === 'function') window.mcOnLayerSelected(layer);
    } catch {}
    return result;
  };

  const previousRenderTimeline = runtime.renderTimeline;
  runtime.renderTimeline = function wrappedRenderTimeline(...args) {
    const result = previousRenderTimeline.apply(this, args);
    try {
      refreshPropsPanel();
    } catch {}
    return result;
  };

  defineRuntimeProperty(
    'selectedLayerId',
    () => selectedLayerId,
    (value) => { selectedLayerId = value; },
  );
  registerRuntimeExports({
    resolveLayer: resolveLayer,
    setKeyableValue: setKeyableValue,
    getFontList: getFontList,
    ensureGoogleFont: ensureGoogleFont,
    importFontFile: importFontFile,
    refreshPropsPanel: refreshPropsPanel,
  });
}
