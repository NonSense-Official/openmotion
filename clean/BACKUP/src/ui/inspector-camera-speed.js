import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction, isDockMode, updateParentButtonState } from './ui-store.js';
import { escapeHtml } from './dom-formatting.js';
import { liveShapeState, closeLiveShape, createValueSpinner, createRotateView, closeEditPoints, removeEditPointsCanvasOverlay } from './live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from './text-editor.js';
import { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

  function drawFrustumCanvas(canvas, layer) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = rect.width || canvas.width || 300;
    const h = rect.height || canvas.height || 72;

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.resetTransform();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const isPerspective = !layer.cameraType || layer.cameraType === "perspective";
    const midY = h / 2;
    const move5dp = 6;
    const camX = 28;
    const endX = w - 16;

    if (isPerspective) {
      const fov = (layer.fov && layer.fov > 0) ? layer.fov : 60;
      const halfRad = (fov / 2) * Math.PI / 180;
      const spreadH = Math.min(midY - 6, (endX - camX) * Math.tan(halfRad) * 0.45);
      const topY = Math.max(4, midY - spreadH);
      const botY = Math.min(h - 4, midY + spreadH);

      const grad = ctx.createLinearGradient(camX, midY, endX, midY);
      grad.addColorStop(0, "rgba(0, 255, 168, 0.22)");
      grad.addColorStop(1, "rgba(0, 255, 168, 0.02)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(camX, midY - move5dp);
      ctx.lineTo(endX, topY);
      ctx.lineTo(endX, botY);
      ctx.lineTo(camX, midY + move5dp);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#00ffa8";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(camX, midY - move5dp);
      ctx.lineTo(endX, topY);
      ctx.moveTo(camX, midY + move5dp);
      ctx.lineTo(endX, botY);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(endX, topY);
      ctx.lineTo(endX, botY);
      ctx.stroke();
    } else {
      const distY = 16;
      const topY = midY - distY;
      const botY = midY + distY;

      ctx.fillStyle = "rgba(0, 255, 168, 0.08)";
      ctx.fillRect(camX, topY, endX - camX, botY - topY);

      ctx.strokeStyle = "#00ffa8";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(camX, topY);
      ctx.lineTo(endX, topY);
      ctx.moveTo(camX, botY);
      ctx.lineTo(endX, botY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(endX, topY);
      ctx.lineTo(endX, botY);
      ctx.stroke();
    }

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(camX - 6, midY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(camX - 18, midY - 9, 12, 18);
  }

  function renderCameraOptions(contentEl, layer) {
    const mcInternal = window.__MC_INTERNAL || {};
    if (!layer) return;

    if (!layer.cameraType) layer.cameraType = "perspective";
    if (typeof layer.fov !== "number" || layer.fov <= 0) layer.fov = 60;
    if (typeof layer.cameraZoom !== "number" || layer.cameraZoom <= 0) {
      let locZ = 500;
      if (layer.transform && layer.transform.location) {
        if (Array.isArray(layer.transform.location.value)) locZ = layer.transform.location.value[2] || 500;
        else if (Array.isArray(layer.transform.location)) locZ = layer.transform.location[2] || 500;
      }
      layer.cameraZoom = locZ;
    }
    if (!layer.focusBlur) {
      layer.focusBlur = { enabled: false, distance: layer.cameraZoom || 500, depthOfField: 100, strength: 0.5 };
    }
    if (!layer.fog) {
      layer.fog = { enabled: false, color: [1, 1, 1, 1], nearZ: 0, farZ: Math.round((layer.cameraZoom || 500) * 1.5) };
    }

    let activeTab = "view";

    function commitCamera(updateZ) {
      if (updateZ && layer.transform && layer.transform.location) {
        const zVal = layer.cameraZoom;
        if (Array.isArray(layer.transform.location.value)) {
          layer.transform.location.value[2] = zVal;
        } else if (Array.isArray(layer.transform.location)) {
          layer.transform.location[2] = zVal;
        }
      }
      mcInternal.isDirty = true;
      if (mcInternal.renderEngine && typeof mcInternal.renderEngine.renderAt === "function") {
        mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs || 0);
      }
      if (typeof mcInternal.mcScheduleSave === "function") mcInternal.mcScheduleSave();
    }

    function render() {
      const isPersp = layer.cameraType !== "orthographic";
      const curFov = Math.round(layer.fov || 60);
      const curZoom = Math.round(layer.cameraZoom || 500);

      const fb = layer.focusBlur;
      const fg = layer.fog;
      const fgColorHex = rgbaToHex(fg.color);

      contentEl.innerHTML = `
        <div class="mc-camera-options-container">
          <div class="mc-camera-tabs">
            <button type="button" class="mc-camera-tab-btn ${activeTab === 'view' ? 'active' : ''}" data-tab="view" title="Tampilan Kamera">
              <img src="./icons/mc_camera.svg" alt="View">
              <span>Tampilan</span>
            </button>
            <button type="button" class="mc-camera-tab-btn ${activeTab === 'focus_blur' ? 'active' : ''}" data-tab="focus_blur" title="Fokus Buram">
              <img src="./icons/mc_cameraoption_focusblur.svg" alt="Focus Blur">
              <span>Fokus Buram</span>
            </button>
            <button type="button" class="mc-camera-tab-btn ${activeTab === 'fog' ? 'active' : ''}" data-tab="fog" title="Kabut">
              <img src="./icons/mc_cameraoption_fog.svg" alt="Fog">
              <span>Kabut</span>
            </button>
          </div>

          <div id="mc-camera-tab-content">
            ${activeTab === "view" ? `
              <div class="mc-camera-mode-card">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                  <button type="button" id="mc-camera-perspective-btn" class="mc-perspective-btn" title="Ganti Tipe Kamera (Perspektif / Paralel)">
                    <img src="./icons/${isPersp ? 'ic_camera_perspective.svg' : 'ic_camera_parallel.svg'}" alt="Perspective">
                  </button>
                  <span class="mc-badge-mode" style="${isPersp ? '' : 'background:rgba(140,147,167,0.2);color:#8c93a7;'}">
                    ${isPersp ? 'PERSPEKTIF' : 'PARALEL'}
                  </span>
                </div>

                <div class="mc-frustum-preview-box">
                  <canvas id="cameraLineView" class="mc-frustum-canvas"></canvas>
                </div>

                ${isPersp ? `
                  <div class="mc-camera-param-block" style="margin-top:12px;">
                    <div class="mc-param-header">
                      <span class="mc-param-label">Sudut Pandang (FOV)</span>
                      <span class="mc-val-readout" id="mc-cam-fov-text">${curFov}°</span>
                    </div>
                    <div class="mc-val-stepper">
                      <button type="button" class="mc-cam-step-btn" id="mc-cam-fov-dec">-</button>
                      <input type="range" id="mc-camera-angle-slider" class="mc-vol-slider" min="10" max="120" step="1" value="${curFov}">
                      <button type="button" class="mc-cam-step-btn" id="mc-cam-fov-inc">+</button>
                    </div>
                  </div>
                ` : ''}

                <div class="mc-camera-param-block" style="margin-top:12px;">
                  <div class="mc-param-header">
                    <span class="mc-param-label">Zoom</span>
                    <span class="mc-val-readout" id="mc-cam-zoom-text">${curZoom} px</span>
                  </div>
                  <div class="mc-val-stepper">
                    <button type="button" class="mc-cam-step-btn" id="mc-cam-zoom-dec">-</button>
                    <input type="range" id="cameraZoomSpinner" class="mc-vol-slider" min="100" max="3000" step="10" value="${curZoom}">
                    <button type="button" class="mc-cam-step-btn" id="mc-cam-zoom-inc">+</button>
                  </div>
                </div>
              </div>
            ` : ''}

            ${activeTab === "focus_blur" ? `
              <div class="mc-camera-section-card">
                <div class="mc-switch-header">
                  <div>
                    <div style="font-size:13px;font-weight:700;color:#fff;">Fokus Buram (Depth of Field)</div>
                    <div style="font-size:10px;color:#8c93a7;margin-top:2px;">Mengaburkan objek di luar bidang fokus</div>
                  </div>
                  <input type="checkbox" id="focusBlurSwitch" class="mc-cam-switch" ${fb.enabled ? 'checked' : ''}>
                </div>

                ${fb.enabled ? `
                  <div class="mc-cam-controls-group">
                    <div class="mc-camera-param-block">
                      <div class="mc-param-header">
                        <span class="mc-param-label">Jarak Fokus</span>
                        <span class="mc-val-readout" id="mc-fb-dist-text">${Math.round(fb.distance != null ? fb.distance : 500)} px</span>
                      </div>
                      <div class="mc-val-stepper">
                        <button type="button" class="mc-cam-step-btn" id="mc-fb-dist-dec">-</button>
                        <input type="range" id="mc-fb-dist-slider" class="mc-vol-slider" min="50" max="3000" step="10" value="${Math.round(fb.distance != null ? fb.distance : 500)}">
                        <button type="button" class="mc-cam-step-btn" id="mc-fb-dist-inc">+</button>
                      </div>
                    </div>

                    <div class="mc-camera-param-block">
                      <div class="mc-param-header">
                        <span class="mc-param-label">Kedalaman Bidang (DoF)</span>
                        <span class="mc-val-readout" id="mc-fb-dof-text">${Math.round(fb.depthOfField != null ? fb.depthOfField : 100)} px</span>
                      </div>
                      <div class="mc-val-stepper">
                        <button type="button" class="mc-cam-step-btn" id="mc-fb-dof-dec">-</button>
                        <input type="range" id="mc-fb-dof-slider" class="mc-vol-slider" min="10" max="1000" step="10" value="${Math.round(fb.depthOfField != null ? fb.depthOfField : 100)}">
                        <button type="button" class="mc-cam-step-btn" id="mc-fb-dof-inc">+</button>
                      </div>
                    </div>

                    <div class="mc-camera-param-block">
                      <div class="mc-param-header">
                        <span class="mc-param-label">Kekuatan Buram</span>
                        <span class="mc-val-readout" id="mc-fb-strength-text">${Number(fb.strength != null ? fb.strength : 0.5).toFixed(2)}x</span>
                      </div>
                      <div class="mc-val-stepper">
                        <button type="button" class="mc-cam-step-btn" id="mc-fb-strength-dec">-</button>
                        <input type="range" id="mc-fb-strength-slider" class="mc-vol-slider" min="0" max="2" step="0.05" value="${Number(fb.strength != null ? fb.strength : 0.5)}">
                        <button type="button" class="mc-cam-step-btn" id="mc-fb-strength-inc">+</button>
                      </div>
                    </div>
                  </div>
                ` : ''}
              </div>
            ` : ''}

            ${activeTab === "fog" ? `
              <div class="mc-camera-section-card">
                <div class="mc-switch-header">
                  <div>
                    <div style="font-size:13px;font-weight:700;color:#fff;">Kabut Atmosferik (Atmospheric Fog)</div>
                    <div style="font-size:10px;color:#8c93a7;margin-top:2px;">Menambahkan kabut kedalaman berdasarkan jarak Z</div>
                  </div>
                  <input type="checkbox" id="fogSwitch" class="mc-cam-switch" ${fg.enabled ? 'checked' : ''}>
                </div>

                ${fg.enabled ? `
                  <div class="mc-cam-controls-group">
                    <div class="mc-camera-param-block">
                      <div class="mc-param-header">
                        <span class="mc-param-label">Warna Kabut</span>
                        <div style="display:flex;align-items:center;gap:8px;">
                          <input type="color" id="mc-fog-color-native" value="${fgColorHex}" style="width:28px;height:24px;border:0;background:transparent;cursor:pointer;padding:0;">
                          <span class="mc-val-readout" id="mc-fog-color-text">${fgColorHex.toUpperCase()}</span>
                        </div>
                      </div>
                      <div class="mc-palette-grid" style="grid-template-columns:repeat(8, 1fr);gap:6px;margin-top:6px;">
                        ${['#ffffff', '#000000', '#888888', '#64b5f6', '#ffb74d', '#ba68c8', '#81c784', '#e57373'].map(c => `
                          <div class="mc-palette-chip ${fgColorHex.toLowerCase() === c.toLowerCase() ? 'active' : ''}" data-color="${c}" style="background-color:${c};"></div>
                        `).join('')}
                      </div>
                    </div>

                    <div class="mc-camera-param-block">
                      <div class="mc-param-header">
                        <span class="mc-param-label">Jarak Awal Z (Near Z)</span>
                        <span class="mc-val-readout" id="mc-fog-near-text">${Math.round(fg.nearZ != null ? fg.nearZ : 0)} px</span>
                      </div>
                      <div class="mc-val-stepper">
                        <button type="button" class="mc-cam-step-btn" id="mc-fog-near-dec">-</button>
                        <input type="range" id="mc-fog-near-slider" class="mc-vol-slider" min="0" max="2000" step="25" value="${Math.round(fg.nearZ != null ? fg.nearZ : 0)}">
                        <button type="button" class="mc-cam-step-btn" id="mc-fog-near-inc">+</button>
                      </div>
                    </div>

                    <div class="mc-camera-param-block">
                      <div class="mc-param-header">
                        <span class="mc-param-label">Jarak Akhir Z (Far Z)</span>
                        <span class="mc-val-readout" id="mc-fog-far-text">${Math.round(fg.farZ != null ? fg.farZ : 1500)} px</span>
                      </div>
                      <div class="mc-val-stepper">
                        <button type="button" class="mc-cam-step-btn" id="mc-fog-far-dec">-</button>
                        <input type="range" id="mc-fog-far-slider" class="mc-vol-slider" min="100" max="5000" step="50" value="${Math.round(fg.farZ != null ? fg.farZ : 1500)}">
                        <button type="button" class="mc-cam-step-btn" id="mc-fog-far-inc">+</button>
                      </div>
                    </div>
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
        </div>
      `;

      contentEl.querySelectorAll(".mc-camera-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.tab;
          render();
        });
      });

      if (activeTab === "view") {
        const frustumCanvas = contentEl.querySelector("#cameraLineView");
        if (frustumCanvas) {
          requestAnimationFrame(() => drawFrustumCanvas(frustumCanvas, layer));
        }

        const btnPersp = contentEl.querySelector("#mc-camera-perspective-btn");
        if (btnPersp) {
          btnPersp.addEventListener("click", () => {
            layer.cameraType = layer.cameraType === "orthographic" ? "perspective" : "orthographic";
            commitCamera(false);
            render();
          });
        }

        const fovSlider = contentEl.querySelector("#mc-camera-angle-slider");
        const fovText = contentEl.querySelector("#mc-cam-fov-text");
        const fovDec = contentEl.querySelector("#mc-cam-fov-dec");
        const fovInc = contentEl.querySelector("#mc-cam-fov-inc");

        const updateFov = (v) => {
          const clamped = Math.max(10, Math.min(120, Math.round(v)));
          layer.fov = clamped;
          if (fovSlider) fovSlider.value = clamped;
          if (fovText) fovText.textContent = clamped + "°";
          if (frustumCanvas) drawFrustumCanvas(frustumCanvas, layer);
          commitCamera(false);
        };

        if (fovSlider) {
          fovSlider.addEventListener("input", () => updateFov(parseFloat(fovSlider.value)));
        }
        if (fovDec) {
          fovDec.addEventListener("click", () => updateFov((layer.fov || 60) - 5));
        }
        if (fovInc) {
          fovInc.addEventListener("click", () => updateFov((layer.fov || 60) + 5));
        }

        const zoomSlider = contentEl.querySelector("#cameraZoomSpinner");
        const zoomText = contentEl.querySelector("#mc-cam-zoom-text");
        const zoomDec = contentEl.querySelector("#mc-cam-zoom-dec");
        const zoomInc = contentEl.querySelector("#mc-cam-zoom-inc");

        const updateZoom = (v) => {
          const clamped = Math.max(100, Math.min(3000, Math.round(v)));
          layer.cameraZoom = clamped;
          if (zoomSlider) zoomSlider.value = clamped;
          if (zoomText) zoomText.textContent = clamped + " px";
          if (frustumCanvas) drawFrustumCanvas(frustumCanvas, layer);
          commitCamera(true);
        };

        if (zoomSlider) {
          zoomSlider.addEventListener("input", () => updateZoom(parseFloat(zoomSlider.value)));
        }
        if (zoomDec) {
          zoomDec.addEventListener("click", () => updateZoom((layer.cameraZoom || 500) - 50));
        }
        if (zoomInc) {
          zoomInc.addEventListener("click", () => updateZoom((layer.cameraZoom || 500) + 50));
        }
      }

      if (activeTab === "focus_blur") {
        const sw = contentEl.querySelector("#focusBlurSwitch");
        if (sw) {
          sw.addEventListener("change", () => {
            fb.enabled = sw.checked;
            commitCamera(false);
            render();
          });
        }

        const distSlider = contentEl.querySelector("#mc-fb-dist-slider");
        const distText = contentEl.querySelector("#mc-fb-dist-text");
        const distDec = contentEl.querySelector("#mc-fb-dist-dec");
        const distInc = contentEl.querySelector("#mc-fb-dist-inc");

        const updateFbDist = (v) => {
          const clamped = Math.max(50, Math.min(3000, Math.round(v)));
          fb.distance = clamped;
          if (distSlider) distSlider.value = clamped;
          if (distText) distText.textContent = clamped + " px";
          commitCamera(false);
        };
        if (distSlider) distSlider.addEventListener("input", () => updateFbDist(parseFloat(distSlider.value)));
        if (distDec) distDec.addEventListener("click", () => updateFbDist((fb.distance || 500) - 50));
        if (distInc) distInc.addEventListener("click", () => updateFbDist((fb.distance || 500) + 50));

        const dofSlider = contentEl.querySelector("#mc-fb-dof-slider");
        const dofText = contentEl.querySelector("#mc-fb-dof-text");
        const dofDec = contentEl.querySelector("#mc-fb-dof-dec");
        const dofInc = contentEl.querySelector("#mc-fb-dof-inc");

        const updateFbDof = (v) => {
          const clamped = Math.max(10, Math.min(1000, Math.round(v)));
          fb.depthOfField = clamped;
          if (dofSlider) dofSlider.value = clamped;
          if (dofText) dofText.textContent = clamped + " px";
          commitCamera(false);
        };
        if (dofSlider) dofSlider.addEventListener("input", () => updateFbDof(parseFloat(dofSlider.value)));
        if (dofDec) dofDec.addEventListener("click", () => updateFbDof((fb.depthOfField || 100) - 10));
        if (dofInc) dofInc.addEventListener("click", () => updateFbDof((fb.depthOfField || 100) + 10));

        const strSlider = contentEl.querySelector("#mc-fb-strength-slider");
        const strText = contentEl.querySelector("#mc-fb-strength-text");
        const strDec = contentEl.querySelector("#mc-fb-strength-dec");
        const strInc = contentEl.querySelector("#mc-fb-strength-inc");

        const updateFbStr = (v) => {
          const clamped = Math.max(0, Math.min(2, Math.round(v * 20) / 20));
          fb.strength = clamped;
          if (strSlider) strSlider.value = clamped;
          if (strText) strText.textContent = clamped.toFixed(2) + "x";
          commitCamera(false);
        };
        if (strSlider) strSlider.addEventListener("input", () => updateFbStr(parseFloat(strSlider.value)));
        if (strDec) strDec.addEventListener("click", () => updateFbStr((fb.strength || 0.5) - 0.1));
        if (strInc) strInc.addEventListener("click", () => updateFbStr((fb.strength || 0.5) + 0.1));
      }

      if (activeTab === "fog") {
        const sw = contentEl.querySelector("#fogSwitch");
        if (sw) {
          sw.addEventListener("change", () => {
            fg.enabled = sw.checked;
            commitCamera(false);
            render();
          });
        }

        const colorInput = contentEl.querySelector("#mc-fog-color-native");
        const colorText = contentEl.querySelector("#mc-fog-color-text");
        const applyFogColor = (hex) => {
          fg.color = hexToRgba(hex);
          if (colorInput) colorInput.value = hex;
          if (colorText) colorText.textContent = hex.toUpperCase();
          contentEl.querySelectorAll(".mc-palette-chip").forEach(chip => {
            chip.classList.toggle("active", chip.dataset.color.toLowerCase() === hex.toLowerCase());
          });
          commitCamera(false);
        };

        if (colorInput) {
          colorInput.addEventListener("input", () => applyFogColor(colorInput.value));
        }

        contentEl.querySelectorAll(".mc-palette-chip").forEach(chip => {
          chip.addEventListener("click", () => applyFogColor(chip.dataset.color));
        });

        const nearSlider = contentEl.querySelector("#mc-fog-near-slider");
        const nearText = contentEl.querySelector("#mc-fog-near-text");
        const nearDec = contentEl.querySelector("#mc-fog-near-dec");
        const nearInc = contentEl.querySelector("#mc-fog-near-inc");

        const updateFogNear = (v) => {
          const clamped = Math.max(0, Math.min(2000, Math.round(v)));
          fg.nearZ = clamped;
          if (nearSlider) nearSlider.value = clamped;
          if (nearText) nearText.textContent = clamped + " px";
          commitCamera(false);
        };
        if (nearSlider) nearSlider.addEventListener("input", () => updateFogNear(parseFloat(nearSlider.value)));
        if (nearDec) nearDec.addEventListener("click", () => updateFogNear((fg.nearZ || 0) - 25));
        if (nearInc) nearInc.addEventListener("click", () => updateFogNear((fg.nearZ || 0) + 25));

        const farSlider = contentEl.querySelector("#mc-fog-far-slider");
        const farText = contentEl.querySelector("#mc-fog-far-text");
        const farDec = contentEl.querySelector("#mc-fog-far-dec");
        const farInc = contentEl.querySelector("#mc-fog-far-inc");

        const updateFogFar = (v) => {
          const clamped = Math.max(100, Math.min(5000, Math.round(v)));
          fg.farZ = clamped;
          if (farSlider) farSlider.value = clamped;
          if (farText) farText.textContent = clamped + " px";
          commitCamera(false);
        };
        if (farSlider) farSlider.addEventListener("input", () => updateFogFar(parseFloat(farSlider.value)));
        if (farDec) farDec.addEventListener("click", () => updateFogFar((fg.farZ || 1500) - 50));
        if (farInc) farInc.addEventListener("click", () => updateFogFar((fg.farZ || 1500) + 50));
      }
    }

    render();
  }

  function renderSpeedControl(contentEl, layer) {
    const mcInternal = window.__MC_INTERNAL || {};
    if (!layer) return;

    let curSpeed = (typeof layer.speed === "number" && layer.speed > 0) ? layer.speed : ((typeof layer.timeScale === "number" && layer.timeScale > 0) ? layer.timeScale : 1);
    let stretchMode = layer.timeStretchMode || "stretch";
    let isReversed = !!layer.reversed;
    let isFrozen = layer.freezeTime != null || !!layer.freezeFrame;
    let curCurve = (layer.speedCurve && layer.speedCurve.type) || "linear";
    let isCurveOpen = false;

    function getLayerDuration() {
      const s = layer.startTime || 0;
      const e = layer.endTime != null ? layer.endTime : (mcInternal.activeScene ? mcInternal.activeScene.totalTime : 0);
      return Math.max(0, e - s);
    }

    function render() {
      const durMs = getLayerDuration();
      const durSec = (durMs / 1000).toFixed(2);
      const origDurSec = layer._origDuration ? (layer._origDuration / 1000).toFixed(2) : durSec;

      contentEl.innerHTML = `
        <div class="mc-speed-container">
          <div class="mc-retime-section">
            <div class="mc-retime-label-row">
              <span class="mc-speed-sec-label">Retime ke Playhead</span>
              <span class="mc-retime-ph-val">${(Math.round(mcInternal.playheadTimeMs || 0) / 1000).toFixed(2)}s</span>
            </div>
            <div class="mc-retime-button-group">
              <button type="button" id="mc-retime-ext-start" class="mc-retime-btn left" title="Perpanjang Mulai ke Playhead">
                <img src="./icons/mc_retime_extend_start.svg" alt="Extend Start">
                <span>Perpanjang Mulai</span>
              </button>
              <button type="button" id="mc-retime-red-start" class="mc-retime-btn center" title="Perpendek Mulai ke Playhead">
                <img src="./icons/mc_retime_reduce_start.svg" alt="Reduce Start">
                <span>Perpendek Mulai</span>
              </button>
              <button type="button" id="mc-retime-red-end" class="mc-retime-btn center" title="Perpendek Akhir ke Playhead">
                <img src="./icons/mc_retime_reduce_end.svg" alt="Reduce End">
                <span>Perpendek Akhir</span>
              </button>
              <button type="button" id="mc-retime-ext-end" class="mc-retime-btn right" title="Perpanjang Akhir ke Playhead">
                <img src="./icons/mc_retime_extend_end.svg" alt="Extend End">
                <span>Perpanjang Akhir</span>
              </button>
            </div>
          </div>

          <div class="mc-speed-badge-card">
            <div class="mc-speed-badge-main">
              <span class="mc-speed-sec-label">Kecepatan Pemutaran</span>
              <div class="mc-speed-badge-val-row">
                <span id="mc-speed-num" class="mc-speed-number">${curSpeed.toFixed(2)}x</span>
                <button type="button" id="mc-speed-reset-btn" class="mc-speed-reset" title="Kembalikan ke 1.00x">Reset</button>
              </div>
            </div>
            <div class="mc-speed-duration-info">
              <span>Durasi: <strong>${durSec}s</strong></span>
              ${layer._origDuration && Math.abs(curSpeed - 1) > 0.01 ? `<span class="mc-speed-orig-dur">Asli: ${origDurSec}s</span>` : ''}
            </div>
          </div>

          <div class="mc-speed-slider-card">
            <div class="mc-speed-slider-row">
              <div class="mc-speed-slider-icon" title="Lambat">
                <img src="./icons/mc_speed_slow.svg" alt="Slow">
              </div>
              <div class="mc-speed-slider-wrap">
                <input type="range" id="mc-speed-slider" min="10" max="1600" value="${Math.round(curSpeed * 100)}" class="mc-speed-range-input">
                <div class="mc-speed-ticks">
                  <span>0.25x</span>
                  <span>0.5x</span>
                  <span>1x</span>
                  <span>2x</span>
                  <span>4x</span>
                  <span>8x</span>
                  <span>16x</span>
                </div>
              </div>
              <div class="mc-speed-slider-icon" title="Cepat">
                <img src="./icons/mc_speed_fast.svg" alt="Fast">
              </div>
            </div>
          </div>

          <div class="mc-speed-presets-section">
            <div class="mc-speed-sec-label">Preset Kecepatan Cepat</div>
            <div class="mc-speed-presets-grid">
              ${[
                { label: "1/4x", val: 0.25 },
                { label: "1/2x", val: 0.5 },
                { label: "1x", val: 1.0 },
                { label: "1.5x", val: 1.5 },
                { label: "2x", val: 2.0 },
                { label: "4x", val: 4.0 },
                { label: "8x", val: 8.0 }
              ].map(p => `
                <button type="button" class="mc-speed-pbtn ${Math.abs(curSpeed - p.val) < 0.02 ? 'active' : ''}" data-speed="${p.val}">${p.label}</button>
              `).join('')}
            </div>
          </div>

          <div class="mc-speed-mode-section">
            <div class="mc-speed-sec-label">Mode Time-Stretch</div>
            <div class="mc-speed-mode-tabs">
              <button type="button" class="mc-speed-mode-btn ${stretchMode === 'stretch' ? 'active' : ''}" data-mode="stretch">
                <span>Ubah Durasi Layer</span>
                <small>Layer memendek/memanjang di timeline</small>
              </button>
              <button type="button" class="mc-speed-mode-btn ${stretchMode === 'keep' ? 'active' : ''}" data-mode="keep">
                <span>Pertahankan Durasi</span>
                <small>Panjang layer tetap di timeline</small>
              </button>
            </div>
          </div>

          <div class="mc-speed-actions-section">
            <div class="mc-speed-sec-label">Kontrol Retiming Khusus</div>
            <div class="mc-speed-actions-grid">
              <button type="button" id="mc-speed-freeze-btn" class="mc-speed-act-btn ${isFrozen ? 'active' : ''}">
                <div class="mc-speed-act-icon">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M12 2L15 8L21 9L17 14L18 20L12 17L6 20L7 14L3 9L9 8L12 2Z"/>
                  </svg>
                </div>
                <div class="mc-speed-act-text">
                  <span class="mc-speed-act-title">Bekukan Frame (Freeze)</span>
                  <span class="mc-speed-act-status">${isFrozen ? `Beku di ${(layer.freezeTime * 100).toFixed(0)}%` : 'Nonaktif'}</span>
                </div>
              </button>
              <button type="button" id="mc-speed-reverse-btn" class="mc-speed-act-btn ${isReversed ? 'active' : ''}">
                <div class="mc-speed-act-icon">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M11 5V1L4 8L11 15V11C16.5 11 20 12.5 22 17C21 12 18 7 11 5Z"/>
                  </svg>
                </div>
                <div class="mc-speed-act-text">
                  <span class="mc-speed-act-title">Putar Balik (Reverse)</span>
                  <span class="mc-speed-act-status">${isReversed ? 'Putar Balik Aktif' : 'Normal'}</span>
                </div>
              </button>
            </div>
          </div>

          <div class="mc-speed-curve-section">
            <div class="mc-speed-curve-header" id="mc-speed-curve-toggle">
              <div class="mc-speed-curve-header-left">
                <img src="./icons/mc_anim_curve.svg" class="mc-speed-curve-ic" alt="Curve">
                <span class="mc-speed-sec-label" style="margin:0;">Kurva Kecepatan (Speed Curve)</span>
              </div>
              <div class="mc-speed-curve-current-badge">${curCurve.replace('_', ' ').toUpperCase()}</div>
            </div>
            <div id="mc-speed-curve-panel" class="mc-speed-curve-panel ${isCurveOpen ? 'open' : ''}">
              <div class="mc-speed-curves-grid">
                ${[
                  { id: "linear", label: "Linier", d: "M 4 28 L 36 4" },
                  { id: "ease_in", label: "Ease In", d: "M 4 28 Q 28 28 36 4" },
                  { id: "ease_out", label: "Ease Out", d: "M 4 28 Q 12 4 36 4" },
                  { id: "ease_in_out", label: "Ease In Out", d: "M 4 28 C 20 28 20 4 36 4" },
                  { id: "fast_start", label: "Fast Start", d: "M 4 28 C 4 8 20 4 36 4" },
                  { id: "slow_motion", label: "Slow Motion", d: "M 4 28 C 16 16 24 16 36 4" },
                  { id: "dramatic", label: "Dramatic", d: "M 4 28 C 28 28 32 16 36 4" }
                ].map(c => `
                  <button type="button" class="mc-speed-curve-item ${curCurve === c.id ? 'active' : ''}" data-curve="${c.id}">
                    <svg viewBox="0 0 40 32" class="mc-speed-curve-thumb">
                      <path d="${c.d}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
                    </svg>
                    <span>${c.label}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      bindEvents();
    }

    function bindEvents() {
      const btnExtStart = contentEl.querySelector("#mc-retime-ext-start");
      const btnRedStart = contentEl.querySelector("#mc-retime-red-start");
      const btnRedEnd = contentEl.querySelector("#mc-retime-red-end");
      const btnExtEnd = contentEl.querySelector("#mc-retime-ext-end");

      if (btnExtStart) {
        btnExtStart.onclick = () => {
          if (mcInternal.mcRetime) mcInternal.mcRetime("extend_start", layer);
          curSpeed = layer.speed || 1;
          render();
        };
      }
      if (btnRedStart) {
        btnRedStart.onclick = () => {
          if (mcInternal.mcRetime) mcInternal.mcRetime("reduce_start", layer);
          curSpeed = layer.speed || 1;
          render();
        };
      }
      if (btnRedEnd) {
        btnRedEnd.onclick = () => {
          if (mcInternal.mcRetime) mcInternal.mcRetime("reduce_end", layer);
          curSpeed = layer.speed || 1;
          render();
        };
      }
      if (btnExtEnd) {
        btnExtEnd.onclick = () => {
          if (mcInternal.mcRetime) mcInternal.mcRetime("extend_end", layer);
          curSpeed = layer.speed || 1;
          render();
        };
      }

      const slider = contentEl.querySelector("#mc-speed-slider");
      const numDisplay = contentEl.querySelector("#mc-speed-num");
      const snaps = [0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 4.0, 8.0, 16.0];

      if (slider) {
        slider.oninput = () => {
          let rawVal = Number(slider.value) / 100;
          for (let sn of snaps) {
            if (Math.abs(rawVal - sn) <= 0.04) {
              rawVal = sn;
              break;
            }
          }
          curSpeed = rawVal;
          if (numDisplay) numDisplay.textContent = curSpeed.toFixed(2) + "x";
          if (mcInternal.mcSetLayerSpeed) {
            mcInternal.mcSetLayerSpeed(layer, curSpeed, stretchMode === "stretch");
          }
        };
        slider.onchange = () => {
          render();
        };
      }

      const resetBtn = contentEl.querySelector("#mc-speed-reset-btn");
      if (resetBtn) {
        resetBtn.onclick = () => {
          curSpeed = 1.0;
          if (mcInternal.mcSetLayerSpeed) mcInternal.mcSetLayerSpeed(layer, 1.0, stretchMode === "stretch");
          render();
        };
      }

      contentEl.querySelectorAll(".mc-speed-pbtn").forEach(btn => {
        btn.onclick = () => {
          curSpeed = Number(btn.dataset.speed) || 1;
          if (mcInternal.mcSetLayerSpeed) {
            mcInternal.mcSetLayerSpeed(layer, curSpeed, stretchMode === "stretch");
          }
          render();
        };
      });

      contentEl.querySelectorAll(".mc-speed-mode-btn").forEach(btn => {
        btn.onclick = () => {
          stretchMode = btn.dataset.mode;
          layer.timeStretchMode = stretchMode;
          if (mcInternal.mcSetLayerSpeed) {
            mcInternal.mcSetLayerSpeed(layer, curSpeed, stretchMode === "stretch");
          }
          render();
        };
      });

      const freezeBtn = contentEl.querySelector("#mc-speed-freeze-btn");
      if (freezeBtn) {
        freezeBtn.onclick = () => {
          if (mcInternal.mcToggleFreezeFrame) mcInternal.mcToggleFreezeFrame(layer);
          isFrozen = layer.freezeTime != null || !!layer.freezeFrame;
          render();
        };
      }
      const revBtn = contentEl.querySelector("#mc-speed-reverse-btn");
      if (revBtn) {
        revBtn.onclick = () => {
          if (mcInternal.mcToggleReverse) mcInternal.mcToggleReverse(layer);
          isReversed = !!layer.reversed;
          render();
        };
      }

      const curveToggle = contentEl.querySelector("#mc-speed-curve-toggle");
      if (curveToggle) {
        curveToggle.onclick = () => {
          isCurveOpen = !isCurveOpen;
          const p = contentEl.querySelector("#mc-speed-curve-panel");
          if (p) p.classList.toggle("open", isCurveOpen);
        };
      }
      contentEl.querySelectorAll(".mc-speed-curve-item").forEach(item => {
        item.onclick = () => {
          curCurve = item.dataset.curve;
          if (mcInternal.mcSetSpeedCurve) mcInternal.mcSetSpeedCurve(layer, curCurve);
          render();
        };
      });
    }

    render();
  }

export { drawFrustumCanvas, renderCameraOptions, renderSpeedControl };
