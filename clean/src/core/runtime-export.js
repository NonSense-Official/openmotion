import { registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { runFFmpegFrameExport, muxVideoWithAudioFFmpeg } from '../io/ffmpeg-export.js';
import {
  loadMediaMuxer,
  probeAudioEncoderProfile,
  detectExportApis,
  probeVideoEncoderProfile,
  Mp4PacketMuxer,
  MAX_VIDEO_PACKET_QUEUE,
} from '../effects/webgl-engine.js';

export function initRuntimeExport() {
  const DEFAULT_SAMPLE_RATE = 48000;
  const MAX_CACHED_AUDIO_BYTES = 96 * 1024 * 1024;
  const decodedAudioCache = new Map();
  let cachedAudioBytes = 0;

  const waitMs = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
  const errorMessage = (error) => String((error && error.message) || error);
  const hasAudioRequest = (audio) => Boolean(
    audio && (audio.url || (Array.isArray(audio.tracks) && audio.tracks.length)),
  );

  function clearAudioCache() {
    decodedAudioCache.clear();
    cachedAudioBytes = 0;
  }

  async function decodeWithMediaLibrary(context, bytes, probeOnly, originalError) {
    const mediaLibrary = await loadMediaMuxer();
    const input = new mediaLibrary.Input({
      source: new mediaLibrary.BlobSource(new Blob([bytes])),
      formats: mediaLibrary.ALL_FORMATS,
    });
    const audioTrack = await input.getPrimaryAudioTrack();
    if (!audioTrack) throw new Error('file ini tidak punya track audio');

    if (probeOnly) {
      if (typeof audioTrack.canDecode === 'function' && !(await audioTrack.canDecode())) {
        throw new Error(
          `codec audio "${audioTrack.codec || '?'}" tidak didukung decoder perangkat ini (${errorMessage(originalError)})`,
        );
      }
      const sink = new mediaLibrary.AudioBufferSink(audioTrack);
      for await (const chunk of sink.buffers()) {
        if (chunk && chunk.buffer) break;
      }
      return null;
    }

    const sink = new mediaLibrary.AudioBufferSink(audioTrack);
    const chunks = [];
    let totalFrames = 0;
    let sampleRate = 0;
    let channelCount = 0;
    for await (const chunk of sink.buffers()) {
      const buffer = chunk.buffer;
      if (!sampleRate) {
        sampleRate = buffer.sampleRate;
        channelCount = buffer.numberOfChannels;
      }
      chunks.push(buffer);
      totalFrames += buffer.length;
    }
    if (!totalFrames) throw new Error('track audio kosong');

    const combined = context.createBuffer(channelCount, totalFrames, sampleRate);
    let writeOffset = 0;
    for (const chunk of chunks) {
      for (let channel = 0; channel < channelCount; channel += 1) {
        const sourceChannel = Math.min(channel, chunk.numberOfChannels - 1);
        combined.copyToChannel(chunk.getChannelData(sourceChannel), channel, writeOffset);
      }
      writeOffset += chunk.length;
    }
    return combined;
  }

  async function decodeAudioSource(context, url, onProgress = () => {}, { probeOnly = false } = {}) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`gagal memuat audio: HTTP ${response.status}`);
    const bytes = await response.arrayBuffer();
    onProgress({ phase: 'audio', stage: 'decode', bytes: bytes.byteLength });

    const headerPreview = Array.from(new Uint8Array(bytes.slice(0, 12)))
      .map((byte) => (byte >= 32 && byte < 127 ? String.fromCharCode(byte) : '.'))
      .join('');
    onProgress({
      phase: 'audio',
      stage: 'fallback',
      message: `sumber ${String(url).slice(-60)} | ${response.headers.get('content-type') || '?'} | ${bytes.byteLength} B | header "${headerPreview}"`,
    });

    try {
      return await context.decodeAudioData(bytes.slice(0));
    } catch (decodeError) {
      onProgress({
        phase: 'audio',
        stage: 'fallback',
        message: `decodeAudioData gagal, coba demux Mediabunny: ${errorMessage(decodeError)}`,
      });
      return decodeWithMediaLibrary(context, bytes, probeOnly, decodeError);
    }
  }

  async function preflightAudioSources(sources, {
    sampleRate = DEFAULT_SAMPLE_RATE,
    onProgress = () => {},
    isCancelled = () => false,
  } = {}) {
    const result = { ok: [], failed: [] };
    const checkedByUrl = new Map();
    const requested = (sources || []).filter((source) => source && source.url);

    if (typeof globalThis.OfflineAudioContext !== 'function') {
      for (const source of requested) {
        result.failed.push({
          url: source.url,
          label: source.label || 'audio',
          reason: 'OfflineAudioContext tidak ada di browser ini',
        });
      }
      return result;
    }

    const probeContext = new OfflineAudioContext(2, 1, sampleRate);
    let checkedCount = 0;

    for (const source of requested) {
      if (isCancelled()) break;
      checkedCount += 1;
      const label = source.label || 'audio';

      if (checkedByUrl.has(source.url)) {
        const previous = checkedByUrl.get(source.url);
        if (previous.error) {
          result.failed.push({ url: source.url, label, reason: previous.error });
        } else {
          result.ok.push({ url: source.url, label });
        }
        continue;
      }

      const startedAt = performance.now();
      const reportWaiting = () => onProgress({
        phase: 'audio',
        stage: 'preflight',
        message: `Memeriksa audio ${checkedCount}/${requested.length}: ${label} (${Math.round((performance.now() - startedAt) / 1000)} dtk)`,
      });
      reportWaiting();
      const waitingTimer = setInterval(reportWaiting, 1000);

      try {
        const decoded = await decodeAudioSource(probeContext, source.url, () => {}, { probeOnly: true });
        if (decoded) {
          const decodedBytes = decoded.length * decoded.numberOfChannels * 4;
          if (cachedAudioBytes + decodedBytes <= MAX_CACHED_AUDIO_BYTES) {
            decodedAudioCache.set(source.url, decoded);
            cachedAudioBytes += decodedBytes;
          }
        }
        checkedByUrl.set(source.url, {});
        result.ok.push({ url: source.url, label });
      } catch (error) {
        const reason = errorMessage(error);
        checkedByUrl.set(source.url, { error: reason });
        result.failed.push({ url: source.url, label, reason });
      } finally {
        clearInterval(waitingTimer);
      }
    }

    return result;
  }

  function gainAtPosition(points, position) {
    if (!points || !points.length) return 1;
    if (position <= points[0][0]) return points[0][1];
    for (let index = 1; index < points.length; index += 1) {
      if (position > points[index][0]) continue;
      const [previousPosition, previousGain] = points[index - 1];
      const [nextPosition, nextGain] = points[index];
      const fraction = nextPosition === previousPosition
        ? 0
        : (position - previousPosition) / (nextPosition - previousPosition);
      return previousGain + (nextGain - previousGain) * fraction;
    }
    return points[points.length - 1][1];
  }

  const clampPlaybackRate = (rate) => Math.max(0.0625, Math.min(4, Number(rate) || 1));

  async function mixAudioTracks({
    url,
    tracks = null,
    startMs = 0,
    endMs,
    rate = 1,
    offsetMs = 0,
    inTimeMs = 0,
    sampleRate = DEFAULT_SAMPLE_RATE,
    channels = 2,
    onProgress = () => {},
  }) {
    if (typeof globalThis.OfflineAudioContext !== 'function') {
      throw new Error('OfflineAudioContext tidak ada di browser ini');
    }

    const durationSeconds = Math.max(0, (endMs - startMs) / 1000);
    const frameCount = Math.max(1, Math.round(durationSeconds * sampleRate));
    const context = new OfflineAudioContext(channels, frameCount, sampleRate);
    const decodedByUrl = new Map();

    const loadTrackAudio = async (trackUrl) => {
      if (decodedByUrl.has(trackUrl)) return decodedByUrl.get(trackUrl);
      const decoded = decodedAudioCache.get(trackUrl)
        || (await decodeAudioSource(context, trackUrl, onProgress));
      decodedByUrl.set(trackUrl, decoded);
      return decoded;
    };

    const trackList = Array.isArray(tracks) && tracks.length
      ? tracks
      : [{
        url,
        rate,
        offsetMs,
        inTimeMs,
        layerStartMs: 0,
        layerEndMs: endMs,
        speed: 1,
      }];

    const skippedReasons = [];
    let scheduledTracks = 0;

    for (const track of trackList) {
      if (!track || !track.url) continue;

      let buffer;
      try {
        buffer = await loadTrackAudio(track.url);
      } catch (error) {
        skippedReasons.push(errorMessage(error));
        onProgress({
          phase: 'audio',
          stage: 'skip',
          url: track.url,
          message: `track dilewati: ${errorMessage(error)}`,
        });
        continue;
      }

      const playbackRate = clampPlaybackRate(
        (track.speed || 1) * (track.rate != null ? track.rate : rate),
      );
      const layerStartMs = Number.isFinite(track.layerStartMs) ? track.layerStartMs : startMs;
      const layerEndMs = Number.isFinite(track.layerEndMs) ? track.layerEndMs : endMs;
      const trackOffsetMs = Number(track.offsetMs != null ? track.offsetMs : offsetMs) || 0;
      const sourceInMs = Math.max(0, Number(track.inTimeMs) || 0);
      const audibleStartMs = Math.max(startMs, layerStartMs);
      const audibleEndMs = Math.min(endMs, layerEndMs);
      if (audibleEndMs <= audibleStartMs) continue;

      let scheduleStartMs = audibleStartMs;
      let sourceStartMs = sourceInMs + (scheduleStartMs - trackOffsetMs - layerStartMs) * playbackRate;
      if (sourceStartMs < 0) {
        scheduleStartMs += -sourceStartMs / playbackRate;
        sourceStartMs = 0;
      }
      if (scheduleStartMs >= audibleEndMs) continue;

      const startOffsetSeconds = (scheduleStartMs - startMs) / 1000;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = playbackRate;
      const gainNode = context.createGain();
      source.connect(gainNode);
      gainNode.connect(context.destination);

      const gainPoints = Array.isArray(track.gainPoints) && track.gainPoints.length
        ? track.gainPoints
        : [[0, 1], [1, 1]];
      const layerDurationMs = layerEndMs > layerStartMs ? layerEndMs - layerStartMs : 1;
      const gainStepCount = 32;
      for (let step = 0; step <= gainStepCount; step += 1) {
        const atMs = scheduleStartMs + (audibleEndMs - scheduleStartMs) * (step / gainStepCount);
        const position = Math.min(1, Math.max(0, (atMs - layerStartMs) / layerDurationMs));
        const gain = Math.max(0, Math.min(1, gainAtPosition(gainPoints, position)));
        gainNode.gain.setValueAtTime(gain, startOffsetSeconds + (atMs - scheduleStartMs) / 1000);
      }

      source.start(startOffsetSeconds, sourceStartMs / 1000);
      source.stop(startOffsetSeconds + (audibleEndMs - scheduleStartMs) / 1000 + 0.001);
      scheduledTracks += 1;

      const startPosition = Math.min(
        1,
        Math.max(0, (scheduleStartMs - layerStartMs) / layerDurationMs),
      );
      onProgress({
        phase: 'audio',
        stage: 'info',
        message: `track ${String(track.url).slice(-40)}: ${buffer.duration.toFixed(2)}s, ${buffer.numberOfChannels}ch, layer ${(layerStartMs / 1000).toFixed(1)}-${(layerEndMs / 1000).toFixed(1)}s, mulai sumber ${(sourceStartMs / 1000).toFixed(2)}s, speed ${playbackRate}, gain@mulai ${gainAtPosition(gainPoints, startPosition).toFixed(2)}`,
      });
    }

    if (!scheduledTracks) {
      const detail = skippedReasons.length
        ? `: ${skippedReasons[0]}`
        : ' (semua track di luar rentang ekspor)';
      throw new Error(`tidak ada audio yang bisa dicampur${detail}`);
    }

    onProgress({
      phase: 'audio',
      stage: 'render',
      frames: frameCount,
      decoded: decodedByUrl.size,
    });
    const rendered = await context.startRendering();

    let peakAmplitude = 0;
    for (let channel = 0; channel < rendered.numberOfChannels; channel += 1) {
      const samples = rendered.getChannelData(channel);
      for (let index = 0; index < samples.length; index += 7) {
        peakAmplitude = Math.max(peakAmplitude, Math.abs(samples[index]));
      }
    }
    onProgress({
      phase: 'audio',
      stage: 'info',
      message: `hasil campuran: ${scheduledTracks} track, puncak amplitudo ${peakAmplitude.toFixed(3)}${peakAmplitude < 0.001 ? ' (SENYAP)' : ''}`,
    });

    return rendered;
  }

  async function resampleBuffer(buffer, channels, sampleRate, durationSeconds) {
    const context = new OfflineAudioContext(
      channels,
      Math.round(durationSeconds * sampleRate),
      sampleRate,
    );
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start(0);
    return context.startRendering();
  }

  async function encodeMixedAudio({
    url,
    tracks = null,
    startMs = 0,
    endMs,
    rate = 1,
    offsetMs = 0,
    inTimeMs = 0,
    sampleRate = DEFAULT_SAMPLE_RATE,
    bitrate = 128000,
    onProgress = () => {},
  }) {
    if (typeof globalThis.AudioEncoder !== 'function'
      || typeof globalThis.AudioData !== 'function') {
      throw new Error('WebCodecs audio (AudioEncoder) tidak ada di browser ini');
    }

    const channelCount = 2;
    const durationSeconds = Math.max(0, (endMs - startMs) / 1000);
    const mixed = await mixAudioTracks({
      url,
      tracks,
      startMs,
      endMs,
      rate,
      offsetMs,
      inTimeMs,
      sampleRate,
      channels: channelCount,
      onProgress,
    });

    const profile = await probeAudioEncoderProfile({ sampleRate, bitrate, channels: channelCount });
    if (!profile || !profile.ok) {
      throw new Error('AudioEncoder menolak AAC di semua kombinasi sample rate / channel.');
    }

    const encoderSampleRate = profile.sampleRate;
    const encoderChannels = profile.channels;
    const encoderBuffer = encoderSampleRate === sampleRate && encoderChannels === channelCount
      ? mixed
      : await resampleBuffer(mixed, encoderChannels, encoderSampleRate, durationSeconds);

    const packets = [];
    let encoderError = null;
    const encoder = new AudioEncoder({
      output: (chunk, metadata) => packets.push({ chunk, metadata }),
      error: (error) => { encoderError = error; },
    });
    encoder.configure(profile.config || {
      codec: 'mp4a.40.2',
      sampleRate: encoderSampleRate,
      numberOfChannels: encoderChannels,
      bitrate: Math.round(bitrate),
      aac: { format: 'aac' },
    });

    const framesPerChunk = Math.max(1024, Math.round(encoderSampleRate / 12));
    const channelData = [];
    for (let channel = 0; channel < encoderChannels; channel += 1) {
      channelData.push(encoderBuffer.getChannelData(channel));
    }

    try {
      for (let frameOffset = 0; frameOffset < encoderBuffer.length; frameOffset += framesPerChunk) {
        if (encoderError) throw encoderError;
        const frameCount = Math.min(framesPerChunk, encoderBuffer.length - frameOffset);
        const planarSamples = new Float32Array(frameCount * encoderChannels);
        for (let channel = 0; channel < encoderChannels; channel += 1) {
          planarSamples.set(
            channelData[channel].subarray(frameOffset, frameOffset + frameCount),
            channel * frameCount,
          );
        }

        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate: encoderSampleRate,
          numberOfFrames: frameCount,
          numberOfChannels: encoderChannels,
          timestamp: Math.round((frameOffset / encoderSampleRate) * 1000000),
          data: planarSamples,
        });
        encoder.encode(audioData);
        audioData.close();
        while (encoder.encodeQueueSize > 32) {
          await waitMs(2);
          if (encoderError) throw encoderError;
        }

        if ((frameOffset / framesPerChunk) % 25 === 0) {
          onProgress({
            phase: 'audio',
            stage: 'encode',
            frames: frameOffset + frameCount,
            total: encoderBuffer.length,
            packets: packets.length,
          });
        }
      }
      await encoder.flush();
    } finally {
      try {
        encoder.close();
      } catch {}
    }

    if (encoderError) throw encoderError;
    if (!packets.length) throw new Error('encoder AAC tidak menghasilkan paket audio');
    return {
      packets,
      sampleRate: encoderSampleRate,
      channels: encoderChannels,
      seconds: durationSeconds,
    };
  }

  function createSnapshotCanvas(width, height, fallbackCanvas) {
    if (typeof document === 'undefined' || !document.createElement) {
      return { canvas: fallbackCanvas, ctx: null };
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof ctx.drawImage !== 'function') {
      return { canvas: fallbackCanvas, ctx: null };
    }
    return { canvas, ctx };
  }

  function drawSnapshot(snapshot, sourceCanvas, width, height) {
    if (snapshot.ctx) snapshot.ctx.drawImage(sourceCanvas, 0, 0, width, height);
    return snapshot.canvas;
  }

  function classifyExportFailure(error) {
    if (!error) return 'unknown';
    if (error.cancelled || error.name === 'AbortError' || error.name === 'CancelledError') {
      return 'cancelled';
    }
    if (error.audioFailure) return 'audio';
    if (error.codecFailure) return 'codec';
    if (error.muxFailure) return 'mux';
    if (error.ffmpegFailure) return 'ffmpeg';
    if (error.renderFailure) return 'renderer';
    return 'unknown';
  }

  function shouldFallbackToFfmpeg(error) {
    const kind = classifyExportFailure(error);
    return kind === 'audio' || kind === 'codec' || kind === 'mux';
  }

  function markAsCodecFailure(error) {
    if (error && typeof error === 'object'
      && !error.codecFailure && !error.audioFailure && !error.muxFailure) {
      try {
        error.codecFailure = true;
      } catch {}
    }
    return error;
  }

  const evenDimension = (value) => value - (value % 2);

  async function exportWithWebCodecs({
    canvas,
    renderFrame,
    prepareFrame = null,
    startMs = 0,
    endMs,
    fps = 30,
    bitrate = 6000000,
    onProgress = () => {},
    isCancelled = () => false,
    keyFrameEverySec = 2,
    audio = null,
  }) {
    const width = evenDimension(canvas.width);
    const height = evenDimension(canvas.height);
    const frameIntervalMs = 1000 / fps;
    const totalFrames = Math.max(1, Math.round((endMs - startMs) / frameIntervalMs) + 1);
    const exportApis = detectExportApis();
    const snapshot = createSnapshotCanvas(width, height, canvas);
    const audioRequested = hasAudioRequest(audio);
    const startedAt = performance.now();
    const report = (update) => onProgress({
      total: totalFrames,
      elapsedMs: performance.now() - startedAt,
      ...update,
    });

    if (!exportApis.webcodecs) {
      if (audioRequested) {
        throw new Error('Ekspor audio butuh WebCodecs (VideoEncoder + AudioEncoder). Browser ini tidak punya WebCodecs, dan mode MediaRecorder tidak bisa menyertakan audio. Pilih ekspor video saja, atau pakai browser yang mendukung WebCodecs.');
      }
      report({
        phase: 'prepare',
        stage: 'fallback',
        message: 'WebCodecs tidak ada: memakai MediaRecorder (real-time, tanpa audio)',
      });
      const recorded = await exportWithMediaRecorder({
        canvas,
        snapshot,
        renderFrame,
        startMs,
        intervalMs: frameIntervalMs,
        totalFrames,
        fps,
        report,
        isCancelled,
      });
      recorded.status = recorded.cancelled ? 'cancelled' : 'success';
      recorded.audio = null;
      report({ phase: 'selesai', ...recorded, bytes: recorded.blob.size });
      return recorded;
    }

    const videoProfile = await probeVideoEncoderProfile({ width, height, bitrate, fps });
    if (!videoProfile) {
      const error = new Error('Tidak ada codec video (H.264) yang didukung encoder browser ini.');
      error.codecFailure = true;
      throw error;
    }

    onProgress({
      phase: 'mulai',
      total: totalFrames,
      codec: videoProfile.id,
      width,
      height,
      bitrate,
      fps,
    });

    let encodedAudio = null;
    let audioSummary = null;
    if (audioRequested) {
      report({ phase: 'audio', stage: 'prepare' });
      try {
        encodedAudio = await encodeMixedAudio({
          url: audio.url,
          tracks: audio.tracks || null,
          startMs,
          endMs,
          rate: audio.rate,
          offsetMs: audio.offsetMs,
          inTimeMs: audio.inTimeMs || 0,
          sampleRate: audio.sampleRate || DEFAULT_SAMPLE_RATE,
          bitrate: audio.bitrate || 128000,
          onProgress: (update) => report(update),
        });
      } catch (error) {
        report({ phase: 'audio', stage: 'gagal', message: error.message });
        const wrapped = new Error(
          `Ekspor dibatalkan: track audio diminta tapi gagal disiapkan (${error.message}).`,
        );
        wrapped.audioFailure = true;
        throw wrapped;
      }
    }

    report({ phase: 'mux', stage: 'open' });
    const muxer = await Mp4PacketMuxer.create({ fps });
    muxer.addVideoTrack();
    if (encodedAudio) muxer.addAudioTrack();
    await muxer.start();

    if (encodedAudio) {
      for (const packet of encodedAudio.packets) {
        await muxer.queueAudioPacket(packet.chunk, packet.metadata);
      }
      audioSummary = {
        packets: encodedAudio.packets.length,
        sampleRate: encodedAudio.sampleRate,
        channels: encodedAudio.channels,
        seconds: encodedAudio.seconds,
        bytes: muxer.audioByteLength,
      };
      report({ phase: 'audio', stage: 'ok', ...encodedAudio });
    }

    let encoderError = null;
    const frameStartedAt = new Map();
    const encoderStats = {
      outputCount: 0,
      totalLatency: 0,
      minLatency: Infinity,
      maxLatency: 0,
      maxQueue: 0,
    };
    const encoder = new VideoEncoder({
      output: (chunk, metadata) => {
        const queuedAt = frameStartedAt.get(chunk.timestamp);
        if (queuedAt !== undefined) {
          const latency = performance.now() - queuedAt;
          frameStartedAt.delete(chunk.timestamp);
          encoderStats.outputCount += 1;
          encoderStats.totalLatency += latency;
          encoderStats.minLatency = Math.min(encoderStats.minLatency, latency);
          encoderStats.maxLatency = Math.max(encoderStats.maxLatency, latency);
        }
        muxer.queueFrame(chunk, metadata);
      },
      error: (error) => { encoderError = error; },
    });

    try {
      encoder.configure(videoProfile.config);
    } catch (error) {
      try {
        encoder.close();
      } catch {}
      const wrapped = new Error(
        `VideoEncoder menolak konfigurasi ${videoProfile.id} ${width}x${height}: ${error.message}`,
      );
      wrapped.codecFailure = true;
      throw wrapped;
    }

    const keyFrameInterval = Math.max(1, Math.round(fps * keyFrameEverySec));
    const recentFrameTimes = [];
    let fastestFrameMs = Infinity;
    let slowestFrameMs = 0;
    let cancelled = false;
    const stageTotals = { prepare: 0, render: 0, encode: 0, queue: 0 };

    try {
      for (let frameIndex = 0; frameIndex < totalFrames; frameIndex += 1) {
        if (isCancelled()) {
          cancelled = true;
          break;
        }
        if (encoderError) throw markAsCodecFailure(encoderError);

        const frameStarted = performance.now();
        const frameTimeMs = startMs + frameIndex * frameIntervalMs;
        if (prepareFrame) await prepareFrame(frameTimeMs);
        const preparedAt = performance.now();
        renderFrame(frameTimeMs);
        const renderedAt = performance.now();

        const videoFrame = new VideoFrame(drawSnapshot(snapshot, canvas, width, height), {
          timestamp: Math.round(frameIndex * frameIntervalMs * 1000),
          duration: Math.round(frameIntervalMs * 1000),
        });
        frameStartedAt.set(videoFrame.timestamp, performance.now());
        encoder.encode(videoFrame, { keyFrame: frameIndex % keyFrameInterval === 0 });
        encoderStats.maxQueue = Math.max(encoderStats.maxQueue, encoder.encodeQueueSize);
        videoFrame.close();
        const encodedAt = performance.now();

        while (encoder.encodeQueueSize > MAX_VIDEO_PACKET_QUEUE) {
          await waitMs(2);
          if (encoderError) throw markAsCodecFailure(encoderError);
        }
        const queueWaitedAt = performance.now();

        stageTotals.prepare += preparedAt - frameStarted;
        stageTotals.render += renderedAt - preparedAt;
        stageTotals.encode += encodedAt - renderedAt;
        stageTotals.queue += queueWaitedAt - encodedAt;

        const frameDurationMs = performance.now() - frameStarted;
        recentFrameTimes.push(frameDurationMs);
        if (recentFrameTimes.length > 60) recentFrameTimes.shift();
        fastestFrameMs = Math.min(fastestFrameMs, frameDurationMs);
        slowestFrameMs = Math.max(slowestFrameMs, frameDurationMs);
        const averageFrameMs = recentFrameTimes.reduce((sum, value) => sum + value, 0)
          / recentFrameTimes.length;

        report({
          phase: 'render',
          frame: frameIndex + 1,
          msPerFrame: frameDurationMs,
          avgMs: averageFrameMs,
          minMs: fastestFrameMs,
          maxMs: slowestFrameMs,
          renderFps: 1000 / averageFrameMs,
          etaMs: averageFrameMs * (totalFrames - frameIndex - 1),
          encodedBytes: muxer.byteLength,
        });
        await waitMs(0);
      }

      if (!cancelled) {
        report({
          phase: 'encode',
          stage: 'flush',
          frame: muxer.frameCount,
          encodedBytes: muxer.byteLength,
        });
        try {
          await encoder.flush();
        } catch (error) {
          throw markAsCodecFailure(error);
        }
        const averageLatency = encoderStats.outputCount
          ? encoderStats.totalLatency / encoderStats.outputCount
          : 0;
        console.log('[VideoEncoder]', {
          outputCount: encoderStats.outputCount,
          avgLatencyMs: Math.round(averageLatency * 10) / 10,
          minLatencyMs: Math.round(encoderStats.minLatency * 10) / 10,
          maxLatencyMs: Math.round(encoderStats.maxLatency * 10) / 10,
          maxQueue: encoderStats.maxQueue,
        });
      }
    } catch (error) {
      try {
        muxer.cancel();
      } catch {}
      throw error;
    } finally {
      try {
        encoder.close();
      } catch {}
    }

    if (cancelled) {
      try {
        muxer.cancel();
      } catch {}
      const cancelledResult = {
        status: 'cancelled',
        cancelled: true,
        blob: null,
        codec: videoProfile.id,
        width,
        height,
        fps,
        frames: muxer.frameCount,
        mode: 'webcodecs',
        audio: null,
      };
      report({ phase: 'batal', ...cancelledResult });
      return cancelledResult;
    }

    report({ phase: 'finalize' });
    let mp4Bytes;
    try {
      mp4Bytes = await muxer.finish();
    } catch (error) {
      const wrapped = error && typeof error === 'object' ? error : new Error(String(error));
      wrapped.muxFailure = true;
      throw wrapped;
    }

    const result = {
      status: 'success',
      cancelled: false,
      blob: new Blob([mp4Bytes], { type: 'video/mp4' }),
      codec: videoProfile.id,
      width,
      height,
      fps,
      frames: muxer.frameCount,
      mode: 'webcodecs',
      bitrate,
      audio: audioSummary,
      audioError: null,
      profile: Object.fromEntries(
        Object.entries(stageTotals).map(([stage, total]) => [
          stage,
          total / Math.max(1, muxer.frameCount),
        ]),
      ),
    };
    report({ phase: 'selesai', ...result, bytes: result.blob.size });
    return result;
  }

  function buildAudioMixRequest(audio, startMs, endMs) {
    return {
      url: audio.url,
      tracks: audio.tracks || null,
      startMs,
      endMs,
      rate: audio.rate,
      offsetMs: audio.offsetMs,
      inTimeMs: audio.inTimeMs || 0,
      sampleRate: audio.sampleRate || DEFAULT_SAMPLE_RATE,
      channels: 2,
    };
  }

  function announceFfmpegFallback(onProgress) {
    onProgress({
      phase: 'fallback',
      stage: 'fallback-select',
      message: 'Menggunakan FFmpeg WASM (software encode, bisa lambat) sebagai fallback audio/video.',
    });
  }

  async function exportVideo(options = {}) {
    const {
      onProgress = () => {},
      isCancelled = () => false,
      audio = null,
      forceFFmpeg = false,
      codec = 'h264',
    } = options;
    const audioRequested = hasAudioRequest(audio);

    if (forceFFmpeg) {
      console.warn(`[Export] Falling back to FFmpeg WASM${audioRequested ? ' (audio requested)' : ''}`);
      onProgress({
        phase: 'fallback',
        stage: 'select',
        message: audioRequested ? 'WebCodecs audio failed' : 'WebCodecs video tidak dipakai',
      });
      announceFfmpegFallback(onProgress);
    } else {
      try {
        return await exportWithWebCodecs(options);
      } catch (error) {
        const failureKind = classifyExportFailure(error);
        if (failureKind === 'cancelled' || isCancelled() || !shouldFallbackToFfmpeg(error)) {
          throw error;
        }

        console.warn(
          `[Export] WebCodecs ${failureKind === 'audio' ? 'audio' : 'codec'} failed: ${error.message}`,
        );
        console.warn('[Export] Falling back to FFmpeg WASM');
        onProgress({
          phase: 'fallback',
          stage: 'select',
          message: `${failureKind === 'audio' ? 'WebCodecs audio failed' : 'WebCodecs video codec failed'}: ${error.message || ''}`.trim(),
        });

        if (failureKind === 'audio' && audioRequested) {
          const hybridResult = await tryHybridExport(options);
          if (hybridResult) return hybridResult;
        }
        announceFfmpegFallback(onProgress);
      }
    }

    return exportWithFfmpeg(options, { audioRequested, codec });
  }

  async function tryHybridExport(options) {
    const {
      onProgress = () => {},
      isCancelled = () => false,
      audio = null,
      startMs = 0,
      endMs,
    } = options;

    onProgress({
      phase: 'fallback',
      stage: 'hybrid',
      message: 'Menyiapkan audio (mode cepat)…',
    });

    let mixedAudio;
    try {
      mixedAudio = await mixAudioTracks({
        ...buildAudioMixRequest(audio, startMs, endMs),
        onProgress,
      });
    } catch (error) {
      const wrapped = new Error(`Campuran audio gagal disiapkan: ${errorMessage(error)}`);
      wrapped.audioFailure = true;
      wrapped.cause = error;
      throw wrapped;
    }

    if (!mixedAudio || !mixedAudio.length) {
      const error = new Error(
        'Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.',
      );
      error.audioFailure = true;
      throw error;
    }

    onProgress({
      phase: 'fallback',
      stage: 'hybrid',
      message: 'Video WebCodecs + audio FFmpeg (mode cepat).',
    });

    let videoResult;
    try {
      videoResult = await exportWithWebCodecs({ ...options, audio: null, forceFFmpeg: undefined });
    } catch (error) {
      const failureKind = classifyExportFailure(error);
      if (isCancelled() || failureKind === 'cancelled' || failureKind === 'renderer') throw error;
      onProgress({
        phase: 'fallback',
        stage: 'hybrid-fail',
        message: `Video WebCodecs tidak bisa: ${errorMessage(error)}`,
      });
      return null;
    }

    if (!videoResult) return null;
    if (videoResult.cancelled || videoResult.status === 'cancelled') return videoResult;
    if (videoResult.status !== 'success' || !videoResult.blob) return null;
    if (isCancelled()) return videoResult;

    try {
      const videoBytes = new Uint8Array(await videoResult.blob.arrayBuffer());
      const muxedResult = await muxVideoWithAudioFFmpeg({
        videoBytes,
        videoCodec: videoResult.codec,
        width: videoResult.width,
        height: videoResult.height,
        fps: videoResult.fps,
        frames: videoResult.frames,
        renderAudio: async () => mixedAudio,
        onProgress,
        isCancelled,
      });
      muxedResult.profile = videoResult.profile;
      muxedResult.bitrate = videoResult.bitrate;
      return muxedResult;
    } catch (error) {
      if (error && error.ffmpegFailure) throw error;
      onProgress({
        phase: 'fallback',
        stage: 'hybrid-fail',
        message: `Mux audio FFmpeg gagal: ${errorMessage(error)}`,
      });
      return null;
    }
  }

  async function exportWithFfmpeg(options, { audioRequested, codec }) {
    const {
      canvas,
      renderFrame,
      prepareFrame = null,
      startMs = 0,
      endMs,
      fps = 30,
      bitrate = 6000000,
      onProgress = () => {},
      isCancelled = () => false,
      audio = null,
    } = options;

    console.log('[Export] Loading FFmpeg WASM...');
    onProgress({
      phase: 'fallback',
      stage: 'ffmpeg-load',
      message: 'Memuat FFmpeg WASM...',
    });

    const snapshot = createSnapshotCanvas(
      evenDimension(canvas.width),
      evenDimension(canvas.height),
      canvas,
    );
    return runFFmpegFrameExport({
      canvas,
      snapshot,
      renderFrame,
      prepareFrame,
      startMs,
      endMs,
      fps,
      bitrate,
      codec,
      audioRequested,
      renderAudio: audioRequested
        ? () => mixAudioTracks({
          ...buildAudioMixRequest(audio, startMs, endMs),
          onProgress,
        })
        : null,
      onProgress,
      isCancelled,
    });
  }

  async function exportWithMediaRecorder({
    canvas,
    snapshot,
    renderFrame,
    startMs,
    intervalMs,
    totalFrames,
    fps,
    report,
    isCancelled,
  }) {
    const captureCanvas = snapshot && snapshot.canvas
      && typeof snapshot.canvas.captureStream === 'function'
      ? snapshot.canvas
      : canvas;
    if (typeof captureCanvas.captureStream !== 'function') {
      throw new Error('Browser ini tidak mendukung WebCodecs maupun captureStream.');
    }

    const stream = captureCanvas.captureStream(0);
    const videoTrack = stream.getVideoTracks()[0];
    const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find((candidate) => MediaRecorder.isTypeSupported(candidate)) || 'video/webm';
    const recordedChunks = [];
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 6000000,
    });
    recorder.ondataavailable = (event) => {
      if (event.data.size) recordedChunks.push(event.data);
    };
    const stopped = new Promise((resolve) => {
      recorder.onstop = resolve;
    });

    recorder.start();
    const startedAt = performance.now();
    const recentFrameTimes = [];
    let renderedFrames = 0;

    for (let frameIndex = 0; frameIndex < totalFrames && !isCancelled(); frameIndex += 1) {
      const frameStarted = performance.now();
      renderFrame(startMs + frameIndex * intervalMs);
      drawSnapshot(snapshot, canvas, canvas.width, canvas.height);
      videoTrack.requestFrame();
      renderedFrames += 1;

      const frameDurationMs = performance.now() - frameStarted;
      recentFrameTimes.push(frameDurationMs);
      if (recentFrameTimes.length > 60) recentFrameTimes.shift();
      const averageFrameMs = recentFrameTimes.reduce((sum, value) => sum + value, 0)
        / recentFrameTimes.length;

      report({
        phase: 'render',
        frame: frameIndex + 1,
        msPerFrame: frameDurationMs,
        avgMs: averageFrameMs,
        minMs: Math.min(...recentFrameTimes),
        maxMs: Math.max(...recentFrameTimes),
        renderFps: 1000 / averageFrameMs,
        etaMs: 0,
        encodedBytes: 0,
        realtime: true,
      });

      await waitMs(Math.max(0, intervalMs - (performance.now() - frameStarted)));
    }

    recorder.stop();
    await stopped;

    const cancelled = isCancelled();
    if (cancelled) {
      try {
        videoTrack.stop();
      } catch {}
    }

    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const result = {
      status: cancelled ? 'cancelled' : 'success',
      blob,
      codec: mimeType,
      width: canvas.width,
      height: canvas.height,
      fps,
      frames: renderedFrames,
      mode: 'mediarecorder',
      realtime: true,
      cancelled,
      elapsedMs: performance.now() - startedAt,
    };
    report({ phase: 'selesai', ...result, bytes: blob.size });
    return result;
  }

  const legacySchemePattern = /^(?:mc|mcproj|mcres|mcv):/i;
  const videoExtensionPattern = /\.(mp4|webm|mov|m4v|ogv)$/i;
  const imageExtensionPattern = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
  const audioExtensionPattern = /\.(mp3|m4a|aac|wav|ogg|opus)$/i;

  function detectMediaKind(mimeType, filename) {
    const normalizedMime = String(mimeType || '').toLowerCase();
    if (normalizedMime.startsWith('video/')) return 'video';
    if (normalizedMime.startsWith('image/')) return 'image';
    if (normalizedMime.startsWith('audio/')) return 'audio';
    if (normalizedMime && !normalizedMime.startsWith('application/octet-stream')) return '';

    const name = String(filename || '');
    if (videoExtensionPattern.test(name)) return 'video';
    if (imageExtensionPattern.test(name)) return 'image';
    if (audioExtensionPattern.test(name)) return 'audio';
    return '';
  }

  function collectNameVariants(value) {
    const trimmed = String(value || '').trim();
    if (!trimmed) return [];

    const variants = new Set();
    const addVariant = (candidate) => {
      if (!candidate) return;
      const lowered = String(candidate).toLowerCase();
      variants.add(lowered);
      try {
        variants.add(decodeURIComponent(lowered));
      } catch {}
    };

    addVariant(trimmed);
    const withoutScheme = trimmed.replace(legacySchemePattern, '');
    addVariant(withoutScheme);
    const baseName = withoutScheme.split(/[\\/]/).pop() || withoutScheme;
    addVariant(baseName);
    addVariant(baseName.replace(/\.[^.]+$/, ''));
    return [...variants];
  }

  function collectAlternateNames(entries, value) {
    const trimmed = String(value ?? '').trim();
    if (!trimmed) return [];

    const alternates = [];
    for (const entry of entries || []) {
      if (!entry) continue;
      if (entry.uri !== trimmed && entry.filename !== trimmed) continue;
      if (entry.filename) alternates.push(entry.filename);
      if (entry.uri && entry.uri !== trimmed) alternates.push(entry.uri);
    }
    return [...new Set(alternates)];
  }

  defineRuntimeProperty(
    'cachedAudioBytes',
    () => cachedAudioBytes,
    (value) => { cachedAudioBytes = value; },
  );
  registerRuntimeExports({
    clearAudioCache: clearAudioCache,
    preflightAudioSources: preflightAudioSources,
    exportVideo: exportVideo,
    detectMediaKind: detectMediaKind,
    collectNameVariants: collectNameVariants,
    collectAlternateNames,
  });
}
