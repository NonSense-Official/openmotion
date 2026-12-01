import { parseEffectXml, parseAmfxBinary } from '../effects/xml-parser.js';
import { runFFmpegFrameExport, muxVideoWithAudioFFmpeg } from '../io/ffmpeg-export.js';
import { parseHexColor, render, get, on, obj, ks, ref, vs } from './easing.js';
import { res, handle, ref7, max, ref8, update2, build3, compute2, get3, _s, ref12, build4, handle4, process5, rc, max2, flag, $t, Vi, Os } from './geometry.js';
import { setEffectFetcher, render4, Lt, Ji, hc, apply5, pc, obj15, update5, obj16, handle6 } from '../effects/webgl-engine.js';
import { OM_SHAPES, OM_RATIOS, OM_RES, OM_FPS, OM_BGS, omEven, omSizeFromRatio } from '../catalog/shapes-catalog.js';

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
var Yn = class {
  constructor() {
    this.refs = [], this.byName = new Map(), this.alias = new Map();
  }
  ["add"](a) {
    let val3 = a && (a.url || a.src),
      val4 = a && (a.name || String(val3 || '').split('/').pop());
    if (!val3 || !val4) return false;
    let get23 = this.byName.get(val4);
    if (get23) return get23.url = val3, false;
    let res5 = process8(a.mime, val4),
      obj23 = {
        name: val4,
        url: val3,
        mime: String(a && a.mime || ''),
        kind: res5,
        isVideo: res5 === "video",
        isAudio: res5 === "audio"
      };
    this.refs.push(obj23), this.byName.set(val4, obj23);
    for (let val5 of compute6(val4)) this.alias.has(val5) || this.alias.set(val5, val4);
    return true;
  }
  ["list"]() {
    return this.refs;
  }
  ["has"](a) {
    return this.byName.has(String(a ?? ''));
  }
  ["byFileName"](a) {
    return this.byName.get(String(a ?? '')) || null;
  }
  ["find"](a) {
    let trim = String(a ?? '').trim();
    if (!trim) return null;
    let get23 = this.byName.get(trim);
    if (get23) return get23;
    for (let val3 of compute6(trim)) {
      let get24 = this.alias.get(val3);
      if (get24) return this.byName.get(get24) || null;
    }
    return null;
  }
  ["candidates"](a, b) {
    let val3 = b || new Set();
    return this.refs.filter(a2 => a2.kind === a && !val3.has(a2.name));
  }
  ["clear"]() {
    this.refs = [], this.byName.clear(), this.alias.clear();
  }
};
function apply6(a, b, c) {
  let find = a.find(b);
  if (find) return find;
  for (let val3 of arr(c, b)) {
    let find2 = a.find(val3);
    if (find2) return find2;
  }
  return null;
}
function get6(a, b, c = {}) {
  if (!b) return '';
  let val3 = c.mediaEntries || [],
    val4 = c.used || new Set(),
    val5 = apply6(a, b.uri, val3) || apply6(a, b.filename, val3);
  if (val5) return val5.name;
  let res5 = process8(b.type, b.filename || b.uri);
  if (!res5 || res5 === "audio") return '';
  let candidates = a.candidates(res5, val4);
  return candidates.length === 1 ? candidates[0].name : '';
}
var le = ref12(),
  Tn = document.documentElement.classList.contains("simple"),
  ya = "../preset/Beraksi.xml",
  vt = "../preset/Beraksi.mp3",
  Sn = "../preset/",
  co = vt,
  kt = vt,
  sa = vt.split('/').pop(),
  Me = [{
    name: "Beraksi.mp3",
    src: vt
  }],
  ye = new Map([["Beraksi.mp3", vt]]),
  fe = new Map(),
  oa = document.getElementById("log"),
  wi = document.getElementById("stage"),
  Ba = document.getElementById("subtitle"),
  Rt = document.getElementById("status"),
  Sc = document.getElementById("audioState"),
  Ac = document.getElementById("timeLabel"),
  Ee = document.getElementById("seek"),
  di = document.getElementById("play"),
  ai = document.getElementById("loopBtn"),
  gt = document.getElementById("scale"),
  Cc = document.getElementById("scaleLabel"),
  ra = document.getElementById("mediaRows"),
  ka = document.getElementById("quality"),
  Mi = document.getElementById("resLabel"),
  re = document.getElementById("view"),
  Re = document.getElementById("debugCanvas"),
  si = document.getElementById("sizeScale"),
  Gt = document.getElementById("fpsTarget"),
  Ti = document.getElementById("fpsCustom"),
  $c = document.getElementById("fpsCustomRow"),
  fn = document.getElementById("syncState"),
  jt = document.getElementById("rate"),
  Lc = document.getElementById("rateLabel"),
  Fc = document.getElementById("rateAuto"),
  tt = document.getElementById("pitchKeep"),
  lo = document.getElementById("offset"),
  Rc = document.getElementById("offsetLabel"),
  Po = document.getElementById("expRes"),
  uo = document.getElementById("expCodec"),
  Dt = document.getElementById("expFps"),
  Io = document.getElementById("expFpsCustom"),
  Pc = document.getElementById("expFpsCustomRow"),
  Si = document.getElementById("expBitrate"),
  Ze = document.getElementById("expStart"),
  Ea = document.getElementById("expCancel"),
  rt = document.getElementById("expBar"),
  Nt = document.getElementById("expStats"),
  mn = document.getElementById("expResult"),
  Ic = document.getElementById("autoQuality"),
  Ot = document.getElementById("fxToggle"),
  Bc = document.getElementById("perfLabel"),
  Bo = document.getElementById("impXml"),
  Nc = document.getElementById("impPhoto"),
  Ut = document.getElementById("impPick"),
  No = document.getElementById("impPickRow"),
  _c = document.getElementById("impReset"),
  Dc = document.getElementById("impState"),
  _o = document.getElementById("urlTiktok"),
  va = document.getElementById("urlTiktokGo"),
  Zn = document.getElementById("urlTiktokState"),
  xa = document.getElementById("urlAm"),
  wa = document.getElementById("urlAmGo"),
  Jn = document.getElementById("urlAmState"),
  nt = document.getElementById("urlAmPick"),
  fo = document.getElementById("urlAmPickRow"),
  Do = document.getElementById("urlDrive"),
  Ma = document.getElementById("urlDriveGo"),
  ei = document.getElementById("urlDriveState"),
  Na = document.getElementById("urlDriveAudio"),
  Ta = document.getElementById("urlDriveAudioGo"),
  ti = document.getElementById("urlDriveAudioState"),
  ni = document.getElementById("photoGallery"),
  Oc = document.getElementById("loopLabel"),
  Pt = (a, b = '') => "<svg class=\"i " + b + "\" aria-hidden=\"true\"><use href=\"#i-" + a + "\"/></svg>",
  ut = {
    play: Pt("play", 'sm'),
    pause: Pt("pause", 'sm'),
    upload: Pt("upload", 'sm'),
    eye: Pt("eye"),
    eyeOff: Pt("eyeoff")
  },
  Oo = [...document.querySelectorAll(".tab-btn")],
  Uc = ["proyek", "media", "audio", "layer", "ekspor"],
  Sa = Object.fromEntries(Uc.map(a => [a, document.getElementById("pane-" + a)])),
  Aa = document.getElementById("panes"),
  mo = document.getElementById("timelineDock"),
  ui = window.matchMedia("(min-width: 900px) and (min-height: 620px)"),
  Ca = "proyek";
function update8(a) {
  let val3 = Number(a.min) || 0,
    val4 = Number(a.max) || 100,
    val5 = (Number(a.value) - val3) / (val4 - val3 || 1) * 100;
  a.style.setProperty("--pct", Math.max(0, Math.min(100, val5)) + '%');
}
function _a(a) {
  Sa[a] || (a = "proyek"), a === "layer" && ui.matches && (a = "proyek"), Ca = a;
  for (let [val3, val4] of Object.entries(Sa)) val3 === "layer" && ui.matches || val4.classList.toggle("active", val3 === a);
  for (let val3 of Oo) {
    let val4 = val3.dataset.tab === a;
    val3.classList.toggle("active", val4), val3.setAttribute("aria-selected", val4 ? "true" : "false");
  }
  Aa.scrollTop = 0, a === "layer" && requestAnimationFrame(() => build13());
}
for (let val3 of Oo) val3.addEventListener("click", () => _a(val3.dataset.tab));
function build7() {
  let val3 = Sa.layer;
  ui.matches ? (val3.parentElement !== mo && mo.appendChild(val3), val3.classList.add("active"), Ca === "layer" && _a("proyek")) : (val3.parentElement !== Aa && Aa.appendChild(val3), val3.classList.toggle("active", Ca === "layer")), getPos(), requestAnimationFrame(() => {
    val && build13();
  });
}
var gn = [];
function handle9(a) {
  gn.push(a), gn.length > 400 && gn.shift(), oa.textContent = gn.join('\x0a'), oa.scrollTop = oa.scrollHeight;
}
document.getElementById("copyLogBtn")?.["addEventListener"]("click", async a => {
  let val3 = a.currentTarget,
    join3 = gn.join('\x0a'),
    flag3 = false;
  try {
    await navigator.clipboard.writeText(join3), flag3 = true;
  } catch {}
  if (!flag3) {
    let textareaEl = document.createElement("textarea");
    textareaEl.value = join3, textareaEl.style.position = "fixed", textareaEl.style.opacity = '0', document.body.appendChild(textareaEl), textareaEl.select();
    try {
      flag3 = document.execCommand("copy");
    } catch {
      flag3 = false;
    }
    textareaEl.remove();
  }
  let val4 = val3.textContent;
  val3.textContent = flag3 ? "Tersalin ✓" : "Gagal salin", setTimeout(() => {
    val3.textContent = val4;
  }, 1500);
});
var ho = document.getElementById("stageBusy"),
  fi = document.getElementById("busyLabel"),
  yn = document.getElementById("busyDetail"),
  $a = document.getElementById("busyDismiss"),
  ct = new Map(),
  ge = false,
  Oe = '',
  Ht = false,
  Ai = false,
  oi = 0;
function process9() {
  let arr2 = [...ct.values()];
  ge = arr2.length > 0;
  let val3 = ge || !!Oe;
  if (ho.hidden = !val3, ho.classList.toggle("error", !!Oe), Oe) fi.textContent = "Gagal", yn.textContent = Oe;else {
    if (arr2.length) {
      let val4 = arr2[arr2.length - 1];
      fi.textContent = val4.label;
      let items3 = arr2.slice(0, -1).map(a => '• ' + a.label + (a.detail ? ': ' + a.detail : ''));
      yn.textContent = [val4.detail, ...items3].filter(Boolean).join('\x0a');
    } else yn.textContent = '';
  }
  $a.hidden = !(Oe || ct.has("video")), $a.textContent = Oe ? "Tutup pesan" : "Putar tanpa menunggu", di.disabled = ge, di.title = ge ? "Tunggu loading selesai" : '', Ze.disabled = ge || se, Ee.disabled = ge, ge && flag2 && (Ht = true, handle24(false), handle9("[LOAD] Putar dihentikan karena masih ada proses loading.")), !ge && !Oe && Ht && val && (Ht = false, handle24(true));
}
function compute7(a, b) {
  ct.set(a, {
    label: b,
    detail: ''
  }), process9();
}
function render6(a, b, c = '') {
  let get23 = ct.get(a);
  get23 && (get23.label = b, get23.detail = c, ct.delete(a), ct.set(a, get23), process9());
}
function apply7(a) {
  ct.delete(a) && process9();
}
function get7(a) {
  Oe = String(a || "kesalahan tidak diketahui"), flag2 && handle24(false), process9();
}
$a.addEventListener("click", () => {
  if (Oe) {
    Oe = '', process9();
    return;
  }
  Ai = true;
  for (let val3 of ref20()) val3.readyState < 2 && Za.add(val3);
  Ht = true, apply7("video");
});
var Cn = () => new Promise(a => requestAnimationFrame(() => setTimeout(a, 0)));
async function update9(a, b, c) {
  compute7(a, b);
  try {
    return await Cn(), await c();
  } finally {
    apply7(a);
  }
}
function build8() {
  let val3 = val && val.audio && val.audio[0];
  return val3 && val3.inTime || 0;
}
function handle10() {
  let val3 = val && val.audio && val.audio[0];
  return val3 && val3.endTime > val3.startTime ? val3.endTime - val3.startTime : val ? val.totalTime : 0;
}
function max3(a) {
  let res5 = build8();
  return Math.max(0, res5 + (a - lt) * (Q || 1));
}
var ee = [],
  Xo = new Map();
function max4(a) {
  let val3 = a && Number.isFinite(a.speed) && a.speed > 0 ? a.speed : 1;
  return Math.max(0.0625, Math.min(4, val3 * (Q || 1)));
}
function render7() {
  if (!val) return null;
  let res5 = ref7(val, H);
  return res5.length ? res5[0] : null;
}
function apply8(a) {
  let res5 = render7();
  return res5 ? Math.max(0, build8() + (a - res5.startTime - lt) * max4(res5)) : max3(a);
}
function get8() {
  for (let val3 of ee) {
    try {
      val3.el.pause();
    } catch {}
    try {
      val3.el.removeAttribute("src"), val3.el.load();
    } catch {}
  }
  ee.length = 0, Xo.clear();
}
function update10() {
  if (!Me.length) return null;
  let fn8 = a => String(a.name || '').replace(/\.[^.]+$/, '').toLowerCase(),
    toLowerCase = String(val && val.filename || '').replace(/\.[^./\\]+$/, '').toLowerCase(),
    toLowerCase2 = String(val && val.title || '').toLowerCase();
  if (toLowerCase) {
    let find = Me.find(a => fn8(a) === toLowerCase);
    if (find) return find;
    let find2 = Me.find(a => fn8(a).length >= 3 && toLowerCase2.includes(fn8(a)));
    if (find2) return find2;
  }
  return Me.find(a => {
    let res5 = fn8(a);
    return res5.length >= 3 && toLowerCase2.includes(res5);
  }) || null;
}
function obj19(a) {
  let get23 = fe.get(a.id),
    val3 = (get23 ? ye.get(get23) : '') || process21(a.src);
  if (!val3) {
    let res5 = update10();
    res5 && (val3 = res5.src, handle9("[AUDIO] Sumber \"" + (a.src || "(kosong)") + "\" tidak ada di package; layer \"" + (a.label || a.id) + "\" memakai \"" + res5.name + '\x22.'));
  }
  let val4 = get23 || compute18(val3, a.src);
  return {
    url: val3,
    name: val4
  };
}
function handle11(a) {
  let get23 = Y.get(a),
    res5 = process11(get23 || a);
  if (res5) return {
    url: res5.src || res5.url,
    name: res5.name || get23 || a
  };
  let res6 = String(a || '');
  return res6 ? /^[a-z][a-z0-9+.-]*:/i.test(res6) ? {
    url: '',
    name: res6
  } : {
    url: Sn + encodeURIComponent(res6),
    name: res6
  } : {
    url: '',
    name: ''
  };
}
function ref16(a, b, c) {
  if (!a || !a.layers) return c;
  for (let val3 of a.layers) {
    if (val3.scene) {
      ref16(val3.scene, b + (val3.startTime || 0), c);
      continue;
    }
    if (val3.tag === "audio" || val3.fillType !== "media") continue;
    let val4 = val3.fillVideo || val3.fillImage;
    val4 && c.push({
      layer: val3,
      offsetMs: b,
      key: val4
    });
  }
  return c;
}
function ref17(a, b, c) {
  if (!a || !a.layers) return c;
  for (let val3 of a.layers) {
    if (val3.tag === "embedScene" && val3.scene) {
      ref17(val3.scene, b + (val3.startTime || 0), c);
      continue;
    }
    val3.tag === "audio" && c.push({
      layer: val3,
      offsetMs: b
    });
  }
  return c;
}
function render8() {
  if (get8(), !val) return 0;
  let res5 = ref17(val, 0, []);
  for (let n = 0; n < res5.length; n++) {
    let {
        layer: val3,
        offsetMs: val4
      } = res5[n],
      {
        url: res6,
        name: res7
      } = obj19(val3),
      val5 = val3.id || "audio-" + n;
    if (!res6) {
      handle9("[AUDIO] Layer \"" + (val3.label || val5) + "\" tidak punya sumber yang bisa diputar.");
      continue;
    }
    let audio = new Audio(res6);
    audio.preload = "auto", audio.loop = false;
    let gainNode = null;
    try {
      if (!window.__AM_AUDIO_CTX) {
        const ACtx = window.AudioContext || window.webkitAudioContext;
        if (ACtx) window.__AM_AUDIO_CTX = new ACtx();
      }
      const actx = window.__AM_AUDIO_CTX;
      if (actx) {
        if (/^https?:\/\//i.test(res6)) {
          audio.crossOrigin = "anonymous";
        }
        const srcNode = actx.createMediaElementSource(audio);
        gainNode = actx.createGain();
        srcNode.connect(gainNode);
        gainNode.connect(actx.destination);
      }
    } catch(e) {}
    let obj23 = {
      id: val5,
      layer: val3,
      offsetMs: val4,
      el: audio,
      gainNode: gainNode,
      src: res6,
      label: res7 || val3.src,
      broken: false,
      ready: false,
      durationMs: 0
    };
    audio.addEventListener("error", () => {
      obj23.broken = true, handle9("[AUDIO] Gagal memuat \"" + obj23.label + '\"' + (audio.error ? " kode " + audio.error.code : '') + "; layer ini senyap.");
    }), audio.addEventListener("loadedmetadata", () => {
      obj23.durationMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 0, obj23.ready = true;
    }), audio.load(), ee.push(obj23), Xo.set(val5, obj23);
  }
  window.__AM_AUDIO_EE = ee;
  return Go = ee.length > 0, handle9("[AUDIO] " + ee.length + " layer audio scene (" + res5.length + " ditemukan, timeline project independen)."), ee.length;
}
function apply9(a) {
  return !!(!a || a.hidden === true || a.hidden === "true" || a.re || val2 && val2.hiddenLayers && val2.hiddenLayers.has(a.id));
}
function obj20(a) {
  return {
    start: a.offsetMs + (a.layer.startTime || 0),
    end: a.offsetMs + (a.layer.endTime || 0)
  };
}
function update11(a, b) {
  let {
      start: res5
    } = obj20(a),
    res6 = max4(a.layer);
  return (a.layer.inTime || 0) + (b - lt - res5) * res6;
}
function build9(a, b, c) {
  let val3 = a.el;
  if (a.broken) return;
  let res5 = apply9(a.layer);
  if (val3.muted !== res5 && (val3.muted = res5), res5) {
    val3.paused || val3.pause(), val3.volume !== 0 && (val3.volume = 0), a.D = false;
    return;
  }
  let {
    start: res6,
    end: res7
  } = obj20(a);
  if (!(b >= res6 && b < res7)) {
    val3.paused || val3.pause(), a.D = false;
    return;
  }
  let res8 = max4(a.layer);
  Math.abs(val3.playbackRate - res8) > 0.0001 && (val3.playbackRate = res8), val3.preservesPitch !== void 0 && (val3.preservesPitch = tt ? tt.checked : true), "mozPreservesPitch" in val3 && (val3.mozPreservesPitch = val3.preservesPitch), "webkitPreservesPitch" in val3 && (val3.webkitPreservesPitch = val3.preservesPitch);
  let res9 = update11(a, b),
    val4 = a.durationMs || (Number.isFinite(val3.duration) ? val3.duration * 1000 : 0);
  if (res9 < 0 || val4 > 0 && res9 >= val4) {
    val3.volume !== 0 && (val3.volume = 0), val3.paused || val3.pause(), a.D = false;
    return;
  }
  let max5 = Math.max(0, max(a.layer, b - a.offsetMs));
  if (a.gainNode) {
    try {
      if (window.__AM_AUDIO_CTX && window.__AM_AUDIO_CTX.state === "suspended" && flag2) {
        window.__AM_AUDIO_CTX.resume();
      }
      a.gainNode.gain.value = max5;
      val3.volume = 1;
    } catch(e) {
      val3.volume = Math.max(0, Math.min(1, max5));
    }
  } else {
    let volClamp = Math.max(0, Math.min(1, max5));
    Math.abs(val3.volume - volClamp) > 0.001 && (val3.volume = volClamp);
  }
  let val5 = res9 / 1000;
  if (flag2) {
    if (val3.paused && !a.D) {
      a.D = true;
      try {
        val3.currentTime = val5;
      } catch {}
      val3.play().then(() => {
        a.D = false;
      }).catch(() => {
        a.D = false;
      });
    } else {
      if ((c || Math.abs(val3.currentTime - val5) > 0.12) && !a.D) try {
        val3.currentTime = val5;
      } catch {}
    }
  } else {
    if (a.D = false, c || Math.abs(val3.currentTime - val5) * 1000 > 10) try {
      val3.currentTime = val5;
    } catch {}
  }
}
function handle12({
  force: a = false
} = {}) {
  if (!val) return;
  for (let val3 of ee) build9(val3, H, a);
  if (handle20(H, a), ee.length || !D || qe) return;
  if (!Go) {
    D.volume = 1;
    return;
  }
  let res5 = render7();
  if (res5) {
    let res6 = max(res5, H);
    Math.abs(D.volume - res6) > 0.001 && (D.volume = res6);
    let res7 = max4(res5);
    Math.abs(D.playbackRate - res7) > 0.0001 && (D.playbackRate = res7), flag2 && D.paused && !qe && D.readyState >= 2 && (process10(), D.play().catch(() => {}));
  } else flag2 && !D.paused && D.pause();
}
function process10() {
  if (ee.length) {
    handle12({
      force: true
    });
    return;
  }
  !D || qe || (D.currentTime = apply8(H) / 1000);
}
function compute8(a, b) {
  Q = Math.min(1.5, Math.max(0.5, a)), jt.value = String(Q), update8(jt), Lc.textContent = Q.toFixed(3) + 'x', D && (D.playbackRate = Q, D.preservesPitch = tt.checked, "mozPreservesPitch" in D && (D.mozPreservesPitch = tt.checked), "webkitPreservesPitch" in D && (D.webkitPreservesPitch = tt.checked)), process10(), build19(H), V = true, render9(), b || handle9("[SYNC] Kecepatan audio " + Q.toFixed(3) + "x (pitch " + (tt.checked ? "dipertahankan" : "ikut turun") + ')');
}
function render9() {
  if (!val) return;
  let val3 = val.totalTime;
  if (ee.length) {
    let join3 = ee.map(a => (a.durationMs / 1000).toFixed(2) + 's').join(', ');
    fn.textContent = "sync: project " + (val3 / 1000).toFixed(2) + "s, " + ee.length + " layer audio (" + (join3 || "memuat") + ')', fn.style.color = "#8fd8a0";
    return;
  }
  let val4 = D && Number.isFinite(D.duration) ? D.duration * 1000 : 0,
    val5 = val4 ? val4 / val3 : 0;
  if (!val4) {
    fn.textContent = "sync: project " + (val3 / 1000).toFixed(2) + "s, durasi file belum terbaca";
    return;
  }
  let val6 = val4 / Q,
    val7 = Math.abs(val6 - val3) < 100;
  fn.textContent = val7 ? "sync: COCOK - file " + (val4 / 1000).toFixed(2) + "s @" + Q.toFixed(3) + "x = project " + (val3 / 1000).toFixed(2) + 's' : "sync: BEDA - file " + (val4 / 1000).toFixed(2) + "s vs project " + (val3 / 1000).toFixed(2) + "s, butuh " + val5.toFixed(3) + 'x', fn.style.color = val7 ? "#8fd8a0" : "#e8b96a";
}
function apply10() {
  if (Gt.value !== "custom") return Number(Gt.value) || 30;
  let number = Number(Ti.value);
  return !Number.isFinite(number) || number <= 0 ? 30 : Math.min(120, Math.max(1, number));
}
var val = null,
  val2 = null,
  D = null,
  po = 0,
  bt = false,
  Go = false,
  jo = [],
  xt = [],
  H = 0,
  ca = 0,
  go = null,
  Ge = 30,
  V = true,
  bo = 0,
  it = 0,
  yo = 0,
  It = [],
  flag2 = false,
  et = true,
  qe = false,
  Rn = false,
  ko = 0,
  la = "fps - | frame -",
  Eo = 0,
  se = false,
  De = false,
  Ve = null,
  ae = "idle",
  pt = '',
  Q = 1,
  lt = 0,
  qt = null,
  ke = [],
  Y = new Map(),
  at = new Map(),
  ce = [],
  Et = new Map(),
  Pe = new Yn(),
  hi = [],
  Je = [],
  Ha = [],
  Xt = [],
  pi = '',
  Kt = ya.split('/').pop(),
  Bt = -1,
  zt = null;
function get9(a) {
  ce = a, update12();
}
function update12() {
  Et.clear();
  for (let val3 of ce) Et.set(val3.name, val3);
  for (let val3 of Pe.list()) Et.set(val3.name, val3);
  let items3 = Pe.list().filter(a => a.kind).map(a => a.name);
  ke = [...new Set([...ce.map(a => a.name), ...items3])];
}
function build10(a) {
  if (!Array.isArray(a) || !a.length) return 0;
  let n = 0;
  for (let val3 of a) {
    let val4 = val3 || {};
    Pe.add(val4) && n++;
    let val5 = val4.name || String(val4.url || '').split('/').pop(),
      val6 = val5 ? Pe.byFileName(val5) : null;
    val6 && (val6.isVideo || val6.isAudio) && !ye.has(val6.name) && (Me.push({
      name: val6.name,
      src: val6.url
    }), ye.set(val6.name, val6.url));
  }
  return n && update12(), handle9("[API] " + n + " media package didaftarkan (" + Pe.list().length + " total)."), n;
}
function handle13() {
  for (let val3 of Pe.list()) {
    ye.delete(val3.name);
    let findIndex = Me.findIndex(a => a.name === val3.name);
    findIndex >= 0 && Me.splice(findIndex, 1);
  }
  Pe.clear(), update12();
}
function process11(a) {
  return a ? Et.get(a) || apply6(Pe, a, hi) : null;
}
function compute9() {
  hi = [];
  let fn8 = a => {
    for (let val3 of a.media || []) hi.push(val3);
    for (let val3 of a.layers || []) val3.scene && fn8(val3.scene);
  };
  val && fn8(val);
}
function render10(a) {
  let res5 = process11(a),
    val3 = res5 ? res5.src || res5.url : Sn + encodeURIComponent(a);
  if (at.has(val3)) return at.get(val3);
  if (/\.(mp4|webm|ogv|mov|m4v)$/i.test(a) || res5 && res5.isVideo) {
    let videoEl = document.createElement("video");
    return videoEl.src = val3, videoEl.muted = true, videoEl.loop = true, videoEl.playsInline = true, videoEl.preload = "auto", at.set(val3, videoEl), build16(), videoEl;
  }
  let image = new Image();
  return image.src = val3, at.set(val3, image), image;
}
function apply11(a) {
  let res5 = render10(a);
  return res5.tagName === "VIDEO" ? res5.readyState >= 1 ? Promise.resolve(res5) : new Promise(a2 => {
    res5.addEventListener("loadedmetadata", () => a2(res5), {
      once: true
    }), res5.addEventListener("error", () => a2(res5), {
      once: true
    });
  }) : res5.complete && res5.naturalWidth ? Promise.resolve(res5) : new Promise(a2 => {
    res5.addEventListener("load", () => a2(res5), {
      once: true
    }), res5.addEventListener("error", () => {
      handle9("[MEDIA] Gagal memuat " + a), a2(res5);
    }, {
      once: true
    });
  });
}
function get10() {
  let map = new Map();
  if (!val) return map;
  let fn8 = a => {
      if (!a) return '';
      let get23 = Y.get(a);
      if (get23) return get23;
      let res5 = process11(a);
      return res5 ? res5.name : '';
    },
    fn9 = a => {
      for (let val3 of a.media || []) {
        if ((val3.type || '').toLowerCase().startsWith("audio")) continue;
        let res5 = fn8(val3.uri);
        res5 && map.set(val3.uri, render10(res5));
      }
      for (let val3 of a.layers || []) {
        for (let val4 of [val3.fillVideo, val3.fillImage]) {
          if (!val4 || map.has(val4)) continue;
          let res5 = fn8(val4);
          res5 && map.set(val4, render10(res5));
        }
        val3.scene && fn9(val3.scene);
      }
    };
  return fn9(val), map;
}
function getPos() {
  let container = document.getElementById("am-preview-stage") || (typeof wi !== 'undefined' ? wi : null) || document.getElementById("stage");
  if (!container || typeof re === 'undefined' || !re) return;
  let getBoundingClientRect = container.getBoundingClientRect(),
    val3 = (re.width && re.height) ? (re.width / re.height) : (9 / 16),
    n = 24,
    max5 = Math.max(100, getBoundingClientRect.width - n),
    max6 = Math.max(100, getBoundingClientRect.height - n),
    val4 = max6 * val3;
  val4 > max5 && (val4 = max5, max6 = val4 / val3);
  re.style.width = Math.round(val4) + 'px';
  re.style.height = Math.round(max6) + 'px';
  let dbg = document.getElementById("debugCanvas");
  if (dbg) {
    dbg.style.width = re.style.width;
    dbg.style.height = re.style.height;
  }
  try {
    V = true;
  } catch {}
}
window.addEventListener("resize", getPos), window.addEventListener("orientationchange", () => setTimeout(getPos, 150));
var Yc = /\.(mp4|webm|ogv|mov|m4v)$/i;
function build11(a, b) {
  return !!(b && b.isVideo) || Yc.test(a || '');
}
function handle14(a, b = "thumb", {
  preview: c = true
} = {}) {
  let val3 = a ? process11(a) : null,
    val4 = val3 ? val3.src || val3.url : '';
  if (!val4) {
    let divEl = document.createElement("div");
    return divEl.className = b + " thumb-empty", divEl.textContent = '?', divEl;
  }
  let val5;
  return build11(a, val3) ? (val5 = document.createElement("video"), val5.muted = true, val5.playsInline = true, val5.preload = "metadata", val5.src = val4.includes('#') ? val4 : val4 + "#t=0.1") : (val5 = document.createElement("img"), val5.alt = a, val5.loading = "lazy", val5.src = val4), val5.className = b, val5.title = a, c && val5.addEventListener("click", a2 => {
    a2.stopPropagation(), process12(a);
  }), val5;
}
function process12(a) {
  let res5 = process11(a);
  if (!res5) return;
  let val3 = res5.src || res5.url,
    lightboxBody = document.getElementById("lightboxBody");
  lightboxBody.innerHTML = '';
  let val4;
  build11(a, res5) ? (val4 = document.createElement("video"), val4.controls = true, val4.loop = true, val4.muted = true, val4.playsInline = true, val4.autoplay = true) : (val4 = document.createElement("img"), val4.alt = a), val4.src = val3, lightboxBody.appendChild(val4), document.getElementById("lightboxTitle").textContent = a, document.getElementById("lightbox").showModal();
}
function compute10() {
  ra.innerHTML = '';
  let slotCount = document.getElementById("slotCount"),
    items3 = val.media.filter(a => {
      let toLowerCase = (a.type || '').toLowerCase();
      return toLowerCase.startsWith("audio") ? false : toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || !!a.uri;
    });
  if (slotCount && (slotCount.textContent = items3.length ? items3.length + " slot" : ''), Tn && bind14(items3), !items3.length) {
    ra.innerHTML = "<div class=\"empty\">Preset ini tidak memakai foto atau video.</div>";
    return;
  }
  items3.forEach((a, b) => {
    let startsWith = (a.type || '').toLowerCase().startsWith("video"),
      divEl = document.createElement("div");
    divEl.className = "slot";
    let divEl2 = document.createElement("div");
    divEl2.className = "thumb-holder";
    let fn8 = a2 => {
        divEl2.innerHTML = '', divEl2.appendChild(handle14(a2));
      },
      divEl3 = document.createElement("div");
    divEl3.className = "slot-body";
    let divEl4 = document.createElement("div");
    divEl4.className = "slot-title";
    let spanEl = document.createElement("span");
    spanEl.className = "badge" + (startsWith ? " video" : ''), spanEl.textContent = startsWith ? "Video" : "Gambar";
    let spanEl2 = document.createElement("span");
    spanEl2.textContent = "Slot " + (b + 1), divEl4.appendChild(spanEl), divEl4.appendChild(spanEl2);
    let divEl5 = document.createElement("div");
    divEl5.className = "slot-sub", divEl5.textContent = String(a.uri || '').split('/').pop(), divEl5.title = a.uri || '';
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn swap-btn", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-loop\"/></svg><span>Ganti media</span>";
    let val3 = Y.get(a.uri) || ke[0] || '',
      fn9 = async a2 => {
        val3 = a2, Y.set(a.uri, a2), fn8(a2), bind8(), await update9("media:pick", "Memuat " + a2 + '…', async () => {
          await apply11(a2), val2.setImages(get10()), V = true;
        });
      };
    Y.set(a.uri, val3), fn8(val3), buttonEl.addEventListener("click", () => bind(val3, fn9, "Ganti media — Slot " + (b + 1))), divEl3.appendChild(divEl4), divEl3.appendChild(divEl5), divEl3.appendChild(buttonEl), divEl.appendChild(divEl2), divEl.appendChild(divEl3), ra.appendChild(divEl);
  });
}
var vo = document.getElementById("mediaPickerDlg"),
  da = document.getElementById("mediaPickerGrid"),
  Zc = document.getElementById("mediaPickerTitle");
function bind(a, b, c) {
  c && (Zc.textContent = c), da.innerHTML = '', ke.length || (da.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada foto/video. Impor dulu lewat \"Galeri media\".</div>");
  for (let val3 of ke) {
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "g-item pick-btn" + (val3 === a ? " g-current" : ''), buttonEl.appendChild(handle14(val3, "g-thumb", {
      preview: false
    }));
    let divEl = document.createElement("div");
    divEl.className = "g-meta", divEl.textContent = val3, divEl.title = val3, buttonEl.appendChild(divEl), buttonEl.addEventListener("click", () => {
      vo.close(), b(val3);
    }), da.appendChild(buttonEl);
  }
  vo.showModal();
}
function bind2() {
  let audioRows = document.getElementById("audioRows");
  if (!audioRows) return;
  audioRows.innerHTML = '';
  let arr2 = [];
  val && val.audio && val.audio.length ? val.audio.forEach((a, b) => {
    arr2.push({
      id: a.id || "audio-" + b,
      label: a.label || "Track Audio " + (b + 1),
      src: a.src,
      startTime: a.startTime,
      endTime: a.endTime,
      inTime: a.inTime || 0
    });
  }) : arr2.push({
    id: "main-audio",
    label: "Audio utama",
    src: kt,
    startTime: 0,
    endTime: val ? val.totalTime : 0
  }), arr2.forEach((a, b) => {
    let {
      url: res5,
      name: res6
    } = obj19(a);
    !fe.has(a.id) && res6 && fe.set(a.id, res6);
    let divEl = document.createElement("div");
    divEl.className = "track";
    let divEl2 = document.createElement("div");
    divEl2.className = "track-head";
    let spanEl = document.createElement("span");
    spanEl.className = "badge audio", spanEl.textContent = "Audio " + (b + 1);
    let strongEl = document.createElement("strong");
    strongEl.textContent = a.label, strongEl.title = a.label;
    let spanEl2 = document.createElement("span");
    spanEl2.className = "track-time", spanEl2.textContent = (a.startTime / 1000).toFixed(1) + "s - " + (a.endTime / 1000).toFixed(1) + 's', divEl2.appendChild(spanEl), divEl2.appendChild(strongEl), divEl2.appendChild(spanEl2);
    let selectEl = document.createElement("select");
    selectEl.setAttribute("aria-label", "File audio untuk track " + (b + 1));
    for (let val3 of Me) {
      let optionEl = document.createElement("option");
      optionEl.value = val3.name, optionEl.textContent = val3.name, selectEl.appendChild(optionEl);
    }
    selectEl.value = fe.get(a.id) || Me[0]?.["name"] || '', selectEl.addEventListener("change", () => {
      let val3 = selectEl.value;
      fe.set(a.id, val3), render8(), handle12({
        force: true
      }), handle9("[AUDIO] Layer Audio " + (b + 1) + " (\"" + a.label + "\") menggunakan: " + val3);
    });
    let labelEl = document.createElement("label");
    labelEl.className = "btn sm", labelEl.innerHTML = ut.upload + "<span>Unggah audio baru</span>";
    let inputEl = document.createElement("input");
    inputEl.type = "file", inputEl.accept = "audio/*,video/*", inputEl.hidden = true, inputEl.addEventListener("change", a2 => {
      let val3 = a2.target.files[0];
      a2.target.value = '', val3 && (fe.set(a.id, val3.name), handle22(val3), handle9("[AUDIO] Layer Audio " + (b + 1) + " (\"" + a.label + "\") diganti file: " + val3.name));
    }), labelEl.appendChild(inputEl), divEl.appendChild(divEl2), divEl.appendChild(selectEl), divEl.appendChild(labelEl), audioRows.appendChild(divEl);
  }), Tn && bind15(arr2);
}
var dt = 112,
  ht = {
    image: {
      bg: "#1f6f9f",
      text: "#a6e3ff"
    },
    video: {
      bg: "#2d5fb0",
      text: "#b7d0ff"
    },
    audio: {
      bg: "#2a7a4b",
      text: "#a8f0c8"
    },
    text: {
      bg: "#7245a3",
      text: "#e2c6ff"
    },
    shape: {
      bg: "#3d4f9a",
      text: "#c1ceff"
    },
    camera: {
      bg: "#8c4414",
      text: "#ffd2b3"
    },
    embedScene: {
      bg: "#8a6a1f",
      text: "#ffe2a0"
    },
    default: {
      bg: "#3a3f55",
      text: "#c9cde0"
    }
  };
function sort(a, b, c) {
  let max5 = Math.max(1, c - b),
    set = new Set(),
    fn8 = a2 => {
      if (!(!a2 || !Array.isArray(a2.kfs))) {
        for (let val4 of a2.kfs) Number.isFinite(val4.t) && set.add(Math.round(b + val4.t * max5));
      }
    },
    val3 = a.transform || {};
  fn8(val3.location), fn8(val3.scale), fn8(val3.rotation), fn8(val3.opacity), fn8(a.size), fn8(a.startAngle), fn8(a.endAngle);
  for (let val4 of a.effects || []) for (let val5 of val4.params || []) fn8(val5.channel);
  return [...set].sort((a2, b2) => a2 - b2);
}
function update13(a) {
  let fn8 = a2 => Math.max(0, Math.min(255, Math.round((Number(a2) || 0) * 255))).toString(16).padStart(2, '0');
  return '#' + fn8(a[0]) + fn8(a[1]) + fn8(a[2]) + (a[3] === void 0 ? 'ff' : fn8(a[3]));
}
function build12(a) {
  let val3 = a.fillVideo || a.fillImage || a.src || '';
  if (val3 && val2 && val2.images && val2.images.get) {
    let get23 = val2.images.get(val3);
    if (get23) return get23;
  }
  return val3 ? '' : a.tag === "camera" ? "camera" : a.tag === "text" ? "text" : get13(a) ? "group" : a.fillColor && a.fillColor.length >= 3 ? update13(a.fillColor) : '';
}
var gi = [],
  nl = 26,
  il = 24;
function handle15(a, b) {
  let val3 = a.getContext && a.getContext('2d');
  if (!val3) return;
  let val4 = a.width,
    val5 = a.height;
  if (val3.clearRect(0, 0, val4, val5), typeof b == "string" && b !== "text" && b !== "group" && b !== "camera" && b.charAt(0) === '#') {
    val3.fillStyle = b, val3.fillRect(0, 0, val4, val5), val3.strokeStyle = "rgba(255,255,255,.2)", val3.strokeRect(2.5, 2.5, val4 - 5, val5 - 5);
    return;
  }
  if (b === "camera") {
    val3.fillStyle = "#2d1607", val3.fillRect(0, 0, val4, val5);
    val3.fillStyle = "#ff9a3c", val3.beginPath();
    val3.roundRect ? val3.roundRect(4, 7, 11, 10, 2) : val3.rect(4, 7, 11, 10);
    val3.fill();
    val3.beginPath(), val3.moveTo(16, 9.5), val3.lineTo(21, 7), val3.lineTo(21, 17), val3.lineTo(16, 14.5), val3.closePath(), val3.fill();
    return;
  }
  if (b === "text" || b === "group") {
    val3.fillStyle = "#1a1f2c", val3.fillRect(0, 0, val4, val5), val3.fillStyle = "#c8d0e8", val3.font = "bold 12px ui-sans-serif, system-ui", val3.textBaseline = "middle", val3.fillText(b === "text" ? 'T' : 'es', b === "text" ? 9 : 6, val5 / 2 + 1);
    return;
  }
  if (!b || typeof b != "object") {
    val3.fillStyle = "#12151d", val3.fillRect(0, 0, val4, val5);
    return;
  }
  let val6 = b.videoWidth || b.naturalWidth || b.width || 0,
    val7 = b.videoHeight || b.naturalHeight || b.height || 0;
  if (!val6 || !val7) {
    val3.fillStyle = "#12151d", val3.fillRect(0, 0, val4, val5);
    return;
  }
  let max5 = Math.max(val4 / val6, val5 / val7),
    val8 = val6 * max5,
    val9 = val7 * max5;
  try {
    val3.drawImage(b, (val4 - val8) / 2, (val5 - val9) / 2, val8, val9);
  } catch {
    val3.fillStyle = "#12151d", val3.fillRect(0, 0, val4, val5);
  }
}
function process13(a) {
  let toLowerCase = (a.fillType || '').toLowerCase(),
    toLowerCase2 = (a.tag || '').toLowerCase();
  return toLowerCase2 === "camera" ? ht.camera : toLowerCase2 === "audio" || toLowerCase === "audio" ? ht.audio : toLowerCase === "image" || toLowerCase === "photo" ? ht.image : toLowerCase === "video" ? ht.video : toLowerCase2 === "text" ? ht.text : toLowerCase2 === "embedscene" ? ht.embedScene : toLowerCase2 === "shape" ? ht.shape : ht.default;
}
var je = 3,
  Bn = false,
  yt = null,
  ri = false,
  te = a => String(a).replace(/[&<>"']/g, a2 => ({
    '&': "&amp;",
    '<': "&lt;",
    '>': "&gt;",
    '\x22': "&quot;",
    '\x27': "&#39;"
  })[a2]),
  Nn = (a, b) => String(a.id || b);
function compute11() {
  return je / 100;
}
function getEl() {
  return document.getElementById("timeline-body");
}
function apply12(a) {
  return !!(val2 && val2.hiddenLayers && val2.hiddenLayers.has(a.id));
}
function get11(a, b) {
  je = Math.min(20, Math.max(0.2, a)), b && (Bn = true);
  let tlZoom = document.getElementById("tl-zoom");
  tlZoom.value = String(je), update8(tlZoom), document.getElementById("tl-zoom-label").textContent = je.toFixed(1) + 'x', val && bind4();
}
function update14() {
  let res5 = getEl();
  if (!val || !res5 || res5.clientWidth < 160) return false;
  let val3 = res5.clientWidth - dt - 6;
  return Bn = false, get11(val3 / Math.max(1, val.totalTime / 100), false), true;
}
function build13(a) {
  !val || !val2 || !Bn && update14() || (bind4(), a && _n());
}
function _n() {
  let res5 = getEl();
  if (!res5 || res5.clientWidth < 40) return;
  let val3 = dt + Math.round(H * compute11());
  (val3 < res5.scrollLeft + dt || val3 > res5.scrollLeft + res5.clientWidth - 16) && (res5.scrollLeft = Math.max(0, val3 - dt - 32));
}
function handle16() {
  let items3 = obj21().layers.map((a, b) => ({
    layer: a,
    key: Nn(a, b)
  })).filter(a => get13(a.layer)).map(a => a.key);
  if (!items3.length) return false;
  let some2 = items3.some(a => !Ie.has(a));
  return items3.forEach(a => {
    some2 ? Ie.add(a) : Ie.delete(a);
  }), bind4(), some2;
}
function process14(a) {
  let tlGroups = document.getElementById("tl-groups");
  if (!tlGroups) return;
  let items3 = (a || []).filter(get13);
  if (tlGroups.hidden = items3.length === 0, !items3.length) return;
  let every = items3.every((a2, b) => Ie.has(Nn(a2, (a || []).indexOf(a2))));
  tlGroups.textContent = every ? "Tutup Semua Grup" : "Buka Semua Grup", tlGroups.title = every ? "Kembali " + items3.length + " grup ke tampilan ringkas" : "Tampilkan isi " + items3.length + " grup sekaligus", tlGroups.classList.toggle('on', every);
}
function compute12() {
  let layerInfo = document.getElementById("layer-info");
  layerInfo && (layerInfo.innerHTML = "<div class=\"empty\">Ketuk blok layer untuk melihat detail dan preview medianya.</div>");
}
function render11(a) {
  if (val2) {
    val2.hiddenLayers || (val2.hiddenLayers = new Set()), val2.hiddenLayers.has(a.id) ? val2.hiddenLayers.delete(a.id) : val2.hiddenLayers.add(a.id);
    try {
      handle12();
    } catch {}
    bind4(), V = true;
  }
}
function apply13(a, b) {
  yt = a ? Nn(a, b) : null, val2 && (val2.debugSelectedLayerId = a ? a.id : null), document.querySelectorAll(".tl-block").forEach(a2 => a2.classList.toggle("tl-selected", yt && a2.dataset.key === yt)), document.querySelectorAll(".tl-label").forEach(a2 => a2.classList.toggle("sel", yt && a2.dataset.key === yt)), document.querySelectorAll(".st-row").forEach(a2 => a2.classList.toggle("st-sel", yt && a2.dataset.key === yt));
  if (a) bind6(a, b, a.ce || 0); else compute12();
  V = true;
  try { if (typeof window.omOnLayerSelected === "function") window.omOnLayerSelected(a); } catch (e) {}
}
var be = [],
  kn = [];
function get12() {
  be = [...new Set(be.map(a => Math.round(Number(a) || 0)).filter(a => a >= 0))].sort((a, b) => a - b);
}
function update15() {
  be = (val && Array.isArray(val.bookmarks) ? val.bookmarks : []).slice(), get12();
}
function build14(a) {
  let val3 = a / 1000,
    floor = Math.floor(val3 / 60);
  return floor ? floor + ':' + String(Math.floor(val3 % 60)).padStart(2, '0') + '.' + String(Math.round(val3 % 1 * 100)).padStart(2, '0') : val3.toFixed(2) + 's';
}
function handle17() {
  if (!val) return false;
  let round = Math.round(H),
    findIndex = be.findIndex(a => Math.abs(a - round) < 60);
  if (findIndex >= 0) be.splice(findIndex, 1);
  else be.push(round);
  get12();
  if (val) val.bookmarks = be.slice();
  bind3();
  handle9(findIndex >= 0 ? "[BOOKMARK] Penanda " + build14(round) + " dihapus (" + be.length + " tersisa)." : "[BOOKMARK] Penanda " + build14(round) + " dibuat (" + be.length + " total).");
  return true;
}
function jumpPrevKeyframeOrBookmark(layer) {
  if (!val) return false;
  const points = new Set([0]);
  for (const b of be) points.add(b);
  const l = layer || (typeof omLayerCur === "function" ? omLayerCur() : null);
  if (l) {
    points.add(l.startTime || 0);
    if (l.endTime != null) points.add(l.endTime);
    const kfs = sort(l, l.startTime || 0, l.endTime != null ? l.endTime : val.totalTime);
    for (const k of kfs) points.add(k);
  } else if (val.layers) {
    for (const lyr of val.layers) {
      points.add(lyr.startTime || 0);
      if (lyr.endTime != null) points.add(lyr.endTime);
    }
  }
  const sorted = [...points].filter(p => p < H - 20).sort((a, b) => b - a);
  const target = sorted.length ? sorted[0] : 0;
  process22(target);
  _n();
  return true;
}
function jumpNextKeyframeOrBookmark(layer) {
  if (!val) return false;
  const points = new Set([val.totalTime || 0]);
  for (const b of be) points.add(b);
  const l = layer || (typeof omLayerCur === "function" ? omLayerCur() : null);
  if (l) {
    points.add(l.startTime || 0);
    if (l.endTime != null) points.add(l.endTime);
    const kfs = sort(l, l.startTime || 0, l.endTime != null ? l.endTime : val.totalTime);
    for (const k of kfs) points.add(k);
  } else if (val.layers) {
    for (const lyr of val.layers) {
      points.add(lyr.startTime || 0);
      if (lyr.endTime != null) points.add(lyr.endTime);
    }
  }
  const sorted = [...points].filter(p => p > H + 20).sort((a, b) => a - b);
  const target = sorted.length ? sorted[0] : (val.totalTime || 0);
  process22(target);
  _n();
  return true;
}
function process15(a) {
  return a > 0 ? jumpNextKeyframeOrBookmark() : jumpPrevKeyframeOrBookmark();
}
function bind3() {
  let timelineRuler = document.getElementById("timeline-ruler");
  let timelineTracks = document.getElementById("timeline-tracks");
  if (!timelineRuler) return;
  timelineRuler.querySelectorAll(".tl-bm-flag").forEach(a => a.remove());
  if (timelineTracks) timelineTracks.querySelectorAll(".tl-bm-line").forEach(a => a.remove());
  if (!val) {
    kn = [];
    return;
  }
  let res5 = compute11();
  kn = [];
  for (let val3 of be) {
    let pxLeft = dt + Math.round(val3 * res5);
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "tl-bm-flag", buttonEl.style.left = pxLeft + 'px', buttonEl.dataset.time = build14(val3), buttonEl.dataset.ms = String(val3), buttonEl.title = "Ke " + build14(val3) + " - klik kanan untuk membuang penanda", buttonEl.setAttribute("aria-label", buttonEl.title), buttonEl.addEventListener("click", a => {
      a.stopPropagation(), process22(val3), _n();
    }), buttonEl.addEventListener("contextmenu", a => {
      a.preventDefault(), a.stopPropagation();
      let indexOf = be.indexOf(val3);
      indexOf >= 0 && be.splice(indexOf, 1);
      if (val) val.bookmarks = be.slice();
      bind3();
      handle9("[BOOKMARK] Penanda " + build14(val3) + " dihapus.");
    }), timelineRuler.appendChild(buttonEl), kn.push(buttonEl);

    if (timelineTracks) {
      let lineEl = document.createElement("div");
      lineEl.className = "tl-bm-line";
      lineEl.style.left = pxLeft + 'px';
      lineEl.dataset.ms = String(val3);
      timelineTracks.appendChild(lineEl);
    }
  }
  render12();
  if (typeof window.omOnBookmarksChanged === "function") window.omOnBookmarksChanged(be, H);
}
function render12() {
  let hasNear = false;
  for (let n = 0; n < kn.length; n++) {
    let val3 = be[n];
    let isAct = val3 !== void 0 && Math.abs(val3 - H) < 60;
    kn[n].classList.toggle("active", isAct);
    if (isAct) hasNear = true;
  }
  let timelineTracks = document.getElementById("timeline-tracks");
  if (timelineTracks) {
    timelineTracks.querySelectorAll(".tl-bm-line").forEach(line => {
      let ms = Number(line.dataset.ms);
      line.classList.toggle("active", Math.abs(ms - H) < 60);
    });
  }
  if (typeof window.omOnPlayheadBookmarkState === "function") window.omOnPlayheadBookmarkState(hasNear, H);
}
var wo = 0;
function apply14(a) {
  if (!gi.length) return;
  let now = performance.now();
  if (!(!a && now - wo < 250)) {
    wo = now;
    for (let val3 of gi) val3.canvas.isConnected && handle15(val3.canvas, val3.source);
  }
}
function renderWaveformSvgBars(layer, w, h) {
  let bars = [];
  const barSpacing = 4;
  const barWidth = 2.5;
  const count = Math.max(1, Math.floor(w / barSpacing));
  const midY = h / 2;
  let str = (layer.id || "") + (layer.label || "") + (layer.src || "");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  for (let i = 0; i < count; i++) {
    let x = i * barSpacing + 1;
    let norm = (i / Math.max(1, count));
    let amplitude = 0.4;
    if (layer.peaks && layer.peaks.length > 0) {
      let pIdx = Math.floor(norm * layer.peaks.length);
      amplitude = Math.max(0.12, Math.min(1, layer.peaks[pIdx] || 0.12));
    } else {
      let s1 = Math.sin(norm * 18.0 + hash * 0.1);
      let s2 = Math.cos(norm * 42.0 + hash * 0.05);
      let s3 = Math.sin(norm * 90.0 + (i % 7));
      amplitude = Math.abs(s1 * 0.45 + s2 * 0.35 + s3 * 0.2);
      let env = Math.sin(Math.min(1, Math.max(0, norm)) * Math.PI);
      amplitude = Math.min(1, Math.max(0.12, amplitude * (0.4 + 0.6 * env)));
    }
    let barH = Math.max(3, Math.round(amplitude * (h - 6)));
    let y = Math.round(midY - barH / 2);
    bars.push(`<rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="1.2" fill="#00ffa8" opacity="0.85" />`);
  }
  return bars.join("");
}
function decodeAudioPeaks(layer, url) {
  if (!url || layer.peaks) return;
  try {
    if (!window.__AM_AUDIO_CTX) {
      const ACtx = window.AudioContext || window.webkitAudioContext;
      if (ACtx) window.__AM_AUDIO_CTX = new ACtx();
    }
    const actx = window.__AM_AUDIO_CTX;
    if (!actx) return;
    fetch(url)
      .then(res => res.arrayBuffer())
      .then(buf => actx.decodeAudioData(buf))
      .then(audioBuf => {
        const rawData = audioBuf.getChannelData(0);
        const samples = 120;
        const blockSize = Math.floor(rawData.length / samples);
        const peaks = [];
        for (let i = 0; i < samples; i++) {
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(rawData[i * blockSize + j]);
          }
          peaks.push(Math.min(1, (sum / blockSize) * 2.8));
        }
        layer.peaks = peaks;
        if (bind4) bind4();
      })
      .catch(() => {});
  } catch (e) {}
}
function bind4() {
  let timelineTracks = document.getElementById("timeline-tracks"),
    timelineInner = document.getElementById("timeline-inner"),
    layersCount = document.getElementById("layers-count");
  if (!timelineTracks || !timelineInner) return;
  update16(), timelineTracks.innerHTML = '';
  let res5 = obj21(),
    val3 = res5.layers;
  if (!val3.length) {
    timelineTracks.innerHTML = "<div class=\"empty\">Scene ini tidak punya layer.</div>", layersCount && (layersCount.textContent = ''), compute12();
    return;
  }
  gi = [];
  let val4 = val.totalTime || 1;
  layersCount && (layersCount.textContent = val3.length + " layer" + (Te.length ? " (scene " + Te.length + ')' : '')), val2 && !val2.hiddenLayers && (val2.hiddenLayers = new Set());
  let res6 = compute11(),
    max5 = Math.max(160, Math.round(val4 * res6));
  timelineInner.style.width = dt + max5 + 'px';
  let reverse = [...val3].reverse(),
    val5 = null;
  function bind5(a, b, c, d) {
    let res7 = Nn(a, b),
      res8 = apply12(a),
      val6 = res7 === yt;
    val6 && (val5 = {
      layer: a,
      xmlIndex: b
    }), a.ce = d;
    let divEl = document.createElement("div");
    divEl.className = "tl-track" + (c > 0 ? " tl-sub-track" : '');
    divEl.__layer = a;
    let divEl2 = document.createElement("div");
    divEl2.className = "tl-label" + (res8 ? " tl-hidden" : '') + (val6 ? " sel" : '') + (c > 0 ? " tl-sub-label" : ''), divEl2.dataset.key = res7, divEl2.title = a.label || a.id || "Layer " + (b + 1), c > 0 && (divEl2.style.paddingLeft = c * 14 + 'px');
    let buttonEl = document.createElement("button");
    if (buttonEl.type = "button", buttonEl.className = "tl-eye" + (res8 ? " off" : ''), buttonEl.setAttribute("aria-label", res8 ? "Tampilkan layer" : "Sembunyikan layer"), buttonEl.innerHTML = res8 ? ut.eyeOff : ut.eye, buttonEl.addEventListener("click", a2 => {
      a2.stopPropagation(), render11(a);
    }), divEl2.appendChild(buttonEl), get13(a)) {
      let has = Ie.has(res7),
        buttonEl2 = document.createElement("button");
      buttonEl2.type = "button", buttonEl2.className = "tl-chev" + (has ? '' : " closed"), buttonEl2.textContent = has ? '▾' : '▸', buttonEl2.title = has ? "Tutup isi grup" : "Lihat isi grup", buttonEl2.setAttribute("aria-label", buttonEl2.title), buttonEl2.addEventListener("click", a2 => {
        a2.stopPropagation(), apply15(res7);
      }), divEl2.appendChild(buttonEl2);
    }
    let spanEl = document.createElement("span");
    spanEl.className = "tl-thumb", spanEl.title = "Lihat isi layer di posisi ini";
    if (a.tag === "audio") {
      spanEl.innerHTML = `<img src="./icons/ac_ic_audio.svg" style="width:18px;height:18px;filter:brightness(0) invert(1) drop-shadow(0 0 2px #00ffa8);" alt="Audio">`;
      spanEl.addEventListener("click", a2 => {
        a2.stopPropagation(), apply13(a, b), process22(val7);
      });
    } else {
      let canvasEl = document.createElement("canvas");
      canvasEl.width = nl, canvasEl.height = il, spanEl.appendChild(canvasEl);
      let res9 = build12(a);
      handle15(canvasEl, res9), res9 && typeof res9 == "object" && (canvasEl.dataset.thumb = "live", gi.push({
        canvas: canvasEl,
        source: res9
      })), spanEl.addEventListener("click", a2 => {
        a2.stopPropagation(), apply13(a, b), process22(val7);
      });
    }
    divEl2.appendChild(spanEl);
    let spanEl2 = document.createElement("span");
    spanEl2.textContent = a.label || a.id || 'L' + (b + 1), divEl2.appendChild(spanEl2);
    let divEl3 = document.createElement("div");
    divEl3.className = "tl-canvas-area", divEl3.style.width = max5 + 'px';
    let val7 = d + (a.startTime || 0),
      val8 = d + (a.endTime || val4),
      max6 = Math.max(0, val8 - val7),
      round = Math.round(val7 * res6),
      max7 = Math.max(4, Math.round(max6 * res6)),
      res10 = process13(a),
      divEl4 = document.createElement("div");
    divEl4.className = "tl-block" + (res8 ? " tl-hidden-block" : '') + (val6 ? " tl-selected" : '') + (c > 0 ? " tl-sub-block" : '') + (a.tag === "audio" ? " tl-audio-block" : ''), divEl4.dataset.key = res7;
    let val9 = c > 0 ? res10.bg + 'bb' : res10.bg;
    divEl4.style.cssText = "left:" + round + "px;width:" + max7 + "px;background:" + val9 + ";color:" + res10.text + ';';
    let setDrop = a2 => {
        if (!a2 || !a2.dataTransfer || ![...a2.dataTransfer.types].includes("Files")) return;
        a2.preventDefault(), a2.dataTransfer.dropEffect = "copy", divEl.classList.add("tl-drop");
      },
      clearDrop = () => divEl.classList.remove("tl-drop"),
      dropReplace = a2 => {
        clearDrop(), vn = 0, document.body.classList.remove("dragging");
        if (!a2 || !a2.dataTransfer) return;
        let files2 = [...(a2.dataTransfer.files || [])];
        if (!files2.length || a.fillType !== "media") return;
        let uri2 = a.fillVideo || a.fillImage,
          slot2 = (val.media || []).find(a3 => a3.uri === uri2);
        if (!slot2) return;
        a2.preventDefault(), a2.stopPropagation(), replaceMediaForLayer(a, files2[0]);
      };
    for (let el of [divEl, divEl2, divEl4, spanEl]) el.addEventListener("dragover", setDrop), el.addEventListener("dragleave", clearDrop), el.addEventListener("drop", dropReplace);
    let val10 = a.label || a.id || '';
    if (a.tag === "audio") {
      let durSec = Math.max(0, ((a.endTime || 0) - (a.startTime || 0)) / 1000);
      let mins = Math.floor(durSec / 60);
      let secs = Math.floor(durSec % 60);
      let timeStr = (mins < 10 ? "0" : "") + mins + ":" + (secs < 10 ? "0" : "") + secs;
      divEl4.innerHTML = `
        <div class="tl-audio-header">
          <span class="tl-audio-title">${te(val10)}</span>
          <span class="tl-audio-dur">[${timeStr}]</span>
        </div>
        <svg class="tl-audio-waveform-svg" viewBox="0 0 ${Math.max(50, max7)} 28" preserveAspectRatio="none">
          ${renderWaveformSvgBars(a, Math.max(50, max7), 28)}
        </svg>
      `;
      divEl4.title = `${val10} [${timeStr}]`;
      let { url: aUrl } = obj19(a);
      if (aUrl && !a.peaks) decodeAudioPeaks(a, aUrl);
    } else {
      max7 > 28 ? divEl4.textContent = val10 : divEl4.title = val10;
    }
    let res11 = sort(a, val7, val8),
      val11 = res11.length > 60 ? res11.filter((a2, b2) => b2 % Math.ceil(res11.length / 60) === 0) : res11;
    for (let val12 of val11) {
      let val13 = Math.round((val12 - d) * res6) - round;
      if (val13 < 0 || val13 > max7) continue;
      let iEl = document.createElement('i');
      iEl.className = "tl-kf" + (val12 <= val7 || val12 >= val8 ? " tl-kf-edge" : ''), iEl.style.left = val13 + 'px', divEl4.appendChild(iEl);
    }
    let dragBase0 = d,
      dragStart0 = a.startTime || 0,
      dragEnd0 = a.endTime != null ? a.endTime : (val.totalTime || 0),
      mkEdge = (cls, side) => {
        let edgeEl = document.createElement("i");
        edgeEl.className = "tl-edge " + cls;
        edgeEl.title = side === "r" ? "Geser akhir layer" : "Geser awal layer";
        edgeEl.addEventListener("click", ev2 => ev2.stopPropagation());
        edgeEl.addEventListener("pointerdown", ev2 => {
          if (ev2.button != null && ev2.button !== 0) return;
          ev2.preventDefault(), ev2.stopPropagation();
          try { edgeEl.setPointerCapture(ev2.pointerId); } catch {}
          let snapBefore = sceneSnapshot();
          let x0 = ev2.clientX, scale0 = compute11(), s0 = a.startTime || dragStart0,
            e0 = a.endTime != null ? a.endTime : dragEnd0, moved = false;
          let applyLive = () => {
            divEl4.style.left = Math.round((dragBase0 + (a.startTime || 0)) * scale0) + 'px';
            divEl4.style.width = Math.max(4, Math.round(((a.endTime || 0) - (a.startTime || 0)) * scale0)) + 'px';
          };
          let onMove = m => {
            let dx = (m.clientX - x0) / scale0;
            moved = Math.abs(m.clientX - x0) > 2;
            if (side === "r") a.endTime = Math.max(s0 + 100, e0 + dx);
            else a.startTime = Math.max(0, Math.min(e0 - 100, s0 + dx));
            moved && applyLive();
          };
          let onUp = () => {
            window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp), window.removeEventListener("pointercancel", onUp);
            if (!moved) {
              a.startTime = s0, a.endTime = e0;
              return;
            }
            pushUndo(snapBefore);
            V = true;
            omExtendTotal(Math.max(a.startTime || 0, a.endTime || 0));
            handle9("[EDIT] Layer \"" + (a.label || a.id) + "\" durasi " + Math.round(s0) + "→" + Math.round(e0) + " ms  (" + Math.round(a.startTime) + "–" + Math.round(a.endTime) + " ms)");
            bind4(), val2 && val2.renderAt(H);
          };
          window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp), window.addEventListener("pointercancel", onUp);
        }, { passive: false });
        return edgeEl;
      };
    divEl4.appendChild(mkEdge("tl-edge-l", "l")), divEl4.appendChild(mkEdge("tl-edge-r", "r"));
    divEl4.addEventListener("pointerdown", ev2 => {
      if (ev2.button != null && ev2.button !== 0) return;
      if (ev2.target && ev2.target.classList && ev2.target.classList.contains("tl-edge")) return;
      let snapT = sceneSnapshot(), x0 = ev2.clientX, scaleT = compute11(),
        s0 = a.startTime || 0, e0 = a.endTime != null ? a.endTime : (val.totalTime || 0), moved = false;
      const onMove = m => {
        let dx = m.clientX - x0;
        if (!moved && Math.abs(dx) < 5) return;
        moved = Math.abs(dx) >= 5;
        if (!moved) return;
        let dur = e0 - s0,
          ns = Math.max(0, s0 + dx / scaleT);
        a.startTime = ns, a.endTime = ns + dur;
        divEl4.style.left = Math.round((dragBase0 + ns) * scaleT) + "px";
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp);
        if (!moved) return;
        pushUndo(snapT), V = true;
        omExtendTotal(Math.max(a.startTime || 0, a.endTime || 0));
        handle9("[EDIT] Layer \"" + (a.label || a.id) + "\" dipindah ke " + Math.round(a.startTime) + " ms");
        bind4(), val2 && val2.renderAt(H);
      };
      window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp);
    }, { passive: false });
    divEl2.addEventListener("pointerdown", ev2 => {
      if (ev2.button != null && ev2.button !== 0) return;
      if (ev2.target && ev2.target.closest && ev2.target.closest("button, .tl-thumb, .tl-edge")) return;
      let snapT = sceneSnapshot(), y0 = ev2.clientY, active = false;
      const onMove = m => {
        let dy = m.clientY - y0;
        if (!active && Math.abs(dy) < 7) return;
        if (!active) {
          active = true, divEl.classList.add("tl-reorder"), divEl.style.zIndex = "6";
        }
        divEl.style.transform = "translateY(" + dy + "px)";
      };
      const onUp = m => {
        window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp);
        divEl.classList.remove("tl-reorder"), divEl.style.transform = "", divEl.style.zIndex = "";
        if (!active) return;
        let arr = findParentArray(a);
        if (!arr || arr.length < 2) return;
        let rows = [...document.querySelectorAll(".tl-track")].filter(r => r.__layer && findParentArray(r.__layer) === arr && r !== divEl);
        if (!rows.length) return;
        let pos = 0;
        for (; pos < rows.length; pos++) {
          let rc = rows[pos].getBoundingClientRect();
          if (m.clientY < rc.top + rc.height / 2) break;
        }
        let domOrder = rows.map(r => r.__layer);
        domOrder.splice(pos, 0, a);
        let newArr = domOrder.slice().reverse().filter(l => arr.indexOf(l) >= 0);
        arr.forEach(l => {
          newArr.indexOf(l) < 0 && newArr.push(l);
        });
        if (newArr.length !== arr.length) return;
        let oldIdx = arr.indexOf(a), newIdx = newArr.indexOf(a);
        if (oldIdx === newIdx) return;
        pushUndo(snapT), arr.splice(0, arr.length, ...newArr), V = true;
        handle9("[EDIT] Layer \"" + (a.label || a.id) + "\" urutan " + (oldIdx + 1) + " → " + (newIdx + 1));
        bind4(), val2 && val2.renderAt(H);
      };
      window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp);
    }, { passive: false });
    divEl4.addEventListener("dblclick", ev3 => {
      if (ev3.target && ev3.target.classList && ev3.target.classList.contains("tl-edge")) return;
      if (get13(a)) {
        ev3.preventDefault(), compute13(a);
      }
    });
    divEl2.addEventListener("dblclick", ev3 => {
      if (ev3.target && ev3.target.closest && ev3.target.closest("button, .tl-thumb")) return;
      if (get13(a)) {
        ev3.preventDefault(), compute13(a);
      }
    });
    res11.length && (divEl4.title = val10 + " - " + res11.length + " keyframe"), divEl4.addEventListener("click", () => apply13(a, b)), divEl2.addEventListener("click", () => {
      apply13(a, b), process22(val7);
    }), divEl3.appendChild(divEl4), divEl.appendChild(divEl2), divEl.appendChild(divEl3), timelineTracks.appendChild(divEl), get13(a) && Ie.has(res7) && [...a.scene.layers].reverse().forEach((a2, b2) => {
      let val12 = a.scene.layers.length - 1 - b2;
      bind5(a2, val12, c + 1, val7);
    });
  }
  reverse.forEach((a, b) => {
    let val6 = val3.length - 1 - b;
    bind5(a, val6, 0, res5.offsetMs);
  }), handle19(), bind3(), apply14(), val5 ? bind6(val5.layer, val5.xmlIndex) : compute12();
}
var Te = [],
  Ie = new Set();
function obj21() {
  if (!val) return {
    scene: null,
    layers: [],
    offsetMs: 0
  };
  let n = 0,
    val3 = val;
  for (let val4 of Te) if (n += val4.layer.startTime || 0, val3 = val4.layer.scene, !val3) break;
  return {
    scene: val3,
    layers: val3 && val3.layers || [],
    offsetMs: n
  };
}
function handle18() {
  bind4();
}
function join() {
  let arr2 = [val && val.title || "Proyek"];
  for (let val3 of Te) arr2.push(val3.layer.label || val3.layer.id || "Scene");
  return arr2.join(" › ");
}
function compute13(a) {
  !a || !a.scene || (a.scene.Sn = a.label || a.id || "Scene", Te.push({
    layer: a
  }), handle18());
}
function render13() {
  Te.length && (Te.pop(), handle18());
}
function apply15(a) {
  Ie.has(a) ? Ie.delete(a) : Ie.add(a), bind4();
}
function get13(a) {
  let val3 = a && a.scene;
  const tag = (a && a.tag || '').toLowerCase();
  return (tag === "embedscene" || tag === "group") && !!val3 && Array.isArray(val3.layers);
}
function update16() {
  let sceneTreeList = document.getElementById("scene-tree-list"),
    sceneTreeBreadcrumb = document.getElementById("scene-tree-breadcrumb"),
    sceneTreeUp = document.getElementById("scene-tree-up");
  if (!sceneTreeList || !sceneTreeBreadcrumb || !sceneTreeUp) return;
  sceneTreeBreadcrumb.textContent = join(), sceneTreeBreadcrumb.title = sceneTreeBreadcrumb.textContent, sceneTreeUp.style.display = Te.length ? '' : "none", sceneTreeUp.onclick = render13;
  let sceneTreePanel = document.getElementById("scene-tree-panel"),
    res5 = obj21(),
    val3 = Te.length > 0 || res5.layers.some(get13);
  if (sceneTreePanel && (sceneTreePanel.style.display = val3 ? '' : "none"), process14(res5.layers), sceneTreeList.innerHTML = '', !val) {
    sceneTreeList.innerHTML = "<div class=\"st-empty\">Belum ada scene.</div>";
    return;
  }
  if (!res5.layers.length) {
    sceneTreeList.innerHTML = "<div class=\"st-empty\">Scene ini tidak punya layer.</div>";
    return;
  }
  let val4 = res5.layers;
  [...val4].reverse().forEach((a, b) => bind5(sceneTreeList, a, res5.offsetMs, 0, val4.length - 1 - b));
}
function bind5(a, b, c, d, arg) {
  let res5 = Nn(b, arg),
    val3 = c + (b.startTime || 0);
  b.ce = c;
  let res6 = get13(b),
    res7 = apply12(b),
    has = Ie.has(res5),
    divEl = document.createElement("div");
  divEl.className = "st-row" + (d > 0 ? " st-sub-row" : '') + (res5 === yt ? " st-sel" : ''), divEl.dataset.key = res5;
  for (let n = 0; n < d; n++) {
    let divEl3 = document.createElement("div");
    divEl3.className = "st-indent-line", divEl.appendChild(divEl3);
  }
  let buttonEl = document.createElement("button");
  buttonEl.type = "button", buttonEl.className = "st-chevron" + (res6 ? has ? " open" : '' : " leaf"), buttonEl.textContent = '▶', res6 && (buttonEl.title = has ? "Tutup isi scene" : "Lihat isi scene", buttonEl.addEventListener("click", a2 => {
    a2.stopPropagation(), apply15(res5);
  })), divEl.appendChild(buttonEl);
  let divEl2 = document.createElement("div");
  divEl2.className = "st-icon", divEl2.style.background = process13(b).bg, divEl.appendChild(divEl2);
  let spanEl = document.createElement("span");
  spanEl.className = "st-name", spanEl.textContent = b.label || b.id || "Layer " + (arg + 1), spanEl.title = spanEl.textContent, divEl.appendChild(spanEl);
  let spanEl2 = document.createElement("span");
  if (spanEl2.className = "st-tag", spanEl2.textContent = res6 ? "Scene " + b.scene.layers.length : b.tag || b.fillType || '?', divEl.appendChild(spanEl2), res6) {
    let buttonEl3 = document.createElement("button");
    buttonEl3.type = "button", buttonEl3.className = "st-open-btn", buttonEl3.textContent = "Buka", buttonEl3.title = "Masuk ke scene ini", buttonEl3.addEventListener("click", a2 => {
      a2.stopPropagation(), compute13(b);
    }), divEl.appendChild(buttonEl3);
  }
  let buttonEl2 = document.createElement("button");
  if (buttonEl2.type = "button", buttonEl2.className = "st-eye" + (res7 ? '' : " on"), buttonEl2.title = res7 ? "Tampilkan layer" : "Sembunyikan layer", buttonEl2.innerHTML = res7 ? ut.eyeOff : ut.eye, buttonEl2.addEventListener("click", a2 => {
    a2.stopPropagation(), render11(b);
  }), divEl.appendChild(buttonEl2), divEl.addEventListener("click", () => {
    apply13(b, arg), process22(val3);
  }), a.appendChild(divEl), res6 && has) {
    let val4 = b.scene.layers;
    [...val4].reverse().forEach((a2, b2) => bind5(a, a2, val3, d + 1, val4.length - 1 - b2));
  }
}
function handle19() {
  let timelineRulerCanvas = document.getElementById("timeline-ruler-canvas");
  if (!timelineRulerCanvas || !val) return;
  let val3 = val.totalTime || 1,
    res5 = compute11(),
    max5 = Math.max(160, Math.round(val3 * res5)),
    min = Math.min(2, window.devicePixelRatio || 1);
  timelineRulerCanvas.width = Math.round(max5 * min), timelineRulerCanvas.height = Math.round(26 * min), timelineRulerCanvas.style.width = max5 + 'px';
  let ctx = timelineRulerCanvas.getContext('2d');
  ctx.setTransform(min, 0, 0, min, 0, 0), ctx.fillStyle = "#0f1117", ctx.fillRect(0, 0, max5, 26);
  let n = 30000;
  for (let val4 of [100, 200, 500, 1000, 2000, 5000, 10000, 30000]) if (val4 * res5 >= 48) {
    n = val4;
    break;
  }
  ctx.font = "10px ui-monospace, Menlo, monospace", ctx.textBaseline = "top";
  for (let n3 = 0; n3 <= val3; n3 += n) {
    let round = Math.round(n3 * res5);
    ctx.fillStyle = "#343b4d", ctx.fillRect(round, 16, 1, 10), ctx.fillStyle = "#8c93a7";
    let val4 = n3 >= 60000 ? Math.floor(n3 / 60000) + 'm' + String(Math.round(n3 % 60000 / 1000)).padStart(2, '0') + 's' : (n3 / 1000).toFixed(n < 1000 ? 1 : 0) + 's';
    ctx.fillText(val4, round + 3, 4);
  }
}
function process16() {
  if (!val) return;
  let tlPlayhead = document.getElementById("tl-playhead"),
    tlCap = document.getElementById("tl-cap"),
    res5 = getEl();
  if (!tlPlayhead || !tlCap || !res5) return;
  render12(), apply14();
  let val3 = dt + Math.round(H * compute11());
  tlPlayhead.style.left = val3 + 'px', tlCap.style.left = val3 + 'px', flag2 && !ri && _n();
}
function items(a) {
  return (a.effects || []).map(a2 => {
    let val3 = Vt.get(a2.id) || null;
    return {
      name: val3 && val3.name || a2.shortId || String(a2.id).split('.').pop(),
      state: a2.hidden ? "mati" : val2 && val2.failedEffects && val2.failedEffects.has(a2.id) ? "dilewati" : '',
      definition: val3,
      params: a2.params || []
    };
  });
}
function render14(a, b, c) {
  if (!a || !a.channel) return '';
  let val3 = b && b.params.find(a2 => a2.id === a.id),
    res5 = res(a.channel, c),
    val4 = a.dataType || val3 && val3.type || '',
    val5;
  return val4 === "color" ? val5 = '#' + res5.slice(0, 4).map(a2 => Math.round(Math.max(0, Math.min(255, a2 * 255))).toString(16).padStart(2, '0')).join('') : val4 === "bool" ? val5 = res5[0] >= 0.5 ? 'ya' : "tidak" : val5 = res5.filter(a2 => Number.isFinite(a2)).map(a2 => Math.abs(a2) >= 100 ? a2.toFixed(0) : a2.toFixed(2)).join(', '), (val3 && val3.label ? val3.label : a.id) + ' ' + val5;
}
var li = [],
  bn = null,
  Ya = 0;
function bind6(a, b, c = 0) {
  let layerInfo = document.getElementById("layer-info");
  if (!layerInfo || !val) return;
  li = [], bn = a, Ya = b;
  let res5 = obj21(),
    val3 = res5.scene && res5.scene.totalTime ? res5.scene.totalTime : val.totalTime || 1,
    val4 = a.startTime || 0,
    val5 = a.endTime || val3,
    res6 = process13(a),
    val6 = a.fillVideo || a.fillImage || '',
    val7 = val6 ? process11(Y.get(val6) || val6) : null,
    val8 = val6 && (Y.get(val6) || val7 && val7.name) || '',
    res7 = apply12(a),
    val9 = c > 0 || Te.length > 0,
    res8 = items(a),
    arr2 = [["Urutan", b + 1 + " dari " + res5.layers.length + (Te.length ? " (scene " + Te.length + ')' : '')], ["Jenis", a.tag || '-'], ["Isi", a.fillType || '-'], ["Mulai", (val4 / 1000).toFixed(2) + 's' + (val9 ? " (lokal)" : '')], ["Selesai", (val5 / 1000).toFixed(2) + 's' + (val9 ? " (lokal)" : '')], ["Durasi", ((val5 - val4) / 1000).toFixed(2) + 's'], ["Blend", a.blendMode && a.blendMode !== "normal" ? a.blendMode : "normal"]];
  if (a.shapeType && a.shapeType !== ".rect" && arr2.push(["Bentuk", a.shapeType]), a.tag === "text" && arr2.push(["Teks", (a.textContent || '').slice(0, 140) || '-']), (a.inTime || a.outTime) && arr2.push(["Potong sumber", (a.inTime || 0) / 1000 + "s - " + (a.outTime || 0) / 1000 + 's']), val6 && arr2.push([a.fillVideo ? "Video" : "Gambar", val8 || val6]), a.fillAudio && arr2.push(["Audio", a.fillAudio]), a.tag === "audio") {
    let slice = (a.src || '').replace(/^content:\/\/.*\//, '').replace(/^am:/, "am:").slice(0, 60);
    arr2.push(["Sumber audio", slice || '-']), (a.inTime || a.outTime) && arr2.push(["Potong audio", (a.inTime || 0) / 1000 + "s → " + (a.outTime || 0) / 1000 + 's']);
  }
  let val10 = null,
    flag3 = false;
  if (a.tag === "text") {
    let val13 = a.font || '';
    if (val13.includes("imported?name=")) {
      let match = val13.match(/name=([^&]+)/);
      match && (val10 = decodeURIComponent(match[1]).replace(/\.[^/.]+$/, ''), flag3 = val2 && val2.customFonts && (val2.customFonts.has(val10) || val2.customFonts.has(match[1])), arr2.push(["Font", '\x22' + val10 + '\x22 ' + (flag3 ? "(Font kustom aktif)" : "(Font kustom — perlu diimport)")]));
    } else val13 && arr2.push(["Font", val13]);
  }
  let val11 = get13(a) ? "<div class=\"li-group\"><div class=\"li-group-head\"><span>Isi grup</span><b>" + a.scene.layers.length + " layer</b></div></div>" : '',
    val12 = res8.length ? "<div class=\"li-fx\">" + res8.map((a2, b2) => "\n              <div class=\"li-fx-item\" data-fx-idx=\"" + b2 + "\">\n                <div class=\"li-fx-name\">\n                  <label class=\"check\" style=\"margin:0;font-size:inherit;display:inline-flex;align-items:center;gap:4px\">\n                    <input type=\"checkbox\" class=\"fx-toggle-cb\" data-fx-i=\"" + b2 + '\x22 ' + (a.effects[b2] && (a.effects[b2].disabled || a.effects[b2].hidden === true || a.effects[b2].hidden === "true") ? '' : "checked") + ">\n                    <span>" + te(a2.name) + "</span>\n                  </label>\n                  <span class=\"li-fx-state\" data-state=\"" + b2 + "\"></span>\n                </div>\n                " + (a2.params.length ? "<div class=\"li-fx-params\">" + a2.params.map((a3, b3) => "<span data-pi=\"" + b2 + ':' + b3 + "\"></span>").join(" · ") + "</div>" : '') + "\n              </div>").join('') + "</div>" : '';
  layerInfo.innerHTML = "\n        <div class=\"li-head\"><span class=\"li-dot\" style=\"background:" + res6.bg + "\"></span><strong>" + te(a.label || a.id || "Layer") + "</strong></div>\n        <div class=\"li-thumb\"></div>\n        <table class=\"li-table\">" + arr2.map(([a2, a3]) => "<tr><td>" + te(a2) + "</td><td>" + te(a3) + "</td></tr>").join('') + "</table>\n        " + val11 + "\n        " + val12 + "\n        <div class=\"li-actions\">\n            " + (compute21() ? "<button type=\"button\" class=\"btn sm primary\" data-act=\"addFx\">+ Tambah Efek</button>" : '') + "\n            <button type=\"button\" class=\"btn sm\" data-act=\"seek\">Ke awal layer</button>\n            <button type=\"button\" class=\"btn sm\" data-act=\"toggle\">" + (res7 ? "Tampilkan layer" : "Sembunyikan layer") + "</button>\n            " + (val6 ? "<button type=\"button\" class=\"btn sm\" data-act=\"replaceMedia\">Ganti media</button>" : '') + "\n            " + (compute21() ? "<button type=\"button\" class=\"btn sm\" data-act=\"viewXml\">Lihat XML</button>" : '') + "\n            " + (val10 ? "<button type=\"button\" class=\"btn sm primary\" data-act=\"uploadFont\" data-font=\"" + te(val10) + '\x22>' + (flag3 ? "Ganti Font" : "Import Font (.ttf/.otf)") + "</button>" : '') + "\n            " + (get13(a) ? "<button type=\"button\" class=\"btn sm\" data-act=\"open\">Buka grup</button>" : '') + "\n        </div>";
  let querySelector = layerInfo.querySelector("[data-act=\"addFx\"]");
  querySelector && querySelector.addEventListener("click", () => get14(a, b, c));
  let querySelector2 = layerInfo.querySelector(".li-thumb");
  val8 ? querySelector2.appendChild(handle14(val8, "thumb lg")) : querySelector2.remove(), layerInfo.querySelector("[data-act=\"seek\"]").addEventListener("click", () => process22(c + val4)), layerInfo.querySelector("[data-act=\"toggle\"]").addEventListener("click", () => render11(a));
  let querySelector3 = layerInfo.querySelector("[data-act=\"open\"]");
  querySelector3 && querySelector3.addEventListener("click", () => compute13(a));
  let querySelector4 = layerInfo.querySelector("[data-act=\"replaceMedia\"]");
  querySelector4 && querySelector4.addEventListener("click", () => {
    let val13 = Y.get(val6) || val6;
    bind(val13, a2 => {
      let newUri2 = "am:user:" + Date.now() + ":" + Math.floor(Math.random() * 1e5);
      Y.set(newUri2, a2);
      if (!val.media) val.media = [];
      val.media.push({ uri: newUri2, filename: a2, title: a2, type: "image/png" });
      if (a.fillVideo) { a.fillVideo = newUri2; a.fillImage = ''; }
      else { a.fillImage = newUri2; a.fillVideo = ''; }
      val2 && val2.setImages(get10()), V = true, handle9("[MEDIA] Layer \"" + (a.label || a.id) + "\" memakai media \"" + a2 + '\" (khusus kelompok/layer ini).'), bind6(a, b, c);
    }, "Ganti media — " + (a.label || a.id || "layer"));
  });
  let querySelector5 = layerInfo.querySelector("[data-act=\"viewXml\"]");
  querySelector5 && querySelector5.addEventListener("click", () => {
    let layerXmlDlg = document.getElementById("layerXmlDlg"),
      layerXmlBody = document.getElementById("layerXmlBody"),
      layerXmlTitle = document.getElementById("layerXmlTitle");
    layerXmlTitle && (layerXmlTitle.textContent = "XML — " + (a.label || a.id || a.tag)), layerXmlBody && (layerXmlBody.textContent = a.sourceXml || "(sumber XML tidak tersedia)"), layerXmlDlg && layerXmlDlg.showModal && layerXmlDlg.showModal();
  }), layerInfo.querySelectorAll(".fx-toggle-cb").forEach(a2 => {
    a2.addEventListener("change", a3 => {
      let number = Number(a3.target.dataset.fxI);
      if (a.effects && a.effects[number]) {
        let val13 = !a3.target.checked;
        a.effects[number].disabled = val13, a.effects[number].hidden = val13, V = true, handle9("[DEBUG FX] Efek \"" + (res8[number] ? res8[number].name : number) + "\" pada layer \"" + a.id + '\x22 ' + (val13 ? "DIMATIKAN" : "DIDAFTARKAN/DIAKTIFKAN") + '.'), typeof _t == "function" && _t(a);
      }
    });
  }), typeof _t == "function" && _t(a);
  let querySelector6 = layerInfo.querySelector("[data-act=\"uploadFont\"]");
  querySelector6 && querySelector6.addEventListener("click", () => {
    let val13 = querySelector6.dataset.font,
      inputEl = document.createElement("input");
    inputEl.type = "file", inputEl.accept = ".ttf,.otf,.woff,.woff2", inputEl.onchange = async a2 => {
      let val14 = a2.target.files[0];
      if (val14) try {
        await window.AM.loadFont(val13, val14), alert("Font \"" + val13 + "\" berhasil diupload dan dipakai."), bind6(a, b, c);
      } catch (val15) {
        console.error(val15), alert("Gagal mengupload font: " + val15.message);
      }
    }, inputEl.click();
  });
  for (let n = 0; n < res8.length; n++) {
    let val13 = res8[n],
      querySelector7 = layerInfo.querySelector("[data-state=\"" + n + '\x22]');
    querySelector7 && li.push({
      el: querySelector7,
      text: () => val13.state || (H - c >= val4 && H - c < val5 ? "aktif" : "luar waktu")
    });
    for (let n3 = 0; n3 < val13.params.length; n3++) {
      let querySelector8 = layerInfo.querySelector("[data-pi=\"" + n + ':' + n3 + '\x22]');
      querySelector8 && li.push({
        el: querySelector8,
        text: () => render14(val13.params[n3], val13.definition, build3(a, H - c))
      });
    }
  }
  update17();
}
async function get14(a, b, c) {
  let val3 = null;
  try {
    qt && (val3 = await qt);
  } catch {
    val3 = null;
  }
  if (!val3) try {
    val3 = await (await fetch("./effect-index.json")).json();
  } catch {
    handle9("[FX PICKER] Gagal memuat effect-index.json");
    return;
  }
  let divEl = document.createElement("div");
  divEl.className = "lightbox-bg", divEl.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
  let divEl2 = document.createElement("div");
  divEl2.style.cssText = "background:#1a1d24;border-radius:12px;width:100%;max-width:540px;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,0.1);";
  let divEl3 = document.createElement("div");
  divEl3.style.cssText = "padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.1);display:flex;justify-content:space-between;align-items:center;", divEl3.innerHTML = "<strong style=\"font-size:16px;color:#fff;\">Tambah Efek ke " + te(a.label || a.id) + "</strong><button type=\"button\" class=\"btn sm\" style=\"min-width:32px;\">✕</button>", divEl3.querySelector("button").onclick = () => divEl.remove();
  let divEl4 = document.createElement("div");
  divEl4.style.cssText = "padding:12px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;flex:1;";
  let entries = Object.entries(val3);
  for (let [val4, val5] of entries) {
    let divEl5 = document.createElement("div");
    divEl5.style.cssText = "background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;cursor:pointer;text-align:center;transition:background 0.15s;", divEl5.onmouseenter = () => divEl5.style.background = "rgba(255,255,255,0.12)", divEl5.onmouseleave = () => divEl5.style.background = "rgba(255,255,255,0.05)";
    let replace = val5.replace(/\.xml$/i, '').replace(/-/g, '_'),
      arr2 = ["./effect-thumb/" + replace + ".webp", "/effects/thumb/" + replace + ".webp", "./effect-thumb/" + replace + "_bg.webp", "/effects/thumb/" + replace + "_bg.webp"],
      n = 0,
      val6 = arr2[0],
      imgEl = document.createElement("img");
    imgEl.src = val6, imgEl.style.cssText = "width:64px;height:64px;object-fit:cover;border-radius:6px;background:#000;margin-bottom:6px;", imgEl.onerror = () => {
      n++, n < arr2.length ? imgEl.src = arr2[n] : imgEl.style.display = "none";
    };
    let spanEl = document.createElement("span");
    spanEl.style.cssText = "font-size:11px;color:#ddd;line-height:1.2;word-break:break-word;", spanEl.textContent = val4.split('.').pop(), divEl5.appendChild(imgEl), divEl5.appendChild(spanEl), divEl5.onclick = async () => {
      divEl.remove(), compute7('fx', "Menambahkan efek " + val4 + '…');
      try {
        a.effects || (a.effects = []);
        let obj23 = {
          id: val4,
          params: [],
          hidden: false,
          disabled: false
        };
        a.effects.push(obj23);
        let fn8 = a2 => get15(a2),
          set = new Set();
        ref18(val, set), await val2.loadEffectLibrary([...set], fn8);
        let val7 = val2.programs.get(val4)?.["definition"];
        val7 && val7.name && Vt.set(val4, val7), V = true, handle9("[FX] Efek \"" + val4 + "\" ditambahkan ke layer \"" + (a.label || a.id) + '\x22.'), bind6(a, b, c);
      } catch (val7) {
        handle9("[FX] Gagal menambah efek: " + val7.message), get7("Gagal menambah efek: " + val7.message);
      } finally {
        apply7('fx');
      }
    }, divEl4.appendChild(divEl5);
  }
  divEl2.appendChild(divEl3), divEl2.appendChild(divEl4), divEl.appendChild(divEl2), document.body.appendChild(divEl);
}
function update17() {
  for (let val3 of li) {
    let text = val3.text();
    text && val3.el.textContent !== text && (val3.el.textContent = text);
  }
}
function bind7() {
  let tlZoom = document.getElementById("tl-zoom");
  tlZoom.addEventListener("input", () => get11(Number(tlZoom.value), true)), document.getElementById("tl-zoom-in").addEventListener("click", () => get11(je * 1.5, true)), document.getElementById("tl-zoom-out").addEventListener("click", () => get11(je / 1.5, true)), document.getElementById("tl-fit").addEventListener("click", () => {
    Bn = false, build13();
  }), document.getElementById("tl-here").addEventListener("click", () => _n()), document.getElementById("tl-groups").addEventListener("click", () => handle16());
  let timelineInner = document.getElementById("timeline-inner"),
    timelineRuler = document.getElementById("timeline-ruler"),
    fn8 = a => (a.clientX - timelineInner.getBoundingClientRect().left - dt) / compute11();
  timelineInner.addEventListener("click", a => {
    if (!val || a.target.closest(".tl-block, .tl-label, .tl-eye, #timeline-ruler")) return;
    let res5 = fn8(a);
    res5 >= 0 && process22(res5);
  });
  let scrubStartH = 0;
  timelineRuler.addEventListener("pointerdown", a => {
    if (!(!val || a.target.closest(".tl-corner"))) {
      ri = true;
      scrubStartH = H;
      try {
        timelineRuler.setPointerCapture(a.pointerId);
      } catch {}
      const targetTime = Math.max(0, fn8(a));
      process22(targetTime);
      if (typeof window.omOnScrubStateChanged === "function") {
        window.omOnScrubStateChanged(true, targetTime, scrubStartH);
      }
    }
  }), timelineRuler.addEventListener("pointermove", a => {
    if (ri) {
      const targetTime = Math.max(0, fn8(a));
      process22(targetTime);
      if (typeof window.omOnScrubStateChanged === "function") {
        window.omOnScrubStateChanged(true, targetTime, scrubStartH);
      }
    }
  });
  let fn9 = () => {
    if (ri) {
      ri = false;
      if (typeof window.omOnScrubStateChanged === "function") {
        window.omOnScrubStateChanged(false, H, scrubStartH);
      }
    }
  };
  timelineRuler.addEventListener("pointerup", fn9), timelineRuler.addEventListener("pointercancel", fn9), tlZoom.value = String(je), update8(tlZoom);
  let n = 0;
  window.addEventListener("resize", () => {
    clearTimeout(n), n = setTimeout(() => {
      val && build13();
    }, 180);
  });
}
function ref18(a, b) {
  for (let val3 of a.layers || []) {
    for (let val4 of val3.effects || []) b.add(val4.id);
    val3.scene && ref18(val3.scene, b);
  }
  return b;
}
function ref19(a, b) {
  for (let val3 of a.layers || []) val3.shapeType && val3.shapeType[0] === '.' && b.add(val3.shapeType), val3.scene && ref19(val3.scene, b);
  return b;
}
var ua = null;
function compute14() {
  return ua || (ua = fetch("./shape-index.json").then(a => a.json())), ua;
}
async function res3(a) {
  let val3 = await compute14(),
    val4 = val3[a] || val3[a.replace(/^\./, '')];
  if (!val4) throw new Error("file bentuk untuk " + a + " tidak ketemu");
  try {
    let val6 = await fetch("/api/shape-bin?id=" + encodeURIComponent(a));
    if (val6.ok) return get3(await val6.arrayBuffer());
  } catch {}
  try {
    let val6 = await fetch("/api/shape-xml?id=" + encodeURIComponent(a));
    if (val6.ok) return compute2(await val6.text(), val4);
  } catch {}
  let val5 = await fetch("../shapes/" + val4);
  if (!val5.ok) throw new Error("HTTP " + val5.status + " untuk " + val4);
  return compute2(await val5.text(), val4);
}
var Vt = new Map();
var badEffects = new Set();
async function apply16(a, b, c) {
  let ref24 = c;
  if (ref24 == null && le.enabled && le.categoryMode !== "off") try {
    let val3 = await fetch("/api/effect-xml?id=" + encodeURIComponent(b));
    if (val3.ok) {
      let val4 = await val3.text();
      /^\s*<(!doctype\s+html|html)/i.test(val4) || (ref24 = val4);
    }
  } catch {}
  if (!ref24) return;
  let exec = /<effect\b[^>]*\bcategory\s*=\s*"([^"]*)"/i.exec(ref24);
  a.category = exec ? exec[1].trim().toLowerCase() : "other";
}
setEffectFetcher(get15);
async function get15(a) {
  if (badEffects.has(a)) throw new Error("file efek untuk " + a + " tidak ketemu");
  if (Vt.has(a)) return Vt.get(a);
  let res5 = String(a),
    val3 = null,
    val4 = null;
  try {
    let val5 = await fetch("/api/effect-bin?id=" + encodeURIComponent(a));
    val5.ok && (res5 = val5.headers.get("X-Effect-File") || res5, val3 = parseAmfxBinary(await val5.arrayBuffer()));
  } catch {}
  if (!val3) {
    let val5 = null;
    try {
      let val6 = await fetch("/api/effect-xml?id=" + encodeURIComponent(a));
      if (val6.ok) {
        res5 = val6.headers.get("X-Effect-File") || res5;
        let val7 = await val6.text();
        /^\s*<(!doctype\s+html|html)/i.test(val7) || (val5 = val7);
      }
    } catch {}
    if (val5 !== null) val3 = parseEffectXml(val5, res5), val4 = val5;else {
      let val6 = await qt,
        val7 = val6[a] || val6[a.split('.').pop()];
      if (!val7) {
        badEffects.add(a);
        throw new Error("file efek untuk " + a + " tidak ketemu");
      }
      res5 = val7;
      let val8 = await fetch("../effects/" + val7);
      if (!val8.ok) {
        badEffects.add(a);
        throw new Error("HTTP " + val8.status + " untuk " + val7);
      }
      let val9 = await val8.text();
      if (/^\s*<(!doctype\s+html|html)/i.test(val9)) {
        badEffects.add(a);
        throw new Error("server membalas HTML (bukan XML) untuk ../effects/" + val7);
      }
      val3 = parseEffectXml(val9, res5), val4 = val9;
    }
  }
  return val3 && val3.category === void 0 && (await apply16(val3, a, val4)), Vt.set(a, val3), val3;
}
async function items2() {
  try {
    let val3 = await fetch("/api/presets");
    if (val3.ok) {
      let items3 = ((await val3.json()).images || []).map(a => a.name);
      if (items3.length) return items3;
    }
  } catch {}
  return [...(await (await fetch(Sn)).text()).matchAll(/href="([^"]+\.(?:jpe?g|png|webp))"/gi)].map(a => decodeURIComponent(a[1])).filter(a => !a.includes('/') && !a.startsWith('.'));
}
async function build15() {
  let sort2 = [...new Set(await items2())].sort();
  return get9(sort2.map(a => ({
    name: a,
    src: Sn + encodeURIComponent(a)
  }))), ke;
}
function res4(a) {
  return get6(Pe, a, {
    mediaEntries: hi,
    used: new Set(Y.values())
  });
}
async function process17() {
  let arr2 = [],
    fn8 = a => {
      for (let val3 of a.media || []) {
        let toLowerCase = (val3.type || '').toLowerCase();
        toLowerCase.startsWith("audio") || (toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || val3.uri) && arr2.push(val3);
      }
      for (let val3 of a.layers || []) val3.scene && fn8(val3.scene);
    };
  fn8(val), arr2.forEach((a, b) => {
    if (Y.has(a.uri)) return;
    let res5 = res4(a);
    Y.set(a.uri, res5 || ke[b % Math.max(1, ke.length)]);
  });
  let items3 = [...new Set(Y.values())].filter(Boolean);
  compute7("media", "Memuat media preset…");
  try {
    let n = 0;
    for (let val3 of items3) render6("media", "Memuat media preset…", n + '/' + items3.length + ' ' + val3), await apply11(val3), n++;
  } finally {
    apply7("media");
  }
}
function compute15(a) {
  let val3 = val2 && val2.images ? val2.images.get(a) : null;
  if (val3 && val3.tagName === "VIDEO") return val3;
  let val4 = process11(Y.get(a) || a) || process11(a);
  if (!val4) return null;
  let val5 = new URL(val4.src || val4.url, location.href).href;
  for (let [, val6] of at) if (val6 && val6.tagName === "VIDEO" && val6.src === val5) return val6;
  return null;
}
function ref20() {
  let arr2 = [];
  if (!val2 || !val2.images) return arr2;
  for (let val3 of val2.images.values()) val3 && val3.tagName === "VIDEO" && arr2.push(val3);
  return arr2;
}
var Za = new WeakSet();
function apply17() {
  return Ai ? [] : ref20().filter(a => a.readyState < 2 && !Za.has(a));
}
async function updateClock(a, b = 45000) {
  let items3 = [...a].filter(a2 => a2.readyState < 2);
  if (!items3.length) return 0;
  let val3 = ++oi,
    fn8 = () => val3 === oi && !Ai,
    now = performance.now(),
    n = 0,
    fn9 = a2 => {
      fn8() && render6("video", "Menunggu video siap…", a2 + '/' + items3.length + " video");
    };
  compute7("video", "Menunggu video siap…"), fn9(n);
  try {
    await new Promise(a2 => {
      let flag3 = false,
        fn10 = () => {
          if (!flag3) {
            flag3 = true, clearInterval(res5);
            for (let val4 of items3) val4.removeEventListener("loadeddata", fn11), val4.removeEventListener("canplay", fn11), val4.removeEventListener("error", fn11);
            a2();
          }
        },
        fn11 = () => {
          if (!fn8()) {
            fn10();
            return;
          }
          n++, fn9(n), n >= items3.length && fn10();
        };
      for (let val4 of items3) val4.addEventListener("loadeddata", fn11, {
        once: true
      }), val4.addEventListener("canplay", fn11, {
        once: true
      }), val4.addEventListener("error", fn11, {
        once: true
      });
      let res5 = setInterval(() => {
        fn8() ? (items3.every(a3 => a3.readyState >= 2) || performance.now() - now > b) && fn10() : fn10();
      }, 300);
    });
    let n3 = 0;
    for (let val4 of items3) val4.readyState < 2 && (Za.add(val4), n3++);
    return n3 && handle9("[LOAD] " + n3 + " video belum siap setelah " + (b / 1000).toFixed(0) + "s; lanjut dengan apa adanya (bisa muncul frame hitam)."), items3.length - n3;
  } finally {
    val3 === oi && apply7("video");
  }
}
function update18() {
  oi++, apply7("video");
}
function build16() {
  let videoAudioMute = document.getElementById("videoAudioMute"),
    val3 = videoAudioMute ? videoAudioMute.checked : true,
    set = new Set(xt.map(a => compute15(a.key)).filter(Boolean));
  for (let [, val4] of at) !val4 || val4.tagName !== "VIDEO" || (val4.muted = !(set.has(val4) && val3));
}
function handle20(a, b = false) {
  if (!xt.length) return;
  let videoAudioMute = document.getElementById("videoAudioMute"),
    val3 = videoAudioMute ? videoAudioMute.checked : true,
    val4 = (val2 && val2.videoDriftMs || 300) / 1000,
    map = new Map();
  for (let val5 of xt) {
    let val6 = val5.el || (val5.el = compute15(val5.key));
    if (!val6 || val6.tagName !== "VIDEO") continue;
    let {
        start: res5,
        end: res6
      } = obj20(val5),
      val7 = val3 && a >= res5 && a < res6,
      get23 = map.get(val6);
    if (get23 || (get23 = {
      active: false,
      vol: 0,
      driver: null
    }, map.set(val6, get23)), !val7) continue;
    let val8 = res6 - res5,
      val9 = val8 > 0 ? Math.max(0, Math.min(1, (a - res5) / val8)) : 0,
      max5 = Math.max(0, Math.min(1, render15(val5.layer, val9)));
    (!get23.active || max5 > get23.vol) && (get23.vol = max5), get23.driver || (get23.driver = {
      entry: val5,
      start: res5
    }), get23.active = true;
  }
  for (let [val5, val6] of map) {
    let val7 = !val6.active || val6.vol <= 0;
    if (val5.muted !== val7 && (val5.muted = val7), Math.abs(val5.volume - val6.vol) > 0.001 && (val5.volume = val6.vol), !val6.active) {
      val5.volume !== 0 && (val5.volume = 0);
      continue;
    }
    if (val5.readyState >= 2 && Number.isFinite(val5.duration)) {
      let {
          entry: val8,
          start: val9
        } = val6.driver,
        res5 = max2(val8.layer, Math.max(0, a - val9), val5.duration);
      if (res5 !== null && (b || Math.abs(val5.currentTime - res5) > val4)) try {
        val5.currentTime = res5;
      } catch {}
      if (flag2 && val5.paused) try {
        val5.play().catch(() => {});
      } catch {}
    }
  }
}
function process18(a = "diag") {
  if (!xt.length) {
    handle9("[AUDIO][" + a + "] tidak ada layer video sumber suara");
    return;
  }
  let videoAudioMute = document.getElementById("videoAudioMute");
  handle9("[AUDIO][" + a + "] t=" + (H / 1000).toFixed(2) + "s, opsi \"Putar suara dari layer video\"=" + (videoAudioMute ? videoAudioMute.checked : "n/a"));
  for (let val3 of xt) {
    let val4 = val3.el || compute15(val3.key),
      {
        start: res5,
        end: res6
      } = obj20(val3),
      res7 = render15(val3.layer, 0.5);
    if (!val4) {
      handle9("[AUDIO][" + a + "] \"" + (val3.layer.label || val3.layer.id) + "\": ELEMEN VIDEO TIDAK KETEMU (key " + val3.key + ')');
      continue;
    }
    if (val4.tagName !== "VIDEO") {
      handle9("[AUDIO][" + a + "] \"" + (val3.layer.label || val3.layer.id) + "\": slot \"" + val3.key + "\" berisi " + val4.tagName + " (gambar), bukan video -> tidak ada suara");
      continue;
    }
    handle9("[AUDIO][" + a + "] \"" + (val3.layer.label || val3.layer.id) + "\" win " + (res5 / 1000).toFixed(1) + '-' + (res6 / 1000).toFixed(1) + "s, gain@0.5=" + res7.toFixed(2) + ", ready=" + val4.readyState + ", paused=" + val4.paused + ", muted=" + val4.muted + ", vol=" + val4.volume.toFixed(2) + ", t=" + val4.currentTime.toFixed(2) + ", dur=" + (Number.isFinite(val4.duration) ? val4.duration.toFixed(1) : '?'));
  }
}
function compute16(a) {
  let val3 = Y.get(a) || a,
    res5 = process11(val3);
  return !!res5 && build11(res5.name || val3, res5);
}
function render15(a, b) {
  if (!a || a.gain == null) return 1;
  let val3;
  try {
    val3 = res(a.gain, b);
  } catch {
    return 1;
  }
  let val4 = Array.isArray(val3) ? val3[0] : val3;
  return Number.isFinite(val4) ? Math.max(0, val4) : 1;
}
function obj22(a, b, c) {
  let arr2 = [];
  for (let n = 0; n <= 16; n++) {
    let val3 = n / 16;
    arr2.push([val3, render15(a, val3)]);
  }
  return {
    url: c,
    label: a.label || a.id || "layer audio",
    kind: "video",
    speed: a.speed || 1,
    inTimeMs: a.inTime || 0,
    layerStartMs: b + a.startTime,
    layerEndMs: b + a.endTime,
    offsetMs: lt,
    rate: Q,
    gainPoints: arr2
  };
}
function get16({
  intro: a,
  lines: a2,
  canPartial: a3
}) {
  let audioProblemDlg = document.getElementById("audioProblemDlg");
  if (!audioProblemDlg || typeof audioProblemDlg.showModal != "function") {
    let flag3 = true;
    try {
      flag3 = typeof confirm == "function" ? confirm(a + '\x0a\x0a' + a2.join('\x0a') + "\n\nLanjutkan ekspor TANPA audio?") : true;
    } catch {
      flag3 = true;
    }
    return Promise.resolve(flag3 ? "noaudio" : "cancel");
  }
  document.getElementById("audioProblemIntro").textContent = a, document.getElementById("audioProblemList").textContent = a2.join('\x0a');
  let audioProblemPartial = document.getElementById("audioProblemPartial");
  return audioProblemPartial.hidden = !a3, new Promise(a4 => {
    let flag3 = false,
      fn8 = a5 => {
        flag3 || (flag3 = true, audioProblemDlg.removeEventListener("close", fn9), audioProblemDlg.open && audioProblemDlg.close(), a4(a5));
      },
      fn9 = () => fn8("cancel");
    audioProblemDlg.addEventListener("close", fn9), audioProblemPartial.onclick = () => fn8("partial"), document.getElementById("audioProblemNoAudio").onclick = () => fn8("noaudio"), document.getElementById("audioProblemCancel").onclick = () => fn8("cancel"), audioProblemDlg.showModal();
  });
}
function update19() {
  if (!val) return null;
  let items3 = ref17(val, 0, []).map(({
      layer: a,
      offsetMs: a2
    }) => {
      if (apply9(a)) return null;
      let {
        url: res5
      } = obj19(a);
      return res5 ? obj22(a, a2, res5) : null;
    }).filter(Boolean),
    videoAudioMute = document.getElementById("videoAudioMute");
  if (videoAudioMute ? videoAudioMute.checked : true) for (let {
    layer: val3,
    offsetMs: val4,
    key: val5
  } of ref16(val, 0, [])) {
    if (!compute16(val5)) {
      handle9("[EXPORT][AUDIO] Lewati \"" + (val3.label || val3.id) + "\": slot media \"" + val5 + "\" belum berisi file video (terpasang: " + (Y.get(val5) || '-') + ').');
      continue;
    }
    let {
      url: res5
    } = handle11(val5);
    res5 && items3.push(obj22(val3, val4, res5));
  }
  return items3.length ? items3 : null;
}
function build17() {
  let val3 = val ? ref16(val, 0, []) : [];
  xt = val3;
  {
    let arr2 = [...new Set(val3.filter(a => !compute16(a.key)).map(a => a.key + " -> " + (Y.get(a.key) || '-')))];
    arr2.length && handle9("[AUDIO] PERHATIAN: " + arr2.length + " slot video belum berisi file video (diganti gambar contoh), jadi tidak ada suaranya. Tambahkan file mp4 aslinya di tab Media: " + arr2.join(" | "));
  }
  for (let val6 of xt) val6.el = compute15(val6.key);
  jo = [...new Set(val3.map(a => a.key))];
  let val4 = val ? ref17(val, 0, []) : [],
    val5 = val4.length > 0;
  if (bt = val3.length > 0, val5) {
    render18(), render8();
    let items3 = val4.map(({
      layer: a,
      offsetMs: a2
    }) => {
      let val6 = ((a2 + a.startTime) / 1000).toFixed(1) + '-' + ((a2 + a.endTime) / 1000).toFixed(1) + 's';
      return (a.label || a.id || "audio") + ' ' + val6;
    });
    items3.length && handle9("[AUDIO] Layer audio: " + items3.join(', '));
  } else get8(), bt && render18();
  if (bt) {
    let items3 = val3.map(({
      layer: a,
      offsetMs: a2
    }) => {
      let val6 = ((a2 + a.startTime) / 1000).toFixed(1) + '-' + ((a2 + a.endTime) / 1000).toFixed(1) + 's';
      return (a.label || a.id || a.fillVideo) + ' ' + val6 + (a.hidden ? " (audio-only)" : '');
    });
    handle9("[AUDIO] Layer video sumber suara: " + items3.join(', '));
  }
  return build16(), handle12({
    force: true
  }), bt;
}
async function handle21() {
  compute9(), await process17(), Te = [], Ie.clear(), handle9("[SCENE] \"" + val.title + '\x22 ' + val.width + 'x' + val.height + ' ' + (val.totalTime / 1000).toFixed(2) + "s @ " + val.fps + "fps"), update15(), handle9("[SCENE] " + val.layers.length + " layer, " + val.media.length + " media, " + val.audio.length + " audio, " + val.bookmarks.length + " bookmark"), Ba.textContent = val.title + " - " + val.layers.length + " layer - " + (val.totalTime / 1000).toFixed(1) + 's', val2.setScene(val), val2.setImages(get10());
  let arr2 = [...ref18(val, new Set())];
  handle9("[SCENE] " + arr2.length + " efek unik dipakai preset ini"), compute7('fx', "Menyiapkan efek shader…");
  try {
    let n = 0;
    await val2.loadEffectLibrary(arr2, async a => {
      let val3 = await get15(a);
      return n++, render6('fx', "Menyiapkan efek shader…", n + '/' + arr2.length + ' ' + String(a).split('.').pop()), val3;
    });
  } finally {
    apply7('fx');
  }
  let arr3 = [...ref19(val, new Set())];
  if (arr3.length) {
    compute7("shape", "Menyiapkan bentuk bawaan…");
    try {
      let n = 0;
      await val2.loadShapeLibrary(arr3, async a => {
        let val3 = await res3(a);
        return n++, render6("shape", "Menyiapkan bentuk bawaan…", n + '/' + arr3.length + ' ' + a), val3;
      });
    } finally {
      apply7("shape");
    }
  }
  if (compute10(), bind2(), bind8(), Tn) {
    handle29(false), ot = -1, bind16();
    let sTitle = document.getElementById("sTitle");
    sTitle && (sTitle.textContent = val.title || "Preset");
  }
  yt = null, build13(), build17(), update18(), Ai = false;
  let res5 = apply17();
  res5.length && updateClock(res5), Ee.max = String(Math.round(val.totalTime)), H > val.totalTime && (H = 0), Ee.value = String(Math.round(H)), update8(Ee), os = false, getPos(), await val2.prepareMedia(Math.min(H, val.totalTime)), val2.renderAt(Math.min(H, val.totalTime)), getPos(), Mi.textContent = val2.workWidth + 'x' + val2.workHeight + " (canvas " + re.width + 'x' + re.height + ')', si.value = "auto", V = true, process16(), typeof get21 == "function" && get21();
}
var bi = '',
  ft = '',
  wn = '';
function process19(a) {
  let arr2 = [];
  bi && arr2.push("preset: " + bi), ft && arr2.push("audio: " + ft), wn && arr2.push("foto: " + wn), val && arr2.push(val.layers.length + " layer, " + (val.totalTime / 1000).toFixed(1) + "s, " + val.width + 'x' + val.height), a && arr2.push(a), Dc.textContent = arr2.join('\x0a') || "pilih file .xml (boleh 2: preset + grup), audio (mp4 boleh), dan foto sendiri";
}
function compute17(a, b, c) {
  let replace = String(b).replace(/["<>]/g, '');
  return "<scene " + ("width=\"" + c.width + "\" height=\"" + c.height + "\" totalTime=\"" + c.totalTime + "\" fps=\"" + c.fps + "\" bgcolor=\"#00000000\" title=\"" + replace + '\x22') + '>' + a + "</scene>";
}
async function render16(a, b) {
  let arr2 = [];
  compute7("scene", "Menyusun scene…");
  try {
    await Cn();
    let val3,
      str = '';
    if (a >= 0 && Je[a]) {
      let val4 = Je[a];
      str = val4.name, val3 = update2(val4.text, val4.name), val3.title || (val3.title = val4.name.replace(/\.xml$/i, ''));
    } else {
      if (Bt >= 0 && Je[Bt]) {
        let val4 = Je[Bt];
        str = val4.name, val3 = update2(val4.text, val4.name), val3.title || (val3.title = val4.name.replace(/\.xml$/i, ''));
      } else str = Kt, val3 = update2(pi, Kt);
    }
    let n = 0;
    for (let val4 of Ha) if (val4.name !== str) try {
      let res5 = update2(compute17(val4.text, val4.name, val3), val4.name);
      val3.layers.push(...res5.layers);
      for (let val5 of res5.media) val3.media.some(a2 => a2.uri === val5.uri) || val3.media.push(val5);
      n += res5.layers.length;
    } catch (val5) {
      arr2.push(val4.name + ': ' + val5.message);
    }
    return handle24(false), val = val3, Bt = a >= 0 ? a : Bt, Y.clear(), fe.clear(), (typeof omUploads !== "undefined" && omUploads && omUploads.length && typeof omRestoreMediaUploads === "function" && omRestoreMediaUploads(omUploads)), H = 0, build19(0), await handle21(), D && !qe && process10(), val2 && val2.renderAt(0), V = true, bi = '' + str + (Je.length > 1 ? " + " + (Je.length - 1) + " xml lain" : '') + (n ? " + " + n + " layer grup" : ''), process19(arr2.concat(b || []).join('\x0a')), handle9("[IMPORT] \"" + val.title + "\" dimuat: " + val.layers.length + " layer, " + val.media.length + " media, " + val.audio.length + " audio."), true;
  } catch (val3) {
    return process19("gagal memuat: " + val3.message), handle9("[IMPORT] Gagal: " + val3.message), get7("Gagal menyusun scene: " + val3.message), false;
  } finally {
    apply7("scene");
  }
}
async function apply18(a) {
  let arr2 = [...a];
  if (!arr2.length) return;
  compute7("read", "Membaca file XML…");
  let arr3 = [],
    arr4 = [],
    arr5 = [];
  try {
    await Cn();
    let n = 0;
    for (let val5 of arr2) {
      render6("read", "Membaca file XML…", ++n + '/' + arr2.length + ' ' + val5.name);
      let str = '';
      try {
        str = await val5.text();
      } catch (val6) {
        arr5.push(val5.name + ': ' + val6.message);
        continue;
      }
      /<scene[\s>]/.test(str) ? arr3.push({
        name: val5.name,
        text: str
      }) : arr4.push({
        name: val5.name,
        text: str
      });
    }
  } finally {
    apply7("read");
  }
  if (!arr3.length && !arr4.length) {
    process19(arr5.join('\x0a') || "tidak ada XML yang bisa dibaca");
    return;
  }
  Je = arr3, Ha = arr4, Ut.innerHTML = '', arr3.forEach((a2, b) => {
    let optionEl = document.createElement("option");
    optionEl.value = String(b), optionEl.textContent = a2.name, Ut.appendChild(optionEl);
  }), No.style.display = arr3.length > 1 ? '' : "none";
  let val3 = -1,
    val4 = -1;
  arr3.forEach((a2, b) => {
    let val5 = (a2.text.match(/<shape /g) || []).length;
    val5 > val4 && (val4 = val5, val3 = b);
  }), val3 >= 0 && (Ut.value = String(val3)), handle9("[IMPORT] " + arr3.length + " preset + " + arr4.length + " grup XML dibaca."), await render16(val3, arr5);
}
async function get17(a) {
  let arr2 = [...a];
  if (arr2.length) {
    compute7("photo", "Menambah media ke galeri…"), await Cn();
    try {
      let arr3 = [],
        n = 0;
      for (let val3 of arr2) {
        if (n++, /^audio\//.test(val3.type) || /\.(mp3|wav|m4a|aac|ogg)$/i.test(val3.name)) {
          handle22(val3);
          continue;
        }
        let val4 = /^video\//.test(val3.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(val3.name),
          val5 = val3.name || "media-" + n;
        for (; Et.has(val5) || Pe.has(val5);) val5 = n + '-' + val5;
        let obj23 = {
          name: val5,
          src: URL.createObjectURL(val3),
          isVideo: val4
        };
        arr3.push(obj23), Et.set(val5, obj23), Xt.push(obj23.src);
      }
      arr3.length && (get9(ce.concat(arr3)), wn = ce.length + " media tersedia (+" + arr3.length + " baru: " + arr3.map(a2 => a2.name).join(', ') + ')', process19(), compute10(), bind8(), handle9("[IMPORT] " + arr3.length + " media ditambahkan (total " + ce.length + " media di Galeri)."));
    } finally {
      apply7("photo");
    }
  }
}
async function update20(a, b) {
  let val3 = a.src;
  a.src = URL.createObjectURL(b), a.isVideo = /^video\//.test(b.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(b.name), val3.startsWith("blob:") && (URL.revokeObjectURL(val3), Xt = Xt.filter(a2 => a2 !== val3)), Xt.push(a.src), at.delete(val3), await update9("media:replace", "Memuat " + a.name + '…', async () => {
    await apply11(a.name), val2.setImages(get10()), V = true, bind8(), compute10();
  }), wn = ce.length + " media tersedia (terakhir diganti: " + a.name + ')', process19(), handle9("[IMPORT] Media \"" + a.name + "\" diganti manual.");
}
function bind8() {
  if (!ni) return;
  ni.innerHTML = '';
  let galleryCount = document.getElementById("galleryCount"),
    items3 = Pe.list().filter(a => a.kind && !a.isAudio && !ce.some(a2 => a2.name === a.name)),
    arr2 = [...ce.map(a => ({
      ref: a,
      local: true
    })), ...items3.map(a => ({
      ref: a,
      local: false
    }))];
  if (galleryCount && (galleryCount.textContent = arr2.length ? arr2.length + " file" : ''), !arr2.length) {
    ni.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada media. Ketuk tombol di atas untuk menambah foto atau video.</div>";
    return;
  }
  let set = new Set(Y.values());
  for (let {
    ref: val3,
    local: val4
  } of arr2) {
    let divEl = document.createElement("div");
    divEl.className = "g-item";
    let res5 = build11(val3.name, val3);
    divEl.appendChild(handle14(val3.name, "g-thumb"));
    let divEl2 = document.createElement("div");
    divEl2.className = "g-badges", res5 && (divEl2.innerHTML += "<span class=\"badge video\">Video</span>"), val4 || (divEl2.innerHTML += "<span class=\"badge\">Link</span>"), set.has(val3.name) && (divEl2.innerHTML += "<span class=\"badge used\">Dipakai</span>"), divEl2.children.length && divEl.appendChild(divEl2);
    let divEl3 = document.createElement("div");
    if (divEl3.className = "g-meta", divEl3.textContent = val3.name, divEl3.title = val3.name, divEl.appendChild(divEl3), val4) {
      let divEl4 = document.createElement("div");
      divEl4.className = "g-actions";
      let labelEl = document.createElement("label");
      labelEl.className = "btn sm", labelEl.innerHTML = ut.upload + "<span>Perbarui file</span>";
      let inputEl = document.createElement("input");
      inputEl.type = "file", inputEl.accept = "image/*,video/*", inputEl.hidden = true, inputEl.addEventListener("change", async a => {
        let val5 = a.target.files[0];
        a.target.value = '', val5 && (await update20(val3, val5).catch(a2 => handle9("[IMPORT] Gagal ganti media: " + a2.message)));
      }), labelEl.appendChild(inputEl), divEl4.appendChild(labelEl), divEl.appendChild(divEl4);
    }
    ni.appendChild(divEl);
  }
}
function handle22(a) {
  if (!a) return;
  let url = URL.createObjectURL(a);
  zt && URL.revokeObjectURL(zt), zt = url, ft = '' + a.name + (/^video\//.test(a.type) ? " (audio dari video)" : ''), ye.has(a.name) || (Me.push({
    name: a.name,
    src: url
  }), ye.set(a.name, url));
  let val3 = val ? ref17(val, 0, [])[0] : null;
  fe.set(val3 ? val3.layer.id || "audio-0" : "main-audio", a.name), val3 || ee.length ? (render8(), handle12({
    force: true
  })) : bind9(url, ft), bind2(), process19(), handle9("[IMPORT] Audio ditambahkan: " + a.name + ' (' + (a.type || "tipe tidak dikenal") + ').');
}
async function process20() {
  compute7("reset", "Kembali ke preset contoh…"), await Cn();
  try {
    handle24(false), Je = [], Ha = [], handle13(), Ut.innerHTML = '', No.style.display = "none", Bt = -1, bi = '', ft = '', wn = '';
    for (let val3 of Xt) URL.revokeObjectURL(val3);
    Xt = [], zt && (URL.revokeObjectURL(zt), zt = null), await build15(), Y.clear(), fe.clear(), val = update2(pi, Kt), await handle21(), bind9(co, co.split('/').pop()), bind8(), process19(), handle9("[IMPORT] Kembali ke preset contoh (foto + audio bawaan).");
  } finally {
    apply7("reset");
  }
}
async function ref21(a, b, c = null) {
  let params = new URLSearchParams(c || {});
  params.set("url", b);
  let val3 = await fetch(a + '?' + params.toString()),
    val4 = null;
  try {
    val4 = await val3.json();
  } catch {}
  if (!val3.ok) throw new Error(val4 && (val4.error || val4.message) || "HTTP " + val3.status);
  if (!val4) throw new Error("Respons server kosong atau bukan JSON");
  return val4;
}
async function render17() {
  let trim = _o.value.trim();
  if (!trim) {
    Zn.textContent = "isi URL TikTok dulu";
    return;
  }
  va.disabled = true, Zn.textContent = "mengambil...";
  try {
    let val3 = (await ref21("/api/tiktok", trim)).media;
    Zn.textContent = val3, ft = "TikTok: " + trim, bind9(val3, "TikTok " + trim.split('/').pop()), process19(), handle9("[URL] Media TikTok didapat: " + val3);
  } catch (val3) {
    Zn.textContent = "gagal: " + val3.message, handle9("[URL] TikTok gagal: " + val3.message);
  } finally {
    va.disabled = false;
  }
}
async function apply19(a = null, directUrl = null) {
  let trim = directUrl ? directUrl.trim() : (xa ? xa.value.trim() : "");
  if (!trim) {
    if (Jn) Jn.textContent = "isi link Alight Motion dulu";
    throw new Error("Link Alight Motion kosong");
  }
  if (wa) wa.disabled = true;
  if (Jn) Jn.textContent = "mengambil XML + media...";
  compute7("xml", "Mengambil XML + media dari link share…");
  try {
    let val3 = await ref21("/api/project-xml", trim, a ? {
        project: a
      } : null);
    if (!val3 || !val3.xml) {
      throw new Error((val3 && val3.error) || "Format respon proyek tidak valid");
    }
    let val4 = val3.xml;
    render6("xml", "Mendaftarkan media package…", (val3.media || []).length + " file");
    let res5 = build10(val3.media);
    Array.isArray(val3.projects) && val3.projects.length > 1 ? (nt.innerHTML = '', val3.projects.forEach(a2 => {
      let optionEl = document.createElement("option");
      optionEl.value = a2.name, optionEl.textContent = a2.title || a2.name, a2.name === val3.xmlName && (optionEl.selected = true), nt.appendChild(optionEl);
    }), fo && (fo.style.display = '')) : (fo && (fo.style.display = "none")), Jn && (Jn.textContent = "XML " + val3.xmlName + ' (' + val4.length.toLocaleString("id-ID") + " karakter) + " + res5 + " media"), handle9("[URL] XML \"" + val3.xmlName + "\" dari link Alight Motion didapat (" + val4.length + " karakter, " + res5 + " media)."), await apply18([new File([val4], val3.xmlName || "alight-url.xml", {
      type: "application/xml"
    })]);
  } catch (val3) {
    if (Jn) Jn.textContent = "gagal: " + val3.message;
    handle9("[URL] Alight Motion gagal: " + val3.message);
    get7("Gagal mengambil link Alight Motion: " + val3.message);
    throw val3;
  } finally {
    if (wa) wa.disabled = false;
    apply7("xml");
  }
}
async function get18(directUrl = null) {
  let trim = directUrl ? directUrl.trim() : (Do ? Do.value.trim() : "");
  if (!trim) {
    if (ei) ei.textContent = "isi link Google Drive dulu";
    throw new Error("Link Google Drive kosong");
  }
  if (Ma) Ma.disabled = true;
  if (ei) ei.textContent = "mengambil XML dari Drive...";
  compute7("xml", "Mengambil XML dari Google Drive…");
  try {
    let val3 = await ref21("/api/drive-xml", trim);
    if (!val3 || !val3.xml) {
      throw new Error((val3 && val3.error) || "Gagal mengambil XML dari Google Drive");
    }
    let val4 = val3.xml;
    if (ei) ei.textContent = "XML " + val3.name + ' (' + val4.length.toLocaleString("id-ID") + " karakter)";
    handle9("[DRIVE] XML \"" + val3.name + "\" dari Google Drive didapat (" + val4.length + " karakter).");
    await apply18([new File([val4], val3.name || "drive.xml", {
      type: "application/xml"
    })]);
  } catch (val3) {
    if (ei) ei.textContent = "gagal: " + val3.message;
    handle9("[DRIVE] gagal: " + val3.message);
    get7("Gagal mengambil XML dari Google Drive: " + val3.message);
    throw val3;
  } finally {
    if (Ma) Ma.disabled = false;
    apply7("xml");
  }
}
function update21(a) {
  let res5 = String(a || ''),
    match = res5.match(/filename\*=UTF-8''([^;]+)/i),
    match2 = res5.match(/filename="?([^";]+)"?/i),
    val3 = match ? match[1] : match2 ? match2[1] : '';
  if (!val3) return '';
  try {
    return decodeURIComponent(val3).trim();
  } catch {
    return val3.trim();
  }
}
async function build18() {
  let trim = Na.value.trim();
  if (!trim) {
    ti.textContent = "isi link Google Drive dulu";
    return;
  }
  Ta.disabled = true, ti.textContent = "mengambil audio dari Drive...";
  try {
    let params = new URLSearchParams(trim ? {
        url: trim,
        kind: "audio",
        start: '0',
        end: '0'
      } : {}),
      val3 = await fetch("/api/drive-media?" + params.toString());
    if (!val3.ok) {
      let val6 = "HTTP " + val3.status;
      try {
        val6 = (await val3.json()).error || val6;
      } catch {}
      throw new Error(val6);
    }
    let val4 = update21(val3.headers.get("content-disposition")) || "audio dari Drive",
      val5 = "/api/drive-media?url=" + encodeURIComponent(trim) + "&kind=audio";
    ye.has(val4) || Me.push({
      name: val4,
      src: val5
    }), ye.set(val4, val5), fe.set(val && val.audio && val.audio[0] ? val.audio[0].id || "audio-0" : "main-audio", val4), ft = val4 + " (Google Drive)", ti.textContent = "audio " + val4 + " siap dimuat", handle9("[DRIVE] Audio \"" + val4 + "\" dari Google Drive dipakai sebagai track project."), bind9(val5, ft), bind2(), process19();
  } catch (val3) {
    ti.textContent = "gagal: " + val3.message, handle9("[DRIVE] audio gagal: " + val3.message), get7("Gagal mengambil audio dari Google Drive: " + val3.message);
  } finally {
    Ta.disabled = false;
  }
}
function handle23() {
  if (bt) {
    let join3 = jo.join(', ');
    return "audio: dari layer video" + (join3 ? ' (' + join3 + ')' : '') + " - Putar";
  }
  if (ee.length) {
    let val5 = ee.filter(a => !a.broken && !a.el.paused).length,
      val6 = ee.filter(a => a.broken).length,
      val7 = Q === 1 ? '' : " @ " + Q.toFixed(3) + 'x';
    return "audio: " + ee.length + " layer (" + val5 + " main" + (val6 ? ', ' + val6 + " gagal" : '') + ')' + val7 + (flag2 ? " - " + (H / 1000).toFixed(2) + 's' : " - siap");
  }
  if (!D) return "audio: belum dibuat";
  if (qe) return "audio: GAGAL dimuat" + (D.error ? " (kode " + D.error.code + ')' : '') + " - timeline jalan tanpa suara";
  let val3 = Q === 1 ? '' : " @ " + Q.toFixed(3) + 'x',
    val4 = Number.isFinite(D.duration) ? " / " + D.duration.toFixed(2) + 's' : '';
  return D.paused ? "audio: siap" + val4 + " (readyState " + D.readyState + ')' + val3 + " - tekan Putar" : "audio: main @ " + D.currentTime.toFixed(2) + 's' + val4 + " (readyState " + D.readyState + ')' + val3;
}
function process21(a) {
  let trim = String(a || '').trim();
  if (!trim) return '';
  if (ye.has(trim)) return ye.get(trim);
  let res5 = process11(trim);
  if (res5) {
    let val3 = res5.src || res5.url;
    return ye.has(res5.name) || (Me.push({
      name: res5.name,
      src: val3
    }), ye.set(res5.name, val3)), val3;
  }
  if (/^(blob:|data:|https?:|\.\/|\/)/i.test(trim)) return trim;
  return /^[a-z][a-z0-9+.-]*:/i.test(trim) ? '' : Sn + encodeURIComponent(trim);
}
function compute18(a, b) {
  for (let [val3, val4] of ye) if (val4 === a) return val3;
  return b || String(a).split('/').pop();
}
function render18() {
  if (D) {
    try {
      D.pause();
    } catch {}
    D.removeAttribute("src");
    try {
      D.load();
    } catch {}
    D = null;
  }
  qe = false;
}
function bind9(a, b) {
  if (!a) {
    render18();
    return;
  }
  kt = a, sa = b || String(a).split('/').pop(), render18();
  let val3 = ++po;
  compute7("audio", "Memuat audio: " + sa);
  let audio = new Audio(a);
  audio.preload = "auto";
  let fn8 = () => {
    val3 === po && apply7("audio");
  };
  audio.addEventListener("loadeddata", fn8, {
    once: true
  }), audio.addEventListener("canplay", fn8, {
    once: true
  }), audio.addEventListener("error", fn8, {
    once: true
  }), setTimeout(fn8, 30000), audio.addEventListener("error", () => {
    D === audio && (fn8(), qe = true, handle9("[AUDIO] Gagal memuat \"" + sa + '\x22' + (audio.error ? " kode " + audio.error.code : '') + "; timeline jalan tanpa suara."));
  }), audio.addEventListener("canplaythrough", () => {
    D === audio && handle9("[AUDIO] Audio siap diputar.");
  }), audio.addEventListener("ended", () => {
    D === audio && (et || handle24(false));
  }), audio.addEventListener("loadedmetadata", () => {
    if (D !== audio) return;
    render9();
    let res5 = handle10(),
      val4 = audio.duration * 1000;
    if (!Number.isFinite(val4) || val4 <= 0) return;
    let val5 = val4 / res5;
    Math.abs(val4 - res5) > 100 ? (handle9("[SYNC] PERINGATAN: file audio " + (val4 / 1000).toFixed(2) + "s != audio project " + (res5 / 1000).toFixed(2) + "s (selisih " + ((val4 - res5) / 1000).toFixed(2) + "s)."), handle9("[SYNC] Beat tidak akan pernah pas kalau begini. Pakai audio asli dari AM, atau tekan tombol \"Cocokkan kecepatan audio ke project\" (kecepatan " + val5.toFixed(3) + "x).")) : handle9("[SYNC] Durasi audio cocok dengan project.");
  }), D = audio, D.load(), compute8(Q, true), process10(), render9(), handle9("[AUDIO] Sumber: " + new URL(a, location.href).href);
}
async function get19() {
  if (location.protocol === "file:") {
    handle9("Halaman ini harus dibuka lewat web server (bukan file://) karena fetch() diblokir. Jalankan \"npm start\" lalu buka http://localhost:3000/runtime/preset.html"), Ba.textContent = "Buka lewat http://, bukan file://";
    return;
  }
  compute7("boot", "Menyiapkan player…");
  try {
    let params = new URLSearchParams(location.search),
      val3 = params.get("alight") || params.get("url") || params.get("drive") || params.get("project") || params.get("xml") || params.get("preset");
    if (!val3 && /\/proyek\//.test(location.pathname)) {
      val2 = new Lt(re, handle9), val2.effectsEnabled = Ot.checked, val2.debugCanvas = Re, Ge = apply10(), qt = fetch("./effect-index.json").then(a => a.json()), compute19();
      handle9("[BOOT] Membuka proyek dari URL: " + location.pathname);
      return;
    }
    if (Tn && !val3) {
      val2 = new Lt(re, handle9), val2.effectsEnabled = Ot.checked, val2.debugCanvas = Re, Ge = apply10(), qt = fetch("./effect-index.json").then(a => a.json()), compute19(), handle29(true);
      return;
    }
    if (val3) {
      handle9("[BOOT] Deteksi query parameter (" + val3 + "), membatalkan muat default preset bawaan..."), val2 = new Lt(re, handle9), val2.effectsEnabled = Ot.checked, val2.debugCanvas = Re, Ge = apply10(), qt = fetch("./effect-index.json").then(a => a.json()), process19(), compute19();
      let val4 = /^https?:\/\//i.test(val3) || val3.length >= 25 && !val3.includes('.') ? val3 : "https://alight.link/" + val3;
      await window.AM.loadPreset(val4);
    } else await update22();
  } finally {
    apply7("boot");
  }
}
async function update22() {
  val2 = new Lt(re, handle9), val2.effectsEnabled = Ot.checked, val2.debugCanvas = Re, Ge = apply10(), qt = fetch("./effect-index.json").then(a => a.json()), pi = await (await fetch(ya)).text(), Kt = ya.split('/').pop(), val = update2(pi, Kt), await build15(), handle9("[MEDIA] " + ke.length + " gambar contoh di preset/: " + ke.join(', ')), bind8(), await handle21(), !ee.length && !bt && bind9(vt, vt.split('/').pop()), handle9("[SCENE] Siap. Tekan Putar. (" + val2.failedEffects.size + " efek dilewati)");
  try { build13(); } catch(e) {}
  let res5 = obj15();
  handle9("[EXPORT] WebCodecs: " + (res5.webcodecs ? "ada" : "TIDAK ada") + (res5.webcodecs ? '' : " -> ekspor pakai MediaRecorder real-time")), handle9("[EXPORT] Audio track (AAC): " + (res5.audioEncoder ? "siap" : "render audio lewat Mediabunny AAC")), Nt.textContent = res5.webcodecs ? "siap - ekspor MP4 H.264 + AAC" : "siap - browser ini tidak punya WebCodecs, fallback hanya WebM real-time", process19(), compute19();
}
var Il = 0,
  os = false;
function build19(a) {
  Il = a, os = false;
}
function handle24(a) {
  if (a && ge) {
    Ht = true, handle9("[LOAD] Tombol Putar masih terkunci sampai proses loading selesai.");
    return;
  }
  if (a && (!val || !val2)) {
    handle9("[LOAD] Player belum siap: scene/renderer belum selesai dibuat.");
    return;
  }
  if (a && apply17().length) {
    Ht = true, ct.has("video") || updateClock(apply17());
    return;
  }
  if (flag2 = a, a && setTimeout(() => {
    if (flag2) try {
      process18("play");
    } catch (val3) {
      handle9("[AUDIO][diag] error: " + (val3 && val3.message));
    }
  }, 900), wi.classList.toggle("is-playing", a), V = true, di.innerHTML = a ? ut.pause + "Jeda" : ut.play + "Putar", val2 && (a ? val2.playMedia(Q) : val2.pauseMedia()), !!val) {
    if (a) H >= val.totalTime - 5 && (H = 0), build19(H), handle12({
      force: true
    });else {
      for (let val3 of ee) try {
        val3.el.pause();
      } catch {}
      D && !qe && D.pause();
    }
  }
  if (typeof window.omOnPlayStateChanged === "function") window.omOnPlayStateChanged(flag2);
}
var To = 0;
async function process22(a) {
  if (!val || ge || (H = Math.max(0, Math.min(val.totalTime, a)), build19(H), handle12({
    force: true
  }), V = true, process16(), flag2 || !val2)) return;
  if (typeof window.omOnTimeUpdate === "function") window.omOnTimeUpdate(H, val.totalTime, val.fps || 30);
  let val3 = ++To,
    val4 = await val2.prepareMedia(H);
  val3 !== To || flag2 || val4 && val2.renderAt(H);
}
function compute19(a) {
  let val3 = ca ? Math.min(100, a - ca) : 0;
  if (ca = a, flag2 && val && (os = false, Eo = 0, H += val3 * (Q || 1), H >= val.totalTime && (H = et ? H % val.totalTime : val.totalTime, build19(H), et ? handle12({
    force: true
  }) : handle24(false)), flag2 && handle12()), !Rn) {
    let res5 = String(Math.round(H));
    Ee.value !== res5 && (Ee.value = res5, update8(Ee));
  }
  let val4 = 1000 / Ge,
    val5 = !!(val2 && val2.videoFramePending);
  if (val2 && !se && !ge && (flag2 || V || val5) && a - bo >= val4 - 1) {
    bo = a, V = false, val2 && typeof val2.consumeVideoFrame == "function" && val2.consumeVideoFrame();
    let now = performance.now();
    try {
      val2.renderAt(H);
      let val7 = val2.stats.layers + " layer - " + val2.stats.passes + " pass" + (val2.stats.videoPasses ? " - " + val2.stats.videoPasses + " video (" + val2.stats.videoUploads + " upload)" : '') + (val2.stats.videoAudioOnly ? " - " + val2.stats.videoAudioOnly + " audio-only" : '');
      Rt.textContent !== val7 && (Rt.textContent = val7), Rt.style.color !== "rgb(143, 216, 160)" && (Rt.style.color = "#8fd8a0");
    } catch (val7) {
      val7.message !== go && (go = val7.message, handle9("[ERROR] Render: " + val7.message), get7("Render gagal: " + val7.message)), Rt.textContent = val7.message.slice(0, 60), Rt.style.color = "#ff8888", handle24(false);
    }
    let val6 = performance.now() - now;
    for (it = it ? it * 0.8 + val6 * 0.2 : val6, It.push(a); It.length && a - It[0] > 1000;) It.shift();
    la = "fps " + It.length + " (target " + Ge + ") | frame " + it.toFixed(0) + "ms | budget " + val4.toFixed(0) + 'ms', render19(a, val4);
  }
  if (a - ko >= 250) {
    ko = a;
    let val6 = val ? val.totalTime : 0;
    Ac.textContent = (H / 1000).toFixed(2) + "s / " + (val6 / 1000).toFixed(2) + 's', Sc.textContent = handle23(), Bc.textContent = flag2 ? la + " | drift " + Eo.toFixed(0) + 'ms' : la, update17();
  }
  if ((flag2 || V) && typeof window.omOnTimeUpdate === "function") window.omOnTimeUpdate(H, val ? val.totalTime : 0, val ? val.fps || 30 : 30);
  (flag2 || V) && process16(), requestAnimationFrame(compute19);
}
var ma = [960, 640, 480, 360, 270];
function render19(a, b) {
  if (!Ic.checked || !val2 || a - yo < 2000 || it <= b * 1.25) return;
  let indexOf = ma.indexOf(val2.workHeight);
  if (indexOf < 0 || indexOf >= ma.length - 1) return;
  let val3 = ma[indexOf + 1];
  yo = a, it = 0, val2.setResolution(val3), ka.value = String(val3), Mi.textContent = val2.workWidth + 'x' + val2.workHeight + " (canvas " + re.width + 'x' + re.height + ')', getPos(), handle9("[PERF] Ngelag (frame " + it.toFixed(0) + "ms > budget " + b.toFixed(0) + "ms), kualitas diturunkan ke " + val3 + 'p.');
}
di.addEventListener("click", () => handle24(!flag2));
function apply20() {
  if (Dt.value !== "custom") return Number(Dt.value) || 30;
  let number = Number(Io.value);
  return !Number.isFinite(number) || number <= 0 ? 30 : Math.min(120, Math.max(1, number));
}
function get20() {
  return (uo ? uo.value : "h264") === "h265" ? "h265" : "h264";
}
var Pa = '';
function _l(a) {
  let max5 = Math.max(1, Math.round(Number(a) || 0)),
    val3 = val && val.height ? val.width / val.height : 1,
    arr2 = [],
    val4 = val2.gl;
  if (val4 && typeof val4.getParameter == "function") for (let val5 of ["MAX_TEXTURE_SIZE", "MAX_RENDERBUFFER_SIZE"]) {
    let val6 = val4[val5] !== void 0 ? val4.getParameter(val4[val5]) : 0;
    Number.isFinite(val6) && val6 > 0 && arr2.push(val6);
  }
  Pa = '';
  let fn8 = a2 => Math.round(a2 * Math.max(1, val3)),
    max52 = max5;
  if (arr2.length) {
    let min = Math.min(...arr2);
    fn8(max52) > min && (max52 = Math.max(180, Math.floor(min / Math.max(1, val3))), Pa = "GPU hanya mendukung sisi terpanjang " + min + 'px');
  }
  return max52 % 2 && (max52 -= 1), Math.max(180, max52);
}
function update23(a) {
  if (!Number.isFinite(a) || a < 0) return '-';
  let round = Math.round(a / 1000),
    floor = Math.floor(round / 60),
    val3 = round % 60;
  return floor ? floor + 'm ' + String(val3).padStart(2, '0') + 's' : val3 + 's';
}
var Dl = "▁▂▃▄▅▆▇█";
function join2(a) {
  if (!a.length) return '';
  let max5 = Math.max(...a),
    min = Math.min(...a),
    max6 = Math.max(1, max5 - min);
  return a.map(a2 => Dl[Math.min(7, Math.round((a2 - min) / max6 * 7))]).join('');
}
function handle25(a) {
  return a ? a < 1048576 ? (a / 1024).toFixed(0) + " KB" : (a / 1048576).toFixed(1) + " MB" : "0 MB";
}
function process23(a) {
  Nt.textContent = a;
}
async function compute20() {
  if (se || ge || !val2 || !val) return;
  se = true, De = false, ae = "running", pt = '', Ze.disabled = true, V = false, flag2 && handle24(false), D && !D.paused && D.pause(), mn.textContent = '', Ve && (URL.revokeObjectURL(Ve), Ve = null), compute7("export", "Mengekspor video…");
  let val3 = val2.workHeight,
    res5 = apply20(),
    val4 = Po.value,
    val5 = val && val.height ? val.width / val.height : 1,
    val6 = val5 < 1,
    val7 = val4 === "same" ? val3 : val6 ? Number(val4) / val5 : Number(val4),
    res6 = _l(val7);
  res6 !== val7 && handle9("[EXPORT] Resolusi diturunkan ke tinggi " + res6 + "px: " + Pa);
  let val8 = Number(Si.value) || 0.08,
    round = Math.round(res6 * val5),
    res7 = update19();
  handle9("[EXPORT][AUDIO] " + (res7 ? res7.length : 0) + " track suara dikumpulkan"), val2.exp && handle9("[EXPORT][EXP] EKSPERIMEN AKTIF: " + val2.exp.active.join(" | "));
  try {
    process18("export");
  } catch (val20) {
    handle9("[AUDIO][diag] error: " + (val20 && val20.message));
  }
  let val9 = !!res7 || !!D || !!kt;
  process23("memeriksa dukungan encoder perangkat…");
  let res8 = get20(),
    val10 = await handle6({
      width: round,
      height: res6,
      bitrate: 6000000,
      fps: res5,
      needAudio: val9,
      codec: res8
    });
  handle9("[EXPORT] Probe: mode=" + val10.mode + ", video.ok=" + val10.video.ok + (val10.video.reason ? ' (' + val10.video.reason + ')' : '') + ", audio.diminta=" + val9 + ", audio.ok=" + val10.audio.ok + (val10.audio.reason ? ' (' + val10.audio.reason + ')' : ''));
  let val11 = globalThis.AM_DISABLE_FFMPEG_FALLBACK !== true,
    flag3 = false,
    val12 = val9 && val10.audio.ok;
  if (res8 === "h265" && (handle9("[EXPORT] Codec H.265 dipilih: memakai FFmpeg WASM (fallback)."), flag3 = true), val10.mode === "none") {
    if (val11) handle9("[EXPORT] Tidak ada jalur ekspor primer (" + (val10.reason || "tidak didukung") + "); memakai FFmpeg WASM."), flag3 = true;else {
      let val20 = val10.reason || "perangkat ini tidak punya jalur ekspor yang didukung";
      handle9("[EXPORT] Tidak bisa mengekspor: " + val20), ae = "failed", pt = val20, process23("GAGAL: " + val20), get7("Ekspor tidak didukung di perangkat ini: " + val20), se = false, apply7("export"), Ze.disabled = false;
      return;
    }
  } else val10.mode !== "webcodecs" && val9 && val11 && (handle9("[EXPORT] WebCodecs tidak tersedia untuk audio; memakai FFmpeg WASM."), flag3 = true);
  if (val9 && !val10.audio.ok) {
    if (val11) handle9("[EXPORT] WebCodecs audio failed: " + (val10.audio.reason || "encoder audio tidak siap")), handle9("[EXPORT] Falling back to FFmpeg WASM"), val10.mode !== "webcodecs" && (flag3 = true), val12 = val9;else {
      let val20 = val10.audio.reason || "encoder audio tidak siap";
      if (handle9("[EXPORT] Audio diminta tapi tidak didukung: " + val20), !((await get16({
        intro: "Encoder audio (AAC) tidak didukung di perangkat ini. Video bisa tetap diekspor tanpa suara.",
        lines: [val20],
        canPartial: false
      })) === "noaudio")) {
        ae = "cancelled", pt = "dibatalkan user: audio tidak didukung", process23("dibatalkan: audio tidak didukung (" + val20 + ')'), handle9("[EXPORT] Dibatalkan user: audio tidak didukung."), se = false, apply7("export"), Ze.disabled = false;
        return;
      }
      val12 = false, process23("audio tidak didukung - ekspor tanpa audio");
    }
  }
  let ref24 = res7;
  if (val12) {
    process23("memeriksa file audio…");
    let val20 = res7 ? res7.map(a => ({
        url: a.url,
        label: a.label || "layer audio"
      })) : [{
        url: kt,
        label: "Audio project"
      }],
      obj23 = {
        ok: [],
        failed: []
      };
    try {
      obj23 = await ref14(val20, {
        sampleRate: 48000,
        onProgress: a => {
          a.message && process23(a.message);
        },
        isCancelled: () => De
      });
    } catch (val21) {
      handle9("[EXPORT][AUDIO] Preflight error (dilewati): " + (val21 && val21.message));
    }
    if (De) {
      ae = "cancelled", process23("dibatalkan saat memeriksa audio"), compute5(), se = false, apply7("export"), Ze.disabled = false;
      return;
    }
    if (obj23.failed.length) {
      let val21 = obj23.ok.length === 0;
      handle9("[EXPORT][AUDIO] Preflight: " + obj23.failed.length + " sumber gagal, " + obj23.ok.length + " ok");
      for (let val23 of obj23.failed) handle9("[EXPORT][AUDIO] Gagal: " + val23.label + ': ' + val23.reason);
      let val22 = await get16({
        intro: val21 ? "Semua sumber audio gagal di-decode di perangkat ini, jadi video akan tanpa suara kalau dilanjutkan. Belum ada frame yang dirender." : obj23.failed.length + " dari " + (obj23.failed.length + obj23.ok.length) + " sumber audio gagal di-decode. Belum ada frame yang dirender.",
        lines: obj23.failed.map(a => '• ' + a.label + ': ' + a.reason),
        canPartial: !val21
      });
      if (val22 === "cancel") {
        ae = "cancelled", pt = "dibatalkan user: audio gagal di-decode", process23("dibatalkan: audio gagal di-decode"), handle9("[EXPORT] Dibatalkan user: audio gagal di-decode."), compute5(), se = false, apply7("export"), Ze.disabled = false;
        return;
      }
      if (val22 === "noaudio" || val21) val12 = false, compute5(), process23("ekspor tanpa audio"), handle9("[EXPORT][AUDIO] User memilih ekspor tanpa audio.");else {
        let set = new Set(obj23.ok.map(a => a.url));
        ref24 = res7 && res7.filter(a => set.has(a.url)), handle9("[EXPORT][AUDIO] Lanjut dengan " + obj23.ok.length + " sumber; " + obj23.failed.length + " dilewati.");
      }
    }
  }
  handle9("[EXPORT] Mulai: " + round + 'x' + res6 + " @ " + res5 + "fps, codec " + res8.toUpperCase() + ", mode " + (flag3 ? "FFmpeg WASM (fallback)" : val10.mode === "webcodecs" ? "WebCodecs" : "MediaRecorder (real-time)")), val12 && Q !== 1 && handle9(tt.checked ? "[EXPORT] Kecepatan audio " + Q.toFixed(3) + "x: pitch di preview dipertahankan, tapi di file hasil ekspor ikut turun (belum ada time-stretch)." : "[EXPORT] Kecepatan audio " + Q.toFixed(3) + "x dipakai di track audio hasil ekspor."), val2.setResolution(res6), getPos();
  let val13 = val2.workWidth,
    val14 = val2.workHeight,
    min = Math.min(80000000, Math.round(val13 * val14 * res5 * val8)),
    val15 = (val.totalTime || 0) / 1000,
    max5 = Math.max(0, Number(document.getElementById("expStartSec")?.["value"]) || 0),
    number = Number(document.getElementById("expEndSec")?.["value"]),
    val16 = number >= val15 - 0.05 ? val15 : number,
    min2 = Math.min(val.totalTime, max5 * 1000),
    val17 = val16 <= 0 ? val.totalTime : Math.min(val.totalTime, Math.max(min2 + 100, val16 * 1000)),
    max6 = Math.max(100, val17 - min2),
    max7 = Math.max(1, Math.round(max6 / (1000 / res5)) + 1),
    arr2 = [];
  rt.value = 0, rt.max = max7;
  let now = performance.now(),
    val18 = val10.mode !== "webcodecs" && !flag3;
  val2.setMediaMode(val18 ? "preview" : "export");
  let val19 = val2.directVideoEnabled;
  val18 ? val2.playMedia(1) : val2.pauseMedia();
  try {
    let obj23 = {
        canvas: re,
        prepareFrame: val18 ? null : a => val2.prepareMedia(Math.min(a, val.totalTime)),
        renderFrame: a => val2.renderAt(Math.min(a, val.totalTime)),
        startMs: min2,
        endMs: val17,
        fps: res5,
        bitrate: min,
        codec: res8,
        forceFFmpeg: flag3,
        audio: val12 ? {
          tracks: ref24,
          url: ref24 ? '' : kt,
          rate: Q,
          offsetMs: lt,
          inTimeMs: build8(),
          sampleRate: (() => {
            let expAudioSr = document.getElementById("expAudioSr"),
              val23 = expAudioSr ? expAudioSr.value : "auto";
            return val23 === "auto" ? 44100 : Number(val23) || 44100;
          })(),
          bitrate: 128000
        } : null,
        isCancelled: () => De,
        onProgress: a => {
          let val23 = {
            prepare: "Menyiapkan proyek",
            assets: "Memuat aset",
            media: "Memuat media",
            mulai: "Mulai encoding",
            render: "Merender frame",
            encode: "Encoding video",
            audio: "Memproses audio",
            mux: "Menggabungkan (mux)",
            finalize: "Menyelesaikan file",
            fallback: "Fallback FFmpeg",
            selesai: "Selesai",
            batal: "Dibatalkan",
            gagal: "Gagal"
          }[a.phase] || a.phase;
          try {
            let pctCalc = a.total && a.frame ? Math.min(100, Math.round((a.frame / a.total) * 100)) : (a.phase === "selesai" ? 100 : 0);
            let etaCalc = a.avgMs && a.total && a.frame ? Math.max(0, a.avgMs * (a.total - a.frame)) : 0;
            window.dispatchEvent(new CustomEvent("am-export-progress", {
              detail: {
                phase: a.phase,
                frame: a.frame || 0,
                total: a.total || 0,
                pct: pctCalc,
                etaMs: etaCalc,
                avgMs: a.avgMs || 0,
                status: val23,
                message: a.message || ''
              }
            }));
          } catch(e){}
          if (a.phase !== "render" && render6("export", "Mengekspor video…", val23), a.phase === "prepare" || a.phase === "mux" || a.phase === "finalize" || a.phase === "encode") {
            a.message && handle9("[EXPORT] " + val23 + ': ' + a.message), process23('' + val23 + (a.message ? " - " + a.message : ''));
            return;
          }
          if (a.phase === "fallback") {
            let val24 = a.message || (a.stage ? '(' + a.stage + ')' : '');
            render6("export", "Mengekspor video…", '' + val23 + (val24 ? " - " + val24 : '')), a.stage === "ffmpeg-core" || a.stage === "ffmpeg-wasm" || a.stage === "encode-progress" || handle9("[EXPORT] " + (val24 || val23)), process23('' + val23 + (val24 ? " - " + val24 : ''));
            return;
          }
          if (a.phase === "mulai") {
            render6("export", "Mengekspor video…", "codec " + a.codec.toUpperCase() + " | " + a.total + " frame"), process23("codec " + a.codec.toUpperCase() + " | " + a.width + 'x' + a.height + " | " + (a.bitrate / 1000000).toFixed(1) + " Mbps | " + a.total + " frame");
            return;
          }
          if (a.phase === "render") {
            render6("export", "Mengekspor video…", "frame " + a.frame + '/' + a.total + ' (' + (a.frame / a.total * 100).toFixed(0) + '%)'), arr2.push(a.msPerFrame), arr2.length > 48 && arr2.shift(), rt.value = a.frame;
            let val24 = a.avgMs * (a.total - a.frame),
              val25 = a.frame / a.total * 100;
            process23("frame " + a.frame + '/' + a.total + ' (' + val25.toFixed(1) + "%)  " + a.msPerFrame.toFixed(1) + " ms/frame  | total " + (a.elapsedMs / 1000).toFixed(1) + "s  (avg " + a.avgMs.toFixed(1) + ", min " + a.minMs.toFixed(1) + ", max " + a.maxMs.toFixed(1) + ")\nrender " + a.renderFps.toFixed(1) + " fps | " + handle25(a.encodedBytes) + " | ETA " + (a.realtime ? "real-time" : update23(val24)) + '\x0a' + join2(arr2));
            return;
          }
          if (a.phase === "audio") {
            render6("export", "Menyiapkan track audio (AAC)…", a.stage || ''), (a.stage === "skip" || a.stage === "fallback" || a.stage === "gagal" || a.stage === "info") && handle9("[EXPORT][AUDIO] " + a.stage + ': ' + (a.message || a.error || ''));
            let val24 = a.total ? ' (' + ((a.frames || 0) / a.total * 100).toFixed(0) + '%)' : '',
              val25 = {
                prepare: "menyiapkan audio",
                decode: "membaca file audio",
                render: "memotong audio di grid waktu project",
                encode: "encode AAC",
                ok: "audio siap",
                gagal: "audio GAGAL"
              }[a.stage] || a.stage;
            process23("audio: " + val25 + val24 + (a.packets ? "  | " + a.packets + " paket" : '') + (a.stage === 'ok' ? "  | " + a.channels + "ch " + a.sampleRate + "Hz, " + a.seconds.toFixed(2) + "s, " + handle25(a.bytes) : '') + (a.message ? '\x0a' + a.message : ''));
            return;
          }
        }
      },
      val20;
    try {
      val20 = await res2(obj23);
    } catch (val23) {
      let flag4 = false;
      if (val23.audioFailure && !De && (flag4 = (await get16({
        intro: "Audio gagal diproses di tengah ekspor. Video bisa diulang tanpa suara.",
        lines: [val23.message],
        canPartial: false
      })) === "noaudio"), flag4) handle9("[EXPORT] Audio gagal; user memilih lanjut tanpa audio."), val12 = false, process23("audio gagal - melanjutkan tanpa audio"), val20 = await res2({
        ...obj23,
        audio: null,
        forceFFmpeg: false
      });else throw val23;
    }
    let val21 = performance.now() - now,
      val22 = (val.title || "preset").replace(/[^\w.-]+/g, '_') + '-' + val14 + 'p' + res5 + "fps.mp4";
    if (De || val20.status === "cancelled" || val20.cancelled) {
      ae = "cancelled", process23("dibatalkan di frame " + val20.frames + ' (' + update23(val21) + ')'), handle9("[EXPORT] Dibatalkan setelah " + val20.frames + " frame.");
      try { window.dispatchEvent(new CustomEvent("am-export-cancelled")); } catch(e){}
    } else {
      if (val20.status !== "success" || !val20.blob) throw new Error("Ekspor tidak selesai dengan benar (status: " + (val20.status || "tidak diketahui") + ').');
      {
        Ve = URL.createObjectURL(val20.blob);
        let linkEl = document.createElement('a');
        if (linkEl.href = Ve, linkEl.download = val22, linkEl.className = "btn primary block", linkEl.innerHTML = Pt("download", 'sm') + "<span></span>", linkEl.lastChild.textContent = "Unduh " + val22 + ' (' + handle25(val20.blob.size) + ')', mn.textContent = '', val20.audio) {
          let videoEl = document.createElement("video");
          videoEl.controls = true, videoEl.playsInline = true, videoEl.preload = "metadata", videoEl.load(), videoEl.addEventListener("loadedmetadata", () => {
            handle9("[PREVIEW] metadata: " + videoEl.videoWidth + 'x' + videoEl.videoHeight + ', ' + videoEl.duration.toFixed(2) + 's');
          }), videoEl.addEventListener("canplay", () => {
            handle9("[PREVIEW] canplay");
          }), videoEl.addEventListener("error", () => {
            let val24 = videoEl.error;
            handle9("[PREVIEW] ERROR code=" + val24?.["code"] + " message=" + (val24?.["message"] || '-'));
          }), videoEl.style.touchAction = "pan-y", videoEl.src = Ve;
          let divEl = document.createElement("div");
          divEl.className = "mono";
          let val23 = val20.codec === "h265" ? "H.265" : "H.264";
          divEl.textContent = "preview file hasil ekspor (MP4/" + val23 + " + AAC, " + val20.audio.channels + "ch " + val20.audio.sampleRate + "Hz)", mn.appendChild(videoEl), mn.appendChild(divEl);
        }
        mn.appendChild(linkEl), ae = "success", process23("selesai: " + val20.frames + " frame, " + handle25(val20.blob.size) + ', ' + update23(val21) + "\nfile: " + val20.width + 'x' + val20.height + " @ " + val20.fps + "fps, " + (val20.bitrate ? (val20.bitrate / 1000000).toFixed(1) + " Mbps" : '-') + " (diminta " + val13 + 'x' + val14 + ')' + (val20.profile ? "\nper frame: seek video " + val20.profile.prepare.toFixed(0) + " ms | render " + val20.profile.render.toFixed(0) + " | ambil+encode " + val20.profile.encode.toFixed(0) + " | antre " + val20.profile.queue.toFixed(0) : '') + ("\ntrack audio: " + (val20.audio ? "AAC " + val20.audio.channels + "ch " + val20.audio.sampleRate + 'Hz' : "tidak ada") + "\nrata-rata " + (val21 / val20.frames).toFixed(1) + " ms/frame (" + (val20.frames / (val21 / 1000)).toFixed(1) + " frame/detik saat ekspor)\n" + join2(arr2))), val20.profile && handle9("[EXPORT] Profil per frame (ms): " + JSON.stringify(val20.profile, (a, b) => typeof b == "number" ? Math.round(b) : b) + "; file " + val20.width + 'x' + val20.height), handle9("[EXPORT] Selesai: " + val20.frames + " frame, " + handle25(val20.blob.size) + ", codec " + val20.codec + ", mode " + val20.mode + ", audio " + (val20.audio ? "AAC" : "tidak ada") + ', ' + update23(val21) + '.');
        try {
          if (window.__AM_INTERNAL) {
            window.__AM_INTERNAL._lastExport = {
              blob: val20.blob,
              url: Ve,
              filename: val22,
              frames: val20.frames,
              width: val20.width,
              height: val20.height,
              fps: val20.fps,
              bitrate: val20.bitrate,
              codec: val20.codec,
              duration: (val?.totalTime || 0) / 1000
            };
          }
          window.dispatchEvent(new CustomEvent("am-export-complete", {
            detail: {
              blob: val20.blob,
              url: Ve,
              filename: val22,
              frames: val20.frames,
              width: val20.width,
              height: val20.height,
              fps: val20.fps,
              bitrate: val20.bitrate,
              codec: val20.codec,
              duration: (val?.totalTime || 0) / 1000
            }
          }));
        } catch(e){}
      }
    }
  } catch (val20) {
    ae = De ? "cancelled" : "failed", pt = val20.message, val20.audioFailure ? (process23("GAGAL (audio): " + val20.message), handle9("[EXPORT] Audio gagal -> ekspor dibatalkan: " + val20.message), get7("Audio diminta, tetapi gagal diproses. Ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.\n\n" + val20.message)) : De ? (process23("dibatalkan: " + val20.message), handle9("[EXPORT] Dibatalkan: " + val20.message)) : (process23("GAGAL: " + val20.message), handle9("[EXPORT] Gagal: " + val20.message), get7("Ekspor gagal: " + val20.message));
    try {
      window.dispatchEvent(new CustomEvent("am-export-error", { detail: { message: val20.message || String(val20) } }));
    } catch(e){}
  } finally {
    compute5(), se = false, apply7("export"), Ze.disabled = false, val2.directVideoEnabled = val19, val2.setMediaMode("preview"), val2.pauseMedia(), val2.setResolution(val3), getPos(), V = true, Mi.textContent = val2.workWidth + 'x' + val2.workHeight + " (canvas " + re.width + 'x' + re.height + ')';
  }
}
Bo.addEventListener("change", a => {
  let arr2 = [...a.target.files];
  if (a.target.value = '', !val2) {
    handle9("[IMPORT] Harap tunggu renderer selesai diinisialisasi.");
    return;
  }
  apply18(arr2).catch(a2 => handle9("[IMPORT] " + a2.message));
}), Nc.addEventListener("change", a => {
  let arr2 = [...a.target.files];
  a.target.value = '', get17(arr2).catch(a2 => handle9("[IMPORT] " + a2.message));
}), Ut.addEventListener("change", () => {
  render16(Number(Ut.value), []).catch(a => handle9("[IMPORT] " + a.message));
}), _c.addEventListener("click", () => {
  process20().catch(a => handle9("[IMPORT] " + a.message));
}), va.addEventListener("click", () => render17()), wa.addEventListener("click", () => apply19()), nt.addEventListener("change", () => apply19(nt.value)), Ma.addEventListener("click", () => get18()), Do.addEventListener("keydown", a => {
  a.key === "Enter" && get18();
}), document.getElementById("tl-bm").addEventListener("click", () => handle17()), document.getElementById("tl-bm-next").addEventListener("click", () => process15(1)), document.getElementById("tl-bm-prev").addEventListener("click", () => process15(-1)), Ta.addEventListener("click", () => build18()), Na.addEventListener("keydown", a => {
  a.key === "Enter" && build18();
});
function render20(a, b) {
  if (!a) return;
  let val3 = a.getAttribute("data-default") ?? b;
  a.value = String(val3 ?? a.min), a.dispatchEvent(new Event("input", {
    bubbles: true
  }));
}
document.querySelectorAll(".range-reset[data-reset]").forEach(a => {
  a.addEventListener("click", () => render20(document.getElementById(a.dataset.reset), a.dataset.default));
}), document.getElementById("seekReset").addEventListener("click", () => {
  process22(0), handle24(false);
});
var Ul = document.getElementById("expBitrateLabel");
function apply21() {
  let val3 = Number(Si.value) || 0.08,
    val4 = val3 <= 0.05 ? "Burik Enteng" : val3 <= 0.1 ? "Hemat" : val3 <= 0.2 ? "Rendah" : val3 <= 0.35 ? "Sedang" : val3 <= 0.5 ? "Lumayan" : val3 <= 0.75 ? "Jernih" : val3 <= 1 ? "Makan Memory" : val3 <= 1.25 ? "Boros Memory" : val3 <= 1.5 ? "Ketinggian" : val3 <= 2 ? "Ekstrem" : "File Jumbo";
  Ul.textContent = val4 + ' (' + val3.toFixed(2) + '×)';
}
Si.addEventListener("input", apply21), apply21();
var me = document.getElementById("expStartSec"),
  he = document.getElementById("expEndSec"),
  Ao = document.getElementById("expStartSecLabel"),
  Co = document.getElementById("expEndSecLabel");
function get21() {
  if (!val) return;
  let val3 = val.totalTime / 1000;
  me && (me.max = val3, me.step = Math.max(0.01, val3 / 1000).toFixed(3)), he && (he.max = val3, he.step = Math.max(0.01, val3 / 1000).toFixed(3), he.value = val3), update24();
}
function update24() {
  let val3 = val && val.totalTime / 1000 || 0,
    val4 = Number(me?.["value"]) || 0,
    val5 = Number(he?.["value"]) || val3;
  Ao && (Ao.textContent = val4.toFixed(1) + ' s'), Co && (Co.textContent = val5 >= val3 - 0.05 ? "full" : val5.toFixed(1) + ' s'), me && update8(me), he && update8(he);
}
me?.["addEventListener"]("input", () => {
  he && Number(me.value) >= Number(he.value) && (me.value = Math.max(0, Number(he.value) - 0.1)), update24();
}), he?.["addEventListener"]("input", () => {
  me && Number(he.value) <= Number(me.value) && (he.value = Math.min(Number(me.max) || 100, Number(me.value) + 0.1)), update24();
}), document.getElementById("expStartReset")?.["addEventListener"]("click", () => {
  me && (me.value = 0, update24());
}), document.getElementById("expEndReset")?.["addEventListener"]("click", () => {
  let val3 = val && val.totalTime / 1000 || 100;
  he && (he.value = val3, update24());
});
function build20(a) {
  val && process22(Math.max(0, Math.min(val.totalTime, H + a)));
}
var Hl = [["Spasi", "putar / jeda"], ["<- / ->", "mundur / maju 1 frame (Shift 1 detik, Ctrl 10 detik)"], ["Home / End", "ke awal / akhir"], ["+ / -", "zoom timeline"], ['L', "loop"], ['F', "gulir timeline ke playhead"], ['R', "reset posisi ke 0"], ['M', "bisukan suara layer"], ['B', "pasang / buang penanda (bookmark) di posisi ini"], ["N / Shift+N", "lompat ke penanda berikutnya / sebelumnya"]];
{
  let shortcutRows = document.getElementById("shortcutRows");
  shortcutRows && (shortcutRows.innerHTML = Hl.map(([a, a2]) => "<tr><td><kbd>" + te(a) + "</kbd></td><td>" + te(a2) + "</td></tr>").join(''));
}
function handle26(a) {
  if (a.ctrlKey || a.metaKey || a.altKey) return;
  let val3 = a.target,
    val4 = val3 && val3.tagName;
  if (["INPUT", "SELECT", "TEXTAREA", "DIALOG", "BUTTON"].includes(val4) || val3 && val3.isContentEditable || se || !val) return;
  let val5 = 1000 / (val.fps || 30),
    val6 = a.shiftKey ? 1000 : a.ctrlKey || a.metaKey ? 10000 : val5;
  switch (a.key) {
    case ' ':
    case "Spacebar":
      a.preventDefault(), handle24(!flag2);
      break;
    case "ArrowLeft":
      a.preventDefault(), handle24(false), build20(-val6);
      break;
    case "ArrowRight":
      a.preventDefault(), handle24(false), build20(val6);
      break;
    case "Home":
      a.preventDefault(), build20(-H);
      break;
    case "End":
      a.preventDefault(), process22(val.totalTime);
      break;
    case '+':
    case '=':
      a.preventDefault(), get11(je * 1.5, true);
      break;
    case '-':
    case '_':
      a.preventDefault(), get11(je / 1.5, true);
      break;
    case 'l':
    case 'L':
      a.preventDefault(), ai.click();
      break;
    case 'b':
    case 'B':
      handle17();
      break;
    case 'n':
    case 'N':
      process15(a.shiftKey ? -1 : 1);
      break;
    case 'f':
    case 'F':
      a.preventDefault(), Bn = false, build13(true);
      break;
    case 'r':
    case 'R':
      a.preventDefault(), handle24(false), process22(0);
      break;
    case 'm':
    case 'M':
      {
        let videoAudioMute = document.getElementById("videoAudioMute");
        videoAudioMute && (a.preventDefault(), videoAudioMute.checked = !videoAudioMute.checked, videoAudioMute.dispatchEvent(new Event("change", {
          bubbles: true
        })));
        break;
      }
    default:
      break;
  }
}
window.addEventListener("keydown", handle26), Ze.addEventListener("click", () => compute20()), Ea.addEventListener("click", () => {
  De = true;
}), Dt.addEventListener("change", () => {
  Pc.style.display = Dt.value === "custom" ? '' : "none", Dt.value === "custom" && (Io.value = String(apply20()));
}), jt.addEventListener("input", () => compute8(Number(jt.value), true)), jt.addEventListener("change", () => compute8(Number(jt.value), false)), tt.addEventListener("change", () => compute8(Q, false)), document.getElementById("videoAudioMute")?.["addEventListener"]("change", a => {
  build16(), handle9("[AUDIO] Suara video layer: " + (a.target.checked ? "Unmuted (suara video aktif)" : "Muted (di-bisu)") + (bt ? " - suara project tetap dari layer video" : ''));
}), Fc.addEventListener("click", () => {
  if (!D || !Number.isFinite(D.duration) || D.duration <= 0) {
    handle9("[SYNC] Durasi file audio belum terbaca; tunggu audio siap dulu.");
    return;
  }
  let res5 = handle10(),
    val3 = D.duration * 1000;
  compute8(val3 / res5, true), render9(), handle9("[SYNC] Dicocokkan: file " + (val3 / 1000).toFixed(2) + "s -> project " + (res5 / 1000).toFixed(2) + "s, kecepatan audio " + Q.toFixed(3) + 'x');
}), lo.addEventListener("input", () => {
  lt = Number(lo.value), Rc.textContent = '' + (lt > 0 ? '+' : '') + lt + " ms", process10(), build19(H), V = true;
}), document.getElementById("restart").addEventListener("click", () => {
  process22(0);
}), ai.addEventListener("click", () => {
  et = !et, ai.classList.toggle('on', et), ai.title = et ? "Ulangi otomatis: nyala" : "Ulangi otomatis: mati", Oc.textContent = et ? "Loop" : "Loop mati";
}), Ee.addEventListener("pointerdown", () => {
  Rn = true;
}), Ee.addEventListener("pointerup", () => {
  Rn = false;
}), Ee.addEventListener("pointercancel", () => {
  Rn = false;
}), window.addEventListener("pointerup", () => {
  Rn = false;
}), Ee.addEventListener("input", () => {
  process22(Number(Ee.value));
}), gt.addEventListener("input", () => {
  val2.mediaScale = Number(gt.value), Cc.textContent = Number(gt.value).toFixed(2) + 'x', V = true;
}), si.addEventListener("change", () => {
  val2.sizeScale = si.value === "auto" ? val2.autoSizeScale : Number(si.value), handle9("[SCENE] Ukuran kotak layer: x" + val2.sizeScale + (val2.sizeScale === 2 ? " -> size XML dikali 2, jadi layer yang size-nya setengah layar akan menutupi seluruh layar (efek tile/mirror jadi tidak kelihatan)." : " -> size XML dipakai apa adanya, jadi kotak layer setengah layar kalau size = setengah comp (efek tile/mirror kelihatan).") + " Kalau hasilnya tidak sama dengan AM, tukar pilihannya."), V = true;
}), document.getElementById("debugModeToggle")?.["addEventListener"]("change", a => {
  if (val2) {
    if (val2.debugMode = a.target.checked, !a.target.checked && Re) {
      let ctx = Re.getContext('2d');
      ctx && ctx.clearRect(0, 0, Re.width, Re.height);
    }
    V = true, handle9("[DEBUG] Mode Debug Visual: " + (val2.debugMode ? "AKTIF (border hijau/merah)" : "NONAKTIF"));
  }
});
function process24(a) {
  Ge = apply10(), Gt.value === "custom" && !a && (Ti.value = String(Ge)), it = 0, It.length = 0, handle9("[PERF] Target FPS: " + Ge + (Gt.value === "custom" ? " (custom)" : ''));
}
Gt.addEventListener("change", () => {
  $c.style.display = Gt.value === "custom" ? '' : "none", process24(false);
}), Ti.addEventListener("input", () => {
  Ge = apply10();
}), Ti.addEventListener("change", () => process24(true)), Ot.addEventListener("change", () => {
  val2.effectsEnabled = Ot.checked, handle9("[PERF] Rantai efek: " + (Ot.checked ? 'ON' : "OFF")), V = true;
});
var oe = document.getElementById("debugModeToggle");
{
  let debugModeToggle2 = document.getElementById("debugModeToggle2");
  debugModeToggle2 && oe && (debugModeToggle2.addEventListener("change", () => {
    oe.checked = debugModeToggle2.checked, oe.dispatchEvent(new Event("change"));
  }), oe.addEventListener("change", () => {
    debugModeToggle2.checked = oe.checked;
  }));
}
function compute21() {
  return !!(oe && oe.checked);
}
var st = document.getElementById("debugOverlay"),
  pn = document.getElementById("dbgContent");
document.getElementById("dbgCloseBtn")?.["addEventListener"]("click", () => {
  oe && (oe.checked = false), st && (st.style.display = "none");
});
function _t(a) {
  if (!oe || !oe.checked || !st || !pn) {
    st && (st.style.display = "none");
    return;
  }
  if (st.style.display = "block", !a || !val2) {
    pn.innerHTML = "<div>Pilih layer pada timeline untuk inspect efek & transform.</div>";
    return;
  }
  let val3, val4;
  try {
    let max5 = Math.max(0, H - (a.ce || 0)),
      x = val2.X(a, max5);
    val3 = val2.te(a, x ?? 0, max5 / 1000);
    let se2 = val2.se(a, a.N || val);
    val4 = val2.fe(a, se2);
  } catch (val12) {
    pn.innerHTML = "<div style=\"color:#ff8a8a;\">Gagal baca state layer: " + te(String(val12.message || val12)) + "</div>";
    return;
  }
  let val5 = val3.transform?.["location"] || {
      x: 0,
      y: 0
    },
    val6 = val3.transform?.["scale"] || {
      x: 1,
      y: 1
    },
    val7 = val3.transform?.["angle"] ?? 0,
    val8 = val3.alpha ?? 1,
    val9 = val4?.[0] ?? '?',
    val10 = val4?.[1] ?? '?',
    val11 = "<div style=\"border-bottom:1px solid rgba(255,255,255,0.15); padding-bottom:4px;\">\n        <strong style=\"color:var(--accent);\">" + te(a.label || a.id) + "</strong> (" + te(a.tag || "layer") + ")\n        <br><span style=\"color:#aaa;\">Ukuran Content:</span> " + val9 + 'x' + val10 + " px\n        <br><span style=\"color:#aaa;\">Opacity:</span> " + (val8 * 100).toFixed(0) + "%\n        <br><span style=\"color:#aaa;\">Posisi:</span> (" + val5.x.toFixed(1) + ', ' + val5.y.toFixed(1) + ") | Rotasi: " + val7.toFixed(1) + "°\n        <br><span style=\"color:#aaa;\">Skala:</span> (" + val6.x.toFixed(2) + ', ' + val6.y.toFixed(2) + ")\n    </div>";
  val11 += "<div style=\"font-weight:bold; margin-top:4px; color:#a793ff;\">Rantai Efek & Status:</div>", !a.effects || !a.effects.length ? val11 += "<div style=\"color:#888;\">(Layer ini tidak memiliki efek)</div>" : a.effects.forEach((a2, b) => {
    let get23 = Vt.get(a2.id),
      val12 = a2.disabled || a2.hidden === true || a2.hidden === "true",
      val13 = get23 && get23.name || a2.id;
    val11 += "<div style=\"background:rgba(255,255,255,0.06); padding:4px 6px; border-radius:4px; margin-top:2px; display:flex; justify-content:space-between; align-items:center;\">\n                <div>\n                    <span style=\"color:" + (val12 ? "#ff8a8a" : "#79dc98") + ";\">" + (val12 ? "OFF" : 'ON') + "</span>\n                    <strong>#" + (b + 1) + ' ' + te(val13) + "</strong>\n                </div>\n                <button type=\"button\" class=\"btn sm dbg-fx-btn\" data-fx-idx=\"" + b + "\" style=\"min-height:22px; padding:0 6px; font-size:10px;\">" + (val12 ? "Aktifkan" : "Matikan") + "</button>\n            </div>";
  }), pn.innerHTML = val11, pn.querySelectorAll(".dbg-fx-btn").forEach(a2 => {
    a2.addEventListener("click", a3 => {
      let number = Number(a3.target.dataset.fxIdx);
      if (a.effects && a.effects[number]) {
        let val12 = a.effects[number].disabled || a.effects[number].hidden === true || a.effects[number].hidden === "true";
        a.effects[number].disabled = !val12, a.effects[number].hidden = !val12, V = true, _t(a), bind6(a, Ya || 0, a.ce || 0);
      }
    });
  });
}
oe?.["addEventListener"]("change", () => {
  if (handle9("[DEBUG] Mode Debug Visual & Inspector: " + (oe.checked ? 'ON' : "OFF")), val2 && (val2.debugMode = oe.checked), !oe.checked && Re) {
    let ctx = Re.getContext('2d');
    ctx && ctx.clearRect(0, 0, Re.width, Re.height);
  }
  V = true, bn ? (_t(bn), bind6(bn, Ya, bn.ce || 0)) : st && (st.style.display = oe.checked ? "block" : "none");
}), ka.addEventListener("change", () => {
  val2.setResolution(Number(ka.value)), Mi.textContent = val2.workWidth + 'x' + val2.workHeight + " (canvas " + re.width + 'x' + re.height + ')', getPos(), V = true;
});
var Lo = document.getElementById("engineHint"),
  pa = document.getElementById("engineRows"),
  rs = [{
    key: "directVideoEnabled",
    label: "Video lewat tekstur GPU",
    hint: "Mati = paksa kanvas 2D (fallback)",
    kind: "bool",
    def: true,
    get: a => a.directVideoEnabled,
    set: (a, b) => {
      a.directVideoEnabled = b;
    }
  }, {
    key: "force2DSubScene",
    label: "Paksa embedScene lewat kanvas 2D",
    kind: "bool",
    def: false,
    get: a => a.force2DSubScene,
    set: (a, b) => {
      a.force2DSubScene = b;
    }
  }, {
    key: "effectsEnabled",
    label: "Jalankan efek shader",
    kind: "bool",
    def: true,
    get: a => a.effectsEnabled,
    set: (a, b) => {
      a.effectsEnabled = b;
    }
  }, {
    key: "overscanMax",
    label: "Batas overscan efek",
    hint: "0-2; makin besar makin boros",
    kind: "num",
    min: 0,
    max: 2,
    step: 0.05,
    def: 0.5,
    get: a => a.overscanMax,
    set: (a, b) => {
      a.overscanMax = b;
    }
  }, {
    key: "mediaScale",
    label: "Skala media global",
    kind: "num",
    min: 0.1,
    max: 4,
    step: 0.05,
    def: 1,
    get: a => a.mediaScale,
    set: (a, b) => {
      a.mediaScale = b;
    }
  }, {
    key: "videoDriftMs",
    label: "Koreksi drift video (ms)",
    kind: "num",
    min: 10,
    max: 2000,
    step: 10,
    def: 300,
    get: a => a.videoDriftMs,
    set: (a, b) => {
      a.videoDriftMs = b;
    }
  }, {
    key: "targetBudgetMB",
    label: "Batas cache FBO (MB)",
    kind: "num",
    min: 32,
    max: 1024,
    step: 16,
    def: 192,
    get: a => Math.round((a.targetBudget || 0) / 1048576),
    set: (a, b) => {
      a.targetBudget = b * 1048576;
    }
  }, {
    key: "forceWebGL1",
    label: "Paksa WebGL1 (GLSL ES 1.00)",
    kind: "bool",
    store: "am.forceWebGL1",
    def: false,
    reload: true
  }, {
    key: "engineAntialias",
    label: "Antialias kanvas",
    kind: "bool",
    store: "am.engineAntialias",
    def: false,
    reload: true
  }, {
    key: "engineOpaque",
    label: "Kanvas opaque (tanpa alpha)",
    kind: "bool",
    store: "am.engineOpaque",
    def: false,
    reload: true
  }, {
    key: "enginePower",
    label: "Power preference GPU",
    kind: "select",
    store: "am.enginePower",
    options: ["high-performance", "low-power", "default"],
    def: "high-performance",
    reload: true
  }];
function render21(a) {
  try {
    return localStorage.getItem(a.store);
  } catch {
    return null;
  }
}
function apply22(a, b) {
  try {
    localStorage.setItem(a.store, b);
  } catch {}
}
function get22(a) {
  if (a.store) {
    let res5 = render21(a);
    return res5 === null ? a.def : a.kind === "bool" ? res5 === '1' : res5;
  }
  return val2 ? a.get(val2) : a.def;
}
function bind10() {
  if (pa) {
    pa.innerHTML = '';
    for (let val3 of rs) {
      let labelEl = document.createElement("label");
      labelEl.className = val3.kind === "bool" ? "check" : "field";
      let val4;
      if (val3.kind === "select") {
        val4 = document.createElement("select");
        for (let val5 of val3.options) {
          let optionEl = document.createElement("option");
          optionEl.value = val5, optionEl.textContent = val5, val4.appendChild(optionEl);
        }
      } else val4 = document.createElement("input"), val4.type = val3.kind === "bool" ? "checkbox" : "number", val3.kind === "num" && (val4.inputMode = "numeric", val4.min = String(val3.min), val4.max = String(val3.max), val4.step = String(val3.step));
      val4.id = "eng-" + val3.key;
      let spanEl = document.createElement("span");
      spanEl.innerHTML = "<b>" + te(val3.label) + (val3.reload ? " <small>(perlu muat ulang)</small>" : '') + "</b>" + (val3.hint ? "<small>" + te(val3.hint) + "</small>" : ''), val3.kind === "bool" && labelEl.appendChild(val4), labelEl.appendChild(spanEl), val3.kind !== "bool" && labelEl.appendChild(val4), val4.addEventListener("change", () => build21(val3, val4)), pa.appendChild(labelEl);
    }
  }
}
function build21(a, b) {
  if (a.store) {
    let val4 = a.kind === "bool" ? b.checked : null;
    apply22(a, a.kind === "bool" ? val4 ? '1' : '0' : b.value), handle9("[ENGINE] " + a.label + ': ' + (a.kind === "bool" ? val4 ? 'ON' : "OFF" : b.value) + (a.reload ? " (muat ulang halaman untuk menerapkan)" : ''));
    return;
  }
  if (!val2) return;
  let val3 = a.kind === "bool" ? b.checked : Number(b.value);
  a.kind === "num" && (Number.isFinite(val3) || (val3 = a.def), val3 = Math.max(a.min, Math.min(a.max, val3)), b.value = String(val3)), a.set(val2, val3), a.key === "mediaScale" && typeof gt !== 'undefined' && gt && (gt.value = String(val3), update8(gt)), handle9("[ENGINE] " + a.label + ': ' + (a.kind === "bool" ? val3 ? 'ON' : "OFF" : val3)), handle27(), V = true;
}
function handle27() {
  !Lo || !val2 || (Lo.textContent = "WebGL" + val2.webglVersion + " - efek " + (val2.effectsEnabled ? 'ON' : "OFF") + " - video " + (val2.directVideoEnabled ? "tekstur GPU" : "kanvas 2D (fallback)") + " - embedScene " + (val2.force2DSubScene ? "kanvas 2D (fallback)" : "GPU") + " - overscan " + val2.overscanMax + " - media " + val2.mediaScale + "x - drift " + val2.videoDriftMs + "ms - cache FBO " + Math.round((val2.targetBudget || 0) / 1048576) + " MB" + (val2.exp ? " - EKSPERIMEN: " + val2.exp.active.length : ''));
}
function process25() {
  for (let val3 of rs) {
    let element = document.getElementById("eng-" + val3.key);
    if (!element) continue;
    let res5 = get22(val3);
    val3.kind === "bool" ? element.checked = !!res5 : element.value = String(res5);
  }
  handle27(), typeof build22 == "function" && build22();
}
document.getElementById("engineReset")?.["addEventListener"]("click", () => {
  for (let val3 of rs) val3.store ? apply22(val3, val3.kind === "bool" ? val3.def ? '1' : '0' : val3.def) : val2 && val3.set(val2, val3.def);
  process25(), handle9("[ENGINE] Konfigurasi renderer dikembalikan ke bawaan."), V = true;
});
var ga = document.getElementById("expRows"),
  ba = document.getElementById("expCats"),
  Fo = document.getElementById("expHint"),
  xi = document.getElementById("exp-enabled"),
  jl = {
    identical: "identik",
    edges: "beda di tepi",
    visible: "tampilan berubah"
  };
function compute22() {
  build4(le), val2 && val2.setExperimental(handle4(le)), V = true, render22(), handle27();
}
function render22() {
  if (!Fo) return;
  let val3 = val2 && val2.exp;
  Fo.textContent = val3 ? "EKSPERIMEN AKTIF: " + val3.active.join(" | ") + " - efek dilewati: " + (val2.W ? val2.W.skipped : 0) : "Eksperimen mati (perilaku normal)";
}
function bind11() {
  if (ga) {
    ga.innerHTML = '';
    for (let val3 of Vi) {
      let labelEl = document.createElement("label");
      labelEl.className = val3.kind === "bool" ? "check" : "field";
      let val4;
      if (val3.kind === "select") {
        val4 = document.createElement("select");
        for (let val5 of val3.options) {
          let optionEl = document.createElement("option");
          optionEl.value = val5, optionEl.textContent = val5, val4.appendChild(optionEl);
        }
      } else val4 = document.createElement("input"), val4.type = val3.kind === "bool" ? "checkbox" : "number", val3.kind === "num" && (val4.inputMode = "decimal", val4.min = String(val3.min), val4.max = String(val3.max), val4.step = String(val3.step));
      val4.id = "exp-" + val3.key;
      let spanEl = document.createElement("span");
      spanEl.innerHTML = "<b>" + te(val3.label) + " <small>[" + te(jl[val3.fidelity] || val3.fidelity) + "]</small></b>" + (val3.hint ? "<small>" + te(val3.hint) + "</small>" : ''), val3.kind === "bool" && labelEl.appendChild(val4), labelEl.appendChild(spanEl), val3.kind !== "bool" && labelEl.appendChild(val4), val4.addEventListener("change", () => {
        if (val3.kind === "bool") le[val3.key] = val4.checked;else {
          if (val3.kind === "num") {
            let number = Number(val4.value);
            Number.isFinite(number) || (number = $t[val3.key]), number = Math.max(val3.min, Math.min(val3.max, number)), val4.value = String(number), le[val3.key] = number;
          } else le[val3.key] = val4.value;
        }
        compute22();
      }), ga.appendChild(labelEl);
    }
  }
}
function ref22() {
  let obj23 = {};
  if (val2 && val2.programs) for (let val3 of val2.programs.values()) {
    let val4 = val3.definition && val3.definition.category || "other";
    obj23[val4] = (obj23[val4] || 0) + 1;
  }
  return obj23;
}
function bind12() {
  if (!ba) return;
  let res5 = ref22();
  ba.innerHTML = '';
  for (let val3 of _s) {
    let labelEl = document.createElement("label");
    labelEl.className = "check";
    let inputEl = document.createElement("input");
    inputEl.type = "checkbox", inputEl.id = "exp-cat-" + val3, inputEl.checked = le.categorySet.includes(val3), inputEl.addEventListener("change", () => {
      let set = new Set(le.categorySet);
      inputEl.checked ? set.add(val3) : set.delete(val3), le.categorySet = [...set], compute22();
    });
    let spanEl = document.createElement("span"),
      val4 = val3 === "matte" || val3 === "opacity" ? " <small>(ubah komposisi)</small>" : '';
    spanEl.innerHTML = "<b>" + te(val3) + ' (' + (res5[val3] || 0) + ")</b>" + val4, labelEl.appendChild(inputEl), labelEl.appendChild(spanEl), ba.appendChild(labelEl);
  }
}
function build22() {
  xi && (xi.checked = !!le.enabled);
  for (let val3 of Vi) {
    let element = document.getElementById("exp-" + val3.key);
    element && (val3.kind === "bool" ? element.checked = !!le[val3.key] : element.value = String(le[val3.key]));
  }
  bind12(), render22();
}
xi?.["addEventListener"]("change", () => {
  le.enabled = xi.checked, compute22();
});
for (let [val3, val4] of [["expPresetAman", "aman"], ["expPresetCepat", "cepat"], ["expPresetEkstrem", "ekstrem"], ["expPresetProfil", "profil"]]) document.getElementById(val3)?.["addEventListener"]("click", () => {
  let val5 = Os[val4];
  le = {
    ...$t,
    ...val5,
    categorySet: [...(val5.categorySet || [])],
    enabled: true
  }, build22(), compute22(), handle9("[EXP] Preset " + val4 + " diterapkan.");
});
document.getElementById("expReset")?.["addEventListener"]("click", () => {
  le = {
    ...$t,
    categorySet: []
  }, build22(), compute22(), handle9("[EXP] Eksperimen direset (mati).");
}), document.getElementById("expProfReset")?.["addEventListener"]("click", () => {
  val2 && val2.resetProfile(), handle9("[EXP] Profil direset.");
}), document.getElementById("expProfCopy")?.["addEventListener"]("click", async () => {
  let val3 = val2 ? val2.profileSummary() : null;
  if (!val3) {
    handle9("[EXP] Belum ada profil: aktifkan Profiler lalu putar/ekspor beberapa frame.");
    return;
  }
  let stringify = JSON.stringify(val3, null, 2);
  try {
    await navigator.clipboard.writeText(stringify), handle9("[EXP] Profil disalin ke clipboard.");
  } catch {
    handle9("[EXP] Clipboard ditolak, profil:\n" + stringify);
  }
}), bind10(), bind11(), build22(), bind7(), document.addEventListener("input", a => {
  a.target && a.target.type === "range" && update8(a.target);
}), document.querySelectorAll("input[type=range]").forEach(update8);
var vr = document.getElementById("settingsDlg");
function some(a) {
  return document.cookie.split('; ').some(a2 => a2.startsWith(a + '='));
}
function process26(a, b, c) {
  document.cookie = encodeURIComponent(a) + '=' + encodeURIComponent(b) + "; Max-Age=" + c + "; Path=/; SameSite=Lax";
}
function bind13() {
  let modeToggleBtn = document.getElementById("modeToggleBtn"),
    simpleHint = document.getElementById("simpleHint"),
    simpleHintClose = document.getElementById("simpleHintClose");
  if (!modeToggleBtn || !simpleHint || document.documentElement.classList.contains("simple")) return;
  let str = "am_simple_hint_seen",
    fn8 = () => {
      simpleHint.hidden = true, process26(str, '1', 3600 * 24 * 365);
    };
  some(str) || (simpleHint.hidden = false), simpleHintClose?.["addEventListener"]("click", a => {
    a.stopPropagation(), fn8();
  }), modeToggleBtn.addEventListener("click", () => {
    fn8(), build24(true);
  });
}
document.getElementById("openSettings").addEventListener("click", () => {
  process25(), vr.showModal();
}), bind13();
for (let val3 of document.querySelectorAll("dialog")) val3.addEventListener("click", a => {
  a.target === val3 && val3.close();
}), val3.querySelectorAll("[data-close]").forEach(a => a.addEventListener("click", () => val3.close()));
document.getElementById("lightbox").addEventListener("close", () => {
  document.getElementById("lightboxBody").innerHTML = '';
}), document.getElementById("hdrOpen").addEventListener("click", () => Bo.click()), wi.addEventListener("click", a => {
  a.target.closest("#stageBusy, .stage-btn") || handle24(!flag2);
}), document.getElementById("stageBtnSize").addEventListener("click", a => {
  a.stopPropagation(), document.body.classList.toggle("stage-big");
}), typeof ResizeObserver == "function" && new ResizeObserver(() => getPos()).observe(wi);
var vn = 0;
function replaceMediaForLayer(a, file2) {
  if (!a || !file2) return Promise.resolve(false);
  const snap0 = sceneSnapshot ? sceneSnapshot() : null;
  const uniqueId = Date.now().toString(36) + "_" + Math.floor(Math.random() * 1e5);
  const cleanBase = (file2.name || "media").replace(/[^a-zA-Z0-9._-]/g, "_");
  const uniqueName = uniqueId + "_" + cleanBase;
  let url2 = URL.createObjectURL(file2),
    newUri2 = "am:user:" + uniqueId,
    isVid2 = /^video\//.test(file2.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(file2.name);

  Et.set(uniqueName, {
    name: uniqueName,
    src: url2
  });
  if (!ce.some(x => x.name === uniqueName)) ce.push(Et.get(uniqueName));
  if (!ke.includes(uniqueName)) ke.push(uniqueName);
  Y.set(newUri2, uniqueName);

  if (!val.media) val.media = [];
  val.media.push({
    uri: newUri2,
    type: file2.type || (isVid2 ? "video/mp4" : "image/png"),
    filename: uniqueName,
    title: file2.name,
    duration: 0,
    width: 0,
    height: 0,
    orientation: 0
  });

  const targetLayers = [];
  if (a.tag === "embedScene" && a.scene && a.scene.layers) {
    for (const sub of a.scene.layers) {
      if (sub.fillType === "media" || sub.fillImage || sub.fillVideo) {
        targetLayers.push(sub);
      }
    }
  } else {
    targetLayers.push(a);
  }

  for (const l of targetLayers) {
    l.fillType = "media";
    if (isVid2) {
      l.fillVideo = newUri2;
      l.fillImage = '';
    } else {
      l.fillImage = newUri2;
      l.fillVideo = '';
    }
    l.mediaUrl = url2;
    if (l.sourceXml) {
      if (/\sfillImage="[^"]*"/.test(l.sourceXml)) l.sourceXml = l.sourceXml.replace(/\sfillImage="[^"]*"/g, ` fillImage="${newUri2}"`);
      if (/\sfillVideo="[^"]*"/.test(l.sourceXml)) l.sourceXml = l.sourceXml.replace(/\sfillVideo="[^"]*"/g, ` fillVideo="${newUri2}"`);
    }
  }

  return apply11(uniqueName).then(() => {
    val2.setImages(get10());
    V = true;
    compute10();
    bind8();
    if (snap0 && pushUndo) pushUndo(snap0);
    handle9("[REPLACE] Layer \"" + (a.label || a.id) + "\" diganti: " + file2.name);
    omUploadFile(file2, uniqueName).then(up => {
      if (!up) return;
      omUploads = omUploads.filter(x => x.uri !== newUri2);
      omUploads.push({
        uri: newUri2,
        name: uniqueName,
        file: up.name,
        url: up.url
      });
      const ent = Et.get(uniqueName);
      ent && (ent.src = up.url);
      val2.setImages(get10());
      omScheduleSave();
    }).catch(() => {});
    return true;
  }).catch(a3 => {
    handle9("[REPLACE] " + a3.message);
    return false;
  });
}
var ctxTarget = null,
  ctxMenu = null,
  ctxInput = null;
function closeLayerCtx() {
  ctxMenu && (ctxMenu.remove(), ctxMenu = null), ctxTarget = null;
}
function cloneLayerSafe(layer) {
  try {
    return structuredClone(layer);
  } catch (e) {
    return JSON.parse(JSON.stringify(layer));
  }
}
function splitLayerAt(layer) {
  const ids = omMulti.size ? omMultiIds() : [];
  const targets = ids.length ? ids.map(id => omResolveLayer(id)).filter(Boolean) : [layer || omLayerCur()].filter(Boolean);
  if (!targets.length) return handle9("[EDIT] split: pilih layer terlebih dahulu");
  const snap = sceneSnapshot();
  let count = 0;
  let lastCopy = null;
  for (const l of targets) {
    const arr = findParentArray(l);
    if (!arr) continue;
    const s = l.startTime || 0,
      e = l.endTime != null ? l.endTime : (val ? val.totalTime : 0),
      t = H;
    if (t <= s + 50 || t >= e - 50) continue;
    const copy = cloneLayerSafe(l);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    copy.startTime = t;
    l.endTime = t;
    const cut = t - s;
    if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
      copy.inTime = (l.inTime || 0) + cut;
      l.outTime = (l.inTime || 0) + cut;
    }
    const i = arr.indexOf(l);
    if (i >= 0) {
      arr.splice(i + 1, 0, copy);
      count++;
      lastCopy = copy;
    }
  }
  if (!count) return handle9("[EDIT] split: geser playhead dulu ke dalam layer (±50ms dari ujung)");
  pushUndo(snap), V = true;
  handle9("[EDIT] Split " + count + " layer di " + Math.round(H) + " ms");
  bind4(), val2 && val2.renderAt(H);
  if (lastCopy) apply13(lastCopy);
}
function duplicateLayer(layer) {
  const ids = omMulti.size ? omMultiIds() : [];
  const targets = ids.length ? ids.map(id => omResolveLayer(id)).filter(Boolean) : [layer || omLayerCur()].filter(Boolean);
  if (!targets.length) return;
  const snap = sceneSnapshot();
  const newLayers = [];
  targets.forEach(target => {
    const arr = findParentArray(target);
    if (!arr) return;
    const copy = cloneLayerSafe(target);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const i = arr.indexOf(target);
    i >= 0 ? arr.splice(i + 1, 0, copy) : arr.push(copy);
    newLayers.push(copy);
  });
  if (!newLayers.length) return;
  pushUndo(snap), V = true;
  handle9(newLayers.length === 1 ? "Duplikat 1 lapisan" : `Duplikat ${newLayers.length} lapisan`);
  bind4(), val2 && val2.renderAt(H);
  if (newLayers.length === 1) {
    apply13(newLayers[0]);
  } else {
    omMulti.clear();
    newLayers.forEach(l => omMulti.add(l.id));
    omMultiRefresh();
  }
  omScheduleSave();
  return newLayers;
}
function omCopyLayers(layers) {
  const ids = omMulti.size ? omMultiIds() : [];
  const targets = (layers && layers.length) ? layers : (ids.length ? ids.map(id => omResolveLayer(id)).filter(Boolean) : [omLayerCur()].filter(Boolean));
  if (!targets.length) return [];
  window.__omClipboardLayers = targets.map(l => cloneLayerSafe(l));
  const count = window.__omClipboardLayers.length;
  handle9(count === 1 ? "1 Lapisan disalin ke papan klip" : `${count} Lapisan disalin ke papan klip`);
  return window.__omClipboardLayers;
}
function omPasteLayers() {
  if (!window.__omClipboardLayers || !window.__omClipboardLayers.length) return;
  const arr = (val && val.layers) || [];
  if (!arr) return;
  const snap = sceneSnapshot();
  const minStart = Math.min(...window.__omClipboardLayers.map(l => l.startTime || 0));
  const offset = H - minStart;
  const newLayers = [];
  window.__omClipboardLayers.forEach(orig => {
    const copy = cloneLayerSafe(orig);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const dur = (copy.endTime != null ? copy.endTime : (val ? val.totalTime : 0)) - (copy.startTime || 0);
    copy.startTime = Math.max(0, (copy.startTime || 0) + offset);
    copy.endTime = copy.startTime + Math.max(100, dur);
    arr.push(copy);
    newLayers.push(copy);
  });
  pushUndo(snap), V = true;
  bind4(), val2 && val2.renderAt(H);
  if (newLayers.length === 1) {
    apply13(newLayers[0]);
  } else if (newLayers.length > 1) {
    omMulti.clear();
    newLayers.forEach(l => omMulti.add(l.id));
    omMultiRefresh();
  }
  handle9(newLayers.length === 1 ? "1 Lapisan ditempel" : `${newLayers.length} Lapisan ditempel`);
  omScheduleSave();
  return newLayers;
}
function omCopyStyle(layer) {
  const target = layer || omLayerCur();
  if (!target) return;
  window.__omClipboardStyle = {
    sourceId: target.id,
    sourceLabel: target.label || target.id,
    colorFill: {
      fillColor: target.fillColor,
      fillType: target.fillType,
      fillImage: target.fillImage,
      fillVideo: target.fillVideo,
      gradient: target.gradient ? cloneLayerSafe(target.gradient) : null,
      src: target.src
    },
    borderShadow: {
      strokeEnabled: target.strokeEnabled,
      strokeColor: target.strokeColor,
      strokeWidth: target.strokeWidth,
      strokeCap: target.strokeCap,
      strokeJoin: target.strokeJoin,
      strokePosition: target.strokePosition,
      strokeAlign: target.strokeAlign,
      strokeDash: target.strokeDash,
      shadowEnabled: target.shadowEnabled,
      shadowColor: target.shadowColor,
      shadowRadius: target.shadowRadius,
      shadowX: target.shadowX,
      shadowY: target.shadowY,
      shadowAlpha: target.shadowAlpha,
      border: target.border ? cloneLayerSafe(target.border) : null,
      shadow: target.shadow ? cloneLayerSafe(target.shadow) : null
    },
    blendingOpacity: {
      opacity: target.opacity != null ? target.opacity : 1,
      blendMode: target.blendMode || "normal",
      maskType: target.maskType
    },
    moveTransform: {
      transform: target.transform ? cloneLayerSafe(target.transform) : null,
      location: target.location ? cloneLayerSafe(target.location) : null,
      scale: target.scale ? cloneLayerSafe(target.scale) : null,
      rotation: target.rotation != null ? target.rotation : null,
      skew: target.skew != null ? target.skew : null,
      pivot: target.pivot ? cloneLayerSafe(target.pivot) : null
    },
    text: target.text != null ? {
      text: target.text,
      fontFamily: target.fontFamily,
      fontSize: target.fontSize,
      textAlign: target.textAlign,
      textColor: target.textColor,
      lineHeight: target.lineHeight,
      letterSpacing: target.letterSpacing
    } : null,
    effects: Array.isArray(target.effects) ? cloneLayerSafe(target.effects) : (target.visualEffects ? cloneLayerSafe(target.visualEffects) : []),
    speed: target.speed != null ? target.speed : (target.timeScale != null ? target.timeScale : 1.0)
  };
  handle9("Gaya lapisan disalin");
  return window.__omClipboardStyle;
}
function omPasteStyle(options = {}) {
  if (!window.__omClipboardStyle) {
    handle9("Belum ada gaya lapisan yang disalin");
    return;
  }
  const targets = omMulti.size ? omMultiIds().map(omResolveLayer).filter(Boolean) : [omLayerCur()].filter(Boolean);
  if (!targets.length) {
    handle9("Pilih layer tujuan terlebih dahulu");
    return;
  }
  const style = window.__omClipboardStyle;
  const snap = sceneSnapshot();
  targets.forEach(layer => {
    if (options.colorFill !== false && style.colorFill) {
      if (style.colorFill.fillColor !== undefined) layer.fillColor = style.colorFill.fillColor;
      if (style.colorFill.fillType !== undefined) layer.fillType = style.colorFill.fillType;
      if (style.colorFill.fillImage !== undefined) layer.fillImage = style.colorFill.fillImage;
      if (style.colorFill.fillVideo !== undefined) layer.fillVideo = style.colorFill.fillVideo;
      if (style.colorFill.gradient) layer.gradient = cloneLayerSafe(style.colorFill.gradient);
      if (style.colorFill.src !== undefined) layer.src = style.colorFill.src;
    }
    if (options.borderShadow !== false && style.borderShadow) {
      Object.assign(layer, cloneLayerSafe(style.borderShadow));
    }
    if (options.blendingOpacity !== false && style.blendingOpacity) {
      if (style.blendingOpacity.opacity !== undefined) layer.opacity = style.blendingOpacity.opacity;
      if (style.blendingOpacity.blendMode !== undefined) layer.blendMode = style.blendingOpacity.blendMode;
      if (style.blendingOpacity.maskType !== undefined) layer.maskType = style.blendingOpacity.maskType;
    }
    if (options.moveTransform !== false && style.moveTransform) {
      if (style.moveTransform.transform) layer.transform = cloneLayerSafe(style.moveTransform.transform);
      if (style.moveTransform.location) layer.location = cloneLayerSafe(style.moveTransform.location);
      if (style.moveTransform.scale) layer.scale = cloneLayerSafe(style.moveTransform.scale);
      if (style.moveTransform.rotation !== null) layer.rotation = style.moveTransform.rotation;
      if (style.moveTransform.skew !== null) layer.skew = style.moveTransform.skew;
      if (style.moveTransform.pivot) layer.pivot = cloneLayerSafe(style.moveTransform.pivot);
    }
    if (options.text !== false && style.text && (layer.text != null || layer.type === 'text')) {
      if (style.text.fontFamily) layer.fontFamily = style.text.fontFamily;
      if (style.text.fontSize) layer.fontSize = style.text.fontSize;
      if (style.text.textAlign) layer.textAlign = style.text.textAlign;
      if (style.text.textColor) layer.textColor = style.text.textColor;
      if (style.text.lineHeight) layer.lineHeight = style.text.lineHeight;
      if (style.text.letterSpacing) layer.letterSpacing = style.text.letterSpacing;
    }
    if (options.effects !== false && style.effects) {
      layer.effects = cloneLayerSafe(style.effects);
      if (layer.visualEffects) layer.visualEffects = cloneLayerSafe(style.effects);
    }
    if (options.speed !== false && style.speed != null) {
      layer.speed = style.speed;
      layer.timeScale = style.speed;
    }
  });
  pushUndo(snap), V = true;
  bind4(), val2 && val2.renderAt(H);
  handle9("Gaya lapisan ditempel");
  omScheduleSave();
}
function omMultiSelectAll() {
  const currentLayers = (val && val.layers) || [];
  omMulti.clear();
  currentLayers.forEach(l => {
    if (l && l.id) omMulti.add(l.id);
  });
  omMultiRefresh();
}
function deleteLayer(layer) {
  const arr = findParentArray(layer);
  if (!arr) return;
  const i = arr.indexOf(layer);
  if (i < 0) return;
  const snap = sceneSnapshot();
  arr.splice(i, 1), pushUndo(snap), V = true;
  handle9("[EDIT] Hapus layer \"" + (layer.label || layer.id) + "\"");
  try { render8(); } catch(e){}
  bind4(), val2 && val2.renderAt(H);
}
function openLayerCtx(a, x2, y2) {
  closeLayerCtx(), ctxTarget = a;
  let menu = document.createElement("div");
  menu.className = "tl-ctx", menu.style.left = Math.max(4, Math.min(x2, innerWidth - 220)) + 'px', menu.style.top = Math.max(4, Math.min(y2, innerHeight - 220)) + 'px';
  const add = (label, fn) => {
    const b = document.createElement("button");
    b.type = "button", b.textContent = label;
    b.addEventListener("click", () => {
      closeLayerCtx();
      try { fn(); } catch (e) { handle9("[EDIT] " + e.message); }
    });
    menu.appendChild(b);
  };
  if (a.fillType === "media") add("Ganti foto/video…", () => {
    ctxInput || (ctxInput = document.createElement("input"), ctxInput.type = "file", ctxInput.accept = "image/*,video/*", ctxInput.classList.add("tl-ctx-input"), ctxInput.style.display = "none", ctxInput.addEventListener("change", () => {
      let f = ctxInput.files && ctxInput.files[0];
      if (f) replaceMediaForLayer(a, f).then(() => ctxInput.value = '');
    }), document.body.appendChild(ctxInput));
    ctxTarget = a, ctxInput.click();
  });
  add("Split di playhead", () => splitLayerAt(a));
  add("Duplikat layer", () => duplicateLayer(a));
  add("Hapus layer", () => deleteLayer(a));
  if (get13(a)) add("Buka grup", () => compute13(a));
  if (Te.length) add("Kembali ke grup induk", () => render13());
  if (!get13(a) && !Te.length) add("Masukkan ke grup…", () => {
    const groups = [];
    omWalkScenes(val, sc => {
      (sc.layers || []).forEach(l => {
        if (l.tag === "embedScene") groups.push(l);
      });
    });
    if (!groups.length) return handle9("[GRUP] belum ada grup untuk dimasukkan");
    const dlg = document.createElement("div");
    dlg.id = "om-move-group-back";
    dlg.style.cssText = "position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
    dlg.innerHTML = '<div class="om-dialog" style="max-width:320px;width:100%"><h2>Masukkan ke grup</h2><label class="field">Pilih grup<select id="om-move-grp"></select></label><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn" type="button" id="om-move-cancel">Batal</button><button class="btn primary" type="button" id="om-move-ok">Masukkan</button></div></div>';
    document.body.appendChild(dlg);
    const sel = dlg.querySelector("#om-move-grp");
    groups.forEach((g, i) => { const o = document.createElement("option"); o.value = g.id || String(i); o.textContent = g.label || g.id || ("Grup " + (i+1)); sel.appendChild(o); });
    dlg.querySelector("#om-move-cancel").addEventListener("click", () => dlg.remove());
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.remove(); });
    dlg.querySelector("#om-move-ok").addEventListener("click", () => {
      const gid = sel.value;
      const g = groups.find(x => x.id === gid) || groups[Number(gid)] || groups[0];
      if (!g || !g.scene || !Array.isArray(g.scene.layers)) return dlg.remove();
      const snap = sceneSnapshot();
      const par = findParentArray(a);
      if (par) { const idx = par.indexOf(a); if (idx >= 0) par.splice(idx, 1); }
      g.scene.layers.push(a);
      pushUndo(snap), V = true;
      dlg.remove();
      handle9("[GRUP] " + (a.label || a.id) + " dimasukkan ke grup");
      omHandle21InContext().then(() => val2 && val2.renderAt(H));
    });
  });
  document.body.appendChild(menu), ctxMenu = menu, setTimeout(() => {
    let once = ev => {
      if (ev && ev.target && ctxMenu && ctxMenu.contains(ev.target)) return;
      closeLayerCtx(), window.removeEventListener("pointerdown", once), window.removeEventListener("scroll", once, true), window.removeEventListener("contextmenu", once);
    };
    window.addEventListener("pointerdown", once), window.addEventListener("scroll", once, true), window.addEventListener("contextmenu", once);
  }, 0);
}
(function injectFeatureStyles() {
  if (document.getElementById("om-feature-style")) return;
  const s = document.createElement("style");
  s.id = "om-feature-style";
  s.textContent = `
.tl-track.tl-drop { outline: 2px dashed var(--accent); outline-offset: -2px; border-radius: 8px; box-shadow: inset 0 0 0 999px rgba(31,200,238,.08); }
.tl-ctx { position: fixed; z-index: 9999; background: var(--card); border: 1px solid var(--line2); border-radius: 10px; padding: 4px; box-shadow: 0 8px 24px rgba(0,0,0,.5); min-width: 200px; }
.tl-ctx button { display: block; width: 100%; text-align: left; background: none; border: 0; color: var(--text); padding: 8px 10px; border-radius: 6px; cursor: pointer; font-size: 13px; }
.tl-ctx button:hover { background: var(--card2); color: var(--accent); }
.tl-edge { position: absolute; top: 0; bottom: 0; width: 9px; cursor: col-resize; touch-action: none; z-index: 3; }
.tl-edge-l { left: 0; }
.tl-edge-r { right: 0; }
.tl-edge:hover, .tl-edge:active { background: rgba(31,200,238,.4); }
.tl-track.tl-reorder { outline: 2px dashed var(--accent); outline-offset: -2px; opacity: .92; box-shadow: 0 6px 18px rgba(0,0,0,.45); }
.tl-block { cursor: move; touch-action: none; }
.tl-label { cursor: grab; touch-action: none; }
.tl-label:active { cursor: grabbing; }`;
  document.head.appendChild(s);
})();
(function omStyles() {
  const s = document.getElementById("om-feature-style");
  if (!s) return;
  s.textContent += `
#om-landing { position: fixed; inset: 0; z-index: 100000; background: linear-gradient(160deg,#090a0e,#121524 60%,#0b1418); display: flex; align-items: center; justify-content: center; }
.om-card { text-align: center; padding: 36px; max-width: 420px; }
.om-logo { font-size: 2.1rem; font-weight: 700; letter-spacing: .5px; background: linear-gradient(90deg,#1fc8ee,#a793ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.om-sub { color: var(--muted); margin: 10px 0 26px; font-size: .9rem; }
.om-btn { display: block; width: 100%; padding: 13px; border: 0; border-radius: 12px; font-weight: 700; font-size: 1rem; cursor: pointer; }
.om-btn.primary { background: var(--accent); color: var(--accent-ink); }
#om-dialog-back { position: fixed; inset: 0; z-index: 100001; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; padding: 16px; }
.om-dialog { width: 100%; max-width: 460px; max-height: 88vh; overflow: auto; background: var(--panel); border: 1px solid var(--line2); border-radius: 16px; padding: 18px; }
.om-dialog h2 { font-size: 1.05rem; margin-bottom: 14px; }
.om-field { margin-bottom: 14px; }
.om-field > label { display: block; font-size: .78rem; color: var(--muted); margin-bottom: 6px; }
.om-row { display: flex; gap: 6px; align-items: center; }
.om-row input[type="text"], .om-row input[type="number"] { flex: 1; min-width: 0; background: var(--card); border: 1px solid var(--line2); border-radius: 9px; color: var(--text); padding: 9px 10px; }
.om-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.om-chip { padding: 7px 11px; border-radius: 9px; border: 1px solid var(--line2); background: var(--card); color: var(--text); font-size: .78rem; cursor: pointer; }
.om-chip.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; font-weight: 700; }
.om-sw { width: 34px; height: 34px; border-radius: 9px; border: 2px solid var(--line2); cursor: pointer; padding: 0; }
.om-sw.on { border-color: #fff; outline: 2px solid var(--accent); }
.iconbtn { border: 1px solid var(--line2); background: var(--card); color: var(--text); border-radius: 9px; width: 36px; height: 36px; cursor: pointer; flex: none; }
.iconbtn.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; }
.om-sizeinfo { font-size: .8rem; color: var(--muted); margin-top: 8px; }
.om-sizeinfo b { color: var(--text); }
#om-add-menu { position: fixed; z-index: 9999; background: var(--panel); border: 1px solid var(--line2); border-radius: 14px; box-shadow: 0 12px 34px rgba(0,0,0,.5); padding: 10px; width: 330px; max-height: 72vh; overflow: auto; }
#om-add-menu h4 { font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: 10px 2px 6px; }
.om-shapes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.om-shapes button { padding: 8px 3px; font-size: .68rem; }
.om-items { display: flex; flex-direction: column; gap: 6px; }
.om-items button { text-align: left; padding: 9px 10px; }
.om-recent { margin-top: 22px; text-align: left; max-height: 32vh; overflow: auto; }
.om-recent h4 { font-size: .72rem; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 0 0 8px; }
.om-recent button { width: 100%; text-align: left; margin-bottom: 6px; }`;
})();
(function bindTimelineWheelZoom() {
  const wrap = document.getElementById("timeline-wrap");
  if (!wrap || wrap.__zoomWheel) return;
  wrap.__zoomWheel = true;
  wrap.addEventListener("wheel", e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    get11(je * (e.deltaY < 0 ? 1.25 : 0.8), true);
  }, { passive: false });
})();
function omId() {
  return "om" + Math.random().toString(36).slice(2, 9);
}
function omMeta() {
  const ctx = typeof obj21 === "function" ? obj21() : null;
  const sc = ctx && ctx.scene || null;
  return {
    w: Math.round(sc && sc.width || val && val.width || 1080),
    h: Math.round(sc && sc.height || val && val.height || 1920),
    total: Math.round(sc && sc.totalTime || val && val.totalTime || 10000),
    fps: Math.round(sc && sc.fps || val && val.fps || 30)
  };
}
function omCurrentLayers() {
  const ctx = typeof obj21 === "function" ? obj21() : null;
  if (ctx && ctx.scene && Array.isArray(ctx.scene.layers)) return ctx.scene.layers;
  return val ? val.layers : [];
}
function omCurrentScene() {
  const ctx = typeof obj21 === "function" ? obj21() : null;
  return ctx && ctx.scene && Array.isArray(ctx.scene.layers) ? ctx.scene : val;
}
async function omHandle21InContext() {
  const teSave = Te.slice(), ieSave = new Set(Ie);
  await handle21();
  if (teSave.length) {
    Te = teSave, Ie = ieSave, handle18();
  }
}
function omWalkScenes(sc, cb) {
  if (!sc) return;
  cb(sc);
  (sc.layers || []).forEach(l => {
    l.scene && omWalkScenes(l.scene, cb);
    (l.children || []).forEach(ch => {
      ch.scene && omWalkScenes(ch.scene, cb);
    });
  });
}
function omTransformXml(cx, cy, scale) {
  return '<transform><location value="' + cx + ',' + cy + ',0" /><scale value="' + scale + ',' + scale + '" /><rotation value="0" /><opacity value="1" /></transform>';
}
function omParseLayer(xml) {
  try {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    if (!doc.documentElement || doc.querySelector("parsererror")) return null;
    return ref8(doc.documentElement);
  } catch (e) {
    return null;
  }
}
async function omAddLayer(layer, label) {
  if (!val) return handle9("[EDIT] belum ada proyek");
  if (!layer) return handle9("[EDIT] gagal membuat layer");
  const snap = sceneSnapshot();
  omCurrentLayers().push(layer), pushUndo(snap), V = true;
  handle9("[EDIT] Tambah layer \"" + (layer.label || label || layer.id) + "\"" + (Te.length ? " (di dalam grup)" : ""));
  await omHandle21InContext();
  return layer;
}
function omAddShape(key) {
  const m = omMeta(), s = Math.round(Math.min(m.w, m.h) * 0.6), label = OM_SHAPES[key] || key;
  const xml = '<shape id="' + omId() + '" label="' + label + '" startTime="0" endTime="' + m.total + '" fillType="color" s="' + key + '"><property name="size" type="vec2" value="' + s + ',' + s + '" /><fillColor value="#ff3366ff" />' + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</shape>';
  return omAddLayer(omParseLayer(xml), label);
}
function omAddText() {
  const m = omMeta();
  const xml = '<text id="' + omId() + '" label="Teks" startTime="0" endTime="' + m.total + '" size="' + Math.round(Math.min(m.w, m.h) * 0.12) + '" align="center"><content>Teks</content><fillColor value="#ffffffff" />' + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</text>';
  return omAddLayer(omParseLayer(xml), "Teks");
}
function omAddSimple(tag, label, child) {
  const m = omMeta();
  const xml = '<' + tag + ' id="' + omId() + '" label="' + label + '" startTime="0" endTime="' + m.total + '">' + (child || '') + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</' + tag + '>';
  return omAddLayer(omParseLayer(xml), label);
}
function omAddCamera() {
  const m = omMeta();
  const fov = 60;
  const wh = val2 && val2.workHeight ? val2.workHeight : m.h;
  const val9 = wh / m.h;
  const Z = +(wh / (2 * Math.tan(fov * Math.PI / 360))).toFixed(2);
  const X = +(m.w / 2 * val9).toFixed(2);
  const Y = +(m.h / 2 * val9).toFixed(2);
  const xml = '<camera id="' + omId() + '" label="Kamera" type="perspective" startTime="0" endTime="' + m.total + '"><fov value="' + fov + '" /><transform><location value="' + X + ',' + Y + ',' + Z + '" /><scale value="1,1" /><rotation value="0" /></transform><focus-blur enabled="false"><distance value="' + Z + '" /><depth-of-field value="100" /><strength value="0.5" /></focus-blur><fog enabled="false"><color value="#ffffffff" /><near-z value="0" /><far-z value="' + Math.round(Z * 1.5) + '" /></fog></camera>';
  const layer = omParseLayer(xml);
  if (!layer) return omAddLayer(layer, "Kamera");
  layer.fillType = "none";
  layer.opaque = false;
  layer.cameraType = "perspective";
  layer.fov = 60;
  layer.cameraZoom = parseFloat(Z) || 500;
  layer.focusBlur = { enabled: false, distance: parseFloat(Z) || 500, depthOfField: 100, strength: 0.5 };
  layer.fog = { enabled: false, color: [1, 1, 1, 1], nearZ: 0, farZ: Math.round((parseFloat(Z) || 500) * 1.5) };
  return omAddLayer(layer, "Kamera");
}
function omAddNull() {
  return omAddSimple("nullobj", "Objek Null");
}
function omAddGroup() {
  const m = omMeta();
  const inner = '<scene title="Grup" width="' + m.w + '" height="' + m.h + '" exportWidth="' + m.w + '" exportHeight="' + m.h + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + m.total + '" fps="' + m.fps + '"></scene>';
  return omAddSimple("embedScene", "Grup", inner);
}
async function omAddMediaFile(file) {
  if (!val) return;
  const m = omMeta(), isVid = /^video\//.test(file.type || '');
  const uri = "am:user:" + Date.now() + ":" + Math.floor(Math.random() * 1e5);
  const up = await omUploadFile(file);
  const srcUrl = up ? up.url : URL.createObjectURL(file);
  if (up) omUploads.push({
    uri,
    name: file.name,
    file: up.name,
    url: up.url
  });
  Et.set(file.name, {
    name: file.name,
    src: srcUrl
  }), ce.push(Et.get(file.name)), ke.includes(file.name) || ke.push(file.name), Y.set(uri, file.name), val.media.push({
    uri,
    type: file.type || "image/png",
    filename: file.name,
    title: file.name,
    duration: 0,
    width: 0,
    height: 0,
    orientation: 0
  });
  const s = Math.round(Math.min(m.w, m.h) * 0.7);
  const xml = '<shape id="' + omId() + '" label="' + file.name + '" startTime="0" endTime="' + m.total + '" fillType="media" fillImage="' + uri + '" mediaFillMode="' + (isVid ? "fit" : "fill") + '" s=".rect"><property name="size" type="vec2" value="' + s + ',' + s + '" />' + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</shape>';
  const layer = omParseLayer(xml);
  if (!layer) return handle9("[EDIT] gagal membuat layer media");
  try {
    await apply11(file.name);
  } catch {}
  await omAddLayer(layer, file.name);
}
async function omAddAudioFile(file) {
  if (!val) return;
  const m = omMeta(), src = URL.createObjectURL(file);
  const layer = omParseLayer('<audio id="' + omId() + '" label="' + file.name + '" startTime="0" endTime="' + m.total + '" src="' + src + '" />');
  if (!layer) return handle9("[EDIT] gagal menambah audio");
  const sc = omCurrentScene();
  if (!Array.isArray(sc.audio)) sc.audio = [];
  const snap = sceneSnapshot();
  const entry = {
    id: layer.id,
    label: file.name,
    src: src,
    startTime: 0,
    endTime: m.total,
    inTime: 0,
    outTime: 0
  };
  omCurrentLayers().push(layer), sc.audio.push(entry), sc !== val && val.audio.push({ ...entry }), pushUndo(snap), V = true;
  handle9("[EDIT] Tambah audio \"" + file.name + "\"" + (Te.length ? " (di dalam grup)" : ""));
  await omHandle21InContext();
  omUploadFile(file).then(up => {
    if (!up) return;
    omUploads.push({
      kind: "audio",
      layerId: layer.id,
      name: file.name,
      file: up.name,
      url: up.url
    });
    omWalkScenes(val, s => {
      (s.layers || []).forEach(l => {
        if (l.id === layer.id) l.src = up.url;
      });
      (s.audio || []).forEach(e => {
        if (e.id === layer.id) e.src = up.url;
      });
    }), omScheduleSave();
  }).catch(() => {});
}
async function omAddElementFile(file) {
  try {
    const text = await file.text();
    const doc = new DOMParser().parseFromString(text, "text/xml");
    if (!doc.documentElement || doc.querySelector("parsererror")) throw new Error("XML tidak valid");
    const sc = handle(doc.documentElement);
    const m = omMeta();
    const wrapper = omParseLayer('<embedScene id="' + omId() + '" label="' + (sc.title || file.name) + '" startTime="0" endTime="' + m.total + '">' + omTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</embedScene>');
    if (!wrapper) throw new Error("gagal memuat elemen");
    wrapper.scene = sc, await omAddLayer(wrapper, sc.title || file.name);
  } catch (e) {
    handle9("[EDIT] Elemen gagal: " + e.message);
  }
}
let omAddMenu = null;
function omCloseAddMenu() {
  omAddMenu && (omAddMenu.remove(), omAddMenu = null);
}
function omPickInput(cls, accept, cb) {
  let inp = document.querySelector("input.om-" + cls);
  if (!inp) {
    inp = document.createElement("input");
    inp.type = "file", inp.accept = accept, inp.className = "om-" + cls, inp.style.display = "none";
    document.body.appendChild(inp);
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      inp.value = "";
      if (f) cb(f);
    });
  }
  inp.click();
}
function omOpenAddMenu(btn) {
  omCloseAddMenu();
  const menu = document.createElement("div");
  menu.id = "om-add-menu";
  menu.innerHTML = '<h4>Bentuk</h4><div class="om-shapes"></div><h4>Lapisan</h4><div class="om-items"></div>';
  const shapes = menu.querySelector(".om-shapes");
  Object.keys(OM_SHAPES).forEach(key => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = OM_SHAPES[key];
    b.addEventListener("click", () => {
      omCloseAddMenu(), omAddShape(key);
    });
    shapes.appendChild(b);
  });
  const items = menu.querySelector(".om-items");
  const item = (label, fn) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = label;
    b.addEventListener("click", () => {
      omCloseAddMenu(), fn();
    });
    items.appendChild(b);
  };
  item("Teks", () => omAddText());
  item("Media (Gambar / Video)", () => omPickInput("media", "image/*,video/*", f => omAddMediaFile(f)));
  item("Audio / Musik", () => omPickInput("audio", "audio/*", f => omAddAudioFile(f)));
  item("Kamera", () => omAddCamera());
  item("Null Object", () => omAddNull());
  item("Grup Kosong", () => omAddGroup());
  item("Elemen / Proyek (XML)", () => omPickInput("elem", ".xml,text/xml", f => omAddElementFile(f)));
  document.body.appendChild(menu);
  const r = btn.getBoundingClientRect();
  menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 344)) + 'px';
  menu.style.top = Math.max(4, Math.min(r.bottom + 6, innerHeight - 430)) + 'px';
  omAddMenu = menu;
  setTimeout(() => {
    const once = e => {
      if (e && e.target && menu.contains(e.target)) return;
      omCloseAddMenu(), window.removeEventListener("pointerdown", once);
    };
    window.addEventListener("pointerdown", once);
  }, 0);
}
window.omInitAddButton = function omInitAddButton() {
  const bar = document.querySelector("#pane-layer .tl-toolbar");
  if (!bar || document.getElementById("om-add")) return;
  const b = document.createElement("button");
  b.id = "om-add", b.type = "button", b.className = "btn sm", b.textContent = "＋ Tambah";
  b.addEventListener("click", e => {
    e.stopPropagation(), omOpenAddMenu(b);
  });
  const count = bar.querySelector("#layers-count");
  count && count.parentNode ? count.parentNode.insertBefore(b, count.nextSibling) : bar.insertBefore(b, bar.firstChild);
}




function omProjectXml(cfg) {
  return '<?xml version=\'1.0\' encoding=\'UTF-8\' ?><scene title="' + cfg.name + '" width="' + cfg.w + '" height="' + cfg.h + '" exportWidth="' + cfg.w + '" exportHeight="' + cfg.h + '" precompose="dynamicResolution" bgcolor="' + cfg.bg + '" totalTime="10000" fps="' + cfg.fps + '" modifiedTime="' + Date.now() + '" amver="1028425" ffver="106" am="com.alightcreative.motion/5.0.273.1028425" amplatform="android" retime="freeze" retimeAdaptFPS="false"></scene>';
}
function showOmProjectDialog() {
  if (document.getElementById("om-dialog-back")) return;
  const st = {
    name: "Proyek Baru",
    ratio: "9:16",
    res: 1080,
    custom: false,
    w: 1080,
    h: 1920,
    lock: true,
    fps: 30,
    bg: 0
  };
  const back = document.createElement("div");
  back.id = "om-dialog-back";
  back.innerHTML = `
    <div class="om-dialog">
      <h2>Buat Proyek</h2>
      <div class="om-field"><label>Nama Proyek</label>
        <div class="om-row"><input type="text" id="om-name" value="Proyek Baru" /><button class="iconbtn" type="button" id="om-name-x" aria-label="Bersihkan">✕</button></div>
      </div>
      <div class="om-field"><label>Aspect Ratio</label><div class="om-chips" id="om-aspect"></div></div>
      <div class="om-field"><label>Resolusi</label><div class="om-chips" id="om-res"></div></div>
      <div class="om-field" id="om-customrow" style="display:none"><label>Custom Resolution</label>
        <div class="om-row">
          <input type="number" id="om-w" min="16" max="7680" step="2" value="1080" aria-label="Width" />
          <button class="iconbtn" type="button" id="om-lock" title="Kunci rasio">🔗</button>
          <input type="number" id="om-h" min="16" max="7680" step="2" value="1920" aria-label="Height" />
        </div>
        <div class="om-sizeinfo">Komposisi: <b id="om-size">1080 × 1920</b></div>
      </div>
      <div class="om-field"><label>Frame Rate</label><div class="om-chips" id="om-fps"></div></div>
      <div class="om-field"><label>Latar Belakang</label><div class="om-row" id="om-bg"></div></div>
      <button class="om-btn primary" type="button" id="om-create">BUAT PROYEK</button>
      <button class="om-btn" type="button" id="om-cancel" style="margin-top:8px;background:var(--card);color:var(--text);border:1px solid var(--line2)">Batal</button>
    </div>`;
  document.body.appendChild(back);
  const $ = sel => back.querySelector(sel);
  const render = () => {
    back.querySelectorAll("#om-aspect .om-chip").forEach(c => c.classList.toggle("on", c.dataset.k === (st.custom ? "custom" : st.ratio)));
    back.querySelectorAll("#om-res .om-chip").forEach(c => c.classList.toggle("on", Number(c.dataset.k) === st.res));
    back.querySelectorAll("#om-fps .om-chip").forEach(c => c.classList.toggle("on", Number(c.dataset.k) === st.fps));
    back.querySelectorAll("#om-bg .om-sw").forEach((c, i) => c.classList.toggle("on", i === st.bg));
    $("#om-customrow").style.display = st.custom || st.res === 0 ? "" : "none";
    $("#om-lock").classList.toggle("on", st.lock);
    $("#om-w").value = st.w, $("#om-h").value = st.h;
    const sizeEl = $("#om-size");
    if (sizeEl) sizeEl.textContent = st.w + " × " + st.h;
  };
  const aspectBox = $("#om-aspect");
  Object.keys(OM_RATIOS).forEach(k => {
    const b = document.createElement("button");
    b.type = "button", b.className = "om-chip", b.dataset.k = k, b.textContent = k;
    b.addEventListener("click", () => {
      st.ratio = k, st.custom = false;
      if (st.res !== 0) {
        const sz = omSizeFromRatio(k, st.res);
        st.w = sz.w, st.h = sz.h;
      }
      render();
    });
    aspectBox.appendChild(b);
  });
  const customBtn = document.createElement("button");
  customBtn.type = "button", customBtn.className = "om-chip", customBtn.dataset.k = "custom", customBtn.textContent = "✎ Custom";
  customBtn.addEventListener("click", () => {
    st.custom = true, st.res = 0, render();
  });
  aspectBox.appendChild(customBtn);
  const resBox = $("#om-res");
  OM_RES.forEach(([n, label]) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "om-chip", b.dataset.k = String(n), b.textContent = label;
    b.addEventListener("click", () => {
      st.res = n, st.custom = false;
      const sz = omSizeFromRatio(st.ratio, n);
      st.w = sz.w, st.h = sz.h, render();
    });
    resBox.appendChild(b);
  });
  const resCustom = document.createElement("button");
  resCustom.type = "button", resCustom.className = "om-chip", resCustom.dataset.k = "0", resCustom.textContent = "Custom";
  resCustom.addEventListener("click", () => {
    st.custom = true, st.res = 0, render();
  });
  resBox.appendChild(resCustom);
  $("#om-w").addEventListener("input", e => {
    let w = omEven(Number(e.target.value) || 0);
    st.w = w;
    if (st.lock) st.h = st.res === 0 && st.custom ? omEven(w * (st.h / Math.max(1, st.w || 1)) || w) : omEven(w * (OM_RATIOS[st.ratio] ? OM_RATIOS[st.ratio][1] / OM_RATIOS[st.ratio][0] : 1));
    render();
  });
  $("#om-h").addEventListener("input", e => {
    let h = omEven(Number(e.target.value) || 0);
    st.h = h;
    if (st.lock) st.w = omEven(h * (OM_RATIOS[st.ratio] ? OM_RATIOS[st.ratio][0] / OM_RATIOS[st.ratio][1] : (st.w / Math.max(1, st.h))));
    render();
  });
  $("#om-lock").addEventListener("click", () => {
    st.lock = !st.lock, render();
  });
  const fpsBox = $("#om-fps");
  OM_FPS.forEach(f => {
    const b = document.createElement("button");
    b.type = "button", b.className = "om-chip", b.dataset.k = String(f), b.textContent = f + " fps";
    b.addEventListener("click", () => {
      st.fps = f, render();
    });
    fpsBox.appendChild(b);
  });
  const bgBox = $("#om-bg");
  OM_BGS.forEach(([, , hex], i) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "om-sw", b.style.background = hex, b.title = OM_BGS[i][0];
    b.addEventListener("click", () => {
      st.bg = i, render();
    });
    bgBox.appendChild(b);
  });
  $("#om-name-x").addEventListener("click", () => {
    $("#om-name").value = "";
    $("#om-name").focus();
  });
  const close = () => back.remove();
  $("#om-cancel").addEventListener("click", close);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) close();
  });
  $("#om-create").addEventListener("click", async () => {
    const cfg = {
      name: ($("#om-name").value || "").trim() || "Proyek Baru",
      w: st.res !== 0 && !st.custom ? omSizeFromRatio(st.ratio, st.res).w : st.w,
      h: st.res !== 0 && !st.custom ? omSizeFromRatio(st.ratio, st.res).h : st.h,
      fps: st.fps,
      bg: OM_BGS[st.bg][1]
    };
    const xml = omProjectXml(cfg);
    const file = new File([xml], cfg.name + ".xml", {
      type: "text/xml"
    });
    try {
      omProjectId = omNewId(), omUploads = [], history.replaceState({}, "", "/proyek/" + omProjectId);
      await window.AM.loadPreset(file);
      close();
      const land = document.getElementById("om-landing");
      land && land.remove();
      handle9("[PROYEK] Dibuat: " + cfg.name + " (" + cfg.w + "×" + cfg.h + " @ " + cfg.fps + "fps) — id " + omProjectId);
      await omSaveProject();
    } catch (e) {
      handle9("[PROYEK] Gagal: " + e.message);
    }
  });
  render();
}
function showOmLanding() {
  const home = document.getElementById("am-home-screen");
  const root = document.getElementById("am-mobile-root");
  if (home) {
    if (root) root.style.display = "none";
    home.classList.remove("hidden");
    if (history.replaceState && location.pathname !== "/") {
      history.replaceState({}, "", "/");
    }
    return;
  }
}
async function omFillRecent(wrap) {
  try {
    const r = await fetch("/api/projects");
    if (!r.ok) return;
    const data = await r.json(), list = data.projects || [];
    if (!list.length) return;
    const box = document.createElement("div");
    box.className = "om-recent";
    box.innerHTML = "<h4>Proyek terakhir (" + list.length + ")</h4>";
    list.slice(0, 8).forEach(p => {
      const b = document.createElement("button");
      b.type = "button", b.className = "btn sm", b.textContent = (p.hasPassword ? "🔒 " : "") + (p.name || p.id);
      b.addEventListener("click", () => {
        location.href = "/proyek/" + p.id;
      });
      box.appendChild(b);
    });
    const card = wrap.querySelector(".om-card");
    card && card.appendChild(box);
  } catch (e) {}
}
// ---------- Proyek: simpan, muat, proteksi, timeline tanpa batas ----------
var omProjectId = null,
  omUploads = [],
  omSaveTimer = null;
function omNewId() {
  const a = "ABCDEFghijklmnopqrstuvwxyz0123456789";
  const b = new Uint8Array(22);
  crypto.getRandomValues(b);
  let s = "";
  for (let i = 0; i < b.length; i++) s += a[b[i] % a.length];
  return s;
}
function omEnsureId() {
  if (omProjectId) return omProjectId;
  omProjectId = omNewId(), history.replaceState({}, "", "/proyek/" + omProjectId);
  handle9("[PROYEK] id baru: " + omProjectId);
  return omProjectId;
}
function omPass() {
  try {
    return sessionStorage.getItem("om_pass_" + omProjectId) || "";
  } catch (e) {
    return "";
  }
}
function omScheduleSave() {
  if (!val) return;
  clearTimeout(omSaveTimer);
  omSaveTimer = setTimeout(omSaveProject, 3000);
}
async function omSaveProject() {
  if (!val) return;
  omEnsureId();
  try {
    const xml = omSerializeScene();
    const headers = {
      "content-type": "application/json"
    };
    if (omPass()) headers["x-om-pass"] = omPass();
    const view = document.getElementById("view");
    let thumb = null;
    if (view && typeof view.toDataURL === "function") {
      try {
        thumb = view.toDataURL("image/webp", 0.5);
      } catch (e) {}
    }
    const r = await fetch("/api/project/" + omProjectId, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: val.title || "Proyek Baru",
        xml,
        width: val.width || 720,
        height: val.height || 1280,
        fps: val.fps || 30,
        thumb,
        uploads: omUploads
      })
    });
    if (r.ok) handle9("[SIMPAN] proyek tersimpan (" + new Date().toLocaleTimeString() + ")");
    else handle9("[SIMPAN] gagal HTTP " + r.status);
  } catch (e) {
    handle9("[SIMPAN] " + e.message);
  }
}
async function omUploadFile(file, customName) {
  if (!file) return null;
  try {
    const id = omEnsureId();
    const upName = customName || file.name;
    const r = await fetch("/api/project/" + id + "/upload?name=" + encodeURIComponent(upName), {
      method: "POST",
      body: file
    });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}
function omExtendTotal(ms) {
  if (!val || !(ms > 0)) return;
  const cur = val.totalTime || 0;
  if (ms <= cur) return;
  const nt = Math.ceil(ms / 1000) * 1000;
  val.totalTime = nt;
  try {
    Ee.max = String(nt);
  } catch (e) {}
  try {
    Ba && (Ba.textContent = val.title + " - " + (val.layers ? val.layers.length : 0) + " layer - " + (nt / 1000).toFixed(1) + "s");
  } catch (e) {}
  handle9("[PROYEK] Durasi timeline diperpanjang → " + (nt / 1000).toFixed(1) + "s");
  omScheduleSave();
}
// ---- serializer: objek scene → XML AM ----
function e2a(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function omHexFrom(c) {
  const to = v => Math.round(Math.max(0, Math.min(1, v == null ? 1 : v)) * 255).toString(16).padStart(2, "0");
  if (typeof c === "string") return c;
  if (!c) return "#ff000000";
  return "#" + to(c[3]) + to(c[0]) + to(c[1]) + to(c[2]);
}
function omKfs(k) {
  return (k && k.kfs || []).map(f => `<kf t="${f.t}" v="${(f.v || []).join(',')}"${f.e ? ` e="${e2a(f.e)}"` : ""}/>`).join("");
}
function omKeyable(tag, key) {
  if (!key || !key.value && !(key.kfs || []).length) return "";
  const inner = omKfs(key);
  const val = (key.value || []).join(",");
  return inner ? `<${tag} value="${val}">${inner}</${tag}>` : `<${tag} value="${val}" />`;
}
function omProp(name, dataType, data) {
  const ch = data.channel || data;
  let val;
  if (dataType === "color") val = omHexFrom(ch.value);
  else if (dataType === "bool" || dataType === "switch") val = (ch.value && ch.value[0]) ? "true" : "false";
  else val = (ch.value || []).join(",");
  const inner = omKfs(ch);
  return inner ? `<property name="${e2a(name)}" type="${e2a(dataType || "float")}" value="${val}">${inner}</property>` : `<property name="${e2a(name)}" type="${e2a(dataType || "float")}" value="${val}" />`;
}
function omEffectXml(e) {
  const props = (e.params || []).map(p => omProp(p.id, p.dataType, p.channel ? {
    dataType: p.dataType,
    channel: p.channel
  } : p)).join("");
  return `<effect id="${e2a(e.id)}" locallyApplied="${e.locallyApplied !== false}"${e.hidden ? ' hidden="true"' : ""}>${props}</effect>`;
}
function omPatchSourceXml(layer) {
  let xml = layer.sourceXml || "";
  if (!xml) return "";
  xml = xml.replace(/\sstartTime="[^"]*"/, ` startTime="${layer.startTime || 0}"`);
  xml = xml.replace(/\sendTime="[^"]*"/, ` endTime="${layer.endTime || 0}"`);
  if (layer.label != null && /\slabel="[^"]*"/.test(xml)) xml = xml.replace(/\slabel="[^"]*"/, ` label="${e2a(layer.label)}"`);
  if (layer.fillType) {
    if (/\sfillType="[^"]*"/.test(xml)) xml = xml.replace(/\sfillType="[^"]*"/, ` fillType="${e2a(layer.fillType)}"`);
  }
  if (layer.fillImage) {
    if (/\sfillImage="[^"]*"/.test(xml)) xml = xml.replace(/\sfillImage="[^"]*"/, ` fillImage="${e2a(layer.fillImage)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 fillImage="${e2a(layer.fillImage)}"`);
  }
  if (layer.fillVideo) {
    if (/\sfillVideo="[^"]*"/.test(xml)) xml = xml.replace(/\sfillVideo="[^"]*"/, ` fillVideo="${e2a(layer.fillVideo)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 fillVideo="${e2a(layer.fillVideo)}"`);
  }
  if (layer.hidden) xml = /\shidden=/.test(xml) ? xml.replace(/\shidden="[^"]*"/, ' hidden="true"') : xml.replace(/^<([a-zA-Z]+)/, `<$1 hidden="true"`);
  if (layer.parentId) {
    if (/\sparent="[^"]*"/.test(xml)) xml = xml.replace(/\sparent="[^"]*"/, ` parent="${e2a(layer.parentId)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 parent="${e2a(layer.parentId)}"`);
  } else {
    xml = xml.replace(/\sparent="[^"]*"/, '');
  }
  return xml;
}
function omTransformXmlObj(tr) {
  if (!tr) return "";
  let out = "<transform>";
  out += omKeyable("location", tr.location), out += omKeyable("scale", tr.scale), out += omKeyable("rotation", tr.rotation), out += omKeyable("opacity", tr.opacity);
  if (tr.pivot && (tr.pivot.value && (tr.pivot.value[0] || tr.pivot.value[1]) || (tr.pivot.kfs || []).length)) out += omKeyable("pivot", tr.pivot);
  if (tr.skew && (tr.skew.value && (tr.skew.value[0] || tr.skew.value[1]) || (tr.skew.kfs || []).length)) out += omKeyable("skew", tr.skew);
  return out + "</transform>";
}
function omLayerXml(layer) {
  if (!layer) return "";
  if ((layer.path || layer.pathStroke || (layer.strokes && layer.strokes.length)) && layer.sourceXml) return omPatchSourceXml(layer);
  const tag = layer.tag || "shape";
  let attrs = ` id="${e2a(layer.id || omId())}" label="${e2a(layer.label || '')}" startTime="${layer.startTime || 0}" endTime="${layer.endTime || 0}"`;
  if (layer.inTime) attrs += ` inTime="${layer.inTime}"`;
  if (layer.outTime) attrs += ` outTime="${layer.outTime}"`;
  if (layer.hidden) attrs += ' hidden="true"';
  if (layer.blendMode && layer.blendMode !== "normal") attrs += ` blending="${e2a(layer.blendMode)}"`;
  if (layer.speed && layer.speed !== 1) attrs += ` speed="${layer.speed}"`;
  if (layer.parentId) attrs += ` parent="${e2a(layer.parentId)}"`;
  if (tag === "shape") {
    if (layer.shapeType) attrs += ` s="${e2a(layer.shapeType)}"`;
    if (layer.fillType) attrs += ` fillType="${e2a(layer.fillType)}"`;
    if (layer.mediaFillMode && layer.fillType === "media") attrs += ` mediaFillMode="${e2a(layer.mediaFillMode)}"`;
    if (layer.fillType === "media") {
      if (layer.fillImage) attrs += ` fillImage="${e2a(layer.fillImage)}"`;
      if (layer.fillVideo) attrs += ` fillVideo="${e2a(layer.fillVideo)}"`;
    }
  }
  if (tag === "text") {
    if (layer.font) attrs += ` font="${e2a(layer.font)}"`;
    if (layer.fontSize) attrs += ` size="${layer.fontSize}"`;
    if (layer.align && layer.align !== "center") attrs += ` align="${e2a(layer.align)}"`;
    if (layer.wrapWidth) attrs += ` wrapWidth="${layer.wrapWidth}"`;
    if (layer.letterSpacing) attrs += ` letterSpacing="${layer.letterSpacing}"`;
    if (layer.lineSpacing && layer.lineSpacing !== 1) attrs += ` lineSpacing="${layer.lineSpacing}"`;
  }
  if (tag === "audio" && layer.src) attrs += ` src="${e2a(layer.src)}"`;
  if (tag === "camera") {
    attrs += ` type="${e2a(layer.cameraType || 'perspective')}"`;
  }
  let kids = omTransformXmlObj(layer.transform);
  if ((tag === "shape" || tag === "text") && layer.fillType !== "media" && layer.fillColor) kids += `<fillColor value="${omHexFrom(layer.fillColor)}" />`;
  if (tag === "shape" && layer.fillType === "gradient" && layer.gradient) {
    const g = layer.gradient;
    const sStr = (g.start || [0, 0]).join(",");
    const eStr = (g.end || [1, 0]).join(",");
    kids += `<gradient type="${e2a(g.type || 'linear')}" start="${sStr}" end="${eStr}" startColor="${omHexFrom(g.startColor)}" endColor="${omHexFrom(g.endColor)}">`;
    if (g.stops && g.stops.length) {
      for (const st of g.stops) {
        kids += `<stop t="${st.t}" color="${omHexFrom(st.color)}" />`;
      }
    }
    kids += `</gradient>`;
  }
  if (tag === "shape" && layer.size) kids += omProp("size", "vec2", {
    dataType: "vec2",
    channel: layer.size
  });
  if (layer.shapeProps) {
    for (const [name, data] of Object.entries(layer.shapeProps)) {
      if (name === "size" || name === "blendMode" || name === "blending" || !data) continue;
      const dt = data.dataType || (name === "cornerRadius" || name === "startAngle" || name === "endAngle" ? "float" : "float");
      kids += omProp(name, dt, data);
    }
  }
  if (tag === "text" || layer.textContent) kids += `<content>${e2a(layer.textContent || '')}</content>`;
  if (layer.gain && (layer.gain.value && layer.gain.value[0] !== 1 || (layer.gain.kfs || []).length)) kids += omKeyable("gain", layer.gain);
  if (tag === "camera") {
    if (layer.fov > 0) kids += `<fov value="${layer.fov}" />`;
    if (layer.focusBlur) {
      const fb = layer.focusBlur;
      kids += `<focus-blur enabled="${fb.enabled ? 'true' : 'false'}"><distance value="${fb.distance != null ? fb.distance : 500}" /><depth-of-field value="${fb.depthOfField != null ? fb.depthOfField : 100}" /><strength value="${fb.strength != null ? fb.strength : 0.5}" /></focus-blur>`;
    }
    if (layer.fog) {
      const fg = layer.fog;
      const cHex = fg.color ? omHexFrom(fg.color) : "#ffffffff";
      kids += `<fog enabled="${fg.enabled ? 'true' : 'false'}"><color value="${cHex}" /><near-z value="${fg.nearZ != null ? fg.nearZ : 0}" /><far-z value="${fg.farZ != null ? fg.farZ : 500}" /></fog>`;
    }
  } else if (layer.fov > 0) kids += `<fov value="${layer.fov}" />`;
  if (layer.border) kids += `<border direction="${e2a(layer.border.direction || 'outside')}"><color value="${omHexFrom(layer.border.color)}"/><size value="${layer.border.size || 0}" /></border>`;
  if (layer.shadow) kids += `<shadow ${layer.shadow.enabled === false ? 'enabled="false"' : ""} direction="${e2a(layer.shadow.direction || 'outside')}"><color value="${omHexFrom(layer.shadow.color)}"/><size value="${layer.shadow.size || 0}"/><offset value="${(layer.shadow.offset || [0, 0]).join(",")}" /></shadow>`;
  if (layer.path && layer.path.commands) {
    const dStr = layer.path.commands.map(c => c.join(' ')).join(' ');
    kids += `<path d="${e2a(dStr)}" />`;
  }
  if (layer.pathStroke) {
    kids += `<path-stroke enabled="${layer.pathStroke.enabled !== false}" direction="${e2a(layer.pathStroke.direction || 'centered')}" cap="${e2a(layer.pathStroke.cap || 'round')}"><color value="${omHexFrom(layer.pathStroke.color)}"/><size value="${layer.pathStroke.size || 0}"/></path-stroke>`;
  }
  if (layer.strokes && layer.strokes.length) {
    for (const s of layer.strokes) {
      const pts = (s.points || []).map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)},${(p[2] != null ? p[2] : 1).toFixed(2)}`).join(';');
      kids += `<stroke color="${omHexFrom(s.color)}" width="${s.width || 0}" type="${e2a(s.type || 'pen')}" points="${pts}" />`;
    }
  }
  (layer.effects || []).forEach(e => {
    kids += omEffectXml(e);
  });
  if (layer.scene) kids += omSceneXmlInner(layer.scene);
  (layer.children || []).forEach(c => {
    kids += omLayerXml(c);
  });
  const voidTags = ["nullobj", "camera", "audio"];
  if (!kids) return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${kids}</${tag}>`;
}
function omSceneXmlInner(sc) {
  const bg = omHexFrom(sc.bgcolor);
  let x = `<scene title="${e2a(sc.title || '')}" width="${sc.width || 1080}" height="${sc.height || 1920}" exportWidth="${sc.exportWidth || sc.width || 1080}" exportHeight="${sc.exportHeight || sc.height || 1920}"${sc.precompose ? ` precompose="${e2a(sc.precompose)}"` : ""} bgcolor="${bg}" totalTime="${sc.totalTime || 10000}" fps="${sc.fps || 30}" modifiedTime="${Date.now()}" amver="1028425" ffver="106" am="com.alightcreative.motion/5.0.273.1028425" amplatform="android" retime="freeze" retimeAdaptFPS="false">`;
  const mediaMap = new Map();
  (sc.media || []).forEach(m => m.uri && mediaMap.set(m.uri, m));
  (typeof omUploads !== "undefined" && omUploads || []).forEach(u => {
    if (u.uri && !mediaMap.has(u.uri)) {
      mediaMap.set(u.uri, { uri: u.uri, filename: u.name, title: u.name, type: "image/png" });
    }
  });
  for (const m of mediaMap.values()) {
    x += `<media uri="${e2a(m.uri)}" type="${e2a(m.type || '')}" filename="${e2a(m.filename || '')}" title="${e2a(m.title || '')}" duration="${m.duration || 0}" width="${m.width || 0}" height="${m.height || 0}" orientation="${m.orientation || 0}" />`;
  }
  (sc.bookmarks || []).forEach(t => {
    x += `<bookmark t="${t}" />`;
  });
  (sc.layers || []).forEach(l => {
    x += omLayerXml(l);
  });
  return x + "</scene>";
}
function omSerializeScene() {
  return '<?xml version=\'1.0\' encoding=\'UTF-8\' ?>' + omSceneXmlInner(val);
}
function omRestoreMediaUploads(list) {
  (list || []).forEach(u => {
    if (u.uri && u.name && u.url) {
      Et.set(u.name, {
        name: u.name,
        src: u.url
      }), ce.push(Et.get(u.name)), ke.includes(u.name) || ke.push(u.name), Y.set(u.uri, u.name);
    }
  });
}
function omRewriteAudioSrcs(list) {
  const aud = (list || []).filter(u => u.kind === "audio" && u.url);
  if (!aud.length || !val) return false;
  omWalkScenes(val, sc => {
    (sc.layers || []).forEach(l => {
      const u = aud.find(x => x.layerId === l.id);
      u && (l.src = u.url);
    });
    (sc.audio || []).forEach(e => {
      const u = aud.find(x => x.layerId === e.id);
      u && (e.src = u.url);
    });
  });
  return true;
}
async function omLoadProjectScene(meta) {
  const id = omProjectId, pass = omPass();
  try {
    const headers = {};
    if (pass) headers["x-om-pass"] = pass;
    const r = await fetch("/api/project/" + id + "/scene", {
      headers
    });
    if (r.status === 401) {
      sessionStorage.removeItem("om_pass_" + id);
      showOmPassword(meta, () => omLoadProjectScene(meta));
      return;
    }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const xml = await r.text();
    const uploads = meta.uploads || [];
    omUploads = uploads;
    await window.AM.loadPreset(new File([xml], (meta.name || "proyek") + ".xml", {
      type: "text/xml"
    }));
    omRestoreMediaUploads(uploads);
    if (val2) {
      val2.setImages(get10());
      V = true;
      val2.renderAt(H);
    }
    if (val && meta && meta.name) {
      val.title = meta.name;
    }
    const topTitle = document.getElementById("am-project-title");
    if (topTitle) topTitle.value = (val && val.title) || meta.name || id;
    if (omRewriteAudioSrcs(uploads)) await handle21();
    handle9("[PROYEK] terbuka: " + (meta.name || id));
    const land = document.getElementById("om-landing");
    land && land.remove();
    const passBack = document.getElementById("om-pass-back");
    passBack && passBack.remove();
  } catch (e) {
    handle9("[PROYEK] gagal memuat: " + e.message);
  }
}
function showOmPassword(meta, onOk) {
  if (document.getElementById("om-pass-back")) return;
  const back = document.createElement("div");
  back.id = "om-pass-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px";
  back.innerHTML = `<div class="om-dialog" style="max-width:360px"><h2>Proyek terkunci</h2><div class="om-field"><label>Password untuk "${e2a(meta && meta.name || omProjectId)}"</label><div class="om-row"><input type="password" id="om-pass-input" placeholder="Password" /></div></div><button class="om-btn primary" type="button" id="om-pass-ok">Buka</button></div>`;
  document.body.appendChild(back);
  const input = back.querySelector("#om-pass-input");
  const submit = async () => {
    const v = input.value;
    if (!v) return;
    try {
      const r = await fetch("/api/project/" + omProjectId + "/unlock", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          password: v
        })
      });
      if (r.ok) {
        sessionStorage.setItem("om_pass_" + omProjectId, v);
        onOk();
      } else {
        input.value = "", input.placeholder = "Password salah";
      }
    } catch (e) {
      handle9("[AKUN] " + e.message);
    }
  };
  back.querySelector("#om-pass-ok").addEventListener("click", submit);
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") submit();
  });
  setTimeout(() => input.focus(), 60);
}
async function omOpenProject(id) {
  omProjectId = id;
  let meta;
  try {
    const r = await fetch("/api/project/" + id);
    if (r.status === 404) {
      handle9("[PROYEK] tidak ditemukan: " + id);
      showOmLanding();
      return;
    }
    meta = await r.json();
  } catch (e) {
    handle9("[PROYEK] server tidak menjawab: " + e.message);
    showOmLanding();
    return;
  }
  if (meta.hasPassword && !sessionStorage.getItem("om_pass_" + id)) {
    showOmPassword(meta, () => omLoadProjectScene(meta));
    return;
  }
  await omLoadProjectScene(meta);
}
// init add button later
// ---------- Panel proyek di Setelan ----------
function omFillProjectSettings() {
  if (!val) return;
  const g = id => document.getElementById(id);
  if (!g("om-pname")) return;
  g("om-pname").value = val.title || "";
  g("om-pw").value = Math.round(val.width || 0);
  g("om-ph").value = Math.round(val.height || 0);
  g("om-pfps").value = String(Math.round(val.fps || 30));
  g("om-pdur").value = ((val.totalTime || 0) / 1000).toFixed(1);
  const hex = omHexFrom(val.bgcolor).toLowerCase();
  g("om-pbg").querySelectorAll(".om-sw").forEach(b => b.classList.toggle("on", String(b.dataset.hex).toLowerCase() === hex));
  const hexIn = g("om-pbghex");
  hexIn && (hexIn.value = hex);
  const pid = g("om-projid");
  pid && (pid.textContent = omProjectId || "proyek lokal");
}
function omApplyProjectSettings() {
  if (!val) return;
  const g = id => document.getElementById(id);
  const snap = sceneSnapshot();
  const w = Math.max(16, Math.round(Number(g("om-pw").value) || val.width));
  const h = Math.max(16, Math.round(Number(g("om-ph").value) || val.height));
  const fps = Math.max(1, Math.min(120, Math.round(Number(g("om-pfps").value) || val.fps)));
  const dur = Math.max(1, Number(g("om-pdur").value) || 10);
  const hex = String(g("om-pbghex").value || "").trim();
  const name = String(g("om-pname").value || "").trim() || val.title;
  val.title = name, val.width = w, val.height = h, val.exportWidth = w, val.exportHeight = h, val.fps = fps, val.totalTime = Math.round(dur * 1000);
  if (/^#[0-9a-f]{8}$/i.test(hex)) val.bgcolor = parseHexColor(hex);
  pushUndo(snap);
  handle9("[PROYEK] Setelan: " + name + " · " + w + "×" + h + " @ " + fps + "fps · " + dur + "s");
  try {
    handle21();
  } catch (e) {}
}
function omInitProjectSettingsCard() {
  const body = document.querySelector("#settingsDlg .dlg-body");
  if (!body || document.getElementById("om-projcard")) return;
  const fpsOpts = [12, 15, 18, 20, 24, 25, 30, 48, 60, 90, 120].map(f => '<option value="' + f + '">' + f + ' fps</option>').join("");
  const bgs = OM_BGS.map(([n, hexA, hex]) => '<button type="button" class="om-sw" data-hex="' + hexA + '" style="background:' + hex + '" title="' + n + '"></button>').join("");
  const card = document.createElement("div");
  card.className = "card", card.id = "om-projcard";
  card.innerHTML = '<div class="card-head"><h2>Proyek</h2><span class="hint" id="om-projid"></span></div>' + '<label class="field">Nama proyek <input type="text" id="om-pname" /></label>' + '<div class="row"><label class="field">Lebar <input type="number" id="om-pw" min="16" max="7680" step="2" /></label><label class="field">Tinggi <input type="number" id="om-ph" min="16" max="7680" step="2" /></label></div>' + '<label class="field">Frame rate <select id="om-pfps">' + fpsOpts + '</select></label>' + '<label class="field">Durasi (detik) <input type="number" id="om-pdur" min="1" max="3600" step="0.1" /></label>' + '<div class="field">Latar belakang<div class="row" id="om-pbg">' + bgs + '</div></div>' + '<label class="field">Warna latar (AARRGGBB) <input type="text" id="om-pbghex" /></label>' + '<button class="btn primary" type="button" id="om-papply">Terapkan setelan proyek</button>';
  body.insertBefore(card, body.firstChild);
  card.querySelectorAll(".om-sw").forEach(b => b.addEventListener("click", () => {
    card.querySelectorAll(".om-sw").forEach(x => x.classList.remove("on"));
    b.classList.add("on");
    const hexIn = card.querySelector("#om-pbghex");
    hexIn && (hexIn.value = b.dataset.hex);
  }));
  card.querySelector("#om-papply").addEventListener("click", () => omApplyProjectSettings());
  ["openSettings", "sSettingsBtn"].forEach(id => {
    const btn = document.getElementById(id);
    btn && btn.addEventListener("click", () => setTimeout(omFillProjectSettings, 60));
  });
}
omInitProjectSettingsCard();
// ---------- Panel properti layer (gaya AM: kanan, kontekstual) ----------
var omPropsLayerId = null,
  omPropsSnap = null;
var OM_BLENDS = [
  ["Normal", ["normal"]],
  ["Darken", ["multiply", "darken", "color-burn", "linear-burn", "darker-color"]],
  ["Lighten", ["screen", "lighten", "color-dodge", "linear-dodge", "lighter-color", "add", "plus"]],
  ["Difference", ["difference", "diff", "exclusion", "subtract", "divide"]],
  ["Contrast", ["overlay", "soft-overlay", "soft-light", "hard-light", "vivid-light", "pin-light", "linear-light"]],
  ["Color", ["hue", "saturation", "color", "luminance"]],
  ["Mask", ["mask", "clipping-mask", "mask-fill", "mask-exclude", "exclude", "dst-in", "dst-out"]]
];
var OM_PALETTE = ["#ffff00", "#ff9900", "#ff0000", "#ff00cc", "#9900ff", "#0066ff", "#00ccff", "#00cc66", "#ffffff", "#999999", "#000000"];
function omResolveLayer(id) {
  let f = null;
  if (!val) return null;
  omWalkScenes(val, sc => {
    (sc.layers || []).forEach(l => {
      if (!f && String(l.id) === String(id)) f = l;
    });
  });
  return f;
}
function omPropsBegin() {
  if (!omPropsSnap) omPropsSnap = sceneSnapshot();
}
function omPropsCommit() {
  if (omPropsSnap) pushUndo(omPropsSnap), omPropsSnap = null;
  V = true;
  try {
    val2 && val2.renderAt(H);
  } catch (e) {}
  try {
    omKfRefresh();
  } catch (e) {}
}
function omSetKeyable(prop, v) {
  if (!prop) return;
  prop.kfs = prop.kfs || [];
  const arr = Array.isArray(v) ? v : [v];
  prop.value = arr;
  if (prop.kfs.length) {
    const t = H / 1000;
    const i = prop.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.001);
    if (i >= 0) prop.kfs[i].v = arr;
    else prop.kfs.push({
      t,
      v: arr,
      e: null,
      easing: null
    });
    prop.kfs.sort((x, y) => x.t - y.t);
  }
}
const OM_DEFAULT_FONTS = [
  "Roboto", "Space Grotesk", "Montserrat", "Poppins", "Oswald", "Bebas Neue",
  "Inter", "Playfair Display", "Anton", "Pacifico", "Caveat", "Dancing Script",
  "Cinzel", "Permanent Marker", "Raleway", "Merriweather", "Lobster", "Roboto Mono",
  "Comic Neue", "Fredoka", "Kanit", "Outfit", "Comfortaa", "Rubik", "Righteous",
  "Bungee", "Abril Fatface", "Titan One", "Alfa Slab One", "Archivo Black",
  "Syne", "Work Sans", "Plus Jakarta Sans", "DM Sans", "Urbanist"
];

function omGetFontList() {
  const custom = (val2 && val2.customFonts ? Array.from(val2.customFonts.keys()) : []).filter(f => !f.includes("/"));
  const extra = (typeof window !== "undefined" && window.AM_FONTS ? window.AM_FONTS.map(f => f.name) : []);
  const set = new Set([...custom, ...extra, ...OM_DEFAULT_FONTS]);
  return Array.from(set);
}

function omEnsureGoogleFont(fontName) {
  if (!fontName || fontName === "Roboto" || fontName === "sans-serif") return;
  if (val2 && val2.customFonts && val2.customFonts.has(fontName)) return;
  if (typeof document !== "undefined" && document.querySelector(`link[data-font="${fontName}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.dataset.font = fontName;
  link.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(fontName).replace(/%20/g, "+") + ":wght@300;400;500;600;700;800;900&display=swap";
  document.head.appendChild(link);
  if (document.fonts && document.fonts.load) {
    document.fonts.load(`16px "${fontName}"`).then(() => {
      V = true;
      try { val2 && val2.renderAt(H); } catch (e) {}
    }).catch(() => {});
  }
}

async function omImportFontFile(file) {
  if (!file) return null;
  const fontName = file.name.replace(/\.[^/.]+$/, "");
  await window.AM.loadFont(fontName, file);
  if (val2) {
    val2.customFonts.set(fontName, fontName);
  }
  if (typeof window !== "undefined" && window.AM_FONTS) {
    window.AM_FONTS.unshift({ name: fontName, family: fontName, popular: true });
  }
  omEnsureGoogleFont(fontName);
  return fontName;
}

function omPropsRefresh() {
  const panel = document.getElementById("om-props");
  if (!panel) return;
  const layer = omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null;
  if (!layer) {
    panel.classList.remove("on");
    const bar0 = document.getElementById("om-elembar");
    bar0 && bar0.classList.remove("on");
    try {
      omBarUpdate(null);
    } catch (e) {}
    return;
  }
  panel.classList.add("on");
  const bar0 = document.getElementById("om-elembar");
  bar0 && bar0.classList.add("on");
  try {
    omBarUpdate(layer);
  } catch (e) {}
  const q = sel => panel.querySelector(sel);
  const xf = layer.transform || {};
  const loc = (xf.location && xf.location.value) || [0, 0];
  const rot = (xf.rotation && xf.rotation.value) || [0];
  const sc = (xf.scale && xf.scale.value) || [1, 1];
  q("#om-propX").value = Math.round(Number(loc[0]) || 0);
  q("#om-propY").value = Math.round(Number(loc[1]) || 0);
  q("#om-propR").value = (Number(rot[0]) || 0).toFixed(1);
  q("#om-propSX").value = (Number(sc[0]) * 100).toFixed(1);
  q("#om-propSY").value = (Number(sc[1]) * 100).toFixed(1);
  try { omKfRefresh(); } catch (e) {}
  const bd = layer.border;
  q("#om-propBord").checked = !!(bd && bd.size > 0);
  q("#om-propBordRow").style.display = q("#om-propBord").checked ? "" : "none";
  if (bd) {
    q("#om-propBordSize").value = bd.size || 0;
    q("#om-propBordDir").value = bd.direction || "outside";
    const c = omHexFrom(bd.color);
    q("#om-propBordColor").value = /^#[0-9a-f]{9}$/i.test(c) ? "#" + c.slice(3) : c;
  }
  const sh = layer.shadow;
  q("#om-propShad").checked = !!(sh && sh.enabled !== false && (sh.size > 0 || (sh.offset && (sh.offset[0] || sh.offset[1]))));
  q("#om-propShadRow").style.display = q("#om-propShad").checked ? "" : "none";
  if (sh) {
    q("#om-propShadSize").value = sh.size || 0;
    q("#om-propShadX").value = (sh.offset || [0, 0])[0];
    q("#om-propShadY").value = (sh.offset || [0, 0])[1];
    const c2 = omHexFrom(sh.color);
    q("#om-propShadColor").value = /^#[0-9a-f]{9}$/i.test(c2) ? "#" + c2.slice(3) : c2;
  }
  panel.querySelector("#om-pname2").textContent = layer.label || layer.id || "Layer";
  panel.querySelector("#om-ptype2").textContent = (layer.tag || "") + (layer.shapeType ? " · " + layer.shapeType : "");
  const opv = layer.transform && layer.transform.opacity && layer.transform.opacity.value ? Number(layer.transform.opacity.value[0]) : 1;
  panel.querySelector("#om-propOp").value = Math.round(opv * 100);
  panel.querySelector("#om-propOpv").textContent = Math.round(opv * 100) + "%";
  panel.querySelector("#om-propBlend").value = process5(layer.blendMode);

  // Teks & Tipografi
  const isText = layer.tag === "text";
  const secText = panel.querySelector("#om-sec-text");
  const rowText = panel.querySelector("#om-propTextRow");
  if (secText) secText.style.display = isText ? "" : "none";
  if (rowText) rowText.style.display = isText ? "" : "none";
  if (isText) {
    const pt = panel.querySelector("#om-propText");
    if (pt) pt.value = layer.textContent || "";
    const ps = panel.querySelector("#om-propFontSize");
    if (ps) ps.value = layer.fontSize || 28;
    const pa = panel.querySelector("#om-propTextAlign");
    if (pa) pa.value = layer.align || "center";
    const pl = panel.querySelector("#om-propLetterSpacing");
    if (pl) pl.value = layer.letterSpacing !== undefined ? layer.letterSpacing : 0;
    const pm = panel.querySelector("#om-propLineSpacing");
    if (pm) pm.value = layer.lineSpacing !== undefined ? layer.lineSpacing : 1;

    let curFont = layer.font || "Roboto";
    if (curFont.includes("name=")) {
      const m = curFont.match(/name=([^&]+)/);
      if (m) curFont = decodeURIComponent(m[1]).replace(/\.[^/.]+$/, "");
    }
    const fontSel = panel.querySelector("#om-propFont");
    if (fontSel) {
      const fonts = omGetFontList();
      if (!fonts.includes(curFont)) fonts.unshift(curFont);
      fontSel.innerHTML = fonts.map(f => '<option value="' + f + '"' + (f === curFont ? ' selected' : '') + '>' + f + '</option>').join("");
    }
    omEnsureGoogleFont(curFont);
  }

  const noFill = layer.tag === "audio" || layer.fillType === "media";
  panel.querySelector("#om-propFillRow").style.display = noFill ? "none" : "";
  if (!noFill) {
    const hex = omHexFrom(layer.fillColor);
    panel.querySelector("#om-propFill").value = hex;
    const ci = panel.querySelector("#om-propColor");
    if (/^#[0-9a-f]{8}$/i.test(hex)) ci.value = hex.slice(0, 3) === "#ff" || hex.length === 9 ? "#" + hex.slice(3) : hex;
  }
}
function omInitPropsPanel() {
  if (document.getElementById("om-props")) return;
  const st = document.createElement("style");
  st.textContent = "#om-props{position:fixed;top:56px;right:8px;width:268px;max-height:calc(100vh - 200px);overflow:auto;background:var(--panel);border:1px solid var(--line2);border-radius:14px;z-index:9998;display:none;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:10px 12px 14px}#om-props.on{display:block}.om-props-head{display:flex;gap:6px;align-items:center;justify-content:space-between}.om-props-head strong{font-size:.9rem}.om-props-head span{font-size:.64rem;color:var(--muted);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.om-props-sec{font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:12px 0 6px;border-top:1px solid var(--line2);padding-top:10px}.om-props-sec:first-of-type{border-top:0;padding-top:0;margin-top:4px}.om-props-row{display:flex;gap:6px;align-items:center}.om-props-row input[type=text]{flex:1;min-width:0;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:7px 8px;font-size:.8rem}#om-propColor{width:36px;height:32px;padding:0;border:1px solid var(--line2);border-radius:8px;background:var(--card);cursor:pointer}#om-propBlend,#om-propOp{width:100%}#om-propSw{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#om-propSw i{width:20px;height:20px;border-radius:5px;cursor:pointer;border:1px solid rgba(255,255,255,.3);display:block}#om-propOpv{font-size:.78rem;min-width:38px;text-align:right}";
  document.head.appendChild(st);
  const panel = document.createElement("div");
  panel.id = "om-props";
  const blendOpts = OM_BLENDS.map(([g, list]) => '<optgroup label="' + g + '">' + list.map(v => '<option value="' + v + '">' + v + "</option>").join("") + "</optgroup>").join("");
  panel.innerHTML = '<div class="om-props-head"><strong id="om-pname2">-</strong><span id="om-ptype2"></span><button class="iconbtn" type="button" id="om-pclose" style="width:28px;height:28px">✕</button></div>' +
    '<div class="om-props-sec" id="om-sec-text" style="display:none">Teks &amp; Tipografi</div>' +
    '<div id="om-propTextRow" style="display:none">' +
      '<label class="field">Isi Teks<textarea id="om-propText" rows="2" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px;font-size:.82rem" spellcheck="false"></textarea></label>' +
      '<label class="field" style="margin-top:6px">Pilihan Fon<div style="display:flex;gap:6px"><select id="om-propFont" style="flex:1"></select><input type="file" id="om-propFontFile" accept=".ttf,.otf,.woff,.woff2" style="display:none"><button type="button" class="btn sm" id="om-propFontImport" title="Impor file fon (.ttf, .otf, .woff)" style="white-space:nowrap">+ Impor</button></div></label>' +
      '<div class="om-props-row" style="margin-top:6px"><label class="field" style="flex:1">Ukuran<input type="number" id="om-propFontSize" min="6" max="600" step="1"></label><label class="field" style="flex:1">Align<select id="om-propTextAlign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label></div>' +
      '<div class="om-props-row" style="margin-top:6px"><label class="field" style="flex:1">Spasi Huruf<input type="number" id="om-propLetterSpacing" step="0.05" value="0"></label><label class="field" style="flex:1">Spasi Baris<input type="number" id="om-propLineSpacing" step="0.05" value="1"></label></div>' +
    '</div>' +
    '<div class="om-props-sec" id="om-sec-blend">Blending &amp; Opacity</div>' + '<label class="field om-props-row"><span style="width:56px">Opacity</span><input type="range" id="om-propOp" min="0" max="100" step="1" value="100"><span id="om-propOpv">100%</span></label>' + '<label class="field">Blend mode<select id="om-propBlend">' + blendOpts + '</select></label>' + '<div class="om-props-sec" id="om-sec-fill">Color &amp; Fill</div>' + '<div id="om-propFillRow"><div class="om-props-row"><input type="color" id="om-propColor" title="Pilih warna"><input type="text" id="om-propFill" placeholder="#ff000000" spellcheck="false"></div><div id="om-propSw"></div></div>' + '<div class="om-props-sec" id="om-sec-xf">Move &amp; Transform</div>' + '<div class="om-props-row"><label class="field" style="flex:1">X<input type="number" id="om-propX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="om-propY" step="1"></label></div>' + '<div class="om-props-row"><label class="field" style="flex:1">Rot °<input type="number" id="om-propR" step="0.1"></label><label class="field" style="flex:1">Skala X %<input type="number" id="om-propSX" step="0.1"></label></div>' + '<div class="om-props-row"><label class="field" style="flex:1">Skala Y %<input type="number" id="om-propSY" step="0.1"></label><button class="iconbtn on" type="button" id="om-propLink" title="Kunci skala X &amp; Y biar selaras" style="width:44px;height:34px">🔗</button></div>' + '<div class="om-props-sec" id="om-sec-bord">Border &amp; Shadow</div>' + '<label class="check"><input type="checkbox" id="om-propBord"><span>Border (stroke)</span></label>' + '<div class="om-props-row" id="om-propBordRow"><label class="field" style="flex:1">Lebar<input type="number" id="om-propBordSize" min="0" step="1"></label><input type="color" id="om-propBordColor" title="Warna border"><select id="om-propBordDir" style="width:92px"><option value="outside">Luar</option><option value="center">Tengah</option><option value="inside">Dalam</option></select></div>' + '<label class="check"><input type="checkbox" id="om-propShad"><span>Bayangan</span></label>' + '<div class="om-props-row" id="om-propShadRow"><label class="field" style="flex:1">Size<input type="number" id="om-propShadSize" min="0" step="1"></label><input type="color" id="om-propShadColor" title="Warna bayangan"><label class="field" style="flex:1">X<input type="number" id="om-propShadX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="om-propShadY" step="1"></label></div>';
  document.body.appendChild(panel);
  const sw = panel.querySelector("#om-propSw");
  OM_PALETTE.forEach(c => {
    const i = document.createElement("i");
    i.style.background = c;
    i.title = c;
    i.addEventListener("click", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l) return;
      omPropsBegin(), l.fillColor = parseHexColor("ff" + c.slice(1)), panel.querySelector("#om-propFill").value = "#ff" + c.slice(1), panel.querySelector("#om-propColor").value = c, omPropsCommit();
    });
    sw.appendChild(i);
  });
  panel.querySelector("#om-pclose").addEventListener("click", () => {
    omPropsLayerId = null, panel.classList.remove("on");
  });
  const op = panel.querySelector("#om-propOp");
  op.addEventListener("input", () => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l || !l.transform) return;
    omActProp = "op", omPropsBegin(), l.transform.opacity = l.transform.opacity || {
      value: [1],
      kfs: []
    }, omSetKeyable(l.transform.opacity, Number(op.value) / 100), panel.querySelector("#om-propOpv").textContent = op.value + "%", V = true;
    try {
      val2 && val2.renderAt(H);
    } catch (e) {}
  });
  op.addEventListener("change", () => omPropsCommit());
  panel.querySelector("#om-propBlend").addEventListener("change", e => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin(), l.blendMode = e.target.value, omPropsCommit();
  });
  const fillText = panel.querySelector("#om-propFill");
  fillText.addEventListener("change", () => {
    const v = String(fillText.value || "").trim();
    if (!/^#?[0-9a-f]{6,8}$/i.test(v)) return omPropsRefresh();
    const hex = (v[0] === "#" ? v.slice(1) : v);
    const full = hex.length === 6 ? "ff" + hex : hex.length === 7 ? "ff" + hex.slice(1) : hex;
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin(), l.fillColor = parseHexColor("#" + full), omPropsCommit();
  });
  panel.querySelector("#om-propColor").addEventListener("input", e => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin(), l.fillColor = parseHexColor("ff" + String(e.target.value).slice(1)), V = true;
    try {
      val2 && val2.renderAt(H);
    } catch (e) {}
    fillText.value = "#ff" + String(e.target.value).slice(1);
  });
  panel.querySelector("#om-propColor").addEventListener("change", () => omPropsCommit());
  // ---- Move & Transform (numerik, gaya desktop) ----
  let xfLink = true;
  const num = sel => panel.querySelector(sel);
  const readT = () => {
    const l = omResolveLayer(omPropsLayerId);
    return l && l.transform ? l.transform : null;
  };
  num("#om-propLink").addEventListener("click", () => {
    xfLink = !xfLink, num("#om-propLink").classList.toggle("on", xfLink);
  });
  num("#om-propX").addEventListener("change", () => {
    omActProp = "loc"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    omPropsBegin(), omSetKeyable(t.location, [Number(num("#om-propX").value) || 0, Number(num("#om-propY").value) || 0, (t.location.value && t.location.value[2]) || 0]), omPropsCommit();
  });
  num("#om-propY").addEventListener("change", () => {
    omActProp = "loc"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    omPropsBegin(), omSetKeyable(t.location, [Number(num("#om-propX").value) || 0, Number(num("#om-propY").value) || 0, (t.location.value && t.location.value[2]) || 0]), omPropsCommit();
  });
  num("#om-propR").addEventListener("change", () => {
    omActProp = "rot"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    omPropsBegin(), omSetKeyable(t.rotation, Number(num("#om-propR").value) || 0), omPropsCommit();
  });
  num("#om-propSX").addEventListener("change", () => {
    omActProp = "sc"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    const v = (Number(num("#om-propSX").value) || 0) / 100;
    xfLink && (num("#om-propSY").value = num("#om-propSX").value);
    omPropsBegin(), omSetKeyable(t.scale, [v, xfLink ? v : (Number(num("#om-propSY").value) || 0) / 100]), omPropsCommit();
  });
  num("#om-propSY").addEventListener("change", () => {
    omActProp = "sc"; const l9 = omResolveLayer(omPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    const v = (Number(num("#om-propSY").value) || 0) / 100;
    xfLink && (num("#om-propSX").value = num("#om-propSY").value);
    omPropsBegin(), omSetKeyable(t.scale, [xfLink ? v : (Number(num("#om-propSX").value) || 0) / 100, v]), omPropsCommit();
  });
  // ---- Border & Shadow ----
  const bordChk = panel.querySelector("#om-propBord");
  const applyBord = live => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin();
    if (bordChk.checked) {
      const size = Math.max(0, Number(num("#om-propBordSize").value) || 4);
      const col = String(num("#om-propBordColor").value || "#ffffff");
      const dir = num("#om-propBordDir").value || "outside";
      l.border = {
        direction: dir,
        color: parseHexColor("ff" + col.slice(1)),
        size: size,
        enabled: true
      };
      num("#om-propBordSize").value = size;
    } else delete l.border;
    if (live) V = true;
    try {
      val2 && val2.renderAt(H);
    } catch (e) {}
    live && omPropsCommit();
  };
  bordChk.addEventListener("change", () => {
    num("#om-propBordRow").style.display = bordChk.checked ? "" : "none", applyBord(true);
  });
  num("#om-propBordSize").addEventListener("change", () => applyBord(true));
  num("#om-propBordDir").addEventListener("change", () => applyBord(true));
  num("#om-propBordColor").addEventListener("input", () => applyBord(false));
  num("#om-propBordColor").addEventListener("change", () => omPropsCommit());
  const shadChk = panel.querySelector("#om-propShad");
  const applyShad = live => {
    const l = omResolveLayer(omPropsLayerId);
    if (!l) return;
    omPropsBegin();
    if (shadChk.checked) {
      const size = Math.max(0, Number(num("#om-propShadSize").value) || 8);
      const ox = Number(num("#om-propShadX").value) || 0;
      const oy = Number(num("#om-propShadY").value) || 4;
      const col = String(num("#om-propShadColor").value || "#000000");
      l.shadow = {
        enabled: true,
        direction: "outside",
        color: parseHexColor("80" + col.slice(1)),
        size: size,
        offset: [ox, oy]
      };
      num("#om-propShadSize").value = size;
    } else delete l.shadow;
    if (live) V = true;
    try {
      val2 && val2.renderAt(H);
    } catch (e) {}
    live && omPropsCommit();
  };
  shadChk.addEventListener("change", () => {
    num("#om-propShadRow").style.display = shadChk.checked ? "" : "none", applyShad(true);
  });
  num("#om-propShadSize").addEventListener("change", () => applyShad(true));
  num("#om-propShadX").addEventListener("change", () => applyShad(true));
  num("#om-propShadY").addEventListener("change", () => applyShad(true));
  num("#om-propShadColor").addEventListener("input", () => applyShad(false));
  num("#om-propShadColor").addEventListener("change", () => omPropsCommit());

  // ---- Text & Typography event listeners ----
  const txtContent = num("#om-propText");
  if (txtContent) {
    txtContent.addEventListener("input", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.textContent = txtContent.value;
      V = true;
      try { val2 && val2.renderAt(H); } catch (e) {}
    });
    txtContent.addEventListener("change", () => omPropsCommit());
  }

  const txtFont = num("#om-propFont");
  if (txtFont) {
    txtFont.addEventListener("change", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      const sel = txtFont.value;
      omEnsureGoogleFont(sel);
      l.font = (val2 && val2.customFonts && val2.customFonts.has(sel)) ? sel : "googlefonts?name=" + encodeURIComponent(sel);
      V = true;
      try { val2 && val2.renderAt(H); } catch (e) {}
      omPropsCommit();
    });
  }

  const txtFontImport = num("#om-propFontImport");
  const txtFontFile = num("#om-propFontFile");
  if (txtFontImport && txtFontFile) {
    txtFontImport.addEventListener("click", () => txtFontFile.click());
    txtFontFile.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const fontName = await omImportFontFile(file);
        if (fontName) {
          const l = omResolveLayer(omPropsLayerId);
          if (l && l.tag === "text") {
            omPropsBegin();
            l.font = "imported?name=" + encodeURIComponent(file.name);
            omPropsCommit();
          }
          omPropsRefresh();
          handle9("[FONT] Font " + fontName + " berhasil diimpor.");
        }
      } catch (err) {
        alert("Gagal impor font: " + err.message);
      }
    });
  }

  const txtFontSize = num("#om-propFontSize");
  if (txtFontSize) {
    txtFontSize.addEventListener("input", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.fontSize = Math.max(1, Number(txtFontSize.value) || 28);
      V = true;
      try { val2 && val2.renderAt(H); } catch (e) {}
    });
    txtFontSize.addEventListener("change", () => omPropsCommit());
  }

  const txtAlign = num("#om-propTextAlign");
  if (txtAlign) {
    txtAlign.addEventListener("change", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.align = txtAlign.value;
      omPropsCommit();
    });
  }

  const txtLetSp = num("#om-propLetterSpacing");
  if (txtLetSp) {
    txtLetSp.addEventListener("input", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.letterSpacing = Number(txtLetSp.value) || 0;
      V = true;
      try { val2 && val2.renderAt(H); } catch (e) {}
    });
    txtLetSp.addEventListener("change", () => omPropsCommit());
  }

  const txtLineSp = num("#om-propLineSpacing");
  if (txtLineSp) {
    txtLineSp.addEventListener("input", () => {
      const l = omResolveLayer(omPropsLayerId);
      if (!l || l.tag !== "text") return;
      omPropsBegin();
      l.lineSpacing = Math.max(0.1, Number(txtLineSp.value) || 1);
      V = true;
      try { val2 && val2.renderAt(H); } catch (e) {}
    });
    txtLineSp.addEventListener("change", () => omPropsCommit());
  }

  const kfSec = document.createElement("div");
  kfSec.className = "om-props-sec", kfSec.id = "om-sec-kf", kfSec.textContent = "Keyframe";
  const kfRow = document.createElement("div");
  kfRow.className = "om-props-row", kfRow.style.cssText = "flex-wrap:wrap;gap:5px";
  [["P", "loc"], ["R", "rot"], ["S", "sc"], ["O", "op"]].forEach(([lab, prop2]) => {
    const b = document.createElement("button");
    b.type = "button", b.dataset.kfp = prop2, b.textContent = "◇ " + lab, b.title = "Tambah keyframe";
    b.addEventListener("click", () => {
      omActProp = prop2, omKfInsert(prop2);
    });
    kfRow.appendChild(b);
  });
  const cvb = document.createElement("button");
  cvb.type = "button", cvb.className = "btn sm", cvb.id = "om-open-curve", cvb.textContent = "Curve…", cvb.disabled = true, cvb.title = "Buka curve editor";
  cvb.addEventListener("click", () => omOpenCurve());
  kfRow.appendChild(cvb), panel.appendChild(kfSec), panel.appendChild(kfRow);
}
omInitPropsPanel();
// hook seleksi layer (apply13 dipanggil tiap ada layer dipilih di timeline/scene-tree)
apply13 = (function(orig) {
  return function(a, b) {
    const r = orig(a, b);
    try {
      omPropsLayerId = a ? a.id : null, omPropsRefresh();
      if (typeof window.omOnLayerSelected === "function") window.omOnLayerSelected(a);
    } catch (e) {}
    return r;
  };
})(apply13);
// refresh panel saat timeline di-rebuild (undo/reorder/dll)
bind4 = (function(orig) {
  return function() {
    const r = orig.apply(this, arguments);
    try {
      omPropsRefresh();
    } catch (e) {}
    return r;
  };
})(bind4);
// ---------- Element Edit Panel (strip bawah, gaya AM) ----------
function omLayerCur() {
  return omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null;
}
function omHasAudioLayer(l) {
  return !!l && (l.tag === "audio" || !!l.fillVideo || !!l.src);
}
function omBarUpdate(layer) {
  const bar = document.getElementById("om-elembar");
  if (!bar) return;
  const en = {
    "Trim kiri": !!layer,
    "Split": !!layer,
    "Trim kanan": !!layer,
    "Mute": !!(layer && omHasAudioLayer(layer)),
    "Teks": !!(layer && layer.tag === "text"),
    "Color & Fill": !!layer,
    "Border & Shadow": !!layer,
    "Blending & Opacity": !!layer,
    "Move & Transform": !!layer
  };
  bar.querySelectorAll("button").forEach(b => {
    const r = b.dataset.role;
    if (r && r in en) b.disabled = !en[r];
  });
}
function omFocusSec(sec) {
  omPropsRefresh();
  const el = document.getElementById(sec);
  if (el) {
    el.scrollIntoView({
      block: "nearest",
      behavior: "smooth"
    });
    const p = document.getElementById("om-props");
    p && (p.scrollTop = Math.max(0, el.offsetTop - 60));
  }
}
function omTrimSide(side, layer) {
  const ids = omMulti.size ? omMultiIds() : [];
  const targets = ids.length ? ids.map(id => omResolveLayer(id)).filter(Boolean) : [layer || omLayerCur()].filter(Boolean);
  if (!targets.length) return handle9("[EDIT] trim: pilih layer terlebih dahulu");
  const snap = sceneSnapshot();
  let count = 0;
  for (const l of targets) {
    const t = H,
      s = l.startTime || 0,
      e = l.endTime != null ? l.endTime : (val ? val.totalTime : 0);
    if (t <= s + 50 || t >= e - 50) continue;
    if (side === "l") {
      const cut = t - s;
      l.startTime = t;
      if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
        l.inTime = (l.inTime || 0) + cut;
      }
    } else {
      l.endTime = t;
      if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
        l.outTime = (l.inTime || 0) + (t - s);
      }
    }
    count++;
  }
  if (!count) return handle9("[EDIT] trim: geser playhead dulu ke dalam layer");
  pushUndo(snap), V = true;
  handle9("[EDIT] " + (side === "l" ? "Trim kiri" : "Trim kanan") + " (" + count + " layer) → " + Math.round(H) + " ms");
  bind4(), val2 && val2.renderAt(H);
}
function omMuteToggle() {
  const l = omLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  const cur = l.gain && l.gain.value ? Number(l.gain.value[0]) : 1;
  l.gain = {
    value: [cur > 0 ? 0 : 1],
    kfs: []
  }, pushUndo(snap), V = true;
  handle9("[EDIT] " + (cur > 0 ? "Mute" : "Unmute") + " layer \"" + (l.label || l.id) + "\"");
  try {
    val2 && val2.renderAt(H);
  } catch (e) {}
}
function omSetLayerSpeed(layer, speed, stretchDuration = true) {
  const l = layer || omLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  const s = Math.max(0.1, Math.min(16, Number(speed) || 1));
  const curDur = Math.max(50, (l.endTime != null ? l.endTime : (val ? val.totalTime : 0)) - (l.startTime || 0));
  if (!l._origDuration || typeof l._origDuration !== "number") {
    l._origDuration = curDur * (l.speed || 1);
  }
  l.speed = s;
  l.timeScale = s;
  if (stretchDuration) {
    l.timeStretchMode = "stretch";
    const newDur = Math.max(50, Math.round(l._origDuration / s));
    l.endTime = (l.startTime || 0) + newDur;
    omExtendTotal(l.endTime);
  } else {
    l.timeStretchMode = "keep";
  }
  pushUndo(snap), V = true;
  handle9("[SPEED] Kecepatan layer \"" + (l.label || l.id) + "\" diatur ke " + s + "x (" + (l.timeStretchMode === "stretch" ? "Ubah Durasi" : "Pertahankan Durasi") + ")");
  bind4(), val2 && val2.renderAt(H);
}
function omRetime(action, layer) {
  const l = layer || omLayerCur();
  if (!l) return handle9("[RETIME] Pilih layer terlebih dahulu");
  const snap = sceneSnapshot();
  const t = Math.round(H);
  let s = l.startTime || 0;
  let e = l.endTime != null ? l.endTime : (val ? val.totalTime : 0);
  const curDur = Math.max(50, e - s);
  if (!l._origDuration) l._origDuration = curDur * (l.speed || 1);

  if (action === "extend_start") {
    const newStart = Math.min(t, e - 50);
    const newDur = Math.max(50, e - newStart);
    const ratio = curDur / newDur;
    l.startTime = newStart;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "reduce_start") {
    const newStart = Math.min(Math.max(t, 0), e - 50);
    const newDur = Math.max(50, e - newStart);
    const ratio = curDur / newDur;
    l.startTime = newStart;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "reduce_end") {
    const newEnd = Math.max(t, s + 50);
    const newDur = Math.max(50, newEnd - s);
    const ratio = curDur / newDur;
    l.endTime = newEnd;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "extend_end") {
    const newEnd = Math.max(t, s + 50);
    const newDur = Math.max(50, newEnd - s);
    const ratio = curDur / newDur;
    l.endTime = newEnd;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
    omExtendTotal(l.endTime);
  }
  pushUndo(snap), V = true;
  handle9("[RETIME] " + action + " layer \"" + (l.label || l.id) + "\" (" + l.speed + "x, durasi " + Math.round(l.endTime - l.startTime) + " ms)");
  bind4(), val2 && val2.renderAt(H);
}
function omToggleFreezeFrame(layer) {
  const l = layer || omLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  if (l.freezeTime != null) {
    l.freezeTime = null;
    l.freezeFrame = false;
    handle9("[SPEED] Freeze frame dinonaktifkan");
  } else {
    const s = l.startTime || 0;
    const dur = Math.max(1, (l.endTime != null ? l.endTime : (val ? val.totalTime : 0)) - s);
    const norm = Math.max(0, Math.min(1, (H - s) / dur));
    l.freezeTime = norm;
    l.freezeFrame = true;
    handle9("[SPEED] Freeze frame aktif di " + (norm * 100).toFixed(1) + "%");
  }
  pushUndo(snap), V = true;
  val2 && val2.renderAt(H);
}
function omToggleReverse(layer) {
  const l = layer || omLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  l.reversed = !l.reversed;
  pushUndo(snap), V = true;
  handle9("[SPEED] Putar balik (Reverse) " + (l.reversed ? "aktif" : "nonaktif"));
  val2 && val2.renderAt(H);
}
function omSetSpeedCurve(layer, curveType) {
  const l = layer || omLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  if (!curveType || curveType === "linear") {
    l.speedCurve = null;
  } else {
    const curves = {
      ease_in: (t) => t * t,
      ease_out: (t) => t * (2 - t),
      ease_in_out: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
      fast_start: (t) => 1 - Math.pow(1 - t, 3),
      slow_motion: (t) => (t < 0.5 ? 0.5 * Math.pow(2 * t, 0.6) : 1 - 0.5 * Math.pow(2 * (1 - t), 0.6)),
      dramatic: (t) => Math.pow(t, 3)
    };
    l.speedCurve = {
      type: curveType,
      evaluate: curves[curveType] || ((t) => t)
    };
  }
  pushUndo(snap), V = true;
  handle9("[SPEED] Kurva kecepatan diatur ke " + (curveType || "linear"));
  val2 && val2.renderAt(H);
}
function omOpenTextDlg(layer) {
  const l = layer || omLayerCur();
  if (!l || l.tag !== "text") return;
  if (typeof window.omOpenTextEditor === "function" && document.getElementById("am-navbar-textedit") && document.getElementById("am-navbar-textedit").offsetParent !== null) {
    return window.omOpenTextEditor(l);
  }
  if (document.getElementById("om-txt-back")) return;
  const back = document.createElement("div");
  back.id = "om-txt-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100003;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px";

  let curFont = l.font || "Roboto";
  if (curFont.includes("name=")) {
    const m = curFont.match(/name=([^&]+)/);
    if (m) curFont = decodeURIComponent(m[1]).replace(/\.[^/.]+$/, "");
  }
  const fontList = omGetFontList();
  if (!fontList.includes(curFont)) fontList.unshift(curFont);
  const fontOptions = fontList.map(f => '<option value="' + f + '"' + (f === curFont ? ' selected' : '') + '>' + f + '</option>').join("");

  back.innerHTML = '<div class="om-dialog" style="max-width:400px;width:100%">' +
    '<h2>Edit Teks</h2>' +
    '<div class="om-field" style="margin-bottom:8px">' +
      '<label>Teks</label>' +
      '<textarea id="om-txt" rows="3" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:8px;font-size:.9rem" spellcheck="false"></textarea>' +
    '</div>' +
    '<div class="om-field" style="margin-bottom:8px">' +
      '<label>Pilihan Fon</label>' +
      '<div style="display:flex;gap:6px">' +
        '<select id="om-txtfont" style="flex:1;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px">' + fontOptions + '</select>' +
        '<input type="file" id="om-txtfile" accept=".ttf,.otf,.woff,.woff2" style="display:none">' +
        '<button type="button" class="btn sm" id="om-txtimport" title="Impor file fon (.ttf, .otf, .woff)">+ Impor</button>' +
      '</div>' +
    '</div>' +
    '<div class="om-row" style="margin-bottom:8px">' +
      '<label class="field" style="flex:1">Ukuran<input type="number" id="om-txtsize" min="1" max="600" step="1"></label>' +
      '<label class="field" style="flex:1">Align<select id="om-txtalign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label>' +
    '</div>' +
    '<div class="om-row" style="margin-bottom:12px">' +
      '<label class="field" style="flex:1">Spasi Huruf<input type="number" id="om-txtletsp" step="0.05" value="0"></label>' +
      '<label class="field" style="flex:1">Spasi Baris<input type="number" id="om-txtlinesp" step="0.05" value="1"></label>' +
    '</div>' +
    '<button class="om-btn primary" type="button" id="om-txtok">Terapkan</button>' +
    '<button class="om-btn" type="button" id="om-txtcancel" style="margin-top:8px;background:var(--card);color:var(--text)">Batal</button>' +
  '</div>';
  document.body.appendChild(back);
  const ta = back.querySelector("#om-txt");
  ta.value = l.textContent || "";
  back.querySelector("#om-txtsize").value = l.fontSize || 48;
  back.querySelector("#om-txtalign").value = l.align || "center";
  back.querySelector("#om-txtletsp").value = l.letterSpacing !== undefined ? l.letterSpacing : 0;
  back.querySelector("#om-txtlinesp").value = l.lineSpacing !== undefined ? l.lineSpacing : 1;

  const txtFontSel = back.querySelector("#om-txtfont");
  const txtImportBtn = back.querySelector("#om-txtimport");
  const txtFileInput = back.querySelector("#om-txtfile");

  txtImportBtn.addEventListener("click", () => txtFileInput.click());
  txtFileInput.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const fontName = await omImportFontFile(file);
      if (fontName) {
        const fonts = omGetFontList();
        if (!fonts.includes(fontName)) fonts.unshift(fontName);
        txtFontSel.innerHTML = fonts.map(f => '<option value="' + f + '"' + (f === fontName ? ' selected' : '') + '>' + f + '</option>').join("");
      }
    } catch (err) {
      alert("Gagal impor font: " + err.message);
    }
  });

  const close = () => back.remove();
  back.querySelector("#om-txtcancel").addEventListener("click", close);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) close();
  });
  back.querySelector("#om-txtok").addEventListener("click", () => {
    const layer = omLayerCur();
    if (!layer) return close();
    const snap = sceneSnapshot();
    layer.textContent = ta.value;
    layer.fontSize = Math.max(1, Number(back.querySelector("#om-txtsize").value) || layer.fontSize || 48);
    layer.align = back.querySelector("#om-txtalign").value;
    layer.letterSpacing = Number(back.querySelector("#om-txtletsp").value) || 0;
    layer.lineSpacing = Math.max(0.1, Number(back.querySelector("#om-txtlinesp").value) || 1);
    const selF = txtFontSel.value;
    omEnsureGoogleFont(selF);
    layer.font = (val2 && val2.customFonts && val2.customFonts.has(selF)) ? selF : "googlefonts?name=" + encodeURIComponent(selF);
    pushUndo(snap), V = true, handle9("[EDIT] Teks layer \"" + (layer.label || layer.id) + "\" diperbarui");
    try {
      val2 && val2.renderAt(H);
    } catch (e) {}
    close();
  });
  setTimeout(() => ta.focus(), 60);
}
function omInitElemBar() {
  if (document.getElementById("om-elembar")) return;
  const st = document.createElement("style");
  st.textContent = "#om-elembar{position:fixed;left:50%;transform:translateX(-50%);bottom:6px;z-index:9997;display:none;gap:6px;padding:6px 8px;background:var(--panel);border:1px solid var(--line2);border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,.45);max-width:min(96vw,900px);overflow-x:auto}#om-elembar.on{display:flex}#om-elembar button{font-size:.72rem;padding:7px 9px;white-space:nowrap}#om-elembar button:disabled{opacity:.42;cursor:not-allowed}";
  document.head.appendChild(st);
  const bar = document.createElement("div");
  bar.id = "om-elembar";
  const mk = (label, fn, dis, title) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = label, b.dataset.role = label;
    if (dis) b.disabled = true;
    if (title) b.title = title;
    b.addEventListener("click", () => {
      try {
        fn();
      } catch (e) {
        handle9("[EDIT] " + e.message);
      }
    });
    bar.appendChild(b);
    return b;
  };
  mk("Speed", () => {}, true, "Speed control menyusul");
  mk("Trim kiri", () => omTrimSide("l"), true);
  mk("Split", () => {
    const l = omLayerCur();
    l && splitLayerAt(l);
  }, true);
  mk("Trim kanan", () => omTrimSide("r"), true);
  mk("Mute", () => omMuteToggle(), true, "Layer ini gak punya audio");
  mk("Teks", () => omOpenTextDlg(), true);
  mk("Color & Fill", () => omFocusSec("om-sec-fill"), true);
  mk("Border & Shadow", () => omFocusSec("om-sec-bord"), true);
  mk("Blending & Opacity", () => omFocusSec("om-sec-blend"), true);
  mk("Move & Transform", () => {
    if (typeof window.omOpenMoveTransform === "function") window.omOpenMoveTransform();
    else omFocusSec("om-sec-xf");
  }, true);
  mk("Edit Points", () => {}, true, "Editor titik vektor menyusul");
  mk("Efek", () => {}, true, "Browser efek menyusul");
  mk("Preset", () => {}, true, "Preset layer menyusul");
  document.body.appendChild(bar);
  omBarUpdate(omLayerCur());
}
omInitElemBar();
// ---------- Browser & Tambah & Setelan Efek ----------
var omFxIndexCache = null,
  omFxDialogLayer = null;
async function omFxIndex() {
  if (omFxIndexCache) return omFxIndexCache;
  const idx = await (await fetch("./effect-index.json")).json();
  const seen = new Set(),
    list = [];
  for (const id of Object.keys(idx)) {
    const f = idx[id];
    if (typeof f !== "string" || !f.endsWith(".xml") || seen.has(f)) continue;
    seen.add(f), list.push({
      id,
      f
    });
  }
  const out = [];
  for (let i = 0; i < list.length; i += 24) {
    const chunkL = list.slice(i, i + 24);
    const res = await Promise.all(chunkL.map(async e => {
      let name = e.id,
        cat = "other",
        xml = "";
      try {
        const r = await fetch("./effects/" + e.f);
        if (r.ok) xml = await r.text();
      } catch (err) {}
      const nm = /<effect\b[^>]*\bname="([^"]*)"/.exec(xml);
      if (nm) name = nm[1];
      const ct = /<effect\b[^>]*\bcategory="([^"]*)"/.exec(xml);
      if (ct) cat = ct[1];
      return {
        id: e.id,
        f: e.f,
        name,
        cat,
        xml
      };
    }));
    out.push(...res);
  }
  omFxIndexCache = {
    list: out,
    byId: new Map(out.map(e => [e.id, e]))
  };
  return omFxIndexCache;
}
function omEffectObjFromXml(xml, id) {
  try {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const el = doc.querySelector("effect");
    if (!el) return null;
    const params = [];
    el.querySelectorAll("params > *").forEach(p => {
      const pid = p.getAttribute("id");
      if (!pid) return;
      const t = p.tagName,
        def = p.getAttribute("default"),
        valueList = (def || "").split(",").map(Number);
      let dt, value;
      if (t === "spinner" || t === "slider") {
        dt = "float", value = [Number(def) || 0];
      } else if (t === "switch") {
        dt = "bool", value = [(def === "true" || def === "1") ? 1 : 0];
      } else if (t === "color") {
        dt = "color", value = parseHexColor(def || "#ffffffff");
      } else if (t === "point") {
        dt = "vec2", value = valueList;
      } else if (t === "xyz" || t === "hue-disc") {
        dt = "vec3", value = valueList;
      } else if (t === "selector") {
        dt = "int", value = [parseInt(def) || 0];
      } else return;
      if (!Array.isArray(value)) value = [Number(value) || 0];
      while (dt === "vec2" && value.length < 2) value.push(0);
      while (dt === "vec3" && value.length < 3) value.push(0);
      params.push({
        id: pid,
        dataType: dt,
        channel: {
          value,
          kfs: []
        }
      });
    });
    return {
      id,
      shortId: String(id).split(".").pop(),
      locallyApplied: true,
      hidden: false,
      params
    };
  } catch (e) {
    return null;
  }
}
function omFxParamDef(entry, pid) {
  if (!entry || !entry.xml) return null;
  const m = new RegExp('<param\\s+[^>]*\\bid="' + pid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^>]*>', 'i').exec(entry.xml) || new RegExp('<' + '[a-z]+[^>]*\\bid="' + pid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^>]*/?>', 'i').exec(entry.xml);
  if (!m) return null;
  const s = m[0];
  return {
    min: s.match(/min="(-?[\d.]+)"/) ? Number(RegExp.$1) : 0,
    max: s.match(/max="(-?[\d.]+)"/) ? Number(RegExp.$1) : 100,
    step: s.match(/step="(-?[\d.]+)"/) ? Number(RegExp.$1) : 0.01,
    choices: [...(s.matchAll(/<choice\s+value="([^"]*)"/g) || [])].map(x => x[1]),
    pc: /\btype="percent"/.test(s),
    deg: /\btype="angle"/.test(s)
  };
}
function omFxWriteChannel(ch, v, animate) {
  ch.value = Array.isArray(v) ? v : [v];
  if (animate || (ch.kfs && ch.kfs.length)) {
    ch.kfs = ch.kfs || [];
    const t = H / 1000,
      i = ch.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.001);
    const arr = ch.value;
    if (i >= 0) ch.kfs[i] = { t, v: arr, e: null, easing: null };
    else ch.kfs.push({ t, v: arr, e: null, easing: null });
    ch.kfs.sort((a, b) => a.t - b.t);
  }
}
async function omAddFxToLayer(layer, entry) {
  const e = omEffectObjFromXml(entry.xml, entry.id);
  if (!e) return handle9("[FX] gagal parse efek " + entry.id);
  const snap = sceneSnapshot();
  layer.effects.push(e), pushUndo(snap), V = true;
  handle9("[FX] Tambah efek \"" + entry.name + "\" ke \"" + (layer.label || layer.id) + "\"");
  await omHandle21InContext();
  val2 && val2.renderAt(H);
}
function omOpenFxDialog() {
  const l = omLayerCur();
  if (!l || document.getElementById("om-fx-back")) return;
  omFxDialogLayer = l;
  const back = document.createElement("div");
  back.id = "om-fx-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100004;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="om-dialog" style="max-width:560px;min-width:min(92vw,560px)"><h2>Efek — <span id="om-fx-layer">' + (l.label || l.id) + "</span></h2>" + '<div class="om-fx-tabs"><button type="button" class="om-chip on" data-t="browse">Tambah Efek</button><button type="button" class="om-chip" data-t="set">Efek Aktif (' + (l.effects ? l.effects.length : 0) + ')</button></div>' + '<div id="om-fx-browse"><input type="search" id="om-fx-q" placeholder="Cari efek…" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:9px 10px;margin:8px 0"><div id="om-fx-cats" style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px"></div><div id="om-fx-list" style="max-height:46vh;overflow:auto"></div></div>' + '<div id="om-fx-set" style="display:none;max-height:52vh;overflow:auto"></div></div>';
  document.body.appendChild(back);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) back.remove();
  });
  const tabBtn = (sel) => back.querySelector(sel);
  back.querySelector(".om-fx-tabs").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    back.querySelectorAll(".om-fx-tabs button").forEach(x => x.classList.toggle("on", x === b));
    const t = b.dataset.t;
    back.querySelector("#om-fx-browse").style.display = t === "browse" ? "" : "none";
    back.querySelector("#om-fx-set").style.display = t === "set" ? "" : "none";
    if (t === "set") omFxRenderSet();
  });
  const q = back.querySelector("#om-fx-q");
  q.addEventListener("input", () => omFxRenderBrowse(q.value));
  back.querySelector("#om-fx-list").addEventListener("click", e => {
    const b = e.target.closest("button[data-fx]");
    if (!b) return;
    const entry = omFxIndexCache.byId.get(b.dataset.fx);
    if (entry) omAddFxToLayer(omFxDialogLayer, entry).then(() => {
      back.querySelector(".om-fx-tabs button[data-t='set']").textContent = "Efek Aktif (" + (omFxDialogLayer.effects ? omFxDialogLayer.effects.length : 0) + ")";
      omFxRenderSet();
    });
  });
  back.querySelector("#om-fx-set").addEventListener("click", e => {
    const rm = e.target.closest("button[data-fxrm]");
    if (!rm) {
      const tog = e.target.closest("input[data-fxtg]");
      if (tog) {
        const idx = Number(tog.dataset.fxtg), l2 = omFxDialogLayer;
        if (l2 && l2.effects && l2.effects[idx]) {
          const snap = sceneSnapshot();
          l2.effects[idx].hidden = !tog.checked, pushUndo(snap), V = true;
          try { val2 && val2.renderAt(H); } catch (e2) {}
        }
        return;
      }
      return;
    }
    const idx = Number(rm.dataset.fxrm), l2 = omFxDialogLayer;
    if (!l2 || !l2.effects) return;
    const snap = sceneSnapshot();
    l2.effects.splice(idx, 1), pushUndo(snap), V = true;
    handle9("[FX] Efek dihapus dari \"" + (l2.label || l2.id) + "\"");
    try {
      val2.renderAt(H);
    } catch (e2) {}
    omFxRenderSet();
  });
  back.querySelector("#om-fx-set").addEventListener("input", e => {
    const w = e.target.closest("[data-pi]");
    if (!w) return;
    const [fi, pi] = String(w.dataset.pi).split(":").map(Number);
    const l2 = omFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
    if (!p) return;
    if (!w.__snap) {
      w.__snap = sceneSnapshot(), w.__committed = false;
    }
    w.__committed = false;
    let v;
    if (p.dataType === "bool") v = e.target.checked ? 1 : 0;
    else if (p.dataType === "color") v = parseHexColor("ff" + String(e.target.value).slice(1));
    else if (p.dataType === "int") v = parseInt(e.target.value) || 0;
    else v = Number(e.target.value) || 0;
    const animated = !!p.channel.kfs.length;
    omFxWriteChannel(p.channel, v, animated);
    V = true;
    try { val2 && val2.renderAt(H); } catch (e2) {}
  });
  back.querySelector("#om-fx-set").addEventListener("change", e => {
    const w = e.target.closest("[data-pi]");
    if (!w) return;
    if (w.__snap) {
      pushUndo(w.__snap);
      w.__snap = null;
    }
    V = true;
    try { val2 && val2.renderAt(H); } catch (e2) {}
  });
  back.querySelector("#om-fx-set").addEventListener("click", e => {
    const cv = e.target.closest("button[data-fxcurve]");
    if (cv) {
      const [fi, pi] = String(cv.dataset.fxcurve).split(":").map(Number);
      const l2 = omFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
      if (p && p.channel && typeof window.omOpenCurveEditor === "function") {
        window.omOpenCurveEditor({
          layer: l2,
          channel: p.channel,
          title: (fx.name || fx.id) + " - " + p.id
        });
      }
      return;
    }
    const d = e.target.closest("button[data-fxkf]");
    if (!d) return;
    const [fi, pi] = String(d.dataset.fxkf).split(":").map(Number);
    const l2 = omFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
    if (!p) return;
    const snap = sceneSnapshot();
    const cur = p.channel.value || [0];
    omFxWriteChannel(p.channel, cur, true);
    pushUndo(snap), V = true;
    try { val2 && val2.renderAt(H); } catch (e2) {}
    omFxRenderSet();
  });
  omFxOpenBrowse();
}
function omFxOpenBrowse() {
  const list = document.getElementById("om-fx-list");
  if (!list) return;
  list.innerHTML = '<div class="hint">Menyiapkan katalog efek…</div>';
  omFxIndex().then(idx => {
    const catsEl = document.getElementById("om-fx-cats");
    const cats = [...new Set(idx.list.map(e => e.cat))].sort();
    const all = document.createElement("button");
    all.type = "button", all.className = "om-chip on", all.textContent = "Semua (" + idx.list.length + ")";
    all.addEventListener("click", () => {
      catsEl.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === all));
      omFxRenderBrowse("");
    });
    catsEl.appendChild(all);
    cats.forEach(c => {
      const n = idx.list.filter(e => e.cat === c).length;
      const b = document.createElement("button");
      b.type = "button", b.className = "om-chip", b.dataset.cat = c, b.textContent = c + " (" + n + ")";
      b.addEventListener("click", () => {
        catsEl.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
        omFxRenderBrowse(document.getElementById("om-fx-q").value);
      });
      catsEl.appendChild(b);
    });
    omFxRenderBrowse("");
  }).catch(e => {
    list.innerHTML = '<div class="hint">Katalog gagal dimuat: ' + e.message + '</div>';
  });
}
function omFxRenderBrowse(qstr) {
  const list = document.getElementById("om-fx-list");
  if (!list || !omFxIndexCache) return;
  const activeCat = document.querySelector("#om-fx-cats .om-chip.on");
  const cat = activeCat && activeCat.dataset.cat;
  const qc = (qstr || "").toLowerCase().trim();
  const items = omFxIndexCache.list.filter(e => (!cat || e.cat === cat) && (!qc || e.name.toLowerCase().includes(qc) || e.id.toLowerCase().includes(qc)));
  list.innerHTML = items.length ? items.map(e => '<button type="button" class="btn sm" data-fx="' + e.id + '" style="width:100%;text-align:left;margin-bottom:5px">' + e.name + ' <span style="opacity:.6;font-size:.68rem">' + e.cat + '</span></button>').join("") : '<div class="hint">Efek tidak ditemukan</div>';
}
function omFxWidget(dt, p, entry, fi, pi) {
  const ch = p.channel || { value: [0], kfs: [] };
  p.channel = ch;
  const v0 = ch.value[0];
  const idSafe = fi + ":" + pi;
  if (dt === "bool") return '<label class="check"><input type="checkbox" data-pi="' + idSafe + '"' + (v0 ? " checked" : "") + '><span>aktif</span></label>';
  if (dt === "color") {
    const hex = omHexFrom(ch.value);
    return '<div class="om-props-row"><input type="color" data-pi="' + idSafe + '" value="' + hex + '" title="warna"></div>';
  }
  if (dt === "int") {
    const d = omFxParamDef(entry, p.id);
    if (d && d.choices && d.choices.length) return '<select data-pi="' + idSafe + '">' + d.choices.map((c, i) => '<option value="' + i + '"' + (Math.round(Number(ch.value[0])) === i ? " selected" : "") + ">" + c + "</option>").join("") + '</select>';
    return '<input type="number" data-pi="' + idSafe + '" step="1" value="' + Number(ch.value[0]) + '">';
  }
  const d = omFxParamDef(entry, p.id) || {};
  const step = d.step || 0.01;
  const min = d.min;
  const max = d.max;
  const cur = Number(ch.value[0]);
  return '<input type="range" data-pi="' + idSafe + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + cur + '"> <b data-v="' + idSafe + '">' + cur.toFixed(2) + '</b>';
}
function omFxRenderSet() {
  const box = document.getElementById("om-fx-set");
  const l2 = omFxDialogLayer;
  if (!box || !l2) return;
  box.innerHTML = "";
  (l2.effects || []).forEach((fx, fi) => {
    const entry = omFxIndexCache && omFxIndexCache.byId.get(fx.id);
    const row = document.createElement("div");
    row.style.cssText = "border:1px solid var(--line2);border-radius:10px;padding:8px;margin-bottom:8px";
    row.innerHTML = '<div class="om-props-row" style="justify-content:space-between"><span style="font-weight:600;font-size:.82rem">' + (entry ? entry.name : fx.shortId || fx.id) + '</span><span class="om-props-row"><label class="check"><input type="checkbox" data-fxtg="' + fi + '"' + ((fx.hidden === true || fx.hidden === "true") ? "" : " checked") + '><span>on</span></label><button type="button" class="btn sm" data-fxrm="' + fi + '">✕ hapus</button></span></div>';
    (fx.params || []).forEach((p, pi) => {
      if (p.dataType === "texture") return;
      const wr = document.createElement("div");
      wr.className = "om-props-row";
      wr.style.cssText = "margin-top:6px;gap:6px";
      const hasKfs = p.channel && p.channel.kfs && p.channel.kfs.length >= 2;
      wr.innerHTML = '<span style="font-size:.72rem;min-width:80px;color:var(--muted)">' + p.id + '</span>' + omFxWidget(p.dataType, p, entry, fi, pi) + '<button type="button" class="btn sm icon" style="height:26px;padding:0 6px" data-fxkf="' + fi + ':' + pi + '" title="Tambah keyframe" ' + (p.channel.kfs && p.channel.kfs.length ? 'style="height:26px;border-color:var(--accent)"' : "") + '>◇</button>' + (hasKfs ? '<button type="button" class="btn sm icon" style="height:26px;padding:0 6px;margin-left:2px" data-fxcurve="' + fi + ':' + pi + '" title="Kurva Easing Animasi"><img src="./icons/ac_ic_anim_curve.svg" style="width:14px;height:14px;filter:brightness(0) invert(1);"></button>' : '');
      wr.querySelector("[data-v]") || wr.addEventListener("input", e => {
        const vn = wr.querySelector('[data-v="' + fi + ":" + pi + '"]');
        if (vn) vn.textContent = Number(e.target.value).toFixed(2);
      });
      row.appendChild(wr);
    });
    box.appendChild(row);
  });
  if (!l2.effects || !l2.effects.length) box.innerHTML = '<div class="hint">Belum ada efek. Buka tab Tambah Efek.</div>';
}
// wiring: tombol Efek di elem bar vs om-props disable -> sekarang buka dialog
if (document.getElementById("om-elembar")) {
  const btn = [...document.querySelectorAll("#om-elembar button")].find(b => b.dataset.role === "Efek");
  if (btn) {
    btn.disabled = false;
    btn.title = "Browser efek";
    btn.onclick = omOpenFxDialog;
  }
}
// ---------- Keyframe diamond & Curve Editor (transform) ----------
var omActProp = "loc";
function omKeyableOf(t, p) {
  if (p === "gain") {
    const l = omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null;
    return l ? l.gain : null;
  }
  return p === "loc" ? t.location : p === "rot" ? t.rotation : p === "sc" ? t.scale : p === "op" ? t.opacity : p === "skew" ? t.skew : p === "pivot" ? t.pivot : null;
}
function omKfRefresh() {
  const panel = document.getElementById("om-props");
  if (!panel) return;
  const t = readGlobalT && readGlobalT() || null;
  panel.querySelectorAll("button[data-kfp]").forEach(b => {
    const k = t && omKeyableOf(t, b.dataset.kfp);
    b.classList.toggle("on", !!(k && k.kfs && k.kfs.length));
  });
  const cb = panel.querySelector("#om-open-curve");
  const any = t && (["loc", "rot", "sc", "op"].some(n => {
    const k = omKeyableOf(t, n);
    return k && k.kfs && k.kfs.length >= 2;
  }));
  cb && (cb.disabled = !any);
  panel.querySelectorAll("button[data-kfp]").forEach(b => {
    const k = t && omKeyableOf(t, b.dataset.kfp);
    b.title = (k && k.kfs && k.kfs.length) ? "KF aktif (" + k.kfs.length + ")" : "Tambah keyframe";
  });
}
function readGlobalT() {
  const l = omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null;
  return l && l.transform ? l.transform : null;
}
function omKfInsert(propName, optLayer) {
  const l9 = optLayer || (omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null);
  if (l9) l9.userTouched = true;
  if (propName === "gain" && l9) {
    if (!l9.gain) l9.gain = { value: [1], kfs: [] };
    else if (typeof l9.gain === "number") l9.gain = { value: [l9.gain], kfs: [] };
    const k = l9.gain;
    const snap = sceneSnapshot();
    const tt = H / 1000;
    const arr = Array.isArray(k.value) ? k.value.concat() : [Number(k.value) || 1];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = arr;
    else k.kfs.push({ t: tt, v: arr, e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    pushUndo(snap), V = true;
    handle9("[EDIT] Keyframe gain @ " + tt.toFixed(3) + "s");
    try { val2 && val2.renderAt(H); } catch(e){}
    omKfRefresh();
    return;
  }
  if ((propName === "stroke" || propName === "strokeWidth") && l9) {
    if (!l9.strokeKeyable) {
      const curW = l9.strokeWidth !== undefined ? Number(l9.strokeWidth) : 10;
      l9.strokeKeyable = { value: [curW], kfs: [] };
    }
    const k = l9.strokeKeyable;
    const snap = sceneSnapshot();
    const tt = H / 1000;
    const curW = l9.strokeWidth !== undefined ? Number(l9.strokeWidth) : 10;
    k.value = [curW];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = [curW];
    else k.kfs.push({ t: tt, v: [curW], e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    pushUndo(snap), V = true;
    handle9("[EDIT] Keyframe stroke @ " + tt.toFixed(3) + "s");
    try { val2 && val2.renderAt(H); } catch(e){}
    omKfRefresh();
    return;
  }
  if ((propName === "shadow" || propName === "shadowRadius") && l9) {
    if (!l9.shadowKeyable) {
      const curR = l9.shadowRadius !== undefined ? Number(l9.shadowRadius) : 25;
      l9.shadowKeyable = { value: [curR], kfs: [] };
    }
    const k = l9.shadowKeyable;
    const snap = sceneSnapshot();
    const tt = H / 1000;
    const curR = l9.shadowRadius !== undefined ? Number(l9.shadowRadius) : 25;
    k.value = [curR];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = [curR];
    else k.kfs.push({ t: tt, v: [curR], e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    pushUndo(snap), V = true;
    handle9("[EDIT] Keyframe shadow @ " + tt.toFixed(3) + "s");
    try { val2 && val2.renderAt(H); } catch(e){}
    omKfRefresh();
    return;
  }
  const t = readGlobalT();
  if (!t) return;
  const k = omKeyableOf(t, propName);
  if (!k) return;
  const snap = sceneSnapshot();
  const tt = H / 1000;
  const arr = Array.isArray(k.value) ? k.value.concat() : [Number(k.value) || 0];
  k.kfs = k.kfs || [];
  const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.001);
  if (i >= 0) k.kfs[i].v = arr;
  else k.kfs.push({ t: tt, v: arr, e: null, easing: null });
  k.kfs.sort((x, y) => x.t - y.t);
  pushUndo(snap), V = true;
  handle9("[EDIT] Keyframe " + propName + " @ " + (H / 1000).toFixed(3) + "s");
  try {
    val2 && val2.renderAt(H);
  } catch (e) {}
  omKfRefresh();
}
function omKfRemoveAt(propName, optLayer) {
  if (propName === "gain") {
    const l = optLayer || (omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null);
    const k = l ? l.gain : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return handle9("[EDIT] tidak ada keyframe di playhead");
    const snap = sceneSnapshot();
    k.kfs.splice(i, 1), pushUndo(snap), V = true;
    handle9("[EDIT] Keyframe gain dihapus @ " + tt.toFixed(3) + "s");
    try { val2 && val2.renderAt(H); } catch(e){}
    omKfRefresh();
    return;
  }
  if (propName === "stroke" || propName === "strokeWidth") {
    const l = optLayer || (omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null);
    const k = l ? l.strokeKeyable : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return handle9("[EDIT] tidak ada keyframe di playhead");
    const snap = sceneSnapshot();
    k.kfs.splice(i, 1), pushUndo(snap), V = true;
    handle9("[EDIT] Keyframe stroke dihapus @ " + tt.toFixed(3) + "s");
    try { val2 && val2.renderAt(H); } catch(e){}
    omKfRefresh();
    return;
  }
  if (propName === "shadow" || propName === "shadowRadius") {
    const l = optLayer || (omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null);
    const k = l ? l.shadowKeyable : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return handle9("[EDIT] tidak ada keyframe di playhead");
    const snap = sceneSnapshot();
    k.kfs.splice(i, 1), pushUndo(snap), V = true;
    handle9("[EDIT] Keyframe shadow dihapus @ " + tt.toFixed(3) + "s");
    try { val2 && val2.renderAt(H); } catch(e){}
    omKfRefresh();
    return;
  }
  const t = readGlobalT();
  if (!t) return;
  const k = omKeyableOf(t, propName);
  if (!k || !k.kfs || !k.kfs.length) return;
  const tt = H / 1000;
  const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.001);
  if (i < 0) return handle9("[EDIT] tidak ada keyframe di playhead");
  const snap = sceneSnapshot();
  k.kfs.splice(i, 1), pushUndo(snap), V = true;
  handle9("[EDIT] Keyframe " + propName + " dihapus @ " + tt.toFixed(3) + "s");
  try {
    val2 && val2.renderAt(H);
  } catch (e) {}
  omKfRefresh();
}
function omKfSetEasing(propName, token) {
  const t = readGlobalT();
  if (!t) return;
  const k = omKeyableOf(t, propName);
  if (!k || !k.kfs || !k.kfs.length) return;
  const snap = sceneSnapshot();
  k.kfs.forEach(f => {
    f.e = token, f.easing = obj(token);
  });
  pushUndo(snap), V = true;
  handle9("[EDIT] Easing " + propName + " → " + token);
  try {
    val2.renderAt(H);
  } catch (e) {}
}
function omOpenCurve(opts) {
  if (typeof window.omOpenCurveEditor === "function") {
    window.omOpenCurveEditor(opts);
    return;
  }
  const l = omPropsLayerId != null ? omResolveLayer(omPropsLayerId) : null;
  if (!l || !l.transform || document.getElementById("om-curve-back")) return;
  const props = [["loc", "Posisi"], ["rot", "Rotasi"], ["sc", "Skala"], ["op", "Opacity"]];
  const av = props.filter(([n]) => {
    const k = omKeyableOf(l.transform, n);
    return k && k.kfs && k.kfs.length >= 2;
  });
  if (!av.length) return handle9("[EDIT] tambah keyframe dulu (tombol ◇ di panel transform)");
  const curProp = omActProp && av.some(a => a[0] === omActProp) ? omActProp : av[0][0];
  const back = document.createElement("div");
  back.id = "om-curve-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100005;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="om-dialog" style="max-width:460px"><h2>Curve Editor</h2>' + '<label class="field">Properti<select id="om-curve-prop">' + av.map(([n, lab]) => '<option value="' + n + '">' + lab + "</option>").join("") + '</select></label>' + '<canvas id="om-curve-canvas" width="420" height="150" style="width:100%;background:#0c0e14;border:1px solid var(--line2);border-radius:8px"></canvas>' + '<div class="om-props-sec">Easing preset</div><div class="om-chips" id="om-curve-presets" style="margin-bottom:8px"><button type="button" class="om-chip" data-e="linear">Linear</button><button type="button" class="om-chip" data-e="cubicBezier 0.42 0.0 1.0 1.0">Ease In</button><button type="button" class="om-chip" data-e="cubicBezier 0.0 0.0 0.58 1.0">Ease Out</button><button type="button" class="om-chip" data-e="cubicBezier 0.42 0.0 0.58 1.0">Ease In-Out</button></div>' + '<button class="btn sm" type="button" id="om-curve-delkf" style="margin-right:6px">✕ Hapus KF di playhead</button><button class="btn sm primary" type="button" id="om-curve-close">Tutup</button></div>';
  document.body.appendChild(back);
  const sel = back.querySelector("#om-curve-prop");
  sel.value = curProp;
  const cv = back.querySelector("#om-curve-canvas"), g = cv.getContext("2d");
  const dur = () => val && val.totalTime || 10000;
  const draw = () => {
    const t = readGlobalT(), k = t && omKeyableOf(t, sel.value);
    g.clearRect(0, 0, cv.width, cv.height);
    if (!k || !k.kfs || k.kfs.length < 2) return;
    const ks = [...k.kfs].sort((a, b) => a.t - b.t);
    const t0 = ks[0].t, t1 = ks[ks.length - 1].t, span = Math.max(0.001, t1 - t0);
    let mn = Infinity, mx = -Infinity;
    ks.forEach(f => f.v.forEach(v => { mn = Math.min(mn, v), mx = Math.max(mx, v); }));
    if (mx === mn) mx = mn + 1;
    const X = s => (s - t0) / span * cv.width;
    const Y = v => cv.height - (v - mn) / (mx - mn) * (cv.height - 12) - 6;
    // grid
    g.strokeStyle = "rgba(255,255,255,.06)", g.beginPath();
    for (let i = 0; i <= 4; i++) { const x = i / 4 * cv.width; g.moveTo(x, 0), g.lineTo(x, cv.height); }
    g.stroke();
    g.strokeStyle = "#1fc8ee", g.beginPath();
    ks.forEach((f, i) => i ? g.lineTo(X(f.t), Y(f.v[0])) : g.moveTo(X(f.t), Y(f.v[0])));
    g.stroke();
    // playhead
    const pt = (H / 1000 - t0) / span * cv.width;
    g.strokeStyle = "rgba(255,150,80,.9)", g.beginPath(), g.moveTo(pt, 0), g.lineTo(pt, cv.height), g.stroke();
    // kf points
    ks.forEach(f => {
      g.beginPath(), g.arc(X(f.t), Y(f.v[0]), 4, 0, 7), g.fillStyle = "#fff", g.fill();
    });
  };
  sel.addEventListener("change", draw);
  back.querySelector("#om-curve-presets").addEventListener("click", e => {
    const b = e.target.closest("button[data-e]");
    if (!b) return;
    omKfSetEasing(sel.value, b.dataset.e), draw();
  });
  back.querySelector("#om-curve-delkf").addEventListener("click", () => {
    omKfRemoveAt(sel.value), draw();
  });
  back.querySelector("#om-curve-close").addEventListener("click", () => back.remove());
  back.addEventListener("pointerdown", e => {
    if (e.target === back) back.remove();
  });
  draw();
}

export function getVal() { return val; }
export const TeRef = { get value() { return Te; }, set value(v) { Te = v; } };
export function getRuntimeBindings() {
  return { update8, _a, build7, handle9, apply7, get7, update9, ee, ref17, render8, handle12, apply11, get10, getPos, handle14, compute10, bind2, build13, apply13, be, get12, handle17, jumpPrevKeyframeOrBookmark, jumpNextKeyframeOrBookmark, bind3, decodeAudioPeaks, bind4, handle18, compute13, render13, get13, get14, Za, update18, handle21, apply18, get17, bind8, handle22, process20, render17, apply19, get18, build18, bind9, get19, handle24, process22, apply20, compute20, get21, st, process25, vr, vn, replaceMediaForLayer, cloneLayerSafe, splitLayerAt, duplicateLayer, omCopyLayers, omPasteLayers, omCopyStyle, omPasteStyle, omMultiSelectAll, deleteLayer, openLayerCtx, omId, omMeta, omHandle21InContext, omWalkScenes, omTransformXml, omParseLayer, omAddCamera, omAddNull, omAddGroup, omAddMediaFile, omProjectXml, showOmLanding, omProjectId, omNewId, omScheduleSave, omSaveProject, omHexFrom, omSerializeScene, omOpenProject, omResolveLayer, omSetKeyable, omPropsRefresh, omLayerCur, omTrimSide, omMuteToggle, omSetLayerSpeed, omRetime, omToggleFreezeFrame, omToggleReverse, omSetSpeedCurve, omOpenTextDlg, omEffectObjFromXml, omFxParamDef, omFxWriteChannel, omAddFxToLayer, omKeyableOf, omKfInsert, omKfRemoveAt, omKfSetEasing, omOpenCurve, ea, Tn, kt, Me, ye, fe, Ba, Ee, di, re, Po, Dt, Si, Ea, rt, mn, No, _o, xa, nt, Do, Na, ui, fi, yn, D, H, go, V, it, qe, De, Ve, ae, pt, Y };
}

export function getLiveState() {
  return {
  get ea() { return ea; },
  get Tn() { return Tn; },
  get kt() { return kt; },
  get Me() { return Me; },
  get ye() { return ye; },
  get fe() { return fe; },
  get Ba() { return Ba; },
  get Ee() { return Ee; },
  get di() { return di; },
  get re() { return re; },
  get fn() { return fn; },
  get Po() { return Po; },
  get Dt() { return Dt; },
  get Si() { return Si; },
  get Ea() { return Ea; },
  get rt() { return rt; },
  get Nt() { return Nt; },
  get mn() { return mn; },
  get No() { return No; },
  get _o() { return _o; },
  get xa() { return xa; },
  get nt() { return nt; },
  get Do() { return Do; },
  get Na() { return Na; },
  get ui() { return ui; },
  get fi() { return fi; },
  get yn() { return yn; },
  get ge() { return ge; },
  get val2() { return val2; },
  get D() { return D; },
  get H() { return H; },
  set H(v) { H = v; },
  get go() { return go; },
  get V() { return V; },
  set V(v) { V = v; },
  get it() { return it; },
  get flag2() { return flag2; },
  get qe() { return qe; },
  get se() { return se; },
  get De() { return De; },
  get Ve() { return Ve; },
  get ae() { return ae; },
  get pt() { return pt; },
  get ke() { return ke; },
  get Y() { return Y; },
  get at() { return at; },
  get ce() { return ce; },
  get Et() { return Et; },
  get Kt() { return Kt; }
  };
}
