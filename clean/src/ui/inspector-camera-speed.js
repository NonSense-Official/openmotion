import { hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

const FOG_SWATCHES = ['#ffffff', '#000000', '#888888', '#64b5f6', '#ffb74d', '#ba68c8', '#81c784', '#e57373'];
const SPEED_PRESETS = [
  ['1/4x', 0.25], ['1/2x', 0.5], ['1x', 1.0], ['1.5x', 1.5],
  ['2x', 2.0], ['4x', 4.0], ['8x', 8.0],
];
const SPEED_CURVES = [
  ['linear', 'Linier', 'M 4 28 L 36 4'],
  ['ease_in', 'Ease In', 'M 4 28 Q 28 28 36 4'],
  ['ease_out', 'Ease Out', 'M 4 28 Q 12 4 36 4'],
  ['ease_in_out', 'Ease In Out', 'M 4 28 C 20 28 20 4 36 4'],
  ['fast_start', 'Fast Start', 'M 4 28 C 4 8 20 4 36 4'],
  ['slow_motion', 'Slow Motion', 'M 4 28 C 16 16 24 16 36 4'],
  ['dramatic', 'Dramatic', 'M 4 28 C 28 28 32 16 36 4'],
];
const RETIME_ACTIONS = [
  ['extend_start', 'mc-retime-ext-start', 'left', 'mc_retime_extend_start.svg', 'Extend Start', 'Perpanjang Mulai ke Playhead', 'Perpanjang Mulai'],
  ['reduce_start', 'mc-retime-red-start', 'center', 'mc_retime_reduce_start.svg', 'Reduce Start', 'Perpendek Mulai ke Playhead', 'Perpendek Mulai'],
  ['reduce_end', 'mc-retime-red-end', 'center', 'mc_retime_reduce_end.svg', 'Reduce End', 'Perpendek Akhir ke Playhead', 'Perpendek Akhir'],
  ['extend_end', 'mc-retime-ext-end', 'right', 'mc_retime_extend_end.svg', 'Extend End', 'Perpanjang Akhir ke Playhead', 'Perpanjang Akhir'],
];

function drawFrustumCanvas(canvas, layer) {
  const context = canvas?.getContext('2d');
  if (!context) return;

  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const width = bounds.width || canvas.width || 300;
  const height = bounds.height || canvas.height || 72;
  const backingWidth = Math.round(width * pixelRatio);
  const backingHeight = Math.round(height * pixelRatio);
  if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
    canvas.width = backingWidth;
    canvas.height = backingHeight;
  }
  context.resetTransform();
  context.scale(pixelRatio, pixelRatio);
  context.clearRect(0, 0, width, height);

  const centerY = height / 2;
  const lensX = 28;
  const farX = width - 16;
  const perspective = !layer.cameraType || layer.cameraType === 'perspective';
  let nearTop;
  let nearBottom;
  let farTop;
  let farBottom;

  if (perspective) {
    const fieldOfView = layer.fov > 0 ? layer.fov : 60;
    const halfAngle = (fieldOfView / 2) * Math.PI / 180;
    const spread = Math.min(centerY - 6, (farX - lensX) * Math.tan(halfAngle) * 0.45);
    nearTop = centerY - 6;
    nearBottom = centerY + 6;
    farTop = Math.max(4, centerY - spread);
    farBottom = Math.min(height - 4, centerY + spread);
    const gradient = context.createLinearGradient(lensX, centerY, farX, centerY);
    gradient.addColorStop(0, 'rgba(0, 255, 168, 0.22)');
    gradient.addColorStop(1, 'rgba(0, 255, 168, 0.02)');
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(lensX, nearTop);
    context.lineTo(farX, farTop);
    context.lineTo(farX, farBottom);
    context.lineTo(lensX, nearBottom);
    context.closePath();
    context.fill();
  } else {
    nearTop = farTop = centerY - 16;
    nearBottom = farBottom = centerY + 16;
    context.fillStyle = 'rgba(0, 255, 168, 0.08)';
    context.fillRect(lensX, farTop, farX - lensX, farBottom - farTop);
  }

  context.strokeStyle = '#00ffa8';
  context.lineWidth = 1.8;
  context.setLineDash(perspective ? [] : [5, 5]);
  context.beginPath();
  context.moveTo(lensX, nearTop);
  context.lineTo(farX, farTop);
  context.moveTo(lensX, nearBottom);
  context.lineTo(farX, farBottom);
  context.stroke();
  context.setLineDash([]);

  context.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(farX, farTop);
  context.lineTo(farX, farBottom);
  context.stroke();

  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(lensX - 6, centerY, 4, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  context.lineWidth = 1.2;
  context.strokeRect(lensX - 18, centerY - 9, 12, 18);
}

function steppedRangeMarkup(control) {
  return `
    <div class="mc-camera-param-block"${control.topMargin ? ' style="margin-top:12px;"' : ''}>
      <div class="mc-param-header">
        <span class="mc-param-label">${control.label}</span>
        <span class="mc-val-readout" id="${control.readoutId}">${control.readout}</span>
      </div>
      <div class="mc-val-stepper">
        <button type="button" class="mc-cam-step-btn" id="${control.decreaseId}">-</button>
        <input type="range" id="${control.sliderId}" class="mc-vol-slider"
          min="${control.min}" max="${control.max}" step="${control.step}" value="${control.value}">
        <button type="button" class="mc-cam-step-btn" id="${control.increaseId}">+</button>
      </div>
    </div>`;
}

function prepareCameraLayer(layer) {
  layer.cameraType ||= 'perspective';
  if (typeof layer.fov !== 'number' || layer.fov <= 0) layer.fov = 60;
  if (typeof layer.cameraZoom !== 'number' || layer.cameraZoom <= 0) {
    const location = layer.transform?.location;
    const locationValues = Array.isArray(location?.value) ? location.value : location;
    layer.cameraZoom = (Array.isArray(locationValues) && locationValues[2]) || 500;
  }
  layer.focusBlur ??= {
    enabled: false,
    distance: layer.cameraZoom || 500,
    depthOfField: 100,
    strength: 0.5,
  };
  layer.fog ??= {
    enabled: false,
    color: [1, 1, 1, 1],
    nearZ: 0,
    farZ: Math.round((layer.cameraZoom || 500) * 1.5),
  };
}

function renderCameraOptions(panel, layer) {
  if (!layer) return;
  const host = window.__MC_INTERNAL || {};
  prepareCameraLayer(layer);
  let activeTab = 'view';

  const commit = (writeZoomToLocation = false) => {
    const location = layer.transform?.location;
    if (writeZoomToLocation && location) {
      if (Array.isArray(location.value)) location.value[2] = layer.cameraZoom;
      else if (Array.isArray(location)) location[2] = layer.cameraZoom;
    }
    host.isDirty = true;
    host.renderEngine?.renderAt?.(host.playheadTimeMs || 0);
    host.mcScheduleSave?.();
  };

  function viewMarkup() {
    const perspective = layer.cameraType !== 'orthographic';
    const fieldOfView = Math.round(layer.fov || 60);
    const zoom = Math.round(layer.cameraZoom || 500);
    const fieldOfViewControl = perspective ? steppedRangeMarkup({
      label: 'Sudut Pandang (FOV)',
      readoutId: 'mc-cam-fov-text',
      readout: `${fieldOfView}°`,
      decreaseId: 'mc-cam-fov-dec',
      sliderId: 'mc-camera-angle-slider',
      increaseId: 'mc-cam-fov-inc',
      min: 10, max: 120, step: 1, value: fieldOfView, topMargin: true,
    }) : '';
    const zoomControl = steppedRangeMarkup({
      label: 'Zoom',
      readoutId: 'mc-cam-zoom-text',
      readout: `${zoom} px`,
      decreaseId: 'mc-cam-zoom-dec',
      sliderId: 'cameraZoomSpinner',
      increaseId: 'mc-cam-zoom-inc',
      min: 100, max: 3000, step: 10, value: zoom, topMargin: true,
    });
    return `
      <div class="mc-camera-mode-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <button type="button" id="mc-camera-perspective-btn" class="mc-perspective-btn" title="Ganti Tipe Kamera (Perspektif / Paralel)">
            <img src="./icons/${perspective ? 'ic_camera_perspective.svg' : 'ic_camera_parallel.svg'}" alt="Perspective">
          </button>
          <span class="mc-badge-mode" style="${perspective ? '' : 'background:rgba(140,147,167,0.2);color:#8c93a7;'}">
            ${perspective ? 'PERSPEKTIF' : 'PARALEL'}
          </span>
        </div>
        <div class="mc-frustum-preview-box">
          <canvas id="cameraLineView" class="mc-frustum-canvas"></canvas>
        </div>
        ${fieldOfViewControl}
        ${zoomControl}
      </div>`;
  }

  function focusBlurMarkup() {
    const focus = layer.focusBlur;
    const controls = focus.enabled ? `
      <div class="mc-cam-controls-group">
        ${steppedRangeMarkup({
          label: 'Jarak Fokus', readoutId: 'mc-fb-dist-text',
          readout: `${Math.round(focus.distance ?? 500)} px`,
          decreaseId: 'mc-fb-dist-dec', sliderId: 'mc-fb-dist-slider', increaseId: 'mc-fb-dist-inc',
          min: 50, max: 3000, step: 10, value: Math.round(focus.distance ?? 500),
        })}
        ${steppedRangeMarkup({
          label: 'Kedalaman Bidang (DoF)', readoutId: 'mc-fb-dof-text',
          readout: `${Math.round(focus.depthOfField ?? 100)} px`,
          decreaseId: 'mc-fb-dof-dec', sliderId: 'mc-fb-dof-slider', increaseId: 'mc-fb-dof-inc',
          min: 10, max: 1000, step: 10, value: Math.round(focus.depthOfField ?? 100),
        })}
        ${steppedRangeMarkup({
          label: 'Kekuatan Buram', readoutId: 'mc-fb-strength-text',
          readout: `${Number(focus.strength ?? 0.5).toFixed(2)}x`,
          decreaseId: 'mc-fb-strength-dec', sliderId: 'mc-fb-strength-slider', increaseId: 'mc-fb-strength-inc',
          min: 0, max: 2, step: 0.05, value: Number(focus.strength ?? 0.5),
        })}
      </div>` : '';
    return `
      <div class="mc-camera-section-card">
        <div class="mc-switch-header">
          <div>
            <div style="font-size:13px;font-weight:700;color:#fff;">Fokus Buram (Depth of Field)</div>
            <div style="font-size:10px;color:#8c93a7;margin-top:2px;">Mengaburkan objek di luar bidang fokus</div>
          </div>
          <input type="checkbox" id="focusBlurSwitch" class="mc-cam-switch" ${focus.enabled ? 'checked' : ''}>
        </div>
        ${controls}
      </div>`;
  }

  function fogMarkup() {
    const fog = layer.fog;
    const fogHex = rgbaToHex(fog.color);
    const swatches = FOG_SWATCHES.map((color) => `
      <div class="mc-palette-chip${fogHex.toLowerCase() === color.toLowerCase() ? ' active' : ''}"
        data-color="${color}" style="background-color:${color};"></div>`).join('');
    const controls = fog.enabled ? `
      <div class="mc-cam-controls-group">
        <div class="mc-camera-param-block">
          <div class="mc-param-header">
            <span class="mc-param-label">Warna Kabut</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <input type="color" id="mc-fog-color-native" value="${fogHex}" style="width:28px;height:24px;border:0;background:transparent;cursor:pointer;padding:0;">
              <span class="mc-val-readout" id="mc-fog-color-text">${fogHex.toUpperCase()}</span>
            </div>
          </div>
          <div class="mc-palette-grid" style="grid-template-columns:repeat(8, 1fr);gap:6px;margin-top:6px;">${swatches}</div>
        </div>
        ${steppedRangeMarkup({
          label: 'Jarak Awal Z (Near Z)', readoutId: 'mc-fog-near-text',
          readout: `${Math.round(fog.nearZ ?? 0)} px`,
          decreaseId: 'mc-fog-near-dec', sliderId: 'mc-fog-near-slider', increaseId: 'mc-fog-near-inc',
          min: 0, max: 2000, step: 25, value: Math.round(fog.nearZ ?? 0),
        })}
        ${steppedRangeMarkup({
          label: 'Jarak Akhir Z (Far Z)', readoutId: 'mc-fog-far-text',
          readout: `${Math.round(fog.farZ ?? 1500)} px`,
          decreaseId: 'mc-fog-far-dec', sliderId: 'mc-fog-far-slider', increaseId: 'mc-fog-far-inc',
          min: 100, max: 5000, step: 50, value: Math.round(fog.farZ ?? 1500),
        })}
      </div>` : '';
    return `
      <div class="mc-camera-section-card">
        <div class="mc-switch-header">
          <div>
            <div style="font-size:13px;font-weight:700;color:#fff;">Kabut Atmosferik (Atmospheric Fog)</div>
            <div style="font-size:10px;color:#8c93a7;margin-top:2px;">Menambahkan kabut kedalaman berdasarkan jarak Z</div>
          </div>
          <input type="checkbox" id="fogSwitch" class="mc-cam-switch" ${fog.enabled ? 'checked' : ''}>
        </div>
        ${controls}
      </div>`;
  }

  function wireSteppedRange(ids, settings) {
    const slider = panel.querySelector(`#${ids.slider}`);
    const readout = panel.querySelector(`#${ids.readout}`);
    const apply = (rawValue) => {
      const value = settings.normalize(rawValue);
      settings.write(value);
      if (slider) slider.value = value;
      if (readout) readout.textContent = settings.format(value);
      settings.afterChange?.();
      commit(Boolean(settings.writesZoom));
    };
    slider?.addEventListener('input', () => apply(parseFloat(slider.value)));
    panel.querySelector(`#${ids.decrease}`)?.addEventListener('click', () => {
      apply(settings.read() - settings.buttonStep);
    });
    panel.querySelector(`#${ids.increase}`)?.addEventListener('click', () => {
      apply(settings.read() + settings.buttonStep);
    });
  }

  const wholeNumberInRange = (min, max) => (value) => Math.max(min, Math.min(max, Math.round(value)));

  function paint() {
    const tabButtons = [
      ['view', 'mc_camera.svg', 'View', 'Tampilan Kamera', 'Tampilan'],
      ['focus_blur', 'mc_cameraoption_focusblur.svg', 'Focus Blur', 'Fokus Buram', 'Fokus Buram'],
      ['fog', 'mc_cameraoption_fog.svg', 'Fog', 'Kabut', 'Kabut'],
    ].map(([tab, icon, alt, title, label]) => `
      <button type="button" class="mc-camera-tab-btn${activeTab === tab ? ' active' : ''}" data-tab="${tab}" title="${title}">
        <img src="./icons/${icon}" alt="${alt}">
        <span>${label}</span>
      </button>`).join('');
    const tabBody = activeTab === 'view' ? viewMarkup()
      : activeTab === 'focus_blur' ? focusBlurMarkup()
        : fogMarkup();
    panel.innerHTML = `
      <div class="mc-camera-options-container">
        <div class="mc-camera-tabs">${tabButtons}</div>
        <div id="mc-camera-tab-content">${tabBody}</div>
      </div>`;

    panel.querySelectorAll('.mc-camera-tab-btn').forEach((button) => {
      button.addEventListener('click', () => {
        activeTab = button.dataset.tab;
        paint();
      });
    });

    if (activeTab === 'view') {
      const preview = panel.querySelector('#cameraLineView');
      if (preview) requestAnimationFrame(() => drawFrustumCanvas(preview, layer));
      panel.querySelector('#mc-camera-perspective-btn')?.addEventListener('click', () => {
        layer.cameraType = layer.cameraType === 'orthographic' ? 'perspective' : 'orthographic';
        commit();
        paint();
      });
      const redrawPreview = () => { if (preview) drawFrustumCanvas(preview, layer); };
      wireSteppedRange(
        { slider: 'mc-camera-angle-slider', readout: 'mc-cam-fov-text', decrease: 'mc-cam-fov-dec', increase: 'mc-cam-fov-inc' },
        {
          normalize: wholeNumberInRange(10, 120),
          read: () => layer.fov || 60,
          write: (value) => { layer.fov = value; },
          format: (value) => `${value}°`,
          buttonStep: 5,
          afterChange: redrawPreview,
        },
      );
      wireSteppedRange(
        { slider: 'cameraZoomSpinner', readout: 'mc-cam-zoom-text', decrease: 'mc-cam-zoom-dec', increase: 'mc-cam-zoom-inc' },
        {
          normalize: wholeNumberInRange(100, 3000),
          read: () => layer.cameraZoom || 500,
          write: (value) => { layer.cameraZoom = value; },
          format: (value) => `${value} px`,
          buttonStep: 50,
          afterChange: redrawPreview,
          writesZoom: true,
        },
      );
    }

    if (activeTab === 'focus_blur') {
      const focus = layer.focusBlur;
      const toggle = panel.querySelector('#focusBlurSwitch');
      toggle?.addEventListener('change', () => {
        focus.enabled = toggle.checked;
        commit();
        paint();
      });
      wireSteppedRange(
        { slider: 'mc-fb-dist-slider', readout: 'mc-fb-dist-text', decrease: 'mc-fb-dist-dec', increase: 'mc-fb-dist-inc' },
        {
          normalize: wholeNumberInRange(50, 3000),
          read: () => focus.distance || 500,
          write: (value) => { focus.distance = value; },
          format: (value) => `${value} px`,
          buttonStep: 50,
        },
      );
      wireSteppedRange(
        { slider: 'mc-fb-dof-slider', readout: 'mc-fb-dof-text', decrease: 'mc-fb-dof-dec', increase: 'mc-fb-dof-inc' },
        {
          normalize: wholeNumberInRange(10, 1000),
          read: () => focus.depthOfField || 100,
          write: (value) => { focus.depthOfField = value; },
          format: (value) => `${value} px`,
          buttonStep: 10,
        },
      );
      wireSteppedRange(
        { slider: 'mc-fb-strength-slider', readout: 'mc-fb-strength-text', decrease: 'mc-fb-strength-dec', increase: 'mc-fb-strength-inc' },
        {
          normalize: (value) => Math.max(0, Math.min(2, Math.round(value * 20) / 20)),
          read: () => focus.strength || 0.5,
          write: (value) => { focus.strength = value; },
          format: (value) => `${value.toFixed(2)}x`,
          buttonStep: 0.1,
        },
      );
    }

    if (activeTab === 'fog') {
      const fog = layer.fog;
      const toggle = panel.querySelector('#fogSwitch');
      toggle?.addEventListener('change', () => {
        fog.enabled = toggle.checked;
        commit();
        paint();
      });
      const colorInput = panel.querySelector('#mc-fog-color-native');
      const colorReadout = panel.querySelector('#mc-fog-color-text');
      const applyFogColor = (hex) => {
        fog.color = hexToRgba(hex);
        if (colorInput) colorInput.value = hex;
        if (colorReadout) colorReadout.textContent = hex.toUpperCase();
        panel.querySelectorAll('.mc-palette-chip').forEach((chip) => {
          chip.classList.toggle('active', chip.dataset.color.toLowerCase() === hex.toLowerCase());
        });
        commit();
      };
      colorInput?.addEventListener('input', () => applyFogColor(colorInput.value));
      panel.querySelectorAll('.mc-palette-chip').forEach((chip) => {
        chip.addEventListener('click', () => applyFogColor(chip.dataset.color));
      });
      wireSteppedRange(
        { slider: 'mc-fog-near-slider', readout: 'mc-fog-near-text', decrease: 'mc-fog-near-dec', increase: 'mc-fog-near-inc' },
        {
          normalize: wholeNumberInRange(0, 2000),
          read: () => fog.nearZ || 0,
          write: (value) => { fog.nearZ = value; },
          format: (value) => `${value} px`,
          buttonStep: 25,
        },
      );
      wireSteppedRange(
        { slider: 'mc-fog-far-slider', readout: 'mc-fog-far-text', decrease: 'mc-fog-far-dec', increase: 'mc-fog-far-inc' },
        {
          normalize: wholeNumberInRange(100, 5000),
          read: () => fog.farZ || 1500,
          write: (value) => { fog.farZ = value; },
          format: (value) => `${value} px`,
          buttonStep: 50,
        },
      );
    }
  }

  paint();
}

function renderSpeedControl(panel, layer) {
  if (!layer) return;
  const host = window.__MC_INTERNAL || {};
  const state = {
    speed: typeof layer.speed === 'number' && layer.speed > 0
      ? layer.speed
      : typeof layer.timeScale === 'number' && layer.timeScale > 0 ? layer.timeScale : 1,
    stretchMode: layer.timeStretchMode || 'stretch',
    reversed: Boolean(layer.reversed),
    frozen: layer.freezeTime != null || Boolean(layer.freezeFrame),
    curve: layer.speedCurve?.type || 'linear',
    curvePanelOpen: false,
  };

  const layerDurationMs = () => {
    const start = layer.startTime || 0;
    const end = layer.endTime ?? host.activeScene?.totalTime ?? 0;
    return Math.max(0, end - start);
  };
  const applySpeed = () => {
    host.mcSetLayerSpeed?.(layer, state.speed, state.stretchMode === 'stretch');
  };

  function paint() {
    const durationSeconds = (layerDurationMs() / 1000).toFixed(2);
    const originalSeconds = layer._origDuration
      ? (layer._origDuration / 1000).toFixed(2)
      : durationSeconds;
    const retimeButtons = RETIME_ACTIONS.map(
      ([action, elementId, position, icon, alt, title, label]) => `
        <button type="button" id="${elementId}" class="mc-retime-btn ${position}" data-retime="${action}" title="${title}">
          <img src="./icons/${icon}" alt="${alt}">
          <span>${label}</span>
        </button>`,
    ).join('');
    const presetButtons = SPEED_PRESETS.map(([label, value]) => `
      <button type="button" class="mc-speed-pbtn${Math.abs(state.speed - value) < 0.02 ? ' active' : ''}"
        data-speed="${value}">${label}</button>`).join('');
    const curveButtons = SPEED_CURVES.map(([curveId, label, path]) => `
      <button type="button" class="mc-speed-curve-item${state.curve === curveId ? ' active' : ''}" data-curve="${curveId}">
        <svg viewBox="0 0 40 32" class="mc-speed-curve-thumb">
          <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
        <span>${label}</span>
      </button>`).join('');

    panel.innerHTML = `
      <div class="mc-speed-container">
        <div class="mc-retime-section">
          <div class="mc-retime-label-row">
            <span class="mc-speed-sec-label">Retime ke Playhead</span>
            <span class="mc-retime-ph-val">${(Math.round(host.playheadTimeMs || 0) / 1000).toFixed(2)}s</span>
          </div>
          <div class="mc-retime-button-group">${retimeButtons}</div>
        </div>

        <div class="mc-speed-badge-card">
          <div class="mc-speed-badge-main">
            <span class="mc-speed-sec-label">Kecepatan Pemutaran</span>
            <div class="mc-speed-badge-val-row">
              <span id="mc-speed-num" class="mc-speed-number">${state.speed.toFixed(2)}x</span>
              <button type="button" id="mc-speed-reset-btn" class="mc-speed-reset" title="Kembalikan ke 1.00x">Reset</button>
            </div>
          </div>
          <div class="mc-speed-duration-info">
            <span>Durasi: <strong>${durationSeconds}s</strong></span>
            ${layer._origDuration && Math.abs(state.speed - 1) > 0.01
              ? `<span class="mc-speed-orig-dur">Asli: ${originalSeconds}s</span>` : ''}
          </div>
        </div>

        <div class="mc-speed-slider-card">
          <div class="mc-speed-slider-row">
            <div class="mc-speed-slider-icon" title="Lambat">
              <img src="./icons/mc_speed_slow.svg" alt="Slow">
            </div>
            <div class="mc-speed-slider-wrap">
              <input type="range" id="mc-speed-slider" min="10" max="1600"
                value="${Math.round(state.speed * 100)}" class="mc-speed-range-input">
              <div class="mc-speed-ticks">
                <span>0.25x</span><span>0.5x</span><span>1x</span><span>2x</span>
                <span>4x</span><span>8x</span><span>16x</span>
              </div>
            </div>
            <div class="mc-speed-slider-icon" title="Cepat">
              <img src="./icons/mc_speed_fast.svg" alt="Fast">
            </div>
          </div>
        </div>

        <div class="mc-speed-presets-section">
          <div class="mc-speed-sec-label">Preset Kecepatan Cepat</div>
          <div class="mc-speed-presets-grid">${presetButtons}</div>
        </div>

        <div class="mc-speed-mode-section">
          <div class="mc-speed-sec-label">Mode Time-Stretch</div>
          <div class="mc-speed-mode-tabs">
            <button type="button" class="mc-speed-mode-btn${state.stretchMode === 'stretch' ? ' active' : ''}" data-mode="stretch">
              <span>Ubah Durasi Layer</span>
              <small>Layer memendek/memanjang di timeline</small>
            </button>
            <button type="button" class="mc-speed-mode-btn${state.stretchMode === 'keep' ? ' active' : ''}" data-mode="keep">
              <span>Pertahankan Durasi</span>
              <small>Panjang layer tetap di timeline</small>
            </button>
          </div>
        </div>

        <div class="mc-speed-actions-section">
          <div class="mc-speed-sec-label">Kontrol Retiming Khusus</div>
          <div class="mc-speed-actions-grid">
            <button type="button" id="mc-speed-freeze-btn" class="mc-speed-act-btn${state.frozen ? ' active' : ''}">
              <div class="mc-speed-act-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M12 2L15 8L21 9L17 14L18 20L12 17L6 20L7 14L3 9L9 8L12 2Z"/>
                </svg>
              </div>
              <div class="mc-speed-act-text">
                <span class="mc-speed-act-title">Bekukan Frame (Freeze)</span>
                <span class="mc-speed-act-status">${state.frozen
                  ? `Beku di ${((layer.freezeTime ?? 0) * 100).toFixed(0)}%` : 'Nonaktif'}</span>
              </div>
            </button>
            <button type="button" id="mc-speed-reverse-btn" class="mc-speed-act-btn${state.reversed ? ' active' : ''}">
              <div class="mc-speed-act-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M11 5V1L4 8L11 15V11C16.5 11 20 12.5 22 17C21 12 18 7 11 5Z"/>
                </svg>
              </div>
              <div class="mc-speed-act-text">
                <span class="mc-speed-act-title">Putar Balik (Reverse)</span>
                <span class="mc-speed-act-status">${state.reversed ? 'Putar Balik Aktif' : 'Normal'}</span>
              </div>
            </button>
          </div>
        </div>

        <div class="mc-speed-curve-section">
          <div class="mc-speed-curve-header" id="mc-speed-curve-toggle">
            <div class="mc-speed-curve-header-left">
              <img src="./icons/mc_anim_curve.svg" class="mc-speed-curve-ic" alt="Curve">
              <span class="mc-speed-sec-label" style="margin:0;">Kurva Kecepatan (Speed Curve)</span>
            </div>
            <div class="mc-speed-curve-current-badge">${state.curve.replace('_', ' ').toUpperCase()}</div>
          </div>
          <div id="mc-speed-curve-panel" class="mc-speed-curve-panel${state.curvePanelOpen ? ' open' : ''}">
            <div class="mc-speed-curves-grid">${curveButtons}</div>
          </div>
        </div>
      </div>`;

    wireControls();
  }

  function wireControls() {
    panel.querySelectorAll('[data-retime]').forEach((button) => {
      button.addEventListener('click', () => {
        host.mcRetime?.(button.dataset.retime, layer);
        state.speed = layer.speed || 1;
        paint();
      });
    });

    const slider = panel.querySelector('#mc-speed-slider');
    const speedReadout = panel.querySelector('#mc-speed-num');
    const snapPoints = [0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 4.0, 8.0, 16.0];
    slider?.addEventListener('input', () => {
      const requested = Number(slider.value) / 100;
      state.speed = snapPoints.find((point) => Math.abs(requested - point) <= 0.04) ?? requested;
      if (speedReadout) speedReadout.textContent = `${state.speed.toFixed(2)}x`;
      applySpeed();
    });
    slider?.addEventListener('change', paint);

    panel.querySelector('#mc-speed-reset-btn')?.addEventListener('click', () => {
      state.speed = 1.0;
      applySpeed();
      paint();
    });

    panel.querySelectorAll('.mc-speed-pbtn').forEach((button) => {
      button.addEventListener('click', () => {
        state.speed = Number(button.dataset.speed) || 1;
        applySpeed();
        paint();
      });
    });

    panel.querySelectorAll('.mc-speed-mode-btn').forEach((button) => {
      button.addEventListener('click', () => {
        state.stretchMode = button.dataset.mode;
        layer.timeStretchMode = state.stretchMode;
        applySpeed();
        paint();
      });
    });

    panel.querySelector('#mc-speed-freeze-btn')?.addEventListener('click', () => {
      host.mcToggleFreezeFrame?.(layer);
      state.frozen = layer.freezeTime != null || Boolean(layer.freezeFrame);
      paint();
    });
    panel.querySelector('#mc-speed-reverse-btn')?.addEventListener('click', () => {
      host.mcToggleReverse?.(layer);
      state.reversed = Boolean(layer.reversed);
      paint();
    });

    panel.querySelector('#mc-speed-curve-toggle')?.addEventListener('click', () => {
      state.curvePanelOpen = !state.curvePanelOpen;
      panel.querySelector('#mc-speed-curve-panel')
        ?.classList.toggle('open', state.curvePanelOpen);
    });
    panel.querySelectorAll('.mc-speed-curve-item').forEach((item) => {
      item.addEventListener('click', () => {
        state.curve = item.dataset.curve;
        host.mcSetSpeedCurve?.(layer, state.curve);
        paint();
      });
    });
  }

  paint();
}

export { drawFrustumCanvas, renderCameraOptions, renderSpeedControl };
