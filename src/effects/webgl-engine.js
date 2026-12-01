import { setDefaultPrecision, buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState } from './script-runner.js';
import { Oi, parseNumberList, parseHexColor, render, apply, get, obj, ks, _r, ref, vs } from '../core/easing.js';
import { res, ref3, build, obj9, ref5, handle, ref7, max, ref8, get2, update2, build3, compute2, obj10, ref9, ref10, get3, _s, ref12, build4, handle4, process4, compute4, ic, n2, ji, apply4, qi, get4, update3, build5, handle5, omColorToRgba, zs, process5, rc, max2, obj12, get5, update4, obj13, obj14, process6, flag, rn, $t, Gn, we, Xs, Vs } from '../core/geometry.js';

let _effectFetcher = null;
export function setEffectFetcher(fn) {
  _effectFetcher = fn;
}

function render4(a, b, c = 5000) {
  return a ? new Promise((a2, b2) => {
    let flag3 = false,
      n = 0,
      n3 = 0,
      n4 = 0,
      fn8 = () => {
        if (clearTimeout(n), clearTimeout(n4), a.removeEventListener("seeked", fn12), a.removeEventListener("loadeddata", fn13), n3 && typeof a.cancelVideoFrameCallback == "function") try {
          a.cancelVideoFrameCallback(n3);
        } catch {}
        n3 = 0;
      },
      fn9 = a3 => {
        flag3 || (flag3 = true, fn8(), b2(a3));
      },
      fn10 = (a3 = null) => {
        flag3 || (flag3 = true, fn8(), Number.isFinite(a3) && (a.Re = a3), a2());
      },
      fn11 = () => {
        if (!flag3 && !(a.readyState < 2)) {
          if (typeof a.requestVideoFrameCallback == "function") try {
            n3 = a.requestVideoFrameCallback((a3, b3) => {
              if (flag3) return;
              let val3 = b3 && Number.isFinite(b3.mediaTime) ? b3.mediaTime : NaN;
              fn10(val3);
            }), n4 = setTimeout(() => {
              a.readyState >= 2 && fn10();
            }, 100);
            return;
          } catch {}
          fn10();
        }
      },
      fn12 = () => {
        fn11();
      },
      fn13 = () => {
        Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002 && fn11();
      };
    if (n = setTimeout(() => {
      fn9(new Error("Timeout menunggu frame video pada " + b.toFixed(3) + 's.'));
    }, c), Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002 && a.readyState >= 2) {
      fn11();
      return;
    }
    if (Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002) {
      a.addEventListener("loadeddata", fn13, {
        once: true
      }), a.readyState >= 2 && fn11();
      return;
    }
    a.addEventListener("seeked", fn12, {
      once: true
    });
    try {
      a.currentTime = b;
    } catch (val3) {
      fn9(val3);
    }
  }) : Promise.resolve();
}
var Lt = class {
    constructor(a, b = console.log, c = {}) {
      this.canvas = a, this.log = b;
      let fn8 = (a2, b2) => {
          if (typeof localStorage === 'undefined') return b2;
          try {
            let getItem = localStorage.getItem(a2);
            return getItem === null ? b2 : getItem === '1';
          } catch {
            return b2;
          }
        },
        fn9 = (a2, b2) => {
          if (typeof localStorage === 'undefined') return b2;
          try {
            let getItem = localStorage.getItem(a2);
            return getItem === null ? b2 : getItem;
          } catch {
            return b2;
          }
        },
        obj23 = {
          alpha: !(c.opaque !== void 0 ? c.opaque === true : fn8("am.engineOpaque", false)),
          antialias: fn8("am.engineAntialias", false),
          depth: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: fn9("am.enginePower", "high-performance")
        },
        val3 = c.forceWebGL1 === true;
      if (!val3 && typeof localStorage !== 'undefined') try {
        val3 = localStorage.getItem("am.forceWebGL1") === '1';
      } catch {}
      if (this.forceWebGL1 = val3, this.gl2 = val3 ? null : a.getContext("webgl2", obj23) || null, this.gl = this.gl2 || a.getContext("webgl", obj23), !this.gl) throw new Error("WebGL tidak didukung di browser ini.");
      this.webglVersion = this.gl2 ? 2 : 1, this.log("[WEBGL] Backend: WebGL" + this.webglVersion + " (GLSL ES " + (this.webglVersion >= 2 ? "3.00" : "1.00") + ')'), this.scene = null, this.images = new Map(), this.programs = new Map(), this.failedEffects = new Set(), this.targets = new Map(), this.targetBudget = c.targetBudget || get4(), this.targetBytes = 0, this.R = 0, this.shapeDefs = new Map(), this.k = new Float64Array([1, 0, 0, 1, 0, 0]), this.G = false, this.ht = [0, 0, 0], this.ye = 0, this.u = null, this.i = null, this.W = {
        skipped: 0
      }, this.setExperimental(c.experimental !== void 0 ? handle4(c.experimental) : handle4(ref12())), this.effectsEnabled = true, this.debugMode = false, this.debugSelectedLayerId = null, this.debugCanvas = null, this.force2DSubScene = false, this.xe = new WeakMap(), this.ve = [0, 0, 0, 0], this.Ie = new Float32Array(16), this.l = {
        input: null,
        comp: null
      }, this.ke = new Map(), this.o = {
        toScreen: new Float32Array(16),
        toLayer: new Float32Array(16),
        sizePx: [0, 0],
        sizeNorm: [0, 0],
        centerPx: [0, 0],
        centerNorm: [0, 0],
        valid: false
      }, this.mediaScale = 1, this.videoDriftMs = 300, this.sizeScale = 2, this.autoSizeScale = 2, this.workHeight = 480, this.workWidth = 270, this.baseWidth = 270, this.baseHeight = 480, this.overscanMax = 0.5, this.overscan = 0, this.padX = 0, this.padY = 0, this.surfWidth = 270, this.surfHeight = 480, this.O = {
        origin: [0, 0],
        size: [1, 1]
      }, this.pt = new Float32Array(9), this.timeMs = 0, this.stats = {
        layers: 0,
        passes: 0,
        videoUploads: 0,
        videoReuses: 0,
        videoPasses: 0,
        videoAudioOnly: 0
      }, this.directVideoEnabled = true, this.videoTextures = new Map(), this.j = new WeakMap(), this.ie = new Set(), this.videoFramePending = false, this.videoFramesSeen = 0, this.Pe = false, this.gt = new Float32Array(9), this.customFonts = new Map(), this.Y = 0, this.mediaMode = "preview", this.mediaPlaying = false, this.mediaRate = 1, this.rasterCache = new Map(), this.ae = 0, this.Mn = "fx0:", this.I = new Float32Array(9), this.bt = new Float32Array(9), this._e = [], this.raster = document.createElement("canvas"), this.raster.width = this.workWidth, this.raster.height = this.workHeight, this.rasterCtx = this.raster.getContext('2d'), this.rasterCache.set(this.workWidth + 'x' + this.workHeight, {
        canvas: this.raster,
        ctx: this.rasterCtx
      }), this.P = null, this.Ee = null, this.yt();
    }
    get ["exp"]() {
      return this.u;
    }
    ["setExperimental"](a) {
      this.u = a || null, this.ye++, setDefaultPrecision(this.u && this.u.fragPrecision === "mediump" ? "mediump" : null), this.u && this.u.profiler ? this.i || (this.i = this.Be()) : this.i = null, this.W = {
        skipped: 0
      }, this.log && this.u && this.log("[EXP] Aktif: " + this.u.active.join(" | "));
    }
    ['Be']() {
      let val3 = this.gl;
      return {
        frames: 0,
        raster: 0,
        chain: 0,
        frame: 0,
        targetCreates: 0,
        passes: 0,
        ext: this.webglVersion === 2 && val3 ? val3.getExtension("EXT_disjoint_timer_query_webgl2") : null,
        pending: [],
        gpuByCat: {},
        gpuByEffect: {},
        gpuTotalNs: 0,
        gpuSamples: 0
      };
    }
    ["resetProfile"]() {
      this.i && (this.i = this.Be());
    }
    ["profileSummary"]() {
      let val3 = this.i;
      if (!val3 || !val3.frames) return null;
      let val4 = val3.frames,
        fn8 = a => Math.round(a * 100) / 100,
        obj23 = {},
        obj24 = {};
      for (let val5 of Object.keys(val3.gpuByCat)) obj23[val5] = {
        ms: fn8(val3.gpuByCat[val5].ns / 1000000 / val4),
        passes: val3.gpuByCat[val5].n
      };
      for (let val5 of Object.keys(val3.gpuByEffect)) obj24[val5] = {
        ms: fn8(val3.gpuByEffect[val5].ns / 1000000 / val4),
        passes: val3.gpuByEffect[val5].n
      };
      return {
        frames: val4,
        cpuMsPerFrame: {
          total: fn8(val3.frame / val4),
          raster: fn8(val3.raster / val4),
          chain: fn8(val3.chain / val4)
        },
        passesPerFrame: fn8(val3.passes / val4),
        targetCreatesPerFrame: fn8(val3.targetCreates / val4),
        gpuTimer: val3.ext ? "EXT_disjoint_timer_query_webgl2" : "unavailable",
        gpuEffectPassMsPerFrame: fn8(val3.gpuTotalNs / 1000000 / val4),
        gpuByCategory: obj23,
        gpuByEffect: obj24,
        surf: [this.surfWidth, this.surfHeight],
        overscan: this.overscan,
        targetMB: Math.round(this.targetBytes / 1048576),
        skippedEffectsPerFrame: fn8(this.W.skipped / val4),
        active: this.u ? this.u.active : []
      };
    }
    ['le']() {
      let val3 = this.i;
      if (!val3 || !val3.ext || val3.pending.length > 256) return null;
      let val4 = this.gl,
        createQuery = val4.createQuery();
      return val4.beginQuery(val3.ext.TIME_ELAPSED_EXT, createQuery), createQuery;
    }
    ['ue'](a, b) {
      let val3 = this.i;
      this.gl.endQuery(val3.ext.TIME_ELAPSED_EXT), val3.pending.push({
        q: a,
        cat: b && b.category || "other",
        id: b && b.id || '?'
      });
    }
    ['xt']() {
      let val3 = this.i;
      if (!val3 || !val3.ext || !val3.pending.length) return;
      let val4 = this.gl,
        getParameter = val4.getParameter(val3.ext.GPU_DISJOINT_EXT);
      for (; val3.pending.length;) {
        let val5 = val3.pending[0];
        if (!val4.getQueryParameter(val5.q, val4.QUERY_RESULT_AVAILABLE)) break;
        if (val3.pending.shift(), !getParameter) {
          let getQueryParameter = val4.getQueryParameter(val5.q, val4.QUERY_RESULT);
          val3.gpuTotalNs += getQueryParameter, val3.gpuSamples++;
          let val6 = val3.gpuByCat[val5.cat] || (val3.gpuByCat[val5.cat] = {
            ns: 0,
            n: 0
          });
          val6.ns += getQueryParameter, val6.n++;
          let val7 = val3.gpuByEffect[val5.id] || (val3.gpuByEffect[val5.id] = {
            ns: 0,
            n: 0
          });
          val7.ns += getQueryParameter, val7.n++;
        }
        val4.deleteQuery(val5.q);
      }
    }
    ['yt']() {
      let val3 = this.gl;
      this.positionBuffer = val3.createBuffer(), val3.bindBuffer(val3.ARRAY_BUFFER, this.positionBuffer), val3.bufferData(val3.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), val3.STATIC_DRAW), this.texCoordBuffer = val3.createBuffer(), val3.bindBuffer(val3.ARRAY_BUFFER, this.texCoordBuffer), val3.bufferData(val3.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), val3.STATIC_DRAW), this.placeholderTexture = val3.createTexture(), val3.bindTexture(val3.TEXTURE_2D, this.placeholderTexture), val3.texImage2D(val3.TEXTURE_2D, 0, val3.RGBA, 1, 1, 0, val3.RGBA, val3.UNSIGNED_BYTE, new Uint8Array([30, 30, 40, 255])), this.we(), this.blitProgram = this.K(this.de(), this.Ne()), this.blitUniforms = this.J(this.blitProgram), this.blitAttribs = this.Z(this.blitProgram), this.videoProgram = this.K(this.vt(), this.kt()), this.videoUniforms = this.J(this.videoProgram), this.videoAttribs = this.Z(this.videoProgram);
    }
    ['vt']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 a_position;\nin vec2 a_texCoord;\nout vec2 v_texCoord;\nuniform mat3 u_transform;\nuniform vec2 u_sizePx;\nuniform vec4 u_uvRect;\nvoid main() {\n    vec2 local = a_position * u_sizePx * 0.5;\n    vec3 pos = u_transform * vec3(local, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = mix(u_uvRect.xy, u_uvRect.zw, a_texCoord);\n}\n" : "precision highp float;\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nuniform mat3 u_transform;\nuniform vec2 u_sizePx;\nuniform vec4 u_uvRect;\nvoid main() {\n    vec2 local = a_position * u_sizePx * 0.5;\n    vec3 pos = u_transform * vec3(local, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = mix(u_uvRect.xy, u_uvRect.zw, a_texCoord);\n}\n";
    }
    ['kt']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\nuniform sampler2D u_image;\nvoid main() {\n    acFragColor = texture(u_image, v_texCoord);\n}\n" : "precision highp float;\nvarying vec2 v_texCoord;\nuniform sampler2D u_image;\nvoid main() {\n    gl_FragColor = texture2D(u_image, v_texCoord);\n}\n";
    }
    ['de']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 a_position;\nin vec2 a_texCoord;\nout vec2 v_texCoord;\nuniform mat3 u_transform;\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n" : "precision highp float;\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nuniform mat3 u_transform;\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n";
    }
    ['Ne']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\nuniform sampler2D u_image;\nuniform float u_alpha;\nvoid main() {\n    vec4 c = texture(u_image, v_texCoord);\n    // Tekstur premultiplied -> alpha ikut dikalikan ke rgb.\n    acFragColor = vec4(c.rgb * u_alpha, c.a * u_alpha);\n}\n" : "precision highp float;\nvarying vec2 v_texCoord;\nuniform sampler2D u_image;\nuniform float u_alpha;\nvoid main() {\n    vec4 c = texture2D(u_image, v_texCoord);\n    gl_FragColor = vec4(c.rgb * u_alpha, c.a * u_alpha);\n}\n";
    }
    ['we']() {
      let val3 = this.gl;
      val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_WRAP_S, val3.CLAMP_TO_EDGE), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_WRAP_T, val3.CLAMP_TO_EDGE), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_MIN_FILTER, val3.LINEAR), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_MAG_FILTER, val3.LINEAR);
    }
    ['Ue'](a, b) {
      let val3 = this.gl,
        createShader = val3.createShader(a);
      if (val3.shaderSource(createShader, b), val3.compileShader(createShader), !val3.getShaderParameter(createShader, val3.COMPILE_STATUS)) {
        let getShaderInfoLog = val3.getShaderInfoLog(createShader);
        throw val3.deleteShader(createShader), new Error(getShaderInfoLog.split('\x0a')[0]);
      }
      return createShader;
    }
    ['K'](a, b) {
      let val3 = this.gl,
        ue = this.Ue(val3.VERTEX_SHADER, a),
        ue2 = this.Ue(val3.FRAGMENT_SHADER, b),
        createProgram = val3.createProgram();
      if (val3.attachShader(createProgram, ue), val3.attachShader(createProgram, ue2), val3.linkProgram(createProgram), val3.deleteShader(ue), val3.deleteShader(ue2), !val3.getProgramParameter(createProgram, val3.LINK_STATUS)) {
        let getProgramInfoLog = val3.getProgramInfoLog(createProgram);
        throw val3.deleteProgram(createProgram), new Error(getProgramInfoLog.split('\x0a')[0]);
      }
      return createProgram;
    }
    ['J'](a) {
      let val3 = this.gl,
        obj23 = {},
        getProgramParameter = val3.getProgramParameter(a, val3.ACTIVE_UNIFORMS);
      for (let n = 0; n < getProgramParameter; n++) {
        let getActiveUniform = val3.getActiveUniform(a, n);
        getActiveUniform && (obj23[getActiveUniform.name.replace(/\[0\]$/, '')] = val3.getUniformLocation(a, getActiveUniform.name));
      }
      return obj23;
    }
    ['Z'](a) {
      let val3 = this.gl;
      return {
        a_position: val3.getAttribLocation(a, "a_position"),
        a_texCoord: val3.getAttribLocation(a, "a_texCoord")
      };
    }
    ['E'](a) {
      let val3 = this.gl;
      a.a_position >= 0 && (val3.bindBuffer(val3.ARRAY_BUFFER, this.positionBuffer), val3.enableVertexAttribArray(a.a_position), val3.vertexAttribPointer(a.a_position, 2, val3.FLOAT, false, 0, 0)), a.a_texCoord >= 0 && (val3.bindBuffer(val3.ARRAY_BUFFER, this.texCoordBuffer), val3.enableVertexAttribArray(a.a_texCoord), val3.vertexAttribPointer(a.a_texCoord, 2, val3.FLOAT, false, 0, 0));
    }
    ['F'](a, b, c = '', d = false) {
      let val3 = c + a + 'x' + b,
        get23 = this.targets.get(val3);
      if (get23) return get23.lastFrame = this.R, d || (get23.wantB = true), get23;
      let val4 = this.gl;
      this.i && this.i.targetCreates++;
      let fn8 = () => {
          let createTexture = val4.createTexture();
          val4.bindTexture(val4.TEXTURE_2D, createTexture), val4.texImage2D(val4.TEXTURE_2D, 0, val4.RGBA, a, b, 0, val4.RGBA, val4.UNSIGNED_BYTE, null), this.we();
          let createFramebuffer = val4.createFramebuffer();
          return val4.bindFramebuffer(val4.FRAMEBUFFER, createFramebuffer), val4.framebufferTexture2D(val4.FRAMEBUFFER, val4.COLOR_ATTACHMENT0, val4.TEXTURE_2D, createTexture, 0), {
            tex: createTexture,
            fbo: createFramebuffer
          };
        },
        obj23 = {
          make: fn8,
          w: a,
          h: b,
          wantB: !d,
          lastFrame: this.R,
          a: fn8(),
          ee: null
        };
      return Object.defineProperty(obj23, 'b', {
        enumerable: true,
        configurable: true,
        get() {
          return this.ee || (this.ee = this.make(), this.Et()), this.ee;
        }
      }), obj23.Et = () => {
        let val5 = (1 + (obj23.ee ? 1 : 0)) * a * b * 4,
          val6 = obj23.wt;
        val6 && (val6.targetBytes += val5 - obj23.bytes), obj23.bytes = val5;
      }, obj23.wt = this, obj23.bytes = a * b * 4, val4.bindFramebuffer(val4.FRAMEBUFFER, null), this.targets.set(val3, obj23), this.targetBytes += obj23.bytes, this.targetBytes > this.targetBudget && this.De(), obj23;
    }
    ['De']() {
      if (this.targetBytes <= this.targetBudget) return;
      let val3 = this.gl,
        sort2 = [...this.targets.keys()].filter(a => this.targets.get(a).lastFrame !== this.R).sort((a, b) => this.targets.get(a).lastFrame - this.targets.get(b).lastFrame);
      for (let val4 of sort2) {
        if (this.targetBytes <= this.targetBudget) break;
        let get23 = this.targets.get(val4);
        for (let val5 of [get23.a, get23.ee]) val5 && (val3.deleteTexture(val5.tex), val3.deleteFramebuffer(val5.fbo));
        this.targets.delete(val4), this.targetBytes -= get23.bytes;
      }
    }
    ['Tt']() {
      let val3 = this.gl;
      for (let val4 of this.targets.values()) for (let val5 of [val4.a, val4.ee]) val5 && (val3.deleteTexture(val5.tex), val3.deleteFramebuffer(val5.fbo));
      this.targets.clear(), this.targetBytes = 0;
    }
    ["setScene"](a) {
      if (a) get2(a);
      this.scene = a, this.autoSizeScale = n2(a), this.sizeScale = this.autoSizeScale, this.log("[SCENE] Satuan ukuran layer: x" + this.sizeScale + (this.sizeScale === 2 ? " (AM menyimpan size dalam satuan proxy 1/2)" : '')), this.setResolution(this.workHeight);
    }
    ["setResolution"](a) {
      this.workHeight = Math.max(180, Math.round(a)), this.workWidth = this.scene ? Math.max(2, Math.round(this.scene.width / this.scene.height * this.workHeight)) : this.workHeight, this.canvas.width = this.workWidth, this.canvas.height = this.workHeight, this.baseWidth = this.workWidth, this.baseHeight = this.workHeight, this.Oe(), this.log("[SCENE] Resolusi render: " + this.workWidth + 'x' + this.workHeight);
    }
    ['Oe']() {
      let max5 = Math.max(0, this.overscan || 0);
      this.padX = max5 > 0 ? Math.round(this.baseWidth * max5) : 0, this.padY = max5 > 0 ? Math.round(this.baseHeight * max5) : 0, this.surfWidth = this.baseWidth + 2 * this.padX, this.surfHeight = this.baseHeight + 2 * this.padY, this.raster.width = this.surfWidth, this.raster.height = this.surfHeight, this.targets && this.Tt(), this.rasterCache = new Map(), this.rasterCache.set(this.surfWidth + 'x' + this.surfHeight, {
        canvas: this.raster,
        ctx: this.rasterCtx
      }), this.O = {
        origin: [-this.padX / this.baseWidth, -this.padY / this.baseHeight],
        size: [this.surfWidth / this.baseWidth, this.surfHeight / this.baseHeight]
      }, this.P = null, this.Ee = null;
    }
    ['Mt']() {
      let val3 = this.scene,
        val4 = this.hiddenLayers ? this.hiddenLayers.size : 0;
      (this.He !== val3 || this.St !== val4 || this.At !== this.ye) && (this.He = val3, this.St = val4, this.At = this.ye, this.Ft = this.Ct(val3));
      let val5 = this.Ft;
      val5 !== this.overscan && (this.overscan = val5, this.Oe(), this.log("[SCENE] Overscan " + (val5 ? Math.round(val5 * 100) + '%' : "mati") + ": permukaan " + this.surfWidth + 'x' + this.surfHeight));
    }
    ['Ct'](a) {
      let n = 0;
      for (let val4 of a.layers) {
        if (this.hiddenLayers && this.hiddenLayers.has(val4.id)) continue;
        let oe2 = this.oe(val4);
        if (!(oe2 > 0)) continue;
        let fe2 = this.fe(val4, this.se(val4, a)),
          max5 = Math.max(fe2[0] / this.baseWidth, fe2[1] / this.baseHeight, 0.5);
        n = Math.max(n, oe2 * max5);
      }
      let val3 = this.u;
      return val3 && val3.overdrawCap < this.overscanMax ? Math.min(this.overscanMax, val3.overdrawCap, Math.ceil(n * 20) / 20) : Math.min(this.overscanMax, Math.ceil(n * 20) / 20);
    }
    ["setImages"](a) {
      this.images = a;
      let set = new Set();
      for (let val3 of a.values()) !val3 || val3.tagName !== "VIDEO" || (set.add(val3), this.attachVideoElement(val3));
      for (let val3 of [...this.ie]) set.has(val3) || this.detachVideoElement(val3);
      for (let [val3, val4] of [...this.videoTextures]) if (!set.has(val3)) {
        if (typeof this.gl.deleteTexture == "function") try {
          this.gl.deleteTexture(val4.tex);
        } catch {}
        this.videoTextures.delete(val3);
      }
    }
    ["attachVideoElement"](a) {
      if (!a || a.tagName !== "VIDEO" || (this.ie.add(a), typeof a.requestVideoFrameCallback != "function")) return;
      let get23 = this.j.get(a);
      get23 || (get23 = {
        active: true,
        id: 0
      }, this.j.set(a, get23)), get23.id || this.ze(a, get23);
    }
    ['ze'](a, b) {
      if (b.active) try {
        b.id = a.requestVideoFrameCallback((a2, b2) => {
          if (b.active) {
            if (b.id = 0, this.videoFramePending = true, this.videoFramesSeen++, !a.paused && b2 && Number.isFinite(b2.mediaTime)) {
              let val3 = a.Lt;
              if (Number.isFinite(val3) && b2.mediaTime > val3) {
                let val4 = b2.mediaTime - val3;
                if (val4 > 0.001 && val4 < 1) {
                  let val5 = a.Ve;
                  a.Ve = Number.isFinite(val5) && val5 > 0 ? Math.min(val5, val4) : val4;
                }
              }
              a.Lt = b2.mediaTime;
            }
            a.paused || this.ze(a, b);
          }
        });
      } catch {
        b.active = false, this.j.delete(a);
      }
    }
    ['Te'](a) {
      let get23 = this.j.get(a);
      if (get23) {
        if (typeof a.cancelVideoFrameCallback == "function" && get23.id) try {
          a.cancelVideoFrameCallback(get23.id);
        } catch {}
        get23.id = 0;
      }
    }
    ["detachVideoElement"](a) {
      this.ie.delete(a);
      let get23 = this.j.get(a);
      if (get23 && (get23.active = false, this.j.delete(a), typeof a.cancelVideoFrameCallback == "function" && get23.id)) try {
        a.cancelVideoFrameCallback(get23.id);
      } catch {}
    }
    ["consumeVideoFrame"]() {
      let val3 = this.videoFramePending;
      return this.videoFramePending = false, val3;
    }
    ["setMediaMode"](a) {
      this.mediaMode = a === "export" ? "export" : "preview";
    }
    ['Xe']() {
      let set = new Set();
      for (let val3 of this.images.values()) val3 && val3.tagName === "VIDEO" && set.add(val3);
      return set;
    }
    ['me'](a) {
      let val3 = a.fillVideo || a.fillImage;
      return this.images.get(val3) || a.fillVideo && this.images.get(a.fillVideo) || a.fillImage && this.images.get(a.fillImage) || void 0;
    }
    ['Ge'](a) {
      let set = new Set(),
        fn8 = (a2, b) => {
          if (!(!a2 || !a2.layers)) for (let val3 of a2.layers) {
            if (val3.tag === "embedScene" && val3.scene) {
              fn8(val3.scene, b - val3.startTime);
              continue;
            }
            if (val3.fillType !== "media") continue;
            let me2 = this.me(val3);
            if (!me2 || me2.tagName !== "VIDEO" || val3.hidden || val3.re || this.hiddenLayers && this.hiddenLayers.has(val3.id)) continue;
            let x = this.X(val3, b);
            x !== null && (build(val3.transform.opacity, x) <= 0.002 || this.We(val3, (b - val3.startTime) / 1000) <= 0.002 || set.add(me2));
          }
        };
      return fn8(this.scene, a), set;
    }
    ['$t'](a) {
      if (this.ie.size === 0) {
        this.stats.videoAudioOnly = 0;
        return;
      }
      let ge2 = this.Ge(a),
        n = 0;
      for (let val3 of this.ie) {
        if (ge2.has(val3)) {
          this.attachVideoElement(val3);
          continue;
        }
        this.Te(val3), n++;
      }
      this.stats.videoAudioOnly = n;
    }
    ["playMedia"](a = 1) {
      this.mediaPlaying = true, this.mediaRate = Math.max(0.0625, Math.min(16, Number(a) || 1));
      let ge2 = this.Ge(this.timeMs);
      for (let val3 of this.Xe()) {
        val3.je = null, val3.Re = void 0, ge2.has(val3) ? this.attachVideoElement(val3) : this.Te(val3);
        try {
          val3.playbackRate = this.mediaRate, val3.paused && val3.play().catch(() => {});
        } catch {}
      }
    }
    ["pauseMedia"]() {
      this.mediaPlaying = false;
      for (let val3 of this.Xe()) {
        this.Te(val3);
        try {
          val3.pause();
        } catch {}
      }
    }
    ['Rt'](a) {
      let arr2 = [],
        fn8 = (a2, b) => {
          if (!(!a2 || !a2.layers)) for (let val3 of a2.layers) {
            if (val3.hidden || val3.re || this.hiddenLayers && this.hiddenLayers.has(val3.id)) continue;
            let x = this.X(val3, b);
            if (x === null) continue;
            let val4 = b - val3.startTime;
            if (val3.tag === "embedScene" && val3.scene) {
              fn8(val3.scene, val4);
              continue;
            }
            if (val3.fillType !== "media") continue;
            let me2 = this.me(val3);
            if (!me2 || me2.tagName !== "VIDEO" || build(val3.transform.opacity, x) <= 0.002) continue;
            let res5 = max2(val3, val4, me2.duration);
            res5 !== null && arr2.push({
              layer: val3,
              video: me2,
              targetSec: res5
            });
          }
        };
      return fn8(this.scene, a), arr2;
    }
    ['It'](a, b) {
      let val3 = a.je;
      if (val3 == null) return false;
      if (Math.abs(b - val3) < 0.002) return true;
      if (b < val3) return false;
      let val4 = a.Re,
        val5 = a.Ve;
      return !Number.isFinite(val4) || !Number.isFinite(val5) || val5 <= 0 ? Math.abs(b - val3) < 0.004 : val4 > b + 0.000001 ? false : b < val4 + val5 - 0.002;
    }
    async ["prepareMedia"](a) {
      let rt2 = this.Rt(a);
      if (!rt2.length) return 0;
      let map = new Map();
      for (let {
        video: val3,
        targetSec: val4
      } of rt2) map.set(val3, val4);
      let n = 0;
      return await Promise.all([...map].map(async ([a2, a3]) => {
        await process6(a2), !(!a2 || a2.readyState < 2) && (this.It(a2, a3) || flag(a2, a3) && (n++, await render4(a2, a3), a2.je = a3));
      })), n;
    }
    async ["loadEffectLibrary"](a, b) {
      this.programs.clear(), this.failedEffects.clear(), this.He = null, this.xe = new WeakMap();
      let n = 0;
      for (let val3 of a) if (!this.programs.has(val3)) try {
        let val4 = await b(val3);
        this.programs.set(val3, {
          ...this.Pt(val4),
          definition: val4
        }), n++;
      } catch (val4) {
        this.failedEffects.add(val3), this.log("[SCENE] Efek " + val3 + " dilewati: " + String(val4.message).split('\x0a')[0]);
      }
      this.log("[SCENE] " + n + " program efek siap, " + this.failedEffects.size + " efek dilewati.");
    }
    async ["loadEffect"](id, b) {
      if (!id) return false;
      if (this.programs.has(id)) return true;
      try {
        let fetcher = b || _effectFetcher;
        let val4 = await fetcher(id);
        if (!val4) return false;
        this.programs.set(id, {
          ...this.Pt(val4),
          definition: val4
        });
        return true;
      } catch (val4) {
        this.failedEffects.add(id);
        this.log("[SCENE] Efek " + id + " dilewati: " + String(val4.message).split('\x0a')[0]);
        return false;
      }
    }
    async ["loadShapeLibrary"](a, b) {
      this.shapeDefs.clear();
      let n = 0;
      for (let val3 of a) if (!(!val3 || val3[0] !== '.') && !this.shapeDefs.has(val3)) try {
        let val4 = await b(val3);
        if (!val4) continue;
        this.shapeDefs.set(val3, obj10(val4)), n++;
      } catch (val4) {
        this.log("[SCENE] Bentuk " + val3 + " dilewati: " + String(val4.message).split('\x0a')[0]);
      }
      this.log("[SCENE] " + n + " bentuk bawaan siap.");
    }
    ['Pt'](a) {
      let val3 = a.shaders && a.shaders.length ? a.shaders : a.shader ? [a.shader] : [],
        val4 = a.script && a.script.code ? compileScriptEffect(a, this.log) : null;
      if (val3.length) {
        let obj23 = {
            webglVersion: this.webglVersion
          },
          map = new Map(),
          arr2 = [];
        for (let val5 of val3) {
          let res5 = String(val5.group);
          if (map.has(res5)) continue;
          let obj24 = {
            ...a,
            shader: val5
          };
          try {
            let res6 = buildVertexShaderSource(obj24, () => {}, obj23),
              res7 = buildFragmentShaderSource(obj24, () => {}, obj23),
              k = this.K(res6, res7);
            map.set(res5, {
              program: k,
              canDiscard: /\bdiscard\b/.test(res7),
              uniforms: this.J(k),
              attribs: this.Z(k),
              uniformNames: buildParamNameMap(obj24),
              definition: obj24
            }), arr2.push(res5);
          } catch (val6) {
            this.log("[SCENE] Shader group " + res5 + " dari " + a.id + " dilewati: " + String(val6.message).split('\x0a')[0]);
          }
        }
        if (!map.size) throw new Error("semua shader group gagal dikompilasi.");
        return {
          ...map.get(arr2[0]),
          programsByGroup: map,
          groupOrder: arr2,
          animator: val4
        };
      }
      if (val4) {
        let k = this.K(this.de(), this.Ne());
        return {
          program: k,
          uniforms: this.J(k),
          attribs: this.Z(k),
          uniformNames: new Map(),
          programsByGroup: null,
          groupOrder: [],
          animator: val4
        };
      }
      // Efek native bawaan Alight Motion (mis. text-transform, drawing-progress, timequant, repeat, text-spacing)
      let k = this.K(this.de(), this.Ne());
      return {
        program: k,
        uniforms: this.J(k),
        attribs: this.Z(k),
        uniformNames: new Map(),
        programsByGroup: null,
        groupOrder: [],
        animator: null,
        isNative: true,
        definition: a
      };
    }
    ['_t'](a, b, c, d, arg, arg2, arg3, arg4) {
      if (!b) {
        a.fillStyle = "rgba(70,70,90,0.6)", a.fillRect(c, d, arg, arg2);
        return;
      }
      if (b.tagName === "VIDEO" && b.readyState < 2) return;
      let val3 = b.videoWidth || b.naturalWidth || b.width || 1,
        val4 = b.videoHeight || b.naturalHeight || b.height || 1,
        res5 = update4(arg4, val3, val4);
      if (res5) {
        let {
          dw: res7,
          dh: res8
        } = obj13(res5, val3, val4, arg, arg2, arg3);
        a.save(), a.beginPath(), a.rect(c, d, arg, arg2), a.clip(), a.translate(c + arg / 2, d + arg2 / 2), a.rotate(res5 * Math.PI / 180), a.drawImage(b, 0, 0, val3, val4, -res7 / 2, -res8 / 2, res7, res8), a.restore();
        return;
      }
      if (arg3 === "stretch") {
        a.drawImage(b, c, d, arg, arg2);
        return;
      }
      let res6 = obj14(arg3, val3, val4, arg, arg2);
      a.drawImage(b, res6.sx, res6.sy, res6.sw, res6.sh, c, d, arg, arg2);
    }
    ['Me'](a, b, c, d, arg) {
      let val3 = b.shapeType || ".rect",
        get23 = this.shapeDefs.get(val3);
      if (get23) {
        let val4 = b.he || 0,
          val5 = val4 > 0 ? (b.B || 0) / val4 : 0,
          val6 = null;
        try {
          val6 = get23.getPath(ref9(get23, b, val5));
        } catch {
          val6 = null;
        }
        if (val6 && val6.length) {
          let val7 = this.workHeight / (b.N || this.scene).height;
          this.$(a, ref10(val6), val7);
          return;
        }
      }
      if (a.beginPath(), val3 === ".circle" || val3 === ".ellipse") a.ellipse(0, 0, Math.max(0.5, c / 2), Math.max(0.5, d / 2), 0, 0, Math.PI * 2);else {
        if (val3 === ".pie") {
          let val4 = b.B !== void 0 ? b.B / Math.max(1, b.he || 1000) : 0,
            val5 = b.startAngle ? build(b.startAngle, val4) : 0,
            val6 = b.endAngle ? build(b.endAngle, val4) : 360,
            val7 = val5 * Math.PI / 180,
            val8 = val6 * Math.PI / 180,
            max5 = Math.max(0.5, c / 2),
            max6 = Math.max(0.5, d / 2);
          a.moveTo(0, 0), a.ellipse(0, 0, max5, max6, 0, val7, val8, false), a.closePath();
        } else {
          if (val3 === ".roundrect" && arg > 0.5) {
            let min = Math.min(arg, Math.min(c, d) / 2),
              val4 = -c / 2,
              val5 = -d / 2;
            a.moveTo(val4 + min, val5), a.lineTo(val4 + c - min, val5), a.arcTo(val4 + c, val5, val4 + c, val5 + min, min), a.lineTo(val4 + c, val5 + d - min), a.arcTo(val4 + c, val5 + d, val4 + c - min, val5 + d, min), a.lineTo(val4 + min, val5 + d), a.arcTo(val4, val5 + d, val4, val5 + d - min, min), a.lineTo(val4, val5 + min), a.arcTo(val4, val5, val4 + min, val5, min), a.closePath();
          } else a.rect(-c / 2, -d / 2, c, d);
        }
      }
    }
    ['fe'](a, b) {
      let val3 = this.workHeight / (a.N || this.scene).height;
      return qi[0] = Math.max(1, Math.round(b[0] * val3)), qi[1] = Math.max(1, Math.round(b[1] * val3)), qi;
    }
    ['Bt'](a, b) {
      let val3 = a + 'x' + b,
        get23 = this.rasterCache.get(val3);
      if (!get23) {
        let canvasEl = document.createElement("canvas");
        canvasEl.width = a, canvasEl.height = b, get23 = {
          canvas: canvasEl,
          ctx: canvasEl.getContext('2d')
        }, this.rasterCache.set(val3, get23);
      }
      return get23;
    }
    ['$'](a, b, c) {
      a.beginPath();
      for (let val3 of b) val3[0] === 'M' ? a.moveTo(val3[1] * c, val3[2] * c) : val3[0] === 'L' ? a.lineTo(val3[1] * c, val3[2] * c) : val3[0] === 'C' ? a.bezierCurveTo(val3[1] * c, val3[2] * c, val3[3] * c, val3[4] * c, val3[5] * c, val3[6] * c) : val3[0] === 'Z' && a.closePath();
    }
    ['Nt'](a, b, c) {
      let val3 = a.path.bounds,
        val4 = a.path.commands,
        max5 = Math.max(0.5, val3.w * c),
        max6 = Math.max(0.5, val3.h * c);
      if (b.save(), b.translate(-val3.cx * c, -val3.cy * c), this.Ut(a, b, val4, c), a.fillType === "media") this.Dt(a, b, val4, c, max5, max6);else {
        if (a.fillType !== "none") {
          let val7 = a.gradient;
          if (this.$(b, val4, c), a.fillType === "gradient" && val7) {
            let val8 = Math.max(0.001, val3.hx) * c,
              val9 = Math.max(0.001, val3.hy) * c,
              val10 = -val8 + (val7.start[0] || 0) * 2 * val8,
              val11 = -val9 + (val7.start[1] || 0) * 2 * val9,
              val12 = -val8 + (val7.end[0] === void 0 ? 1 : val7.end[0]) * 2 * val8,
              val13 = -val9 + (val7.end[1] === void 0 ? 0 : val7.end[1]) * 2 * val9,
              val14 = val7.type === "radial" ? b.createRadialGradient(val10, val11, 0, val10, val11, Math.max(0.001, Math.hypot(val12 - val10, val13 - val11))) : b.createLinearGradient(val10, val11, val12, val13);
            if (val7.stops && val7.stops.length > 0) {
              for (let val15 of val7.stops) val14.addColorStop(Math.max(0, Math.min(1, val15.t)), handle5(val15.color));
            } else val14.addColorStop(0, handle5(val7.startColor)), val14.addColorStop(1, handle5(val7.endColor));
            b.fillStyle = val14;
          } else b.fillStyle = handle5(a.fillColor);
          b.fill();
        }
      }
      let isStrokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
      let sWidth = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
      if (isStrokeOn && sWidth > 0) {
        let sColor = a.strokeColor ? (typeof a.strokeColor === "string" ? a.strokeColor : handle5(a.strokeColor)) : (a.border && a.border.color ? handle5(a.border.color) : "#ffffff");
        let sPos = a.strokePosition || (a.border ? a.border.direction : "outside");
        let sCap = a.strokeCap === "square" ? "square" : a.strokeCap === "butt" ? "butt" : "round";
        let sJoin = a.strokeJoin === "bevel" ? "bevel" : a.strokeJoin === "miter" ? "miter" : "round";
        this.qe(b, val4, c, sWidth, sColor, sPos, sCap, sJoin);
      }
      let val6 = a.pathStroke;
      if (val6 && val6.enabled && val6.size > 0) {
        let val7 = val6.cap === "square" ? "square" : val6.cap === "butt" ? "butt" : "round";
        let val8 = val6.join === "bevel" ? "bevel" : val6.join === "miter" ? "miter" : "round";
        this.qe(b, val4, c, val6.size, handle5(val6.color), val6.direction, val7, val8);
      }
      b.restore();
    }
    ['Dt'](a, b, c, d, arg, arg2) {
      let me2 = this.me(a),
        flag3 = false;
      if (me2) {
        this.Ot(a, me2);
        let val3 = me2.videoWidth || me2.naturalWidth || me2.width || 0,
          val4 = me2.videoHeight || me2.naturalHeight || me2.height || 0;
        if (!(me2.tagName === "VIDEO" && me2.readyState < 2) && val3 > 0 && val4 > 0) {
          let res5 = update4(a, val3, val4),
            {
              dw: res6,
              dh: res7
            } = obj13(res5, val3, val4, arg, arg2, a.mediaFillMode);
          b.save(), this.$(b, c, d), b.clip(), res5 && b.rotate(res5 * Math.PI / 180), b.drawImage(me2, 0, 0, val3, val4, -res6 / 2, -res7 / 2, res6, res7), b.restore(), flag3 = true;
        }
      }
      flag3 || (b.save(), this.$(b, c, d), b.fillStyle = handle5(a.fillColor), b.fill(), b.restore());
    }
    ['Ot'](a, b) {
      if (!b || b.tagName !== "VIDEO" || this.mediaMode === "export") return;
      let val3 = a.B !== void 0 ? a.B : 0,
        res5 = max2(a, val3, b.duration);
      if (res5 !== null) {
        if (Math.abs(b.currentTime - res5) > (this.mediaPlaying ? 0.3 : 0.02)) try {
          b.currentTime = res5;
        } catch {}
        if (this.mediaPlaying && b.paused && b.readyState >= 2) try {
          b.play().catch(() => {});
        } catch {}
      }
    }
    ['Ut'](a, b, c, d) {
      let isShad = a.shadowEnabled !== undefined ? !!a.shadowEnabled : !!(a.shadow && a.shadow.enabled !== false);
      let sRad = a.shadowRadius !== undefined ? Number(a.shadowRadius) : (a.shadow ? Number(a.shadow.size) : 0);
      let sOffX = a.shadowX !== undefined ? Number(a.shadowX) : (a.shadow && a.shadow.offset ? a.shadow.offset[0] : 0);
      let sOffY = a.shadowY !== undefined ? Number(a.shadowY) : (a.shadow && a.shadow.offset ? a.shadow.offset[1] : 0);
      if (!isShad || (sRad <= 0 && sOffX === 0 && sOffY === 0)) return;
      let ht2 = this.Ht(),
        val4 = b.getTransform ? b.getTransform() : null;
      ht2.setTransform(val4 ? val4.a : 1, val4 ? val4.b : 0, val4 ? val4.c : 0, val4 ? val4.d : 1, val4 ? val4.e : 0, val4 ? val4.f : 0);
      let val5 = sOffX,
        val6 = sOffY,
        val7 = val4 ? Math.abs(val4.a * val4.d - val4.b * val4.c) : 1,
        val8 = d * (Math.sqrt(val7) || 1);
      let shColArr = a.shadowColor ? (typeof a.shadowColor === "string" ? parseHexColor(a.shadowColor) : a.shadowColor) : (a.shadow && a.shadow.color ? a.shadow.color : [0, 0, 0, 1]);
      let shAlpha = a.shadowAlpha !== undefined ? Number(a.shadowAlpha) / 100 : (a.shadow && a.shadow.color ? a.shadow.color[3] : 0.6);
      let shColorStr = `rgba(${Math.round(shColArr[0] * 255)}, ${Math.round(shColArr[1] * 255)}, ${Math.round(shColArr[2] * 255)}, ${(shColArr[3] !== undefined ? shColArr[3] : 1) * shAlpha})`;
      ht2.shadowColor = shColorStr, ht2.shadowBlur = sRad * val8, ht2.shadowOffsetX = val4 ? d * (val4.a * val5 + val4.c * val6) : val5 * d, ht2.shadowOffsetY = val4 ? d * (val4.b * val5 + val4.d * val6) : val6 * d, ht2.fillStyle = "#000", ht2.globalCompositeOperation = "source-over", this.$(ht2, c, d), ht2.fill(), ht2.shadowColor = "rgba(0,0,0,0)", ht2.shadowBlur = 0, ht2.shadowOffsetX = 0, ht2.shadowOffsetY = 0, ht2.globalCompositeOperation = "destination-out", this.$(ht2, c, d), ht2.fill(), ht2.globalCompositeOperation = "source-over", b.save(), b.setTransform(1, 0, 0, 1, 0, 0), b.drawImage(this.P, 0, 0), b.restore();
    }
    ['Ht']() {
      let val3 = this.raster.width,
        val4 = this.raster.height;
      return !this.P || this.P.width !== val3 || this.P.height !== val4 ? (this.P = document.createElement("canvas"), this.P.width = val3, this.P.height = val4, this.Ee = this.P.getContext('2d')) : this.P.width = val3, this.Ee;
    }
    ['qe'](a, b, c, d, arg, arg2, arg3, arg4) {
      let val3 = arg2 || "centered";
      a.save(), a.strokeStyle = arg, a.lineJoin = arg4 || "round", a.lineCap = arg3 || "round", val3 === "inside" ? (this.$(a, b, c), a.clip(), this.$(a, b, c), a.lineWidth = d * c * 2, a.stroke()) : val3 === "outside" ? (this.$(a, b, c), a.rect(-100000, -100000, 100000 * 2, 100000 * 2), a.clip("evenodd"), this.$(a, b, c), a.lineWidth = d * c * 2, a.stroke()) : (this.$(a, b, c), a.lineWidth = d * c, a.stroke()), a.restore();
    }
    ['Ye'](a, b, c) {
      a.moveTo(b[0][0] * c, b[0][1] * c);
      for (let n = 1; n < b.length; n++) a.lineTo(b[n][0] * c, b[n][1] * c);
    }
    ['zt'](a, b) {
      let val3 = this.workHeight / (b.N || this.scene).height,
        val4 = b.strokes || [];
      for (let val5 of val4) {
        let val6 = val5.points;
        if (!(!val6 || !val6.length)) {
          if (a.save(), val5.type === "fill") a.beginPath(), this.Ye(a, val6, val3), a.closePath(), a.fillStyle = handle5(val5.color), a.fill();else {
            if (val5.type === "brush") {
              let val7 = Math.max(0, val5.width) * val3,
                val8 = val6.length;
              a.beginPath();
              for (let n = 0; n < val8; n++) {
                let val9 = val6[n],
                  val10 = val6[n > 0 ? n - 1 : 0],
                  val11 = val6[n < val8 - 1 ? n + 1 : val8 - 1],
                  val12 = val11[0] - val10[0],
                  val13 = val11[1] - val10[1],
                  val14 = Math.hypot(val12, val13) || 1;
                val12 /= val14, val13 /= val14;
                let val15 = val7 * (Number.isFinite(val9[2]) ? val9[2] : 1) / 2,
                  val16 = val9[0] * val3,
                  val17 = val9[1] * val3;
                n === 0 ? a.moveTo(val16 - val13 * val15, val17 + val12 * val15) : a.lineTo(val16 - val13 * val15, val17 + val12 * val15);
              }
              for (let val9 = val8 - 1; val9 >= 0; val9--) {
                let val10 = val6[val9],
                  val11 = val6[val9 > 0 ? val9 - 1 : 0],
                  val12 = val6[val9 < val8 - 1 ? val9 + 1 : val8 - 1],
                  val13 = val12[0] - val11[0],
                  val14 = val12[1] - val11[1],
                  val15 = Math.hypot(val13, val14) || 1;
                val13 /= val15, val14 /= val15;
                let val16 = val7 * (Number.isFinite(val10[2]) ? val10[2] : 1) / 2;
                a.lineTo(val10[0] * val3 + val14 * val16, val10[1] * val3 - val13 * val16);
              }
              a.closePath(), a.fillStyle = handle5(val5.color), a.fill();
            } else a.beginPath(), this.Ye(a, val6, val3), a.strokeStyle = handle5(val5.color), a.lineWidth = Math.max(0.5, val5.width * val3), a.lineJoin = "round", a.lineCap = "round", a.stroke();
          }
          a.restore();
        }
      }
    }
    ["setMediaMode"](a) {
      this.mediaMode = a;
    }
    ['Vt'](a, b, c, d, arg, arg2) {
      if (!this.directVideoEnabled || this.mediaMode === "export" || get5(a) || this.Y > 0 || arg || !b || b.tagName !== "VIDEO" || b.readyState < 2) return null;
      let val3 = b.videoWidth,
        val4 = b.videoHeight;
      if (!(val3 > 0) || !(val4 > 0) || typeof arg2.getTransform != "function") return null;
      let res5 = obj14(a.mediaFillMode, val3, val4, c, d);
      if (!(res5.sw > 0) || !(res5.sh > 0)) return null;
      let val5;
      try {
        val5 = arg2.getTransform();
      } catch {
        return null;
      }
      if (!val5 || !Number.isFinite(val5.a) || !Number.isFinite(val5.b) || !Number.isFinite(val5.c) || !Number.isFinite(val5.d) || !Number.isFinite(val5.e) || !Number.isFinite(val5.f)) return null;
      let val6;
      try {
        val6 = this.Xt(b);
      } catch (val7) {
        return this.Ke(val7), null;
      }
      return val6 ? {
        video: b,
        tex: val6.tex,
        iw: val3,
        ih: val4,
        w: c,
        h: d,
        src: [res5.sx, res5.sy, res5.sw, res5.sh],
        m: [val5.a, val5.b, val5.c, val5.d, val5.e, val5.f]
      } : null;
    }
    ['Xt'](a) {
      let val3 = this.gl,
        val4 = a.videoWidth,
        val5 = a.videoHeight,
        gt2 = this.Gt(a),
        val6 = this.videoTextures.get(a) || {
          tex: val3.createTexture(),
          w: 0,
          h: 0,
          key: '',
          allocated: false
        };
      if (val6.key === gt2 && val6.w === val4 && val6.h === val5) return this.videoTextures.set(a, val6), this.stats.videoReuses++, val6;
      this.videoTextures.set(a, val6), val3.activeTexture(val3.TEXTURE0), val3.bindTexture(val3.TEXTURE_2D, val6.tex), val3.pixelStorei(val3.UNPACK_FLIP_Y_WEBGL, false), val3.pixelStorei(val3.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      try {
        val6.allocated && val6.w === val4 && val6.h === val5 ? val3.texSubImage2D(val3.TEXTURE_2D, 0, 0, 0, val3.RGBA, val3.UNSIGNED_BYTE, a) : val3.texImage2D(val3.TEXTURE_2D, 0, val3.RGBA, val3.RGBA, val3.UNSIGNED_BYTE, a);
      } finally {
        val3.pixelStorei(val3.UNPACK_FLIP_Y_WEBGL, false), val3.pixelStorei(val3.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      }
      return this.we(), val6.w = val4, val6.h = val5, val6.key = gt2, val6.allocated = true, this.stats.videoUploads++, val6;
    }
    ['Gt'](a) {
      let val3 = -1;
      if (typeof a.getVideoPlaybackQuality == "function") try {
        let getVideoPlaybackQuality = a.getVideoPlaybackQuality();
        getVideoPlaybackQuality && typeof getVideoPlaybackQuality.totalVideoFrames == "number" && (val3 = getVideoPlaybackQuality.totalVideoFrames);
      } catch {}
      val3 < 0 && typeof a.webkitDecodedFrameCount == "number" && (val3 = a.webkitDecodedFrameCount);
      let val4 = Number.isFinite(a.currentTime) ? a.currentTime : 0;
      return val3 + '@' + val4.toFixed(4) + '@' + a.videoWidth + 'x' + a.videoHeight;
    }
    ['Wt'](a, b, c, d, arg, arg2, arg3) {
      let val3 = this.gl,
        val4 = this.bt;
      val4[0] = b[0] * c / arg2, val4[1] = -b[1] * c / arg3, val4[2] = 0, val4[3] = -b[2] * d / arg2, val4[4] = b[3] * d / arg3, val4[5] = 0, val4[6] = 2 * b[4] / arg2 - 1, val4[7] = 1 - 2 * b[5] / arg3, val4[8] = 1, val3.bindFramebuffer(val3.FRAMEBUFFER, arg.fbo), val3.viewport(0, 0, arg2, arg3), val3.disable(val3.BLEND);
      let val5 = null;
      if (typeof val3.getParameter == "function" && val3.COLOR_CLEAR_VALUE !== void 0) try {
        val5 = val3.getParameter(val3.COLOR_CLEAR_VALUE);
      } catch {
        val5 = null;
      }
      val3.clearColor(0, 0, 0, 0), val3.clear(val3.COLOR_BUFFER_BIT), val5 && val3.clearColor(val5[0], val5[1], val5[2], val5[3]), val3.useProgram(this.blitProgram), this.E(this.blitAttribs), val3.activeTexture(val3.TEXTURE0), val3.bindTexture(val3.TEXTURE_2D, a), this.blitUniforms.u_image && val3.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && val3.uniform1f(this.blitUniforms.u_alpha, 1), this.blitUniforms.u_transform && val3.uniformMatrix3fv(this.blitUniforms.u_transform, false, val4), val3.drawArrays(val3.TRIANGLES, 0, 6);
    }
    ['jt']() {
      if (this.Qe !== void 0) return this.Qe;
      let val3 = this.webglVersion >= 2,
        val4 = val3 ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\n" : "precision highp float;\nvarying vec2 v_texCoord;\n",
        val5 = val3 ? "acFragColor" : "gl_FragColor",
        val6 = val3 ? "texture" : "texture2D",
        val7 = val4 + ("\nuniform sampler2D u_image;\nuniform vec2 u_texel;\nuniform float u_mode;\nuniform float u_bw;\nuniform vec4 u_bc;\nuniform float u_sr;\nuniform vec2 u_so;\nuniform vec4 u_sc;\nuniform float u_useShadow;\nuniform float u_shOut;\nfloat A(vec2 uv) { return " + val6 + "(u_image, uv).a; }\nvoid main() {\n    vec4 c = " + val6 + "(u_image, v_texCoord);\n    vec4 res = c;\n    const float CS = 0.8660254;\n    const float SN = 0.5;\n    if (u_bw > 0.0) {\n        float rd = u_mode < 0.5 ? u_bw : (u_mode > 1.5 ? u_bw * 0.5 : 0.0);\n        float re = u_mode < 0.5 ? 0.0 : (u_mode > 1.5 ? u_bw * 0.5 : u_bw);\n        float dil = c.a;\n        float ero = c.a;\n        for (int i = 1; i <= 6; i++) {\n            float f = float(i) / 6.0;\n            float off = (i - (i / 2) * 2 == 1) ? 0.0 : 0.2617994;\n            vec2 d = vec2(cos(off), sin(off));\n            for (int j = 0; j < 12; j++) {\n                if (rd > 0.0) dil = max(dil, A(v_texCoord + d * (rd * f) * u_texel));\n                if (re > 0.0) ero = min(ero, A(v_texCoord + d * (re * f) * u_texel));\n                d = vec2(d.x * CS - d.y * SN, d.x * SN + d.y * CS);\n            }\n        }\n        float bA = u_mode < 0.5 ? dil : (u_mode < 1.5 ? c.a - ero : dil - ero);\n        bA = clamp(bA, 0.0, 1.0);\n        vec4 bl = vec4(u_bc.rgb * u_bc.a, u_bc.a) * bA;\n        if (u_mode < 0.5) res = res + bl * (1.0 - res.a);\n        else res = bl + res * (1.0 - bl.a);\n    }\n    if (u_useShadow > 0.5) {\n        vec2 base = v_texCoord - u_so;\n        float sig = max(u_sr * 0.5, 0.0001);\n        float acc = A(base) * 0.15;\n        float wsum = 0.15;\n        if (u_sr > 0.5) {\n            for (int i = 1; i <= 6; i++) {\n                float f = float(i) / 6.0;\n                float r = u_sr * f;\n                float wg = exp(-0.5 * (r * r) / (sig * sig)) * f;\n                float off = (i - (i / 2) * 2 == 1) ? 0.0 : 0.2617994;\n                vec2 d = vec2(cos(off), sin(off));\n                for (int j = 0; j < 12; j++) {\n                    acc += A(base + d * r * u_texel) * wg;\n                    wsum += wg;\n                    d = vec2(d.x * CS - d.y * SN, d.x * SN + d.y * CS);\n                }\n            }\n        } else {\n            acc = A(base);\n            wsum = 1.0;\n        }\n        float sA = acc / wsum;\n        if (u_shOut > 0.5) sA *= (1.0 - c.a);\n        vec4 sl = vec4(u_sc.rgb * u_sc.a, u_sc.a) * sA;\n        res = res + sl * (1.0 - res.a);\n    }\n    " + val5 + " = res;\n}\n"),
        val8 = null;
      try {
        let k = this.K(this.de(), val7);
        val8 = {
          program: k,
          uniforms: this.J(k),
          attribs: this.Z(k)
        };
      } catch (val9) {
        this.log("[SCENE] Program border/shadow gagal: " + String(val9.message).split('\x0a')[0]);
      }
      return this.Qe = val8, val8;
    }
    ['qt'](a, b, c, d, arg) {
      const strokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
      let strokeSize = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
      if (a.strokeKeyable && a.strokeKeyable.kfs && a.strokeKeyable.kfs.length) {
        strokeSize = ref3(a.strokeKeyable, this.H !== undefined ? this.H / 1000 : (H / 1000))[0] || 0;
      }
      const strokeColArr = a.strokeColor ? (typeof a.strokeColor === "string" ? parseHexColor(a.strokeColor) : a.strokeColor) : (a.border && a.border.color ? a.border.color : [1, 1, 1, 1]);
      const strokeDir = a.strokePosition || (a.border ? a.border.direction : "outside");

      const shadowOn = a.shadowEnabled !== undefined ? !!a.shadowEnabled : !!(a.shadow && a.shadow.enabled !== false);
      let shadowSize = a.shadowRadius !== undefined ? Number(a.shadowRadius) : (a.shadow ? Number(a.shadow.size) : 0);
      if (a.shadowKeyable && a.shadowKeyable.kfs && a.shadowKeyable.kfs.length) {
        shadowSize = ref3(a.shadowKeyable, this.H !== undefined ? this.H / 1000 : (H / 1000))[0] || 0;
      }
      const shadowAlpha = a.shadowAlpha !== undefined ? Number(a.shadowAlpha) / 100 : (a.shadow && a.shadow.color ? a.shadow.color[3] : 0.6);
      const shadowColArr = a.shadowColor ? (typeof a.shadowColor === "string" ? parseHexColor(a.shadowColor) : a.shadowColor.slice()) : (a.shadow && a.shadow.color ? a.shadow.color.slice() : [0, 0, 0, 1]);
      if (Array.isArray(shadowColArr)) shadowColArr[3] = (shadowColArr[3] !== undefined ? shadowColArr[3] : 1) * shadowAlpha;
      const shadowOff = [
        a.shadowX !== undefined ? Number(a.shadowX) : (a.shadow && a.shadow.offset ? a.shadow.offset[0] : 0),
        a.shadowY !== undefined ? Number(a.shadowY) : (a.shadow && a.shadow.offset ? a.shadow.offset[1] : 0)
      ];

      let val5 = !!(strokeOn && strokeSize > 0 && strokeColArr && strokeColArr[3] > 0.001);
      let val6 = !!(shadowOn && shadowColArr && shadowColArr[3] > 0.001 && (shadowSize > 0 || shadowOff[0] !== 0 || shadowOff[1] !== 0));
      if (!val5 && !val6) return false;
      let jt2 = this.jt();
      if (!jt2) return false;
      let val7 = this.gl,
        val8 = b.m,
        val9 = this.workHeight / (a.N || this.scene).height,
        val10 = val9 * (Math.sqrt(Math.abs(val8[0] * val8[3] - val8[1] * val8[2])) || 1),
        val11 = val5 ? strokeSize * val10 : 0,
        val12 = val6 ? shadowSize * val10 : 0,
        n = 0,
        n3 = 0,
        n4 = 0;
      if (val6) {
        let val23 = shadowOff[0] || 0,
          val24 = shadowOff[1] || 0,
          val25 = val9 * (val8[0] * val23 + val8[2] * val24),
          val26 = val9 * (val8[1] * val23 + val8[3] * val24);
        n = val25 / d, n3 = -val26 / arg, n4 = Math.max(Math.abs(val25), Math.abs(val26));
      }
      let val13 = b.w / 2,
        val14 = b.h / 2,
        val15 = 1 / 0,
        val16 = 1 / 0,
        val17 = -1 / 0,
        val18 = -1 / 0;
      for (let n5 = 0; n5 < 4; n5++) {
        let val23 = n5 & 1 ? val13 : -val13,
          val24 = n5 & 2 ? val14 : -val14,
          val25 = val8[0] * val23 + val8[2] * val24 + val8[4],
          val26 = val8[1] * val23 + val8[3] * val24 + val8[5];
        val25 < val15 && (val15 = val25), val25 > val17 && (val17 = val25), val26 < val16 && (val16 = val26), val26 > val18 && (val18 = val26);
      }
      let val19 = val11 + val12 + n4 + 2,
        max5 = Math.max(0, Math.floor(val15 - val19)),
        min = Math.min(d, Math.ceil(val17 + val19)),
        max6 = Math.max(0, Math.floor(val16 - val19)),
        min2 = Math.min(arg, Math.ceil(val18 + val19));
      if (!(min > max5 && min2 > max6)) return false;
      let val20 = this.Yt || (this.Yt = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1])),
        val21 = val5 ? strokeDir === "inside" ? 1 : strokeDir === "centered" || strokeDir === "center" ? 2 : 0 : 0,
        val22 = jt2.uniforms;
      return val7.enable(val7.SCISSOR_TEST), val7.scissor(max5, arg - min2, min - max5, min2 - max6), val7.disable(val7.BLEND), val7.bindFramebuffer(val7.FRAMEBUFFER, c.b.fbo), val7.viewport(0, 0, d, arg), val7.useProgram(jt2.program), this.E(jt2.attribs), val7.activeTexture(val7.TEXTURE0), val7.bindTexture(val7.TEXTURE_2D, c.a.tex), val22.u_image && val7.uniform1i(val22.u_image, 0), val22.u_transform && val7.uniformMatrix3fv(val22.u_transform, false, val20), val22.u_texel && val7.uniform2f(val22.u_texel, 1 / d, 1 / arg), val22.u_mode && val7.uniform1f(val22.u_mode, val21), val22.u_bw && val7.uniform1f(val22.u_bw, val11), val22.u_bc && val7.uniform4f(val22.u_bc, val5 ? strokeColArr[0] : 0, val5 ? strokeColArr[1] : 0, val5 ? strokeColArr[2] : 0, val5 ? strokeColArr[3] : 0), val22.u_useShadow && val7.uniform1f(val22.u_useShadow, val6 ? 1 : 0), val22.u_sr && val7.uniform1f(val22.u_sr, val12), val22.u_so && val7.uniform2f(val22.u_so, n, n3), val22.u_sc && val7.uniform4f(val22.u_sc, val6 ? shadowColArr[0] : 0, val6 ? shadowColArr[1] : 0, val6 ? shadowColArr[2] : 0, val6 ? shadowColArr[3] : 0), val22.u_shOut && val7.uniform1f(val22.u_shOut, val6 && (a.shadow ? a.shadow.direction === "inside" : false) ? 0 : 1), val7.drawArrays(val7.TRIANGLES, 0, 6), val7.bindFramebuffer(val7.FRAMEBUFFER, c.a.fbo), val7.useProgram(this.blitProgram), this.E(this.blitAttribs), val7.bindTexture(val7.TEXTURE_2D, c.b.tex), this.blitUniforms.u_image && val7.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && val7.uniform1f(this.blitUniforms.u_alpha, 1), this.blitUniforms.u_transform && val7.uniformMatrix3fv(this.blitUniforms.u_transform, false, val20), val7.drawArrays(val7.TRIANGLES, 0, 6), val7.disable(val7.SCISSOR_TEST), this.stats.passes += 2, true;
    }
    ['Kt'](a, b, c, d) {
      let val3 = this.gl,
        val4 = a.m,
        val5 = this.gt;
      val5[0] = 2 * val4[0] / c, val5[1] = -2 * val4[1] / d, val5[2] = 0, val5[3] = 2 * val4[2] / c, val5[4] = -2 * val4[3] / d, val5[5] = 0, val5[6] = 2 * val4[4] / c - 1, val5[7] = 1 - 2 * val4[5] / d, val5[8] = 1;
      let val6 = a.src,
        val7 = val6[0] / a.iw,
        val8 = val6[1] / a.ih,
        val9 = (val6[0] + val6[2]) / a.iw,
        val10 = (val6[1] + val6[3]) / a.ih;
      val3.bindFramebuffer(val3.FRAMEBUFFER, b.fbo), val3.viewport(0, 0, c, d), val3.disable(val3.BLEND);
      let val11 = null;
      if (typeof val3.getParameter == "function" && val3.COLOR_CLEAR_VALUE !== void 0) try {
        val11 = val3.getParameter(val3.COLOR_CLEAR_VALUE);
      } catch {
        val11 = null;
      }
      val3.clearColor(0, 0, 0, 0), val3.clear(val3.COLOR_BUFFER_BIT), val11 && val3.clearColor(val11[0], val11[1], val11[2], val11[3]), val3.useProgram(this.videoProgram), this.E(this.videoAttribs), val3.activeTexture(val3.TEXTURE0), val3.bindTexture(val3.TEXTURE_2D, a.tex);
      let val12 = this.videoUniforms;
      val12.u_image && val3.uniform1i(val12.u_image, 0), val12.u_sizePx && val3.uniform2f(val12.u_sizePx, a.w, a.h), val12.u_uvRect && val3.uniform4f(val12.u_uvRect, val7, val8, val9, val10), val12.u_transform && val3.uniformMatrix3fv(val12.u_transform, false, val5), val3.drawArrays(val3.TRIANGLES, 0, 6), a.video && this.stats.videoPasses++;
    }
    ['Qt'](a) {
      let val3 = this.rasterCtx;
      if (!val3 || !a || !a.video || !a.src || !a.m || a.video.readyState < 2) return;
      let val4 = a.m,
        val5 = a.src;
      val3.save(), val3.setTransform(val4[0], val4[1], val4[2], val4[3], val4[4], val4[5]), val3.globalAlpha = 1, val3.globalCompositeOperation = "source-over", val3.drawImage(a.video, val5[0], val5[1], val5[2], val5[3], -a.w / 2, -a.h / 2, a.w, a.h), val3.restore();
    }
    ['Ke'](a) {
      let val3 = a && a.message ? String(a.message) : String(a);
      if (a && (a.name === "SecurityError" || /security/i.test(val3))) {
        if (!this.directVideoEnabled) return;
        this.directVideoEnabled = false, this.log("[SCENE] Jalur tekstur video dimatikan (" + val3.split('\x0a')[0] + "). Kembali ke raster kanvas 2D.");
        return;
      }
      this.Pe || (this.Pe = true, this.log("[SCENE] Frame video dilewati ke jalur kanvas: " + val3.split('\x0a')[0]));
    }
    ['oe'](a) {
      if (a.Jt === this.R) return a.Zt;
      let n = 0;
      if (a.effects) {
        let val3 = this.u;
        for (let val4 of a.effects) {
          if (val4.disabled || val4.hidden === true || val4.hidden === "true") continue;
          let get23 = this.programs.get(val4.id),
            val5 = get23 && get23.definition;
          if (!val5 || !val5.overdraw || val3 && !process4(val5, val3)) continue;
          let val6 = Number.isFinite(val5.maxOverdraw) ? val5.maxOverdraw : 0;
          val3 && val6 > val3.overdrawCap && (val6 = val3.overdrawCap), val6 > n && (n = val6);
        }
      }
      return a.Jt = this.R, a.Zt = n, n;
    }
    ['applyLayerShadow'](c, a) {
      const isShadowOn = a.shadowEnabled !== undefined ? !!a.shadowEnabled : !!(a.shadow && a.shadow.enabled !== false && (a.shadow.size > 0 || (a.shadow.offset && (a.shadow.offset[0] || a.shadow.offset[1]))));
      const shRad = a.shadowRadius !== undefined ? Number(a.shadowRadius) : (a.shadow ? Number(a.shadow.size) : 0);
      const shX = a.shadowX !== undefined ? Number(a.shadowX) : (a.shadow && a.shadow.offset ? a.shadow.offset[0] : 0);
      const shY = a.shadowY !== undefined ? Number(a.shadowY) : (a.shadow && a.shadow.offset ? a.shadow.offset[1] : 0);
      if (!isShadowOn || (shRad <= 0 && shX === 0 && shY === 0)) return false;

      const sScale = this.workHeight / (a.N || this.scene).height;
      const shAlpha = a.shadowAlpha !== undefined ? Number(a.shadowAlpha) / 100 : (a.shadow && a.shadow.color ? a.shadow.color[3] : 0.6);
      const shCol = a.shadowColor ? (typeof a.shadowColor === "string" ? parseHexColor(a.shadowColor) : a.shadowColor) : (a.shadow && a.shadow.color ? a.shadow.color : [0, 0, 0, 1]);
      const alpha = (shCol[3] !== undefined ? shCol[3] : 1) * Math.max(0, Math.min(1, shAlpha));
      c.shadowColor = `rgba(${Math.round(shCol[0] * 255)}, ${Math.round(shCol[1] * 255)}, ${Math.round(shCol[2] * 255)}, ${alpha.toFixed(3)})`;
      c.shadowBlur = shRad * sScale;
      c.shadowOffsetX = shX * sScale;
      c.shadowOffsetY = shY * sScale;
      return true;
    }
    ['drawLayerStroke'](c, a, val3, val4, val6) {
      const isStrokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
      const sWidth = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
      if (!isStrokeOn || sWidth <= 0) return;
      const sColor = a.strokeColor ? (typeof a.strokeColor === "string" ? a.strokeColor : handle5(a.strokeColor)) : (a.border && a.border.color ? handle5(a.border.color) : "#ffffff");
      const sPos = a.strokePosition || (a.border ? a.border.direction : "outside");
      const sCap = a.strokeCap === "square" ? "square" : a.strokeCap === "butt" ? "butt" : "round";
      const sJoin = a.strokeJoin === "bevel" ? "bevel" : a.strokeJoin === "miter" ? "miter" : "round";
      const sScale = this.workHeight / (a.N || this.scene).height;
      const finalW = sWidth * sScale;

      c.save();
      c.strokeStyle = sColor;
      c.lineCap = sCap;
      c.lineJoin = sJoin;

      const val7 = a.shapeType && a.shapeType !== ".rect" && a.shapeType !== '';
      const drawPath = (ctx) => {
        val7 ? this.Me(ctx, a, val3, val4, val6) : (ctx.beginPath(), ctx.rect(-val3 / 2, -val4 / 2, val3, val4));
      };

      if (sPos === "inside") {
        drawPath(c);
        c.clip();
        drawPath(c);
        c.lineWidth = finalW * 2;
        c.stroke();
      } else if (sPos === "outside") {
        drawPath(c);
        c.rect(-100000, -100000, 200000, 200000);
        c.clip("evenodd");
        drawPath(c);
        c.lineWidth = finalW * 2;
        c.stroke();
      } else {
        drawPath(c);
        c.lineWidth = finalW;
        c.stroke();
      }
      c.restore();
    }
    ['Se'](a, b, c) {
      let fe2 = this.fe(a, b),
        val3 = fe2[0],
        val4 = fe2[1];
      if (a.tag === "embedScene" && a.scene && !this.force2DSubScene) {
        c.save(), c.beginPath(), c.rect(-val3 / 2, -val4 / 2, val3, val4), c.clip(), c.translate(-val3 / 2, -val4 / 2), c.scale(val3 / a.scene.width, val4 / a.scene.height), this.en(a.scene, c, a.scene.width, a.scene.height, a.B, a.he), c.restore();
        return;
      }
      let val5 = a.shapeType || ".rect",
        je2 = this.Je(a),
        val6 = (a.cornerRadius || 0) * (je2[0] > 0 ? val3 / je2[0] : 1),
        val7 = val5 !== ".rect" && val5 !== '';
      if (a.tag === "text") {
        c.save();
        let val13 = a.fillColor || a.color || [1, 1, 1, 1];
        c.fillStyle = typeof val13 === "string" ? val13 : handle5(val13);
        let val14 = this.workHeight / (a.N || this.scene).height,
          val15 = je2[1] > 0 && je2[1] !== 100 ? je2[1] / 18 : 1,
          max5 = Math.max(1, (a.fontSize || 18) * val14 * val15 * 2),
          str = "Roboto",
          str2 = "normal",
          str3 = "normal";
        if (a.font) {
          let replace = a.font.replace(/&amp;/g, '&'),
            match = replace.match(/name=([^&]+)/);
          if (replace.includes("googlefonts") && match) {
            str = decodeURIComponent(match[1]);
            if (typeof document !== 'undefined' && typeof document.querySelector == "function" && !document.querySelector("link[data-font=\"" + str + '\x22]')) {
              let linkEl = document.createElement("link");
              linkEl.rel = "stylesheet", linkEl.dataset.font = str, linkEl.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(str).replace(/%20/g, '+') + ":wght@400;500;700&display=swap", document.head.appendChild(linkEl);
            }
          } else if (replace.includes("imported?name=")) {
            let match2 = replace.match(/name=([^&]+)/);
            if (match2) {
              let res5 = decodeURIComponent(match2[1]),
                replace2 = res5.replace(/\.[^/.]+$/, '');
              this.customFonts && (this.customFonts.has(replace2) || this.customFonts.has(res5)) ? str = this.customFonts.get(replace2) || this.customFonts.get(res5) : str = replace2;
            }
          } else {
            let clean = replace.trim();
            if (clean) {
              this.customFonts && this.customFonts.has(clean) ? str = this.customFonts.get(clean) : str = clean;
              if (typeof document !== 'undefined' && typeof document.querySelector == "function" && !clean.includes("/") && clean !== "Roboto" && clean !== "sans-serif" && !document.querySelector("link[data-font=\"" + clean + '\x22]')) {
                let linkEl = document.createElement("link");
                linkEl.rel = "stylesheet", linkEl.dataset.font = clean, linkEl.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(clean).replace(/%20/g, '+') + ":wght@300;400;500;600;700;800;900&display=swap", document.head.appendChild(linkEl);
              }
            }
          }
          if (replace.includes("weight=")) {
            let match2 = replace.match(/weight=([^&]+)/);
            match2 && (str2 = match2[1]);
          }
          replace.includes("italic=1") && (str3 = "italic");
        }
        let fxSpacing = a.effects && a.effects.find(e => e.id && e.id.includes("textspacing"));
        let letSpacing = a.letterSpacing !== undefined ? a.letterSpacing : (fxSpacing && fxSpacing.params && fxSpacing.params.letterspacing !== undefined ? parseFloat(fxSpacing.params.letterspacing) : 0);
        let lineMul = a.lineSpacing !== undefined ? a.lineSpacing : (fxSpacing && fxSpacing.params && fxSpacing.params.linespacing !== undefined ? parseFloat(fxSpacing.params.linespacing) : 1);
        if (Number.isNaN(letSpacing)) letSpacing = 0;
        if (Number.isNaN(lineMul) || lineMul <= 0) lineMul = 1;

        c.font = str3 + ' ' + str2 + ' ' + max5 + "px \"" + str + "\", \"Roboto\", sans-serif";
        if ('letterSpacing' in c && typeof c.letterSpacing === "string") {
          c.letterSpacing = (letSpacing * max5) + "px";
        }
        let isJustify = a.align === "justify";
        c.textAlign = isJustify ? "left" : (a.align || "center");
        c.textBaseline = "middle";

        this.applyLayerShadow(c, a);
        let parts = (a.textContent || '').split('\x0a'),
          val16 = max5 * 1.2 * lineMul,
          val17 = -(parts.length * val16) / 2 + val16 / 2,
          n = 0;
        a.align === "left" || isJustify ? n = -val3 / 2 : a.align === "right" && (n = val3 / 2);
        for (let n3 = 0; n3 < parts.length; n3++) {
          let lineText = parts[n3];
          if (!lineText) continue;
          let lineY = val17 + n3 * val16;
          if (isJustify && n3 < parts.length - 1 && lineText.includes(' ') && val3 > 0) {
            let words = lineText.split(' ');
            let wordsWidth = 0;
            for (let w of words) wordsWidth += c.measureText(w).width;
            let spaceLeft = val3 - wordsWidth;
            let spaceWidth = words.length > 1 ? spaceLeft / (words.length - 1) : 0;
            let curX = -val3 / 2;
            for (let wIdx = 0; wIdx < words.length; wIdx++) {
              c.fillText(words[wIdx], curX, lineY);
              curX += c.measureText(words[wIdx]).width + spaceWidth;
            }
          } else {
            c.fillText(lineText, n, lineY);
          }
          const isStrokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
          const sWidth = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
          if (isStrokeOn && sWidth > 0) {
            c.save();
            c.shadowColor = "rgba(0,0,0,0)";
            c.shadowBlur = 0;
            c.lineWidth = sWidth * (this.workHeight / (a.N || this.scene).height);
            c.strokeStyle = a.strokeColor ? (typeof a.strokeColor === "string" ? a.strokeColor : handle5(a.strokeColor)) : (a.border && a.border.color ? handle5(a.border.color) : "#ffffff");
            c.lineCap = a.strokeCap === "square" ? "square" : a.strokeCap === "butt" ? "butt" : "round";
            c.lineJoin = a.strokeJoin === "bevel" ? "bevel" : a.strokeJoin === "miter" ? "miter" : "round";
            c.strokeText(lineText, n, lineY);
            c.restore();
          }
        }
        c.restore();
        return;
      }
      if (a.path) {
        this.Nt(a, c, this.workHeight / (a.N || this.scene).height);
        return;
      }
      if (a.tag === "drawing") {
        this.zt(c, a);
        return;
      }
      if (a.fillType === "media") {
        let me2 = this.me(a);
        if (me2 && me2.tagName === "VIDEO" && this.mediaMode !== "export") {
          let val13 = a.B !== void 0 ? a.B : 0,
            res5 = max2(a, val13, me2.duration);
          if (res5 !== null) {
            let val14 = (this.videoDriftMs || 300) / 1000;
            if (Math.abs(me2.currentTime - res5) > (this.mediaPlaying ? val14 : 0.02)) try {
              me2.currentTime = res5;
            } catch {}
            if (this.mediaPlaying && me2.paused && me2.readyState >= 2) try {
              me2.play().catch(() => {});
            } catch {}
          }
        }
        if (!me2) return;
        let vt2 = this.Vt(a, me2, val3, val4, val7, c);
        if (vt2) return vt2;
        c.save(), this.applyLayerShadow(c, a), val7 && (this.Me(c, a, val3, val4, val6), c.clip()), this._t(c, me2, -val3 / 2, -val4 / 2, val3, val4, a.mediaFillMode, a), c.restore();
        this.drawLayerStroke(c, a, val3, val4, val6);
        return;
      }
      if (a.tag === "audio") return;
      if (a.tag === "nullobj") {
        c.save();
        c.strokeStyle = "#00ffa8";
        c.lineWidth = 1.5;
        c.setLineDash([3, 3]);
        c.strokeRect(-26, -26, 52, 52);

        // Center plus crosshair (solid)
        c.setLineDash([]);
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-9, 0); c.lineTo(9, 0);
        c.moveTo(0, -9); c.lineTo(0, 9);
        c.stroke();

        c.fillStyle = "#00ffa8";
        c.font = "bold 10px sans-serif";
        c.textAlign = "center";
        c.fillText(a.label || "Null", 0, 38);
        c.restore();
        return;
      }
      if (a.tag === "camera") {
        if (!this.G) {
          c.save();
          const fov = a.fov || 60;
          const zoom = a.cameraZoom || 400;
          const hw = 26;
          const hh = 18;

          c.fillStyle = "rgba(0, 195, 255, 0.2)";
          c.strokeStyle = "#00c3ff";
          c.lineWidth = 2;
          c.beginPath();
          if (c.roundRect) c.roundRect(-hw, -hh, hw * 2, hh * 2, 4);
          else c.rect(-hw, -hh, hw * 2, hh * 2);
          c.fill();
          c.stroke();

          // Camera lens cone
          c.beginPath();
          c.moveTo(hw, -10);
          c.lineTo(hw + 12, -16);
          c.lineTo(hw + 12, 16);
          c.lineTo(hw, 10);
          c.closePath();
          c.fillStyle = "rgba(0, 195, 255, 0.4)";
          c.fill();
          c.stroke();

          // Lens circle
          c.beginPath();
          c.arc(0, 0, 8, 0, Math.PI * 2);
          c.stroke();

          // Frustum rays and plane
          const halfFovRad = (fov / 2) * Math.PI / 180;
          const frustumLen = Math.min(500, Math.max(80, zoom * 0.6));
          const frustumSpread = frustumLen * Math.tan(halfFovRad);

          c.strokeStyle = "rgba(0, 195, 255, 0.65)";
          c.setLineDash([4, 4]);
          c.lineWidth = 1.5;

          c.beginPath();
          c.moveTo(hw + 12, 0);
          c.lineTo(hw + 12 + frustumLen, -frustumSpread);
          c.moveTo(hw + 12, 0);
          c.lineTo(hw + 12 + frustumLen, frustumSpread);
          c.moveTo(hw + 12 + frustumLen, -frustumSpread);
          c.lineTo(hw + 12 + frustumLen, frustumSpread);
          c.stroke();
          c.setLineDash([]);

          // Camera label
          c.fillStyle = "#00c3ff";
          c.font = "bold 11px sans-serif";
          c.textAlign = "center";
          c.fillText(a.label || "Kamera", 0, hh + 15);
          c.restore();
        }
        return;
      }
      let val8 = -val3 / 2 + (a.gradient && a.gradient.start[0] || 0) * val3,
        val9 = -val4 / 2 + (a.gradient && a.gradient.start[1] || 0) * val4,
        val10 = -val3 / 2 + (a.gradient && a.gradient.end[0] || 1) * val3,
        val11 = -val4 / 2 + (a.gradient && a.gradient.end[1] || 0) * val4;
      if (a.fillType !== "none") {
        if (a.fillType === "gradient" && a.gradient) {
          let val13 = a.gradient,
            val14;
          if (val13.type === "radial") {
            let val15 = (val13.start ? val13.start[0] : 0.5) * val3 - val3 / 2,
              val16 = (val13.start ? val13.start[1] : 0.5) * val4 - val4 / 2,
              val17 = (val13.end ? val13.end[0] : 0.5) * val3 - val3 / 2,
              val18 = (val13.end ? val13.end[1] : 0.5) * val4 - val4 / 2,
              max5 = Math.max(0.001, Math.hypot(val17 - val15, val18 - val16));
            val14 = c.createRadialGradient(val15, val16, 0, val15, val16, max5);
          } else val14 = c.createLinearGradient(val8, val9, val10, val11);
          if (val13.stops && val13.stops.length > 0) {
            for (let val15 of val13.stops) val14.addColorStop(Math.max(0, Math.min(1, val15.t)), handle5(val15.color));
          } else val14.addColorStop(0, handle5(val13.startColor)), val14.addColorStop(1, handle5(val13.endColor));
          c.fillStyle = val14;
        } else c.fillStyle = handle5(a.fillColor);
        c.save(), this.applyLayerShadow(c, a), val7 ? (this.Me(c, a, val3, val4, val6), c.fill()) : c.fillRect(-val3 / 2, -val4 / 2, val3, val4), c.restore();
      }
      this.drawLayerStroke(c, a, val3, val4, val6);
    }
    ['se'](a, b) {
      if (a.tn === this.R && a.nn === a.Ae) return a.an;
      let sn = this.sn(a, b);
      return a.tn = this.R, a.nn = a.Ae, a.an = sn, sn;
    }
    ['Je'](a) {
      return a.Fe && a.Ae === this.R ? a.Fe : a.size && a.size.value || [0, 0];
    }
    ['sn'](a, b) {
      if (a.tag === "embedScene" && a.scene) return [a.scene.width, a.scene.height];
      if (a.path) {
        let val5 = a.path.bounds;
        return [Math.max(1, val5.w), Math.max(1, val5.h)];
      }
      if (a.tag === "drawing") {
        let res5 = obj9(a);
        return [Math.max(1, res5.w), Math.max(1, res5.h)];
      }
      if (a.tag === "text" && a.wrapWidth > 0) {
        let val5 = (a.textContent || '').split('\x0a').length * (a.fontSize || 18) * 1.2;
        return [a.wrapWidth, Math.max(50, val5)];
      }
      let je2 = this.Je(a),
        val3 = this.sizeScale || 1,
        val4 = je2[0] > 0 && je2[1] > 0 ? [je2[0] * val3, je2[1] * val3] : [b.width, b.height];
      return this.mediaScale && this.mediaScale !== 1 && (val4 = [val4[0] * this.mediaScale, val4[1] * this.mediaScale]), val4;
    }
    ['rn'](a, b, c, d, arg) {
      if (!(c > 0) || !(d > 0)) return null;
      let val3 = this.gl,
        val4 = "sub" + this.ae + ':' + (a.id || "scene") + ':',
        val5 = this.F(c, d, val4, true).a,
        obj23 = {
          scene: this.scene,
          sceneTarget: this.sceneTarget,
          surfWidth: this.surfWidth,
          surfHeight: this.surfHeight,
          workWidth: this.workWidth,
          workHeight: this.workHeight,
          padX: this.padX,
          padY: this.padY,
          raster: this.raster,
          rasterCtx: this.rasterCtx,
          cameraActive: this.G,
          cameraMat: this.Ze ? this.Ze : this.Ze = new Float64Array(6),
          level: this.ae,
          subDepth: this.Y
        };
      for (let n = 0; n < 6; n++) obj23.cameraMat[n] = this.k[n];
      let bt2 = this.Bt(c, d);
      this.scene = b, this.sceneTarget = val5;
      let res5 = obj12(b),
        val6 = Math.min(c / res5.w, d / res5.h) || 0;
      this.surfWidth = c, this.surfHeight = d, this.workWidth = res5.w * val6, this.workHeight = res5.h * val6, this.padX = (c - this.workWidth) / 2, this.padY = (d - this.workHeight) / 2, this.raster = bt2.canvas, this.rasterCtx = bt2.ctx, this.ae = obj23.level + 1, this.Y = obj23.subDepth + 1;
      try {
        val3.bindFramebuffer(val3.FRAMEBUFFER, val5.fbo), val3.viewport(0, 0, c, d), val3.disable(val3.BLEND);
        let val7 = b.bgcolor || [0, 0, 0, 0];
        val3.clearColor(val7[0], val7[1], val7[2], val7[3]), val3.clear(val3.COLOR_BUFFER_BIT), this.et(arg);
        for (let val8 of b.layers || []) {
          if (val8.hidden || val8.re || this.hiddenLayers && this.hiddenLayers.has(val8.id)) continue;
          let x = this.X(val8, arg);
          x !== null && (this.stats.layers++, this.tt(val8, x, (arg - val8.startTime) / 1000));
        }
        return val5;
      } catch (val7) {
        return this.log("[SCENE] Sub-scene " + (a.id || '') + " gagal dirender ke tekstur: " + String(val7.message).split('\x0a')[0]), null;
      } finally {
        this.scene = obj23.scene, this.sceneTarget = obj23.sceneTarget, this.surfWidth = obj23.surfWidth, this.surfHeight = obj23.surfHeight, this.workWidth = obj23.workWidth, this.workHeight = obj23.workHeight, this.padX = obj23.padX, this.padY = obj23.padY, this.raster = obj23.raster, this.rasterCtx = obj23.rasterCtx, this.G = obj23.cameraActive;
        for (let n = 0; n < 6; n++) this.k[n] = obj23.cameraMat[n];
        this.ae = obj23.level, this.Y = obj23.subDepth;
      }
    }
    ['en'](a, b, c, d, arg, arg2) {
      let val3 = this.workWidth,
        val4 = this.workHeight;
      this.workWidth = c, this.workHeight = d, this.Y++, a.layers.forEach(a2 => {
        a2.N = a;
      }), b.save();
      try {
        for (let val5 of a.layers) {
          let val6 = arg !== void 0 ? arg : 0,
            x = this.X(val5, val6);
          if (x === null) continue;
          let te2 = this.te(val5, x, val6 / 1000);
          if (te2.alpha <= 0.002) continue;
          let se2 = this.se(val5, a),
            val7 = d / a.height;
          b.save(), b.globalAlpha = Math.max(0, Math.min(1, te2.alpha)), b.globalCompositeOperation = cc[process5(val5.blendMode)] || "source-over", this.Ce(b, val5, te2, val7, (val6 - val5.startTime) / 1000), val5.B = Math.max(0, val6 - val5.startTime), val5.he = val5.endTime - val5.startTime, this.Se(val5, se2, b), b.restore();
        }
        b.restore();
      } finally {
        this.Y--, this.workWidth = val3, this.workHeight = val4;
      }
    }
    ['nt'](a, b, c, d) {
      let val3 = this.gl;
      val3.bindTexture(val3.TEXTURE_2D, b.tex), val3.pixelStorei(val3.UNPACK_FLIP_Y_WEBGL, true), val3.pixelStorei(val3.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true), b.w === a.width && b.h === a.height ? val3.texSubImage2D(val3.TEXTURE_2D, 0, 0, 0, val3.RGBA, val3.UNSIGNED_BYTE, a) : val3.texImage2D(val3.TEXTURE_2D, 0, val3.RGBA, val3.RGBA, val3.UNSIGNED_BYTE, a), val3.pixelStorei(val3.UNPACK_FLIP_Y_WEBGL, false), val3.pixelStorei(val3.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_WRAP_S, val3.CLAMP_TO_EDGE), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_WRAP_T, val3.CLAMP_TO_EDGE), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_MIN_FILTER, val3.LINEAR), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_MAG_FILTER, val3.LINEAR);
    }
    ['pe'](a, b, c, d, arg, arg2 = 1, arg3 = 1, arg4 = null, arg5 = null) {
      let val3 = this.gl,
        val4 = a.uniforms;
      c = this.workWidth, d = this.workHeight;
      let val5 = this.o.valid ? this.o : null,
        val6 = val5 ? val5.sizePx[0] : c,
        val7 = val5 ? val5.sizePx[1] : d;
      val4.acLayerSize && val3.uniform2f(val4.acLayerSize, val6, val7), val4.acScreenSize && val3.uniform2f(val4.acScreenSize, c, d), val4.acLayerCenter && val3.uniform2f(val4.acLayerCenter, val5 ? val5.centerPx[0] : c / 2, val5 ? val5.centerPx[1] : d / 2), val4.acLayerCenterNorm && val3.uniform2f(val4.acLayerCenterNorm, val5 ? val5.centerNorm[0] : 0.5, val5 ? val5.centerNorm[1] : 0.5), val4.acLayerSizeNorm && val3.uniform2f(val4.acLayerSizeNorm, val5 ? val5.sizeNorm[0] : 1, val5 ? val5.sizeNorm[1] : 1), val4.acLayerPivot && val3.uniform2f(val4.acLayerPivot, 0, 0), val4.acPreviewSize && val3.uniform2f(val4.acPreviewSize, c, d), val4.acProjectSize && val3.uniform2f(val4.acProjectSize, c, d), val4.acPass && val3.uniform1i(val4.acPass, arg3), val4.acTime && val3.uniform1f(val4.acTime, b), val4.acAngularVelocity && val3.uniform1f(val4.acAngularVelocity, arg ? arg.angle : 0), val4.acVelocity && val3.uniform2f(val4.acVelocity, arg ? arg.x * arg2 : 0, arg ? arg.y * arg2 : 0), val4.acScaleVelocity && val3.uniform1f(val4.acScaleVelocity, arg ? arg.scale : 0), val4.acShowGuides && val3.uniform1i(val4.acShowGuides, 0), val4.acLayerToScreen && val3.uniformMatrix4fv(val4.acLayerToScreen, false, val5 ? val5.toScreen : ji), val4.acScreenToLayer && val3.uniformMatrix4fv(val4.acScreenToLayer, false, val5 ? val5.toLayer : ji);
      let val8 = arg5 || this.O,
        val9 = arg4 || this.O;
      val4.acCompOrigin && val3.uniform2f(val4.acCompOrigin, this.O.origin[0], this.O.origin[1]), val4.acCompSize && val3.uniform2f(val4.acCompSize, this.O.size[0], this.O.size[1]), val4.acOutputOrigin && val3.uniform2f(val4.acOutputOrigin, val8.origin[0], val8.origin[1]), val4.acOutputSize && val3.uniform2f(val4.acOutputSize, val8.size[0], val8.size[1]), val4.acInputOrigin && val3.uniform2f(val4.acInputOrigin, val9.origin[0], val9.origin[1]), val4.acInputSize && val3.uniform2f(val4.acInputSize, val9.size[0], val9.size[1]);
    }
    ['Le'](a, b) {
      let val3 = b.xe || (b.xe = new WeakMap()),
        get23 = val3.get(a);
      if (get23) return get23;
      let arr2 = [];
      for (let val4 of b.definition.params) {
        let val5 = b.uniformNames.get(val4.id) || val4.id,
          find = a.params.find(a2 => a2.id === val4.id);
        if (val4.type === "texture") {
          arr2.push({
            id: val4.id,
            type: "texture",
            comp: val4.srcType === "comp",
            buffer: val4.srcType === "buffer",
            uniform: b.uniforms['u_' + val5 + "_texture"] || null,
            sizeUniform: b.uniforms['u_' + val5 + "_size"] || null
          });
          continue;
        }
        arr2.push({
          id: val4.id,
          type: val4.type,
          kind: rc[val4.type] || null,
          valueType: val4.valueType,
          loc: b.uniforms[val5] || null,
          channel: find ? find.channel : null,
          fallback: val4.defaultValue
        });
      }
      let obj23 = {
        entry: b,
        items: arr2
      };
      return val3.set(a, obj23), a.it = null, obj23;
    }
    ['ge'](a, b, c, d, arg, arg2, arg3, arg4) {
      let val3 = this.gl,
        val4 = this.Le(b, a).items,
        val5 = this.ve,
        n = 0;
      for (let val6 of val4) {
        if (val6.type === "texture") {
          let val11;
          val6.buffer && d.passBuffers && d.passBuffers.has(val6.id) ? val11 = d.passBuffers.get(val6.id) : val6.comp ? val11 = d.comp : val11 = d.input, val3.activeTexture(val3.TEXTURE0 + n), val3.bindTexture(val3.TEXTURE_2D, val11 || this.placeholderTexture), val6.uniform && val3.uniform1i(val6.uniform, n), val6.sizeUniform && (val6.comp ? val3.uniform2f(val6.sizeUniform, arg, arg2) : val3.uniform2f(val6.sizeUniform, arg3 || arg, arg4 || arg2)), n++;
          continue;
        }
        let val7 = val6.kind,
          val8 = val6.loc;
        if (!val8 || !val7) continue;
        let val9 = val6.channel ? ref3(val6.channel, c, val5) : val6.fallback,
          val10 = Array.isArray(val9) ? val9[0] : val9;
        val7 === "float" ? val3.uniform1f(val8, Number.isFinite(val10) ? val10 : 0) : val7 === "bool" ? val3.uniform1i(val8, val10 ? 1 : 0) : val7 === "int" ? val3.uniform1i(val8, Math.round(Number.isFinite(val10) ? val10 : 0)) : val7 === "vec2" ? val3.uniform2f(val8, val9[0] || 0, val9[1] || 0) : val7 === "vec3" ? val3.uniform3f(val8, val9[0] || 0, val9[1] || 0, val9[2] || 0) : val7 === "vec4" ? val3.uniform4f(val8, val9[0] || 0, val9[1] || 0, val9[2] || 0, val9[3] === void 0 ? 1 : val9[3]) : val7 === "mat4" && (val9.length === 16 ? (this.Ie.set(val9), val3.uniformMatrix4fv(val8, false, this.Ie)) : val3.uniformMatrix4fv(val8, false, ji));
      }
    }
    ['cn'](a, b, c, d, arg) {
      let val3 = this.gl;
      val3.bindFramebuffer(val3.FRAMEBUFFER, a.fbo), val3.bindTexture(val3.TEXTURE_2D, c.tex);
      let max5 = Math.max(0, b.x + this.padX),
        max6 = Math.max(0, arg - (b.y + this.padY + b.h));
      return val3.copyTexSubImage2D(val3.TEXTURE_2D, 0, 0, 0, max5, max6, b.w, b.h), c;
    }
    ['ln'](a, b, c, d) {
      let val3 = this.gl,
        val4 = this.F(c, d, "fx:placed:", true).a;
      val3.bindFramebuffer(val3.FRAMEBUFFER, val4.fbo), val3.viewport(0, 0, c, d), val3.disable(val3.BLEND), val3.clearColor(0, 0, 0, 0), val3.clear(val3.COLOR_BUFFER_BIT), val3.useProgram(this.blitProgram), this.E(this.blitAttribs);
      let val5 = b.w / c,
        val6 = b.h / d,
        val7 = b.x + this.padX,
        val8 = b.y + this.padY,
        val9 = (2 * val7 + b.w) / c - 1,
        val10 = 1 - (2 * val8 + b.h) / d;
      return this.I[0] = val5, this.I[1] = 0, this.I[2] = 0, this.I[3] = 0, this.I[4] = val6, this.I[5] = 0, this.I[6] = val9, this.I[7] = val10, this.I[8] = 1, val3.activeTexture(val3.TEXTURE0), val3.bindTexture(val3.TEXTURE_2D, a), this.blitUniforms.u_image && val3.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && val3.uniform1f(this.blitUniforms.u_alpha, 1), this.blitUniforms.u_transform && val3.uniformMatrix3fv(this.blitUniforms.u_transform, false, this.I), val3.drawArrays(val3.TRIANGLES, 0, 6), val4.tex;
    }
    ['un'](a, b, c, d, arg, arg2, arg3, arg4 = null) {
      let val3 = this.gl,
        val4 = this.u,
        val5 = this.i,
        val6 = !!arg4 && this.effectsEnabled && this.oe(a) > 0,
        f = this.F(d, arg),
        val7 = f.a.tex,
        val8 = f.b,
        val9 = this.scene && this.scene.height ? this.workHeight / this.scene.height : 1;
      if (arg3 && arg3.at) this.Wt(arg3.at, arg3.m, arg3.w, arg3.h, f.a, d, arg), this.qt(a, arg3, f, d, arg);else {
        if (arg3) try {
          this.Kt(arg3, f.a, d, arg);
        } catch (val15) {
          this.Ke(val15), this.Qt(arg3), this.nt(this.raster, f.a, d, arg);
        } else this.nt(this.raster, f.a, d, arg);
        const bObj = arg3 && arg3.m ? arg3 : { m: [1, 0, 0, 1, 0, 0], w: d, h: arg };
        this.qt(a, bObj, f, d, arg);
      }
      if (!val6) {
        let ref25 = val7;
        if (this.effectsEnabled) {
          val3.disable(val3.BLEND);
          for (let val15 of a.effects) {
            if (val15.disabled || val15.hidden === true || val15.hidden === "true") continue;
            let get23 = this.programs.get(val15.id);
            if (!get23 || !get23.programsByGroup) continue;
            let val16 = get23.definition;
            if (val4 && !process4(val16, val4)) {
              this.W.skipped++;
              continue;
            }
            let val17 = val16 && val16.passes || [],
              map = new Map(),
              val18 = val15.be == null ? [get23.groupOrder[0]] : val15.be;
            if (val17.length > 1) for (let n3 = 0; n3 < val17.length; n3++) {
              let val19 = val17[n3],
                val20 = val18[Math.min(n3, val18.length - 1)],
                get24 = get23.programsByGroup.get(String(val20));
              if (!get24) continue;
              let val21 = val19 && val19.target ? val19.target : null,
                val22 = val21 ? this.F(d, arg, "fx:buf:" + val21 + ':', true).a : val8;
              val3.bindFramebuffer(val3.FRAMEBUFFER, val22.fbo), val3.viewport(0, 0, d, arg), val4 && val4.invalidate && this.gl2 && !get24.canDiscard && val3.invalidateFramebuffer(val3.FRAMEBUFFER, Gn), val3.useProgram(get24.program), this.E(get24.attribs), this.pe(get24, c, d, arg, arg2, val9, n3), this.l.input = val7, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(get24, val15, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
              let val23 = val5 ? this.le() : null;
              val3.drawArrays(val3.TRIANGLES, 0, 6), val23 && this.ue(val23, val16), val5 && val5.passes++, this.stats.passes++, val21 ? map.set(val21, val22.tex) : (val7 = val8.tex, val8 = val8 === f.a ? f.b : f.a);
            } else {
              let n3 = 0;
              for (let val19 of val18) {
                let get24 = get23.programsByGroup.get(String(val19));
                if (!get24) continue;
                let val20 = val17[n3],
                  val21 = val20 && val20.target ? val20.target : null,
                  val22 = val21 ? this.F(d, arg, "fx:buf:" + val21 + ':', true).a : val8;
                val3.bindFramebuffer(val3.FRAMEBUFFER, val22.fbo), val3.viewport(0, 0, d, arg), val4 && val4.invalidate && this.gl2 && !get24.canDiscard && val3.invalidateFramebuffer(val3.FRAMEBUFFER, Gn), val3.useProgram(get24.program), this.E(get24.attribs), this.pe(get24, c, d, arg, arg2, val9, n3), this.l.input = val7, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(get24, val15, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
                let val23 = val5 ? this.le() : null;
                val3.drawArrays(val3.TRIANGLES, 0, 6), val23 && this.ue(val23, val16), val5 && val5.passes++, this.stats.passes++, n3++, val21 ? map.set(val21, val22.tex) : (val7 = val8.tex, val8 = val8 === f.a ? f.b : f.a);
              }
            }
          }
          ref25 = val7;
        }
        return {
          texture: ref25,
          domain: null,
          expanded: false
        };
      }
      let val10 = arg4.m,
        val11 = arg4.w,
        val12 = arg4.h;
      if (!(val11 > 0) || !(val12 > 0)) return {
        texture: val7,
        domain: null,
        expanded: false
      };
      let res5 = update3(val10, val11, val12, this.workWidth, this.workHeight, this.oe(a), this.padX, this.padY);
      if (res5.empty) return {
        texture: val7,
        domain: null,
        expanded: false
      };
      val4 && val4.bucket && compute4(res5, val4.bucket, this.workWidth, this.workHeight, this.padX, this.padY);
      let val13 = val4 && val4.overdrawCap < 0.5 ? val4.overdrawCap : 0.5,
        n = 0,
        val14 = this.F(res5.w, res5.h, "fx:src:", true).a;
      this.cn(f.a, res5, val14, d, arg), val7 = val14.tex;
      let ref24 = res5;
      val3.disable(val3.BLEND);
      for (let val15 of a.effects) {
        if (val15.disabled || val15.hidden === true || val15.hidden === "true") continue;
        let get23 = this.programs.get(val15.id);
        if (!get23 || !get23.programsByGroup) continue;
        let val16 = get23.definition;
        if (val4 && !process4(val16, val4)) {
          this.W.skipped++;
          continue;
        }
        let val17 = val16 && val16.overdraw && Number.isFinite(val16.maxOverdraw) ? Math.max(0, val16.maxOverdraw) : 0;
        val4 && val17 > val4.overdrawCap && (val17 = val4.overdrawCap);
        let max5 = Math.max(n, val17),
          max6 = Math.max(this.padX, this.workWidth * val13),
          max7 = Math.max(this.padY, this.workHeight * val13),
          res6 = update3(val10, val11, val12, this.workWidth, this.workHeight, max5, max6, max7);
        val4 && val4.bucket && compute4(res6, val4.bucket, this.workWidth, this.workHeight, max6, max7);
        let f2 = this.F(res6.w, res6.h, "fx:pass:"),
          val18 = val7 === f2.a.tex ? f2.b : f2.a,
          val19 = val16 && val16.passes || [],
          map = new Map(),
          val20 = val15.be == null ? [get23.groupOrder[0]] : val15.be,
          n3 = 0;
        if (val19.length > 1) for (let n4 = 0; n4 < val19.length; n4++) {
          let val21 = val19[n4],
            val22 = val20[Math.min(n4, val20.length - 1)],
            get24 = get23.programsByGroup.get(String(val22));
          if (!get24) continue;
          let val23 = val21 && val21.target ? val21.target : null,
            val24 = val23 ? this.F(res6.w, res6.h, "fx:buf:" + val23 + ':', true).a : val18;
          val3.bindFramebuffer(val3.FRAMEBUFFER, val24.fbo), val3.viewport(0, 0, res6.w, res6.h), val4 && val4.invalidate && this.gl2 && !get24.canDiscard && val3.invalidateFramebuffer(val3.FRAMEBUFFER, Gn), val3.useProgram(get24.program), this.E(get24.attribs), this.pe(get24, c, d, arg, arg2, val9, n4, ref24, res6), this.l.input = val7, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(get24, val15, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
          let val25 = val5 ? this.le() : null;
          val3.drawArrays(val3.TRIANGLES, 0, 6), val25 && this.ue(val25, val16), val5 && val5.passes++, this.stats.passes++, val23 ? map.set(val23, val24.tex) : (val7 = val18.tex, ref24 = res6, val18 = val18 === f2.a ? f2.b : f2.a);
        } else {
          let n4 = 0;
          for (let val21 of val20) {
            let get24 = get23.programsByGroup.get(String(val21));
            if (!get24) continue;
            let val22 = val19[n4],
              val23 = val22 && val22.target ? val22.target : null,
              val24 = val23 ? this.F(res6.w, res6.h, "fx:buf:" + val23 + ':', true).a : val18;
            val3.bindFramebuffer(val3.FRAMEBUFFER, val24.fbo), val3.viewport(0, 0, res6.w, res6.h), val4 && val4.invalidate && this.gl2 && !get24.canDiscard && val3.invalidateFramebuffer(val3.FRAMEBUFFER, Gn), val3.useProgram(get24.program), this.E(get24.attribs), this.pe(get24, c, d, arg, arg2, val9, n4, ref24, res6), this.l.input = val7, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(get24, val15, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
            let val25 = val5 ? this.le() : null;
            val3.drawArrays(val3.TRIANGLES, 0, 6), val25 && this.ue(val25, val16), val5 && val5.passes++, this.stats.passes++, n4++, val23 ? map.set(val23, val24.tex) : (val7 = val18.tex, ref24 = res6, val18 = val18 === f2.a ? f2.b : f2.a);
          }
        }
        n = max5;
      }
      return {
        texture: val7,
        domain: ref24,
        expanded: true
      };
    }
    ['dn'](a) {
      return zs[process5(a)] || zs.normal;
    }
    ['fn'](a) {
      if (this.ke.has(a)) return this.ke.get(a);
      let val3 = Vs[a],
        val4 = typeof val3 == "string" ? val3 : val3 ? val3.body : null,
        val5 = val3 && typeof val3 == "object" && val3.header || '',
        val6 = null;
      if (val4) {
        let val7 = this.webglVersion >= 2,
          val8 = val7 ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\n" : "precision highp float;\nvarying vec2 v_texCoord;\n",
          val9 = val7 ? "acFragColor" : "gl_FragColor",
          val10 = val7 ? "texture" : "texture2D";
        try {
          let k = this.K(this.de(), val8 + (val5 ? val5 + '\x0a' : '') + "uniform sampler2D u_image;\nuniform sampler2D u_comp;\nvoid main() {\n vec4 texColor = " + val10 + "(u_image, v_texCoord);\n vec4 compColor = " + val10 + "(u_comp, v_texCoord);\n vec3 top = texColor.rgb;\n vec3 bot = compColor.rgb * texColor.a;\n" + val4 + '\x0a ' + val9 + " = vec4(result, texColor.a);\n}\n");
          val6 = {
            program: k,
            uniforms: this.J(k),
            attribs: this.Z(k)
          };
        } catch (val11) {
          this.log("[SCENE] Blend " + a + " gagal: " + String(val11.message).split('\x0a')[0]), val6 = null;
        }
      }
      return this.ke.set(a, val6), val6;
    }
    ['mn'](a, b, c, d) {
      let fn8 = this.fn(b);
      if (!fn8) return a;
      let val3 = this.gl,
        f = this.F(c, d, "blend:");
      return val3.bindFramebuffer(val3.FRAMEBUFFER, f.a.fbo), val3.viewport(0, 0, c, d), val3.disable(val3.BLEND), val3.useProgram(fn8.program), this.E(fn8.attribs), val3.activeTexture(val3.TEXTURE0), val3.bindTexture(val3.TEXTURE_2D, a), val3.activeTexture(val3.TEXTURE1), val3.bindTexture(val3.TEXTURE_2D, this.sceneTarget.tex), fn8.uniforms.u_image && val3.uniform1i(fn8.uniforms.u_image, 0), fn8.uniforms.u_comp && val3.uniform1i(fn8.uniforms.u_comp, 1), val3.drawArrays(val3.TRIANGLES, 0, 6), this.stats.passes++, val3.activeTexture(val3.TEXTURE0), f.a.tex;
    }
    ['te'](a, b, c) {
      let val3 = a.hn;
      if (!val3) {
        let res5 = makeTextState('');
        val3 = a.hn = {
          el: res5,
          loc: res5.transform.location,
          scale: res5.transform.scale,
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
      let val4 = val3.el,
        val5 = val3.vec;
      val4.transform.location !== val3.loc && (val4.transform.location = val3.loc), val4.transform.scale !== val3.scale && (val4.transform.scale = val3.scale), val4.transform.pivot !== val3.pivot && (val4.transform.pivot = val3.pivot), val4.transform.skew !== val3.skew && (val4.transform.skew = val3.skew), ref3(a.transform.location, b, val5), val3.loc.x = val5[0], val3.loc.y = val5[1], val3.loc.z = val5[2], ref3(a.transform.scale, b, val5), val3.scale.x = val5[0], val3.scale.y = val5[1], a.transform.pivot ? (ref3(a.transform.pivot, b, val5), val3.pivot.x = val5[0], val3.pivot.y = val5[1]) : (val3.pivot.x = 0, val3.pivot.y = 0), a.transform.skew ? (ref3(a.transform.skew, b, val5), val3.skew.x = val5[0], val3.skew.y = val5[1]) : (val3.skew.x = 0, val3.skew.y = 0), val4.alpha = build(a.transform.opacity, b), val4.transform.angle = build(a.transform.rotation, b), a.size ? (ref3(a.size, b, val3.size), a.Fe = val3.size) : a.Fe = null, a.Ae = this.R, val4.shaderGroups && (val4.shaderGroups = null);
      for (let val6 of a.effects) {
        let get23 = this.programs.get(val6.id);
        if (!(!get23 || !get23.animator) && !(this.u && !process4(get23.definition, this.u))) try {
          let pn2 = this.pn(get23, val6, b, c),
            val7 = val3.env,
            val8 = this.scene && this.scene.fps || 30;
          val7.time = b, val7.duration = (a.endTime - a.startTime) / 1000, val7.frame = Math.round(c * val8), val7.fps = val8, val7.absTime = c, val7.inTime = 0;
          let val9 = this.scene && this.scene.width || 1,
            val10 = this.scene && this.scene.height || 1;
          val7.velocity.x = val3.vel.x / val9, val7.velocity.y = val3.vel.y / val10, val7.scaleVelocity = val3.vel.scale, val7.angularVelocity = val3.vel.angle;
          let val11 = val4.transform.angle;
          if (get23.animator.animate(val7, val4, pn2), val6.ot === void 0 && (val6.ot = val6.params.some(a2 => a2.id === "rpm")), val6.ot && val4.transform.angle !== val11) {
            let gn2 = this.gn(get23, val6, "rpm", b);
            val4.transform.angle = val11 + gn2 * c;
          }
          val6.be = Array.isArray(val4.shaderGroups) ? val4.shaderGroups.map(String) : null, val4.shaderGroups = null;
        } catch (val7) {
          a.bn || (a.bn = true, this.log("[SCENE] Script " + val6.id + " gagal: " + val7.message));
        }
      }
      return this.yn(a, val3, val4.transform.angle, c), val4.xn = val3.vel, val4;
    }
    ['yn'](a, b, c, d) {
      let val3 = b.vel,
        val4 = a.vn || (a.vn = {
          t: NaN,
          x: 0,
          y: 0,
          sx: 0,
          a: 0
        }),
        val5 = a.startTime + d * 1000,
        val6 = 1000 / (this.scene && this.scene.fps || 30),
        val7 = val5 - val4.t;
      val4.t === val4.t && val7 >= val6 * 0.25 && val7 <= val6 * 4 ? (val3.x = b.loc.x - val4.x, val3.y = b.loc.y - val4.y, val3.scale = b.scale.x - val4.sx, val3.angle = c - val4.a) : (val3.x = 0, val3.y = 0, val3.scale = 0, val3.angle = 0), val4.t = val5, val4.x = b.loc.x, val4.y = b.loc.y, val4.sx = b.scale.x, val4.a = c;
    }
    ['gn'](a, b, c, d) {
      for (let val3 of this.Le(b, a).items) if (!(val3.id !== c || val3.type === "texture")) return val3.channel ? ref3(val3.channel, d, this.ve)[0] || 0 : val3.fallback;
      return 0;
    }
    ['pn'](a, b, c, d) {
      let val3 = this.Le(b, a).items,
        val4 = b.it || (b.it = {}),
        val5 = this.ve;
      if (a.st === void 0) {
        let val7 = a.definition && a.definition.script && a.definition.script.code || '';
        a.st = /env\s*\.\s*(time|absTime|duration)/.test(val7);
      }
      let val6 = !a.st;
      for (let val7 of val3) {
        let val8 = val7.type;
        if (val8 === "texture" || val8 === "tip") continue;
        let val9 = val7.channel ? ref3(val7.channel, c, val5) : val7.fallback,
          val10 = val4[val7.id];
        if (val8 === "point") (!val10 || typeof val10 != "object") && (val10 = val4[val7.id] = {
          x: 0,
          y: 0
        }), val10.x = val9[0], val10.y = val9[1];else {
          if (val8 === "xyz") (!val10 || typeof val10 != "object" || val10.z === void 0) && (val10 = val4[val7.id] = {
            x: 0,
            y: 0,
            z: 0
          }), val10.x = val9[0], val10.y = val9[1], val10.z = val9[2];else {
            if (val8 === "color") (!val10 || typeof val10 != "object") && (val10 = val4[val7.id] = {
              r: 0,
              g: 0,
              b: 0,
              a: 1
            }), val10.r = val9[0], val10.g = val9[1], val10.b = val9[2], val10.a = val9[3] === void 0 ? 1 : val9[3];else {
              if (val8 === "switch") val4[val7.id] = !!val9[0];else {
                let val11 = Array.isArray(val9) ? val9[0] : val9;
                val7.valueType === 'hz' && val6 && typeof d == "number" && (val11 = val11 * d), val4[val7.id] = val11;
              }
            }
          }
        }
      }
      return val4;
    }
    ['kn'](a, b) {
      let arr2 = [a],
        val3 = a.parentLayer;
      if (!val3 && a.parentId && this.scene) {
        if (!this.scene.layerById) get2(this.scene);
        val3 = this.scene.layerById ? this.scene.layerById.get(a.parentId) : null;
        if (val3) a.parentLayer = val3;
      }
      let n = 0;
      for (; val3 && n++ < 16;) {
        arr2.push(val3);
        let next = val3.parentLayer;
        if (!next && val3.parentId && this.scene && this.scene.layerById) {
          next = this.scene.layerById.get(val3.parentId);
          if (next) val3.parentLayer = next;
        }
        val3 = next;
      }
      return arr2.reverse(), arr2.length === 1 ? null : arr2;
    }
    ['rt'](a, b) {
      let val3 = a.endTime - a.startTime;
      if (val3 <= 0) return 0;
      let val4 = (b - a.startTime) / val3;
      val4 = val4 < 0 ? 0 : val4 > 1 ? 1 : val4;
      if (a && a.freezeTime != null) return Math.max(0, Math.min(1, a.freezeTime));
      if (a && a.speedCurve && typeof a.speedCurve.evaluate === "function") {
        val4 = a.speedCurve.evaluate(val4);
      }
      if (a && a.reversed) val4 = 1 - val4;
      return val4;
    }
    ['X'](a, b) {
      if (b < a.startTime || b > a.endTime) return null;
      let val3 = a.endTime - a.startTime;
      let val4 = val3 > 0 ? (b - a.startTime) / val3 : 0;
      if (a && a.freezeTime != null) return Math.max(0, Math.min(1, a.freezeTime));
      if (a && a.speedCurve && typeof a.speedCurve.evaluate === "function") {
        val4 = a.speedCurve.evaluate(val4);
      }
      if (a && a.reversed) val4 = 1 - val4;
      return val4;
    }
    ['tt'](a, b, c) {
      if (a.hidden || a.re) return;
      let val3 = this.scene,
        te2 = this.te(a, b, c);
      if (Math.max(0, Math.min(1, te2.alpha)) <= 0.002) return;
      let max5 = Math.max(0, Math.min(1, te2.alpha * this.We(a, c)));
      if (max5 <= 0.002) return;
      let se2 = this.se(a, val3),
        val4 = this.workHeight / val3.height,
        val5 = this.rasterCtx;
      val5.setTransform(1, 0, 0, 1, 0, 0);
      let val6 = this.surfWidth,
        val7 = this.surfHeight;
      val5.clearRect(0, 0, val6, val7), val5.globalCompositeOperation = "source-over", val5.globalAlpha = 1, val5.save(), (this.padX || this.padY) && val5.translate(this.padX, this.padY);
      let en = this.En(this.ae);
      this.Ce(val5, a, te2, val4, c);
      if (this.G) {
        let layerMat = we;
        let lz = (te2.loc && te2.loc.z) || 0;
        if (this.activeCamera && this.activeCamera.cameraType !== "orthographic" && lz !== 0) {
          let camZ = this.camZ || 500;
          let dz = Math.max(1, camZ - lz);
          let sz = camZ / dz;
          let cx = this.camLoc ? this.camLoc[0] : (val3.width / 2);
          let cy = this.camLoc ? this.camLoc[1] : (val3.height / 2);
          layerMat = [
            we[0] * sz,
            we[1] * sz,
            we[2] * sz,
            we[3] * sz,
            cx + (we[4] - cx) * sz,
            cy + (we[5] - cy) * sz
          ];
        }
        apply4(en, this.k, layerMat);
      } else {
        for (let n = 0; n < 6; n++) en[n] = we[n];
      }
      a.N = val3, a.B = Math.max(0, c * 1000), a.he = a.endTime - a.startTime;
      let fe2 = this.fe(a, se2),
        val8 = fe2[0],
        val9 = fe2[1],
        val10 = this.oe(a) > 0 ? {
          m: [en[0], en[1], en[2], en[3], en[4], en[5]],
          w: val8,
          h: val9
        } : null;
      if (update3(en, val8, val9, this.workWidth, this.workHeight, this.oe(a), this.padX, this.padY).empty) {
        val5.restore();
        return;
      }
      let fbApplied = false;
      if (this.G && this.activeCamera && this.activeCamera.focusBlur && this.activeCamera.focusBlur.enabled) {
        let fb = this.activeCamera.focusBlur;
        let lz = (te2.loc && te2.loc.z) || 0;
        let dist = Math.abs((this.camZ || 500) - lz);
        let fDist = fb.distance != null ? fb.distance : 500;
        let dof = fb.depthOfField != null ? fb.depthOfField : 100;
        let str = fb.strength != null ? fb.strength : 0.5;
        let delta = Math.abs(dist - fDist) - (dof / 2);
        if (delta > 0) {
          let blurPx = Math.min(25, (delta / 100) * str * 10);
          if (blurPx >= 0.5) {
            val5.filter = "blur(" + blurPx.toFixed(1) + "px)";
            fbApplied = true;
          }
        }
      }
      let val11 = null;
      if (a.tag === "embedScene" && a.scene) {
        let round = Math.round(val8),
          round2 = Math.round(val9),
          max6 = Math.max(0, c * 1000),
          rn2 = this.rn(a, a.scene, round, round2, max6);
        if (rn2) {
          let val16 = this.wn || (this.wn = [0, 0, 0, 0, 0, 0]);
          val16[0] = en[0], val16[1] = en[1], val16[2] = en[2], val16[3] = en[3], val16[4] = en[4] + this.padX, val16[5] = en[5] + this.padY, val11 = {
            at: rn2.tex,
            m: val16,
            w: round,
            h: round2
          };
        } else this.Se(a, se2, val5);
      } else {
        let val16 = this.i ? performance.now() : 0;
        val11 = this.Se(a, se2, val5), this.i && (this.i.raster += performance.now() - val16);
      }
      if (fbApplied) val5.filter = "none";
      if (this.G && this.activeCamera && this.activeCamera.fog && this.activeCamera.fog.enabled) {
        let fg = this.activeCamera.fog;
        let lz = (te2.loc && te2.loc.z) || 0;
        let dist = Math.abs((this.camZ || 500) - lz);
        let nz = fg.nearZ != null ? fg.nearZ : 0;
        let fz = fg.farZ != null ? fg.farZ : 500;
        if (fz > nz && dist > nz) {
          let factor = Math.max(0, Math.min(1, (dist - nz) / (fz - nz)));
          if (factor > 0.01) {
            val5.save();
            val5.globalCompositeOperation = "source-atop";
            let fc = fg.color || [1, 1, 1, 1];
            val5.fillStyle = "rgba(" + Math.round(fc[0] * 255) + "," + Math.round(fc[1] * 255) + "," + Math.round(fc[2] * 255) + "," + (factor * 0.85).toFixed(3) + ")";
            val5.fillRect(-val8 / 2, -val9 / 2, val8, val9);
            val5.restore();
          }
        }
      }
      build5(this.o, en, val8, val9, this.workWidth, this.workHeight), val5.restore();
      let val12 = this.i ? performance.now() : 0,
        un = this.un(a, b, c, val6, val7, te2.xn, val11, val10);
      this.i && (this.i.chain += performance.now() - val12);
      let val13 = un.texture;
      un.expanded && un.domain && (val13 = this.ln(val13, un.domain, val6, val7));
      let res5 = process5(a.blendMode),
        val14 = Vs[res5] ? res5 : null;
      val14 && (val13 = this.mn(val13, val14, val6, val7));
      let val15 = this.gl;
      val15.bindFramebuffer(val15.FRAMEBUFFER, this.sceneTarget.fbo), val15.viewport(0, 0, val6, val7), val15.enable(val15.BLEND);
      let dn = this.dn(val14 ? "normal" : a.blendMode);
      val15.blendFunc(dn[0], dn[1]), val15.useProgram(this.blitProgram), this.E(this.blitAttribs), val15.activeTexture(val15.TEXTURE0), val15.bindTexture(val15.TEXTURE_2D, val13), this.blitUniforms.u_image && val15.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && val15.uniform1f(this.blitUniforms.u_alpha, max5), this.blitUniforms.u_transform && val15.uniformMatrix3fv(this.blitUniforms.u_transform, false, ic), val15.drawArrays(val15.TRIANGLES, 0, 6), val15.disable(val15.BLEND);
    }
    ['Ce'](a, b, c, d, arg) {
      let kn2 = this.kn(b);
      if (!kn2) return this.ct(a, c, d, we), we;
      we[0] = 1, we[1] = 0, we[2] = 0, we[3] = 1, we[4] = 0, we[5] = 0;
      let val3 = b.startTime + arg * 1000;
      for (let val4 of kn2) {
        let val5 = val4 === b ? c : this.te(val4, this.rt(val4, val3), (val3 - val4.startTime) / 1000);
        this.ct(a, val5, d, Xs), apply4(we, we, Xs);
      }
      return we;
    }
    ['ct'](a, b, c, d) {
      let val3 = b.transform,
        val4 = val3.location.x * c,
        val5 = val3.location.y * c,
        val6 = val3.scale.x || 0.0001,
        val7 = val3.scale.y || 0.0001,
        val8 = val3.angle * Math.PI / 180,
        cos = Math.cos(val8),
        sin = Math.sin(val8),
        val9 = val3.skew && val3.skew.x || 0,
        val10 = val3.skew && val3.skew.y || 0,
        val11 = (val3.pivot && val3.pivot.x || 0) * c,
        val12 = (val3.pivot && val3.pivot.y || 0) * c;
      if (a.translate(val4, val5), val3.angle && a.rotate(val8), (val9 || val10) && a.transform(1, val10, val9, 1, 0, 0), a.scale(val6, val7), (val11 || val12) && a.translate(-val11, -val12), d) {
        let val13 = -val6 * val11 - val9 * val7 * val12,
          val14 = -val10 * val6 * val11 - val7 * val12;
        d[0] = cos * val6 - sin * val10 * val6, d[1] = sin * val6 + cos * val10 * val6, d[2] = cos * val9 * val7 - sin * val7, d[3] = sin * val9 * val7 + cos * val7, d[4] = val4 + cos * val13 - sin * val14, d[5] = val5 + sin * val13 + cos * val14;
      }
      return d;
    }
    ['We'](a, b) {
      let val3 = a.parentLayer;
      if (!val3 && a.parentId && this.scene) {
        if (!this.scene.layerById) get2(this.scene);
        val3 = this.scene.layerById ? this.scene.layerById.get(a.parentId) : null;
        if (val3) a.parentLayer = val3;
      }
      let n = 1,
        n3 = 0;
      for (; val3 && n3++ < 16;) {
        let val4 = a.startTime + b * 1000,
          te2 = this.te(val3, this.rt(val3, val4), (val4 - val3.startTime) / 1000);
        n *= te2.alpha;
        let next = val3.parentLayer;
        if (!next && val3.parentId && this.scene && this.scene.layerById) {
          next = this.scene.layerById.get(val3.parentId);
          if (next) val3.parentLayer = next;
        }
        val3 = next;
      }
      return n;
    }
    ['En'](a) {
      let val3 = this._e[a];
      return val3 || (val3 = this._e[a] = new Float32Array(6)), val3;
    }
    ['et'](a) {
      if (this.cameraViewEnabled === false) return this.G = false, this.activeCamera = null, false;
      let val3 = this.scene,
        res5 = ref5(val3, a);
      if (!res5) return this.G = false, this.activeCamera = null, false;
      let val4 = res5.camera;
      if (val4.hidden || (this.hiddenLayers && this.hiddenLayers.has(val4.id))) {
        return this.G = false, this.activeCamera = null, false;
      }
      let val5 = val4.endTime - val4.startTime,
        val6 = val5 > 0 ? (a - val4.startTime) / val5 : 0;
      val6 < 0 ? val6 = 0 : val6 > 1 && (val6 = 1);
      let res6 = ref3(val4.transform.location, val6, this.ht),
        val7 = val4.fov > 0 ? val4.fov : 60,
        max5 = Math.max(0.001, Math.abs(res6[2])),
        val8 = val4.cameraType === "orthographic"
          ? (val4.cameraZoom > 0 ? (val4.cameraZoom / 500) : 1)
          : (val3.height / 2 / Math.tan(val7 * Math.PI / 360) / max5),
        val9 = this.workHeight / val3.height;
      let camScale = val4.transform && val4.transform.scale ? ref3(val4.transform.scale, val6, this.ht) : [1, 1];
      val8 *= (camScale[0] || 1);
      let camRot = (build(val4.transform.rotation, val6) || 0) * Math.PI / 180;
      let cCos = Math.cos(-camRot) * val8,
        cSin = Math.sin(-camRot) * val8;
      this.k[0] = cCos;
      this.k[1] = cSin;
      this.k[2] = -cSin;
      this.k[3] = cCos;
      let ox = val3.width / 2,
        oy = val3.height / 2,
        cx = res6[0],
        cy = res6[1];
      this.k[4] = (ox - (cx * cCos - cy * cSin)) * val9;
      this.k[5] = (oy - (cx * cSin + cy * cCos)) * val9;
      this.G = true;
      this.activeCamera = val4;
      this.camZ = max5;
      this.camLoc = [cx, cy, max5];
      this.camFov = val7;
      return true;
    }
    ["renderAt"](a) {
      if (!this.scene) return;
      let val3 = this.gl,
        val4 = this.i ? performance.now() : 0;
      this.i && this.xt(), this.R++, this.workWidth = this.baseWidth, this.workHeight = this.baseHeight, this.Mt(), this.timeMs = a, this.stats = {
        layers: 0,
        passes: 0,
        videoUploads: 0,
        videoReuses: 0,
        videoPasses: 0,
        videoAudioOnly: 0
      }, this.sceneTarget = this.F(this.surfWidth, this.surfHeight, "scene:", true).a, val3.bindFramebuffer(val3.FRAMEBUFFER, this.sceneTarget.fbo), val3.viewport(0, 0, this.surfWidth, this.surfHeight), val3.disable(val3.BLEND);
      let val5 = this.scene.bgcolor;
      val3.clearColor(val5[0], val5[1], val5[2], val5[3]), val3.clear(val3.COLOR_BUFFER_BIT), this.et(a);
      for (let val7 of this.scene.layers) {
        if (this.hiddenLayers && this.hiddenLayers.has(val7.id)) continue;
        let x = this.X(val7, a);
        x !== null && (this.stats.layers++, this.tt(val7, x, (a - val7.startTime) / 1000));
      }
      this.$t(a), this.De(), val3.bindFramebuffer(val3.FRAMEBUFFER, null), val3.viewport(0, 0, this.workWidth, this.workHeight), val3.disable(val3.BLEND), val3.useProgram(this.blitProgram), this.E(this.blitAttribs), val3.activeTexture(val3.TEXTURE0), val3.bindTexture(val3.TEXTURE_2D, this.sceneTarget.tex), this.blitUniforms.u_image && val3.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && val3.uniform1f(this.blitUniforms.u_alpha, 1);
      let val6 = this.pt;
      val6[0] = this.surfWidth / this.workWidth, val6[1] = 0, val6[2] = 0, val6[3] = 0, val6[4] = this.surfHeight / this.workHeight, val6[5] = 0, val6[6] = 0, val6[7] = 0, val6[8] = 1, this.blitUniforms.u_transform && val3.uniformMatrix3fv(this.blitUniforms.u_transform, false, val6), val3.drawArrays(val3.TRIANGLES, 0, 6), this.i && (this.i.frame += performance.now() - val4, this.i.frames++), this.debugMode && this.Tn(a);
    }
    ['Tn'](a) {
      if (!this.scene || !this.scene.layers) return;
      let val3 = this.debugCanvas;
      if (!val3 || !this.canvas.getBoundingClientRect) return;
      let getBoundingClientRect = (val3.parentElement || val3).getBoundingClientRect(),
        getBoundingClientRect2 = this.canvas.getBoundingClientRect();
      if (!getBoundingClientRect.width || !getBoundingClientRect2.width || !this.scene.height) return;
      let max5 = Math.max(1, Math.min(3, typeof window !== 'undefined' && window.devicePixelRatio || 1)),
        round = Math.round(getBoundingClientRect.width * max5),
        round2 = Math.round(getBoundingClientRect.height * max5);
      (val3.width !== round || val3.height !== round2) && (val3.width = round, val3.height = round2);
      let ctx = val3.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.clearRect(0, 0, val3.width, val3.height), ctx.save(), ctx.scale(max5, max5);
      let val4 = getBoundingClientRect2.height / this.scene.height;
      ctx.translate(getBoundingClientRect2.left - getBoundingClientRect.left, getBoundingClientRect2.top - getBoundingClientRect.top), ctx.save(), ctx.strokeStyle = "rgba(255,255,255,0.55)", ctx.lineWidth = 1, ctx.setLineDash([6, 4]), ctx.strokeRect(0, 0, getBoundingClientRect2.width, getBoundingClientRect2.height), ctx.restore();
      let fn8 = a2 => a2,
        fn9 = (a2, b) => {
          if (!(!a2 || !a2.layers)) for (let val5 of a2.layers) {
            if (val5.hidden || val5.re || this.hiddenLayers && this.hiddenLayers.has(val5.id)) continue;
            let val6 = a - b,
              x = this.X(val5, val6);
            if (x === null) continue;
            if (val5.tag === "embedScene" && val5.scene) {
              fn9(val5.scene, b + (val5.startTime || 0));
              continue;
            }
            let val7 = (val6 - val5.startTime) / 1000,
              te2 = this.te(val5, x, val7);
            if (Math.max(0, Math.min(1, te2.alpha)) <= 0.002) continue;
            ctx.save(), this.Ce(ctx, val5, te2, val4, val7);
            let se2 = this.se(val5, a2),
              val8 = se2[0] * val4,
              val9 = se2[1] * val4,
              val10 = this.debugSelectedLayerId != null && (val5.id === this.debugSelectedLayerId || String(val5.id) === String(this.debugSelectedLayerId));
            ctx.strokeStyle = val10 ? "#ff3333" : "#00ff44", ctx.lineWidth = fn8(val10 ? 2.5 : 1.2), ctx.beginPath(), ctx.rect(-val8 / 2, -val9 / 2, val8, val9), ctx.stroke(), ctx.restore();
          }
        };
      fn9(this.scene, 0), ctx.restore();
    }
  },
  Qi = null,
  hc = 6;
function apply5() {
  return Qi || (Qi = import("https://cdn.jsdelivr.net/npm/mediabunny@1.55.6/+esm")), Qi;
}
var Ji = class val3 {
    constructor({
      fps: a
    }, b) {
      this.mb = b, this.output = new b.Output({
        format: new b.Mp4OutputFormat(),
        target: new b.BufferTarget()
      }), this.fps = a, this.videoSource = null, this.audioSource = null, this.U = Promise.resolve(), this.ne = null, this.lt = 0, this.ut = 0, this.dt = 0, this.ft = 0;
    }
    static async ["create"]({
      fps: a
    }) {
      let val4 = await apply5();
      return new val3({
        fps: a
      }, val4);
    }
    ["addVideoTrack"]() {
      this.videoSource = new this.mb.EncodedVideoPacketSource("avc"), this.output.addVideoTrack(this.videoSource, {
        frameRate: this.fps
      });
    }
    ["addAudioTrack"]() {
      this.audioSource = new this.mb.EncodedAudioPacketSource("aac"), this.output.addAudioTrack(this.audioSource);
    }
    async ["start"]() {
      await this.output.start();
    }
    ["queueFrame"](a, b) {
      this.lt++, this.dt += a.byteLength;
      let fromEncodedChunk = this.mb.EncodedPacket.fromEncodedChunk(a);
      return this.U = this.U.then(() => this.videoSource.add(fromEncodedChunk, b)).catch(a2 => {
        this.ne || (this.ne = a2);
      }), this.U;
    }
    ["queueAudioPacket"](a, b) {
      this.ut++, this.ft += a.byteLength;
      let fromEncodedChunk = this.mb.EncodedPacket.fromEncodedChunk(a);
      return this.U = this.U.then(() => this.audioSource.add(fromEncodedChunk, b)).catch(a2 => {
        this.ne || (this.ne = a2);
      }), this.U;
    }
    get ["frameCount"]() {
      return this.lt;
    }
    get ["audioCount"]() {
      return this.ut;
    }
    get ["hasAudio"]() {
      return !!this.audioSource;
    }
    get ["byteLength"]() {
      return this.dt;
    }
    get ["audioByteLength"]() {
      return this.ft;
    }
    async ["drain"]() {
      if (await this.U, this.ne) throw this.ne;
    }
    ["cancel"]() {
      this.U = this.U.catch(() => {});
      try {
        if (this.output && typeof this.output.cancel == "function") return this.output.cancel();
      } catch {}
      return Promise.resolve();
    }
    async ["finish"]() {
      return await this.drain(), await this.output.finalize(), this.output.target.buffer;
    }
  },
  pc = [{
    id: "h264",
    codec: "avc1.640033"
  }, {
    id: "h264",
    codec: "avc1.64002A"
  }, {
    id: "h264",
    codec: "avc1.4D0028"
  }, {
    id: "h264",
    codec: "avc1.42E01F"
  }];
function obj15() {
  return {
    webcodecs: typeof globalThis.VideoEncoder == "function" && typeof globalThis.VideoFrame == "function",
    mediaRecorder: typeof globalThis.MediaRecorder == "function",
    audioEncoder: typeof globalThis.AudioEncoder == "function" && typeof globalThis.AudioData == "function" && typeof globalThis.OfflineAudioContext == "function"
  };
}
async function update5({
  width: a,
  height: a2,
  bitrate: a3,
  fps: a4
}) {
  for (let val3 of pc) {
    let obj23 = {
      codec: val3.codec,
      width: a,
      height: a2,
      bitrate: a3,
      framerate: a4,
      latencyMode: "realtime",
      hardwareAcceleration: "prefer-hardware",
      avc: {
        format: "avc"
      }
    };
    try {
      let val4 = await VideoEncoder.isConfigSupported(obj23);
      if (val4 && val4.supported) return {
        ...val3,
        config: obj23
      };
    } catch {}
  }
  return null;
}
async function obj16({
  sampleRate: a = Ft,
  bitrate: a2 = 128000,
  channels: a3 = 2
} = {}) {
  if (typeof globalThis.AudioEncoder != "function") return {
    ok: false,
    reason: "AudioEncoder tidak ada di browser ini"
  };
  let items3 = [a, 48000, 44100, 32000, 24000, 22050, 16000].filter((a4, b, c) => c.indexOf(a4) === b);
  for (let val3 of items3) for (let val4 of [a3, 2, 1].filter((a4, b, c) => c.indexOf(a4) === b)) {
    let obj23 = {
      codec: "mp4a.40.2",
      sampleRate: val3,
      numberOfChannels: val4,
      bitrate: Math.round(a2),
      aac: {
        format: "aac"
      }
    };
    try {
      let val5 = await AudioEncoder.isConfigSupported(obj23);
      if (val5 && val5.supported) return {
        ok: true,
        config: val5.config || obj23,
        sampleRate: val3,
        channels: val4
      };
    } catch {}
  }
  return {
    ok: false,
    reason: "AudioEncoder menolak AAC di semua kombinasi sample rate / channel"
  };
}
async function handle6({
  width: a = 0,
  height: a2 = 0,
  bitrate: a3 = 6000000,
  fps: a4 = 30,
  needAudio: a5 = false
} = {}) {
  let res5 = obj15(),
    obj23 = {
      mode: "none",
      video: {
        ok: false,
        codec: null,
        reason: ''
      },
      audio: {
        ok: !a5,
        needed: !!a5,
        reason: ''
      },
      reason: ''
    };
  if (res5.webcodecs) {
    let val3 = await update5({
      width: a,
      height: a2,
      bitrate: a3,
      fps: a4
    });
    val3 ? (obj23.mode = "webcodecs", obj23.video = {
      ok: true,
      codec: val3.id,
      config: val3.config
    }) : obj23.video = {
      ok: false,
      codec: null,
      reason: "tidak ada profil H.264 yang didukung encoder perangkat ini"
    };
  } else obj23.video = {
    ok: false,
    codec: null,
    reason: "WebCodecs (VideoEncoder/VideoFrame) tidak ada"
  };
  if (a5) {
    if (!res5.audioEncoder) obj23.audio = {
      ok: false,
      needed: true,
      reason: "WebCodecs audio (AudioEncoder/AudioData/OfflineAudioContext) tidak ada"
    };else {
      let val3 = await obj16({
        bitrate: 128000
      });
      obj23.audio = val3.ok ? {
        ok: true,
        needed: true,
        config: val3.config,
        sampleRate: val3.sampleRate,
        channels: val3.channels
      } : {
        ok: false,
        needed: true,
        reason: val3.reason
      };
    }
  }
  return obj23.audioRequestedButUnavailable = a5 && !obj23.audio.ok, obj23.video.ok ? obj23.mode = "webcodecs" : res5.mediaRecorder ? obj23.mode = "mediarecorder" : obj23.mode = "none", obj23.mode === "none" && (obj23.reason = obj23.video.reason || "tidak ada jalur ekspor video yang didukung browser ini"), obj23;
}

export {
  render4, Lt, Ji, Qi, hc, apply5, pc, obj15, update5, obj16, handle6
};
