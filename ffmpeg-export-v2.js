var ue = "0.12.10",
  Y = "0.12.6",
  fe = {
    moduleURL: "/ffmpeg/index.js?v=" + ue,
    coreURL: "/ffmpeg-core/ffmpeg-core.js?v=" + Y,
    wasmURL: "/ffmpeg-core/ffmpeg-core.wasm?v=" + Y
  };
function obj() {
  let secondarySpanMs = typeof globalThis < 'u' && globalThis.MC_FFMPEG_CONFIG || {};
  return {
    ...fe,
    ...secondarySpanMs
  };
}
var B = null,
  val = null,
  te = a => import(a),
  ae = null;
function process(a) {
  te = typeof a == "function" ? a : secondaryCanvasCtx => import(secondaryCanvasCtx);
}
function compute(a) {
  ae = a || null;
}
function render() {
  return !!(val && val.loaded);
}
function apply() {
  if (val) try {
    val.terminate();
  } catch {}
  val = null, B = null;
}
function get(a) {
  try {
    let secondarySpanMs = typeof location < 'u' && location.href ? location.href : "http://localhost/";
    return new URL(a, secondarySpanMs).href;
  } catch {
    return a;
  }
}
function update(a, b) {
  let error = new Error(a);
  return error.ffmpegFailure = true, b && (error.cause = b), error;
}
async function build(a, {
  onProgress: b = () => {},
  stage: activeLayerItem = "ffmpeg-download",
  label: secondaryLineOffset = "Mengunduh FFmpeg"
} = {}) {
  if (typeof fetch != "function" || typeof Blob > 'u' || typeof URL > 'u' || typeof URL.createObjectURL != "function") return a;
  try {
    let secondarySpanMs = await fetch(a, {
      cache: "force-cache"
    });
    if (!secondarySpanMs.ok || !secondarySpanMs.body || typeof secondarySpanMs.body.getReader != "function") return a;
    let secondaryNotifyFn = Number(secondarySpanMs.headers.get("content-length")) || 0,
      getReader = secondarySpanMs.body.getReader(),
      arr = [],
      n = 0,
      n2 = 0,
      primaryComputeFn = 0;
    for (;;) {
      let {
        done: secondaryCharOffset,
        value: secondaryCleanupFn
      } = await getReader.read();
      if (secondaryCharOffset) break;
      arr.push(secondaryCleanupFn), n += secondaryCleanupFn.length;
      let now = Date.now(),
        secondarySlotIndex = secondaryNotifyFn ? Math.max(1, secondaryNotifyFn / 100) : 4 * 1048576;
      if (!secondaryCharOffset && n - n2 < secondarySlotIndex && now - primaryComputeFn < 300) continue;
      n2 = n, primaryComputeFn = now;
      let secondaryDeltaMs = secondaryNotifyFn ? '\x20' + Math.round(n / secondaryNotifyFn * 100) + '%' : '',
        secondaryRateVal = secondaryNotifyFn ? '\x20(' + (n / 1048576).toFixed(1) + '/' + (secondaryNotifyFn / 1048576).toFixed(1) + " MB)" : '';
      b({
        phase: "fallback",
        stage: activeLayerItem,
        loaded: n,
        total: secondaryNotifyFn,
        message: '' + secondaryLineOffset + secondaryDeltaMs + secondaryRateVal
      });
    }
    let secondaryCancelFn = activeLayerItem === "ffmpeg-wasm" ? "application/wasm" : "text/javascript";
    return URL.createObjectURL(new Blob(arr, {
      type: secondaryCancelFn
    }));
  } catch {
    return a;
  }
}
async function handle({
  onProgress: a = () => {}
} = {}) {
  return B || (B = (async () => {
    let secondaryParentRef = {
      ...obj(),
      ...(ae || {})
    };
    a({
      phase: "fallback",
      stage: "ffmpeg-load",
      message: "Memuat FFmpeg WASM..."
    });
    let secondarySpanMs;
    try {
      secondarySpanMs = await te(secondaryParentRef.moduleURL);
    } catch (secondaryCancelFn) {
      throw B = null, update("Gagal memuat modul FFmpeg (" + secondaryParentRef.moduleURL + "): " + (secondaryCancelFn && secondaryCancelFn.message || secondaryCancelFn), secondaryCancelFn);
    }
    let secondaryNotifyFn = secondarySpanMs && (secondarySpanMs.FFmpeg || secondarySpanMs.default && secondarySpanMs.default.FFmpeg || secondarySpanMs.default);
    if (typeof secondaryNotifyFn != "function") throw B = null, update("Modul FFmpeg tidak mengekspor kelas FFmpeg.");
    let secondaryStepMs = new secondaryNotifyFn(),
      arr = [];
    try {
      let secondaryCancelFn = await build(get(secondaryParentRef.coreURL), {
        onProgress: a,
        stage: "ffmpeg-core",
        label: "Mengunduh inti FFmpeg"
      });
      secondaryCancelFn.startsWith("blob:") && arr.push(secondaryCancelFn);
      let secondaryCharOffset = await build(get(secondaryParentRef.wasmURL), {
        onProgress: a,
        stage: "ffmpeg-wasm",
        label: "Mengunduh WASM FFmpeg"
      });
      secondaryCharOffset.startsWith("blob:") && arr.push(secondaryCharOffset), await secondaryStepMs.load({
        coreURL: secondaryCancelFn,
        wasmURL: secondaryCharOffset
      });
    } catch (secondaryCancelFn) {
      throw B = null, update("Gagal menginisialisasi FFmpeg WASM: " + (secondaryCancelFn && secondaryCancelFn.message || secondaryCancelFn), secondaryCancelFn);
    } finally {
      for (let secondaryCancelFn of arr) try {
        URL.revokeObjectURL(secondaryCancelFn);
      } catch {}
    }
    return val = secondaryStepMs, a({
      phase: "fallback",
      stage: "ffmpeg-ready",
      message: "FFmpeg ready"
    }), secondaryStepMs;
  })(), B);
}
function pendingBadgeEl({
  fps: a = 30,
  hasAudio: secondaryCanvasCtx = false,
  codec: primaryFrameTime = "h264",
  crf: a4 = 26,
  audioBitrate: a5 = 128,
  preset: a6 = "ultrafast"
} = {}) {
  let arr = ["-hide_banner", "-loglevel", "error", "-framerate", String(a), '-i', "frame%06d.jpg"];
  return secondaryCanvasCtx && arr.push('-i', "audio.wav"), arr.push("-c:v", primaryFrameTime === "h265" ? "libx265" : "libx264"), arr.push("-preset", a6, "-crf", String(a4), "-pix_fmt", "yuv420p"), primaryFrameTime === "h265" && arr.push("-tag:v", "hvc1"), secondaryCanvasCtx && arr.push("-c:a", "aac", "-b:a", Math.round(a5) + 'k', "-shortest"), arr.push("-movflags", "+faststart", "out.mp4"), arr;
}
function uint8Array(a) {
  let secondarySpanMs = a.numberOfChannels,
    secondaryNotifyFn = a.sampleRate,
    secondaryCancelFn = a.length,
    n = 2,
    secondaryCharOffset = secondarySpanMs * n,
    secondaryCleanupFn = secondaryCancelFn * secondaryCharOffset,
    arrayBuffer = new ArrayBuffer(44 + secondaryCleanupFn),
    dataView = new DataView(arrayBuffer),
    fn = (secondaryCanvasCtx, b) => {
      for (let primaryComputeFn = 0; primaryComputeFn < b.length; primaryComputeFn++) dataView.setUint8(secondaryCanvasCtx + primaryComputeFn, b.charCodeAt(primaryComputeFn));
    };
  fn(0, "RIFF"), dataView.setUint32(4, 36 + secondaryCleanupFn, true), fn(8, "WAVE"), fn(12, "fmt "), dataView.setUint32(16, 16, true), dataView.setUint16(20, 1, true), dataView.setUint16(22, secondarySpanMs, true), dataView.setUint32(24, secondaryNotifyFn, true), dataView.setUint32(28, secondaryNotifyFn * secondaryCharOffset, true), dataView.setUint16(32, secondaryCharOffset, true), dataView.setUint16(34, 8 * n, true), fn(36, "data"), dataView.setUint32(40, secondaryCleanupFn, true);
  let arr = [];
  for (let primaryComputeFn = 0; primaryComputeFn < secondarySpanMs; primaryComputeFn++) arr.push(a.getChannelData(primaryComputeFn));
  let int16Array = new Int16Array(arrayBuffer, 44, secondaryCancelFn * secondarySpanMs),
    n2 = 0;
  for (let primaryComputeFn = 0; primaryComputeFn < secondaryCancelFn; primaryComputeFn++) for (let pendingSiblingEl = 0; pendingSiblingEl < secondarySpanMs; pendingSiblingEl++) {
    let max = Math.max(-1, Math.min(1, arr[pendingSiblingEl][primaryComputeFn] || 0));
    int16Array[n2++] = max < 0 ? max * 32768 | 0 : max * 32767 | 0;
  }
  return new Uint8Array(arrayBuffer);
}
async function primaryPitchFlag(a, b = 0.85) {
  if (typeof a.toBlob == "function") {
    let secondarySpanMs = await new Promise((secondaryCanvasCtx, activeLayerItem) => {
      a.toBlob(primaryFrameTime => primaryFrameTime ? secondaryCanvasCtx(primaryFrameTime) : activeLayerItem(new Error("toBlob menghasilkan null")), "image/jpeg", b);
    });
    return new Uint8Array(await secondarySpanMs.arrayBuffer());
  }
  if (typeof a.convertToBlob == "function") {
    let secondarySpanMs = await a.convertToBlob({
      type: "image/jpeg",
      quality: b
    });
    return new Uint8Array(await secondarySpanMs.arrayBuffer());
  }
  throw new Error("Canvas tidak mendukung toBlob/convertToBlob untuk frame JPEG.");
}
var de = a => "frame" + String(a).padStart(6, '0') + ".jpg",
  re = 40;
async function cleanupFn({
  videoBytes: a,
  videoCodec: a5 = "h264",
  width: secondaryCanvasCtx,
  height: primaryFrameTime,
  fps: a6 = 30,
  frames: a7 = null,
  renderAudio: a4,
  onProgress: a8 = () => {},
  isCancelled: a9 = () => false
}) {
  let secondarySpanMs = await handle({
      onProgress: a10 => a8(a10)
    }),
    arr = [],
    fn = a10 => {
      arr.push(a10 && a10.message ? String(a10.message) : String(a10 || '')), arr.length > re && arr.shift();
    };
  try {
    secondarySpanMs.on("log", fn);
  } catch {}
  let primaryLookupMap = a10 => {
    let secondaryNotifyFn = a10 && typeof a10.progress == "number" ? a10.progress : null,
      secondaryCancelFn = secondaryNotifyFn != null ? Math.min(100, Math.max(0, Math.round(secondaryNotifyFn * 100))) : null;
    a8({
      phase: "fallback",
      stage: "encode-progress",
      progress: secondaryNotifyFn,
      message: secondaryCancelFn != null ? "Menggabungkan audio… " + secondaryCancelFn + '%' : "Menggabungkan audio…"
    });
  };
  try {
    secondarySpanMs.on("progress", primaryLookupMap);
  } catch {}
  let primaryEndMs = [];
  try {
    if (a8({
      phase: "fallback",
      stage: "hybrid",
      message: "Menggabungkan video WebCodecs + audio FFmpeg (mode cepat)…"
    }), await secondarySpanMs.writeFile("video.mp4", a instanceof Uint8Array ? a : new Uint8Array(a)), primaryEndMs.push("video.mp4"), typeof a4 != "function") {
      let error = new Error("Audio diminta tetapi tidak ada sumber campuran audio.");
      throw error.audioFailure = true, error;
    }
    let secondaryNotifyFn;
    try {
      secondaryNotifyFn = await a4();
    } catch (secondaryCleanupFn) {
      let error = new Error("Campuran audio gagal disiapkan: " + (secondaryCleanupFn && secondaryCleanupFn.message || secondaryCleanupFn));
      throw error.audioFailure = true, error;
    }
    if (!secondaryNotifyFn || !secondaryNotifyFn.length) {
      let error = new Error("Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.");
      throw error.audioFailure = true, error;
    }
    let res = uint8Array(secondaryNotifyFn);
    await secondarySpanMs.writeFile("audio.wav", res), primaryEndMs.push("audio.wav");
    let secondaryParentRef = {
      packets: null,
      sampleRate: secondaryNotifyFn.sampleRate,
      channels: secondaryNotifyFn.numberOfChannels,
      seconds: secondaryNotifyFn.length / secondaryNotifyFn.sampleRate,
      bytes: res.byteLength
    };
    a8({
      phase: "audio",
      stage: 'ok',
      ...secondaryParentRef
    });
    let primaryCleanupFn = ["-hide_banner", "-loglevel", "error", '-i', "video.mp4", '-i', "audio.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", "out.mp4"],
      abortController = new AbortController(),
      primaryHeaderEl = setInterval(() => {
        a9() && abortController.abort();
      }, 100),
      n = 0;
    try {
      n = await secondarySpanMs.exec(primaryCleanupFn, -1, {
        signal: abortController.signal
      });
    } catch (secondaryCleanupFn) {
      if (clearInterval(primaryHeaderEl), a9() || secondaryCleanupFn && secondaryCleanupFn.name === "AbortError") {
        try {
          secondarySpanMs.terminate();
        } catch {}
        apply();
        let secondaryDirtyFlag = {
          status: "cancelled",
          cancelled: true,
          blob: null,
          codec: a5,
          width: secondaryCanvasCtx,
          height: primaryFrameTime,
          fps: a6,
          frames: a7,
          mode: "hybrid",
          audio: null
        };
        return a8({
          phase: "batal",
          ...secondaryDirtyFlag
        }), secondaryDirtyFlag;
      }
      let primaryBadgeEl = update("FFmpeg gagal memux audio: " + (secondaryCleanupFn && secondaryCleanupFn.message || secondaryCleanupFn), secondaryCleanupFn);
      throw primaryBadgeEl.audioFailure = true, primaryBadgeEl;
    }
    if (clearInterval(primaryHeaderEl), n !== 0) {
      let primaryBadgeEl = update("FFmpeg keluar dengan kode " + n + '.\x20' + arr.slice(-4).join(" | "));
      throw primaryBadgeEl.audioFailure = true, primaryBadgeEl;
    }
    let secondaryCancelFn;
    try {
      secondaryCancelFn = await secondarySpanMs.readFile("out.mp4");
    } catch (secondaryCleanupFn) {
      throw update("FFmpeg tidak menghasilkan output: " + (secondaryCleanupFn && secondaryCleanupFn.message || secondaryCleanupFn), secondaryCleanupFn);
    }
    let secondaryCharOffset = secondaryCancelFn instanceof Uint8Array ? secondaryCancelFn : new Uint8Array(secondaryCancelFn);
    if (!secondaryCharOffset || !secondaryCharOffset.byteLength) throw update("FFmpeg menghasilkan MP4 kosong.");
    let blob = new Blob([secondaryCharOffset], {
        type: "video/mp4"
      }),
      secondaryPlayState = {
        status: "success",
        cancelled: false,
        blob: blob,
        codec: a5,
        width: secondaryCanvasCtx,
        height: primaryFrameTime,
        fps: a6,
        frames: a7,
        mode: "hybrid",
        bitrate: null,
        audio: secondaryParentRef,
        audioError: null
      };
    return a8({
      phase: "selesai",
      ...secondaryPlayState,
      bytes: blob.size
    }), secondaryPlayState;
  } finally {
    try {
      secondarySpanMs.off("log", fn);
    } catch {}
    try {
      secondarySpanMs.off("progress", primaryLookupMap);
    } catch {}
    for (let secondaryNotifyFn of [...primaryEndMs, "out.mp4"]) try {
      await secondarySpanMs.deleteFile(secondaryNotifyFn);
    } catch {}
  }
}
async function updateClock({
  canvas: a,
  snapshot: secondaryCanvasCtx,
  renderFrame: primaryFrameTime,
  prepareFrame: a5 = null,
  startMs: a6 = 0,
  endMs: a4,
  fps: a7 = 30,
  bitrate: a8 = 6000000,
  codec: a9 = "h264",
  crf: a10 = null,
  jpegQuality: a11 = 0.85,
  renderAudio: a12 = null,
  audioRequested: a13 = false,
  onProgress: a14 = () => {},
  isCancelled: a15 = () => false
}) {
  let secondarySpanMs = a.width - a.width % 2,
    secondaryNotifyFn = a.height - a.height % 2,
    secondaryCancelFn = 1000 / a7,
    max = Math.max(1, Math.round((a4 - a6) / secondaryCancelFn) + 1),
    now = performance.now(),
    fn = a16 => a14({
      total: max,
      elapsedMs: performance.now() - now,
      ...a16
    }),
    secondaryCharOffset = await handle({
      onProgress: a16 => fn(a16)
    });
  a14({
    phase: "fallback",
    stage: "ffmpeg",
    message: "Menggunakan FFmpeg WASM sebagai fallback audio/video."
  });
  let arr = [],
    primaryLookupMap = a16 => {
      let secondarySlotIndex = a16 && a16.message ? String(a16.message) : String(a16 || '');
      arr.push(secondarySlotIndex), arr.length > re && arr.shift();
    };
  try {
    secondaryCharOffset.on("log", primaryLookupMap);
  } catch {}
  let primaryErrorList = a16 => {
    let secondarySlotIndex = a16 && typeof a16.progress == "number" ? a16.progress : null,
      secondaryDeltaMs = secondarySlotIndex != null ? Math.min(100, Math.max(0, Math.round(secondarySlotIndex * 100))) : null,
      secondaryRateVal = a16 && typeof a16.time == "number" ? (a16.time / 1000000).toFixed(1) : null;
    a14({
      phase: "fallback",
      stage: "encode-progress",
      progress: secondarySlotIndex,
      message: secondaryDeltaMs != null ? "Encoding video… " + secondaryDeltaMs + '%' + (secondaryRateVal ? '\x20(' + secondaryRateVal + 's)' : '') : "Encoding video…"
    });
  };
  try {
    secondaryCharOffset.on("progress", primaryErrorList);
  } catch {}
  let primaryEndMs = [],
    secondaryCleanupFn = null;
  try {
    let flag = false,
      secondarySlotIndex = null;
    if (a13) {
      if (typeof a12 != "function") {
        let error = new Error("Audio diminta tetapi tidak ada sumber campuran audio untuk FFmpeg.");
        throw error.audioFailure = true, error;
      }
      fn({
        phase: "fallback",
        stage: "audio",
        message: "Menyiapkan audio PCM…"
      });
      let secondaryGainVal;
      try {
        secondaryGainVal = await a12();
      } catch (secondaryWidthPx) {
        let error = new Error("Campuran audio gagal disiapkan untuk FFmpeg: " + (secondaryWidthPx && secondaryWidthPx.message || secondaryWidthPx));
        throw error.audioFailure = true, error.cause = secondaryWidthPx, error;
      }
      if (!secondaryGainVal || !secondaryGainVal.length) {
        let error = new Error("Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.");
        throw error.audioFailure = true, error;
      }
      let primaryBadgeEl = uint8Array(secondaryGainVal);
      await secondaryCharOffset.writeFile("audio.wav", primaryBadgeEl), primaryEndMs.push("audio.wav"), flag = true, secondarySlotIndex = {
        packets: null,
        sampleRate: secondaryGainVal.sampleRate,
        channels: secondaryGainVal.numberOfChannels,
        seconds: secondaryGainVal.length / secondaryGainVal.sampleRate,
        bytes: primaryBadgeEl.byteLength
      }, fn({
        phase: "audio",
        stage: 'ok',
        ...secondarySlotIndex
      });
    }
    let primaryCleanupFn = [],
      secondaryParentRef = {
        prepare: 0,
        render: 0,
        encode: 0,
        queue: 0
      },
      activeFrameTime = false;
    for (let n2 = 0; n2 < max; n2++) {
      if (a15()) {
        activeFrameTime = true;
        break;
      }
      let now3 = performance.now(),
        secondaryGainVal = a6 + n2 * secondaryCancelFn;
      a5 && (await a5(secondaryGainVal));
      let now4 = performance.now();
      primaryFrameTime(secondaryGainVal);
      secondaryCanvasCtx && secondaryCanvasCtx.ctx && secondaryCanvasCtx.canvas && secondaryCanvasCtx.canvas !== a && secondaryCanvasCtx.ctx.drawImage(a, 0, 0, a.width, a.height);
      let now5 = performance.now(),
        secondaryWidthPx = await primaryPitchFlag(secondaryCanvasCtx && secondaryCanvasCtx.canvas ? secondaryCanvasCtx.canvas : a, a11),
        primaryBadgeEl = de(n2 + 1);
      await secondaryCharOffset.writeFile(primaryBadgeEl, secondaryWidthPx), primaryEndMs.push(primaryBadgeEl);
      let now6 = performance.now();
      secondaryParentRef.prepare += now4 - now3, secondaryParentRef.render += now5 - now4, secondaryParentRef.encode += now6 - now5;
      let secondaryHeightPx = performance.now() - now3;
      primaryCleanupFn.push(secondaryHeightPx), primaryCleanupFn.length > 60 && primaryCleanupFn.shift();
      let secondaryByteOffset = primaryCleanupFn.reduce((a16, b) => a16 + b, 0) / primaryCleanupFn.length;
      fn({
        phase: "render",
        frame: n2 + 1,
        msPerFrame: secondaryHeightPx,
        avgMs: secondaryByteOffset,
        minMs: Math.min(...primaryCleanupFn),
        maxMs: Math.max(...primaryCleanupFn),
        renderFps: 1000 / secondaryByteOffset,
        etaMs: secondaryByteOffset * (max - n2 - 1),
        encodedBytes: secondaryWidthPx.byteLength
      }), await new Promise(a16 => setTimeout(a16, 0));
    }
    if (activeFrameTime || a15()) {
      try {
        secondaryCharOffset.terminate();
      } catch {}
      apply();
      let secondaryDirtyFlag = {
        status: "cancelled",
        cancelled: true,
        blob: null,
        codec: a9,
        width: secondarySpanMs,
        height: secondaryNotifyFn,
        fps: a7,
        frames: primaryEndMs.filter(a16 => a16.endsWith(".jpg")).length,
        mode: "ffmpeg",
        audio: null
      };
      return fn({
        phase: "batal",
        ...secondaryDirtyFlag
      }), secondaryDirtyFlag;
    }
    fn({
      phase: "fallback",
      stage: "encode",
      message: "Encoding…"
    });
    let res = pendingBadgeEl({
      fps: a7,
      hasAudio: flag,
      codec: a9,
      crf: a10 || (a9 === "h265" ? 30 : 26)
    });
    secondaryCleanupFn = new AbortController();
    let primaryHeaderEl = setInterval(() => {
        a15() && secondaryCleanupFn.abort();
      }, 100),
      n = 0,
      now2 = performance.now();
    try {
      n = await secondaryCharOffset.exec(res, -1, {
        signal: secondaryCleanupFn.signal
      });
    } catch (secondaryGainVal) {
      if (clearInterval(primaryHeaderEl), a15() || secondaryGainVal && secondaryGainVal.name === "AbortError") {
        try {
          secondaryCharOffset.terminate();
        } catch {}
        apply();
        let secondaryDirtyFlag = {
          status: "cancelled",
          cancelled: true,
          blob: null,
          codec: a9,
          width: secondarySpanMs,
          height: secondaryNotifyFn,
          fps: a7,
          frames: max,
          mode: "ffmpeg",
          audio: null
        };
        return fn({
          phase: "batal",
          ...secondaryDirtyFlag
        }), secondaryDirtyFlag;
      }
      let primaryBadgeEl = update("FFmpeg gagal menjalankan encoding: " + (secondaryGainVal && secondaryGainVal.message || secondaryGainVal), secondaryGainVal);
      throw flag && (primaryBadgeEl.audioFailure = true), primaryBadgeEl;
    }
    if (clearInterval(primaryHeaderEl), secondaryParentRef.queue += performance.now() - now2, n !== 0) {
      let primaryBadgeEl = update("FFmpeg keluar dengan kode " + n + '.\x20' + arr.slice(-4).join(" | "));
      throw flag && (primaryBadgeEl.audioFailure = true), primaryBadgeEl;
    }
    let secondaryDeltaMs;
    try {
      secondaryDeltaMs = await secondaryCharOffset.readFile("out.mp4");
    } catch (secondaryGainVal) {
      throw update("FFmpeg tidak menghasilkan file output: " + (secondaryGainVal && secondaryGainVal.message || secondaryGainVal), secondaryGainVal);
    }
    let secondaryRateVal = secondaryDeltaMs instanceof Uint8Array ? secondaryDeltaMs : new Uint8Array(secondaryDeltaMs);
    if (!secondaryRateVal || secondaryRateVal.byteLength === 0) throw update("FFmpeg menghasilkan file MP4 kosong.");
    let blob = new Blob([secondaryRateVal], {
        type: "video/mp4"
      }),
      secondaryPlayState = {
        status: "success",
        cancelled: false,
        blob: blob,
        codec: a9,
        width: secondarySpanMs,
        height: secondaryNotifyFn,
        fps: a7,
        frames: max,
        mode: "ffmpeg",
        bitrate: a8,
        audio: secondarySlotIndex,
        audioError: null,
        profile: Object.fromEntries(Object.entries(secondaryParentRef).map(([a16, a17]) => [a16, a17 / Math.max(1, max)]))
      };
    return fn({
      phase: "selesai",
      ...secondaryPlayState,
      bytes: blob.size
    }), secondaryPlayState;
  } finally {
    try {
      secondaryCharOffset.off("log", primaryLookupMap);
    } catch {}
    try {
      secondaryCharOffset.off("progress", primaryErrorList);
    } catch {}
    for (let secondarySlotIndex of [...primaryEndMs, "out.mp4"]) try {
      await secondaryCharOffset.deleteFile(secondarySlotIndex);
    } catch {}
  }
}
export { fe as DEFAULT_FFMPEG_CONFIG, Y as FFMPEG_CORE_VERSION, ue as FFMPEG_WRAPPER_VERSION, uint8Array as audioBufferToWav, pendingBadgeEl as buildFFmpegArgs, primaryPitchFlag as canvasToJpegBytes, updateClock as exportFramesFFmpeg, obj as ffmpegConfig, render as isFFmpegLoaded, handle as loadFFmpeg, cleanupFn as muxVideoWithAudioFFmpeg, build as preloadToBlobURL, apply as resetFFmpeg, compute as setFFmpegConfigForTests, process as setFFmpegModuleLoaderForTests };
