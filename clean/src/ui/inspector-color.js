import { callUiAction } from './ui-store.js';

const PRESET_COLORS = [
  '#ffffff', '#000000', '#808080', '#c0c0c0',
  '#ff3b30', '#ff9500', '#ffcc00', '#34c759',
  '#00ffa8', '#00c7be', '#30b0c7', '#007aff',
  '#5856d6', '#af52de', '#ff2d55', '#a2845e',
];
const FALLBACK = { r: 0, g: 255, b: 168, a: 1 };
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const channelByte = (value) => Math.round(clamp01(value || 0) * 255);

function readColor(input) {
  if (!input) return { ...FALLBACK };
  if (Array.isArray(input)) {
    return {
      r: channelByte(input[0]),
      g: channelByte(input[1]),
      b: channelByte(input[2]),
      a: input[3] === undefined ? 1 : clamp01(input[3]),
    };
  }
  if (typeof input !== 'string') return { ...FALLBACK };
  let digits = input.trim().replace(/^#/, '');
  if (digits.length === 3) digits = [...digits].map((digit) => digit + digit).join('') + 'ff';
  else if (digits.length === 6) digits += 'ff';
  if (digits.length !== 8) return { ...FALLBACK };
  const byteAt = (offset) => parseInt(digits.slice(offset, offset + 2), 16) || 0;
  return { r: byteAt(0), g: byteAt(2), b: byteAt(4), a: (byteAt(6) || 255) / 255 };
}

function writeHex(color) {
  const pair = (value) => Math.round(value).toString(16).padStart(2, '0');
  const rgb = `#${pair(color.r)}${pair(color.g)}${pair(color.b)}`;
  return color.a >= 0.999 ? rgb : rgb + pair(clamp01(color.a) * 255);
}

const cssColor = (color) => `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a.toFixed(3)})`;
const normalized = (color) => [color.r / 255, color.g / 255, color.b / 255, color.a];

const EYE_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 7 3 3m-9.5 7.5L3 21l3.5-4.5M14 7l-9 9 2 2 9-9-2-2Zm0 0 2.5-2.5a2.121 2.121 0 0 1 3 3L17 10"/></svg>`;

function channelRows(color, gap) {
  const rows = [
    ['r', 'Merah (R)', color.r, 255, `${color.r}`],
    ['g', 'Hijau (G)', color.g, 255, `${color.g}`],
    ['b', 'Biru (B)', color.b, 255, `${color.b}`],
    ['a', 'Opasitas (Alpha)', Math.round(color.a * 100), 100, `${Math.round(color.a * 100)}%`],
  ];
  return `<div style="display:flex;flex-direction:column;gap:${gap}px;margin-top:${gap === 10 ? 4 : 2}px;">${rows.map(([key, label, value, max, shown]) => `
    <div class="mc-cf-slider-row">
      <div class="mc-cf-slider-header"><span>${label}</span><span id="mc-cf-${key}-val" class="mc-cf-slider-val">${shown}</span></div>
      <input type="range" id="mc-cf-${key}" min="0" max="${max}" value="${value}" class="mc-cf-range mc-cf-range-${key}">
    </div>`).join('')}</div>`;
}

function hexBar(color) {
  return `<div class="mc-cf-top-bar">
    <div class="mc-cf-color-preview-wrap"><div class="mc-cf-color-preview" style="background:${cssColor(color)};"></div></div>
    <input type="text" id="mc-cf-hex-input" class="mc-cf-hex-input" value="${writeHex(color)}">
    <button id="mc-cf-eyedropper-btn" class="mc-cf-icon-btn" title="Pipet Warna (EyeDropper)">${EYE_ICON}</button>
  </div>`;
}

function presetGrid(color) {
  const current = writeHex(color).slice(0, 7).toLowerCase();
  return `<div class="mc-palette-grid" id="mc-cf-swatches">${PRESET_COLORS.map((hex) => `
    <div class="mc-palette-chip ${hex === current ? 'active' : ''}" data-color="${hex}" style="background:${hex};"></div>`).join('')}</div>`;
}

function renderColorFill(host, layer) {
  const app = window.__MC_INTERNAL || {};
  const gradient = layer.gradient || null;
  let mode = 'solid';
  if (layer.fillType === 'media') mode = 'media';
  else if (layer.fillType === 'gradient') mode = gradient?.type === 'radial' ? 'radial' : 'linear';

  const state = {
    solid: readColor(layer.color || layer.fillColor || '#00ffa8'),
    startPoint: gradient?.start ? [...gradient.start] : mode === 'radial' ? [0.5, 0.5] : [0, 0.5],
    endPoint: gradient?.end ? [...gradient.end] : [1, 0.5],
    mediaScale: layer.mediaFillMode || 'fill',
    editingStop: 1,
  };
  state.stopColors = [
    gradient?.startColor ? readColor(gradient.startColor) : { ...state.solid },
    gradient?.endColor ? readColor(gradient.endColor) : { r: 0, g: 85, b: 255, a: 1 },
  ];

  const editedColor = () => (mode === 'solid' ? state.solid : state.stopColors[state.editingStop - 1]);
  const isGradient = () => mode === 'linear' || mode === 'radial';

  function refresh() {
    app.isDirty = true;
    app.renderEngine?.renderAt?.(app.playheadTimeMs);
    app.scheduleProjectSave?.();
  }

  function pushSolid() {
    layer.fillType = 'color';
    layer.color = writeHex(state.solid);
    layer.fillColor = normalized(state.solid);
    refresh();
  }

  function pushGradient() {
    const [first, second] = state.stopColors.map(normalized);
    layer.fillType = 'gradient';
    layer.gradient = {
      type: mode === 'radial' ? 'radial' : 'linear',
      start: [...state.startPoint],
      end: [...state.endPoint],
      startColor: first,
      endColor: second,
      stops: [{ t: 0, color: first }, { t: 1, color: second }],
    };
    refresh();
  }

  function pushEdited() {
    if (mode === 'solid') pushSolid();
    else pushGradient();
  }

  function replaceEdited(next) {
    if (mode === 'solid') state.solid = next;
    else state.stopColors[state.editingStop - 1] = next;
    pushEdited();
    draw();
  }

  function keyframeHere() {
    const track = layer.fillColorKeyable || layer.transform?.fillColor;
    const seconds = (app.playheadTimeMs || 0) / 1000;
    return Boolean(track?.kfs?.some((frame) => Math.abs(Number(frame.t) - seconds) < 0.002));
  }

  function mediaSource() {
    if (layer.mediaUrl) return layer.mediaUrl;
    const key = layer.fillImage || layer.fillVideo || layer.src;
    return (key && app.renderEngine?.images?.get(key)?.src) || '';
  }

  function stopCards(firstLabel, secondLabel) {
    const card = (index, label) => `
      <div class="mc-cf-stop-card ${state.editingStop === index ? 'active' : ''}" id="mc-cf-stop-${index}">
        <div class="mc-cf-stop-chip" style="background:${cssColor(state.stopColors[index - 1])};"></div>
        <div class="mc-cf-stop-info">
          <span class="mc-cf-stop-title">${label}</span>
          <span class="mc-cf-stop-hex">${writeHex(state.stopColors[index - 1])}</span>
        </div>
      </div>`;
    return `<div class="mc-cf-stops-container">${card(1, firstLabel)}
      <button id="mc-cf-swap-btn" class="mc-cf-swap-btn" title="Tukar Warna">⇄</button>${card(2, secondLabel)}</div>`;
  }

  function percentSlider(id, label, value, extra = '') {
    return `<div style="flex:1;display:flex;flex-direction:column;gap:4px;">
      <div style="display:flex;justify-content:space-between;">
        <span style="font-size:10px;font-weight:700;color:#8c93a7;">${label}</span>
        <span id="mc-cf-${id}-val" style="font-size:11px;color:var(--mc-accent-gray);font-family:monospace;">${value}%</span>
      </div>
      <input type="range" id="mc-cf-${id}" min="0" max="100" value="${value}" class="mc-cf-range" ${extra}>
    </div>`;
  }

  function solidBody() {
    const color = state.solid;
    return `<div style="display:flex;flex-direction:column;gap:12px;">
      ${hexBar(color)}
      <div style="font-size:11px;font-weight:700;color:var(--mc-text-secondary);text-transform:uppercase;">Palet Warna</div>
      ${presetGrid(color)}
      ${channelRows(color, 10)}
    </div>`;
  }

  function linearBody() {
    const color = editedColor();
    const directions = [
      ['Horizontal →', 0, 0.5, 1, 0.5],
      ['Vertikal ↓', 0.5, 0, 0.5, 1],
      ['Diagonal ↘', 0, 0, 1, 1],
      ['Diagonal ↗', 0, 1, 1, 0],
    ];
    return `<div style="display:flex;flex-direction:column;gap:12px;">
      ${stopCards('Titik 1 (Mulai)', 'Titik 2 (Akhir)')}
      <div class="mc-cf-bar-preview" style="background:linear-gradient(to right, ${cssColor(state.stopColors[0])}, ${cssColor(state.stopColors[1])});"></div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <span style="font-size:11px;font-weight:700;color:var(--mc-text-secondary);text-transform:uppercase;">Arah Gradien</span>
        <div style="display:flex;gap:6px;">${directions.map(([label, sx, sy, ex, ey]) => `
          <button class="mc-crop-btn mc-cf-dir-btn" data-sx="${sx}" data-sy="${sy}" data-ex="${ex}" data-ey="${ey}" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">${label}</button>`).join('')}
        </div>
      </div>
      <div style="display:flex;gap:10px;">
        ${percentSlider('sx', 'POSISI X (START)', Math.round(state.startPoint[0] * 100))}
        ${percentSlider('ex', 'POSISI X (END)', Math.round(state.endPoint[0] * 100))}
      </div>
      <div style="font-size:11px;font-weight:700;color:var(--mc-text-secondary);text-transform:uppercase;margin-top:4px;">Warna Titik ${state.editingStop}</div>
      ${hexBar(color)}
      ${presetGrid(color)}
      ${channelRows(color, 8)}
    </div>`;
  }

  function radialBody() {
    const color = editedColor();
    const radius = Math.round(Math.hypot(state.endPoint[0] - state.startPoint[0], state.endPoint[1] - state.startPoint[1]) * 100) || 50;
    return `<div style="display:flex;flex-direction:column;gap:12px;">
      ${stopCards('Pusat (Dalam)', 'Tepi (Luar)')}
      <div class="mc-cf-bar-preview" style="background:radial-gradient(circle, ${cssColor(state.stopColors[0])} 0%, ${cssColor(state.stopColors[1])} 100%);"></div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;gap:10px;">
          ${percentSlider('cx', 'PUSAT X', Math.round(state.startPoint[0] * 100))}
          ${percentSlider('cy', 'PUSAT Y', Math.round(state.startPoint[1] * 100))}
        </div>
        <div class="mc-cf-slider-row">
          <div class="mc-cf-slider-header"><span>Jari-jari (Radius)</span><span id="mc-cf-rad-val" class="mc-cf-slider-val">${radius}%</span></div>
          <input type="range" id="mc-cf-rad" min="10" max="150" value="${radius}" class="mc-cf-range">
        </div>
      </div>
      <div style="font-size:11px;font-weight:700;color:var(--mc-text-secondary);text-transform:uppercase;margin-top:4px;">Warna Titik ${state.editingStop === 1 ? 'Pusat' : 'Tepi'}</div>
      ${hexBar(color)}
      ${presetGrid(color)}
      ${channelRows(color, 8)}
    </div>`;
  }

  function mediaBody() {
    const source = mediaSource();
    const video = Boolean(layer.fillVideo || (layer.mediaUrl && /\.(mp4|webm|mov)$/i.test(layer.mediaUrl)));
    const present = Boolean(source || layer.fillImage || layer.fillVideo);
    if (!present) {
      return `<div class="mc-cf-media-box">
        <div style="background:#181b2a;border:2px dashed rgba(255,255,255,0.1);border-radius:12px;padding:30px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
          <img src="./icons/mc_tab_media.svg" style="width:40px;height:40px;opacity:0.6;">
          <div style="font-size:13px;font-weight:600;color:#fff;">Belum Ada Media Dipilih</div>
          <div style="font-size:11px;color:#8c93a7;">Pilih gambar atau video dari perangkat Anda untuk mengisi layer ini.</div>
          <button id="mc-cf-change-media-btn" class="mc-grid-btn" style="flex-direction:row;justify-content:center;height:42px;width:100%;max-width:240px;margin-top:6px;">
            <img src="./icons/mc_tab_media.svg" style="width:18px;height:18px;"><span>Pilih Foto / Video</span>
          </button>
        </div>
      </div>`;
    }
    const title = layer.fillImage || layer.fillVideo || layer.label || 'Media lokal';
    const scales = [['fill', 'Fill (Isi)'], ['fit', 'Fit (Pas)'], ['stretch', 'Stretch (Regang)']];
    return `<div class="mc-cf-media-box">
      <div class="mc-cf-media-preview-card">
        ${video
          ? `<video src="${source}" autoplay muted loop style="max-height:100%;max-width:100%;object-fit:contain;"></video>`
          : `<img src="${source}" style="max-height:100%;max-width:100%;object-fit:contain;" onerror="this.style.display='none'">`}
        <div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent, rgba(0,0,0,0.85));padding:8px 10px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:11px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px;">${title}</span>
          <span style="font-size:10px;padding:2px 6px;border-radius:4px;background:rgba(0,255,168,0.2);color:var(--mc-accent-gray);font-weight:700;">${video ? 'VIDEO' : 'GAMBAR'}</span>
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button id="mc-cf-change-media-btn" class="mc-grid-btn" style="flex:1;flex-direction:row;justify-content:center;height:42px;">
          <img src="./icons/mc_tab_media.svg" style="width:18px;height:18px;"><span>Ganti Media</span>
        </button>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <span style="font-size:11px;font-weight:700;color:var(--mc-text-secondary);text-transform:uppercase;">Skala Media</span>
        <div class="mc-cf-media-actions">${scales.map(([value, label]) => `
          <button class="mc-cf-crop-btn ${state.mediaScale === value ? 'active' : ''}" data-mode="${value}">${label}</button>`).join('')}
        </div>
      </div>
    </div>`;
  }

  function emptyBody(icon, text, opacity) {
    return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:36px 16px;color:#8c93a7;">
      <img src="./icons/${icon}" style="width:48px;height:48px;opacity:${opacity};">
      <span style="font-size:13px;font-weight:600;">${text}</span>
    </div>`;
  }

  function bodyMarkup() {
    if (layer.fillType === 'none') return emptyBody('mc_none.svg', 'Tanpa Isi (Transparan)', 0.35);
    if (mode === 'solid') return solidBody();
    if (mode === 'linear') return linearBody();
    if (mode === 'radial') return radialBody();
    if (mode === 'intrinsic') return emptyBody('mc_groupelements.svg', 'Warna Asli Elemen', 0.4);
    return mediaBody();
  }

  function draw() {
    const marked = keyframeHere();
    const tab = (id, value, icon, alt, title, active) => `
      <button type="button" class="mc-cf-tab-btn ${active ? 'active' : ''}" id="${id}" data-tab="${value}" title="${title}">
        <img src="./icons/${icon}" alt="${alt}">
      </button>`;
    const notNone = layer.fillType !== 'none';
    host.innerHTML = `<div class="mc-cf-root">
      <div class="mc-cf-sidebar-left">
        <button type="button" id="mc-cf-btn-back" class="mc-vol-side-btn" title="Kembali">
          <img src="./icons/mc_back.svg" alt="Back">
        </button>
        <button type="button" id="mc-cf-btn-kf" class="mc-vol-side-btn ${marked ? 'active' : ''}" title="${marked ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="${marked ? '#00ffa8' : 'none'}" stroke="${marked ? '#00ffa8' : '#fff'}" stroke-width="2"><path d="M12 2L4 12l8 10 8-10L12 2z"/></svg>
        </button>
        <button type="button" id="mc-cf-btn-curve" class="mc-vol-side-btn" title="Kurva Easing">
          <img src="./icons/mc_anim_curve.svg" alt="Curve">
        </button>
        <div style="flex:1;"></div>
      </div>
      <div class="mc-cf-center">
        <div class="mc-cf-tab-holder" id="tab_holder">
          ${tab('btn_none', 'none', 'mc_none.svg', 'None', 'Tanpa Isi', !notNone)}
          ${tab('btn_fill', 'solid', 'mc_tab_fill.svg', 'Solid', 'Warna Solid', mode === 'solid' && notNone)}
          ${tab('btnGradation', 'linear', 'mc_tab_gradation.svg', 'Gradien', 'Gradien', isGradient() && notNone)}
          ${tab('btn_media', 'media', 'mc_tab_media.svg', 'Media', 'Media / Gambar / Video', mode === 'media' && notNone)}
          ${tab('btn_intrinsic', 'intrinsic', 'mc_groupelements.svg', 'Intrinsic', 'Warna Asli', mode === 'intrinsic' && notNone)}
        </div>
        ${bodyMarkup()}
      </div>
    </div>`;
    wire();
  }

  async function pickFromScreen(done) {
    if (!window.EyeDropper) {
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.onchange = (event) => done(event.target.value);
      picker.click();
      return;
    }
    try {
      const result = await new window.EyeDropper().open();
      if (result?.sRGBHex) done(result.sRGBHex);
    } catch {}
  }

  function wire() {
    const find = (selector) => host.querySelector(selector);

    find('#mc-cf-btn-back').onclick = () => {
      document.getElementById('mc-subpanel-container')?.classList.remove('open');
      const panel = document.getElementById('mc-element-edit-panel');
      if (panel) panel.style.display = 'flex';
    };

    find('#mc-cf-btn-kf').onclick = () => {
      const action = keyframeHere() ? 'removeKeyframeAtPlayhead' : 'insertKeyframe';
      if (app[action]) app[action]('color', layer);
      else if (typeof window[action] === 'function') window[action]('color', layer);
      draw();
    };

    find('#mc-cf-btn-curve').onclick = () => {
      window.openAnimationCurvePanel?.({
        prop: 'color',
        layer,
        title: 'WARNA & ISI',
        onBack: () => callUiAction('openSubpanel', 'Warna & Isi', renderColorFill),
      });
    };

    host.querySelectorAll('.mc-cf-tab-btn').forEach((button) => {
      button.addEventListener('click', () => {
        const chosen = button.dataset.tab;
        if (chosen === 'none') {
          layer.fillType = 'none';
          refresh();
          draw();
          return;
        }
        if (layer.fillType === 'none') {
          layer.fillType = chosen === 'media' ? 'media' : chosen === 'linear' || chosen === 'radial' ? 'gradient' : 'color';
        }
        mode = chosen;
        if (mode === 'solid') pushSolid();
        else if (isGradient()) pushGradient();
        else {
          layer.fillType = mode;
          refresh();
        }
        draw();
      });
    });

    const hexField = find('#mc-cf-hex-input');
    hexField?.addEventListener('change', (event) => replaceEdited(readColor(event.target.value.trim())));
    find('#mc-cf-eyedropper-btn')?.addEventListener('click', () => {
      pickFromScreen((hex) => replaceEdited(readColor(hex)));
    });

    host.querySelectorAll('#mc-cf-swatches .mc-palette-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const picked = readColor(chip.dataset.color);
        Object.assign(editedColor(), { r: picked.r, g: picked.g, b: picked.b });
        pushEdited();
        draw();
      });
    });

    const sliders = Object.fromEntries(['r', 'g', 'b', 'a'].map((key) => [key, find(`#mc-cf-${key}`)]));
    const syncFromSliders = () => {
      const color = editedColor();
      if (sliders.r) color.r = parseInt(sliders.r.value, 10);
      if (sliders.g) color.g = parseInt(sliders.g.value, 10);
      if (sliders.b) color.b = parseInt(sliders.b.value, 10);
      if (sliders.a) color.a = parseInt(sliders.a.value, 10) / 100;
      const shown = { r: color.r, g: color.g, b: color.b, a: `${Math.round(color.a * 100)}%` };
      for (const key of Object.keys(shown)) {
        const label = find(`#mc-cf-${key}-val`);
        if (label) label.textContent = shown[key];
      }
      const preview = find('.mc-cf-color-preview');
      if (preview) preview.style.background = cssColor(color);
      if (hexField) hexField.value = writeHex(color);
      pushEdited();
      if (isGradient()) {
        const bar = find('.mc-cf-bar-preview');
        if (bar) {
          bar.style.background = mode === 'radial'
            ? `radial-gradient(circle, ${cssColor(state.stopColors[0])} 0%, ${cssColor(state.stopColors[1])} 100%)`
            : `linear-gradient(to right, ${cssColor(state.stopColors[0])}, ${cssColor(state.stopColors[1])})`;
        }
        state.stopColors.forEach((stop, index) => {
          const chip = find(`#mc-cf-stop-${index + 1} .mc-cf-stop-chip`);
          if (chip) chip.style.background = cssColor(stop);
        });
      }
    };
    Object.values(sliders).forEach((slider) => slider?.addEventListener('input', syncFromSliders));

    [1, 2].forEach((index) => {
      find(`#mc-cf-stop-${index}`)?.addEventListener('click', () => {
        state.editingStop = index;
        draw();
      });
    });

    find('#mc-cf-swap-btn')?.addEventListener('click', () => {
      state.stopColors = [{ ...state.stopColors[1] }, { ...state.stopColors[0] }];
      pushGradient();
      draw();
    });

    host.querySelectorAll('.mc-cf-dir-btn').forEach((button) => {
      button.addEventListener('click', () => {
        state.startPoint = [parseFloat(button.dataset.sx), parseFloat(button.dataset.sy)];
        state.endPoint = [parseFloat(button.dataset.ex), parseFloat(button.dataset.ey)];
        pushGradient();
        draw();
      });
    });

    const pointSlider = (id, apply) => {
      find(`#mc-cf-${id}`)?.addEventListener('input', (event) => {
        apply(parseInt(event.target.value, 10) / 100);
        const label = find(`#mc-cf-${id}-val`);
        if (label) label.textContent = `${event.target.value}%`;
        pushGradient();
      });
    };
    pointSlider('sx', (value) => { state.startPoint[0] = value; });
    pointSlider('ex', (value) => { state.endPoint[0] = value; });
    pointSlider('cx', (value) => { state.startPoint[0] = value; });
    pointSlider('cy', (value) => { state.startPoint[1] = value; });
    pointSlider('rad', (value) => { state.endPoint = [state.startPoint[0] + value, state.startPoint[1]]; });

    find('#mc-cf-change-media-btn')?.addEventListener('click', () => {
      const chooser = document.createElement('input');
      chooser.type = 'file';
      chooser.accept = 'image/*,video/*';
      chooser.onchange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (app.replaceLayerMedia) {
          await app.replaceLayerMedia(layer, file);
        } else {
          layer.fillType = 'media';
          layer.mediaUrl = URL.createObjectURL(file);
          layer.fillImage = file.name;
          app.isDirty = true;
        }
        mode = 'media';
        refresh();
        draw();
      };
      chooser.click();
    });

    host.querySelectorAll('.mc-cf-crop-btn').forEach((button) => {
      button.addEventListener('click', () => {
        state.mediaScale = button.dataset.mode;
        layer.mediaFillMode = state.mediaScale;
        refresh();
        draw();
      });
    });
  }

  draw();
}

export { renderColorFill };
