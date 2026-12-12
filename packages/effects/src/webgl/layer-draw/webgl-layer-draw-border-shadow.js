import { parseHexColor } from '../../../core/easing/easing.js';
import { evaluateChannelInto } from '../../../core/geometry/geometry.js';
import { sharedRuntimeState } from '../../../core/state/runtime-shared.js';
import {
  errorHeadline,
  shadowSettings,
  strokeSettings,
} from './webgl-layer-draw-shared.js';
import {
  layerLocalSeconds,
  strokeColourOverride,
} from '../passes/webgl-passes-utility-effects.js';

export const borderShadowPassMethods = {
  getBorderShadowProgram() {
    if (this.borderShadowProgram !== undefined) return this.borderShadowProgram;
    const isWebGL2 = this.webglVersion >= 2;
    const header = isWebGL2
      ? '#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 fragmentColorOutput;\n'
      : 'precision highp float;\nvarying vec2 v_texCoord;\n';
    const outputName = isWebGL2 ? 'fragmentColorOutput' : 'gl_FragColor';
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
      this.log('[SCENE] Program border/shadow failed: ' + errorHeadline(error));
    }
    this.borderShadowProgram = compiled;
    return compiled;
  },

  applyBorderShadowPass(layer, placed, pair, surfaceWidth, surfaceHeight) {
    const playheadSec = this.playheadTimeMsOverride !== undefined
      ? this.playheadTimeMsOverride / 1000
      : sharedRuntimeState.playheadTimeMs / 1000;
    // Keyframe time is layer-relative seconds; the renderer stamps the
    // raw local time on the layer, which also covers embedded scenes.
    const channelTimeSec = layer.localTimeMs !== undefined
      ? layerLocalSeconds(layer)
      : Math.max(0, playheadSec - (layer.startTime || 0) / 1000);
    const stroke = strokeSettings(layer);
    let strokeSize = stroke.width;
    if (layer.strokeKeyable && layer.strokeKeyable.kfs && layer.strokeKeyable.kfs.length) {
      strokeSize = evaluateChannelInto(layer.strokeKeyable, channelTimeSec)[0] || 0;
    }
    const colourOverride = strokeColourOverride(layer);
    const strokeColor = colourOverride || (layer.strokeColor
      ? (typeof layer.strokeColor === 'string'
        ? parseHexColor(layer.strokeColor)
        : layer.strokeColor)
      : (layer.border && layer.border.color ? layer.border.color : [1, 1, 1, 1]));

    const shadow = shadowSettings(layer);
    let shadowSize = shadow.radius;
    if (layer.shadowKeyable && layer.shadowKeyable.kfs && layer.shadowKeyable.kfs.length) {
      shadowSize = evaluateChannelInto(layer.shadowKeyable, channelTimeSec)[0] || 0;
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
