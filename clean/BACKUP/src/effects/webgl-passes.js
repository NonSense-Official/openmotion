import { setDefaultPrecision, buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState } from './script-runner.js';
import { easingCurveCache, parseNumberList, parseHexColor, lerpScalar, smoothStepRange, createElasticEasing, parseEasingExpression, LINEAR_EASING_MAP, resolveEasingFunction, normalizeVectorComponents, SVG_PATH_TOKEN_REGEX } from '../core/easing.js';
import { evaluateChannel, evaluateChannelInto, evaluateScalarChannel, computeDrawingBounds, findActiveCamera, parseSceneElement, collectActiveAudioLayers, evaluateLayerGain, parseLayerElement, indexSceneHierarchy, parseSceneXml, computeNormalizedLayerProgress, parseShapeXml, compileShapeScript, evaluateShapeParams, convertPointsToPathCommands, EFFECT_CATEGORY_IDS, loadExpConfig, saveExpConfig, compileExpProfile, shouldRunEffectCategory, snapBoundsToBucket, IDENTITY_MAT3, getMaxVertexTextureUnits, IDENTITY_MAT4, multiplyAffine2D, UNIT_SCALE_2D, estimateTextureBudgetBytes, computeTransformedBounds, computeLayerScreenSpace, formatRgbaString, mcColorToRgba, WEBGL_BLEND_FACTORS, normalizeBlendMode, EFFECT_PARAM_GLSL_TYPES, evaluateMediaTimeSec, resolveSceneDimensions, normalizeMediaOrientation, resolveEffectiveRotationDeg, computeMediaDrawSize, computeMediaSourceCrop, waitForMediaMetadata, isTimeSeekable, DEFAULT_EXP_CONFIG, COLOR_ATTACHMENT_0, IDENTITY_AFFINE_2D, SCRATCH_AFFINE_A, GLSL_BLEND_MODES } from '../core/geometry.js';

export function installPassMethods(WebGLRenderEngine) {
  Object.assign(WebGLRenderEngine.prototype, {
    ['un'](a, b, c, d, primaryResolveFn, activeSceneNode, pendingInputEl, primaryOptionList = null) {
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = this.u,
        secondaryCharOffset = this.i,
        secondaryCleanupFn = !!primaryOptionList && this.effectsEnabled && this.oe(a) > 0,
        f = this.F(d, primaryResolveFn),
        secondarySlotIndex = f.a.tex,
        secondaryDeltaMs = f.b,
        secondaryRateVal = this.scene && this.scene.height ? this.workHeight / this.scene.height : 1;
      if (pendingInputEl && pendingInputEl.at) this.Wt(pendingInputEl.at, pendingInputEl.m, pendingInputEl.w, pendingInputEl.h, f.a, d, primaryResolveFn), this.qt(a, pendingInputEl, f, d, primaryResolveFn);else {
        if (pendingInputEl) try {
          this.drawMediaLayer(pendingInputEl, f.a, d, primaryResolveFn);
        } catch (secondaryFrameCount) {
          this.Ke(secondaryFrameCount), this.Qt(pendingInputEl), this.nt(this.raster, f.a, d, primaryResolveFn);
        } else this.nt(this.raster, f.a, d, primaryResolveFn);
        const bObj = pendingInputEl && pendingInputEl.m ? pendingInputEl : { m: [1, 0, 0, 1, 0, 0], w: d, h: primaryResolveFn };
        this.qt(a, bObj, f, d, primaryResolveFn);
      }
      if (!secondaryCleanupFn) {
        let secondarySceneNode = secondarySlotIndex;
        if (this.effectsEnabled) {
          secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
          for (let secondaryFrameCount of a.effects) {
            if (secondaryFrameCount.disabled || secondaryFrameCount.hidden === true || secondaryFrameCount.hidden === "true") continue;
            let secondaryOffsetVec = this.programs.get(secondaryFrameCount.id);
            if (!secondaryOffsetVec || !secondaryOffsetVec.programsByGroup) continue;
            let secondaryRetryCount = secondaryOffsetVec.definition;
            if (secondaryCancelFn && !shouldRunEffectCategory(secondaryRetryCount, secondaryCancelFn)) {
              this.W.skipped++;
              continue;
            }
            let secondaryPassIndex = secondaryRetryCount && secondaryRetryCount.passes || [],
              map = new Map(),
              secondaryItemIndex = secondaryFrameCount.be == null ? [secondaryOffsetVec.groupOrder[0]] : secondaryFrameCount.be;
            if (secondaryPassIndex.length > 1) for (let primaryComputeFn = 0; primaryComputeFn < secondaryPassIndex.length; primaryComputeFn++) {
              let secondaryColIndex = secondaryPassIndex[primaryComputeFn],
                secondarySampleCount = secondaryItemIndex[Math.min(primaryComputeFn, secondaryItemIndex.length - 1)],
                secondaryCodecInfo = secondaryOffsetVec.programsByGroup.get(String(secondarySampleCount));
              if (!secondaryCodecInfo) continue;
              let secondaryCommitFn = secondaryColIndex && secondaryColIndex.target ? secondaryColIndex.target : null,
                secondaryPassCount = secondaryCommitFn ? this.F(d, primaryResolveFn, "fx:buf:" + secondaryCommitFn + ':', true).a : secondaryDeltaMs;
              secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryPassCount.fbo), secondaryNotifyFn.viewport(0, 0, d, primaryResolveFn), secondaryCancelFn && secondaryCancelFn.invalidate && this.gl2 && !secondaryCodecInfo.canDiscard && secondaryNotifyFn.invalidateFramebuffer(secondaryNotifyFn.FRAMEBUFFER, COLOR_ATTACHMENT_0), secondaryNotifyFn.useProgram(secondaryCodecInfo.program), this.E(secondaryCodecInfo.attribs), this.pe(secondaryCodecInfo, c, d, primaryResolveFn, activeSceneNode, secondaryRateVal, primaryComputeFn), this.l.input = secondarySlotIndex, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(secondaryCodecInfo, secondaryFrameCount, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
              let secondaryStrideBytes = secondaryCharOffset ? this.le() : null;
              secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryStrideBytes && this.ue(secondaryStrideBytes, secondaryRetryCount), secondaryCharOffset && secondaryCharOffset.passes++, this.stats.passes++, secondaryCommitFn ? map.set(secondaryCommitFn, secondaryPassCount.tex) : (secondarySlotIndex = secondaryDeltaMs.tex, secondaryDeltaMs = secondaryDeltaMs === f.a ? f.b : f.a);
            } else {
              let primaryComputeFn = 0;
              for (let secondaryColIndex of secondaryItemIndex) {
                let secondaryCodecInfo = secondaryOffsetVec.programsByGroup.get(String(secondaryColIndex));
                if (!secondaryCodecInfo) continue;
                let secondarySampleCount = secondaryPassIndex[primaryComputeFn],
                  secondaryCommitFn = secondarySampleCount && secondarySampleCount.target ? secondarySampleCount.target : null,
                  secondaryPassCount = secondaryCommitFn ? this.F(d, primaryResolveFn, "fx:buf:" + secondaryCommitFn + ':', true).a : secondaryDeltaMs;
                secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryPassCount.fbo), secondaryNotifyFn.viewport(0, 0, d, primaryResolveFn), secondaryCancelFn && secondaryCancelFn.invalidate && this.gl2 && !secondaryCodecInfo.canDiscard && secondaryNotifyFn.invalidateFramebuffer(secondaryNotifyFn.FRAMEBUFFER, COLOR_ATTACHMENT_0), secondaryNotifyFn.useProgram(secondaryCodecInfo.program), this.E(secondaryCodecInfo.attribs), this.pe(secondaryCodecInfo, c, d, primaryResolveFn, activeSceneNode, secondaryRateVal, primaryComputeFn), this.l.input = secondarySlotIndex, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(secondaryCodecInfo, secondaryFrameCount, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
                let secondaryStrideBytes = secondaryCharOffset ? this.le() : null;
                secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryStrideBytes && this.ue(secondaryStrideBytes, secondaryRetryCount), secondaryCharOffset && secondaryCharOffset.passes++, this.stats.passes++, primaryComputeFn++, secondaryCommitFn ? map.set(secondaryCommitFn, secondaryPassCount.tex) : (secondarySlotIndex = secondaryDeltaMs.tex, secondaryDeltaMs = secondaryDeltaMs === f.a ? f.b : f.a);
              }
            }
          }
          secondarySceneNode = secondarySlotIndex;
        }
        return {
          texture: secondarySceneNode,
          domain: null,
          expanded: false
        };
      }
      let secondaryGainVal = primaryOptionList.m,
        secondaryWidthPx = primaryOptionList.w,
        secondaryHeightPx = primaryOptionList.h;
      if (!(secondaryWidthPx > 0) || !(secondaryHeightPx > 0)) return {
        texture: secondarySlotIndex,
        domain: null,
        expanded: false
      };
      let primaryEntryList = computeTransformedBounds(secondaryGainVal, secondaryWidthPx, secondaryHeightPx, this.workWidth, this.workHeight, this.oe(a), this.padX, this.padY);
      if (primaryEntryList.empty) return {
        texture: secondarySlotIndex,
        domain: null,
        expanded: false
      };
      secondaryCancelFn && secondaryCancelFn.bucket && snapBoundsToBucket(primaryEntryList, secondaryCancelFn.bucket, this.workWidth, this.workHeight, this.padX, this.padY);
      let secondaryByteOffset = secondaryCancelFn && secondaryCancelFn.overdrawCap < 0.5 ? secondaryCancelFn.overdrawCap : 0.5,
        n = 0,
        secondaryByteCount = this.F(primaryEntryList.w, primaryEntryList.h, "fx:src:", true).a;
      this.cn(f.a, primaryEntryList, secondaryByteCount, d, primaryResolveFn), secondarySlotIndex = secondaryByteCount.tex;
      let primaryCharOffset = primaryEntryList;
      secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
      for (let secondaryFrameCount of a.effects) {
        if (secondaryFrameCount.disabled || secondaryFrameCount.hidden === true || secondaryFrameCount.hidden === "true") continue;
        let secondaryOffsetVec = this.programs.get(secondaryFrameCount.id);
        if (!secondaryOffsetVec || !secondaryOffsetVec.programsByGroup) continue;
        let secondaryRetryCount = secondaryOffsetVec.definition;
        if (secondaryCancelFn && !shouldRunEffectCategory(secondaryRetryCount, secondaryCancelFn)) {
          this.W.skipped++;
          continue;
        }
        let secondaryPassIndex = secondaryRetryCount && secondaryRetryCount.overdraw && Number.isFinite(secondaryRetryCount.maxOverdraw) ? Math.max(0, secondaryRetryCount.maxOverdraw) : 0;
        secondaryCancelFn && secondaryPassIndex > secondaryCancelFn.overdrawCap && (secondaryPassIndex = secondaryCancelFn.overdrawCap);
        let formatFn = Math.max(n, secondaryPassIndex),
          lookupMap = Math.max(this.padX, this.workWidth * secondaryByteOffset),
          updateFn = Math.max(this.padY, this.workHeight * secondaryByteOffset),
          primaryColumnEl = computeTransformedBounds(secondaryGainVal, secondaryWidthPx, secondaryHeightPx, this.workWidth, this.workHeight, formatFn, lookupMap, updateFn);
        secondaryCancelFn && secondaryCancelFn.bucket && snapBoundsToBucket(primaryColumnEl, secondaryCancelFn.bucket, this.workWidth, this.workHeight, lookupMap, updateFn);
        let f2 = this.F(primaryColumnEl.w, primaryColumnEl.h, "fx:pass:"),
          secondaryItemIndex = secondarySlotIndex === f2.a.tex ? f2.b : f2.a,
          secondaryColIndex = secondaryRetryCount && secondaryRetryCount.passes || [],
          map = new Map(),
          secondarySampleCount = secondaryFrameCount.be == null ? [secondaryOffsetVec.groupOrder[0]] : secondaryFrameCount.be,
          primaryComputeFn = 0;
        if (secondaryColIndex.length > 1) for (let pendingSiblingEl = 0; pendingSiblingEl < secondaryColIndex.length; pendingSiblingEl++) {
          let secondaryCommitFn = secondaryColIndex[pendingSiblingEl],
            secondaryPassCount = secondarySampleCount[Math.min(pendingSiblingEl, secondarySampleCount.length - 1)],
            secondaryCodecInfo = secondaryOffsetVec.programsByGroup.get(String(secondaryPassCount));
          if (!secondaryCodecInfo) continue;
          let secondaryStrideBytes = secondaryCommitFn && secondaryCommitFn.target ? secondaryCommitFn.target : null,
            secondaryLayerCount = secondaryStrideBytes ? this.F(primaryColumnEl.w, primaryColumnEl.h, "fx:buf:" + secondaryStrideBytes + ':', true).a : secondaryItemIndex;
          secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryLayerCount.fbo), secondaryNotifyFn.viewport(0, 0, primaryColumnEl.w, primaryColumnEl.h), secondaryCancelFn && secondaryCancelFn.invalidate && this.gl2 && !secondaryCodecInfo.canDiscard && secondaryNotifyFn.invalidateFramebuffer(secondaryNotifyFn.FRAMEBUFFER, COLOR_ATTACHMENT_0), secondaryNotifyFn.useProgram(secondaryCodecInfo.program), this.E(secondaryCodecInfo.attribs), this.pe(secondaryCodecInfo, c, d, primaryResolveFn, activeSceneNode, secondaryRateVal, pendingSiblingEl, primaryCharOffset, primaryColumnEl), this.l.input = secondarySlotIndex, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(secondaryCodecInfo, secondaryFrameCount, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
          let secondaryDepthLevel = secondaryCharOffset ? this.le() : null;
          secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryDepthLevel && this.ue(secondaryDepthLevel, secondaryRetryCount), secondaryCharOffset && secondaryCharOffset.passes++, this.stats.passes++, secondaryStrideBytes ? map.set(secondaryStrideBytes, secondaryLayerCount.tex) : (secondarySlotIndex = secondaryItemIndex.tex, primaryCharOffset = primaryColumnEl, secondaryItemIndex = secondaryItemIndex === f2.a ? f2.b : f2.a);
        } else {
          let pendingSiblingEl = 0;
          for (let secondaryCommitFn of secondarySampleCount) {
            let secondaryCodecInfo = secondaryOffsetVec.programsByGroup.get(String(secondaryCommitFn));
            if (!secondaryCodecInfo) continue;
            let secondaryPassCount = secondaryColIndex[pendingSiblingEl],
              secondaryStrideBytes = secondaryPassCount && secondaryPassCount.target ? secondaryPassCount.target : null,
              secondaryLayerCount = secondaryStrideBytes ? this.F(primaryColumnEl.w, primaryColumnEl.h, "fx:buf:" + secondaryStrideBytes + ':', true).a : secondaryItemIndex;
            secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryLayerCount.fbo), secondaryNotifyFn.viewport(0, 0, primaryColumnEl.w, primaryColumnEl.h), secondaryCancelFn && secondaryCancelFn.invalidate && this.gl2 && !secondaryCodecInfo.canDiscard && secondaryNotifyFn.invalidateFramebuffer(secondaryNotifyFn.FRAMEBUFFER, COLOR_ATTACHMENT_0), secondaryNotifyFn.useProgram(secondaryCodecInfo.program), this.E(secondaryCodecInfo.attribs), this.pe(secondaryCodecInfo, c, d, primaryResolveFn, activeSceneNode, secondaryRateVal, pendingSiblingEl, primaryCharOffset, primaryColumnEl), this.l.input = secondarySlotIndex, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(secondaryCodecInfo, secondaryFrameCount, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
            let secondaryDepthLevel = secondaryCharOffset ? this.le() : null;
            secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryDepthLevel && this.ue(secondaryDepthLevel, secondaryRetryCount), secondaryCharOffset && secondaryCharOffset.passes++, this.stats.passes++, pendingSiblingEl++, secondaryStrideBytes ? map.set(secondaryStrideBytes, secondaryLayerCount.tex) : (secondarySlotIndex = secondaryItemIndex.tex, primaryCharOffset = primaryColumnEl, secondaryItemIndex = secondaryItemIndex === f2.a ? f2.b : f2.a);
          }
        }
        n = formatFn;
      }
      return {
        texture: secondarySlotIndex,
        domain: primaryCharOffset,
        expanded: true
      };
    },
    ['dn'](a) {
      return WEBGL_BLEND_FACTORS[normalizeBlendMode(a)] || WEBGL_BLEND_FACTORS.normal;
    },
    ['fn'](a) {
      if (this.ke.has(a)) return this.ke.get(a);
      let secondaryNotifyFn = GLSL_BLEND_MODES[a],
        secondaryCancelFn = typeof secondaryNotifyFn == "string" ? secondaryNotifyFn : secondaryNotifyFn ? secondaryNotifyFn.body : null,
        secondaryCharOffset = secondaryNotifyFn && typeof secondaryNotifyFn == "object" && secondaryNotifyFn.header || '',
        secondaryCleanupFn = null;
      if (secondaryCancelFn) {
        let secondarySlotIndex = this.webglVersion >= 2,
          secondaryDeltaMs = secondarySlotIndex ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 mcFragColor;\n" : "precision highp float;\nvarying vec2 v_texCoord;\n",
          secondaryRateVal = secondarySlotIndex ? "mcFragColor" : "gl_FragColor",
          secondaryGainVal = secondarySlotIndex ? "texture" : "texture2D";
        try {
          let k = this.K(this.de(), secondaryDeltaMs + (secondaryCharOffset ? secondaryCharOffset + '\x0a' : '') + "uniform sampler2D u_image;\nuniform sampler2D u_comp;\nvoid main() {\n vec4 texColor = " + secondaryGainVal + "(u_image, v_texCoord);\n vec4 compColor = " + secondaryGainVal + "(u_comp, v_texCoord);\n vec3 top = texColor.rgb;\n vec3 bot = compColor.rgb * texColor.a;\n" + secondaryCancelFn + '\x0a ' + secondaryRateVal + " = vec4(result, texColor.a);\n}\n");
          secondaryCleanupFn = {
            program: k,
            uniforms: this.J(k),
            attribs: this.Z(k)
          };
        } catch (secondaryWidthPx) {
          this.log("[SCENE] Blend " + a + " gagal: " + String(secondaryWidthPx.message).split('\x0a')[0]), secondaryCleanupFn = null;
        }
      }
      return this.ke.set(a, secondaryCleanupFn), secondaryCleanupFn;
    },
    ['mn'](a, b, c, d) {
      let primaryIndexMap = this.fn(b);
      if (!primaryIndexMap) return a;
      let secondaryNotifyFn = this.gl,
        f = this.F(c, d, "blend:");
      return secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, f.a.fbo), secondaryNotifyFn.viewport(0, 0, c, d), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND), secondaryNotifyFn.useProgram(primaryIndexMap.program), this.E(primaryIndexMap.attribs), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, a), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE1), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, this.sceneTarget.tex), primaryIndexMap.uniforms.u_image && secondaryNotifyFn.uniform1i(primaryIndexMap.uniforms.u_image, 0), primaryIndexMap.uniforms.u_comp && secondaryNotifyFn.uniform1i(primaryIndexMap.uniforms.u_comp, 1), secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), this.stats.passes++, secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), f.a.tex;
    },
    ['te'](a, b, c) {
      let secondaryNotifyFn = a.hn;
      if (!secondaryNotifyFn) {
        let primaryEntryList = makeTextState('');
        secondaryNotifyFn = a.hn = {
          el: primaryEntryList,
          loc: primaryEntryList.transform.location,
          scale: primaryEntryList.transform.scale,
          env: {
            time: 0,
            duration: 0,
            frame: 0,
            fps: 30,
            absTime: 0,
            inTime: 0,
            velocity: {
              x: 0,
              y: 0
            },
            scaleVelocity: 0,
            angularVelocity: 0
          },
          vel: {
            x: 0,
            y: 0,
            scale: 0,
            angle: 0
          },
          vec: [0, 0, 0, 0],
          size: [0, 0],
          pivot: {
            x: 0,
            y: 0
          },
          skew: {
            x: 0,
            y: 0
          }
        };
      }
      let secondaryCancelFn = secondaryNotifyFn.el,
        secondaryCharOffset = secondaryNotifyFn.vec;
      secondaryCancelFn.transform.location !== secondaryNotifyFn.loc && (secondaryCancelFn.transform.location = secondaryNotifyFn.loc), secondaryCancelFn.transform.scale !== secondaryNotifyFn.scale && (secondaryCancelFn.transform.scale = secondaryNotifyFn.scale), secondaryCancelFn.transform.pivot !== secondaryNotifyFn.pivot && (secondaryCancelFn.transform.pivot = secondaryNotifyFn.pivot), secondaryCancelFn.transform.skew !== secondaryNotifyFn.skew && (secondaryCancelFn.transform.skew = secondaryNotifyFn.skew), evaluateChannelInto(a.transform.location, b, secondaryCharOffset), secondaryNotifyFn.loc.x = secondaryCharOffset[0], secondaryNotifyFn.loc.y = secondaryCharOffset[1], secondaryNotifyFn.loc.z = secondaryCharOffset[2], evaluateChannelInto(a.transform.scale, b, secondaryCharOffset), secondaryNotifyFn.scale.x = secondaryCharOffset[0], secondaryNotifyFn.scale.y = secondaryCharOffset[1], a.transform.pivot ? (evaluateChannelInto(a.transform.pivot, b, secondaryCharOffset), secondaryNotifyFn.pivot.x = secondaryCharOffset[0], secondaryNotifyFn.pivot.y = secondaryCharOffset[1]) : (secondaryNotifyFn.pivot.x = 0, secondaryNotifyFn.pivot.y = 0), a.transform.skew ? (evaluateChannelInto(a.transform.skew, b, secondaryCharOffset), secondaryNotifyFn.skew.x = secondaryCharOffset[0], secondaryNotifyFn.skew.y = secondaryCharOffset[1]) : (secondaryNotifyFn.skew.x = 0, secondaryNotifyFn.skew.y = 0), secondaryCancelFn.alpha = evaluateScalarChannel(a.transform.opacity, b), secondaryCancelFn.transform.angle = evaluateScalarChannel(a.transform.rotation, b), a.size ? (evaluateChannelInto(a.size, b, secondaryNotifyFn.size), a.Fe = secondaryNotifyFn.size) : a.Fe = null, a.Ae = this.R, secondaryCancelFn.shaderGroups && (secondaryCancelFn.shaderGroups = null);
      for (let secondaryCleanupFn of a.effects) {
        let secondaryOffsetVec = this.programs.get(secondaryCleanupFn.id);
        if (!(!secondaryOffsetVec || !secondaryOffsetVec.animator) && !(this.u && !shouldRunEffectCategory(secondaryOffsetVec.definition, this.u))) try {
          let pn2 = this.pn(secondaryOffsetVec, secondaryCleanupFn, b, c),
            secondarySlotIndex = secondaryNotifyFn.env,
            secondaryDeltaMs = this.scene && this.scene.fps || 30;
          secondarySlotIndex.time = b, secondarySlotIndex.duration = (a.endTime - a.startTime) / 1000, secondarySlotIndex.frame = Math.round(c * secondaryDeltaMs), secondarySlotIndex.fps = secondaryDeltaMs, secondarySlotIndex.absTime = c, secondarySlotIndex.inTime = 0;
          let secondaryRateVal = this.scene && this.scene.width || 1,
            secondaryGainVal = this.scene && this.scene.height || 1;
          secondarySlotIndex.velocity.x = secondaryNotifyFn.vel.x / secondaryRateVal, secondarySlotIndex.velocity.y = secondaryNotifyFn.vel.y / secondaryGainVal, secondarySlotIndex.scaleVelocity = secondaryNotifyFn.vel.scale, secondarySlotIndex.angularVelocity = secondaryNotifyFn.vel.angle;
          let secondaryWidthPx = secondaryCancelFn.transform.angle;
          if (secondaryOffsetVec.animator.animate(secondarySlotIndex, secondaryCancelFn, pn2), secondaryCleanupFn.ot === void 0 && (secondaryCleanupFn.ot = secondaryCleanupFn.params.some(secondaryCanvasCtx => secondaryCanvasCtx.id === "rpm")), secondaryCleanupFn.ot && secondaryCancelFn.transform.angle !== secondaryWidthPx) {
            let gn2 = this.gn(secondaryOffsetVec, secondaryCleanupFn, "rpm", b);
            secondaryCancelFn.transform.angle = secondaryWidthPx + gn2 * c;
          }
          secondaryCleanupFn.be = Array.isArray(secondaryCancelFn.shaderGroups) ? secondaryCancelFn.shaderGroups.map(String) : null, secondaryCancelFn.shaderGroups = null;
        } catch (secondarySlotIndex) {
          a.bn || (a.bn = true, this.log("[SCENE] Script " + secondaryCleanupFn.id + " gagal: " + secondarySlotIndex.message));
        }
      }
      return this.yn(a, secondaryNotifyFn, secondaryCancelFn.transform.angle, c), secondaryCancelFn.xn = secondaryNotifyFn.vel, secondaryCancelFn;
    },
    ['yn'](a, b, c, d) {
      let secondaryNotifyFn = b.vel,
        secondaryCancelFn = a.vn || (a.vn = {
          t: NaN,
          x: 0,
          y: 0,
          sx: 0,
          a: 0
        }),
        secondaryCharOffset = a.startTime + d * 1000,
        secondaryCleanupFn = 1000 / (this.scene && this.scene.fps || 30),
        secondarySlotIndex = secondaryCharOffset - secondaryCancelFn.t;
      secondaryCancelFn.t === secondaryCancelFn.t && secondarySlotIndex >= secondaryCleanupFn * 0.25 && secondarySlotIndex <= secondaryCleanupFn * 4 ? (secondaryNotifyFn.x = b.loc.x - secondaryCancelFn.x, secondaryNotifyFn.y = b.loc.y - secondaryCancelFn.y, secondaryNotifyFn.scale = b.scale.x - secondaryCancelFn.sx, secondaryNotifyFn.angle = c - secondaryCancelFn.a) : (secondaryNotifyFn.x = 0, secondaryNotifyFn.y = 0, secondaryNotifyFn.scale = 0, secondaryNotifyFn.angle = 0), secondaryCancelFn.t = secondaryCharOffset, secondaryCancelFn.x = b.loc.x, secondaryCancelFn.y = b.loc.y, secondaryCancelFn.sx = b.scale.x, secondaryCancelFn.a = c;
    },
    ['gn'](a, b, c, d) {
      for (let secondaryNotifyFn of this.Le(b, a).items) if (!(secondaryNotifyFn.id !== c || secondaryNotifyFn.type === "texture")) return secondaryNotifyFn.channel ? evaluateChannelInto(secondaryNotifyFn.channel, d, this.ve)[0] || 0 : secondaryNotifyFn.fallback;
      return 0;
    },
    ['pn'](a, b, c, d) {
      let secondaryNotifyFn = this.Le(b, a).items,
        secondaryCancelFn = b.it || (b.it = {}),
        secondaryCharOffset = this.ve;
      if (a.st === void 0) {
        let secondarySlotIndex = a.definition && a.definition.script && a.definition.script.code || '';
        a.st = /env\s*\.\s*(time|absTime|duration)/.test(secondarySlotIndex);
      }
      let secondaryCleanupFn = !a.st;
      for (let secondarySlotIndex of secondaryNotifyFn) {
        let secondaryDeltaMs = secondarySlotIndex.type;
        if (secondaryDeltaMs === "texture" || secondaryDeltaMs === "tip") continue;
        let secondaryRateVal = secondarySlotIndex.channel ? evaluateChannelInto(secondarySlotIndex.channel, c, secondaryCharOffset) : secondarySlotIndex.fallback,
          secondaryGainVal = secondaryCancelFn[secondarySlotIndex.id];
        if (secondaryDeltaMs === "point") (!secondaryGainVal || typeof secondaryGainVal != "object") && (secondaryGainVal = secondaryCancelFn[secondarySlotIndex.id] = {
          x: 0,
          y: 0
        }), secondaryGainVal.x = secondaryRateVal[0], secondaryGainVal.y = secondaryRateVal[1];else {
          if (secondaryDeltaMs === "xyz") (!secondaryGainVal || typeof secondaryGainVal != "object" || secondaryGainVal.z === void 0) && (secondaryGainVal = secondaryCancelFn[secondarySlotIndex.id] = {
            x: 0,
            y: 0,
            z: 0
          }), secondaryGainVal.x = secondaryRateVal[0], secondaryGainVal.y = secondaryRateVal[1], secondaryGainVal.z = secondaryRateVal[2];else {
            if (secondaryDeltaMs === "color") (!secondaryGainVal || typeof secondaryGainVal != "object") && (secondaryGainVal = secondaryCancelFn[secondarySlotIndex.id] = {
              r: 0,
              g: 0,
              b: 0,
              a: 1
            }), secondaryGainVal.r = secondaryRateVal[0], secondaryGainVal.g = secondaryRateVal[1], secondaryGainVal.b = secondaryRateVal[2], secondaryGainVal.a = secondaryRateVal[3] === void 0 ? 1 : secondaryRateVal[3];else {
              if (secondaryDeltaMs === "switch") secondaryCancelFn[secondarySlotIndex.id] = !!secondaryRateVal[0];else {
                let secondaryWidthPx = Array.isArray(secondaryRateVal) ? secondaryRateVal[0] : secondaryRateVal;
                secondarySlotIndex.valueType === 'hz' && secondaryCleanupFn && typeof d == "number" && (secondaryWidthPx = secondaryWidthPx * d), secondaryCancelFn[secondarySlotIndex.id] = secondaryWidthPx;
              }
            }
          }
        }
      }
      return secondaryCancelFn;
    },
    ['kn'](a, b) {
      let primaryEndMs = [a],
        secondaryNotifyFn = a.parentLayer;
      if (!secondaryNotifyFn && a.parentId && this.scene) {
        if (!this.scene.layerById) indexSceneHierarchy(this.scene);
        secondaryNotifyFn = this.scene.layerById ? this.scene.layerById.get(a.parentId) : null;
        if (secondaryNotifyFn) a.parentLayer = secondaryNotifyFn;
      }
      let n = 0;
      for (; secondaryNotifyFn && n++ < 16;) {
        primaryEndMs.push(secondaryNotifyFn);
        let next = secondaryNotifyFn.parentLayer;
        if (!next && secondaryNotifyFn.parentId && this.scene && this.scene.layerById) {
          next = this.scene.layerById.get(secondaryNotifyFn.parentId);
          if (next) secondaryNotifyFn.parentLayer = next;
        }
        secondaryNotifyFn = next;
      }
      return primaryEndMs.reverse(), primaryEndMs.length === 1 ? null : primaryEndMs;
    },
    resolveEffectTime(a, b) {
      let secondaryNotifyFn = a.endTime - a.startTime;
      if (secondaryNotifyFn <= 0) return 0;
      let secondaryCancelFn = (b - a.startTime) / secondaryNotifyFn;
      secondaryCancelFn = secondaryCancelFn < 0 ? 0 : secondaryCancelFn > 1 ? 1 : secondaryCancelFn;
      if (a && a.freezeTime != null) return Math.max(0, Math.min(1, a.freezeTime));
      if (a && a.speedCurve && typeof a.speedCurve.evaluate === "function") {
        secondaryCancelFn = a.speedCurve.evaluate(secondaryCancelFn);
      }
      if (a && a.reversed) secondaryCancelFn = 1 - secondaryCancelFn;
      return secondaryCancelFn;
    },
    ['X'](a, b) {
      if (b < a.startTime || b > a.endTime) return null;
      let secondaryNotifyFn = a.endTime - a.startTime;
      let secondaryCancelFn = secondaryNotifyFn > 0 ? (b - a.startTime) / secondaryNotifyFn : 0;
      if (a && a.freezeTime != null) return Math.max(0, Math.min(1, a.freezeTime));
      if (a && a.speedCurve && typeof a.speedCurve.evaluate === "function") {
        secondaryCancelFn = a.speedCurve.evaluate(secondaryCancelFn);
      }
      if (a && a.reversed) secondaryCancelFn = 1 - secondaryCancelFn;
      return secondaryCancelFn;
    },
    ['tt'](a, b, c) {
      if (a.hidden || a.re) return;
      let secondaryNotifyFn = this.scene,
        te2 = this.te(a, b, c);
      if (Math.max(0, Math.min(1, te2.alpha)) <= 0.002) return;
      let formatFn = Math.max(0, Math.min(1, te2.alpha * this.We(a, c)));
      if (formatFn <= 0.002) return;
      let se2 = this.se(a, secondaryNotifyFn),
        secondaryCancelFn = this.workHeight / secondaryNotifyFn.height,
        secondaryCharOffset = this.rasterCtx;
      secondaryCharOffset.setTransform(1, 0, 0, 1, 0, 0);
      let secondaryCleanupFn = this.surfWidth,
        secondarySlotIndex = this.surfHeight;
      secondaryCharOffset.clearRect(0, 0, secondaryCleanupFn, secondarySlotIndex), secondaryCharOffset.globalCompositeOperation = "source-over", secondaryCharOffset.globalAlpha = 1, secondaryCharOffset.save(), (this.padX || this.padY) && secondaryCharOffset.translate(this.padX, this.padY);
      let en = this.En(this.ae);
      this.Ce(secondaryCharOffset, a, te2, secondaryCancelFn, c);
      if (this.G) {
        let layerMat = IDENTITY_AFFINE_2D;
        let lz = (te2.loc && te2.loc.z) || 0;
        if (this.activeCamera && this.activeCamera.cameraType !== "orthographic" && lz !== 0) {
          let camZ = this.camZ || 500;
          let dz = Math.max(1, camZ - lz);
          let sz = camZ / dz;
          let cx = this.camLoc ? this.camLoc[0] : (secondaryNotifyFn.width / 2);
          let cy = this.camLoc ? this.camLoc[1] : (secondaryNotifyFn.height / 2);
          layerMat = [
            IDENTITY_AFFINE_2D[0] * sz,
            IDENTITY_AFFINE_2D[1] * sz,
            IDENTITY_AFFINE_2D[2] * sz,
            IDENTITY_AFFINE_2D[3] * sz,
            cx + (IDENTITY_AFFINE_2D[4] - cx) * sz,
            cy + (IDENTITY_AFFINE_2D[5] - cy) * sz
          ];
        }
        multiplyAffine2D(en, this.k, layerMat);
      } else {
        for (let n = 0; n < 6; n++) en[n] = IDENTITY_AFFINE_2D[n];
      }
      a.N = secondaryNotifyFn, a.B = Math.max(0, c * 1000), a.he = a.endTime - a.startTime;
      let fe2 = this.fe(a, se2),
        secondaryDeltaMs = fe2[0],
        secondaryRateVal = fe2[1],
        secondaryGainVal = this.oe(a) > 0 ? {
          m: [en[0], en[1], en[2], en[3], en[4], en[5]],
          w: secondaryDeltaMs,
          h: secondaryRateVal
        } : null;
      if (computeTransformedBounds(en, secondaryDeltaMs, secondaryRateVal, this.workWidth, this.workHeight, this.oe(a), this.padX, this.padY).empty) {
        secondaryCharOffset.restore();
        return;
      }
      let fbApplied = false;
      if (this.G && this.activeCamera && this.activeCamera.focusBlur && this.activeCamera.focusBlur.enabled) {
        let fb = this.activeCamera.focusBlur;
        let lz = (te2.loc && te2.loc.z) || 0;
        let dist = Math.abs((this.camZ || 500) - lz);
        let fDist = fb.distance != null ? fb.distance : 500;
        let dof = fb.depthOfField != null ? fb.depthOfField : 100;
        let pendingButtonEl = fb.strength != null ? fb.strength : 0.5;
        let delta = Math.abs(dist - fDist) - (dof / 2);
        if (delta > 0) {
          let blurPx = Math.min(25, (delta / 100) * pendingButtonEl * 10);
          if (blurPx >= 0.5) {
            secondaryCharOffset.filter = "blur(" + blurPx.toFixed(1) + "px)";
            fbApplied = true;
          }
        }
      }
      let secondaryWidthPx = null;
      if (a.tag === "embedScene" && a.scene) {
        let round = Math.round(secondaryDeltaMs),
          round2 = Math.round(secondaryRateVal),
          lookupMap = Math.max(0, c * 1000),
          rn2 = this.renderEmbeddedScene(a, a.scene, round, round2, lookupMap);
        if (rn2) {
          let secondaryRetryCount = this.wn || (this.wn = [0, 0, 0, 0, 0, 0]);
          secondaryRetryCount[0] = en[0], secondaryRetryCount[1] = en[1], secondaryRetryCount[2] = en[2], secondaryRetryCount[3] = en[3], secondaryRetryCount[4] = en[4] + this.padX, secondaryRetryCount[5] = en[5] + this.padY, secondaryWidthPx = {
            at: rn2.tex,
            m: secondaryRetryCount,
            w: round,
            h: round2
          };
        } else this.Se(a, se2, secondaryCharOffset);
      } else {
        let secondaryRetryCount = this.i ? performance.now() : 0;
        secondaryWidthPx = this.Se(a, se2, secondaryCharOffset), this.i && (this.i.raster += performance.now() - secondaryRetryCount);
      }
      if (fbApplied) secondaryCharOffset.filter = "none";
      if (this.G && this.activeCamera && this.activeCamera.fog && this.activeCamera.fog.enabled) {
        let fg = this.activeCamera.fog;
        let lz = (te2.loc && te2.loc.z) || 0;
        let dist = Math.abs((this.camZ || 500) - lz);
        let nz = fg.nearZ != null ? fg.nearZ : 0;
        let fz = fg.farZ != null ? fg.farZ : 500;
        if (fz > nz && dist > nz) {
          let factor = Math.max(0, Math.min(1, (dist - nz) / (fz - nz)));
          if (factor > 0.01) {
            secondaryCharOffset.save();
            secondaryCharOffset.globalCompositeOperation = "source-atop";
            let fc = fg.color || [1, 1, 1, 1];
            secondaryCharOffset.fillStyle = "rgba(" + Math.round(fc[0] * 255) + "," + Math.round(fc[1] * 255) + "," + Math.round(fc[2] * 255) + "," + (factor * 0.85).toFixed(3) + ")";
            secondaryCharOffset.fillRect(-secondaryDeltaMs / 2, -secondaryRateVal / 2, secondaryDeltaMs, secondaryRateVal);
            secondaryCharOffset.restore();
          }
        }
      }
      computeLayerScreenSpace(this.o, en, secondaryDeltaMs, secondaryRateVal, this.workWidth, this.workHeight), secondaryCharOffset.restore();
      let secondaryHeightPx = this.i ? performance.now() : 0,
        un = this.un(a, b, c, secondaryCleanupFn, secondarySlotIndex, te2.xn, secondaryWidthPx, secondaryGainVal);
      this.i && (this.i.chain += performance.now() - secondaryHeightPx);
      let secondaryByteOffset = un.texture;
      un.expanded && un.domain && (secondaryByteOffset = this.ln(secondaryByteOffset, un.domain, secondaryCleanupFn, secondarySlotIndex));
      let primaryEntryList = normalizeBlendMode(a.blendMode),
        secondaryByteCount = GLSL_BLEND_MODES[primaryEntryList] ? primaryEntryList : null;
      secondaryByteCount && (secondaryByteOffset = this.mn(secondaryByteOffset, secondaryByteCount, secondaryCleanupFn, secondarySlotIndex));
      let secondaryFrameCount = this.gl;
      secondaryFrameCount.bindFramebuffer(secondaryFrameCount.FRAMEBUFFER, this.sceneTarget.fbo), secondaryFrameCount.viewport(0, 0, secondaryCleanupFn, secondarySlotIndex), secondaryFrameCount.enable(secondaryFrameCount.BLEND);
      let dn = this.dn(secondaryByteCount ? "normal" : a.blendMode);
      secondaryFrameCount.blendFunc(dn[0], dn[1]), secondaryFrameCount.useProgram(this.blitProgram), this.E(this.blitAttribs), secondaryFrameCount.activeTexture(secondaryFrameCount.TEXTURE0), secondaryFrameCount.bindTexture(secondaryFrameCount.TEXTURE_2D, secondaryByteOffset), this.blitUniforms.u_image && secondaryFrameCount.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && secondaryFrameCount.uniform1f(this.blitUniforms.u_alpha, formatFn), this.blitUniforms.u_transform && secondaryFrameCount.uniformMatrix3fv(this.blitUniforms.u_transform, false, IDENTITY_MAT3), secondaryFrameCount.drawArrays(secondaryFrameCount.TRIANGLES, 0, 6), secondaryFrameCount.disable(secondaryFrameCount.BLEND);
    },
    ['Ce'](a, b, c, d, primaryResolveFn) {
      let kn2 = this.kn(b);
      if (!kn2) return this.ct(a, c, d, IDENTITY_AFFINE_2D), IDENTITY_AFFINE_2D;
      IDENTITY_AFFINE_2D[0] = 1, IDENTITY_AFFINE_2D[1] = 0, IDENTITY_AFFINE_2D[2] = 0, IDENTITY_AFFINE_2D[3] = 1, IDENTITY_AFFINE_2D[4] = 0, IDENTITY_AFFINE_2D[5] = 0;
      let secondaryNotifyFn = b.startTime + primaryResolveFn * 1000;
      for (let secondaryCancelFn of kn2) {
        let secondaryCharOffset = secondaryCancelFn === b ? c : this.te(secondaryCancelFn, this.resolveEffectTime(secondaryCancelFn, secondaryNotifyFn), (secondaryNotifyFn - secondaryCancelFn.startTime) / 1000);
        this.ct(a, secondaryCharOffset, d, SCRATCH_AFFINE_A), multiplyAffine2D(IDENTITY_AFFINE_2D, IDENTITY_AFFINE_2D, SCRATCH_AFFINE_A);
      }
      return IDENTITY_AFFINE_2D;
    },
    ['ct'](a, b, c, d) {
      let secondaryNotifyFn = b.transform,
        secondaryCancelFn = secondaryNotifyFn.location.x * c,
        secondaryCharOffset = secondaryNotifyFn.location.y * c,
        secondaryCleanupFn = secondaryNotifyFn.scale.x || 0.0001,
        secondarySlotIndex = secondaryNotifyFn.scale.y || 0.0001,
        secondaryDeltaMs = secondaryNotifyFn.angle * Math.PI / 180,
        cos = Math.cos(secondaryDeltaMs),
        sin = Math.sin(secondaryDeltaMs),
        secondaryRateVal = secondaryNotifyFn.skew && secondaryNotifyFn.skew.x || 0,
        secondaryGainVal = secondaryNotifyFn.skew && secondaryNotifyFn.skew.y || 0,
        secondaryWidthPx = (secondaryNotifyFn.pivot && secondaryNotifyFn.pivot.x || 0) * c,
        secondaryHeightPx = (secondaryNotifyFn.pivot && secondaryNotifyFn.pivot.y || 0) * c;
      if (a.translate(secondaryCancelFn, secondaryCharOffset), secondaryNotifyFn.angle && a.rotate(secondaryDeltaMs), (secondaryRateVal || secondaryGainVal) && a.transform(1, secondaryGainVal, secondaryRateVal, 1, 0, 0), a.scale(secondaryCleanupFn, secondarySlotIndex), (secondaryWidthPx || secondaryHeightPx) && a.translate(-secondaryWidthPx, -secondaryHeightPx), d) {
        let secondaryByteOffset = -secondaryCleanupFn * secondaryWidthPx - secondaryRateVal * secondarySlotIndex * secondaryHeightPx,
          secondaryByteCount = -secondaryGainVal * secondaryCleanupFn * secondaryWidthPx - secondarySlotIndex * secondaryHeightPx;
        d[0] = cos * secondaryCleanupFn - sin * secondaryGainVal * secondaryCleanupFn, d[1] = sin * secondaryCleanupFn + cos * secondaryGainVal * secondaryCleanupFn, d[2] = cos * secondaryRateVal * secondarySlotIndex - sin * secondarySlotIndex, d[3] = sin * secondaryRateVal * secondarySlotIndex + cos * secondarySlotIndex, d[4] = secondaryCancelFn + cos * secondaryByteOffset - sin * secondaryByteCount, d[5] = secondaryCharOffset + sin * secondaryByteOffset + cos * secondaryByteCount;
      }
      return d;
    },
    ['We'](a, b) {
      let secondaryNotifyFn = a.parentLayer;
      if (!secondaryNotifyFn && a.parentId && this.scene) {
        if (!this.scene.layerById) indexSceneHierarchy(this.scene);
        secondaryNotifyFn = this.scene.layerById ? this.scene.layerById.get(a.parentId) : null;
        if (secondaryNotifyFn) a.parentLayer = secondaryNotifyFn;
      }
      let n = 1,
        primaryComputeFn = 0;
      for (; secondaryNotifyFn && primaryComputeFn++ < 16;) {
        let secondaryCancelFn = a.startTime + b * 1000,
          te2 = this.te(secondaryNotifyFn, this.resolveEffectTime(secondaryNotifyFn, secondaryCancelFn), (secondaryCancelFn - secondaryNotifyFn.startTime) / 1000);
        n *= te2.alpha;
        let next = secondaryNotifyFn.parentLayer;
        if (!next && secondaryNotifyFn.parentId && this.scene && this.scene.layerById) {
          next = this.scene.layerById.get(secondaryNotifyFn.parentId);
          if (next) secondaryNotifyFn.parentLayer = next;
        }
        secondaryNotifyFn = next;
      }
      return n;
    },
    ['En'](a) {
      let secondaryNotifyFn = this._e[a];
      return secondaryNotifyFn || (secondaryNotifyFn = this._e[a] = new Float32Array(6)), secondaryNotifyFn;
    },
    ['et'](a) {
      if (this.cameraViewEnabled === false) return this.G = false, this.activeCamera = null, false;
      let secondaryNotifyFn = this.scene,
        primaryEntryList = findActiveCamera(secondaryNotifyFn, a);
      if (!primaryEntryList) return this.G = false, this.activeCamera = null, false;
      let secondaryCancelFn = primaryEntryList.camera;
      if (secondaryCancelFn.hidden || (this.hiddenLayers && this.hiddenLayers.has(secondaryCancelFn.id))) {
        return this.G = false, this.activeCamera = null, false;
      }
      let secondaryCharOffset = secondaryCancelFn.endTime - secondaryCancelFn.startTime,
        secondaryCleanupFn = secondaryCharOffset > 0 ? (a - secondaryCancelFn.startTime) / secondaryCharOffset : 0;
      secondaryCleanupFn < 0 ? secondaryCleanupFn = 0 : secondaryCleanupFn > 1 && (secondaryCleanupFn = 1);
      let primaryColumnEl = evaluateChannelInto(secondaryCancelFn.transform.location, secondaryCleanupFn, this.ht),
        secondarySlotIndex = secondaryCancelFn.fov > 0 ? secondaryCancelFn.fov : 60,
        formatFn = Math.max(0.001, Math.abs(primaryColumnEl[2])),
        secondaryDeltaMs = secondaryCancelFn.cameraType === "orthographic"
          ? (secondaryCancelFn.cameraZoom > 0 ? (secondaryCancelFn.cameraZoom / 500) : 1)
          : (secondaryNotifyFn.height / 2 / Math.tan(secondarySlotIndex * Math.PI / 360) / formatFn),
        secondaryRateVal = this.workHeight / secondaryNotifyFn.height;
      let camScale = secondaryCancelFn.transform && secondaryCancelFn.transform.scale ? evaluateChannelInto(secondaryCancelFn.transform.scale, secondaryCleanupFn, this.ht) : [1, 1];
      secondaryDeltaMs *= (camScale[0] || 1);
      let camRot = (evaluateScalarChannel(secondaryCancelFn.transform.rotation, secondaryCleanupFn) || 0) * Math.PI / 180;
      let cCos = Math.cos(-camRot) * secondaryDeltaMs,
        cSin = Math.sin(-camRot) * secondaryDeltaMs;
      this.k[0] = cCos;
      this.k[1] = cSin;
      this.k[2] = -cSin;
      this.k[3] = cCos;
      let ox = secondaryNotifyFn.width / 2,
        oy = secondaryNotifyFn.height / 2,
        cx = primaryColumnEl[0],
        cy = primaryColumnEl[1];
      this.k[4] = (ox - (cx * cCos - cy * cSin)) * secondaryRateVal;
      this.k[5] = (oy - (cx * cSin + cy * cCos)) * secondaryRateVal;
      this.G = true;
      this.activeCamera = secondaryCancelFn;
      this.camZ = formatFn;
      this.camLoc = [cx, cy, formatFn];
      this.camFov = secondarySlotIndex;
      return true;
    },
    ["renderAt"](a) {
      if (!this.scene) return;
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = this.i ? performance.now() : 0;
      this.i && this.xt(), this.R++, this.workWidth = this.baseWidth, this.workHeight = this.baseHeight, this.Mt(), this.timeMs = a, this.stats = {
        layers: 0,
        passes: 0,
        videoUploads: 0,
        videoReuses: 0,
        videoPasses: 0,
        videoAudioOnly: 0
      }, this.sceneTarget = this.F(this.surfWidth, this.surfHeight, "scene:", true).a, secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, this.sceneTarget.fbo), secondaryNotifyFn.viewport(0, 0, this.surfWidth, this.surfHeight), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
      let secondaryCharOffset = this.scene.bgcolor;
      secondaryNotifyFn.clearColor(secondaryCharOffset[0], secondaryCharOffset[1], secondaryCharOffset[2], secondaryCharOffset[3]), secondaryNotifyFn.clear(secondaryNotifyFn.COLOR_BUFFER_BIT), this.et(a);
      for (let secondarySlotIndex of this.scene.layers) {
        if (this.hiddenLayers && this.hiddenLayers.has(secondarySlotIndex.id)) continue;
        let x = this.X(secondarySlotIndex, a);
        x !== null && (this.stats.layers++, this.tt(secondarySlotIndex, x, (a - secondarySlotIndex.startTime) / 1000));
      }
      this.$t(a), this.De(), secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, null), secondaryNotifyFn.viewport(0, 0, this.workWidth, this.workHeight), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND), secondaryNotifyFn.useProgram(this.blitProgram), this.E(this.blitAttribs), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, this.sceneTarget.tex), this.blitUniforms.u_image && secondaryNotifyFn.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && secondaryNotifyFn.uniform1f(this.blitUniforms.u_alpha, 1);
      let secondaryCleanupFn = this.pt;
      secondaryCleanupFn[0] = this.surfWidth / this.workWidth, secondaryCleanupFn[1] = 0, secondaryCleanupFn[2] = 0, secondaryCleanupFn[3] = 0, secondaryCleanupFn[4] = this.surfHeight / this.workHeight, secondaryCleanupFn[5] = 0, secondaryCleanupFn[6] = 0, secondaryCleanupFn[7] = 0, secondaryCleanupFn[8] = 1, this.blitUniforms.u_transform && secondaryNotifyFn.uniformMatrix3fv(this.blitUniforms.u_transform, false, secondaryCleanupFn), secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), this.i && (this.i.frame += performance.now() - secondaryCancelFn, this.i.frames++), this.debugMode && this.Tn(a);
    },
    ['Tn'](a) {
      if (!this.scene || !this.scene.layers) return;
      let secondaryNotifyFn = this.debugCanvas;
      if (!secondaryNotifyFn || !this.canvas.getBoundingClientRect) return;
      let getBoundingClientRect = (secondaryNotifyFn.parentElement || secondaryNotifyFn).getBoundingClientRect(),
        getBoundingClientRect2 = this.canvas.getBoundingClientRect();
      if (!getBoundingClientRect.width || !getBoundingClientRect2.width || !this.scene.height) return;
      let formatFn = Math.max(1, Math.min(3, typeof window !== 'undefined' && window.devicePixelRatio || 1)),
        round = Math.round(getBoundingClientRect.width * formatFn),
        round2 = Math.round(getBoundingClientRect.height * formatFn);
      (secondaryNotifyFn.width !== round || secondaryNotifyFn.height !== round2) && (secondaryNotifyFn.width = round, secondaryNotifyFn.height = round2);
      let ctx = secondaryNotifyFn.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.clearRect(0, 0, secondaryNotifyFn.width, secondaryNotifyFn.height), ctx.save(), ctx.scale(formatFn, formatFn);
      let secondaryCancelFn = getBoundingClientRect2.height / this.scene.height;
      ctx.translate(getBoundingClientRect2.left - getBoundingClientRect.left, getBoundingClientRect2.top - getBoundingClientRect.top), ctx.save(), ctx.strokeStyle = "rgba(255,255,255,0.55)", ctx.lineWidth = 1, ctx.setLineDash([6, 4]), ctx.strokeRect(0, 0, getBoundingClientRect2.width, getBoundingClientRect2.height), ctx.restore();
      let primaryIndexMap = secondaryCanvasCtx => secondaryCanvasCtx,
        primaryStateMap = (secondaryCanvasCtx, b) => {
          if (!(!secondaryCanvasCtx || !secondaryCanvasCtx.layers)) for (let secondaryCharOffset of secondaryCanvasCtx.layers) {
            if (secondaryCharOffset.hidden || secondaryCharOffset.re || this.hiddenLayers && this.hiddenLayers.has(secondaryCharOffset.id)) continue;
            let secondaryCleanupFn = a - b,
              x = this.X(secondaryCharOffset, secondaryCleanupFn);
            if (x === null) continue;
            if (secondaryCharOffset.tag === "embedScene" && secondaryCharOffset.scene) {
              primaryStateMap(secondaryCharOffset.scene, b + (secondaryCharOffset.startTime || 0));
              continue;
            }
            let secondarySlotIndex = (secondaryCleanupFn - secondaryCharOffset.startTime) / 1000,
              te2 = this.te(secondaryCharOffset, x, secondarySlotIndex);
            if (Math.max(0, Math.min(1, te2.alpha)) <= 0.002) continue;
            ctx.save(), this.Ce(ctx, secondaryCharOffset, te2, secondaryCancelFn, secondarySlotIndex);
            let se2 = this.se(secondaryCharOffset, secondaryCanvasCtx),
              secondaryDeltaMs = se2[0] * secondaryCancelFn,
              secondaryRateVal = se2[1] * secondaryCancelFn,
              secondaryGainVal = this.debugSelectedLayerId != null && (secondaryCharOffset.id === this.debugSelectedLayerId || String(secondaryCharOffset.id) === String(this.debugSelectedLayerId));
            ctx.strokeStyle = secondaryGainVal ? "#ff3333" : "#00ff44", ctx.lineWidth = primaryIndexMap(secondaryGainVal ? 2.5 : 1.2), ctx.beginPath(), ctx.rect(-secondaryDeltaMs / 2, -secondaryRateVal / 2, secondaryDeltaMs, secondaryRateVal), ctx.stroke(), ctx.restore();
          }
        };
      primaryStateMap(this.scene, 0), ctx.restore();
    }
  });
}
