import { sharedRuntimeState, registerRuntimeExports } from './runtime-shared.js';

export function initRuntimeRetime() {
  const runtime = sharedRuntimeState;

  function currentLayer() {
    if (runtime.selectedLayerId == null) return null;
    return runtime.resolveLayer(runtime.selectedLayerId);
  }

  function layerEndMs(layer) {
    if (layer.endTime != null) return layer.endTime;
    return runtime.activeScene ? runtime.activeScene.totalTime : 0;
  }

  function layerHasAudio(layer) {
    return Boolean(layer && (layer.tag === 'audio' || layer.fillVideo || layer.src));
  }

  function refreshElementBar(layer) {
    const bar = document.getElementById('mc-elembar');
    if (!bar) return;
    const hasLayer = Boolean(layer);
    const enabledByRole = {
      'Trim kiri': hasLayer,
      Split: hasLayer,
      'Trim kanan': hasLayer,
      Mute: layerHasAudio(layer),
      Teks: Boolean(layer && layer.tag === 'text'),
      'Color & Fill': hasLayer,
      'Border & Shadow': hasLayer,
      'Blending & Opacity': hasLayer,
      'Move & Transform': hasLayer,
    };
    for (const button of bar.querySelectorAll('button')) {
      const role = button.dataset.role;
      if (role && role in enabledByRole) button.disabled = !enabledByRole[role];
    }
  }

  function focusPanelSection(sectionId) {
    runtime.refreshPropsPanel();
    const section = document.getElementById(sectionId);
    if (!section) return;
    section.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const panel = document.getElementById('mc-props');
    if (panel) panel.scrollTop = Math.max(0, section.offsetTop - 60);
  }

  function renderAtPlayhead() {
    if (runtime.renderEngine) runtime.renderEngine.renderAt(runtime.playheadTimeMs);
  }

  function trimLayerSide(side, layer) {
    const selectedIds = runtime.selectedLayerIds.size ? runtime.selectedIdList() : [];
    const targets = selectedIds.length
      ? selectedIds.map((id) => runtime.resolveLayer(id)).filter(Boolean)
      : [layer || currentLayer()].filter(Boolean);
    if (!targets.length) {
      runtime.appendLogMessage('[EDIT] trim: pilih layer terlebih dahulu');
      return;
    }

    const snapshot = runtime.sceneSnapshot();
    const playhead = runtime.playheadTimeMs;
    let trimmedCount = 0;

    for (const target of targets) {
      const start = target.startTime || 0;
      const end = layerEndMs(target);
      if (playhead <= start + 50 || playhead >= end - 50) continue;

      const usesSourceRange = target.inTime != null || target.outTime != null || target.src || target.fillVideo;
      if (side === 'l') {
        if (usesSourceRange) target.inTime = (target.inTime || 0) + (playhead - start);
        target.startTime = playhead;
      } else {
        if (usesSourceRange) target.outTime = (target.inTime || 0) + (playhead - start);
        target.endTime = playhead;
      }
      trimmedCount += 1;
    }

    if (!trimmedCount) {
      runtime.appendLogMessage('[EDIT] trim: geser playhead dulu ke dalam layer');
      return;
    }
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    const label = side === 'l' ? 'Trim kiri' : 'Trim kanan';
    runtime.appendLogMessage(`[EDIT] ${label} (${trimmedCount} layer) → ${Math.round(playhead)} ms`);
    runtime.renderTimeline();
    renderAtPlayhead();
  }

  function toggleLayerMute() {
    const layer = currentLayer();
    if (!layer) return;
    const snapshot = runtime.sceneSnapshot();
    const currentGain = layer.gain && layer.gain.value ? Number(layer.gain.value[0]) : 1;
    layer.gain = { value: [currentGain > 0 ? 0 : 1], kfs: [] };
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    runtime.appendLogMessage(`[EDIT] ${currentGain > 0 ? 'Mute' : 'Unmute'} layer "${layer.label || layer.id}"`);
    try {
      renderAtPlayhead();
    } catch {}
  }

  function rememberSourceDuration(layer) {
    if (layer.originalDurationMs && typeof layer.originalDurationMs === 'number') return;
    const duration = Math.max(50, layerEndMs(layer) - (layer.startTime || 0));
    layer.originalDurationMs = duration * (layer.speed || 1);
  }

  function setLayerSpeed(layer, speed, stretchDuration = true) {
    const target = layer || currentLayer();
    if (!target) return;
    const snapshot = runtime.sceneSnapshot();
    const clampedSpeed = Math.max(0.1, Math.min(16, Number(speed) || 1));
    rememberSourceDuration(target);
    target.speed = clampedSpeed;
    target.timeScale = clampedSpeed;

    if (stretchDuration) {
      target.timeStretchMode = 'stretch';
      const stretchedDuration = Math.max(50, Math.round(target.originalDurationMs / clampedSpeed));
      target.endTime = (target.startTime || 0) + stretchedDuration;
      runtime.extendTimelineDuration(target.endTime);
    } else {
      target.timeStretchMode = 'keep';
    }

    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    const modeLabel = target.timeStretchMode === 'stretch' ? 'Ubah Durasi' : 'Pertahankan Durasi';
    runtime.appendLogMessage(`[SPEED] Kecepatan layer "${target.label || target.id}" diatur ke ${clampedSpeed}x (${modeLabel})`);
    runtime.renderTimeline();
    renderAtPlayhead();
  }

  function applyRetimeSpeed(layer, previousDuration, nextDuration) {
    const ratio = previousDuration / nextDuration;
    const scaled = (layer.speed || 1) * ratio;
    layer.speed = Number(Math.max(0.1, Math.min(16, scaled)).toFixed(3));
    layer.timeScale = layer.speed;
  }

  function retimeLayer(action, layer) {
    const target = layer || currentLayer();
    if (!target) {
      runtime.appendLogMessage('[RETIME] Pilih layer terlebih dahulu');
      return;
    }
    const snapshot = runtime.sceneSnapshot();
    const playhead = Math.round(runtime.playheadTimeMs);
    const start = target.startTime || 0;
    const end = layerEndMs(target);
    const previousDuration = Math.max(50, end - start);
    if (!target.originalDurationMs) target.originalDurationMs = previousDuration * (target.speed || 1);

    if (action === 'extend_start' || action === 'reduce_start') {
      const nextStart = action === 'extend_start'
        ? Math.min(playhead, end - 50)
        : Math.min(Math.max(playhead, 0), end - 50);
      target.startTime = nextStart;
      applyRetimeSpeed(target, previousDuration, Math.max(50, end - nextStart));
    } else if (action === 'reduce_end' || action === 'extend_end') {
      const nextEnd = Math.max(playhead, start + 50);
      target.endTime = nextEnd;
      applyRetimeSpeed(target, previousDuration, Math.max(50, nextEnd - start));
      if (action === 'extend_end') runtime.extendTimelineDuration(target.endTime);
    }

    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    runtime.appendLogMessage(
      `[RETIME] ${action} layer "${target.label || target.id}" (${target.speed}x, durasi ${Math.round(target.endTime - target.startTime)} ms)`,
    );
    runtime.renderTimeline();
    renderAtPlayhead();
  }

  function toggleFreezeFrame(layer) {
    const target = layer || currentLayer();
    if (!target) return;
    const snapshot = runtime.sceneSnapshot();

    if (target.freezeTime != null) {
      target.freezeTime = null;
      target.freezeFrame = false;
      runtime.appendLogMessage('[SPEED] Freeze frame dinonaktifkan');
    } else {
      const start = target.startTime || 0;
      const duration = Math.max(1, layerEndMs(target) - start);
      const position = Math.max(0, Math.min(1, (runtime.playheadTimeMs - start) / duration));
      target.freezeTime = position;
      target.freezeFrame = true;
      runtime.appendLogMessage(`[SPEED] Freeze frame aktif di ${(position * 100).toFixed(1)}%`);
    }

    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    renderAtPlayhead();
  }

  function toggleReverse(layer) {
    const target = layer || currentLayer();
    if (!target) return;
    const snapshot = runtime.sceneSnapshot();
    target.reversed = !target.reversed;
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    runtime.appendLogMessage(`[SPEED] Putar balik (Reverse) ${target.reversed ? 'aktif' : 'nonaktif'}`);
    renderAtPlayhead();
  }

  const speedCurves = {
    ease_in: (t) => t * t,
    ease_out: (t) => t * (2 - t),
    ease_in_out: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
    fast_start: (t) => 1 - Math.pow(1 - t, 3),
    slow_motion: (t) => (t < 0.5
      ? 0.5 * Math.pow(2 * t, 0.6)
      : 1 - 0.5 * Math.pow(2 * (1 - t), 0.6)),
    dramatic: (t) => Math.pow(t, 3),
  };

  function setSpeedCurve(layer, curveType) {
    const target = layer || currentLayer();
    if (!target) return;
    const snapshot = runtime.sceneSnapshot();
    target.speedCurve = !curveType || curveType === 'linear'
      ? null
      : { type: curveType, evaluate: speedCurves[curveType] || ((t) => t) };
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    runtime.appendLogMessage(`[SPEED] Kurva kecepatan diatur ke ${curveType || 'linear'}`);
    renderAtPlayhead();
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

  function openTextDialog(layer) {
    const target = layer || currentLayer();
    if (!target || target.tag !== 'text') return;

    const navbarEditor = document.getElementById('mc-navbar-textedit');
    if (typeof window.openTextEditor === 'function' && navbarEditor && navbarEditor.offsetParent !== null) {
      window.openTextEditor(target);
      return;
    }
    if (document.getElementById('mc-txt-back')) return;

    const selectedFont = plainFontName(target);
    const fonts = runtime.getFontList();
    if (!fonts.includes(selectedFont)) fonts.unshift(selectedFont);

    const backdrop = document.createElement('div');
    backdrop.id = 'mc-txt-back';
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:100003;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
    backdrop.innerHTML = `
      <div class="mc-dialog" style="max-width:400px;width:100%">
        <h2>Edit Teks</h2>
        <div class="mc-field" style="margin-bottom:8px">
          <label>Teks</label>
          <textarea id="mc-txt" rows="3" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:8px;font-size:.9rem" spellcheck="false"></textarea>
        </div>
        <div class="mc-field" style="margin-bottom:8px">
          <label>Pilihan Fon</label>
          <div style="display:flex;gap:6px">
            <select id="mc-txtfont" style="flex:1;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px">${fontOptionsHtml(fonts, selectedFont)}</select>
            <input type="file" id="mc-txtfile" accept=".ttf,.otf,.woff,.woff2" style="display:none">
            <button type="button" class="btn sm" id="mc-txtimport" title="Impor file fon (.ttf, .otf, .woff)">+ Impor</button>
          </div>
        </div>
        <div class="mc-row" style="margin-bottom:8px">
          <label class="field" style="flex:1">Ukuran<input type="number" id="mc-txtsize" min="1" max="600" step="1"></label>
          <label class="field" style="flex:1">Align<select id="mc-txtalign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label>
        </div>
        <div class="mc-row" style="margin-bottom:12px">
          <label class="field" style="flex:1">Spasi Huruf<input type="number" id="mc-txtletsp" step="0.05" value="0"></label>
          <label class="field" style="flex:1">Spasi Baris<input type="number" id="mc-txtlinesp" step="0.05" value="1"></label>
        </div>
        <button class="mc-btn primary" type="button" id="mc-txtok">Terapkan</button>
        <button class="mc-btn" type="button" id="mc-txtcancel" style="margin-top:8px;background:var(--card);color:var(--text)">Batal</button>
      </div>`;
    document.body.appendChild(backdrop);

    const field = (selector) => backdrop.querySelector(selector);
    const textInput = field('#mc-txt');
    const fontSelect = field('#mc-txtfont');
    const fontFileInput = field('#mc-txtfile');
    textInput.value = target.textContent || '';
    field('#mc-txtsize').value = target.fontSize || 48;
    field('#mc-txtalign').value = target.align || 'center';
    field('#mc-txtletsp').value = target.letterSpacing !== undefined ? target.letterSpacing : 0;
    field('#mc-txtlinesp').value = target.lineSpacing !== undefined ? target.lineSpacing : 1;

    field('#mc-txtimport').addEventListener('click', () => fontFileInput.click());
    fontFileInput.addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const importedName = await runtime.importFontFile(file);
        if (!importedName) return;
        const availableFonts = runtime.getFontList();
        if (!availableFonts.includes(importedName)) availableFonts.unshift(importedName);
        fontSelect.innerHTML = fontOptionsHtml(availableFonts, importedName);
      } catch (error) {
        alert(`Gagal impor font: ${error.message}`);
      }
    });

    const closeDialog = () => backdrop.remove();
    field('#mc-txtcancel').addEventListener('click', closeDialog);
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) closeDialog();
    });
    field('#mc-txtok').addEventListener('click', () => {
      const editedLayer = currentLayer();
      if (!editedLayer) {
        closeDialog();
        return;
      }
      const snapshot = runtime.sceneSnapshot();
      editedLayer.textContent = textInput.value;
      editedLayer.fontSize = Math.max(1, Number(field('#mc-txtsize').value) || editedLayer.fontSize || 48);
      editedLayer.align = field('#mc-txtalign').value;
      editedLayer.letterSpacing = Number(field('#mc-txtletsp').value) || 0;
      editedLayer.lineSpacing = Math.max(0.1, Number(field('#mc-txtlinesp').value) || 1);

      const chosenFont = fontSelect.value;
      runtime.ensureGoogleFont(chosenFont);
      const isCustomFont = runtime.renderEngine
        && runtime.renderEngine.customFonts
        && runtime.renderEngine.customFonts.has(chosenFont);
      editedLayer.font = isCustomFont ? chosenFont : `googlefonts?name=${encodeURIComponent(chosenFont)}`;

      runtime.pushUndo(snapshot);
      runtime.isDirty = true;
      runtime.appendLogMessage(`[EDIT] Teks layer "${editedLayer.label || editedLayer.id}" diperbarui`);
      try {
        renderAtPlayhead();
      } catch {}
      closeDialog();
    });

    setTimeout(() => textInput.focus(), 60);
  }

  function buildElementBar() {
    if (document.getElementById('mc-elembar')) return;

    const style = document.createElement('style');
    style.textContent = '#mc-elembar{position:fixed;left:50%;transform:translateX(-50%);bottom:6px;z-index:9997;display:none;gap:6px;padding:6px 8px;background:var(--panel);border:1px solid var(--line2);border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,.45);max-width:min(96vw,900px);overflow-x:auto}#mc-elembar.on{display:flex}#mc-elembar button{font-size:.72rem;padding:7px 9px;white-space:nowrap}#mc-elembar button:disabled{opacity:.42;cursor:not-allowed}';
    document.head.appendChild(style);

    const bar = document.createElement('div');
    bar.id = 'mc-elembar';

    const actions = [
      { label: 'Speed', title: 'Speed control menyusul', run: () => {} },
      { label: 'Trim kiri', run: () => trimLayerSide('l') },
      {
        label: 'Split',
        run: () => {
          const layer = currentLayer();
          if (layer) runtime.splitLayersAtPlayhead(layer);
        },
      },
      { label: 'Trim kanan', run: () => trimLayerSide('r') },
      { label: 'Mute', title: 'Layer ini gak punya audio', run: toggleLayerMute },
      { label: 'Teks', run: () => openTextDialog() },
      { label: 'Color & Fill', run: () => focusPanelSection('mc-sec-fill') },
      { label: 'Border & Shadow', run: () => focusPanelSection('mc-sec-bord') },
      { label: 'Blending & Opacity', run: () => focusPanelSection('mc-sec-blend') },
      {
        label: 'Move & Transform',
        run: () => {
          if (typeof window.openMoveTransform === 'function') window.openMoveTransform();
          else focusPanelSection('mc-sec-xf');
        },
      },
      { label: 'Edit Points', title: 'Editor titik vektor menyusul', run: () => {} },
      { label: 'Efek', title: 'Browser efek menyusul', run: () => {} },
      { label: 'Preset', title: 'Preset layer menyusul', run: () => {} },
    ];

    for (const action of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn sm';
      button.textContent = action.label;
      button.dataset.role = action.label;
      button.disabled = true;
      if (action.title) button.title = action.title;
      button.addEventListener('click', () => {
        try {
          action.run();
        } catch (error) {
          runtime.appendLogMessage(`[EDIT] ${error.message}`);
        }
      });
      bar.appendChild(button);
    }

    document.body.appendChild(bar);
    refreshElementBar(currentLayer());
  }

  buildElementBar();

  registerRuntimeExports({
    currentLayer: currentLayer,
    refreshElementBar: refreshElementBar,
    trimLayerSide: trimLayerSide,
    toggleLayerMute: toggleLayerMute,
    setLayerSpeed: setLayerSpeed,
    retimeLayer: retimeLayer,
    toggleFreezeFrame: toggleFreezeFrame,
    toggleReverse: toggleReverse,
    setSpeedCurve: setSpeedCurve,
    openTextDialog: openTextDialog,
  });
}
