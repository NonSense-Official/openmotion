import { I, uiState, registerUiAction, callUiAction, getUiAction, isDockMode, updateParentButtonState } from './ui-store.js';
import { escapeHtml } from '../utils/ui-helpers.js';
import { liveShapeState, closeLiveShape, createValueSpinner, createRotateView, closeEditPoints, removeEditPointsCanvasOverlay } from './live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from './text-editor.js';
import { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

  function renderBorderShadow(contentEl, layer) {
    const I = window.__AM_INTERNAL || {};
    if (!layer) return;

    if (layer.strokeEnabled === undefined && layer.border) {
      layer.strokeEnabled = layer.border.enabled !== false && (layer.border.size > 0);
      layer.strokeWidth = layer.border.size !== undefined ? layer.border.size : 10;
      layer.strokePosition = layer.border.direction || "outside";
      if (layer.border.color) {
        const c = I.omHexFrom ? I.omHexFrom(layer.border.color) : "#ffffff";
        layer.strokeColor = (/^#[0-9a-f]{8}$/i.test(c) || /^#[0-9a-f]{9}$/i.test(c)) ? "#" + c.slice(3) : c;
      }
    }
    if (layer.shadowEnabled === undefined && layer.shadow) {
      layer.shadowEnabled = layer.shadow.enabled !== false && (layer.shadow.size > 0 || (layer.shadow.offset && (layer.shadow.offset[0] || layer.shadow.offset[1])));
      layer.shadowRadius = layer.shadow.size !== undefined ? layer.shadow.size : 25;
      if (layer.shadow.color) {
        const c2 = I.omHexFrom ? I.omHexFrom(layer.shadow.color) : "#000000";
        layer.shadowColor = (/^#[0-9a-f]{8}$/i.test(c2) || /^#[0-9a-f]{9}$/i.test(c2)) ? "#" + c2.slice(3) : c2;
        layer.shadowAlpha = Math.round((layer.shadow.color[3] !== undefined ? layer.shadow.color[3] : 0.6) * 100);
      }
      if (layer.shadow.offset) {
        layer.shadowX = layer.shadow.offset[0] || 0;
        layer.shadowY = layer.shadow.offset[1] || 10;
      }
    }

    layer.strokeCap = layer.strokeCap || "round";
    layer.strokeJoin = layer.strokeJoin || "round";
    layer.strokePosition = layer.strokePosition || "outside";
    if (layer.strokeWidth === undefined) layer.strokeWidth = 10;
    if (!layer.strokeColor) layer.strokeColor = "#ffffff";
    if (layer.shadowRadius === undefined) layer.shadowRadius = 25;
    if (layer.shadowAlpha === undefined) layer.shadowAlpha = 60;
    if (layer.shadowX === undefined) layer.shadowX = 0;
    if (layer.shadowY === undefined) layer.shadowY = 10;
    if (!layer.shadowColor) layer.shadowColor = "#000000";

    let activeTab = "border";
    let snapBefore = null;

    function beginChange() {
      if (!snapBefore && I.sceneSnapshot) {
        snapBefore = I.sceneSnapshot();
      }
    }

    function commitChange() {
      if (snapBefore && I.pushUndo) {
        I.pushUndo(snapBefore);
        snapBefore = null;
      }
      if (typeof I.omScheduleSave === "function") {
        I.omScheduleSave();
      }
    }

    function syncLayerFx() {
      if (layer.strokeEnabled) {
        const strokeColorArr = I.parseHexColor ? I.parseHexColor(layer.strokeColor || "#ffffff") : [1, 1, 1, 1];
        layer.border = {
          direction: layer.strokePosition || "outside",
          color: strokeColorArr,
          size: layer.strokeWidth !== undefined ? Number(layer.strokeWidth) : 10,
          cap: layer.strokeCap || "round",
          join: layer.strokeJoin || "round",
          enabled: true
        };
      } else {
        delete layer.border;
      }

      if (layer.shadowEnabled) {
        const shColArr = (I.parseHexColor ? I.parseHexColor(layer.shadowColor || "#000000") : [0, 0, 0, 1]).slice();
        shColArr[3] = (layer.shadowAlpha !== undefined ? Number(layer.shadowAlpha) : 60) / 100;
        layer.shadow = {
          enabled: true,
          direction: "outside",
          color: shColArr,
          size: layer.shadowRadius !== undefined ? Number(layer.shadowRadius) : 25,
          offset: [
            layer.shadowX !== undefined ? Number(layer.shadowX) : 0,
            layer.shadowY !== undefined ? Number(layer.shadowY) : 10
          ]
        };
      } else {
        delete layer.shadow;
      }

      layer.userTouched = true;
      I.V = true;
      if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
    }

    const paletteColors = [
      "#ffffff", "#000000", "#ff3b30", "#ff9500", "#ffcc00", "#4cd964", "#007aff", "#af52de",
      "#5ac8fa", "#5856d6", "#ff2d55", "#8e8e93", "#34c759", "#30b0c7", "#a2845e", "#1c1c1e"
    ];

    function checkHasKeyframe() {
      const propKey = activeTab === "border" ? "stroke" : "shadow";
      const keyable = propKey === "stroke" ? layer.strokeKeyable : layer.shadowKeyable;
      const tSec = ((I.H || 0) / 1000);
      return !!(keyable && keyable.kfs && keyable.kfs.some(k => Math.abs(Number(k.t) - tSec) < 0.002));
    }

    function render() {
      const strokeEnabled = !!layer.strokeEnabled;
      const strokeColor = layer.strokeColor || "#ffffff";
      const strokeWidth = layer.strokeWidth !== undefined ? layer.strokeWidth : 10;
      const strokePos = layer.strokePosition || "outside";
      const strokeCap = layer.strokeCap || "round";
      const strokeJoin = layer.strokeJoin || "round";

      const shadowEnabled = !!layer.shadowEnabled;
      const shadowColor = layer.shadowColor || "#000000";
      const shadowRadius = layer.shadowRadius !== undefined ? layer.shadowRadius : 25;
      const shadowAlpha = layer.shadowAlpha !== undefined ? layer.shadowAlpha : 60;
      const shadowX = layer.shadowX !== undefined ? layer.shadowX : 0;
      const shadowY = layer.shadowY !== undefined ? layer.shadowY : 10;

      const hasKf = checkHasKeyframe();

      contentEl.innerHTML = `
        <div class="am-bs-root">
          <!-- Left Rail (fragment_settings_base.xml) -->
          <div class="am-bs-sidebar-left">
            <button type="button" id="am-bs-btn-back" class="am-vol-side-btn" title="Kembali">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <button type="button" id="am-bs-btn-kf" class="am-vol-side-btn ${hasKf ? 'active' : ''}" title="${hasKf ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="${hasKf ? '#00ffa8' : 'none'}" stroke="${hasKf ? '#00ffa8' : '#fff'}" stroke-width="2">
                <path d="M12 2L4 12l8 10 8-10L12 2z"/>
              </svg>
            </button>
            <button type="button" id="am-bs-btn-curve" class="am-vol-side-btn" title="Kurva Easing">
              <img src="./icons/ac_ic_anim_curve.svg" alt="Curve">
            </button>
            <div style="flex:1;"></div>
          </div>

          <!-- Center Content (fragment_border_and_shadow.xml) -->
          <div class="am-bs-center">
            ${activeTab === 'border' ? `
              <!-- Stroke Tab -->
              <div id="color_switch_holder" class="am-color-switch-holder">
                <div class="am-color-switch-left">
                  <div class="am-color-view-wrap">
                    <div id="color_view" class="am-color-view" style="background:${strokeColor};" title="Pilih warna batas"></div>
                    <input type="color" id="am-bs-stroke-color-view-input" class="am-color-view-input" value="${strokeColor}">
                  </div>
                  <span id="feature_title" class="am-feature-title">Garis Batas</span>
                </div>
                <label class="am-switch-toggle">
                  <input type="checkbox" id="color_switch" ${strokeEnabled ? "checked" : ""}>
                  <span class="am-switch-slider"></span>
                </label>
              </div>

              ${strokeEnabled ? `
                <div class="am-ls-row am-ls-row-spinner" style="margin-top:4px;">
                  <span class="am-ls-prop-label">Ukuran</span>
                  <div class="am-ls-spinner-wrap">
                    <canvas id="strokeWidthSpinner" class="am-ls-spinner-canvas"></canvas>
                  </div>
                  <div id="strokeWidthValue" class="am-ls-prop-value">${strokeWidth} px</div>
                </div>

                <div class="am-bs-section">
                  <span class="am-bs-control-label">Ujung Garis (Cap)</span>
                  <div id="capSelector" class="am-bs-segmented">
                    <button type="button" id="capSelectorButt" class="am-bs-seg-btn ${strokeCap === 'butt' ? 'active' : ''}" data-cap="butt" title="Butt Cap">
                      <svg viewBox="0 0 138 106" width="22" height="17" fill="none">
                        <path d="M129 21H40v64h89" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
                        <path d="M40 53H124" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
                        <circle cx="40" cy="53" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>
                      </svg>
                      <span>Butt</span>
                    </button>
                    <button type="button" id="capSelectorRound" class="am-bs-seg-btn ${strokeCap === 'round' ? 'active' : ''}" data-cap="round" title="Round Cap">
                      <svg viewBox="0 0 138 106" width="22" height="17" fill="none">
                        <path d="M129 21C83.7 21 58.7 21 54 21C35 21 24 38 24 53.7C24 69.5 35 85.2 54 85.2C61 85.2 86 85.2 129 85.2" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
                        <path d="M50 53.7H124" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
                        <circle cx="54" cy="53.2" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>
                      </svg>
                      <span>Round</span>
                    </button>
                    <button type="button" id="capSelectorSquare" class="am-bs-seg-btn ${strokeCap === 'square' ? 'active' : ''}" data-cap="square" title="Square Cap">
                      <svg viewBox="0 0 138 106" width="22" height="17" fill="none">
                        <path d="M129 21H28v64h101" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
                        <path d="M62 53.7H124" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
                        <circle cx="54" cy="53.2" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>
                      </svg>
                      <span>Square</span>
                    </button>
                  </div>
                </div>

                <div class="am-bs-section">
                  <span class="am-bs-control-label">Sudut Sambungan (Join)</span>
                  <div id="joinSelector" class="am-bs-segmented">
                    <button type="button" id="joinSelectorBevel" class="am-bs-seg-btn ${strokeJoin === 'bevel' ? 'active' : ''}" data-join="bevel" title="Bevel Join">
                      <svg viewBox="0 0 138 106" width="22" height="17" fill="none">
                        <path d="M108 13L66 14L29 50V92H108" fill="currentColor" fill-opacity="0.25"/>
                        <path d="M29 92V52L70 14H111" stroke="currentColor" stroke-width="5"/>
                        <path d="M67 53.5H108" stroke="currentColor" stroke-width="4"/>
                        <path d="M68.5 51V92" stroke="currentColor" stroke-width="4"/>
                        <circle cx="69" cy="54" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>
                      </svg>
                      <span>Bevel</span>
                    </button>
                    <button type="button" id="joinSelectorRound" class="am-bs-seg-btn ${strokeJoin === 'round' ? 'active' : ''}" data-join="round" title="Round Join">
                      <svg viewBox="0 0 138 106" width="22" height="17" fill="none">
                        <path d="M109 14H74C49.7 14 30 33.7 30 58V93H109" fill="currentColor" fill-opacity="0.25"/>
                        <path d="M30 93V57C30 33.25 49.25 14 73 14H109" stroke="currentColor" stroke-width="5"/>
                        <path d="M68 54.5H109" stroke="currentColor" stroke-width="4"/>
                        <path d="M69.5 52V93" stroke="currentColor" stroke-width="4"/>
                        <circle cx="70" cy="55" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>
                      </svg>
                      <span>Round</span>
                    </button>
                    <button type="button" id="joinSelectorMiter" class="am-bs-seg-btn ${strokeJoin === 'miter' ? 'active' : ''}" data-join="miter" title="Miter Join">
                      <svg viewBox="0 0 138 106" width="22" height="17" fill="none">
                        <path d="M111 12H32V91H111" fill="currentColor" fill-opacity="0.25"/>
                        <path d="M31 91V11H111" stroke="currentColor" stroke-width="5"/>
                        <path d="M70 52.5H111" stroke="currentColor" stroke-width="4"/>
                        <path d="M71.5 50V91" stroke="currentColor" stroke-width="4"/>
                        <circle cx="72" cy="53" r="10" fill="currentColor" stroke="currentColor" stroke-width="3"/>
                      </svg>
                      <span>Miter</span>
                    </button>
                  </div>
                </div>

                <div class="am-bs-section">
                  <span class="am-bs-control-label">Posisi Batas</span>
                  <div class="am-bs-segmented">
                    <button type="button" class="am-bs-seg-btn am-pos-btn ${strokePos === 'outside' ? 'active' : ''}" data-pos="outside">Luar (Outside)</button>
                    <button type="button" class="am-bs-seg-btn am-pos-btn ${strokePos === 'center' || strokePos === 'centered' ? 'active' : ''}" data-pos="center">Tengah (Center)</button>
                    <button type="button" class="am-bs-seg-btn am-pos-btn ${strokePos === 'inside' ? 'active' : ''}" data-pos="inside">Dalam (Inside)</button>
                  </div>
                </div>

                <div class="am-bs-section">
                  <div class="am-bs-label-row">
                    <span class="am-bs-control-label">Warna Batas</span>
                    <input type="color" id="am-bs-stroke-color-picker" value="${strokeColor}" style="width:28px;height:24px;border:0;background:transparent;cursor:pointer;">
                  </div>
                  <div class="am-bs-palette-grid">
                    ${paletteColors.map(c => `
                      <div class="am-bs-palette-chip ${c.toLowerCase() === strokeColor.toLowerCase() ? 'active' : ''}" data-color="${c}" style="background:${c};" title="${c}"></div>
                    `).join('')}
                  </div>
                </div>
              ` : `
                <div style="text-align:center;color:#8c93a7;padding:26px 16px;font-size:12px;background:#181b2a;border-radius:10px;border:1px dashed rgba(255,255,255,0.08);">
                  Aktifkan switch di atas untuk menambahkan garis batas (stroke) pada layer ini.
                </div>
              `}
            ` : `
              <!-- Shadow Tab -->
              <div id="color_switch_holder" class="am-color-switch-holder">
                <div class="am-color-switch-left">
                  <div class="am-color-view-wrap">
                    <div id="color_view" class="am-color-view" style="background:${shadowColor};" title="Pilih warna bayangan"></div>
                    <input type="color" id="am-bs-shadow-color-view-input" class="am-color-view-input" value="${shadowColor}">
                  </div>
                  <span id="feature_title" class="am-feature-title">Bayangan</span>
                </div>
                <label class="am-switch-toggle">
                  <input type="checkbox" id="color_switch" ${shadowEnabled ? "checked" : ""}>
                  <span class="am-switch-slider"></span>
                </label>
              </div>

              ${shadowEnabled ? `
                <div class="am-ls-row am-ls-row-spinner" style="margin-top:4px;">
                  <span class="am-ls-prop-label">Ukuran</span>
                  <div class="am-ls-spinner-wrap">
                    <canvas id="am-bs-shadow-r" class="am-ls-spinner-canvas"></canvas>
                  </div>
                  <div id="am-bs-shadow-r-val" class="am-ls-prop-value">${shadowRadius} px</div>
                </div>

                <div class="am-bs-section">
                  <div class="am-bs-label-row">
                    <span class="am-bs-control-label">Opasitas (Alpha)</span>
                    <span id="am-bs-shadow-a-val" class="am-bs-val-box">${shadowAlpha}%</span>
                  </div>
                  <div class="am-bs-slider-row">
                    <input type="range" id="am-bs-shadow-a" min="0" max="100" value="${shadowAlpha}" class="am-bs-slider">
                  </div>
                </div>

                <div class="am-bs-offset-row">
                  <div class="am-bs-offset-col">
                    <div class="am-bs-label-row">
                      <span class="am-bs-control-label">Posisi X</span>
                      <span id="am-bs-shadow-x-val" class="am-bs-val-box">${shadowX} px</span>
                    </div>
                    <input type="range" id="am-bs-shadow-x" min="-200" max="200" value="${shadowX}" class="am-bs-slider">
                  </div>
                  <div class="am-bs-offset-col">
                    <div class="am-bs-label-row">
                      <span class="am-bs-control-label">Posisi Y</span>
                      <span id="am-bs-shadow-y-val" class="am-bs-val-box">${shadowY} px</span>
                    </div>
                    <input type="range" id="am-bs-shadow-y" min="-200" max="200" value="${shadowY}" class="am-bs-slider">
                  </div>
                </div>

                <div class="am-bs-section">
                  <div class="am-bs-label-row">
                    <span class="am-bs-control-label">Warna Bayangan</span>
                    <input type="color" id="am-bs-shadow-color-picker" value="${shadowColor}" style="width:28px;height:24px;border:0;background:transparent;cursor:pointer;">
                  </div>
                  <div class="am-bs-palette-grid">
                    ${paletteColors.map(c => `
                      <div class="am-bs-palette-chip ${c.toLowerCase() === shadowColor.toLowerCase() ? 'active' : ''}" data-color="${c}" style="background:${c};" title="${c}"></div>
                    `).join('')}
                  </div>
                </div>
              ` : `
                <div style="text-align:center;color:#8c93a7;padding:26px 16px;font-size:12px;background:#181b2a;border-radius:10px;border:1px dashed rgba(255,255,255,0.08);">
                  Aktifkan switch di atas untuk menambahkan efek bayangan (drop shadow) pada layer ini.
                </div>
              `}
            `}
          </div>

          <!-- Right Rail (fragment_settings_base.xml) -->
          <div class="am-bs-sidebar-right">
            <button type="button" id="am-bs-tab-border" class="am-bs-tab-btn ${activeTab === 'border' ? 'active' : ''}" title="Garis Batas (Stroke)">
              <svg viewBox="0 0 95 95" width="22" height="22" fill="none">
                <path d="M16.5,4.5 L78.5,4.5 A12,12 0 0 1 90.5,16.5 L90.5,78.5 A12,12 0 0 1 78.5,90.5 L16.5,90.5 A12,12 0 0 1 4.5,78.5 L4.5,16.5 A12,12 0 0 1 16.5,4.5 Z" stroke="currentColor" stroke-width="9"/>
                <path d="M22,15 L73,15 A7,7 0 0 1 80,22 L80,73 A7,7 0 0 1 73,80 L22,80 A7,7 0 0 1 15,73 L15,22 A7,7 0 0 1 22,15 Z" stroke="currentColor" stroke-width="4" stroke-opacity="0.35"/>
              </svg>
            </button>
            <button type="button" id="am-bs-tab-shadow" class="am-bs-tab-btn ${activeTab === 'shadow' ? 'active' : ''}" title="Bayangan (Shadow)">
              <svg viewBox="0 0 95 95" width="22" height="22" fill="none">
                <path d="M94.16,15.88 C94.16,7.11 87.05,0 78.28,0 L15.88,0 C7.11,0 0,7.11 0,15.88 L0,76.45 C0,85.22 7.11,92.33 15.88,92.33 L38.37,94.33 L18.25,73.94 C16.99,72.66 18.1,70.07 18.1,68.14 L18.1,24.2 C18.1,20.32 21.24,17.18 25.11,17.18 L69.05,17.18 C71.17,17.18 73.75,18.26 75.07,17.39 L94.16,36.42 Z" fill="currentColor" fill-opacity="0.35"/>
                <path d="M25,17 L69,17 A7,7 0 0 1 76,24 L76,68 A7,7 0 0 1 69,75 L25,75 A7,7 0 0 1 18,68 L18,24 A7,7 0 0 1 25,17 Z" stroke="currentColor" stroke-width="4"/>
              </svg>
            </button>
          </div>
        </div>
      `;

      // Rail navigation handlers
      const btnBack = contentEl.querySelector("#am-bs-btn-back");
      if (btnBack) {
        btnBack.onclick = () => {
          const subpanel = document.getElementById("am-subpanel-container");
          if (subpanel) subpanel.classList.remove("open");
          const ep = document.getElementById("am-element-edit-panel");
          if (ep) ep.style.display = "flex";
        };
      }

      const btnKf = contentEl.querySelector("#am-bs-btn-kf");
      if (btnKf) {
        btnKf.onclick = () => {
          const propKey = activeTab === "border" ? "stroke" : "shadow";
          if (hasKf) {
            if (I.omKfRemoveAt) I.omKfRemoveAt(propKey, layer);
            else if (typeof window.omKfRemoveAt === "function") window.omKfRemoveAt(propKey, layer);
          } else {
            if (I.omKfInsert) I.omKfInsert(propKey, layer);
            else if (typeof window.omKfInsert === "function") window.omKfInsert(propKey, layer);
          }
          render();
        };
      }

      const btnCurve = contentEl.querySelector("#am-bs-btn-curve");
      if (btnCurve) {
        btnCurve.onclick = () => {
          const propKey = activeTab === "border" ? "stroke" : "shadow";
          if (typeof window.omOpenCurveEditor === "function") {
            window.omOpenCurveEditor({
              prop: propKey,
              layer,
              title: activeTab === "border" ? "GARIS BATAS" : "BAYANGAN",
              onBack: () => callUiAction('openSubpanel', "Batas & Bayangan", renderBorderShadow)
            });
          }
        };
      }

      // Tab switcher
      const tabBorder = contentEl.querySelector("#am-bs-tab-border");
      const tabShadow = contentEl.querySelector("#am-bs-tab-shadow");
      if (tabBorder) tabBorder.onclick = () => { activeTab = "border"; render(); };
      if (tabShadow) tabShadow.onclick = () => { activeTab = "shadow"; render(); };

      // Switch toggle
      const switchToggle = contentEl.querySelector("#color_switch");
      if (switchToggle) {
        switchToggle.onchange = () => {
          beginChange();
          if (activeTab === "border") {
            layer.strokeEnabled = switchToggle.checked;
            if (switchToggle.checked && (!layer.strokeWidth || layer.strokeWidth <= 0)) {
              layer.strokeWidth = 10;
            }
          } else {
            layer.shadowEnabled = switchToggle.checked;
            if (switchToggle.checked && (!layer.shadowRadius || layer.shadowRadius <= 0)) {
              layer.shadowRadius = 25;
            }
          }
          syncLayerFx();
          commitChange();
          render();
        };
      }

      // Color view click & input
      const colorViewInput = contentEl.querySelector(".am-color-view-input");
      if (colorViewInput) {
        colorViewInput.oninput = () => {
          beginChange();
          if (activeTab === "border") {
            layer.strokeColor = colorViewInput.value;
          } else {
            layer.shadowColor = colorViewInput.value;
          }
          const cv = contentEl.querySelector("#color_view");
          if (cv) cv.style.background = colorViewInput.value;
          syncLayerFx();
        };
        colorViewInput.onchange = () => {
          commitChange();
          render();
        };
      }

      // Stroke Width 1:1 ValueSpinner (strokeWidthSpinner & strokeWidthValue)
      const strokeSpinner = contentEl.querySelector("#strokeWidthSpinner");
      if (strokeSpinner) {
        createValueSpinner(strokeSpinner, {
          min: 0,
          max: 200,
          step: 0.5,
          getVal: () => layer.strokeWidth !== undefined ? Number(layer.strokeWidth) : 10,
          setVal: (v) => {
            beginChange();
            layer.strokeWidth = Math.round(v * 10) / 10;
            const valBox = contentEl.querySelector("#strokeWidthValue");
            if (valBox) valBox.textContent = layer.strokeWidth + " px";
            syncLayerFx();
          },
          onChange: () => {
            commitChange();
          }
        });
      }

      // Cap Selector (Butt, Round, Square)
      contentEl.querySelectorAll("#capSelector button").forEach(btn => {
        btn.onclick = () => {
          beginChange();
          layer.strokeCap = btn.dataset.cap;
          syncLayerFx();
          commitChange();
          render();
        };
      });

      // Join Selector (Bevel, Round, Miter)
      contentEl.querySelectorAll("#joinSelector button").forEach(btn => {
        btn.onclick = () => {
          beginChange();
          layer.strokeJoin = btn.dataset.join;
          syncLayerFx();
          commitChange();
          render();
        };
      });

      // Stroke Position Buttons
      contentEl.querySelectorAll(".am-pos-btn").forEach(btn => {
        btn.onclick = () => {
          beginChange();
          layer.strokePosition = btn.dataset.pos;
          syncLayerFx();
          commitChange();
          render();
        };
      });

      // Stroke Color Picker
      const strokePicker = contentEl.querySelector("#am-bs-stroke-color-picker");
      if (strokePicker) {
        strokePicker.oninput = () => {
          beginChange();
          layer.strokeColor = strokePicker.value;
          const cv = contentEl.querySelector("#color_view");
          if (cv) cv.style.background = strokePicker.value;
          syncLayerFx();
        };
        strokePicker.onchange = () => {
          commitChange();
          render();
        };
      }

      // Shadow Radius 1:1 ValueSpinner (am-bs-shadow-r & am-bs-shadow-r-val)
      const shadowR = contentEl.querySelector("#am-bs-shadow-r");
      if (shadowR) {
        createValueSpinner(shadowR, {
          min: 0,
          max: 200,
          step: 1,
          getVal: () => layer.shadowRadius !== undefined ? Number(layer.shadowRadius) : 25,
          setVal: (v) => {
            beginChange();
            layer.shadowRadius = Math.round(v);
            const valBox = contentEl.querySelector("#am-bs-shadow-r-val");
            if (valBox) valBox.textContent = layer.shadowRadius + " px";
            syncLayerFx();
          },
          onChange: () => {
            commitChange();
          }
        });
      }

      // Shadow Alpha Slider
      const shadowA = contentEl.querySelector("#am-bs-shadow-a");
      if (shadowA) {
        shadowA.addEventListener("pointerdown", beginChange);
        shadowA.oninput = () => {
          beginChange();
          layer.shadowAlpha = Number(shadowA.value);
          const v = contentEl.querySelector("#am-bs-shadow-a-val");
          if (v) v.textContent = layer.shadowAlpha + "%";
          syncLayerFx();
        };
        shadowA.onchange = () => {
          commitChange();
        };
      }

      // Shadow X Slider
      const shadowXIn = contentEl.querySelector("#am-bs-shadow-x");
      if (shadowXIn) {
        shadowXIn.addEventListener("pointerdown", beginChange);
        shadowXIn.oninput = () => {
          beginChange();
          layer.shadowX = Number(shadowXIn.value);
          const v = contentEl.querySelector("#am-bs-shadow-x-val");
          if (v) v.textContent = layer.shadowX + " px";
          syncLayerFx();
        };
        shadowXIn.onchange = () => {
          commitChange();
        };
      }

      // Shadow Y Slider
      const shadowYIn = contentEl.querySelector("#am-bs-shadow-y");
      if (shadowYIn) {
        shadowYIn.addEventListener("pointerdown", beginChange);
        shadowYIn.oninput = () => {
          beginChange();
          layer.shadowY = Number(shadowYIn.value);
          const v = contentEl.querySelector("#am-bs-shadow-y-val");
          if (v) v.textContent = layer.shadowY + " px";
          syncLayerFx();
        };
        shadowYIn.onchange = () => {
          commitChange();
        };
      }

      // Shadow Color Picker
      const shadowPicker = contentEl.querySelector("#am-bs-shadow-color-picker");
      if (shadowPicker) {
        shadowPicker.oninput = () => {
          beginChange();
          layer.shadowColor = shadowPicker.value;
          const cv = contentEl.querySelector("#color_view");
          if (cv) cv.style.background = shadowPicker.value;
          syncLayerFx();
        };
        shadowPicker.onchange = () => {
          commitChange();
          render();
        };
      }

      // Palette Chips
      contentEl.querySelectorAll(".am-bs-palette-chip").forEach(chip => {
        chip.onclick = () => {
          beginChange();
          if (activeTab === "border") {
            layer.strokeColor = chip.dataset.color;
          } else {
            layer.shadowColor = chip.dataset.color;
          }
          syncLayerFx();
          commitChange();
          render();
        };
      });
    }

    render();
  }

  function renderAudioVolume(contentEl, layer) {
    const I = window.__AM_INTERNAL || {};
    if (!layer) return;

    const hasAudio = !!(layer.tag === "audio" || layer.tag === "video" || layer.fillType === "media" || layer.src || layer.gain);

    if (!hasAudio) {
      contentEl.innerHTML = `
        <div class="am-vol-no-audio-container">
          <div class="am-vol-no-audio-text">Layer ini tidak memiliki audio</div>
        </div>
      `;
      return;
    }

    let curGain = 1;
    if (layer.gain != null) {
      if (typeof layer.gain === "number") {
        curGain = layer.gain;
      } else if (Array.isArray(layer.gain.value) && Number.isFinite(Number(layer.gain.value[0]))) {
        curGain = Number(layer.gain.value[0]);
      }
    }
    if (!Number.isFinite(curGain) || curGain < 0) curGain = 1;
    let curPercent = Math.max(0, Math.min(500, Math.round(curGain * 100)));
    let isMuted = curPercent === 0;
    let prevNonZeroGain = curPercent > 0 ? curPercent : 100;

    function calcDb(p) {
      if (p <= 0) return "-∞ dB";
      const db = 20 * Math.log10(p / 100);
      return (db >= 0 ? "+" : "") + db.toFixed(1) + " dB";
    }

    function checkHasKeyframe() {
      const gProp = layer.gain;
      const tSec = ((I.H || 0) / 1000);
      return !!(gProp && gProp.kfs && gProp.kfs.some(k => Math.abs(Number(k.t) - tSec) < 0.002));
    }

    function render() {
      const hasKf = checkHasKeyframe();
      contentEl.innerHTML = `
        <div class="am-vol-custom-base">
          <div class="am-vol-sidebar">
            <button type="button" id="am-vol-btn-back" class="am-vol-side-btn" title="Kembali">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <button type="button" id="am-vol-btn-kf" class="am-vol-side-btn ${hasKf ? 'active' : ''}" title="${hasKf ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="${hasKf ? '#00ffa8' : 'none'}" stroke="${hasKf ? '#00ffa8' : '#fff'}" stroke-width="2">
                <path d="M12 2L4 12l8 10 8-10L12 2z"/>
              </svg>
            </button>
            <button type="button" id="am-vol-btn-curve" class="am-vol-side-btn" title="Kurva Easing">
              <img src="./icons/ac_ic_anim_curve.svg" alt="Curve">
            </button>
            <button type="button" id="am-vol-btn-mute" class="am-vol-side-btn ${isMuted ? 'active' : ''}" title="${isMuted ? 'Bunyikan' : 'Bisukan'}">
              <img src="./icons/${isMuted ? 'ac_ic_audio_mute.svg' : 'ac_ic_audio.svg'}" alt="Mute">
            </button>
          </div>

          <div class="am-vol-body">
            <div class="am-vol-top-bar">
              <div class="am-vol-top-tab" id="am-vol-tab-audio">
                <img src="./icons/ac_ic_audio.svg" alt="Audio">
                <div class="am-vol-tab-indicator"></div>
              </div>
            </div>

            <div class="am-vol-main-row">
              <img src="./icons/ac_ic_audiolevel.svg" class="am-vol-level-icon" alt="Audio Level">
              <input type="range" id="am-gain-slider" min="0" max="500" value="${curPercent}" class="am-vol-slider" title="Geser Gain (0% - 500%)">
              <div id="am-gain-value-box" class="am-gain-value-box" title="Klik untuk masukkan persentase/dB">
                <span class="am-gain-value-pct" id="am-gain-pct-text">${curPercent}%</span>
              </div>
            </div>
          </div>
        </div>
      `;

      const btnBack = contentEl.querySelector("#am-vol-btn-back");
      const btnKf = contentEl.querySelector("#am-vol-btn-kf");
      const btnCurve = contentEl.querySelector("#am-vol-btn-curve");
      const btnMute = contentEl.querySelector("#am-vol-btn-mute");
      const slider = contentEl.querySelector("#am-gain-slider");
      const valBox = contentEl.querySelector("#am-gain-value-box");
      const pctText = contentEl.querySelector("#am-gain-pct-text");

      if (btnBack) {
        btnBack.addEventListener("click", () => {
          const sub = document.getElementById("am-subpanel-container");
          if (sub) sub.classList.remove("open");
          const ep = document.getElementById("am-element-edit-panel");
          if (ep && uiState.currentSelectedLayer) ep.style.display = "flex";
        });
      }

      function applyVolume(val, skipKfUpdate) {
        curPercent = Math.max(0, Math.min(500, Math.round(Number(val) || 0)));
        if (curPercent > 0) prevNonZeroGain = curPercent;
        isMuted = curPercent === 0;
        const g = curPercent / 100;

        if (!layer.gain) layer.gain = { value: [g], kfs: [] };
        else if (Array.isArray(layer.gain.value)) layer.gain.value[0] = g;
        else layer.gain = { value: [g], kfs: [] };
        layer.userTouched = true;

        if (!skipKfUpdate && layer.gain && Array.isArray(layer.gain.kfs)) {
          const tSec = ((I.H || 0) / 1000);
          const idx = layer.gain.kfs.findIndex(k => Math.abs(Number(k.t) - tSec) < 0.002);
          if (idx >= 0) layer.gain.kfs[idx].v = [g];
        }

        if (I.omSetAudioGain) {
          I.omSetAudioGain(layer, g);
        }
        I.V = true;
        if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);

        if (slider) slider.value = curPercent;
        if (pctText) pctText.textContent = curPercent + "%";
        if (btnMute) {
          btnMute.classList.toggle("active", isMuted);
          const icon = btnMute.querySelector("img");
          if (icon) icon.src = `./icons/${isMuted ? 'ac_ic_audio_mute.svg' : 'ac_ic_audio.svg'}`;
        }
      }

      if (slider) {
        slider.addEventListener("input", () => applyVolume(slider.value));
      }

      if (btnMute) {
        btnMute.addEventListener("click", () => {
          if (curPercent > 0) applyVolume(0);
          else applyVolume(prevNonZeroGain);
        });
      }

      if (btnKf) {
        btnKf.addEventListener("click", () => {
          const tSec = ((I.H || 0) / 1000);
          const has = checkHasKeyframe();
          if (has) {
            if (I.omKfRemoveAt) I.omKfRemoveAt("gain", layer);
            else if (layer.gain && layer.gain.kfs) {
              const idx = layer.gain.kfs.findIndex(k => Math.abs(Number(k.t) - tSec) < 0.002);
              if (idx >= 0) layer.gain.kfs.splice(idx, 1);
            }
          } else {
            if (I.omKfInsert) I.omKfInsert("gain", layer);
            else {
              if (!layer.gain) layer.gain = { value: [curPercent / 100], kfs: [] };
              layer.gain.kfs = layer.gain.kfs || [];
              const idx = layer.gain.kfs.findIndex(k => Math.abs(Number(k.t) - tSec) < 0.002);
              if (idx >= 0) layer.gain.kfs[idx].v = [curPercent / 100];
              else layer.gain.kfs.push({ t: tSec, v: [curPercent / 100], e: null, easing: null });
              layer.gain.kfs.sort((a, b) => a.t - b.t);
            }
          }
          layer.userTouched = true;
          I.V = true;
          if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
          render();
        });
      }

      if (btnCurve) {
        btnCurve.addEventListener("click", () => {
          if (typeof window.omOpenCurveEditor === "function") {
            window.omOpenCurveEditor({
              prop: "gain",
              layer,
              title: "Volume",
              onBack: () => callUiAction('openSubpanel', "Volume & Audio", renderAudioVolume)
            });
          }
        });
      }

      if (valBox) {
        valBox.addEventListener("click", () => {
          const input = prompt("Masukkan persentase volume (0 - 500%):", curPercent);
          if (input !== null) {
            const num = parseFloat(input);
            if (!isNaN(num)) applyVolume(num);
          }
        });
      }

    }

    render();
  }

  // 1:1 Move & Transform (fragment_move_transform.xml & fragment_settings_base.xml)

export { renderBorderShadow, renderAudioVolume };
