import {
  COLOR_ATTACHMENT_0,
  computeTransformedBounds,
  shouldRunEffectCategory,
  snapBoundsToBucket,
} from '../../../core/geometry/geometry.js';

function effectIsHidden(effect) {
  return Boolean(
    effect.disabled || effect.hidden === true || effect.hidden === 'true',
  );
}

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

export const effectChainMethods = {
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
          const groupNames = effect.programVariantNames == null
            ? [programEntry.groupOrder[0]]
            : effect.programVariantNames;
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
      const groupNames = effect.programVariantNames == null
        ? [programEntry.groupOrder[0]]
        : effect.programVariantNames;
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
