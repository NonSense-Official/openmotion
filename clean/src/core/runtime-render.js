import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { lerpScalar } from './easing.js';
import { evaluateLayerGain, parseSceneXml } from './geometry.js';
import { WebGLRenderEngine, detectExportApis, probeExportCapabilities } from '../effects/webgl-engine.js';

export function initRuntimeRender() {
  const runtime = sharedRuntimeState;
  const qualitySteps = [960, 640, 480, 360, 270];
  const sparkCharacters = '▁▂▃▄▅▆▇█';

  let lastCursorMs = 0;
  let renderLoopIdle = false;
  let seekToken = 0;
  let exportHeightLimitNote = '';

  const bitrateLabel = document.getElementById('expBitrateLabel');
  const exportStartInput = document.getElementById('expStartSec');
  const exportEndInput = document.getElementById('expEndSec');
  const exportStartLabel = document.getElementById('expStartSecLabel');
  const exportEndLabel = document.getElementById('expEndSecLabel');

  function baseName(path) {
    return String(path).split('/').pop();
  }

  function uploadedNameForUrl(url, fallback) {
    for (const [name, uploadedUrl] of runtime.uploadedFileUrlMap) {
      if (uploadedUrl === url) return name;
    }
    return fallback || baseName(url);
  }

  function stopProjectAudio() {
    const audio = runtime.audioElement;
    if (audio) {
      try { audio.pause(); } catch {}
      audio.removeAttribute('src');
      try { audio.load(); } catch {}
      runtime.audioElement = null;
    }
    runtime.playheadTimeBadgeEl = false;
  }

  function loadProjectAudio(url, label) {
    if (!url) {
      stopProjectAudio();
      return;
    }
    runtime.activeCursorPos = url;
    runtime.activeWarningList = label || baseName(url);
    stopProjectAudio();

    const loadToken = ++runtime.activeChildNode;
    runtime.pendingKeyframeRec('audio', `Memuat audio: ${runtime.activeWarningList}`);

    const audio = new Audio(url);
    audio.preload = 'auto';

    const finishLoading = () => {
      if (loadToken === runtime.activeChildNode) runtime.activeLayerCount('audio');
    };
    for (const eventName of ['loadeddata', 'canplay', 'error']) {
      audio.addEventListener(eventName, finishLoading, { once: true });
    }
    setTimeout(finishLoading, 30000);

    audio.addEventListener('error', () => {
      if (runtime.audioElement !== audio) return;
      finishLoading();
      runtime.playheadTimeBadgeEl = true;
      const code = audio.error ? ` kode ${audio.error.code}` : '';
      runtime.appendLogMessage(`[AUDIO] Gagal memuat "${runtime.activeWarningList}"${code}; timeline jalan tanpa suara.`);
    });
    audio.addEventListener('canplaythrough', () => {
      if (runtime.audioElement === audio) {
        runtime.appendLogMessage('[AUDIO] Audio siap diputar.');
      }
    });
    audio.addEventListener('ended', () => {
      if (runtime.audioElement === audio && !runtime.isLoopEnabled) setPlaying(false);
    });
    audio.addEventListener('loadedmetadata', () => {
      if (runtime.audioElement !== audio) return;
      runtime.activeDockEl();
      const projectMs = runtime.activeEffectSpec();
      const fileMs = audio.duration * 1000;
      if (!Number.isFinite(fileMs) || fileMs <= 0) return;
      const speedRatio = fileMs / projectMs;
      if (Math.abs(fileMs - projectMs) > 100) {
        runtime.appendLogMessage(`[SYNC] PERINGATAN: file audio ${(fileMs / 1000).toFixed(2)}s != audio project ${(projectMs / 1000).toFixed(2)}s (selisih ${((fileMs - projectMs) / 1000).toFixed(2)}s).`);
        runtime.appendLogMessage(`[SYNC] Beat tidak akan pernah pas kalau begini. Pakai audio asli dari MC, atau tekan tombol "Cocokkan kecepatan audio ke project" (kecepatan ${speedRatio.toFixed(3)}x).`);
      } else {
        runtime.appendLogMessage('[SYNC] Durasi audio cocok dengan project.');
      }
    });

    runtime.audioElement = audio;
    runtime.audioElement.load();
    runtime.pendingCurveSpec(runtime.audioPlaybackRate, true);
    runtime.activeDialogEl();
    runtime.activeDockEl();
    runtime.appendLogMessage(`[AUDIO] Sumber: ${new URL(url, location.href).href}`);
  }

  function createRenderEngine() {
    runtime.renderEngine = new WebGLRenderEngine(runtime.stageCanvasEl, runtime.appendLogMessage);
    runtime.renderEngine.effectsEnabled = runtime.effectsEnabledToggle.checked;
    runtime.renderEngine.debugCanvas = runtime.debugCanvasEl;
    runtime.stageFitSize = runtime.fitStageViewport();
    runtime.effectIndexPromise = fetch('./effect-index.json').then((response) => response.json());
  }

  async function bootPlayer() {
    if (location.protocol === 'file:') {
      runtime.appendLogMessage('Halaman ini harus dibuka lewat web server (bukan file://) karena fetch() diblokir. Jalankan "npm start" lalu buka http://localhost:3000/runtime/preset.html');
      runtime.audioDecodeContext.textContent = 'Buka lewat http://, bukan file://';
      return;
    }

    runtime.pendingKeyframeRec('boot', 'Menyiapkan player…');
    try {
      const params = new URLSearchParams(location.search);
      const requested = params.get('motioncraft') || params.get('url') || params.get('drive')
        || params.get('project') || params.get('xml') || params.get('preset');

      if (!requested && /\/proyek\//.test(location.pathname)) {
        createRenderEngine();
        tick();
        runtime.appendLogMessage(`[BOOT] Membuka proyek dari URL: ${location.pathname}`);
        return;
      }
      if (runtime.isSimpleMode && !requested) {
        createRenderEngine();
        tick();
        runtime.setLandingVisible(true);
        return;
      }
      if (requested) {
        runtime.appendLogMessage(`[BOOT] Deteksi query parameter (${requested}), membatalkan muat default preset bawaan...`);
        createRenderEngine();
        runtime.resetSceneWorkspace();
        tick();
        const isDirectTarget = /^https?:\/\//i.test(requested)
          || (requested.length >= 25 && !requested.includes('.'));
        await window.MC.loadPreset(isDirectTarget ? requested : `/proyek/${requested}`);
      } else {
        await loadDefaultPreset();
      }
    } finally {
      runtime.activeLayerCount('boot');
    }
  }

  async function loadDefaultPreset() {
    createRenderEngine();
    runtime.loadedSceneXmlText = await (await fetch(runtime.activePresetUrl)).text();
    runtime.loadedSceneFilename = baseName(runtime.activePresetUrl);
    runtime.activeScene = parseSceneXml(runtime.loadedSceneXmlText, runtime.loadedSceneFilename);
    await runtime.preloadSampleMedia();
    runtime.appendLogMessage(`[MEDIA] ${runtime.sampleImageNames.length} gambar contoh di preset/: ${runtime.sampleImageNames.join(', ')}`);
    runtime.populateLayerSelector();
    await runtime.initSceneMediaElements();
    if (!runtime.missingMediaList.length && !runtime.isInstantMode) {
      loadProjectAudio(runtime.defaultPresetUrl, baseName(runtime.defaultPresetUrl));
    }
    runtime.appendLogMessage(`[SCENE] Siap. Tekan Putar. (${runtime.renderEngine.failedEffects.size} efek dilewati)`);
    try { runtime.pendingParamEntry(); } catch {}

    const capabilities = detectExportApis();
    runtime.appendLogMessage(`[EXPORT] WebCodecs: ${capabilities.webcodecs ? 'ada' : 'TIDAK ada'}${capabilities.webcodecs ? '' : ' -> ekspor pakai MediaRecorder real-time'}`);
    runtime.appendLogMessage(`[EXPORT] Audio track (AAC): ${capabilities.audioEncoder ? 'siap' : 'render audio lewat Mediabunny AAC'}`);
    runtime.audioTrackListEl.textContent = capabilities.webcodecs
      ? 'siap - ekspor MP4 H.264 + AAC'
      : 'siap - browser ini tidak punya WebCodecs, fallback hanya WebM real-time';
    runtime.resetSceneWorkspace();
    tick();
  }

  function updatePlayheadCursor(timeMs) {
    lastCursorMs = timeMs;
    renderLoopIdle = false;
  }

  function setPlaying(shouldPlay) {
    if (shouldPlay && runtime.activeEffectFilter) {
      runtime.sceneResolutionEl = true;
      runtime.appendLogMessage('[LOAD] Tombol Putar masih terkunci sampai proses loading selesai.');
      return;
    }
    if (shouldPlay && (!runtime.activeScene || !runtime.renderEngine)) {
      runtime.appendLogMessage('[LOAD] Player belum siap: scene/renderer belum selesai dibuat.');
      return;
    }
    if (shouldPlay) {
      const blockers = runtime.activeRetryCount();
      if (blockers.length) {
        runtime.sceneResolutionEl = true;
        if (!runtime.sceneLayerCountEl.has('video')) runtime.updateClock(blockers);
        return;
      }
    }

    runtime.isPlayingState = shouldPlay;
    if (shouldPlay) {
      setTimeout(() => {
        if (!runtime.isPlayingState) return;
        try {
          runtime.activeLabelEl('play');
        } catch (error) {
          runtime.appendLogMessage(`[AUDIO][diag] error: ${error && error.message}`);
        }
      }, 900);
    }
    runtime.playButtonEl.classList.toggle('is-playing', shouldPlay);
    runtime.isDirty = true;
    runtime.playButtonLabelEl.innerHTML = shouldPlay
      ? `${runtime.iconMarkupMap.pause}Jeda`
      : `${runtime.iconMarkupMap.play}Putar`;
    if (runtime.renderEngine) {
      if (shouldPlay) runtime.renderEngine.playMedia(runtime.audioPlaybackRate);
      else runtime.renderEngine.pauseMedia();
    }

    if (runtime.activeScene) {
      if (shouldPlay) {
        if (runtime.playheadTimeMs >= runtime.activeScene.totalTime - 5) runtime.playheadTimeMs = 0;
        updatePlayheadCursor(runtime.playheadTimeMs);
        runtime.showRuntimeToast({ force: true });
      } else {
        for (const item of runtime.missingMediaList) {
          try { item.el.pause(); } catch {}
        }
        if (runtime.audioElement && !runtime.playheadTimeBadgeEl) runtime.audioElement.pause();
      }
    }
    if (typeof window.mcOnPlayStateChanged === 'function') {
      window.mcOnPlayStateChanged(runtime.isPlayingState);
    }
  }

  async function seekTo(timeMs) {
    if (!runtime.activeScene || runtime.activeEffectFilter) return;
    runtime.playheadTimeMs = Math.max(0, Math.min(runtime.activeScene.totalTime, timeMs));
    updatePlayheadCursor(runtime.playheadTimeMs);
    runtime.showRuntimeToast({ force: true });
    runtime.isDirty = true;
    runtime.activeButtonEl();
    if (runtime.isPlayingState || !runtime.renderEngine) return;

    if (typeof window.mcOnTimeUpdate === 'function') {
      window.mcOnTimeUpdate(runtime.playheadTimeMs, runtime.activeScene.totalTime, runtime.activeScene.fps || 30);
    }
    const token = ++seekToken;
    const prepared = await runtime.renderEngine.prepareMedia(runtime.playheadTimeMs);
    if (token === seekToken && !runtime.isPlayingState && prepared) {
      runtime.renderEngine.renderAt(runtime.playheadTimeMs);
    }
  }

  function tick(timestamp) {
    const deltaMs = runtime.lastFrameTimestamp
      ? Math.min(100, timestamp - runtime.lastFrameTimestamp)
      : 0;
    runtime.lastFrameTimestamp = timestamp;

    if (runtime.isPlayingState && runtime.activeScene) {
      renderLoopIdle = false;
      runtime.renderErrorCount = 0;
      runtime.playheadTimeMs += deltaMs * (runtime.audioPlaybackRate || 1);
      if (runtime.playheadTimeMs >= runtime.activeScene.totalTime) {
        runtime.playheadTimeMs = runtime.isLoopEnabled
          ? runtime.playheadTimeMs % runtime.activeScene.totalTime
          : runtime.activeScene.totalTime;
        updatePlayheadCursor(runtime.playheadTimeMs);
        if (runtime.isLoopEnabled) runtime.showRuntimeToast({ force: true });
        else setPlaying(false);
      }
      if (runtime.isPlayingState) runtime.showRuntimeToast();
    }

    if (!runtime.activeOffsetVec) {
      const rounded = String(Math.round(runtime.playheadTimeMs));
      if (runtime.videoExportActive.value !== rounded) {
        runtime.videoExportActive.value = rounded;
        runtime.syncRangeInputFill(runtime.videoExportActive);
      }
    }

    const frameBudgetMs = 1000 / runtime.stageFitSize;
    const videoFramePending = Boolean(runtime.renderEngine && runtime.renderEngine.videoFramePending);
    const shouldRender = runtime.renderEngine && !runtime.timelineTracksEl && !runtime.activeEffectFilter
      && (runtime.isPlayingState || runtime.isDirty || videoFramePending)
      && timestamp - runtime.pendingLayerItem >= frameBudgetMs - 1;

    if (shouldRender) {
      runtime.pendingLayerItem = timestamp;
      runtime.isDirty = false;
      if (typeof runtime.renderEngine.consumeVideoFrame === 'function') {
        runtime.renderEngine.consumeVideoFrame();
      }
      const renderStartedAt = performance.now();
      try {
        runtime.renderEngine.renderAt(runtime.playheadTimeMs);
        const stats = runtime.renderEngine.stats;
        let statsText = `${stats.layers} layer - ${stats.passes} pass`;
        if (stats.videoPasses) statsText += ` - ${stats.videoPasses} video (${stats.videoUploads} upload)`;
        if (stats.videoAudioOnly) statsText += ` - ${stats.videoAudioOnly} audio-only`;
        if (runtime.activeBlendSpec.textContent !== statsText) {
          runtime.activeBlendSpec.textContent = statsText;
        }
        if (runtime.activeBlendSpec.style.color !== 'rgb(143, 216, 160)') {
          runtime.activeBlendSpec.style.color = '#8fd8a0';
        }
      } catch (error) {
        if (error.message !== runtime.pendingFrameData) {
          runtime.pendingFrameData = error.message;
          runtime.appendLogMessage(`[ERROR] Render: ${error.message}`);
          runtime.pendingScrollOffset(`Render gagal: ${error.message}`);
        }
        runtime.activeBlendSpec.textContent = error.message.slice(0, 60);
        runtime.activeBlendSpec.style.color = '#ff8888';
        setPlaying(false);
      }

      const renderMs = performance.now() - renderStartedAt;
      runtime.activeCurveSpec = runtime.activeCurveSpec
        ? runtime.activeCurveSpec * 0.8 + renderMs * 0.2
        : renderMs;
      runtime.pendingPathCmds.push(timestamp);
      while (runtime.pendingPathCmds.length && timestamp - runtime.pendingPathCmds[0] > 1000) {
        runtime.pendingPathCmds.shift();
      }
      runtime.activeCodecInfo = `fps ${runtime.pendingPathCmds.length} (target ${runtime.stageFitSize}) | frame ${runtime.activeCurveSpec.toFixed(0)}ms | budget ${frameBudgetMs.toFixed(0)}ms`;
      maybeLowerQuality(timestamp, frameBudgetMs);
    }

    if (timestamp - runtime.activeBoundsBox >= 250) {
      runtime.activeBoundsBox = timestamp;
      const totalMs = runtime.activeScene ? runtime.activeScene.totalTime : 0;
      runtime.activeComputeFn.textContent = `${(runtime.playheadTimeMs / 1000).toFixed(2)}s / ${(totalMs / 1000).toFixed(2)}s`;
      runtime.activeScrollOffset.textContent = runtime.activeTrackItem();
      runtime.activeCancelFn.textContent = runtime.isPlayingState
        ? `${runtime.activeCodecInfo} | drift ${runtime.renderErrorCount.toFixed(0)}ms`
        : runtime.activeCodecInfo;
      runtime.activeUpdateFn();
    }

    if ((runtime.isPlayingState || runtime.isDirty) && typeof window.mcOnTimeUpdate === 'function') {
      window.mcOnTimeUpdate(
        runtime.playheadTimeMs,
        runtime.activeScene ? runtime.activeScene.totalTime : 0,
        runtime.activeScene ? runtime.activeScene.fps || 30 : 30,
      );
    }
    if (runtime.isPlayingState || runtime.isDirty) runtime.activeButtonEl();
    requestAnimationFrame(tick);
  }

  function maybeLowerQuality(now, frameBudgetMs) {
    if (!runtime.pendingBoundsBox.checked || !runtime.renderEngine) return;
    if (now - runtime.activeDeltaMs < 2000) return;
    if (runtime.activeCurveSpec <= frameBudgetMs * 1.25) return;
    const stepIndex = qualitySteps.indexOf(runtime.renderEngine.workHeight);
    if (stepIndex < 0 || stepIndex >= qualitySteps.length - 1) return;

    const nextHeight = qualitySteps[stepIndex + 1];
    const smoothedFrameMs = runtime.activeCurveSpec;
    runtime.activeDeltaMs = now;
    runtime.activeCurveSpec = 0;
    runtime.renderEngine.setResolution(nextHeight);
    runtime.activeScaleVal.value = String(nextHeight);
    runtime.pendingExportCfg.textContent = `${runtime.renderEngine.workWidth}x${runtime.renderEngine.workHeight} (canvas ${runtime.stageCanvasEl.width}x${runtime.stageCanvasEl.height})`;
    runtime.getPos();
    runtime.appendLogMessage(`[PERF] Ngelag (frame ${smoothedFrameMs.toFixed(0)}ms > budget ${frameBudgetMs.toFixed(0)}ms), kualitas diturunkan ke ${nextHeight}p.`);
  }

  function selectedExportFps() {
    if (runtime.exportProgressEl.value !== 'custom') {
      return Number(runtime.exportProgressEl.value) || 30;
    }
    const custom = Number(runtime.pendingColorRgba.value);
    if (!Number.isFinite(custom) || custom <= 0) return 30;
    return Math.min(120, Math.max(1, custom));
  }

  function selectedExportCodec() {
    const value = runtime.activeFilterFn ? runtime.activeFilterFn.value : 'h264';
    return value === 'h265' ? 'h265' : 'h264';
  }

  function clampExportHeight(requestedHeight) {
    let height = Math.max(1, Math.round(Number(requestedHeight) || 0));
    const scene = runtime.activeScene;
    const aspect = scene && scene.height ? scene.width / scene.height : 1;
    const widthScale = Math.max(1, aspect);
    const limits = [];
    const gl = runtime.renderEngine.gl;
    if (gl && typeof gl.getParameter === 'function') {
      for (const name of ['MAX_TEXTURE_SIZE', 'MAX_RENDERBUFFER_SIZE']) {
        const value = gl[name] !== undefined ? gl.getParameter(gl[name]) : 0;
        if (Number.isFinite(value) && value > 0) limits.push(value);
      }
    }

    exportHeightLimitNote = '';
    if (limits.length) {
      const limit = Math.min(...limits);
      if (Math.round(height * widthScale) > limit) {
        height = Math.max(180, Math.floor(limit / widthScale));
        exportHeightLimitNote = `GPU hanya mendukung sisi terpanjang ${limit}px`;
      }
    }
    if (height % 2) height -= 1;
    return Math.max(180, height);
  }

  function formatDurationMs(ms) {
    if (!Number.isFinite(ms) || ms < 0) return '-';
    const totalSeconds = Math.round(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes ? `${minutes}m ${String(seconds).padStart(2, '0')}s` : `${seconds}s`;
  }

  function sparkline(values) {
    if (!values.length) return '';
    const highest = Math.max(...values);
    const lowest = Math.min(...values);
    const span = Math.max(1, highest - lowest);
    return values
      .map((value) => sparkCharacters[Math.min(7, Math.round(((value - lowest) / span) * 7))])
      .join('');
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 MB';
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  function setExportStatus(text) {
    runtime.audioTrackListEl.textContent = text;
  }

  function finishExportEarly(status, message) {
    runtime.activeAudioTracks = status;
    if (message !== undefined) runtime.playheadLineEl = message;
    runtime.timelineTracksEl = false;
    runtime.activeLayerCount('export');
    runtime.activeStateMap.disabled = false;
  }

  async function runExport() {
    if (runtime.timelineTracksEl || runtime.activeEffectFilter || !runtime.renderEngine || !runtime.activeScene) return;

    runtime.timelineTracksEl = true;
    runtime.timelineContentWidth = false;
    runtime.activeAudioTracks = 'running';
    runtime.playheadLineEl = '';
    runtime.activeStateMap.disabled = true;
    runtime.isDirty = false;
    if (runtime.isPlayingState) setPlaying(false);
    if (runtime.audioElement && !runtime.audioElement.paused) runtime.audioElement.pause();
    runtime.activeViewportBox.textContent = '';
    if (runtime.timelinePixelsPerSec) {
      URL.revokeObjectURL(runtime.timelinePixelsPerSec);
      runtime.timelinePixelsPerSec = null;
    }
    runtime.pendingKeyframeRec('export', 'Mengekspor video…');

    const previousWorkHeight = runtime.renderEngine.workHeight;
    const fps = selectedExportFps();
    const resolutionChoice = runtime.exportDialogEl.value;
    const aspect = runtime.activeScene.height
      ? runtime.activeScene.width / runtime.activeScene.height
      : 1;
    let requestedHeight;
    if (resolutionChoice === 'same') requestedHeight = previousWorkHeight;
    else if (aspect < 1) requestedHeight = Number(resolutionChoice) / aspect;
    else requestedHeight = Number(resolutionChoice);
    const exportHeight = clampExportHeight(requestedHeight);
    if (exportHeight !== requestedHeight) {
      runtime.appendLogMessage(`[EXPORT] Resolusi diturunkan ke tinggi ${exportHeight}px: ${exportHeightLimitNote}`);
    }
    const bitrateFactor = Number(runtime.exportCancelBtn.value) || 0.08;
    const exportWidth = Math.round(exportHeight * aspect);
    const collectedTracks = runtime.activeFormatFn();
    runtime.appendLogMessage(`[EXPORT][AUDIO] ${collectedTracks ? collectedTracks.length : 0} track suara dikumpulkan`);
    if (runtime.renderEngine.exp) {
      runtime.appendLogMessage(`[EXPORT][EXP] EKSPERIMEN AKTIF: ${runtime.renderEngine.exp.active.join(' | ')}`);
    }
    try {
      runtime.activeLabelEl('export');
    } catch (error) {
      runtime.appendLogMessage(`[AUDIO][diag] error: ${error && error.message}`);
    }

    const wantsAudio = Boolean(collectedTracks || runtime.audioElement || runtime.activeCursorPos);
    setExportStatus('memeriksa dukungan encoder perangkat…');
    const codec = selectedExportCodec();
    const probe = await probeExportCapabilities({
      width: exportWidth,
      height: exportHeight,
      bitrate: 6000000,
      fps,
      needAudio: wantsAudio,
      codec,
    });
    runtime.appendLogMessage(`[EXPORT] Probe: mode=${probe.mode}, video.ok=${probe.video.ok}${probe.video.reason ? ` (${probe.video.reason})` : ''}, audio.diminta=${wantsAudio}, audio.ok=${probe.audio.ok}${probe.audio.reason ? ` (${probe.audio.reason})` : ''}`);

    const ffmpegAllowed = globalThis.MC_DISABLE_FFMPEG_FALLBACK !== true;
    let useFfmpeg = false;
    let includeAudio = wantsAudio && probe.audio.ok;

    if (codec === 'h265') {
      runtime.appendLogMessage('[EXPORT] Codec H.265 dipilih: memakai FFmpeg WASM (fallback).');
      useFfmpeg = true;
    }
    if (probe.mode === 'none') {
      if (ffmpegAllowed) {
        runtime.appendLogMessage(`[EXPORT] Tidak ada jalur ekspor primer (${probe.reason || 'tidak didukung'}); memakai FFmpeg WASM.`);
        useFfmpeg = true;
      } else {
        const reason = probe.reason || 'perangkat ini tidak punya jalur ekspor yang didukung';
        runtime.appendLogMessage(`[EXPORT] Tidak bisa mengekspor: ${reason}`);
        setExportStatus(`GAGAL: ${reason}`);
        runtime.pendingScrollOffset(`Ekspor tidak didukung di perangkat ini: ${reason}`);
        finishExportEarly('failed', reason);
        return;
      }
    } else if (probe.mode !== 'webcodecs' && wantsAudio && ffmpegAllowed) {
      runtime.appendLogMessage('[EXPORT] WebCodecs tidak tersedia untuk audio; memakai FFmpeg WASM.');
      useFfmpeg = true;
    }

    if (wantsAudio && !probe.audio.ok) {
      if (ffmpegAllowed) {
        runtime.appendLogMessage(`[EXPORT] WebCodecs audio failed: ${probe.audio.reason || 'encoder audio tidak siap'}`);
        runtime.appendLogMessage('[EXPORT] Falling back to FFmpeg WASM');
        if (probe.mode !== 'webcodecs') useFfmpeg = true;
        includeAudio = wantsAudio;
      } else {
        const reason = probe.audio.reason || 'encoder audio tidak siap';
        runtime.appendLogMessage(`[EXPORT] Audio diminta tapi tidak didukung: ${reason}`);
        const choice = await runtime.pendingLoopState({
          intro: 'Encoder audio (AAC) tidak didukung di perangkat ini. Video bisa tetap diekspor tanpa suara.',
          lines: [reason],
          canPartial: false,
        });
        if (choice !== 'noaudio') {
          setExportStatus(`dibatalkan: audio tidak didukung (${reason})`);
          runtime.appendLogMessage('[EXPORT] Dibatalkan user: audio tidak didukung.');
          finishExportEarly('cancelled', 'dibatalkan user: audio tidak didukung');
          return;
        }
        includeAudio = false;
        setExportStatus('audio tidak didukung - ekspor tanpa audio');
      }
    }

    let tracksForExport = collectedTracks;
    if (includeAudio) {
      setExportStatus('memeriksa file audio…');
      const sources = collectedTracks
        ? collectedTracks.map((track) => ({ url: track.url, label: track.label || 'layer audio' }))
        : [{ url: runtime.activeCursorPos, label: 'Audio project' }];
      let report = { ok: [], failed: [] };
      try {
        report = await runtime.activeOutputList(sources, {
          sampleRate: 48000,
          onProgress: (progress) => {
            if (progress.message) setExportStatus(progress.message);
          },
          isCancelled: () => runtime.timelineContentWidth,
        });
      } catch (error) {
        runtime.appendLogMessage(`[EXPORT][AUDIO] Preflight error (dilewati): ${error && error.message}`);
      }
      if (runtime.timelineContentWidth) {
        setExportStatus('dibatalkan saat memeriksa audio');
        runtime.pendingAudioBuf();
        finishExportEarly('cancelled');
        return;
      }
      if (report.failed.length) {
        const allFailed = report.ok.length === 0;
        runtime.appendLogMessage(`[EXPORT][AUDIO] Preflight: ${report.failed.length} sumber gagal, ${report.ok.length} ok`);
        for (const failed of report.failed) {
          runtime.appendLogMessage(`[EXPORT][AUDIO] Gagal: ${failed.label}: ${failed.reason}`);
        }
        const choice = await runtime.pendingLoopState({
          intro: allFailed
            ? 'Semua sumber audio gagal di-decode di perangkat ini, jadi video akan tanpa suara kalau dilanjutkan. Belum ada frame yang dirender.'
            : `${report.failed.length} dari ${report.failed.length + report.ok.length} sumber audio gagal di-decode. Belum ada frame yang dirender.`,
          lines: report.failed.map((failed) => `• ${failed.label}: ${failed.reason}`),
          canPartial: !allFailed,
        });
        if (choice === 'cancel') {
          setExportStatus('dibatalkan: audio gagal di-decode');
          runtime.appendLogMessage('[EXPORT] Dibatalkan user: audio gagal di-decode.');
          runtime.pendingAudioBuf();
          finishExportEarly('cancelled', 'dibatalkan user: audio gagal di-decode');
          return;
        }
        if (choice === 'noaudio' || allFailed) {
          includeAudio = false;
          runtime.pendingAudioBuf();
          setExportStatus('ekspor tanpa audio');
          runtime.appendLogMessage('[EXPORT][AUDIO] User memilih ekspor tanpa audio.');
        } else {
          const okUrls = new Set(report.ok.map((item) => item.url));
          tracksForExport = collectedTracks && collectedTracks.filter((track) => okUrls.has(track.url));
          runtime.appendLogMessage(`[EXPORT][AUDIO] Lanjut dengan ${report.ok.length} sumber; ${report.failed.length} dilewati.`);
        }
      }
    }

    const modeLabel = useFfmpeg
      ? 'FFmpeg WASM (fallback)'
      : probe.mode === 'webcodecs' ? 'WebCodecs' : 'MediaRecorder (real-time)';
    runtime.appendLogMessage(`[EXPORT] Mulai: ${exportWidth}x${exportHeight} @ ${fps}fps, codec ${codec.toUpperCase()}, mode ${modeLabel}`);
    if (includeAudio && runtime.audioPlaybackRate !== 1) {
      runtime.appendLogMessage(runtime.preservePitchCheckbox.checked
        ? `[EXPORT] Kecepatan audio ${runtime.audioPlaybackRate.toFixed(3)}x: pitch di preview dipertahankan, tapi di file hasil ekspor ikut turun (belum ada time-stretch).`
        : `[EXPORT] Kecepatan audio ${runtime.audioPlaybackRate.toFixed(3)}x dipakai di track audio hasil ekspor.`);
    }
    runtime.renderEngine.setResolution(exportHeight);
    runtime.getPos();

    const actualWidth = runtime.renderEngine.workWidth;
    const actualHeight = runtime.renderEngine.workHeight;
    const bitrate = Math.min(80000000, Math.round(actualWidth * actualHeight * fps * bitrateFactor));
    const durationSec = (runtime.activeScene.totalTime || 0) / 1000;
    const startSec = Math.max(0, Number(document.getElementById('expStartSec')?.value) || 0);
    const endInputSec = Number(document.getElementById('expEndSec')?.value);
    const endSec = endInputSec >= durationSec - 0.05 ? durationSec : endInputSec;
    const startMs = Math.min(runtime.activeScene.totalTime, startSec * 1000);
    const endMs = endSec <= 0
      ? runtime.activeScene.totalTime
      : Math.min(runtime.activeScene.totalTime, Math.max(startMs + 100, endSec * 1000));
    const rangeMs = Math.max(100, endMs - startMs);
    const totalFrames = Math.max(1, Math.round(rangeMs / (1000 / fps)) + 1);
    const frameTimes = [];
    runtime.sharedRuntimeState.value = 0;
    runtime.sharedRuntimeState.max = totalFrames;

    const startedAt = performance.now();
    const realtimeCapture = probe.mode !== 'webcodecs' && !useFfmpeg;
    runtime.renderEngine.setMediaMode(realtimeCapture ? 'preview' : 'export');
    const previousDirectVideo = runtime.renderEngine.directVideoEnabled;
    if (realtimeCapture) runtime.renderEngine.playMedia(1);
    else runtime.renderEngine.pauseMedia();

    const phaseLabels = {
      prepare: 'Menyiapkan proyek',
      assets: 'Memuat aset',
      media: 'Memuat media',
      mulai: 'Mulai encoding',
      render: 'Merender frame',
      encode: 'Encoding video',
      audio: 'Memproses audio',
      mux: 'Menggabungkan (mux)',
      finalize: 'Menyelesaikan file',
      fallback: 'Fallback FFmpeg',
      selesai: 'Selesai',
      batal: 'Dibatalkan',
      gagal: 'Gagal',
    };

    function handleExportProgress(progress) {
      const phaseLabel = phaseLabels[progress.phase] || progress.phase;
      try {
        const pct = progress.total && progress.frame
          ? Math.min(100, Math.round((progress.frame / progress.total) * 100))
          : progress.phase === 'selesai' ? 100 : 0;
        const etaMs = progress.avgMs && progress.total && progress.frame
          ? Math.max(0, progress.avgMs * (progress.total - progress.frame))
          : 0;
        window.dispatchEvent(new CustomEvent('mc-export-progress', {
          detail: {
            phase: progress.phase,
            frame: progress.frame || 0,
            total: progress.total || 0,
            pct,
            etaMs,
            avgMs: progress.avgMs || 0,
            status: phaseLabel,
            message: progress.message || '',
          },
        }));
      } catch {}

      if (progress.phase !== 'render') {
        runtime.activeFooterEl('export', 'Mengekspor video…', phaseLabel);
      }
      if (['prepare', 'mux', 'finalize', 'encode'].includes(progress.phase)) {
        if (progress.message) {
          runtime.appendLogMessage(`[EXPORT] ${phaseLabel}: ${progress.message}`);
        }
        setExportStatus(`${phaseLabel}${progress.message ? ` - ${progress.message}` : ''}`);
        return;
      }
      if (progress.phase === 'fallback') {
        const detail = progress.message || (progress.stage ? `(${progress.stage})` : '');
        runtime.activeFooterEl('export', 'Mengekspor video…', `${phaseLabel}${detail ? ` - ${detail}` : ''}`);
        if (!['ffmpeg-core', 'ffmpeg-wasm', 'encode-progress'].includes(progress.stage)) {
          runtime.appendLogMessage(`[EXPORT] ${detail || phaseLabel}`);
        }
        setExportStatus(`${phaseLabel}${detail ? ` - ${detail}` : ''}`);
        return;
      }
      if (progress.phase === 'mulai') {
        runtime.activeFooterEl('export', 'Mengekspor video…', `codec ${progress.codec.toUpperCase()} | ${progress.total} frame`);
        setExportStatus(`codec ${progress.codec.toUpperCase()} | ${progress.width}x${progress.height} | ${(progress.bitrate / 1000000).toFixed(1)} Mbps | ${progress.total} frame`);
        return;
      }
      if (progress.phase === 'render') {
        runtime.activeFooterEl('export', 'Mengekspor video…', `frame ${progress.frame}/${progress.total} (${(progress.frame / progress.total * 100).toFixed(0)}%)`);
        frameTimes.push(progress.msPerFrame);
        if (frameTimes.length > 48) frameTimes.shift();
        runtime.sharedRuntimeState.value = progress.frame;
        const etaMs = progress.avgMs * (progress.total - progress.frame);
        const percent = progress.frame / progress.total * 100;
        setExportStatus(`frame ${progress.frame}/${progress.total} (${percent.toFixed(1)}%)  ${progress.msPerFrame.toFixed(1)} ms/frame  | total ${(progress.elapsedMs / 1000).toFixed(1)}s  (avg ${progress.avgMs.toFixed(1)}, min ${progress.minMs.toFixed(1)}, max ${progress.maxMs.toFixed(1)})\nrender ${progress.renderFps.toFixed(1)} fps | ${formatBytes(progress.encodedBytes)} | ETA ${progress.realtime ? 'real-time' : formatDurationMs(etaMs)}\n${sparkline(frameTimes)}`);
        return;
      }
      if (progress.phase === 'audio') {
        runtime.activeFooterEl('export', 'Menyiapkan track audio (AAC)…', progress.stage || '');
        if (['skip', 'fallback', 'gagal', 'info'].includes(progress.stage)) {
          runtime.appendLogMessage(`[EXPORT][AUDIO] ${progress.stage}: ${progress.message || progress.error || ''}`);
        }
        const percentText = progress.total
          ? ` (${((progress.frames || 0) / progress.total * 100).toFixed(0)}%)`
          : '';
        const stageLabels = {
          prepare: 'menyiapkan audio',
          decode: 'membaca file audio',
          render: 'memotong audio di grid waktu project',
          encode: 'encode AAC',
          ok: 'audio siap',
          gagal: 'audio GAGAL',
        };
        const stageLabel = stageLabels[progress.stage] || progress.stage;
        let status = `audio: ${stageLabel}${percentText}`;
        if (progress.packets) status += `  | ${progress.packets} paket`;
        if (progress.stage === 'ok') {
          status += `  | ${progress.channels}ch ${progress.sampleRate}Hz, ${progress.seconds.toFixed(2)}s, ${formatBytes(progress.bytes)}`;
        }
        if (progress.message) status += `\n${progress.message}`;
        setExportStatus(status);
      }
    }

    function selectedAudioSampleRate() {
      const select = document.getElementById('expAudioSr');
      const value = select ? select.value : 'auto';
      return value === 'auto' ? 44100 : Number(value) || 44100;
    }

    try {
      const exportOptions = {
        canvas: runtime.stageCanvasEl,
        prepareFrame: realtimeCapture
          ? null
          : (timeMs) => runtime.renderEngine.prepareMedia(Math.min(timeMs, runtime.activeScene.totalTime)),
        renderFrame: (timeMs) => runtime.renderEngine.renderAt(Math.min(timeMs, runtime.activeScene.totalTime)),
        startMs,
        endMs,
        fps,
        bitrate,
        codec,
        forceFFmpeg: useFfmpeg,
        audio: includeAudio ? {
          tracks: tracksForExport,
          url: tracksForExport ? '' : runtime.activeCursorPos,
          rate: runtime.audioPlaybackRate,
          offsetMs: runtime.activeExportCfg,
          inTimeMs: runtime.pendingFrameTime(),
          sampleRate: selectedAudioSampleRate(),
          bitrate: 128000,
        } : null,
        isCancelled: () => runtime.timelineContentWidth,
        onProgress: handleExportProgress,
      };

      let result;
      try {
        result = await runtime.activeModalEl(exportOptions);
      } catch (error) {
        let retryWithoutAudio = false;
        if (error.audioFailure && !runtime.timelineContentWidth) {
          const choice = await runtime.pendingLoopState({
            intro: 'Audio gagal diproses di tengah ekspor. Video bisa diulang tanpa suara.',
            lines: [error.message],
            canPartial: false,
          });
          retryWithoutAudio = choice === 'noaudio';
        }
        if (!retryWithoutAudio) throw error;
        runtime.appendLogMessage('[EXPORT] Audio gagal; user memilih lanjut tanpa audio.');
        includeAudio = false;
        setExportStatus('audio gagal - melanjutkan tanpa audio');
        result = await runtime.activeModalEl({ ...exportOptions, audio: null, forceFFmpeg: false });
      }

      const elapsedMs = performance.now() - startedAt;
      const filename = `${(runtime.activeScene.title || 'preset').replace(/[^\w.-]+/g, '_')}-${actualHeight}p${fps}fps.mp4`;

      if (runtime.timelineContentWidth || result.status === 'cancelled' || result.cancelled) {
        runtime.activeAudioTracks = 'cancelled';
        setExportStatus(`dibatalkan di frame ${result.frames} (${formatDurationMs(elapsedMs)})`);
        runtime.appendLogMessage(`[EXPORT] Dibatalkan setelah ${result.frames} frame.`);
        try { window.dispatchEvent(new CustomEvent('mc-export-cancelled')); } catch {}
      } else {
        if (result.status !== 'success' || !result.blob) {
          throw new Error(`Ekspor tidak selesai dengan benar (status: ${result.status || 'tidak diketahui'}).`);
        }
        presentExportResult(result, filename, elapsedMs, frameTimes, actualWidth, actualHeight);
      }
    } catch (error) {
      runtime.activeAudioTracks = runtime.timelineContentWidth ? 'cancelled' : 'failed';
      runtime.playheadLineEl = error.message;
      if (error.audioFailure) {
        setExportStatus(`GAGAL (audio): ${error.message}`);
        runtime.appendLogMessage(`[EXPORT] Audio gagal -> ekspor dibatalkan: ${error.message}`);
        runtime.pendingScrollOffset(`Audio diminta, tetapi gagal diproses. Ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.\n\n${error.message}`);
      } else if (runtime.timelineContentWidth) {
        setExportStatus(`dibatalkan: ${error.message}`);
        runtime.appendLogMessage(`[EXPORT] Dibatalkan: ${error.message}`);
      } else {
        setExportStatus(`GAGAL: ${error.message}`);
        runtime.appendLogMessage(`[EXPORT] Gagal: ${error.message}`);
        runtime.pendingScrollOffset(`Ekspor gagal: ${error.message}`);
      }
      try {
        window.dispatchEvent(new CustomEvent('mc-export-error', {
          detail: { message: error.message || String(error) },
        }));
      } catch {}
    } finally {
      runtime.pendingAudioBuf();
      runtime.timelineTracksEl = false;
      runtime.activeLayerCount('export');
      runtime.activeStateMap.disabled = false;
      runtime.renderEngine.directVideoEnabled = previousDirectVideo;
      runtime.renderEngine.setMediaMode('preview');
      runtime.renderEngine.pauseMedia();
      runtime.renderEngine.setResolution(previousWorkHeight);
      runtime.getPos();
      runtime.isDirty = true;
      runtime.pendingExportCfg.textContent = `${runtime.renderEngine.workWidth}x${runtime.renderEngine.workHeight} (canvas ${runtime.stageCanvasEl.width}x${runtime.stageCanvasEl.height})`;
    }
  }

  function presentExportResult(result, filename, elapsedMs, frameTimes, requestedWidth, requestedHeight) {
    runtime.timelinePixelsPerSec = URL.createObjectURL(result.blob);

    const downloadLink = document.createElement('a');
    downloadLink.href = runtime.timelinePixelsPerSec;
    downloadLink.download = filename;
    downloadLink.className = 'btn primary block';
    downloadLink.innerHTML = `${runtime.activeFontEntry('download', 'sm')}<span></span>`;
    downloadLink.lastChild.textContent = `Unduh ${filename} (${formatBytes(result.blob.size)})`;
    runtime.activeViewportBox.textContent = '';

    if (result.audio) {
      const preview = document.createElement('video');
      preview.controls = true;
      preview.playsInline = true;
      preview.preload = 'metadata';
      preview.load();
      preview.addEventListener('loadedmetadata', () => {
        runtime.appendLogMessage(`[PREVIEW] metadata: ${preview.videoWidth}x${preview.videoHeight}, ${preview.duration.toFixed(2)}s`);
      });
      preview.addEventListener('canplay', () => {
        runtime.appendLogMessage('[PREVIEW] canplay');
      });
      preview.addEventListener('error', () => {
        runtime.appendLogMessage(`[PREVIEW] ERROR code=${preview.error?.code} message=${preview.error?.message || '-'}`);
      });
      preview.style.touchAction = 'pan-y';
      preview.src = runtime.timelinePixelsPerSec;

      const caption = document.createElement('div');
      caption.className = 'mono';
      const codecLabel = result.codec === 'h265' ? 'H.265' : 'H.264';
      caption.textContent = `preview file hasil ekspor (MP4/${codecLabel} + AAC, ${result.audio.channels}ch ${result.audio.sampleRate}Hz)`;
      runtime.activeViewportBox.appendChild(preview);
      runtime.activeViewportBox.appendChild(caption);
    }

    runtime.activeViewportBox.appendChild(downloadLink);
    runtime.activeAudioTracks = 'success';

    let status = `selesai: ${result.frames} frame, ${formatBytes(result.blob.size)}, ${formatDurationMs(elapsedMs)}\n`
      + `file: ${result.width}x${result.height} @ ${result.fps}fps, ${result.bitrate ? `${(result.bitrate / 1000000).toFixed(1)} Mbps` : '-'} (diminta ${requestedWidth}x${requestedHeight})`;
    if (result.profile) {
      status += `\nper frame: seek video ${result.profile.prepare.toFixed(0)} ms | render ${result.profile.render.toFixed(0)} | ambil+encode ${result.profile.encode.toFixed(0)} | antre ${result.profile.queue.toFixed(0)}`;
    }
    status += `\ntrack audio: ${result.audio ? `AAC ${result.audio.channels}ch ${result.audio.sampleRate}Hz` : 'tidak ada'}`
      + `\nrata-rata ${(elapsedMs / result.frames).toFixed(1)} ms/frame (${(result.frames / (elapsedMs / 1000)).toFixed(1)} frame/detik saat ekspor)\n`
      + sparkline(frameTimes);
    setExportStatus(status);

    if (result.profile) {
      const roundedProfile = JSON.stringify(result.profile, (key, value) => (
        typeof value === 'number' ? Math.round(value) : value
      ));
      runtime.appendLogMessage(`[EXPORT] Profil per frame (ms): ${roundedProfile}; file ${result.width}x${result.height}`);
    }
    runtime.appendLogMessage(`[EXPORT] Selesai: ${result.frames} frame, ${formatBytes(result.blob.size)}, codec ${result.codec}, mode ${result.mode}, audio ${result.audio ? 'AAC' : 'tidak ada'}, ${formatDurationMs(elapsedMs)}.`);

    try {
      const detail = {
        blob: result.blob,
        url: runtime.timelinePixelsPerSec,
        filename,
        frames: result.frames,
        width: result.width,
        height: result.height,
        fps: result.fps,
        bitrate: result.bitrate,
        codec: result.codec,
        duration: (runtime.activeScene?.totalTime || 0) / 1000,
      };
      if (window.__MC_INTERNAL) window.__MC_INTERNAL._lastExport = detail;
      window.dispatchEvent(new CustomEvent('mc-export-complete', { detail }));
    } catch {}
  }

  function resetRangeInput(input, fallback) {
    if (!input) return;
    const value = input.getAttribute('data-default') ?? fallback ?? input.min;
    input.value = String(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function updateBitrateLabel() {
    const factor = Number(runtime.exportCancelBtn.value) || 0.08;
    let label = 'File Jumbo';
    if (factor <= 0.05) label = 'Burik Enteng';
    else if (factor <= 0.1) label = 'Hemat';
    else if (factor <= 0.2) label = 'Rendah';
    else if (factor <= 0.35) label = 'Sedang';
    else if (factor <= 0.5) label = 'Lumayan';
    else if (factor <= 0.75) label = 'Jernih';
    else if (factor <= 1) label = 'Makan Memory';
    else if (factor <= 1.25) label = 'Boros Memory';
    else if (factor <= 1.5) label = 'Ketinggian';
    else if (factor <= 2) label = 'Ekstrem';
    bitrateLabel.textContent = `${label} (${factor.toFixed(2)}×)`;
  }

  function refreshExportRangeLabels() {
    const durationSec = runtime.activeScene ? runtime.activeScene.totalTime / 1000 : 0;
    const startSec = Number(exportStartInput?.value) || 0;
    const endSec = Number(exportEndInput?.value) || durationSec;
    if (exportStartLabel) exportStartLabel.textContent = `${startSec.toFixed(1)} s`;
    if (exportEndLabel) {
      exportEndLabel.textContent = endSec >= durationSec - 0.05 ? 'full' : `${endSec.toFixed(1)} s`;
    }
    if (exportStartInput) runtime.syncRangeInputFill(exportStartInput);
    if (exportEndInput) runtime.syncRangeInputFill(exportEndInput);
  }

  function syncExportRange() {
    if (!runtime.activeScene) return;
    const durationSec = runtime.activeScene.totalTime / 1000;
    const step = Math.max(0.01, durationSec / 1000).toFixed(3);
    if (exportStartInput) {
      exportStartInput.max = durationSec;
      exportStartInput.step = step;
    }
    if (exportEndInput) {
      exportEndInput.max = durationSec;
      exportEndInput.step = step;
      exportEndInput.value = durationSec;
    }
    refreshExportRangeLabels();
  }

  function nudgePlayhead(deltaMs) {
    if (!runtime.activeScene) return;
    seekTo(Math.max(0, Math.min(runtime.activeScene.totalTime, runtime.playheadTimeMs + deltaMs)));
  }

  function wireControls() {
    runtime.playButtonLabelEl.addEventListener('click', () => setPlaying(!runtime.isPlayingState));

    runtime.activeResolveFn.addEventListener('change', (event) => {
      const files = [...event.target.files];
      event.target.value = '';
      if (!runtime.renderEngine) {
        runtime.appendLogMessage('[IMPORT] Harap tunggu renderer selesai diinisialisasi.');
        return;
      }
      runtime.activeDepthLevel(files).catch((error) => {
        runtime.appendLogMessage(`[IMPORT] ${error.message}`);
      });
    });
    runtime.activeKeyframeRec.addEventListener('change', (event) => {
      const files = [...event.target.files];
      event.target.value = '';
      runtime.pendingPlayState(files).catch((error) => {
        runtime.appendLogMessage(`[IMPORT] ${error.message}`);
      });
    });
    runtime.activeLoopState.addEventListener('change', () => {
      runtime.activeTrackEl(Number(runtime.activeLoopState.value), []).catch((error) => {
        runtime.appendLogMessage(`[IMPORT] ${error.message}`);
      });
    });
    runtime.activeStrideBytes.addEventListener('click', () => {
      runtime.activeStatusEl().catch((error) => {
        runtime.appendLogMessage(`[IMPORT] ${error.message}`);
      });
    });
    runtime.activeNotifyFn.addEventListener('click', () => runtime.loadTikTokMedia());
    runtime.activeCleanupFn.addEventListener('click', () => runtime.activePassIndex());
    runtime.layerInspectorEl.addEventListener('change', () => {
      runtime.activePassIndex(runtime.layerInspectorEl.value);
    });
    runtime.pendingTileSize.addEventListener('click', () => runtime.pendingDirtyFlag());
    runtime.audioMasterGain.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') runtime.pendingDirtyFlag();
    });
    document.getElementById('tl-bm').addEventListener('click', () => runtime.activeMatrixBuf());
    document.getElementById('tl-bm-next').addEventListener('click', () => runtime.activePanelEl(1));
    document.getElementById('tl-bm-prev').addEventListener('click', () => runtime.activePanelEl(-1));
    runtime.activeMuteState.addEventListener('click', () => runtime.loadDriveMedia());
    runtime.driveLinkInputEl.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') runtime.loadDriveMedia();
    });

    document.querySelectorAll('.range-reset[data-reset]').forEach((button) => {
      button.addEventListener('click', () => {
        resetRangeInput(document.getElementById(button.dataset.reset), button.dataset.default);
      });
    });
    document.getElementById('seekReset').addEventListener('click', () => {
      seekTo(0);
      setPlaying(false);
    });

    runtime.exportCancelBtn.addEventListener('input', updateBitrateLabel);
    updateBitrateLabel();

    exportStartInput?.addEventListener('input', () => {
      if (exportEndInput && Number(exportStartInput.value) >= Number(exportEndInput.value)) {
        exportStartInput.value = Math.max(0, Number(exportEndInput.value) - 0.1);
      }
      refreshExportRangeLabels();
    });
    exportEndInput?.addEventListener('input', () => {
      if (exportStartInput && Number(exportEndInput.value) <= Number(exportStartInput.value)) {
        exportEndInput.value = Math.min(Number(exportEndInput.max) || 100, Number(exportStartInput.value) + 0.1);
      }
      refreshExportRangeLabels();
    });
    document.getElementById('expStartReset')?.addEventListener('click', () => {
      if (exportStartInput) exportStartInput.value = 0;
      refreshExportRangeLabels();
    });
    document.getElementById('expEndReset')?.addEventListener('click', () => {
      const durationSec = runtime.activeScene ? runtime.activeScene.totalTime / 1000 : 0;
      if (exportEndInput) exportEndInput.value = durationSec || 100;
      refreshExportRangeLabels();
    });
  }

  wireControls();

  defineRuntimeProperty('isRenderLoopIdle', () => renderLoopIdle, (value) => { renderLoopIdle = value; });
  registerRuntimeExports({
    pendingFontEntry: uploadedNameForUrl,
    activeThumbEl: stopProjectAudio,
    loadPresetFromUrl: loadProjectAudio,
    pendingActiveItem: bootPlayer,
    updatePlayheadCursor,
    activeColorRgba: setPlaying,
    seekPlayheadMs: seekTo,
    activeRowIndex: selectedExportFps,
    pendingShapeDef: runExport,
    pendingChildNode: syncExportRange,
    pendingShaderProg: nudgePlayhead,
  });
}
