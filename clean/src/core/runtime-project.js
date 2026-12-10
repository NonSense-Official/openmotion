import {
  sharedRuntimeState as runtime,
  registerRuntimeExports as publishProjectTools,
  defineRuntimeProperty as defineSharedProperty,
} from './runtime-shared.js';
import { parseHexColor as readHexColor } from './easing.js';
import {
  evaluateChannel as sampleChannel,
  evaluateLayerGain as measureLayerGain,
} from './geometry.js';
import {
  MC_RATIOS as aspectRatios,
  MC_RES as resolutionChoices,
  MC_FPS as frameRateChoices,
  MC_BGS as backgroundChoices,
  mcEven as roundToEven,
  mcSizeFromRatio as sizeForAspectRatio,
} from '../catalog/shapes-catalog.js';

export function initRuntimeProject() {
  let currentProjectId = null;
  let uploadedFiles = [];
  let pendingSaveTimer = null;

  function blankProjectMarkup(settings) {
    return (
      "<?xml version='1.0' encoding='UTF-8' ?>" +
      '<scene title="' + settings.name +
      '" width="' + settings.width +
      '" height="' + settings.height +
      '" exportWidth="' + settings.width +
      '" exportHeight="' + settings.height +
      '" precompose="dynamicResolution" bgcolor="' + settings.backgroundHex +
      '" totalTime="10000" fps="' + settings.fps +
      '" modifiedTime="' + Date.now() +
      '" schema="1" format="motioncraft/1.0" retime="freeze" retimeAdaptFPS="false"></scene>'
    );
  }

  function makeProjectId() {
    const alphabet = 'ABCDEFghijklmnopqrstuvwxyz0123456789';
    const randomBytes = new Uint8Array(22);
    crypto.getRandomValues(randomBytes);
    let result = '';
    for (let index = 0; index < randomBytes.length; index += 1) {
      result += alphabet[randomBytes[index] % alphabet.length];
    }
    return result;
  }

  function ensureProjectId() {
    if (currentProjectId) return currentProjectId;
    currentProjectId = makeProjectId();
    history.replaceState({}, '', '/proyek/' + currentProjectId);
    runtime.appendLogMessage('[PROYEK] id baru: ' + currentProjectId);
    return currentProjectId;
  }

  function storedProjectPassword() {
    try {
      return sessionStorage.getItem('mc_pass_' + currentProjectId) || '';
    } catch {
      return '';
    }
  }

  function scheduleProjectSave() {
    if (!runtime.activeScene) return;
    clearTimeout(pendingSaveTimer);
    pendingSaveTimer = setTimeout(saveProjectToServer, 3000);
  }

  async function saveProjectToServer() {
    if (!runtime.activeScene) return;
    ensureProjectId();
    try {
      const sceneMarkup = serializeActiveScene();
      const headers = { 'content-type': 'application/json' };
      if (storedProjectPassword()) headers['x-mc-pass'] = storedProjectPassword();

      const canvas = document.getElementById('view');
      let thumbnail = null;
      if (canvas && typeof canvas.toDataURL === 'function') {
        try {
          thumbnail = canvas.toDataURL('image/webp', 0.5);
        } catch {}
      }

      const response = await fetch('/api/project/' + currentProjectId, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: runtime.activeScene.title || 'Proyek Baru',
          xml: sceneMarkup,
          width: runtime.activeScene.width || 720,
          height: runtime.activeScene.height || 1280,
          fps: runtime.activeScene.fps || 30,
          thumb: thumbnail,
          uploads: uploadedFiles,
        }),
      });
      if (response.ok) {
        runtime.appendLogMessage(
          '[SIMPAN] proyek tersimpan (' + new Date().toLocaleTimeString() + ')',
        );
      } else {
        runtime.appendLogMessage('[SIMPAN] gagal HTTP ' + response.status);
      }
    } catch (error) {
      runtime.appendLogMessage('[SIMPAN] ' + error.message);
    }
  }

  async function uploadProjectFile(file, customName) {
    if (!file) return null;
    try {
      const projectId = ensureProjectId();
      const uploadName = customName || file.name;
      const response = await fetch(
        '/api/project/' + projectId + '/upload?name=' + encodeURIComponent(uploadName),
        { method: 'POST', body: file },
      );
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  }

  function extendTimelineDuration(milliseconds) {
    if (!runtime.activeScene || !(milliseconds > 0)) return;
    const currentTotal = runtime.activeScene.totalTime || 0;
    if (milliseconds <= currentTotal) return;

    const roundedTotal = Math.ceil(milliseconds / 1000) * 1000;
    runtime.activeScene.totalTime = roundedTotal;
    try {
      runtime.seekEl.max = String(roundedTotal);
    } catch {}
    try {
      if (runtime.subtitleEl) {
        runtime.subtitleEl.textContent =
          runtime.activeScene.title +
          ' - ' +
          (runtime.activeScene.layers ? runtime.activeScene.layers.length : 0) +
          ' layer - ' +
          (roundedTotal / 1000).toFixed(1) +
          's';
      }
    } catch {}
    runtime.appendLogMessage(
      '[PROYEK] Durasi timeline diperpanjang → ' + (roundedTotal / 1000).toFixed(1) + 's',
    );
    scheduleProjectSave();
  }

  function showLandingScreen() {
    const homeScreen = document.getElementById('mc-home-screen');
    const mobileRoot = document.getElementById('mc-mobile-root');
    if (!homeScreen) return;
    if (mobileRoot) mobileRoot.style.display = 'none';
    homeScreen.classList.remove('hidden');
    if (history.replaceState && location.pathname !== '/') {
      history.replaceState({}, '', '/');
    }
  }

  async function fillRecentProjects(container) {
    try {
      const response = await fetch('/api/projects');
      if (!response.ok) return;
      const payload = await response.json();
      const projects = payload.projects || [];
      if (!projects.length) return;

      const recentBox = document.createElement('div');
      recentBox.className = 'mc-recent';
      recentBox.innerHTML = '<h4>Proyek terakhir (' + projects.length + ')</h4>';
      projects.slice(0, 8).forEach((project) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn sm';
        button.textContent = (project.hasPassword ? '🔒 ' : '') + (project.name || project.id);
        button.addEventListener('click', () => {
          location.href = '/proyek/' + project.id;
        });
        recentBox.appendChild(button);
      });
      const card = container.querySelector('.mc-card');
      if (card) card.appendChild(recentBox);
    } catch {}
  }

  function showCreateProjectDialog() {
    if (document.getElementById('mc-dialog-back')) return;

    const draft = {
      name: 'Proyek Baru',
      ratio: '9:16',
      resolution: 1080,
      custom: false,
      width: 1080,
      height: 1920,
      lockRatio: true,
      fps: 30,
      backgroundIndex: 0,
    };

    const backdrop = document.createElement('div');
    backdrop.id = 'mc-dialog-back';
    backdrop.innerHTML = `
    <div class="mc-dialog">
      <h2>Buat Proyek</h2>
      <div class="mc-field"><label>Nama Proyek</label>
        <div class="mc-row"><input type="text" id="mc-name" value="Proyek Baru" /><button class="iconbtn" type="button" id="mc-name-x" aria-label="Bersihkan">✕</button></div>
      </div>
      <div class="mc-field"><label>Aspect Ratio</label><div class="mc-chips" id="mc-aspect"></div></div>
      <div class="mc-field"><label>Resolusi</label><div class="mc-chips" id="mc-res"></div></div>
      <div class="mc-field" id="mc-customrow" style="display:none"><label>Custom Resolution</label>
        <div class="mc-row">
          <input type="number" id="mc-w" min="16" max="7680" step="2" value="1080" aria-label="Width" />
          <button class="iconbtn" type="button" id="mc-lock" title="Kunci rasio">🔗</button>
          <input type="number" id="mc-h" min="16" max="7680" step="2" value="1920" aria-label="Height" />
        </div>
        <div class="mc-sizeinfo">Komposisi: <b id="mc-size">1080 × 1920</b></div>
      </div>
      <div class="mc-field"><label>Frame Rate</label><div class="mc-chips" id="mc-fps"></div></div>
      <div class="mc-field"><label>Latar Belakang</label><div class="mc-row" id="mc-bg"></div></div>
      <button class="mc-btn primary" type="button" id="mc-create">BUAT PROYEK</button>
      <button class="mc-btn" type="button" id="mc-cancel" style="margin-top:8px;background:var(--card);color:var(--text);border:1px solid var(--line2)">Batal</button>
    </div>`;
    document.body.appendChild(backdrop);

    const find = (selector) => backdrop.querySelector(selector);
    const refreshDialog = () => {
      backdrop
        .querySelectorAll('#mc-aspect .mc-chip')
        .forEach((chip) =>
          chip.classList.toggle('on', chip.dataset.key === (draft.custom ? 'custom' : draft.ratio)),
        );
      backdrop
        .querySelectorAll('#mc-res .mc-chip')
        .forEach((chip) => chip.classList.toggle('on', Number(chip.dataset.key) === draft.resolution));
      backdrop
        .querySelectorAll('#mc-fps .mc-chip')
        .forEach((chip) => chip.classList.toggle('on', Number(chip.dataset.key) === draft.fps));
      backdrop
        .querySelectorAll('#mc-bg .mc-sw')
        .forEach((swatch, index) => swatch.classList.toggle('on', index === draft.backgroundIndex));
      find('#mc-customrow').style.display = draft.custom || draft.resolution === 0 ? '' : 'none';
      find('#mc-lock').classList.toggle('on', draft.lockRatio);
      find('#mc-w').value = draft.width;
      find('#mc-h').value = draft.height;
      const sizeLabel = find('#mc-size');
      if (sizeLabel) sizeLabel.textContent = draft.width + ' × ' + draft.height;
    };

    const makeChip = (container, key, label, onChoose) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'mc-chip';
      chip.dataset.key = key;
      chip.textContent = label;
      chip.addEventListener('click', onChoose);
      container.appendChild(chip);
      return chip;
    };

    const aspectBox = find('#mc-aspect');
    Object.keys(aspectRatios).forEach((ratioKey) => {
      makeChip(aspectBox, ratioKey, ratioKey, () => {
        draft.ratio = ratioKey;
        draft.custom = false;
        if (draft.resolution !== 0) {
          const size = sizeForAspectRatio(ratioKey, draft.resolution);
          draft.width = size.w;
          draft.height = size.h;
        }
        refreshDialog();
      });
    });
    makeChip(aspectBox, 'custom', '✎ Custom', () => {
      draft.custom = true;
      draft.resolution = 0;
      refreshDialog();
    });

    const resolutionBox = find('#mc-res');
    resolutionChoices.forEach(([value, label]) => {
      makeChip(resolutionBox, String(value), label, () => {
        draft.resolution = value;
        draft.custom = false;
        const size = sizeForAspectRatio(draft.ratio, value);
        draft.width = size.w;
        draft.height = size.h;
        refreshDialog();
      });
    });
    makeChip(resolutionBox, '0', 'Custom', () => {
      draft.custom = true;
      draft.resolution = 0;
      refreshDialog();
    });

    find('#mc-w').addEventListener('input', (event) => {
      draft.width = roundToEven(Number(event.target.value) || 0);
      if (draft.lockRatio) {
        draft.height =
          draft.resolution === 0 && draft.custom
            ? roundToEven(
                draft.width * (draft.height / Math.max(1, draft.width || 1)) || draft.width,
              )
            : roundToEven(
                draft.width *
                  (aspectRatios[draft.ratio]
                    ? aspectRatios[draft.ratio][1] / aspectRatios[draft.ratio][0]
                    : 1),
              );
      }
      refreshDialog();
    });
    find('#mc-h').addEventListener('input', (event) => {
      draft.height = roundToEven(Number(event.target.value) || 0);
      if (draft.lockRatio) {
        draft.width = roundToEven(
          draft.height *
            (aspectRatios[draft.ratio]
              ? aspectRatios[draft.ratio][0] / aspectRatios[draft.ratio][1]
              : draft.width / Math.max(1, draft.height)),
        );
      }
      refreshDialog();
    });
    find('#mc-lock').addEventListener('click', () => {
      draft.lockRatio = !draft.lockRatio;
      refreshDialog();
    });

    const frameRateBox = find('#mc-fps');
    frameRateChoices.forEach((frameRate) => {
      makeChip(frameRateBox, String(frameRate), frameRate + ' fps', () => {
        draft.fps = frameRate;
        refreshDialog();
      });
    });

    const backgroundBox = find('#mc-bg');
    backgroundChoices.forEach(([, , swatchColor], index) => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'mc-sw';
      swatch.style.background = swatchColor;
      swatch.title = backgroundChoices[index][0];
      swatch.addEventListener('click', () => {
        draft.backgroundIndex = index;
        refreshDialog();
      });
      backgroundBox.appendChild(swatch);
    });

    find('#mc-name-x').addEventListener('click', () => {
      find('#mc-name').value = '';
      find('#mc-name').focus();
    });

    const closeDialog = () => backdrop.remove();
    find('#mc-cancel').addEventListener('click', closeDialog);
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) closeDialog();
    });

    find('#mc-create').addEventListener('click', async () => {
      const usePresetSize = draft.resolution !== 0 && !draft.custom;
      const settings = {
        name: (find('#mc-name').value || '').trim() || 'Proyek Baru',
        width: usePresetSize ? sizeForAspectRatio(draft.ratio, draft.resolution).w : draft.width,
        height: usePresetSize ? sizeForAspectRatio(draft.ratio, draft.resolution).h : draft.height,
        fps: draft.fps,
        backgroundHex: backgroundChoices[draft.backgroundIndex][1],
      };
      const projectFile = new File([blankProjectMarkup(settings)], settings.name + '.xml', {
        type: 'text/xml',
      });
      try {
        currentProjectId = makeProjectId();
        uploadedFiles = [];
        history.replaceState({}, '', '/proyek/' + currentProjectId);
        await window.MC.loadPreset(projectFile);
        closeDialog();
        const landing = document.getElementById('mc-landing');
        if (landing) landing.remove();
        runtime.appendLogMessage(
          '[PROYEK] Dibuat: ' + settings.name + ' (' + settings.width + '×' + settings.height +
            ' @ ' + settings.fps + 'fps) — id ' + currentProjectId,
        );
        await saveProjectToServer();
      } catch (error) {
        runtime.appendLogMessage('[PROYEK] Gagal: ' + error.message);
      }
    });

    refreshDialog();
  }

  function escapeMarkup(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function colorChannelToHex(channel) {
    if (typeof channel === 'string') return channel;
    if (!channel) return '#ff000000';
    const byte = (component) =>
      Math.round(Math.max(0, Math.min(1, component == null ? 1 : component)) * 255)
        .toString(16)
        .padStart(2, '0');
    return '#' + byte(channel[3]) + byte(channel[0]) + byte(channel[1]) + byte(channel[2]);
  }

  function keyframesMarkup(channel) {
    return ((channel && channel.kfs) || [])
      .map(
        (frame) =>
          `<kf t="${frame.t}" v="${(frame.v || []).join(',')}"${
            frame.e ? ` e="${escapeMarkup(frame.e)}"` : ''
          }/>`,
      )
      .join('');
  }

  function animatedValueMarkup(tagName, channel) {
    if (!channel || (!channel.value && !(channel.kfs || []).length)) return '';
    const frames = keyframesMarkup(channel);
    const rawValue = (channel.value || []).join(',');
    return frames
      ? `<${tagName} value="${rawValue}">${frames}</${tagName}>`
      : `<${tagName} value="${rawValue}" />`;
  }

  function propertyMarkup(name, dataType, data) {
    const channel = data.channel || data;
    let rawValue;
    if (dataType === 'color') rawValue = colorChannelToHex(channel.value);
    else if (dataType === 'bool' || dataType === 'switch') {
      rawValue = channel.value && channel.value[0] ? 'true' : 'false';
    } else rawValue = (channel.value || []).join(',');

    const frames = keyframesMarkup(channel);
    const opening =
      `<property name="${escapeMarkup(name)}" type="${escapeMarkup(dataType || 'float')}"` +
      ` value="${rawValue}"`;
    return frames ? `${opening}>${frames}</property>` : `${opening} />`;
  }

  function effectMarkup(effect) {
    const properties = (effect.params || [])
      .map((parameter) =>
        propertyMarkup(
          parameter.id,
          parameter.dataType,
          parameter.channel
            ? { dataType: parameter.dataType, channel: parameter.channel }
            : parameter,
        ),
      )
      .join('');
    return (
      `<effect id="${escapeMarkup(effect.id)}" locallyApplied="${effect.locallyApplied !== false}"` +
      `${effect.hidden ? ' hidden="true"' : ''}>${properties}</effect>`
    );
  }

  function patchStoredLayerMarkup(layer) {
    let markup = layer.sourceXml || '';
    if (!markup) return '';

    const replaceAttribute = (attribute, value) => {
      const pattern = new RegExp('\\s' + attribute + '="[^"]*"');
      if (pattern.test(markup)) {
        markup = markup.replace(pattern, ` ${attribute}="${value}"`);
        return true;
      }
      return false;
    };
    const insertAttribute = (attribute, value) => {
      markup = markup.replace(/^<([a-zA-Z]+)/, `<$1 ${attribute}="${value}"`);
    };
    const setAttribute = (attribute, value) => {
      if (!replaceAttribute(attribute, value)) insertAttribute(attribute, value);
    };

    markup = markup.replace(/\sstartTime="[^"]*"/, ` startTime="${layer.startTime || 0}"`);
    markup = markup.replace(/\sendTime="[^"]*"/, ` endTime="${layer.endTime || 0}"`);
    if (layer.label != null) replaceAttribute('label', escapeMarkup(layer.label));
    if (layer.fillType) replaceAttribute('fillType', escapeMarkup(layer.fillType));
    if (layer.fillImage) setAttribute('fillImage', escapeMarkup(layer.fillImage));
    if (layer.fillVideo) setAttribute('fillVideo', escapeMarkup(layer.fillVideo));
    if (layer.hidden) {
      if (/\shidden=/.test(markup)) {
        markup = markup.replace(/\shidden="[^"]*"/, ' hidden="true"');
      } else {
        insertAttribute('hidden', 'true');
      }
    }
    if (layer.parentId) setAttribute('parent', escapeMarkup(layer.parentId));
    else markup = markup.replace(/\sparent="[^"]*"/, '');
    return markup;
  }

  function hasAnimatedComponent(channel) {
    return Boolean(
      channel &&
        ((channel.value && (channel.value[0] || channel.value[1])) ||
          (channel.kfs || []).length),
    );
  }

  function transformMarkup(transform) {
    if (!transform) return '';
    const parts = ['location', 'scale', 'rotation', 'opacity'].map((field) =>
      animatedValueMarkup(field, transform[field]),
    );
    if (hasAnimatedComponent(transform.pivot)) {
      parts.push(animatedValueMarkup('pivot', transform.pivot));
    }
    if (hasAnimatedComponent(transform.skew)) {
      parts.push(animatedValueMarkup('skew', transform.skew));
    }
    return '<transform>' + parts.join('') + '</transform>';
  }

  function layerAttributes(layer, tagName) {
    let attributes =
      ` id="${escapeMarkup(layer.id || runtime.shortLayerId())}"` +
      ` label="${escapeMarkup(layer.label || '')}"` +
      ` startTime="${layer.startTime || 0}" endTime="${layer.endTime || 0}"`;
    if (layer.inTime) attributes += ` inTime="${layer.inTime}"`;
    if (layer.outTime) attributes += ` outTime="${layer.outTime}"`;
    if (layer.hidden) attributes += ' hidden="true"';
    if (layer.blendMode && layer.blendMode !== 'normal') {
      attributes += ` blending="${escapeMarkup(layer.blendMode)}"`;
    }
    if (layer.speed && layer.speed !== 1) attributes += ` speed="${layer.speed}"`;
    if (layer.parentId) attributes += ` parent="${escapeMarkup(layer.parentId)}"`;

    if (tagName === 'shape') {
      if (layer.shapeType) attributes += ` s="${escapeMarkup(layer.shapeType)}"`;
      if (layer.fillType) attributes += ` fillType="${escapeMarkup(layer.fillType)}"`;
      if (layer.mediaFillMode && layer.fillType === 'media') {
        attributes += ` mediaFillMode="${escapeMarkup(layer.mediaFillMode)}"`;
      }
      if (layer.fillType === 'media') {
        if (layer.fillImage) attributes += ` fillImage="${escapeMarkup(layer.fillImage)}"`;
        if (layer.fillVideo) attributes += ` fillVideo="${escapeMarkup(layer.fillVideo)}"`;
      }
    }
    if (tagName === 'text') {
      if (layer.font) attributes += ` font="${escapeMarkup(layer.font)}"`;
      if (layer.fontSize) attributes += ` size="${layer.fontSize}"`;
      if (layer.align && layer.align !== 'center') {
        attributes += ` align="${escapeMarkup(layer.align)}"`;
      }
      if (layer.wrapWidth) attributes += ` wrapWidth="${layer.wrapWidth}"`;
      if (layer.letterSpacing) attributes += ` letterSpacing="${layer.letterSpacing}"`;
      if (layer.lineSpacing && layer.lineSpacing !== 1) {
        attributes += ` lineSpacing="${layer.lineSpacing}"`;
      }
    }
    if (tagName === 'audio' && layer.src) attributes += ` src="${escapeMarkup(layer.src)}"`;
    if (tagName === 'camera') {
      attributes += ` type="${escapeMarkup(layer.cameraType || 'perspective')}"`;
    }
    return attributes;
  }

  function gradientMarkup(gradient) {
    const start = (gradient.start || [0, 0]).join(',');
    const end = (gradient.end || [1, 0]).join(',');
    let markup =
      `<gradient type="${escapeMarkup(gradient.type || 'linear')}" start="${start}" end="${end}"` +
      ` startColor="${colorChannelToHex(gradient.startColor)}"` +
      ` endColor="${colorChannelToHex(gradient.endColor)}">`;
    if (gradient.stops && gradient.stops.length) {
      for (const stop of gradient.stops) {
        markup += `<stop t="${stop.t}" color="${colorChannelToHex(stop.color)}" />`;
      }
    }
    return markup + '</gradient>';
  }

  function cameraChildrenMarkup(layer) {
    let markup = '';
    if (layer.fov > 0) markup += `<fov value="${layer.fov}" />`;
    if (layer.focusBlur) {
      const focus = layer.focusBlur;
      markup +=
        `<focus-blur enabled="${focus.enabled ? 'true' : 'false'}">` +
        `<distance value="${focus.distance != null ? focus.distance : 500}" />` +
        `<depth-of-field value="${focus.depthOfField != null ? focus.depthOfField : 100}" />` +
        `<strength value="${focus.strength != null ? focus.strength : 0.5}" /></focus-blur>`;
    }
    if (layer.fog) {
      const fog = layer.fog;
      markup +=
        `<fog enabled="${fog.enabled ? 'true' : 'false'}">` +
        `<color value="${fog.color ? colorChannelToHex(fog.color) : '#ffffffff'}" />` +
        `<near-z value="${fog.nearZ != null ? fog.nearZ : 0}" />` +
        `<far-z value="${fog.farZ != null ? fog.farZ : 500}" /></fog>`;
    }
    return markup;
  }

  function layerChildrenMarkup(layer, tagName) {
    const parts = [transformMarkup(layer.transform)];

    if ((tagName === 'shape' || tagName === 'text') && layer.fillType !== 'media' && layer.fillColor) {
      parts.push(`<fillColor value="${colorChannelToHex(layer.fillColor)}" />`);
    }
    if (tagName === 'shape' && layer.fillType === 'gradient' && layer.gradient) {
      parts.push(gradientMarkup(layer.gradient));
    }
    if (tagName === 'shape' && layer.size) {
      parts.push(propertyMarkup('size', 'vec2', { dataType: 'vec2', channel: layer.size }));
    }
    if (layer.shapeProps) {
      Object.entries(layer.shapeProps).forEach(([name, data]) => {
        if (name === 'size' || name === 'blendMode' || name === 'blending' || !data) return;
        parts.push(propertyMarkup(name, data.dataType || 'float', data));
      });
    }
    if (tagName === 'text' || layer.textContent) {
      parts.push(`<content>${escapeMarkup(layer.textContent || '')}</content>`);
    }
    if (
      layer.gain &&
      ((layer.gain.value && layer.gain.value[0] !== 1) || (layer.gain.kfs || []).length)
    ) {
      parts.push(animatedValueMarkup('gain', layer.gain));
    }

    if (tagName === 'camera') parts.push(cameraChildrenMarkup(layer));
    else if (layer.fov > 0) parts.push(`<fov value="${layer.fov}" />`);

    if (layer.border) {
      parts.push(
        `<border direction="${escapeMarkup(layer.border.direction || 'outside')}">` +
          `<color value="${colorChannelToHex(layer.border.color)}"/>` +
          `<size value="${layer.border.size || 0}" /></border>`,
      );
    }
    if (layer.shadow) {
      parts.push(
        `<shadow ${layer.shadow.enabled === false ? 'enabled="false"' : ''}` +
          ` direction="${escapeMarkup(layer.shadow.direction || 'outside')}">` +
          `<color value="${colorChannelToHex(layer.shadow.color)}"/>` +
          `<size value="${layer.shadow.size || 0}"/>` +
          `<offset value="${(layer.shadow.offset || [0, 0]).join(',')}" /></shadow>`,
      );
    }
    if (layer.path && layer.path.commands) {
      const pathData = layer.path.commands.map((command) => command.join(' ')).join(' ');
      parts.push(`<path d="${escapeMarkup(pathData)}" />`);
    }
    if (layer.pathStroke) {
      const stroke = layer.pathStroke;
      parts.push(
        `<path-stroke enabled="${stroke.enabled !== false}"` +
          ` direction="${escapeMarkup(stroke.direction || 'centered')}"` +
          ` cap="${escapeMarkup(stroke.cap || 'round')}">` +
          `<color value="${colorChannelToHex(stroke.color)}"/>` +
          `<size value="${stroke.size || 0}"/></path-stroke>`,
      );
    }
    if (layer.strokes && layer.strokes.length) {
      layer.strokes.forEach((stroke) => {
        const points = (stroke.points || [])
          .map(
            (point) =>
              `${point[0].toFixed(2)},${point[1].toFixed(2)},${(point[2] != null ? point[2] : 1).toFixed(2)}`,
          )
          .join(';');
        parts.push(
          `<stroke color="${colorChannelToHex(stroke.color)}" width="${stroke.width || 0}"` +
            ` type="${escapeMarkup(stroke.type || 'pen')}" points="${points}" />`,
        );
      });
    }
    (layer.effects || []).forEach((effect) => parts.push(effectMarkup(effect)));
    if (layer.scene) parts.push(sceneMarkup(layer.scene));
    (layer.children || []).forEach((child) => parts.push(layerMarkup(child)));
    return parts.join('');
  }

  function layerMarkup(layer) {
    if (!layer) return '';
    const usesStoredMarkup =
      layer.path || layer.pathStroke || (layer.strokes && layer.strokes.length);
    if (usesStoredMarkup && layer.sourceXml) return patchStoredLayerMarkup(layer);
    const tagName = layer.tag || 'shape';
    const attributes = layerAttributes(layer, tagName);
    const children = layerChildrenMarkup(layer, tagName);
    return children ? `<${tagName}${attributes}>${children}</${tagName}>` : `<${tagName}${attributes} />`;
  }

  function sceneMarkup(scene) {
    let markup =
      `<scene title="${escapeMarkup(scene.title || '')}" width="${scene.width || 1080}"` +
      ` height="${scene.height || 1920}" exportWidth="${scene.exportWidth || scene.width || 1080}"` +
      ` exportHeight="${scene.exportHeight || scene.height || 1920}"` +
      `${scene.precompose ? ` precompose="${escapeMarkup(scene.precompose)}"` : ''}` +
      ` bgcolor="${colorChannelToHex(scene.bgcolor)}" totalTime="${scene.totalTime || 10000}"` +
      ` fps="${scene.fps || 30}" modifiedTime="${Date.now()}" schema="1"` +
      ' format="motioncraft/1.0" retime="freeze" retimeAdaptFPS="false">';

    const mediaByUri = new Map();
    (scene.media || []).forEach((media) => {
      if (media.uri) mediaByUri.set(media.uri, media);
    });
    (uploadedFiles || []).forEach((upload) => {
      if (upload.uri && !mediaByUri.has(upload.uri)) {
        mediaByUri.set(upload.uri, {
          uri: upload.uri,
          filename: upload.name,
          title: upload.name,
          type: 'image/png',
        });
      }
    });
    mediaByUri.forEach((media) => {
      markup +=
        `<media uri="${escapeMarkup(media.uri)}" type="${escapeMarkup(media.type || '')}"` +
        ` filename="${escapeMarkup(media.filename || '')}" title="${escapeMarkup(media.title || '')}"` +
        ` duration="${media.duration || 0}" width="${media.width || 0}"` +
        ` height="${media.height || 0}" orientation="${media.orientation || 0}" />`;
    });
    (scene.bookmarks || []).forEach((bookmarkTime) => {
      markup += `<bookmark t="${bookmarkTime}" />`;
    });
    (scene.layers || []).forEach((layer) => {
      markup += layerMarkup(layer);
    });
    return markup + '</scene>';
  }

  function serializeActiveScene() {
    return "<?xml version='1.0' encoding='UTF-8' ?>" + sceneMarkup(runtime.activeScene);
  }

  function restoreUploadedMedia(uploads) {
    (uploads || []).forEach((upload) => {
      if (!upload.uri || !upload.name || !upload.url) return;
      runtime.mediaByName.set(upload.name, { name: upload.name, src: upload.url });
      runtime.sampleEntries.push(runtime.mediaByName.get(upload.name));
      if (!runtime.sampleNames.includes(upload.name)) {
        runtime.sampleNames.push(upload.name);
      }
      runtime.mediaChoiceByUri.set(upload.uri, upload.name);
    });
  }

  function rewriteUploadedAudioSources(uploads) {
    const audioUploads = (uploads || []).filter((upload) => upload.kind === 'audio' && upload.url);
    if (!audioUploads.length || !runtime.activeScene) return false;
    runtime.walkSceneTree(runtime.activeScene, (scene) => {
      (scene.layers || []).forEach((layer) => {
        const upload = audioUploads.find((candidate) => candidate.layerId === layer.id);
        if (upload) layer.src = upload.url;
      });
      (scene.audio || []).forEach((entry) => {
        const upload = audioUploads.find((candidate) => candidate.layerId === entry.id);
        if (upload) entry.src = upload.url;
      });
    });
    return true;
  }

  async function loadProjectScene(metadata) {
    const projectId = currentProjectId;
    const password = storedProjectPassword();
    try {
      const headers = {};
      if (password) headers['x-mc-pass'] = password;
      const response = await fetch('/api/project/' + projectId + '/scene', { headers });
      if (response.status === 401) {
        sessionStorage.removeItem('mc_pass_' + projectId);
        showPasswordDialog(metadata, () => loadProjectScene(metadata));
        return;
      }
      if (!response.ok) throw new Error('HTTP ' + response.status);

      const sceneMarkupText = await response.text();
      const uploads = metadata.uploads || [];
      uploadedFiles = uploads;
      await window.MC.loadPreset(
        new File([sceneMarkupText], (metadata.name || 'proyek') + '.xml', { type: 'text/xml' }),
      );
      restoreUploadedMedia(uploads);
      if (runtime.renderEngine) {
        runtime.renderEngine.setImages(runtime.buildImageMediaMap());
        runtime.isDirty = true;
        runtime.renderEngine.renderAt(runtime.playheadTimeMs);
      }
      if (runtime.activeScene && metadata && metadata.name) {
        runtime.activeScene.title = metadata.name;
      }
      const titleInput = document.getElementById('mc-project-title');
      if (titleInput) {
        titleInput.value =
          (runtime.activeScene && runtime.activeScene.title) || metadata.name || projectId;
      }
      if (rewriteUploadedAudioSources(uploads)) await runtime.prepareScene();
      runtime.appendLogMessage('[PROYEK] terbuka: ' + (metadata.name || projectId));
      const landing = document.getElementById('mc-landing');
      if (landing) landing.remove();
      const passwordBackdrop = document.getElementById('mc-pass-back');
      if (passwordBackdrop) passwordBackdrop.remove();
    } catch (error) {
      runtime.appendLogMessage('[PROYEK] gagal memuat: ' + error.message);
    }
  }

  function showPasswordDialog(metadata, onUnlocked) {
    if (document.getElementById('mc-pass-back')) return;
    const backdrop = document.createElement('div');
    backdrop.id = 'mc-pass-back';
    backdrop.style.cssText =
      'position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px';
    backdrop.innerHTML =
      `<div class="mc-dialog" style="max-width:360px"><h2>Proyek terkunci</h2>` +
      `<div class="mc-field"><label>Password untuk "${escapeMarkup(
        (metadata && metadata.name) || currentProjectId,
      )}"</label><div class="mc-row">` +
      '<input type="password" id="mc-pass-input" placeholder="Password" /></div></div>' +
      '<button class="mc-btn primary" type="button" id="mc-pass-ok">Buka</button></div>';
    document.body.appendChild(backdrop);

    const passwordInput = backdrop.querySelector('#mc-pass-input');
    const submitPassword = async () => {
      const enteredPassword = passwordInput.value;
      if (!enteredPassword) return;
      try {
        const response = await fetch('/api/project/' + currentProjectId + '/unlock', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ password: enteredPassword }),
        });
        if (response.ok) {
          sessionStorage.setItem('mc_pass_' + currentProjectId, enteredPassword);
          onUnlocked();
        } else {
          passwordInput.value = '';
          passwordInput.placeholder = 'Password salah';
        }
      } catch (error) {
        runtime.appendLogMessage('[AKUN] ' + error.message);
      }
    };
    backdrop.querySelector('#mc-pass-ok').addEventListener('click', submitPassword);
    passwordInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') submitPassword();
    });
    setTimeout(() => passwordInput.focus(), 60);
  }

  async function openProjectById(projectId) {
    currentProjectId = projectId;
    let metadata;
    try {
      const response = await fetch('/api/project/' + projectId);
      if (response.status === 404) {
        runtime.appendLogMessage('[PROYEK] tidak ditemukan: ' + projectId);
        showLandingScreen();
        return;
      }
      metadata = await response.json();
    } catch (error) {
      runtime.appendLogMessage('[PROYEK] server tidak menjawab: ' + error.message);
      showLandingScreen();
      return;
    }
    if (metadata.hasPassword && !sessionStorage.getItem('mc_pass_' + projectId)) {
      showPasswordDialog(metadata, () => loadProjectScene(metadata));
      return;
    }
    await loadProjectScene(metadata);
  }

  function settingsElement(id) {
    return document.getElementById(id);
  }

  function fillProjectSettingsForm() {
    if (!runtime.activeScene) return;
    if (!settingsElement('mc-pname')) return;
    const scene = runtime.activeScene;
    settingsElement('mc-pname').value = scene.title || '';
    settingsElement('mc-pw').value = Math.round(scene.width || 0);
    settingsElement('mc-ph').value = Math.round(scene.height || 0);
    settingsElement('mc-pfps').value = String(Math.round(scene.fps || 30));
    settingsElement('mc-pdur').value = ((scene.totalTime || 0) / 1000).toFixed(1);

    const backgroundHex = colorChannelToHex(scene.bgcolor).toLowerCase();
    settingsElement('mc-pbg')
      .querySelectorAll('.mc-sw')
      .forEach((swatch) =>
        swatch.classList.toggle('on', String(swatch.dataset.hex).toLowerCase() === backgroundHex),
      );
    const hexInput = settingsElement('mc-pbghex');
    if (hexInput) hexInput.value = backgroundHex;
    const projectIdLabel = settingsElement('mc-projid');
    if (projectIdLabel) projectIdLabel.textContent = currentProjectId || 'proyek lokal';
  }

  function applyProjectSettingsForm() {
    if (!runtime.activeScene) return;
    const scene = runtime.activeScene;
    const snapshot = runtime.sceneSnapshot();
    const width = Math.max(
      16,
      Math.round(Number(settingsElement('mc-pw').value) || scene.width),
    );
    const height = Math.max(
      16,
      Math.round(Number(settingsElement('mc-ph').value) || scene.height),
    );
    const fps = Math.max(
      1,
      Math.min(120, Math.round(Number(settingsElement('mc-pfps').value) || scene.fps)),
    );
    const durationSeconds = Math.max(1, Number(settingsElement('mc-pdur').value) || 10);
    const backgroundHex = String(settingsElement('mc-pbghex').value || '').trim();
    const name = String(settingsElement('mc-pname').value || '').trim() || scene.title;

    scene.title = name;
    scene.width = width;
    scene.height = height;
    scene.exportWidth = width;
    scene.exportHeight = height;
    scene.fps = fps;
    scene.totalTime = Math.round(durationSeconds * 1000);
    if (/^#[0-9a-f]{8}$/i.test(backgroundHex)) scene.bgcolor = readHexColor(backgroundHex);

    runtime.pushUndo(snapshot);
    runtime.appendLogMessage(
      '[PROYEK] Setelan: ' + name + ' · ' + width + '×' + height +
        ' @ ' + fps + 'fps · ' + durationSeconds + 's',
    );
    try {
      runtime.prepareScene();
    } catch {}
  }

  function installProjectSettingsCard() {
    const settingsBody = document.querySelector('#settingsDlg .dlg-body');
    if (!settingsBody || document.getElementById('mc-projcard')) return;

    const frameRateOptions = [12, 15, 18, 20, 24, 25, 30, 48, 60, 90, 120]
      .map((frameRate) => '<option value="' + frameRate + '">' + frameRate + ' fps</option>')
      .join('');
    const backgroundButtons = backgroundChoices
      .map(
        ([name, hexValue, swatchColor]) =>
          '<button type="button" class="mc-sw" data-hex="' + hexValue +
          '" style="background:' + swatchColor + '" title="' + name + '"></button>',
      )
      .join('');

    const card = document.createElement('div');
    card.className = 'card';
    card.id = 'mc-projcard';
    card.innerHTML =
      '<div class="card-head"><h2>Proyek</h2><span class="hint" id="mc-projid"></span></div>' +
      '<label class="field">Nama proyek <input type="text" id="mc-pname" /></label>' +
      '<div class="row"><label class="field">Lebar <input type="number" id="mc-pw" min="16" max="7680" step="2" /></label>' +
      '<label class="field">Tinggi <input type="number" id="mc-ph" min="16" max="7680" step="2" /></label></div>' +
      '<label class="field">Frame rate <select id="mc-pfps">' + frameRateOptions + '</select></label>' +
      '<label class="field">Durasi (detik) <input type="number" id="mc-pdur" min="1" max="3600" step="0.1" /></label>' +
      '<div class="field">Latar belakang<div class="row" id="mc-pbg">' + backgroundButtons + '</div></div>' +
      '<label class="field">Warna latar (AARRGGBB) <input type="text" id="mc-pbghex" /></label>' +
      '<button class="btn primary" type="button" id="mc-papply">Terapkan setelan proyek</button>';
    settingsBody.insertBefore(card, settingsBody.firstChild);

    card.querySelectorAll('.mc-sw').forEach((swatch) => {
      swatch.addEventListener('click', () => {
        card.querySelectorAll('.mc-sw').forEach((other) => other.classList.remove('on'));
        swatch.classList.add('on');
        const hexInput = card.querySelector('#mc-pbghex');
        if (hexInput) hexInput.value = swatch.dataset.hex;
      });
    });
    card.querySelector('#mc-papply').addEventListener('click', () => applyProjectSettingsForm());
    ['openSettings', 'sSettingsBtn'].forEach((buttonId) => {
      const button = document.getElementById(buttonId);
      if (button) {
        button.addEventListener('click', () => setTimeout(fillProjectSettingsForm, 60));
      }
    });
  }

  installProjectSettingsCard();

  defineSharedProperty(
    'currentProjectId',
    () => currentProjectId,
    (value) => {
      currentProjectId = value;
    },
  );
  publishProjectTools({
    blankProjectMarkup: blankProjectMarkup,
    showLandingScreen: showLandingScreen,
    uploadedFiles: uploadedFiles,
    makeProjectId: makeProjectId,
    scheduleProjectSave: scheduleProjectSave,
    saveProjectToServer: saveProjectToServer,
    uploadProjectFile: uploadProjectFile,
    extendTimelineDuration: extendTimelineDuration,
    colorChannelToHex: colorChannelToHex,
    serializeActiveScene: serializeActiveScene,
    restoreUploadedMedia: restoreUploadedMedia,
    openProjectById: openProjectById,
  });
}
