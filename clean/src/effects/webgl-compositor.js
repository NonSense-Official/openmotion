import {
  CANVAS_BLEND_MODES,
  EFFECT_PARAM_GLSL_TYPES,
  IDENTITY_MAT4,
  computeDrawingBounds,
  evaluateChannelInto,
  evaluateMediaTimeSec,
  formatRgbaString,
  normalizeBlendMode,
  resolveSceneDimensions,
} from '../core/geometry.js';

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

export function installCompositorMethods(WebGLRenderEngine) {
  Object.assign(WebGLRenderEngine.prototype, {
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

      const shapeType = layer.shapeType || '.rect';
      const baseSize = this.resolveBaseLayerSize(layer);
      const cornerRadius = (layer.cornerRadius || 0) * (baseSize[0] > 0 ? width / baseSize[0] : 1);
      const hasCustomShape = shapeType !== '.rect' && shapeType !== '';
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
      this.drawMediaIntoRect(ctx, media, -width / 2, -height / 2, width, height, layer.mediaFillMode, layer);
      ctx.restore();
      this.drawLayerStroke(ctx, layer, width, height, cornerRadius);
      return undefined;
    },

    measureLayerSize(layer, scene) {
      if (layer.cachedSizeFrame === this.frameCounter && layer.cachedSizeEvaluatedFrame === layer.sizeEvaluatedFrame) return layer.cachedLayerSize;
      const size = this.computeLayerSize(layer, scene);
      layer.cachedSizeFrame = this.frameCounter;
      layer.cachedSizeEvaluatedFrame = layer.sizeEvaluatedFrame;
      layer.cachedLayerSize = size;
      return size;
    },

    resolveBaseLayerSize(layer) {
      if (layer.evaluatedSize && layer.sizeEvaluatedFrame === this.frameCounter) return layer.evaluatedSize;
      return (layer.size && layer.size.value) || [0, 0];
    },

    computeLayerSize(layer, fallbackSize) {
      if (layer.tag === 'embedScene' && layer.scene) {
        return [layer.scene.width, layer.scene.height];
      }
      if (layer.path) {
        const bounds = layer.path.bounds;
        return [Math.max(1, bounds.w), Math.max(1, bounds.h)];
      }
      if (layer.tag === 'drawing') {
        const bounds = computeDrawingBounds(layer);
        return [Math.max(1, bounds.w), Math.max(1, bounds.h)];
      }
      if (layer.tag === 'text' && layer.wrapWidth > 0) {
        const lineCount = (layer.textContent || '').split('\n').length;
        return [layer.wrapWidth, Math.max(50, lineCount * (layer.fontSize || 18) * 1.2)];
      }
      const baseSize = this.resolveBaseLayerSize(layer);
      const scale = this.sizeScale || 1;
      let size = baseSize[0] > 0 && baseSize[1] > 0
        ? [baseSize[0] * scale, baseSize[1] * scale]
        : [fallbackSize.width, fallbackSize.height];
      if (this.mediaScale && this.mediaScale !== 1) {
        size = [size[0] * this.mediaScale, size[1] * this.mediaScale];
      }
      return size;
    },

    renderEmbeddedScene(layer, scene, targetWidth, targetHeight, timeMs) {
      if (!(targetWidth > 0) || !(targetHeight > 0)) return null;
      const gl = this.gl;
      const targetKey = 'sub' + this.embeddedSceneLevel + ':' + (layer.id || 'scene') + ':';
      const target = this.acquireRenderTarget(targetWidth, targetHeight, targetKey, true).surfaceA;
      const saved = {
        scene: this.scene,
        sceneTarget: this.sceneTarget,
        surfWidth: this.surfWidth,
        surfHeight: this.surfHeight,
        workWidth: this.workWidth,
        workHeight: this.workHeight,
        padX: this.padX,
        padY: this.padY,
        raster: this.raster,
        rasterCtx: this.rasterCtx,
        cameraActive: this.cameraActive,
        cameraMatrix: this.savedCameraMatrixScratch ? this.savedCameraMatrixScratch : (this.savedCameraMatrixScratch = new Float64Array(6)),
        embeddedSceneLevel: this.embeddedSceneLevel,
        subSceneDepth: this.subSceneDepth,
      };
      for (let i = 0; i < 6; i++) saved.cameraMatrix[i] = this.cameraMatrix[i];

      const rasterSurface = this.getRasterSurface(targetWidth, targetHeight);
      const sceneSize = resolveSceneDimensions(scene);
      const fitScale = Math.min(targetWidth / sceneSize.w, targetHeight / sceneSize.h) || 0;

      this.scene = scene;
      this.sceneTarget = target;
      this.surfWidth = targetWidth;
      this.surfHeight = targetHeight;
      this.workWidth = sceneSize.w * fitScale;
      this.workHeight = sceneSize.h * fitScale;
      this.padX = (targetWidth - this.workWidth) / 2;
      this.padY = (targetHeight - this.workHeight) / 2;
      this.raster = rasterSurface.canvas;
      this.rasterCtx = rasterSurface.ctx;
      this.embeddedSceneLevel = saved.embeddedSceneLevel + 1;
      this.subSceneDepth = saved.subSceneDepth + 1;

      try {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        gl.viewport(0, 0, targetWidth, targetHeight);
        gl.disable(gl.BLEND);
        const background = scene.bgcolor || [0, 0, 0, 0];
        gl.clearColor(background[0], background[1], background[2], background[3]);
        gl.clear(gl.COLOR_BUFFER_BIT);
        this.updateActiveCamera(timeMs);
        for (const child of scene.layers || []) {
          if (child.hidden || child.hiddenFlag) continue;
          if (this.hiddenLayers && this.hiddenLayers.has(child.id)) continue;
          const evaluated = this.layerProgressAtTime(child, timeMs);
          if (evaluated === null) continue;
          this.stats.layers++;
          this.renderLayer(child, evaluated, (timeMs - child.startTime) / 1000);
        }
        return target;
      } catch (error) {
        this.log('[SCENE] Sub-scene ' + (layer.id || '')
          + ' gagal dirender ke tekstur: ' + String(error.message).split('\n')[0]);
        return null;
      } finally {
        this.scene = saved.scene;
        this.sceneTarget = saved.sceneTarget;
        this.surfWidth = saved.surfWidth;
        this.surfHeight = saved.surfHeight;
        this.workWidth = saved.workWidth;
        this.workHeight = saved.workHeight;
        this.padX = saved.padX;
        this.padY = saved.padY;
        this.raster = saved.raster;
        this.rasterCtx = saved.rasterCtx;
        this.cameraActive = saved.cameraActive;
        for (let i = 0; i < 6; i++) this.cameraMatrix[i] = saved.cameraMatrix[i];
        this.embeddedSceneLevel = saved.embeddedSceneLevel;
        this.subSceneDepth = saved.subSceneDepth;
      }
    },

    drawEmbeddedScene2D(scene, ctx, width, height, timeMs) {
      const savedWorkWidth = this.workWidth;
      const savedWorkHeight = this.workHeight;
      const layerScale = height / scene.height;
      this.workWidth = width;
      this.workHeight = height;
      this.subSceneDepth++;
      for (const layer of scene.layers) layer.ownerScene = scene;
      ctx.save();
      try {
        for (const layer of scene.layers) {
          const atMs = timeMs !== undefined ? timeMs : 0;
          const evaluated = this.layerProgressAtTime(layer, atMs);
          if (evaluated === null) continue;
          const transform = this.evaluateLayerTransform(layer, evaluated, atMs / 1000);
          if (transform.alpha <= 0.002) continue;
          const size = this.measureLayerSize(layer, scene);
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, transform.alpha));
          ctx.globalCompositeOperation = CANVAS_BLEND_MODES[normalizeBlendMode(layer.blendMode)] || 'source-over';
          this.applyLayerChainTransform(ctx, layer, transform, layerScale, (atMs - layer.startTime) / 1000);
          layer.localTimeMs = Math.max(0, atMs - layer.startTime);
          layer.durationMs = layer.endTime - layer.startTime;
          this.drawLayerContent(layer, size, ctx);
          ctx.restore();
        }
        ctx.restore();
      } finally {
        this.subSceneDepth--;
        this.workWidth = savedWorkWidth;
        this.workHeight = savedWorkHeight;
      }
    },

    uploadCanvasToTarget(source, target) {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, target.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (target.width === source.width && target.height === source.height) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    },

    uploadFrameUniforms(entry, timeSec, ignoredWidth, ignoredHeight, velocity, velocityScale = 1, passIndex = 1, inputRegion = null, outputRegion = null) {
      const gl = this.gl;
      const uniforms = entry.uniforms;
      const screenWidth = this.workWidth;
      const screenHeight = this.workHeight;
      const box = this.layerScreenSpace.valid ? this.layerScreenSpace : null;
      const layerWidth = box ? box.sizePx[0] : screenWidth;
      const layerHeight = box ? box.sizePx[1] : screenHeight;

      const setVec2 = (location, x, y) => { if (location) gl.uniform2f(location, x, y); };
      const setFloat = (location, value) => { if (location) gl.uniform1f(location, value); };
      const setInt = (location, value) => { if (location) gl.uniform1i(location, value); };

      setVec2(uniforms.mcLayerPx, layerWidth, layerHeight);
      setVec2(uniforms.mcScreenPx, screenWidth, screenHeight);
      setVec2(uniforms.mcLayerCenterPx,
        box ? box.centerPx[0] : screenWidth / 2,
        box ? box.centerPx[1] : screenHeight / 2);
      setVec2(uniforms.mcLayerCenterUv,
        box ? box.centerNorm[0] : 0.5,
        box ? box.centerNorm[1] : 0.5);
      setVec2(uniforms.mcLayerSizeUv,
        box ? box.sizeNorm[0] : 1,
        box ? box.sizeNorm[1] : 1);
      setVec2(uniforms.mcLayerPivotUv, 0, 0);
      setVec2(uniforms.mcPreviewPx, screenWidth, screenHeight);
      setVec2(uniforms.mcProjectPx, screenWidth, screenHeight);
      setInt(uniforms.mcPassIndex, passIndex);
      setFloat(uniforms.mcTimeSec, timeSec);
      setFloat(uniforms.mcAngularVel, velocity ? velocity.angle : 0);
      setVec2(uniforms.mcLinearVel,
        velocity ? velocity.x * velocityScale : 0,
        velocity ? velocity.y * velocityScale : 0);
      setFloat(uniforms.mcScaleVel, velocity ? velocity.scale : 0);
      setInt(uniforms.mcGuidesVisible, 0);
      if (uniforms.mcLayerToScreenMat) {
        gl.uniformMatrix4fv(uniforms.mcLayerToScreenMat, false, box ? box.toScreen : IDENTITY_MAT4);
      }
      if (uniforms.mcScreenToLayerMat) {
        gl.uniformMatrix4fv(uniforms.mcScreenToLayerMat, false, box ? box.toLayer : IDENTITY_MAT4);
      }

      const output = outputRegion || this.compRegion;
      const input = inputRegion || this.compRegion;
      setVec2(uniforms.mcCompOrigin, this.compRegion.origin[0], this.compRegion.origin[1]);
      setVec2(uniforms.mcCompSize, this.compRegion.size[0], this.compRegion.size[1]);
      setVec2(uniforms.mcOutputOrigin, output.origin[0], output.origin[1]);
      setVec2(uniforms.mcOutputSize, output.size[0], output.size[1]);
      setVec2(uniforms.mcInputOrigin, input.origin[0], input.origin[1]);
      setVec2(uniforms.mcInputSize, input.size[0], input.size[1]);
    },

    getParamBindings(layer, entry) {
      const cache = entry.bindingCache || (entry.bindingCache = new WeakMap());
      const cached = cache.get(layer);
      if (cached) return cached;

      const items = entry.definition.params.map((param) => {
        const uniformName = entry.uniformNames.get(param.id) || param.id;
        const bound = layer.params.find((candidate) => candidate.id === param.id);
        if (param.type === 'texture') {
          return {
            id: param.id,
            type: 'texture',
            comp: param.srcType === 'comp',
            buffer: param.srcType === 'buffer',
            uniform: entry.uniforms['u_' + uniformName + '_texture'] || null,
            sizeUniform: entry.uniforms['u_' + uniformName + '_size'] || null,
          };
        }
        return {
          id: param.id,
          type: param.type,
          kind: EFFECT_PARAM_GLSL_TYPES[param.type] || null,
          valueType: param.valueType,
          uniformLocation: entry.uniforms[uniformName] || null,
          channel: bound ? bound.channel : null,
          fallback: param.defaultValue,
        };
      });

      const binding = { entry, items };
      cache.set(layer, binding);
      layer.scriptParamValues = null;
      return binding;
    },

    uploadEffectParams(entry, layer, timeSec, sources, compWidth, compHeight, inputWidth, inputHeight) {
      const gl = this.gl;
      const items = this.getParamBindings(layer, entry).items;
      let textureUnit = 0;

      for (const item of items) {
        if (item.type === 'texture') {
          let texture;
          if (item.buffer && sources.passBuffers && sources.passBuffers.has(item.id)) {
            texture = sources.passBuffers.get(item.id);
          } else if (item.comp) {
            texture = sources.comp;
          } else {
            texture = sources.input;
          }
          gl.activeTexture(gl.TEXTURE0 + textureUnit);
          gl.bindTexture(gl.TEXTURE_2D, texture || this.placeholderTexture);
          if (item.uniform) gl.uniform1i(item.uniform, textureUnit);
          if (item.sizeUniform) {
            if (item.comp) gl.uniform2f(item.sizeUniform, compWidth, compHeight);
            else gl.uniform2f(item.sizeUniform, inputWidth || compWidth, inputHeight || compHeight);
          }
          textureUnit++;
          continue;
        }

        if (!item.uniformLocation || !item.kind) continue;
        const value = item.channel
          ? evaluateChannelInto(item.channel, timeSec, this.channelValueScratch)
          : item.fallback;
        const scalar = Array.isArray(value) ? value[0] : value;
        const finiteScalar = Number.isFinite(scalar) ? scalar : 0;

        switch (item.kind) {
          case 'float':
            gl.uniform1f(item.uniformLocation, finiteScalar);
            break;
          case 'bool':
            gl.uniform1i(item.uniformLocation, scalar ? 1 : 0);
            break;
          case 'int':
            gl.uniform1i(item.uniformLocation, Math.round(finiteScalar));
            break;
          case 'vec2':
            gl.uniform2f(item.uniformLocation, value[0] || 0, value[1] || 0);
            break;
          case 'vec3':
            gl.uniform3f(item.uniformLocation, value[0] || 0, value[1] || 0, value[2] || 0);
            break;
          case 'vec4':
            gl.uniform4f(item.uniformLocation, value[0] || 0, value[1] || 0, value[2] || 0,
              value[3] === undefined ? 1 : value[3]);
            break;
          case 'mat4':
            if (value.length === 16) {
              this.orientMatrixScratch.set(value);
              gl.uniformMatrix4fv(item.uniformLocation, false, this.orientMatrixScratch);
            } else {
              gl.uniformMatrix4fv(item.uniformLocation, false, IDENTITY_MAT4);
            }
            break;
          default:
            break;
        }
      }
    },

    copyTargetRegion(sourceTarget, rect, destTarget, ignoredWidth, surfaceHeight) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, sourceTarget.fbo);
      gl.bindTexture(gl.TEXTURE_2D, destTarget.tex);
      const sourceX = Math.max(0, rect.x + this.padX);
      const sourceY = Math.max(0, surfaceHeight - (rect.y + this.padY + rect.h));
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sourceX, sourceY, rect.w, rect.h);
      return destTarget;
    },

    placeTextureInSurface(texture, rect, targetWidth, targetHeight) {
      const gl = this.gl;
      const target = this.acquireRenderTarget(targetWidth, targetHeight, 'fx:placed:', true).surfaceA;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, targetWidth, targetHeight);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.blitProgram);
      this.bindQuadAttribs(this.blitAttribs);

      const transform = this.placedTextureMatrixScratch;
      transform[0] = rect.w / targetWidth;
      transform[1] = 0;
      transform[2] = 0;
      transform[3] = 0;
      transform[4] = rect.h / targetHeight;
      transform[5] = 0;
      transform[6] = (2 * (rect.x + this.padX) + rect.w) / targetWidth - 1;
      transform[7] = 1 - (2 * (rect.y + this.padY) + rect.h) / targetHeight;
      transform[8] = 1;

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (this.blitUniforms.u_image) gl.uniform1i(this.blitUniforms.u_image, 0);
      if (this.blitUniforms.u_alpha) gl.uniform1f(this.blitUniforms.u_alpha, 1);
      if (this.blitUniforms.u_transform) {
        gl.uniformMatrix3fv(this.blitUniforms.u_transform, false, transform);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return target.tex;
    },
  });
}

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
  ctx.strokeStyle = '#00ffa8';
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
  ctx.fillStyle = '#00ffa8';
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
  ctx.fillText(layer.label || 'Kamera', 0, halfHeight + 15);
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
