import { setDefaultPrecision, buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState } from './script-runner.js';
import { Oi, parseNumberList, parseHexColor, render, apply, get, obj, ks, _r, ref, vs } from '../core/easing.js';
import { res, ref3, build, obj9, ref5, handle, ref7, max, ref8, get2, update2, build3, compute2, obj10, ref9, ref10, get3, _s, ref12, build4, handle4, process4, compute4, ic, n2, ji, apply4, qi, get4, update3, build5, handle5, omColorToRgba, zs, process5, rc, max2, obj12, get5, update4, obj13, obj14, process6, flag, rn, $t, Gn, we, Xs, Vs } from '../core/geometry.js';
import { installProgramMethods } from './webgl-programs.js';
import { installLayerDrawMethods } from './webgl-layer-draw.js';
import { installPassMethods } from './webgl-passes.js';
import { installCompositorMethods } from './webgl-compositor.js';
import { render4, Ji, hc, apply5, pc, obj15, update5, obj16, handle6 } from './webgl-recorder.js';

let _effectFetcher = null;
export function setEffectFetcher(fn) {
  _effectFetcher = fn;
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
};

installProgramMethods(Lt, () => _effectFetcher);
installLayerDrawMethods(Lt, () => _effectFetcher);
installCompositorMethods(Lt);
installPassMethods(Lt);

export {
  render4, Lt, Ji, hc, apply5, pc, obj15, update5, obj16, handle6
};
