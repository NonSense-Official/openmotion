import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { parseEffectXml } from '../effects/xml-parser.js';
import { computeNormalizedLayerProgress, parseShapeXml, evaluateMediaTimeSec } from './geometry.js';
import { setEffectFetcher } from '../effects/webgl-engine.js';

export function initRuntimeEffectsLoader() {
  const state = sharedRuntimeState;
  const escapeHtml = (value) => state.escapeHtml(value);
  const log = (message) => state.appendLogMessage(message);
  const markDirty = () => { state.isDirty = true; };

  let effectDefinitionCache = new Map();
  const missingEffectIds = new Set();
  let shapeIndexPromise = null;
  let timedOutVideoElements = new WeakSet();

  function effectIsOff(effect) {
    return Boolean(effect && (effect.disabled || effect.hidden === true || effect.hidden === 'true'));
  }

  function refreshLiveInspectorText() {
    for (const binding of state.liveInspectorBindings) {
      const text = binding.text();
      if (text && binding.element.textContent !== text) binding.element.textContent = text;
    }
  }

  function describeLayer(layer, layerIndex, timeOffsetMs) {
    const view = state.currentSceneContext();
    const sceneDurationMs = view.scene && view.scene.totalTime
      ? view.scene.totalTime
      : state.activeScene.totalTime || 1;
    const startMs = layer.startTime || 0;
    const endMs = layer.endTime || sceneDurationMs;
    const fillUri = layer.fillVideo || layer.fillImage || '';
    const mediaEntry = fillUri
      ? state.lookupMedia(state.mediaChoiceByUri.get(fillUri) || fillUri)
      : null;
    const mediaName = fillUri
      ? (state.mediaChoiceByUri.get(fillUri) || (mediaEntry && mediaEntry.name) || '')
      : '';
    const localTimes = timeOffsetMs > 0 || state.groupStack.length > 0;
    const localSuffix = localTimes ? ' (lokal)' : '';
    const groupSuffix = state.groupStack.length ? ` (scene ${state.groupStack.length})` : '';

    const rows = [
      ['Urutan', `${layerIndex + 1} dari ${view.layers.length}${groupSuffix}`],
      ['Jenis', layer.tag || '-'],
      ['Isi', layer.fillType || '-'],
      ['Mulai', `${(startMs / 1000).toFixed(2)}s${localSuffix}`],
      ['Selesai', `${(endMs / 1000).toFixed(2)}s${localSuffix}`],
      ['Durasi', `${((endMs - startMs) / 1000).toFixed(2)}s`],
      ['Blend', layer.blendMode && layer.blendMode !== 'normal' ? layer.blendMode : 'normal'],
    ];
    if (layer.shapeType && layer.shapeType !== '.rect') {
      rows.push(['Bentuk', layer.shapeType]);
    }
    if (layer.tag === 'text') {
      rows.push(['Teks', (layer.textContent || '').slice(0, 140) || '-']);
    }
    if (layer.inTime || layer.outTime) {
      rows.push(['Potong sumber', `${(layer.inTime || 0) / 1000}s - ${(layer.outTime || 0) / 1000}s`]);
    }
    if (fillUri) {
      rows.push([layer.fillVideo ? 'Video' : 'Gambar', mediaName || fillUri]);
    }
    if (layer.fillAudio) rows.push(['Audio', layer.fillAudio]);
    if (layer.tag === 'audio') {
      const sourceName = (layer.src || '')
        .replace(/^content:\/\/.*\//, '')
        .replace(/^mc:/, 'mc:')
        .slice(0, 60);
      rows.push(['Sumber audio', sourceName || '-']);
      if (layer.inTime || layer.outTime) {
        rows.push(['Potong audio', `${(layer.inTime || 0) / 1000}s → ${(layer.outTime || 0) / 1000}s`]);
      }
    }

    let customFontName = null;
    let customFontLoaded = false;
    if (layer.tag === 'text') {
      const fontValue = layer.font || '';
      if (fontValue.includes('imported?name=')) {
        const match = fontValue.match(/name=([^&]+)/);
        if (match) {
          customFontName = decodeURIComponent(match[1]).replace(/\.[^/.]+$/, '');
          const fonts = state.renderEngine && state.renderEngine.customFonts;
          customFontLoaded = Boolean(fonts
            && (fonts.has(customFontName) || fonts.has(match[1])));
          rows.push([
            'Font',
            `"${customFontName}" ${customFontLoaded ? '(Font kustom aktif)' : '(Font kustom — perlu diimport)'}`,
          ]);
        }
      } else if (fontValue) {
        rows.push(['Font', fontValue]);
      }
    }

    return {
      view,
      startMs,
      endMs,
      fillUri,
      mediaName,
      rows,
      customFontName,
      customFontLoaded,
    };
  }

  function inspectLayerDetails(layer, layerIndex, timeOffsetMs = 0) {
    const panel = document.getElementById('layer-info');
    if (!panel || !state.activeScene) return;
    state.liveInspectorBindings = [];
    state.inspectedLayer = layer;
    state.inspectedLayerIndex = layerIndex;

    const info = describeLayer(layer, layerIndex, timeOffsetMs);
    const previewStyle = state.colorForLayer(layer);
    const hidden = state.isLayerHidden(layer);
    const effectSummaries = state.collectLayerEffectSummaries(layer);
    const advanced = state.isDebugInspectorEnabled();

    const groupHtml = state.isGroupLayer(layer)
      ? `<div class="li-group"><div class="li-group-head"><span>Isi grup</span><b>${layer.scene.layers.length} layer</b></div></div>`
      : '';

    const effectsHtml = effectSummaries.length
      ? `<div class="li-fx">${effectSummaries.map((summary, effectIndex) => `
              <div class="li-fx-item" data-fx-idx="${effectIndex}">
                <div class="li-fx-name">
                  <label class="check" style="margin:0;font-size:inherit;display:inline-flex;align-items:center;gap:4px">
                    <input type="checkbox" class="fx-toggle-cb" data-fx-i="${effectIndex}" ${effectIsOff(layer.effects[effectIndex]) ? '' : 'checked'}>
                    <span>${escapeHtml(summary.name)}</span>
                  </label>
                  <span class="li-fx-state" data-state="${effectIndex}"></span>
                </div>
                ${summary.params.length
                  ? `<div class="li-fx-params">${summary.params.map((param, paramIndex) => `<span data-pi="${effectIndex}:${paramIndex}"></span>`).join(' · ')}</div>`
                  : ''}
              </div>`).join('')}</div>`
      : '';

    const fontButton = info.customFontName
      ? `<button type="button" class="btn sm primary" data-act="uploadFont" data-font="${escapeHtml(info.customFontName)}">${info.customFontLoaded ? 'Ganti Font' : 'Import Font (.ttf/.otf)'}</button>`
      : '';

    panel.innerHTML = `
        <div class="li-head"><span class="li-dot" style="background:${previewStyle.bg}"></span><strong>${escapeHtml(layer.label || layer.id || 'Layer')}</strong></div>
        <div class="li-thumb"></div>
        <table class="li-table">${info.rows.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join('')}</table>
        ${groupHtml}
        ${effectsHtml}
        <div class="li-actions">
            ${advanced ? '<button type="button" class="btn sm primary" data-act="addFx">+ Tambah Efek</button>' : ''}
            <button type="button" class="btn sm" data-act="seek">Ke awal layer</button>
            <button type="button" class="btn sm" data-act="toggle">${hidden ? 'Tampilkan layer' : 'Sembunyikan layer'}</button>
            ${info.fillUri ? '<button type="button" class="btn sm" data-act="replaceMedia">Ganti media</button>' : ''}
            ${advanced ? '<button type="button" class="btn sm" data-act="viewXml">Lihat XML</button>' : ''}
            ${fontButton}
            ${state.isGroupLayer(layer) ? '<button type="button" class="btn sm" data-act="open">Buka grup</button>' : ''}
        </div>`;

    const action = (name) => panel.querySelector(`[data-act="${name}"]`);

    const addEffectButton = action('addFx');
    if (addEffectButton) {
      addEffectButton.addEventListener('click', () => {
        openAddEffectModal(layer, layerIndex, timeOffsetMs);
      });
    }

    const thumbnailSlot = panel.querySelector('.li-thumb');
    if (info.mediaName) {
      thumbnailSlot.appendChild(state.createMediaThumbnail(info.mediaName, 'thumb lg'));
    } else {
      thumbnailSlot.remove();
    }

    action('seek').addEventListener('click', () => {
      state.seekTo(timeOffsetMs + info.startMs);
    });
    action('toggle').addEventListener('click', () => state.toggleLayerVisibility(layer));

    const openButton = action('open');
    if (openButton) {
      openButton.addEventListener('click', () => state.enterGroupScene(layer));
    }

    const replaceButton = action('replaceMedia');
    if (replaceButton) {
      replaceButton.addEventListener('click', () => {
        const currentName = state.mediaChoiceByUri.get(info.fillUri) || info.fillUri;
        state.openMediaPicker(currentName, (chosenName) => {
          const newUri = `mc:user:${Date.now()}:${Math.floor(Math.random() * 1e5)}`;
          state.mediaChoiceByUri.set(newUri, chosenName);
          if (!state.activeScene.media) state.activeScene.media = [];
          state.activeScene.media.push({
            uri: newUri,
            filename: chosenName,
            title: chosenName,
            type: 'image/png',
          });
          if (layer.fillVideo) {
            layer.fillVideo = newUri;
            layer.fillImage = '';
          } else {
            layer.fillImage = newUri;
            layer.fillVideo = '';
          }
          if (state.renderEngine) {
            state.renderEngine.setImages(state.buildImageMediaMap());
          }
          markDirty();
          log(`[MEDIA] Layer "${layer.label || layer.id}" memakai media "${chosenName}" (khusus kelompok/layer ini).`);
          inspectLayerDetails(layer, layerIndex, timeOffsetMs);
        }, `Ganti media — ${layer.label || layer.id || 'layer'}`);
      });
    }

    const viewXmlButton = action('viewXml');
    if (viewXmlButton) {
      viewXmlButton.addEventListener('click', () => {
        const dialog = document.getElementById('layerXmlDlg');
        const body = document.getElementById('layerXmlBody');
        const title = document.getElementById('layerXmlTitle');
        if (title) title.textContent = `XML — ${layer.label || layer.id || layer.tag}`;
        if (body) body.textContent = layer.sourceXml || '(sumber XML tidak tersedia)';
        if (dialog && dialog.showModal) dialog.showModal();
      });
    }

    panel.querySelectorAll('.fx-toggle-cb').forEach((checkbox) => {
      checkbox.addEventListener('change', (event) => {
        const effectIndex = Number(event.target.dataset.fxI);
        if (!layer.effects || !layer.effects[effectIndex]) return;
        const off = !event.target.checked;
        layer.effects[effectIndex].disabled = off;
        layer.effects[effectIndex].hidden = off;
        markDirty();
        const effectName = effectSummaries[effectIndex]
          ? effectSummaries[effectIndex].name
          : effectIndex;
        log(`[DEBUG FX] Efek "${effectName}" pada layer "${layer.id}" ${off ? 'DIMATIKAN' : 'DIDAFTARKAN/DIAKTIFKAN'}.`);
        if (typeof state.renderDebugInspector === 'function') state.renderDebugInspector(layer);
      });
    });
    if (typeof state.renderDebugInspector === 'function') state.renderDebugInspector(layer);

    const uploadFontButton = action('uploadFont');
    if (uploadFontButton) {
      uploadFontButton.addEventListener('click', () => {
        const fontName = uploadFontButton.dataset.font;
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.ttf,.otf,.woff,.woff2';
        fileInput.onchange = async (event) => {
          const file = event.target.files[0];
          if (!file) return;
          try {
            await window.MC.loadFont(fontName, file);
            alert(`Font "${fontName}" berhasil diupload dan dipakai.`);
            inspectLayerDetails(layer, layerIndex, timeOffsetMs);
          } catch (error) {
            console.error(error);
            alert(`Gagal mengupload font: ${error.message}`);
          }
        };
        fileInput.click();
      });
    }

    effectSummaries.forEach((summary, effectIndex) => {
      const stateSlot = panel.querySelector(`[data-state="${effectIndex}"]`);
      if (stateSlot) {
        state.liveInspectorBindings.push({
          element: stateSlot,
          text: () => summary.state || (
            state.playheadTimeMs - timeOffsetMs >= info.startMs
            && state.playheadTimeMs - timeOffsetMs < info.endMs
              ? 'aktif'
              : 'luar waktu'
          ),
        });
      }
      summary.params.forEach((param, paramIndex) => {
        const paramSlot = panel.querySelector(`[data-pi="${effectIndex}:${paramIndex}"]`);
        if (!paramSlot) return;
        state.liveInspectorBindings.push({
          element: paramSlot,
          text: () => state.describeEffectParam(
            param,
            summary.definition,
            computeNormalizedLayerProgress(layer, state.playheadTimeMs - timeOffsetMs),
          ),
        });
      });
    });

    refreshLiveInspectorText();
  }

  function collectEffectIds(scene, into = new Set()) {
    for (const layer of scene.layers || []) {
      for (const effect of layer.effects || []) into.add(effect.id);
      if (layer.scene) collectEffectIds(layer.scene, into);
    }
    return into;
  }

  function collectShapeIds(scene, into = new Set()) {
    for (const layer of scene.layers || []) {
      if (layer.shapeType && layer.shapeType[0] === '.') into.add(layer.shapeType);
      if (layer.scene) collectShapeIds(layer.scene, into);
    }
    return into;
  }

  async function loadEffectIndexForPicker() {
    if (state.effectIndexPromise) {
      try {
        const index = await state.effectIndexPromise;
        if (index) return index;
      } catch {}
    }
    try {
      return await (await fetch('./effect-index.json')).json();
    } catch {
      return null;
    }
  }

  function buildEffectPickerCard(effectId, fileName, layer, layerIndex, timeOffsetMs, closePicker) {
    const card = document.createElement('div');
    card.style.cssText = 'background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;cursor:pointer;text-align:center;transition:background 0.15s;';
    card.onmouseenter = () => { card.style.background = 'rgba(255,255,255,0.12)'; };
    card.onmouseleave = () => { card.style.background = 'rgba(255,255,255,0.05)'; };

    const thumbBase = fileName.replace(/\.xml$/i, '').replace(/-/g, '_');
    const thumbCandidates = [
      `./effect-thumb/${thumbBase}.webp`,
      `/effects/thumb/${thumbBase}.webp`,
      `./effect-thumb/${thumbBase}_bg.webp`,
      `/effects/thumb/${thumbBase}_bg.webp`,
    ];
    let thumbIndex = 0;
    const image = document.createElement('img');
    image.src = thumbCandidates[0];
    image.style.cssText = 'width:64px;height:64px;object-fit:cover;border-radius:6px;background:#000;margin-bottom:6px;';
    image.onerror = () => {
      thumbIndex += 1;
      if (thumbIndex < thumbCandidates.length) image.src = thumbCandidates[thumbIndex];
      else image.style.display = 'none';
    };

    const caption = document.createElement('span');
    caption.style.cssText = 'font-size:11px;color:#ddd;line-height:1.2;word-break:break-word;';
    caption.textContent = effectId.split('.').pop();
    card.appendChild(image);
    card.appendChild(caption);

    card.onclick = async () => {
      closePicker();
      state.startBusyTask('fx', `Menambahkan efek ${effectId}…`);
      try {
        if (!layer.effects) layer.effects = [];
        layer.effects.push({
          id: effectId,
          params: [],
          hidden: false,
          disabled: false,
        });
        const neededIds = collectEffectIds(state.activeScene, new Set());
        await state.renderEngine.loadEffectLibrary(
          [...neededIds],
          (id) => fetchEffectDefinition(id),
        );
        const definition = state.renderEngine.programs.get(effectId)?.definition;
        if (definition && definition.name) {
          effectDefinitionCache.set(effectId, definition);
        }
        markDirty();
        log(`[FX] Efek "${effectId}" ditambahkan ke layer "${layer.label || layer.id}".`);
        inspectLayerDetails(layer, layerIndex, timeOffsetMs);
      } catch (error) {
        log(`[FX] Gagal menambah efek: ${error.message}`);
        state.showBusyError(`Gagal menambah efek: ${error.message}`);
      } finally {
        state.finishBusyTask('fx');
      }
    };
    return card;
  }

  async function openAddEffectModal(layer, layerIndex, timeOffsetMs) {
    const effectIndex = await loadEffectIndexForPicker();
    if (!effectIndex) {
      log('[FX PICKER] Gagal memuat effect-index.json');
      return;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'lightbox-bg';
    backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';

    const dialog = document.createElement('div');
    dialog.style.cssText = 'background:#1a1d24;border-radius:12px;width:100%;max-width:540px;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,0.1);';

    const header = document.createElement('div');
    header.style.cssText = 'padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.1);display:flex;justify-content:space-between;align-items:center;';
    header.innerHTML = `<strong style="font-size:16px;color:#fff;">Tambah Efek ke ${escapeHtml(layer.label || layer.id)}</strong><button type="button" class="btn sm" style="min-width:32px;">✕</button>`;
    header.querySelector('button').onclick = () => backdrop.remove();

    const grid = document.createElement('div');
    grid.style.cssText = 'padding:12px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;flex:1;';
    for (const [effectId, fileName] of Object.entries(effectIndex)) {
      grid.appendChild(buildEffectPickerCard(
        effectId,
        fileName,
        layer,
        layerIndex,
        timeOffsetMs,
        () => backdrop.remove(),
      ));
    }

    dialog.appendChild(header);
    dialog.appendChild(grid);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);
  }

  function bindTimelineControls() {
    const zoomSlider = document.getElementById('tl-zoom');
    zoomSlider.addEventListener('input', () => {
      state.setTimelineZoom(Number(zoomSlider.value), true);
    });
    document.getElementById('tl-zoom-in').addEventListener('click', () => {
      state.setTimelineZoom(state.timelineZoomLevel * 1.5, true);
    });
    document.getElementById('tl-zoom-out').addEventListener('click', () => {
      state.setTimelineZoom(state.timelineZoomLevel / 1.5, true);
    });
    document.getElementById('tl-fit').addEventListener('click', () => {
      state.autoFitZoomEnabled = false;
      state.refreshTimelineLayout();
    });
    document.getElementById('tl-here').addEventListener('click', () => state.scrollPlayheadIntoView());
    document.getElementById('tl-groups').addEventListener('click', () => state.toggleAllGroups());

    const timelineInner = document.getElementById('timeline-inner');
    const timelineRuler = document.getElementById('timeline-ruler');
    const timeAtPointer = (event) => (
      event.clientX - timelineInner.getBoundingClientRect().left - state.labelWidthPx
    ) / state.pixelsPerMs();

    timelineInner.addEventListener('click', (event) => {
      if (!state.activeScene) return;
      if (event.target.closest('.tl-block, .tl-label, .tl-eye, #timeline-ruler')) return;
      const timeMs = timeAtPointer(event);
      if (timeMs >= 0) state.seekTo(timeMs);
    });

    let scrubStartMs = 0;
    const notifyScrub = (active, timeMs) => {
      if (typeof window.mcOnScrubStateChanged === 'function') {
        window.mcOnScrubStateChanged(active, timeMs, scrubStartMs);
      }
    };
    const scrubToPointer = (event) => {
      const timeMs = Math.max(0, timeAtPointer(event));
      state.seekTo(timeMs);
      notifyScrub(true, timeMs);
    };

    timelineRuler.addEventListener('pointerdown', (event) => {
      if (!state.activeScene || event.target.closest('.tl-corner')) return;
      state.isScrubbingRuler = true;
      scrubStartMs = state.playheadTimeMs;
      try {
        timelineRuler.setPointerCapture(event.pointerId);
      } catch {}
      scrubToPointer(event);
    });
    timelineRuler.addEventListener('pointermove', (event) => {
      if (state.isScrubbingRuler) scrubToPointer(event);
    });
    const finishScrub = () => {
      if (!state.isScrubbingRuler) return;
      state.isScrubbingRuler = false;
      notifyScrub(false, state.playheadTimeMs);
    };
    timelineRuler.addEventListener('pointerup', finishScrub);
    timelineRuler.addEventListener('pointercancel', finishScrub);

    zoomSlider.value = String(state.timelineZoomLevel);
    state.syncRangeFill(zoomSlider);

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.activeScene) state.refreshTimelineLayout();
      }, 180);
    });
  }

  function loadShapeIndex() {
    if (!shapeIndexPromise) {
      shapeIndexPromise = fetch('./shape-index.json').then((response) => response.json());
    }
    return shapeIndexPromise;
  }

  async function fetchShapeDefinition(shapeId) {
    const shapeIndex = await loadShapeIndex();
    const fileName = shapeIndex[shapeId] || shapeIndex[shapeId.replace(/^\./, '')];
    if (!fileName) throw new Error(`file bentuk untuk ${shapeId} tidak ketemu`);
    try {
      const response = await fetch(`/api/shape-xml?id=${encodeURIComponent(shapeId)}`);
      if (response.ok) return parseShapeXml(await response.text(), fileName);
    } catch {}
    const fallback = await fetch(`../shapes/${fileName}`);
    if (!fallback.ok) throw new Error(`HTTP ${fallback.status} untuk ${fileName}`);
    return parseShapeXml(await fallback.text(), fileName);
  }

  const looksLikeHtml = (text) => /^\s*<(!doctype\s+html|html)/i.test(text);

  async function fillMissingCategory(definition, effectId, knownXml) {
    let xmlText = knownXml;
    if (xmlText == null
      && state.experimentConfig.enabled
      && state.experimentConfig.categoryMode !== 'off') {
      try {
        const response = await fetch(`/api/effect-xml?id=${encodeURIComponent(effectId)}`);
        if (response.ok) {
          const text = await response.text();
          if (!looksLikeHtml(text)) xmlText = text;
        }
      } catch {}
    }
    if (!xmlText) return;
    const match = /<effect\b[^>]*\bcategory\s*=\s*"([^"]*)"/i.exec(xmlText);
    definition.category = match ? match[1].trim().toLowerCase() : 'other';
  }

  async function fetchEffectDefinition(effectId) {
    if (missingEffectIds.has(effectId)) {
      throw new Error(`file efek untuk ${effectId} tidak ketemu`);
    }
    if (effectDefinitionCache.has(effectId)) {
      return effectDefinitionCache.get(effectId);
    }

    let fileName = String(effectId);
    let definition = null;
    let xmlText = null;

    try {
      const response = await fetch(`/api/effect-xml?id=${encodeURIComponent(effectId)}`);
      if (response.ok) {
        fileName = response.headers.get('X-Effect-File') || fileName;
        const text = await response.text();
        if (!looksLikeHtml(text)) xmlText = text;
      }
    } catch {}

    if (xmlText !== null) {
      definition = parseEffectXml(xmlText, fileName);
    } else {
      const effectIndex = await state.effectIndexPromise;
      const indexedFile = effectIndex[effectId]
        || effectIndex[effectId.split('.').pop()];
      if (!indexedFile) {
        missingEffectIds.add(effectId);
        throw new Error(`file efek untuk ${effectId} tidak ketemu`);
      }
      fileName = indexedFile;
      const response = await fetch(`../effects/${indexedFile}`);
      if (!response.ok) {
        missingEffectIds.add(effectId);
        throw new Error(`HTTP ${response.status} untuk ${indexedFile}`);
      }
      xmlText = await response.text();
      if (looksLikeHtml(xmlText)) {
        missingEffectIds.add(effectId);
        throw new Error(`server membalas HTML (bukan XML) untuk ../effects/${indexedFile}`);
      }
      definition = parseEffectXml(xmlText, fileName);
    }

    if (definition && definition.category === undefined) {
      await fillMissingCategory(definition, effectId, xmlText);
    }
    effectDefinitionCache.set(effectId, definition);
    return definition;
  }

  setEffectFetcher(fetchEffectDefinition);

  async function listPresetImageNames() {
    try {
      const response = await fetch('/api/presets');
      if (response.ok) {
        const names = ((await response.json()).images || []).map((image) => image.name);
        if (names.length) return names;
      }
    } catch {}
    return listPresetImageNamesFromIndex();
  }

  async function listPresetImageNamesFromIndex() {
    const listingHtml = await (await fetch(state.presetBaseUrl)).text();
    return [...listingHtml.matchAll(/href="([^"]+\.(?:jpe?g|png|webp))"/gi)]
      .map((match) => decodeURIComponent(match[1]))
      .filter((name) => !name.includes('/') && !name.startsWith('.'));
  }

  async function preloadSampleMedia() {
    const names = [...new Set(await listPresetImageNames())].sort();
    state.setSampleEntries(names.map((name) => ({
      name,
      src: state.presetBaseUrl + encodeURIComponent(name),
    })));
    return state.sampleNames;
  }

  function resolveMediaEntry(media) {
    return state.resolveSlotMediaName(state.mediaRegistry, media, {
      mediaEntries: state.sceneMediaEntries,
      used: new Set(state.mediaChoiceByUri.values()),
    });
  }

  async function preloadSceneMedia() {
    const mediaEntries = [];
    const collectFromScene = (scene) => {
      for (const media of scene.media || []) {
        const type = (media.type || '').toLowerCase();
        if (type.startsWith('audio')) continue;
        if (type.startsWith('image') || type.startsWith('video') || media.uri) {
          mediaEntries.push(media);
        }
      }
      for (const layer of scene.layers || []) {
        if (layer.scene) collectFromScene(layer.scene);
      }
    };
    collectFromScene(state.activeScene);

    mediaEntries.forEach((media, index) => {
      if (state.mediaChoiceByUri.has(media.uri)) return;
      const resolved = resolveMediaEntry(media);
      const fallback = state.sampleNames[
        index % Math.max(1, state.sampleNames.length)
      ];
      state.mediaChoiceByUri.set(media.uri, resolved || fallback);
    });

    const namesToLoad = [...new Set(state.mediaChoiceByUri.values())].filter(Boolean);
    state.startBusyTask('media', 'Memuat media preset…');
    try {
      let loadedCount = 0;
      for (const name of namesToLoad) {
        state.updateBusyTask(
          'media',
          'Memuat media preset…',
          `${loadedCount}/${namesToLoad.length} ${name}`,
        );
        await state.waitMediaReady(name);
        loadedCount += 1;
      }
    } finally {
      state.finishBusyTask('media');
    }
  }

  function findVideoElement(key) {
    const fromEngine = state.renderEngine && state.renderEngine.images
      ? state.renderEngine.images.get(key)
      : null;
    if (fromEngine && fromEngine.tagName === 'VIDEO') return fromEngine;

    const mediaEntry = state.lookupMedia(state.mediaChoiceByUri.get(key) || key)
      || state.lookupMedia(key);
    if (!mediaEntry) return null;
    const wantedSrc = new URL(mediaEntry.src || mediaEntry.url, location.href).href;
    for (const [, element] of state.mediaElementCache) {
      if (element && element.tagName === 'VIDEO' && element.src === wantedSrc) {
        return element;
      }
    }
    return null;
  }

  function listVideoElements() {
    const videos = [];
    if (!state.renderEngine || !state.renderEngine.images) return videos;
    for (const element of state.renderEngine.images.values()) {
      if (element && element.tagName === 'VIDEO') videos.push(element);
    }
    return videos;
  }

  function listPendingVideoElements() {
    if (state.skipVideoWait) return [];
    return listVideoElements().filter(
      (video) => video.readyState < 2 && !timedOutVideoElements.has(video),
    );
  }

  async function updateClock(videos, timeoutMs = 45000) {
    const pending = [...videos].filter((video) => video.readyState < 2);
    if (!pending.length) return 0;

    const runId = ++state.videoWaitRunId;
    const stillCurrent = () => runId === state.videoWaitRunId && !state.skipVideoWait;
    const startedAt = performance.now();
    let readyCount = 0;
    const reportProgress = (count) => {
      if (stillCurrent()) {
        state.updateBusyTask('video', 'Menunggu video siap…', `${count}/${pending.length} video`);
      }
    };

    state.startBusyTask('video', 'Menunggu video siap…');
    reportProgress(readyCount);
    try {
      await new Promise((resolve) => {
        let settled = false;
        let pollTimer = null;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearInterval(pollTimer);
          for (const video of pending) {
            video.removeEventListener('loadeddata', onVideoReady);
            video.removeEventListener('canplay', onVideoReady);
            video.removeEventListener('error', onVideoReady);
          }
          resolve();
        };
        const onVideoReady = () => {
          if (!stillCurrent()) {
            finish();
            return;
          }
          readyCount += 1;
          reportProgress(readyCount);
          if (readyCount >= pending.length) finish();
        };
        for (const video of pending) {
          video.addEventListener('loadeddata', onVideoReady, { once: true });
          video.addEventListener('canplay', onVideoReady, { once: true });
          video.addEventListener('error', onVideoReady, { once: true });
        }
        pollTimer = setInterval(() => {
          if (!stillCurrent()) {
            finish();
            return;
          }
          const allReady = pending.every((video) => video.readyState >= 2);
          if (allReady || performance.now() - startedAt > timeoutMs) finish();
        }, 300);
      });

      let stillPending = 0;
      for (const video of pending) {
        if (video.readyState < 2) {
          timedOutVideoElements.add(video);
          stillPending += 1;
        }
      }
      if (stillPending) {
        log(`[LOAD] ${stillPending} video belum siap setelah ${(timeoutMs / 1000).toFixed(0)}s; lanjut dengan apa adanya (bisa muncul frame hitam).`);
      }
      return pending.length - stillPending;
    } finally {
      if (runId === state.videoWaitRunId) state.finishBusyTask('video');
    }
  }

  function cancelVideoWait() {
    state.videoWaitRunId += 1;
    state.finishBusyTask('video');
  }

  function videoSoundEnabled() {
    const checkbox = document.getElementById('videoAudioMute');
    return checkbox ? checkbox.checked : true;
  }

  function refreshVideoMuteState() {
    const soundOn = videoSoundEnabled();
    const audibleVideos = new Set(
      state.videoAudioEntries.map((entry) => findVideoElement(entry.key)).filter(Boolean),
    );
    for (const [, element] of state.mediaElementCache) {
      if (element && element.tagName === 'VIDEO') {
        element.muted = !(audibleVideos.has(element) && soundOn);
      }
    }
  }

  function syncVideoPlayback(timeMs, forceSeek = false) {
    if (!state.videoAudioEntries.length) return;
    const soundOn = videoSoundEnabled();
    const driftLimitSec = ((state.renderEngine && state.renderEngine.videoDriftMs) || 300) / 1000;
    const playbackByVideo = new Map();

    for (const entry of state.videoAudioEntries) {
      const video = entry.videoElement || (entry.videoElement = findVideoElement(entry.key));
      if (!video || video.tagName !== 'VIDEO') continue;
      const { start, end } = state.audioTrackWindow(entry);
      let playback = playbackByVideo.get(video);
      if (!playback) {
        playback = { active: false, volume: 0, driver: null };
        playbackByVideo.set(video, playback);
      }
      if (!soundOn || timeMs < start || timeMs >= end) continue;

      const windowMs = end - start;
      const progress = windowMs > 0
        ? Math.max(0, Math.min(1, (timeMs - start) / windowMs))
        : 0;
      const gain = Math.max(0, Math.min(1, state.layerGainAt(entry.layer, progress)));
      if (!playback.active || gain > playback.volume) playback.volume = gain;
      if (!playback.driver) playback.driver = { entry, start };
      playback.active = true;
    }

    for (const [video, playback] of playbackByVideo) {
      const shouldMute = !playback.active || playback.volume <= 0;
      if (video.muted !== shouldMute) video.muted = shouldMute;
      if (Math.abs(video.volume - playback.volume) > 0.001) {
        video.volume = playback.volume;
      }
      if (!playback.active) {
        if (video.volume !== 0) video.volume = 0;
        continue;
      }
      if (video.readyState < 2 || !Number.isFinite(video.duration)) continue;

      const { entry, start } = playback.driver;
      const targetTime = evaluateMediaTimeSec(
        entry.layer,
        Math.max(0, timeMs - start),
        video.duration,
      );
      if (targetTime !== null
        && (forceSeek || Math.abs(video.currentTime - targetTime) > driftLimitSec)) {
        try {
          video.currentTime = targetTime;
        } catch {}
      }
      if (state.isPlayingState && video.paused) {
        try {
          video.play().catch(() => {});
        } catch {}
      }
    }
  }

  function logVideoAudioState(label = 'diag') {
    if (!state.videoAudioEntries.length) {
      log(`[AUDIO][${label}] tidak ada layer video sumber suara`);
      return;
    }
    const checkbox = document.getElementById('videoAudioMute');
    const optionValue = checkbox ? checkbox.checked : 'n/a';
    log(`[AUDIO][${label}] t=${(state.playheadTimeMs / 1000).toFixed(2)}s, opsi "Putar suara dari layer video"=${optionValue}`);

    for (const entry of state.videoAudioEntries) {
      const video = entry.videoElement || findVideoElement(entry.key);
      const { start, end } = state.audioTrackWindow(entry);
      const gainAtMiddle = state.layerGainAt(entry.layer, 0.5);
      const layerName = entry.layer.label || entry.layer.id;
      if (!video) {
        log(`[AUDIO][${label}] "${layerName}": ELEMEN VIDEO TIDAK KETEMU (key ${entry.key})`);
        continue;
      }
      if (video.tagName !== 'VIDEO') {
        log(`[AUDIO][${label}] "${layerName}": slot "${entry.key}" berisi ${video.tagName} (gambar), bukan video -> tidak ada suara`);
        continue;
      }
      const duration = Number.isFinite(video.duration) ? video.duration.toFixed(1) : '?';
      log(`[AUDIO][${label}] "${layerName}" win ${(start / 1000).toFixed(1)}-${(end / 1000).toFixed(1)}s, gain@0.5=${gainAtMiddle.toFixed(2)}, ready=${video.readyState}, paused=${video.paused}, muted=${video.muted}, vol=${video.volume.toFixed(2)}, t=${video.currentTime.toFixed(2)}, dur=${duration}`);
    }
  }

  defineRuntimeProperty('effectDefinitionCache', () => effectDefinitionCache, (value) => { effectDefinitionCache = value; });
  defineRuntimeProperty('timedOutVideoElements', () => timedOutVideoElements, (value) => { timedOutVideoElements = value; });
  registerRuntimeExports({
    inspectLayerDetails,
    openAddEffectModal,
    refreshLiveInspectorText: refreshLiveInspectorText,
    bindTimelineControls,
    fetchShapeDefinition: fetchShapeDefinition,
    collectEffectIds: collectEffectIds,
    collectShapeIds: collectShapeIds,
    fetchEffectDefinition: fetchEffectDefinition,
    preloadSampleMedia,
    preloadSceneMedia: preloadSceneMedia,
    findVideoElement: findVideoElement,
    listVideoElements: listVideoElements,
    listPendingVideoElements: listPendingVideoElements,
    updateClock,
    cancelVideoWait: cancelVideoWait,
    refreshVideoMuteState: refreshVideoMuteState,
    syncVideoPlayback: syncVideoPlayback,
    logVideoAudioState: logVideoAudioState,
  });
}
