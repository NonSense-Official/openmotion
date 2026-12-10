import { setDefaultPrecision, buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState } from './script-runner.js';
import { Oi, parseNumberList, parseHexColor, render, apply, get, obj, ks, _r, ref, vs } from '../core/easing.js';
import { res, ref3, build, obj9, ref5, handle, ref7, max, ref8, get2, update2, build3, compute2, obj10, ref9, ref10, get3, _s, ref12, build4, handle4, process4, compute4, ic, n2, ji, apply4, qi, get4, update3, build5, handle5, omColorToRgba, zs, process5, rc, max2, obj12, get5, update4, obj13, obj14, process6, flag, rn, $t, Gn, we, Xs, Vs } from '../core/geometry.js';

import { render4 } from './webgl-recorder.js';
import { rt } from '../core/runtime-shared.js';

export function installLayerDrawMethods(Lt, getFetcher) {
  Object.assign(Lt.prototype, {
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
    },
    ["playMedia"](a = 1) {
      this.mediaPlaying = true, this.mediaRate = Math.max(0.0625, Math.min(16, Number(a) || 1));
      let ge2 = this.Ge(this.timeMs);
      for (let val3 of this.Xe()) {
        val3.je = null, val3.Re = void 0, ge2.has(val3) ? this.attachVideoElement(val3) : this.Te(val3);
        try {
          val3.playbackRate = this.mediaRate, val3.paused && val3.play().catch(() => {});
        } catch {}
      }
    },
    ["pauseMedia"]() {
      this.mediaPlaying = false;
      for (let val3 of this.Xe()) {
        this.Te(val3);
        try {
          val3.pause();
        } catch {}
      }
    },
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
    },
    ['It'](a, b) {
      let val3 = a.je;
      if (val3 == null) return false;
      if (Math.abs(b - val3) < 0.002) return true;
      if (b < val3) return false;
      let val4 = a.Re,
        val5 = a.Ve;
      return !Number.isFinite(val4) || !Number.isFinite(val5) || val5 <= 0 ? Math.abs(b - val3) < 0.004 : val4 > b + 0.000001 ? false : b < val4 + val5 - 0.002;
    },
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
    },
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
    },
    async ["loadEffect"](id, b) {
      if (!id) return false;
      if (this.programs.has(id)) return true;
      try {
        let fetcher = b || (getFetcher && getFetcher());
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
    },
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
    },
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
    },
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
    },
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
    },
    ['fe'](a, b) {
      let val3 = this.workHeight / (a.N || this.scene).height;
      return qi[0] = Math.max(1, Math.round(b[0] * val3)), qi[1] = Math.max(1, Math.round(b[1] * val3)), qi;
    },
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
    },
    ['$'](a, b, c) {
      a.beginPath();
      for (let val3 of b) val3[0] === 'M' ? a.moveTo(val3[1] * c, val3[2] * c) : val3[0] === 'L' ? a.lineTo(val3[1] * c, val3[2] * c) : val3[0] === 'C' ? a.bezierCurveTo(val3[1] * c, val3[2] * c, val3[3] * c, val3[4] * c, val3[5] * c, val3[6] * c) : val3[0] === 'Z' && a.closePath();
    },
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
    },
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
    },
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
    },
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
    },
    ['Ht']() {
      let val3 = this.raster.width,
        val4 = this.raster.height;
      return !this.P || this.P.width !== val3 || this.P.height !== val4 ? (this.P = document.createElement("canvas"), this.P.width = val3, this.P.height = val4, this.Ee = this.P.getContext('2d')) : this.P.width = val3, this.Ee;
    },
    ['qe'](a, b, c, d, arg, arg2, arg3, arg4) {
      let val3 = arg2 || "centered";
      a.save(), a.strokeStyle = arg, a.lineJoin = arg4 || "round", a.lineCap = arg3 || "round", val3 === "inside" ? (this.$(a, b, c), a.clip(), this.$(a, b, c), a.lineWidth = d * c * 2, a.stroke()) : val3 === "outside" ? (this.$(a, b, c), a.rect(-100000, -100000, 100000 * 2, 100000 * 2), a.clip("evenodd"), this.$(a, b, c), a.lineWidth = d * c * 2, a.stroke()) : (this.$(a, b, c), a.lineWidth = d * c, a.stroke()), a.restore();
    },
    ['Ye'](a, b, c) {
      a.moveTo(b[0][0] * c, b[0][1] * c);
      for (let n = 1; n < b.length; n++) a.lineTo(b[n][0] * c, b[n][1] * c);
    },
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
    },
    ["setMediaMode"](a) {
      this.mediaMode = a;
    },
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
    },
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
    },
    ['Gt'](a) {
      let val3 = -1;
      if (typeof a.getVideoPlaybackQuality == "function") try {
        let getVideoPlaybackQuality = a.getVideoPlaybackQuality();
        getVideoPlaybackQuality && typeof getVideoPlaybackQuality.totalVideoFrames == "number" && (val3 = getVideoPlaybackQuality.totalVideoFrames);
      } catch {}
      val3 < 0 && typeof a.webkitDecodedFrameCount == "number" && (val3 = a.webkitDecodedFrameCount);
      let val4 = Number.isFinite(a.currentTime) ? a.currentTime : 0;
      return val3 + '@' + val4.toFixed(4) + '@' + a.videoWidth + 'x' + a.videoHeight;
    },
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
    },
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
    },
    ['qt'](a, b, c, d, arg) {
      const strokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
      let strokeSize = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
      if (a.strokeKeyable && a.strokeKeyable.kfs && a.strokeKeyable.kfs.length) {
        strokeSize = ref3(a.strokeKeyable, this.H !== undefined ? this.H / 1000 : (rt.H / 1000))[0] || 0;
      }
      const strokeColArr = a.strokeColor ? (typeof a.strokeColor === "string" ? parseHexColor(a.strokeColor) : a.strokeColor) : (a.border && a.border.color ? a.border.color : [1, 1, 1, 1]);
      const strokeDir = a.strokePosition || (a.border ? a.border.direction : "outside");

      const shadowOn = a.shadowEnabled !== undefined ? !!a.shadowEnabled : !!(a.shadow && a.shadow.enabled !== false);
      let shadowSize = a.shadowRadius !== undefined ? Number(a.shadowRadius) : (a.shadow ? Number(a.shadow.size) : 0);
      if (a.shadowKeyable && a.shadowKeyable.kfs && a.shadowKeyable.kfs.length) {
        shadowSize = ref3(a.shadowKeyable, this.H !== undefined ? this.H / 1000 : (rt.H / 1000))[0] || 0;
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
    },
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
    },
    ['Qt'](a) {
      let val3 = this.rasterCtx;
      if (!val3 || !a || !a.video || !a.src || !a.m || a.video.readyState < 2) return;
      let val4 = a.m,
        val5 = a.src;
      val3.save(), val3.setTransform(val4[0], val4[1], val4[2], val4[3], val4[4], val4[5]), val3.globalAlpha = 1, val3.globalCompositeOperation = "source-over", val3.drawImage(a.video, val5[0], val5[1], val5[2], val5[3], -a.w / 2, -a.h / 2, a.w, a.h), val3.restore();
    },
    ['Ke'](a) {
      let val3 = a && a.message ? String(a.message) : String(a);
      if (a && (a.name === "SecurityError" || /security/i.test(val3))) {
        if (!this.directVideoEnabled) return;
        this.directVideoEnabled = false, this.log("[SCENE] Jalur tekstur video dimatikan (" + val3.split('\x0a')[0] + "). Kembali ke raster kanvas 2D.");
        return;
      }
      this.Pe || (this.Pe = true, this.log("[SCENE] Frame video dilewati ke jalur kanvas: " + val3.split('\x0a')[0]));
    },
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
    },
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
    },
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
  });
}
