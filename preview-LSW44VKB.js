import { a as imported, b as imported2, d as imported3, e as imported4, f as imported5, g as imported6, h as imported7, i as imported8, j as imported9, k as imported10, l as imported11 } from './chunk.js';
var R = class {
    constructor(a, b = console.log) {
      if (this.canvas = a, this.gl2 = a.getContext("webgl2") || null, this.gl = this.gl2 || a.getContext("webgl", {
        preserveDrawingBuffer: true
      }) || a.getContext("experimental-webgl"), !this.gl) throw new Error("WebGL not supported");
      this.webglVersion = this.gl2 ? 2 : 1, this.log = b, this.log("[WEBGL] Backend: WebGL" + this.webglVersion + " (GLSL ES " + (this.webglVersion >= 2 ? "3.00" : "1.00") + ')'), this.webglVersion < 2 && this.log("[WEBGL] WebGL2 tidak tersedia; sebagian efek (loop dinamis / min-max integer) bisa gagal dikompilasi."), this.currentEffect = null, this.program = null, this.uniformLocations = {}, this.attribLocations = {}, this.paramValues = {}, this.inputTexture = null, this.inputImageSize = [512, 512], this.animationFrameId = null, this.startTime = performance.now(), this.initGL();
    }
    ["initGL"]() {
      let secondarySpanMs = this.gl;
      this.positionBuffer = secondarySpanMs.createBuffer(), secondarySpanMs.bindBuffer(secondarySpanMs.ARRAY_BUFFER, this.positionBuffer);
      let float32Array = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
      secondarySpanMs.bufferData(secondarySpanMs.ARRAY_BUFFER, float32Array, secondarySpanMs.STATIC_DRAW), this.texCoordBuffer = secondarySpanMs.createBuffer(), secondarySpanMs.bindBuffer(secondarySpanMs.ARRAY_BUFFER, this.texCoordBuffer);
      let float32Array2 = new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]);
      secondarySpanMs.bufferData(secondarySpanMs.ARRAY_BUFFER, float32Array2, secondarySpanMs.STATIC_DRAW), this.placeholderTexture = secondarySpanMs.createTexture(), secondarySpanMs.bindTexture(secondarySpanMs.TEXTURE_2D, this.placeholderTexture), secondarySpanMs.texImage2D(secondarySpanMs.TEXTURE_2D, 0, secondarySpanMs.RGBA, 1, 1, 0, secondarySpanMs.RGBA, secondarySpanMs.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])), this.inputTexture = this.placeholderTexture;
    }
    ["loadEffect"](a) {
      this.log("[XML] Loading effect: " + (a.name || a.id));
      let secondarySpanMs = null;
      if (a.shader) {
        let secondaryParentRef = {
            webglVersion: this.webglVersion
          },
          res = imported4(a, this.log, secondaryParentRef),
          primaryHeaderEl = imported5(a, this.log, secondaryParentRef);
        this.compileProgram(primaryHeaderEl, res), this.mode = "shader";
      } else {
        if (a.script && a.script.code) secondarySpanMs = imported8(a, this.log), this.compileProgram(imported6(this.webglVersion), imported7(this.webglVersion)), this.mode = "script", this.lastScriptText = null, this.scriptSampleText = /el\.text/.test(a.script.code) ? "Sample 1234.5" : '', this.log("[SCRIPT] Efek animator properti: alpha/posisi/scale/rotasi diterapkan ke gambar."), this.scriptSampleText && this.log("[SCRIPT] Efek ini mengubah teks layer; contoh teks yang dipakai: " + JSON.stringify(this.scriptSampleText));else throw a.script && a.script.external ? new Error("Efek " + a.id + " memakai script bawaan MotionCraft (" + a.script.external + ") yang jalan native di aplikasi, jadi belum bisa dipreview di web.") : new Error("Efek " + a.id + " diimplementasikan native di MotionCraft (bukan shader/script), jadi belum bisa dipreview di web.");
      }
      let obj = {};
      for (let secondaryNotifyFn of a.params) obj[secondaryNotifyFn.id] = structuredClone(secondaryNotifyFn.defaultValue), this.log("[PARAM] Initialized " + secondaryNotifyFn.id + " = " + JSON.stringify(obj[secondaryNotifyFn.id]));
      this.currentEffect = a, this.paramValues = obj, this.scriptAnimator = secondarySpanMs, this.uniformNames = imported3(a), this.log("[SHADER] Successfully loaded effect " + a.id);
    }
    ["compileProgram"](a, b) {
      let secondarySpanMs = this.gl;
      this.log("[SHADER] Compiling vertex and fragment shaders...");
      let createShader = this.createShader(secondarySpanMs.VERTEX_SHADER, a),
        createShader2 = this.createShader(secondarySpanMs.FRAGMENT_SHADER, b),
        createProgram = secondarySpanMs.createProgram();
      if (secondarySpanMs.attachShader(createProgram, createShader), secondarySpanMs.attachShader(createProgram, createShader2), secondarySpanMs.linkProgram(createProgram), !secondarySpanMs.getProgramParameter(createProgram, secondarySpanMs.LINK_STATUS)) {
        let getProgramInfoLog = secondarySpanMs.getProgramInfoLog(createProgram);
        throw secondarySpanMs.deleteProgram(createProgram), new Error("Shader Link Error:\n" + getProgramInfoLog + "\n\nFragment Shader Code:\n" + b);
      }
      this.attribLocations = {
        a_position: secondarySpanMs.getAttribLocation(createProgram, "a_position"),
        a_texCoord: secondarySpanMs.getAttribLocation(createProgram, "a_texCoord")
      }, this.uniformLocations = {};
      let getProgramParameter = secondarySpanMs.getProgramParameter(createProgram, secondarySpanMs.ACTIVE_UNIFORMS);
      for (let n = 0; n < getProgramParameter; n++) {
        let getActiveUniform = secondarySpanMs.getActiveUniform(createProgram, n);
        getActiveUniform && (this.uniformLocations[getActiveUniform.name] = secondarySpanMs.getUniformLocation(createProgram, getActiveUniform.name));
      }
      let secondaryNotifyFn = this.program;
      return this.program = createProgram, secondaryNotifyFn && secondarySpanMs.deleteProgram(secondaryNotifyFn), this.log("[SHADER] Shader compiled & linked successfully."), createProgram;
    }
    ["createShader"](a, b) {
      let secondarySpanMs = this.gl,
        createShader = secondarySpanMs.createShader(a);
      if (secondarySpanMs.shaderSource(createShader, b), secondarySpanMs.compileShader(createShader), !secondarySpanMs.getShaderParameter(createShader, secondarySpanMs.COMPILE_STATUS)) {
        let getShaderInfoLog = secondarySpanMs.getShaderInfoLog(createShader);
        throw secondarySpanMs.deleteShader(createShader), new Error("Shader Compile Error (" + (a === secondarySpanMs.VERTEX_SHADER ? "Vertex" : "Fragment") + "):\n" + getShaderInfoLog + "\n\nSource:\n" + b);
      }
      return createShader;
    }
    ["setInputImage"](a) {
      let secondarySpanMs = this.gl,
        canvasEl = document.createElement("canvas");
      canvasEl.width = 512, canvasEl.height = 512, canvasEl.getContext('2d').drawImage(a, 0, 0, 512, 512);
      let createTexture = secondarySpanMs.createTexture();
      secondarySpanMs.bindTexture(secondarySpanMs.TEXTURE_2D, createTexture), secondarySpanMs.pixelStorei(secondarySpanMs.UNPACK_FLIP_Y_WEBGL, true), secondarySpanMs.texParameteri(secondarySpanMs.TEXTURE_2D, secondarySpanMs.TEXTURE_WRAP_S, secondarySpanMs.REPEAT), secondarySpanMs.texParameteri(secondarySpanMs.TEXTURE_2D, secondarySpanMs.TEXTURE_WRAP_T, secondarySpanMs.REPEAT), secondarySpanMs.texParameteri(secondarySpanMs.TEXTURE_2D, secondarySpanMs.TEXTURE_MIN_FILTER, secondarySpanMs.LINEAR), secondarySpanMs.texParameteri(secondarySpanMs.TEXTURE_2D, secondarySpanMs.TEXTURE_MAG_FILTER, secondarySpanMs.LINEAR), secondarySpanMs.texImage2D(secondarySpanMs.TEXTURE_2D, 0, secondarySpanMs.RGBA, secondarySpanMs.RGBA, secondarySpanMs.UNSIGNED_BYTE, canvasEl), this.inputTexture = createTexture, this.inputImageSize = [512, 512], this.log("[WEBGL] Updated input texture size to POT canvas: 512x512");
    }
    ["setParamValue"](a, b) {
      this.paramValues[a] = b, this.log("[PARAM] " + a + " = " + JSON.stringify(b));
    }
    ["startRenderLoop"]() {
      this.animationFrameId && cancelAnimationFrame(this.animationFrameId);
      let fn = a => {
        try {
          this.renderFrame(a), this.lastRenderError = null;
        } catch (secondarySpanMs) {
          let secondaryNotifyFn = secondarySpanMs.name + ':\x20' + secondarySpanMs.message;
          this.lastRenderError !== secondaryNotifyFn && (this.lastRenderError = secondaryNotifyFn, this.log("[ERROR] Render failed: " + secondaryNotifyFn));
        }
        this.animationFrameId = requestAnimationFrame(fn);
      };
      this.animationFrameId = requestAnimationFrame(fn), this.log("[WEBGL] Started animation render loop.");
    }
    ["stopRenderLoop"]() {
      this.animationFrameId && (cancelAnimationFrame(this.animationFrameId), this.animationFrameId = null);
    }
    ["renderFrame"](a) {
      if (!this.program || !this.currentEffect) return;
      if (this.mode === "script") {
        this.renderScriptFrame(a);
        return;
      }
      let secondarySpanMs = this.gl;
      secondarySpanMs.viewport(0, 0, this.canvas.width, this.canvas.height), secondarySpanMs.clearColor(0, 0, 0, 1), secondarySpanMs.clear(secondarySpanMs.COLOR_BUFFER_BIT), secondarySpanMs.useProgram(this.program), this.bindQuadAttributes();
      let secondaryNotifyFn = this.canvas.width,
        secondaryCancelFn = this.canvas.height,
        secondaryCharOffset = (a - this.startTime) / 1000;
      this.setUniform2f("acLayerNorm", 1, 1), this.setUniform2f("acLayerSize", secondaryNotifyFn, secondaryCancelFn), this.setUniform2f("acScreenNorm", 1, 1), this.setUniform2f("acScreenSize", secondaryNotifyFn, secondaryCancelFn), this.setUniform2f("acLayerCenter", secondaryNotifyFn * 0.5, secondaryCancelFn * 0.5), this.setUniform2f("acLayerCenterNorm", 0.5, 0.5), this.setUniform2f("acLayerSizeNorm", 1, 1), this.setUniform2f("acLayerPivot", 0, 0), this.setUniform2f("acPreviewSize", secondaryNotifyFn, secondaryCancelFn), this.setUniform2f("acProjectSize", secondaryNotifyFn, secondaryCancelFn), this.setUniform1i("acPass", 0), this.setUniform1f("acTime", secondaryCharOffset), this.setUniform1f("acAngularVelocity", 0), this.setUniform1i("acShowGuides", 0);
      let float32Array = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
        secondaryCleanupFn = this.uniformLocations.acLayerToScreen;
      secondaryCleanupFn && secondarySpanMs.uniformMatrix4fv(secondaryCleanupFn, false, float32Array);
      let secondarySlotIndex = this.uniformLocations.acScreenToLayer;
      secondarySlotIndex && secondarySpanMs.uniformMatrix4fv(secondarySlotIndex, false, float32Array);
      let n = 0,
        secondaryDeltaMs = this.uniformNames || new Map();
      for (let secondaryRateVal of this.currentEffect.params) {
        let secondaryGainVal = this.paramValues[secondaryRateVal.id],
          secondaryWidthPx = secondaryDeltaMs.get(secondaryRateVal.id) || secondaryRateVal.id;
        if (secondaryRateVal.type === "texture") {
          secondarySpanMs.activeTexture(secondarySpanMs.TEXTURE0 + n), secondarySpanMs.bindTexture(secondarySpanMs.TEXTURE_2D, this.inputTexture);
          let secondaryHeightPx = this.uniformLocations['u_' + secondaryRateVal.id + "_texture"];
          secondaryHeightPx && secondarySpanMs.uniform1i(secondaryHeightPx, n);
          let secondaryByteOffset = this.uniformLocations['u_' + secondaryRateVal.id + "_size"];
          secondaryByteOffset && secondarySpanMs.uniform2f(secondaryByteOffset, this.inputImageSize[0], this.inputImageSize[1]), n++;
        } else secondaryRateVal.type === "spinner" || secondaryRateVal.type === "slider" || secondaryRateVal.type === "float" ? this.setUniform1f(secondaryWidthPx, parseFloat(secondaryGainVal)) : secondaryRateVal.type === "switch" ? this.setUniform1i(secondaryWidthPx, secondaryGainVal ? 1 : 0) : secondaryRateVal.type === "selector" ? this.setUniform1i(secondaryWidthPx, parseInt(secondaryGainVal, 10) || 0) : secondaryRateVal.type === "point" ? Array.isArray(secondaryGainVal) && this.setUniform2f(secondaryWidthPx, secondaryGainVal[0], secondaryGainVal[1]) : secondaryRateVal.type === "xyz" || secondaryRateVal.type === "hue-disc" ? Array.isArray(secondaryGainVal) && this.setUniform3f(secondaryWidthPx, secondaryGainVal[0], secondaryGainVal[1], secondaryGainVal[2]) : secondaryRateVal.type === "color" ? Array.isArray(secondaryGainVal) && this.setUniform4f(secondaryWidthPx, secondaryGainVal[0], secondaryGainVal[1], secondaryGainVal[2], secondaryGainVal[3]) : secondaryRateVal.type === "orient" && Array.isArray(secondaryGainVal) && secondaryGainVal.length === 16 && this.setUniformMatrix4fv(secondaryWidthPx, secondaryGainVal);
      }
      secondarySpanMs.drawArrays(secondarySpanMs.TRIANGLES, 0, 6);
    }
    ["bindQuadAttributes"]() {
      let secondarySpanMs = this.gl,
        secondaryNotifyFn = this.attribLocations.a_position;
      secondaryNotifyFn >= 0 && (secondarySpanMs.bindBuffer(secondarySpanMs.ARRAY_BUFFER, this.positionBuffer), secondarySpanMs.enableVertexAttribArray(secondaryNotifyFn), secondarySpanMs.vertexAttribPointer(secondaryNotifyFn, 2, secondarySpanMs.FLOAT, false, 0, 0));
      let secondaryCancelFn = this.attribLocations.a_texCoord;
      secondaryCancelFn >= 0 && (secondarySpanMs.bindBuffer(secondarySpanMs.ARRAY_BUFFER, this.texCoordBuffer), secondarySpanMs.enableVertexAttribArray(secondaryCancelFn), secondarySpanMs.vertexAttribPointer(secondaryCancelFn, 2, secondarySpanMs.FLOAT, false, 0, 0));
    }
    ["computeScriptTransform"](a) {
      let secondarySpanMs = (a.transform.angle || 0) * Math.PI / 180,
        cos = Math.cos(secondarySpanMs),
        sin = Math.sin(secondarySpanMs),
        secondaryNotifyFn = a.transform.scale.x,
        secondaryCancelFn = a.transform.scale.y,
        secondaryCharOffset = (a.transform.location.x || 0) * (2 / this.canvas.width),
        secondaryCleanupFn = -(a.transform.location.y || 0) * (2 / this.canvas.height);
      return new Float32Array([cos * secondaryNotifyFn, sin * secondaryNotifyFn, 0, -sin * secondaryCancelFn, cos * secondaryCancelFn, 0, secondaryCharOffset, secondaryCleanupFn, 1]);
    }
    ["renderScriptFrame"](a) {
      let secondarySpanMs = this.gl,
        secondaryNotifyFn = (a - this.startTime) / 1000,
        secondaryCancelFn;
      try {
        secondaryCancelFn = imported9(this.scriptSampleText || ''), this.scriptAnimator.animate(imported10(secondaryNotifyFn), secondaryCancelFn, imported11(this.currentEffect, this.paramValues)), this.lastScriptError = null;
      } catch (secondaryCharOffset) {
        let secondaryCleanupFn = secondaryCharOffset.name + ':\x20' + secondaryCharOffset.message;
        this.lastScriptError !== secondaryCleanupFn && (this.lastScriptError = secondaryCleanupFn, this.log("[ERROR] Script gagal: " + secondaryCleanupFn));
        return;
      }
      typeof secondaryCancelFn.text == "string" && secondaryCancelFn.text && secondaryCancelFn.text !== this.lastScriptText && (this.lastScriptText = secondaryCancelFn.text, this.log("[SCRIPT] el.text = " + JSON.stringify(secondaryCancelFn.text))), secondarySpanMs.viewport(0, 0, this.canvas.width, this.canvas.height), secondarySpanMs.clearColor(0, 0, 0, 1), secondarySpanMs.clear(secondarySpanMs.COLOR_BUFFER_BIT), secondarySpanMs.useProgram(this.program), this.bindQuadAttributes(), secondarySpanMs.activeTexture(secondarySpanMs.TEXTURE0), secondarySpanMs.bindTexture(secondarySpanMs.TEXTURE_2D, this.inputTexture), this.setUniform1i("u_image", 0), this.setUniform1f("u_alpha", Math.max(0, Math.min(1, secondaryCancelFn.alpha))), this.setUniformMatrix3fv("u_transform", this.computeScriptTransform(secondaryCancelFn)), secondarySpanMs.drawArrays(secondarySpanMs.TRIANGLES, 0, 6);
    }
    ["setUniform1f"](a, b) {
      let secondarySpanMs = this.uniformLocations[a];
      secondarySpanMs && this.gl.uniform1f(secondarySpanMs, b);
    }
    ["setUniform1i"](a, b) {
      let secondarySpanMs = this.uniformLocations[a];
      secondarySpanMs && this.gl.uniform1i(secondarySpanMs, b);
    }
    ["setUniform2f"](a, b, c) {
      let secondarySpanMs = this.uniformLocations[a];
      secondarySpanMs && this.gl.uniform2f(secondarySpanMs, b, c);
    }
    ["setUniform3f"](a, b, c, d) {
      let secondarySpanMs = this.uniformLocations[a];
      secondarySpanMs && this.gl.uniform3f(secondarySpanMs, b, c, d);
    }
    ["setUniform4f"](a, b, c, d, primaryResolveFn) {
      let secondarySpanMs = this.uniformLocations[a];
      secondarySpanMs && this.gl.uniform4f(secondarySpanMs, b, c, d, primaryResolveFn);
    }
    ["setUniformMatrix3fv"](a, b) {
      let secondarySpanMs = this.uniformLocations[a];
      secondarySpanMs && this.gl.uniformMatrix3fv(secondarySpanMs, false, new Float32Array(b));
    }
    ["setUniformMatrix4fv"](a, b) {
      let secondarySpanMs = this.uniformLocations[a];
      secondarySpanMs && this.gl.uniformMatrix4fv(secondarySpanMs, false, new Float32Array(b));
    }
  },
  M = document.getElementById("render-canvas"),
  S = document.getElementById("logs-panel"),
  T = document.getElementById("error-overlay"),
  effectSelect = document.getElementById("effect-select"),
  $ = document.getElementById("image-upload"),
  V = document.getElementById("upload-filename"),
  controlsContainer = document.getElementById("controls-container");
document.querySelectorAll(".tab-btn").forEach(a => {
  a.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.remove("active")), document.querySelectorAll(".tab-pane").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.remove("active")), a.classList.add("active"), document.getElementById("tab-" + a.dataset.tab).classList.add("active");
  });
});
function handle(a) {
  document.getElementById("tbtn-" + a).click();
}
function process(a) {
  let divEl = document.createElement("div");
  divEl.className = "log-entry", a.startsWith("[XML]") ? divEl.classList.add("log-xml") : a.startsWith("[PARAM]") ? divEl.classList.add("log-param") : a.startsWith("[SHADER]") ? divEl.classList.add("log-shader") : a.startsWith("[WEBGL]") ? divEl.classList.add("log-webgl") : a.startsWith("[ERROR]") && divEl.classList.add("log-error"), divEl.textContent = a, S.appendChild(divEl), S.scrollTop = S.scrollHeight;
}
var val = null;
try {
  val = new R(M, process), build();
} catch (secondarySpanMs) {
  process("[ERROR] WebGL Init Failed: " + secondarySpanMs.message), T.style.display = "block", T.textContent = "WebGL Init Failed: " + secondarySpanMs.message;
}
async function compute(a) {
  if (T.style.display = "none", controlsContainer.innerHTML = '', !val) {
    process("[ERROR] Renderer not available");
    return;
  }
  try {
    let secondarySpanMs = null;
    try {
      let secondaryNotifyFn = await fetch("/api/effect-bin?id=" + encodeURIComponent(a));
      secondaryNotifyFn.ok && (secondarySpanMs = imported2(await secondaryNotifyFn.arrayBuffer()));
    } catch {}
    if (!secondarySpanMs) {
      let secondaryNotifyFn = null;
      try {
        let secondaryCancelFn = await fetch("/api/effect-xml?id=" + encodeURIComponent(a));
        secondaryCancelFn.ok && (secondaryNotifyFn = await secondaryCancelFn.text());
      } catch {}
      if (secondaryNotifyFn === null) {
        let secondaryCancelFn = await fetch("../effects/" + a);
        if (!secondaryCancelFn.ok) throw new Error("HTTP " + secondaryCancelFn.status + " loading ../effects/" + a);
        secondaryNotifyFn = await secondaryCancelFn.text();
      }
      secondarySpanMs = imported(secondaryNotifyFn, a);
    }
    val.loadEffect(secondarySpanMs), bind(secondarySpanMs), val.startRenderLoop(), handle("params");
  } catch (secondarySpanMs) {
    let secondaryNotifyFn = location.protocol === "file:" ? "\n\nBuka lewat web server: npm start lalu http://localhost:3000/runtime/preview.html" : '';
    /tidak punya fragment shader|native di MotionCraft|script bawaan/.test(secondarySpanMs.message) && (secondaryNotifyFn = "\n\nEfek ini tidak punya shader/script — berjalan native di MotionCraft."), process("[ERROR] " + secondarySpanMs.message), T.style.display = "block", T.textContent = secondarySpanMs.message + secondaryNotifyFn;
  }
}
function arr(a, b, c) {
  let secondarySpanMs = typeof a.step == "number" && a.step > 0 ? a.step : 0.01;
  if (a.min !== null && a.max !== null && a.min !== a.max) return [a.min, a.max, secondarySpanMs];
  if (a.type === "hue-disc") return [[0, 360, 1], [0, 1, 0.01], [-1, 1, 0.01]][b] || [-1, 1, 0.01];
  if (a.type === "color") return [0, 1, 0.01];
  if (a.type === "xyz" && (a.valueType === "rotate" || /rotat/i.test(a.id))) return [-180, 180, 0.5];
  let max = Math.max(100, Math.abs(Number(c) || 0) * 4);
  return [-max, max, secondarySpanMs];
}
function apply(a, b, c, d, primaryResolveFn) {
  let [res, primaryHeaderEl, primaryBadgeEl] = arr(a, d, c),
    divEl = document.createElement("div");
  divEl.className = "param-row";
  let divEl2 = document.createElement("div");
  divEl2.className = "param-header";
  let spanEl = document.createElement("span");
  spanEl.className = "param-label", spanEl.textContent = b;
  let spanEl2 = document.createElement("span");
  spanEl2.className = "param-val", spanEl2.textContent = Number(c).toFixed(3), divEl2.appendChild(spanEl), divEl2.appendChild(spanEl2);
  let inputEl = document.createElement("input");
  return inputEl.type = "range", inputEl.min = res, inputEl.max = primaryHeaderEl, inputEl.step = primaryBadgeEl, inputEl.value = c, inputEl.addEventListener("input", secondaryCanvasCtx => {
    let primaryRowEl = parseFloat(secondaryCanvasCtx.target.value);
    spanEl2.textContent = primaryRowEl.toFixed(3), primaryResolveFn(primaryRowEl);
  }), divEl.appendChild(divEl2), divEl.appendChild(inputEl), divEl;
}
function get(a, b, c) {
  let divEl = document.createElement("div");
  divEl.className = "param-row";
  let divEl2 = document.createElement("div");
  divEl2.className = "param-header";
  let spanEl = document.createElement("span");
  spanEl.className = "param-label", spanEl.textContent = a;
  let spanEl2 = document.createElement("span");
  return spanEl2.className = "param-val", spanEl2.textContent = b, divEl2.appendChild(spanEl), divEl2.appendChild(spanEl2), divEl.appendChild(divEl2), c && divEl.appendChild(c), divEl;
}
function bind(a) {
  controlsContainer.innerHTML = '';
  let secondarySpanMs = val.paramValues;
  if (!a.params.length) {
    controlsContainer.innerHTML = "<div class=\"layers-empty\">Tidak ada parameter</div>";
    return;
  }
  for (let secondaryNotifyFn of a.params) {
    let secondaryCancelFn = secondarySpanMs[secondaryNotifyFn.id],
      secondaryCharOffset = secondaryNotifyFn.label && !secondaryNotifyFn.label.startsWith('@') ? secondaryNotifyFn.label : secondaryNotifyFn.id;
    if (secondaryNotifyFn.type === "texture") controlsContainer.appendChild(get(secondaryCharOffset, "from Input Image", null));else {
      if (["spinner", "slider", "float"].includes(secondaryNotifyFn.type)) controlsContainer.appendChild(apply(secondaryNotifyFn, secondaryCharOffset, Number(secondaryCancelFn) || 0, 0, secondaryCanvasCtx => val.setParamValue(secondaryNotifyFn.id, secondaryCanvasCtx)));else {
        if (secondaryNotifyFn.type === "switch") {
          let inputEl = document.createElement("input");
          inputEl.type = "checkbox", inputEl.checked = !!secondaryCancelFn;
          let res = get(secondaryCharOffset, secondaryCancelFn ? 'ON' : "OFF", inputEl);
          inputEl.addEventListener("change", () => {
            res.querySelector(".param-val").textContent = inputEl.checked ? 'ON' : "OFF", val.setParamValue(secondaryNotifyFn.id, inputEl.checked);
          }), controlsContainer.appendChild(res);
        } else {
          if (secondaryNotifyFn.type === "selector") {
            let selectEl = document.createElement("select");
            selectEl.className = "inline-select";
            for (let secondaryCleanupFn of secondaryNotifyFn.choices) {
              let optionEl = document.createElement("option");
              optionEl.value = secondaryCleanupFn.value, optionEl.textContent = secondaryCleanupFn.label, selectEl.appendChild(optionEl);
            }
            selectEl.value = String(secondaryCancelFn), selectEl.addEventListener("change", () => val.setParamValue(secondaryNotifyFn.id, parseInt(selectEl.value, 10) || 0)), controlsContainer.appendChild(get(secondaryCharOffset, String(secondaryCancelFn), selectEl));
          } else {
            if (secondaryNotifyFn.type === "color") {
              let secondaryCleanupFn = Array.isArray(secondaryCancelFn) ? secondaryCancelFn.slice() : [1, 1, 1, 1],
                divEl = document.createElement("div");
              divEl.className = "color-swatch";
              let fn = () => {
                let primaryLookupMap = secondaryCanvasCtx => Math.round(Math.max(0, Math.min(1, secondaryCanvasCtx)) * 255);
                divEl.style.background = "rgb(" + primaryLookupMap(secondaryCleanupFn[0]) + ',' + primaryLookupMap(secondaryCleanupFn[1]) + ',' + primaryLookupMap(secondaryCleanupFn[2]) + ')', divEl.style.opacity = String(Math.max(0.15, secondaryCleanupFn[3]));
              };
              fn(), controlsContainer.appendChild(get(secondaryCharOffset, "RGBA", divEl)), ['R', 'G', 'B', 'A'].forEach((secondaryCanvasCtx, b) => controlsContainer.appendChild(apply(secondaryNotifyFn, secondaryCharOffset + '.' + secondaryCanvasCtx, secondaryCleanupFn[b], b, primaryFrameTime => {
                secondaryCleanupFn[b] = primaryFrameTime, fn(), val.setParamValue(secondaryNotifyFn.id, secondaryCleanupFn.slice());
              })));
            } else {
              if (["point", "xyz", "hue-disc"].includes(secondaryNotifyFn.type)) {
                let secondaryCleanupFn = secondaryNotifyFn.type === "point" ? ['x', 'y'] : ['x', 'y', 'z'],
                  secondarySlotIndex = Array.isArray(secondaryCancelFn) ? secondaryCancelFn.slice() : secondaryCleanupFn.map(() => 0);
                secondaryCleanupFn.forEach((secondaryCanvasCtx, b) => controlsContainer.appendChild(apply(secondaryNotifyFn, secondaryCharOffset + '.' + secondaryCanvasCtx, secondarySlotIndex[b], b, primaryFrameTime => {
                  secondarySlotIndex[b] = primaryFrameTime, val.setParamValue(secondaryNotifyFn.id, secondarySlotIndex.slice());
                })));
              } else controlsContainer.appendChild(get(secondaryCharOffset, String(secondaryCancelFn), null));
            }
          }
        }
      }
    }
  }
}
function build() {
  let canvasEl = document.createElement("canvas");
  canvasEl.width = 512, canvasEl.height = 512;
  let ctx = canvasEl.getContext('2d'),
    n = 64;
  for (let n2 = 0; n2 < 512; n2 += n) for (let primaryComputeFn = 0; primaryComputeFn < 512; primaryComputeFn += n) ctx.fillStyle = (n2 / n + primaryComputeFn / n) % 2 === 0 ? "#ff5722" : "#3f51b5", ctx.fillRect(n2, primaryComputeFn, n, n);
  ctx.fillStyle = "#fff", ctx.font = "bold 32px sans-serif", ctx.textAlign = "center", ctx.fillText("MOTIONCRAFT MOTION", 256, 250), ctx.fillText("PREVIEW TEST", 256, 296), val.setInputImage(canvasEl);
}
$.addEventListener("change", a => {
  let secondarySpanMs = a.target.files[0];
  if (!secondarySpanMs) return;
  V.textContent = secondarySpanMs.name, document.getElementById("upload-btn-text").textContent = secondarySpanMs.name;
  let image = new Image();
  image.onload = () => val.setInputImage(image), image.src = URL.createObjectURL(secondarySpanMs);
}), effectSelect.addEventListener("change", a => compute(a.target.value));
async function primaryTexHandle() {
  try {
    let secondaryNotifyFn = await fetch("/api/effects");
    if (secondaryNotifyFn.ok) {
      let items = ((await secondaryNotifyFn.json()).files || []).map(a => a.name);
      if (items.length) return items;
    }
  } catch {}
  let secondarySpanMs = await fetch("../effects/");
  return secondarySpanMs.ok ? [...(await secondarySpanMs.text()).matchAll(/href="([^"]+\.xml)"/gi)].map(a => decodeURIComponent(a[1].split('/').pop().split('?')[0])) : [];
}
async function pendingBadgeEl() {
  try {
    let sort = [...new Set(await primaryTexHandle())].sort((a, b) => a.localeCompare(b));
    if (!sort.length) return;
    let secondarySpanMs = effectSelect.value || "tile.xml";
    effectSelect.innerHTML = '';
    for (let secondaryNotifyFn of sort) {
      let optionEl = document.createElement("option");
      optionEl.value = secondaryNotifyFn, optionEl.textContent = secondaryNotifyFn, effectSelect.appendChild(optionEl);
    }
    effectSelect.value = sort.includes(secondarySpanMs) ? secondarySpanMs : sort[0], process("[XML] " + sort.length + " efek ditemukan");
  } catch (secondarySpanMs) {
    process("[XML] Gagal membaca daftar efek: " + secondarySpanMs.message);
  }
}
pendingBadgeEl().then(() => compute(effectSelect.value));
