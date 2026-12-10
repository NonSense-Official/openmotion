import {
  buildFragmentShaderSource,
  buildParamNameMap,
  buildVertexShaderSource,
} from './shader-compiler.js';
import { compileScriptEffect } from './script-runner.js';
import { parseHexColor } from '../core/easing.js';
import {
  compileShapeScript,
  computeMediaDrawSize,
  computeMediaSourceCrop,
  convertPointsToPathCommands,
  evaluateChannelInto,
  evaluateMediaTimeSec,
  evaluateScalarChannel,
  evaluateShapeParams,
  formatRgbaString,
  isTimeSeekable,
  normalizeMediaOrientation,
  resolveEffectiveRotationDeg,
  shouldRunEffectCategory,
  UNIT_SCALE_2D,
  waitForMediaMetadata,
} from '../core/geometry.js';
import { waitForVideoSeekFrame } from './webgl-recorder.js';
import { sharedRuntimeState } from '../core/runtime-shared.js';

function errorHeadline(error) {
  return String(error.message).split('\n')[0];
}

function capStyle(value) {
  if (value === 'square') return 'square';
  if (value === 'butt') return 'butt';
  return 'round';
}

function joinStyle(value) {
  if (value === 'bevel') return 'bevel';
  if (value === 'miter') return 'miter';
  return 'round';
}

function strokeSettings(layer) {
  const enabled = layer.strokeEnabled !== undefined
    ? Boolean(layer.strokeEnabled)
    : Boolean(layer.border && layer.border.size > 0);
  const width = layer.strokeWidth !== undefined
    ? Number(layer.strokeWidth)
    : (layer.border ? Number(layer.border.size) : 0);
  let color = '#ffffff';
  if (layer.strokeColor) {
    color = typeof layer.strokeColor === 'string'
      ? layer.strokeColor
      : formatRgbaString(layer.strokeColor);
  } else if (layer.border && layer.border.color) {
    color = formatRgbaString(layer.border.color);
  }
  return {
    enabled,
    width,
    color,
    position: layer.strokePosition || (layer.border ? layer.border.direction : 'outside'),
    cap: capStyle(layer.strokeCap),
    join: joinStyle(layer.strokeJoin),
  };
}

function shadowSettings(layer) {
  const enabled = layer.shadowEnabled !== undefined
    ? Boolean(layer.shadowEnabled)
    : Boolean(layer.shadow && layer.shadow.enabled !== false);
  const radius = layer.shadowRadius !== undefined
    ? Number(layer.shadowRadius)
    : (layer.shadow ? Number(layer.shadow.size) : 0);
  const offsetX = layer.shadowX !== undefined
    ? Number(layer.shadowX)
    : (layer.shadow && layer.shadow.offset ? layer.shadow.offset[0] : 0);
  const offsetY = layer.shadowY !== undefined
    ? Number(layer.shadowY)
    : (layer.shadow && layer.shadow.offset ? layer.shadow.offset[1] : 0);
  const alpha = layer.shadowAlpha !== undefined
    ? Number(layer.shadowAlpha) / 100
    : (layer.shadow && layer.shadow.color ? layer.shadow.color[3] : 0.6);
  let color = [0, 0, 0, 1];
  if (layer.shadowColor) {
    color = typeof layer.shadowColor === 'string'
      ? parseHexColor(layer.shadowColor)
      : layer.shadowColor;
  } else if (layer.shadow && layer.shadow.color) {
    color = layer.shadow.color;
  }
  return { enabled, radius, offsetX, offsetY, alpha, color };
}

function clearFramebuffer(gl) {
  let savedClearColor = null;
  if (typeof gl.getParameter === 'function' && gl.COLOR_CLEAR_VALUE !== undefined) {
    try {
      savedClearColor = gl.getParameter(gl.COLOR_CLEAR_VALUE);
    } catch {
      savedClearColor = null;
    }
  }
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (savedClearColor) {
    gl.clearColor(
      savedClearColor[0],
      savedClearColor[1],
      savedClearColor[2],
      savedClearColor[3],
    );
  }
}

export function installLayerDrawMethods(WebGLRenderEngine, getFetcher) {
  const mediaControl = {
    ['$t'](timeMs) {
      if (this.ie.size === 0) {
        this.stats.videoAudioOnly = 0;
        return;
      }
      const activeVideos = this.Ge(timeMs);
      let detachedCount = 0;
      for (const video of this.ie) {
        if (activeVideos.has(video)) {
          this.attachVideoElement(video);
        } else {
          this.disposeLayerResources(video);
          detachedCount += 1;
        }
      }
      this.stats.videoAudioOnly = detachedCount;
    },

    playMedia(rate = 1) {
      this.mediaPlaying = true;
      this.mediaRate = Math.max(0.0625, Math.min(16, Number(rate) || 1));
      const activeVideos = this.Ge(this.timeMs);
      for (const video of this.Xe()) {
        video.je = null;
        video.Re = undefined;
        if (activeVideos.has(video)) this.attachVideoElement(video);
        else this.disposeLayerResources(video);
        try {
          video.playbackRate = this.mediaRate;
          if (video.paused) video.play().catch(() => {});
        } catch {}
      }
    },

    pauseMedia() {
      this.mediaPlaying = false;
      for (const video of this.Xe()) {
        this.disposeLayerResources(video);
        try {
          video.pause();
        } catch {}
      }
    },

    ['Rt'](timeMs) {
      const targets = [];
      const visitScene = (scene, sceneTimeMs) => {
        if (!scene || !scene.layers) return;
        for (const layer of scene.layers) {
          if (layer.hidden || layer.re) continue;
          if (this.hiddenLayers && this.hiddenLayers.has(layer.id)) continue;
          const progress = this.X(layer, sceneTimeMs);
          if (progress === null) continue;
          const layerTimeMs = sceneTimeMs - layer.startTime;
          if (layer.tag === 'embedScene' && layer.scene) {
            visitScene(layer.scene, layerTimeMs);
            continue;
          }
          if (layer.fillType !== 'media') continue;
          const media = this.me(layer);
          if (!media || media.tagName !== 'VIDEO') continue;
          if (evaluateScalarChannel(layer.transform.opacity, progress) <= 0.002) continue;
          const targetSec = evaluateMediaTimeSec(layer, layerTimeMs, media.duration);
          if (targetSec !== null) targets.push({ layer, video: media, targetSec });
        }
      };
      visitScene(this.scene, timeMs);
      return targets;
    },

    ['It'](video, targetSec) {
      const preparedSec = video.je;
      if (preparedSec == null) return false;
      const difference = Math.abs(targetSec - preparedSec);
      if (difference < 0.002) return true;
      if (targetSec < preparedSec) return false;
      const rangeStart = video.Re;
      const rangeLength = video.Ve;
      if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeLength) || rangeLength <= 0) {
        return difference < 0.004;
      }
      if (rangeStart > targetSec + 0.000001) return false;
      return targetSec < rangeStart + rangeLength - 0.002;
    },

    async prepareMedia(timeMs) {
      const targets = this.Rt(timeMs);
      if (targets.length === 0) return 0;
      const latestTargetByVideo = new Map();
      for (const target of targets) latestTargetByVideo.set(target.video, target.targetSec);
      let seekCount = 0;
      await Promise.all([...latestTargetByVideo].map(async ([video, targetSec]) => {
        await waitForMediaMetadata(video);
        if (!video || video.readyState < 2) return;
        if (this.It(video, targetSec)) return;
        if (!isTimeSeekable(video, targetSec)) return;
        seekCount += 1;
        await waitForVideoSeekFrame(video, targetSec);
        video.je = targetSec;
      }));
      return seekCount;
    },
  };
