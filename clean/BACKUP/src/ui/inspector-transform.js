import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction, isDockMode, updateParentButtonState } from './ui-store.js';
import { escapeHtml } from './dom-formatting.js';
import { liveShapeState, closeLiveShape, createValueSpinner, createRotateView, closeEditPoints, removeEditPointsCanvasOverlay } from './live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from './text-editor.js';
import { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

  function renderMoveTransform(contentEl, layer) {
    const mcInternal = window.__MC_INTERNAL || {};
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

      const tSec = ((mcInternal.playheadTimeMs || 0) / 1000);
      return !!(keyable && keyable.kfs && keyable.kfs.some(k => Math.abs(Number(k.t) - tSec) < 0.002));
    }

    function commitTransform(propKey) {
      layer.userTouched = true;
      mcInternal.isDirty = true;
      if (mcInternal.refreshInspector) mcInternal.refreshInspector();
      if (mcInternal.renderTimeline) mcInternal.renderTimeline();
      if (mcInternal.mcScheduleSave) mcInternal.mcScheduleSave();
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
        <div class="mc-mt-root">
          
          <div class="mc-mt-sidebar-left">
            <button type="button" id="mc-mt-btn-back" class="mc-vol-side-btn" title="Kembali">
              <img src="./icons/mc_back.svg" alt="Back">
            </button>
            <button type="button" id="mc-mt-btn-kf" class="mc-vol-side-btn ${hasKf ? 'active' : ''}" title="${hasKf ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="${hasKf ? '#00ffa8' : 'none'}" stroke="${hasKf ? '#00ffa8' : '#fff'}" stroke-width="2">
                <path d="M12 2L4 12l8 10 8-10L12 2z"/>
              </svg>
            </button>
            <button type="button" id="mc-mt-btn-curve" class="mc-vol-side-btn" title="Kurva Easing">
              <img src="./icons/mc_anim_curve.svg" alt="Curve">
            </button>
            <div style="flex:1;"></div>
          </div>

          
          <div class="mc-mt-center">
            ${activeTab === "move" ? `
              
              <div class="mc-mt-top-readouts">
                <div class="mc-mt-pill-group">
                  <div class="mc-mt-pill clickable ${!isZMode ? 'selected' : ''}" id="mc-mt-readout-xy">
                    <span class="mc-mt-pill-val" id="mc-mt-val-x">${curX}</span>
                    <span class="mc-mt-pill-lbl">X</span>
                    <span style="color:rgba(255,255,255,0.2);margin:0 2px;">|</span>
                    <span class="mc-mt-pill-val" id="mc-mt-val-y">${curY}</span>
                    <span class="mc-mt-pill-lbl">Y</span>
                  </div>
                </div>
                <div class="mc-mt-pill clickable ${isZMode ? 'selected' : ''}" id="mc-mt-readout-z" style="margin-left: 8px;">
                  <span class="mc-mt-pill-val" id="mc-mt-val-z">${curZ}</span>
                  <span class="mc-mt-pill-lbl">Z</span>
                </div>
              </div>

              
              <div class="mc-mt-pad" id="mc-mt-trackpad">
                <div class="mc-mt-corner mc-mt-nw"></div>
                <div class="mc-mt-corner mc-mt-ne"></div>
                <div class="mc-mt-corner mc-mt-sw"></div>
                <div class="mc-mt-corner mc-mt-se"></div>

                ${isZMode ? `
                  <div class="mc-mt-z-guide-wrap">
                    <svg class="mc-mt-z-arrow" viewBox="0 0 24 24" fill="none" stroke="#00ffa8" stroke-width="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
                    <span class="mc-mt-z-text">Sesuaikan posisi Z</span>
                    <svg class="mc-mt-z-arrow" viewBox="0 0 24 24" fill="none" stroke="#00ffa8" stroke-width="2.5"><path d="M12 5v14m7-7l-7 7-7-7"/></svg>
                  </div>
                ` : `
                  <div class="mc-mt-pad-guide" id="mc-mt-pad-guide">
                    ${isPivotMode ? 'Geser di sini untuk memindahkan poros' : 'Geser di sini untuk memindahkan layer'}
                  </div>
                `}
              </div>
            ` : ''}

            ${activeTab === "rotate" ? `
              
              <div class="mc-mt-top-readouts">
                <div class="mc-mt-pill selected" style="min-width: 90px;">
                  <span class="mc-mt-pill-val" id="mc-mt-val-rot">${curRot}°</span>
                  <span class="mc-mt-pill-lbl">SUDUT</span>
                </div>
              </div>

              <canvas id="mc-mt-rotate-canvas" class="mc-mt-rotate-canvas"></canvas>
            ` : ''}

            ${activeTab === "scale" ? `
              
              <div class="mc-mt-top-readouts">
                <div class="mc-mt-pill selected" id="mc-mt-readout-sx">
                  <span class="mc-mt-pill-val" id="mc-mt-val-sx">${curScaleW} px</span>
                  <span class="mc-mt-pill-lbl">LEBAR</span>
                </div>
                <button type="button" id="mc-mt-btn-link" class="mc-mt-link-btn ${isScaleLinked ? 'active' : ''}" title="${isScaleLinked ? 'Buka Kunci Rasio' : 'Kunci Rasio'}">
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
                <div class="mc-mt-pill selected" id="mc-mt-readout-sy">
                  <span class="mc-mt-pill-val" id="mc-mt-val-sy">${curScaleH} px</span>
                  <span class="mc-mt-pill-lbl">TINGGI</span>
                </div>
              </div>

              <div class="mc-mt-scale-desc">
                ${isScaleLinked ? 'Rasio skala terkunci: lebar dan tinggi seimbang' : 'Rasio skala bebas: atur lebar dan tinggi terpisah'}
              </div>

              
              <div class="mc-mt-spinners-container">
                ${isScaleLinked ? `
                  <div class="mc-mt-spinner-row">
                    <div class="mc-mt-spinner-box">
                      <canvas id="mc-mt-scale-spinner" class="mc-mt-spinner-canvas"></canvas>
                    </div>
                  </div>
                ` : `
                  <div class="mc-mt-spinner-row">
                    <span class="mc-mt-spinner-label">LEBAR</span>
                    <div class="mc-mt-spinner-box">
                      <canvas id="mc-mt-scale-w-spinner" class="mc-mt-spinner-canvas"></canvas>
                    </div>
                  </div>
                  <div class="mc-mt-spinner-row">
                    <span class="mc-mt-spinner-label">TINGGI</span>
                    <div class="mc-mt-spinner-box">
                      <canvas id="mc-mt-scale-h-spinner" class="mc-mt-spinner-canvas"></canvas>
                    </div>
                  </div>
                `}
              </div>
            ` : ''}

            ${activeTab === "skew" ? `
              
              <div class="mc-mt-top-readouts">
                <div class="mc-mt-pill selected" id="mc-mt-readout-skewx">
                  <span class="mc-mt-pill-val" id="mc-mt-val-skewx">${curSkewX}°</span>
                  <span class="mc-mt-pill-lbl">X SKEW</span>
                </div>
                <div class="mc-mt-pill selected" id="mc-mt-readout-skewy" style="margin-left: 8px;">
                  <span class="mc-mt-pill-val" id="mc-mt-val-skewy">${curSkewY}°</span>
                  <span class="mc-mt-pill-lbl">Y SKEW</span>
                </div>
              </div>

              
              <div class="mc-mt-spinners-container">
                <div class="mc-mt-spinner-row">
                  <span class="mc-mt-spinner-label">KEMIRINGAN X</span>
                  <div class="mc-mt-spinner-box">
                    <canvas id="mc-mt-skew-x-spinner" class="mc-mt-spinner-canvas"></canvas>
                  </div>
                </div>
                <div class="mc-mt-spinner-row">
                  <span class="mc-mt-spinner-label">KEMIRINGAN Y</span>
                  <div class="mc-mt-spinner-box">
                    <canvas id="mc-mt-skew-y-spinner" class="mc-mt-spinner-canvas"></canvas>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>

          
          <div class="mc-mt-sidebar-right">
            <button type="button" id="mc-mt-tab-move" class="mc-mt-tab-btn ${activeTab === 'move' ? 'active' : ''}" title="${isPivotMode ? 'Mode Titik Poros (Klik untuk Layer)' : 'Mode Layer (Klik untuk Titik Poros)'}">
              <img src="./icons/${isPivotMode ? 'mc_ic_move_pivot.svg' : 'mc_ic_move.svg'}" alt="Move">
            </button>
            <button type="button" id="mc-mt-tab-rotate" class="mc-mt-tab-btn ${activeTab === 'rotate' ? 'active' : ''}" title="Rotasi">
              <img src="./icons/mc_rotate.svg" alt="Rotate">
            </button>
            <button type="button" id="mc-mt-tab-scale" class="mc-mt-tab-btn ${activeTab === 'scale' ? 'active' : ''}" title="Skala & Ukuran">
              <img src="./icons/mc_scale.svg" alt="Scale">
            </button>
            <button type="button" id="mc-mt-tab-skew" class="mc-mt-tab-btn ${activeTab === 'skew' ? 'active' : ''}" title="Kemiringan (Skew)">
              <img src="./icons/mc_skew.svg" alt="Skew">
            </button>
          </div>
        </div>
      `;

      const btnBack = document.getElementById("mc-mt-btn-back");
      const btnKf = document.getElementById("mc-mt-btn-kf");
      const btnCurve = document.getElementById("mc-mt-btn-curve");
      const tabMove = document.getElementById("mc-mt-tab-move");
      const tabRotate = document.getElementById("mc-mt-tab-rotate");
      const tabScale = document.getElementById("mc-mt-tab-scale");
      const tabSkew = document.getElementById("mc-mt-tab-skew");
      const btnLink = document.getElementById("mc-mt-btn-link");

      if (btnBack) {
        btnBack.addEventListener("click", () => {
          const sub = document.getElementById("mc-subpanel-container");
          if (sub) sub.classList.remove("open");
          const ep = document.getElementById("mc-element-edit-panel");
          if (ep) ep.style.display = "flex";
        });
      }

      if (btnKf) {
        btnKf.addEventListener("click", () => {
          const propKey = getPropKey();
          if (typeof window.mcKfInsert === "function") {
            window.mcKfInsert(propKey, layer);
          } else if (mcInternal.mcKfInsert) {
            mcInternal.mcKfInsert(propKey, layer);
          }
          render();
        });
      }

      if (btnCurve) {
        btnCurve.addEventListener("click", () => {
          const propKey = getPropKey();
          if (typeof window.mcOpenCurveEditor === "function") {
            window.mcOpenCurveEditor({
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

      const pillXY = document.getElementById("mc-mt-readout-xy");
      const pillZ = document.getElementById("mc-mt-readout-z");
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

      const trackpad = document.getElementById("mc-mt-trackpad");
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
            const rz = document.getElementById("mc-mt-val-z");
            if (rz) rz.textContent = targetKeyable.value[2];
          } else {
            targetKeyable.value[0] = Math.round(initX + dx);
            targetKeyable.value[1] = Math.round(initY + dy);
            const rx = document.getElementById("mc-mt-val-x");
            const ry = document.getElementById("mc-mt-val-y");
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

      const rotCanvas = document.getElementById("mc-mt-rotate-canvas");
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
            const valEl = document.getElementById("mc-mt-val-rot");
            if (valEl) valEl.textContent = (Math.round(v * 10) / 10).toFixed(1) + "°";
            commitTransform("rot");
          }
        });
      }

      if (activeTab === "scale") {
        if (isScaleLinked) {
          const sCanvas = document.getElementById("mc-mt-scale-spinner");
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
                const rx = document.getElementById("mc-mt-val-sx");
                const ry = document.getElementById("mc-mt-val-sy");
                if (rx) rx.textContent = Math.round(v) + " px";
                if (ry) ry.textContent = Math.round(v) + " px";
                commitTransform("sc");
              }
            });
          }
        } else {
          const sWCanvas = document.getElementById("mc-mt-scale-w-spinner");
          const sHCanvas = document.getElementById("mc-mt-scale-h-spinner");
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
                const rx = document.getElementById("mc-mt-val-sx");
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
                const ry = document.getElementById("mc-mt-val-sy");
                if (ry) ry.textContent = Math.round(v) + " px";
                commitTransform("sc");
              }
            });
          }
        }
      }

      if (activeTab === "skew") {
        const skXCanvas = document.getElementById("mc-mt-skew-x-spinner");
        const skYCanvas = document.getElementById("mc-mt-skew-y-spinner");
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
              const rx = document.getElementById("mc-mt-val-skewx");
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
              const ry = document.getElementById("mc-mt-val-skewy");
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
