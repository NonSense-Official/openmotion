import { registerRuntimeExports } from '../core/runtime-shared.js';
import { parseHexColor, createElasticEasing, parseEasingExpression, resolveEasingFunction } from '../core/easing.js';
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
    live.scheduleProjectSave();
  }

  function remapGroupStack() {
    if (!groupStackRef.value.length) return;
    const layersById = new Map();
    live.walkSceneTree(getActiveScene(), scene => {
      for (const layer of scene.layers || []) layersById.set(layer.id, layer);
    });
    groupStackRef.value = groupStackRef.value
      .map(entry => {
        const layer = entry.layer && layersById.get(entry.layer.id);
        return layer ? { layer } : null;
      })
      .filter(Boolean);
    if (!groupStackRef.value.length) live.rerenderTimeline();
  }

  function applySceneSnapshot(snapshot) {
    const scene = getActiveScene();
    if (!scene || !snapshot) return false;
    for (const key of Object.keys(scene)) delete scene[key];
    Object.assign(scene, snapshot);
    remapGroupStack();
    try { if (live.renderEngine) live.renderEngine.setScene(scene); } catch {}
    try { if (live.renderEngine) live.renderEngine.setImages(live.buildImageMediaMap()); } catch {}
    live.isDirty = true;
    try {
      live.renderTimeline();
      live.renderMediaSlots();
      live.renderGallery();
    } catch {}
    try { if (live.renderEngine) live.renderEngine.renderAt(live.playheadTimeMs); } catch {}
    live.scheduleProjectSave();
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
      live.showBusyError(event.message);
    });
    window.addEventListener("unhandledrejection", event => {
      const reason = event && event.reason;
      const message = reason && reason.message ? reason.message : String(reason);
      live.appendLogMessage("[ERROR] " + message);
      live.showBusyError(message);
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
    const element = live.mediaElementCache.get(fileName) ||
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
      while (live.busyActive) {
        if (Date.now() - startedAt > timeoutMs) throw new Error("Timeout waiting for player idle");
        await sleep(50);
      }
      return this.getState();
    },

    getState() {
      const scene = getActiveScene();
      return {
        isBusy: Boolean(live.busyActive),
        busyLabel: live.busyLabelEl ? live.busyLabelEl.textContent : "",
        busyDetail: live.busyDetailEl ? live.busyDetailEl.textContent : "",
        title: scene ? scene.title || live.loadedSceneFilename : "",
        width: scene ? scene.width : 0,
        height: scene ? scene.height : 0,
        durationMs: scene ? scene.totalTime : 0,
        fps: (scene && scene.fps) || 30,
        hasAudio: Boolean(live.mainAudioEl && !live.mainAudioBlocked),
        exporting: Boolean(live.exportRunning),
        availableProjects: this.getAvailableProjects()
      };
    },

    stopDefaultLoad() {
      if (typeof live.cancelVideoWait === "function") live.cancelVideoWait();
      if (live.mainAudioEl) {
        try { live.mainAudioEl.pause(); } catch {}
        live.mainAudioEl = null;
      }
      for (const kind of ["boot", "xml", "media", "fx", "video", "audio"]) {
        live.finishBusyTask(kind);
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
          await live.importXmlFiles([new File([xmlText], "preset.xml", { type: "text/xml" })]);
        } else if (
          value.includes("drive.google.com") ||
          value.includes("/api/drive-xml") ||
          /^[a-zA-Z0-9_-]{25,50}$/.test(value)
        ) {
          await live.loadDriveXml(value);
        } else {
          if (live.shareUrlEl) live.shareUrlEl.value = value;
          await live.loadShareLink(option, value);
        }
      } else if (source instanceof File) {
        await live.importXmlFiles([source]);
      } else {
        throw new Error("Invalid preset source: must be URL string or File object");
      }
      await this.waitReady();
      return this.getState();
    },

    getAvailableProjects() {
      if (!live.sharePickEl || live.sharePickEl.options.length === 0) return [];
      return [...live.sharePickEl.options].map(option => ({
        name: option.value,
        title: option.textContent,
        selected: option.selected
      }));
    },

    async selectProject(projectName) {
      await this.waitReady();
      if (!live.shareUrlEl.value) throw new Error("Belum ada link MotionCraft yang dimuat");
      live.sharePickEl.value = projectName;
      await live.loadShareLink(projectName);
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
          const fileName = live.mediaChoiceByUri.get(item.uri) ||
            (live.sampleNames && live.sampleNames[0]) ||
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
      live.mediaByName.set(file.name, mediaEntry);
      live.sampleEntries.push(mediaEntry);
      if (!live.sampleNames.includes(file.name)) live.sampleNames.push(file.name);
      live.mediaChoiceByUri.set(slot.id, file.name);

      await live.runWithBusyIndicator("media:pick", "Memuat " + file.name + "…", async () => {
        await live.waitMediaReady(file.name);
        live.renderEngine.setImages(live.buildImageMediaMap());
        live.isDirty = true;
      });
      live.renderMediaSlots();
      live.renderGallery();
      await this.waitReady();
      return { success: true, slotId: slot.id };
    },

    async setAudio(input) {
      await this.waitReady();
      if (typeof input === "string") {
        const value = input.trim();
        if (value.includes("tiktok.com") || value.includes("/api/tiktok")) {
          live.tiktokUrlEl.value = value;
          await live.loadTikTokMedia();
        } else if (value.includes("drive.google.com") || value.includes("/api/drive-media")) {
          live.driveAudioUrlEl.value = value;
          await live.loadDriveAudio();
        } else {
          live.loadProjectAudio(value, value.split("/").pop());
        }
      } else if (input instanceof File || input instanceof Blob) {
        const url = URL.createObjectURL(input);
        const name = input.name || "custom-audio.mp3";
        live.audioFileOptions.push({ name, src: url });
        live.audioUrlByName.set(name, url);
        live.loadProjectAudio(url, name);
      } else {
        throw new Error("Invalid audio input");
      }
      await this.waitReady();
      return { success: true, audioSrc: live.mainAudioUrl };
    },

    logListeners: [],
    onLog(listener) {
      if (typeof listener === "function") this.logListeners.push(listener);
    },

    getRenderProgress() {
      const summary = {
        status: live.exportStateText,
        error: live.exportErrorMessage || null,
        statsText: live.exportStatsEl ? live.exportStatsEl.textContent : ""
      };
      if (!live.exportRunning) {
        return {
          exporting: false,
          progressPct: live.exportStateText === "success" ? 100 : 0,
          currentFrame: 0,
          totalFrames: 0,
          phase: live.exportStateText === "idle" ? "idle" : live.exportStateText,
          ...summary
        };
      }
      const totalFrames = Number(live.exportBarEl.max) || 1;
      const currentFrame = Number(live.exportBarEl.value) || 0;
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
        : Boolean(live.audioTracks.length > 0 || live.mainAudioUrl);
      return probeExportCapabilities({
        width,
        height,
        bitrate: options.bitrate || 6000000,
        fps: options.fps || 30,
        needAudio
      });
    },

    cancelRender() {
      if (!live.exportRunning) return false;
      live.exportCancelRequested = true;
      if (live.exportCancelEl) live.exportCancelEl.click();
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
      live.exportResolutionEl.value = String(resolution);
      live.exportFpsEl.value = String(fps);
      live.exportBitrateEl.value = String(quality);

      const onProgress = typeof options.onProgress === "function" ? options.onProgress : null;
      const renderPromise = live.runExport();
      while (live.exportRunning) {
        if (onProgress) {
          try { onProgress(this.getRenderProgress()); } catch {}
        }
        await sleep(100);
      }
      await renderPromise;
      if (live.exportStateText === "cancelled") {
        throw new Error("Render video dibatalkan oleh pengguna/skrip");
      }
      if (live.exportStateText === "failed") {
        throw new Error(live.exportErrorMessage || "Render video gagal");
      }
      if (live.exportStateText !== "success" || !live.exportResultUrl) {
        throw new Error("Render video gagal: status " + live.exportStateText);
      }

      const blob = await (await fetch(live.exportResultUrl)).blob();
      const result = {
        success: true,
        durationSec: scene.totalTime / 1000,
        blobUrl: live.exportResultUrl,
        base64: await blobToDataUrl(blob),
        sizeBytes: blob.size,
        type: blob.type
      };
      if (onProgress) {
        try {
          onProgress({
            exporting: false,
            progressPct: 100,
            statsText: live.exportStatsEl ? live.exportStatsEl.textContent : ""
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
      if (live.viewCanvasEl) live.viewCanvasEl.width = rounded;
      if (live.renderEngine && typeof live.renderEngine.setResolution === "function") {
        live.renderEngine.setResolution(scene.height || 720);
      }
    } else {
      scene.height = rounded;
      scene.exportHeight = rounded;
      if (live.viewCanvasEl) live.viewCanvasEl.height = rounded;
      if (live.renderEngine && typeof live.renderEngine.setResolution === "function") {
        live.renderEngine.setResolution(rounded);
      }
    }
  }

  function canvasDimension(axis) {
    const scene = getActiveScene();
    if (scene) return axis === "width" ? scene.width : scene.height;
    if (!live.viewCanvasEl) return 0;
    return axis === "width" ? live.viewCanvasEl.width : live.viewCanvasEl.height;
  }

  function syncBookmarksToScene() {
    live.normalizeBookmarks();
    live.isDirty = true;
    const scene = getActiveScene();
    if (scene) scene.bookmarks = live.bookmarkList.slice();
    live.renderBookmarkMarkers();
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

    live.audioUrlByName.set(audioName, audioUrl);
    live.audioUrlByName.set(audioUrl, audioUrl);
    live.audioFileOptions.push({ name: audioName, src: audioUrl });
    live.chosenAudioByLayerId.set(audioId, audioName);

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
      try { live.rebuildAudioTracks(); } catch {}
      try { live.syncAllAudio({ force: true }); } catch {}
      if (live.renderTimeline) live.renderTimeline();
      if (live.selectLayer) live.selectLayer(layer);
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

    for (const track of live.audioTracks) {
      if (track.layer !== layer && track.id !== layer.id) continue;
      const fallbackVolume = Math.max(0, Math.min(1, gain));
      if (!track.gainNode) {
        track.audioElement.volume = fallbackVolume;
        continue;
      }
      try {
        if (window.__MC_AUDIO_CTX && window.__MC_AUDIO_CTX.state === "suspended") {
          window.__MC_AUDIO_CTX.resume();
        }
        track.gainNode.gain.value = gain;
        track.audioElement.volume = 1;
      } catch {
        track.audioElement.volume = fallbackVolume;
      }
    }
    live.isDirty = true;
  }

  async function exportFrameSequence(onProgress, isCancelled) {
    const scene = getActiveScene();
    if (!live.renderEngine || !scene) return null;
    const totalMs = scene.totalTime || 0;
    const fps = live.selectedExportFps() || 30;
    const stepMs = 1000 / fps;
    const frameCount = Math.max(1, Math.round(totalMs / stepMs));
    const entries = [];
    const originalPlayhead = live.playheadTimeMs;
    const cancelled = isCancelled || (() => live.exportCancelRequested);
    try {
      live.renderEngine.setMediaMode("export");
      for (let index = 0; index < frameCount; index++) {
        if (cancelled()) break;
        live.renderEngine.renderAt(Math.min(totalMs, index * stepMs));
        const canvas = live.viewCanvasEl || document.getElementById("view");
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
      if (typeof live.updatePlayheadPosition === "function") live.updatePlayheadPosition();
      if (typeof window.mcOnTimeUpdate === "function") {
        const scene = getActiveScene();
        window.mcOnTimeUpdate(live.playheadTimeMs, scene ? scene.totalTime : 0, scene ? scene.fps || 30 : 30);
      }
    },
    get isDirty() { return live.isDirty; },
    set isDirty(value) { live.isDirty = value; },
    get selectedLayerIds() { return live.selectedLayerIds; },
    sceneSnapshot,
    undoScene,
    redoScene,
    pushUndo,
    applySceneSnapshot,
    parseHexColor,
    formatRgbaString,
    colorChannelToHex: forward("colorChannelToHex"),
    currentLayer: forward("currentLayer"),
    refreshPropsPanel: forward("refreshPropsPanel"),
    setKeyableValue: forward("setKeyableValue"),
    parseEasingExpression,
    resolveEasingFunction,
    appendLogMessage: forward("appendLogMessage"),
    renderTimeline: forward("renderTimeline"),
    refreshInspector: forward("rebuildAudioTracks"),
    findParentArray,
    shortLayerId: forward("shortLayerId"),
    currentSceneDimensions: forward("currentSceneDimensions"),
    layerFromMarkup: forward("layerFromMarkup"),
    appendLayerToScene: forward("appendLayerToScene"),
    centeredTransformMarkup: forward("centeredTransformMarkup"),
    refreshMediaKeepingGroup: forward("refreshMediaKeepingGroup"),
    scheduleProjectSave: forward("scheduleProjectSave"),
    selectLayer: layer => live.selectLayer(layer),
    deselectLayer: () => live.selectLayer(null),
    get isPlaying() { return live.isPlayingState; },
    togglePlay: () => live.setPlaying(!live.isPlayingState),
    play: () => live.setPlaying(true),
    pause: () => live.setPlaying(false),
    seek: timeMs => live.seekTo(timeMs),
    splitLayersAtPlayhead: forward("splitLayersAtPlayhead"),
    removeLayer: forward("removeLayer"),
    duplicateLayers: forward("duplicateLayers"),
    addMediaFileLayer: file => live.addMediaFileLayer(file),
    addNullLayer: () => live.addNullLayer(),
    addCameraLayer: () => live.addCameraLayer(),
    setCameraViewEnabled: enabled => {
      if (!live.renderEngine) return;
      live.renderEngine.cameraViewEnabled = Boolean(enabled);
      live.isDirty = true;
      if (live.renderEngine.renderAt) live.renderEngine.renderAt(live.playheadTimeMs);
    },
    addGroupLayer: () => live.addGroupLayer(),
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
      if (typeof live.scheduleProjectSave === "function") live.scheduleProjectSave();
    },
    copyLayersToClipboard: layers => live.copyLayersToClipboard(layers),
    pasteLayersFromClipboard: () => live.pasteLayersFromClipboard(),
    captureLayerStyle: layer => live.captureLayerStyle(layer),
    applyClipboardStyle: options => live.applyClipboardStyle(options),
    selectEveryLayer: () => live.selectEveryLayer(),
    trimLayerSide: forward("trimLayerSide"),
    setLayerSpeed: forward("setLayerSpeed"),
    retimeLayer: forward("retimeLayer"),
    toggleFreezeFrame: forward("toggleFreezeFrame"),
    toggleReverse: forward("toggleReverse"),
    setSpeedCurve: forward("setSpeedCurve"),
    toggleLayerMute: forward("toggleLayerMute"),
    openTextDialog: forward("openTextDialog"),
    get bookmarks() { return live.bookmarkList; },
    addBookmark: timeMs => {
      live.bookmarkList.push(timeMs);
      syncBookmarksToScene();
    },
    removeBookmark: timeMs => {
      live.bookmarkList = live.bookmarkList.filter(bookmark => Math.abs(bookmark - timeMs) > 100);
      syncBookmarksToScene();
    },
    toggleBookmark: () => live.toggleBookmarkAtPlayhead(),
    jumpPrevKeyframeOrBookmark: forward("jumpPrevKeyframeOrBookmark"),
    jumpNextKeyframeOrBookmark: forward("jumpNextKeyframeOrBookmark"),
    groupSelectedLayers: mode => live.groupSelectedLayers(mode),
    ungroupLayer: layer => live.ungroupLayer(layer),
    enterGroup: layer => live.enterGroup(layer),
    exitGroup: () => live.exitGroup(),
    toggleSelection: id => live.toggleSelection(id),
    clearSelection: () => live.clearSelection(),
    selectedIdList: () => live.selectedIdList(),
    deleteSelectedLayers: () => live.deleteSelectedLayers(),
    alignLayersOnCanvas: mode => live.alignLayersOnCanvas(mode),
    alignLayersOnTimeline: mode => live.alignLayersOnTimeline(mode),
    trimSelectedLeft: () => live.trimLayerSide("l"),
    trimSelectedRight: () => live.trimLayerSide("r"),
    splitSelectedLayers: () => live.splitLayersAtPlayhead(),
    isGroup: layer => live.isGroupLayer(layer),
    get groupStack() { return groupStackRef.value; },
    stepFrame: frameDelta => {
      const scene = getActiveScene();
      const fps = scene ? scene.fps || 30 : 30;
      const target = live.playheadTimeMs + frameDelta * 1000 / fps;
      live.seekTo(Math.max(0, Math.min(scene ? scene.totalTime : 0, target)));
    },
    buildTimeline: () => { try { live.refreshTimelineLayout(); } catch {} },
    fitCanvas: () => { try { live.fitPreviewStage(); } catch {} },
    refreshScene: () => { try { live.prepareScene(); } catch {} },
    serializeActiveScene: () => {
      try { return live.serializeActiveScene(); } catch { return ""; }
    },
    openProjectById: id => live.openProjectById(id),
    blankProjectMarkup: config => live.blankProjectMarkup(config),
    makeProjectId: () => live.makeProjectId(),
    saveProjectToServer: () => live.saveProjectToServer(),
    openEffectPicker: layer => live.openAddEffectModal(layer, 0, 0),
    addAudioLayer,
    setAudioGain: setAudioGain,
    replaceLayerMedia: (layer, file) => live.replaceLayerMedia(layer, file),
    get currentProjectId() { return live.currentProjectId; },
    set currentProjectId(value) { live.currentProjectId = value; },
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
      return live.runExport();
    },
    cancelVideoExport: () => {
      live.exportCancelRequested = true;
      const cancelButton = document.getElementById("expCancel");
      if (cancelButton) cancelButton.click();
    },
    exportCurrentFrameBlob: async () => {
      if (!live.renderEngine) return null;
      live.renderEngine.renderAt(live.playheadTimeMs);
      const canvas = live.viewCanvasEl || document.getElementById("view");
      if (!canvas) return null;
      return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    },
    exportImageSequenceZip: exportFrameSequence,
    buildEffectFromXml: forward("buildEffectFromXml"),
    addEffectToLayer: forward("addEffectToLayer"),
    writeChannelValue: forward("writeChannelValue"),
    readParamDefinition: forward("readParamDefinition"),
    loadEffect: async id => {
      if (live.renderEngine && typeof live.renderEngine.loadEffect === "function") {
        return live.renderEngine.loadEffect(id);
      }
      return false;
    },
    getLastExport: () => window.__MC_INTERNAL.lastExport || null
  };

  bindUndoKeys();
  live.wideLayoutQuery.addEventListener("change", live.placeLayerPane);
  live.placeLayerPane();
  live.activateTab("proyek");
  bindGlobalErrorLogging();
  assignPublicApi(publicApi);
  assignInternalState(internalState);

  window.insertKeyframe = forward("insertKeyframe");
  window.removeKeyframeAtPlayhead = forward("removeKeyframeAtPlayhead");
  window.resolveLayer = forward("resolveLayer");
  window.deleteSelectedLayers = forward("deleteSelectedLayers");
  window.clearSelection = forward("clearSelection");
  Object.defineProperty(window, "selectedLayerId", {
    get: () => live.selectedLayerId,
    set: value => { live.selectedLayerId = value; },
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
    if (!window.MC || !Array.isArray(window.MC.logListeners)) return;
    for (const listener of window.MC.logListeners) {
      try { listener(message); } catch {}
    }
  };

  registerRuntimeExports({ sceneSnapshot, pushUndo, findParentArray });
  return { sceneSnapshot, pushUndo, findParentArray, applySceneSnapshot, undoScene, redoScene };
}
