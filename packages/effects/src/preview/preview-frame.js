import { beginPreviewFrame } from './preview-gl.js';
import {
  describePreviewError,
  renderPreviewScriptFrame
} from './preview-script-frame.js';

const IDENTITY_MATRIX = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

export function startPreviewRenderLoop(renderer) {
  if (renderer.animationFrameId) cancelAnimationFrame(renderer.animationFrameId);
  const tick = (timestamp) => {
    try {
      renderPreviewFrame(renderer, timestamp);
      renderer.lastRenderError = null;
    } catch (error) {
      const message = describePreviewError(error);
      if (renderer.lastRenderError !== message) {
        renderer.lastRenderError = message;
        renderer.log('[ERROR] Render failed: ' + message);
      }
    }
    renderer.animationFrameId = requestAnimationFrame(tick);
  };
  renderer.animationFrameId = requestAnimationFrame(tick);
  renderer.log('[WEBGL] Started animation render loop.');
}

export function stopPreviewRenderLoop(renderer) {
  if (!renderer.animationFrameId) return;
  cancelAnimationFrame(renderer.animationFrameId);
  renderer.animationFrameId = null;
}

function uploadFrameUniforms(renderer, elapsedSeconds) {
  const { width, height } = renderer.canvas;
  const vec2Uniforms = [
    ['mcLayerUv', 1, 1],
    ['mcLayerPx', width, height],
    ['mcScreenUv', 1, 1],
    ['mcScreenPx', width, height],
    ['mcLayerCenterPx', width * 0.5, height * 0.5],
    ['mcLayerCenterUv', 0.5, 0.5],
    ['mcLayerSizeUv', 1, 1],
    ['mcLayerPivotUv', 0, 0],
    ['mcPreviewPx', width, height],
    ['mcProjectPx', width, height]
  ];
  for (const [name, x, y] of vec2Uniforms) renderer.setUniform2f(name, x, y);
  renderer.setUniform1i('mcPassIndex', 0);
  renderer.setUniform1f('mcTimeSec', elapsedSeconds);
  renderer.setUniform1f('mcAngularVel', 0);
  renderer.setUniform1i('mcGuidesVisible', 0);
  for (const name of ['mcLayerToScreenMat', 'mcScreenToLayerMat']) {
    renderer.setUniformMatrix4fv(name, IDENTITY_MATRIX);
  }
}

function uploadEffectParams(renderer) {
  const gl = renderer.gl;
  const uniformNames = renderer.uniformNames || new Map();
  let textureUnit = 0;
  for (const param of renderer.currentEffect.params) {
    const value = renderer.paramValues[param.id];
    const uniformName = uniformNames.get(param.id) || param.id;
    switch (param.type) {
      case 'texture': {
        gl.activeTexture(gl.TEXTURE0 + textureUnit);
        gl.bindTexture(gl.TEXTURE_2D, renderer.inputTexture);
        const samplerLocation = renderer.uniformLocations['u_' + param.id + '_texture'];
        if (samplerLocation) gl.uniform1i(samplerLocation, textureUnit);
        const sizeLocation = renderer.uniformLocations['u_' + param.id + '_size'];
        if (sizeLocation) {
          gl.uniform2f(sizeLocation, renderer.inputImageSize[0], renderer.inputImageSize[1]);
        }
        textureUnit++;
        break;
      }
      case 'spinner':
      case 'slider':
      case 'float':
        renderer.setUniform1f(uniformName, parseFloat(value));
        break;
      case 'switch':
        renderer.setUniform1i(uniformName, value ? 1 : 0);
        break;
      case 'selector':
        renderer.setUniform1i(uniformName, parseInt(value, 10) || 0);
        break;
      case 'point':
        if (Array.isArray(value)) renderer.setUniform2f(uniformName, value[0], value[1]);
        break;
      case 'xyz':
      case 'hue-disc':
        if (Array.isArray(value)) {
          renderer.setUniform3f(uniformName, value[0], value[1], value[2]);
        }
        break;
      case 'color':
        if (Array.isArray(value)) {
          renderer.setUniform4f(uniformName, value[0], value[1], value[2], value[3]);
        }
        break;
      case 'orient':
        if (Array.isArray(value) && value.length === 16) {
          renderer.setUniformMatrix4fv(uniformName, value);
        }
        break;
    }
  }
}

export function renderPreviewFrame(renderer, timestamp) {
  if (!renderer.program || !renderer.currentEffect) return;
  if (renderer.mode === 'script') {
    renderPreviewScriptFrame(renderer, timestamp);
    return;
  }
  beginPreviewFrame(renderer);
  uploadFrameUniforms(renderer, (timestamp - renderer.startTime) / 1000);
  uploadEffectParams(renderer);
  renderer.gl.drawArrays(renderer.gl.TRIANGLES, 0, 6);
}
