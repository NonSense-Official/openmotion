import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction, isDockMode, updateParentButtonState } from './ui-store.js';
import { escapeHtml } from './dom-formatting.js';
import { liveShapeState, closeLiveShape, createValueSpinner, createRotateView, closeEditPoints, removeEditPointsCanvasOverlay } from './live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from './text-editor.js';
import { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

  function renderColorFill(contentEl, layer) {
    const mcInternal = window.__MC_INTERNAL || {};

    const swatches = [
      "#ffffff", "#000000", "#808080", "#c0c0c0",
      "#ff3b30", "#ff9500", "#ffcc00", "#34c759",
      "#00ffa8", "#00c7be", "#30b0c7", "#007aff",
      "#5856d6", "#af52de", "#ff2d55", "#a2845e"
    ];

    function parseColor(c) {
      if (!c) return { r: 0, g: 255, b: 168, a: 1 };
      if (Array.isArray(c)) {
        return {
          r: Math.round(Math.max(0, Math.min(1, c[0] || 0)) * 255),
          g: Math.round(Math.max(0, Math.min(1, c[1] || 0)) * 255),
          b: Math.round(Math.max(0, Math.min(1, c[2] || 0)) * 255),
          a: c[3] === undefined ? 1 : Math.max(0, Math.min(1, c[3]))
        };
      }
      if (typeof c === "string") {
        let hex = c.trim().replace(/^#/, "");
        if (hex.length === 3) hex = hex.split("").map(x => x + x).join("") + "ff";
        else if (hex.length === 6) hex += "ff";
        if (hex.length === 8) {
          return {
            r: parseInt(hex.slice(0, 2), 16) || 0,
            g: parseInt(hex.slice(2, 4), 16) || 0,
            b: parseInt(hex.slice(4, 6), 16) || 0,
            a: (parseInt(hex.slice(6, 8), 16) || 255) / 255
          };
        }
      }
      return { r: 0, g: 255, b: 168, a: 1 };
    }

    function rgbaToHex(r, g, b, a) {
      const hR = Math.round(r).toString(16).padStart(2, "0");
      const hG = Math.round(g).toString(16).padStart(2, "0");
      const hB = Math.round(b).toString(16).padStart(2, "0");
      const alphaVal = a === undefined ? 1 : a;
      if (alphaVal >= 0.999) return `#${hR}${hG}${hB}`;
      const hA = Math.round(Math.max(0, Math.min(1, alphaVal)) * 255).toString(16).padStart(2, "0");
      return `#${hR}${hG}${hB}${hA}`;
    }

    function colorToCss(c) {
      const p = parseColor(c);
      return `rgba(${p.r}, ${p.g}, ${p.b}, ${p.a.toFixed(3)})`;
    }

    function colorToHexStr(c) {
      const p = parseColor(c);
      return rgbaToHex(p.r, p.g, p.b, p.a);
    }

    function resolveMediaSrc(l) {
      if (l.mediaUrl) return l.mediaUrl;
      const key = l.fillImage || l.fillVideo || l.src;
      if (mcInternal.renderEngine && mcInternal.renderEngine.images && key) {
        const el = mcInternal.renderEngine.images.get(key);
        if (el && el.src) return el.src;
      }
      return "";
    }

    let activeTab = "solid";
    if (layer.fillType === "media") activeTab = "media";
    else if (layer.fillType === "gradient") {
      activeTab = (layer.gradient && layer.gradient.type === "radial") ? "radial" : "linear";
    }

    let currentColor = parseColor(layer.color || layer.fillColor || "#00ffa8");

    let gradStart = (layer.gradient && layer.gradient.start) ? [...layer.gradient.start] : (activeTab === "radial" ? [0.5, 0.5] : [0, 0.5]);
    let gradEnd = (layer.gradient && layer.gradient.end) ? [...layer.gradient.end] : (activeTab === "radial" ? [1, 0.5] : [1, 0.5]);
    let gradColor1 = (layer.gradient && layer.gradient.startColor) ? parseColor(layer.gradient.startColor) : { ...currentColor };
    let gradColor2 = (layer.gradient && layer.gradient.endColor) ? parseColor(layer.gradient.endColor) : { r: 0, g: 85, b: 255, a: 1 };
    let activeGradStop = 1;

    let mediaFillMode = layer.mediaFillMode || "fill";

    function commitChanges() {
      mcInternal.isDirty = true;
      if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
      if (mcInternal.mcScheduleSave) mcInternal.mcScheduleSave();
    }

    function applySolidColor() {
      layer.fillType = "color";
      const hex = rgbaToHex(currentColor.r, currentColor.g, currentColor.b, currentColor.a);
      layer.color = hex;
      layer.fillColor = [currentColor.r / 255, currentColor.g / 255, currentColor.b / 255, currentColor.a];
      commitChanges();
    }

    function applyGradient() {
      layer.fillType = "gradient";
      const c1Arr = [gradColor1.r / 255, gradColor1.g / 255, gradColor1.b / 255, gradColor1.a];
      const c2Arr = [gradColor2.r / 255, gradColor2.g / 255, gradColor2.b / 255, gradColor2.a];
      layer.gradient = {
        type: activeTab === "radial" ? "radial" : "linear",
        start: [...gradStart],
        end: [...gradEnd],
        startColor: c1Arr,
        endColor: c2Arr,
        stops: [
          { t: 0, color: c1Arr },
          { t: 1, color: c2Arr }
        ]
      };
      commitChanges();
    }

    async function triggerEyeDropper(cb) {
      if (window.EyeDropper) {
        try {
          const ed = new window.EyeDropper();
          const res = await ed.open();
          if (res && res.sRGBHex) {
            cb(res.sRGBHex);
          }
        } catch (e) {}
      } else {
        const dummyPicker = document.createElement("input");
        dummyPicker.type = "color";
        dummyPicker.onchange = (e) => cb(e.target.value);
        dummyPicker.click();
      }
    }

    function checkHasKeyframe() {
      const keyable = layer.fillColorKeyable || (layer.transform && layer.transform.fillColor);
      const tSec = ((mcInternal.playheadTimeMs || 0) / 1000);
      return !!(keyable && keyable.kfs && keyable.kfs.some(k => Math.abs(Number(k.t) - tSec) < 0.002));
    }

    function renderView() {
      const activeColorObj = activeTab === "solid" ? currentColor : (activeGradStop === 1 ? gradColor1 : gradColor2);
      const activeHexStr = colorToHexStr(activeColorObj);
      const hasKf = checkHasKeyframe();

      contentEl.innerHTML = `
        <div class="mc-cf-root">
          
          <div class="mc-cf-sidebar-left">
            <button type="button" id="mc-cf-btn-back" class="mc-vol-side-btn" title="Kembali">
              <img src="./icons/mc_back.svg" alt="Back">
            </button>
            <button type="button" id="mc-cf-btn-kf" class="mc-vol-side-btn ${hasKf ? 'active' : ''}" title="${hasKf ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="${hasKf ? '#00ffa8' : 'none'}" stroke="${hasKf ? '#00ffa8' : '#fff'}" stroke-width="2">
                <path d="M12 2L4 12l8 10 8-10L12 2z"/>
              </svg>
            </button>
            <button type="button" id="mc-cf-btn-curve" class="mc-vol-side-btn" title="Kurva Easing">
              <img src="./icons/mc_anim_curve.svg" alt="Curve">
            </button>
            <div style="flex:1;"></div>
          </div>

          
          <div class="mc-cf-center">
            
            <div class="mc-cf-tab-holder" id="tab_holder">
              <button type="button" class="mc-cf-tab-btn ${layer.fillType === 'none' ? 'active' : ''}" id="btn_none" data-tab="none" title="Tanpa Isi">
                <img src="./icons/mc_none.svg" alt="None">
              </button>
              <button type="button" class="mc-cf-tab-btn ${activeTab === 'solid' && layer.fillType !== 'none' ? 'active' : ''}" id="btn_fill" data-tab="solid" title="Warna Solid">
                <img src="./icons/mc_tab_fill.svg" alt="Solid">
              </button>
              <button type="button" class="mc-cf-tab-btn ${(activeTab === 'linear' || activeTab === 'radial') && layer.fillType !== 'none' ? 'active' : ''}" id="btnGradation" data-tab="linear" title="Gradien">
                <img src="./icons/mc_tab_gradation.svg" alt="Gradien">
              </button>
              <button type="button" class="mc-cf-tab-btn ${activeTab === 'media' && layer.fillType !== 'none' ? 'active' : ''}" id="btn_media" data-tab="media" title="Media / Gambar / Video">
                <img src="./icons/mc_tab_media.svg" alt="Media">
              </button>
              <button type="button" class="mc-cf-tab-btn ${activeTab === 'intrinsic' && layer.fillType !== 'none' ? 'active' : ''}" id="btn_intrinsic" data-tab="intrinsic" title="Warna Asli">
                <img src="./icons/mc_groupelements.svg" alt="Intrinsic">
              </button>
            </div>

            ${layer.fillType === 'none' ? `
              
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:36px 16px;color:#8c93a7;">
                <img src="./icons/mc_none.svg" style="width:48px;height:48px;opacity:0.35;">
                <span style="font-size:13px;font-weight:600;">Tanpa Isi (Transparan)</span>
              </div>
            ` : activeTab === 'solid' ? renderSolidSection(activeHexStr, activeColorObj) :
              activeTab === 'linear' ? renderLinearSection(activeHexStr, activeColorObj) :
              activeTab === 'radial' ? renderRadialSection(activeHexStr, activeColorObj) :
              activeTab === 'intrinsic' ? renderIntrinsicSection() :
              renderMediaSection()}
          </div>
        </div>
      `;

      bindViewEvents();
    }

    function renderIntrinsicSection() {
      return `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:36px 16px;color:#8c93a7;">
          <img src="./icons/mc_groupelements.svg" style="width:48px;height:48px;opacity:0.4;">
          <span style="font-size:13px;font-weight:600;">Warna Asli Elemen</span>
        </div>
      `;
    }

    function renderSolidSection(hexStr, col) {
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="mc-cf-top-bar">
            <div class="mc-cf-color-preview-wrap">
              <div class="mc-cf-color-preview" style="background:${colorToCss(col)};"></div>
            </div>
            <input type="text" id="mc-cf-hex-input" class="mc-cf-hex-input" value="${hexStr}">
            <button id="mc-cf-eyedropper-btn" class="mc-cf-icon-btn" title="Pipet Warna (EyeDropper)">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m14 7 3 3m-9.5 7.5L3 21l3.5-4.5M14 7l-9 9 2 2 9-9-2-2Zm0 0 2.5-2.5a2.121 2.121 0 0 1 3 3L17 10"/>
              </svg>
            </button>
          </div>

          <div style="font-size:11px;font-weight:700;color:var(--mc-p5);text-transform:uppercase;">Palet Warna</div>
          <div class="mc-palette-grid" id="mc-cf-swatches">
            ${swatches.map(hex => `
              <div class="mc-palette-chip ${hex.toLowerCase() === hexStr.slice(0, 7).toLowerCase() ? 'active' : ''}" data-color="${hex}" style="background:${hex};"></div>
            `).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px;">
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Merah (R)</span>
                <span id="mc-cf-r-val" class="mc-cf-slider-val">${col.r}</span>
              </div>
              <input type="range" id="mc-cf-r" min="0" max="255" value="${col.r}" class="mc-cf-range mc-cf-range-r">
            </div>

            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Hijau (G)</span>
                <span id="mc-cf-g-val" class="mc-cf-slider-val">${col.g}</span>
              </div>
              <input type="range" id="mc-cf-g" min="0" max="255" value="${col.g}" class="mc-cf-range mc-cf-range-g">
            </div>

            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Biru (B)</span>
                <span id="mc-cf-b-val" class="mc-cf-slider-val">${col.b}</span>
              </div>
              <input type="range" id="mc-cf-b" min="0" max="255" value="${col.b}" class="mc-cf-range mc-cf-range-b">
            </div>

            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Opasitas (Alpha)</span>
                <span id="mc-cf-a-val" class="mc-cf-slider-val">${Math.round(col.a * 100)}%</span>
              </div>
              <input type="range" id="mc-cf-a" min="0" max="100" value="${Math.round(col.a * 100)}" class="mc-cf-range mc-cf-range-a">
            </div>
          </div>
        </div>
      `;
    }

    function renderLinearSection(hexStr, col) {
      const gradCss = `linear-gradient(to right, ${colorToCss(gradColor1)}, ${colorToCss(gradColor2)})`;
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="mc-cf-stops-container">
            <div class="mc-cf-stop-card ${activeGradStop === 1 ? 'active' : ''}" id="mc-cf-stop-1">
              <div class="mc-cf-stop-chip" style="background:${colorToCss(gradColor1)};"></div>
              <div class="mc-cf-stop-info">
                <span class="mc-cf-stop-title">Titik 1 (Mulai)</span>
                <span class="mc-cf-stop-hex">${colorToHexStr(gradColor1)}</span>
              </div>
            </div>

            <button id="mc-cf-swap-btn" class="mc-cf-swap-btn" title="Tukar Warna">⇄</button>

            <div class="mc-cf-stop-card ${activeGradStop === 2 ? 'active' : ''}" id="mc-cf-stop-2">
              <div class="mc-cf-stop-chip" style="background:${colorToCss(gradColor2)};"></div>
              <div class="mc-cf-stop-info">
                <span class="mc-cf-stop-title">Titik 2 (Akhir)</span>
                <span class="mc-cf-stop-hex">${colorToHexStr(gradColor2)}</span>
              </div>
            </div>
          </div>

          <div class="mc-cf-bar-preview" style="background:${gradCss};"></div>

          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:11px;font-weight:700;color:var(--mc-p5);text-transform:uppercase;">Arah Gradien</span>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="mc-crop-btn mc-cf-dir-btn" data-sx="0" data-sy="0.5" data-ex="1" data-ey="0.5" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">Horizontal →</button>
              <button class="mc-crop-btn mc-cf-dir-btn" data-sx="0.5" data-sy="0" data-ex="0.5" data-ey="1" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">Vertikal ↓</button>
              <button class="mc-crop-btn mc-cf-dir-btn" data-sx="0" data-sy="0" data-ex="1" data-ey="1" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">Diagonal ↘</button>
              <button class="mc-crop-btn mc-cf-dir-btn" data-sx="0" data-sy="1" data-ex="1" data-ey="0" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">Diagonal ↗</button>
            </div>
          </div>

          <div style="display:flex;gap:10px;">
            <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
              <div style="display:flex;justify-content:space-between;">
                <span style="font-size:10px;font-weight:700;color:#8c93a7;">POSISI X (START)</span>
                <span id="mc-cf-sx-val" style="font-size:11px;color:var(--mc-y1);font-family:monospace;">${Math.round(gradStart[0] * 100)}%</span>
              </div>
              <input type="range" id="mc-cf-sx" min="0" max="100" value="${Math.round(gradStart[0] * 100)}" class="mc-cf-range">
            </div>
            <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
              <div style="display:flex;justify-content:space-between;">
                <span style="font-size:10px;font-weight:700;color:#8c93a7;">POSISI X (END)</span>
                <span id="mc-cf-ex-val" style="font-size:11px;color:var(--mc-y1);font-family:monospace;">${Math.round(gradEnd[0] * 100)}%</span>
              </div>
              <input type="range" id="mc-cf-ex" min="0" max="100" value="${Math.round(gradEnd[0] * 100)}" class="mc-cf-range">
            </div>
          </div>

          <div style="font-size:11px;font-weight:700;color:var(--mc-p5);text-transform:uppercase;margin-top:4px;">
            Warna Titik ${activeGradStop}
          </div>
          <div class="mc-cf-top-bar">
            <div class="mc-cf-color-preview-wrap">
              <div class="mc-cf-color-preview" style="background:${colorToCss(col)};"></div>
            </div>
            <input type="text" id="mc-cf-hex-input" class="mc-cf-hex-input" value="${hexStr}">
            <button id="mc-cf-eyedropper-btn" class="mc-cf-icon-btn" title="Pipet Warna (EyeDropper)">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m14 7 3 3m-9.5 7.5L3 21l3.5-4.5M14 7l-9 9 2 2 9-9-2-2Zm0 0 2.5-2.5a2.121 2.121 0 0 1 3 3L17 10"/>
              </svg>
            </button>
          </div>

          <div class="mc-palette-grid" id="mc-cf-swatches">
            ${swatches.map(hex => `
              <div class="mc-palette-chip ${hex.toLowerCase() === hexStr.slice(0, 7).toLowerCase() ? 'active' : ''}" data-color="${hex}" style="background:${hex};"></div>
            `).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:2px;">
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Merah (R)</span>
                <span id="mc-cf-r-val" class="mc-cf-slider-val">${col.r}</span>
              </div>
              <input type="range" id="mc-cf-r" min="0" max="255" value="${col.r}" class="mc-cf-range mc-cf-range-r">
            </div>
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Hijau (G)</span>
                <span id="mc-cf-g-val" class="mc-cf-slider-val">${col.g}</span>
              </div>
              <input type="range" id="mc-cf-g" min="0" max="255" value="${col.g}" class="mc-cf-range mc-cf-range-g">
            </div>
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Biru (B)</span>
                <span id="mc-cf-b-val" class="mc-cf-slider-val">${col.b}</span>
              </div>
              <input type="range" id="mc-cf-b" min="0" max="255" value="${col.b}" class="mc-cf-range mc-cf-range-b">
            </div>
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Opasitas (Alpha)</span>
                <span id="mc-cf-a-val" class="mc-cf-slider-val">${Math.round(col.a * 100)}%</span>
              </div>
              <input type="range" id="mc-cf-a" min="0" max="100" value="${Math.round(col.a * 100)}" class="mc-cf-range mc-cf-range-a">
            </div>
          </div>
        </div>
      `;
    }

    function renderRadialSection(hexStr, col) {
      const gradCss = `radial-gradient(circle, ${colorToCss(gradColor1)} 0%, ${colorToCss(gradColor2)} 100%)`;
      const curRadius = Math.round(Math.hypot(gradEnd[0] - gradStart[0], gradEnd[1] - gradStart[1]) * 100) || 50;
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="mc-cf-stops-container">
            <div class="mc-cf-stop-card ${activeGradStop === 1 ? 'active' : ''}" id="mc-cf-stop-1">
              <div class="mc-cf-stop-chip" style="background:${colorToCss(gradColor1)};"></div>
              <div class="mc-cf-stop-info">
                <span class="mc-cf-stop-title">Pusat (Dalam)</span>
                <span class="mc-cf-stop-hex">${colorToHexStr(gradColor1)}</span>
              </div>
            </div>

            <button id="mc-cf-swap-btn" class="mc-cf-swap-btn" title="Tukar Warna">⇄</button>

            <div class="mc-cf-stop-card ${activeGradStop === 2 ? 'active' : ''}" id="mc-cf-stop-2">
              <div class="mc-cf-stop-chip" style="background:${colorToCss(gradColor2)};"></div>
              <div class="mc-cf-stop-info">
                <span class="mc-cf-stop-title">Tepi (Luar)</span>
                <span class="mc-cf-stop-hex">${colorToHexStr(gradColor2)}</span>
              </div>
            </div>
          </div>

          <div class="mc-cf-bar-preview" style="background:${gradCss};"></div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;gap:10px;">
              <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;justify-content:space-between;">
                  <span style="font-size:10px;font-weight:700;color:#8c93a7;">PUSAT X</span>
                  <span id="mc-cf-cx-val" style="font-size:11px;color:var(--mc-y1);font-family:monospace;">${Math.round(gradStart[0] * 100)}%</span>
                </div>
                <input type="range" id="mc-cf-cx" min="0" max="100" value="${Math.round(gradStart[0] * 100)}" class="mc-cf-range">
              </div>
              <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;justify-content:space-between;">
                  <span style="font-size:10px;font-weight:700;color:#8c93a7;">PUSAT Y</span>
                  <span id="mc-cf-cy-val" style="font-size:11px;color:var(--mc-y1);font-family:monospace;">${Math.round(gradStart[1] * 100)}%</span>
                </div>
                <input type="range" id="mc-cf-cy" min="0" max="100" value="${Math.round(gradStart[1] * 100)}" class="mc-cf-range">
              </div>
            </div>

            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Jari-jari (Radius)</span>
                <span id="mc-cf-rad-val" class="mc-cf-slider-val">${curRadius}%</span>
              </div>
              <input type="range" id="mc-cf-rad" min="10" max="150" value="${curRadius}" class="mc-cf-range">
            </div>
          </div>

          <div style="font-size:11px;font-weight:700;color:var(--mc-p5);text-transform:uppercase;margin-top:4px;">
            Warna Titik ${activeGradStop === 1 ? 'Pusat' : 'Tepi'}
          </div>
          <div class="mc-cf-top-bar">
            <div class="mc-cf-color-preview-wrap">
              <div class="mc-cf-color-preview" style="background:${colorToCss(col)};"></div>
            </div>
            <input type="text" id="mc-cf-hex-input" class="mc-cf-hex-input" value="${hexStr}">
            <button id="mc-cf-eyedropper-btn" class="mc-cf-icon-btn" title="Pipet Warna (EyeDropper)">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m14 7 3 3m-9.5 7.5L3 21l3.5-4.5M14 7l-9 9 2 2 9-9-2-2Zm0 0 2.5-2.5a2.121 2.121 0 0 1 3 3L17 10"/>
              </svg>
            </button>
          </div>

          <div class="mc-palette-grid" id="mc-cf-swatches">
            ${swatches.map(hex => `
              <div class="mc-palette-chip ${hex.toLowerCase() === hexStr.slice(0, 7).toLowerCase() ? 'active' : ''}" data-color="${hex}" style="background:${hex};"></div>
            `).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:2px;">
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Merah (R)</span>
                <span id="mc-cf-r-val" class="mc-cf-slider-val">${col.r}</span>
              </div>
              <input type="range" id="mc-cf-r" min="0" max="255" value="${col.r}" class="mc-cf-range mc-cf-range-r">
            </div>
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Hijau (G)</span>
                <span id="mc-cf-g-val" class="mc-cf-slider-val">${col.g}</span>
              </div>
              <input type="range" id="mc-cf-g" min="0" max="255" value="${col.g}" class="mc-cf-range mc-cf-range-g">
            </div>
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Biru (B)</span>
                <span id="mc-cf-b-val" class="mc-cf-slider-val">${col.b}</span>
              </div>
              <input type="range" id="mc-cf-b" min="0" max="255" value="${col.b}" class="mc-cf-range mc-cf-range-b">
            </div>
            <div class="mc-cf-slider-row">
              <div class="mc-cf-slider-header">
                <span>Opasitas (Alpha)</span>
                <span id="mc-cf-a-val" class="mc-cf-slider-val">${Math.round(col.a * 100)}%</span>
              </div>
              <input type="range" id="mc-cf-a" min="0" max="100" value="${Math.round(col.a * 100)}" class="mc-cf-range mc-cf-range-a">
            </div>
          </div>
        </div>
      `;
    }

    function renderMediaSection() {
      const mediaSrc = resolveMediaSrc(layer);
      const isVideo = (layer.fillVideo || (layer.mediaUrl && /\.(mp4|webm|mov)$/i.test(layer.mediaUrl)));
      const hasMedia = !!(mediaSrc || layer.fillImage || layer.fillVideo);
      const mediaTitle = layer.fillImage || layer.fillVideo || layer.label || "Media lokal";

      return `
        <div class="mc-cf-media-box">
          ${hasMedia ? `
            <div class="mc-cf-media-preview-card">
              ${isVideo ? `
                <video src="${mediaSrc}" autoplay muted loop style="max-height:100%;max-width:100%;object-fit:contain;"></video>
              ` : `
                <img src="${mediaSrc}" style="max-height:100%;max-width:100%;object-fit:contain;" onerror="this.style.display='none'">
              `}
              <div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent, rgba(0,0,0,0.85));padding:8px 10px;display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:11px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px;">${mediaTitle}</span>
                <span style="font-size:10px;padding:2px 6px;border-radius:4px;background:rgba(0,255,168,0.2);color:var(--mc-y1);font-weight:700;">${isVideo ? 'VIDEO' : 'GAMBAR'}</span>
              </div>
            </div>

            <div style="display:flex;gap:8px;">
              <button id="mc-cf-change-media-btn" class="mc-grid-btn" style="flex:1;flex-direction:row;justify-content:center;height:42px;">
                <img src="./icons/mc_tab_media.svg" style="width:18px;height:18px;">
                <span>Ganti Media</span>
              </button>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;">
              <span style="font-size:11px;font-weight:700;color:var(--mc-p5);text-transform:uppercase;">Skala Media</span>
              <div class="mc-cf-media-actions">
                <button class="mc-cf-crop-btn ${mediaFillMode === 'fill' ? 'active' : ''}" data-mode="fill">Fill (Isi)</button>
                <button class="mc-cf-crop-btn ${mediaFillMode === 'fit' ? 'active' : ''}" data-mode="fit">Fit (Pas)</button>
                <button class="mc-cf-crop-btn ${mediaFillMode === 'stretch' ? 'active' : ''}" data-mode="stretch">Stretch (Regang)</button>
              </div>
            </div>
          ` : `
            <div style="background:#181b2a;border:2px dashed rgba(255,255,255,0.1);border-radius:12px;padding:30px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
              <img src="./icons/mc_tab_media.svg" style="width:40px;height:40px;opacity:0.6;">
              <div style="font-size:13px;font-weight:600;color:#fff;">Belum Ada Media Dipilih</div>
              <div style="font-size:11px;color:#8c93a7;">Pilih gambar atau video dari perangkat Anda untuk mengisi layer ini.</div>
              <button id="mc-cf-change-media-btn" class="mc-grid-btn" style="flex-direction:row;justify-content:center;height:42px;width:100%;max-width:240px;margin-top:6px;">
                <img src="./icons/mc_tab_media.svg" style="width:18px;height:18px;">
                <span>Pilih Foto / Video</span>
              </button>
            </div>
          `}
        </div>
      `;
    }

    function bindViewEvents() {
      const btnBack = contentEl.querySelector("#mc-cf-btn-back");
      if (btnBack) {
        btnBack.onclick = () => {
          const subpanel = document.getElementById("mc-subpanel-container");
          if (subpanel) subpanel.classList.remove("open");
          const ep = document.getElementById("mc-element-edit-panel");
          if (ep) ep.style.display = "flex";
        };
      }

      const btnKf = contentEl.querySelector("#mc-cf-btn-kf");
      if (btnKf) {
        btnKf.onclick = () => {
          if (checkHasKeyframe()) {
            if (mcInternal.mcKfRemoveAt) mcInternal.mcKfRemoveAt("color", layer);
            else if (typeof window.mcKfRemoveAt === "function") window.mcKfRemoveAt("color", layer);
          } else {
            if (mcInternal.mcKfInsert) mcInternal.mcKfInsert("color", layer);
            else if (typeof window.mcKfInsert === "function") window.mcKfInsert("color", layer);
          }
          renderView();
        };
      }

      const btnCurve = contentEl.querySelector("#mc-cf-btn-curve");
      if (btnCurve) {
        btnCurve.onclick = () => {
          if (typeof window.mcOpenCurveEditor === "function") {
            window.mcOpenCurveEditor({
              prop: "color",
              layer,
              title: "WARNA & ISI",
              onBack: () => callUiAction('openSubpanel', "Warna & Isi", renderColorFill)
            });
          }
        };
      }

      contentEl.querySelectorAll(".mc-cf-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const t = btn.dataset.tab;
          if (t === "none") {
            layer.fillType = "none";
            commitChanges();
            renderView();
            return;
          }
          if (layer.fillType === "none") {
            layer.fillType = (t === "media") ? "media" : (t === "linear" || t === "radial") ? "gradient" : "color";
          }
          activeTab = t;
          if (activeTab === "solid") {
            applySolidColor();
          } else if (activeTab === "linear" || activeTab === "radial") {
            applyGradient();
          } else if (activeTab === "media") {
            layer.fillType = "media";
            commitChanges();
          } else if (activeTab === "intrinsic") {
            layer.fillType = "intrinsic";
            commitChanges();
          }
          renderView();
        });
      });

      const hexInput = contentEl.querySelector("#mc-cf-hex-input");
      if (hexInput) {
        hexInput.addEventListener("change", (e) => {
          const val = e.target.value.trim();
          const parsed = parseColor(val);
          if (activeTab === "solid") {
            currentColor = parsed;
            applySolidColor();
          } else {
            if (activeGradStop === 1) gradColor1 = parsed;
            else gradColor2 = parsed;
            applyGradient();
          }
          renderView();
        });
      }

      const eyedropperBtn = contentEl.querySelector("#mc-cf-eyedropper-btn");
      if (eyedropperBtn) {
        eyedropperBtn.addEventListener("click", () => {
          triggerEyeDropper((hex) => {
            const parsed = parseColor(hex);
            if (activeTab === "solid") {
              currentColor = parsed;
              applySolidColor();
            } else {
              if (activeGradStop === 1) gradColor1 = parsed;
              else gradColor2 = parsed;
              applyGradient();
            }
            renderView();
          });
        });
      }

      contentEl.querySelectorAll("#mc-cf-swatches .mc-palette-chip").forEach(chip => {
        chip.addEventListener("click", () => {
          const hex = chip.dataset.color;
          const parsed = parseColor(hex);
          if (activeTab === "solid") {
            currentColor.r = parsed.r;
            currentColor.g = parsed.g;
            currentColor.b = parsed.b;
            applySolidColor();
          } else {
            if (activeGradStop === 1) {
              gradColor1.r = parsed.r;
              gradColor1.g = parsed.g;
              gradColor1.b = parsed.b;
            } else {
              gradColor2.r = parsed.r;
              gradColor2.g = parsed.g;
              gradColor2.b = parsed.b;
            }
            applyGradient();
          }
          renderView();
        });
      });

      const rSlider = contentEl.querySelector("#mc-cf-r");
      const gSlider = contentEl.querySelector("#mc-cf-g");
      const bSlider = contentEl.querySelector("#mc-cf-b");
      const aSlider = contentEl.querySelector("#mc-cf-a");

      function updateActiveColorFromSliders() {
        const target = activeTab === "solid" ? currentColor : (activeGradStop === 1 ? gradColor1 : gradColor2);
        if (rSlider) target.r = parseInt(rSlider.value, 10);
        if (gSlider) target.g = parseInt(gSlider.value, 10);
        if (bSlider) target.b = parseInt(bSlider.value, 10);
        if (aSlider) target.a = parseInt(aSlider.value, 10) / 100;

        const rVal = contentEl.querySelector("#mc-cf-r-val");
        const gVal = contentEl.querySelector("#mc-cf-g-val");
        const bVal = contentEl.querySelector("#mc-cf-b-val");
        const aVal = contentEl.querySelector("#mc-cf-a-val");
        if (rVal) rVal.textContent = target.r;
        if (gVal) gVal.textContent = target.g;
        if (bVal) bVal.textContent = target.b;
        if (aVal) aVal.textContent = Math.round(target.a * 100) + "%";

        const previewEl = contentEl.querySelector(".mc-cf-color-preview");
        if (previewEl) previewEl.style.background = colorToCss(target);
        if (hexInput) hexInput.value = colorToHexStr(target);

        if (activeTab === "solid") {
          applySolidColor();
        } else {
          applyGradient();
          const barPreview = contentEl.querySelector(".mc-cf-bar-preview");
          if (barPreview) {
            barPreview.style.background = activeTab === "radial"
              ? `radial-gradient(circle, ${colorToCss(gradColor1)} 0%, ${colorToCss(gradColor2)} 100%)`
              : `linear-gradient(to right, ${colorToCss(gradColor1)}, ${colorToCss(gradColor2)})`;
          }
          const stop1Chip = contentEl.querySelector("#mc-cf-stop-1 .mc-cf-stop-chip");
          const stop2Chip = contentEl.querySelector("#mc-cf-stop-2 .mc-cf-stop-chip");
          if (stop1Chip) stop1Chip.style.background = colorToCss(gradColor1);
          if (stop2Chip) stop2Chip.style.background = colorToCss(gradColor2);
        }
      }

      if (rSlider) rSlider.addEventListener("input", updateActiveColorFromSliders);
      if (gSlider) gSlider.addEventListener("input", updateActiveColorFromSliders);
      if (bSlider) bSlider.addEventListener("input", updateActiveColorFromSliders);
      if (aSlider) aSlider.addEventListener("input", updateActiveColorFromSliders);

      const stop1Card = contentEl.querySelector("#mc-cf-stop-1");
      const stop2Card = contentEl.querySelector("#mc-cf-stop-2");
      if (stop1Card) {
        stop1Card.addEventListener("click", () => {
          activeGradStop = 1;
          renderView();
        });
      }
      if (stop2Card) {
        stop2Card.addEventListener("click", () => {
          activeGradStop = 2;
          renderView();
        });
      }

      const swapBtn = contentEl.querySelector("#mc-cf-swap-btn");
      if (swapBtn) {
        swapBtn.addEventListener("click", () => {
          const tmp = { ...gradColor1 };
          gradColor1 = { ...gradColor2 };
          gradColor2 = tmp;
          applyGradient();
          renderView();
        });
      }

      contentEl.querySelectorAll(".mc-cf-dir-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          gradStart = [parseFloat(btn.dataset.sx), parseFloat(btn.dataset.sy)];
          gradEnd = [parseFloat(btn.dataset.ex), parseFloat(btn.dataset.ey)];
          applyGradient();
          renderView();
        });
      });

      const sxSlider = contentEl.querySelector("#mc-cf-sx");
      const exSlider = contentEl.querySelector("#mc-cf-ex");
      if (sxSlider) {
        sxSlider.addEventListener("input", (e) => {
          gradStart[0] = parseInt(e.target.value, 10) / 100;
          const valEl = contentEl.querySelector("#mc-cf-sx-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }
      if (exSlider) {
        exSlider.addEventListener("input", (e) => {
          gradEnd[0] = parseInt(e.target.value, 10) / 100;
          const valEl = contentEl.querySelector("#mc-cf-ex-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }

      const cxSlider = contentEl.querySelector("#mc-cf-cx");
      const cySlider = contentEl.querySelector("#mc-cf-cy");
      const radSlider = contentEl.querySelector("#mc-cf-rad");
      if (cxSlider) {
        cxSlider.addEventListener("input", (e) => {
          gradStart[0] = parseInt(e.target.value, 10) / 100;
          const valEl = contentEl.querySelector("#mc-cf-cx-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }
      if (cySlider) {
        cySlider.addEventListener("input", (e) => {
          gradStart[1] = parseInt(e.target.value, 10) / 100;
          const valEl = contentEl.querySelector("#mc-cf-cy-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }
      if (radSlider) {
        radSlider.addEventListener("input", (e) => {
          const r = parseInt(e.target.value, 10) / 100;
          gradEnd = [gradStart[0] + r, gradStart[1]];
          const valEl = contentEl.querySelector("#mc-cf-rad-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }

      const changeMediaBtn = contentEl.querySelector("#mc-cf-change-media-btn");
      if (changeMediaBtn) {
        changeMediaBtn.addEventListener("click", () => {
          const fi = document.createElement("input");
          fi.type = "file";
          fi.accept = "image/*,video/*";
          fi.onchange = async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            if (mcInternal.replaceMediaForLayer) {
              await mcInternal.replaceMediaForLayer(layer, f);
            } else {
              layer.fillType = "media";
              layer.mediaUrl = URL.createObjectURL(f);
              layer.fillImage = f.name;
              mcInternal.isDirty = true;
            }
            activeTab = "media";
            commitChanges();
            renderView();
          };
          fi.click();
        });
      }

      contentEl.querySelectorAll(".mc-cf-crop-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          mediaFillMode = btn.dataset.mode;
          layer.mediaFillMode = mediaFillMode;
          commitChanges();
          renderView();
        });
      });
    }

    renderView();
  }

export { renderColorFill };
