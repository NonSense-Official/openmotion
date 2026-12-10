import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction } from './ui-store.js';

const ASPECT_RESOLUTIONS = {
  '16:9': {
    1080: { w: 1920, h: 1080 },
    720: { w: 1280, h: 720 },
    540: { w: 960, h: 540 },
    480: { w: 854, h: 480 },
  },
  '9:16': {
    1080: { w: 1080, h: 1920 },
    720: { w: 720, h: 1280 },
    540: { w: 540, h: 960 },
    480: { w: 480, h: 854 },
  },
  '4:5': {
    1080: { w: 1080, h: 1350 },
    720: { w: 720, h: 900 },
    540: { w: 540, h: 676 },
    480: { w: 480, h: 600 },
  },
  '1:1': {
    1080: { w: 1080, h: 1080 },
    720: { w: 720, h: 720 },
    540: { w: 540, h: 540 },
    480: { w: 480, h: 480 },
  },
  '4:3': {
    1080: { w: 1440, h: 1080 },
    720: { w: 960, h: 720 },
    540: { w: 720, h: 540 },
    480: { w: 640, h: 480 },
  },
};

const KNOWN_ASPECTS = [
  ['16:9', 16 / 9],
  ['9:16', 9 / 16],
  ['4:5', 4 / 5],
  ['1:1', 1],
  ['4:3', 4 / 3],
];

const BACKGROUNDS = {
  transparent: { rgba: [0, 0, 0, 0], className: 'mc-canvas-bg-transparent' },
  white: { rgba: [1, 1, 1, 1], className: 'mc-canvas-bg-white' },
  grey: { rgba: [0.7, 0.7, 0.7, 1], className: 'mc-canvas-bg-grey' },
  black: { rgba: [0, 0, 0, 1], className: 'mc-canvas-bg-black' },
};

const customSize = { linked: true, ratio: 9 / 16 };

function engine() {
  return window.__MC_INTERNAL || mcInternal;
}

function activeScene() {
  return engine()?.activeScene;
}

function aspectForSize(width, height) {
  if (!width || !height) return '9:16';
  const ratio = width / height;
  const match = KNOWN_ASPECTS.find(([, known]) => Math.abs(ratio - known) < 0.05);
  return match ? match[0] : 'custom';
}

function resolutionLevelFor(aspect, width, height) {
  if (aspect === 'custom') return '720';
  const reference = aspect === '16:9' || aspect === '4:3' ? height : width;
  if (reference >= 900) return '1080';
  if (reference >= 600) return '720';
  if (reference >= 500) return '540';
  return '480';
}

function backgroundKeyFor(color) {
  if (!color) return 'black';
  if (typeof color === 'string') {
    const text = color.toLowerCase();
    if (text === 'transparent' || text === '#00000000') return 'transparent';
    if (text === '#ffffffff' || text === '#ffffff') return 'white';
    if (['b3b3b3', '808080', 'c0c0c0', 'd0d0d0'].some((shade) => text.includes(shade))) return 'grey';
    return 'black';
  }
  if (Array.isArray(color)) {
    const [red, green, blue, alpha] = color;
    if (alpha === 0 || alpha < 0.05) return 'transparent';
    if (red > 0.85 && green > 0.85 && blue > 0.85) return 'white';
    const neutral = Math.abs(red - green) < 0.08 && Math.abs(green - blue) < 0.08;
    if (red > 0.4 && red < 0.85 && neutral) return 'grey';
  }
  return 'black';
}

function resizeCanvases(width, height) {
  for (const id of ['view', 'debugCanvas']) {
    const canvas = document.getElementById(id);
    if (!canvas) continue;
    canvas.width = width;
    canvas.height = height;
  }
}

function resizeRenderer(width, height) {
  const renderer = engine().renderEngine;
  if (!renderer) return;
  if (renderer.scene) {
    renderer.scene.width = width;
    renderer.scene.height = height;
  }
  if (typeof renderer.setResolution === 'function') {
    renderer.setResolution(height);
    return;
  }
  renderer.workWidth = width;
  renderer.workHeight = height;
  renderer.baseWidth = width;
  renderer.baseHeight = height;
  renderer.refreshSize?.();
}

function applyTitle(scene, title) {
  const cleaned = String(title).trim();
  if (!cleaned || scene.title === cleaned) return false;
  scene.title = cleaned;
  const titleField = document.getElementById('mc-project-title');
  if (titleField) titleField.value = cleaned;
  return true;
}

function applySize(scene, widthValue, heightValue) {
  const width = Math.max(16, Math.round(widthValue));
  const height = Math.max(16, Math.round(heightValue));
  if (scene.width === width && scene.height === height) return false;
  scene.width = width;
  scene.height = height;
  scene.exportWidth = width;
  scene.exportHeight = height;
  engine().canvasWidth = width;
  engine().canvasHeight = height;
  resizeCanvases(width, height);
  resizeRenderer(width, height);
  return true;
}

function applyFrameRate(scene, frameRateValue) {
  const frameRate = Math.max(1, Math.min(120, Math.round(frameRateValue)));
  if (scene.fps === frameRate) return false;
  scene.fps = frameRate;
  const label = document.getElementById('mc-nav-fps');
  if (label) label.textContent = `${frameRate} FPS`;
  return true;
}

function applyBackground(scene, key) {
  const chosen = BACKGROUNDS[key] || BACKGROUNDS.black;
  const canvas = document.getElementById('view');
  if (canvas) {
    canvas.classList.remove(...Object.values(BACKGROUNDS).map((entry) => entry.className));
    canvas.classList.add(chosen.className);
  }
  scene.bgcolor = [...chosen.rgba];
  return true;
}

function refreshEditor() {
  const host = engine();
  host.fitCanvas?.();
  host.renderEngine?.renderAt?.(host.playheadTimeMs || 0);
  host.buildTimeline?.();
  host.renderTimeline?.();
  host.scheduleProjectSave?.();
}

function applyCanvasReconfiguration(changes = {}) {
  const scene = activeScene();
  if (!scene) return;
  let changed = false;
  if (changes.title !== undefined) changed = applyTitle(scene, changes.title) || changed;
  if (changes.width !== undefined && changes.height !== undefined) {
    changed = applySize(scene, changes.width, changes.height) || changed;
  }
  if (changes.fps !== undefined) changed = applyFrameRate(scene, changes.fps) || changed;
  if (changes.bgcolor !== undefined) changed = applyBackground(scene, changes.bgcolor) || changed;
  if (changed) refreshEditor();
}

function sheetParts(sheet) {
  return {
    sizeInfo: sheet.querySelector('#mc-settings-size-info'),
    resolution: sheet.querySelector('#mc-set-res'),
    customHolder: sheet.querySelector('#mc-custom-res-holder'),
    customWidth: sheet.querySelector('#mc-custom-w'),
    customHeight: sheet.querySelector('#mc-custom-h'),
    linkButton: sheet.querySelector('#mc-btn-size-link'),
    linkImage: sheet.querySelector('#mc-img-size-link'),
    frameRate: sheet.querySelector('#mc-set-fps'),
    background: sheet.querySelector('#mc-set-bg'),
    title: sheet.querySelector('#mc-set-title'),
  };
}

function paintSize(parts, width, height) {
  if (parts.sizeInfo) parts.sizeInfo.textContent = `${width} × ${height}`;
  parts.customWidth.value = width;
  parts.customHeight.value = height;
}

function paintAspect(sheet, parts, aspect) {
  sheet.querySelectorAll('.mc-aspect-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.aspect === aspect);
  });
  const custom = aspect === 'custom';
  parts.resolution.style.display = custom ? 'none' : 'block';
  parts.customHolder.style.display = custom ? 'flex' : 'none';
}

function paintBackground(sheet, parts, key) {
  sheet.querySelectorAll('.mc-color-swatch').forEach((swatch) => {
    swatch.classList.toggle('active', swatch.dataset.bg === key);
  });
  if (parts.background) parts.background.value = key;
}

function presetSize(aspect, level) {
  return ASPECT_RESOLUTIONS[aspect]?.[level] || { w: 720, h: 1280 };
}

function chooseAspect(sheet, parts, aspect) {
  paintAspect(sheet, parts, aspect);
  const scene = activeScene();
  if (aspect === 'custom') {
    paintSize(parts, scene.width, scene.height);
    customSize.ratio = scene.width / scene.height || 9 / 16;
    return;
  }
  const size = presetSize(aspect, parts.resolution.value || '720');
  paintSize(parts, size.w, size.h);
  applyCanvasReconfiguration({ width: size.w, height: size.h });
}

function evenAtLeast(value) {
  return Math.max(16, Math.round(value / 2) * 2);
}

function editCustomWidth(parts) {
  const width = Number.parseInt(parts.customWidth.value, 10);
  if (!(width >= 16)) return;
  let height = Number.parseInt(parts.customHeight.value, 10) || activeScene().height;
  if (customSize.linked && customSize.ratio > 0) {
    height = evenAtLeast(width / customSize.ratio);
    parts.customHeight.value = height;
  }
  if (parts.sizeInfo) parts.sizeInfo.textContent = `${width} × ${height}`;
  applyCanvasReconfiguration({ width, height });
}

function editCustomHeight(parts) {
  const height = Number.parseInt(parts.customHeight.value, 10);
  if (!(height >= 16)) return;
  let width = Number.parseInt(parts.customWidth.value, 10) || activeScene().width;
  if (customSize.linked && customSize.ratio > 0) {
    width = evenAtLeast(height * customSize.ratio);
    parts.customWidth.value = width;
  }
  if (parts.sizeInfo) parts.sizeInfo.textContent = `${width} × ${height}`;
  applyCanvasReconfiguration({ width, height });
}

function toggleSizeLink(parts) {
  customSize.linked = !customSize.linked;
  if (parts.linkImage) {
    parts.linkImage.src = customSize.linked
      ? './icons/mc_projectsetup_link.svg'
      : './icons/mc_projectsetup_unlink.svg';
  }
  if (!customSize.linked) return;
  const scene = activeScene();
  const width = Number.parseInt(parts.customWidth.value, 10) || scene?.width || 720;
  const height = Number.parseInt(parts.customHeight.value, 10) || scene?.height || 1280;
  customSize.ratio = width / height || 9 / 16;
}

function buildSettingsSheet() {
  const sheet = document.createElement('div');
  sheet.id = 'mc-project-settings-backdrop';
  sheet.innerHTML = `
    <div id="mc-project-settings-sheet">
      <div class="mc-settings-header">
        <button type="button" id="mc-settings-close" class="mc-settings-cancel-btn" title="Tutup">
          <img src="./icons/mc_cancel.svg" alt="Cancel">
        </button>
        <div class="mc-settings-title">Pengaturan Proyek</div>
        <div class="mc-settings-header-right"></div>
      </div>
      <div class="mc-aspect-holder">
        <div class="mc-aspect-card mc-aspect-16-9" data-aspect="16:9"><div class="mc-aspect-box"></div><span>16:9</span></div>
        <div class="mc-aspect-card mc-aspect-9-16" data-aspect="9:16"><div class="mc-aspect-box"></div><span>9:16</span></div>
        <div class="mc-aspect-card mc-aspect-4-5" data-aspect="4:5"><div class="mc-aspect-box"></div><span>4:5</span></div>
        <div class="mc-aspect-card mc-aspect-1-1" data-aspect="1:1"><div class="mc-aspect-box"></div><span>1:1</span></div>
        <div class="mc-aspect-card mc-aspect-4-3" data-aspect="4:3"><div class="mc-aspect-box"></div><span>4:3</span></div>
        <div class="mc-aspect-card mc-aspect-custom" data-aspect="custom">
          <div class="mc-aspect-icon"><img src="./icons/mc_custom_aspect.svg" alt="Custom"></div>
          <span>Kustom</span>
        </div>
      </div>
      <div class="mc-settings-form">
        <div class="mc-setting-row">
          <div class="mc-setting-label-col">
            <span class="mc-setting-label">Resolusi</span>
            <span id="mc-settings-size-info" class="mc-setting-sublabel">1080 × 1920</span>
          </div>
          <div id="mc-res-container">
            <select id="mc-set-res" class="mc-setting-select">
              <option value="1080">1080p FHD</option>
              <option value="720">720p HD</option>
              <option value="540">540p</option>
              <option value="480">480p</option>
            </select>
            <div id="mc-custom-res-holder" class="mc-custom-res-box" style="display:none;">
              <input type="number" id="mc-custom-w" class="mc-custom-res-input" min="16" max="7680" step="2" />
              <button type="button" id="mc-btn-size-link" class="mc-btn-size-link" title="Kunci Rasio Aspek">
                <img id="mc-img-size-link" src="./icons/mc_projectsetup_link.svg" alt="Link" />
              </button>
              <input type="number" id="mc-custom-h" class="mc-custom-res-input" min="16" max="7680" step="2" />
            </div>
          </div>
        </div>
        <div class="mc-setting-row">
          <div class="mc-setting-label-col"><span class="mc-setting-label">Frame Rate</span></div>
          <select id="mc-set-fps" class="mc-setting-select">
            <option value="12">12 fps</option>
            <option value="15">15 fps</option>
            <option value="24">24 fps</option>
            <option value="30">30 fps</option>
            <option value="60">60 fps</option>
          </select>
        </div>
        <div class="mc-setting-row">
          <div class="mc-setting-label-col"><span class="mc-setting-label">Latar Belakang</span></div>
          <div class="mc-bg-container">
            <div class="mc-color-swatches" id="mc-set-bgs">
              <div class="mc-color-swatch" data-bg="black" style="background:#000000;box-shadow:inset 0 0 0 1px #444;" title="Hitam"></div>
              <div class="mc-color-swatch" data-bg="white" style="background:#ffffff;" title="Putih"></div>
              <div class="mc-color-swatch" data-bg="grey" style="background:#b3b3b3;" title="Abu-abu Muda"></div>
              <div class="mc-color-swatch" data-bg="transparent" title="Transparan"></div>
            </div>
            <select id="mc-set-bg" class="mc-setting-select" style="min-width:110px;">
              <option value="black">Hitam</option>
              <option value="white">Putih</option>
              <option value="grey">Abu-abu</option>
              <option value="transparent">Transparan</option>
            </select>
          </div>
        </div>
        <div class="mc-setting-row" style="margin-top:2px;">
          <div class="mc-setting-label-col"><span class="mc-setting-label">Nama Proyek</span></div>
          <input type="text" id="mc-set-title" class="mc-custom-res-input" style="width:160px;text-align:right;padding:0 10px;" />
        </div>
      </div>
    </div>`;
  document.body.appendChild(sheet);

  const parts = sheetParts(sheet);
  sheet.addEventListener('click', (event) => {
    if (event.target === sheet) sheet.classList.remove('open');
  });
  sheet.querySelector('#mc-settings-close').addEventListener('click', () => sheet.classList.remove('open'));
  sheet.querySelectorAll('.mc-aspect-card').forEach((card) => {
    card.addEventListener('click', () => chooseAspect(sheet, parts, card.dataset.aspect));
  });
  parts.resolution.addEventListener('change', () => {
    const aspect = sheet.querySelector('.mc-aspect-card.active')?.dataset.aspect || '9:16';
    if (aspect === 'custom') return;
    const size = presetSize(aspect, parts.resolution.value);
    paintSize(parts, size.w, size.h);
    applyCanvasReconfiguration({ width: size.w, height: size.h });
  });
  parts.customWidth.addEventListener('input', () => editCustomWidth(parts));
  parts.customHeight.addEventListener('input', () => editCustomHeight(parts));
  parts.linkButton.addEventListener('click', () => toggleSizeLink(parts));
  parts.frameRate.addEventListener('change', () => {
    applyCanvasReconfiguration({ fps: Number.parseInt(parts.frameRate.value, 10) || 30 });
  });
  sheet.querySelectorAll('.mc-color-swatch').forEach((swatch) => {
    swatch.addEventListener('click', () => {
      paintBackground(sheet, parts, swatch.dataset.bg);
      applyCanvasReconfiguration({ bgcolor: swatch.dataset.bg });
    });
  });
  parts.background.addEventListener('change', () => {
    paintBackground(sheet, parts, parts.background.value);
    applyCanvasReconfiguration({ bgcolor: parts.background.value });
  });
  parts.title.addEventListener('input', () => {
    applyCanvasReconfiguration({ title: parts.title.value });
  });
  return sheet;
}

function openProjectSettings() {
  const scene = activeScene();
  if (!scene) return;
  const sheet = document.getElementById('mc-project-settings-backdrop') || buildSettingsSheet();
  const parts = sheetParts(sheet);
  const width = scene.width || 720;
  const height = scene.height || 1280;
  const aspect = aspectForSize(width, height);
  paintSize(parts, width, height);
  parts.resolution.value = resolutionLevelFor(aspect, width, height);
  paintAspect(sheet, parts, aspect);
  const frameRate = Math.round(scene.fps || 30);
  const offered = [...parts.frameRate.options].some((option) => Number.parseInt(option.value, 10) === frameRate);
  parts.frameRate.value = offered ? String(frameRate) : '30';
  parts.title.value = scene.title || 'Proyek Baru';
  paintBackground(sheet, parts, backgroundKeyFor(scene.bgcolor));
  sheet.classList.add('open');
}

function exposeDimension(host, property, sceneField, exportField) {
  if (Object.getOwnPropertyDescriptor(host, property)) return;
  Object.defineProperty(host, property, {
    configurable: true,
    get() {
      return activeScene()?.[sceneField] || document.getElementById('view')?.[sceneField] || 0;
    },
    set(value) {
      const scene = activeScene();
      if (!scene) return;
      scene[sceneField] = Math.round(value);
      scene[exportField] = Math.round(value);
    },
  });
}

if (typeof window !== 'undefined' && window.__MC_INTERNAL) {
  window.__MC_INTERNAL.openProjectSettings = openProjectSettings;
  window.__MC_INTERNAL.applyCanvasReconfiguration = applyCanvasReconfiguration;
  exposeDimension(window.__MC_INTERNAL, 'canvasWidth', 'width', 'exportWidth');
  exposeDimension(window.__MC_INTERNAL, 'canvasHeight', 'height', 'exportHeight');
}

registerUiAction('openProjectSettings', openProjectSettings);
export { ASPECT_RESOLUTIONS, applyCanvasReconfiguration, openProjectSettings };
