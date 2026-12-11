import {
  GLSL_BLEND_MODES,
  normalizeBlendMode,
  WEBGL_BLEND_FACTORS,
} from '../../../core/geometry/geometry.js';

export const blendingMethods = {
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
        ? '#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 fragmentColorOutput;\n'
        : 'precision highp float;\nvarying vec2 v_texCoord;\n';
      const outputName = isWebGL2 ? 'fragmentColorOutput' : 'gl_FragColor';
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
          '[SCENE] Blend ' + mode + ' failed: '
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
