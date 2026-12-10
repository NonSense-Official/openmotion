import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { EFFECT_CATEGORY_IDS, saveExpConfig, compileExpProfile, DEFAULT_EXP_CONFIG, EXP_CONFIG_FIELDS, EXP_CONFIG_PRESETS } from './geometry.js';

export function initRuntimeControls() {
  const state = sharedRuntimeState;
  const escapeHtml = (value) => state.escapeHtml(value);
  const log = (message) => state.appendLogMessage(message);
  const markDirty = () => { state.isDirty = true; };
  const byId = (id) => document.getElementById(id);

  const shortcuts = [
    ['Spasi', 'putar / jeda'],
    ['<- / ->', 'mundur / maju 1 frame (Shift 1 detik, Ctrl 10 detik)'],
    ['Home / End', 'ke awal / akhir'],
    ['+ / -', 'zoom timeline'],
    ['L', 'loop'],
    ['F', 'gulir timeline ke playhead'],
    ['R', 'reset posisi ke 0'],
    ['M', 'bisukan suara layer'],
    ['B', 'pasang / buang penanda (bookmark) di posisi ini'],
    ['N / Shift+N', 'lompat ke penanda berikutnya / sebelumnya'],
  ];
  const shortcutRows = byId('shortcutRows');
  if (shortcutRows) {
    shortcutRows.innerHTML = shortcuts
      .map(([keys, description]) => `<tr><td><kbd>${escapeHtml(keys)}</kbd></td><td>${escapeHtml(description)}</td></tr>`)
      .join('');
  }

  function handlePlaybackKeys(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    const tagName = target && target.tagName;
    const editingField = ['INPUT', 'SELECT', 'TEXTAREA', 'DIALOG', 'BUTTON'].includes(tagName)
      || (target && target.isContentEditable);
    if (editingField || state.exportRunning || !state.activeScene) return;

    const frameStepMs = 1000 / (state.activeScene.fps || 30);
    const stepMs = event.shiftKey ? 1000 : frameStepMs;
    const stopPlayback = () => state.setPlaying(false);

    switch (event.key) {
      case ' ':
      case 'Spacebar':
        event.preventDefault();
        state.setPlaying(!state.isPlayingState);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        stopPlayback();
        state.nudgePlayhead(-stepMs);
        break;
      case 'ArrowRight':
        event.preventDefault();
        stopPlayback();
        state.nudgePlayhead(stepMs);
        break;
      case 'Home':
        event.preventDefault();
        state.nudgePlayhead(-state.playheadTimeMs);
        break;
      case 'End':
        event.preventDefault();
        state.seekTo(state.activeScene.totalTime);
        break;
      case '+':
      case '=':
        event.preventDefault();
        state.setTimelineZoom(state.timelineZoomLevel * 1.5, true);
        break;
      case '-':
      case '_':
        event.preventDefault();
        state.setTimelineZoom(state.timelineZoomLevel / 1.5, true);
        break;
      case 'l':
      case 'L':
        event.preventDefault();
        state.loopButtonEl.click();
        break;
      case 'b':
      case 'B':
        state.toggleBookmarkAtPlayhead();
        break;
      case 'n':
      case 'N':
        state.jumpKeyframeDirection(event.shiftKey ? -1 : 1);
        break;
      case 'f':
      case 'F':
        event.preventDefault();
        state.autoFitZoomEnabled = false;
        state.refreshTimelineLayout(true);
        break;
      case 'r':
      case 'R':
        event.preventDefault();
        stopPlayback();
        state.seekTo(0);
        break;
      case 'm':
      case 'M': {
        const muteCheckbox = byId('videoAudioMute');
        if (muteCheckbox) {
          event.preventDefault();
          muteCheckbox.checked = !muteCheckbox.checked;
          muteCheckbox.dispatchEvent(new Event('change', { bubbles: true }));
        }
        break;
      }
      default:
        break;
    }
  }

  window.addEventListener('keydown', handlePlaybackKeys);
  state.exportStartEl.addEventListener('click', () => state.runExport());
  state.exportCancelEl.addEventListener('click', () => {
    state.exportCancelRequested = true;
  });
  state.exportFpsEl.addEventListener('change', () => {
    const custom = state.exportFpsEl.value === 'custom';
    state.exportFpsCustomRowEl.style.display = custom ? '' : 'none';
    if (custom) state.exportFpsCustomEl.value = String(state.selectedExportFps());
  });
  state.rateEl.addEventListener('input', () => {
    state.setAudioRate(Number(state.rateEl.value), true);
  });
  state.rateEl.addEventListener('change', () => {
    state.setAudioRate(Number(state.rateEl.value), false);
  });
  state.pitchKeepEl.addEventListener('change', () => {
    state.setAudioRate(state.audioRate, false);
  });
  byId('videoAudioMute')?.addEventListener('change', (event) => {
    state.refreshVideoMuteState();
    const suffix = state.isInstantMode ? ' - suara project tetap dari layer video' : '';
    log(`[AUDIO] Suara video layer: ${event.target.checked ? 'Unmuted (suara video aktif)' : 'Muted (di-bisu)'}${suffix}`);
  });
  state.rateAutoEl.addEventListener('click', () => {
    const audio = state.mainAudioEl;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) {
      log('[SYNC] Durasi file audio belum terbaca; tunggu audio siap dulu.');
      return;
    }
    const projectMs = state.firstAudioDurationMs();
    const fileMs = audio.duration * 1000;
    state.setAudioRate(fileMs / projectMs, true);
    state.updateSyncStatus();
    log(`[SYNC] Dicocokkan: file ${(fileMs / 1000).toFixed(2)}s -> project ${(projectMs / 1000).toFixed(2)}s, kecepatan audio ${state.audioRate.toFixed(3)}x`);
  });
  state.offsetEl.addEventListener('input', () => {
    state.audioOffsetMs = Number(state.offsetEl.value);
    const sign = state.audioOffsetMs > 0 ? '+' : '';
    state.offsetLabelEl.textContent = `${sign}${state.audioOffsetMs} ms`;
    state.seekMainAudioToPlayhead();
    state.updatePlayheadCursor(state.playheadTimeMs);
    markDirty();
  });
  byId('restart').addEventListener('click', () => state.seekTo(0));
  state.loopButtonEl.addEventListener('click', () => {
    state.isLoopEnabled = !state.isLoopEnabled;
    state.loopButtonEl.classList.toggle('on', state.isLoopEnabled);
    state.loopButtonEl.title = state.isLoopEnabled ? 'Ulangi otomatis: nyala' : 'Ulangi otomatis: mati';
    state.loopLabelEl.textContent = state.isLoopEnabled ? 'Loop' : 'Loop mati';
  });

  const endScrub = () => { state.isScrubbingSeek = false; };
  state.seekEl.addEventListener('pointerdown', () => { state.isScrubbingSeek = true; });
  state.seekEl.addEventListener('pointerup', endScrub);
  state.seekEl.addEventListener('pointercancel', endScrub);
  window.addEventListener('pointerup', endScrub);
  state.seekEl.addEventListener('input', () => {
    state.seekTo(Number(state.seekEl.value));
  });

  state.scaleEl.addEventListener('input', () => {
    state.renderEngine.mediaScale = Number(state.scaleEl.value);
    state.scaleLabelEl.textContent = `${Number(state.scaleEl.value).toFixed(2)}x`;
    markDirty();
  });
  state.sizeScaleEl.addEventListener('change', () => {
    const engine = state.renderEngine;
    engine.sizeScale = state.sizeScaleEl.value === 'auto'
      ? engine.autoSizeScale
      : Number(state.sizeScaleEl.value);
    const detail = engine.sizeScale === 2
      ? ' -> size XML dikali 2, jadi layer yang size-nya setengah layar akan menutupi seluruh layar (efek tile/mirror jadi tidak kelihatan).'
      : ' -> size XML dipakai apa adanya, jadi kotak layer setengah layar kalau size = setengah comp (efek tile/mirror kelihatan).';
    log(`[SCENE] Ukuran kotak layer: x${engine.sizeScale}${detail} Kalau hasilnya tidak sama dengan MC, tukar pilihannya.`);
    markDirty();
  });

  function clearDebugCanvas() {
    if (!state.debugCanvasEl) return;
    const context = state.debugCanvasEl.getContext('2d');
    if (context) {
      context.clearRect(0, 0, state.debugCanvasEl.width, state.debugCanvasEl.height);
    }
  }

  byId('debugModeToggle')?.addEventListener('change', (event) => {
    if (!state.renderEngine) return;
    state.renderEngine.debugMode = event.target.checked;
    if (!event.target.checked) clearDebugCanvas();
    markDirty();
    log(`[DEBUG] Mode Debug Visual: ${state.renderEngine.debugMode ? 'AKTIF (border hijau/merah)' : 'NONAKTIF'}`);
  });

  function applyFrameRateSelection(keepCustomValue) {
    state.targetFpsValue = state.targetFps();
    if (state.fpsTargetEl.value === 'custom' && !keepCustomValue) {
      state.fpsCustomEl.value = String(state.targetFpsValue);
    }
    state.smoothedFrameMs = 0;
    state.recentFrameTimestamps.length = 0;
    const suffix = state.fpsTargetEl.value === 'custom' ? ' (custom)' : '';
    log(`[PERF] Target FPS: ${state.targetFpsValue}${suffix}`);
  }

  state.fpsTargetEl.addEventListener('change', () => {
    state.fpsCustomRowEl.style.display = state.fpsTargetEl.value === 'custom' ? '' : 'none';
    applyFrameRateSelection(false);
  });
  state.fpsCustomEl.addEventListener('input', () => {
    state.targetFpsValue = state.targetFps();
  });
  state.fpsCustomEl.addEventListener('change', () => applyFrameRateSelection(true));
  state.effectsToggleEl.addEventListener('change', () => {
    state.renderEngine.effectsEnabled = state.effectsToggleEl.checked;
    log(`[PERF] Rantai efek: ${state.effectsToggleEl.checked ? 'ON' : 'OFF'}`);
    markDirty();
  });

  let debugToggle = byId('debugModeToggle');
  const debugToggleMirror = byId('debugModeToggle2');
  if (debugToggleMirror && debugToggle) {
    debugToggleMirror.addEventListener('change', () => {
      debugToggle.checked = debugToggleMirror.checked;
      debugToggle.dispatchEvent(new Event('change'));
    });
    debugToggle.addEventListener('change', () => {
      debugToggleMirror.checked = debugToggle.checked;
    });
  }

  function isDebugInspectorEnabled() {
    return Boolean(debugToggle && debugToggle.checked);
  }

  let debugOverlayEl = byId('debugOverlay');
  const debugContentEl = byId('dbgContent');
  byId('dbgCloseBtn')?.addEventListener('click', () => {
    if (debugToggle) debugToggle.checked = false;
    if (debugOverlayEl) debugOverlayEl.style.display = 'none';
  });

  function effectIsOff(effect) {
    return effect.disabled || effect.hidden === true || effect.hidden === 'true';
  }

  function renderDebugInspector(layer) {
    if (!debugToggle || !debugToggle.checked || !debugOverlayEl || !debugContentEl) {
      if (debugOverlayEl) debugOverlayEl.style.display = 'none';
      return;
    }
    debugOverlayEl.style.display = 'block';
    if (!layer || !state.renderEngine) {
      debugContentEl.innerHTML = '<div>Pilih layer pada timeline untuk inspect efek & transform.</div>';
      return;
    }

    let evaluated;
    let contentSize;
    try {
      const localTimeMs = Math.max(0, state.playheadTimeMs - (layer.timelineOffsetMs || 0));
      const progress = state.renderEngine.layerProgressAtTime(layer, localTimeMs);
      evaluated = state.renderEngine.evaluateLayerTransform(layer, progress ?? 0, localTimeMs / 1000);
      const sceneState = state.renderEngine.measureLayerSize(layer, layer.ownerScene || state.activeScene);
      contentSize = state.renderEngine.scaleSizeToWorkHeight(layer, sceneState);
    } catch (error) {
      debugContentEl.innerHTML = `<div style="color:#ff8a8a;">Gagal baca state layer: ${escapeHtml(String(error.message || error))}</div>`;
      return;
    }

    const transform = evaluated.transform || {};
    const location = transform.location || { x: 0, y: 0 };
    const scale = transform.scale || { x: 1, y: 1 };
    const angle = transform.angle ?? 0;
    const alpha = evaluated.alpha ?? 1;
    const width = contentSize?.[0] ?? '?';
    const height = contentSize?.[1] ?? '?';

    let html = `<div style="border-bottom:1px solid rgba(255,255,255,0.15); padding-bottom:4px;">
        <strong style="color:var(--accent);">${escapeHtml(layer.label || layer.id)}</strong> (${escapeHtml(layer.tag || 'layer')})
        <br><span style="color:#aaa;">Ukuran Content:</span> ${width}x${height} px
        <br><span style="color:#aaa;">Opacity:</span> ${(alpha * 100).toFixed(0)}%
        <br><span style="color:#aaa;">Posisi:</span> (${location.x.toFixed(1)}, ${location.y.toFixed(1)}) | Rotasi: ${angle.toFixed(1)}°
        <br><span style="color:#aaa;">Skala:</span> (${scale.x.toFixed(2)}, ${scale.y.toFixed(2)})
    </div>`;
    html += '<div style="font-weight:bold; margin-top:4px; color:#a793ff;">Rantai Efek & Status:</div>';

    if (!layer.effects || !layer.effects.length) {
      html += '<div style="color:#888;">(Layer ini tidak memiliki efek)</div>';
    } else {
      layer.effects.forEach((effect, index) => {
        const definition = state.effectDefinitionCache.get(effect.id);
        const off = effectIsOff(effect);
        const name = (definition && definition.name) || effect.id;
        html += `<div style="background:rgba(255,255,255,0.06); padding:4px 6px; border-radius:4px; margin-top:2px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <span style="color:${off ? '#ff8a8a' : '#79dc98'};">${off ? 'OFF' : 'ON'}</span>
                    <strong>#${index + 1} ${escapeHtml(name)}</strong>
                </div>
                <button type="button" class="btn sm dbg-fx-btn" data-effect-index="${index}" style="min-height:22px; padding:0 6px; font-size:10px;">${off ? 'Aktifkan' : 'Matikan'}</button>
            </div>`;
      });
    }

    debugContentEl.innerHTML = html;
    debugContentEl.querySelectorAll('.dbg-fx-btn').forEach((button) => {
      button.addEventListener('click', (event) => {
        const index = Number(event.target.dataset.effectIndex);
        if (!layer.effects || !layer.effects[index]) return;
        const nextOff = !effectIsOff(layer.effects[index]);
        layer.effects[index].disabled = nextOff;
        layer.effects[index].hidden = nextOff;
        markDirty();
        renderDebugInspector(layer);
        state.inspectLayerDetails(layer, state.inspectedLayerIndex || 0, layer.timelineOffsetMs || 0);
      });
    });
  }

  debugToggle?.addEventListener('change', () => {
    log(`[DEBUG] Mode Debug Visual & Inspector: ${debugToggle.checked ? 'ON' : 'OFF'}`);
    if (state.renderEngine) state.renderEngine.debugMode = debugToggle.checked;
    if (!debugToggle.checked) clearDebugCanvas();
    markDirty();
    if (state.inspectedLayer) {
      renderDebugInspector(state.inspectedLayer);
      state.inspectLayerDetails(
        state.inspectedLayer,
        state.inspectedLayerIndex,
        state.inspectedLayer.timelineOffsetMs || 0,
      );
    } else if (debugOverlayEl) {
      debugOverlayEl.style.display = debugToggle.checked ? 'block' : 'none';
    }
  });

  state.qualityEl.addEventListener('change', () => {
    state.renderEngine.setResolution(Number(state.qualityEl.value));
    state.resolutionLabelEl.textContent = `${state.renderEngine.workWidth}x${state.renderEngine.workHeight} (canvas ${state.viewCanvasEl.width}x${state.viewCanvasEl.height})`;
    state.fitPreviewStage();
    markDirty();
  });

  const engineHintEl = byId('engineHint');
  let engineRowsEl = byId('engineRows');

  const engineSettings = [
    {
      key: 'directVideoEnabled', label: 'Video lewat tekstur GPU',
      hint: 'Mati = paksa kanvas 2D (fallback)', kind: 'bool', defaultValue: true,
      get: (engine) => engine.directVideoEnabled,
      set: (engine, value) => { engine.directVideoEnabled = value; },
    },
    {
      key: 'force2DSubScene', label: 'Paksa embedScene lewat kanvas 2D',
      kind: 'bool', defaultValue: false,
      get: (engine) => engine.force2DSubScene,
      set: (engine, value) => { engine.force2DSubScene = value; },
    },
    {
      key: 'effectsEnabled', label: 'Jalankan efek shader',
      kind: 'bool', defaultValue: true,
      get: (engine) => engine.effectsEnabled,
      set: (engine, value) => { engine.effectsEnabled = value; },
    },
    {
      key: 'overscanMax', label: 'Batas overscan efek',
      hint: '0-2; makin besar makin boros', kind: 'num',
      min: 0, max: 2, step: 0.05, defaultValue: 0.5,
      get: (engine) => engine.overscanMax,
      set: (engine, value) => { engine.overscanMax = value; },
    },
    {
      key: 'mediaScale', label: 'Skala media global', kind: 'num',
      min: 0.1, max: 4, step: 0.05, defaultValue: 1,
      get: (engine) => engine.mediaScale,
      set: (engine, value) => { engine.mediaScale = value; },
    },
    {
      key: 'videoDriftMs', label: 'Koreksi drift video (ms)', kind: 'num',
      min: 10, max: 2000, step: 10, defaultValue: 300,
      get: (engine) => engine.videoDriftMs,
      set: (engine, value) => { engine.videoDriftMs = value; },
    },
    {
      key: 'targetBudgetMB', label: 'Batas cache FBO (MB)', kind: 'num',
      min: 32, max: 1024, step: 16, defaultValue: 192,
      get: (engine) => Math.round((engine.targetBudget || 0) / 1048576),
      set: (engine, value) => { engine.targetBudget = value * 1048576; },
    },
    {
      key: 'forceWebGL1', label: 'Paksa WebGL1 (GLSL ES 1.00)',
      kind: 'bool', storageKey: 'mc.forceWebGL1', defaultValue: false, reload: true,
    },
    {
      key: 'engineAntialias', label: 'Antialias kanvas',
      kind: 'bool', storageKey: 'mc.engineAntialias', defaultValue: false, reload: true,
    },
    {
      key: 'engineOpaque', label: 'Kanvas opaque (tanpa alpha)',
      kind: 'bool', storageKey: 'mc.engineOpaque', defaultValue: false, reload: true,
    },
    {
      key: 'enginePower', label: 'Power preference GPU', kind: 'select',
      storageKey: 'mc.enginePower',
      options: ['high-performance', 'low-power', 'default'],
      defaultValue: 'high-performance', reload: true,
    },
  ];

  function readStoredSetting(setting) {
    try {
      return localStorage.getItem(setting.storageKey);
    } catch {
      return null;
    }
  }

  function writeStoredSetting(setting, value) {
    try {
      localStorage.setItem(setting.storageKey, value);
    } catch {
      return;
    }
  }

  function currentEngineValue(setting) {
    if (setting.storageKey) {
      const stored = readStoredSetting(setting);
      if (stored === null) return setting.defaultValue;
      return setting.kind === 'bool' ? stored === '1' : stored;
    }
    return state.renderEngine ? setting.get(state.renderEngine) : setting.defaultValue;
  }

  function buildSettingRow(setting, idPrefix, labelHtml, inputMode, onChange) {
    const row = document.createElement('label');
    row.className = setting.kind === 'bool' ? 'check' : 'field';

    let control;
    if (setting.kind === 'select') {
      control = document.createElement('select');
      for (const optionValue of setting.options) {
        const option = document.createElement('option');
        option.value = optionValue;
        option.textContent = optionValue;
        control.appendChild(option);
      }
    } else {
      control = document.createElement('input');
      control.type = setting.kind === 'bool' ? 'checkbox' : 'number';
      if (setting.kind === 'num') {
        control.inputMode = inputMode;
        control.min = String(setting.min);
        control.max = String(setting.max);
        control.step = String(setting.step);
      }
    }
    control.id = `${idPrefix}${setting.key}`;

    const caption = document.createElement('span');
    caption.innerHTML = labelHtml;
    if (setting.kind === 'bool') row.appendChild(control);
    row.appendChild(caption);
    if (setting.kind !== 'bool') row.appendChild(control);
    control.addEventListener('change', () => onChange(setting, control));
    return row;
  }

  function clampNumber(value, setting, fallback) {
    const parsed = Number.isFinite(value) ? value : fallback;
    return Math.max(setting.min, Math.min(setting.max, parsed));
  }

  function renderEngineHint() {
    if (!engineHintEl || !state.renderEngine) return;
    const engine = state.renderEngine;
    const parts = [
      `WebGL${engine.webglVersion}`,
      `efek ${engine.effectsEnabled ? 'ON' : 'OFF'}`,
      `video ${engine.directVideoEnabled ? 'tekstur GPU' : 'kanvas 2D (fallback)'}`,
      `embedScene ${engine.force2DSubScene ? 'kanvas 2D (fallback)' : 'GPU'}`,
      `overscan ${engine.overscanMax}`,
      `media ${engine.mediaScale}x`,
      `drift ${engine.videoDriftMs}ms`,
      `cache FBO ${Math.round((engine.targetBudget || 0) / 1048576)} MB`,
    ];
    if (engine.exp) parts.push(`EKSPERIMEN: ${engine.exp.active.length}`);
    engineHintEl.textContent = parts.join(' - ');
  }

  function applyEngineSetting(setting, control) {
    if (setting.storageKey) {
      const storedValue = setting.kind === 'bool'
        ? (control.checked ? '1' : '0')
        : control.value;
      writeStoredSetting(setting, storedValue);
      const shown = setting.kind === 'bool'
        ? (control.checked ? 'ON' : 'OFF')
        : control.value;
      const suffix = setting.reload ? ' (muat ulang halaman untuk menerapkan)' : '';
      log(`[ENGINE] ${setting.label}: ${shown}${suffix}`);
      return;
    }
    if (!state.renderEngine) return;

    let value = setting.kind === 'bool' ? control.checked : Number(control.value);
    if (setting.kind === 'num') {
      value = clampNumber(value, setting, setting.defaultValue);
      control.value = String(value);
    }
    setting.set(state.renderEngine, value);
    if (setting.key === 'mediaScale' && state.scaleEl) {
      state.scaleEl.value = String(value);
      state.syncRangeFill(state.scaleEl);
    }
    const shown = setting.kind === 'bool' ? (value ? 'ON' : 'OFF') : value;
    log(`[ENGINE] ${setting.label}: ${shown}`);
    renderEngineHint();
    markDirty();
  }

  function buildEngineRows() {
    if (!engineRowsEl) return;
    engineRowsEl.innerHTML = '';
    for (const setting of engineSettings) {
      const reloadNote = setting.reload ? ' <small>(perlu muat ulang)</small>' : '';
      const hint = setting.hint ? `<small>${escapeHtml(setting.hint)}</small>` : '';
      const labelHtml = `<b>${escapeHtml(setting.label)}${reloadNote}</b>${hint}`;
      engineRowsEl.appendChild(
        buildSettingRow(setting, 'eng-', labelHtml, 'numeric', applyEngineSetting),
      );
    }
  }

  function refreshEngineControls() {
    for (const setting of engineSettings) {
      const control = byId(`eng-${setting.key}`);
      if (!control) continue;
      const value = currentEngineValue(setting);
      if (setting.kind === 'bool') control.checked = Boolean(value);
      else control.value = String(value);
    }
    renderEngineHint();
    refreshExperimentControls();
  }

  byId('engineReset')?.addEventListener('click', () => {
    for (const setting of engineSettings) {
      if (setting.storageKey) {
        const value = setting.kind === 'bool'
          ? (setting.defaultValue ? '1' : '0')
          : setting.defaultValue;
        writeStoredSetting(setting, value);
      } else if (state.renderEngine) {
        setting.set(state.renderEngine, setting.defaultValue);
      }
    }
    refreshEngineControls();
    log('[ENGINE] Konfigurasi renderer dikembalikan ke bawaan.');
    markDirty();
  });

  const experimentRowsEl = byId('expRows');
  const experimentCategoriesEl = byId('expCats');
  const experimentHintEl = byId('expHint');
  const experimentEnabledEl = byId('exp-enabled');
  const fidelityLabels = {
    identical: 'identik',
    edges: 'beda di tepi',
    visible: 'tampilan berubah',
  };

  function applyExperimentConfig() {
    saveExpConfig(state.experimentConfig);
    if (state.renderEngine) {
      state.renderEngine.setExperimental(compileExpProfile(state.experimentConfig));
    }
    markDirty();
    renderExperimentHint();
    renderEngineHint();
  }

  function renderExperimentHint() {
    if (!experimentHintEl) return;
    const experiment = state.renderEngine && state.renderEngine.exp;
    experimentHintEl.textContent = experiment
      ? `EKSPERIMEN AKTIF: ${experiment.active.join(' | ')} - efek dilewati: ${state.renderEngine.frameStats ? state.renderEngine.frameStats.skipped : 0}`
      : 'Eksperimen mati (perilaku normal)';
  }

  function applyExperimentField(field, control) {
    if (field.kind === 'bool') {
      state.experimentConfig[field.key] = control.checked;
    } else if (field.kind === 'num') {
      const value = clampNumber(
        Number(control.value),
        field,
        DEFAULT_EXP_CONFIG[field.key],
      );
      control.value = String(value);
      state.experimentConfig[field.key] = value;
    } else {
      state.experimentConfig[field.key] = control.value;
    }
    applyExperimentConfig();
  }

  function buildExperimentRows() {
    if (!experimentRowsEl) return;
    experimentRowsEl.innerHTML = '';
    for (const field of EXP_CONFIG_FIELDS) {
      const fidelity = fidelityLabels[field.fidelity] || field.fidelity;
      const hint = field.hint ? `<small>${escapeHtml(field.hint)}</small>` : '';
      const labelHtml = `<b>${escapeHtml(field.label)} <small>[${escapeHtml(fidelity)}]</small></b>${hint}`;
      experimentRowsEl.appendChild(
        buildSettingRow(field, 'exp-', labelHtml, 'decimal', applyExperimentField),
      );
    }
  }

  function countProgramsByCategory() {
    const counts = {};
    if (state.renderEngine && state.renderEngine.programs) {
      for (const program of state.renderEngine.programs.values()) {
        const category = (program.definition && program.definition.category) || 'other';
        counts[category] = (counts[category] || 0) + 1;
      }
    }
    return counts;
  }

  function buildExperimentCategories() {
    if (!experimentCategoriesEl) return;
    const counts = countProgramsByCategory();
    experimentCategoriesEl.innerHTML = '';
    for (const category of EFFECT_CATEGORY_IDS) {
      const row = document.createElement('label');
      row.className = 'check';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = `exp-cat-${category}`;
      checkbox.checked = state.experimentConfig.categorySet.includes(category);
      checkbox.addEventListener('change', () => {
        const selected = new Set(state.experimentConfig.categorySet);
        if (checkbox.checked) selected.add(category);
        else selected.delete(category);
        state.experimentConfig.categorySet = [...selected];
        applyExperimentConfig();
      });
      const caption = document.createElement('span');
      const note = category === 'matte' || category === 'opacity'
        ? ' <small>(ubah komposisi)</small>'
        : '';
      caption.innerHTML = `<b>${escapeHtml(category)} (${counts[category] || 0})</b>${note}`;
      row.appendChild(checkbox);
      row.appendChild(caption);
      experimentCategoriesEl.appendChild(row);
    }
  }

  function refreshExperimentControls() {
    if (experimentEnabledEl) {
      experimentEnabledEl.checked = Boolean(state.experimentConfig.enabled);
    }
    for (const field of EXP_CONFIG_FIELDS) {
      const control = byId(`exp-${field.key}`);
      if (!control) continue;
      if (field.kind === 'bool') {
        control.checked = Boolean(state.experimentConfig[field.key]);
      } else {
        control.value = String(state.experimentConfig[field.key]);
      }
    }
    buildExperimentCategories();
    renderExperimentHint();
  }

  experimentEnabledEl?.addEventListener('change', () => {
    state.experimentConfig.enabled = experimentEnabledEl.checked;
    applyExperimentConfig();
  });

  const experimentPresets = [
    ['expPresetAman', 'aman'],
    ['expPresetCepat', 'cepat'],
    ['expPresetEkstrem', 'ekstrem'],
    ['expPresetProfil', 'profil'],
  ];
  for (const [buttonId, presetName] of experimentPresets) {
    byId(buttonId)?.addEventListener('click', () => {
      const preset = EXP_CONFIG_PRESETS[presetName];
      state.experimentConfig = {
        ...DEFAULT_EXP_CONFIG,
        ...preset,
        categorySet: [...(preset.categorySet || [])],
        enabled: true,
      };
      refreshExperimentControls();
      applyExperimentConfig();
      log(`[EXP] Preset ${presetName} diterapkan.`);
    });
  }

  byId('expReset')?.addEventListener('click', () => {
    state.experimentConfig = { ...DEFAULT_EXP_CONFIG, categorySet: [] };
    refreshExperimentControls();
    applyExperimentConfig();
    log('[EXP] Eksperimen direset (mati).');
  });
  byId('expProfReset')?.addEventListener('click', () => {
    if (state.renderEngine) state.renderEngine.resetProfile();
    log('[EXP] Profil direset.');
  });
  byId('expProfCopy')?.addEventListener('click', async () => {
    const summary = state.renderEngine ? state.renderEngine.profileSummary() : null;
    if (!summary) {
      log('[EXP] Belum ada profil: aktifkan Profiler lalu putar/ekspor beberapa frame.');
      return;
    }
    const text = JSON.stringify(summary, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      log('[EXP] Profil disalin ke clipboard.');
    } catch {
      log(`[EXP] Clipboard ditolak, profil:\n${text}`);
    }
  });

  buildEngineRows();
  buildExperimentRows();
  refreshExperimentControls();
  state.bindTimelineControls();
  document.addEventListener('input', (event) => {
    if (event.target && event.target.type === 'range') {
      state.syncRangeFill(event.target);
    }
  });
  document.querySelectorAll('input[type=range]').forEach(state.syncRangeFill);

  let settingsDialogEl = byId('settingsDlg');

  function cookieExists(name) {
    return document.cookie.split('; ').some((part) => part.startsWith(`${name}=`));
  }

  function writeCookie(name, value, maxAgeSeconds) {
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax`;
  }

  function setUpSimpleModeHint() {
    const modeButton = byId('modeToggleBtn');
    const hint = byId('simpleHint');
    const hintClose = byId('simpleHintClose');
    if (!modeButton || !hint || document.documentElement.classList.contains('simple')) return;
    const cookieName = 'mc_simple_hint_seen';
    const dismissHint = () => {
      hint.hidden = true;
      writeCookie(cookieName, '1', 3600 * 24 * 365);
    };
    if (!cookieExists(cookieName)) hint.hidden = false;
    hintClose?.addEventListener('click', (event) => {
      event.stopPropagation();
      dismissHint();
    });
    modeButton.addEventListener('click', () => {
      dismissHint();
      state.setSimpleModeInUrl(true);
    });
  }

  byId('openSettings').addEventListener('click', () => {
    refreshEngineControls();
    settingsDialogEl.showModal();
  });
  setUpSimpleModeHint();

  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.querySelectorAll('[data-close]').forEach((button) => {
      button.addEventListener('click', () => dialog.close());
    });
  }

  byId('lightbox').addEventListener('close', () => {
    byId('lightboxBody').innerHTML = '';
  });
  byId('hdrOpen').addEventListener('click', () => state.importXmlEl.click());
  state.stageEl.addEventListener('click', (event) => {
    if (!event.target.closest('#stageBusy, .stage-btn')) {
      state.setPlaying(!state.isPlayingState);
    }
  });
  byId('stageBtnSize').addEventListener('click', (event) => {
    event.stopPropagation();
    document.body.classList.toggle('stage-big');
  });
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => state.fitPreviewStage()).observe(state.stageEl);
  }

  let inspectorToggleValue = 0;

  defineRuntimeProperty('debugOverlayEl', () => debugOverlayEl, (value) => { debugOverlayEl = value; });
  defineRuntimeProperty('settingsDialogEl', () => settingsDialogEl, (value) => { settingsDialogEl = value; });
  defineRuntimeProperty('inspectorToggleValue', () => inspectorToggleValue, (value) => { inspectorToggleValue = value; });
  registerRuntimeExports({
    isDebugInspectorEnabled: isDebugInspectorEnabled,
    renderDebugInspector: renderDebugInspector,
    refreshEngineControls: refreshEngineControls,
  });
  defineRuntimeProperty('engineRowsEl', () => engineRowsEl, (value) => { engineRowsEl = value; });
}
