import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { collectActiveAudioLayers, evaluateLayerGain, loadExpConfig } from './geometry.js';

export function initRuntimeMedia() {
  const state = sharedRuntimeState;

  class MediaRegistry {
    constructor() {
      this.entries = [];
      this.byName = new Map();
      this.aliasToName = new Map();
    }

    add(entry) {
      const url = entry && (entry.url || entry.src);
      const name = entry && (entry.name || String(url || "").split("/").pop());
      if (!url || !name) return false;
      const existing = this.byName.get(name);
      if (existing) {
        existing.url = url;
        return false;
      }
      const kind = state.activeSiblingEl(entry.mime, name);
      const record = {
        name,
        url,
        mime: String((entry && entry.mime) || ""),
        kind,
        isVideo: kind === "video",
        isAudio: kind === "audio"
      };
      this.entries.push(record);
      this.byName.set(name, record);
      for (const alias of state.pendingTrackItem(name)) {
        if (!this.aliasToName.has(alias)) this.aliasToName.set(alias, name);
      }
      return true;
    }

    list() {
      return this.entries;
    }

    has(name) {
      return this.byName.has(String(name ?? ""));
    }

    byFileName(name) {
      return this.byName.get(String(name ?? "")) || null;
    }

    find(name) {
      const trimmed = String(name ?? "").trim();
      if (!trimmed) return null;
      const direct = this.byName.get(trimmed);
      if (direct) return direct;
      for (const alias of state.pendingTrackItem(trimmed)) {
        const canonicalName = this.aliasToName.get(alias);
        if (canonicalName) return this.byName.get(canonicalName) || null;
      }
      return null;
    }

    candidates(kind, excludedNames) {
      const excluded = excludedNames || new Set();
      return this.entries.filter((entry) => entry.kind === kind && !excluded.has(entry.name));
    }

    clear() {
      this.entries = [];
      this.byName.clear();
      this.aliasToName.clear();
    }
  }

  function findInRegistry(registry, key, mediaEntries) {
    const direct = registry.find(key);
    if (direct) return direct;
    for (const alternateKey of state.arr(mediaEntries, key)) {
      const found = registry.find(alternateKey);
      if (found) return found;
    }
    return null;
  }

  function resolveSlotMediaName(registry, slot, options = {}) {
    if (!slot) return "";
    const mediaEntries = options.mediaEntries || [];
    const usedNames = options.used || new Set();
    const matched = findInRegistry(registry, slot.uri, mediaEntries)
      || findInRegistry(registry, slot.filename, mediaEntries);
    if (matched) return matched.name;
    const kind = state.activeSiblingEl(slot.type, slot.filename || slot.uri);
    if (!kind || kind === "audio") return "";
    const optionsForKind = registry.candidates(kind, usedNames);
    return optionsForKind.length === 1 ? optionsForKind[0].name : "";
  }

  let exportConfig = loadExpConfig();
  let simpleMode = document.documentElement.classList.contains("simple");
  let presetXmlUrl = "../preset/Beraksi.xml";
  let defaultAudioUrl = "../preset/Beraksi.mp3";
  let presetBaseUrl = "../preset/";
  let pendingAudioUrl = defaultAudioUrl;
  let mainAudioUrl = defaultAudioUrl;
  let mainAudioName = defaultAudioUrl.split("/").pop();
  let audioFileOptions = [{ name: "Beraksi.mp3", src: defaultAudioUrl }];
  let audioUrlByName = new Map([["Beraksi.mp3", defaultAudioUrl]]);
  let chosenAudioByLayerId = new Map();

  const byId = (id) => document.getElementById(id);
  let logEl = byId("log");
  let stageEl = byId("stage");
  let subtitleEl = byId("subtitle");
  let statusEl = byId("status");
  let audioStateEl = byId("audioState");
  let timeLabelEl = byId("timeLabel");
  let seekEl = byId("seek");
  let playEl = byId("play");
  let loopButtonEl = byId("loopBtn");
  let scaleEl = byId("scale");
  let scaleLabelEl = byId("scaleLabel");
  let mediaRowsEl = byId("mediaRows");
  let qualityEl = byId("quality");
  let resolutionLabelEl = byId("resLabel");
  let viewCanvasEl = byId("view");
  let debugCanvasEl = byId("debugCanvas");
  let sizeScaleEl = byId("sizeScale");
  let fpsTargetEl = byId("fpsTarget");
  let fpsCustomEl = byId("fpsCustom");
  let fpsCustomRowEl = byId("fpsCustomRow");
  let syncStateEl = byId("syncState");
  let rateEl = byId("rate");
  let rateLabelEl = byId("rateLabel");
  let rateAutoEl = byId("rateAuto");
  let pitchKeepEl = byId("pitchKeep");
  let offsetEl = byId("offset");
  let offsetLabelEl = byId("offsetLabel");
  let exportResolutionEl = byId("expRes");
  let exportCodecEl = byId("expCodec");
  let exportFpsEl = byId("expFps");
  let exportFpsCustomEl = byId("expFpsCustom");
  let exportFpsCustomRowEl = byId("expFpsCustomRow");
  let exportBitrateEl = byId("expBitrate");
  let exportStartEl = byId("expStart");
  let exportCancelEl = byId("expCancel");
  let exportBarEl = byId("expBar");
  let exportStatsEl = byId("expStats");
  let exportResultEl = byId("expResult");
  let autoQualityEl = byId("autoQuality");
  let effectsToggleEl = byId("fxToggle");
  let performanceLabelEl = byId("perfLabel");
  let importXmlEl = byId("impXml");
  let importPhotoEl = byId("impPhoto");
  let importPickEl = byId("impPick");
  let importPickRowEl = byId("impPickRow");
  let importResetEl = byId("impReset");
  let importStateEl = byId("impState");
  let tiktokUrlEl = byId("urlTiktok");
  let tiktokGoEl = byId("urlTiktokGo");
  let tiktokStateEl = byId("urlTiktokState");
  let shareUrlEl = byId("urlShare");
  let shareGoEl = byId("urlShareGo");
  let shareStateEl = byId("urlShareState");
  let sharePickEl = byId("urlSharePick");
  let sharePickRowEl = byId("urlSharePickRow");
  let driveUrlEl = byId("urlDrive");
  let driveGoEl = byId("urlDriveGo");
  let driveStateEl = byId("urlDriveState");
  let driveAudioUrlEl = byId("urlDriveAudio");
  let driveAudioGoEl = byId("urlDriveAudioGo");
  let driveAudioStateEl = byId("urlDriveAudioState");
  let photoGalleryEl = byId("photoGallery");
  let loopLabelEl = byId("loopLabel");

  let iconSvg = (name, sizeClass = "") => "<svg class=\"i " + sizeClass + "\" aria-hidden=\"true\"><use href=\"#i-" + name + "\"/></svg>";
  let iconMarkup = {
    play: iconSvg("play", "sm"),
    pause: iconSvg("pause", "sm"),
    upload: iconSvg("upload", "sm"),
    eye: iconSvg("eye"),
    eyeOff: iconSvg("eyeoff")
  };

  const tabButtons = [...document.querySelectorAll(".tab-btn")];
  const tabNames = ["proyek", "media", "audio", "layer", "ekspor"];
  const tabPanes = Object.fromEntries(tabNames.map((name) => [name, byId("pane-" + name)]));
  const panesEl = byId("panes");
  const timelineDockEl = byId("timelineDock");
  let wideLayoutQuery = window.matchMedia("(min-width: 900px) and (min-height: 620px)");
  let activeTabName = "proyek";

  let scene = null;
  let renderEngine = null;
  let mainAudioEl = null;
  let activeChildNodeValue = 0;
  let instantMode = false;
  let hasSceneAudio = false;
  let activeMediaAssetValue = [];
  let activeEndMsValue = [];
  let playheadMs = 0;
  let lastFrameTimestamp = 0;
  let pendingFrameDataValue = null;
  let stageFitSize = 30;
  let dirty = true;
  let pendingLayerItemValue = 0;
  let activeCurveSpecValue = 0;
  let activeDeltaMsValue = 0;
  let pendingPathCmdsValue = [];
  let playing = false;
  let loopEnabled = true;
  let mainAudioBlocked = false;
  let activeOffsetVecValue = false;
  let activeBoundsBoxValue = 0;
  let performanceText = "fps - | frame -";
  let renderErrorCount = 0;
  let exportRunning = false;
  let timelineContentWidthValue = false;
  let timelinePixelsPerSecValue = null;
  let exportStateText = "idle";
  let playheadLineValue = "";
  let audioRate = 1;
  let audioOffsetMs = 0;
  let effectIndexPromise = null;
  let sampleNames = [];
  let mediaChoiceByUri = new Map();
  let mediaElementCache = new Map();
  let sampleEntries = [];
  let mediaByName = new Map();
  let mediaRegistry = new MediaRegistry();
  let sceneMediaEntries = [];
  let pendingScaleValValue = [];
  let pendingTexHandleValue = [];
  let activeColumnElValue = [];
  let loadedSceneXmlText = "";
  let loadedSceneFilename = presetXmlUrl.split("/").pop();
  let activeCommitFnValue = -1;
  let activeByteCountValue = null;

  function syncRangeFill(input) {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const percent = (Number(input.value) - min) / ((max - min) || 1) * 100;
    input.style.setProperty("--pct", Math.max(0, Math.min(100, percent)) + "%");
  }

  function activateTab(tabName) {
    if (!tabPanes[tabName]) tabName = "proyek";
    if (tabName === "layer" && wideLayoutQuery.matches) tabName = "proyek";
    activeTabName = tabName;
    for (const [name, pane] of Object.entries(tabPanes)) {
      if (name === "layer" && wideLayoutQuery.matches) continue;
      pane.classList.toggle("active", name === tabName);
    }
    for (const button of tabButtons) {
      const isActive = button.dataset.tab === tabName;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-selected", isActive ? "true" : "false");
    }
    panesEl.scrollTop = 0;
    if (tabName === "layer") requestAnimationFrame(() => state.pendingParamEntry());
  }

  for (const button of tabButtons) {
    button.addEventListener("click", () => activateTab(button.dataset.tab));
  }

  function placeLayerPane() {
    const layerPane = tabPanes.layer;
    if (wideLayoutQuery.matches) {
      if (layerPane.parentElement !== timelineDockEl) timelineDockEl.appendChild(layerPane);
      layerPane.classList.add("active");
      if (activeTabName === "layer") activateTab("proyek");
    } else {
      if (layerPane.parentElement !== panesEl) panesEl.appendChild(layerPane);
      layerPane.classList.toggle("active", activeTabName === "layer");
    }
    fitPreviewStage();
    requestAnimationFrame(() => {
      if (scene) state.pendingParamEntry();
    });
  }

  let logLines = [];

  function appendLog(message) {
    logLines.push(message);
    if (logLines.length > 400) logLines.shift();
    logEl.textContent = logLines.join("\n");
    logEl.scrollTop = logEl.scrollHeight;
  }

  byId("copyLogBtn")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const text = logLines.join("\n");
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {}
    if (!copied) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
      textarea.remove();
    }
    const originalText = button.textContent;
    button.textContent = copied ? "Tersalin ✓" : "Gagal salin";
    setTimeout(() => {
      button.textContent = originalText;
    }, 1500);
  });

  const busyOverlayEl = byId("stageBusy");
  let busyLabelEl = byId("busyLabel");
  let busyDetailEl = byId("busyDetail");
  const busyDismissEl = byId("busyDismiss");
  let busyTasks = new Map();
  let busyActive = false;
  let busyErrorText = "";
  let resumePlaybackAfterBusy = false;
  let skipVideoWait = false;
  let sceneTotalTimeValue = 0;

  function renderBusyOverlay() {
    const tasks = [...busyTasks.values()];
    busyActive = tasks.length > 0;
    const visible = busyActive || !!busyErrorText;
    busyOverlayEl.hidden = !visible;
    busyOverlayEl.classList.toggle("error", !!busyErrorText);
    if (busyErrorText) {
      busyLabelEl.textContent = "Gagal";
      busyDetailEl.textContent = busyErrorText;
    } else if (tasks.length) {
      const currentTask = tasks[tasks.length - 1];
      busyLabelEl.textContent = currentTask.label;
      const earlierTasks = tasks.slice(0, -1).map((task) => "• " + task.label + (task.detail ? ": " + task.detail : ""));
      busyDetailEl.textContent = [currentTask.detail, ...earlierTasks].filter(Boolean).join("\n");
    } else {
      busyDetailEl.textContent = "";
    }
    busyDismissEl.hidden = !(busyErrorText || busyTasks.has("video"));
    busyDismissEl.textContent = busyErrorText ? "Tutup pesan" : "Putar tanpa menunggu";
    playEl.disabled = busyActive;
    playEl.title = busyActive ? "Tunggu loading selesai" : "";
    exportStartEl.disabled = busyActive || exportRunning;
    seekEl.disabled = busyActive;
    if (busyActive && playing) {
      resumePlaybackAfterBusy = true;
      state.activeColorRgba(false);
      appendLog("[LOAD] Putar dihentikan karena masih ada proses loading.");
    }
    if (!busyActive && !busyErrorText && resumePlaybackAfterBusy && scene) {
      resumePlaybackAfterBusy = false;
      state.activeColorRgba(true);
    }
  }

  function startBusyTask(key, label) {
    busyTasks.set(key, { label, detail: "" });
    renderBusyOverlay();
  }

  function updateBusyTask(key, label, detail = "") {
    const task = busyTasks.get(key);
    if (!task) return;
    task.label = label;
    task.detail = detail;
    busyTasks.delete(key);
    busyTasks.set(key, task);
    renderBusyOverlay();
  }

  function finishBusyTask(key) {
    if (busyTasks.delete(key)) renderBusyOverlay();
  }

  function showBusyError(error) {
    busyErrorText = String(error || "kesalahan tidak diketahui");
    if (playing) state.activeColorRgba(false);
    renderBusyOverlay();
  }

  busyDismissEl.addEventListener("click", () => {
    if (busyErrorText) {
      busyErrorText = "";
      renderBusyOverlay();
      return;
    }
    skipVideoWait = true;
    for (const video of state.activeOptionList()) {
      if (video.readyState < 2) state.activeIndexMap.add(video);
    }
    resumePlaybackAfterBusy = true;
    finishBusyTask("video");
  });

  let waitNextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

  async function runWithBusyIndicator(key, label, task) {
    startBusyTask(key, label);
    try {
      await waitNextFrame();
      return await task();
    } finally {
      finishBusyTask(key);
    }
  }

  function firstAudioTrack() {
    return scene && scene.audio && scene.audio[0];
  }

  function firstAudioInTimeMs() {
    const track = firstAudioTrack();
    return (track && track.inTime) || 0;
  }

  function firstAudioDurationMs() {
    const track = firstAudioTrack();
    if (track && track.endTime > track.startTime) return track.endTime - track.startTime;
    return scene ? scene.totalTime : 0;
  }

  function mainAudioTimeAt(playheadPositionMs) {
    return Math.max(0, firstAudioInTimeMs() + (playheadPositionMs - audioOffsetMs) * (audioRate || 1));
  }

  let audioTracks = [];
  const audioTrackById = new Map();

  function effectivePlaybackRate(layer) {
    const layerSpeed = layer && Number.isFinite(layer.speed) && layer.speed > 0 ? layer.speed : 1;
    return Math.max(0.0625, Math.min(4, layerSpeed * (audioRate || 1)));
  }

  function firstActiveAudioLayer() {
    if (!scene) return null;
    const activeLayers = collectActiveAudioLayers(scene, playheadMs);
    return activeLayers.length ? activeLayers[0] : null;
  }

  function fallbackAudioTimeAt(playheadPositionMs) {
    const layer = firstActiveAudioLayer();
    if (!layer) return mainAudioTimeAt(playheadPositionMs);
    return Math.max(0, firstAudioInTimeMs() + (playheadPositionMs - layer.startTime - audioOffsetMs) * effectivePlaybackRate(layer));
  }

  function disposeAudioTracks() {
    for (const track of audioTracks) {
      try { track.el.pause(); } catch {}
      try {
        track.el.removeAttribute("src");
        track.el.load();
      } catch {}
    }
    audioTracks.length = 0;
    audioTrackById.clear();
  }

  function findMatchingAudioFile() {
    if (!audioFileOptions.length) return null;
    const baseName = (option) => String(option.name || "").replace(/\.[^.]+$/, "").toLowerCase();
    const sceneFileBase = String((scene && scene.filename) || "").replace(/\.[^./\\]+$/, "").toLowerCase();
    const sceneTitle = String((scene && scene.title) || "").toLowerCase();
    if (sceneFileBase) {
      const byFilename = audioFileOptions.find((option) => baseName(option) === sceneFileBase);
      if (byFilename) return byFilename;
      const byTitle = audioFileOptions.find((option) => baseName(option).length >= 3 && sceneTitle.includes(baseName(option)));
      if (byTitle) return byTitle;
    }
    return audioFileOptions.find((option) => {
      const name = baseName(option);
      return name.length >= 3 && sceneTitle.includes(name);
    }) || null;
  }

  function resolveLayerAudioSource(layer) {
    const chosenName = chosenAudioByLayerId.get(layer.id);
    let url = (chosenName ? audioUrlByName.get(chosenName) : "") || state.activeBadgeEl(layer.src);
    if (!url) {
      const fallback = findMatchingAudioFile();
      if (fallback) {
        url = fallback.src;
        appendLog("[AUDIO] Sumber \"" + (layer.src || "(kosong)") + "\" tidak ada di package; layer \"" + (layer.label || layer.id) + "\" memakai \"" + fallback.name + "\".");
      }
    }
    const name = chosenName || state.pendingFontEntry(url, layer.src);
    return { url, name };
  }

  function resolvePresetAudio(name) {
    const chosenName = mediaChoiceByUri.get(name);
    const entry = lookupMedia(chosenName || name);
    if (entry) {
      return { url: entry.src || entry.url, name: entry.name || chosenName || name };
    }
    const text = String(name || "");
    if (!text) return { url: "", name: "" };
    if (/^[a-z][a-z0-9+.-]*:/i.test(text)) return { url: "", name: text };
    return { url: presetBaseUrl + encodeURIComponent(text), name: text };
  }

  function collectMediaLayers(sceneNode, offsetMs, output) {
    if (!sceneNode || !sceneNode.layers) return output;
    for (const layer of sceneNode.layers) {
      if (layer.scene) {
        collectMediaLayers(layer.scene, offsetMs + (layer.startTime || 0), output);
        continue;
      }
      if (layer.tag === "audio" || layer.fillType !== "media") continue;
      const mediaKey = layer.fillVideo || layer.fillImage;
      if (mediaKey) output.push({ layer, offsetMs, key: mediaKey });
    }
    return output;
  }

  function collectAudioLayers(sceneNode, offsetMs, output) {
    if (!sceneNode || !sceneNode.layers) return output;
    for (const layer of sceneNode.layers) {
      if (layer.tag === "embedScene" && layer.scene) {
        collectAudioLayers(layer.scene, offsetMs + (layer.startTime || 0), output);
        continue;
      }
      if (layer.tag === "audio") output.push({ layer, offsetMs });
    }
    return output;
  }

  function sharedAudioContext() {
    if (!window.__MC_AUDIO_CTX) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioContextCtor) window.__MC_AUDIO_CTX = new AudioContextCtor();
    }
    return window.__MC_AUDIO_CTX;
  }

  function rebuildAudioTracks() {
    disposeAudioTracks();
    if (!scene) return 0;
    const foundLayers = collectAudioLayers(scene, 0, []);
    foundLayers.forEach(({ layer, offsetMs }, index) => {
      const source = resolveLayerAudioSource(layer);
      const trackId = layer.id || "audio-" + index;
      if (!source.url) {
        appendLog("[AUDIO] Layer \"" + (layer.label || trackId) + "\" tidak punya sumber yang bisa diputar.");
        return;
      }
      const element = new Audio(source.url);
      element.preload = "auto";
      element.loop = false;
      let gainNode = null;
      try {
        const audioContext = sharedAudioContext();
        if (audioContext) {
          if (/^https?:\/\//i.test(source.url)) element.crossOrigin = "anonymous";
          const sourceNode = audioContext.createMediaElementSource(element);
          gainNode = audioContext.createGain();
          sourceNode.connect(gainNode);
          gainNode.connect(audioContext.destination);
        }
      } catch {}
      const track = {
        id: trackId,
        layer,
        offsetMs,
        el: element,
        gainNode,
        src: source.url,
        label: source.name || layer.src,
        broken: false,
        ready: false,
        durationMs: 0
      };
      element.addEventListener("error", () => {
        track.broken = true;
        appendLog("[AUDIO] Gagal memuat \"" + track.label + "\"" + (element.error ? " kode " + element.error.code : "") + "; layer ini senyap.");
      });
      element.addEventListener("loadedmetadata", () => {
        track.durationMs = Number.isFinite(element.duration) ? element.duration * 1000 : 0;
        track.ready = true;
      });
      element.load();
      audioTracks.push(track);
      audioTrackById.set(trackId, track);
    });
    window.__MC_AUDIO_BUS = audioTracks;
    hasSceneAudio = audioTracks.length > 0;
    appendLog("[AUDIO] " + audioTracks.length + " layer audio scene (" + foundLayers.length + " ditemukan, timeline project independen).");
    return audioTracks.length;
  }

  function isLayerMuted(layer) {
    return !!(!layer || layer.hidden === true || layer.hidden === "true" || layer.re
      || (renderEngine && renderEngine.hiddenLayers && renderEngine.hiddenLayers.has(layer.id)));
  }

  function audioTrackWindow(track) {
    return {
      start: track.offsetMs + (track.layer.startTime || 0),
      end: track.offsetMs + (track.layer.endTime || 0)
    };
  }

  function audioSourceTimeAt(track, positionMs) {
    const windowMs = audioTrackWindow(track);
    return (track.layer.inTime || 0) + (positionMs - audioOffsetMs - windowMs.start) * effectivePlaybackRate(track.layer);
  }

  function applyPitchSetting(element) {
    const keepPitch = pitchKeepEl ? pitchKeepEl.checked : true;
    if (element.preservesPitch !== undefined) element.preservesPitch = keepPitch;
    if ("mozPreservesPitch" in element) element.mozPreservesPitch = element.preservesPitch;
    if ("webkitPreservesPitch" in element) element.webkitPreservesPitch = element.preservesPitch;
  }

  function syncAudioTrack(track, positionMs, forceSeek) {
    const element = track.el;
    if (track.broken) return;
    const muted = isLayerMuted(track.layer);
    if (element.muted !== muted) element.muted = muted;
    if (muted) {
      if (!element.paused) element.pause();
      if (element.volume !== 0) element.volume = 0;
      track.D = false;
      return;
    }
    const windowMs = audioTrackWindow(track);
    if (!(positionMs >= windowMs.start && positionMs < windowMs.end)) {
      if (!element.paused) element.pause();
      track.D = false;
      return;
    }
    const rate = effectivePlaybackRate(track.layer);
    if (Math.abs(element.playbackRate - rate) > 0.0001) element.playbackRate = rate;
    applyPitchSetting(element);

    const sourceTimeMs = audioSourceTimeAt(track, positionMs);
    const durationMs = track.durationMs || (Number.isFinite(element.duration) ? element.duration * 1000 : 0);
    if (sourceTimeMs < 0 || (durationMs > 0 && sourceTimeMs >= durationMs)) {
      if (element.volume !== 0) element.volume = 0;
      if (!element.paused) element.pause();
      track.D = false;
      return;
    }

    const gain = Math.max(0, evaluateLayerGain(track.layer, positionMs - track.offsetMs));
    if (track.gainNode) {
      try {
        if (window.__MC_AUDIO_CTX && window.__MC_AUDIO_CTX.state === "suspended" && playing) {
          window.__MC_AUDIO_CTX.resume();
        }
        track.gainNode.gain.value = gain;
        element.volume = 1;
      } catch {
        element.volume = Math.max(0, Math.min(1, gain));
      }
    } else {
      const volume = Math.max(0, Math.min(1, gain));
      if (Math.abs(element.volume - volume) > 0.001) element.volume = volume;
    }

    const sourceTimeSec = sourceTimeMs / 1000;
    if (playing) {
      if (element.paused && !track.D) {
        track.D = true;
        try { element.currentTime = sourceTimeSec; } catch {}
        element.play().then(() => {
          track.D = false;
        }).catch(() => {
          track.D = false;
        });
      } else if ((forceSeek || Math.abs(element.currentTime - sourceTimeSec) > 0.12) && !track.D) {
        try { element.currentTime = sourceTimeSec; } catch {}
      }
    } else {
      track.D = false;
      if (forceSeek || Math.abs(element.currentTime - sourceTimeSec) * 1000 > 10) {
        try { element.currentTime = sourceTimeSec; } catch {}
      }
    }
  }

  function syncAllAudio({ force = false } = {}) {
    if (!scene) return;
    for (const track of audioTracks) syncAudioTrack(track, playheadMs, force);
    state.activeCanvasCtx(playheadMs, force);
    if (audioTracks.length || !mainAudioEl || mainAudioBlocked) return;
    if (!hasSceneAudio) {
      mainAudioEl.volume = 1;
      return;
    }
    const layer = firstActiveAudioLayer();
    if (layer) {
      const gain = evaluateLayerGain(layer, playheadMs);
      if (Math.abs(mainAudioEl.volume - gain) > 0.001) mainAudioEl.volume = gain;
      const rate = effectivePlaybackRate(layer);
      if (Math.abs(mainAudioEl.playbackRate - rate) > 0.0001) mainAudioEl.playbackRate = rate;
      if (playing && mainAudioEl.paused && !mainAudioBlocked && mainAudioEl.readyState >= 2) {
        seekMainAudioToPlayhead();
        mainAudioEl.play().catch(() => {});
      }
    } else if (playing && !mainAudioEl.paused) {
      mainAudioEl.pause();
    }
  }

  function seekMainAudioToPlayhead() {
    if (audioTracks.length) {
      syncAllAudio({ force: true });
      return;
    }
    if (!mainAudioEl || mainAudioBlocked) return;
    mainAudioEl.currentTime = fallbackAudioTimeAt(playheadMs) / 1000;
  }

  function setAudioRate(rate, silent) {
    audioRate = Math.min(1.5, Math.max(0.5, rate));
    rateEl.value = String(audioRate);
    syncRangeFill(rateEl);
    rateLabelEl.textContent = audioRate.toFixed(3) + "x";
    if (mainAudioEl) {
      mainAudioEl.playbackRate = audioRate;
      mainAudioEl.preservesPitch = pitchKeepEl.checked;
      if ("mozPreservesPitch" in mainAudioEl) mainAudioEl.mozPreservesPitch = pitchKeepEl.checked;
      if ("webkitPreservesPitch" in mainAudioEl) mainAudioEl.webkitPreservesPitch = pitchKeepEl.checked;
    }
    seekMainAudioToPlayhead();
    state.updatePlayheadCursor(playheadMs);
    dirty = true;
    updateSyncStatus();
    if (!silent) {
      appendLog("[SYNC] Kecepatan audio " + audioRate.toFixed(3) + "x (pitch " + (pitchKeepEl.checked ? "dipertahankan" : "ikut turun") + ")");
    }
  }

  function updateSyncStatus() {
    if (!scene) return;
    const projectMs = scene.totalTime;
    if (audioTracks.length) {
      const durations = audioTracks.map((track) => (track.durationMs / 1000).toFixed(2) + "s").join(", ");
      syncStateEl.textContent = "sync: project " + (projectMs / 1000).toFixed(2) + "s, " + audioTracks.length + " layer audio (" + (durations || "memuat") + ")";
      syncStateEl.style.color = "#8fd8a0";
      return;
    }
    const fileMs = mainAudioEl && Number.isFinite(mainAudioEl.duration) ? mainAudioEl.duration * 1000 : 0;
    const neededRate = fileMs ? fileMs / projectMs : 0;
    if (!fileMs) {
      syncStateEl.textContent = "sync: project " + (projectMs / 1000).toFixed(2) + "s, durasi file belum terbaca";
      return;
    }
    const matches = Math.abs(fileMs / audioRate - projectMs) < 100;
    syncStateEl.textContent = matches
      ? "sync: COCOK - file " + (fileMs / 1000).toFixed(2) + "s @" + audioRate.toFixed(3) + "x = project " + (projectMs / 1000).toFixed(2) + "s"
      : "sync: BEDA - file " + (fileMs / 1000).toFixed(2) + "s vs project " + (projectMs / 1000).toFixed(2) + "s, butuh " + neededRate.toFixed(3) + "x";
    syncStateEl.style.color = matches ? "#8fd8a0" : "#e8b96a";
  }

  function targetFps() {
    if (fpsTargetEl.value !== "custom") return Number(fpsTargetEl.value) || 30;
    const custom = Number(fpsCustomEl.value);
    if (!Number.isFinite(custom) || custom <= 0) return 30;
    return Math.min(120, Math.max(1, custom));
  }

  function rebuildMediaIndex() {
    mediaByName.clear();
    for (const entry of sampleEntries) mediaByName.set(entry.name, entry);
    for (const entry of mediaRegistry.list()) mediaByName.set(entry.name, entry);
    const registryNames = mediaRegistry.list().filter((entry) => entry.kind).map((entry) => entry.name);
    sampleNames = [...new Set([...sampleEntries.map((entry) => entry.name), ...registryNames])];
  }

  function setSampleEntries(entries) {
    sampleEntries = entries;
    rebuildMediaIndex();
  }

  function registerPackageMedia(entries) {
    if (!Array.isArray(entries) || !entries.length) return 0;
    let added = 0;
    for (const rawEntry of entries) {
      const entry = rawEntry || {};
      if (mediaRegistry.add(entry)) added++;
      const name = entry.name || String(entry.url || "").split("/").pop();
      const record = name ? mediaRegistry.byFileName(name) : null;
      if (record && (record.isVideo || record.isAudio) && !audioUrlByName.has(record.name)) {
        audioFileOptions.push({ name: record.name, src: record.url });
        audioUrlByName.set(record.name, record.url);
      }
    }
    if (added) rebuildMediaIndex();
    appendLog("[API] " + added + " media package didaftarkan (" + mediaRegistry.list().length + " total).");
    return added;
  }

  function clearPackageMedia() {
    for (const entry of mediaRegistry.list()) {
      audioUrlByName.delete(entry.name);
      const index = audioFileOptions.findIndex((option) => option.name === entry.name);
      if (index >= 0) audioFileOptions.splice(index, 1);
    }
    mediaRegistry.clear();
    rebuildMediaIndex();
  }

  function lookupMedia(name) {
    if (!name) return null;
    return mediaByName.get(name) || findInRegistry(mediaRegistry, name, sceneMediaEntries);
  }

  function collectSceneMediaEntries() {
    sceneMediaEntries = [];
    const visit = (sceneNode) => {
      for (const entry of sceneNode.media || []) sceneMediaEntries.push(entry);
      for (const layer of sceneNode.layers || []) {
        if (layer.scene) visit(layer.scene);
      }
    };
    if (scene) visit(scene);
  }

  const VIDEO_EXTENSION = /\.(mp4|webm|ogv|mov|m4v)$/i;

  function getOrCreateMediaElement(name) {
    const entry = lookupMedia(name);
    const url = entry ? (entry.src || entry.url) : presetBaseUrl + encodeURIComponent(name);
    if (mediaElementCache.has(url)) return mediaElementCache.get(url);
    if (VIDEO_EXTENSION.test(name) || (entry && entry.isVideo)) {
      const video = document.createElement("video");
      video.src = url;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
      mediaElementCache.set(url, video);
      state.pendingTargetRect();
      return video;
    }
    const image = new Image();
    image.src = url;
    mediaElementCache.set(url, image);
    return image;
  }

  function waitMediaReady(name) {
    const element = getOrCreateMediaElement(name);
    if (element.tagName === "VIDEO") {
      if (element.readyState >= 1) return Promise.resolve(element);
      return new Promise((resolve) => {
        element.addEventListener("loadedmetadata", () => resolve(element), { once: true });
        element.addEventListener("error", () => resolve(element), { once: true });
      });
    }
    if (element.complete && element.naturalWidth) return Promise.resolve(element);
    return new Promise((resolve) => {
      element.addEventListener("load", () => resolve(element), { once: true });
      element.addEventListener("error", () => {
        appendLog("[MEDIA] Gagal memuat " + name);
        resolve(element);
      }, { once: true });
    });
  }

  function buildImageMediaMap() {
    const images = new Map();
    if (!scene) return images;
    const resolvedName = (key) => {
      if (!key) return "";
      const chosenName = mediaChoiceByUri.get(key);
      if (chosenName) return chosenName;
      const entry = lookupMedia(key);
      return entry ? entry.name : "";
    };
    const visit = (sceneNode) => {
      for (const entry of sceneNode.media || []) {
        if ((entry.type || "").toLowerCase().startsWith("audio")) continue;
        const name = resolvedName(entry.uri);
        if (name) images.set(entry.uri, getOrCreateMediaElement(name));
      }
      for (const layer of sceneNode.layers || []) {
        for (const key of [layer.fillVideo, layer.fillImage]) {
          if (!key || images.has(key)) continue;
          const name = resolvedName(key);
          if (name) images.set(key, getOrCreateMediaElement(name));
        }
        if (layer.scene) visit(layer.scene);
      }
    };
    visit(scene);
    return images;
  }

  function fitPreviewStage() {
    const container = byId("mc-preview-stage") || stageEl || byId("stage");
    if (!container || !viewCanvasEl) return;
    const rect = container.getBoundingClientRect();
    const aspect = (viewCanvasEl.width && viewCanvasEl.height) ? viewCanvasEl.width / viewCanvasEl.height : 9 / 16;
    const paddingPx = 24;
    const maxWidth = Math.max(100, rect.width - paddingPx);
    const maxHeight = Math.max(100, rect.height - paddingPx);
    let width = maxHeight * aspect;
    let height = maxHeight;
    if (width > maxWidth) {
      width = maxWidth;
      height = width / aspect;
    }
    viewCanvasEl.style.width = Math.round(width) + "px";
    viewCanvasEl.style.height = Math.round(height) + "px";
    const debugCanvas = byId("debugCanvas");
    if (debugCanvas) {
      debugCanvas.style.width = viewCanvasEl.style.width;
      debugCanvas.style.height = viewCanvasEl.style.height;
    }
    try { dirty = true; } catch {}
  }

  window.addEventListener("resize", fitPreviewStage);
  window.addEventListener("orientationchange", () => setTimeout(fitPreviewStage, 150));

  function isVideoMedia(name, entry) {
    return !!((entry && entry.isVideo) || VIDEO_EXTENSION.test(name || ""));
  }

  function createMediaThumbnail(name, className = "thumb", { preview = true } = {}) {
    const entry = name ? lookupMedia(name) : null;
    const url = entry ? (entry.src || entry.url) : "";
    if (!url) {
      const placeholder = document.createElement("div");
      placeholder.className = className + " thumb-empty";
      placeholder.textContent = "?";
      return placeholder;
    }
    let element;
    if (isVideoMedia(name, entry)) {
      element = document.createElement("video");
      element.muted = true;
      element.playsInline = true;
      element.preload = "metadata";
      element.src = url.includes("#") ? url : url + "#t=0.1";
    } else {
      element = document.createElement("img");
      element.alt = name;
      element.loading = "lazy";
      element.src = url;
    }
    element.className = className;
    element.title = name;
    if (preview) {
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        openMediaLightbox(name);
      });
    }
    return element;
  }

  function openMediaLightbox(name) {
    const entry = lookupMedia(name);
    if (!entry) return;
    const url = entry.src || entry.url;
    const body = byId("lightboxBody");
    body.innerHTML = "";
    let element;
    if (isVideoMedia(name, entry)) {
      element = document.createElement("video");
      element.controls = true;
      element.loop = true;
      element.muted = true;
      element.playsInline = true;
      element.autoplay = true;
    } else {
      element = document.createElement("img");
      element.alt = name;
    }
    element.src = url;
    body.appendChild(element);
    byId("lightboxTitle").textContent = name;
    byId("lightbox").showModal();
  }

  function renderMediaSlots() {
    mediaRowsEl.innerHTML = "";
    const slotCountEl = byId("slotCount");
    const slots = scene.media.filter((entry) => {
      const type = (entry.type || "").toLowerCase();
      if (type.startsWith("audio")) return false;
      return type.startsWith("image") || type.startsWith("video") || !!entry.uri;
    });
    if (slotCountEl) slotCountEl.textContent = slots.length ? slots.length + " slot" : "";
    if (simpleMode) state.activeByteOffset(slots);
    if (!slots.length) {
      mediaRowsEl.innerHTML = "<div class=\"empty\">Preset ini tidak memakai foto atau video.</div>";
      return;
    }

    slots.forEach((slot, index) => {
      const isVideoSlot = (slot.type || "").toLowerCase().startsWith("video");
      const row = document.createElement("div");
      row.className = "slot";
      const thumbHolder = document.createElement("div");
      thumbHolder.className = "thumb-holder";
      const refreshThumb = (name) => {
        thumbHolder.innerHTML = "";
        thumbHolder.appendChild(createMediaThumbnail(name));
      };

      const body = document.createElement("div");
      body.className = "slot-body";
      const titleRow = document.createElement("div");
      titleRow.className = "slot-title";
      const badge = document.createElement("span");
      badge.className = "badge" + (isVideoSlot ? " video" : "");
      badge.textContent = isVideoSlot ? "Video" : "Gambar";
      const slotLabel = document.createElement("span");
      slotLabel.textContent = "Slot " + (index + 1);
      titleRow.appendChild(badge);
      titleRow.appendChild(slotLabel);

      const subtitle = document.createElement("div");
      subtitle.className = "slot-sub";
      subtitle.textContent = String(slot.uri || "").split("/").pop();
      subtitle.title = slot.uri || "";

      const swapButton = document.createElement("button");
      swapButton.type = "button";
      swapButton.className = "btn swap-btn";
      swapButton.innerHTML = "<svg class=\"i sm\"><use href=\"#i-loop\"/></svg><span>Ganti media</span>";

      let currentName = mediaChoiceByUri.get(slot.uri) || sampleNames[0] || "";
      const onPick = async (name) => {
        currentName = name;
        mediaChoiceByUri.set(slot.uri, name);
        refreshThumb(name);
        state.populateLayerSelector();
        await runWithBusyIndicator("media:pick", "Memuat " + name + "…", async () => {
          await waitMediaReady(name);
          renderEngine.setImages(buildImageMediaMap());
          dirty = true;
        });
      };
      mediaChoiceByUri.set(slot.uri, currentName);
      refreshThumb(currentName);
      swapButton.addEventListener("click", () => openMediaPicker(currentName, onPick, "Ganti media — Slot " + (index + 1)));

      body.appendChild(titleRow);
      body.appendChild(subtitle);
      body.appendChild(swapButton);
      row.appendChild(thumbHolder);
      row.appendChild(body);
      mediaRowsEl.appendChild(row);
    });
  }

  const mediaPickerDialog = byId("mediaPickerDlg");
  const mediaPickerGrid = byId("mediaPickerGrid");
  const mediaPickerTitle = byId("mediaPickerTitle");

  function openMediaPicker(currentName, onPick, title) {
    if (title) mediaPickerTitle.textContent = title;
    mediaPickerGrid.innerHTML = "";
    if (!sampleNames.length) {
      mediaPickerGrid.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada foto/video. Impor dulu lewat \"Galeri media\".</div>";
    }
    for (const name of sampleNames) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "g-item pick-btn" + (name === currentName ? " g-current" : "");
      button.appendChild(createMediaThumbnail(name, "g-thumb", { preview: false }));
      const meta = document.createElement("div");
      meta.className = "g-meta";
      meta.textContent = name;
      meta.title = name;
      button.appendChild(meta);
      button.addEventListener("click", () => {
        mediaPickerDialog.close();
        onPick(name);
      });
      mediaPickerGrid.appendChild(button);
    }
    mediaPickerDialog.showModal();
  }

  defineRuntimeProperty("activePixelSpan", () => exportConfig, (value) => { exportConfig = value; });
  defineRuntimeProperty("isSimpleMode", () => simpleMode, (value) => { simpleMode = value; });
  defineRuntimeProperty("activePresetUrl", () => presetXmlUrl, (value) => { presetXmlUrl = value; });
  defineRuntimeProperty("defaultPresetUrl", () => defaultAudioUrl, (value) => { defaultAudioUrl = value; });
  defineRuntimeProperty("activeTileSize", () => presetBaseUrl, (value) => { presetBaseUrl = value; });
  defineRuntimeProperty("pendingCanvasCtx", () => pendingAudioUrl, (value) => { pendingAudioUrl = value; });
  defineRuntimeProperty("activeCursorPos", () => mainAudioUrl, (value) => { mainAudioUrl = value; });
  defineRuntimeProperty("activeWarningList", () => mainAudioName, (value) => { mainAudioName = value; });
  defineRuntimeProperty("mediaSlotListEl", () => audioFileOptions, (value) => { audioFileOptions = value; });
  defineRuntimeProperty("uploadedFileUrlMap", () => audioUrlByName, (value) => { audioUrlByName = value; });
  defineRuntimeProperty("pendingBlendSpec", () => chosenAudioByLayerId, (value) => { chosenAudioByLayerId = value; });
  defineRuntimeProperty("playButtonEl", () => stageEl, (value) => { stageEl = value; });
  defineRuntimeProperty("audioDecodeContext", () => subtitleEl, (value) => { subtitleEl = value; });
  defineRuntimeProperty("activeBlendSpec", () => statusEl, (value) => { statusEl = value; });
  defineRuntimeProperty("activeScrollOffset", () => audioStateEl, (value) => { audioStateEl = value; });
  defineRuntimeProperty("activeComputeFn", () => timeLabelEl, (value) => { timeLabelEl = value; });
  defineRuntimeProperty("videoExportActive", () => seekEl, (value) => { seekEl = value; });
  defineRuntimeProperty("playButtonLabelEl", () => playEl, (value) => { playEl = value; });
  defineRuntimeProperty("activeFrameCount", () => loopButtonEl, (value) => { loopButtonEl = value; });
  defineRuntimeProperty("pendingPixelSpan", () => scaleEl, (value) => { scaleEl = value; });
  defineRuntimeProperty("activeStartMs", () => scaleLabelEl, (value) => { scaleLabelEl = value; });
  defineRuntimeProperty("activeScaleVal", () => qualityEl, (value) => { qualityEl = value; });
  defineRuntimeProperty("pendingExportCfg", () => resolutionLabelEl, (value) => { resolutionLabelEl = value; });
  defineRuntimeProperty("stageCanvasEl", () => viewCanvasEl, (value) => { viewCanvasEl = value; });
  defineRuntimeProperty("debugCanvasEl", () => debugCanvasEl, (value) => { debugCanvasEl = value; });
  defineRuntimeProperty("activeErrorList", () => sizeScaleEl, (value) => { sizeScaleEl = value; });
  defineRuntimeProperty("activeColIndex", () => fpsTargetEl, (value) => { fpsTargetEl = value; });
  defineRuntimeProperty("activeZoomRatio", () => fpsCustomEl, (value) => { fpsCustomEl = value; });
  defineRuntimeProperty("activeHeaderEl", () => fpsCustomRowEl, (value) => { fpsCustomRowEl = value; });
  defineRuntimeProperty("audioSpeedSlider", () => rateEl, (value) => { rateEl = value; });
  defineRuntimeProperty("activeSampleCount", () => rateAutoEl, (value) => { rateAutoEl = value; });
  defineRuntimeProperty("preservePitchCheckbox", () => pitchKeepEl, (value) => { pitchKeepEl = value; });
  defineRuntimeProperty("activeAlphaVal", () => offsetEl, (value) => { offsetEl = value; });
  defineRuntimeProperty("activeFrameData", () => offsetLabelEl, (value) => { offsetLabelEl = value; });
  defineRuntimeProperty("exportDialogEl", () => exportResolutionEl, (value) => { exportResolutionEl = value; });
  defineRuntimeProperty("activeFilterFn", () => exportCodecEl, (value) => { exportCodecEl = value; });
  defineRuntimeProperty("exportProgressEl", () => exportFpsEl, (value) => { exportFpsEl = value; });
  defineRuntimeProperty("pendingColorRgba", () => exportFpsCustomEl, (value) => { exportFpsCustomEl = value; });
  defineRuntimeProperty("activeShapeDef", () => exportFpsCustomRowEl, (value) => { exportFpsCustomRowEl = value; });
  defineRuntimeProperty("exportCancelBtn", () => exportBitrateEl, (value) => { exportBitrateEl = value; });
  defineRuntimeProperty("activeStateMap", () => exportStartEl, (value) => { exportStartEl = value; });
  defineRuntimeProperty("exportStatusTextEl", () => exportCancelEl, (value) => { exportCancelEl = value; });
  defineRuntimeProperty("playbackRafId", () => exportBarEl, (value) => { exportBarEl = value; });
  defineRuntimeProperty("audioTrackListEl", () => exportStatsEl, (value) => { exportStatsEl = value; });
  defineRuntimeProperty("activeViewportBox", () => exportResultEl, (value) => { exportResultEl = value; });
  defineRuntimeProperty("pendingBoundsBox", () => autoQualityEl, (value) => { autoQualityEl = value; });
  defineRuntimeProperty("effectsEnabledToggle", () => effectsToggleEl, (value) => { effectsToggleEl = value; });
  defineRuntimeProperty("activeCancelFn", () => performanceLabelEl, (value) => { performanceLabelEl = value; });
  defineRuntimeProperty("activeResolveFn", () => importXmlEl, (value) => { importXmlEl = value; });
  defineRuntimeProperty("activeKeyframeRec", () => importPhotoEl, (value) => { importPhotoEl = value; });
  defineRuntimeProperty("activeLoopState", () => importPickEl, (value) => { importPickEl = value; });
  defineRuntimeProperty("activeSourceVec", () => importPickRowEl, (value) => { importPickRowEl = value; });
  defineRuntimeProperty("activeStrideBytes", () => importResetEl, (value) => { importResetEl = value; });
  defineRuntimeProperty("activeSpanMs", () => importStateEl, (value) => { importStateEl = value; });
  defineRuntimeProperty("tiktokLinkInputEl", () => tiktokUrlEl, (value) => { tiktokUrlEl = value; });
  defineRuntimeProperty("activeNotifyFn", () => tiktokGoEl, (value) => { tiktokGoEl = value; });
  defineRuntimeProperty("activeLookupMap", () => tiktokStateEl, (value) => { tiktokStateEl = value; });
  defineRuntimeProperty("linkInputEl", () => shareUrlEl, (value) => { shareUrlEl = value; });
  defineRuntimeProperty("activeCleanupFn", () => shareGoEl, (value) => { shareGoEl = value; });
  defineRuntimeProperty("pendingCursorPos", () => shareStateEl, (value) => { shareStateEl = value; });
  defineRuntimeProperty("layerInspectorEl", () => sharePickEl, (value) => { sharePickEl = value; });
  defineRuntimeProperty("pendingAlphaVal", () => sharePickRowEl, (value) => { sharePickRowEl = value; });
  defineRuntimeProperty("audioMasterGain", () => driveUrlEl, (value) => { driveUrlEl = value; });
  defineRuntimeProperty("pendingTileSize", () => driveGoEl, (value) => { driveGoEl = value; });
  defineRuntimeProperty("pendingOffsetVec", () => driveStateEl, (value) => { driveStateEl = value; });
  defineRuntimeProperty("driveLinkInputEl", () => driveAudioUrlEl, (value) => { driveAudioUrlEl = value; });
  defineRuntimeProperty("activeMuteState", () => driveAudioGoEl, (value) => { driveAudioGoEl = value; });
  defineRuntimeProperty("activeCacheMap", () => driveAudioStateEl, (value) => { driveAudioStateEl = value; });
  defineRuntimeProperty("activePitchFlag", () => photoGalleryEl, (value) => { photoGalleryEl = value; });
  defineRuntimeProperty("activeGroupNode", () => loopLabelEl, (value) => { loopLabelEl = value; });
  defineRuntimeProperty("activeFontEntry", () => iconSvg, (value) => { iconSvg = value; });
  defineRuntimeProperty("iconMarkupMap", () => iconMarkup, (value) => { iconMarkup = value; });
  defineRuntimeProperty("timelineContainerEl", () => wideLayoutQuery, (value) => { wideLayoutQuery = value; });
  defineRuntimeProperty("layerSelectEl", () => busyLabelEl, (value) => { busyLabelEl = value; });
  defineRuntimeProperty("sceneStatusEl", () => busyDetailEl, (value) => { busyDetailEl = value; });
  defineRuntimeProperty("sceneLayerCountEl", () => busyTasks, (value) => { busyTasks = value; });
  defineRuntimeProperty("activeEffectFilter", () => busyActive, (value) => { busyActive = value; });
  defineRuntimeProperty("sceneResolutionEl", () => resumePlaybackAfterBusy, (value) => { resumePlaybackAfterBusy = value; });
  defineRuntimeProperty("sceneTitleEl", () => skipVideoWait, (value) => { skipVideoWait = value; });
  defineRuntimeProperty("sceneTotalTimeEl", () => sceneTotalTimeValue, (value) => { sceneTotalTimeValue = value; });
  defineRuntimeProperty("sceneFpsEl", () => waitNextFrame, (value) => { waitNextFrame = value; });
  defineRuntimeProperty("missingMediaList", () => audioTracks, (value) => { audioTracks = value; });
  defineRuntimeProperty("activeScene", () => scene, (value) => { scene = value; });
  defineRuntimeProperty("renderEngine", () => renderEngine, (value) => { renderEngine = value; });
  defineRuntimeProperty("audioElement", () => mainAudioEl, (value) => { mainAudioEl = value; });
  defineRuntimeProperty("activeChildNode", () => activeChildNodeValue, (value) => { activeChildNodeValue = value; });
  defineRuntimeProperty("isInstantMode", () => instantMode, (value) => { instantMode = value; });
  defineRuntimeProperty("activeMediaAsset", () => activeMediaAssetValue, (value) => { activeMediaAssetValue = value; });
  defineRuntimeProperty("activeEndMs", () => activeEndMsValue, (value) => { activeEndMsValue = value; });
  defineRuntimeProperty("playheadTimeMs", () => playheadMs, (value) => { playheadMs = value; });
  defineRuntimeProperty("lastFrameTimestamp", () => lastFrameTimestamp, (value) => { lastFrameTimestamp = value; });
  defineRuntimeProperty("pendingFrameData", () => pendingFrameDataValue, (value) => { pendingFrameDataValue = value; });
  defineRuntimeProperty("stageFitSize", () => stageFitSize, (value) => { stageFitSize = value; });
  defineRuntimeProperty("isDirty", () => dirty, (value) => { dirty = value; });
  defineRuntimeProperty("pendingLayerItem", () => pendingLayerItemValue, (value) => { pendingLayerItemValue = value; });
  defineRuntimeProperty("activeCurveSpec", () => activeCurveSpecValue, (value) => { activeCurveSpecValue = value; });
  defineRuntimeProperty("activeDeltaMs", () => activeDeltaMsValue, (value) => { activeDeltaMsValue = value; });
  defineRuntimeProperty("pendingPathCmds", () => pendingPathCmdsValue, (value) => { pendingPathCmdsValue = value; });
  defineRuntimeProperty("isPlayingState", () => playing, (value) => { playing = value; });
  defineRuntimeProperty("isLoopEnabled", () => loopEnabled, (value) => { loopEnabled = value; });
  defineRuntimeProperty("playheadTimeBadgeEl", () => mainAudioBlocked, (value) => { mainAudioBlocked = value; });
  defineRuntimeProperty("activeOffsetVec", () => activeOffsetVecValue, (value) => { activeOffsetVecValue = value; });
  defineRuntimeProperty("activeBoundsBox", () => activeBoundsBoxValue, (value) => { activeBoundsBoxValue = value; });
  defineRuntimeProperty("activeCodecInfo", () => performanceText, (value) => { performanceText = value; });
  defineRuntimeProperty("renderErrorCount", () => renderErrorCount, (value) => { renderErrorCount = value; });
  defineRuntimeProperty("timelineTracksEl", () => exportRunning, (value) => { exportRunning = value; });
  defineRuntimeProperty("timelineContentWidth", () => timelineContentWidthValue, (value) => { timelineContentWidthValue = value; });
  defineRuntimeProperty("timelinePixelsPerSec", () => timelinePixelsPerSecValue, (value) => { timelinePixelsPerSecValue = value; });
  defineRuntimeProperty("activeAudioTracks", () => exportStateText, (value) => { exportStateText = value; });
  defineRuntimeProperty("playheadLineEl", () => playheadLineValue, (value) => { playheadLineValue = value; });
  defineRuntimeProperty("audioPlaybackRate", () => audioRate, (value) => { audioRate = value; });
  defineRuntimeProperty("activeExportCfg", () => audioOffsetMs, (value) => { audioOffsetMs = value; });
  defineRuntimeProperty("effectIndexPromise", () => effectIndexPromise, (value) => { effectIndexPromise = value; });
  defineRuntimeProperty("sampleImageNames", () => sampleNames, (value) => { sampleNames = value; });
  defineRuntimeProperty("mediaUriMap", () => mediaChoiceByUri, (value) => { mediaChoiceByUri = value; });
  defineRuntimeProperty("activeAudioBufferMap", () => mediaElementCache, (value) => { mediaElementCache = value; });
  defineRuntimeProperty("layerTimeOffsetMs", () => sampleEntries, (value) => { sampleEntries = value; });
  defineRuntimeProperty("activeRateVal", () => mediaByName, (value) => { mediaByName = value; });
  defineRuntimeProperty("activePathCmds", () => mediaRegistry, (value) => { mediaRegistry = value; });
  defineRuntimeProperty("activeTargetRect", () => sceneMediaEntries, (value) => { sceneMediaEntries = value; });
  defineRuntimeProperty("pendingScaleVal", () => pendingScaleValValue, (value) => { pendingScaleValValue = value; });
  defineRuntimeProperty("pendingTexHandle", () => pendingTexHandleValue, (value) => { pendingTexHandleValue = value; });
  defineRuntimeProperty("activeColumnEl", () => activeColumnElValue, (value) => { activeColumnElValue = value; });
  defineRuntimeProperty("loadedSceneXmlText", () => loadedSceneXmlText, (value) => { loadedSceneXmlText = value; });
  defineRuntimeProperty("loadedSceneFilename", () => loadedSceneFilename, (value) => { loadedSceneFilename = value; });
  defineRuntimeProperty("activeCommitFn", () => activeCommitFnValue, (value) => { activeCommitFnValue = value; });
  defineRuntimeProperty("activeByteCount", () => activeByteCountValue, (value) => { activeByteCountValue = value; });
  registerRuntimeExports({
    pendingViewportBox: resolveSlotMediaName,
    syncRangeInputFill: syncRangeFill,
    activeHeightPx: activateTab,
    pendingSceneNode: placeLayerPane,
    appendLogMessage: appendLog,
    pendingKeyframeRec: startBusyTask,
    activeFooterEl: updateBusyTask,
    activeLayerCount: finishBusyTask,
    pendingScrollOffset: showBusyError,
    runBusyIndicatorTask: runWithBusyIndicator,
    pendingFrameTime: firstAudioInTimeMs,
    activeEffectSpec: firstAudioDurationMs,
    pendingZoomRatio: disposeAudioTracks,
    activeDirtyFlag: resolveLayerAudioSource,
    activeShaderProg: resolvePresetAudio,
    activeInputList: collectMediaLayers,
    activeEntryList: collectAudioLayers,
    activeToolbarEl: rebuildAudioTracks,
    activePassCount: isLayerMuted,
    activeActiveItem: audioTrackWindow,
    showRuntimeToast: syncAllAudio,
    activeDialogEl: seekMainAudioToPlayhead,
    pendingCurveSpec: setAudioRate,
    activeDockEl: updateSyncStatus,
    fitStageViewport: targetFps,
    pendingPitchFlag: setSampleEntries,
    pendingSourceVec: registerPackageMedia,
    activeTexHandle: clearPackageMedia,
    activeSliderEl: lookupMedia,
    pendingGroupNode: collectSceneMediaEntries,
    activeItemIndex: waitMediaReady,
    collectImageMediaMap: buildImageMediaMap,
    getPos: fitPreviewStage,
    pendingMatrixBuf: isVideoMedia,
    createMediaThumbnail,
    updateGroupBreadcrumbs: renderMediaSlots,
    bind: openMediaPicker
  });
  defineRuntimeProperty("audioSyncStatusEl", () => syncStateEl, (value) => { syncStateEl = value; });
}
