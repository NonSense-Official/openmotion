import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { runFFmpegFrameExport, muxVideoWithAudioFFmpeg } from '../io/ffmpeg-export.js';
import { lerpScalar } from './easing.js';
import { loadMediaMuxer, probeAudioEncoderProfile, detectExportApis, probeVideoEncoderProfile, Mp4PacketMuxer, MAX_VIDEO_PACKET_QUEUE } from '../effects/webgl-engine.js';

export function initRuntimeExport() {
var jn = a => new Promise(secondaryCanvasCtx => setTimeout(secondaryCanvasCtx, a)),
  Ft = 48000;
async function secondaryShaderProg(a, b, c = () => {}, {
  quick: d = false
} = {}) {
  let secondaryNotifyFn = await fetch(b);
  if (!secondaryNotifyFn.ok) throw new Error("gagal memuat audio: HTTP " + secondaryNotifyFn.status);
  let secondaryCancelFn = await secondaryNotifyFn.arrayBuffer();
  c({
    phase: "audio",
    stage: "decode",
    bytes: secondaryCancelFn.byteLength
  });
  {
    let uint8Array = new Uint8Array(secondaryCancelFn.slice(0, 12)),
      join3 = Array.from(uint8Array).map(secondaryCanvasCtx => secondaryCanvasCtx >= 32 && secondaryCanvasCtx < 127 ? String.fromCharCode(secondaryCanvasCtx) : '.').join('');
    c({
      phase: "audio",
      stage: "fallback",
      message: "sumber " + String(b).slice(-60) + " | " + (secondaryNotifyFn.headers.get("content-type") || '?') + " | " + secondaryCancelFn.byteLength + " B | header \"" + join3 + '\x22'
    });
  }
  let secondaryCharOffset;
  try {
    secondaryCharOffset = await a.decodeAudioData(secondaryCancelFn.slice(0));
  } catch (secondaryCleanupFn) {
    c({
      phase: "audio",
      stage: "fallback",
      message: "decodeAudioData gagal, coba demux Mediabunny: " + String(secondaryCleanupFn && secondaryCleanupFn.message || secondaryCleanupFn)
    });
    let secondarySlotIndex = await loadMediaMuxer(),
      secondaryDeltaMs = await new secondarySlotIndex.Input({
        source: new secondarySlotIndex.BlobSource(new Blob([secondaryCancelFn])),
        formats: secondarySlotIndex.ALL_FORMATS
      }).getPrimaryAudioTrack();
    if (!secondaryDeltaMs) throw new Error("file ini tidak punya track audio");
    if (d) {
      if (typeof secondaryDeltaMs.canDecode == "function" && !(await secondaryDeltaMs.canDecode())) throw new Error("codec audio \"" + (secondaryDeltaMs.codec || '?') + "\" tidak didukung decoder perangkat ini (" + String(secondaryCleanupFn && secondaryCleanupFn.message || secondaryCleanupFn) + ')');
      let secondaryGainVal = new secondarySlotIndex.AudioBufferSink(secondaryDeltaMs);
      for await (let secondaryWidthPx of secondaryGainVal.buffers()) if (secondaryWidthPx && secondaryWidthPx.buffer) break;
      return null;
    }
    let secondaryRateVal = new secondarySlotIndex.AudioBufferSink(secondaryDeltaMs),
      primaryEndMs = [],
      n = 0,
      primaryComputeFn = 0,
      pendingSiblingEl = 0;
    for await (let secondaryGainVal of secondaryRateVal.buffers()) {
      let secondaryWidthPx = secondaryGainVal.buffer;
      primaryComputeFn || (primaryComputeFn = secondaryWidthPx.sampleRate, pendingSiblingEl = secondaryWidthPx.numberOfChannels), primaryEndMs.push(secondaryWidthPx), n += secondaryWidthPx.length;
    }
    if (!n) throw new Error("track audio kosong");
    secondaryCharOffset = a.createBuffer(pendingSiblingEl, n, primaryComputeFn);
    let pendingPanelEl = 0;
    for (let secondaryGainVal of primaryEndMs) {
      for (let secondaryColorRgba = 0; secondaryColorRgba < pendingSiblingEl; secondaryColorRgba++) secondaryCharOffset.copyToChannel(secondaryGainVal.getChannelData(Math.min(secondaryColorRgba, secondaryGainVal.numberOfChannels - 1)), secondaryColorRgba, pendingPanelEl);
      pendingPanelEl += secondaryGainVal.length;
    }
  }
  return secondaryCharOffset;
}
var na = new Map(),
  ea = 0,
  gc = 96 * 1024 * 1024;
function errorList() {
  na.clear(), ea = 0;
}
async function primaryRowIndex(a, {
  sampleRate: b = Ft,
  onProgress: activeLayerItem = () => {},
  isCancelled: secondaryLineOffset = () => false
} = {}) {
  let secondaryLabelEl = {
      ok: [],
      failed: []
    },
    map = new Map(),
    primaryCommitFn = (a || []).filter(secondaryCanvasCtx => secondaryCanvasCtx && secondaryCanvasCtx.url);
  if (typeof globalThis.OfflineAudioContext != "function") {
    for (let secondaryNotifyFn of primaryCommitFn) secondaryLabelEl.failed.push({
      url: secondaryNotifyFn.url,
      label: secondaryNotifyFn.label || "audio",
      reason: "OfflineAudioContext tidak ada di browser ini"
    });
    return secondaryLabelEl;
  }
  let offlineAudioContext = new OfflineAudioContext(2, 1, b),
    n = 0;
  for (let secondaryNotifyFn of primaryCommitFn) {
    if (secondaryLineOffset()) break;
    n++;
    let secondaryCancelFn = secondaryNotifyFn.label || "audio";
    if (map.has(secondaryNotifyFn.url)) {
      let secondaryOffsetVec = map.get(secondaryNotifyFn.url);
      (secondaryOffsetVec.error ? secondaryLabelEl.failed : secondaryLabelEl.ok).push(secondaryOffsetVec.error ? {
        url: secondaryNotifyFn.url,
        label: secondaryCancelFn,
        reason: secondaryOffsetVec.error
      } : {
        url: secondaryNotifyFn.url,
        label: secondaryCancelFn
      });
      continue;
    }
    let now = performance.now(),
      primaryIndexMap = () => activeLayerItem({
        phase: "audio",
        stage: "preflight",
        message: "Memeriksa audio " + n + '/' + primaryCommitFn.length + ': ' + secondaryCancelFn + ' (' + Math.round((performance.now() - now) / 1000) + " dtk)"
      });
    primaryIndexMap();
    let primaryEntryList = setInterval(primaryIndexMap, 1000);
    try {
      let secondaryCharOffset = await secondaryShaderProg(offlineAudioContext, secondaryNotifyFn.url, () => {}, {
        quick: true
      });
      if (secondaryCharOffset) {
        let secondaryCleanupFn = secondaryCharOffset.length * secondaryCharOffset.numberOfChannels * 4;
        ea + secondaryCleanupFn <= gc && (na.set(secondaryNotifyFn.url, secondaryCharOffset), ea += secondaryCleanupFn);
      }
      map.set(secondaryNotifyFn.url, {}), secondaryLabelEl.ok.push({
        url: secondaryNotifyFn.url,
        label: secondaryCancelFn
      });
    } catch (secondaryCharOffset) {
      let primaryColumnEl = String(secondaryCharOffset && secondaryCharOffset.message || secondaryCharOffset);
      map.set(secondaryNotifyFn.url, {
        error: primaryColumnEl
      }), secondaryLabelEl.failed.push({
        url: secondaryNotifyFn.url,
        label: secondaryCancelFn,
        reason: primaryColumnEl
      });
    } finally {
      clearInterval(primaryEntryList);
    }
  }
  return secondaryLabelEl;
}
async function smoothstep({
  url: a,
  tracks: primaryFrameTime = null,
  startMs: a4 = 0,
  endMs: secondaryCanvasCtx,
  rate: a5 = 1,
  offsetMs: a6 = 0,
  inTimeMs: a7 = 0,
  sampleRate: a8 = Ft,
  channels: a9 = 2,
  onProgress: a10 = () => {}
}) {
  if (typeof globalThis.OfflineAudioContext != "function") throw new Error("OfflineAudioContext tidak ada di browser ini");
  let formatFn = Math.max(0, (secondaryCanvasCtx - a4) / 1000),
    lookupMap = Math.max(1, Math.round(formatFn * a8)),
    offlineAudioContext = new OfflineAudioContext(a9, lookupMap, a8),
    primaryIndexMap = a11 => Math.max(0.0625, Math.min(4, Number(a11) || 1)),
    map = new Map(),
    primaryStateMap = async a11 => {
      if (map.has(a11)) return map.get(a11);
      let secondaryCharOffset = na.get(a11) || (await secondaryShaderProg(offlineAudioContext, a11, a10));
      return map.set(a11, secondaryCharOffset), secondaryCharOffset;
    },
    primaryHandlerFn = (a11, b) => {
      if (!a11 || !a11.length) return 1;
      if (b <= a11[0][0]) return a11[0][1];
      for (let primaryComputeFn = 1; primaryComputeFn < a11.length; primaryComputeFn++) if (b <= a11[primaryComputeFn][0]) {
        let [secondaryCharOffset, secondaryCleanupFn] = a11[primaryComputeFn - 1],
          [secondarySlotIndex, secondaryDeltaMs] = a11[primaryComputeFn],
          secondaryRateVal = secondarySlotIndex === secondaryCharOffset ? 0 : (b - secondaryCharOffset) / (secondarySlotIndex - secondaryCharOffset);
        return secondaryCleanupFn + (secondaryDeltaMs - secondaryCleanupFn) * secondaryRateVal;
      }
      return a11[a11.length - 1][1];
    },
    secondaryNotifyFn = Array.isArray(primaryFrameTime) && primaryFrameTime.length ? primaryFrameTime : [{
      url: a,
      rate: a5,
      offsetMs: a6,
      inTimeMs: a7,
      layerStartMs: 0,
      layerEndMs: secondaryCanvasCtx,
      speed: 1
    }],
    n = 0,
    primaryEndMs = [];
  for (let secondaryCharOffset of secondaryNotifyFn) {
    if (!secondaryCharOffset || !secondaryCharOffset.url) continue;
    let secondaryCleanupFn;
    try {
      secondaryCleanupFn = await primaryStateMap(secondaryCharOffset.url);
    } catch (secondaryByteCount) {
      primaryEndMs.push(String(secondaryByteCount && secondaryByteCount.message || secondaryByteCount)), a10({
        phase: "audio",
        stage: "skip",
        url: secondaryCharOffset.url,
        message: "track dilewati: " + String(secondaryByteCount && secondaryByteCount.message || secondaryByteCount)
      });
      continue;
    }
    let primaryEntryList = primaryIndexMap((secondaryCharOffset.speed || 1) * (secondaryCharOffset.rate != null ? secondaryCharOffset.rate : a5)),
      secondarySlotIndex = Number.isFinite(secondaryCharOffset.layerStartMs) ? secondaryCharOffset.layerStartMs : a4,
      secondaryDeltaMs = Number.isFinite(secondaryCharOffset.layerEndMs) ? secondaryCharOffset.layerEndMs : secondaryCanvasCtx,
      secondaryRateVal = Number(secondaryCharOffset.offsetMs != null ? secondaryCharOffset.offsetMs : a6) || 0,
      updateFn = Math.max(0, Number(secondaryCharOffset.inTimeMs) || 0),
      stateMap = Math.max(a4, secondarySlotIndex),
      min = Math.min(secondaryCanvasCtx, secondaryDeltaMs);
    if (min <= stateMap) continue;
    let filterFn = stateMap,
      secondaryGainVal = updateFn + (filterFn - secondaryRateVal - secondarySlotIndex) * primaryEntryList;
    if (secondaryGainVal < 0 && (filterFn += -secondaryGainVal / primaryEntryList, secondaryGainVal = 0), filterFn >= min) continue;
    let secondaryWidthPx = (filterFn - a4) / 1000,
      createBufferSource = offlineAudioContext.createBufferSource();
    createBufferSource.buffer = secondaryCleanupFn, createBufferSource.playbackRate.value = primaryEntryList;
    let createGain = offlineAudioContext.createGain();
    createBufferSource.connect(createGain), createGain.connect(offlineAudioContext.destination);
    let secondaryHeightPx = Array.isArray(secondaryCharOffset.gainPoints) && secondaryCharOffset.gainPoints.length ? secondaryCharOffset.gainPoints : [[0, 1], [1, 1]],
      secondaryByteOffset = secondaryDeltaMs > secondarySlotIndex ? secondaryDeltaMs - secondarySlotIndex : 1,
      primaryComputeFn = 32;
    for (let pendingSiblingEl = 0; pendingSiblingEl <= primaryComputeFn; pendingSiblingEl++) {
      let secondaryByteCount = filterFn + (min - filterFn) * (pendingSiblingEl / primaryComputeFn),
        min2 = Math.min(1, Math.max(0, (secondaryByteCount - secondarySlotIndex) / secondaryByteOffset));
      createGain.gain.setValueAtTime(Math.max(0, Math.min(1, primaryHandlerFn(secondaryHeightPx, min2))), secondaryWidthPx + (secondaryByteCount - filterFn) / 1000);
    }
    createBufferSource.start(secondaryWidthPx, secondaryGainVal / 1000), createBufferSource.stop(secondaryWidthPx + (min - filterFn) / 1000 + 0.001), n++, a10({
      phase: "audio",
      stage: "info",
      message: "track " + String(secondaryCharOffset.url).slice(-40) + ': ' + secondaryCleanupFn.duration.toFixed(2) + "s, " + secondaryCleanupFn.numberOfChannels + "ch, layer " + (secondarySlotIndex / 1000).toFixed(1) + '-' + (secondaryDeltaMs / 1000).toFixed(1) + "s, mulai sumber " + (secondaryGainVal / 1000).toFixed(2) + "s, speed " + primaryEntryList + ", gain@mulai " + primaryHandlerFn(secondaryHeightPx, Math.min(1, Math.max(0, (filterFn - secondarySlotIndex) / secondaryByteOffset))).toFixed(2)
    });
  }
  if (!n) throw new Error("tidak ada audio yang bisa dicampur" + (primaryEndMs.length ? ': ' + primaryEndMs[0] : " (semua track di luar rentang ekspor)"));
  a10({
    phase: "audio",
    stage: "render",
    frames: lookupMap,
    decoded: map.size
  });
  let secondaryCancelFn = await offlineAudioContext.startRendering();
  {
    let primaryComputeFn = 0;
    for (let pendingSiblingEl = 0; pendingSiblingEl < secondaryCancelFn.numberOfChannels; pendingSiblingEl++) {
      let getChannelData = secondaryCancelFn.getChannelData(pendingSiblingEl);
      for (let pendingPanelEl = 0; pendingPanelEl < getChannelData.length; pendingPanelEl += 7) {
        let abs = Math.abs(getChannelData[pendingPanelEl]);
        abs > primaryComputeFn && (primaryComputeFn = abs);
      }
    }
    a10({
      phase: "audio",
      stage: "info",
      message: "hasil campuran: " + n + " track, puncak amplitudo " + primaryComputeFn.toFixed(3) + (primaryComputeFn < 0.001 ? " (SENYAP)" : '')
    });
  }
  return secondaryCancelFn;
}
async function secondaryHeaderEl({
  url: a,
  tracks: primaryFrameTime = null,
  startMs: a4 = 0,
  endMs: secondaryCanvasCtx,
  rate: a5 = 1,
  offsetMs: a6 = 0,
  inTimeMs: a7 = 0,
  sampleRate: a8 = Ft,
  bitrate: a9 = 128000,
  onProgress: a10 = () => {}
}) {
  if (typeof globalThis.AudioEncoder != "function" || typeof globalThis.AudioData != "function") throw new Error("WebCodecs audio (AudioEncoder) tidak ada di browser ini");
  let n = 2,
    formatFn = Math.max(0, (secondaryCanvasCtx - a4) / 1000),
    secondaryNotifyFn = await smoothstep({
      url: a,
      tracks: primaryFrameTime,
      startMs: a4,
      endMs: secondaryCanvasCtx,
      rate: a5,
      offsetMs: a6,
      inTimeMs: a7,
      sampleRate: a8,
      channels: n,
      onProgress: a10
    }),
    secondaryCancelFn = await probeAudioEncoderProfile({
      sampleRate: a8,
      bitrate: a9,
      channels: n
    });
  if (!secondaryCancelFn || !secondaryCancelFn.ok) throw new Error("AudioEncoder menolak AAC di semua kombinasi sample rate / channel.");
  let secondaryCharOffset = secondaryCancelFn.sampleRate,
    secondaryCleanupFn = secondaryCancelFn.channels,
    primaryCharOffset = secondaryNotifyFn;
  if (secondaryCharOffset !== a8 || secondaryCleanupFn !== n) {
    let offlineAudioContext = new OfflineAudioContext(secondaryCleanupFn, Math.round(formatFn * secondaryCharOffset), secondaryCharOffset),
      createBufferSource = offlineAudioContext.createBufferSource();
    createBufferSource.buffer = secondaryNotifyFn, createBufferSource.connect(offlineAudioContext.destination), createBufferSource.start(0), primaryCharOffset = await offlineAudioContext.startRendering();
  }
  let secondarySceneNode = secondaryCharOffset,
    secondaryParamEntry = secondaryCleanupFn,
    primaryEndMs = [],
    secondarySlotIndex = null,
    audioEncoder = new AudioEncoder({
      output: (a11, b) => {
        primaryEndMs.push({
          chunk: a11,
          metadata: b
        });
      },
      error: a11 => {
        secondarySlotIndex = a11;
      }
    });
  audioEncoder.configure(secondaryCancelFn.config || {
    codec: "mp4a.40.2",
    sampleRate: secondarySceneNode,
    numberOfChannels: secondaryParamEntry,
    bitrate: Math.round(a9),
    aac: {
      format: "aac"
    }
  });
  let lookupMap = Math.max(1024, Math.round(secondarySceneNode / 12)),
    primaryCleanupFn = [];
  for (let primaryComputeFn = 0; primaryComputeFn < secondaryParamEntry; primaryComputeFn++) primaryCleanupFn.push(primaryCharOffset.getChannelData(primaryComputeFn));
  try {
    for (let primaryComputeFn = 0; primaryComputeFn < primaryCharOffset.length; primaryComputeFn += lookupMap) {
      if (secondarySlotIndex) throw secondarySlotIndex;
      let min = Math.min(lookupMap, primaryCharOffset.length - primaryComputeFn),
        float32Array = new Float32Array(min * secondaryParamEntry);
      for (let pendingSiblingEl = 0; pendingSiblingEl < secondaryParamEntry; pendingSiblingEl++) float32Array.set(primaryCleanupFn[pendingSiblingEl].subarray(primaryComputeFn, primaryComputeFn + min), pendingSiblingEl * min);
      let audioData = new AudioData({
        format: "f32-planar",
        sampleRate: secondarySceneNode,
        numberOfFrames: min,
        numberOfChannels: secondaryParamEntry,
        timestamp: Math.round(primaryComputeFn / secondarySceneNode * 1000000),
        data: float32Array
      });
      for (audioEncoder.encode(audioData), audioData.close(); audioEncoder.encodeQueueSize > 32;) if (await jn(2), secondarySlotIndex) throw secondarySlotIndex;
      primaryComputeFn / lookupMap % 25 === 0 && a10({
        phase: "audio",
        stage: "encode",
        frames: primaryComputeFn + min,
        total: primaryCharOffset.length,
        packets: primaryEndMs.length
      });
    }
    await audioEncoder.flush();
  } finally {
    try {
      audioEncoder.close();
    } catch {}
  }
  if (secondarySlotIndex) throw secondarySlotIndex;
  if (!primaryEndMs.length) throw new Error("encoder AAC tidak menghasilkan paket audio");
  return {
    packets: primaryEndMs,
    sampleRate: secondarySceneNode,
    channels: secondaryParamEntry,
    seconds: formatFn
  };
}
function secondaryPreviewEl(a, b, c) {
  if (typeof document === 'undefined' || !document.createElement) return {
    canvas: c,
    ctx: null
  };
  let canvasEl = document.createElement("canvas");
  canvasEl.width = a, canvasEl.height = b;
  let ctx = canvasEl.getContext('2d');
  return !ctx || typeof ctx.drawImage != "function" ? {
    canvas: c,
    ctx: null
  } : {
    canvas: canvasEl,
    ctx: ctx
  };
}
function targetRect(a, b, c, d) {
  return a.ctx && a.ctx.drawImage(b, 0, 0, c, d), a.canvas;
}
function primaryBlendSpec(a) {
  return a ? a.cancelled || a.name === "AbortError" || a.name === "CancelledError" ? "cancelled" : a.audioFailure ? "audio" : a.codecFailure ? "codec" : a.muxFailure ? "mux" : a.ffmpegFailure ? "ffmpeg" : a.renderFailure ? "renderer" : "unknown" : "unknown";
}
function pendingEntryList(a, {
  audioRequested: b = false
} = {}) {
  switch (primaryBlendSpec(a)) {
    case "audio":
    case "codec":
    case "mux":
      return true;
    default:
      return false;
  }
}
function primaryByteOffset(a) {
  if (a && typeof a == "object" && !a.codecFailure && !a.audioFailure && !a.muxFailure) try {
    a.codecFailure = true;
  } catch {}
  return a;
}
async function primaryStatusEl({
  canvas: a,
  renderFrame: secondaryCanvasCtx,
  prepareFrame: a4 = null,
  startMs: a5 = 0,
  endMs: primaryFrameTime,
  fps: a6 = 30,
  bitrate: a7 = 6000000,
  onProgress: a8 = () => {},
  isCancelled: a9 = () => false,
  keyFrameEverySec: a10 = 2,
  audio: a11 = null
}) {
  let secondaryNotifyFn = a.width - a.width % 2,
    secondaryCancelFn = a.height - a.height % 2,
    secondaryCharOffset = 1000 / a6,
    formatFn = Math.max(1, Math.round((primaryFrameTime - a5) / secondaryCharOffset) + 1),
    primaryEntryList = detectExportApis(),
    primaryColumnEl = secondaryPreviewEl(secondaryNotifyFn, secondaryCancelFn, a),
    secondaryCleanupFn = !!(a11 && (a11.url || Array.isArray(a11.tracks) && a11.tracks.length)),
    now = performance.now(),
    primaryIndexMap = a12 => a8({
      total: formatFn,
      elapsedMs: performance.now() - now,
      ...a12
    });
  if (!primaryEntryList.webcodecs) {
    if (secondaryCleanupFn) throw new Error("Ekspor audio butuh WebCodecs (VideoEncoder + AudioEncoder). Browser ini tidak punya WebCodecs, dan mode MediaRecorder tidak bisa menyertakan audio. Pilih ekspor video saja, atau pakai browser yang mendukung WebCodecs.");
    primaryIndexMap({
      phase: "prepare",
      stage: "fallback",
      message: "WebCodecs tidak ada: memakai MediaRecorder (real-time, tanpa audio)"
    });
    let secondaryByteCount = await primaryColorRgba({
      canvas: a,
      snapshot: primaryColumnEl,
      renderFrame: secondaryCanvasCtx,
      startMs: a5,
      intervalMs: secondaryCharOffset,
      totalFrames: formatFn,
      fps: a6,
      report: primaryIndexMap,
      isCancelled: a9
    });
    return secondaryByteCount.status = secondaryByteCount.cancelled ? "cancelled" : "success", secondaryByteCount.audio = null, primaryIndexMap({
      phase: "selesai",
      ...secondaryByteOffset,
      bytes: secondaryByteCount.blob.size
    }), secondaryByteCount;
  }
  let secondarySlotIndex = await probeVideoEncoderProfile({
    width: secondaryNotifyFn,
    height: secondaryCancelFn,
    bitrate: a7,
    fps: a6
  });
  if (!secondarySlotIndex) {
    let error = new Error("Tidak ada codec video (H.264) yang didukung encoder browser ini.");
    throw error.codecFailure = true, error;
  }
  a8({
    phase: "mulai",
    total: formatFn,
    codec: secondarySlotIndex.id,
    width: secondaryNotifyFn,
    height: secondaryCancelFn,
    bitrate: a7,
    fps: a6
  });
  let secondaryDeltaMs = null,
    secondaryRateVal = null;
  if (secondaryCleanupFn) {
    primaryIndexMap({
      phase: "audio",
      stage: "prepare"
    });
    try {
      secondaryDeltaMs = await secondaryHeaderEl({
        url: a11.url,
        tracks: a11.tracks || null,
        startMs: a5,
        endMs: primaryFrameTime,
        rate: a11.rate,
        offsetMs: a11.offsetMs,
        inTimeMs: a11.inTimeMs || 0,
        sampleRate: a11.sampleRate || Ft,
        bitrate: a11.bitrate || 128000,
        onProgress: a12 => primaryIndexMap(a12)
      });
    } catch (secondaryByteCount) {
      primaryIndexMap({
        phase: "audio",
        stage: "gagal",
        message: secondaryByteCount.message
      });
      let error = new Error("Ekspor dibatalkan: track audio diminta tapi gagal disiapkan (" + secondaryByteCount.message + ').');
      throw error.audioFailure = true, error;
    }
  }
  primaryIndexMap({
    phase: "mux",
    stage: "open"
  });
  let secondaryGainVal = await Mp4PacketMuxer.create({
    fps: a6
  });
  if (secondaryGainVal.addVideoTrack(), secondaryDeltaMs && secondaryGainVal.addAudioTrack(), await secondaryGainVal.start(), secondaryDeltaMs) {
    for (let secondaryByteCount of secondaryDeltaMs.packets) await secondaryGainVal.queueAudioPacket(secondaryByteCount.chunk, secondaryByteCount.metadata);
    secondaryRateVal = {
      packets: secondaryDeltaMs.packets.length,
      sampleRate: secondaryDeltaMs.sampleRate,
      channels: secondaryDeltaMs.channels,
      seconds: secondaryDeltaMs.seconds,
      bytes: secondaryGainVal.audioByteLength
    }, primaryIndexMap({
      phase: "audio",
      stage: 'ok',
      ...secondaryDeltaMs
    });
  }
  let secondaryWidthPx = null,
    map = new Map(),
    secondaryLabelEl = {
      outputCount: 0,
      totalLatency: 0,
      minLatency: 1 / 0,
      maxLatency: 0,
      maxQueue: 0
    },
    videoEncoder = new VideoEncoder({
      output: (a12, b) => {
        let secondaryOffsetVec = map.get(a12.timestamp);
        if (secondaryOffsetVec !== void 0) {
          let secondaryByteCount = performance.now() - secondaryOffsetVec;
          map.delete(a12.timestamp), secondaryLabelEl.outputCount++, secondaryLabelEl.totalLatency += secondaryByteCount, secondaryLabelEl.minLatency = Math.min(secondaryLabelEl.minLatency, secondaryByteCount), secondaryLabelEl.maxLatency = Math.max(secondaryLabelEl.maxLatency, secondaryByteCount);
        }
        secondaryGainVal.queueFrame(a12, b);
      },
      error: a12 => {
        secondaryWidthPx = a12;
      }
    });
  try {
    videoEncoder.configure(secondarySlotIndex.config);
  } catch (secondaryByteCount) {
    try {
      videoEncoder.close();
    } catch {}
    let error = new Error("VideoEncoder menolak konfigurasi " + secondarySlotIndex.id + ' ' + secondaryNotifyFn + 'x' + secondaryCancelFn + ': ' + secondaryByteCount.message);
    throw error.codecFailure = true, error;
  }
  let lookupMap = Math.max(1, Math.round(a6 * a10)),
    primaryEndMs = [],
    secondaryHeightPx = 1 / 0,
    n = 0,
    siblingEl = false,
    secondaryStatusEl = {
      prepare: 0,
      render: 0,
      encode: 0,
      queue: 0
    };
  try {
    for (let primaryComputeFn = 0; primaryComputeFn < formatFn; primaryComputeFn++) {
      if (a9()) {
        siblingEl = true;
        break;
      }
      if (secondaryWidthPx) throw primaryByteOffset(secondaryWidthPx);
      let now2 = performance.now(),
        secondaryByteCount = a5 + primaryComputeFn * secondaryCharOffset;
      a4 && (await a4(secondaryByteCount));
      let now3 = performance.now();
      secondaryCanvasCtx(secondaryByteCount);
      let now4 = performance.now(),
        videoFrame = new VideoFrame(targetRect(primaryColumnEl, a, secondaryNotifyFn, secondaryCancelFn), {
          timestamp: Math.round(primaryComputeFn * secondaryCharOffset * 1000),
          duration: Math.round(secondaryCharOffset * 1000)
        });
      map.set(videoFrame.timestamp, performance.now()), videoEncoder.encode(videoFrame, {
        keyFrame: primaryComputeFn % lookupMap === 0
      }), secondaryLabelEl.maxQueue = Math.max(secondaryLabelEl.maxQueue, videoEncoder.encodeQueueSize), videoFrame.close();
      let now5 = performance.now();
      for (; videoEncoder.encodeQueueSize > MAX_VIDEO_PACKET_QUEUE;) if (await jn(2), secondaryWidthPx) throw primaryByteOffset(secondaryWidthPx);
      let now6 = performance.now();
      secondaryStatusEl.prepare += now3 - now2, secondaryStatusEl.render += now4 - now3, secondaryStatusEl.encode += now5 - now4, secondaryStatusEl.queue += now6 - now5;
      let secondaryFrameCount = performance.now() - now2;
      primaryEndMs.push(secondaryFrameCount), primaryEndMs.length > 60 && primaryEndMs.shift(), secondaryHeightPx = Math.min(secondaryHeightPx, secondaryFrameCount), n = Math.max(n, secondaryFrameCount);
      let secondaryRetryCount = primaryEndMs.reduce((a12, b) => a12 + b, 0) / primaryEndMs.length;
      primaryIndexMap({
        phase: "render",
        frame: primaryComputeFn + 1,
        msPerFrame: secondaryFrameCount,
        avgMs: secondaryRetryCount,
        minMs: secondaryHeightPx,
        maxMs: n,
        renderFps: 1000 / secondaryRetryCount,
        etaMs: secondaryRetryCount * (formatFn - primaryComputeFn - 1),
        encodedBytes: secondaryGainVal.byteLength
      }), await jn(0);
    }
    if (!siblingEl) {
      primaryIndexMap({
        phase: "encode",
        stage: "flush",
        frame: secondaryGainVal.frameCount,
        encodedBytes: secondaryGainVal.byteLength
      });
      try {
        await videoEncoder.flush();
      } catch (secondaryFrameCount) {
        throw primaryByteOffset(secondaryFrameCount);
      }
      let secondaryByteCount = secondaryLabelEl.outputCount ? secondaryLabelEl.totalLatency / secondaryLabelEl.outputCount : 0;
      console.log("[VideoEncoder]", {
        outputCount: secondaryLabelEl.outputCount,
        avgLatencyMs: Math.round(secondaryByteCount * 10) / 10,
        minLatencyMs: Math.round(secondaryLabelEl.minLatency * 10) / 10,
        maxLatencyMs: Math.round(secondaryLabelEl.maxLatency * 10) / 10,
        maxQueue: secondaryLabelEl.maxQueue
      });
    }
  } catch (secondaryByteCount) {
    try {
      secondaryGainVal.cancel();
    } catch {}
    throw secondaryByteCount;
  } finally {
    try {
      videoEncoder.close();
    } catch {}
  }
  if (siblingEl) {
    try {
      secondaryGainVal.cancel();
    } catch {}
    let secondaryDockEl = {
      status: "cancelled",
      cancelled: true,
      blob: null,
      codec: secondarySlotIndex.id,
      width: secondaryNotifyFn,
      height: secondaryCancelFn,
      fps: a6,
      frames: secondaryGainVal.frameCount,
      mode: "webcodecs",
      audio: null
    };
    return primaryIndexMap({
      phase: "batal",
      ...secondaryLoopState
    }), secondaryDockEl;
  }
  primaryIndexMap({
    phase: "finalize"
  });
  let secondaryByteOffset;
  try {
    secondaryByteOffset = await secondaryGainVal.finish();
  } catch (secondaryByteCount) {
    let secondaryFrameCount = secondaryByteCount && typeof secondaryByteCount == "object" ? secondaryByteCount : new Error(String(secondaryByteCount));
    throw secondaryFrameCount.muxFailure = true, secondaryFrameCount;
  }
  let secondaryColumnEl = {
    status: "success",
    cancelled: false,
    blob: new Blob([secondaryByteOffset], {
      type: "video/mp4"
    }),
    codec: secondarySlotIndex.id,
    width: secondaryNotifyFn,
    height: secondaryCancelFn,
    fps: a6,
    frames: secondaryGainVal.frameCount,
    mode: "webcodecs",
    bitrate: a7,
    audio: secondaryRateVal,
    audioError: null,
    profile: Object.fromEntries(Object.entries(secondaryStatusEl).map(([a12, a13]) => [a12, a13 / Math.max(1, secondaryGainVal.frameCount)]))
  };
  return primaryIndexMap({
    phase: "selesai",
    ...secondarySliderEl,
    bytes: secondaryColumnEl.blob.size
  }), secondaryColumnEl;
}
function secondaryFooterEl(a, b, c) {
  return {
    url: a.url,
    tracks: a.tracks || null,
    startMs: b,
    endMs: c,
    rate: a.rate,
    offsetMs: a.offsetMs,
    inTimeMs: a.inTimeMs || 0,
    sampleRate: a.sampleRate || Ft,
    channels: 2
  };
}
async function primaryHeaderEl(a = {}) {
  let {
      onProgress: primaryCharOffset = () => {},
      isCancelled: secondarySceneNode = () => false,
      audio: secondaryParamEntry = null,
      forceFFmpeg: primarySampleCount = false,
      codec: primaryByteCount = "h264"
    } = a,
    secondaryNotifyFn = !!(secondaryParamEntry && (secondaryParamEntry.url || Array.isArray(secondaryParamEntry.tracks) && secondaryParamEntry.tracks.length));
  if (primarySampleCount) console.warn("[Export] Falling back to FFmpeg WASM" + (secondaryNotifyFn ? " (audio requested)" : '')), primaryCharOffset({
    phase: "fallback",
    stage: "select",
    message: secondaryNotifyFn ? "WebCodecs audio failed" : "WebCodecs video tidak dipakai"
  }), primaryCharOffset({
    phase: "fallback",
    stage: "fallback-select",
    message: "Menggunakan FFmpeg WASM (software encode, bisa lambat) sebagai fallback audio/video."
  });else try {
    return await primaryStatusEl(a);
  } catch (secondaryCancelFn) {
    let primaryEntryList = primaryBlendSpec(secondaryCancelFn);
    if (primaryEntryList === "cancelled" || secondarySceneNode() || !pendingEntryList(secondaryCancelFn, {
      audioRequested: secondaryNotifyFn
    })) throw secondaryCancelFn;
    if (console.warn("[Export] WebCodecs " + (primaryEntryList === "audio" ? "audio" : "codec") + " failed: " + secondaryCancelFn.message), console.warn("[Export] Falling back to FFmpeg WASM"), primaryCharOffset({
      phase: "fallback",
      stage: "select",
      message: ((primaryEntryList === "audio" ? "WebCodecs audio failed" : "WebCodecs video codec failed") + ': ' + (secondaryCancelFn.message || '')).trim()
    }), primaryEntryList === "audio" && secondaryNotifyFn) {
      let secondaryCharOffset = await secondaryParseFn(a);
      if (secondaryCharOffset) return secondaryCharOffset;
    }
    primaryCharOffset({
      phase: "fallback",
      stage: "fallback-select",
      message: "Menggunakan FFmpeg WASM (software encode, bisa lambat) sebagai fallback audio/video."
    });
  }
  return exportFramesFFmpeg(a, {
    audioRequested: secondaryNotifyFn,
    codec: primaryByteCount
  });
}
async function secondaryParseFn(a) {
  let {
    onProgress: secondarySceneNode = () => {},
    isCancelled: secondaryParamEntry = () => false,
    audio: primarySampleCount = null,
    startMs: primaryByteCount = 0,
    endMs: primaryCharOffset
  } = a;
  secondarySceneNode({
    phase: "fallback",
    stage: "hybrid",
    message: "Menyiapkan audio (mode cepat)…"
  });
  let secondaryNotifyFn;
  try {
    secondaryNotifyFn = await smoothstep({
      ...secondarySelectEl(primarySampleCount, primaryByteCount, primaryCharOffset),
      onProgress: secondarySceneNode
    });
  } catch (secondaryCharOffset) {
    let error = new Error("Campuran audio gagal disiapkan: " + (secondaryCharOffset && secondaryCharOffset.message || secondaryCharOffset));
    throw error.audioFailure = true, error.cause = secondaryCharOffset, error;
  }
  if (!secondaryNotifyFn || !secondaryNotifyFn.length) {
    let error = new Error("Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.");
    throw error.audioFailure = true, error;
  }
  secondarySceneNode({
    phase: "fallback",
    stage: "hybrid",
    message: "Video WebCodecs + audio FFmpeg (mode cepat)."
  });
  let secondaryCancelFn;
  try {
    secondaryCancelFn = await primaryStatusEl({
      ...a,
      audio: null,
      forceFFmpeg: void 0
    });
  } catch (secondaryCharOffset) {
    if (secondaryParamEntry() || primaryBlendSpec(secondaryCharOffset) === "cancelled" || primaryBlendSpec(secondaryCharOffset) === "renderer") throw secondaryCharOffset;
    return secondarySceneNode({
      phase: "fallback",
      stage: "hybrid-fail",
      message: "Video WebCodecs tidak bisa: " + (secondaryCharOffset && secondaryCharOffset.message || secondaryCharOffset)
    }), null;
  }
  if (!secondaryCancelFn) return null;
  if (secondaryCancelFn.cancelled || secondaryCancelFn.status === "cancelled") return secondaryCancelFn;
  if (secondaryCancelFn.status !== "success" || !secondaryCancelFn.blob) return null;
  if (secondaryParamEntry()) return secondaryCancelFn;
  try {
    let uint8Array = new Uint8Array(await secondaryCancelFn.blob.arrayBuffer()),
      secondaryCleanupFn = await muxVideoWithAudioFFmpeg({
        videoBytes: uint8Array,
        videoCodec: secondaryCancelFn.codec,
        width: secondaryCancelFn.width,
        height: secondaryCancelFn.height,
        fps: secondaryCancelFn.fps,
        frames: secondaryCancelFn.frames,
        renderAudio: async () => secondaryNotifyFn,
        onProgress: secondarySceneNode,
        isCancelled: secondaryParamEntry
      });
    return secondaryCleanupFn.profile = secondaryCancelFn.profile, secondaryCleanupFn.bitrate = secondaryCancelFn.bitrate, secondaryCleanupFn;
  } catch (secondaryCharOffset) {
    if (secondaryCharOffset && secondaryCharOffset.ffmpegFailure) throw secondaryCharOffset;
    return secondarySceneNode({
      phase: "fallback",
      stage: "hybrid-fail",
      message: "Mux audio FFmpeg gagal: " + (secondaryCharOffset && secondaryCharOffset.message || secondaryCharOffset)
    }), null;
  }
}
async function exportFramesFFmpeg(a, {
  audioRequested: b,
  codec: activeLayerItem
}) {
  let {
    canvas: primaryCharOffset,
    renderFrame: secondarySceneNode,
    prepareFrame: primarySampleCount = null,
    startMs: primaryByteCount = 0,
    endMs: secondaryParamEntry,
    fps: secondaryTargetRect = 30,
    bitrate: primaryStepMs = 6000000,
    onProgress: primaryDeltaMs = () => {},
    isCancelled: primaryLayerCount = () => false,
    audio: primaryWidthPx = null
  } = a;
  console.log("[Export] Loading FFmpeg WASM..."), primaryDeltaMs({
    phase: "fallback",
    stage: "ffmpeg-load",
    message: "Memuat FFmpeg WASM..."
  });
  let     secondaryCancelFn = primaryCharOffset.width - primaryCharOffset.width % 2,
    secondaryCharOffset = primaryCharOffset.height - primaryCharOffset.height % 2,
    primaryEntryList = secondaryPreviewEl(secondaryCancelFn, secondaryCharOffset, primaryCharOffset);
  return runFFmpegFrameExport({
    canvas: primaryCharOffset,
    snapshot: primaryEntryList,
    renderFrame: secondarySceneNode,
    prepareFrame: primarySampleCount,
    startMs: primaryByteCount,
    endMs: secondaryParamEntry,
    fps: secondaryTargetRect,
    bitrate: primaryStepMs,
    codec: activeLayerItem,
    audioRequested: b,
    renderAudio: b ? () => smoothstep({
      ...secondarySelectEl(primaryWidthPx, primaryByteCount, secondaryParamEntry),
      onProgress: primaryDeltaMs
    }) : null,
    onProgress: primaryDeltaMs,
    isCancelled: primaryLayerCount
  });
}
async function primaryColorRgba({
  canvas: a,
  snapshot: secondaryCanvasCtx,
  renderFrame: primaryFrameTime,
  startMs: a4,
  intervalMs: a5,
  totalFrames: a6,
  fps: a7,
  report: a8,
  isCancelled: a9
}) {
  let secondaryNotifyFn = secondaryCanvasCtx && secondaryCanvasCtx.canvas && typeof secondaryCanvasCtx.canvas.captureStream == "function" ? secondaryCanvasCtx.canvas : a;
  if (typeof secondaryNotifyFn.captureStream != "function") throw new Error("Browser ini tidak mendukung WebCodecs maupun captureStream.");
  let captureStream = secondaryNotifyFn.captureStream(0),
    secondaryCancelFn = captureStream.getVideoTracks()[0],
    secondaryCharOffset = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(a10 => MediaRecorder.isTypeSupported(a10)) || "video/webm",
    primaryEndMs = [],
    mediaRecorder = new MediaRecorder(captureStream, {
      mimeType: secondaryCharOffset,
      videoBitsPerSecond: 6000000
    });
  mediaRecorder.ondataavailable = a10 => {
    a10.data.size && primaryEndMs.push(a10.data);
  };
  let promise = new Promise(a10 => {
    mediaRecorder.onstop = a10;
  });
  mediaRecorder.start();
  let now = performance.now(),
    primaryCleanupFn = [],
    n = 0;
  for (let primaryComputeFn = 0; primaryComputeFn < a6 && !a9(); primaryComputeFn++) {
    let now2 = performance.now();
    primaryFrameTime(a4 + primaryComputeFn * a5), targetRect(secondaryCanvasCtx, a, a.width, a.height), secondaryCancelFn.requestFrame(), n++;
    let secondaryCleanupFn = performance.now() - now2;
    primaryCleanupFn.push(secondaryCleanupFn), primaryCleanupFn.length > 60 && primaryCleanupFn.shift();
    let secondarySlotIndex = primaryCleanupFn.reduce((a10, b) => a10 + b, 0) / primaryCleanupFn.length;
    a8({
      phase: "render",
      frame: primaryComputeFn + 1,
      msPerFrame: secondaryCleanupFn,
      avgMs: secondarySlotIndex,
      minMs: Math.min(...primaryCleanupFn),
      maxMs: Math.max(...primaryCleanupFn),
      renderFps: 1000 / secondarySlotIndex,
      etaMs: 0,
      encodedBytes: 0,
      realtime: true
    });
    let secondaryDeltaMs = a5 - (performance.now() - now2);
    await jn(Math.max(0, secondaryDeltaMs));
  }
  mediaRecorder.stop(), await promise;
  let primaryEntryList = a9();
  if (primaryEntryList) try {
    secondaryCancelFn.stop();
  } catch {}
  let blob = new Blob(primaryEndMs, {
      type: "video/webm"
    }),
    secondaryLabelEl = {
      status: primaryEntryList ? "cancelled" : "success",
      blob: blob,
      codec: secondaryCharOffset,
      width: a.width,
      height: a.height,
      fps: a7,
      frames: n,
      mode: "mediarecorder",
      realtime: true,
      cancelled: primaryEntryList,
      elapsedMs: performance.now() - now
    };
  return a8({
    phase: "selesai",
    ...secondaryBadgeEl,
    bytes: blob.size
  }), secondaryLabelEl;
}
var legacySchemePattern = /^(?:mc|mcproj|mcres|mcv):/i,
  wc = /\.(mp4|webm|mov|m4v|ogv)$/i,
  Mc = /\.(mp3|m4a|aac|wav|ogg|opus)$/i;
function pendingRowEl(a, b) {
  let toLowerCase = String(a || '').toLowerCase();
  if (toLowerCase.startsWith("video/")) return "video";
  if (toLowerCase.startsWith("image/")) return "image";
  if (toLowerCase.startsWith("audio/")) return "audio";
  if (toLowerCase && !toLowerCase.startsWith("application/octet-stream")) return '';
  let primaryEntryList = String(b || '');
  return wc.test(primaryEntryList) ? "video" : /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(primaryEntryList) ? "image" : Mc.test(primaryEntryList) ? "audio" : '';
}
function badgeEl(a) {
  let trim = String(a || '').trim();
  if (!trim) return [];
  let set = new Set(),
    primaryIndexMap = secondaryCanvasCtx => {
      if (!secondaryCanvasCtx) return;
      let toLowerCase = String(secondaryCanvasCtx).toLowerCase();
      set.add(toLowerCase);
      try {
        set.add(decodeURIComponent(toLowerCase));
      } catch {}
    };
  primaryIndexMap(trim);
  let replace = trim.replace(xc, '');
  primaryIndexMap(replace);
  let secondaryNotifyFn = replace.split(/[\\/]/).pop() || replace;
  return primaryIndexMap(secondaryNotifyFn), primaryIndexMap(secondaryNotifyFn.replace(/\.[^.]+$/, '')), [...set];
}
function arr(a, b) {
  let trim = String(b ?? '').trim();
  if (!trim) return [];
  let primaryEndMs = [];
  for (let secondaryNotifyFn of a || []) secondaryNotifyFn && (secondaryNotifyFn.uri !== trim && secondaryNotifyFn.filename !== trim || (secondaryNotifyFn.filename && primaryEndMs.push(secondaryNotifyFn.filename), secondaryNotifyFn.uri && secondaryNotifyFn.uri !== trim && primaryEndMs.push(secondaryNotifyFn.uri)));
  return [...new Set(primaryEndMs)];
}

  defineRuntimeProperty('exportAbortFlag', () => ea, v => { ea = v; });
  registerRuntimeExports({ pendingAudioBuf: errorList, activeOutputList: primaryRowIndex, activeModalEl: primaryHeaderEl, activeSiblingEl: pendingRowEl, pendingTrackItem: badgeEl, arr });
}
