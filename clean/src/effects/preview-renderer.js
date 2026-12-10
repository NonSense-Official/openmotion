import {
  buildParamNameMap,
  buildFragmentShaderSource,
  buildVertexShaderSource,
  buildTransformVertexSource,
  buildBlitFragmentSource
} from './shader-compiler.js';
import {
  compileScriptEffect,
  makeTextState,
  makeTimeEnv,
  buildParamValueMap
} from './script-runner.js';

const QUAD_POSITIONS = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];
const QUAD_TEX_COORDS = [0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1];
const IDENTITY_MATRIX = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const INPUT_TEXTURE_SIZE = 512;

function describeError(error) {
  return error.name + ': ' + error.message;
}

export class EffectPreviewRenderer {
  constructor(canvas, log = console.log) {
    this.canvas = canvas;
    this.gl2 = canvas.getContext('webgl2') || null;
    this.gl = this.gl2 ||
      canvas.getContext('webgl', { preserveDrawingBuffer: true }) ||
      canvas.getContext('experimental-webgl');
    if (!this.gl) throw new Error('WebGL not supported');

    this.webglVersion = this.gl2 ? 2 : 1;
    this.log = log;
    this.log('[WEBGL] Backend: WebGL' + this.webglVersion +
      ' (GLSL ES ' + (this.webglVersion >= 2 ? '3.00' : '1.00') + ')');
    if (this.webglVersion < 2) {
      this.log('[WEBGL] WebGL2 tidak tersedia; sebagian efek (loop dinamis / min-max integer) bisa gagal dikompilasi.');
    }

    this.currentEffect = null;
    this.program = null;
    this.uniformLocations = {};
    this.attribLocations = {};
    this.paramValues = {};
    this.inputTexture = null;
    this.inputImageSize = [INPUT_TEXTURE_SIZE, INPUT_TEXTURE_SIZE];
    this.animationFrameId = null;
    this.startTime = performance.now();
    this.initGL();
  }

  makeVertexBuffer(values) {
    const gl = this.gl;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
    return buffer;
  }

  initGL() {
    const gl = this.gl;
    this.positionBuffer = this.makeVertexBuffer(QUAD_POSITIONS);
    this.texCoordBuffer = this.makeVertexBuffer(QUAD_TEX_COORDS);

    this.placeholderTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.placeholderTexture);
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0,
      gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])
    );
    this.inputTexture = this.placeholderTexture;
  }

  prepareShaderEffect(effect) {
    const options = { webglVersion: this.webglVersion };
    this.compileProgram(
      buildVertexShaderSource(effect, this.log, options),
      buildFragmentShaderSource(effect, this.log, options)
    );
    this.mode = 'shader';
    return null;
  }

  prepareScriptEffect(effect) {
    const animator = compileScriptEffect(effect, this.log);
    this.compileProgram(
      buildTransformVertexSource(this.webglVersion),
      buildBlitFragmentSource(this.webglVersion)
    );
    this.mode = 'script';
    this.lastScriptText = null;
    this.scriptSampleText = /el\.text/.test(effect.script.code) ? 'Sample 1234.5' : '';
    this.log('[SCRIPT] Efek animator properti: alpha/posisi/scale/rotasi diterapkan ke gambar.');
    if (this.scriptSampleText) {
      this.log('[SCRIPT] Efek ini mengubah teks layer; contoh teks yang dipakai: ' +
        JSON.stringify(this.scriptSampleText));
    }
    return animator;
  }

  loadEffect(effect) {
    this.log('[XML] Loading effect: ' + (effect.name || effect.id));

    let scriptAnimator = null;
    if (effect.shader) {
      scriptAnimator = this.prepareShaderEffect(effect);
    } else if (effect.script && effect.script.code) {
      scriptAnimator = this.prepareScriptEffect(effect);
    } else if (effect.script && effect.script.external) {
      throw new Error('Efek ' + effect.id + ' memakai script bawaan MotionCraft (' +
        effect.script.external + ') yang jalan native di aplikasi, jadi belum bisa dipreview di web.');
    } else {
      throw new Error('Efek ' + effect.id +
        ' diimplementasikan native di MotionCraft (bukan shader/script), jadi belum bisa dipreview di web.');
    }

    const paramValues = {};
    for (const param of effect.params) {
      paramValues[param.id] = structuredClone(param.defaultValue);
      this.log('[PARAM] Initialized ' + param.id + ' = ' + JSON.stringify(paramValues[param.id]));
    }
    this.currentEffect = effect;
    this.paramValues = paramValues;
    this.scriptAnimator = scriptAnimator;
    this.uniformNames = buildParamNameMap(effect);
    this.log('[SHADER] Successfully loaded effect ' + effect.id);
  }

  compileProgram(vertexSource, fragmentSource) {
    const gl = this.gl;
    this.log('[SHADER] Compiling vertex and fragment shaders...');

    const program = gl.createProgram();
    gl.attachShader(program, this.createShader(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, this.createShader(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const infoLog = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error('Shader Link Error:\n' + infoLog +
        '\n\nFragment Shader Code:\n' + fragmentSource);
    }

    this.attribLocations = {
      a_position: gl.getAttribLocation(program, 'a_position'),
      a_texCoord: gl.getAttribLocation(program, 'a_texCoord')
    };
    this.uniformLocations = {};
    const activeUniforms = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < activeUniforms; i++) {
      const uniformInfo = gl.getActiveUniform(program, i);
      if (uniformInfo) {
        this.uniformLocations[uniformInfo.name] =
          gl.getUniformLocation(program, uniformInfo.name);
      }
    }

    const previousProgram = this.program;
    this.program = program;
    if (previousProgram) gl.deleteProgram(previousProgram);
    this.log('[SHADER] Shader compiled & linked successfully.');
    return program;
  }

  createShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const infoLog = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('Shader Compile Error (' +
        (type === gl.VERTEX_SHADER ? 'Vertex' : 'Fragment') + '):\n' +
        infoLog + '\n\nSource:\n' + source);
    }
    return shader;
  }

  setInputImage(image) {
    const gl = this.gl;
    const staging = document.createElement('canvas');
    staging.width = INPUT_TEXTURE_SIZE;
    staging.height = INPUT_TEXTURE_SIZE;
    staging.getContext('2d').drawImage(
      image, 0, 0, INPUT_TEXTURE_SIZE, INPUT_TEXTURE_SIZE
    );

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    for (const [parameter, value] of [
      [gl.TEXTURE_WRAP_S, gl.REPEAT],
      [gl.TEXTURE_WRAP_T, gl.REPEAT],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR]
    ]) {
      gl.texParameteri(gl.TEXTURE_2D, parameter, value);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, staging);

    this.inputTexture = texture;
    this.inputImageSize = [INPUT_TEXTURE_SIZE, INPUT_TEXTURE_SIZE];
    this.log('[WEBGL] Updated input texture size to POT canvas: 512x512');
  }

  setParamValue(paramId, value) {
    this.paramValues[paramId] = value;
    this.log('[PARAM] ' + paramId + ' = ' + JSON.stringify(value));
  }

  startRenderLoop() {
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);

    const tick = (timestamp) => {
      try {
        this.renderFrame(timestamp);
        this.lastRenderError = null;
      } catch (error) {
        const message = describeError(error);
        if (this.lastRenderError !== message) {
          this.lastRenderError = message;
          this.log('[ERROR] Render failed: ' + message);
        }
      }
      this.animationFrameId = requestAnimationFrame(tick);
    };
    this.animationFrameId = requestAnimationFrame(tick);
    this.log('[WEBGL] Started animation render loop.');
  }

  stopRenderLoop() {
    if (!this.animationFrameId) return;
    cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = null;
  }

  beginFrame() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    this.bindQuadAttributes();
  }

  uploadFrameUniforms(elapsedSeconds) {
    const { width, height } = this.canvas;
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
    for (const [name, x, y] of vec2Uniforms) this.setUniform2f(name, x, y);

    this.setUniform1i('mcPassIndex', 0);
    this.setUniform1f('mcTimeSec', elapsedSeconds);
    this.setUniform1f('mcAngularVel', 0);
    this.setUniform1i('mcGuidesVisible', 0);
    for (const name of ['mcLayerToScreenMat', 'mcScreenToLayerMat']) {
      this.setUniformMatrix4fv(name, IDENTITY_MATRIX);
    }
  }

  uploadEffectParams() {
    const gl = this.gl;
    const uniformNames = this.uniformNames || new Map();
    let textureUnit = 0;

    for (const param of this.currentEffect.params) {
      const value = this.paramValues[param.id];
      const uniformName = uniformNames.get(param.id) || param.id;

      switch (param.type) {
        case 'texture': {
          gl.activeTexture(gl.TEXTURE0 + textureUnit);
          gl.bindTexture(gl.TEXTURE_2D, this.inputTexture);
          const samplerLocation = this.uniformLocations['u_' + param.id + '_texture'];
          if (samplerLocation) gl.uniform1i(samplerLocation, textureUnit);
          const sizeLocation = this.uniformLocations['u_' + param.id + '_size'];
          if (sizeLocation) {
            gl.uniform2f(sizeLocation, this.inputImageSize[0], this.inputImageSize[1]);
          }
          textureUnit++;
          break;
        }
        case 'spinner':
        case 'slider':
        case 'float':
          this.setUniform1f(uniformName, parseFloat(value));
          break;
        case 'switch':
          this.setUniform1i(uniformName, value ? 1 : 0);
          break;
        case 'selector':
          this.setUniform1i(uniformName, parseInt(value, 10) || 0);
          break;
        case 'point':
          if (Array.isArray(value)) this.setUniform2f(uniformName, value[0], value[1]);
          break;
        case 'xyz':
        case 'hue-disc':
          if (Array.isArray(value)) {
            this.setUniform3f(uniformName, value[0], value[1], value[2]);
          }
          break;
        case 'color':
          if (Array.isArray(value)) {
            this.setUniform4f(uniformName, value[0], value[1], value[2], value[3]);
          }
          break;
        case 'orient':
          if (Array.isArray(value) && value.length === 16) {
            this.setUniformMatrix4fv(uniformName, value);
          }
          break;
      }
    }
  }

  renderFrame(timestamp) {
    if (!this.program || !this.currentEffect) return;
    if (this.mode === 'script') {
      this.renderScriptFrame(timestamp);
      return;
    }
    this.beginFrame();
    this.uploadFrameUniforms((timestamp - this.startTime) / 1000);
    this.uploadEffectParams();
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
  }

  bindQuadAttributes() {
    const gl = this.gl;
    const attributes = [
      [this.attribLocations.a_position, this.positionBuffer],
      [this.attribLocations.a_texCoord, this.texCoordBuffer]
    ];
    for (const [location, buffer] of attributes) {
      if (location < 0) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
    }
  }

  computeScriptTransform(elementState) {
    const { angle, location, scale } = elementState.transform;
    const radians = (angle || 0) * Math.PI / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const translateX = (location.x || 0) * (2 / this.canvas.width);
    const translateY = -(location.y || 0) * (2 / this.canvas.height);
    return new Float32Array([
      cos * scale.x, sin * scale.x, 0,
      -sin * scale.y, cos * scale.y, 0,
      translateX, translateY, 1
    ]);
  }

  renderScriptFrame(timestamp) {
    const gl = this.gl;
    const elapsedSeconds = (timestamp - this.startTime) / 1000;

    let elementState;
    try {
      elementState = makeTextState(this.scriptSampleText || '');
      this.scriptAnimator.animate(
        makeTimeEnv(elapsedSeconds),
        elementState,
        buildParamValueMap(this.currentEffect, this.paramValues)
      );
      this.lastScriptError = null;
    } catch (error) {
      const message = describeError(error);
      if (this.lastScriptError !== message) {
        this.lastScriptError = message;
        this.log('[ERROR] Script gagal: ' + message);
      }
      return;
    }

    if (typeof elementState.text == 'string' && elementState.text &&
        elementState.text !== this.lastScriptText) {
      this.lastScriptText = elementState.text;
      this.log('[SCRIPT] el.text = ' + JSON.stringify(elementState.text));
    }

    this.beginFrame();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.inputTexture);
    this.setUniform1i('u_image', 0);
    this.setUniform1f('u_alpha', Math.max(0, Math.min(1, elementState.alpha)));
    this.setUniformMatrix3fv('u_transform', this.computeScriptTransform(elementState));
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  uploadUniform(name, method, values) {
    const location = this.uniformLocations[name];
    if (location) this.gl[method](location, ...values);
  }

  setUniform1f(name, value) {
    this.uploadUniform(name, 'uniform1f', [value]);
  }

  setUniform1i(name, value) {
    this.uploadUniform(name, 'uniform1i', [value]);
  }

  setUniform2f(name, x, y) {
    this.uploadUniform(name, 'uniform2f', [x, y]);
  }

  setUniform3f(name, x, y, z) {
    this.uploadUniform(name, 'uniform3f', [x, y, z]);
  }

  setUniform4f(name, x, y, z, w) {
    this.uploadUniform(name, 'uniform4f', [x, y, z, w]);
  }

  setUniformMatrix3fv(name, value) {
    this.uploadUniform(name, 'uniformMatrix3fv', [false, new Float32Array(value)]);
  }

  setUniformMatrix4fv(name, value) {
    this.uploadUniform(name, 'uniformMatrix4fv', [false, new Float32Array(value)]);
  }
}
