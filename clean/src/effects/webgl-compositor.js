import { setDefaultPrecision, buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState } from './script-runner.js';
import { Oi, parseNumberList, parseHexColor, render, apply, get, obj, ks, _r, ref, vs } from '../core/easing.js';
import { res, ref3, build, obj9, ref5, handle, ref7, max, ref8, get2, update2, build3, compute2, obj10, ref9, ref10, get3, _s, ref12, build4, handle4, process4, compute4, ic, n2, ji, apply4, qi, get4, update3, build5, handle5, omColorToRgba, zs, process5, rc, cc, max2, obj12, get5, update4, obj13, obj14, process6, flag, rn, $t, Gn, we, Xs, Vs } from '../core/geometry.js';

export function installCompositorMethods(Lt) {
  Object.assign(Lt.prototype, {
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
    },
    ['se'](a, b) {
      if (a.tn === this.R && a.nn === a.Ae) return a.an;
      let sn = this.sn(a, b);
      return a.tn = this.R, a.nn = a.Ae, a.an = sn, sn;
    },
    ['Je'](a) {
      return a.Fe && a.Ae === this.R ? a.Fe : a.size && a.size.value || [0, 0];
    },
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
    },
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
    },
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
    },
    ['nt'](a, b, c, d) {
      let val3 = this.gl;
      val3.bindTexture(val3.TEXTURE_2D, b.tex), val3.pixelStorei(val3.UNPACK_FLIP_Y_WEBGL, true), val3.pixelStorei(val3.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true), b.w === a.width && b.h === a.height ? val3.texSubImage2D(val3.TEXTURE_2D, 0, 0, 0, val3.RGBA, val3.UNSIGNED_BYTE, a) : val3.texImage2D(val3.TEXTURE_2D, 0, val3.RGBA, val3.RGBA, val3.UNSIGNED_BYTE, a), val3.pixelStorei(val3.UNPACK_FLIP_Y_WEBGL, false), val3.pixelStorei(val3.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_WRAP_S, val3.CLAMP_TO_EDGE), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_WRAP_T, val3.CLAMP_TO_EDGE), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_MIN_FILTER, val3.LINEAR), val3.texParameteri(val3.TEXTURE_2D, val3.TEXTURE_MAG_FILTER, val3.LINEAR);
    },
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
    },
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
    },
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
    },
    ['cn'](a, b, c, d, arg) {
      let val3 = this.gl;
      val3.bindFramebuffer(val3.FRAMEBUFFER, a.fbo), val3.bindTexture(val3.TEXTURE_2D, c.tex);
      let max5 = Math.max(0, b.x + this.padX),
        max6 = Math.max(0, arg - (b.y + this.padY + b.h));
      return val3.copyTexSubImage2D(val3.TEXTURE_2D, 0, 0, 0, max5, max6, b.w, b.h), c;
    },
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
  });
}
