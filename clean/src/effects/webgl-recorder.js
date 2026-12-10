import { setDefaultPrecision, buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState } from './script-runner.js';
import { Oi, parseNumberList, parseHexColor, render, apply, get, obj, ks, _r, ref, vs } from '../core/easing.js';
import { res, ref3, build, obj9, ref5, handle, ref7, max, ref8, get2, update2, build3, compute2, obj10, ref9, ref10, get3, _s, ref12, build4, handle4, process4, compute4, ic, n2, ji, apply4, qi, get4, update3, build5, handle5, omColorToRgba, zs, process5, rc, max2, obj12, get5, update4, obj13, obj14, process6, flag, rn, $t, Gn, we, Xs, Vs } from '../core/geometry.js';

function render4(a, b, c = 5000) {
  return a ? new Promise((a2, b2) => {
    let flag3 = false,
      n = 0,
      n3 = 0,
      n4 = 0,
      fn8 = () => {
        if (clearTimeout(n), clearTimeout(n4), a.removeEventListener("seeked", fn12), a.removeEventListener("loadeddata", fn13), n3 && typeof a.cancelVideoFrameCallback == "function") try {
          a.cancelVideoFrameCallback(n3);
        } catch {}
        n3 = 0;
      },
      fn9 = a3 => {
        flag3 || (flag3 = true, fn8(), b2(a3));
      },
      fn10 = (a3 = null) => {
        flag3 || (flag3 = true, fn8(), Number.isFinite(a3) && (a.Re = a3), a2());
      },
      fn11 = () => {
        if (!flag3 && !(a.readyState < 2)) {
          if (typeof a.requestVideoFrameCallback == "function") try {
            n3 = a.requestVideoFrameCallback((a3, b3) => {
              if (flag3) return;
              let val3 = b3 && Number.isFinite(b3.mediaTime) ? b3.mediaTime : NaN;
              fn10(val3);
            }), n4 = setTimeout(() => {
              a.readyState >= 2 && fn10();
            }, 100);
            return;
          } catch {}
          fn10();
        }
      },
      fn12 = () => {
        fn11();
      },
      fn13 = () => {
        Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002 && fn11();
      };
    if (n = setTimeout(() => {
      fn9(new Error("Timeout menunggu frame video pada " + b.toFixed(3) + 's.'));
    }, c), Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002 && a.readyState >= 2) {
      fn11();
      return;
    }
    if (Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002) {
      a.addEventListener("loadeddata", fn13, {
        once: true
      }), a.readyState >= 2 && fn11();
      return;
    }
    a.addEventListener("seeked", fn12, {
      once: true
    });
    try {
      a.currentTime = b;
    } catch (val3) {
      fn9(val3);
    }
  }) : Promise.resolve();
}

let Qi = null;
const hc = 6;
function apply5() {
  return Qi || (Qi = import("https://cdn.jsdelivr.net/npm/mediabunny@1.55.6/+esm")), Qi;
}
var Ji = class val3 {
    constructor({
      fps: a
    }, b) {
      this.mb = b, this.output = new b.Output({
        format: new b.Mp4OutputFormat(),
        target: new b.BufferTarget()
      }), this.fps = a, this.videoSource = null, this.audioSource = null, this.U = Promise.resolve(), this.ne = null, this.lt = 0, this.ut = 0, this.dt = 0, this.ft = 0;
    }
    static async ["create"]({
      fps: a
    }) {
      let val4 = await apply5();
      return new val3({
        fps: a
      }, val4);
    }
    ["addVideoTrack"]() {
      this.videoSource = new this.mb.EncodedVideoPacketSource("avc"), this.output.addVideoTrack(this.videoSource, {
        frameRate: this.fps
      });
    }
    ["addAudioTrack"]() {
      this.audioSource = new this.mb.EncodedAudioPacketSource("aac"), this.output.addAudioTrack(this.audioSource);
    }
    async ["start"]() {
      await this.output.start();
    }
    ["queueFrame"](a, b) {
      this.lt++, this.dt += a.byteLength;
      let fromEncodedChunk = this.mb.EncodedPacket.fromEncodedChunk(a);
      return this.U = this.U.then(() => this.videoSource.add(fromEncodedChunk, b)).catch(a2 => {
        this.ne || (this.ne = a2);
      }), this.U;
    }
    ["queueAudioPacket"](a, b) {
      this.ut++, this.ft += a.byteLength;
      let fromEncodedChunk = this.mb.EncodedPacket.fromEncodedChunk(a);
      return this.U = this.U.then(() => this.audioSource.add(fromEncodedChunk, b)).catch(a2 => {
        this.ne || (this.ne = a2);
      }), this.U;
    }
    get ["frameCount"]() {
      return this.lt;
    }
    get ["audioCount"]() {
      return this.ut;
    }
    get ["hasAudio"]() {
      return !!this.audioSource;
    }
    get ["byteLength"]() {
      return this.dt;
    }
    get ["audioByteLength"]() {
      return this.ft;
    }
    async ["drain"]() {
      if (await this.U, this.ne) throw this.ne;
    }
    ["cancel"]() {
      this.U = this.U.catch(() => {});
      try {
        if (this.output && typeof this.output.cancel == "function") return this.output.cancel();
      } catch {}
      return Promise.resolve();
    }
    async ["finish"]() {
      return await this.drain(), await this.output.finalize(), this.output.target.buffer;
    }
  },
  pc = [{
    id: "h264",
    codec: "avc1.640033"
  }, {
    id: "h264",
    codec: "avc1.64002A"
  }, {
    id: "h264",
    codec: "avc1.4D0028"
  }, {
    id: "h264",
    codec: "avc1.42E01F"
  }];
function obj15() {
  return {
    webcodecs: typeof globalThis.VideoEncoder == "function" && typeof globalThis.VideoFrame == "function",
    mediaRecorder: typeof globalThis.MediaRecorder == "function",
    audioEncoder: typeof globalThis.AudioEncoder == "function" && typeof globalThis.AudioData == "function" && typeof globalThis.OfflineAudioContext == "function"
  };
}
async function update5({
  width: a,
  height: a2,
  bitrate: a3,
  fps: a4
}) {
  for (let val3 of pc) {
    let obj23 = {
      codec: val3.codec,
      width: a,
      height: a2,
      bitrate: a3,
      framerate: a4,
      latencyMode: "realtime",
      hardwareAcceleration: "prefer-hardware",
      avc: {
        format: "avc"
      }
    };
    try {
      let val4 = await VideoEncoder.isConfigSupported(obj23);
      if (val4 && val4.supported) return {
        ...val3,
        config: obj23
      };
    } catch {}
  }
  return null;
}
const Ft = 48000;
async function obj16({
  sampleRate: a = Ft,
  bitrate: a2 = 128000,
  channels: a3 = 2
} = {}) {
  if (typeof globalThis.AudioEncoder != "function") return {
    ok: false,
    reason: "AudioEncoder tidak ada di browser ini"
  };
  let items3 = [a, 48000, 44100, 32000, 24000, 22050, 16000].filter((a4, b, c) => c.indexOf(a4) === b);
  for (let val3 of items3) for (let val4 of [a3, 2, 1].filter((a4, b, c) => c.indexOf(a4) === b)) {
    let obj23 = {
      codec: "mp4a.40.2",
      sampleRate: val3,
      numberOfChannels: val4,
      bitrate: Math.round(a2),
      aac: {
        format: "aac"
      }
    };
    try {
      let val5 = await AudioEncoder.isConfigSupported(obj23);
      if (val5 && val5.supported) return {
        ok: true,
        config: val5.config || obj23,
        sampleRate: val3,
        channels: val4
      };
    } catch {}
  }
  return {
    ok: false,
    reason: "AudioEncoder menolak AAC di semua kombinasi sample rate / channel"
  };
}
async function handle6({
  width: a = 0,
  height: a2 = 0,
  bitrate: a3 = 6000000,
  fps: a4 = 30,
  needAudio: a5 = false
} = {}) {
  let res5 = obj15(),
    obj23 = {
      mode: "none",
      video: {
        ok: false,
        codec: null,
        reason: ''
      },
      audio: {
        ok: !a5,
        needed: !!a5,
        reason: ''
      },
      reason: ''
    };
  if (res5.webcodecs) {
    let val3 = await update5({
      width: a,
      height: a2,
      bitrate: a3,
      fps: a4
    });
    val3 ? (obj23.mode = "webcodecs", obj23.video = {
      ok: true,
      codec: val3.id,
      config: val3.config
    }) : obj23.video = {
      ok: false,
      codec: null,
      reason: "tidak ada profil H.264 yang didukung encoder perangkat ini"
    };
  } else obj23.video = {
    ok: false,
    codec: null,
    reason: "WebCodecs (VideoEncoder/VideoFrame) tidak ada"
  };
  if (a5) {
    if (!res5.audioEncoder) obj23.audio = {
      ok: false,
      needed: true,
      reason: "WebCodecs audio (AudioEncoder/AudioData/OfflineAudioContext) tidak ada"
    };else {
      let val3 = await obj16({
        bitrate: 128000
      });
      obj23.audio = val3.ok ? {
        ok: true,
        needed: true,
        config: val3.config,
        sampleRate: val3.sampleRate,
        channels: val3.channels
      } : {
        ok: false,
        needed: true,
        reason: val3.reason
      };
    }
  }
  return obj23.audioRequestedButUnavailable = a5 && !obj23.audio.ok, obj23.video.ok ? obj23.mode = "webcodecs" : res5.mediaRecorder ? obj23.mode = "mediarecorder" : obj23.mode = "none", obj23.mode === "none" && (obj23.reason = obj23.video.reason || "tidak ada jalur ekspor video yang didukung browser ini"), obj23;
}


export { render4, Ji, hc, apply5, pc, obj15, update5, obj16, handle6 };
