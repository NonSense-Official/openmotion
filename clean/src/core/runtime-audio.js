import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { evaluateChannel, EFFECT_PARAM_GLSL_TYPES } from './geometry.js';

export function initRuntimeAudio() {
  const state = sharedRuntimeState;
  const LABEL_WIDTH_PX = 112;
  const THUMB_WIDTH_PX = 26;
  const THUMB_HEIGHT_PX = 24;
  const KIND_COLORS = {
    image: { bg: "#1f6f9f", text: "#a6e3ff" },
    video: { bg: "#2d5fb0", text: "#b7d0ff" },
    audio: { bg: "#2a7a4b", text: "#a8f0c8" },
    text: { bg: "#7245a3", text: "#e2c6ff" },
    shape: { bg: "#3d4f9a", text: "#c1ceff" },
    camera: { bg: "#8c4414", text: "#ffd2b3" },
    embedScene: { bg: "#8a6a1f", text: "#ffe2a0" },
    default: { bg: "#3a3f55", text: "#c9cde0" }
  };

  let labelWidthPx = LABEL_WIDTH_PX;
  let liveThumbnails = [];
  let zoomLevel = 3;
  let autoFitZoom = false;
  let selectedLayerKey = null;
  let scrubbingRuler = false;
  let bookmarksMs = [];
  let bookmarkFlags = [];
  let lastThumbnailPaintAt = 0;
  let groupStack = [];
  let expandedGroupKeys = new Set();
  let liveInspectorBindings = [];
  let inspectedLayer = null;
  let inspectedLayerIndex = 0;

  function escapeHtml(value) {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value).replace(/[&<>"']/g, (character) => entities[character]);
  }

  function layerKey(layer, index) {
    return String(layer.id || index);
  }

  function pixelsPerMs() {
    return zoomLevel / 100;
  }

  function timelineBody() {
    return document.getElementById("timeline-body");
  }

  function isLayerHidden(layer) {
    return !!(state.renderEngine && state.renderEngine.hiddenLayers && state.renderEngine.hiddenLayers.has(layer.id));
  }

  function isGroupLayer(layer) {
    const tag = (layer && layer.tag || "").toLowerCase();
    return (tag === "embedscene" || tag === "group") && !!(layer && layer.scene) && Array.isArray(layer.scene.layers);
  }

  function colorForLayer(layer) {
    const fillType = (layer.fillType || "").toLowerCase();
    const tag = (layer.tag || "").toLowerCase();
    if (tag === "camera") return KIND_COLORS.camera;
    if (tag === "audio" || fillType === "audio") return KIND_COLORS.audio;
    if (fillType === "image" || fillType === "photo") return KIND_COLORS.image;
    if (fillType === "video") return KIND_COLORS.video;
    if (tag === "text") return KIND_COLORS.text;
    if (tag === "embedscene") return KIND_COLORS.embedScene;
    if (tag === "shape") return KIND_COLORS.shape;
    return KIND_COLORS.default;
  }

  function collectKeyframeTimes(layer, startMs, endMs) {
    const spanMs = Math.max(1, endMs - startMs);
    const times = new Set();
    const addChannel = (channel) => {
      if (!channel || !Array.isArray(channel.kfs)) return;
      for (const keyframe of channel.kfs) {
        if (Number.isFinite(keyframe.t)) times.add(Math.round(startMs + keyframe.t * spanMs));
      }
    };
    const transform = layer.transform || {};
    addChannel(transform.location);
    addChannel(transform.scale);
    addChannel(transform.rotation);
    addChannel(transform.opacity);
    addChannel(layer.size);
    addChannel(layer.startAngle);
    addChannel(layer.endAngle);
    for (const effect of layer.effects || []) {
      for (const param of effect.params || []) addChannel(param.channel);
    }
    return [...times].sort((a, b) => a - b);
  }

  function rgbaToHex(rgba) {
    const part = (value) => Math.max(0, Math.min(255, Math.round((Number(value) || 0) * 255))).toString(16).padStart(2, "0");
    return "#" + part(rgba[0]) + part(rgba[1]) + part(rgba[2]) + (rgba[3] === undefined ? "ff" : part(rgba[3]));
  }

  function thumbnailSource(layer) {
    const sourceName = layer.fillVideo || layer.fillImage || layer.src || "";
    if (sourceName && state.renderEngine && state.renderEngine.images && state.renderEngine.images.get) {
      const image = state.renderEngine.images.get(sourceName);
      if (image) return image;
    }
    if (sourceName) return "";
    if (layer.tag === "camera") return "camera";
    if (layer.tag === "text") return "text";
    if (isGroupLayer(layer)) return "group";
    if (layer.fillColor && layer.fillColor.length >= 3) return rgbaToHex(layer.fillColor);
    return "";
  }

  function paintThumbnail(canvas, source) {
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (typeof source === "string" && source !== "text" && source !== "group" && source !== "camera" && source.charAt(0) === "#") {
      ctx.fillStyle = source;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(255,255,255,.2)";
      ctx.strokeRect(2.5, 2.5, width - 5, height - 5);
      return;
    }
    if (source === "camera") {
      ctx.fillStyle = "#2d1607";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#ff9a3c";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(4, 7, 11, 10, 2); else ctx.rect(4, 7, 11, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, 9.5);
      ctx.lineTo(21, 7);
      ctx.lineTo(21, 17);
      ctx.lineTo(16, 14.5);
      ctx.closePath();
      ctx.fill();
      return;
    }
    if (source === "text" || source === "group") {
      ctx.fillStyle = "#1a1f2c";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#c8d0e8";
      ctx.font = "bold 12px ui-sans-serif, system-ui";
      ctx.textBaseline = "middle";
      ctx.fillText(source === "text" ? "T" : "es", source === "text" ? 9 : 6, height / 2 + 1);
      return;
    }
    if (!source || typeof source !== "object") {
      ctx.fillStyle = "#12151d";
      ctx.fillRect(0, 0, width, height);
      return;
    }
    const sourceWidth = source.videoWidth || source.naturalWidth || source.width || 0;
    const sourceHeight = source.videoHeight || source.naturalHeight || source.height || 0;
    if (!sourceWidth || !sourceHeight) {
      ctx.fillStyle = "#12151d";
      ctx.fillRect(0, 0, width, height);
      return;
    }
    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    const drawWidth = sourceWidth * scale;
    const drawHeight = sourceHeight * scale;
    try {
      ctx.drawImage(source, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    } catch {
      ctx.fillStyle = "#12151d";
      ctx.fillRect(0, 0, width, height);
    }
  }

  function repaintLiveThumbnails(force) {
    if (!liveThumbnails.length) return;
    const now = performance.now();
    if (!force && now - lastThumbnailPaintAt < 250) return;
    lastThumbnailPaintAt = now;
    for (const thumb of liveThumbnails) {
      if (thumb.canvas.isConnected) paintThumbnail(thumb.canvas, thumb.source);
    }
  }

  function renderAudioTrackRows() {
    const rowsEl = document.getElementById("audioRows");
    if (!rowsEl) return;
    rowsEl.innerHTML = "";

    const tracks = [];
    if (state.activeScene && state.activeScene.audio && state.activeScene.audio.length) {
      state.activeScene.audio.forEach((track, index) => {
        tracks.push({
          id: track.id || "audio-" + index,
          label: track.label || "Track Audio " + (index + 1),
          src: track.src,
          startTime: track.startTime,
          endTime: track.endTime,
          inTime: track.inTime || 0
        });
      });
    } else {
      tracks.push({
        id: "main-audio",
        label: "Audio utama",
        src: state.mainAudioUrl,
        startTime: 0,
        endTime: state.activeScene ? state.activeScene.totalTime : 0
      });
    }

    tracks.forEach((track, index) => {
      const resolved = state.resolveLayerAudioSource(track);
      const resolvedName = resolved.name;
      if (!state.chosenAudioByLayerId.has(track.id) && resolvedName) {
        state.chosenAudioByLayerId.set(track.id, resolvedName);
      }

      const row = document.createElement("div");
      row.className = "track";
      const head = document.createElement("div");
      head.className = "track-head";
      const badge = document.createElement("span");
      badge.className = "badge audio";
      badge.textContent = "Audio " + (index + 1);
      const title = document.createElement("strong");
      title.textContent = track.label;
      title.title = track.label;
      const time = document.createElement("span");
      time.className = "track-time";
      time.textContent = (track.startTime / 1000).toFixed(1) + "s - " + (track.endTime / 1000).toFixed(1) + "s";
      head.appendChild(badge);
      head.appendChild(title);
      head.appendChild(time);

      const picker = document.createElement("select");
      picker.setAttribute("aria-label", "File audio untuk track " + (index + 1));
      for (const option of state.audioFileOptions) {
        const optionEl = document.createElement("option");
        optionEl.value = option.name;
        optionEl.textContent = option.name;
        picker.appendChild(optionEl);
      }
      picker.value = state.chosenAudioByLayerId.get(track.id) || state.audioFileOptions[0]?.name || "";
      picker.addEventListener("change", () => {
        const chosenName = picker.value;
        state.chosenAudioByLayerId.set(track.id, chosenName);
        state.rebuildAudioTracks();
        state.syncAllAudio({ force: true });
        state.appendLogMessage("[AUDIO] Layer Audio " + (index + 1) + " (\"" + track.label + "\") menggunakan: " + chosenName);
      });

      const uploadLabel = document.createElement("label");
      uploadLabel.className = "btn sm";
      uploadLabel.innerHTML = state.iconMarkup.upload + "<span>Unggah audio baru</span>";
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "audio/*,video/*";
      fileInput.hidden = true;
      fileInput.addEventListener("change", (event) => {
        const file = event.target.files[0];
        event.target.value = "";
        if (!file) return;
        state.chosenAudioByLayerId.set(track.id, file.name);
        state.addAudioFile(file);
        state.appendLogMessage("[AUDIO] Layer Audio " + (index + 1) + " (\"" + track.label + "\") diganti file: " + file.name);
      });
      uploadLabel.appendChild(fileInput);

      row.appendChild(head);
      row.appendChild(picker);
      row.appendChild(uploadLabel);
      rowsEl.appendChild(row);
    });

    if (state.isSimpleMode) state.renderAudioSlots(tracks);
  }

  function setTimelineZoom(level, fromUser) {
    zoomLevel = Math.min(20, Math.max(0.2, level));
    if (fromUser) autoFitZoom = true;
    const zoomInput = document.getElementById("tl-zoom");
    zoomInput.value = String(zoomLevel);
    state.syncRangeFill(zoomInput);
    document.getElementById("tl-zoom-label").textContent = zoomLevel.toFixed(1) + "x";
    if (state.activeScene) state.renderTimeline();
  }

  function fitZoomToWidth() {
    const body = timelineBody();
    if (!state.activeScene || !body || body.clientWidth < 160) return false;
    const availablePx = body.clientWidth - labelWidthPx - 6;
    autoFitZoom = false;
    setTimelineZoom(availablePx / Math.max(1, state.activeScene.totalTime / 100), false);
    return true;
  }

  function refreshTimelineLayout(scrollToPlayhead) {
    if (!state.activeScene || !state.renderEngine) return;
    if (!autoFitZoom && fitZoomToWidth()) return;
    state.renderTimeline();
    if (scrollToPlayhead) scrollPlayheadIntoView();
  }

  function scrollPlayheadIntoView() {
    const body = timelineBody();
    if (!body || body.clientWidth < 40) return;
    const playheadPx = labelWidthPx + Math.round(state.playheadTimeMs * pixelsPerMs());
    const beforeView = playheadPx < body.scrollLeft + labelWidthPx;
    const afterView = playheadPx > body.scrollLeft + body.clientWidth - 16;
    if (beforeView || afterView) {
      body.scrollLeft = Math.max(0, playheadPx - labelWidthPx - 32);
    }
  }

  function currentSceneContext() {
    if (!state.activeScene) return { scene: null, layers: [], offsetMs: 0 };
    let offsetMs = 0;
    let scene = state.activeScene;
    for (const entry of groupStack) {
      offsetMs += entry.layer.startTime || 0;
      scene = entry.layer.scene;
      if (!scene) break;
    }
    return { scene, layers: (scene && scene.layers) || [], offsetMs };
  }

  function toggleAllGroups() {
    const groupKeys = currentSceneContext().layers
      .map((layer, index) => ({ layer, key: layerKey(layer, index) }))
      .filter((entry) => isGroupLayer(entry.layer))
      .map((entry) => entry.key);
    if (!groupKeys.length) return false;
    const shouldExpand = groupKeys.some((key) => !expandedGroupKeys.has(key));
    for (const key of groupKeys) {
      if (shouldExpand) expandedGroupKeys.add(key);
      else expandedGroupKeys.delete(key);
    }
    state.renderTimeline();
    return shouldExpand;
  }

  function updateGroupToggleButton(layers) {
    const button = document.getElementById("tl-groups");
    if (!button) return;
    const groups = (layers || []).filter(isGroupLayer);
    button.hidden = groups.length === 0;
    if (!groups.length) return;
    const allExpanded = groups.every((layer) => expandedGroupKeys.has(layerKey(layer, (layers || []).indexOf(layer))));
    button.textContent = allExpanded ? "Tutup Semua Grup" : "Buka Semua Grup";
    button.title = allExpanded
      ? "Kembali " + groups.length + " grup ke tampilan ringkas"
      : "Tampilkan isi " + groups.length + " grup sekaligus";
    button.classList.toggle("on", allExpanded);
  }

  function clearLayerInspector() {
    const info = document.getElementById("layer-info");
    if (info) info.innerHTML = "<div class=\"empty\">Ketuk blok layer untuk melihat detail dan preview medianya.</div>";
  }

  function toggleLayerVisibility(layer) {
    if (!state.renderEngine) return;
    if (!state.renderEngine.hiddenLayers) state.renderEngine.hiddenLayers = new Set();
    if (state.renderEngine.hiddenLayers.has(layer.id)) state.renderEngine.hiddenLayers.delete(layer.id);
    else state.renderEngine.hiddenLayers.add(layer.id);
    try {
      state.syncAllAudio();
    } catch {}
    state.renderTimeline();
    state.isDirty = true;
  }

  function selectLayer(layer, index) {
    selectedLayerKey = layer ? layerKey(layer, index) : null;
    if (state.renderEngine) state.renderEngine.debugSelectedLayerId = layer ? layer.id : null;
    document.querySelectorAll(".tl-block").forEach((el) => {
      el.classList.toggle("tl-selected", !!(selectedLayerKey && el.dataset.key === selectedLayerKey));
    });
    document.querySelectorAll(".tl-label").forEach((el) => {
      el.classList.toggle("sel", !!(selectedLayerKey && el.dataset.key === selectedLayerKey));
    });
    document.querySelectorAll(".st-row").forEach((el) => {
      el.classList.toggle("st-sel", !!(selectedLayerKey && el.dataset.key === selectedLayerKey));
    });
    if (layer) state.inspectLayerDetails(layer, index, layer.timelineOffsetMs || 0);
    else clearLayerInspector();
    state.isDirty = true;
    try {
      if (typeof window.mcOnLayerSelected === "function") window.mcOnLayerSelected(layer);
    } catch {}
  }

  function normalizeBookmarks() {
    bookmarksMs = [...new Set(bookmarksMs.map((value) => Math.round(Number(value) || 0)).filter((value) => value >= 0))]
      .sort((a, b) => a - b);
  }

  function loadBookmarksFromScene() {
    bookmarksMs = (state.activeScene && Array.isArray(state.activeScene.bookmarks) ? state.activeScene.bookmarks : []).slice();
    normalizeBookmarks();
  }

  function formatBookmarkTime(ms) {
    const seconds = ms / 1000;
    const minutes = Math.floor(seconds / 60);
    if (!minutes) return seconds.toFixed(2) + "s";
    return minutes + ":" + String(Math.floor(seconds % 60)).padStart(2, "0") + "." + String(Math.round((seconds % 1) * 100)).padStart(2, "0");
  }

  function toggleBookmarkAtPlayhead() {
    if (!state.activeScene) return false;
    const roundedMs = Math.round(state.playheadTimeMs);
    const existingIndex = bookmarksMs.findIndex((value) => Math.abs(value - roundedMs) < 60);
    if (existingIndex >= 0) bookmarksMs.splice(existingIndex, 1);
    else bookmarksMs.push(roundedMs);
    normalizeBookmarks();
    if (state.activeScene) state.activeScene.bookmarks = bookmarksMs.slice();
    renderBookmarkMarkers();
    state.appendLogMessage(existingIndex >= 0
      ? "[BOOKMARK] Penanda " + formatBookmarkTime(roundedMs) + " dihapus (" + bookmarksMs.length + " tersisa)."
      : "[BOOKMARK] Penanda " + formatBookmarkTime(roundedMs) + " dibuat (" + bookmarksMs.length + " total).");
    return true;
  }

  function navigationPoints(layer, includeStart) {
    const points = new Set([includeStart ? 0 : (state.activeScene.totalTime || 0)]);
    for (const bookmark of bookmarksMs) points.add(bookmark);
    const targetLayer = layer || (typeof state.currentLayer === "function" ? state.currentLayer() : null);
    if (targetLayer) {
      points.add(targetLayer.startTime || 0);
      if (targetLayer.endTime != null) points.add(targetLayer.endTime);
      const endMs = targetLayer.endTime != null ? targetLayer.endTime : state.activeScene.totalTime;
      for (const time of collectKeyframeTimes(targetLayer, targetLayer.startTime || 0, endMs)) points.add(time);
    } else if (state.activeScene.layers) {
      for (const sceneLayer of state.activeScene.layers) {
        points.add(sceneLayer.startTime || 0);
        if (sceneLayer.endTime != null) points.add(sceneLayer.endTime);
      }
    }
    return points;
  }

  function jumpPrevKeyframeOrBookmark(layer) {
    if (!state.activeScene) return false;
    const earlier = [...navigationPoints(layer, true)]
      .filter((point) => point < state.playheadTimeMs - 20)
      .sort((a, b) => b - a);
    state.seekTo(earlier.length ? earlier[0] : 0);
    scrollPlayheadIntoView();
    return true;
  }

  function jumpNextKeyframeOrBookmark(layer) {
    if (!state.activeScene) return false;
    const later = [...navigationPoints(layer, false)]
      .filter((point) => point > state.playheadTimeMs + 20)
      .sort((a, b) => a - b);
    state.seekTo(later.length ? later[0] : (state.activeScene.totalTime || 0));
    scrollPlayheadIntoView();
    return true;
  }

  function jumpKeyframeDirection(direction) {
    return direction > 0 ? jumpNextKeyframeOrBookmark() : jumpPrevKeyframeOrBookmark();
  }

  function renderBookmarkMarkers() {
    const ruler = document.getElementById("timeline-ruler");
    const tracksEl = document.getElementById("timeline-tracks");
    if (!ruler) return;
    ruler.querySelectorAll(".tl-bm-flag").forEach((el) => el.remove());
    if (tracksEl) tracksEl.querySelectorAll(".tl-bm-line").forEach((el) => el.remove());
    if (!state.activeScene) {
      bookmarkFlags = [];
      return;
    }
    const scale = pixelsPerMs();
    bookmarkFlags = [];
    for (const bookmarkMs of bookmarksMs) {
      const leftPx = labelWidthPx + Math.round(bookmarkMs * scale);
      const flag = document.createElement("button");
      flag.type = "button";
      flag.className = "tl-bm-flag";
      flag.style.left = leftPx + "px";
      flag.dataset.time = formatBookmarkTime(bookmarkMs);
      flag.dataset.ms = String(bookmarkMs);
      flag.title = "Ke " + formatBookmarkTime(bookmarkMs) + " - klik kanan untuk membuang penanda";
      flag.setAttribute("aria-label", flag.title);
      flag.addEventListener("click", (event) => {
        event.stopPropagation();
        state.seekTo(bookmarkMs);
        scrollPlayheadIntoView();
      });
      flag.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const index = bookmarksMs.indexOf(bookmarkMs);
        if (index >= 0) bookmarksMs.splice(index, 1);
        if (state.activeScene) state.activeScene.bookmarks = bookmarksMs.slice();
        renderBookmarkMarkers();
        state.appendLogMessage("[BOOKMARK] Penanda " + formatBookmarkTime(bookmarkMs) + " dihapus.");
      });
      ruler.appendChild(flag);
      bookmarkFlags.push(flag);

      if (tracksEl) {
        const line = document.createElement("div");
        line.className = "tl-bm-line";
        line.style.left = leftPx + "px";
        line.dataset.ms = String(bookmarkMs);
        tracksEl.appendChild(line);
      }
    }
    updateBookmarkActiveState();
    if (typeof window.mcOnBookmarksChanged === "function") {
      window.mcOnBookmarksChanged(bookmarksMs, state.playheadTimeMs);
    }
  }

  function updateBookmarkActiveState() {
    let hasNearBookmark = false;
    bookmarkFlags.forEach((flag, index) => {
      const bookmarkMs = bookmarksMs[index];
      const isActive = bookmarkMs !== undefined && Math.abs(bookmarkMs - state.playheadTimeMs) < 60;
      flag.classList.toggle("active", isActive);
      if (isActive) hasNearBookmark = true;
    });
    const tracksEl = document.getElementById("timeline-tracks");
    if (tracksEl) {
      tracksEl.querySelectorAll(".tl-bm-line").forEach((line) => {
        line.classList.toggle("active", Math.abs(Number(line.dataset.ms) - state.playheadTimeMs) < 60);
      });
    }
    if (typeof window.mcOnPlayheadBookmarkState === "function") {
      window.mcOnPlayheadBookmarkState(hasNearBookmark, state.playheadTimeMs);
    }
  }

  function renderWaveformSvgBars(layer, widthPx, heightPx) {
    const barSpacing = 4;
    const barWidth = 2.5;
    const count = Math.max(1, Math.floor(widthPx / barSpacing));
    const midY = heightPx / 2;
    const seedText = (layer.id || "") + (layer.label || "") + (layer.src || "");
    let hash = 0;
    for (let i = 0; i < seedText.length; i++) {
      hash = ((hash << 5) - hash) + seedText.charCodeAt(i);
      hash |= 0;
    }
    const bars = [];
    for (let i = 0; i < count; i++) {
      const x = i * barSpacing + 1;
      const progress = i / Math.max(1, count);
      let amplitude;
      if (layer.peaks && layer.peaks.length > 0) {
        const peakIndex = Math.floor(progress * layer.peaks.length);
        amplitude = Math.max(0.12, Math.min(1, layer.peaks[peakIndex] || 0.12));
      } else {
        const wave = Math.sin(progress * 18.0 + hash * 0.1) * 0.45
          + Math.cos(progress * 42.0 + hash * 0.05) * 0.35
          + Math.sin(progress * 90.0 + (i % 7)) * 0.2;
        const envelope = Math.sin(Math.min(1, Math.max(0, progress)) * Math.PI);
        amplitude = Math.min(1, Math.max(0.12, Math.abs(wave) * (0.4 + 0.6 * envelope)));
      }
      const barHeight = Math.max(3, Math.round(amplitude * (heightPx - 6)));
      const y = Math.round(midY - barHeight / 2);
      bars.push(`<rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="1.2" fill="#00ffa8" opacity="0.85" />`);
    }
    return bars.join("");
  }

  function decodeAudioPeaks(layer, url) {
    if (!url || layer.peaks) return;
    try {
      if (!window.__MC_AUDIO_CTX) {
        const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioContextCtor) window.__MC_AUDIO_CTX = new AudioContextCtor();
      }
      const audioContext = window.__MC_AUDIO_CTX;
      if (!audioContext) return;
      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((buffer) => audioContext.decodeAudioData(buffer))
        .then((audioBuffer) => {
          const samples = audioBuffer.getChannelData(0);
          const bucketCount = 120;
          const bucketSize = Math.floor(samples.length / bucketCount);
          const peaks = [];
          for (let i = 0; i < bucketCount; i++) {
            let sum = 0;
            for (let j = 0; j < bucketSize; j++) sum += Math.abs(samples[i * bucketSize + j]);
            peaks.push(Math.min(1, (sum / bucketSize) * 2.8));
          }
          layer.peaks = peaks;
          if (state.renderTimeline) state.renderTimeline();
        })
        .catch(() => {});
    } catch {}
  }

  function renderTimelineTracks() {
    const tracksEl = document.getElementById("timeline-tracks");
    const innerEl = document.getElementById("timeline-inner");
    const countEl = document.getElementById("layers-count");
    if (!tracksEl || !innerEl) return;

    renderSceneTree();
    tracksEl.innerHTML = "";
    const context = currentSceneContext();
    const layers = context.layers;
    if (!layers.length) {
      tracksEl.innerHTML = "<div class=\"empty\">Scene ini tidak punya layer.</div>";
      if (countEl) countEl.textContent = "";
      clearLayerInspector();
      return;
    }

    liveThumbnails = [];
    const totalMs = state.activeScene.totalTime || 1;
    if (countEl) {
      countEl.textContent = layers.length + " layer" + (groupStack.length ? " (scene " + groupStack.length + ")" : "");
    }
    if (state.renderEngine && !state.renderEngine.hiddenLayers) {
      state.renderEngine.hiddenLayers = new Set();
    }
    const scale = pixelsPerMs();
    const contentWidthPx = Math.max(160, Math.round(totalMs * scale));
    innerEl.style.width = labelWidthPx + contentWidthPx + "px";
    let selectedEntry = null;

    function attachDropHandlers(row, labelEl, block, thumb, layer) {
      const onDragOver = (event) => {
        if (!event || !event.dataTransfer || ![...event.dataTransfer.types].includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        row.classList.add("tl-drop");
      };
      const clearDrop = () => row.classList.remove("tl-drop");
      const onDrop = (event) => {
        clearDrop();
        state.inspectorToggleValue = 0;
        document.body.classList.remove("dragging");
        if (!event || !event.dataTransfer) return;
        const files = [...(event.dataTransfer.files || [])];
        if (!files.length || layer.fillType !== "media") return;
        const uri = layer.fillVideo || layer.fillImage;
        const slot = (state.activeScene.media || []).find((entry) => entry.uri === uri);
        if (!slot) return;
        event.preventDefault();
        event.stopPropagation();
        state.replaceLayerMedia(layer, files[0]);
      };
      for (const el of [row, labelEl, block, thumb]) {
        el.addEventListener("dragover", onDragOver);
        el.addEventListener("dragleave", clearDrop);
        el.addEventListener("drop", onDrop);
      }
    }

    function makeEdgeHandle(layer, offsetMs, className, side) {
      const handle = document.createElement("i");
      handle.className = "tl-edge " + className;
      handle.title = side === "r" ? "Geser akhir layer" : "Geser awal layer";
      handle.addEventListener("click", (event) => event.stopPropagation());
      handle.addEventListener("pointerdown", (event) => {
        if (event.button != null && event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        try { handle.setPointerCapture(event.pointerId); } catch {}
        const block = handle.parentElement;
        const snapshot = state.sceneSnapshot();
        const startX = event.clientX;
        const dragScale = pixelsPerMs();
        const originalStart = layer.startTime || 0;
        const originalEnd = layer.endTime != null ? layer.endTime : (state.activeScene.totalTime || 0);
        let moved = false;
        const paintLive = () => {
          block.style.left = Math.round((offsetMs + (layer.startTime || 0)) * dragScale) + "px";
          block.style.width = Math.max(4, Math.round(((layer.endTime || 0) - (layer.startTime || 0)) * dragScale)) + "px";
        };
        const onMove = (moveEvent) => {
          const deltaMs = (moveEvent.clientX - startX) / dragScale;
          moved = Math.abs(moveEvent.clientX - startX) > 2;
          if (side === "r") layer.endTime = Math.max(originalStart + 100, originalEnd + deltaMs);
          else layer.startTime = Math.max(0, Math.min(originalEnd - 100, originalStart + deltaMs));
          if (moved) paintLive();
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          if (!moved) {
            layer.startTime = originalStart;
            layer.endTime = originalEnd;
            return;
          }
          state.pushUndo(snapshot);
          state.isDirty = true;
          state.extendTimelineDuration(Math.max(layer.startTime || 0, layer.endTime || 0));
          state.appendLogMessage("[EDIT] Layer \"" + (layer.label || layer.id) + "\" durasi " + Math.round(originalStart) + "→" + Math.round(originalEnd) + " ms  (" + Math.round(layer.startTime) + "–" + Math.round(layer.endTime) + " ms)");
          state.renderTimeline();
          if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      }, { passive: false });
      return handle;
    }

    function attachBlockDrag(block, layer, offsetMs) {
      block.addEventListener("pointerdown", (event) => {
        if (event.button != null && event.button !== 0) return;
        if (event.target && event.target.classList && event.target.classList.contains("tl-edge")) return;
        const snapshot = state.sceneSnapshot();
        const startX = event.clientX;
        const dragScale = pixelsPerMs();
        const originalStart = layer.startTime || 0;
        const originalEnd = layer.endTime != null ? layer.endTime : (state.activeScene.totalTime || 0);
        let moved = false;
        const onMove = (moveEvent) => {
          const deltaPx = moveEvent.clientX - startX;
          if (!moved && Math.abs(deltaPx) < 5) return;
          moved = Math.abs(deltaPx) >= 5;
          if (!moved) return;
          const durationMs = originalEnd - originalStart;
          const nextStart = Math.max(0, originalStart + deltaPx / dragScale);
          layer.startTime = nextStart;
          layer.endTime = nextStart + durationMs;
          block.style.left = Math.round((offsetMs + nextStart) * dragScale) + "px";
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (!moved) return;
          state.pushUndo(snapshot);
          state.isDirty = true;
          state.extendTimelineDuration(Math.max(layer.startTime || 0, layer.endTime || 0));
          state.appendLogMessage("[EDIT] Layer \"" + (layer.label || layer.id) + "\" dipindah ke " + Math.round(layer.startTime) + " ms");
          state.renderTimeline();
          if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      }, { passive: false });
    }

    function attachLabelReorder(row, labelEl, layer) {
      labelEl.addEventListener("pointerdown", (event) => {
        if (event.button != null && event.button !== 0) return;
        if (event.target && event.target.closest && event.target.closest("button, .tl-thumb, .tl-edge")) return;
        const snapshot = state.sceneSnapshot();
        const startY = event.clientY;
        let active = false;
        const onMove = (moveEvent) => {
          const deltaY = moveEvent.clientY - startY;
          if (!active && Math.abs(deltaY) < 7) return;
          if (!active) {
            active = true;
            row.classList.add("tl-reorder");
            row.style.zIndex = "6";
          }
          row.style.transform = "translateY(" + deltaY + "px)";
        };
        const onUp = (upEvent) => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          row.classList.remove("tl-reorder");
          row.style.transform = "";
          row.style.zIndex = "";
          if (!active) return;
          const parentArray = state.findParentArray(layer);
          if (!parentArray || parentArray.length < 2) return;
          const siblingRows = [...document.querySelectorAll(".tl-track")]
            .filter((candidate) => candidate.layerRef && state.findParentArray(candidate.layerRef) === parentArray && candidate !== row);
          if (!siblingRows.length) return;
          let insertAt = 0;
          while (insertAt < siblingRows.length) {
            const rect = siblingRows[insertAt].getBoundingClientRect();
            if (upEvent.clientY < rect.top + rect.height / 2) break;
            insertAt++;
          }
          const domOrder = siblingRows.map((candidate) => candidate.layerRef);
          domOrder.splice(insertAt, 0, layer);
          const reordered = domOrder.slice().reverse().filter((entry) => parentArray.indexOf(entry) >= 0);
          for (const entry of parentArray) {
            if (reordered.indexOf(entry) < 0) reordered.push(entry);
          }
          if (reordered.length !== parentArray.length) return;
          const oldIndex = parentArray.indexOf(layer);
          const newIndex = reordered.indexOf(layer);
          if (oldIndex === newIndex) return;
          state.pushUndo(snapshot);
          parentArray.splice(0, parentArray.length, ...reordered);
          state.isDirty = true;
          state.appendLogMessage("[EDIT] Layer \"" + (layer.label || layer.id) + "\" urutan " + (oldIndex + 1) + " → " + (newIndex + 1));
          state.renderTimeline();
          if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      }, { passive: false });
    }

    function appendRow(layer, index, depth, offsetMs) {
      const key = layerKey(layer, index);
      const hidden = isLayerHidden(layer);
      const selected = key === selectedLayerKey;
      if (selected) selectedEntry = { layer, xmlIndex: index };
      layer.timelineOffsetMs = offsetMs;

      const absoluteStartMs = offsetMs + (layer.startTime || 0);
      const absoluteEndMs = offsetMs + (layer.endTime || totalMs);
      const durationMs = Math.max(0, absoluteEndMs - absoluteStartMs);
      const leftPx = Math.round(absoluteStartMs * scale);
      const widthPx = Math.max(4, Math.round(durationMs * scale));
      const colors = colorForLayer(layer);
      const background = depth > 0 ? colors.bg + "bb" : colors.bg;
      const displayName = layer.label || layer.id || "";

      const row = document.createElement("div");
      row.className = "tl-track" + (depth > 0 ? " tl-sub-track" : "");
      row.layerRef = layer;

      const labelEl = document.createElement("div");
      labelEl.className = "tl-label" + (hidden ? " tl-hidden" : "") + (selected ? " sel" : "") + (depth > 0 ? " tl-sub-label" : "");
      labelEl.dataset.key = key;
      labelEl.title = layer.label || layer.id || "Layer " + (index + 1);
      if (depth > 0) labelEl.style.paddingLeft = depth * 14 + "px";

      const eyeButton = document.createElement("button");
      eyeButton.type = "button";
      eyeButton.className = "tl-eye" + (hidden ? " off" : "");
      eyeButton.setAttribute("aria-label", hidden ? "Tampilkan layer" : "Sembunyikan layer");
      eyeButton.innerHTML = hidden ? state.iconMarkup.eyeOff : state.iconMarkup.eye;
      eyeButton.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleLayerVisibility(layer);
      });
      labelEl.appendChild(eyeButton);

      if (isGroupLayer(layer)) {
        const expanded = expandedGroupKeys.has(key);
        const chevron = document.createElement("button");
        chevron.type = "button";
        chevron.className = "tl-chev" + (expanded ? "" : " closed");
        chevron.textContent = expanded ? "▾" : "▸";
        chevron.title = expanded ? "Tutup isi grup" : "Lihat isi grup";
        chevron.setAttribute("aria-label", chevron.title);
        chevron.addEventListener("click", (event) => {
          event.stopPropagation();
          toggleGroupExpanded(key);
        });
        labelEl.appendChild(chevron);
      }

      const thumb = document.createElement("span");
      thumb.className = "tl-thumb";
      thumb.title = "Lihat isi layer di posisi ini";
      if (layer.tag === "audio") {
        thumb.innerHTML = `<img src="./icons/mc_audio.svg" style="width:18px;height:18px;filter:brightness(0) invert(1) drop-shadow(0 0 2px #00ffa8);" alt="Audio">`;
      } else {
        const canvas = document.createElement("canvas");
        canvas.width = THUMB_WIDTH_PX;
        canvas.height = THUMB_HEIGHT_PX;
        thumb.appendChild(canvas);
        const source = thumbnailSource(layer);
        paintThumbnail(canvas, source);
        if (source && typeof source === "object") {
          canvas.dataset.thumb = "live";
          liveThumbnails.push({ canvas, source });
        }
      }
      thumb.addEventListener("click", (event) => {
        event.stopPropagation();
        state.selectLayer(layer, index);
        state.seekTo(absoluteStartMs);
      });
      labelEl.appendChild(thumb);

      const nameEl = document.createElement("span");
      nameEl.textContent = layer.label || layer.id || "L" + (index + 1);
      labelEl.appendChild(nameEl);

      const canvasArea = document.createElement("div");
      canvasArea.className = "tl-canvas-area";
      canvasArea.style.width = contentWidthPx + "px";

      const block = document.createElement("div");
      block.className = "tl-block"
        + (hidden ? " tl-hidden-block" : "")
        + (selected ? " tl-selected" : "")
        + (depth > 0 ? " tl-sub-block" : "")
        + (layer.tag === "audio" ? " tl-audio-block" : "");
      block.dataset.key = key;
      block.style.cssText = "left:" + leftPx + "px;width:" + widthPx + "px;background:" + background + ";color:" + colors.text + ";";

      attachDropHandlers(row, labelEl, block, thumb, layer);

      if (layer.tag === "audio") {
        const durationSec = Math.max(0, ((layer.endTime || 0) - (layer.startTime || 0)) / 1000);
        const minutes = Math.floor(durationSec / 60);
        const seconds = Math.floor(durationSec % 60);
        const timeText = (minutes < 10 ? "0" : "") + minutes + ":" + (seconds < 10 ? "0" : "") + seconds;
        block.innerHTML = `
        <div class="tl-audio-header">
          <span class="tl-audio-title">${escapeHtml(background)}</span>
          <span class="tl-audio-dur">[${timeText}]</span>
        </div>
        <svg class="tl-audio-waveform-svg" viewBox="0 0 ${Math.max(50, widthPx)} 28" preserveAspectRatio="none">
          ${renderWaveformSvgBars(layer, Math.max(50, widthPx), 28)}
        </svg>
      `;
        block.title = `${background} [${timeText}]`;
        const resolved = state.resolveLayerAudioSource(layer);
        if (resolved.url && !layer.peaks) decodeAudioPeaks(layer, resolved.url);
      } else if (widthPx > 28) {
        block.textContent = displayName;
      } else {
        block.title = displayName;
      }

      const keyframeTimes = collectKeyframeTimes(layer, absoluteStartMs, absoluteEndMs);
      const shownKeyframes = keyframeTimes.length > 60
        ? keyframeTimes.filter((_, i) => i % Math.ceil(keyframeTimes.length / 60) === 0)
        : keyframeTimes;
      for (const keyframeMs of shownKeyframes) {
        const markerLeftPx = Math.round((keyframeMs - offsetMs) * scale) - leftPx;
        if (markerLeftPx < 0 || markerLeftPx > widthPx) continue;
        const marker = document.createElement("i");
        marker.className = "tl-kf" + (keyframeMs <= absoluteStartMs || keyframeMs >= absoluteEndMs ? " tl-kf-edge" : "");
        marker.style.left = markerLeftPx + "px";
        block.appendChild(marker);
      }

      block.appendChild(makeEdgeHandle(layer, offsetMs, "tl-edge-l", "l"));
      block.appendChild(makeEdgeHandle(layer, offsetMs, "tl-edge-r", "r"));
      attachBlockDrag(block, layer, offsetMs);
      attachLabelReorder(row, labelEl, layer);

      block.addEventListener("dblclick", (event) => {
        if (event.target && event.target.classList && event.target.classList.contains("tl-edge")) return;
        if (isGroupLayer(layer)) {
          event.preventDefault();
          enterGroupScene(layer);
        }
      });
      labelEl.addEventListener("dblclick", (event) => {
        if (event.target && event.target.closest && event.target.closest("button, .tl-thumb")) return;
        if (isGroupLayer(layer)) {
          event.preventDefault();
          enterGroupScene(layer);
        }
      });

      if (keyframeTimes.length) {
        block.title = displayName + " - " + keyframeTimes.length + " keyframe";
      }
      block.addEventListener("click", () => state.selectLayer(layer, index));
      labelEl.addEventListener("click", () => {
        state.selectLayer(layer, index);
        state.seekTo(absoluteStartMs);
      });

      canvasArea.appendChild(block);
      row.appendChild(labelEl);
      row.appendChild(canvasArea);
      tracksEl.appendChild(row);

      if (isGroupLayer(layer) && expandedGroupKeys.has(key)) {
        [...layer.scene.layers].reverse().forEach((child, reverseIndex) => {
          appendRow(child, layer.scene.layers.length - 1 - reverseIndex, depth + 1, absoluteStartMs);
        });
      }
    }

    [...layers].reverse().forEach((layer, reverseIndex) => {
      appendRow(layer, layers.length - 1 - reverseIndex, 0, context.offsetMs);
    });
    drawTimelineRuler();
    renderBookmarkMarkers();
    repaintLiveThumbnails();
    if (selectedEntry) state.inspectLayerDetails(selectedEntry.layer, selectedEntry.xmlIndex);
    else clearLayerInspector();
  }

  function rerenderTimeline() {
    state.renderTimeline();
  }

  function sceneBreadcrumbText() {
    const parts = [(state.activeScene && state.activeScene.title) || "Proyek"];
    for (const entry of groupStack) {
      parts.push(entry.layer.label || entry.layer.id || "Scene");
    }
    return parts.join(" › ");
  }

  function enterGroupScene(layer) {
    if (!layer || !layer.scene) return;
    layer.scene.displayName = layer.label || layer.id || "Scene";
    groupStack.push({ layer });
    rerenderTimeline();
  }

  function exitGroupScene() {
    if (!groupStack.length) return;
    groupStack.pop();
    rerenderTimeline();
  }

  function toggleGroupExpanded(key) {
    if (expandedGroupKeys.has(key)) expandedGroupKeys.delete(key);
    else expandedGroupKeys.add(key);
    state.renderTimeline();
  }

  function renderSceneTree() {
    const listEl = document.getElementById("scene-tree-list");
    const breadcrumbEl = document.getElementById("scene-tree-breadcrumb");
    const upButton = document.getElementById("scene-tree-up");
    if (!listEl || !breadcrumbEl || !upButton) return;

    breadcrumbEl.textContent = sceneBreadcrumbText();
    breadcrumbEl.title = breadcrumbEl.textContent;
    upButton.style.display = groupStack.length ? "" : "none";
    upButton.onclick = exitGroupScene;

    const panelEl = document.getElementById("scene-tree-panel");
    const context = currentSceneContext();
    const showPanel = groupStack.length > 0 || context.layers.some(isGroupLayer);
    if (panelEl) panelEl.style.display = showPanel ? "" : "none";
    updateGroupToggleButton(context.layers);
    listEl.innerHTML = "";

    if (!state.activeScene) {
      listEl.innerHTML = "<div class=\"st-empty\">Belum ada scene.</div>";
      return;
    }
    if (!context.layers.length) {
      listEl.innerHTML = "<div class=\"st-empty\">Scene ini tidak punya layer.</div>";
      return;
    }
    [...context.layers].reverse().forEach((layer, reverseIndex) => {
      appendSceneTreeRow(listEl, layer, context.offsetMs, 0, context.layers.length - 1 - reverseIndex);
    });
  }

  function appendSceneTreeRow(listEl, layer, offsetMs, depth, index) {
    const key = layerKey(layer, index);
    const absoluteStartMs = offsetMs + (layer.startTime || 0);
    layer.timelineOffsetMs = offsetMs;
    const group = isGroupLayer(layer);
    const hidden = isLayerHidden(layer);
    const expanded = expandedGroupKeys.has(key);

    const row = document.createElement("div");
    row.className = "st-row" + (depth > 0 ? " st-sub-row" : "") + (key === selectedLayerKey ? " st-sel" : "");
    row.dataset.key = key;
    for (let i = 0; i < depth; i++) {
      const indent = document.createElement("div");
      indent.className = "st-indent-line";
      row.appendChild(indent);
    }

    const chevron = document.createElement("button");
    chevron.type = "button";
    chevron.className = "st-chevron" + (group ? (expanded ? " open" : "") : " leaf");
    chevron.textContent = "▶";
    if (group) {
      chevron.title = expanded ? "Tutup isi scene" : "Lihat isi scene";
      chevron.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleGroupExpanded(key);
      });
    }
    row.appendChild(chevron);

    const icon = document.createElement("div");
    icon.className = "st-icon";
    icon.style.background = colorForLayer(layer).bg;
    row.appendChild(icon);

    const name = document.createElement("span");
    name.className = "st-name";
    name.textContent = layer.label || layer.id || "Layer " + (index + 1);
    name.title = name.textContent;
    row.appendChild(name);

    const tag = document.createElement("span");
    tag.className = "st-tag";
    tag.textContent = group ? "Scene " + layer.scene.layers.length : (layer.tag || layer.fillType || "?");
    row.appendChild(tag);

    if (group) {
      const openButton = document.createElement("button");
      openButton.type = "button";
      openButton.className = "st-open-btn";
      openButton.textContent = "Buka";
      openButton.title = "Masuk ke scene ini";
      openButton.addEventListener("click", (event) => {
        event.stopPropagation();
        enterGroupScene(layer);
      });
      row.appendChild(openButton);
    }

    const eyeButton = document.createElement("button");
    eyeButton.type = "button";
    eyeButton.className = "st-eye" + (hidden ? "" : " on");
    eyeButton.title = hidden ? "Tampilkan layer" : "Sembunyikan layer";
    eyeButton.innerHTML = hidden ? state.iconMarkup.eyeOff : state.iconMarkup.eye;
    eyeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleLayerVisibility(layer);
    });
    row.appendChild(eyeButton);

    row.addEventListener("click", () => {
      state.selectLayer(layer, index);
      state.seekTo(absoluteStartMs);
    });
    listEl.appendChild(row);

    if (group && expanded) {
      const children = layer.scene.layers;
      [...children].reverse().forEach((child, reverseIndex) => {
        appendSceneTreeRow(listEl, child, absoluteStartMs, depth + 1, children.length - 1 - reverseIndex);
      });
    }
  }

  function drawTimelineRuler() {
    const canvas = document.getElementById("timeline-ruler-canvas");
    if (!canvas || !state.activeScene) return;
    const totalMs = state.activeScene.totalTime || 1;
    const scale = pixelsPerMs();
    const widthPx = Math.max(160, Math.round(totalMs * scale));
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(widthPx * pixelRatio);
    canvas.height = Math.round(26 * pixelRatio);
    canvas.style.width = widthPx + "px";

    const ctx = canvas.getContext("2d");
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.fillStyle = "#0f1117";
    ctx.fillRect(0, 0, widthPx, 26);

    let stepMs = 30000;
    for (const candidate of [100, 200, 500, 1000, 2000, 5000, 10000, 30000]) {
      if (candidate * scale >= 48) {
        stepMs = candidate;
        break;
      }
    }
    ctx.font = "10px ui-monospace, Menlo, monospace";
    ctx.textBaseline = "top";
    for (let timeMs = 0; timeMs <= totalMs; timeMs += stepMs) {
      const x = Math.round(timeMs * scale);
      ctx.fillStyle = "#343b4d";
      ctx.fillRect(x, 16, 1, 10);
      ctx.fillStyle = "#8c93a7";
      const label = timeMs >= 60000
        ? Math.floor(timeMs / 60000) + "m" + String(Math.round((timeMs % 60000) / 1000)).padStart(2, "0") + "s"
        : (timeMs / 1000).toFixed(stepMs < 1000 ? 1 : 0) + "s";
      ctx.fillText(label, x + 3, 4);
    }
  }

  function updatePlayheadPosition() {
    if (!state.activeScene) return;
    const playheadEl = document.getElementById("tl-playhead");
    const capEl = document.getElementById("tl-cap");
    const body = timelineBody();
    if (!playheadEl || !capEl || !body) return;
    updateBookmarkActiveState();
    repaintLiveThumbnails();
    const leftPx = labelWidthPx + Math.round(state.playheadTimeMs * pixelsPerMs());
    playheadEl.style.left = leftPx + "px";
    capEl.style.left = leftPx + "px";
    if (state.isPlayingState && !scrubbingRuler) scrollPlayheadIntoView();
  }

  function collectLayerEffectSummaries(layer) {
    return (layer.effects || []).map((effect) => {
      const definition = state.effectDefinitionCache.get(effect.id) || null;
      let status = "";
      if (effect.hidden) status = "mati";
      else if (state.renderEngine && state.renderEngine.failedEffects && state.renderEngine.failedEffects.has(effect.id)) status = "dilewati";
      return {
        name: (definition && definition.name) || effect.shortId || String(effect.id).split(".").pop(),
        state: status,
        definition,
        params: effect.params || []
      };
    });
  }

  function describeEffectParam(param, definition, timeMs) {
    if (!param || !param.channel) return "";
    const paramDefinition = definition && definition.params.find((entry) => entry.id === param.id);
    const values = evaluateChannel(param.channel, timeMs);
    const dataType = param.dataType || (paramDefinition && paramDefinition.type) || "";
    let valueText;
    if (dataType === "color") {
      valueText = "#" + values.slice(0, 4)
        .map((value) => Math.round(Math.max(0, Math.min(255, value * 255))).toString(16).padStart(2, "0"))
        .join("");
    } else if (dataType === "bool") {
      valueText = values[0] >= 0.5 ? "ya" : "tidak";
    } else {
      valueText = values
        .filter((value) => Number.isFinite(value))
        .map((value) => Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(2))
        .join(", ");
    }
    return ((paramDefinition && paramDefinition.label) ? paramDefinition.label : param.id) + " " + valueText;
  }

  defineRuntimeProperty("labelWidthPx", () => labelWidthPx, (value) => { labelWidthPx = value; });
  defineRuntimeProperty("liveThumbnails", () => liveThumbnails, (value) => { liveThumbnails = value; });
  defineRuntimeProperty("timelineZoomLevel", () => zoomLevel, (value) => { zoomLevel = value; });
  defineRuntimeProperty("autoFitZoomEnabled", () => autoFitZoom, (value) => { autoFitZoom = value; });
  defineRuntimeProperty("selectedLayerKey", () => selectedLayerKey, (value) => { selectedLayerKey = value; });
  defineRuntimeProperty("isScrubbingRuler", () => scrubbingRuler, (value) => { scrubbingRuler = value; });
  defineRuntimeProperty("escapeHtml", () => escapeHtml, (value) => { escapeHtml = value; });
  defineRuntimeProperty("bookmarkList", () => bookmarksMs, (value) => { bookmarksMs = value; });
  defineRuntimeProperty("groupStack", () => groupStack, (value) => { groupStack = value; });
  defineRuntimeProperty("expandedGroupKeys", () => expandedGroupKeys, (value) => { expandedGroupKeys = value; });
  defineRuntimeProperty("liveInspectorBindings", () => liveInspectorBindings, (value) => { liveInspectorBindings = value; });
  defineRuntimeProperty("inspectedLayer", () => inspectedLayer, (value) => { inspectedLayer = value; });
  defineRuntimeProperty("inspectedLayerIndex", () => inspectedLayerIndex, (value) => { inspectedLayerIndex = value; });
  registerRuntimeExports({
    renderAudioTrackRows: renderAudioTrackRows,
    colorForLayer: colorForLayer,
    pixelsPerMs: pixelsPerMs,
    isLayerHidden,
    setTimelineZoom: setTimelineZoom,
    refreshTimelineLayout: refreshTimelineLayout,
    scrollPlayheadIntoView: scrollPlayheadIntoView,
    toggleAllGroups: toggleAllGroups,
    toggleLayerVisibility,
    selectLayer: selectLayer,
    normalizeBookmarks: normalizeBookmarks,
    loadBookmarksFromScene: loadBookmarksFromScene,
    toggleBookmarkAtPlayhead: toggleBookmarkAtPlayhead,
    jumpPrevKeyframeOrBookmark,
    jumpNextKeyframeOrBookmark,
    jumpKeyframeDirection: jumpKeyframeDirection,
    renderBookmarkMarkers: renderBookmarkMarkers,
    decodeAudioPeaks,
    renderTimeline: renderTimelineTracks,
    currentSceneContext: currentSceneContext,
    rerenderTimeline: rerenderTimeline,
    enterGroupScene,
    exitGroupScene: exitGroupScene,
    isGroupLayer: isGroupLayer,
    updatePlayheadPosition: updatePlayheadPosition,
    describeEffectParam: describeEffectParam,
    sceneBreadcrumbText
  });
  registerRuntimeExports({ collectLayerEffectSummaries });
}
