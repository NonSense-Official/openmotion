const wrapperRelease = "0.12.10";
const coreRelease = "0.12.6";

const defaultEndpoints = {
  moduleURL: "/ffmpeg/index.js?v=" + wrapperRelease,
  coreURL: "/ffmpeg-core/ffmpeg-core.js?v=" + coreRelease,
  wasmURL: "/ffmpeg-core/ffmpeg-core.wasm?v=" + coreRelease
};

const LOG_TAIL_LIMIT = 40;
const BYTES_PER_MEGABYTE = 1048576;
const CANCEL_POLL_INTERVAL_MS = 100;

const runtime = {
  instance: null,
  pendingLoad: null,
  moduleLoader: (url) => import(url),
  testConfig: null
};

function resolvePublicConfig() {
  const pageOverrides = (typeof globalThis !== "undefined" && globalThis.MC_FFMPEG_CONFIG) || {};
  return { ...defaultEndpoints, ...pageOverrides };
}

function replaceModuleLoaderForTests(loader) {
  runtime.moduleLoader = typeof loader === "function" ? loader : (url) => import(url);
}

function replaceConfigForTests(config) {
  runtime.testConfig = config || null;
}

function hasLoadedFfmpeg() {
  return !!(runtime.instance && runtime.instance.loaded);
}

function discardFfmpeg() {
  if (runtime.instance) {
    try {
      runtime.instance.terminate();
    } catch {}
  }
  runtime.instance = null;
  runtime.pendingLoad = null;
}

function makeFfmpegFailure(message, cause) {
  const failure = new Error(message);
  failure.ffmpegFailure = true;
  if (cause) failure.cause = cause;
  return failure;
}

function makeAudioFailure(message, cause) {
  const failure = new Error(message);
  failure.audioFailure = true;
  if (cause) failure.cause = cause;
  return failure;
}

function reasonText(reason) {
  return (reason && reason.message) || reason;
}

function absoluteAssetUrl(url) {
  try {
    const base = typeof location !== "undefined" && location.href ? location.href : "http://localhost/";
    return new URL(url, base).href;
  } catch {
    return url;
  }
}

function browserCanStreamDownload() {
  return (
    typeof fetch === "function" &&
    typeof Blob !== "undefined" &&
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function"
  );
}

function downloadProgressMessage(label, receivedBytes, totalBytes) {
  if (!totalBytes) return label;
  const percent = Math.round((receivedBytes / totalBytes) * 100);
  const receivedMb = (receivedBytes / BYTES_PER_MEGABYTE).toFixed(1);
  const totalMb = (totalBytes / BYTES_PER_MEGABYTE).toFixed(1);
  return label + " " + percent + "% (" + receivedMb + "/" + totalMb + " MB)";
}

async function downloadAssetAsBlobUrl(url, { onProgress = () => {}, stage = "ffmpeg-download", label = "Mengunduh FFmpeg" } = {}) {
  if (!browserCanStreamDownload()) return url;
  try {
    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok || !response.body || typeof response.body.getReader !== "function") return url;

    const totalBytes = Number(response.headers.get("content-length")) || 0;
    const reader = response.body.getReader();
    const chunks = [];
    let receivedBytes = 0;
    let lastReportedBytes = 0;
    let lastReportAt = 0;

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      receivedBytes += value.length;

      const now = Date.now();
      const reportThreshold = totalBytes ? Math.max(1, totalBytes / 100) : 4 * BYTES_PER_MEGABYTE;
      const tooSoon = receivedBytes - lastReportedBytes < reportThreshold && now - lastReportAt < 300;
      if (tooSoon) continue;

      lastReportedBytes = receivedBytes;
      lastReportAt = now;
      onProgress({
        phase: "fallback",
        stage,
        loaded: receivedBytes,
        total: totalBytes,
        message: downloadProgressMessage(label, receivedBytes, totalBytes)
      });
    }

    const mimeType = stage === "ffmpeg-wasm" ? "application/wasm" : "text/javascript";
    return URL.createObjectURL(new Blob(chunks, { type: mimeType }));
  } catch {
    return url;
  }
}

async function fetchCoreAssets(config, onProgress) {
  const blobUrls = [];
  try {
    const coreURL = await downloadAssetAsBlobUrl(absoluteAssetUrl(config.coreURL), {
      onProgress,
      stage: "ffmpeg-core",
      label: "Mengunduh inti FFmpeg"
    });
    if (coreURL.startsWith("blob:")) blobUrls.push(coreURL);

    const wasmURL = await downloadAssetAsBlobUrl(absoluteAssetUrl(config.wasmURL), {
      onProgress,
      stage: "ffmpeg-wasm",
      label: "Mengunduh WASM FFmpeg"
    });
    if (wasmURL.startsWith("blob:")) blobUrls.push(wasmURL);

    return { coreURL, wasmURL, blobUrls };
  } catch (reason) {
    for (const blobUrl of blobUrls) {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {}
    }
    throw reason;
  }
}

function revokeBlobUrls(blobUrls) {
  for (const blobUrl of blobUrls) {
    try {
      URL.revokeObjectURL(blobUrl);
    } catch {}
  }
}

async function startFfmpegInstance(onProgress) {
  const config = { ...resolvePublicConfig(), ...(runtime.testConfig || {}) };
  onProgress({ phase: "fallback", stage: "ffmpeg-load", message: "Memuat FFmpeg WASM..." });

  let loadedModule;
  try {
    loadedModule = await runtime.moduleLoader(config.moduleURL);
  } catch (reason) {
    runtime.pendingLoad = null;
    throw makeFfmpegFailure(
      "Gagal memuat modul FFmpeg (" + config.moduleURL + "): " + reasonText(reason),
      reason
    );
  }

  const FfmpegConstructor =
    loadedModule && (loadedModule.FFmpeg || (loadedModule.default && loadedModule.default.FFmpeg) || loadedModule.default);
  if (typeof FfmpegConstructor !== "function") {
    runtime.pendingLoad = null;
    throw makeFfmpegFailure("Modul FFmpeg tidak mengekspor kelas FFmpeg.");
  }

  const instance = new FfmpegConstructor();
  let assets = null;
  try {
    assets = await fetchCoreAssets(config, onProgress);
    await instance.load({ coreURL: assets.coreURL, wasmURL: assets.wasmURL });
  } catch (reason) {
    runtime.pendingLoad = null;
    throw makeFfmpegFailure("Gagal menginisialisasi FFmpeg WASM: " + reasonText(reason), reason);
  } finally {
    if (assets) revokeBlobUrls(assets.blobUrls);
  }

  runtime.instance = instance;
  onProgress({ phase: "fallback", stage: "ffmpeg-ready", message: "FFmpeg ready" });
  return instance;
}

function ensureFfmpegReady({ onProgress = () => {} } = {}) {
  if (!runtime.pendingLoad) runtime.pendingLoad = startFfmpegInstance(onProgress);
  return runtime.pendingLoad;
}

function buildEncodeArguments({
  fps = 30,
  hasAudio = false,
  codec = "h264",
  crf = 26,
  audioBitrate = 128,
  preset = "ultrafast"
} = {}) {
  const isHevc = codec === "h265";
  const args = ["-hide_banner", "-loglevel", "error", "-framerate", String(fps), "-i", "frame%06d.jpg"];
  if (hasAudio) args.push("-i", "audio.wav");
  args.push("-c:v", isHevc ? "libx265" : "libx264");
  args.push("-preset", preset, "-crf", String(crf), "-pix_fmt", "yuv420p");
  if (isHevc) args.push("-tag:v", "hvc1");
  if (hasAudio) args.push("-c:a", "aac", "-b:a", Math.round(audioBitrate) + "k", "-shortest");
  args.push("-movflags", "+faststart", "out.mp4");
  return args;
}

function writeWavHeader(view, channelCount, sampleRate, dataByteLength) {
  const blockAlign = channelCount * 2;
  const putText = (offset, text) => {
    for (let index = 0; index < text.length; index++) view.setUint8(offset + index, text.charCodeAt(index));
  };
  putText(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  putText(8, "WAVE");
  putText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channelCount, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  putText(36, "data");
  view.setUint32(40, dataByteLength, true);
}

function encodeAudioBufferAsWav(audioBuffer) {
  const channelCount = audioBuffer.numberOfChannels;
  const sampleCount = audioBuffer.length;
  const dataByteLength = sampleCount * channelCount * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  writeWavHeader(new DataView(buffer), channelCount, audioBuffer.sampleRate, dataByteLength);

  const channelData = [];
  for (let channel = 0; channel < channelCount; channel++) channelData.push(audioBuffer.getChannelData(channel));

  const pcmSamples = new Int16Array(buffer, 44, sampleCount * channelCount);
  let writePosition = 0;
  for (let frame = 0; frame < sampleCount; frame++) {
    for (let channel = 0; channel < channelCount; channel++) {
      const sample = Math.max(-1, Math.min(1, channelData[channel][frame] || 0));
      pcmSamples[writePosition++] = sample < 0 ? (sample * 32768) | 0 : (sample * 32767) | 0;
    }
  }
  return new Uint8Array(buffer);
}

async function captureCanvasJpeg(canvas, quality = 0.85) {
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
    const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
    return new Uint8Array(await blob.arrayBuffer());
  }
  throw new Error("Canvas tidak mendukung toBlob/convertToBlob untuk frame JPEG.");
}

function frameFileName(frameNumber) {
  return "frame" + String(frameNumber).padStart(6, "0") + ".jpg";
}

function attachSessionListeners(ffmpeg, onProgress, progressMessage) {
  const recentLogLines = [];
  const handleLog = (event) => {
    recentLogLines.push(event && event.message ? String(event.message) : String(event || ""));
    if (recentLogLines.length > LOG_TAIL_LIMIT) recentLogLines.shift();
  };
  try {
    ffmpeg.on("log", handleLog);
  } catch {}

  const handleProgress = (event) => {
    const fraction = event && typeof event.progress === "number" ? event.progress : null;
    const percent = fraction != null ? Math.min(100, Math.max(0, Math.round(fraction * 100))) : null;
    onProgress({
      phase: "fallback",
      stage: "encode-progress",
      progress: fraction,
      message: progressMessage(percent, event)
    });
  };
  try {
    ffmpeg.on("progress", handleProgress);
  } catch {}

  return { recentLogLines, handleLog, handleProgress };
}

async function closeSession(ffmpeg, listeners, temporaryFiles) {
  try {
    ffmpeg.off("log", listeners.handleLog);
  } catch {}
  try {
    ffmpeg.off("progress", listeners.handleProgress);
  } catch {}
  for (const fileName of [...temporaryFiles, "out.mp4"]) {
    try {
      await ffmpeg.deleteFile(fileName);
    } catch {}
  }
}

async function executeUntilDoneOrCancelled(ffmpeg, args, isCancelled) {
  const abortController = new AbortController();
  const cancelTimer = setInterval(() => {
    if (isCancelled()) abortController.abort();
  }, CANCEL_POLL_INTERVAL_MS);
  try {
    const exitCode = await ffmpeg.exec(args, -1, { signal: abortController.signal });
    return { cancelled: false, exitCode };
  } catch (reason) {
    if (isCancelled() || (reason && reason.name === "AbortError")) {
      try {
        ffmpeg.terminate();
      } catch {}
      discardFfmpeg();
      return { cancelled: true, exitCode: null };
    }
    throw reason;
  } finally {
    clearInterval(cancelTimer);
  }
}

function describePreparedAudio(audioBuffer, wavBytes) {
  return {
    packets: null,
    sampleRate: audioBuffer.sampleRate,
    channels: audioBuffer.numberOfChannels,
    seconds: audioBuffer.length / audioBuffer.sampleRate,
    bytes: wavBytes.byteLength
  };
}

async function prepareAudioTrack(ffmpeg, renderAudio, wording, registerTemporaryFile) {
  if (typeof renderAudio !== "function") throw makeAudioFailure(wording.missingSource);

  let audioBuffer;
  try {
    audioBuffer = await renderAudio();
  } catch (reason) {
    throw makeAudioFailure(wording.renderFailed + reasonText(reason), wording.keepCause ? reason : null);
  }
  if (!audioBuffer || !audioBuffer.length) throw makeAudioFailure(wording.emptyMix);

  const wavBytes = encodeAudioBufferAsWav(audioBuffer);
  await ffmpeg.writeFile("audio.wav", wavBytes);
  registerTemporaryFile("audio.wav");
  return describePreparedAudio(audioBuffer, wavBytes);
}

async function readFinishedMp4(ffmpeg, wording) {
  let rawOutput;
  try {
    rawOutput = await ffmpeg.readFile("out.mp4");
  } catch (reason) {
    throw makeFfmpegFailure(wording.missingOutput + reasonText(reason), reason);
  }
  const outputBytes = rawOutput instanceof Uint8Array ? rawOutput : new Uint8Array(rawOutput);
  if (!outputBytes || !outputBytes.byteLength) throw makeFfmpegFailure(wording.emptyOutput);
  return new Blob([outputBytes], { type: "video/mp4" });
}

function cancelledOutcome({ codec, width, height, fps, frames, mode }) {
  return {
    status: "cancelled",
    cancelled: true,
    blob: null,
    codec,
    width,
    height,
    fps,
    frames,
    mode,
    audio: null
  };
}

function exitCodeFailure(exitCode, recentLogLines) {
  return makeFfmpegFailure(
    "FFmpeg keluar dengan kode " + exitCode + ". " + recentLogLines.slice(-4).join(" | ")
  );
}

async function combineVideoAndAudio({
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
  const ffmpeg = await ensureFfmpegReady({ onProgress: (info) => onProgress(info) });
  const listeners = attachSessionListeners(ffmpeg, onProgress, (percent) =>
    percent != null ? "Menggabungkan audio… " + percent + "%" : "Menggabungkan audio…"
  );
  const temporaryFiles = [];

  try {
    onProgress({
      phase: "fallback",
      stage: "hybrid",
      message: "Menggabungkan video WebCodecs + audio FFmpeg (mode cepat)…"
    });
    await ffmpeg.writeFile("video.mp4", videoBytes instanceof Uint8Array ? videoBytes : new Uint8Array(videoBytes));
    temporaryFiles.push("video.mp4");

    const audioInfo = await prepareAudioTrack(
      ffmpeg,
      renderAudio,
      {
        missingSource: "Audio diminta tetapi tidak ada sumber campuran audio.",
        renderFailed: "Campuran audio gagal disiapkan: ",
        emptyMix: "Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.",
        keepCause: false
      },
      (fileName) => temporaryFiles.push(fileName)
    );
    onProgress({ phase: "audio", stage: "ok", ...audioInfo });

    const muxArguments = [
      "-hide_banner", "-loglevel", "error",
      "-i", "video.mp4",
      "-i", "audio.wav",
      "-map", "0:v:0",
      "-map", "1:a:0",
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "128k",
      "-shortest",
      "-movflags", "+faststart",
      "out.mp4"
    ];

    let outcome;
    try {
      outcome = await executeUntilDoneOrCancelled(ffmpeg, muxArguments, isCancelled);
    } catch (reason) {
      const failure = makeFfmpegFailure("FFmpeg gagal memux audio: " + reasonText(reason), reason);
      failure.audioFailure = true;
      throw failure;
    }
    if (outcome.cancelled) {
      const cancelled = cancelledOutcome({ codec: videoCodec, width, height, fps, frames, mode: "hybrid" });
      onProgress({ phase: "batal", ...cancelled });
      return cancelled;
    }
    if (outcome.exitCode !== 0) {
      const failure = exitCodeFailure(outcome.exitCode, listeners.recentLogLines);
      failure.audioFailure = true;
      throw failure;
    }

    const blob = await readFinishedMp4(ffmpeg, {
      missingOutput: "FFmpeg tidak menghasilkan output: ",
      emptyOutput: "FFmpeg menghasilkan MP4 kosong."
    });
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
    onProgress({ phase: "selesai", ...result, bytes: blob.size });
    return result;
  } finally {
    await closeSession(ffmpeg, listeners, temporaryFiles);
  }
}

function averageStageTimings(timings, frameCount) {
  const divisor = Math.max(1, frameCount);
  return Object.fromEntries(Object.entries(timings).map(([stage, total]) => [stage, total / divisor]));
}

async function exportFramesWithFfmpeg({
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
  const exportStartedAt = performance.now();
  const reportProgress = (info) =>
    onProgress({ total: totalFrames, elapsedMs: performance.now() - exportStartedAt, ...info });

  const ffmpeg = await ensureFfmpegReady({ onProgress: (info) => reportProgress(info) });
  onProgress({
    phase: "fallback",
    stage: "ffmpeg",
    message: "Menggunakan FFmpeg WASM sebagai fallback audio/video."
  });

  const listeners = attachSessionListeners(ffmpeg, onProgress, (percent, event) => {
    const elapsedSeconds = event && typeof event.time === "number" ? (event.time / 1000000).toFixed(1) : null;
    if (percent == null) return "Encoding video…";
    return "Encoding video… " + percent + "%" + (elapsedSeconds ? " (" + elapsedSeconds + "s)" : "");
  });
  const temporaryFiles = [];

  try {
    let audioInfo = null;
    if (audioRequested) {
      if (typeof renderAudio !== "function") {
        throw makeAudioFailure("Audio diminta tetapi tidak ada sumber campuran audio untuk FFmpeg.");
      }
      reportProgress({ phase: "fallback", stage: "audio", message: "Menyiapkan audio PCM…" });
      audioInfo = await prepareAudioTrack(
        ffmpeg,
        renderAudio,
        {
          missingSource: "Audio diminta tetapi tidak ada sumber campuran audio untuk FFmpeg.",
          renderFailed: "Campuran audio gagal disiapkan untuk FFmpeg: ",
          emptyMix: "Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.",
          keepCause: true
        },
        (fileName) => temporaryFiles.push(fileName)
      );
      reportProgress({ phase: "audio", stage: "ok", ...audioInfo });
    }
    const hasAudio = audioInfo !== null;

    const recentFrameDurations = [];
    const stageTimings = { prepare: 0, render: 0, encode: 0, queue: 0 };
    let stoppedDuringFrames = false;

    for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
      if (isCancelled()) {
        stoppedDuringFrames = true;
        break;
      }
      const frameStartedAt = performance.now();
      const frameTimeMs = startMs + frameIndex * frameDurationMs;
      if (prepareFrame) await prepareFrame(frameTimeMs);

      const renderStartedAt = performance.now();
      renderFrame(frameTimeMs);
      if (snapshot && snapshot.ctx && snapshot.canvas && snapshot.canvas !== canvas) {
        snapshot.ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height);
      }

      const jpegStartedAt = performance.now();
      const jpegBytes = await captureCanvasJpeg(
        snapshot && snapshot.canvas ? snapshot.canvas : canvas,
        jpegQuality
      );
      const fileName = frameFileName(frameIndex + 1);
      await ffmpeg.writeFile(fileName, jpegBytes);
      temporaryFiles.push(fileName);
      const jpegFinishedAt = performance.now();

      stageTimings.prepare += renderStartedAt - frameStartedAt;
      stageTimings.render += jpegStartedAt - renderStartedAt;
      stageTimings.encode += jpegFinishedAt - jpegStartedAt;

      const wholeFrameMs = performance.now() - frameStartedAt;
      recentFrameDurations.push(wholeFrameMs);
      if (recentFrameDurations.length > 60) recentFrameDurations.shift();
      const averageFrameMs =
        recentFrameDurations.reduce((sum, duration) => sum + duration, 0) / recentFrameDurations.length;

      reportProgress({
        phase: "render",
        frame: frameIndex + 1,
        msPerFrame: wholeFrameMs,
        avgMs: averageFrameMs,
        minMs: Math.min(...recentFrameDurations),
        maxMs: Math.max(...recentFrameDurations),
        renderFps: 1000 / averageFrameMs,
        etaMs: averageFrameMs * (totalFrames - frameIndex - 1),
        encodedBytes: jpegBytes.byteLength
      });
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    if (stoppedDuringFrames || isCancelled()) {
      try {
        ffmpeg.terminate();
      } catch {}
      discardFfmpeg();
      const cancelled = cancelledOutcome({
        codec,
        width,
        height,
        fps,
        frames: temporaryFiles.filter((fileName) => fileName.endsWith(".jpg")).length,
        mode: "ffmpeg"
      });
      reportProgress({ phase: "batal", ...cancelled });
      return cancelled;
    }

    reportProgress({ phase: "fallback", stage: "encode", message: "Encoding…" });
    const encodeArguments = buildEncodeArguments({
      fps,
      hasAudio,
      codec,
      crf: crf || (codec === "h265" ? 30 : 26)
    });

    const encodeStartedAt = performance.now();
    let outcome;
    try {
      outcome = await executeUntilDoneOrCancelled(ffmpeg, encodeArguments, isCancelled);
    } catch (reason) {
      const failure = makeFfmpegFailure("FFmpeg gagal menjalankan encoding: " + reasonText(reason), reason);
      if (hasAudio) failure.audioFailure = true;
      throw failure;
    }
    if (outcome.cancelled) {
      const cancelled = cancelledOutcome({ codec, width, height, fps, frames: totalFrames, mode: "ffmpeg" });
      reportProgress({ phase: "batal", ...cancelled });
      return cancelled;
    }
    stageTimings.queue += performance.now() - encodeStartedAt;

    if (outcome.exitCode !== 0) {
      const failure = exitCodeFailure(outcome.exitCode, listeners.recentLogLines);
      if (hasAudio) failure.audioFailure = true;
      throw failure;
    }

    const blob = await readFinishedMp4(ffmpeg, {
      missingOutput: "FFmpeg tidak menghasilkan file output: ",
      emptyOutput: "FFmpeg menghasilkan file MP4 kosong."
    });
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
      profile: averageStageTimings(stageTimings, totalFrames)
    };
    reportProgress({ phase: "selesai", ...result, bytes: blob.size });
    return result;
  } finally {
    await closeSession(ffmpeg, listeners, temporaryFiles);
  }
}

export {
  defaultEndpoints as DEFAULT_FFMPEG_CONFIG,
  coreRelease as FFMPEG_CORE_VERSION,
  wrapperRelease as FFMPEG_WRAPPER_VERSION,
  encodeAudioBufferAsWav as audioBufferToWav,
  buildEncodeArguments as buildFFmpegArgs,
  captureCanvasJpeg as canvasToJpegBytes,
  exportFramesWithFfmpeg as runFFmpegFrameExport,
  resolvePublicConfig as ffmpegConfig,
  hasLoadedFfmpeg as isFFmpegLoaded,
  ensureFfmpegReady as loadFFmpeg,
  combineVideoAndAudio as muxVideoWithAudioFFmpeg,
  downloadAssetAsBlobUrl as preloadToBlobURL,
  discardFfmpeg as resetFFmpeg,
  replaceConfigForTests as setFFmpegConfigForTests,
  replaceModuleLoaderForTests as setFFmpegModuleLoaderForTests
};
