const MUXER_MODULE_URL = 'https://cdn.jsdelivr.net/npm/mediabunny@1.55.6/+esm';
const MAX_VIDEO_PACKET_QUEUE = 6;
const FALLBACK_AUDIO_SAMPLE_RATE = 48000;
const SEEK_TOLERANCE_SEC = 0.002;
const PRESENTED_FRAME_FALLBACK_MS = 100;

const H264_CODEC_PROFILES = [
  { id: 'h264', codec: 'avc1.640033' },
  { id: 'h264', codec: 'avc1.64002A' },
  { id: 'h264', codec: 'avc1.4D0028' },
  { id: 'h264', codec: 'avc1.42E01F' }
];

let muxerModulePromise = null;

function loadMediaMuxer() {
  if (muxerModulePromise === null) {
    muxerModulePromise = import(MUXER_MODULE_URL);
  }
  return muxerModulePromise;
}

function waitForVideoSeekFrame(video, targetTimeSec, timeoutMs = 5000) {
  if (!video) return Promise.resolve();

  return new Promise((resolve, reject) => {
    let finished = false;
    let timeoutTimer = 0;
    let fallbackTimer = 0;
    let frameRequestId = 0;

    const detach = () => {
      clearTimeout(timeoutTimer);
      clearTimeout(fallbackTimer);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('loadeddata', onLoadedData);
      if (frameRequestId && typeof video.cancelVideoFrameCallback === 'function') {
        try {
          video.cancelVideoFrameCallback(frameRequestId);
        } catch {}
      }
      frameRequestId = 0;
    };

    const succeed = (presentedMediaTime = null) => {
      if (finished) return;
      finished = true;
      detach();
      if (Number.isFinite(presentedMediaTime)) {
        video.mcLastPresentedMediaTime = presentedMediaTime;
      }
      resolve();
    };

    const fail = (error) => {
      if (finished) return;
      finished = true;
      detach();
      reject(error);
    };

    const awaitPresentedFrame = () => {
      if (finished || video.readyState < 2) return;
      if (typeof video.requestVideoFrameCallback !== 'function') {
        succeed();
        return;
      }
      try {
        frameRequestId = video.requestVideoFrameCallback((_now, metadata) => {
          if (finished) return;
          const mediaTime = metadata && Number.isFinite(metadata.mediaTime) ? metadata.mediaTime : NaN;
          succeed(mediaTime);
        });
      } catch {
        succeed();
        return;
      }
      fallbackTimer = setTimeout(() => {
        if (video.readyState >= 2) succeed();
      }, PRESENTED_FRAME_FALLBACK_MS);
    };

    const onSeeked = () => awaitPresentedFrame();

    const onLoadedData = () => {
      if (Number.isFinite(video.currentTime) && Math.abs(video.currentTime - targetTimeSec) < SEEK_TOLERANCE_SEC) {
        awaitPresentedFrame();
      }
    };

    timeoutTimer = setTimeout(() => {
      fail(new Error('Timeout menunggu frame video pada ' + targetTimeSec.toFixed(3) + 's.'));
    }, timeoutMs);

    const alreadyAtTarget =
      Number.isFinite(video.currentTime) && Math.abs(video.currentTime - targetTimeSec) < SEEK_TOLERANCE_SEC;

    if (alreadyAtTarget && video.readyState >= 2) {
      awaitPresentedFrame();
      return;
    }
    if (alreadyAtTarget) {
      video.addEventListener('loadeddata', onLoadedData, { once: true });
      if (video.readyState >= 2) awaitPresentedFrame();
      return;
    }

    video.addEventListener('seeked', onSeeked, { once: true });
    try {
      video.currentTime = targetTimeSec;
    } catch (error) {
      fail(error);
    }
  });
}

class Mp4PacketMuxer {
  constructor({ fps }, library) {
    this.library = library;
    this.fps = fps;
    this.output = new library.Output({
      format: new library.Mp4OutputFormat(),
      target: new library.BufferTarget()
    });
    this.videoSource = null;
    this.audioSource = null;
    this.pendingWrites = Promise.resolve();
    this.firstWriteError = null;
    this.videoFrameTotal = 0;
    this.audioPacketTotal = 0;
    this.videoByteTotal = 0;
    this.audioByteTotal = 0;
  }

  static async create({ fps }) {
    const library = await loadMediaMuxer();
    return new Mp4PacketMuxer({ fps }, library);
  }

  addVideoTrack() {
    this.videoSource = new this.library.EncodedVideoPacketSource('avc');
    this.output.addVideoTrack(this.videoSource, { frameRate: this.fps });
  }

  addAudioTrack() {
    this.audioSource = new this.library.EncodedAudioPacketSource('aac');
    this.output.addAudioTrack(this.audioSource);
  }

  start() {
    return this.output.start();
  }

  enqueue(source, chunk, metadata) {
    const packet = this.library.EncodedPacket.fromEncodedChunk(chunk);
    this.pendingWrites = this.pendingWrites
      .then(() => source.add(packet, metadata))
      .catch((error) => {
        if (!this.firstWriteError) this.firstWriteError = error;
      });
    return this.pendingWrites;
  }

  queueFrame(chunk, metadata) {
    this.videoFrameTotal += 1;
    this.videoByteTotal += chunk.byteLength;
    return this.enqueue(this.videoSource, chunk, metadata);
  }

  queueAudioPacket(chunk, metadata) {
    this.audioPacketTotal += 1;
    this.audioByteTotal += chunk.byteLength;
    return this.enqueue(this.audioSource, chunk, metadata);
  }

  get frameCount() {
    return this.videoFrameTotal;
  }

  get audioCount() {
    return this.audioPacketTotal;
  }

  get hasAudio() {
    return this.audioSource !== null;
  }

  get byteLength() {
    return this.videoByteTotal;
  }

  get audioByteLength() {
    return this.audioByteTotal;
  }

  async drain() {
    await this.pendingWrites;
    if (this.firstWriteError) throw this.firstWriteError;
  }

  cancel() {
    this.pendingWrites = this.pendingWrites.catch(() => {});
    try {
      if (this.output && typeof this.output.cancel === 'function') {
        return this.output.cancel();
      }
    } catch {}
    return Promise.resolve();
  }

  async finish() {
    await this.drain();
    await this.output.finalize();
    return this.output.target.buffer;
  }
}

function detectExportApis() {
  return {
    webcodecs: typeof globalThis.VideoEncoder === 'function' && typeof globalThis.VideoFrame === 'function',
    mediaRecorder: typeof globalThis.MediaRecorder === 'function',
    audioEncoder:
      typeof globalThis.AudioEncoder === 'function' &&
      typeof globalThis.AudioData === 'function' &&
      typeof globalThis.OfflineAudioContext === 'function'
  };
}

async function probeVideoEncoderProfile({ width, height, bitrate, fps }) {
  for (const profile of H264_CODEC_PROFILES) {
    const config = {
      codec: profile.codec,
      width,
      height,
      bitrate,
      framerate: fps,
      latencyMode: 'realtime',
      hardwareAcceleration: 'prefer-hardware',
      avc: { format: 'avc' }
    };
    try {
      const support = await VideoEncoder.isConfigSupported(config);
      if (support && support.supported) {
        return { id: profile.id, codec: profile.codec, config };
      }
    } catch {}
  }
  return null;
}

function uniqueValues(values) {
  return values.filter((value, index) => values.indexOf(value) === index);
}

async function probeAudioEncoderProfile({
  sampleRate = FALLBACK_AUDIO_SAMPLE_RATE,
  bitrate = 128000,
  channels = 2
} = {}) {
  if (typeof globalThis.AudioEncoder !== 'function') {
    return { ok: false, reason: 'AudioEncoder tidak tersedia di browser ini' };
  }

  const sampleRateCandidates = uniqueValues([sampleRate, 48000, 44100, 32000, 24000, 22050, 16000]);
  const channelCandidates = uniqueValues([channels, 2, 1]);

  for (const candidateRate of sampleRateCandidates) {
    for (const candidateChannels of channelCandidates) {
      const config = {
        codec: 'mp4a.40.2',
        sampleRate: candidateRate,
        numberOfChannels: candidateChannels,
        bitrate: Math.round(bitrate),
        aac: { format: 'aac' }
      };
      try {
        const support = await AudioEncoder.isConfigSupported(config);
        if (support && support.supported) {
          return {
            ok: true,
            config: support.config || config,
            sampleRate: candidateRate,
            channels: candidateChannels
          };
        }
      } catch {}
    }
  }

  return {
    ok: false,
    reason: 'AudioEncoder menolak AAC di semua kombinasi sample rate dan channel'
  };
}

async function probeExportCapabilities({
  width = 0,
  height = 0,
  bitrate = 6000000,
  fps = 30,
  needAudio = false
} = {}) {
  const apis = detectExportApis();
  const audioNeeded = Boolean(needAudio);
  const report = {
    mode: 'none',
    video: { ok: false, codec: null, reason: '' },
    audio: { ok: !audioNeeded, needed: audioNeeded, reason: '' },
    reason: ''
  };

  if (!apis.webcodecs) {
    report.video = {
      ok: false,
      codec: null,
      reason: 'WebCodecs (VideoEncoder/VideoFrame) tidak tersedia'
    };
  } else {
    const videoMatch = await probeVideoEncoderProfile({ width, height, bitrate, fps });
    report.video = videoMatch
      ? { ok: true, codec: videoMatch.id, config: videoMatch.config }
      : {
          ok: false,
          codec: null,
          reason: 'tidak ada profil H.264 yang didukung encoder perangkat ini'
        };
  }

  if (audioNeeded) {
    if (!apis.audioEncoder) {
      report.audio = {
        ok: false,
        needed: true,
        reason: 'WebCodecs audio (AudioEncoder/AudioData/OfflineAudioContext) tidak tersedia'
      };
    } else {
      const audioMatch = await probeAudioEncoderProfile({ bitrate: 128000 });
      report.audio = audioMatch.ok
        ? {
            ok: true,
            needed: true,
            config: audioMatch.config,
            sampleRate: audioMatch.sampleRate,
            channels: audioMatch.channels
          }
        : { ok: false, needed: true, reason: audioMatch.reason };
    }
  }

  report.audioRequestedButUnavailable = audioNeeded && !report.audio.ok;
  if (report.video.ok) {
    report.mode = 'webcodecs';
  } else if (apis.mediaRecorder) {
    report.mode = 'mediarecorder';
  } else {
    report.mode = 'none';
    report.reason = report.video.reason || 'tidak ada jalur ekspor video yang didukung browser ini';
  }
  return report;
}

export {
  waitForVideoSeekFrame,
  Mp4PacketMuxer,
  MAX_VIDEO_PACKET_QUEUE,
  loadMediaMuxer,
  H264_CODEC_PROFILES,
  detectExportApis,
  probeVideoEncoderProfile,
  probeAudioEncoderProfile,
  probeExportCapabilities
};
