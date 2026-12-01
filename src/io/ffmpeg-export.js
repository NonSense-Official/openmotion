const FFMPEG_WRAPPER_VERSION = "0.12.10";
const FFMPEG_CORE_VERSION = "0.12.6";

const DEFAULT_FFMPEG_CONFIG = {
  moduleURL: "/ffmpeg/index.js?v=" + FFMPEG_WRAPPER_VERSION,
  coreURL: "/ffmpeg-core/ffmpeg-core.js?v=" + FFMPEG_CORE_VERSION,
  wasmURL: "/ffmpeg-core/ffmpeg-core.wasm?v=" + FFMPEG_CORE_VERSION
};

function ffmpegConfig() {
  const globalConfig = (typeof globalThis !== "undefined" && globalThis.AM_FFMPEG_CONFIG) || {};
  return {
    ...DEFAULT_FFMPEG_CONFIG,
    ...globalConfig
  };
}

let ffmpegLoadPromise = null;
let ffmpegInstance = null;
let ffmpegModuleLoader = (url) => import(url);
let ffmpegTestConfig = null;

function setFFmpegModuleLoaderForTests(loader) {
  ffmpegModuleLoader = typeof loader === "function" ? loader : (url) => import(url);
}

function setFFmpegConfigForTests(config) {
  ffmpegTestConfig = config || null;
}

function isFFmpegLoaded() {
  return !!(ffmpegInstance && ffmpegInstance.loaded);
}

function resetFFmpeg() {
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch {}
  }
  ffmpegInstance = null;
  ffmpegLoadPromise = null;
}

function resolveFFmpegURL(url) {
  try {
    const base = typeof location !== "undefined" && location.href ? location.href : "http://localhost/";
    return new URL(url, base).href;
  } catch {
    return url;
  }
}

function createFFmpegError(message, cause) {
  const error = new Error(message);
  error.ffmpegFailure = true;
  if (cause) error.cause = cause;
  return error;
}

async function preloadToBlobURL(url, {
  onProgress = () => {},
  stage = "ffmpeg-download",
  label = "Mengunduh FFmpeg"
} = {}) {
  if (
    typeof fetch !== "function" ||
    typeof Blob === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return url;
  }
  try {
    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok || !response.body || typeof response.body.getReader !== "function") {
      return url;
    }
    const totalBytes = Number(response.headers.get("content-length")) || 0;
    const reader = response.body.getReader();
    const chunks = [];
    let loadedBytes = 0;
    let lastReportedBytes = 0;
    let lastReportTime = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loadedBytes += value.length;
      const now = Date.now();
      const minDelta = totalBytes ? Math.max(1, totalBytes / 100) : 4 * 1048576;
      if (!done && loadedBytes - lastReportedBytes < minDelta && now - lastReportTime < 300) {
        continue;
      }
      lastReportedBytes = loadedBytes;
      lastReportTime = now;
      const percentText = totalBytes ? " " + Math.round((loadedBytes / totalBytes) * 100) + "%" : "";
      const sizeText = totalBytes
        ? " (" + (loadedBytes / 1048576).toFixed(1) + "/" + (totalBytes / 1048576).toFixed(1) + " MB)"
        : "";
      onProgress({
        phase: "fallback",
        stage,
        loaded: loadedBytes,
        total: totalBytes,
        message: "" + label + percentText + sizeText
      });
    }
    const mimeType = stage === "ffmpeg-wasm" ? "application/wasm" : "text/javascript";
    return URL.createObjectURL(new Blob(chunks, { type: mimeType }));
  } catch {
    return url;
  }
}

async function loadFFmpeg({ onProgress = () => {} } = {}) {
  if (ffmpegLoadPromise) return ffmpegLoadPromise;
  ffmpegLoadPromise = (async () => {
    const config = {
      ...ffmpegConfig(),
      ...(ffmpegTestConfig || {})
    };
    onProgress({
      phase: "fallback",
      stage: "ffmpeg-load",
      message: "Memuat FFmpeg WASM..."
    });
    let mod;
    try {
      mod = await ffmpegModuleLoader(config.moduleURL);
    } catch (err) {
      ffmpegLoadPromise = null;
      throw createFFmpegError(
        "Gagal memuat modul FFmpeg (" + config.moduleURL + "): " + ((err && err.message) || err),
        err
      );
    }
    const FFmpegClass = mod && (mod.FFmpeg || (mod.default && mod.default.FFmpeg) || mod.default);
    if (typeof FFmpegClass !== "function") {
      ffmpegLoadPromise = null;
      throw createFFmpegError("Modul FFmpeg tidak mengekspor kelas FFmpeg.");
    }
    const instance = new FFmpegClass();
    const blobURLs = [];
    try {
      const coreURL = await preloadToBlobURL(resolveFFmpegURL(config.coreURL), {
        onProgress,
        stage: "ffmpeg-core",
        label: "Mengunduh inti FFmpeg"
      });
      if (coreURL.startsWith("blob:")) blobURLs.push(coreURL);
      const wasmURL = await preloadToBlobURL(resolveFFmpegURL(config.wasmURL), {
        onProgress,
        stage: "ffmpeg-wasm",
        label: "Mengunduh WASM FFmpeg"
      });
      if (wasmURL.startsWith("blob:")) blobURLs.push(wasmURL);
      await instance.load({
        coreURL,
        wasmURL
      });
    } catch (err) {
      ffmpegLoadPromise = null;
      throw createFFmpegError(
        "Gagal menginisialisasi FFmpeg WASM: " + ((err && err.message) || err),
        err
      );
    } finally {
      for (const blobURL of blobURLs) {
        try {
          URL.revokeObjectURL(blobURL);
        } catch {}
      }
    }
    ffmpegInstance = instance;
    onProgress({
      phase: "fallback",
      stage: "ffmpeg-ready",
      message: "FFmpeg ready"
    });
    return instance;
  })();
  return ffmpegLoadPromise;
}

function buildFFmpegArgs({
  fps = 30,
  hasAudio = false,
  codec = "h264",
  crf = 26,
  audioBitrate = 128,
  preset = "ultrafast"
} = {}) {
  const args = ["-hide_banner", "-loglevel", "error", "-framerate", String(fps), "-i", "frame%06d.jpg"];
  if (hasAudio) {
    args.push("-i", "audio.wav");
  }
  args.push("-c:v", codec === "h265" ? "libx265" : "libx264");
  args.push("-preset", preset, "-crf", String(crf), "-pix_fmt", "yuv420p");
  if (codec === "h265") {
    args.push("-tag:v", "hvc1");
  }
  if (hasAudio) {
    args.push("-c:a", "aac", "-b:a", Math.round(audioBitrate) + "k", "-shortest");
  }
  args.push("-movflags", "+faststart", "out.mp4");
  return args;
}

function audioBufferToWav(audioBuffer) {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);
  const writeAscii = (offset, text) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 8 * bytesPerSample, true);
  writeAscii(36, "data");
  view.setUint32(40, dataByteLength, true);

  const channels = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(audioBuffer.getChannelData(ch));
  }
  const pcm = new Int16Array(buffer, 44, length * numChannels);
  let sampleIndex = 0;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const clamped = Math.max(-1, Math.min(1, channels[ch][i] || 0));
      pcm[sampleIndex++] = clamped < 0 ? (clamped * 32768) | 0 : (clamped * 32767) | 0;
    }
  }
  return new Uint8Array(buffer);
}

async function canvasToJpegBytes(canvas, quality = 0.85) {
  if (typeof canvas.toBlob === "function") {
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error("toBlob menghasilkan null"))),
        "image/jpeg",
        quality
      );
    });
    return new Uint8Array(await blob.arrayBuffer());
  }
  if (typeof canvas.convertToBlob === "function") {
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality
    });
    return new Uint8Array(await blob.arrayBuffer());
  }
  throw new Error("Canvas tidak mendukung toBlob/convertToBlob untuk frame JPEG.");
}

const formatFrameFilename = (index) => "frame" + String(index).padStart(6, "0") + ".jpg";
const FFMPEG_LOG_TAIL_LIMIT = 40;

async function muxVideoWithAudioFFmpeg({
  videoBytes,
  videoCodec = "h264",
  width,
  height,
  fps = 30,
  frames = null,
  renderAudio,
  onProgress = () => {},
  isCancelled = () => false
}) {
  const ffmpeg = await loadFFmpeg({
    onProgress: (info) => onProgress(info)
  });
  const logLines = [];
  const onLog = (event) => {
    logLines.push(event && event.message ? String(event.message) : String(event || ""));
    if (logLines.length > FFMPEG_LOG_TAIL_LIMIT) logLines.shift();
  };
  try {
    ffmpeg.on("log", onLog);
  } catch {}
  const onFFmpegProgress = (event) => {
    const progress = event && typeof event.progress === "number" ? event.progress : null;
    const percent = progress != null ? Math.min(100, Math.max(0, Math.round(progress * 100))) : null;
    onProgress({
      phase: "fallback",
      stage: "encode-progress",
      progress,
      message: percent != null ? "Menggabungkan audio… " + percent + "%" : "Menggabungkan audio…"
    });
  };
  try {
    ffmpeg.on("progress", onFFmpegProgress);
  } catch {}
  const tempFiles = [];
  try {
    onProgress({
      phase: "fallback",
      stage: "hybrid",
      message: "Menggabungkan video WebCodecs + audio FFmpeg (mode cepat)…"
    });
    await ffmpeg.writeFile("video.mp4", videoBytes instanceof Uint8Array ? videoBytes : new Uint8Array(videoBytes));
    tempFiles.push("video.mp4");
    if (typeof renderAudio !== "function") {
      const error = new Error("Audio diminta tetapi tidak ada sumber campuran audio.");
      error.audioFailure = true;
      throw error;
    }
    let audioBuffer;
    try {
      audioBuffer = await renderAudio();
    } catch (err) {
      const error = new Error("Campuran audio gagal disiapkan: " + ((err && err.message) || err));
      error.audioFailure = true;
      throw error;
    }
    if (!audioBuffer || !audioBuffer.length) {
      const error = new Error("Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.");
      error.audioFailure = true;
      throw error;
    }
    const wavBytes = audioBufferToWav(audioBuffer);
    await ffmpeg.writeFile("audio.wav", wavBytes);
    tempFiles.push("audio.wav");
    const audioInfo = {
      packets: null,
      sampleRate: audioBuffer.sampleRate,
      channels: audioBuffer.numberOfChannels,
      seconds: audioBuffer.length / audioBuffer.sampleRate,
      bytes: wavBytes.byteLength
    };
    onProgress({
      phase: "audio",
      stage: "ok",
      ...audioInfo
    });
    const args = [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      "video.mp4",
      "-i",
      "audio.wav",
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-shortest",
      "-movflags",
      "+faststart",
      "out.mp4"
    ];
    const abortController = new AbortController();
    const cancelTimer = setInterval(() => {
      if (isCancelled()) abortController.abort();
    }, 100);
    let exitCode = 0;
    try {
      exitCode = await ffmpeg.exec(args, -1, {
        signal: abortController.signal
      });
    } catch (err) {
      clearInterval(cancelTimer);
      if (isCancelled() || (err && err.name === "AbortError")) {
        try {
          ffmpeg.terminate();
        } catch {}
        resetFFmpeg();
        const cancelledResult = {
          status: "cancelled",
          cancelled: true,
          blob: null,
          codec: videoCodec,
          width,
          height,
          fps,
          frames,
          mode: "hybrid",
          audio: null
        };
        onProgress({
          phase: "batal",
          ...cancelledResult
        });
        return cancelledResult;
      }
      const error = createFFmpegError(
        "FFmpeg gagal memux audio: " + ((err && err.message) || err),
        err
      );
      error.audioFailure = true;
      throw error;
    }
    clearInterval(cancelTimer);
    if (exitCode !== 0) {
      const error = createFFmpegError(
        "FFmpeg keluar dengan kode " + exitCode + ". " + logLines.slice(-4).join(" | ")
      );
      error.audioFailure = true;
      throw error;
    }
    let rawOutput;
    try {
      rawOutput = await ffmpeg.readFile("out.mp4");
    } catch (err) {
      throw createFFmpegError(
        "FFmpeg tidak menghasilkan output: " + ((err && err.message) || err),
        err
      );
    }
    const outputBytes = rawOutput instanceof Uint8Array ? rawOutput : new Uint8Array(rawOutput);
    if (!outputBytes || !outputBytes.byteLength) {
      throw createFFmpegError("FFmpeg menghasilkan MP4 kosong.");
    }
    const blob = new Blob([outputBytes], { type: "video/mp4" });
    const result = {
      status: "success",
      cancelled: false,
      blob,
      codec: videoCodec,
      width,
      height,
      fps,
      frames,
      mode: "hybrid",
      bitrate: null,
      audio: audioInfo,
      audioError: null
    };
    onProgress({
      phase: "selesai",
      ...result,
      bytes: blob.size
    });
    return result;
  } finally {
    try {
      ffmpeg.off("log", onLog);
    } catch {}
    try {
      ffmpeg.off("progress", onFFmpegProgress);
    } catch {}
    for (const fileName of [...tempFiles, "out.mp4"]) {
      try {
        await ffmpeg.deleteFile(fileName);
      } catch {}
    }
  }
}

async function runFFmpegFrameExport({
  canvas,
  snapshot,
  renderFrame,
  prepareFrame = null,
  startMs = 0,
  endMs,
  fps = 30,
  bitrate = 6000000,
  codec = "h264",
  crf = null,
  jpegQuality = 0.85,
  renderAudio = null,
  audioRequested = false,
  onProgress = () => {},
  isCancelled = () => false
}) {
  const width = canvas.width - (canvas.width % 2);
  const height = canvas.height - (canvas.height % 2);
  const frameDurationMs = 1000 / fps;
  const totalFrames = Math.max(1, Math.round((endMs - startMs) / frameDurationMs) + 1);
  const exportStartPerf = performance.now();
  const reportProgress = (info) =>
    onProgress({
      total: totalFrames,
      elapsedMs: performance.now() - exportStartPerf,
      ...info
    });
  const ffmpeg = await loadFFmpeg({
    onProgress: (info) => reportProgress(info)
  });
  onProgress({
    phase: "fallback",
    stage: "ffmpeg",
    message: "Menggunakan FFmpeg WASM sebagai fallback audio/video."
  });
  const logLines = [];
  const onLog = (event) => {
    const line = event && event.message ? String(event.message) : String(event || "");
    logLines.push(line);
    if (logLines.length > FFMPEG_LOG_TAIL_LIMIT) logLines.shift();
  };
  try {
    ffmpeg.on("log", onLog);
  } catch {}
  const onFFmpegProgress = (event) => {
    const progress = event && typeof event.progress === "number" ? event.progress : null;
    const percent = progress != null ? Math.min(100, Math.max(0, Math.round(progress * 100))) : null;
    const timeSec = event && typeof event.time === "number" ? (event.time / 1000000).toFixed(1) : null;
    onProgress({
      phase: "fallback",
      stage: "encode-progress",
      progress,
      message:
        percent != null
          ? "Encoding video… " + percent + "%" + (timeSec ? " (" + timeSec + "s)" : "")
          : "Encoding video…"
    });
  };
  try {
    ffmpeg.on("progress", onFFmpegProgress);
  } catch {}
  const tempFiles = [];
  let abortController = null;
  try {
    let hasAudio = false;
    let audioInfo = null;
    if (audioRequested) {
      if (typeof renderAudio !== "function") {
        const error = new Error("Audio diminta tetapi tidak ada sumber campuran audio untuk FFmpeg.");
        error.audioFailure = true;
        throw error;
      }
      reportProgress({
        phase: "fallback",
        stage: "audio",
        message: "Menyiapkan audio PCM…"
      });
      let audioBuffer;
      try {
        audioBuffer = await renderAudio();
      } catch (err) {
        const error = new Error(
          "Campuran audio gagal disiapkan untuk FFmpeg: " + ((err && err.message) || err)
        );
        error.audioFailure = true;
        error.cause = err;
        throw error;
      }
      if (!audioBuffer || !audioBuffer.length) {
        const error = new Error(
          "Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara."
        );
        error.audioFailure = true;
        throw error;
      }
      const wavBytes = audioBufferToWav(audioBuffer);
      await ffmpeg.writeFile("audio.wav", wavBytes);
      tempFiles.push("audio.wav");
      hasAudio = true;
      audioInfo = {
        packets: null,
        sampleRate: audioBuffer.sampleRate,
        channels: audioBuffer.numberOfChannels,
        seconds: audioBuffer.length / audioBuffer.sampleRate,
        bytes: wavBytes.byteLength
      };
      reportProgress({
        phase: "audio",
        stage: "ok",
        ...audioInfo
      });
    }

    const frameTimesMs = [];
    const timings = {
      prepare: 0,
      render: 0,
      encode: 0,
      queue: 0
    };
    let abortedInLoop = false;
    for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
      if (isCancelled()) {
        abortedInLoop = true;
        break;
      }
      const tPrepareStart = performance.now();
      const timeMs = startMs + frameIndex * frameDurationMs;
      if (prepareFrame) {
        await prepareFrame(timeMs);
      }
      const tRenderStart = performance.now();
      renderFrame(timeMs);
      if (snapshot && snapshot.ctx && snapshot.canvas && snapshot.canvas !== canvas) {
        snapshot.ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height);
      }
      const tEncodeStart = performance.now();
      const jpegBytes = await canvasToJpegBytes(
        snapshot && snapshot.canvas ? snapshot.canvas : canvas,
        jpegQuality
      );
      const frameFileName = formatFrameFilename(frameIndex + 1);
      await ffmpeg.writeFile(frameFileName, jpegBytes);
      tempFiles.push(frameFileName);
      const tEncodeEnd = performance.now();
      timings.prepare += tRenderStart - tPrepareStart;
      timings.render += tEncodeStart - tRenderStart;
      timings.encode += tEncodeEnd - tEncodeStart;
      const frameTotalMs = performance.now() - tPrepareStart;
      frameTimesMs.push(frameTotalMs);
      if (frameTimesMs.length > 60) frameTimesMs.shift();
      const avgMs = frameTimesMs.reduce((sum, val) => sum + val, 0) / frameTimesMs.length;
      reportProgress({
        phase: "render",
        frame: frameIndex + 1,
        msPerFrame: frameTotalMs,
        avgMs,
        minMs: Math.min(...frameTimesMs),
        maxMs: Math.max(...frameTimesMs),
        renderFps: 1000 / avgMs,
        etaMs: avgMs * (totalFrames - frameIndex - 1),
        encodedBytes: jpegBytes.byteLength
      });
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    if (abortedInLoop || isCancelled()) {
      try {
        ffmpeg.terminate();
      } catch {}
      resetFFmpeg();
      const cancelledResult = {
        status: "cancelled",
        cancelled: true,
        blob: null,
        codec,
        width,
        height,
        fps,
        frames: tempFiles.filter((fileName) => fileName.endsWith(".jpg")).length,
        mode: "ffmpeg",
        audio: null
      };
      reportProgress({
        phase: "batal",
        ...cancelledResult
      });
      return cancelledResult;
    }

    reportProgress({
      phase: "fallback",
      stage: "encode",
      message: "Encoding…"
    });
    const args = buildFFmpegArgs({
      fps,
      hasAudio,
      codec,
      crf: crf || (codec === "h265" ? 30 : 26)
    });
    abortController = new AbortController();
    const cancelTimer = setInterval(() => {
      if (isCancelled()) abortController.abort();
    }, 100);
    let exitCode = 0;
    const encodeStartPerf = performance.now();
    try {
      exitCode = await ffmpeg.exec(args, -1, {
        signal: abortController.signal
      });
    } catch (err) {
      clearInterval(cancelTimer);
      if (isCancelled() || (err && err.name === "AbortError")) {
        try {
          ffmpeg.terminate();
        } catch {}
        resetFFmpeg();
        const cancelledResult = {
          status: "cancelled",
          cancelled: true,
          blob: null,
          codec,
          width,
          height,
          fps,
          frames: totalFrames,
          mode: "ffmpeg",
          audio: null
        };
        reportProgress({
          phase: "batal",
          ...cancelledResult
        });
        return cancelledResult;
      }
      const error = createFFmpegError(
        "FFmpeg gagal menjalankan encoding: " + ((err && err.message) || err),
        err
      );
      if (hasAudio) error.audioFailure = true;
      throw error;
    }
    clearInterval(cancelTimer);
    timings.queue += performance.now() - encodeStartPerf;
    if (exitCode !== 0) {
      const error = createFFmpegError(
        "FFmpeg keluar dengan kode " + exitCode + ". " + logLines.slice(-4).join(" | ")
      );
      if (hasAudio) error.audioFailure = true;
      throw error;
    }
    let rawOutput;
    try {
      rawOutput = await ffmpeg.readFile("out.mp4");
    } catch (err) {
      throw createFFmpegError(
        "FFmpeg tidak menghasilkan file output: " + ((err && err.message) || err),
        err
      );
    }
    const outputBytes = rawOutput instanceof Uint8Array ? rawOutput : new Uint8Array(rawOutput);
    if (!outputBytes || outputBytes.byteLength === 0) {
      throw createFFmpegError("FFmpeg menghasilkan file MP4 kosong.");
    }
    const blob = new Blob([outputBytes], { type: "video/mp4" });
    const result = {
      status: "success",
      cancelled: false,
      blob,
      codec,
      width,
      height,
      fps,
      frames: totalFrames,
      mode: "ffmpeg",
      bitrate,
      audio: audioInfo,
      audioError: null,
      profile: Object.fromEntries(
        Object.entries(timings).map(([key, value]) => [key, value / Math.max(1, totalFrames)])
      )
    };
    reportProgress({
      phase: "selesai",
      ...result,
      bytes: blob.size
    });
    return result;
  } finally {
    try {
      ffmpeg.off("log", onLog);
    } catch {}
    try {
      ffmpeg.off("progress", onFFmpegProgress);
    } catch {}
    for (const fileName of [...tempFiles, "out.mp4"]) {
      try {
        await ffmpeg.deleteFile(fileName);
      } catch {}
    }
  }
}


export {
  DEFAULT_FFMPEG_CONFIG,
  FFMPEG_CORE_VERSION,
  FFMPEG_WRAPPER_VERSION,
  audioBufferToWav,
  buildFFmpegArgs,
  canvasToJpegBytes,
  runFFmpegFrameExport,
  ffmpegConfig,
  isFFmpegLoaded,
  loadFFmpeg,
  muxVideoWithAudioFFmpeg,
  preloadToBlobURL,
  resetFFmpeg,
  setFFmpegConfigForTests,
  setFFmpegModuleLoaderForTests
};
