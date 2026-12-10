import { rt as _rt, registerRt, defineRtProp } from './runtime-shared.js';
import { runFFmpegFrameExport, muxVideoWithAudioFFmpeg } from '../io/ffmpeg-export.js';
import { render } from './easing.js';
import { Ji, hc, apply5, obj15, update5, obj16 } from '../effects/webgl-engine.js';

export function initRuntimeExport() {
var jn = a => new Promise(a2 => setTimeout(a2, a)),
  Ft = 48000;
async function ref13(a, b, c = () => {}, {
  quick: d = false
} = {}) {
  let val3 = await fetch(b);
  if (!val3.ok) throw new Error("gagal memuat audio: HTTP " + val3.status);
  let val4 = await val3.arrayBuffer();
  c({
    phase: "audio",
    stage: "decode",
    bytes: val4.byteLength
  });
  {
    let uint8Array = new Uint8Array(val4.slice(0, 12)),
      join3 = Array.from(uint8Array).map(a2 => a2 >= 32 && a2 < 127 ? String.fromCharCode(a2) : '.').join('');
    c({
      phase: "audio",
      stage: "fallback",
      message: "sumber " + String(b).slice(-60) + " | " + (val3.headers.get("content-type") || '?') + " | " + val4.byteLength + " B | header \"" + join3 + '\x22'
    });
  }
  let val5;
  try {
    val5 = await a.decodeAudioData(val4.slice(0));
  } catch (val6) {
    c({
      phase: "audio",
      stage: "fallback",
      message: "decodeAudioData gagal, coba demux Mediabunny: " + String(val6 && val6.message || val6)
    });
    let val7 = await apply5(),
      val8 = await new val7.Input({
        source: new val7.BlobSource(new Blob([val4])),
        formats: val7.ALL_FORMATS
      }).getPrimaryAudioTrack();
    if (!val8) throw new Error("file ini tidak punya track audio");
    if (d) {
      if (typeof val8.canDecode == "function" && !(await val8.canDecode())) throw new Error("codec audio \"" + (val8.codec || '?') + "\" tidak didukung decoder perangkat ini (" + String(val6 && val6.message || val6) + ')');
      let val10 = new val7.AudioBufferSink(val8);
      for await (let val11 of val10.buffers()) if (val11 && val11.buffer) break;
      return null;
    }
    let val9 = new val7.AudioBufferSink(val8),
      arr2 = [],
      n = 0,
      n3 = 0,
      n4 = 0;
    for await (let val10 of val9.buffers()) {
      let val11 = val10.buffer;
      n3 || (n3 = val11.sampleRate, n4 = val11.numberOfChannels), arr2.push(val11), n += val11.length;
    }
    if (!n) throw new Error("track audio kosong");
    val5 = a.createBuffer(n4, n, n3);
    let n5 = 0;
    for (let val10 of arr2) {
      for (let n6 = 0; n6 < n4; n6++) val5.copyToChannel(val10.getChannelData(Math.min(n6, val10.numberOfChannels - 1)), n6, n5);
      n5 += val10.length;
    }
  }
  return val5;
}
var na = new Map(),
  ea = 0,
  gc = 96 * 1024 * 1024;
function compute5() {
  na.clear(), ea = 0;
}
async function ref14(a, {
  sampleRate: b = Ft,
  onProgress: b2 = () => {},
  isCancelled: b3 = () => false
} = {}) {
  let obj23 = {
      ok: [],
      failed: []
    },
    map = new Map(),
    items3 = (a || []).filter(a2 => a2 && a2.url);
  if (typeof globalThis.OfflineAudioContext != "function") {
    for (let val3 of items3) obj23.failed.push({
      url: val3.url,
      label: val3.label || "audio",
      reason: "OfflineAudioContext tidak ada di browser ini"
    });
    return obj23;
  }
  let offlineAudioContext = new OfflineAudioContext(2, 1, b),
    n = 0;
  for (let val3 of items3) {
    if (b3()) break;
    n++;
    let val4 = val3.label || "audio";
    if (map.has(val3.url)) {
      let get23 = map.get(val3.url);
      (get23.error ? obj23.failed : obj23.ok).push(get23.error ? {
        url: val3.url,
        label: val4,
        reason: get23.error
      } : {
        url: val3.url,
        label: val4
      });
      continue;
    }
    let now = performance.now(),
      fn8 = () => b2({
        phase: "audio",
        stage: "preflight",
        message: "Memeriksa audio " + n + '/' + items3.length + ': ' + val4 + ' (' + Math.round((performance.now() - now) / 1000) + " dtk)"
      });
    fn8();
    let res5 = setInterval(fn8, 1000);
    try {
      let val5 = await ref13(offlineAudioContext, val3.url, () => {}, {
        quick: true
      });
      if (val5) {
        let val6 = val5.length * val5.numberOfChannels * 4;
        ea + val6 <= gc && (na.set(val3.url, val5), ea += val6);
      }
      map.set(val3.url, {}), obj23.ok.push({
        url: val3.url,
        label: val4
      });
    } catch (val5) {
      let res6 = String(val5 && val5.message || val5);
      map.set(val3.url, {
        error: res6
      }), obj23.failed.push({
        url: val3.url,
        label: val4,
        reason: res6
      });
    } finally {
      clearInterval(res5);
    }
  }
  return obj23;
}
async function smoothstep({
  url: a,
  tracks: a3 = null,
  startMs: a4 = 0,
  endMs: a2,
  rate: a5 = 1,
  offsetMs: a6 = 0,
  inTimeMs: a7 = 0,
  sampleRate: a8 = Ft,
  channels: a9 = 2,
  onProgress: a10 = () => {}
}) {
  if (typeof globalThis.OfflineAudioContext != "function") throw new Error("OfflineAudioContext tidak ada di browser ini");
  let max5 = Math.max(0, (a2 - a4) / 1000),
    max6 = Math.max(1, Math.round(max5 * a8)),
    offlineAudioContext = new OfflineAudioContext(a9, max6, a8),
    fn8 = a11 => Math.max(0.0625, Math.min(4, Number(a11) || 1)),
    map = new Map(),
    fn9 = async a11 => {
      if (map.has(a11)) return map.get(a11);
      let val5 = na.get(a11) || (await ref13(offlineAudioContext, a11, a10));
      return map.set(a11, val5), val5;
    },
    fn10 = (a11, b) => {
      if (!a11 || !a11.length) return 1;
      if (b <= a11[0][0]) return a11[0][1];
      for (let n3 = 1; n3 < a11.length; n3++) if (b <= a11[n3][0]) {
        let [val5, val6] = a11[n3 - 1],
          [val7, val8] = a11[n3],
          val9 = val7 === val5 ? 0 : (b - val5) / (val7 - val5);
        return val6 + (val8 - val6) * val9;
      }
      return a11[a11.length - 1][1];
    },
    val3 = Array.isArray(a3) && a3.length ? a3 : [{
      url: a,
      rate: a5,
      offsetMs: a6,
      inTimeMs: a7,
      layerStartMs: 0,
      layerEndMs: a2,
      speed: 1
    }],
    n = 0,
    arr2 = [];
  for (let val5 of val3) {
    if (!val5 || !val5.url) continue;
    let val6;
    try {
      val6 = await fn9(val5.url);
    } catch (val14) {
      arr2.push(String(val14 && val14.message || val14)), a10({
        phase: "audio",
        stage: "skip",
        url: val5.url,
        message: "track dilewati: " + String(val14 && val14.message || val14)
      });
      continue;
    }
    let res5 = fn8((val5.speed || 1) * (val5.rate != null ? val5.rate : a5)),
      val7 = Number.isFinite(val5.layerStartMs) ? val5.layerStartMs : a4,
      val8 = Number.isFinite(val5.layerEndMs) ? val5.layerEndMs : a2,
      val9 = Number(val5.offsetMs != null ? val5.offsetMs : a6) || 0,
      max7 = Math.max(0, Number(val5.inTimeMs) || 0),
      max8 = Math.max(a4, val7),
      min = Math.min(a2, val8);
    if (min <= max8) continue;
    let max82 = max8,
      val10 = max7 + (max82 - val9 - val7) * res5;
    if (val10 < 0 && (max82 += -val10 / res5, val10 = 0), max82 >= min) continue;
    let val11 = (max82 - a4) / 1000,
      createBufferSource = offlineAudioContext.createBufferSource();
    createBufferSource.buffer = val6, createBufferSource.playbackRate.value = res5;
    let createGain = offlineAudioContext.createGain();
    createBufferSource.connect(createGain), createGain.connect(offlineAudioContext.destination);
    let val12 = Array.isArray(val5.gainPoints) && val5.gainPoints.length ? val5.gainPoints : [[0, 1], [1, 1]],
      val13 = val8 > val7 ? val8 - val7 : 1,
      n3 = 32;
    for (let n4 = 0; n4 <= n3; n4++) {
      let val14 = max82 + (min - max82) * (n4 / n3),
        min2 = Math.min(1, Math.max(0, (val14 - val7) / val13));
      createGain.gain.setValueAtTime(Math.max(0, Math.min(1, fn10(val12, min2))), val11 + (val14 - max82) / 1000);
    }
    createBufferSource.start(val11, val10 / 1000), createBufferSource.stop(val11 + (min - max82) / 1000 + 0.001), n++, a10({
      phase: "audio",
      stage: "info",
      message: "track " + String(val5.url).slice(-40) + ': ' + val6.duration.toFixed(2) + "s, " + val6.numberOfChannels + "ch, layer " + (val7 / 1000).toFixed(1) + '-' + (val8 / 1000).toFixed(1) + "s, mulai sumber " + (val10 / 1000).toFixed(2) + "s, speed " + res5 + ", gain@mulai " + fn10(val12, Math.min(1, Math.max(0, (max82 - val7) / val13))).toFixed(2)
    });
  }
  if (!n) throw new Error("tidak ada audio yang bisa dicampur" + (arr2.length ? ': ' + arr2[0] : " (semua track di luar rentang ekspor)"));
  a10({
    phase: "audio",
    stage: "render",
    frames: max6,
    decoded: map.size
  });
  let val4 = await offlineAudioContext.startRendering();
  {
    let n3 = 0;
    for (let n4 = 0; n4 < val4.numberOfChannels; n4++) {
      let getChannelData = val4.getChannelData(n4);
      for (let n5 = 0; n5 < getChannelData.length; n5 += 7) {
        let abs = Math.abs(getChannelData[n5]);
        abs > n3 && (n3 = abs);
      }
    }
    a10({
      phase: "audio",
      stage: "info",
      message: "hasil campuran: " + n + " track, puncak amplitudo " + n3.toFixed(3) + (n3 < 0.001 ? " (SENYAP)" : '')
    });
  }
  return val4;
}
async function obj17({
  url: a,
  tracks: a3 = null,
  startMs: a4 = 0,
  endMs: a2,
  rate: a5 = 1,
  offsetMs: a6 = 0,
  inTimeMs: a7 = 0,
  sampleRate: a8 = Ft,
  bitrate: a9 = 128000,
  onProgress: a10 = () => {}
}) {
  if (typeof globalThis.AudioEncoder != "function" || typeof globalThis.AudioData != "function") throw new Error("WebCodecs audio (AudioEncoder) tidak ada di browser ini");
  let n = 2,
    max5 = Math.max(0, (a2 - a4) / 1000),
    val3 = await smoothstep({
      url: a,
      tracks: a3,
      startMs: a4,
      endMs: a2,
      rate: a5,
      offsetMs: a6,
      inTimeMs: a7,
      sampleRate: a8,
      channels: n,
      onProgress: a10
    }),
    val4 = await obj16({
      sampleRate: a8,
      bitrate: a9,
      channels: n
    });
  if (!val4 || !val4.ok) throw new Error("AudioEncoder menolak AAC di semua kombinasi sample rate / channel.");
  let val5 = val4.sampleRate,
    val6 = val4.channels,
    ref24 = val3;
  if (val5 !== a8 || val6 !== n) {
    let offlineAudioContext = new OfflineAudioContext(val6, Math.round(max5 * val5), val5),
      createBufferSource = offlineAudioContext.createBufferSource();
    createBufferSource.buffer = val3, createBufferSource.connect(offlineAudioContext.destination), createBufferSource.start(0), ref24 = await offlineAudioContext.startRendering();
  }
  let ref25 = val5,
    ref26 = val6,
    arr2 = [],
    val7 = null,
    audioEncoder = new AudioEncoder({
      output: (a11, b) => {
        arr2.push({
          chunk: a11,
          metadata: b
        });
      },
      error: a11 => {
        val7 = a11;
      }
    });
  audioEncoder.configure(val4.config || {
    codec: "mp4a.40.2",
    sampleRate: ref25,
    numberOfChannels: ref26,
    bitrate: Math.round(a9),
    aac: {
      format: "aac"
    }
  });
  let max6 = Math.max(1024, Math.round(ref25 / 12)),
    arr3 = [];
  for (let n3 = 0; n3 < ref26; n3++) arr3.push(ref24.getChannelData(n3));
  try {
    for (let n3 = 0; n3 < ref24.length; n3 += max6) {
      if (val7) throw val7;
      let min = Math.min(max6, ref24.length - n3),
        float32Array = new Float32Array(min * ref26);
      for (let n4 = 0; n4 < ref26; n4++) float32Array.set(arr3[n4].subarray(n3, n3 + min), n4 * min);
      let audioData = new AudioData({
        format: "f32-planar",
        sampleRate: ref25,
        numberOfFrames: min,
        numberOfChannels: ref26,
        timestamp: Math.round(n3 / ref25 * 1000000),
        data: float32Array
      });
      for (audioEncoder.encode(audioData), audioData.close(); audioEncoder.encodeQueueSize > 32;) if (await jn(2), val7) throw val7;
      n3 / max6 % 25 === 0 && a10({
        phase: "audio",
        stage: "encode",
        frames: n3 + min,
        total: ref24.length,
        packets: arr2.length
      });
    }
    await audioEncoder.flush();
  } finally {
    try {
      audioEncoder.close();
    } catch {}
  }
  if (val7) throw val7;
  if (!arr2.length) throw new Error("encoder AAC tidak menghasilkan paket audio");
  return {
    packets: arr2,
    sampleRate: ref25,
    channels: ref26,
    seconds: max5
  };
}
function update6(a, b, c) {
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
function build6(a, b, c, d) {
  return a.ctx && a.ctx.drawImage(b, 0, 0, c, d), a.canvas;
}
function handle7(a) {
  return a ? a.cancelled || a.name === "AbortError" || a.name === "CancelledError" ? "cancelled" : a.audioFailure ? "audio" : a.codecFailure ? "codec" : a.muxFailure ? "mux" : a.ffmpegFailure ? "ffmpeg" : a.renderFailure ? "renderer" : "unknown" : "unknown";
}
function process7(a, {
  audioRequested: b = false
} = {}) {
  switch (handle7(a)) {
    case "audio":
    case "codec":
    case "mux":
      return true;
    default:
      return false;
  }
}
function ref15(a) {
  if (a && typeof a == "object" && !a.codecFailure && !a.audioFailure && !a.muxFailure) try {
    a.codecFailure = true;
  } catch {}
  return a;
}
async function render5({
  canvas: a,
  renderFrame: a2,
  prepareFrame: a4 = null,
  startMs: a5 = 0,
  endMs: a3,
  fps: a6 = 30,
  bitrate: a7 = 6000000,
  onProgress: a8 = () => {},
  isCancelled: a9 = () => false,
  keyFrameEverySec: a10 = 2,
  audio: a11 = null
}) {
  let val3 = a.width - a.width % 2,
    val4 = a.height - a.height % 2,
    val5 = 1000 / a6,
    max5 = Math.max(1, Math.round((a3 - a5) / val5) + 1),
    res5 = obj15(),
    res6 = update6(val3, val4, a),
    val6 = !!(a11 && (a11.url || Array.isArray(a11.tracks) && a11.tracks.length)),
    now = performance.now(),
    fn8 = a12 => a8({
      total: max5,
      elapsedMs: performance.now() - now,
      ...a12
    });
  if (!res5.webcodecs) {
    if (val6) throw new Error("Ekspor audio butuh WebCodecs (VideoEncoder + AudioEncoder). Browser ini tidak punya WebCodecs, dan mode MediaRecorder tidak bisa menyertakan audio. Pilih ekspor video saja, atau pakai browser yang mendukung WebCodecs.");
    fn8({
      phase: "prepare",
      stage: "fallback",
      message: "WebCodecs tidak ada: memakai MediaRecorder (real-time, tanpa audio)"
    });
    let val14 = await handle8({
      canvas: a,
      snapshot: res6,
      renderFrame: a2,
      startMs: a5,
      intervalMs: val5,
      totalFrames: max5,
      fps: a6,
      report: fn8,
      isCancelled: a9
    });
    return val14.status = val14.cancelled ? "cancelled" : "success", val14.audio = null, fn8({
      phase: "selesai",
      ...val14,
      bytes: val14.blob.size
    }), val14;
  }
  let val7 = await update5({
    width: val3,
    height: val4,
    bitrate: a7,
    fps: a6
  });
  if (!val7) {
    let error = new Error("Tidak ada codec video (H.264) yang didukung encoder browser ini.");
    throw error.codecFailure = true, error;
  }
  a8({
    phase: "mulai",
    total: max5,
    codec: val7.id,
    width: val3,
    height: val4,
    bitrate: a7,
    fps: a6
  });
  let val8 = null,
    val9 = null;
  if (val6) {
    fn8({
      phase: "audio",
      stage: "prepare"
    });
    try {
      val8 = await obj17({
        url: a11.url,
        tracks: a11.tracks || null,
        startMs: a5,
        endMs: a3,
        rate: a11.rate,
        offsetMs: a11.offsetMs,
        inTimeMs: a11.inTimeMs || 0,
        sampleRate: a11.sampleRate || Ft,
        bitrate: a11.bitrate || 128000,
        onProgress: a12 => fn8(a12)
      });
    } catch (val14) {
      fn8({
        phase: "audio",
        stage: "gagal",
        message: val14.message
      });
      let error = new Error("Ekspor dibatalkan: track audio diminta tapi gagal disiapkan (" + val14.message + ').');
      throw error.audioFailure = true, error;
    }
  }
  fn8({
    phase: "mux",
    stage: "open"
  });
  let val10 = await Ji.create({
    fps: a6
  });
  if (val10.addVideoTrack(), val8 && val10.addAudioTrack(), await val10.start(), val8) {
    for (let val14 of val8.packets) await val10.queueAudioPacket(val14.chunk, val14.metadata);
    val9 = {
      packets: val8.packets.length,
      sampleRate: val8.sampleRate,
      channels: val8.channels,
      seconds: val8.seconds,
      bytes: val10.audioByteLength
    }, fn8({
      phase: "audio",
      stage: 'ok',
      ...val9
    });
  }
  let val11 = null,
    map = new Map(),
    obj23 = {
      outputCount: 0,
      totalLatency: 0,
      minLatency: 1 / 0,
      maxLatency: 0,
      maxQueue: 0
    },
    videoEncoder = new VideoEncoder({
      output: (a12, b) => {
        let get23 = map.get(a12.timestamp);
        if (get23 !== void 0) {
          let val14 = performance.now() - get23;
          map.delete(a12.timestamp), obj23.outputCount++, obj23.totalLatency += val14, obj23.minLatency = Math.min(obj23.minLatency, val14), obj23.maxLatency = Math.max(obj23.maxLatency, val14);
        }
        val10.queueFrame(a12, b);
      },
      error: a12 => {
        val11 = a12;
      }
    });
  try {
    videoEncoder.configure(val7.config);
  } catch (val14) {
    try {
      videoEncoder.close();
    } catch {}
    let error = new Error("VideoEncoder menolak konfigurasi " + val7.id + ' ' + val3 + 'x' + val4 + ': ' + val14.message);
    throw error.codecFailure = true, error;
  }
  let max6 = Math.max(1, Math.round(a6 * a10)),
    arr2 = [],
    val12 = 1 / 0,
    n = 0,
    flag3 = false,
    obj24 = {
      prepare: 0,
      render: 0,
      encode: 0,
      queue: 0
    };
  try {
    for (let n3 = 0; n3 < max5; n3++) {
      if (a9()) {
        flag3 = true;
        break;
      }
      if (val11) throw ref15(val11);
      let now2 = performance.now(),
        val14 = a5 + n3 * val5;
      a4 && (await a4(val14));
      let now3 = performance.now();
      a2(val14);
      let now4 = performance.now(),
        videoFrame = new VideoFrame(build6(res6, a, val3, val4), {
          timestamp: Math.round(n3 * val5 * 1000),
          duration: Math.round(val5 * 1000)
        });
      map.set(videoFrame.timestamp, performance.now()), videoEncoder.encode(videoFrame, {
        keyFrame: n3 % max6 === 0
      }), obj23.maxQueue = Math.max(obj23.maxQueue, videoEncoder.encodeQueueSize), videoFrame.close();
      let now5 = performance.now();
      for (; videoEncoder.encodeQueueSize > hc;) if (await jn(2), val11) throw ref15(val11);
      let now6 = performance.now();
      obj24.prepare += now3 - now2, obj24.render += now4 - now3, obj24.encode += now5 - now4, obj24.queue += now6 - now5;
      let val15 = performance.now() - now2;
      arr2.push(val15), arr2.length > 60 && arr2.shift(), val12 = Math.min(val12, val15), n = Math.max(n, val15);
      let val16 = arr2.reduce((a12, b) => a12 + b, 0) / arr2.length;
      fn8({
        phase: "render",
        frame: n3 + 1,
        msPerFrame: val15,
        avgMs: val16,
        minMs: val12,
        maxMs: n,
        renderFps: 1000 / val16,
        etaMs: val16 * (max5 - n3 - 1),
        encodedBytes: val10.byteLength
      }), await jn(0);
    }
    if (!flag3) {
      fn8({
        phase: "encode",
        stage: "flush",
        frame: val10.frameCount,
        encodedBytes: val10.byteLength
      });
      try {
        await videoEncoder.flush();
      } catch (val15) {
        throw ref15(val15);
      }
      let val14 = obj23.outputCount ? obj23.totalLatency / obj23.outputCount : 0;
      console.log("[VideoEncoder]", {
        outputCount: obj23.outputCount,
        avgLatencyMs: Math.round(val14 * 10) / 10,
        minLatencyMs: Math.round(obj23.minLatency * 10) / 10,
        maxLatencyMs: Math.round(obj23.maxLatency * 10) / 10,
        maxQueue: obj23.maxQueue
      });
    }
  } catch (val14) {
    try {
      val10.cancel();
    } catch {}
    throw val14;
  } finally {
    try {
      videoEncoder.close();
    } catch {}
  }
  if (flag3) {
    try {
      val10.cancel();
    } catch {}
    let obj26 = {
      status: "cancelled",
      cancelled: true,
      blob: null,
      codec: val7.id,
      width: val3,
      height: val4,
      fps: a6,
      frames: val10.frameCount,
      mode: "webcodecs",
      audio: null
    };
    return fn8({
      phase: "batal",
      ...obj26
    }), obj26;
  }
  fn8({
    phase: "finalize"
  });
  let val13;
  try {
    val13 = await val10.finish();
  } catch (val14) {
    let val15 = val14 && typeof val14 == "object" ? val14 : new Error(String(val14));
    throw val15.muxFailure = true, val15;
  }
  let obj25 = {
    status: "success",
    cancelled: false,
    blob: new Blob([val13], {
      type: "video/mp4"
    }),
    codec: val7.id,
    width: val3,
    height: val4,
    fps: a6,
    frames: val10.frameCount,
    mode: "webcodecs",
    bitrate: a7,
    audio: val9,
    audioError: null,
    profile: Object.fromEntries(Object.entries(obj24).map(([a12, a13]) => [a12, a13 / Math.max(1, val10.frameCount)]))
  };
  return fn8({
    phase: "selesai",
    ...obj25,
    bytes: obj25.blob.size
  }), obj25;
}
function obj18(a, b, c) {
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
async function res2(a = {}) {
  let {
      onProgress: ref24 = () => {},
      isCancelled: ref25 = () => false,
      audio: ref26 = null,
      forceFFmpeg: ref27 = false,
      codec: ref28 = "h264"
    } = a,
    val3 = !!(ref26 && (ref26.url || Array.isArray(ref26.tracks) && ref26.tracks.length));
  if (ref27) console.warn("[Export] Falling back to FFmpeg WASM" + (val3 ? " (audio requested)" : '')), ref24({
    phase: "fallback",
    stage: "select",
    message: val3 ? "WebCodecs audio failed" : "WebCodecs video tidak dipakai"
  }), ref24({
    phase: "fallback",
    stage: "fallback-select",
    message: "Menggunakan FFmpeg WASM (software encode, bisa lambat) sebagai fallback audio/video."
  });else try {
    return await render5(a);
  } catch (val4) {
    let res5 = handle7(val4);
    if (res5 === "cancelled" || ref25() || !process7(val4, {
      audioRequested: val3
    })) throw val4;
    if (console.warn("[Export] WebCodecs " + (res5 === "audio" ? "audio" : "codec") + " failed: " + val4.message), console.warn("[Export] Falling back to FFmpeg WASM"), ref24({
      phase: "fallback",
      stage: "select",
      message: ((res5 === "audio" ? "WebCodecs audio failed" : "WebCodecs video codec failed") + ': ' + (val4.message || '')).trim()
    }), res5 === "audio" && val3) {
      let val5 = await update7(a);
      if (val5) return val5;
    }
    ref24({
      phase: "fallback",
      stage: "fallback-select",
      message: "Menggunakan FFmpeg WASM (software encode, bisa lambat) sebagai fallback audio/video."
    });
  }
  return exportFramesFFmpeg(a, {
    audioRequested: val3,
    codec: ref28
  });
}
async function update7(a) {
  let {
    onProgress: ref25 = () => {},
    isCancelled: ref26 = () => false,
    audio: ref27 = null,
    startMs: ref28 = 0,
    endMs: ref24
  } = a;
  ref25({
    phase: "fallback",
    stage: "hybrid",
    message: "Menyiapkan audio (mode cepat)…"
  });
  let val3;
  try {
    val3 = await smoothstep({
      ...obj18(ref27, ref28, ref24),
      onProgress: ref25
    });
  } catch (val5) {
    let error = new Error("Campuran audio gagal disiapkan: " + (val5 && val5.message || val5));
    throw error.audioFailure = true, error.cause = val5, error;
  }
  if (!val3 || !val3.length) {
    let error = new Error("Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.");
    throw error.audioFailure = true, error;
  }
  ref25({
    phase: "fallback",
    stage: "hybrid",
    message: "Video WebCodecs + audio FFmpeg (mode cepat)."
  });
  let val4;
  try {
    val4 = await render5({
      ...a,
      audio: null,
      forceFFmpeg: void 0
    });
  } catch (val5) {
    if (ref26() || handle7(val5) === "cancelled" || handle7(val5) === "renderer") throw val5;
    return ref25({
      phase: "fallback",
      stage: "hybrid-fail",
      message: "Video WebCodecs tidak bisa: " + (val5 && val5.message || val5)
    }), null;
  }
  if (!val4) return null;
  if (val4.cancelled || val4.status === "cancelled") return val4;
  if (val4.status !== "success" || !val4.blob) return null;
  if (ref26()) return val4;
  try {
    let uint8Array = new Uint8Array(await val4.blob.arrayBuffer()),
      val6 = await muxVideoWithAudioFFmpeg({
        videoBytes: uint8Array,
        videoCodec: val4.codec,
        width: val4.width,
        height: val4.height,
        fps: val4.fps,
        frames: val4.frames,
        renderAudio: async () => val3,
        onProgress: ref25,
        isCancelled: ref26
      });
    return val6.profile = val4.profile, val6.bitrate = val4.bitrate, val6;
  } catch (val5) {
    if (val5 && val5.ffmpegFailure) throw val5;
    return ref25({
      phase: "fallback",
      stage: "hybrid-fail",
      message: "Mux audio FFmpeg gagal: " + (val5 && val5.message || val5)
    }), null;
  }
}
async function exportFramesFFmpeg(a, {
  audioRequested: b,
  codec: b2
}) {
  let {
    canvas: ref24,
    renderFrame: ref25,
    prepareFrame: ref27 = null,
    startMs: ref28 = 0,
    endMs: ref26,
    fps: ref29 = 30,
    bitrate: ref30 = 6000000,
    onProgress: ref31 = () => {},
    isCancelled: ref32 = () => false,
    audio: ref33 = null
  } = a;
  console.log("[Export] Loading FFmpeg WASM..."), ref31({
    phase: "fallback",
    stage: "ffmpeg-load",
    message: "Memuat FFmpeg WASM..."
  });
  let     val4 = ref24.width - ref24.width % 2,
    val5 = ref24.height - ref24.height % 2,
    res5 = update6(val4, val5, ref24);
  return runFFmpegFrameExport({
    canvas: ref24,
    snapshot: res5,
    renderFrame: ref25,
    prepareFrame: ref27,
    startMs: ref28,
    endMs: ref26,
    fps: ref29,
    bitrate: ref30,
    codec: b2,
    audioRequested: b,
    renderAudio: b ? () => smoothstep({
      ...obj18(ref33, ref28, ref26),
      onProgress: ref31
    }) : null,
    onProgress: ref31,
    isCancelled: ref32
  });
}
async function handle8({
  canvas: a,
  snapshot: a2,
  renderFrame: a3,
  startMs: a4,
  intervalMs: a5,
  totalFrames: a6,
  fps: a7,
  report: a8,
  isCancelled: a9
}) {
  let val3 = a2 && a2.canvas && typeof a2.canvas.captureStream == "function" ? a2.canvas : a;
  if (typeof val3.captureStream != "function") throw new Error("Browser ini tidak mendukung WebCodecs maupun captureStream.");
  let captureStream = val3.captureStream(0),
    val4 = captureStream.getVideoTracks()[0],
    val5 = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(a10 => MediaRecorder.isTypeSupported(a10)) || "video/webm",
    arr2 = [],
    mediaRecorder = new MediaRecorder(captureStream, {
      mimeType: val5,
      videoBitsPerSecond: 6000000
    });
  mediaRecorder.ondataavailable = a10 => {
    a10.data.size && arr2.push(a10.data);
  };
  let promise = new Promise(a10 => {
    mediaRecorder.onstop = a10;
  });
  mediaRecorder.start();
  let now = performance.now(),
    arr3 = [],
    n = 0;
  for (let n3 = 0; n3 < a6 && !a9(); n3++) {
    let now2 = performance.now();
    a3(a4 + n3 * a5), build6(a2, a, a.width, a.height), val4.requestFrame(), n++;
    let val6 = performance.now() - now2;
    arr3.push(val6), arr3.length > 60 && arr3.shift();
    let val7 = arr3.reduce((a10, b) => a10 + b, 0) / arr3.length;
    a8({
      phase: "render",
      frame: n3 + 1,
      msPerFrame: val6,
      avgMs: val7,
      minMs: Math.min(...arr3),
      maxMs: Math.max(...arr3),
      renderFps: 1000 / val7,
      etaMs: 0,
      encodedBytes: 0,
      realtime: true
    });
    let val8 = a5 - (performance.now() - now2);
    await jn(Math.max(0, val8));
  }
  mediaRecorder.stop(), await promise;
  let res5 = a9();
  if (res5) try {
    val4.stop();
  } catch {}
  let blob = new Blob(arr2, {
      type: "video/webm"
    }),
    obj23 = {
      status: res5 ? "cancelled" : "success",
      blob: blob,
      codec: val5,
      width: a.width,
      height: a.height,
      fps: a7,
      frames: n,
      mode: "mediarecorder",
      realtime: true,
      cancelled: res5,
      elapsedMs: performance.now() - now
    };
  return a8({
    phase: "selesai",
    ...obj23,
    bytes: blob.size
  }), obj23;
}
var xc = /^(?:am|amproj|amres|amv):/i,
  wc = /\.(mp4|webm|mov|m4v|ogv)$/i,
  Mc = /\.(mp3|m4a|aac|wav|ogg|opus)$/i;
function process8(a, b) {
  let toLowerCase = String(a || '').toLowerCase();
  if (toLowerCase.startsWith("video/")) return "video";
  if (toLowerCase.startsWith("image/")) return "image";
  if (toLowerCase.startsWith("audio/")) return "audio";
  if (toLowerCase && !toLowerCase.startsWith("application/octet-stream")) return '';
  let res5 = String(b || '');
  return wc.test(res5) ? "video" : /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(res5) ? "image" : Mc.test(res5) ? "audio" : '';
}
function compute6(a) {
  let trim = String(a || '').trim();
  if (!trim) return [];
  let set = new Set(),
    fn8 = a2 => {
      if (!a2) return;
      let toLowerCase = String(a2).toLowerCase();
      set.add(toLowerCase);
      try {
        set.add(decodeURIComponent(toLowerCase));
      } catch {}
    };
  fn8(trim);
  let replace = trim.replace(xc, '');
  fn8(replace);
  let val3 = replace.split(/[\\/]/).pop() || replace;
  return fn8(val3), fn8(val3.replace(/\.[^.]+$/, '')), [...set];
}
function arr(a, b) {
  let trim = String(b ?? '').trim();
  if (!trim) return [];
  let arr2 = [];
  for (let val3 of a || []) val3 && (val3.uri !== trim && val3.filename !== trim || (val3.filename && arr2.push(val3.filename), val3.uri && val3.uri !== trim && arr2.push(val3.uri)));
  return [...new Set(arr2)];
}

  defineRtProp('ea', () => ea, v => { ea = v; });
  registerRt({ compute5, ref14, res2, process8, compute6, arr });
}
