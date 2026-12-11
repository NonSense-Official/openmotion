import {
  EFFECT_PARAM_GLSL_TYPES,
  IDENTITY_MAT4,
  evaluateChannelInto,
} from '../../../core/geometry/geometry.js';

export const compositorUniformMethods = {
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
};
