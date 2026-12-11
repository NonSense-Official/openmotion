import {
  evaluateMediaTimeSec,
  formatRgbaString,
} from '../../../core/geometry/geometry.js';

function ensureFontStylesheet(family, weights) {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
  if (document.querySelector('link[data-font="' + family + '"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.dataset.font = family;
  link.href = 'https://fonts.googleapis.com/css2?family='
    + encodeURIComponent(family).replace(/%20/g, '+')
    + ':wght@' + weights + '&display=swap';
  document.head.appendChild(link);
}

function colorToCss(color) {
  return typeof color === 'string' ? color : formatRgbaString(color);
}

export const compositorContentMethods = {
  drawLayerContent(layer, sizeHint, ctx) {
    const [width, height] = this.scaleSizeToWorkHeight(layer, sizeHint);

    if (layer.tag === 'embedScene' && layer.scene && !this.force2DSubScene) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-width / 2, -height / 2, width, height);
      ctx.clip();
      ctx.translate(-width / 2, -height / 2);
      ctx.scale(width / layer.scene.width, height / layer.scene.height);
      this.drawEmbeddedScene2D(layer.scene, ctx, layer.scene.width, layer.scene.height, layer.localTimeMs, layer.durationMs);
      ctx.restore();
      return;
    }

    const shapeType = layer.shapeType || 'motioncraft.shape.rectangle';
    const baseSize = this.resolveBaseLayerSize(layer);
    const cornerRadius = (layer.cornerRadius || 0) * (baseSize[0] > 0 ? width / baseSize[0] : 1);
    const hasCustomShape = shapeType !== 'motioncraft.shape.rectangle' && shapeType !== '';
    const sceneHeight = (layer.ownerScene || this.scene).height;

    if (layer.tag === 'text') {
      this.drawTextLayer(layer, ctx, width, height, baseSize, sceneHeight);
      return;
    }
    if (layer.path) {
      this.drawPathLayer(layer, ctx, this.workHeight / sceneHeight);
      return;
    }
    if (layer.tag === 'drawing') {
      this.drawDrawingLayer(ctx, layer);
      return;
    }
    if (layer.fillType === 'media') {
      const mediaResult = this.drawMediaLayer(layer, ctx, width, height, hasCustomShape, cornerRadius);
      if (mediaResult) return mediaResult;
      return;
    }
    if (layer.tag === 'audio') return;
    if (layer.tag === 'nullobj') {
      drawNullObject(ctx, layer);
      return;
    }
    if (layer.tag === 'camera') {
      if (!this.cameraActive) drawCameraGuide(ctx, layer);
      return;
    }

    if (layer.fillType !== 'none') {
      ctx.fillStyle = layer.fillType === 'gradient' && layer.gradient
        ? buildGradient(ctx, layer.gradient, width, height)
        : formatRgbaString(layer.fillColor);
      ctx.save();
      this.applyLayerShadow(ctx, layer);
      if (hasCustomShape) {
        this.traceLayerShapePath(ctx, layer, width, height, cornerRadius);
        ctx.fill();
      } else {
        ctx.fillRect(-width / 2, -height / 2, width, height);
      }
      ctx.restore();
    }
    this.drawLayerStroke(ctx, layer, width, height, cornerRadius);
  },

  drawTextLayer(layer, ctx, width, height, baseSize, sceneHeight) {
    ctx.save();
    ctx.fillStyle = colorToCss(layer.fillColor || layer.color || [1, 1, 1, 1]);

    const heightScale = this.workHeight / sceneHeight;
    const sizeFactor = baseSize[1] > 0 && baseSize[1] !== 100 ? baseSize[1] / 18 : 1;
    const fontSizePx = Math.max(1, (layer.fontSize || 18) * heightScale * sizeFactor * 2);
    const font = resolveLayerFont(this, layer);

    const spacingEffect = layer.effects
      && layer.effects.find((effect) => effect.id && effect.id.includes('textspacing'));
    const spacingParams = spacingEffect && spacingEffect.params;
    let letterSpacing = layer.letterSpacing !== undefined
      ? layer.letterSpacing
      : (spacingParams && spacingParams.letterspacing !== undefined
        ? parseFloat(spacingParams.letterspacing) : 0);
    let lineSpacing = layer.lineSpacing !== undefined
      ? layer.lineSpacing
      : (spacingParams && spacingParams.linespacing !== undefined
        ? parseFloat(spacingParams.linespacing) : 1);
    if (Number.isNaN(letterSpacing)) letterSpacing = 0;
    if (Number.isNaN(lineSpacing) || lineSpacing <= 0) lineSpacing = 1;

    ctx.font = font.style + ' ' + font.weight + ' ' + fontSizePx
      + 'px "' + font.family + '", "Roboto", sans-serif';
    if ('letterSpacing' in ctx && typeof ctx.letterSpacing === 'string') {
      ctx.letterSpacing = (letterSpacing * fontSizePx) + 'px';
    }
    const justified = layer.align === 'justify';
    ctx.textAlign = justified ? 'left' : (layer.align || 'center');
    ctx.textBaseline = 'middle';
    this.applyLayerShadow(ctx, layer);

    const lines = (layer.textContent || '').split('\n');
    const lineHeight = fontSizePx * 1.2 * lineSpacing;
    const firstLineY = -(lines.length * lineHeight) / 2 + lineHeight / 2;
    let anchorX = 0;
    if (layer.align === 'left' || justified) anchorX = -width / 2;
    else if (layer.align === 'right') anchorX = width / 2;

    lines.forEach((lineText, lineIndex) => {
      if (!lineText) return;
      const lineY = firstLineY + lineIndex * lineHeight;
      if (justified && lineIndex < lines.length - 1 && lineText.includes(' ') && width > 0) {
        drawJustifiedLine(ctx, lineText, width, lineY);
      } else {
        ctx.fillText(lineText, anchorX, lineY);
      }
      strokeTextLine(layer, ctx, lineText, anchorX, lineY, heightScale);
    });
    ctx.restore();
  },

  drawMediaLayer(layer, ctx, width, height, hasCustomShape, cornerRadius) {
    const media = this.resolveLayerMedia(layer);
    if (media && media.tagName === 'VIDEO' && this.mediaMode !== 'export') {
      syncVideoClock(this, layer, media);
    }
    if (!media) return undefined;
    const handled = this.prepareDirectVideoPlacement(layer, media, width, height, hasCustomShape, ctx);
    if (handled) return handled;
    ctx.save();
    this.applyLayerShadow(ctx, layer);
    if (hasCustomShape) {
      this.traceLayerShapePath(ctx, layer, width, height, cornerRadius);
      ctx.clip();
    }
    this.drawMediaIntoRect(ctx, media, -width / 2, -height / 2, width, height, layer.mediaScaleMode, layer);
    ctx.restore();
    this.drawLayerStroke(ctx, layer, width, height, cornerRadius);
    return undefined;
  },
};

function resolveLayerFont(engine, layer) {
  const font = { family: 'Roboto', weight: 'normal', style: 'normal' };
  if (!layer.font) return font;

  const spec = layer.font.replace(/&amp;/g, '&');
  const nameMatch = spec.match(/name=([^&]+)/);

  if (spec.includes('googlefonts') && nameMatch) {
    font.family = decodeURIComponent(nameMatch[1]);
    ensureFontStylesheet(font.family, '400;500;700');
  } else if (spec.includes('imported?name=')) {
    if (nameMatch) {
      const importedName = decodeURIComponent(nameMatch[1]);
      const bareName = importedName.replace(/\.[^/.]+$/, '');
      if (engine.customFonts
        && (engine.customFonts.has(bareName) || engine.customFonts.has(importedName))) {
        font.family = engine.customFonts.get(bareName) || engine.customFonts.get(importedName);
      } else {
        font.family = bareName;
      }
    }
  } else {
    const plainName = spec.trim();
    if (plainName) {
      font.family = engine.customFonts && engine.customFonts.has(plainName)
        ? engine.customFonts.get(plainName)
        : plainName;
      if (!plainName.includes('/') && plainName !== 'Roboto' && plainName !== 'sans-serif') {
        ensureFontStylesheet(plainName, '300;400;500;600;700;800;900');
      }
    }
  }

  if (spec.includes('weight=')) {
    const weightMatch = spec.match(/weight=([^&]+)/);
    if (weightMatch) font.weight = weightMatch[1];
  }
  if (spec.includes('italic=1')) font.style = 'italic';
  return font;
}

function drawJustifiedLine(ctx, lineText, width, lineY) {
  const words = lineText.split(' ');
  let wordsWidth = 0;
  for (const word of words) wordsWidth += ctx.measureText(word).width;
  const gapWidth = words.length > 1 ? (width - wordsWidth) / (words.length - 1) : 0;
  let cursorX = -width / 2;
  for (const word of words) {
    ctx.fillText(word, cursorX, lineY);
    cursorX += ctx.measureText(word).width + gapWidth;
  }
}

function strokeTextLine(layer, ctx, lineText, anchorX, lineY, heightScale) {
  const strokeOn = layer.strokeEnabled !== undefined
    ? !!layer.strokeEnabled
    : !!(layer.border && layer.border.size > 0);
  const strokeWidth = layer.strokeWidth !== undefined
    ? Number(layer.strokeWidth)
    : (layer.border ? Number(layer.border.size) : 0);
  if (!strokeOn || !(strokeWidth > 0)) return;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0)';
  ctx.shadowBlur = 0;
  ctx.lineWidth = strokeWidth * heightScale;
  ctx.strokeStyle = layer.strokeColor
    ? colorToCss(layer.strokeColor)
    : (layer.border && layer.border.color ? formatRgbaString(layer.border.color) : '#ffffff');
  ctx.lineCap = layer.strokeCap === 'square' ? 'square'
    : layer.strokeCap === 'butt' ? 'butt' : 'round';
  ctx.lineJoin = layer.strokeJoin === 'bevel' ? 'bevel'
    : layer.strokeJoin === 'miter' ? 'miter' : 'round';
  ctx.strokeText(lineText, anchorX, lineY);
  ctx.restore();
}

function syncVideoClock(engine, layer, video) {
  const localMs = layer.localTimeMs !== undefined ? layer.localTimeMs : 0;
  const targetSec = evaluateMediaTimeSec(layer, localMs, video.duration);
  if (targetSec === null) return;
  const driftSec = (engine.videoDriftMs || 300) / 1000;
  const tolerance = engine.mediaPlaying ? driftSec : 0.02;
  if (Math.abs(video.currentTime - targetSec) > tolerance) {
    try { video.currentTime = targetSec; } catch {}
  }
  if (engine.mediaPlaying && video.paused && video.readyState >= 2) {
    try { video.play().catch(() => {}); } catch {}
  }
}

function drawNullObject(ctx, layer) {
  ctx.save();
  ctx.strokeStyle = '#e5e5e5';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.strokeRect(-26, -26, 52, 52);
  ctx.setLineDash([]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.lineTo(9, 0);
  ctx.moveTo(0, -9);
  ctx.lineTo(0, 9);
  ctx.stroke();
  ctx.fillStyle = '#e5e5e5';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(layer.label || 'Null', 0, 38);
  ctx.restore();
}

function drawCameraGuide(ctx, layer) {
  const halfWidth = 26;
  const halfHeight = 18;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 195, 255, 0.2)';
  ctx.strokeStyle = '#00c3ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2, 4);
  else ctx.rect(-halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(halfWidth, -10);
  ctx.lineTo(halfWidth + 12, -16);
  ctx.lineTo(halfWidth + 12, 16);
  ctx.lineTo(halfWidth, 10);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0, 195, 255, 0.4)';
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.stroke();

  const fov = layer.fov || 60;
  const zoom = layer.cameraZoom || 400;
  const frustumLength = Math.min(500, Math.max(80, zoom * 0.6));
  const frustumSpread = frustumLength * Math.tan((fov / 2) * Math.PI / 180);
  const lensX = halfWidth + 12;
  const farX = lensX + frustumLength;
  ctx.strokeStyle = 'rgba(0, 195, 255, 0.65)';
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(lensX, 0);
  ctx.lineTo(farX, -frustumSpread);
  ctx.moveTo(lensX, 0);
  ctx.lineTo(farX, frustumSpread);
  ctx.moveTo(farX, -frustumSpread);
  ctx.lineTo(farX, frustumSpread);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#00c3ff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(layer.label || 'Camera', 0, halfHeight + 15);
  ctx.restore();
}

function buildGradient(ctx, gradient, width, height) {
  let canvasGradient;
  if (gradient.type === 'radial') {
    const centerX = (gradient.start ? gradient.start[0] : 0.5) * width - width / 2;
    const centerY = (gradient.start ? gradient.start[1] : 0.5) * height - height / 2;
    const endX = (gradient.end ? gradient.end[0] : 0.5) * width - width / 2;
    const endY = (gradient.end ? gradient.end[1] : 0.5) * height - height / 2;
    const radius = Math.max(0.001, Math.hypot(endX - centerX, endY - centerY));
    canvasGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
  } else {
    const startX = -width / 2 + ((gradient && gradient.start[0]) || 0) * width;
    const startY = -height / 2 + ((gradient && gradient.start[1]) || 0) * height;
    const endX = -width / 2 + ((gradient && gradient.end[0]) || 1) * width;
    const endY = -height / 2 + ((gradient && gradient.end[1]) || 0) * height;
    canvasGradient = ctx.createLinearGradient(startX, startY, endX, endY);
  }
  if (gradient.stops && gradient.stops.length > 0) {
    for (const stop of gradient.stops) {
      canvasGradient.addColorStop(
        Math.max(0, Math.min(1, stop.t)),
        formatRgbaString(stop.color),
      );
    }
  } else {
    canvasGradient.addColorStop(0, formatRgbaString(gradient.startColor));
    canvasGradient.addColorStop(1, formatRgbaString(gradient.endColor));
  }
  return canvasGradient;
}
