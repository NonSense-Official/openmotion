import { setDefaultPrecision, buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState } from './script-runner.js';
import { Oi, parseNumberList, parseHexColor, render, apply, get, obj, ks, _r, ref, vs } from '../core/easing.js';
import { res, ref3, build, obj9, ref5, handle, ref7, max, ref8, get2, update2, build3, compute2, obj10, ref9, ref10, get3, _s, ref12, build4, handle4, process4, compute4, ic, n2, ji, apply4, qi, get4, update3, build5, handle5, omColorToRgba, zs, process5, rc, max2, obj12, get5, update4, obj13, obj14, process6, flag, rn, $t, Gn, we, Xs, Vs } from '../core/geometry.js';

export function installProgramMethods(Lt, getFetcher) {
  Object.assign(Lt.prototype, {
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
    },
    ["resetProfile"]() {
      this.i && (this.i = this.Be());
    },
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
    },
    ['le']() {
      let val3 = this.i;
      if (!val3 || !val3.ext || val3.pending.length > 256) return null;
      let val4 = this.gl,
        createQuery = val4.createQuery();
      return val4.beginQuery(val3.ext.TIME_ELAPSED_EXT, createQuery), createQuery;
    },
    ['ue'](a, b) {
      let val3 = this.i;
      this.gl.endQuery(val3.ext.TIME_ELAPSED_EXT), val3.pending.push({
        q: a,
        cat: b && b.category || "other",
        id: b && b.id || '?'
      });
    },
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
    },
    ['yt']() {
      let val3 = this.gl;
      this.positionBuffer = val3.createBuffer(), val3.bindBuffer(val3.ARRAY_BUFFER, this.positionBuffer), val3.bufferData(val3.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), val3.STATIC_DRAW), this.texCoordBuffer = val3.createBuffer(), val3.bindBuffer(val3.ARRAY_BUFFER, this.texCoordBuffer), val3.bufferData(val3.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), val3.STATIC_DRAW), this.placeholderTexture = val3.createTexture(), val3.bindTexture(val3.TEXTURE_2D, this.placeholderTexture), val3.texImage2D(val3.TEXTURE_2D, 0, val3.RGBA, 1, 1, 0, val3.RGBA, val3.UNSIGNED_BYTE, new Uint8Array([30, 30, 40, 255])), this.we(), this.blitProgram = this.K(this.de(), this.Ne()), this.blitUniforms = this.J(this.blitProgram), this.blitAttribs = this.Z(this.blitProgram), this.videoProgram = this.K(this.vt(), this.kt()), this.videoUniforms = this.J(this.videoProgram), this.videoAttribs = this.Z(this.videoProgram);
    },
    ['vt']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 a_position;\nin vec2 a_texCoord;\nout vec2 v_texCoord;\nuniform mat3 u_transform;\nuniform vec2 u_sizePx;\nuniform vec4 u_uvRect;\nvoid main() {\n    vec2 local = a_position * u_sizePx * 0.5;\n    vec3 pos = u_transform * vec3(local, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = mix(u_uvRect.xy, u_uvRect.zw, a_texCoord);\n}\n" : "precision highp float;\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nuniform mat3 u_transform;\nuniform vec2 u_sizePx;\nuniform vec4 u_uvRect;\nvoid main() {\n    vec2 local = a_position * u_sizePx * 0.5;\n    vec3 pos = u_transform * vec3(local, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = mix(u_uvRect.xy, u_uvRect.zw, a_texCoord);\n}\n";
    },
    ['kt']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\nuniform sampler2D u_image;\nvoid main() {\n    acFragColor = texture(u_image, v_texCoord);\n}\n" : "precision highp float;\nvarying vec2 v_texCoord;\nuniform sampler2D u_image;\nvoid main() {\n    gl_FragColor = texture2D(u_image, v_texCoord);\n}\n";
    },
    ['de']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 a_position;\nin vec2 a_texCoord;\nout vec2 v_texCoord;\nuniform mat3 u_transform;\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n" : "precision highp float;\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nuniform mat3 u_transform;\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n";
    },
    ['Ne']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\nuniform sampler2D u_image;\nuniform float u_alpha;\nvoid main() {\n    vec4 c = texture(u_image, v_texCoord);\n    // Tekstur premultiplied -> alpha ikut dikalikan ke rgb.\n    acFragColor = vec4(c.rgb * u_alpha, c.a * u_alpha);\n}\n" : "precision highp float;\nvarying vec2 v_texCoord;\nuniform sampler2D u_image;\nuniform float u_alpha;\nvoid main() {\n    vec4 c = texture2D(u_image, v_texCoord);\n    gl_FragColor = vec4(c.rgb * u_alpha, c.a * u_alpha);\n}\n";
    },
    ['we']() {
      let val3 = this.gl;
      val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_WRAP_S, val3.CLAMP_TO_EDGE), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_WRAP_T, val3.CLAMP_TO_EDGE), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_MIN_FILTER, val3.LINEAR), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_MAG_FILTER, val3.LINEAR);
    },
    ['Ue'](a, b) {
      let val3 = this.gl,
        createShader = val3.createShader(a);
      if (val3.shaderSource(createShader, b), val3.compileShader(createShader), !val3.getShaderParameter(createShader, val3.COMPILE_STATUS)) {
        let getShaderInfoLog = val3.getShaderInfoLog(createShader);
        throw val3.deleteShader(createShader), new Error(getShaderInfoLog.split('\x0a')[0]);
      }
      return createShader;
    },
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
    },
    ['J'](a) {
      let val3 = this.gl,
        obj23 = {},
        getProgramParameter = val3.getProgramParameter(a, val3.ACTIVE_UNIFORMS);
      for (let n = 0; n < getProgramParameter; n++) {
        let getActiveUniform = val3.getActiveUniform(a, n);
        getActiveUniform && (obj23[getActiveUniform.name.replace(/\[0\]$/, '')] = val3.getUniformLocation(a, getActiveUniform.name));
      }
      return obj23;
    },
    ['Z'](a) {
      let val3 = this.gl;
      return {
        a_position: val3.getAttribLocation(a, "a_position"),
        a_texCoord: val3.getAttribLocation(a, "a_texCoord")
      };
    },
    ['E'](a) {
      let val3 = this.gl;
      a.a_position >= 0 && (val3.bindBuffer(val3.ARRAY_BUFFER, this.positionBuffer), val3.enableVertexAttribArray(a.a_position), val3.vertexAttribPointer(a.a_position, 2, val3.FLOAT, false, 0, 0)), a.a_texCoord >= 0 && (val3.bindBuffer(val3.ARRAY_BUFFER, this.texCoordBuffer), val3.enableVertexAttribArray(a.a_texCoord), val3.vertexAttribPointer(a.a_texCoord, 2, val3.FLOAT, false, 0, 0));
    },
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
    },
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
    },
    ['Tt']() {
      let val3 = this.gl;
      for (let val4 of this.targets.values()) for (let val5 of [val4.a, val4.ee]) val5 && (val3.deleteTexture(val5.tex), val3.deleteFramebuffer(val5.fbo));
      this.targets.clear(), this.targetBytes = 0;
    },
    ["setScene"](a) {
      if (a) get2(a);
      this.scene = a, this.autoSizeScale = n2(a), this.sizeScale = this.autoSizeScale, this.log("[SCENE] Satuan ukuran layer: x" + this.sizeScale + (this.sizeScale === 2 ? " (AM menyimpan size dalam satuan proxy 1/2)" : '')), this.setResolution(this.workHeight);
    },
    ["setResolution"](a) {
      this.workHeight = Math.max(180, Math.round(a)), this.workWidth = this.scene ? Math.max(2, Math.round(this.scene.width / this.scene.height * this.workHeight)) : this.workHeight, this.canvas.width = this.workWidth, this.canvas.height = this.workHeight, this.baseWidth = this.workWidth, this.baseHeight = this.workHeight, this.Oe(), this.log("[SCENE] Resolusi render: " + this.workWidth + 'x' + this.workHeight);
    },
    ['Oe']() {
      let max5 = Math.max(0, this.overscan || 0);
      this.padX = max5 > 0 ? Math.round(this.baseWidth * max5) : 0, this.padY = max5 > 0 ? Math.round(this.baseHeight * max5) : 0, this.surfWidth = this.baseWidth + 2 * this.padX, this.surfHeight = this.baseHeight + 2 * this.padY, this.raster.width = this.surfWidth, this.raster.height = this.surfHeight, this.targets && this.Tt(), this.rasterCache = new Map(), this.rasterCache.set(this.surfWidth + 'x' + this.surfHeight, {
        canvas: this.raster,
        ctx: this.rasterCtx
      }), this.O = {
        origin: [-this.padX / this.baseWidth, -this.padY / this.baseHeight],
        size: [this.surfWidth / this.baseWidth, this.surfHeight / this.baseHeight]
      }, this.P = null, this.Ee = null;
    },
    ['Mt']() {
      let val3 = this.scene,
        val4 = this.hiddenLayers ? this.hiddenLayers.size : 0;
      (this.He !== val3 || this.St !== val4 || this.At !== this.ye) && (this.He = val3, this.St = val4, this.At = this.ye, this.Ft = this.Ct(val3));
      let val5 = this.Ft;
      val5 !== this.overscan && (this.overscan = val5, this.Oe(), this.log("[SCENE] Overscan " + (val5 ? Math.round(val5 * 100) + '%' : "mati") + ": permukaan " + this.surfWidth + 'x' + this.surfHeight));
    },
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
    },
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
    },
    ["attachVideoElement"](a) {
      if (!a || a.tagName !== "VIDEO" || (this.ie.add(a), typeof a.requestVideoFrameCallback != "function")) return;
      let get23 = this.j.get(a);
      get23 || (get23 = {
        active: true,
        id: 0
      }, this.j.set(a, get23)), get23.id || this.ze(a, get23);
    },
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
    },
    ['Te'](a) {
      let get23 = this.j.get(a);
      if (get23) {
        if (typeof a.cancelVideoFrameCallback == "function" && get23.id) try {
          a.cancelVideoFrameCallback(get23.id);
        } catch {}
        get23.id = 0;
      }
    },
    ["detachVideoElement"](a) {
      this.ie.delete(a);
      let get23 = this.j.get(a);
      if (get23 && (get23.active = false, this.j.delete(a), typeof a.cancelVideoFrameCallback == "function" && get23.id)) try {
        a.cancelVideoFrameCallback(get23.id);
      } catch {}
    },
    ["consumeVideoFrame"]() {
      let val3 = this.videoFramePending;
      return this.videoFramePending = false, val3;
    },
    ["setMediaMode"](a) {
      this.mediaMode = a === "export" ? "export" : "preview";
    },
    ['Xe']() {
      let set = new Set();
      for (let val3 of this.images.values()) val3 && val3.tagName === "VIDEO" && set.add(val3);
      return set;
    },
    ['me'](a) {
      let val3 = a.fillVideo || a.fillImage;
      return this.images.get(val3) || a.fillVideo && this.images.get(a.fillVideo) || a.fillImage && this.images.get(a.fillImage) || void 0;
    },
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
  });
}
