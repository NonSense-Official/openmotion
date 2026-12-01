import { buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource, buildTransformVertexSource, buildBlitFragmentSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState, makeTimeEnv, buildParamValueMap } from './script-runner.js';

class EffectPreviewRenderer {
  constructor(canvas, log = console.log) {
    this.canvas = canvas;
    this.gl2 = canvas.getContext("webgl2") || null;
    this.gl = this.gl2 || canvas.getContext("webgl", {
      preserveDrawingBuffer: true
    }) || canvas.getContext("experimental-webgl");
    if (!this.gl) throw new Error("WebGL not supported");
    this.webglVersion = this.gl2 ? 2 : 1;
    this.log = log;
    this.log("[WEBGL] Backend: WebGL" + this.webglVersion + " (GLSL ES " + (this.webglVersion >= 2 ? "3.00" : "1.00") + ")");
    if (this.webglVersion < 2) {
      this.log("[WEBGL] WebGL2 tidak tersedia; sebagian efek (loop dinamis / min-max integer) bisa gagal dikompilasi.");
    }
    this.currentEffect = null;
    this.program = null;
    this.uniformLocations = {};
    this.attribLocations = {};
    this.paramValues = {};
    this.inputTexture = null;
    this.inputImageSize = [512, 512];
    this.animationFrameId = null;
    this.startTime = performance.now();
    this.initGL();
  }

  initGL() {
    const gl = this.gl;
    this.positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    const positions = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    this.texCoordBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    const texCoords = new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, texCoords, gl.STATIC_DRAW);

    this.placeholderTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.placeholderTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    this.inputTexture = this.placeholderTexture;
  }

  loadEffect(effect) {
    this.log("[XML] Loading effect: " + (effect.name || effect.id));
    let scriptAnimator = null;
    if (effect.shader) {
      const options = {
        webglVersion: this.webglVersion
      };
      const fragmentSource = buildFragmentShaderSource(effect, this.log, options);
      const vertexSource = buildVertexShaderSource(effect, this.log, options);
      this.compileProgram(vertexSource, fragmentSource);
      this.mode = "shader";
    } else if (effect.script && effect.script.code) {
      scriptAnimator = compileScriptEffect(effect, this.log);
      this.compileProgram(buildTransformVertexSource(this.webglVersion), buildBlitFragmentSource(this.webglVersion));
      this.mode = "script";
      this.lastScriptText = null;
      this.scriptSampleText = /el\.text/.test(effect.script.code) ? "Sample 1234.5" : "";
      this.log("[SCRIPT] Efek animator properti: alpha/posisi/scale/rotasi diterapkan ke gambar.");
      if (this.scriptSampleText) {
        this.log("[SCRIPT] Efek ini mengubah teks layer; contoh teks yang dipakai: " + JSON.stringify(this.scriptSampleText));
      }
    } else if (effect.script && effect.script.external) {
      throw new Error("Efek " + effect.id + " memakai script bawaan Alight Motion (" + effect.script.external + ") yang jalan native di aplikasi, jadi belum bisa dipreview di web.");
    } else {
      throw new Error("Efek " + effect.id + " diimplementasikan native di Alight Motion (bukan shader/script), jadi belum bisa dipreview di web.");
    }

    const paramValues = {};
    for (const param of effect.params) {
      paramValues[param.id] = structuredClone(param.defaultValue);
      this.log("[PARAM] Initialized " + param.id + " = " + JSON.stringify(paramValues[param.id]));
    }
    this.currentEffect = effect;
    this.paramValues = paramValues;
    this.scriptAnimator = scriptAnimator;
    this.uniformNames = buildParamNameMap(effect);
    this.log("[SHADER] Successfully loaded effect " + effect.id);
  }

  compileProgram(vertexSource, fragmentSource) {
    const gl = this.gl;
    this.log("[SHADER] Compiling vertex and fragment shaders...");
    const vertexShader = this.createShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = this.createShader(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const infoLog = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error("Shader Link Error:\n" + infoLog + "\n\nFragment Shader Code:\n" + fragmentSource);
    }

    this.attribLocations = {
      a_position: gl.getAttribLocation(program, "a_position"),
      a_texCoord: gl.getAttribLocation(program, "a_texCoord")
    };
    this.uniformLocations = {};
    const activeUniforms = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < activeUniforms; i++) {
      const uniformInfo = gl.getActiveUniform(program, i);
      if (uniformInfo) {
        this.uniformLocations[uniformInfo.name] = gl.getUniformLocation(program, uniformInfo.name);
      }
    }

    const previousProgram = this.program;
    this.program = program;
    if (previousProgram) {
      gl.deleteProgram(previousProgram);
    }
    this.log("[SHADER] Shader compiled & linked successfully.");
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
      throw new Error("Shader Compile Error (" + (type === gl.VERTEX_SHADER ? "Vertex" : "Fragment") + "):\n" + infoLog + "\n\nSource:\n" + source);
    }
    return shader;
  }

  setInputImage(image) {
    const gl = this.gl;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    canvas.getContext("2d").drawImage(image, 0, 0, 512, 512);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    this.inputTexture = texture;
    this.inputImageSize = [512, 512];
    this.log("[WEBGL] Updated input texture size to POT canvas: 512x512");
  }

  setParamValue(paramId, value) {
    this.paramValues[paramId] = value;
    this.log("[PARAM] " + paramId + " = " + JSON.stringify(value));
  }

  startRenderLoop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    const tick = timestamp => {
      try {
        this.renderFrame(timestamp);
        this.lastRenderError = null;
      } catch (err) {
        const errorMessage = err.name + ": " + err.message;
        if (this.lastRenderError !== errorMessage) {
          this.lastRenderError = errorMessage;
          this.log("[ERROR] Render failed: " + errorMessage);
        }
      }
      this.animationFrameId = requestAnimationFrame(tick);
    };
    this.animationFrameId = requestAnimationFrame(tick);
    this.log("[WEBGL] Started animation render loop.");
  }

  stopRenderLoop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  renderFrame(timestamp) {
    if (!this.program || !this.currentEffect) return;
    if (this.mode === "script") {
      this.renderScriptFrame(timestamp);
      return;
    }

    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    this.bindQuadAttributes();

    const width = this.canvas.width;
    const height = this.canvas.height;
    const elapsedSeconds = (timestamp - this.startTime) / 1000;

    this.setUniform2f("acLayerNorm", 1, 1);
    this.setUniform2f("acLayerSize", width, height);
    this.setUniform2f("acScreenNorm", 1, 1);
    this.setUniform2f("acScreenSize", width, height);
    this.setUniform2f("acLayerCenter", width * 0.5, height * 0.5);
    this.setUniform2f("acLayerCenterNorm", 0.5, 0.5);
    this.setUniform2f("acLayerSizeNorm", 1, 1);
    this.setUniform2f("acLayerPivot", 0, 0);
    this.setUniform2f("acPreviewSize", width, height);
    this.setUniform2f("acProjectSize", width, height);
    this.setUniform1i("acPass", 0);
    this.setUniform1f("acTime", elapsedSeconds);
    this.setUniform1f("acAngularVelocity", 0);
    this.setUniform1i("acShowGuides", 0);

    const identityMatrix = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const layerToScreenLoc = this.uniformLocations.acLayerToScreen;
    if (layerToScreenLoc) {
      gl.uniformMatrix4fv(layerToScreenLoc, false, identityMatrix);
    }
    const screenToLayerLoc = this.uniformLocations.acScreenToLayer;
    if (screenToLayerLoc) {
      gl.uniformMatrix4fv(screenToLayerLoc, false, identityMatrix);
    }

    let textureUnit = 0;
    const uniformNames = this.uniformNames || new Map();
    for (const param of this.currentEffect.params) {
      const value = this.paramValues[param.id];
      const uniformName = uniformNames.get(param.id) || param.id;
      if (param.type === "texture") {
        gl.activeTexture(gl.TEXTURE0 + textureUnit);
        gl.bindTexture(gl.TEXTURE_2D, this.inputTexture);
        const texLoc = this.uniformLocations["u_" + param.id + "_texture"];
        if (texLoc) {
          gl.uniform1i(texLoc, textureUnit);
        }
        const sizeLoc = this.uniformLocations["u_" + param.id + "_size"];
        if (sizeLoc) {
          gl.uniform2f(sizeLoc, this.inputImageSize[0], this.inputImageSize[1]);
        }
        textureUnit++;
      } else if (param.type === "spinner" || param.type === "slider" || param.type === "float") {
        this.setUniform1f(uniformName, parseFloat(value));
      } else if (param.type === "switch") {
        this.setUniform1i(uniformName, value ? 1 : 0);
      } else if (param.type === "selector") {
        this.setUniform1i(uniformName, parseInt(value, 10) || 0);
      } else if (param.type === "point") {
        if (Array.isArray(value)) {
          this.setUniform2f(uniformName, value[0], value[1]);
        }
      } else if (param.type === "xyz" || param.type === "hue-disc") {
        if (Array.isArray(value)) {
          this.setUniform3f(uniformName, value[0], value[1], value[2]);
        }
      } else if (param.type === "color") {
        if (Array.isArray(value)) {
          this.setUniform4f(uniformName, value[0], value[1], value[2], value[3]);
        }
      } else if (param.type === "orient" && Array.isArray(value) && value.length === 16) {
        this.setUniformMatrix4fv(uniformName, value);
      }
    }

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  bindQuadAttributes() {
    const gl = this.gl;
    const positionLoc = this.attribLocations.a_position;
    if (positionLoc >= 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
      gl.enableVertexAttribArray(positionLoc);
      gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
    }
    const texCoordLoc = this.attribLocations.a_texCoord;
    if (texCoordLoc >= 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
      gl.enableVertexAttribArray(texCoordLoc);
      gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 0, 0);
    }
  }

  computeScriptTransform(elementState) {
    const radians = (elementState.transform.angle || 0) * Math.PI / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const scaleX = elementState.transform.scale.x;
    const scaleY = elementState.transform.scale.y;
    const tx = (elementState.transform.location.x || 0) * (2 / this.canvas.width);
    const ty = -(elementState.transform.location.y || 0) * (2 / this.canvas.height);
    return new Float32Array([cos * scaleX, sin * scaleX, 0, -sin * scaleY, cos * scaleY, 0, tx, ty, 1]);
  }

  renderScriptFrame(timestamp) {
    const gl = this.gl;
    const elapsedSeconds = (timestamp - this.startTime) / 1000;
    let elementState;
    try {
      elementState = makeTextState(this.scriptSampleText || "");
      this.scriptAnimator.animate(makeTimeEnv(elapsedSeconds), elementState, buildParamValueMap(this.currentEffect, this.paramValues));
      this.lastScriptError = null;
    } catch (err) {
      const errorMessage = err.name + ": " + err.message;
      if (this.lastScriptError !== errorMessage) {
        this.lastScriptError = errorMessage;
        this.log("[ERROR] Script gagal: " + errorMessage);
      }
      return;
    }

    if (typeof elementState.text == "string" && elementState.text && elementState.text !== this.lastScriptText) {
      this.lastScriptText = elementState.text;
      this.log("[SCRIPT] el.text = " + JSON.stringify(elementState.text));
    }

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    this.bindQuadAttributes();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.inputTexture);
    this.setUniform1i("u_image", 0);
    this.setUniform1f("u_alpha", Math.max(0, Math.min(1, elementState.alpha)));
    this.setUniformMatrix3fv("u_transform", this.computeScriptTransform(elementState));
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  setUniform1f(name, value) {
    const loc = this.uniformLocations[name];
    if (loc) {
      this.gl.uniform1f(loc, value);
    }
  }

  setUniform1i(name, value) {
    const loc = this.uniformLocations[name];
    if (loc) {
      this.gl.uniform1i(loc, value);
    }
  }

  setUniform2f(name, x, y) {
    const loc = this.uniformLocations[name];
    if (loc) {
      this.gl.uniform2f(loc, x, y);
    }
  }

  setUniform3f(name, x, y, z) {
    const loc = this.uniformLocations[name];
    if (loc) {
      this.gl.uniform3f(loc, x, y, z);
    }
  }

  setUniform4f(name, x, y, z, w) {
    const loc = this.uniformLocations[name];
    if (loc) {
      this.gl.uniform4f(loc, x, y, z, w);
    }
  }

  setUniformMatrix3fv(name, value) {
    const loc = this.uniformLocations[name];
    if (loc) {
      this.gl.uniformMatrix3fv(loc, false, new Float32Array(value));
    }
  }

  setUniformMatrix4fv(name, value) {
    const loc = this.uniformLocations[name];
    if (loc) {
      this.gl.uniformMatrix4fv(loc, false, new Float32Array(value));
    }
  }
}

const renderCanvas = document.getElementById("render-canvas");
const logsPanel = document.getElementById("logs-panel");
const errorOverlay = document.getElementById("error-overlay");

export { EffectPreviewRenderer };
