import {
  computeMediaDrawSize,
  evaluateMediaTimeSec,
  formatRgbaString,
  resolveEffectiveRotationDeg,
} from '../../../core/geometry/geometry.js';
import {
  capStyle,
  joinStyle,
  shadowSettings,
  strokeSettings,
} from './webgl-layer-draw-shared.js';

export const canvasPathMethods = {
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
          rotationDeg, sourceWidth, sourceHeight, drawWidth, drawHeight, layer.mediaScaleMode,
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
