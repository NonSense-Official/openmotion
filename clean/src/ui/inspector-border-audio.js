import { uiState, callUiAction } from './ui-store.js';
import { createValueSpinner } from './live-shape.js';

const SWATCHES = [
  '#ffffff', '#000000', '#ff3b30', '#ff9500', '#ffcc00', '#4cd964', '#007aff', '#af52de',
  '#5ac8fa', '#5856d6', '#ff2d55', '#8e8e93', '#34c759', '#30b0c7', '#a2845e', '#1c1c1e',
];

const CAP_CHOICES = [
  {
    value: 'butt', label: 'Butt', elementId: 'mc-stroke-cap-butt',
    artwork: '<path d="M129 21H40v64h89" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M40 53H124" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="53" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>',
  },
  {
    value: 'round', label: 'Round', elementId: 'capSelectorRound',
    artwork: '<path d="M129 21C83.7 21 58.7 21 54 21C35 21 24 38 24 53.7C24 69.5 35 85.2 54 85.2C61 85.2 86 85.2 129 85.2" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M50 53.7H124" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="54" cy="53.2" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>',
  },
  {
    value: 'square', label: 'Square', elementId: 'capSelectorSquare',
    artwork: '<path d="M129 21H28v64h101" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M62 53.7H124" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="54" cy="53.2" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>',
  },
];

const JOIN_CHOICES = [
  {
    value: 'bevel', label: 'Bevel', elementId: 'joinSelectorBevel',
    artwork: '<path d="M108 13L66 14L29 50V92H108" fill="currentColor" fill-opacity="0.25"/><path d="M29 92V52L70 14H111" stroke="currentColor" stroke-width="5"/><path d="M67 53.5H108" stroke="currentColor" stroke-width="4"/><path d="M68.5 51V92" stroke="currentColor" stroke-width="4"/><circle cx="69" cy="54" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>',
  },
  {
    value: 'round', label: 'Round', elementId: 'joinSelectorRound',
    artwork: '<path d="M109 14H74C49.7 14 30 33.7 30 58V93H109" fill="currentColor" fill-opacity="0.25"/><path d="M30 93V57C30 33.25 49.25 14 73 14H109" stroke="currentColor" stroke-width="5"/><path d="M68 54.5H109" stroke="currentColor" stroke-width="4"/><path d="M69.5 52V93" stroke="currentColor" stroke-width="4"/><circle cx="70" cy="55" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>',
  },
  {
    value: 'miter', label: 'Miter', elementId: 'joinSelectorMiter',
    artwork: '<path d="M111 12H32V91H111" fill="currentColor" fill-opacity="0.25"/><path d="M31 91V11H111" stroke="currentColor" stroke-width="5"/><path d="M70 52.5H111" stroke="currentColor" stroke-width="4"/><path d="M71.5 50V91" stroke="currentColor" stroke-width="4"/><circle cx="72" cy="53" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>',
  },
];

function stripAlphaChannel(hex) {
  return /^#[0-9a-f]{8,9}$/i.test(hex) ? `#${hex.slice(3)}` : hex;
}

function swatchGridMarkup(selectedColor) {
  const chips = SWATCHES.map((color) => `
    <div class="mc-bs-palette-chip${color.toLowerCase() === selectedColor.toLowerCase() ? ' active' : ''}"
      data-color="${color}" style="background:${color};" title="${color}"></div>`).join('');
  return `<div class="mc-bs-palette-grid">${chips}</div>`;
}

function choiceRowMarkup(choices, selectedValue, dataName, kindLabel) {
  return choices.map((choice) => `
    <button type="button" id="${choice.elementId}"
      class="mc-bs-seg-btn${choice.value === selectedValue ? ' active' : ''}"
      data-${dataName}="${choice.value}" title="${choice.label} ${kindLabel}">
      <svg viewBox="0 0 138 106" width="22" height="17" fill="none">${choice.artwork}</svg>
      <span>${choice.label}</span>
    </button>`).join('');
}

function featureHeaderMarkup({ color, inputId, title, heading, enabled }) {
  return `
    <div id="mc-color-switch-holder" class="mc-color-switch-holder">
      <div class="mc-color-switch-left">
        <div class="mc-color-view-wrap">
          <div id="color_view" class="mc-color-view" style="background:${color};" title="${title}"></div>
          <input type="color" id="${inputId}" class="mc-color-view-input" value="${color}">
        </div>
        <span id="feature_title" class="mc-feature-title">${heading}</span>
      </div>
      <label class="mc-switch-toggle">
        <input type="checkbox" id="color_switch" ${enabled ? 'checked' : ''}>
        <span class="mc-switch-slider"></span>
      </label>
    </div>`;
}

function disabledNoteMarkup(message) {
  return `<div style="text-align:center;color:#8c93a7;padding:26px 16px;font-size:12px;background:#181b2a;border-radius:10px;border:1px dashed rgba(255,255,255,0.08);">${message}</div>`;
}

function adoptLegacyOutlineAndShadow(layer, host) {
  if (layer.strokeEnabled === undefined && layer.border) {
    layer.strokeEnabled = layer.border.enabled !== false && layer.border.size > 0;
    layer.strokeWidth = layer.border.size ?? 10;
    layer.strokePosition = layer.border.direction || 'outside';
    if (layer.border.color) {
      layer.strokeColor = stripAlphaChannel(host.colorChannelToHex ? host.colorChannelToHex(layer.border.color) : '#ffffff');
    }
  }
  if (layer.shadowEnabled === undefined && layer.shadow) {
    const offset = layer.shadow.offset;
    layer.shadowEnabled = layer.shadow.enabled !== false
      && (layer.shadow.size > 0 || Boolean(offset && (offset[0] || offset[1])));
    layer.shadowRadius = layer.shadow.size ?? 25;
    if (layer.shadow.color) {
      layer.shadowColor = stripAlphaChannel(host.colorChannelToHex ? host.colorChannelToHex(layer.shadow.color) : '#000000');
      layer.shadowAlpha = Math.round((layer.shadow.color[3] ?? 0.6) * 100);
    }
    if (offset) {
      layer.shadowX = offset[0] || 0;
      layer.shadowY = offset[1] || 10;
    }
  }
  layer.strokeCap ||= 'round';
  layer.strokeJoin ||= 'round';
  layer.strokePosition ||= 'outside';
  layer.strokeWidth ??= 10;
  layer.strokeColor ||= '#ffffff';
  layer.shadowRadius ??= 25;
  layer.shadowAlpha ??= 60;
  layer.shadowX ??= 0;
  layer.shadowY ??= 10;
  layer.shadowColor ||= '#000000';
}

function renderBorderShadow(panel, layer) {
  if (!layer) return;
  const host = window.__MC_INTERNAL || {};
  adoptLegacyOutlineAndShadow(layer, host);

  let activeTab = 'border';
  let snapshotBeforeEdit = null;

  const beginEdit = () => {
    if (!snapshotBeforeEdit && host.sceneSnapshot) snapshotBeforeEdit = host.sceneSnapshot();
  };
  const finishEdit = () => {
    if (snapshotBeforeEdit && host.pushUndo) {
      host.pushUndo(snapshotBeforeEdit);
      snapshotBeforeEdit = null;
    }
    host.scheduleProjectSave?.();
  };
  const publishToLayer = () => {
    if (layer.strokeEnabled) {
      layer.border = {
        direction: layer.strokePosition || 'outside',
        color: host.parseHexColor ? host.parseHexColor(layer.strokeColor || '#ffffff') : [1, 1, 1, 1],
        size: Number(layer.strokeWidth ?? 10),
        cap: layer.strokeCap || 'round',
        join: layer.strokeJoin || 'round',
        enabled: true,
      };
    } else {
      delete layer.border;
    }
    if (layer.shadowEnabled) {
      const shadowColor = (host.parseHexColor
        ? host.parseHexColor(layer.shadowColor || '#000000')
        : [0, 0, 0, 1]).slice();
      shadowColor[3] = Number(layer.shadowAlpha ?? 60) / 100;
      layer.shadow = {
        enabled: true,
        direction: 'outside',
        color: shadowColor,
        size: Number(layer.shadowRadius ?? 25),
        offset: [Number(layer.shadowX ?? 0), Number(layer.shadowY ?? 10)],
      };
    } else {
      delete layer.shadow;
    }
    layer.userTouched = true;
    host.isDirty = true;
    host.renderEngine?.renderAt?.(host.playheadTimeMs);
  };
  const propertyName = () => (activeTab === 'border' ? 'stroke' : 'shadow');
  const hasKeyframeHere = () => {
    const keyable = activeTab === 'border' ? layer.strokeKeyable : layer.shadowKeyable;
    const now = (host.playheadTimeMs || 0) / 1000;
    return Boolean(keyable?.kfs?.some((frame) => Math.abs(Number(frame.t) - now) < 0.002));
  };

  function outlineMarkup() {
    const enabled = Boolean(layer.strokeEnabled);
    const color = layer.strokeColor || '#ffffff';
    const width = layer.strokeWidth ?? 10;
    const position = layer.strokePosition || 'outside';
    const header = featureHeaderMarkup({
      color,
      inputId: 'mc-bs-stroke-color-view-input',
      title: 'Pilih warna batas',
      heading: 'Garis Batas',
      enabled,
    });
    if (!enabled) {
      return header + disabledNoteMarkup('Aktifkan switch di atas untuk menambahkan garis batas (stroke) pada layer ini.');
    }
    const positionButtons = [
      ['outside', 'Luar (Outside)', position === 'outside'],
      ['center', 'Tengah (Center)', position === 'center' || position === 'centered'],
      ['inside', 'Dalam (Inside)', position === 'inside'],
    ].map(([value, label, isActive]) => `
      <button type="button" class="mc-bs-seg-btn mc-pos-btn${isActive ? ' active' : ''}" data-pos="${value}">${label}</button>`).join('');
    return `${header}
      <div class="mc-ls-row mc-ls-row-spinner" style="margin-top:4px;">
        <span class="mc-ls-prop-label">Ukuran</span>
        <div class="mc-ls-spinner-wrap"><canvas id="mc-stroke-width-spinner" class="mc-ls-spinner-canvas"></canvas></div>
        <div id="strokeWidthValue" class="mc-ls-prop-value">${width} px</div>
      </div>
      <div class="mc-bs-section">
        <span class="mc-bs-control-label">Ujung Garis (Cap)</span>
        <div id="capSelector" class="mc-bs-segmented">${choiceRowMarkup(CAP_CHOICES, layer.strokeCap || 'round', 'cap', 'Cap')}</div>
      </div>
      <div class="mc-bs-section">
        <span class="mc-bs-control-label">Sudut Sambungan (Join)</span>
        <div id="joinSelector" class="mc-bs-segmented">${choiceRowMarkup(JOIN_CHOICES, layer.strokeJoin || 'round', 'join', 'Join')}</div>
      </div>
      <div class="mc-bs-section">
        <span class="mc-bs-control-label">Posisi Batas</span>
        <div class="mc-bs-segmented">${positionButtons}</div>
      </div>
      <div class="mc-bs-section">
        <div class="mc-bs-label-row">
          <span class="mc-bs-control-label">Warna Batas</span>
          <input type="color" id="mc-bs-stroke-color-picker" value="${color}" style="width:28px;height:24px;border:0;background:transparent;cursor:pointer;">
        </div>
        ${swatchGridMarkup(color)}
      </div>`;
  }

  function shadowMarkup() {
    const enabled = Boolean(layer.shadowEnabled);
    const color = layer.shadowColor || '#000000';
    const header = featureHeaderMarkup({
      color,
      inputId: 'mc-bs-shadow-color-view-input',
      title: 'Pilih warna bayangan',
      heading: 'Bayangan',
      enabled,
    });
    if (!enabled) {
      return header + disabledNoteMarkup('Aktifkan switch di atas untuk menambahkan efek bayangan (drop shadow) pada layer ini.');
    }
    const radius = layer.shadowRadius ?? 25;
    const alpha = layer.shadowAlpha ?? 60;
    const offsetX = layer.shadowX ?? 0;
    const offsetY = layer.shadowY ?? 10;
    return `${header}
      <div class="mc-ls-row mc-ls-row-spinner" style="margin-top:4px;">
        <span class="mc-ls-prop-label">Ukuran</span>
        <div class="mc-ls-spinner-wrap"><canvas id="mc-bs-shadow-r" class="mc-ls-spinner-canvas"></canvas></div>
        <div id="mc-bs-shadow-r-val" class="mc-ls-prop-value">${radius} px</div>
      </div>
      <div class="mc-bs-section">
        <div class="mc-bs-label-row">
          <span class="mc-bs-control-label">Opasitas (Alpha)</span>
          <span id="mc-bs-shadow-a-val" class="mc-bs-val-box">${alpha}%</span>
        </div>
        <div class="mc-bs-slider-row">
          <input type="range" id="mc-bs-shadow-a" min="0" max="100" value="${alpha}" class="mc-bs-slider">
        </div>
      </div>
      <div class="mc-bs-offset-row">
        <div class="mc-bs-offset-col">
          <div class="mc-bs-label-row">
            <span class="mc-bs-control-label">Posisi X</span>
            <span id="mc-bs-shadow-x-val" class="mc-bs-val-box">${offsetX} px</span>
          </div>
          <input type="range" id="mc-bs-shadow-x" min="-200" max="200" value="${offsetX}" class="mc-bs-slider">
        </div>
        <div class="mc-bs-offset-col">
          <div class="mc-bs-label-row">
            <span class="mc-bs-control-label">Posisi Y</span>
            <span id="mc-bs-shadow-y-val" class="mc-bs-val-box">${offsetY} px</span>
          </div>
          <input type="range" id="mc-bs-shadow-y" min="-200" max="200" value="${offsetY}" class="mc-bs-slider">
        </div>
      </div>
      <div class="mc-bs-section">
        <div class="mc-bs-label-row">
          <span class="mc-bs-control-label">Warna Bayangan</span>
          <input type="color" id="mc-bs-shadow-color-picker" value="${color}" style="width:28px;height:24px;border:0;background:transparent;cursor:pointer;">
        </div>
        ${swatchGridMarkup(color)}
      </div>`;
  }

  function paint() {
    const keyframed = hasKeyframeHere();
    panel.innerHTML = `
      <div class="mc-bs-root">
        <div class="mc-bs-sidebar-left">
          <button type="button" id="mc-bs-btn-back" class="mc-vol-side-btn" title="Kembali">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <button type="button" id="mc-bs-btn-kf" class="mc-vol-side-btn${keyframed ? ' active' : ''}" title="${keyframed ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="${keyframed ? '#00ffa8' : 'none'}" stroke="${keyframed ? '#00ffa8' : '#fff'}" stroke-width="2">
              <path d="M12 2L4 12l8 10 8-10L12 2z"/>
            </svg>
          </button>
          <button type="button" id="mc-bs-btn-curve" class="mc-vol-side-btn" title="Kurva Easing">
            <img src="./icons/mc_anim_curve.svg" alt="Curve">
          </button>
          <div style="flex:1;"></div>
        </div>
        <div class="mc-bs-center">${activeTab === 'border' ? outlineMarkup() : shadowMarkup()}</div>
        <div class="mc-bs-sidebar-right">
          <button type="button" id="mc-bs-tab-border" class="mc-bs-tab-btn${activeTab === 'border' ? ' active' : ''}" title="Garis Batas (Stroke)">
            <svg viewBox="0 0 95 95" width="22" height="22" fill="none">
              <path d="M16.5,4.5 L78.5,4.5 A12,12 0 0 1 90.5,16.5 L90.5,78.5 A12,12 0 0 1 78.5,90.5 L16.5,90.5 A12,12 0 0 1 4.5,78.5 L4.5,16.5 A12,12 0 0 1 16.5,4.5 Z" stroke="currentColor" stroke-width="9"/>
              <path d="M22,15 L73,15 A7,7 0 0 1 80,22 L80,73 A7,7 0 0 1 73,80 L22,80 A7,7 0 0 1 15,73 L15,22 A7,7 0 0 1 22,15 Z" stroke="currentColor" stroke-width="4" stroke-opacity="0.35"/>
            </svg>
          </button>
          <button type="button" id="mc-bs-tab-shadow" class="mc-bs-tab-btn${activeTab === 'shadow' ? ' active' : ''}" title="Bayangan (Shadow)">
            <svg viewBox="0 0 95 95" width="22" height="22" fill="none">
              <path d="M94.16,15.88 C94.16,7.11 87.05,0 78.28,0 L15.88,0 C7.11,0 0,7.11 0,15.88 L0,76.45 C0,85.22 7.11,92.33 15.88,92.33 L38.37,94.33 L18.25,73.94 C16.99,72.66 18.1,70.07 18.1,68.14 L18.1,24.2 C18.1,20.32 21.24,17.18 25.11,17.18 L69.05,17.18 C71.17,17.18 73.75,18.26 75.07,17.39 L94.16,36.42 Z" fill="currentColor" fill-opacity="0.35"/>
              <path d="M25,17 L69,17 A7,7 0 0 1 76,24 L76,68 A7,7 0 0 1 69,75 L25,75 A7,7 0 0 1 18,68 L18,24 A7,7 0 0 1 25,17 Z" stroke="currentColor" stroke-width="4"/>
            </svg>
          </button>
        </div>
      </div>`;
    wireControls(keyframed);
  }

  function applyAndRepaint(change) {
    beginEdit();
    change();
    publishToLayer();
    finishEdit();
    paint();
  }

  function wireColorInput(selector, assignColor) {
    const input = panel.querySelector(selector);
    if (!input) return;
    input.addEventListener('input', () => {
      beginEdit();
      assignColor(input.value);
      const swatch = panel.querySelector('#color_view');
      if (swatch) swatch.style.background = input.value;
      publishToLayer();
    });
    input.addEventListener('change', () => {
      finishEdit();
      paint();
    });
  }

  function wireChoiceButtons(selector, readValue, assignValue) {
    panel.querySelectorAll(selector).forEach((button) => {
      button.addEventListener('click', () => applyAndRepaint(() => assignValue(readValue(button))));
    });
  }

  function wireShadowRange(selector, valueSelector, suffix, assignValue) {
    const input = panel.querySelector(selector);
    if (!input) return;
    input.addEventListener('pointerdown', beginEdit);
    input.addEventListener('input', () => {
      beginEdit();
      assignValue(Number(input.value));
      const readout = panel.querySelector(valueSelector);
      if (readout) readout.textContent = `${input.value}${suffix}`;
      publishToLayer();
    });
    input.addEventListener('change', finishEdit);
  }

  function wireControls(keyframed) {
    panel.querySelector('#mc-bs-btn-back')?.addEventListener('click', () => {
      document.getElementById('mc-subpanel-container')?.classList.remove('open');
      const editorPanel = document.getElementById('mc-element-edit-panel');
      if (editorPanel) editorPanel.style.display = 'flex';
    });

    panel.querySelector('#mc-bs-btn-kf')?.addEventListener('click', () => {
      const name = propertyName();
      if (keyframed) {
        if (host.removeKeyframeAtPlayhead) host.removeKeyframeAtPlayhead(name, layer);
        else window.removeKeyframeAtPlayhead?.(name, layer);
      } else if (host.insertKeyframe) {
        host.insertKeyframe(name, layer);
      } else {
        window.insertKeyframe?.(name, layer);
      }
      paint();
    });

    panel.querySelector('#mc-bs-btn-curve')?.addEventListener('click', () => {
      window.openAnimationCurvePanel?.({
        prop: propertyName(),
        layer,
        title: activeTab === 'border' ? 'GARIS BATAS' : 'BAYANGAN',
        onBack: () => callUiAction('openSubpanel', 'Batas & Bayangan', renderBorderShadow),
      });
    });

    panel.querySelector('#mc-bs-tab-border')?.addEventListener('click', () => { activeTab = 'border'; paint(); });
    panel.querySelector('#mc-bs-tab-shadow')?.addEventListener('click', () => { activeTab = 'shadow'; paint(); });

    const toggle = panel.querySelector('#color_switch');
    toggle?.addEventListener('change', () => applyAndRepaint(() => {
      if (activeTab === 'border') {
        layer.strokeEnabled = toggle.checked;
        if (toggle.checked && !(layer.strokeWidth > 0)) layer.strokeWidth = 10;
      } else {
        layer.shadowEnabled = toggle.checked;
        if (toggle.checked && !(layer.shadowRadius > 0)) layer.shadowRadius = 25;
      }
    }));

    wireColorInput('.mc-color-view-input', (color) => {
      if (activeTab === 'border') layer.strokeColor = color;
      else layer.shadowColor = color;
    });
    wireColorInput('#mc-bs-stroke-color-picker', (color) => { layer.strokeColor = color; });
    wireColorInput('#mc-bs-shadow-color-picker', (color) => { layer.shadowColor = color; });

    const widthSpinner = panel.querySelector('#mc-stroke-width-spinner');
    if (widthSpinner) {
      createValueSpinner(widthSpinner, {
        min: 0,
        max: 200,
        step: 0.5,
        getVal: () => Number(layer.strokeWidth ?? 10),
        setVal: (value) => {
          beginEdit();
          layer.strokeWidth = Math.round(value * 10) / 10;
          const readout = panel.querySelector('#strokeWidthValue');
          if (readout) readout.textContent = `${layer.strokeWidth} px`;
          publishToLayer();
        },
        onChange: finishEdit,
      });
    }

    wireChoiceButtons('#capSelector button', (button) => button.dataset.cap, (value) => { layer.strokeCap = value; });
    wireChoiceButtons('#joinSelector button', (button) => button.dataset.join, (value) => { layer.strokeJoin = value; });
    wireChoiceButtons('.mc-pos-btn', (button) => button.dataset.pos, (value) => { layer.strokePosition = value; });

    const radiusSpinner = panel.querySelector('#mc-bs-shadow-r');
    if (radiusSpinner) {
      createValueSpinner(radiusSpinner, {
        min: 0,
        max: 200,
        step: 1,
        getVal: () => Number(layer.shadowRadius ?? 25),
        setVal: (value) => {
          beginEdit();
          layer.shadowRadius = Math.round(value);
          const readout = panel.querySelector('#mc-bs-shadow-r-val');
          if (readout) readout.textContent = `${layer.shadowRadius} px`;
          publishToLayer();
        },
        onChange: finishEdit,
      });
    }

    wireShadowRange('#mc-bs-shadow-a', '#mc-bs-shadow-a-val', '%', (value) => { layer.shadowAlpha = value; });
    wireShadowRange('#mc-bs-shadow-x', '#mc-bs-shadow-x-val', ' px', (value) => { layer.shadowX = value; });
    wireShadowRange('#mc-bs-shadow-y', '#mc-bs-shadow-y-val', ' px', (value) => { layer.shadowY = value; });

    panel.querySelectorAll('.mc-bs-palette-chip').forEach((chip) => {
      chip.addEventListener('click', () => applyAndRepaint(() => {
        if (activeTab === 'border') layer.strokeColor = chip.dataset.color;
        else layer.shadowColor = chip.dataset.color;
      }));
    });
  }

  paint();
}

function renderAudioVolume(panel, layer) {
  if (!layer) return;
  const host = window.__MC_INTERNAL || {};
  const carriesAudio = layer.tag === 'audio' || layer.tag === 'video'
    || layer.fillType === 'media' || Boolean(layer.src) || Boolean(layer.gain);
  if (!carriesAudio) {
    panel.innerHTML = `
      <div class="mc-vol-no-audio-container">
        <div class="mc-vol-no-audio-text">Layer ini tidak memiliki audio</div>
      </div>`;
    return;
  }

  let gainFraction = 1;
  if (typeof layer.gain === 'number') gainFraction = layer.gain;
  else if (Array.isArray(layer.gain?.value) && Number.isFinite(Number(layer.gain.value[0]))) {
    gainFraction = Number(layer.gain.value[0]);
  }
  if (!Number.isFinite(gainFraction) || gainFraction < 0) gainFraction = 1;

  let volumePercent = Math.max(0, Math.min(500, Math.round(gainFraction * 100)));
  let lastAudiblePercent = volumePercent > 0 ? volumePercent : 100;

  const playheadSeconds = () => (host.playheadTimeMs || 0) / 1000;
  const keyframeIndexHere = () => {
    const frames = layer.gain?.kfs;
    if (!frames) return -1;
    const now = playheadSeconds();
    return frames.findIndex((frame) => Math.abs(Number(frame.t) - now) < 0.002);
  };

  function paint() {
    const muted = volumePercent === 0;
    const keyframed = keyframeIndexHere() >= 0;
    panel.innerHTML = `
      <div class="mc-vol-custom-base">
        <div class="mc-vol-sidebar">
          <button type="button" id="mc-vol-btn-back" class="mc-vol-side-btn" title="Kembali">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <button type="button" id="mc-vol-btn-kf" class="mc-vol-side-btn${keyframed ? ' active' : ''}" title="${keyframed ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="${keyframed ? '#00ffa8' : 'none'}" stroke="${keyframed ? '#00ffa8' : '#fff'}" stroke-width="2">
              <path d="M12 2L4 12l8 10 8-10L12 2z"/>
            </svg>
          </button>
          <button type="button" id="mc-vol-btn-curve" class="mc-vol-side-btn" title="Kurva Easing">
            <img src="./icons/mc_anim_curve.svg" alt="Curve">
          </button>
          <button type="button" id="mc-vol-btn-mute" class="mc-vol-side-btn${muted ? ' active' : ''}" title="${muted ? 'Bunyikan' : 'Bisukan'}">
            <img src="./icons/${muted ? 'mc_ic_audio_mute.svg' : 'mc_ic_audio.svg'}" alt="Mute">
          </button>
        </div>
        <div class="mc-vol-body">
          <div class="mc-vol-top-bar">
            <div class="mc-vol-top-tab" id="mc-vol-tab-audio">
              <img src="./icons/mc_audio.svg" alt="Audio">
              <div class="mc-vol-tab-indicator"></div>
            </div>
          </div>
          <div class="mc-vol-main-row">
            <img src="./icons/mc_audiolevel.svg" class="mc-vol-level-icon" alt="Audio Level">
            <input type="range" id="mc-gain-slider" min="0" max="500" value="${volumePercent}" class="mc-vol-slider" title="Geser Gain (0% - 500%)">
            <div id="mc-gain-value-box" class="mc-gain-value-box" title="Klik untuk masukkan persentase/dB">
              <span class="mc-gain-value-pct" id="mc-gain-pct-text">${volumePercent}%</span>
            </div>
          </div>
        </div>
      </div>`;

    const slider = panel.querySelector('#mc-gain-slider');
    const percentText = panel.querySelector('#mc-gain-pct-text');
    const muteButton = panel.querySelector('#mc-vol-btn-mute');

    const setVolume = (requestedPercent, leaveKeyframesAlone = false) => {
      volumePercent = Math.max(0, Math.min(500, Math.round(Number(requestedPercent) || 0)));
      if (volumePercent > 0) lastAudiblePercent = volumePercent;
      const fraction = volumePercent / 100;
      if (Array.isArray(layer.gain?.value)) layer.gain.value[0] = fraction;
      else layer.gain = { value: [fraction], kfs: [] };
      layer.userTouched = true;
      if (!leaveKeyframesAlone && Array.isArray(layer.gain.kfs)) {
        const index = keyframeIndexHere();
        if (index >= 0) layer.gain.kfs[index].v = [fraction];
      }
      host.setAudioGain?.(layer, fraction);
      host.isDirty = true;
      host.renderEngine?.renderAt?.(host.playheadTimeMs);
      if (slider) slider.value = volumePercent;
      if (percentText) percentText.textContent = `${volumePercent}%`;
      if (muteButton) {
        const nowMuted = volumePercent === 0;
        muteButton.classList.toggle('active', nowMuted);
        const icon = muteButton.querySelector('img');
        if (icon) icon.src = `./icons/${nowMuted ? 'mc_ic_audio_mute.svg' : 'mc_ic_audio.svg'}`;
      }
    };

    panel.querySelector('#mc-vol-btn-back')?.addEventListener('click', () => {
      document.getElementById('mc-subpanel-container')?.classList.remove('open');
      const editorPanel = document.getElementById('mc-element-edit-panel');
      if (editorPanel && uiState.currentSelectedLayer) editorPanel.style.display = 'flex';
    });
    slider?.addEventListener('input', () => setVolume(slider.value));
    muteButton?.addEventListener('click', () => {
      setVolume(volumePercent > 0 ? 0 : lastAudiblePercent);
    });

    panel.querySelector('#mc-vol-btn-kf')?.addEventListener('click', () => {
      const index = keyframeIndexHere();
      if (index >= 0) {
        if (host.removeKeyframeAtPlayhead) host.removeKeyframeAtPlayhead('gain', layer);
        else layer.gain.kfs.splice(index, 1);
      } else if (host.insertKeyframe) {
        host.insertKeyframe('gain', layer);
      } else {
        const fraction = volumePercent / 100;
        if (!layer.gain) layer.gain = { value: [fraction], kfs: [] };
        layer.gain.kfs ??= [];
        const existing = keyframeIndexHere();
        if (existing >= 0) layer.gain.kfs[existing].v = [fraction];
        else layer.gain.kfs.push({ t: playheadSeconds(), v: [fraction], e: null, easing: null });
        layer.gain.kfs.sort((left, right) => left.t - right.t);
      }
      layer.userTouched = true;
      host.isDirty = true;
      host.renderEngine?.renderAt?.(host.playheadTimeMs);
      paint();
    });

    panel.querySelector('#mc-vol-btn-curve')?.addEventListener('click', () => {
      window.openAnimationCurvePanel?.({
        prop: 'gain',
        layer,
        title: 'Volume',
        onBack: () => callUiAction('openSubpanel', 'Volume & Audio', renderAudioVolume),
      });
    });

    panel.querySelector('#mc-gain-value-box')?.addEventListener('click', () => {
      const typed = prompt('Masukkan persentase volume (0 - 500%):', volumePercent);
      if (typed === null) return;
      const parsed = parseFloat(typed);
      if (!Number.isNaN(parsed)) setVolume(parsed);
    });
  }

  paint();
}

export { renderBorderShadow, renderAudioVolume };
