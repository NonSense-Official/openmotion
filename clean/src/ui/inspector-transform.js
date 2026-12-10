import { I, uiState, registerUiAction, callUiAction, getUiAction, isDockMode, updateParentButtonState } from './ui-store.js';
import { escapeHtml } from '../utils/ui-helpers.js';
import { liveShapeState, closeLiveShape, createValueSpinner, createRotateView, closeEditPoints, removeEditPointsCanvasOverlay } from './live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from './text-editor.js';
import { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

  function renderMoveTransform(contentEl, layer) {
    const I = window.__AM_INTERNAL || {};
    if (!layer) return;

    let activeTab = "move";
    let isPivotMode = false;
    let isZMode = false;
    let isScaleLinked = true;

    function getTransform() {
      if (!layer.transform) {
        layer.transform = {
          location: { value: [0, 0, 0], kfs: [] },
          pivot: { value: [0, 0, 0], kfs: [] },
          rotation: { value: 0, kfs: [] },
          scale: { value: [1, 1], kfs: [] },
          skew: { value: [0, 0], kfs: [] }
        };
      }
      return layer.transform;
    }

    function getPropKey() {
      if (activeTab === "move") return isPivotMode ? "pivot" : "loc";
      if (activeTab === "rotate") return "rot";
      if (activeTab === "scale") return "sc";
      if (activeTab === "skew") return "skew";
      return "loc";
    }

    function checkHasKeyframe() {
      const t = getTransform();
      const propKey = getPropKey();
      let keyable = null;
      if (propKey === "loc") keyable = t.location;
      else if (propKey === "pivot") keyable = t.pivot;
      else if (propKey === "rot") keyable = t.rotation;
      else if (propKey === "sc") keyable = t.scale;
      else if (propKey === "skew") keyable = t.skew;

      const tSec = ((I.H || 0) / 1000);
      return !!(keyable && keyable.kfs && keyable.kfs.some(k => Math.abs(Number(k.t) - tSec) < 0.002));
    }

    function commitTransform(propKey) {
      layer.userTouched = true;
      I.V = true;
      if (I.render8) I.render8();
      if (I.bind4) I.bind4();
      if (I.omScheduleSave) I.omScheduleSave();
    }

    function render() {
      const t = getTransform();
      const hasKf = checkHasKeyframe();

      const locVal = (t.location && Array.isArray(t.location.value)) ? t.location.value : [0, 0, 0];
      const pvtVal = (t.pivot && Array.isArray(t.pivot.value)) ? t.pivot.value : [0, 0, 0];
      const rotVal = (t.rotation != null && typeof t.rotation.value === "number") ? t.rotation.value : (Number(t.rotation) || 0);
      const scVal = (t.scale && Array.isArray(t.scale.value)) ? t.scale.value : [1, 1];
      const skewVal = (t.skew && Array.isArray(t.skew.value)) ? t.skew.value : [0, 0];

      const curX = isPivotMode ? Math.round(pvtVal[0] || 0) : Math.round(locVal[0] || 0);
      const curY = isPivotMode ? Math.round(pvtVal[1] || 0) : Math.round(locVal[1] || 0);
      const curZ = isPivotMode ? Math.round(pvtVal[2] || 0) : Math.round(locVal[2] || 0);
      const curRot = (Math.round(rotVal * 10) / 10).toFixed(1);
      const curScaleW = Math.round((scVal[0] || 1) * 100);
      const curScaleH = Math.round((scVal[1] || 1) * 100);
      const curSkewX = (Math.round((skewVal[0] || 0) * 10) / 10).toFixed(1);
      const curSkewY = (Math.round((skewVal[1] || 0) * 10) / 10).toFixed(1);

      contentEl.innerHTML = `
        <div class="am-mt-root">
          <!-- Left Rail (fragment_settings_base.xml) -->
          <div class="am-mt-sidebar-left">
            <button type="button" id="am-mt-btn-back" class="am-vol-side-btn" title="Kembali">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <button type="button" id="am-mt-btn-kf" class="am-vol-side-btn ${hasKf ? 'active' : ''}" title="${hasKf ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="${hasKf ? '#00ffa8' : 'none'}" stroke="${hasKf ? '#00ffa8' : '#fff'}" stroke-width="2">
                <path d="M12 2L4 12l8 10 8-10L12 2z"/>
              </svg>
            </button>
            <button type="button" id="am-mt-btn-curve" class="am-vol-side-btn" title="Kurva Easing">
              <img src="./icons/ac_ic_anim_curve.svg" alt="Curve">
            </button>
            <div style="flex:1;"></div>
          </div>

          <!-- Center Content Area -->
          <div class="am-mt-center">
            ${activeTab === "move" ? `
              <!-- Location Readouts: locationXYHolder & locationZ -->
              <div class="am-mt-top-readouts">
                <div class="am-mt-pill-group">
                  <div class="am-mt-pill clickable ${!isZMode ? 'selected' : ''}" id="am-mt-readout-xy">
                    <span class="am-mt-pill-val" id="am-mt-val-x">${curX}</span>
                    <span class="am-mt-pill-lbl">X</span>
                    <span style="color:rgba(255,255,255,0.2);margin:0 2px;">|</span>
                    <span class="am-mt-pill-val" id="am-mt-val-y">${curY}</span>
                    <span class="am-mt-pill-lbl">Y</span>
                  </div>
                </div>
                <div class="am-mt-pill clickable ${isZMode ? 'selected' : ''}" id="am-mt-readout-z" style="margin-left: 8px;">
                  <span class="am-mt-pill-val" id="am-mt-val-z">${curZ}</span>
                  <span class="am-mt-pill-lbl">Z</span>
                </div>
              </div>

              <!-- Trackpad: ControlPad (@id/trackpad / @id/pivotPad) -->
              <div class="am-mt-pad" id="am-mt-trackpad">
                <div class="am-mt-corner am-mt-nw"></div>
                <div class="am-mt-corner am-mt-ne"></div>
                <div class="am-mt-corner am-mt-sw"></div>
                <div class="am-mt-corner am-mt-se"></div>

                ${isZMode ? `
                  <div class="am-mt-z-guide-wrap">
                    <svg class="am-mt-z-arrow" viewBox="0 0 24 24" fill="none" stroke="#00ffa8" stroke-width="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
                    <span class="am-mt-z-text">Sesuaikan posisi Z</span>
                    <svg class="am-mt-z-arrow" viewBox="0 0 24 24" fill="none" stroke="#00ffa8" stroke-width="2.5"><path d="M12 5v14m7-7l-7 7-7-7"/></svg>
                  </div>
                ` : `
                  <div class="am-mt-pad-guide" id="am-mt-pad-guide">
                    ${isPivotMode ? 'Geser di sini untuk memindahkan poros' : 'Geser di sini untuk memindahkan layer'}
                  </div>
                `}
              </div>
            ` : ''}

            ${activeTab === "rotate" ? `
              <!-- Rotate Dial: RotateView (@id/rotatePad) -->
              <div class="am-mt-top-readouts">
                <div class="am-mt-pill selected" style="min-width: 90px;">
                  <span class="am-mt-pill-val" id="am-mt-val-rot">${curRot}°</span>
                  <span class="am-mt-pill-lbl">SUDUT</span>
                </div>
              </div>

              <canvas id="am-mt-rotate-canvas" class="am-mt-rotate-canvas"></canvas>
            ` : ''}

            ${activeTab === "scale" ? `
              <!-- Scale Readouts: elementWidth, elementLink, elementHeight -->
              <div class="am-mt-top-readouts">
                <div class="am-mt-pill selected" id="am-mt-readout-sx">
                  <span class="am-mt-pill-val" id="am-mt-val-sx">${curScaleW} px</span>
                  <span class="am-mt-pill-lbl">LEBAR</span>
                </div>
                <button type="button" id="am-mt-btn-link" class="am-mt-link-btn ${isScaleLinked ? 'active' : ''}" title="${isScaleLinked ? 'Buka Kunci Rasio' : 'Kunci Rasio'}">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                    ${isScaleLinked ? `
                      <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/>
                      <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
                    ` : `
                      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                      <path d="M15 3h6v6"/>
                      <path d="M10 14L21 3"/>
                    `}
                  </svg>
                </button>
                <div class="am-mt-pill selected" id="am-mt-readout-sy">
                  <span class="am-mt-pill-val" id="am-mt-val-sy">${curScaleH} px</span>
                  <span class="am-mt-pill-lbl">TINGGI</span>
                </div>
              </div>

              <div class="am-mt-scale-desc">
                ${isScaleLinked ? 'Rasio skala terkunci: lebar dan tinggi seimbang' : 'Rasio skala bebas: atur lebar dan tinggi terpisah'}
              </div>

              <!-- Scale Spinners: ValueSpinner (@id/scaleSpinner vs @id/scaleSpinnerWidth/@id/scaleSpinnerHeight) -->
              <div class="am-mt-spinners-container">
                ${isScaleLinked ? `
                  <div class="am-mt-spinner-row">
                    <div class="am-mt-spinner-box">
                      <canvas id="am-mt-scale-spinner" class="am-mt-spinner-canvas"></canvas>
                    </div>
                  </div>
                ` : `
                  <div class="am-mt-spinner-row">
                    <span class="am-mt-spinner-label">LEBAR</span>
                    <div class="am-mt-spinner-box">
                      <canvas id="am-mt-scale-w-spinner" class="am-mt-spinner-canvas"></canvas>
                    </div>
                  </div>
                  <div class="am-mt-spinner-row">
                    <span class="am-mt-spinner-label">TINGGI</span>
                    <div class="am-mt-spinner-box">
                      <canvas id="am-mt-scale-h-spinner" class="am-mt-spinner-canvas"></canvas>
                    </div>
                  </div>
                `}
              </div>
            ` : ''}

            ${activeTab === "skew" ? `
              <!-- Skew Readouts: skewAmountX & skewAmountY -->
              <div class="am-mt-top-readouts">
                <div class="am-mt-pill selected" id="am-mt-readout-skewx">
                  <span class="am-mt-pill-val" id="am-mt-val-skewx">${curSkewX}°</span>
                  <span class="am-mt-pill-lbl">X SKEW</span>
                </div>
                <div class="am-mt-pill selected" id="am-mt-readout-skewy" style="margin-left: 8px;">
                  <span class="am-mt-pill-val" id="am-mt-val-skewy">${curSkewY}°</span>
                  <span class="am-mt-pill-lbl">Y SKEW</span>
                </div>
              </div>

              <!-- Skew Spinners: ValueSpinner (@id/skewSpinnerX & @id/skewSpinnerY) -->
              <div class="am-mt-spinners-container">
                <div class="am-mt-spinner-row">
                  <span class="am-mt-spinner-label">KEMIRINGAN X</span>
                  <div class="am-mt-spinner-box">
                    <canvas id="am-mt-skew-x-spinner" class="am-mt-spinner-canvas"></canvas>
                  </div>
                </div>
                <div class="am-mt-spinner-row">
                  <span class="am-mt-spinner-label">KEMIRINGAN Y</span>
                  <div class="am-mt-spinner-box">
                    <canvas id="am-mt-skew-y-spinner" class="am-mt-spinner-canvas"></canvas>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>

          <!-- Right Rail Tabs (fragment_move_transform.xml tabs) -->
          <div class="am-mt-sidebar-right">
            <button type="button" id="am-mt-tab-move" class="am-mt-tab-btn ${activeTab === 'move' ? 'active' : ''}" title="${isPivotMode ? 'Mode Titik Poros (Klik untuk Layer)' : 'Mode Layer (Klik untuk Titik Poros)'}">
              <img src="./icons/${isPivotMode ? 'ac_ic_move_pivot.svg' : 'ac_ic_move.svg'}" alt="Move">
            </button>
            <button type="button" id="am-mt-tab-rotate" class="am-mt-tab-btn ${activeTab === 'rotate' ? 'active' : ''}" title="Rotasi">
              <img src="./icons/ac_ic_rotate.svg" alt="Rotate">
            </button>
            <button type="button" id="am-mt-tab-scale" class="am-mt-tab-btn ${activeTab === 'scale' ? 'active' : ''}" title="Skala & Ukuran">
              <img src="./icons/ac_ic_scale.svg" alt="Scale">
            </button>
            <button type="button" id="am-mt-tab-skew" class="am-mt-tab-btn ${activeTab === 'skew' ? 'active' : ''}" title="Kemiringan (Skew)">
              <img src="./icons/ac_ic_skew.svg" alt="Skew">
            </button>
          </div>
        </div>
      `;

      // ── Event Bindings ──
      const btnBack = document.getElementById("am-mt-btn-back");
      const btnKf = document.getElementById("am-mt-btn-kf");
      const btnCurve = document.getElementById("am-mt-btn-curve");
      const tabMove = document.getElementById("am-mt-tab-move");
      const tabRotate = document.getElementById("am-mt-tab-rotate");
      const tabScale = document.getElementById("am-mt-tab-scale");
      const tabSkew = document.getElementById("am-mt-tab-skew");
      const btnLink = document.getElementById("am-mt-btn-link");

      if (btnBack) {
        btnBack.addEventListener("click", () => {
          const sub = document.getElementById("am-subpanel-container");
          if (sub) sub.classList.remove("open");
          const ep = document.getElementById("am-element-edit-panel");
          if (ep) ep.style.display = "flex";
        });
      }

      if (btnKf) {
        btnKf.addEventListener("click", () => {
          const propKey = getPropKey();
          if (typeof window.omKfInsert === "function") {
            window.omKfInsert(propKey, layer);
          } else if (I.omKfInsert) {
            I.omKfInsert(propKey, layer);
          }
          render();
        });
      }

      if (btnCurve) {
        btnCurve.addEventListener("click", () => {
          const propKey = getPropKey();
          if (typeof window.omOpenCurveEditor === "function") {
            window.omOpenCurveEditor({
              prop: propKey,
              layer,
              title: activeTab.toUpperCase(),
              onBack: () => callUiAction('openSubpanel', "Move & Transform", renderMoveTransform)
            });
          }
        });
      }

      if (tabMove) {
        tabMove.addEventListener("click", () => {
          if (activeTab === "move") {
            isPivotMode = !isPivotMode;
          } else {
            activeTab = "move";
          }
          render();
        });
      }
      if (tabRotate) {
        tabRotate.addEventListener("click", () => {
          activeTab = "rotate";
          render();
        });
      }
      if (tabScale) {
        tabScale.addEventListener("click", () => {
          activeTab = "scale";
          render();
        });
      }
      if (tabSkew) {
        tabSkew.addEventListener("click", () => {
          activeTab = "skew";
          render();
        });
      }

      if (btnLink) {
        btnLink.addEventListener("click", () => {
          isScaleLinked = !isScaleLinked;
          render();
        });
      }

      // ── Tab 0: Move / Pivot & Z Trackpad ──
      const pillXY = document.getElementById("am-mt-readout-xy");
      const pillZ = document.getElementById("am-mt-readout-z");
      if (pillXY) {
        pillXY.addEventListener("click", () => {
          isZMode = false;
          render();
        });
      }
      if (pillZ) {
        pillZ.addEventListener("click", () => {
          isZMode = true;
          render();
        });
      }

      const trackpad = document.getElementById("am-mt-trackpad");
      if (trackpad) {
        let startX = 0, startY = 0, initX = 0, initY = 0, initZ = 0;
        let isDragging = false;

        trackpad.addEventListener("pointerdown", e => {
          isDragging = true;
          trackpad.setPointerCapture(e.pointerId);
          startX = e.clientX;
          startY = e.clientY;
          const targetArr = isPivotMode ? pvtVal : locVal;
          initX = targetArr[0] || 0;
          initY = targetArr[1] || 0;
          initZ = targetArr[2] || 0;
        });

        trackpad.addEventListener("pointermove", e => {
          if (!isDragging) return;
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          const targetKeyable = isPivotMode ? (t.pivot || { value: [0, 0, 0] }) : (t.location || { value: [0, 0, 0] });
          if (!targetKeyable.value) targetKeyable.value = [0, 0, 0];

          if (isZMode) {
            targetKeyable.value[2] = Math.round(initZ - dy * 2);
            const rz = document.getElementById("am-mt-val-z");
            if (rz) rz.textContent = targetKeyable.value[2];
          } else {
            targetKeyable.value[0] = Math.round(initX + dx);
            targetKeyable.value[1] = Math.round(initY + dy);
            const rx = document.getElementById("am-mt-val-x");
            const ry = document.getElementById("am-mt-val-y");
            if (rx) rx.textContent = targetKeyable.value[0];
            if (ry) ry.textContent = targetKeyable.value[1];
          }

          commitTransform(isPivotMode ? "pivot" : "loc");
        });

        const stopDrag = e => {
          if (!isDragging) return;
          isDragging = false;
          try { trackpad.releasePointerCapture(e.pointerId); } catch (_) {}
          render();
        };
        trackpad.addEventListener("pointerup", stopDrag);
        trackpad.addEventListener("pointercancel", stopDrag);
      }

      // ── Tab 1: RotateView Canvas ──
      const rotCanvas = document.getElementById("am-mt-rotate-canvas");
      if (rotCanvas) {
        createRotateView(rotCanvas, {
          getVal: () => {
            const r = (t.rotation != null && typeof t.rotation.value === "number") ? t.rotation.value : (Number(t.rotation) || 0);
            return r;
          },
          setVal: (v) => {
            if (t.rotation == null || typeof t.rotation === "number") {
              t.rotation = { value: v, kfs: [] };
            } else {
              t.rotation.value = v;
            }
            const valEl = document.getElementById("am-mt-val-rot");
            if (valEl) valEl.textContent = (Math.round(v * 10) / 10).toFixed(1) + "°";
            commitTransform("rot");
          }
        });
      }

      // ── Tab 2: Scale ValueSpinners ──
      if (activeTab === "scale") {
        if (isScaleLinked) {
          const sCanvas = document.getElementById("am-mt-scale-spinner");
          if (sCanvas) {
            createValueSpinner(sCanvas, {
              min: 1,
              max: 5000,
              step: 1,
              getVal: () => Math.round((scVal[0] || 1) * 100),
              setVal: (v) => {
                const norm = Math.max(0.01, v / 100);
                if (!t.scale) t.scale = { value: [1, 1], kfs: [] };
                t.scale.value = [norm, norm];
                const rx = document.getElementById("am-mt-val-sx");
                const ry = document.getElementById("am-mt-val-sy");
                if (rx) rx.textContent = Math.round(v) + " px";
                if (ry) ry.textContent = Math.round(v) + " px";
                commitTransform("sc");
              }
            });
          }
        } else {
          const sWCanvas = document.getElementById("am-mt-scale-w-spinner");
          const sHCanvas = document.getElementById("am-mt-scale-h-spinner");
          if (sWCanvas) {
            createValueSpinner(sWCanvas, {
              min: 1,
              max: 5000,
              step: 1,
              getVal: () => Math.round((scVal[0] || 1) * 100),
              setVal: (v) => {
                const norm = Math.max(0.01, v / 100);
                if (!t.scale) t.scale = { value: [1, 1], kfs: [] };
                t.scale.value[0] = norm;
                const rx = document.getElementById("am-mt-val-sx");
                if (rx) rx.textContent = Math.round(v) + " px";
                commitTransform("sc");
              }
            });
          }
          if (sHCanvas) {
            createValueSpinner(sHCanvas, {
              min: 1,
              max: 5000,
              step: 1,
              getVal: () => Math.round((scVal[1] || 1) * 100),
              setVal: (v) => {
                const norm = Math.max(0.01, v / 100);
                if (!t.scale) t.scale = { value: [1, 1], kfs: [] };
                t.scale.value[1] = norm;
                const ry = document.getElementById("am-mt-val-sy");
                if (ry) ry.textContent = Math.round(v) + " px";
                commitTransform("sc");
              }
            });
          }
        }
      }

      // ── Tab 3: Skew ValueSpinners ──
      if (activeTab === "skew") {
        const skXCanvas = document.getElementById("am-mt-skew-x-spinner");
        const skYCanvas = document.getElementById("am-mt-skew-y-spinner");
        if (skXCanvas) {
          createValueSpinner(skXCanvas, {
            min: -180,
            max: 180,
            step: 0.5,
            isAngle: true,
            getVal: () => (Math.round((skewVal[0] || 0) * 10) / 10),
            setVal: (v) => {
              if (!t.skew) t.skew = { value: [0, 0], kfs: [] };
              t.skew.value[0] = v;
              const rx = document.getElementById("am-mt-val-skewx");
              if (rx) rx.textContent = v.toFixed(1) + "°";
              commitTransform("skew");
            }
          });
        }
        if (skYCanvas) {
          createValueSpinner(skYCanvas, {
            min: -180,
            max: 180,
            step: 0.5,
            isAngle: true,
            getVal: () => (Math.round((skewVal[1] || 0) * 10) / 10),
            setVal: (v) => {
              if (!t.skew) t.skew = { value: [0, 0], kfs: [] };
              t.skew.value[1] = v;
              const ry = document.getElementById("am-mt-val-skewy");
              if (ry) ry.textContent = v.toFixed(1) + "°";
              commitTransform("skew");
            }
          });
        }
      }
    }

    render();
  }


export { renderMoveTransform };
