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
    syncActiveVideos(timeMs) {
      if (this.trackedVideos.size === 0) {
        this.stats.videoAudioOnly = 0;
        return;
      }
      const activeVideos = this.collectActiveVideos(timeMs);
      let detachedCount = 0;
      for (const video of this.trackedVideos) {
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
      const activeVideos = this.collectActiveVideos(this.timeMs);
      for (const video of this.collectSceneVideos()) {
        video.preparedSeekSec = null;
        video.preparedRangeStartSec = undefined;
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
      for (const video of this.collectSceneVideos()) {
        this.disposeLayerResources(video);
        try {
          video.pause();
        } catch {}
      }
    },

    collectVideoSeekTargets(timeMs) {
      const targets = [];
      const visitScene = (scene, sceneTimeMs) => {
        if (!scene || !scene.layers) return;
        for (const layer of scene.layers) {
          if (layer.hidden || layer.hiddenFlag) continue;
          if (this.hiddenLayers && this.hiddenLayers.has(layer.id)) continue;
          const progress = this.layerProgressAtTime(layer, sceneTimeMs);
          if (progress === null) continue;
          const layerTimeMs = sceneTimeMs - layer.startTime;
          if (layer.tag === 'embedScene' && layer.scene) {
            visitScene(layer.scene, layerTimeMs);
            continue;
          }
          if (layer.fillType !== 'media') continue;
          const media = this.resolveLayerMedia(layer);
          if (!media || media.tagName !== 'VIDEO') continue;
          if (evaluateScalarChannel(layer.transform.opacity, progress) <= 0.002) continue;
          const targetSec = evaluateMediaTimeSec(layer, layerTimeMs, media.duration);
          if (targetSec !== null) targets.push({ layer, video: media, targetSec });
        }
      };
      visitScene(this.scene, timeMs);
      return targets;
    },

    isVideoFramePrepared(video, targetSec) {
      const preparedSec = video.preparedSeekSec;
      if (preparedSec == null) return false;
      const difference = Math.abs(targetSec - preparedSec);
      if (difference < 0.002) return true;
      if (targetSec < preparedSec) return false;
      const rangeStart = video.preparedRangeStartSec;
      const rangeLength = video.frameIntervalSec;
      if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeLength) || rangeLength <= 0) {
        return difference < 0.004;
      }
      if (rangeStart > targetSec + 0.000001) return false;
      return targetSec < rangeStart + rangeLength - 0.002;
    },

    async prepareMedia(timeMs) {
      const targets = this.collectVideoSeekTargets(timeMs);
      if (targets.length === 0) return 0;
      const latestTargetByVideo = new Map();
      for (const target of targets) latestTargetByVideo.set(target.video, target.targetSec);
      let seekCount = 0;
      await Promise.all([...latestTargetByVideo].map(async ([video, targetSec]) => {
        await waitForMediaMetadata(video);
        if (!video || video.readyState < 2) return;
        if (this.isVideoFramePrepared(video, targetSec)) return;
        if (!isTimeSeekable(video, targetSec)) return;
        seekCount += 1;
        await waitForVideoSeekFrame(video, targetSec);
        video.preparedSeekSec = targetSec;
      }));
      return seekCount;
    },
  };

  const libraryLoading = {
    async loadEffectLibrary(effectIds, fetchDefinition) {
      this.programs.clear();
      this.failedEffects.clear();
      this.overscanSceneCache = null;
      this.effectBindingCache = new WeakMap();
      let loadedCount = 0;
      for (const effectId of effectIds) {
        if (this.programs.has(effectId)) continue;
        try {
          const definition = await fetchDefinition(effectId);
          this.programs.set(effectId, { ...this.compileEffectPrograms(definition), definition });
          loadedCount += 1;
        } catch (error) {
          this.failedEffects.add(effectId);
          this.log('[SCENE] Efek ' + effectId + ' dilewati: ' + errorHeadline(error));
        }
      }
      this.log(
        '[SCENE] ' + loadedCount + ' program efek siap, '
        + this.failedEffects.size + ' efek dilewati.',
      );
    },

    async loadEffect(id, fetchDefinition) {
      if (!id) return false;
      if (this.programs.has(id)) return true;
      try {
        const fetcher = fetchDefinition || (getFetcher && getFetcher());
        const definition = await fetcher(id);
        if (!definition) return false;
        this.programs.set(id, { ...this.compileEffectPrograms(definition), definition });
        return true;
      } catch (error) {
        this.failedEffects.add(id);
        this.log('[SCENE] Efek ' + id + ' dilewati: ' + errorHeadline(error));
        return false;
      }
    },

    async loadShapeLibrary(shapeIds, fetchDefinition) {
      this.shapeDefs.clear();
      let loadedCount = 0;
      for (const shapeId of shapeIds) {
        if (!shapeId || shapeId[0] !== '.') continue;
        if (this.shapeDefs.has(shapeId)) continue;
        try {
          const definition = await fetchDefinition(shapeId);
          if (!definition) continue;
          this.shapeDefs.set(shapeId, compileShapeScript(definition));
          loadedCount += 1;
        } catch (error) {
          this.log('[SCENE] Bentuk ' + shapeId + ' dilewati: ' + errorHeadline(error));
        }
      }
      this.log('[SCENE] ' + loadedCount + ' bentuk bawaan siap.');
    },

    compileEffectPrograms(definition) {
      const shaderList = definition.shaders && definition.shaders.length
        ? definition.shaders
        : (definition.shader ? [definition.shader] : []);
      const animator = definition.script && definition.script.code
        ? compileScriptEffect(definition, this.log)
        : null;

      if (shaderList.length > 0) {
        const buildOptions = { webglVersion: this.webglVersion };
        const programsByGroup = new Map();
        const groupOrder = [];
        for (const shader of shaderList) {
          const groupName = String(shader.group);
          if (programsByGroup.has(groupName)) continue;
          const groupDefinition = { ...definition, shader };
          try {
            const vertexSource = buildVertexShaderSource(groupDefinition, () => {}, buildOptions);
            const fragmentSource = buildFragmentShaderSource(groupDefinition, () => {}, buildOptions);
            const program = this.linkProgram(vertexSource, fragmentSource);
            programsByGroup.set(groupName, {
              program,
              canDiscard: /\bdiscard\b/.test(fragmentSource),
              uniforms: this.collectUniformLocations(program),
              attribs: this.collectAttribLocations(program),
              uniformNames: buildParamNameMap(groupDefinition),
              definition: groupDefinition,
            });
            groupOrder.push(groupName);
          } catch (error) {
            this.log(
              '[SCENE] Shader group ' + groupName + ' dari ' + definition.id
              + ' dilewati: ' + errorHeadline(error),
            );
          }
        }
        if (programsByGroup.size === 0) {
          throw new Error('semua shader group gagal dikompilasi.');
        }
        return {
          ...programsByGroup.get(groupOrder[0]),
          programsByGroup,
          groupOrder,
          animator,
        };
      }

      const fallbackProgram = this.linkProgram(this.getBlitVertexShaderSource(), this.getBlitFragmentShaderSource());
      const fallbackEntry = {
        program: fallbackProgram,
        uniforms: this.collectUniformLocations(fallbackProgram),
        attribs: this.collectAttribLocations(fallbackProgram),
        uniformNames: new Map(),
        programsByGroup: null,
        groupOrder: [],
        animator,
      };
      if (!animator) {
        fallbackEntry.isNative = true;
        fallbackEntry.definition = definition;
      }
      return fallbackEntry;
    },
  };

  const canvasDrawing = {
    drawMediaIntoRect(ctx, media, x, y, width, height, fillMode, layer) {
      if (!media) {
        ctx.fillStyle = 'rgba(70,70,90,0.6)';
        ctx.fillRect(x, y, width, height);
        return;
      }
      if (media.tagName === 'VIDEO' && media.readyState < 2) return;
      const sourceWidth = media.videoWidth || media.naturalWidth || media.width || 1;
      const sourceHeight = media.videoHeight || media.naturalHeight || media.height || 1;
      const rotationDeg = resolveEffectiveRotationDeg(layer, sourceWidth, sourceHeight);
      if (rotationDeg) {
        const drawSize = computeMediaDrawSize(
          rotationDeg, sourceWidth, sourceHeight, width, height, fillMode,
        );
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, width, height);
        ctx.clip();
        ctx.translate(x + width / 2, y + height / 2);
        ctx.rotate(rotationDeg * Math.PI / 180);
        ctx.drawImage(
          media, 0, 0, sourceWidth, sourceHeight,
          -drawSize.dw / 2, -drawSize.dh / 2, drawSize.dw, drawSize.dh,
        );
        ctx.restore();
        return;
      }
      if (fillMode === 'stretch') {
        ctx.drawImage(media, x, y, width, height);
        return;
      }
      const crop = computeMediaSourceCrop(fillMode, sourceWidth, sourceHeight, width, height);
      ctx.drawImage(media, crop.sx, crop.sy, crop.sw, crop.sh, x, y, width, height);
    },

    traceLayerShapePath(ctx, layer, width, height, cornerRadius) {
      const shapeType = layer.shapeType || '.rect';
      const shapeDefinition = this.shapeDefs.get(shapeType);
      if (shapeDefinition) {
        const durationMs = layer.durationMs || 0;
        const progress = durationMs > 0 ? (layer.localTimeMs || 0) / durationMs : 0;
        let points = null;
        try {
          points = shapeDefinition.getPath(evaluateShapeParams(shapeDefinition, layer, progress));
        } catch {
          points = null;
        }
        if (points && points.length) {
          const scale = this.workHeight / (layer.ownerScene || this.scene).height;
          this.tracePathCommands(ctx, convertPointsToPathCommands(points), scale);
          return;
        }
      }

      ctx.beginPath();
      if (shapeType === '.circle' || shapeType === '.ellipse') {
        ctx.ellipse(0, 0, Math.max(0.5, width / 2), Math.max(0.5, height / 2), 0, 0, Math.PI * 2);
        return;
      }
      if (shapeType === '.pie') {
        const progress = layer.localTimeMs !== undefined ? layer.localTimeMs / Math.max(1, layer.durationMs || 1000) : 0;
        const startDeg = layer.startAngle ? evaluateScalarChannel(layer.startAngle, progress) : 0;
        const endDeg = layer.endAngle ? evaluateScalarChannel(layer.endAngle, progress) : 360;
        ctx.moveTo(0, 0);
        ctx.ellipse(
          0, 0,
          Math.max(0.5, width / 2),
          Math.max(0.5, height / 2),
          0,
          startDeg * Math.PI / 180,
          endDeg * Math.PI / 180,
          false,
        );
        ctx.closePath();
        return;
      }
      if (shapeType === '.roundrect' && cornerRadius > 0.5) {
        const radius = Math.min(cornerRadius, Math.min(width, height) / 2);
        const left = -width / 2;
        const top = -height / 2;
        const right = left + width;
        const bottom = top + height;
        ctx.moveTo(left + radius, top);
        ctx.lineTo(right - radius, top);
        ctx.arcTo(right, top, right, top + radius, radius);
        ctx.lineTo(right, bottom - radius);
        ctx.arcTo(right, bottom, right - radius, bottom, radius);
        ctx.lineTo(left + radius, bottom);
        ctx.arcTo(left, bottom, left, bottom - radius, radius);
        ctx.lineTo(left, top + radius);
        ctx.arcTo(left, top, left + radius, top, radius);
        ctx.closePath();
        return;
      }
      ctx.rect(-width / 2, -height / 2, width, height);
    },

    scaleSizeToWorkHeight(layer, size) {
      const scale = this.workHeight / (layer.ownerScene || this.scene).height;
      UNIT_SCALE_2D[0] = Math.max(1, Math.round(size[0] * scale));
      UNIT_SCALE_2D[1] = Math.max(1, Math.round(size[1] * scale));
      return UNIT_SCALE_2D;
    },

    getRasterSurface(width, height) {
      const cacheKey = width + 'x' + height;
      let entry = this.rasterCache.get(cacheKey);
      if (!entry) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        entry = { canvas, ctx: canvas.getContext('2d') };
        this.rasterCache.set(cacheKey, entry);
      }
      return entry;
    },

    tracePathCommands(ctx, commands, scale) {
      ctx.beginPath();
      for (const command of commands) {
        const kind = command[0];
        if (kind === 'M') {
          ctx.moveTo(command[1] * scale, command[2] * scale);
        } else if (kind === 'L') {
          ctx.lineTo(command[1] * scale, command[2] * scale);
        } else if (kind === 'C') {
          ctx.bezierCurveTo(
            command[1] * scale, command[2] * scale,
            command[3] * scale, command[4] * scale,
            command[5] * scale, command[6] * scale,
          );
        } else if (kind === 'Z') {
          ctx.closePath();
        }
      }
    },

    drawPathLayer(layer, ctx, scale) {
      const bounds = layer.path.bounds;
      const commands = layer.path.commands;
      const drawWidth = Math.max(0.5, bounds.w * scale);
      const drawHeight = Math.max(0.5, bounds.h * scale);
      ctx.save();
      ctx.translate(-bounds.cx * scale, -bounds.cy * scale);
      this.drawPathShadow(layer, ctx, commands, scale);

      if (layer.fillType === 'media') {
        this.drawPathMediaFill(layer, ctx, commands, scale, drawWidth, drawHeight);
      } else if (layer.fillType !== 'none') {
        this.tracePathCommands(ctx, commands, scale);
        const gradient = layer.gradient;
        if (layer.fillType === 'gradient' && gradient) {
          const halfWidth = Math.max(0.001, bounds.hx) * scale;
          const halfHeight = Math.max(0.001, bounds.hy) * scale;
          const startX = -halfWidth + (gradient.start[0] || 0) * 2 * halfWidth;
          const startY = -halfHeight + (gradient.start[1] || 0) * 2 * halfHeight;
          const endX = -halfWidth
            + (gradient.end[0] === undefined ? 1 : gradient.end[0]) * 2 * halfWidth;
          const endY = -halfHeight
            + (gradient.end[1] === undefined ? 0 : gradient.end[1]) * 2 * halfHeight;
          const paint = gradient.type === 'radial'
            ? ctx.createRadialGradient(
              startX, startY, 0, startX, startY,
              Math.max(0.001, Math.hypot(endX - startX, endY - startY)),
            )
            : ctx.createLinearGradient(startX, startY, endX, endY);
          if (gradient.stops && gradient.stops.length > 0) {
            for (const stop of gradient.stops) {
              paint.addColorStop(
                Math.max(0, Math.min(1, stop.t)),
                formatRgbaString(stop.color),
              );
            }
          } else {
            paint.addColorStop(0, formatRgbaString(gradient.startColor));
            paint.addColorStop(1, formatRgbaString(gradient.endColor));
          }
          ctx.fillStyle = paint;
        } else {
          ctx.fillStyle = formatRgbaString(layer.fillColor);
        }
        ctx.fill();
      }

      const stroke = strokeSettings(layer);
      if (stroke.enabled && stroke.width > 0) {
        this.strokePathCommands(ctx, commands, scale, stroke.width, stroke.color, stroke.position, stroke.cap, stroke.join);
      }
      const pathStroke = layer.pathStroke;
      if (pathStroke && pathStroke.enabled && pathStroke.size > 0) {
        this.strokePathCommands(
          ctx, commands, scale, pathStroke.size,
          formatRgbaString(pathStroke.color), pathStroke.direction,
          capStyle(pathStroke.cap), joinStyle(pathStroke.join),
        );
      }
      ctx.restore();
    },

    drawPathMediaFill(layer, ctx, commands, scale, drawWidth, drawHeight) {
      const media = this.resolveLayerMedia(layer);
      let painted = false;
      if (media) {
        this.syncPathVideoClock(layer, media);
        const sourceWidth = media.videoWidth || media.naturalWidth || media.width || 0;
        const sourceHeight = media.videoHeight || media.naturalHeight || media.height || 0;
        const videoNotReady = media.tagName === 'VIDEO' && media.readyState < 2;
        if (!videoNotReady && sourceWidth > 0 && sourceHeight > 0) {
          const rotationDeg = resolveEffectiveRotationDeg(layer, sourceWidth, sourceHeight);
          const drawSize = computeMediaDrawSize(
            rotationDeg, sourceWidth, sourceHeight, drawWidth, drawHeight, layer.mediaFillMode,
          );
          ctx.save();
          this.tracePathCommands(ctx, commands, scale);
          ctx.clip();
          if (rotationDeg) ctx.rotate(rotationDeg * Math.PI / 180);
          ctx.drawImage(
            media, 0, 0, sourceWidth, sourceHeight,
            -drawSize.dw / 2, -drawSize.dh / 2, drawSize.dw, drawSize.dh,
          );
          ctx.restore();
          painted = true;
        }
      }
      if (!painted) {
        ctx.save();
        this.tracePathCommands(ctx, commands, scale);
        ctx.fillStyle = formatRgbaString(layer.fillColor);
        ctx.fill();
        ctx.restore();
      }
    },

    syncPathVideoClock(layer, video) {
      if (!video || video.tagName !== 'VIDEO' || this.mediaMode === 'export') return;
      const layerTimeMs = layer.localTimeMs !== undefined ? layer.localTimeMs : 0;
      const targetSec = evaluateMediaTimeSec(layer, layerTimeMs, video.duration);
      if (targetSec === null) return;
      const tolerance = this.mediaPlaying ? 0.3 : 0.02;
      if (Math.abs(video.currentTime - targetSec) > tolerance) {
        try {
          video.currentTime = targetSec;
        } catch {}
      }
      if (this.mediaPlaying && video.paused && video.readyState >= 2) {
        try {
          video.play().catch(() => {});
        } catch {}
      }
    },

    drawPathShadow(layer, ctx, commands, scale) {
      const shadow = shadowSettings(layer);
      if (!shadow.enabled) return;
      if (shadow.radius <= 0 && shadow.offsetX === 0 && shadow.offsetY === 0) return;
      const shadowCtx = this.getShadowCanvasContext();
      const transform = ctx.getTransform ? ctx.getTransform() : null;
      shadowCtx.setTransform(
        transform ? transform.a : 1,
        transform ? transform.b : 0,
        transform ? transform.c : 0,
        transform ? transform.d : 1,
        transform ? transform.e : 0,
        transform ? transform.f : 0,
      );
      const determinant = transform
        ? Math.abs(transform.a * transform.d - transform.b * transform.c)
        : 1;
      const blurScale = scale * (Math.sqrt(determinant) || 1);
      const color = shadow.color;
      const colorAlpha = (color[3] !== undefined ? color[3] : 1) * shadow.alpha;
      shadowCtx.shadowColor = 'rgba('
        + Math.round(color[0] * 255) + ', '
        + Math.round(color[1] * 255) + ', '
        + Math.round(color[2] * 255) + ', '
        + colorAlpha + ')';
      shadowCtx.shadowBlur = shadow.radius * blurScale;
      shadowCtx.shadowOffsetX = transform
        ? scale * (transform.a * shadow.offsetX + transform.c * shadow.offsetY)
        : shadow.offsetX * scale;
      shadowCtx.shadowOffsetY = transform
        ? scale * (transform.b * shadow.offsetX + transform.d * shadow.offsetY)
        : shadow.offsetY * scale;
      shadowCtx.fillStyle = '#000';
      shadowCtx.globalCompositeOperation = 'source-over';
      this.tracePathCommands(shadowCtx, commands, scale);
      shadowCtx.fill();
      shadowCtx.shadowColor = 'rgba(0,0,0,0)';
      shadowCtx.shadowBlur = 0;
      shadowCtx.shadowOffsetX = 0;
      shadowCtx.shadowOffsetY = 0;
      shadowCtx.globalCompositeOperation = 'destination-out';
      this.tracePathCommands(shadowCtx, commands, scale);
      shadowCtx.fill();
      shadowCtx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.shadowCanvas, 0, 0);
      ctx.restore();
    },

    getShadowCanvasContext() {
      const width = this.raster.width;
      const height = this.raster.height;
      if (!this.shadowCanvas || this.shadowCanvas.width !== width || this.shadowCanvas.height !== height) {
        this.shadowCanvas = document.createElement('canvas');
        this.shadowCanvas.width = width;
        this.shadowCanvas.height = height;
        this.shadowCanvasCtx = this.shadowCanvas.getContext('2d');
      } else {
        this.shadowCanvas.width = width;
      }
      return this.shadowCanvasCtx;
    },

    strokePathCommands(ctx, commands, scale, width, color, position, cap, join) {
      const placement = position || 'centered';
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineJoin = join || 'round';
      ctx.lineCap = cap || 'round';
      if (placement === 'inside') {
        this.tracePathCommands(ctx, commands, scale);
        ctx.clip();
        this.tracePathCommands(ctx, commands, scale);
        ctx.lineWidth = width * scale * 2;
        ctx.stroke();
      } else if (placement === 'outside') {
        this.tracePathCommands(ctx, commands, scale);
        ctx.rect(-100000, -100000, 200000, 200000);
        ctx.clip('evenodd');
        this.tracePathCommands(ctx, commands, scale);
        ctx.lineWidth = width * scale * 2;
        ctx.stroke();
      } else {
        this.tracePathCommands(ctx, commands, scale);
        ctx.lineWidth = width * scale;
        ctx.stroke();
      }
      ctx.restore();
    },

    tracePointPolyline(ctx, points, scale) {
      ctx.moveTo(points[0][0] * scale, points[0][1] * scale);
      for (let index = 1; index < points.length; index += 1) {
        ctx.lineTo(points[index][0] * scale, points[index][1] * scale);
      }
    },

    drawDrawingLayer(ctx, layer) {
      const scale = this.workHeight / (layer.ownerScene || this.scene).height;
      const strokes = layer.strokes || [];
      for (const stroke of strokes) {
        const points = stroke.points;
        if (!points || points.length === 0) continue;
        ctx.save();
        if (stroke.type === 'fill') {
          ctx.beginPath();
          this.tracePointPolyline(ctx, points, scale);
          ctx.closePath();
          ctx.fillStyle = formatRgbaString(stroke.color);
          ctx.fill();
        } else if (stroke.type === 'brush') {
          const brushWidth = Math.max(0, stroke.width) * scale;
          const pointCount = points.length;
          const halfWidthAt = (point) => {
            const pressure = Number.isFinite(point[2]) ? point[2] : 1;
            return brushWidth * pressure / 2;
          };
          const directionAt = (index) => {
            const before = points[index > 0 ? index - 1 : 0];
            const after = points[index < pointCount - 1 ? index + 1 : pointCount - 1];
            let dx = after[0] - before[0];
            let dy = after[1] - before[1];
            const length = Math.hypot(dx, dy) || 1;
            dx /= length;
            dy /= length;
            return [dx, dy];
          };
          ctx.beginPath();
          for (let index = 0; index < pointCount; index += 1) {
            const point = points[index];
            const direction = directionAt(index);
            const halfWidth = halfWidthAt(point);
            const edgeX = point[0] * scale - direction[1] * halfWidth;
            const edgeY = point[1] * scale + direction[0] * halfWidth;
            if (index === 0) ctx.moveTo(edgeX, edgeY);
            else ctx.lineTo(edgeX, edgeY);
          }
          for (let index = pointCount - 1; index >= 0; index -= 1) {
            const point = points[index];
            const direction = directionAt(index);
            const halfWidth = halfWidthAt(point);
            ctx.lineTo(
              point[0] * scale + direction[1] * halfWidth,
              point[1] * scale - direction[0] * halfWidth,
            );
          }
          ctx.closePath();
          ctx.fillStyle = formatRgbaString(stroke.color);
          ctx.fill();
        } else {
          ctx.beginPath();
          this.tracePointPolyline(ctx, points, scale);
          ctx.strokeStyle = formatRgbaString(stroke.color);
          ctx.lineWidth = Math.max(0.5, stroke.width * scale);
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();
      }
    },
  };

  const directVideo = {
    prepareDirectVideoPlacement(layer, video, width, height, blocked, ctx) {
      if (!this.directVideoEnabled) return null;
      if (this.mediaMode === 'export') return null;
      if (normalizeMediaOrientation(layer)) return null;
      if (this.subSceneDepth > 0 || blocked) return null;
      if (!video || video.tagName !== 'VIDEO' || video.readyState < 2) return null;
      const sourceWidth = video.videoWidth;
      const sourceHeight = video.videoHeight;
      if (!(sourceWidth > 0) || !(sourceHeight > 0)) return null;
      if (typeof ctx.getTransform !== 'function') return null;
      const crop = computeMediaSourceCrop(layer.mediaFillMode, sourceWidth, sourceHeight, width, height);
      if (!(crop.sw > 0) || !(crop.sh > 0)) return null;
      let transform;
      try {
        transform = ctx.getTransform();
      } catch {
        return null;
      }
      if (!transform) return null;
      const components = [
        transform.a, transform.b, transform.c,
        transform.d, transform.e, transform.f,
      ];
      if (!components.every((value) => Number.isFinite(value))) return null;
      let uploaded;
      try {
        uploaded = this.uploadVideoTexture(video);
      } catch (error) {
        this.handleDirectVideoError(error);
        return null;
      }
      if (!uploaded) return null;
      return {
        video,
        tex: uploaded.tex,
        sourceWidth,
        sourceHeight,
        width,
        height,
        sourceRect: [crop.sx, crop.sy, crop.sw, crop.sh],
        matrix: components,
      };
    },

    uploadVideoTexture(video) {
      const gl = this.gl;
      const width = video.videoWidth;
      const height = video.videoHeight;
      const frameKey = this.videoFrameKey(video);
      let entry = this.videoTextures.get(video);
      if (!entry) {
        entry = {
          tex: gl.createTexture(),
          width: 0,
          height: 0,
          key: '',
          allocated: false,
        };
      }
      if (entry.key === frameKey && entry.width === width && entry.height === height) {
        this.videoTextures.set(video, entry);
        this.stats.videoReuses += 1;
        return entry;
      }
      this.videoTextures.set(video, entry);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, entry.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      try {
        if (entry.allocated && entry.width === width && entry.height === height) {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, video);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        }
      } finally {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      }
      this.applyLinearClampTextureParams();
      entry.width = width;
      entry.height = height;
      entry.key = frameKey;
      entry.allocated = true;
      this.stats.videoUploads += 1;
      return entry;
    },

    videoFrameKey(video) {
      let frameCount = -1;
      if (typeof video.getVideoPlaybackQuality === 'function') {
        try {
          const quality = video.getVideoPlaybackQuality();
          if (quality && typeof quality.totalVideoFrames === 'number') {
            frameCount = quality.totalVideoFrames;
          }
        } catch {}
      }
      if (frameCount < 0 && typeof video.webkitDecodedFrameCount === 'number') {
        frameCount = video.webkitDecodedFrameCount;
      }
      const currentTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      return frameCount + '@' + currentTime.toFixed(4)
        + '@' + video.videoWidth + 'x' + video.videoHeight;
    },

    drawTextureIntoTarget(texture, matrix, layerWidth, layerHeight, target, surfaceWidth, surfaceHeight) {
      const gl = this.gl;
      const clipMatrix = this.directTextureClipMatrixScratch;
      clipMatrix[0] = matrix[0] * layerWidth / surfaceWidth;
      clipMatrix[1] = -matrix[1] * layerWidth / surfaceHeight;
      clipMatrix[2] = 0;
      clipMatrix[3] = -matrix[2] * layerHeight / surfaceWidth;
      clipMatrix[4] = matrix[3] * layerHeight / surfaceHeight;
      clipMatrix[5] = 0;
      clipMatrix[6] = 2 * matrix[4] / surfaceWidth - 1;
      clipMatrix[7] = 1 - 2 * matrix[5] / surfaceHeight;
      clipMatrix[8] = 1;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, surfaceWidth, surfaceHeight);
      gl.disable(gl.BLEND);
      clearFramebuffer(gl);
      gl.useProgram(this.blitProgram);
      this.bindQuadAttribs(this.blitAttribs);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (this.blitUniforms.u_image) gl.uniform1i(this.blitUniforms.u_image, 0);
      if (this.blitUniforms.u_alpha) gl.uniform1f(this.blitUniforms.u_alpha, 1);
      if (this.blitUniforms.u_transform) {
        gl.uniformMatrix3fv(this.blitUniforms.u_transform, false, clipMatrix);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
  };

  const borderShadowPass = {
    getBorderShadowProgram() {
      if (this.borderShadowProgram !== undefined) return this.borderShadowProgram;
      const isWebGL2 = this.webglVersion >= 2;
      const header = isWebGL2
        ? '#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 mcFragColor;\n'
        : 'precision highp float;\nvarying vec2 v_texCoord;\n';
      const outputName = isWebGL2 ? 'mcFragColor' : 'gl_FragColor';
      const sampleName = isWebGL2 ? 'texture' : 'texture2D';
      const fragmentSource = header + `
uniform sampler2D u_image;
uniform vec2 u_texel;
uniform float u_mode;
uniform float u_bw;
uniform vec4 u_bc;
uniform float u_sr;
uniform vec2 u_so;
uniform vec4 u_sc;
uniform float u_useShadow;
uniform float u_shOut;
float alphaAt(vec2 uv) { return ${sampleName}(u_image, uv).a; }
void main() {
    vec4 center = ${sampleName}(u_image, v_texCoord);
    vec4 result = center;
    const float COS_STEP = 0.8660254;
    const float SIN_STEP = 0.5;
    if (u_bw > 0.0) {
        float growRadius = u_mode < 0.5 ? u_bw : (u_mode > 1.5 ? u_bw * 0.5 : 0.0);
        float shrinkRadius = u_mode < 0.5 ? 0.0 : (u_mode > 1.5 ? u_bw * 0.5 : u_bw);
        float grownAlpha = center.a;
        float shrunkAlpha = center.a;
        for (int ring = 1; ring <= 6; ring++) {
            float ringFraction = float(ring) / 6.0;
            float startAngle = (ring - (ring / 2) * 2 == 1) ? 0.0 : 0.2617994;
            vec2 direction = vec2(cos(startAngle), sin(startAngle));
            for (int step = 0; step < 12; step++) {
                if (growRadius > 0.0) {
                    grownAlpha = max(grownAlpha, alphaAt(v_texCoord + direction * (growRadius * ringFraction) * u_texel));
                }
                if (shrinkRadius > 0.0) {
                    shrunkAlpha = min(shrunkAlpha, alphaAt(v_texCoord + direction * (shrinkRadius * ringFraction) * u_texel));
                }
                direction = vec2(
                    direction.x * COS_STEP - direction.y * SIN_STEP,
                    direction.x * SIN_STEP + direction.y * COS_STEP
                );
            }
        }
        float borderAlpha = u_mode < 0.5
            ? grownAlpha
            : (u_mode < 1.5 ? center.a - shrunkAlpha : grownAlpha - shrunkAlpha);
        borderAlpha = clamp(borderAlpha, 0.0, 1.0);
        vec4 borderLayer = vec4(u_bc.rgb * u_bc.a, u_bc.a) * borderAlpha;
        if (u_mode < 0.5) result = result + borderLayer * (1.0 - result.a);
        else result = borderLayer + result * (1.0 - borderLayer.a);
    }
    if (u_useShadow > 0.5) {
        vec2 shadowBase = v_texCoord - u_so;
        float sigma = max(u_sr * 0.5, 0.0001);
        float weightedAlpha = alphaAt(shadowBase) * 0.15;
        float weightTotal = 0.15;
        if (u_sr > 0.5) {
            for (int ring = 1; ring <= 6; ring++) {
                float ringFraction = float(ring) / 6.0;
                float radius = u_sr * ringFraction;
                float weight = exp(-0.5 * (radius * radius) / (sigma * sigma)) * ringFraction;
                float startAngle = (ring - (ring / 2) * 2 == 1) ? 0.0 : 0.2617994;
                vec2 direction = vec2(cos(startAngle), sin(startAngle));
                for (int step = 0; step < 12; step++) {
                    weightedAlpha += alphaAt(shadowBase + direction * radius * u_texel) * weight;
                    weightTotal += weight;
                    direction = vec2(
                        direction.x * COS_STEP - direction.y * SIN_STEP,
                        direction.x * SIN_STEP + direction.y * COS_STEP
                    );
                }
            }
        } else {
            weightedAlpha = alphaAt(shadowBase);
            weightTotal = 1.0;
        }
        float shadowAlpha = weightedAlpha / weightTotal;
        if (u_shOut > 0.5) shadowAlpha *= (1.0 - center.a);
        vec4 shadowLayer = vec4(u_sc.rgb * u_sc.a, u_sc.a) * shadowAlpha;
        result = result + shadowLayer * (1.0 - result.a);
    }
    ${outputName} = result;
}
`;
      let compiled = null;
      try {
        const program = this.linkProgram(this.getBlitVertexShaderSource(), fragmentSource);
        compiled = {
          program,
          uniforms: this.collectUniformLocations(program),
          attribs: this.collectAttribLocations(program),
        };
      } catch (error) {
        this.log('[SCENE] Program border/shadow gagal: ' + errorHeadline(error));
      }
      this.borderShadowProgram = compiled;
      return compiled;
    },

    applyBorderShadowPass(layer, placed, pair, surfaceWidth, surfaceHeight) {
      const playheadSec = this.playheadTimeMsOverride !== undefined
        ? this.playheadTimeMsOverride / 1000
        : sharedRuntimeState.playheadTimeMs / 1000;
      const stroke = strokeSettings(layer);
      let strokeSize = stroke.width;
      if (layer.strokeKeyable && layer.strokeKeyable.kfs && layer.strokeKeyable.kfs.length) {
        strokeSize = evaluateChannelInto(layer.strokeKeyable, playheadSec)[0] || 0;
      }
      const strokeColor = layer.strokeColor
        ? (typeof layer.strokeColor === 'string'
          ? parseHexColor(layer.strokeColor)
          : layer.strokeColor)
        : (layer.border && layer.border.color ? layer.border.color : [1, 1, 1, 1]);

      const shadow = shadowSettings(layer);
      let shadowSize = shadow.radius;
      if (layer.shadowKeyable && layer.shadowKeyable.kfs && layer.shadowKeyable.kfs.length) {
        shadowSize = evaluateChannelInto(layer.shadowKeyable, playheadSec)[0] || 0;
      }
      const shadowColor = layer.shadowColor
        ? (typeof layer.shadowColor === 'string'
          ? parseHexColor(layer.shadowColor)
          : layer.shadowColor.slice())
        : (layer.shadow && layer.shadow.color ? layer.shadow.color.slice() : [0, 0, 0, 1]);
      if (Array.isArray(shadowColor)) {
        shadowColor[3] = (shadowColor[3] !== undefined ? shadowColor[3] : 1) * shadow.alpha;
      }
      const shadowOffset = [shadow.offsetX, shadow.offsetY];

      const hasStroke = Boolean(
        stroke.enabled && strokeSize > 0 && strokeColor && strokeColor[3] > 0.001,
      );
      const hasShadow = Boolean(
        shadow.enabled && shadowColor && shadowColor[3] > 0.001
        && (shadowSize > 0 || shadowOffset[0] !== 0 || shadowOffset[1] !== 0),
      );
      if (!hasStroke && !hasShadow) return false;
      const pass = this.getBorderShadowProgram();
      if (!pass) return false;

      const gl = this.gl;
      const matrix = placed.matrix;
      const sceneScale = this.workHeight / (layer.ownerScene || this.scene).height;
      const matrixScale = Math.sqrt(Math.abs(matrix[0] * matrix[3] - matrix[1] * matrix[2])) || 1;
      const pixelScale = sceneScale * matrixScale;
      const borderWidthPx = hasStroke ? strokeSize * pixelScale : 0;
      const shadowRadiusPx = hasShadow ? shadowSize * pixelScale : 0;

      let shadowShiftU = 0;
      let shadowShiftV = 0;
      let shadowReachPx = 0;
      if (hasShadow) {
        const offsetX = shadowOffset[0] || 0;
        const offsetY = shadowOffset[1] || 0;
        const shiftedX = sceneScale * (matrix[0] * offsetX + matrix[2] * offsetY);
        const shiftedY = sceneScale * (matrix[1] * offsetX + matrix[3] * offsetY);
        shadowShiftU = shiftedX / surfaceWidth;
        shadowShiftV = -shiftedY / surfaceHeight;
        shadowReachPx = Math.max(Math.abs(shiftedX), Math.abs(shiftedY));
      }

      const halfWidth = placed.width / 2;
      const halfHeight = placed.height / 2;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let corner = 0; corner < 4; corner += 1) {
        const localX = corner & 1 ? halfWidth : -halfWidth;
        const localY = corner & 2 ? halfHeight : -halfHeight;
        const screenX = matrix[0] * localX + matrix[2] * localY + matrix[4];
        const screenY = matrix[1] * localX + matrix[3] * localY + matrix[5];
        if (screenX < minX) minX = screenX;
        if (screenX > maxX) maxX = screenX;
        if (screenY < minY) minY = screenY;
        if (screenY > maxY) maxY = screenY;
      }
      const paddingPx = borderWidthPx + shadowRadiusPx + shadowReachPx + 2;
      const regionLeft = Math.max(0, Math.floor(minX - paddingPx));
      const regionRight = Math.min(surfaceWidth, Math.ceil(maxX + paddingPx));
      const regionTop = Math.max(0, Math.floor(minY - paddingPx));
      const regionBottom = Math.min(surfaceHeight, Math.ceil(maxY + paddingPx));
      if (!(regionRight > regionLeft && regionBottom > regionTop)) return false;

      const identityMatrix = this.identityMatrix3Scratch
        || (this.identityMatrix3Scratch = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]));
      let modeValue = 0;
      if (hasStroke) {
        if (stroke.position === 'inside') modeValue = 1;
        else if (stroke.position === 'centered' || stroke.position === 'center') modeValue = 2;
      }
      const uniforms = pass.uniforms;

      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(
        regionLeft,
        surfaceHeight - regionBottom,
        regionRight - regionLeft,
        regionBottom - regionTop,
      );
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pair.surfaceB.fbo);
      gl.viewport(0, 0, surfaceWidth, surfaceHeight);
      gl.useProgram(pass.program);
      this.bindQuadAttribs(pass.attribs);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pair.surfaceA.tex);
      if (uniforms.u_image) gl.uniform1i(uniforms.u_image, 0);
      if (uniforms.u_transform) gl.uniformMatrix3fv(uniforms.u_transform, false, identityMatrix);
      if (uniforms.u_texel) gl.uniform2f(uniforms.u_texel, 1 / surfaceWidth, 1 / surfaceHeight);
      if (uniforms.u_mode) gl.uniform1f(uniforms.u_mode, modeValue);
      if (uniforms.u_bw) gl.uniform1f(uniforms.u_bw, borderWidthPx);
      if (uniforms.u_bc) {
        gl.uniform4f(
          uniforms.u_bc,
          hasStroke ? strokeColor[0] : 0,
          hasStroke ? strokeColor[1] : 0,
          hasStroke ? strokeColor[2] : 0,
          hasStroke ? strokeColor[3] : 0,
        );
      }
      if (uniforms.u_useShadow) gl.uniform1f(uniforms.u_useShadow, hasShadow ? 1 : 0);
      if (uniforms.u_sr) gl.uniform1f(uniforms.u_sr, shadowRadiusPx);
      if (uniforms.u_so) gl.uniform2f(uniforms.u_so, shadowShiftU, shadowShiftV);
      if (uniforms.u_sc) {
        gl.uniform4f(
          uniforms.u_sc,
          hasShadow ? shadowColor[0] : 0,
          hasShadow ? shadowColor[1] : 0,
          hasShadow ? shadowColor[2] : 0,
          hasShadow ? shadowColor[3] : 0,
        );
      }
      if (uniforms.u_shOut) {
        const shadowInside = hasShadow && layer.shadow
          ? layer.shadow.direction === 'inside'
          : false;
        gl.uniform1f(uniforms.u_shOut, shadowInside ? 0 : 1);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      gl.bindFramebuffer(gl.FRAMEBUFFER, pair.surfaceA.fbo);
      gl.useProgram(this.blitProgram);
      this.bindQuadAttribs(this.blitAttribs);
      gl.bindTexture(gl.TEXTURE_2D, pair.surfaceB.tex);
      if (this.blitUniforms.u_image) gl.uniform1i(this.blitUniforms.u_image, 0);
      if (this.blitUniforms.u_alpha) gl.uniform1f(this.blitUniforms.u_alpha, 1);
      if (this.blitUniforms.u_transform) {
        gl.uniformMatrix3fv(this.blitUniforms.u_transform, false, identityMatrix);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.disable(gl.SCISSOR_TEST);
      this.stats.passes += 2;
      return true;
    },
  };

  const layerFinishing = {
    drawPlacedMediaToTarget(placed, target, surfaceWidth, surfaceHeight) {
      const gl = this.gl;
      const matrix = placed.matrix;
      const clipMatrix = this.mediaClipMatrixScratch;
      clipMatrix[0] = 2 * matrix[0] / surfaceWidth;
      clipMatrix[1] = -2 * matrix[1] / surfaceHeight;
      clipMatrix[2] = 0;
      clipMatrix[3] = 2 * matrix[2] / surfaceWidth;
      clipMatrix[4] = -2 * matrix[3] / surfaceHeight;
      clipMatrix[5] = 0;
      clipMatrix[6] = 2 * matrix[4] / surfaceWidth - 1;
      clipMatrix[7] = 1 - 2 * matrix[5] / surfaceHeight;
      clipMatrix[8] = 1;

      const sourceRect = placed.sourceRect;
      const uvLeft = sourceRect[0] / placed.sourceWidth;
      const uvTop = sourceRect[1] / placed.sourceHeight;
      const uvRight = (sourceRect[0] + sourceRect[2]) / placed.sourceWidth;
      const uvBottom = (sourceRect[1] + sourceRect[3]) / placed.sourceHeight;

      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, surfaceWidth, surfaceHeight);
      gl.disable(gl.BLEND);
      clearFramebuffer(gl);
      gl.useProgram(this.videoProgram);
      this.bindQuadAttribs(this.videoAttribs);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, placed.tex);
      const uniforms = this.videoUniforms;
      if (uniforms.u_image) gl.uniform1i(uniforms.u_image, 0);
      if (uniforms.u_sizePx) gl.uniform2f(uniforms.u_sizePx, placed.width, placed.height);
      if (uniforms.u_uvRect) {
        gl.uniform4f(uniforms.u_uvRect, uvLeft, uvTop, uvRight, uvBottom);
      }
      if (uniforms.u_transform) {
        gl.uniformMatrix3fv(uniforms.u_transform, false, clipMatrix);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (placed.video) this.stats.videoPasses += 1;
    },

    drawPlacedVideoToRaster(placed) {
      const ctx = this.rasterCtx;
      if (!ctx || !placed || !placed.video || !placed.sourceRect || !placed.matrix) return;
      if (placed.video.readyState < 2) return;
      const matrix = placed.matrix;
      const sourceRect = placed.sourceRect;
      ctx.save();
      ctx.setTransform(matrix[0], matrix[1], matrix[2], matrix[3], matrix[4], matrix[5]);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(
        placed.video,
        sourceRect[0], sourceRect[1], sourceRect[2], sourceRect[3],
        -placed.width / 2, -placed.height / 2, placed.width, placed.height,
      );
      ctx.restore();
    },

    handleDirectVideoError(error) {
      const message = error && error.message ? String(error.message) : String(error);
      const headline = message.split('\n')[0];
      if (error && (error.name === 'SecurityError' || /security/i.test(message))) {
        if (!this.directVideoEnabled) return;
        this.directVideoEnabled = false;
        this.log(
          '[SCENE] Jalur tekstur video dimatikan (' + headline
          + '). Kembali ke raster kanvas 2D.',
        );
        return;
      }
      if (!this.videoFallbackWarningShown) {
        this.videoFallbackWarningShown = true;
        this.log('[SCENE] Frame video dilewati ke jalur kanvas: ' + headline);
      }
    },

    layerOverdrawReach(layer) {
      if (layer.overdrawCacheFrame === this.frameCounter) return layer.cachedOverdraw;
      let widestOverdraw = 0;
      if (layer.effects) {
        const experimentalProfile = this.experimentalProfile;
        for (const effect of layer.effects) {
          if (effect.disabled) continue;
          if (effect.hidden === true || effect.hidden === 'true') continue;
          const entry = this.programs.get(effect.id);
          const definition = entry && entry.definition;
          if (!definition || !definition.overdraw) continue;
          if (experimentalProfile && !shouldRunEffectCategory(definition, experimentalProfile)) continue;
          let overdraw = Number.isFinite(definition.maxOverdraw)
            ? definition.maxOverdraw
            : 0;
          if (experimentalProfile && overdraw > experimentalProfile.overdrawCap) overdraw = experimentalProfile.overdrawCap;
          if (overdraw > widestOverdraw) widestOverdraw = overdraw;
        }
      }
      layer.overdrawCacheFrame = this.frameCounter;
      layer.cachedOverdraw = widestOverdraw;
      return widestOverdraw;
    },

    applyLayerShadow(ctx, layer) {
      const shadow = shadowSettings(layer);
      const enabled = layer.shadowEnabled !== undefined
        ? Boolean(layer.shadowEnabled)
        : Boolean(
          layer.shadow && layer.shadow.enabled !== false
          && (layer.shadow.size > 0
            || (layer.shadow.offset && (layer.shadow.offset[0] || layer.shadow.offset[1]))),
        );
      if (!enabled) return false;
      if (shadow.radius <= 0 && shadow.offsetX === 0 && shadow.offsetY === 0) return false;
      const scale = this.workHeight / (layer.ownerScene || this.scene).height;
      const color = shadow.color;
      const alpha = (color[3] !== undefined ? color[3] : 1)
        * Math.max(0, Math.min(1, shadow.alpha));
      ctx.shadowColor = 'rgba('
        + Math.round(color[0] * 255) + ', '
        + Math.round(color[1] * 255) + ', '
        + Math.round(color[2] * 255) + ', '
        + alpha.toFixed(3) + ')';
      ctx.shadowBlur = shadow.radius * scale;
      ctx.shadowOffsetX = shadow.offsetX * scale;
      ctx.shadowOffsetY = shadow.offsetY * scale;
      return true;
    },

    drawLayerStroke(ctx, layer, width, height, cornerRadius) {
      const stroke = strokeSettings(layer);
      if (!stroke.enabled || stroke.width <= 0) return;
      const scale = this.workHeight / (layer.ownerScene || this.scene).height;
      const lineWidth = stroke.width * scale;
      const hasCustomShape = Boolean(
        layer.shapeType && layer.shapeType !== '.rect' && layer.shapeType !== '',
      );
      const traceOutline = (targetCtx) => {
        if (hasCustomShape) {
          this.traceLayerShapePath(targetCtx, layer, width, height, cornerRadius);
        } else {
          targetCtx.beginPath();
          targetCtx.rect(-width / 2, -height / 2, width, height);
        }
      };

      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineCap = stroke.cap;
      ctx.lineJoin = stroke.join;
      if (stroke.position === 'inside') {
        traceOutline(ctx);
        ctx.clip();
        traceOutline(ctx);
        ctx.lineWidth = lineWidth * 2;
        ctx.stroke();
      } else if (stroke.position === 'outside') {
        traceOutline(ctx);
        ctx.rect(-100000, -100000, 200000, 200000);
        ctx.clip('evenodd');
        traceOutline(ctx);
        ctx.lineWidth = lineWidth * 2;
        ctx.stroke();
      } else {
        traceOutline(ctx);
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
      ctx.restore();
    },
  };

  Object.assign(
    WebGLRenderEngine.prototype,
    mediaControl,
    libraryLoading,
    canvasDrawing,
    directVideo,
    borderShadowPass,
    layerFinishing,
  );
}
