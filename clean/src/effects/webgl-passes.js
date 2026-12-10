import { setDefaultPrecision, buildParamNameMap, buildFragmentShaderSource, buildVertexShaderSource } from './shader-compiler.js';
import { compileScriptEffect, makeTextState } from './script-runner.js';
import { Oi, parseNumberList, parseHexColor, render, apply, get, obj, ks, _r, ref, vs } from '../core/easing.js';
import { res, ref3, build, obj9, ref5, handle, ref7, max, ref8, get2, update2, build3, compute2, obj10, ref9, ref10, get3, _s, ref12, build4, handle4, process4, compute4, ic, n2, ji, apply4, qi, get4, update3, build5, handle5, omColorToRgba, zs, process5, rc, max2, obj12, get5, update4, obj13, obj14, process6, flag, rn, $t, Gn, we, Xs, Vs } from '../core/geometry.js';

export function installPassMethods(Lt) {
  Object.assign(Lt.prototype, {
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
    },
    ['dn'](a) {
      return zs[process5(a)] || zs.normal;
    },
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
    },
    ['mn'](a, b, c, d) {
      let fn8 = this.fn(b);
      if (!fn8) return a;
      let val3 = this.gl,
        f = this.F(c, d, "blend:");
      return val3.bindFramebuffer(val3.FRAMEBUFFER, f.a.fbo), val3.viewport(0, 0, c, d), val3.disable(val3.BLEND), val3.useProgram(fn8.program), this.E(fn8.attribs), val3.activeTexture(val3.TEXTURE0), val3.bindTexture(val3.TEXTURE_2D, a), val3.activeTexture(val3.TEXTURE1), val3.bindTexture(val3.TEXTURE_2D, this.sceneTarget.tex), fn8.uniforms.u_image && val3.uniform1i(fn8.uniforms.u_image, 0), fn8.uniforms.u_comp && val3.uniform1i(fn8.uniforms.u_comp, 1), val3.drawArrays(val3.TRIANGLES, 0, 6), this.stats.passes++, val3.activeTexture(val3.TEXTURE0), f.a.tex;
    },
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
    },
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
    },
    ['gn'](a, b, c, d) {
      for (let val3 of this.Le(b, a).items) if (!(val3.id !== c || val3.type === "texture")) return val3.channel ? ref3(val3.channel, d, this.ve)[0] || 0 : val3.fallback;
      return 0;
    },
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
    },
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
    },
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
    },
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
    },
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
    },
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
    },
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
    },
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
    },
    ['En'](a) {
      let val3 = this._e[a];
      return val3 || (val3 = this._e[a] = new Float32Array(6)), val3;
    },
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
    },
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
    },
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
  });
}
