import { makeTextState } from './script-runner.js';
import {
  COLOR_ATTACHMENT_0,
  computeLayerScreenSpace,
  computeTransformedBounds,
  evaluateChannelInto,
  evaluateScalarChannel,
  findActiveCamera,
  GLSL_BLEND_MODES,
  IDENTITY_AFFINE_2D,
  IDENTITY_MAT3,
  indexSceneHierarchy,
  multiplyAffine2D,
  normalizeBlendMode,
  SCRATCH_AFFINE_A,
  shouldRunEffectCategory,
  snapBoundsToBucket,
  WEBGL_BLEND_FACTORS,
} from '../core/geometry.js';

function effectIsHidden(effect) {
  return Boolean(
    effect.disabled || effect.hidden === true || effect.hidden === 'true',
  );
}

function clamp01(value) {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

export function installPassMethods(WebGLRenderEngine) {
  function executePass(engine, config) {
    const gl = engine.gl;
    const experimentalProfile = engine.experimentalProfile;
    const timing = engine.profiler;
    gl.bindFramebuffer(gl.FRAMEBUFFER, config.target.fbo);
    gl.viewport(0, 0, config.viewportWidth, config.viewportHeight);
    if (experimentalProfile && experimentalProfile.invalidate && engine.gl2 && !config.entry.canDiscard) {
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, COLOR_ATTACHMENT_0);
    }
    gl.useProgram(config.entry.program);
    engine.bindQuadAttribs(config.entry.attribs);
    if (config.domainFrom !== undefined) {
      engine.uploadFrameUniforms(
        config.entry,
        config.layerTimeSec,
        config.surfaceWidth,
        config.surfaceHeight,
        config.velocity,
        config.sceneScale,
        config.passIndex,
        config.domainFrom,
        config.domainTo,
      );
    } else {
      engine.uploadFrameUniforms(
        config.entry,
        config.layerTimeSec,
        config.surfaceWidth,
        config.surfaceHeight,
        config.velocity,
        config.sceneScale,
        config.passIndex,
      );
    }
    engine.effectTextureSources.input = config.inputTexture;
    engine.effectTextureSources.comp = engine.sceneTarget.tex;
    engine.effectTextureSources.passBuffers = config.passBuffers;
    engine.uploadEffectParams(
      config.entry,
      config.effect,
      config.progress,
      engine.effectTextureSources,
      engine.workWidth,
      engine.workHeight,
      engine.layerScreenSpace.valid ? engine.layerScreenSpace.sizePx[0] : engine.workWidth,
      engine.layerScreenSpace.valid ? engine.layerScreenSpace.sizePx[1] : engine.workHeight,
    );
    const timingMark = timing ? engine.beginGpuTimerQuery() : null;
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (timingMark) engine.endGpuTimerQuery(timingMark, config.definition);
    if (timing) timing.passes += 1;
    engine.stats.passes += 1;
  }

  function pickTarget(engine, targetName, width, height, fallbackTarget) {
    if (!targetName) return fallbackTarget;
    return engine.acquireRenderTarget(width, height, 'fx:buf:' + targetName + ':', true).surfaceA;
  }

  const effectChain = {
    runEffectChain(
      layer,
      progress,
      layerTimeSec,
      surfaceWidth,
      surfaceHeight,
      velocity,
      placed,
      expandedInfo = null,
    ) {
      const gl = this.gl;
      const experimentalProfile = this.experimentalProfile;
      const wantsExpansion = Boolean(
        expandedInfo && this.effectsEnabled && this.layerOverdrawReach(layer) > 0,
      );
      const pair = this.acquireRenderTarget(surfaceWidth, surfaceHeight);
      let currentTexture = pair.surfaceA.tex;
      let nextTarget = pair.surfaceB;
      const sceneScale = this.scene && this.scene.height
        ? this.workHeight / this.scene.height
        : 1;

      if (placed && placed.texture) {
        this.drawTextureIntoTarget(
          placed.texture, placed.matrix, placed.width, placed.height,
          pair.surfaceA, surfaceWidth, surfaceHeight,
        );
        this.applyBorderShadowPass(layer, placed, pair, surfaceWidth, surfaceHeight);
      } else {
        if (placed) {
          try {
            this.drawPlacedMediaToTarget(placed, pair.surfaceA, surfaceWidth, surfaceHeight);
          } catch (error) {
            this.handleDirectVideoError(error);
            this.drawPlacedVideoToRaster(placed);
            this.uploadCanvasToTarget(this.raster, pair.surfaceA, surfaceWidth, surfaceHeight);
          }
        } else {
          this.uploadCanvasToTarget(this.raster, pair.surfaceA, surfaceWidth, surfaceHeight);
        }
        const placedForBorder = placed && placed.matrix
          ? placed
          : { matrix: [1, 0, 0, 1, 0, 0], width: surfaceWidth, height: surfaceHeight };
        this.applyBorderShadowPass(layer, placedForBorder, pair, surfaceWidth, surfaceHeight);
      }

      if (!wantsExpansion) {
        if (this.effectsEnabled) {
          gl.disable(gl.BLEND);
          for (const effect of layer.effects) {
            if (effectIsHidden(effect)) continue;
            const programEntry = this.programs.get(effect.id);
            if (!programEntry || !programEntry.programsByGroup) continue;
            const definition = programEntry.definition;
            if (experimentalProfile && !shouldRunEffectCategory(definition, experimentalProfile)) {
              this.frameStats.skipped += 1;
              continue;
            }
            const definitionPasses = (definition && definition.passes) || [];
            const passBuffers = new Map();
            const groupNames = effect.shaderGroupNames == null
              ? [programEntry.groupOrder[0]]
              : effect.shaderGroupNames;
            const runOne = (passDefinition, groupName, passIndex) => {
              const groupEntry = programEntry.programsByGroup.get(String(groupName));
              if (!groupEntry) return false;
              const targetName = passDefinition && passDefinition.target
                ? passDefinition.target
                : null;
              const target = pickTarget(
                this, targetName, surfaceWidth, surfaceHeight, nextTarget,
              );
              executePass(this, {
                entry: groupEntry,
                effect,
                definition,
                progress,
                layerTimeSec,
                surfaceWidth,
                surfaceHeight,
                velocity,
                sceneScale,
                passIndex,
                inputTexture: currentTexture,
                passBuffers,
                target,
                viewportWidth: surfaceWidth,
                viewportHeight: surfaceHeight,
              });
              if (targetName) {
                passBuffers.set(targetName, target.tex);
              } else {
                currentTexture = nextTarget.tex;
                nextTarget = nextTarget === pair.surfaceA ? pair.surfaceB : pair.surfaceA;
              }
              return true;
            };
            if (definitionPasses.length > 1) {
              for (let passIndex = 0; passIndex < definitionPasses.length; passIndex += 1) {
                const groupName = groupNames[
                  Math.min(passIndex, groupNames.length - 1)
                ];
                runOne(definitionPasses[passIndex], groupName, passIndex);
              }
            } else {
              let passIndex = 0;
              for (const groupName of groupNames) {
                if (runOne(definitionPasses[passIndex], groupName, passIndex)) {
                  passIndex += 1;
                }
              }
            }
          }
        }
        return { texture: currentTexture, domain: null, expanded: false };
      }

      const layerMatrix = expandedInfo.matrix;
      const layerWidth = expandedInfo.width;
      const layerHeight = expandedInfo.height;
      if (!(layerWidth > 0) || !(layerHeight > 0)) {
        return { texture: currentTexture, domain: null, expanded: false };
      }
      const initialDomain = computeTransformedBounds(
        layerMatrix, layerWidth, layerHeight,
        this.workWidth, this.workHeight, this.layerOverdrawReach(layer), this.padX, this.padY,
      );
      if (initialDomain.empty) {
        return { texture: currentTexture, domain: null, expanded: false };
      }
      if (experimentalProfile && experimentalProfile.bucket) {
        snapBoundsToBucket(
          initialDomain, experimentalProfile.bucket, this.workWidth, this.workHeight,
          this.padX, this.padY,
        );
      }
      const capFraction = experimentalProfile && experimentalProfile.overdrawCap < 0.5
        ? experimentalProfile.overdrawCap
        : 0.5;
      let appliedOverdraw = 0;
      const sourceTarget = this.acquireRenderTarget(initialDomain.w, initialDomain.h, 'fx:src:', true).surfaceA;
      this.copyTargetRegion(pair.surfaceA, initialDomain, sourceTarget, surfaceWidth, surfaceHeight);
      currentTexture = sourceTarget.tex;
      let currentDomain = initialDomain;

      gl.disable(gl.BLEND);
      for (const effect of layer.effects) {
        if (effectIsHidden(effect)) continue;
        const programEntry = this.programs.get(effect.id);
        if (!programEntry || !programEntry.programsByGroup) continue;
        const definition = programEntry.definition;
        if (experimentalProfile && !shouldRunEffectCategory(definition, experimentalProfile)) {
          this.frameStats.skipped += 1;
          continue;
        }
        let effectOverdraw = definition && definition.overdraw
          && Number.isFinite(definition.maxOverdraw)
          ? Math.max(0, definition.maxOverdraw)
          : 0;
        if (experimentalProfile && effectOverdraw > experimentalProfile.overdrawCap) {
          effectOverdraw = experimentalProfile.overdrawCap;
        }
        const wantedOverdraw = Math.max(appliedOverdraw, effectOverdraw);
        const padLimitX = Math.max(this.padX, this.workWidth * capFraction);
        const padLimitY = Math.max(this.padY, this.workHeight * capFraction);
        const passDomain = computeTransformedBounds(
          layerMatrix, layerWidth, layerHeight,
          this.workWidth, this.workHeight, wantedOverdraw, padLimitX, padLimitY,
        );
        if (experimentalProfile && experimentalProfile.bucket) {
          snapBoundsToBucket(
            passDomain, experimentalProfile.bucket, this.workWidth, this.workHeight,
            padLimitX, padLimitY,
          );
        }
        const passPair = this.acquireRenderTarget(passDomain.w, passDomain.h, 'fx:pass:');
        let passNextTarget = currentTexture === passPair.surfaceA.tex ? passPair.surfaceB : passPair.surfaceA;
        const definitionPasses = (definition && definition.passes) || [];
        const passBuffers = new Map();
        const groupNames = effect.shaderGroupNames == null
          ? [programEntry.groupOrder[0]]
          : effect.shaderGroupNames;
        const runOne = (passDefinition, groupName, passIndex) => {
          const groupEntry = programEntry.programsByGroup.get(String(groupName));
          if (!groupEntry) return false;
          const targetName = passDefinition && passDefinition.target
            ? passDefinition.target
            : null;
          const target = pickTarget(
            this, targetName, passDomain.w, passDomain.h, passNextTarget,
          );
          executePass(this, {
            entry: groupEntry,
            effect,
            definition,
            progress,
            layerTimeSec,
            surfaceWidth,
            surfaceHeight,
            velocity,
            sceneScale,
            passIndex,
            inputTexture: currentTexture,
            passBuffers,
            target,
            viewportWidth: passDomain.w,
            viewportHeight: passDomain.h,
            domainFrom: currentDomain,
            domainTo: passDomain,
          });
          if (targetName) {
            passBuffers.set(targetName, target.tex);
          } else {
            currentTexture = passNextTarget.tex;
            currentDomain = passDomain;
            passNextTarget = passNextTarget === passPair.surfaceA ? passPair.surfaceB : passPair.surfaceA;
          }
          return true;
        };
        if (definitionPasses.length > 1) {
          for (let passIndex = 0; passIndex < definitionPasses.length; passIndex += 1) {
            const groupName = groupNames[
              Math.min(passIndex, groupNames.length - 1)
            ];
            runOne(definitionPasses[passIndex], groupName, passIndex);
          }
        } else {
          let passIndex = 0;
          for (const groupName of groupNames) {
            if (runOne(definitionPasses[passIndex], groupName, passIndex)) {
              passIndex += 1;
            }
          }
        }
        appliedOverdraw = wantedOverdraw;
      }
      return { texture: currentTexture, domain: currentDomain, expanded: true };
    },
  };

  const blending = {
    getBlendFactors(mode) {
      return WEBGL_BLEND_FACTORS[normalizeBlendMode(mode)] || WEBGL_BLEND_FACTORS.normal;
    },

    getBlendProgram(mode) {
      if (this.blendProgramCache.has(mode)) return this.blendProgramCache.get(mode);
      const blendDefinition = GLSL_BLEND_MODES[mode];
      const body = typeof blendDefinition === 'string'
        ? blendDefinition
        : (blendDefinition ? blendDefinition.body : null);
      const extraHeader = blendDefinition
        && typeof blendDefinition === 'object'
        && blendDefinition.header
        ? blendDefinition.header
        : '';
      let compiled = null;
      if (body) {
        const isWebGL2 = this.webglVersion >= 2;
        const header = isWebGL2
          ? '#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 mcFragColor;\n'
          : 'precision highp float;\nvarying vec2 v_texCoord;\n';
        const outputName = isWebGL2 ? 'mcFragColor' : 'gl_FragColor';
        const sampleName = isWebGL2 ? 'texture' : 'texture2D';
        const fragmentSource = header
          + (extraHeader ? extraHeader + '\n' : '')
          + 'uniform sampler2D u_image;\n'
          + 'uniform sampler2D u_comp;\n'
          + 'void main() {\n'
          + ' vec4 texColor = ' + sampleName + '(u_image, v_texCoord);\n'
          + ' vec4 compColor = ' + sampleName + '(u_comp, v_texCoord);\n'
          + ' vec3 top = texColor.rgb;\n'
          + ' vec3 bot = compColor.rgb * texColor.a;\n'
          + body
          + '\n ' + outputName + ' = vec4(result, texColor.a);\n}\n';
        try {
          const program = this.linkProgram(this.getBlitVertexShaderSource(), fragmentSource);
          compiled = {
            program,
            uniforms: this.collectUniformLocations(program),
            attribs: this.collectAttribLocations(program),
          };
        } catch (error) {
          this.log(
            '[SCENE] Blend ' + mode + ' gagal: '
            + String(error.message).split('\n')[0],
          );
          compiled = null;
        }
      }
      this.blendProgramCache.set(mode, compiled);
      return compiled;
    },

    applyShaderBlend(texture, mode, width, height) {
      const blendPass = this.getBlendProgram(mode);
      if (!blendPass) return texture;
      const gl = this.gl;
      const pair = this.acquireRenderTarget(width, height, 'blend:');
      gl.bindFramebuffer(gl.FRAMEBUFFER, pair.surfaceA.fbo);
      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      gl.useProgram(blendPass.program);
      this.bindQuadAttribs(blendPass.attribs);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTarget.tex);
      if (blendPass.uniforms.u_image) gl.uniform1i(blendPass.uniforms.u_image, 0);
      if (blendPass.uniforms.u_comp) gl.uniform1i(blendPass.uniforms.u_comp, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      this.stats.passes += 1;
      gl.activeTexture(gl.TEXTURE0);
      return pair.surfaceA.tex;
    },
  };

  const scriptState = {
    evaluateLayerTransform(layer, progress, layerTimeSec) {
      let state = layer.scriptState;
      if (!state) {
        const element = makeTextState('');
        state = layer.scriptState = {
          element,
          location: element.transform.location,
          scale: element.transform.scale,
          env: {
            time: 0,
            duration: 0,
            frame: 0,
            fps: 30,
            absTime: 0,
            inTime: 0,
            velocity: { x: 0, y: 0 },
            scaleVelocity: 0,
            angularVelocity: 0,
          },
          velocity: { x: 0, y: 0, scale: 0, angle: 0 },
          scratch: [0, 0, 0, 0],
          size: [0, 0],
          pivot: { x: 0, y: 0 },
          skew: { x: 0, y: 0 },
        };
      }
      const element = state.element;
      const scratch = state.scratch;
      if (element.transform.location !== state.location) {
        element.transform.location = state.location;
      }
      if (element.transform.scale !== state.scale) {
        element.transform.scale = state.scale;
      }
      if (element.transform.pivot !== state.pivot) {
        element.transform.pivot = state.pivot;
      }
      if (element.transform.skew !== state.skew) {
        element.transform.skew = state.skew;
      }

      evaluateChannelInto(layer.transform.location, progress, scratch);
      state.location.x = scratch[0];
      state.location.y = scratch[1];
      state.location.z = scratch[2];
      evaluateChannelInto(layer.transform.scale, progress, scratch);
      state.scale.x = scratch[0];
      state.scale.y = scratch[1];
      if (layer.transform.pivot) {
        evaluateChannelInto(layer.transform.pivot, progress, scratch);
        state.pivot.x = scratch[0];
        state.pivot.y = scratch[1];
      } else {
        state.pivot.x = 0;
        state.pivot.y = 0;
      }
      if (layer.transform.skew) {
        evaluateChannelInto(layer.transform.skew, progress, scratch);
        state.skew.x = scratch[0];
        state.skew.y = scratch[1];
      } else {
        state.skew.x = 0;
        state.skew.y = 0;
      }
      element.alpha = evaluateScalarChannel(layer.transform.opacity, progress);
      element.transform.angle = evaluateScalarChannel(layer.transform.rotation, progress);
      if (layer.size) {
        evaluateChannelInto(layer.size, progress, state.size);
        layer.evaluatedSize = state.size;
      } else {
        layer.evaluatedSize = null;
      }
      layer.sizeEvaluatedFrame = this.frameCounter;
      if (element.shaderGroups) element.shaderGroups = null;

      for (const effect of layer.effects) {
        const programEntry = this.programs.get(effect.id);
        if (!programEntry || !programEntry.animator) continue;
        if (this.experimentalProfile && !shouldRunEffectCategory(programEntry.definition, this.experimentalProfile)) continue;
        try {
          const params = this.buildScriptParamValues(programEntry, effect, progress, layerTimeSec);
          const env = state.env;
          const fps = (this.scene && this.scene.fps) || 30;
          env.time = progress;
          env.duration = (layer.endTime - layer.startTime) / 1000;
          env.frame = Math.round(layerTimeSec * fps);
          env.fps = fps;
          env.absTime = layerTimeSec;
          env.inTime = 0;
          const sceneWidth = (this.scene && this.scene.width) || 1;
          const sceneHeight = (this.scene && this.scene.height) || 1;
          env.velocity.x = state.velocity.x / sceneWidth;
          env.velocity.y = state.velocity.y / sceneHeight;
          env.scaleVelocity = state.velocity.scale;
          env.angularVelocity = state.velocity.angle;

          const angleBeforeScript = element.transform.angle;
          programEntry.animator.animate(env, element, params);
          if (effect.hasRpmParam === undefined) {
            effect.hasRpmParam = effect.params.some((param) => param.id === 'rpm');
          }
          if (effect.hasRpmParam && element.transform.angle !== angleBeforeScript) {
            const rpm = this.readEffectParamValue(programEntry, effect, 'rpm', progress);
            element.transform.angle = angleBeforeScript + rpm * layerTimeSec;
          }
          effect.shaderGroupNames = Array.isArray(element.shaderGroups)
            ? element.shaderGroups.map(String)
            : null;
          element.shaderGroups = null;
        } catch (error) {
          if (!layer.scriptErrorLogged) {
            layer.scriptErrorLogged = true;
            this.log('[SCENE] Script ' + effect.id + ' gagal: ' + error.message);
          }
        }
      }
      this.updateLayerVelocity(layer, state, element.transform.angle, layerTimeSec);
      element.velocity = state.velocity;
      return element;
    },

    updateLayerVelocity(layer, state, angle, layerTimeSec) {
      const velocity = state.velocity;
      const previous = layer.velocityHistory || (layer.velocityHistory = {
        timeMs: NaN,
        locationX: 0,
        locationY: 0,
        scaleX: 0,
        angle: 0,
      });
      const absoluteMs = layer.startTime + layerTimeSec * 1000;
      const frameMs = 1000 / ((this.scene && this.scene.fps) || 30);
      const elapsedMs = absoluteMs - previous.timeMs;
      const withinWindow = previous.timeMs === previous.timeMs
        && elapsedMs >= frameMs * 0.25
        && elapsedMs <= frameMs * 4;
      if (withinWindow) {
        velocity.x = state.location.x - previous.locationX;
        velocity.y = state.location.y - previous.locationY;
        velocity.scale = state.scale.x - previous.scaleX;
        velocity.angle = angle - previous.angle;
      } else {
        velocity.x = 0;
        velocity.y = 0;
        velocity.scale = 0;
        velocity.angle = 0;
      }
      previous.timeMs = absoluteMs;
      previous.locationX = state.location.x;
      previous.locationY = state.location.y;
      previous.scaleX = state.scale.x;
      previous.angle = angle;
    },

    readEffectParamValue(programEntry, effect, paramId, progress) {
      for (const item of this.getParamBindings(effect, programEntry).items) {
        if (item.id !== paramId || item.type === 'texture') continue;
        if (item.channel) {
          return evaluateChannelInto(item.channel, progress, this.channelValueScratch)[0] || 0;
        }
        return item.fallback;
      }
      return 0;
    },

    buildScriptParamValues(programEntry, effect, progress, layerTimeSec) {
      const items = this.getParamBindings(effect, programEntry).items;
      const values = effect.scriptParamValues || (effect.scriptParamValues = {});
      const scratch = this.channelValueScratch;
      if (programEntry.scriptUsesEnvTime === undefined) {
        const scriptCode = programEntry.definition
          && programEntry.definition.script
          && programEntry.definition.script.code
          ? programEntry.definition.script.code
          : '';
        programEntry.scriptUsesEnvTime = /env\s*\.\s*(time|absTime|duration)/.test(scriptCode);
      }
      const scaleHzByTime = !programEntry.scriptUsesEnvTime;

      for (const item of items) {
        if (item.type === 'texture' || item.type === 'tip') continue;
        const evaluated = item.channel
          ? evaluateChannelInto(item.channel, progress, scratch)
          : item.fallback;
        const existing = values[item.id];
        if (item.type === 'point') {
          const point = existing && typeof existing === 'object'
            ? existing
            : (values[item.id] = { x: 0, y: 0 });
          point.x = evaluated[0];
          point.y = evaluated[1];
        } else if (item.type === 'xyz') {
          const point = existing && typeof existing === 'object' && existing.z !== undefined
            ? existing
            : (values[item.id] = { x: 0, y: 0, z: 0 });
          point.x = evaluated[0];
          point.y = evaluated[1];
          point.z = evaluated[2];
        } else if (item.type === 'color') {
          const color = existing && typeof existing === 'object'
            ? existing
            : (values[item.id] = { r: 0, g: 0, b: 0, a: 1 });
          color.r = evaluated[0];
          color.g = evaluated[1];
          color.b = evaluated[2];
          color.a = evaluated[3] === undefined ? 1 : evaluated[3];
        } else if (item.type === 'switch') {
          values[item.id] = Boolean(evaluated[0]);
        } else {
          let scalar = Array.isArray(evaluated) ? evaluated[0] : evaluated;
          if (item.valueType === 'hz' && scaleHzByTime && typeof layerTimeSec === 'number') {
            scalar = scalar * layerTimeSec;
          }
          values[item.id] = scalar;
        }
      }
      return values;
    },
  };

  function parentOf(engine, layer, allowIndexing) {
    let parent = layer.parentLayer;
    if (!parent && layer.parentId && engine.scene) {
      if (allowIndexing && !engine.scene.layerById) {
        indexSceneHierarchy(engine.scene);
      }
      parent = engine.scene.layerById
        ? engine.scene.layerById.get(layer.parentId)
        : null;
      if (parent) layer.parentLayer = parent;
    }
    return parent;
  }

  function shapedProgress(layer, rawProgress) {
    let progress = clamp01(rawProgress);
    if (layer && layer.freezeTime != null) {
      return Math.max(0, Math.min(1, layer.freezeTime));
    }
    if (layer && layer.speedCurve && typeof layer.speedCurve.evaluate === 'function') {
      progress = layer.speedCurve.evaluate(progress);
    }
    if (layer && layer.reversed) progress = 1 - progress;
    return progress;
  }

  const layerTiming = {
    getLayerParentChain(layer) {
      const chain = [layer];
      let ancestor = parentOf(this, layer, true);
      let depth = 0;
      while (ancestor && depth < 16) {
        depth += 1;
        chain.push(ancestor);
        ancestor = parentOf(this, ancestor, false);
      }
      chain.reverse();
      return chain.length === 1 ? null : chain;
    },

    resolveEffectTime(layer, timeMs) {
      const durationMs = layer.endTime - layer.startTime;
      if (durationMs <= 0) return 0;
      return shapedProgress(layer, (timeMs - layer.startTime) / durationMs);
    },

    layerProgressAtTime(layer, timeMs) {
      if (timeMs < layer.startTime || timeMs > layer.endTime) return null;
      const durationMs = layer.endTime - layer.startTime;
      const rawProgress = durationMs > 0
        ? (timeMs - layer.startTime) / durationMs
        : 0;
      return shapedProgress(layer, rawProgress);
    },
  };

  const layerRendering = {
    renderLayer(layer, progress, layerTimeSec) {
      if (layer.hidden || layer.hiddenFlag) return;
      const scene = this.scene;
      const element = this.evaluateLayerTransform(layer, progress, layerTimeSec);
      if (clamp01(element.alpha) <= 0.002) return;
      const effectiveAlpha = clamp01(element.alpha * this.combinedAncestorAlpha(layer, layerTimeSec));
      if (effectiveAlpha <= 0.002) return;

      const layerSize = this.measureLayerSize(layer, scene);
      const sceneScale = this.workHeight / scene.height;
      const ctx = this.rasterCtx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const surfaceWidth = this.surfWidth;
      const surfaceHeight = this.surfHeight;
      ctx.clearRect(0, 0, surfaceWidth, surfaceHeight);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.save();
      if (this.padX || this.padY) ctx.translate(this.padX, this.padY);

      const layerMatrix = this.getLayerMatrixSlot(this.embeddedSceneLevel);
      this.applyLayerChainTransform(ctx, layer, element, sceneScale, layerTimeSec);
      if (this.cameraActive) {
        let depthMatrix = IDENTITY_AFFINE_2D;
        const layerZ = (element.transform.location && element.transform.location.z) || 0;
        if (this.activeCamera && this.activeCamera.cameraType !== 'orthographic' && layerZ !== 0) {
          const cameraZ = this.cameraDistance || 500;
          const depthScale = cameraZ / Math.max(1, cameraZ - layerZ);
          const centerX = this.cameraLocation ? this.cameraLocation[0] : scene.width / 2;
          const centerY = this.cameraLocation ? this.cameraLocation[1] : scene.height / 2;
          depthMatrix = [
            IDENTITY_AFFINE_2D[0] * depthScale,
            IDENTITY_AFFINE_2D[1] * depthScale,
            IDENTITY_AFFINE_2D[2] * depthScale,
            IDENTITY_AFFINE_2D[3] * depthScale,
            centerX + (IDENTITY_AFFINE_2D[4] - centerX) * depthScale,
            centerY + (IDENTITY_AFFINE_2D[5] - centerY) * depthScale,
          ];
        }
        multiplyAffine2D(layerMatrix, this.cameraMatrix, depthMatrix);
      } else {
        for (let index = 0; index < 6; index += 1) {
          layerMatrix[index] = IDENTITY_AFFINE_2D[index];
        }
      }

      layer.ownerScene = scene;
      layer.localTimeMs = Math.max(0, layerTimeSec * 1000);
      layer.durationMs = layer.endTime - layer.startTime;
      const scaledSize = this.scaleSizeToWorkHeight(layer, layerSize);
      const drawWidth = scaledSize[0];
      const drawHeight = scaledSize[1];
      const expandedInfo = this.layerOverdrawReach(layer) > 0
        ? {
          matrix: [
            layerMatrix[0], layerMatrix[1], layerMatrix[2],
            layerMatrix[3], layerMatrix[4], layerMatrix[5],
          ],
          width: drawWidth,
          height: drawHeight,
        }
        : null;
      const bounds = computeTransformedBounds(
        layerMatrix, drawWidth, drawHeight,
        this.workWidth, this.workHeight, this.layerOverdrawReach(layer), this.padX, this.padY,
      );
      if (bounds.empty) {
        ctx.restore();
        return;
      }

      let focusBlurApplied = false;
      if (this.cameraActive && this.activeCamera && this.activeCamera.focusBlur
        && this.activeCamera.focusBlur.enabled) {
        const focusBlur = this.activeCamera.focusBlur;
        const layerZ = (element.transform.location && element.transform.location.z) || 0;
        const distance = Math.abs((this.cameraDistance || 500) - layerZ);
        const focusDistance = focusBlur.distance != null ? focusBlur.distance : 500;
        const depthOfField = focusBlur.depthOfField != null ? focusBlur.depthOfField : 100;
        const strength = focusBlur.strength != null ? focusBlur.strength : 0.5;
        const beyondFocus = Math.abs(distance - focusDistance) - depthOfField / 2;
        if (beyondFocus > 0) {
          const blurPx = Math.min(25, (beyondFocus / 100) * strength * 10);
          if (blurPx >= 0.5) {
            ctx.filter = 'blur(' + blurPx.toFixed(1) + 'px)';
            focusBlurApplied = true;
          }
        }
      }

      let placed = null;
      if (layer.tag === 'embedScene' && layer.scene) {
        const embeddedWidth = Math.round(drawWidth);
        const embeddedHeight = Math.round(drawHeight);
        const embeddedTimeMs = Math.max(0, layerTimeSec * 1000);
        const embedded = this.renderEmbeddedScene(
          layer, layer.scene, embeddedWidth, embeddedHeight, embeddedTimeMs,
        );
        if (embedded) {
          const embeddedMatrix = this.embeddedPlacementMatrix || (this.embeddedPlacementMatrix = [0, 0, 0, 0, 0, 0]);
          embeddedMatrix[0] = layerMatrix[0];
          embeddedMatrix[1] = layerMatrix[1];
          embeddedMatrix[2] = layerMatrix[2];
          embeddedMatrix[3] = layerMatrix[3];
          embeddedMatrix[4] = layerMatrix[4] + this.padX;
          embeddedMatrix[5] = layerMatrix[5] + this.padY;
          placed = {
            texture: embedded.tex,
            matrix: embeddedMatrix,
            width: embeddedWidth,
            height: embeddedHeight,
          };
        } else {
          this.drawLayerContent(layer, layerSize, ctx);
        }
      } else {
        const rasterStart = this.profiler ? performance.now() : 0;
        placed = this.drawLayerContent(layer, layerSize, ctx);
        if (this.profiler) this.profiler.raster += performance.now() - rasterStart;
      }
      if (focusBlurApplied) ctx.filter = 'none';

      if (this.cameraActive && this.activeCamera && this.activeCamera.fog
        && this.activeCamera.fog.enabled) {
        const fog = this.activeCamera.fog;
        const layerZ = (element.transform.location && element.transform.location.z) || 0;
        const distance = Math.abs((this.cameraDistance || 500) - layerZ);
        const nearZ = fog.nearZ != null ? fog.nearZ : 0;
        const farZ = fog.farZ != null ? fog.farZ : 500;
        if (farZ > nearZ && distance > nearZ) {
          const factor = clamp01((distance - nearZ) / (farZ - nearZ));
          if (factor > 0.01) {
            const fogColor = fog.color || [1, 1, 1, 1];
            ctx.save();
            ctx.globalCompositeOperation = 'source-atop';
            ctx.fillStyle = 'rgba('
              + Math.round(fogColor[0] * 255) + ','
              + Math.round(fogColor[1] * 255) + ','
              + Math.round(fogColor[2] * 255) + ','
              + (factor * 0.85).toFixed(3) + ')';
            ctx.fillRect(-drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
            ctx.restore();
          }
        }
      }

      computeLayerScreenSpace(
        this.layerScreenSpace, layerMatrix, drawWidth, drawHeight, this.workWidth, this.workHeight,
      );
      ctx.restore();

      const chainStart = this.profiler ? performance.now() : 0;
      const chainResult = this.runEffectChain(
        layer, progress, layerTimeSec, surfaceWidth, surfaceHeight,
        element.velocity, placed, expandedInfo,
      );
      if (this.profiler) this.profiler.chain += performance.now() - chainStart;

      let resultTexture = chainResult.texture;
      if (chainResult.expanded && chainResult.domain) {
        resultTexture = this.placeTextureInSurface(
          resultTexture, chainResult.domain, surfaceWidth, surfaceHeight,
        );
      }
      const normalizedMode = normalizeBlendMode(layer.blendMode);
      const shaderBlendMode = GLSL_BLEND_MODES[normalizedMode] ? normalizedMode : null;
      if (shaderBlendMode) {
        resultTexture = this.applyShaderBlend(
          resultTexture, shaderBlendMode, surfaceWidth, surfaceHeight,
        );
      }

      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneTarget.fbo);
      gl.viewport(0, 0, surfaceWidth, surfaceHeight);
      gl.enable(gl.BLEND);
      const blendFactors = this.getBlendFactors(shaderBlendMode ? 'normal' : layer.blendMode);
      gl.blendFunc(blendFactors[0], blendFactors[1]);
      gl.useProgram(this.blitProgram);
      this.bindQuadAttribs(this.blitAttribs);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, resultTexture);
      if (this.blitUniforms.u_image) gl.uniform1i(this.blitUniforms.u_image, 0);
      if (this.blitUniforms.u_alpha) {
        gl.uniform1f(this.blitUniforms.u_alpha, effectiveAlpha);
      }
      if (this.blitUniforms.u_transform) {
        gl.uniformMatrix3fv(this.blitUniforms.u_transform, false, IDENTITY_MAT3);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.disable(gl.BLEND);
    },

    applyLayerChainTransform(ctx, layer, element, sceneScale, layerTimeSec) {
      const chain = this.getLayerParentChain(layer);
      if (!chain) {
        this.applyElementTransform(ctx, element, sceneScale, IDENTITY_AFFINE_2D);
        return IDENTITY_AFFINE_2D;
      }
      IDENTITY_AFFINE_2D[0] = 1;
      IDENTITY_AFFINE_2D[1] = 0;
      IDENTITY_AFFINE_2D[2] = 0;
      IDENTITY_AFFINE_2D[3] = 1;
      IDENTITY_AFFINE_2D[4] = 0;
      IDENTITY_AFFINE_2D[5] = 0;
      const absoluteMs = layer.startTime + layerTimeSec * 1000;
      for (const chainLayer of chain) {
        const chainElement = chainLayer === layer
          ? element
          : this.evaluateLayerTransform(
            chainLayer,
            this.resolveEffectTime(chainLayer, absoluteMs),
            (absoluteMs - chainLayer.startTime) / 1000,
          );
        this.applyElementTransform(ctx, chainElement, sceneScale, SCRATCH_AFFINE_A);
        multiplyAffine2D(IDENTITY_AFFINE_2D, IDENTITY_AFFINE_2D, SCRATCH_AFFINE_A);
      }
      return IDENTITY_AFFINE_2D;
    },

    applyElementTransform(ctx, element, sceneScale, matrixOut) {
      const transform = element.transform;
      const translateX = transform.location.x * sceneScale;
      const translateY = transform.location.y * sceneScale;
      const scaleX = transform.scale.x || 0.0001;
      const scaleY = transform.scale.y || 0.0001;
      const angleRad = transform.angle * Math.PI / 180;
      const cosAngle = Math.cos(angleRad);
      const sinAngle = Math.sin(angleRad);
      const skewX = (transform.skew && transform.skew.x) || 0;
      const skewY = (transform.skew && transform.skew.y) || 0;
      const pivotX = ((transform.pivot && transform.pivot.x) || 0) * sceneScale;
      const pivotY = ((transform.pivot && transform.pivot.y) || 0) * sceneScale;

      ctx.translate(translateX, translateY);
      if (transform.angle) ctx.rotate(angleRad);
      if (skewX || skewY) ctx.transform(1, skewY, skewX, 1, 0, 0);
      ctx.scale(scaleX, scaleY);
      if (pivotX || pivotY) ctx.translate(-pivotX, -pivotY);

      if (matrixOut) {
        const offsetX = -scaleX * pivotX - skewX * scaleY * pivotY;
        const offsetY = -skewY * scaleX * pivotX - scaleY * pivotY;
        matrixOut[0] = cosAngle * scaleX - sinAngle * skewY * scaleX;
        matrixOut[1] = sinAngle * scaleX + cosAngle * skewY * scaleX;
        matrixOut[2] = cosAngle * skewX * scaleY - sinAngle * scaleY;
        matrixOut[3] = sinAngle * skewX * scaleY + cosAngle * scaleY;
        matrixOut[4] = translateX + cosAngle * offsetX - sinAngle * offsetY;
        matrixOut[5] = translateY + sinAngle * offsetX + cosAngle * offsetY;
      }
      return matrixOut;
    },

    combinedAncestorAlpha(layer, layerTimeSec) {
      let ancestor = parentOf(this, layer, true);
      let combinedAlpha = 1;
      let depth = 0;
      while (ancestor && depth < 16) {
        depth += 1;
        const absoluteMs = layer.startTime + layerTimeSec * 1000;
        const ancestorElement = this.evaluateLayerTransform(
          ancestor,
          this.resolveEffectTime(ancestor, absoluteMs),
          (absoluteMs - ancestor.startTime) / 1000,
        );
        combinedAlpha *= ancestorElement.alpha;
        ancestor = parentOf(this, ancestor, false);
      }
      return combinedAlpha;
    },

    getLayerMatrixSlot(slot) {
      let matrix = this.layerMatrixSlots[slot];
      if (!matrix) {
        matrix = new Float32Array(6);
        this.layerMatrixSlots[slot] = matrix;
      }
      return matrix;
    },
  };

  const frameRendering = {
    updateActiveCamera(timeMs) {
      const clearCamera = () => {
        this.cameraActive = false;
        this.activeCamera = null;
        return false;
      };
      if (this.cameraViewEnabled === false) return clearCamera();
      const scene = this.scene;
      const found = findActiveCamera(scene, timeMs);
      if (!found) return clearCamera();
      const camera = found.camera;
      if (camera.hidden) return clearCamera();
      if (this.hiddenLayers && this.hiddenLayers.has(camera.id)) return clearCamera();

      const durationMs = camera.endTime - camera.startTime;
      const rawProgress = durationMs > 0 ? (timeMs - camera.startTime) / durationMs : 0;
      const progress = clamp01(rawProgress);
      const location = evaluateChannelInto(camera.transform.location, progress, this.cameraLocationScratch);
      const fov = camera.fov > 0 ? camera.fov : 60;
      const cameraDistance = Math.max(0.001, Math.abs(location[2]));
      let viewScale = camera.cameraType === 'orthographic'
        ? (camera.cameraZoom > 0 ? camera.cameraZoom / 500 : 1)
        : scene.height / 2 / Math.tan(fov * Math.PI / 360) / cameraDistance;
      const sceneScale = this.workHeight / scene.height;
      const cameraScale = camera.transform && camera.transform.scale
        ? evaluateChannelInto(camera.transform.scale, progress, this.cameraLocationScratch)
        : [1, 1];
      viewScale *= cameraScale[0] || 1;
      const rotationRad = (evaluateScalarChannel(camera.transform.rotation, progress) || 0)
        * Math.PI / 180;
      const rotatedX = Math.cos(-rotationRad) * viewScale;
      const rotatedY = Math.sin(-rotationRad) * viewScale;
      this.cameraMatrix[0] = rotatedX;
      this.cameraMatrix[1] = rotatedY;
      this.cameraMatrix[2] = -rotatedY;
      this.cameraMatrix[3] = rotatedX;
      const originX = scene.width / 2;
      const originY = scene.height / 2;
      const cameraX = location[0];
      const cameraY = location[1];
      this.cameraMatrix[4] = (originX - (cameraX * rotatedX - cameraY * rotatedY)) * sceneScale;
      this.cameraMatrix[5] = (originY - (cameraX * rotatedY + cameraY * rotatedX)) * sceneScale;
      this.cameraActive = true;
      this.activeCamera = camera;
      this.cameraDistance = cameraDistance;
      this.cameraLocation = [cameraX, cameraY, cameraDistance];
      this.cameraFov = fov;
      return true;
    },

    renderAt(timeMs) {
      if (!this.scene) return;
      const gl = this.gl;
      const frameStart = this.profiler ? performance.now() : 0;
      if (this.profiler) this.collectGpuTimerResults();
      this.frameCounter += 1;
      this.workWidth = this.baseWidth;
      this.workHeight = this.baseHeight;
      this.updateOverscanForScene();
      this.timeMs = timeMs;
      this.stats = {
        layers: 0,
        passes: 0,
        videoUploads: 0,
        videoReuses: 0,
        videoPasses: 0,
        videoAudioOnly: 0,
      };
      this.sceneTarget = this.acquireRenderTarget(this.surfWidth, this.surfHeight, 'scene:', true).surfaceA;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneTarget.fbo);
      gl.viewport(0, 0, this.surfWidth, this.surfHeight);
      gl.disable(gl.BLEND);
      const background = this.scene.bgcolor;
      gl.clearColor(background[0], background[1], background[2], background[3]);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.updateActiveCamera(timeMs);

      for (const layer of this.scene.layers) {
        if (this.hiddenLayers && this.hiddenLayers.has(layer.id)) continue;
        const progress = this.layerProgressAtTime(layer, timeMs);
        if (progress !== null) {
          this.stats.layers += 1;
          this.renderLayer(layer, progress, (timeMs - layer.startTime) / 1000);
        }
      }
      this.syncActiveVideos(timeMs);
      this.evictRenderTargetsOverBudget();

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.workWidth, this.workHeight);
      gl.disable(gl.BLEND);
      gl.useProgram(this.blitProgram);
      this.bindQuadAttribs(this.blitAttribs);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTarget.tex);
      if (this.blitUniforms.u_image) gl.uniform1i(this.blitUniforms.u_image, 0);
      if (this.blitUniforms.u_alpha) gl.uniform1f(this.blitUniforms.u_alpha, 1);
      const presentMatrix = this.presentMatrixScratch;
      presentMatrix[0] = this.surfWidth / this.workWidth;
      presentMatrix[1] = 0;
      presentMatrix[2] = 0;
      presentMatrix[3] = 0;
      presentMatrix[4] = this.surfHeight / this.workHeight;
      presentMatrix[5] = 0;
      presentMatrix[6] = 0;
      presentMatrix[7] = 0;
      presentMatrix[8] = 1;
      if (this.blitUniforms.u_transform) {
        gl.uniformMatrix3fv(this.blitUniforms.u_transform, false, presentMatrix);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (this.profiler) {
        this.profiler.frame += performance.now() - frameStart;
        this.profiler.frames += 1;
      }
      if (this.debugMode) this.drawDebugLayerBoxes(timeMs);
    },

    drawDebugLayerBoxes(timeMs) {
      if (!this.scene || !this.scene.layers) return;
      const debugCanvas = this.debugCanvas;
      if (!debugCanvas || !this.canvas.getBoundingClientRect) return;
      const debugRect = (debugCanvas.parentElement || debugCanvas).getBoundingClientRect();
      const canvasRect = this.canvas.getBoundingClientRect();
      if (!debugRect.width || !canvasRect.width || !this.scene.height) return;
      const pixelRatio = Math.max(
        1,
        Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1),
      );
      const debugWidth = Math.round(debugRect.width * pixelRatio);
      const debugHeight = Math.round(debugRect.height * pixelRatio);
      if (debugCanvas.width !== debugWidth || debugCanvas.height !== debugHeight) {
        debugCanvas.width = debugWidth;
        debugCanvas.height = debugHeight;
      }
      const ctx = debugCanvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, debugCanvas.width, debugCanvas.height);
      ctx.save();
      ctx.scale(pixelRatio, pixelRatio);
      const sceneScale = canvasRect.height / this.scene.height;
      ctx.translate(canvasRect.left - debugRect.left, canvasRect.top - debugRect.top);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(0, 0, canvasRect.width, canvasRect.height);
      ctx.restore();

      const visitScene = (scene, timeOffsetMs) => {
        if (!scene || !scene.layers) return;
        for (const layer of scene.layers) {
          if (layer.hidden || layer.hiddenFlag) continue;
          if (this.hiddenLayers && this.hiddenLayers.has(layer.id)) continue;
          const sceneTimeMs = timeMs - timeOffsetMs;
          const progress = this.layerProgressAtTime(layer, sceneTimeMs);
          if (progress === null) continue;
          if (layer.tag === 'embedScene' && layer.scene) {
            visitScene(layer.scene, timeOffsetMs + (layer.startTime || 0));
            continue;
          }
          const layerTimeSec = (sceneTimeMs - layer.startTime) / 1000;
          const element = this.evaluateLayerTransform(layer, progress, layerTimeSec);
          if (clamp01(element.alpha) <= 0.002) continue;
          ctx.save();
          this.applyLayerChainTransform(ctx, layer, element, sceneScale, layerTimeSec);
          const layerSize = this.measureLayerSize(layer, scene);
          const boxWidth = layerSize[0] * sceneScale;
          const boxHeight = layerSize[1] * sceneScale;
          const isSelected = this.debugSelectedLayerId != null
            && (layer.id === this.debugSelectedLayerId
              || String(layer.id) === String(this.debugSelectedLayerId));
          ctx.strokeStyle = isSelected ? '#ff3333' : '#00ff44';
          ctx.lineWidth = isSelected ? 2.5 : 1.2;
          ctx.beginPath();
          ctx.rect(-boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight);
          ctx.stroke();
          ctx.restore();
        }
      };
      visitScene(this.scene, 0);
      ctx.restore();
    },
  };

  Object.assign(
    WebGLRenderEngine.prototype,
    effectChain,
    blending,
    scriptState,
    layerTiming,
    layerRendering,
    frameRendering,
  );
}
