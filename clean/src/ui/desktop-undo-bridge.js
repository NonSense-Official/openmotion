import { registerRuntimeExports } from '../core/runtime-shared.js';
import { parseHexColor, createElasticEasing, SIMPLEX_PERM_TABLE, parseEasingExpression, resolveEasingFunction } from '../core/easing.js';
import { evaluateLayerGain, indexSceneHierarchy, formatRgbaString } from '../core/geometry.js';
import { WebGLRenderEngine, probeExportCapabilities } from '../effects/webgl-engine.js';
import { getActiveScene, groupStackRef, getRuntimeState } from '../core/engine-runtime.js';
import { assignInternalState, assignPublicApi } from '../core/state.js';

export function createDesktopUndoBridge(context) {
  const live = context.liveState;
  const undoStack = [];
  const redoStack = [];
  const forward = methodName => (...args) => live[methodName](...args);
  const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

  function sceneSnapshot() {
    const scene = getActiveScene();
    if (!scene) return null;
    try {
      return structuredClone(scene);
    } catch {
      try {
        return JSON.parse(JSON.stringify(scene));
      } catch {
        return null;
      }
    }
  }

  function pushUndo(snapshot) {
    if (!snapshot) return;
    undoStack.push(snapshot);
    if (undoStack.length > 60) undoStack.shift();
    redoStack.length = 0;
    live.mcScheduleSave();
  }

  function remapGroupStack() {
    if (!groupStackRef.value.length) return;
    const layersById = new Map();
    live.mcWalkScenes(getActiveScene(), scene => {
      for (const layer of scene.layers || []) layersById.set(layer.id, layer);
    });
    groupStackRef.value = groupStackRef.value
      .map(entry => {
        const layer = entry.layer && layersById.get(entry.layer.id);
        return layer ? { layer } : null;
      })
      .filter(Boolean);
    if (!groupStackRef.value.length) live.activeParamEntry();
  }

  function applySceneSnapshot(snapshot) {
    const scene = getActiveScene();
    if (!scene || !snapshot) return false;
    for (const key of Object.keys(scene)) delete scene[key];
    Object.assign(scene, snapshot);
    remapGroupStack();
    try { if (live.renderEngine) live.renderEngine.setScene(scene); } catch {}
    try { if (live.renderEngine) live.renderEngine.setImages(live.collectImageMediaMap()); } catch {}
    live.isDirty = true;
    try {
      live.renderTimeline();
      live.updateGroupBreadcrumbs();
      live.populateLayerSelector();
    } catch {}
    try { if (live.renderEngine) live.renderEngine.renderAt(live.playheadTimeMs); } catch {}
    live.mcScheduleSave();
    return true;
  }

  function findParentArray(layer) {
    const scene = getActiveScene();
    if (!layer || !scene) return null;
    let found = null;
    const visit = currentScene => {
      if (found || !currentScene || !currentScene.layers) return;
      if (currentScene.layers.includes(layer)) {
        found = currentScene.layers;
        return;
      }
      for (const child of currentScene.layers) {
        if (child.scene) visit(child.scene);
      }
    };
    visit(scene);
    return found;
  }

  function undoScene() {
    if (!undoStack.length) {
      live.appendLogMessage("[UNDO] tidak ada langkah untuk dibatalkan");
      return;
    }
    const current = sceneSnapshot();
    const previous = undoStack.pop();
    if (current) redoStack.push(current);
    applySceneSnapshot(previous);
    live.appendLogMessage("[UNDO] batalkan (" + undoStack.length + " tersisa)");
  }

  function redoScene() {
    if (!redoStack.length) {
      live.appendLogMessage("[REDO] tidak ada langkah untuk diulang");
      return;
    }
    const current = sceneSnapshot();
    const next = redoStack.pop();
    if (current) undoStack.push(current);
    applySceneSnapshot(next);
    live.appendLogMessage("[REDO] ulangi (" + redoStack.length + " tersisa)");
  }

  function bindUndoKeys() {
    window.addEventListener("keydown", event => {
      if (!event.ctrlKey && !event.metaKey) return;
      const key = (event.key || "").toLowerCase();
      if (key !== "z" && key !== "y") return;
      const target = event.target;
      const tagName = target && target.tagName;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(tagName) || (target && target.isContentEditable)) return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redoScene();
      else undoScene();
    });
  }

  function bindGlobalErrorLogging() {
    window.addEventListener("error", event => {
      if (!event || !event.message) return;
      live.appendLogMessage("[ERROR] " + event.message);
      live.pendingScrollOffset(event.message);
    });
    window.addEventListener("unhandledrejection", event => {
      const reason = event && event.reason;
      const message = reason && reason.message ? reason.message : String(reason);
      live.appendLogMessage("[ERROR] " + message);
      live.pendingScrollOffset(message);
    });
  }

  async function blobToDataUrl(blob) {
    const reader = new FileReader();
    const result = new Promise((resolve, reject) => {
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
    });
    reader.readAsDataURL(blob);
    return result;
  }

  async function fileFromMediaInput(input, fallbackName) {
    if (input instanceof File) return input;
    if (input instanceof Blob) {
      return new File([input], fallbackName, { type: input.type || "image/png" });
    }
    if (typeof input !== "string") return null;
    const response = await fetch(input);
    if (!input.startsWith("data:") && !input.startsWith("blob:") && !response.ok) {
      throw new Error("HTTP " + response.status + " fetching media URL");
    }
    const blob = await response.blob();
    return new File([blob], fallbackName, { type: blob.type || "image/png" });
  }

  function mediaPreviewUrl(fileName) {
    const element = live.activeAudioBufferMap.get(fileName) ||
      (live.renderEngine && live.renderEngine.images ? live.renderEngine.images.get(fileName) : null);
    if (!element) return "";
    try {
      if (element.tagName === "IMG" && element.src) return element.src;
      if (element.tagName === "VIDEO") {
        const canvas = document.createElement("canvas");
        canvas.width = element.videoWidth || 160;
        canvas.height = element.videoHeight || 90;
        const canvasContext = canvas.getContext("2d");
        if (canvasContext && element.readyState >= 2) {
          canvasContext.drawImage(element, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL("image/jpeg", 0.6);
        }
      }
    } catch {}
    return "";
  }

  const publicApi = {
    async waitReady(timeoutMs = 60000) {
      const startedAt = Date.now();
      while (live.activeEffectFilter) {
        if (Date.now() - startedAt > timeoutMs) throw new Error("Timeout waiting for player idle");
        await sleep(50);
      }
      return this.getState();
    },

    getState() {
      const scene = getActiveScene();
      return {
        isBusy: Boolean(live.activeEffectFilter),
        busyLabel: live.layerSelectEl ? live.layerSelectEl.textContent : "",
        busyDetail: live.sceneStatusEl ? live.sceneStatusEl.textContent : "",
        title: scene ? scene.title || live.loadedSceneFilename : "",
        width: scene ? scene.width : 0,
        height: scene ? scene.height : 0,
        durationMs: scene ? scene.totalTime : 0,
        fps: (scene && scene.fps) || 30,
        hasAudio: Boolean(live.audioElement && !live.playheadTimeBadgeEl),
        exporting: Boolean(live.timelineTracksEl),
        availableProjects: this.getAvailableProjects()
      };
    },

    stopDefaultLoad() {
      if (typeof live.activeParseFn === "function") live.activeParseFn();
      if (live.audioElement) {
        try { live.audioElement.pause(); } catch {}
        live.audioElement = null;
      }
      for (const kind of ["boot", "xml", "media", "fx", "video", "audio"]) {
        live.activeLayerCount(kind);
      }
      live.appendLogMessage("[MC] Default preset load cancelled for automation.");
    },

    async loadFont(name, source) {
      if (!name) throw new Error("Nama font tidak boleh kosong");
      let fontUrl;
      if (typeof source === "string") fontUrl = source;
      else if (source instanceof File || source instanceof Blob) fontUrl = URL.createObjectURL(source);
      else throw new Error("Sumber font tidak valid");

      const family = name.replace(/\.[^/.]+$/, "");
      const fontFace = new FontFace(family, 'url("' + fontUrl + '")');
      await fontFace.load();
      document.fonts.add(fontFace);
      if (live.renderEngine) {
        live.renderEngine.customFonts.set(family, family);
        live.renderEngine.customFonts.set(name, family);
        live.isDirty = true;
      }
      live.appendLogMessage('[FONT] Font kustom "' + family + '" berhasil dimuat.');
      return { success: true, family };
    },

    async loadPreset(source, option = null) {
      const landing = document.getElementById("mc-landing");
      if (landing) landing.remove();
      this.stopDefaultLoad();
      await this.waitReady();

      if (typeof source === "string") {
        const value = source.trim();
        const looksLikeXml = /\.xml$/i.test(value) || value.startsWith("blob:") || value.startsWith("data:");
        if (looksLikeXml) {
          const response = await fetch(value);
          if (!response.ok) throw new Error("HTTP " + response.status + " fetching XML");
          const xmlText = await response.text();
          await live.activeDepthLevel([new File([xmlText], "preset.xml", { type: "text/xml" })]);
        } else if (
          value.includes("drive.google.com") ||
          value.includes("/api/drive-xml") ||
          /^[a-zA-Z0-9_-]{25,50}$/.test(value)
        ) {
          await live.pendingDirtyFlag(value);
        } else {
          if (live.linkInputEl) live.linkInputEl.value = value;
          await live.activePassIndex(option, value);
        }
      } else if (source instanceof File) {
        await live.activeDepthLevel([source]);
      } else {
        throw new Error("Invalid preset source: must be URL string or File object");
      }
      await this.waitReady();
      return this.getState();
    },

    getAvailableProjects() {
      if (!live.layerInspectorEl || live.layerInspectorEl.options.length === 0) return [];
      return [...live.layerInspectorEl.options].map(option => ({
        name: option.value,
        title: option.textContent,
        selected: option.selected
      }));
    },

    async selectProject(projectName) {
      await this.waitReady();
      if (!live.linkInputEl.value) throw new Error("Belum ada link MotionCraft yang dimuat");
      live.layerInspectorEl.value = projectName;
      await live.activePassIndex(projectName);
      await this.waitReady();
      return this.getState();
    },

    getMediaSlots() {
      const scene = getActiveScene();
      if (!scene) return [];
      return (scene.media || [])
        .filter(item => {
          const type = (item.type || "").toLowerCase();
          if (type.startsWith("audio")) return false;
          return type.startsWith("image") || type.startsWith("video") || Boolean(item.uri);
        })
        .map((item, index) => {
          const fileName = live.mediaUriMap.get(item.uri) ||
            (live.sampleImageNames && live.sampleImageNames[0]) ||
            item.uri;
          return {
            index,
            id: item.uri || "slot-" + index,
            name: fileName,
            type: (item.type || "").toLowerCase().startsWith("video") ? "video" : "image",
            previewUrl: mediaPreviewUrl(fileName),
            isReplaceable: true
          };
        });
    },

    async applyMedia(slotReference, input) {
      await this.waitReady();
      if (!getActiveScene()) throw new Error("No scene loaded");
      const slots = this.getMediaSlots();
      const slot = typeof slotReference === "number"
        ? slots[slotReference]
        : slots.find(candidate => candidate.id === slotReference || candidate.name === slotReference);
      if (!slot) throw new Error('Slot media "' + slotReference + '" tidak ditemukan');

      const file = await fileFromMediaInput(input, slot.name);
      if (!file) throw new Error("Invalid media input");
      const mediaEntry = { name: file.name, src: URL.createObjectURL(file) };
      live.activeRateVal.set(file.name, mediaEntry);
      live.layerTimeOffsetMs.push(mediaEntry);
      if (!live.sampleImageNames.includes(file.name)) live.sampleImageNames.push(file.name);
      live.mediaUriMap.set(slot.id, file.name);

      await live.runBusyIndicatorTask("media:pick", "Memuat " + file.name + "…", async () => {
        await live.activeItemIndex(file.name);
        live.renderEngine.setImages(live.collectImageMediaMap());
        live.isDirty = true;
      });
      live.updateGroupBreadcrumbs();
      live.populateLayerSelector();
      await this.waitReady();
      return { success: true, slotId: slot.id };
    },

    async setAudio(input) {
      await this.waitReady();
      if (typeof input === "string") {
        const value = input.trim();
        if (value.includes("tiktok.com") || value.includes("/api/tiktok")) {
          live.tiktokLinkInputEl.value = value;
          await live.loadTikTokMedia();
        } else if (value.includes("drive.google.com") || value.includes("/api/drive-media")) {
          live.driveLinkInputEl.value = value;
          await live.loadDriveMedia();
        } else {
          live.loadPresetFromUrl(value, value.split("/").pop());
        }
      } else if (input instanceof File || input instanceof Blob) {
        const url = URL.createObjectURL(input);
        const name = input.name || "custom-audio.mp3";
        live.mediaSlotListEl.push({ name, src: url });
        live.uploadedFileUrlMap.set(name, url);
        live.loadPresetFromUrl(url, name);
      } else {
        throw new Error("Invalid audio input");
      }
      await this.waitReady();
      return { success: true, audioSrc: live.activeCursorPos };
    },

    $e: [],
    onLog(listener) {
      if (typeof listener === "function") this.$e.push(listener);
    },

    getRenderProgress() {
      const summary = {
        status: live.activeAudioTracks,
        error: live.playheadLineEl || null,
        statsText: live.audioTrackListEl ? live.audioTrackListEl.textContent : ""
      };
      if (!live.timelineTracksEl) {
        return {
          exporting: false,
          progressPct: live.activeAudioTracks === "success" ? 100 : 0,
          currentFrame: 0,
          totalFrames: 0,
          phase: live.activeAudioTracks === "idle" ? "idle" : live.activeAudioTracks,
          ...summary
        };
      }
      const totalFrames = Number(live.playbackRafId.max) || 1;
      const currentFrame = Number(live.playbackRafId.value) || 0;
      return {
        exporting: true,
        phase: "running",
        progressPct: Math.min(100, Math.round(currentFrame / totalFrames * 100)),
        currentFrame,
        totalFrames,
        ...summary
      };
    },

    async checkExportSupport(options = {}) {
      const scene = getActiveScene();
      const aspectRatio = scene && scene.height ? scene.width / scene.height : 1;
      const requestedSize = options.resolution || 720;
      const height = aspectRatio < 1 ? Math.round(requestedSize / aspectRatio) : requestedSize;
      const width = Math.round(height * aspectRatio);
      const needAudio = options.needAudio !== undefined
        ? Boolean(options.needAudio)
        : Boolean(live.missingMediaList.length > 0 || live.activeCursorPos);
      return probeExportCapabilities({
        width,
        height,
        bitrate: options.bitrate || 6000000,
        fps: options.fps || 30,
        needAudio
      });
    },

    cancelRender() {
      if (!live.timelineTracksEl) return false;
      live.timelineContentWidth = true;
      if (live.exportStatusTextEl) live.exportStatusTextEl.click();
      live.appendLogMessage("[MC] Rendering video dibatalkan via API window.MC.cancelRender()");
      return true;
    },

    async renderVideo(options = {}) {
      await this.waitReady();
      const scene = getActiveScene();
      if (!scene) throw new Error("No scene loaded");
      const resolution = options.resolution || 720;
      const fps = options.fps || 30;
      const quality = typeof options.quality === "number"
        ? Math.min(2, Math.max(0.04, options.quality))
        : options.quality === "high" ? 0.12
        : options.quality === "low" ? 0.04
        : 0.08;
      live.exportDialogEl.value = String(resolution);
      live.exportProgressEl.value = String(fps);
      live.exportCancelBtn.value = String(quality);

      const onProgress = typeof options.onProgress === "function" ? options.onProgress : null;
      const renderPromise = live.pendingShapeDef();
      while (live.timelineTracksEl) {
        if (onProgress) {
          try { onProgress(this.getRenderProgress()); } catch {}
        }
        await sleep(100);
      }
      await renderPromise;
      if (live.activeAudioTracks === "cancelled") {
        throw new Error("Render video dibatalkan oleh pengguna/skrip");
      }
      if (live.activeAudioTracks === "failed") {
        throw new Error(live.playheadLineEl || "Render video gagal");
      }
      if (live.activeAudioTracks !== "success" || !live.timelinePixelsPerSec) {
        throw new Error("Render video gagal: status " + live.activeAudioTracks);
      }

      const blob = await (await fetch(live.timelinePixelsPerSec)).blob();
      const result = {
        success: true,
        durationSec: scene.totalTime / 1000,
        blobUrl: live.timelinePixelsPerSec,
        base64: await blobToDataUrl(blob),
        sizeBytes: blob.size,
        type: blob.type
      };
      if (onProgress) {
        try {
          onProgress({
            exporting: false,
            progressPct: 100,
            statsText: live.audioTrackListEl ? live.audioTrackListEl.textContent : ""
          });
        } catch {}
      }
      return result;
    }
  };

  function setCanvasDimension(axis, value) {
    const scene = getActiveScene();
    if (!scene) return;
    const rounded = Math.round(value);
    if (axis === "width") {
      scene.width = rounded;
      scene.exportWidth = rounded;
      if (live.stageCanvasEl) live.stageCanvasEl.width = rounded;
      if (live.renderEngine && typeof live.renderEngine.setResolution === "function") {
        live.renderEngine.setResolution(scene.height || 720);
      }
    } else {
      scene.height = rounded;
      scene.exportHeight = rounded;
      if (live.stageCanvasEl) live.stageCanvasEl.height = rounded;
      if (live.renderEngine && typeof live.renderEngine.setResolution === "function") {
        live.renderEngine.setResolution(rounded);
      }
    }
  }

  function canvasDimension(axis) {
    const scene = getActiveScene();
    if (scene) return axis === "width" ? scene.width : scene.height;
    if (!live.stageCanvasEl) return 0;
    return axis === "width" ? live.stageCanvasEl.width : live.stageCanvasEl.height;
  }

  function syncBookmarksToScene() {
    live.syncBookmarkList();
    live.isDirty = true;
    const scene = getActiveScene();
    if (scene) scene.bookmarks = live.bookmarkList.slice();
    live.refreshBookmarkIndicators();
  }

  function addAudioLayer(file, optionalName, optionalDurationMs) {
    if (!file) return;
    const snapshot = sceneSnapshot();
    const audioId = "audio_" + Date.now().toString(36);
    let audioUrl = "";
    let audioName = "";
    if (typeof file === "string") {
      audioUrl = file;
      audioName = optionalName || file.split("/").pop().replace(/\.[^/.]+$/, "") || "Audio";
    } else if (file.url) {
      audioUrl = file.url;
      audioName = file.name || optionalName || "Audio";
    } else if (file instanceof Blob || file instanceof File) {
      audioUrl = URL.createObjectURL(file);
      audioName = file.name || optionalName || "Audio";
    } else {
      return;
    }

    live.uploadedFileUrlMap.set(audioName, audioUrl);
    live.uploadedFileUrlMap.set(audioUrl, audioUrl);
    live.mediaSlotListEl.push({ name: audioName, src: audioUrl });
    live.pendingBlendSpec.set(audioId, audioName);

    const commitLayer = durationMs => {
      const startTime = live.playheadTimeMs || 0;
      const layer = {
        id: audioId,
        tag: "audio",
        label: audioName.replace(/\.[^/.]+$/, "") || "Audio",
        src: audioUrl,
        startTime,
        endTime: startTime + (durationMs || 5000),
        inTime: 0,
        outTime: durationMs || 5000,
        speed: 1,
        gain: { value: [1], kfs: [] },
        transform: {
          location: { value: [0, 0, 0], kfs: [] },
          scale: { value: [1, 1], kfs: [] },
          rotation: { value: [0], kfs: [] },
          opacity: { value: [1], kfs: [] }
        },
        effects: []
      };
      const scene = getActiveScene();
      if (!scene || !scene.layers) return;
      scene.layers.push(layer);
      if (snapshot) pushUndo(snapshot);
      live.isDirty = true;
      if (scene.totalTime < layer.endTime) scene.totalTime = layer.endTime;
      try { live.activeToolbarEl(); } catch {}
      try { live.showRuntimeToast({ force: true }); } catch {}
      if (live.renderTimeline) live.renderTimeline();
      if (live.activeSlotIndex) live.activeSlotIndex(layer);
      if (live.renderEngine && live.renderEngine.renderAt) {
        live.renderEngine.renderAt(live.playheadTimeMs);
      }
      live.decodeAudioPeaks(layer, audioUrl);
      live.appendLogMessage("[AUDIO] Layer audio ditambahkan: " + audioName);
    };

    if (optionalDurationMs && optionalDurationMs > 0) {
      commitLayer(optionalDurationMs);
      return;
    }
    const probe = new Audio(audioUrl);
    probe.addEventListener("loadedmetadata", () => {
      const seconds = probe.duration && !isNaN(probe.duration) ? probe.duration : 5;
      commitLayer(Math.round(seconds * 1000));
    });
    probe.addEventListener("error", () => commitLayer(5000));
  }

  function setAudioGain(layer, gainValue) {
    if (!layer) return;
    const gain = Math.max(0, Number(gainValue) || 0);
    if (layer.gain && Array.isArray(layer.gain.value)) layer.gain.value[0] = gain;
    else layer.gain = { value: [gain], kfs: [] };
    layer.userTouched = true;

    for (const track of live.missingMediaList) {
      if (track.layer !== layer && track.id !== layer.id) continue;
      const fallbackVolume = Math.max(0, Math.min(1, gain));
      if (!track.gainNode) {
        track.el.volume = fallbackVolume;
        continue;
      }
      try {
        if (window.__MC_AUDIO_CTX && window.__MC_AUDIO_CTX.state === "suspended") {
          window.__MC_AUDIO_CTX.resume();
        }
        track.gainNode.gain.value = gain;
        track.el.volume = 1;
      } catch {
        track.el.volume = fallbackVolume;
      }
    }
    live.isDirty = true;
  }

  async function exportFrameSequence(onProgress, isCancelled) {
    const scene = getActiveScene();
    if (!live.renderEngine || !scene) return null;
    const totalMs = scene.totalTime || 0;
    const fps = live.activeRowIndex() || 30;
    const stepMs = 1000 / fps;
    const frameCount = Math.max(1, Math.round(totalMs / stepMs));
    const entries = [];
    const originalPlayhead = live.playheadTimeMs;
    const cancelled = isCancelled || (() => live.timelineContentWidth);
    try {
      live.renderEngine.setMediaMode("export");
      for (let index = 0; index < frameCount; index++) {
        if (cancelled()) break;
        live.renderEngine.renderAt(Math.min(totalMs, index * stepMs));
        const canvas = live.stageCanvasEl || document.getElementById("view");
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        entries.push({
          name: "frame_" + String(index + 1).padStart(5, "0") + ".png",
          data: new Uint8Array(await blob.arrayBuffer())
        });
        if (onProgress) {
          onProgress({
            frame: index + 1,
            total: frameCount,
            pct: Math.round((index + 1) / frameCount * 100)
          });
        }
      }
    } finally {
      live.renderEngine.setMediaMode("preview");
      live.renderEngine.renderAt(originalPlayhead);
    }
    if (!entries.length || cancelled()) return null;
    return buildStoredZip(entries);
  }

  function buildStoredZip(entries) {
    const crcTable = new Uint32Array(256);
    for (let index = 0; index < 256; index++) {
      let value = index;
      for (let bit = 0; bit < 8; bit++) {
        value = (value & 1) ? (0xEDB88320 ^ (value >>> 1)) : (value >>> 1);
      }
      crcTable[index] = value;
    }
    const checksum = bytes => {
      let value = -1;
      for (let index = 0; index < bytes.length; index++) {
        value = (value >>> 8) ^ crcTable[(value ^ bytes[index]) & 0xFF];
      }
      return (value ^ -1) >>> 0;
    };

    let totalSize = 22;
    for (const entry of entries) {
      totalSize += 30 + entry.name.length + entry.data.length + 46 + entry.name.length;
    }
    const buffer = new Uint8Array(totalSize);
    const view = new DataView(buffer.buffer);
    const centralRecords = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = new TextEncoder().encode(entry.name);
      const crc = checksum(entry.data);
      centralRecords.push({ offset, nameBytes, size: entry.data.length, crc });
      view.setUint32(offset, 0x04034b50, true);
      view.setUint16(offset + 4, 20, true);
      view.setUint32(offset + 14, crc, true);
      view.setUint32(offset + 18, entry.data.length, true);
      view.setUint32(offset + 22, entry.data.length, true);
      view.setUint16(offset + 26, nameBytes.length, true);
      buffer.set(nameBytes, offset + 30);
      offset += 30 + nameBytes.length;
      buffer.set(entry.data, offset);
      offset += entry.data.length;
    }

    const centralStart = offset;
    for (const record of centralRecords) {
      view.setUint32(offset, 0x02014b50, true);
      view.setUint16(offset + 4, 20, true);
      view.setUint16(offset + 6, 20, true);
      view.setUint32(offset + 16, record.crc, true);
      view.setUint32(offset + 20, record.size, true);
      view.setUint32(offset + 24, record.size, true);
      view.setUint16(offset + 28, record.nameBytes.length, true);
      view.setUint32(offset + 42, record.offset, true);
      buffer.set(record.nameBytes, offset + 46);
      offset += 46 + record.nameBytes.length;
    }

    view.setUint32(offset, 0x06054b50, true);
    view.setUint16(offset + 8, centralRecords.length, true);
    view.setUint16(offset + 10, centralRecords.length, true);
    view.setUint32(offset + 12, offset - centralStart, true);
    view.setUint32(offset + 16, centralStart, true);
    offset += 22;
    return new Blob([buffer.subarray(0, offset)], { type: "application/zip" });
  }

  const internalState = {
    get activeScene() { return getActiveScene(); },
    get renderEngine() { return live.renderEngine; },
    get canvasWidth() { return canvasDimension("width"); },
    set canvasWidth(value) { setCanvasDimension("width", value); },
    get canvasHeight() { return canvasDimension("height"); },
    set canvasHeight(value) { setCanvasDimension("height", value); },
    get playheadTimeMs() { return live.playheadTimeMs; },
    set playheadTimeMs(value) {
      live.playheadTimeMs = value;
      live.isDirty = true;
      if (typeof live.updatePlayheadCursor === "function") live.updatePlayheadCursor(live.playheadTimeMs);
      if (typeof live.activeButtonEl === "function") live.activeButtonEl();
      if (typeof window.mcOnTimeUpdate === "function") {
        const scene = getActiveScene();
        window.mcOnTimeUpdate(live.playheadTimeMs, scene ? scene.totalTime : 0, scene ? scene.fps || 30 : 30);
      }
    },
    get isDirty() { return live.isDirty; },
    set isDirty(value) { live.isDirty = value; },
    get mcMulti() { return live.mcMulti; },
    sceneSnapshot,
    undoScene,
    redoScene,
    pushUndo,
    applySceneSnapshot,
    parseHexColor,
    formatRgbaString,
    mcHexFrom: forward("mcHexFrom"),
    mcLayerCur: forward("mcLayerCur"),
    mcPropsRefresh: forward("mcPropsRefresh"),
    mcSetKeyable: forward("mcSetKeyable"),
    parseEasingExpression,
    resolveEasingFunction,
    appendLogMessage: forward("appendLogMessage"),
    renderTimeline: forward("renderTimeline"),
    refreshInspector: forward("activeToolbarEl"),
    findParentArray,
    mcId: forward("mcId"),
    mcMeta: forward("mcMeta"),
    mcParseLayer: forward("mcParseLayer"),
    mcAddLayer: forward("mcAddLayer"),
    mcTransformXml: forward("mcTransformXml"),
    mcInitMediaInContext: forward("mcInitMediaInContext"),
    mcScheduleSave: forward("mcScheduleSave"),
    selectLayer: layer => live.activeSlotIndex(layer),
    deselectLayer: () => live.activeSlotIndex(null),
    get isPlaying() { return live.isPlayingState; },
    togglePlay: () => live.activeColorRgba(!live.isPlayingState),
    play: () => live.activeColorRgba(true),
    pause: () => live.activeColorRgba(false),
    seek: timeMs => live.seekPlayheadMs(timeMs),
    splitLayerAt: forward("splitLayerAt"),
    deleteLayer: forward("deleteLayer"),
    duplicateLayer: forward("duplicateLayer"),
    mcAddMediaFile: file => live.mcAddMediaFile(file),
    mcAddNull: () => live.mcAddNull(),
    mcAddCamera: () => live.mcAddCamera(),
    setCameraViewEnabled: enabled => {
      if (!live.renderEngine) return;
      live.renderEngine.cameraViewEnabled = Boolean(enabled);
      live.isDirty = true;
      if (live.renderEngine.renderAt) live.renderEngine.renderAt(live.playheadTimeMs);
    },
    mcAddGroup: () => live.mcAddGroup(),
    resolveHierarchy: scene => indexSceneHierarchy(scene || getActiveScene()),
    setLayerParent: (layer, parentId) => {
      if (!layer) return;
      const snapshot = sceneSnapshot();
      layer.parentId = parentId || "";
      if (getActiveScene()) indexSceneHierarchy(getActiveScene());
      if (snapshot) pushUndo(snapshot);
      live.isDirty = true;
      if (live.renderEngine && live.renderEngine.renderAt) {
        live.renderEngine.renderAt(live.playheadTimeMs);
      }
      if (typeof live.mcScheduleSave === "function") live.mcScheduleSave();
    },
    mcCopyLayers: layers => live.mcCopyLayers(layers),
    mcPasteLayers: () => live.mcPasteLayers(),
    mcCopyStyle: layer => live.mcCopyStyle(layer),
    mcPasteStyle: options => live.mcPasteStyle(options),
    mcMultiSelectAll: () => live.mcMultiSelectAll(),
    mcTrimSide: forward("mcTrimSide"),
    mcSetLayerSpeed: forward("mcSetLayerSpeed"),
    mcRetime: forward("mcRetime"),
    mcToggleFreezeFrame: forward("mcToggleFreezeFrame"),
    mcToggleReverse: forward("mcToggleReverse"),
    mcSetSpeedCurve: forward("mcSetSpeedCurve"),
    mcMuteToggle: forward("mcMuteToggle"),
    mcOpenTextDlg: forward("mcOpenTextDlg"),
    get bookmarks() { return live.bookmarkList; },
    addBookmark: timeMs => {
      live.bookmarkList.push(timeMs);
      syncBookmarksToScene();
    },
    removeBookmark: timeMs => {
      live.bookmarkList = live.bookmarkList.filter(bookmark => Math.abs(bookmark - timeMs) > 100);
      syncBookmarksToScene();
    },
    toggleBookmark: () => live.activeMatrixBuf(),
    jumpPrevKeyframeOrBookmark: forward("jumpPrevKeyframeOrBookmark"),
    jumpNextKeyframeOrBookmark: forward("jumpNextKeyframeOrBookmark"),
    mcMultiGroup: mode => live.mcMultiGroup(mode),
    mcUngroup: layer => live.mcUngroup(layer),
    mcEnterGroup: layer => live.mcEnterGroup(layer),
    mcExitGroup: () => live.mcExitGroup(),
    mcMultiToggle: id => live.mcMultiToggle(id),
    mcMultiClear: () => live.mcMultiClear(),
    mcMultiIds: () => live.mcMultiIds(),
    mcMultiDelete: () => live.mcMultiDelete(),
    mcMultiAlignScreen: mode => live.mcMultiAlignScreen(mode),
    mcMultiAlignTimeline: mode => live.mcMultiAlignTimeline(mode),
    mcMultiTrimLeft: () => live.mcTrimSide("l"),
    mcMultiTrimRight: () => live.mcTrimSide("r"),
    mcMultiSplit: () => live.splitLayerAt(),
    isGroup: layer => live.isGroupContainerLayer(layer),
    get groupStack() { return groupStackRef.value; },
    stepFrame: frameDelta => {
      const scene = getActiveScene();
      const fps = scene ? scene.fps || 30 : 30;
      const target = live.playheadTimeMs + frameDelta * 1000 / fps;
      live.seekPlayheadMs(Math.max(0, Math.min(scene ? scene.totalTime : 0, target)));
    },
    buildTimeline: () => { try { live.pendingParamEntry(); } catch {} },
    fitCanvas: () => { try { live.getPos(); } catch {} },
    refreshScene: () => { try { live.initSceneMediaElements(); } catch {} },
    mcSerializeScene: () => {
      try { return live.mcSerializeScene(); } catch { return ""; }
    },
    mcOpenProject: id => live.mcOpenProject(id),
    mcProjectXml: config => live.mcProjectXml(config),
    mcNewId: () => live.mcNewId(),
    mcSaveProject: () => live.mcSaveProject(),
    openEffectPicker: layer => live.openAddEffectModal(layer, 0, 0),
    addAudioLayer,
    mcSetAudioGain: setAudioGain,
    replaceMediaForLayer: (layer, file) => live.replaceMediaForLayer(layer, file),
    get mcProjectId() { return live.mcProjectId; },
    set mcProjectId(value) { live.mcProjectId = value; },
    startVideoExport: async (options = {}) => {
      const fields = [
        ["resolution", "expRes"],
        ["fps", "expFps"],
        ["bitrate", "expBitrate"],
        ["codec", "expCodec"]
      ];
      for (const [optionName, elementId] of fields) {
        if (options[optionName] == null) continue;
        if (optionName !== "bitrate" && !options[optionName]) continue;
        const element = document.getElementById(elementId);
        if (element) element.value = String(options[optionName]);
      }
      return live.pendingShapeDef();
    },
    cancelVideoExport: () => {
      live.timelineContentWidth = true;
      const cancelButton = document.getElementById("expCancel");
      if (cancelButton) cancelButton.click();
    },
    exportCurrentFrameBlob: async () => {
      if (!live.renderEngine) return null;
      live.renderEngine.renderAt(live.playheadTimeMs);
      const canvas = live.stageCanvasEl || document.getElementById("view");
      if (!canvas) return null;
      return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    },
    exportImageSequenceZip: exportFrameSequence,
    mcEffectObjFromXml: forward("mcEffectObjFromXml"),
    mcAddFxToLayer: forward("mcAddFxToLayer"),
    mcFxWriteChannel: forward("mcFxWriteChannel"),
    mcFxParamDef: forward("mcFxParamDef"),
    loadEffect: async id => {
      if (live.renderEngine && typeof live.renderEngine.loadEffect === "function") {
        return live.renderEngine.loadEffect(id);
      }
      return false;
    },
    getLastExport: () => window.__MC_INTERNAL._lastExport || null
  };

  bindUndoKeys();
  live.timelineContainerEl.addEventListener("change", live.pendingSceneNode);
  live.pendingSceneNode();
  live.activeHeightPx("proyek");
  bindGlobalErrorLogging();
  assignPublicApi(publicApi);
  assignInternalState(internalState);

  window.mcKfInsert = forward("mcKfInsert");
  window.mcKfRemoveAt = forward("mcKfRemoveAt");
  window.mcResolveLayer = forward("mcResolveLayer");
  window.mcMultiDelete = forward("mcMultiDelete");
  window.mcMultiClear = forward("mcMultiClear");
  Object.defineProperty(window, "mcPropsLayerId", {
    get: () => live.mcPropsLayerId,
    set: value => { live.mcPropsLayerId = value; },
    configurable: true,
    enumerable: true
  });

  try {
    const originalRenderAt = WebGLRenderEngine.prototype.renderAt;
    WebGLRenderEngine.prototype.renderAt = function (...args) {
      const result = originalRenderAt.apply(this, args);
      try {
        if (typeof window.mcOnRender === "function") window.mcOnRender(args[0]);
      } catch {}
      return result;
    };
  } catch {}

  const originalAppendLogMessage = live.appendLogMessage;
  live.appendLogMessage = message => {
    originalAppendLogMessage(message);
    if (!window.MC || !Array.isArray(window.MC.$e)) return;
    for (const listener of window.MC.$e) {
      try { listener(message); } catch {}
    }
  };

  registerRuntimeExports({ sceneSnapshot, pushUndo, findParentArray });
  return { sceneSnapshot, pushUndo, findParentArray, applySceneSnapshot, undoScene, redoScene };
}
