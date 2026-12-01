import { I, uiState, registerUiAction, callUiAction, getUiAction, isDockMode, updateParentButtonState } from './ui-store.js';
import { escapeHtml } from '../utils/ui-helpers.js';
import { liveShapeState, closeLiveShape, createValueSpinner, createRotateView, closeEditPoints, removeEditPointsCanvasOverlay } from './live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from './text-editor.js';
import { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

  function renderBlendingOpacity(contentEl, layer) {
    const I = window.__AM_INTERNAL || {};
    let curOp = 100;
    const op = (layer.transform && layer.transform.opacity) || layer.opacity;
    if (op && Array.isArray(op.value)) {
      curOp = Math.round(op.value[0] * 100);
    } else if (typeof op === "number") {
      curOp = Math.round(op * 100);
    }
    const curBlend = (layer.blendMode || "normal").toLowerCase();

    const blendCategories = [
      {
        id: "normal",
        name: "Normal",
        items: [
          { id: "normal", name: "Normal", mode: "normal" }
        ]
      },
      {
        id: "darken",
        name: "Gelapkan",
        items: [
          { id: "darken", name: "Gelapkan", mode: "darken" },
          { id: "multiply", name: "Gandakan", mode: "multiply" },
          { id: "color-burn", name: "Terbakar Warna", mode: "color-burn" },
          { id: "linear-burn", name: "Linear Burn", mode: "multiply" },
          { id: "darker-color", name: "Warna Lebih Gelap", mode: "darken" }
        ]
      },
      {
        id: "lighten",
        name: "Cerahkan",
        items: [
          { id: "lighten", name: "Cerahkan", mode: "lighten" },
          { id: "screen", name: "Kasa", mode: "screen" },
          { id: "color-dodge", name: "Cerahkan Warna", mode: "color-dodge" },
          { id: "linear-dodge", name: "Linear Dodge", mode: "color-dodge" },
          { id: "lighter-color", name: "Warna Lebih Terang", mode: "lighten" }
        ]
      },
      {
        id: "contrast",
        name: "Kontras",
        items: [
          { id: "overlay", name: "Hamparan", mode: "overlay" },
          { id: "soft-light", name: "Cahaya Lembut", mode: "soft-light" },
          { id: "hard-light", name: "Cahaya Keras", mode: "hard-light" },
          { id: "soft-overlay", name: "Soft Overlay", mode: "overlay" },
          { id: "vivid-light", name: "Cahaya Terang", mode: "hard-light" },
          { id: "linear-light", name: "Cahaya Linear", mode: "hard-light" },
          { id: "pin-light", name: "Cahaya Pin", mode: "hard-light" }
        ]
      },
      {
        id: "difference",
        name: "Perbedaan",
        items: [
          { id: "difference", name: "Perbedaan", mode: "difference" },
          { id: "exclusion", name: "Pengecualian", mode: "exclusion" },
          { id: "subtract", name: "Kurangi", mode: "difference" },
          { id: "divide", name: "Bagi", mode: "color-dodge" }
        ]
      },
      {
        id: "color",
        name: "Warna",
        items: [
          { id: "hue", name: "Rona", mode: "hue" },
          { id: "saturation", name: "Kejenuhan", mode: "saturation" },
          { id: "color", name: "Warna", mode: "color" },
          { id: "luminance", name: "Pencahayaan", mode: "luminosity" }
        ]
      },
      {
        id: "mask",
        name: "Topeng",
        items: [
          { id: "mask", name: "Masker", mode: "mask" },
          { id: "exclude", name: "Kecualikan Masker", mode: "exclude" }
        ]
      }
    ];

    contentEl.innerHTML = `
      <div class="am-opacity-row">
        <img src="./icons/ac_ic_opacity.svg" class="am-opacity-icon" alt="Opacity">
        <button id="am-opacity-kf-btn" class="am-opacity-kf-btn" title="Toggle Keyframe Opasitas"></button>
        <button id="am-opacity-curve-btn" class="am-opacity-curve-btn" title="Kurva Easing Animasi Opasitas">
          <img src="./icons/ac_ic_anim_curve.svg" alt="Easing">
        </button>
        <input type="range" class="am-opacity-slider" id="am-opacity-slider" min="0" max="100" value="${curOp}">
        <div class="am-opacity-box" id="am-opacity-val">${curOp}%</div>
      </div>
      <div class="am-blend-categories" id="am-blend-categories"></div>
    `;

    const slider = contentEl.querySelector("#am-opacity-slider");
    const valBox = contentEl.querySelector("#am-opacity-val");
    const kfBtn = contentEl.querySelector("#am-opacity-kf-btn");
    const curveBtn = contentEl.querySelector("#am-opacity-curve-btn");

    if (curveBtn) {
      curveBtn.addEventListener("click", () => {
        if (typeof window.omOpenCurveEditor === "function") {
          window.omOpenCurveEditor({
            prop: "op",
            layer,
            title: "Opasitas",
            onBack: () => callUiAction('openSubpanel', "Blending & Opasitas", renderBlendingOpacity)
          });
        }
      });
    }

    function updateKfButton() {
      const opProp = layer.transform && layer.transform.opacity;
      const tSec = ((I.H || 0) / 1000);
      const hasKf = !!(opProp && opProp.kfs && opProp.kfs.some(k => Math.abs(Number(k.t) - tSec) < 0.002));
      if (hasKf) {
        kfBtn.classList.add("active");
        kfBtn.title = "Hapus Keyframe Opasitas";
        kfBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="#00ffa8"><path d="M12 2L4 12l8 10 8-10L12 2z"/></svg>`;
      } else {
        kfBtn.classList.remove("active");
        kfBtn.title = "Tambah Keyframe Opasitas";
        kfBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2"><path d="M12 2L4 12l8 10 8-10L12 2z"/></svg>`;
      }
    }
    updateKfButton();

    kfBtn.addEventListener("click", () => {
      const opProp = layer.transform && layer.transform.opacity;
      const tSec = ((I.H || 0) / 1000);
      const hasKf = !!(opProp && opProp.kfs && opProp.kfs.some(k => Math.abs(Number(k.t) - tSec) < 0.002));
      if (hasKf) {
        if (I.omKfRemoveAt) I.omKfRemoveAt("op");
        else if (opProp && opProp.kfs) {
          const idx = opProp.kfs.findIndex(k => Math.abs(Number(k.t) - tSec) < 0.002);
          if (idx >= 0) opProp.kfs.splice(idx, 1);
        }
      } else {
        if (I.omKfInsert) I.omKfInsert("op");
        else {
          if (!layer.transform) layer.transform = {};
          if (!layer.transform.opacity) layer.transform.opacity = { value: [Number(slider.value) / 100], kfs: [] };
          const norm = Number(slider.value) / 100;
          layer.transform.opacity.value = [norm];
          layer.transform.opacity.kfs = layer.transform.opacity.kfs || [];
          const idx = layer.transform.opacity.kfs.findIndex(k => Math.abs(Number(k.t) - tSec) < 0.002);
          if (idx >= 0) layer.transform.opacity.kfs[idx].v = [norm];
          else layer.transform.opacity.kfs.push({ t: tSec, v: [norm], e: null, easing: null });
          layer.transform.opacity.kfs.sort((a, b) => a.t - b.t);
        }
      }
      layer.opacity = layer.transform.opacity;
      layer.userTouched = true;
      I.V = true;
      if (I.val2) I.val2.renderAt(I.H);
      updateKfButton();
    });

    slider.addEventListener("input", () => {
      const v = Number(slider.value);
      valBox.textContent = v + "%";
      const norm = v / 100;
      if (!layer.transform) layer.transform = {};
      if (layer.transform.opacity && typeof layer.transform.opacity === "object") {
        if (I.omSetKeyable) {
          I.omSetKeyable(layer.transform.opacity, norm);
        } else {
          layer.transform.opacity.value = [norm];
          if (layer.transform.opacity.kfs && layer.transform.opacity.kfs.length) {
            const tSec = ((I.H || 0) / 1000);
            const idx = layer.transform.opacity.kfs.findIndex(k => Math.abs(Number(k.t) - tSec) < 0.002);
            if (idx >= 0) layer.transform.opacity.kfs[idx].v = [norm];
            else layer.transform.opacity.kfs.push({ t: tSec, v: [norm], e: null, easing: null });
            layer.transform.opacity.kfs.sort((a, b) => a.t - b.t);
          }
        }
      } else {
        layer.transform.opacity = { value: [norm], kfs: [] };
      }
      layer.opacity = layer.transform.opacity;
      layer.userTouched = true;
      I.V = true;
      if (I.val2) I.val2.renderAt(I.H);
      updateKfButton();
    });

    const catContainer = contentEl.querySelector("#am-blend-categories");

    let activeBlendId = curBlend;
    if (activeBlendId === "diff") activeBlendId = "difference";

    blendCategories.forEach(cat => {
      const card = document.createElement("div");
      card.className = "am-blend-cat-card";

      const matchedItem = cat.items.find(it => it.id === activeBlendId);
      const isCatActive = !!matchedItem;
      if (isCatActive) card.classList.add("open", "active-cat");

      const header = document.createElement("div");
      header.className = "am-blend-cat-header";
      header.innerHTML = `
        <span class="am-blend-expand-icon">
          <svg viewBox="0 0 80 80" width="12" height="12" fill="#fff"><path d="M56.63 42.79L26.71 64.45C25.31 65.46 23.42 65.04 22.5 63.49C22.17 62.95 22 62.31 22 61.66L22 18.34C22 16.5 23.36 15 25.04 15C25.63 15 26.21 15.19 26.71 15.55L56.63 37.21C58.03 38.22 58.42 40.29 57.5 41.84C57.27 42.22 56.98 42.54 56.63 42.79Z"/></svg>
        </span>
        <span class="am-blend-cat-title">${cat.name}</span>
        <span class="am-blend-cat-selected">${isCatActive ? matchedItem.name : ""}</span>
        <span class="am-blend-cat-check" style="${isCatActive ? "" : "display:none;"}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="#00ffa8"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
        </span>
      `;

      header.addEventListener("click", () => {
        card.classList.toggle("open");
      });

      const modeList = document.createElement("div");
      modeList.className = "am-blend-mode-list";

      cat.items.forEach(it => {
        const itemEl = document.createElement("div");
        itemEl.className = "am-blend-mode-item" + (activeBlendId === it.id ? " active" : "");
        itemEl.dataset.blendId = it.id;

        let previewHtml = "";
        if (it.id === "mask") {
          previewHtml = `
            <div style="width:20px;height:20px;border-radius:50%;background:#00b4d8;position:absolute;left:7px;top:11px;opacity:0.4;"></div>
            <div style="width:20px;height:20px;border-radius:50%;background:#00ffa8;position:absolute;left:14px;top:11px;"></div>
          `;
        } else if (it.id === "exclude") {
          previewHtml = `
            <div style="width:20px;height:20px;border-radius:50%;background:#00b4d8;position:absolute;left:7px;top:11px;"></div>
            <div style="width:16px;height:16px;border-radius:50%;background:#181b28;position:absolute;left:17px;top:13px;"></div>
          `;
        } else {
          previewHtml = `
            <div class="am-blend-prev-c1"></div>
            <div class="am-blend-prev-c2" style="mix-blend-mode:${it.mode};"></div>
          `;
        }

        itemEl.innerHTML = `
          <div class="am-blend-mode-thumb">${previewHtml}</div>
          <div class="am-blend-mode-label">${it.name}</div>
        `;

        itemEl.addEventListener("click", (e) => {
          e.stopPropagation();
          activeBlendId = it.id;
          layer.blendMode = it.id;
          layer.userTouched = true;

          contentEl.querySelectorAll(".am-blend-mode-item").forEach(x => x.classList.remove("active"));
          itemEl.classList.add("active");

          catContainer.querySelectorAll(".am-blend-cat-card").forEach(c => {
            const selEl = c.querySelector(".am-blend-cat-selected");
            const chkEl = c.querySelector(".am-blend-cat-check");
            if (c === card) {
              c.classList.add("active-cat");
              if (selEl) selEl.textContent = it.name;
              if (chkEl) chkEl.style.display = "";
            } else {
              c.classList.remove("active-cat");
              if (selEl) selEl.textContent = "";
              if (chkEl) chkEl.style.display = "none";
            }
          });

          I.V = true;
          if (I.val2) I.val2.renderAt(I.H);
          if (I.bind4) I.bind4();
          if (I.omScheduleSave) I.omScheduleSave();
        });

        modeList.appendChild(itemEl);
      });

      card.appendChild(header);
      card.appendChild(modeList);
      catContainer.appendChild(card);
    });
  }

  function renderColorFill(contentEl, layer) {
    const I = window.__AM_INTERNAL || {};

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
      if (I.val2 && I.val2.images && key) {
        const el = I.val2.images.get(key);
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
      I.V = true;
      if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
      if (I.omScheduleSave) I.omScheduleSave();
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
      const tSec = ((I.H || 0) / 1000);
      return !!(keyable && keyable.kfs && keyable.kfs.some(k => Math.abs(Number(k.t) - tSec) < 0.002));
    }

    function renderView() {
      const activeColorObj = activeTab === "solid" ? currentColor : (activeGradStop === 1 ? gradColor1 : gradColor2);
      const activeHexStr = colorToHexStr(activeColorObj);
      const hasKf = checkHasKeyframe();

      contentEl.innerHTML = `
        <div class="am-cf-root">
          <!-- Left Rail (fragment_settings_base.xml) -->
          <div class="am-cf-sidebar-left">
            <button type="button" id="am-cf-btn-back" class="am-vol-side-btn" title="Kembali">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <button type="button" id="am-cf-btn-kf" class="am-vol-side-btn ${hasKf ? 'active' : ''}" title="${hasKf ? 'Hapus Keyframe' : 'Tambah Keyframe'}">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="${hasKf ? '#00ffa8' : 'none'}" stroke="${hasKf ? '#00ffa8' : '#fff'}" stroke-width="2">
                <path d="M12 2L4 12l8 10 8-10L12 2z"/>
              </svg>
            </button>
            <button type="button" id="am-cf-btn-curve" class="am-vol-side-btn" title="Kurva Easing">
              <img src="./icons/ac_ic_anim_curve.svg" alt="Curve">
            </button>
            <div style="flex:1;"></div>
          </div>

          <!-- Center Content (fragment_color_and_fill.xml) -->
          <div class="am-cf-center">
            <!-- tab_holder (CardView with 4 icon buttons) -->
            <div class="am-cf-tab-holder" id="tab_holder">
              <button type="button" class="am-cf-tab-btn ${layer.fillType === 'none' ? 'active' : ''}" id="btn_none" data-tab="none" title="Tanpa Isi">
                <img src="./icons/ic_none.svg" alt="None">
              </button>
              <button type="button" class="am-cf-tab-btn ${activeTab === 'solid' && layer.fillType !== 'none' ? 'active' : ''}" id="btn_fill" data-tab="solid" title="Warna Solid">
                <img src="./icons/ic_tab_fill.svg" alt="Solid">
              </button>
              <button type="button" class="am-cf-tab-btn ${(activeTab === 'linear' || activeTab === 'radial') && layer.fillType !== 'none' ? 'active' : ''}" id="btn_gradation" data-tab="linear" title="Gradien">
                <img src="./icons/ic_tab_gradation.svg" alt="Gradien">
              </button>
              <button type="button" class="am-cf-tab-btn ${activeTab === 'media' && layer.fillType !== 'none' ? 'active' : ''}" id="btn_media" data-tab="media" title="Media / Gambar / Video">
                <img src="./icons/ic_tab_media.svg" alt="Media">
              </button>
              <button type="button" class="am-cf-tab-btn ${activeTab === 'intrinsic' && layer.fillType !== 'none' ? 'active' : ''}" id="btn_intrinsic" data-tab="intrinsic" title="Warna Asli">
                <img src="./icons/ac_ic_groupelements.svg" alt="Intrinsic">
              </button>
            </div>

            ${layer.fillType === 'none' ? `
              <!-- None View: none_view in fragment_color_and_fill.xml -->
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:36px 16px;color:#8c93a7;">
                <img src="./icons/ic_none.svg" style="width:48px;height:48px;opacity:0.35;">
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
          <img src="./icons/ac_ic_groupelements.svg" style="width:48px;height:48px;opacity:0.4;">
          <span style="font-size:13px;font-weight:600;">Warna Asli Elemen</span>
        </div>
      `;
    }

    function renderSolidSection(hexStr, col) {
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="am-cf-top-bar">
            <div class="am-cf-color-preview-wrap">
              <div class="am-cf-color-preview" style="background:${colorToCss(col)};"></div>
            </div>
            <input type="text" id="am-cf-hex-input" class="am-cf-hex-input" value="${hexStr}">
            <button id="am-cf-spoid-btn" class="am-cf-icon-btn" title="Pipet Warna (EyeDropper)">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m14 7 3 3m-9.5 7.5L3 21l3.5-4.5M14 7l-9 9 2 2 9-9-2-2Zm0 0 2.5-2.5a2.121 2.121 0 0 1 3 3L17 10"/>
              </svg>
            </button>
          </div>

          <div style="font-size:11px;font-weight:700;color:var(--am-p5);text-transform:uppercase;">Palet Warna</div>
          <div class="am-palette-grid" id="am-cf-swatches">
            ${swatches.map(hex => `
              <div class="am-palette-chip ${hex.toLowerCase() === hexStr.slice(0, 7).toLowerCase() ? 'active' : ''}" data-color="${hex}" style="background:${hex};"></div>
            `).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px;">
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Merah (R)</span>
                <span id="am-cf-r-val" class="am-cf-slider-val">${col.r}</span>
              </div>
              <input type="range" id="am-cf-r" min="0" max="255" value="${col.r}" class="am-cf-range am-cf-range-r">
            </div>

            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Hijau (G)</span>
                <span id="am-cf-g-val" class="am-cf-slider-val">${col.g}</span>
              </div>
              <input type="range" id="am-cf-g" min="0" max="255" value="${col.g}" class="am-cf-range am-cf-range-g">
            </div>

            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Biru (B)</span>
                <span id="am-cf-b-val" class="am-cf-slider-val">${col.b}</span>
              </div>
              <input type="range" id="am-cf-b" min="0" max="255" value="${col.b}" class="am-cf-range am-cf-range-b">
            </div>

            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Opasitas (Alpha)</span>
                <span id="am-cf-a-val" class="am-cf-slider-val">${Math.round(col.a * 100)}%</span>
              </div>
              <input type="range" id="am-cf-a" min="0" max="100" value="${Math.round(col.a * 100)}" class="am-cf-range am-cf-range-a">
            </div>
          </div>
        </div>
      `;
    }

    function renderLinearSection(hexStr, col) {
      const gradCss = `linear-gradient(to right, ${colorToCss(gradColor1)}, ${colorToCss(gradColor2)})`;
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="am-cf-stops-container">
            <div class="am-cf-stop-card ${activeGradStop === 1 ? 'active' : ''}" id="am-cf-stop-1">
              <div class="am-cf-stop-chip" style="background:${colorToCss(gradColor1)};"></div>
              <div class="am-cf-stop-info">
                <span class="am-cf-stop-title">Titik 1 (Mulai)</span>
                <span class="am-cf-stop-hex">${colorToHexStr(gradColor1)}</span>
              </div>
            </div>

            <button id="am-cf-swap-btn" class="am-cf-swap-btn" title="Tukar Warna">⇄</button>

            <div class="am-cf-stop-card ${activeGradStop === 2 ? 'active' : ''}" id="am-cf-stop-2">
              <div class="am-cf-stop-chip" style="background:${colorToCss(gradColor2)};"></div>
              <div class="am-cf-stop-info">
                <span class="am-cf-stop-title">Titik 2 (Akhir)</span>
                <span class="am-cf-stop-hex">${colorToHexStr(gradColor2)}</span>
              </div>
            </div>
          </div>

          <div class="am-cf-bar-preview" style="background:${gradCss};"></div>

          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:11px;font-weight:700;color:var(--am-p5);text-transform:uppercase;">Arah Gradien</span>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="am-crop-btn am-cf-dir-btn" data-sx="0" data-sy="0.5" data-ex="1" data-ey="0.5" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">Horizontal →</button>
              <button class="am-crop-btn am-cf-dir-btn" data-sx="0.5" data-sy="0" data-ex="0.5" data-ey="1" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">Vertikal ↓</button>
              <button class="am-crop-btn am-cf-dir-btn" data-sx="0" data-sy="0" data-ex="1" data-ey="1" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">Diagonal ↘</button>
              <button class="am-crop-btn am-cf-dir-btn" data-sx="0" data-sy="1" data-ex="1" data-ey="0" style="flex:1;padding:6px;font-size:11px;background:#181b2a;color:#fff;border:1px solid rgba(255,255,255,0.08);border-radius:6px;cursor:pointer;">Diagonal ↗</button>
            </div>
          </div>

          <div style="display:flex;gap:10px;">
            <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
              <div style="display:flex;justify-content:space-between;">
                <span style="font-size:10px;font-weight:700;color:#8c93a7;">POSISI X (START)</span>
                <span id="am-cf-sx-val" style="font-size:11px;color:var(--am-y1);font-family:monospace;">${Math.round(gradStart[0] * 100)}%</span>
              </div>
              <input type="range" id="am-cf-sx" min="0" max="100" value="${Math.round(gradStart[0] * 100)}" class="am-cf-range">
            </div>
            <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
              <div style="display:flex;justify-content:space-between;">
                <span style="font-size:10px;font-weight:700;color:#8c93a7;">POSISI X (END)</span>
                <span id="am-cf-ex-val" style="font-size:11px;color:var(--am-y1);font-family:monospace;">${Math.round(gradEnd[0] * 100)}%</span>
              </div>
              <input type="range" id="am-cf-ex" min="0" max="100" value="${Math.round(gradEnd[0] * 100)}" class="am-cf-range">
            </div>
          </div>

          <div style="font-size:11px;font-weight:700;color:var(--am-p5);text-transform:uppercase;margin-top:4px;">
            Warna Titik ${activeGradStop}
          </div>
          <div class="am-cf-top-bar">
            <div class="am-cf-color-preview-wrap">
              <div class="am-cf-color-preview" style="background:${colorToCss(col)};"></div>
            </div>
            <input type="text" id="am-cf-hex-input" class="am-cf-hex-input" value="${hexStr}">
            <button id="am-cf-spoid-btn" class="am-cf-icon-btn" title="Pipet Warna (EyeDropper)">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m14 7 3 3m-9.5 7.5L3 21l3.5-4.5M14 7l-9 9 2 2 9-9-2-2Zm0 0 2.5-2.5a2.121 2.121 0 0 1 3 3L17 10"/>
              </svg>
            </button>
          </div>

          <div class="am-palette-grid" id="am-cf-swatches">
            ${swatches.map(hex => `
              <div class="am-palette-chip ${hex.toLowerCase() === hexStr.slice(0, 7).toLowerCase() ? 'active' : ''}" data-color="${hex}" style="background:${hex};"></div>
            `).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:2px;">
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Merah (R)</span>
                <span id="am-cf-r-val" class="am-cf-slider-val">${col.r}</span>
              </div>
              <input type="range" id="am-cf-r" min="0" max="255" value="${col.r}" class="am-cf-range am-cf-range-r">
            </div>
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Hijau (G)</span>
                <span id="am-cf-g-val" class="am-cf-slider-val">${col.g}</span>
              </div>
              <input type="range" id="am-cf-g" min="0" max="255" value="${col.g}" class="am-cf-range am-cf-range-g">
            </div>
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Biru (B)</span>
                <span id="am-cf-b-val" class="am-cf-slider-val">${col.b}</span>
              </div>
              <input type="range" id="am-cf-b" min="0" max="255" value="${col.b}" class="am-cf-range am-cf-range-b">
            </div>
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Opasitas (Alpha)</span>
                <span id="am-cf-a-val" class="am-cf-slider-val">${Math.round(col.a * 100)}%</span>
              </div>
              <input type="range" id="am-cf-a" min="0" max="100" value="${Math.round(col.a * 100)}" class="am-cf-range am-cf-range-a">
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
          <div class="am-cf-stops-container">
            <div class="am-cf-stop-card ${activeGradStop === 1 ? 'active' : ''}" id="am-cf-stop-1">
              <div class="am-cf-stop-chip" style="background:${colorToCss(gradColor1)};"></div>
              <div class="am-cf-stop-info">
                <span class="am-cf-stop-title">Pusat (Dalam)</span>
                <span class="am-cf-stop-hex">${colorToHexStr(gradColor1)}</span>
              </div>
            </div>

            <button id="am-cf-swap-btn" class="am-cf-swap-btn" title="Tukar Warna">⇄</button>

            <div class="am-cf-stop-card ${activeGradStop === 2 ? 'active' : ''}" id="am-cf-stop-2">
              <div class="am-cf-stop-chip" style="background:${colorToCss(gradColor2)};"></div>
              <div class="am-cf-stop-info">
                <span class="am-cf-stop-title">Tepi (Luar)</span>
                <span class="am-cf-stop-hex">${colorToHexStr(gradColor2)}</span>
              </div>
            </div>
          </div>

          <div class="am-cf-bar-preview" style="background:${gradCss};"></div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;gap:10px;">
              <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;justify-content:space-between;">
                  <span style="font-size:10px;font-weight:700;color:#8c93a7;">PUSAT X</span>
                  <span id="am-cf-cx-val" style="font-size:11px;color:var(--am-y1);font-family:monospace;">${Math.round(gradStart[0] * 100)}%</span>
                </div>
                <input type="range" id="am-cf-cx" min="0" max="100" value="${Math.round(gradStart[0] * 100)}" class="am-cf-range">
              </div>
              <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;justify-content:space-between;">
                  <span style="font-size:10px;font-weight:700;color:#8c93a7;">PUSAT Y</span>
                  <span id="am-cf-cy-val" style="font-size:11px;color:var(--am-y1);font-family:monospace;">${Math.round(gradStart[1] * 100)}%</span>
                </div>
                <input type="range" id="am-cf-cy" min="0" max="100" value="${Math.round(gradStart[1] * 100)}" class="am-cf-range">
              </div>
            </div>

            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Jari-jari (Radius)</span>
                <span id="am-cf-rad-val" class="am-cf-slider-val">${curRadius}%</span>
              </div>
              <input type="range" id="am-cf-rad" min="10" max="150" value="${curRadius}" class="am-cf-range">
            </div>
          </div>

          <div style="font-size:11px;font-weight:700;color:var(--am-p5);text-transform:uppercase;margin-top:4px;">
            Warna Titik ${activeGradStop === 1 ? 'Pusat' : 'Tepi'}
          </div>
          <div class="am-cf-top-bar">
            <div class="am-cf-color-preview-wrap">
              <div class="am-cf-color-preview" style="background:${colorToCss(col)};"></div>
            </div>
            <input type="text" id="am-cf-hex-input" class="am-cf-hex-input" value="${hexStr}">
            <button id="am-cf-spoid-btn" class="am-cf-icon-btn" title="Pipet Warna (EyeDropper)">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m14 7 3 3m-9.5 7.5L3 21l3.5-4.5M14 7l-9 9 2 2 9-9-2-2Zm0 0 2.5-2.5a2.121 2.121 0 0 1 3 3L17 10"/>
              </svg>
            </button>
          </div>

          <div class="am-palette-grid" id="am-cf-swatches">
            ${swatches.map(hex => `
              <div class="am-palette-chip ${hex.toLowerCase() === hexStr.slice(0, 7).toLowerCase() ? 'active' : ''}" data-color="${hex}" style="background:${hex};"></div>
            `).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:2px;">
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Merah (R)</span>
                <span id="am-cf-r-val" class="am-cf-slider-val">${col.r}</span>
              </div>
              <input type="range" id="am-cf-r" min="0" max="255" value="${col.r}" class="am-cf-range am-cf-range-r">
            </div>
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Hijau (G)</span>
                <span id="am-cf-g-val" class="am-cf-slider-val">${col.g}</span>
              </div>
              <input type="range" id="am-cf-g" min="0" max="255" value="${col.g}" class="am-cf-range am-cf-range-g">
            </div>
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Biru (B)</span>
                <span id="am-cf-b-val" class="am-cf-slider-val">${col.b}</span>
              </div>
              <input type="range" id="am-cf-b" min="0" max="255" value="${col.b}" class="am-cf-range am-cf-range-b">
            </div>
            <div class="am-cf-slider-row">
              <div class="am-cf-slider-header">
                <span>Opasitas (Alpha)</span>
                <span id="am-cf-a-val" class="am-cf-slider-val">${Math.round(col.a * 100)}%</span>
              </div>
              <input type="range" id="am-cf-a" min="0" max="100" value="${Math.round(col.a * 100)}" class="am-cf-range am-cf-range-a">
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
        <div class="am-cf-media-box">
          ${hasMedia ? `
            <div class="am-cf-media-preview-card">
              ${isVideo ? `
                <video src="${mediaSrc}" autoplay muted loop style="max-height:100%;max-width:100%;object-fit:contain;"></video>
              ` : `
                <img src="${mediaSrc}" style="max-height:100%;max-width:100%;object-fit:contain;" onerror="this.style.display='none'">
              `}
              <div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent, rgba(0,0,0,0.85));padding:8px 10px;display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:11px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px;">${mediaTitle}</span>
                <span style="font-size:10px;padding:2px 6px;border-radius:4px;background:rgba(0,255,168,0.2);color:var(--am-y1);font-weight:700;">${isVideo ? 'VIDEO' : 'GAMBAR'}</span>
              </div>
            </div>

            <div style="display:flex;gap:8px;">
              <button id="am-cf-change-media-btn" class="am-grid-btn" style="flex:1;flex-direction:row;justify-content:center;height:42px;">
                <img src="./icons/ic_tab_media.svg" style="width:18px;height:18px;">
                <span>Ganti Media</span>
              </button>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;">
              <span style="font-size:11px;font-weight:700;color:var(--am-p5);text-transform:uppercase;">Skala Media</span>
              <div class="am-cf-media-actions">
                <button class="am-cf-crop-btn ${mediaFillMode === 'fill' ? 'active' : ''}" data-mode="fill">Fill (Isi)</button>
                <button class="am-cf-crop-btn ${mediaFillMode === 'fit' ? 'active' : ''}" data-mode="fit">Fit (Pas)</button>
                <button class="am-cf-crop-btn ${mediaFillMode === 'stretch' ? 'active' : ''}" data-mode="stretch">Stretch (Regang)</button>
              </div>
            </div>
          ` : `
            <div style="background:#181b2a;border:2px dashed rgba(255,255,255,0.1);border-radius:12px;padding:30px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
              <img src="./icons/ic_tab_media.svg" style="width:40px;height:40px;opacity:0.6;">
              <div style="font-size:13px;font-weight:600;color:#fff;">Belum Ada Media Dipilih</div>
              <div style="font-size:11px;color:#8c93a7;">Pilih gambar atau video dari perangkat Anda untuk mengisi layer ini.</div>
              <button id="am-cf-change-media-btn" class="am-grid-btn" style="flex-direction:row;justify-content:center;height:42px;width:100%;max-width:240px;margin-top:6px;">
                <img src="./icons/ic_tab_media.svg" style="width:18px;height:18px;">
                <span>Pilih Foto / Video</span>
              </button>
            </div>
          `}
        </div>
      `;
    }

    function bindViewEvents() {
      const btnBack = contentEl.querySelector("#am-cf-btn-back");
      if (btnBack) {
        btnBack.onclick = () => {
          const subpanel = document.getElementById("am-subpanel-container");
          if (subpanel) subpanel.classList.remove("open");
          const ep = document.getElementById("am-element-edit-panel");
          if (ep) ep.style.display = "flex";
        };
      }

      const btnKf = contentEl.querySelector("#am-cf-btn-kf");
      if (btnKf) {
        btnKf.onclick = () => {
          if (checkHasKeyframe()) {
            if (I.omKfRemoveAt) I.omKfRemoveAt("color", layer);
            else if (typeof window.omKfRemoveAt === "function") window.omKfRemoveAt("color", layer);
          } else {
            if (I.omKfInsert) I.omKfInsert("color", layer);
            else if (typeof window.omKfInsert === "function") window.omKfInsert("color", layer);
          }
          renderView();
        };
      }

      const btnCurve = contentEl.querySelector("#am-cf-btn-curve");
      if (btnCurve) {
        btnCurve.onclick = () => {
          if (typeof window.omOpenCurveEditor === "function") {
            window.omOpenCurveEditor({
              prop: "color",
              layer,
              title: "WARNA & ISI",
              onBack: () => callUiAction('openSubpanel', "Warna & Isi", renderColorFill)
            });
          }
        };
      }

      contentEl.querySelectorAll(".am-cf-tab-btn").forEach(btn => {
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


      const hexInput = contentEl.querySelector("#am-cf-hex-input");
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

      const spoidBtn = contentEl.querySelector("#am-cf-spoid-btn");
      if (spoidBtn) {
        spoidBtn.addEventListener("click", () => {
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

      contentEl.querySelectorAll("#am-cf-swatches .am-palette-chip").forEach(chip => {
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

      const rSlider = contentEl.querySelector("#am-cf-r");
      const gSlider = contentEl.querySelector("#am-cf-g");
      const bSlider = contentEl.querySelector("#am-cf-b");
      const aSlider = contentEl.querySelector("#am-cf-a");

      function updateActiveColorFromSliders() {
        const target = activeTab === "solid" ? currentColor : (activeGradStop === 1 ? gradColor1 : gradColor2);
        if (rSlider) target.r = parseInt(rSlider.value, 10);
        if (gSlider) target.g = parseInt(gSlider.value, 10);
        if (bSlider) target.b = parseInt(bSlider.value, 10);
        if (aSlider) target.a = parseInt(aSlider.value, 10) / 100;

        const rVal = contentEl.querySelector("#am-cf-r-val");
        const gVal = contentEl.querySelector("#am-cf-g-val");
        const bVal = contentEl.querySelector("#am-cf-b-val");
        const aVal = contentEl.querySelector("#am-cf-a-val");
        if (rVal) rVal.textContent = target.r;
        if (gVal) gVal.textContent = target.g;
        if (bVal) bVal.textContent = target.b;
        if (aVal) aVal.textContent = Math.round(target.a * 100) + "%";

        const previewEl = contentEl.querySelector(".am-cf-color-preview");
        if (previewEl) previewEl.style.background = colorToCss(target);
        if (hexInput) hexInput.value = colorToHexStr(target);

        if (activeTab === "solid") {
          applySolidColor();
        } else {
          applyGradient();
          const barPreview = contentEl.querySelector(".am-cf-bar-preview");
          if (barPreview) {
            barPreview.style.background = activeTab === "radial"
              ? `radial-gradient(circle, ${colorToCss(gradColor1)} 0%, ${colorToCss(gradColor2)} 100%)`
              : `linear-gradient(to right, ${colorToCss(gradColor1)}, ${colorToCss(gradColor2)})`;
          }
          const stop1Chip = contentEl.querySelector("#am-cf-stop-1 .am-cf-stop-chip");
          const stop2Chip = contentEl.querySelector("#am-cf-stop-2 .am-cf-stop-chip");
          if (stop1Chip) stop1Chip.style.background = colorToCss(gradColor1);
          if (stop2Chip) stop2Chip.style.background = colorToCss(gradColor2);
        }
      }

      if (rSlider) rSlider.addEventListener("input", updateActiveColorFromSliders);
      if (gSlider) gSlider.addEventListener("input", updateActiveColorFromSliders);
      if (bSlider) bSlider.addEventListener("input", updateActiveColorFromSliders);
      if (aSlider) aSlider.addEventListener("input", updateActiveColorFromSliders);

      const stop1Card = contentEl.querySelector("#am-cf-stop-1");
      const stop2Card = contentEl.querySelector("#am-cf-stop-2");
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

      const swapBtn = contentEl.querySelector("#am-cf-swap-btn");
      if (swapBtn) {
        swapBtn.addEventListener("click", () => {
          const tmp = { ...gradColor1 };
          gradColor1 = { ...gradColor2 };
          gradColor2 = tmp;
          applyGradient();
          renderView();
        });
      }

      contentEl.querySelectorAll(".am-cf-dir-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          gradStart = [parseFloat(btn.dataset.sx), parseFloat(btn.dataset.sy)];
          gradEnd = [parseFloat(btn.dataset.ex), parseFloat(btn.dataset.ey)];
          applyGradient();
          renderView();
        });
      });

      const sxSlider = contentEl.querySelector("#am-cf-sx");
      const exSlider = contentEl.querySelector("#am-cf-ex");
      if (sxSlider) {
        sxSlider.addEventListener("input", (e) => {
          gradStart[0] = parseInt(e.target.value, 10) / 100;
          const valEl = contentEl.querySelector("#am-cf-sx-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }
      if (exSlider) {
        exSlider.addEventListener("input", (e) => {
          gradEnd[0] = parseInt(e.target.value, 10) / 100;
          const valEl = contentEl.querySelector("#am-cf-ex-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }

      const cxSlider = contentEl.querySelector("#am-cf-cx");
      const cySlider = contentEl.querySelector("#am-cf-cy");
      const radSlider = contentEl.querySelector("#am-cf-rad");
      if (cxSlider) {
        cxSlider.addEventListener("input", (e) => {
          gradStart[0] = parseInt(e.target.value, 10) / 100;
          const valEl = contentEl.querySelector("#am-cf-cx-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }
      if (cySlider) {
        cySlider.addEventListener("input", (e) => {
          gradStart[1] = parseInt(e.target.value, 10) / 100;
          const valEl = contentEl.querySelector("#am-cf-cy-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }
      if (radSlider) {
        radSlider.addEventListener("input", (e) => {
          const r = parseInt(e.target.value, 10) / 100;
          gradEnd = [gradStart[0] + r, gradStart[1]];
          const valEl = contentEl.querySelector("#am-cf-rad-val");
          if (valEl) valEl.textContent = e.target.value + "%";
          applyGradient();
        });
      }

      const changeMediaBtn = contentEl.querySelector("#am-cf-change-media-btn");
      if (changeMediaBtn) {
        changeMediaBtn.addEventListener("click", () => {
          const fi = document.createElement("input");
          fi.type = "file";
          fi.accept = "image/*,video/*";
          fi.onchange = async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            if (I.replaceMediaForLayer) {
              await I.replaceMediaForLayer(layer, f);
            } else {
              layer.fillType = "media";
              layer.mediaUrl = URL.createObjectURL(f);
              layer.fillImage = f.name;
              I.V = true;
            }
            activeTab = "media";
            commitChanges();
            renderView();
          };
          fi.click();
        });
      }

      contentEl.querySelectorAll(".am-cf-crop-btn").forEach(btn => {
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
    const I = window.__AM_INTERNAL || {};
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
      I.V = true;
      if (I.val2 && typeof I.val2.renderAt === "function") {
        I.val2.renderAt(I.H || 0);
      }
      if (typeof I.omScheduleSave === "function") I.omScheduleSave();
    }

    function render() {
      const isPersp = layer.cameraType !== "orthographic";
      const curFov = Math.round(layer.fov || 60);
      const curZoom = Math.round(layer.cameraZoom || 500);

      const fb = layer.focusBlur;
      const fg = layer.fog;
      const fgColorHex = rgbaToHex(fg.color);

      contentEl.innerHTML = `
        <div class="am-camera-options-container">
          <div class="am-camera-tabs">
            <button type="button" class="am-camera-tab-btn ${activeTab === 'view' ? 'active' : ''}" data-tab="view" title="Tampilan Kamera">
              <img src="./icons/ic_camera.svg" alt="View">
              <span>Tampilan</span>
            </button>
            <button type="button" class="am-camera-tab-btn ${activeTab === 'focus_blur' ? 'active' : ''}" data-tab="focus_blur" title="Fokus Buram">
              <img src="./icons/ic_cameraoption_focusblur.svg" alt="Focus Blur">
              <span>Fokus Buram</span>
            </button>
            <button type="button" class="am-camera-tab-btn ${activeTab === 'fog' ? 'active' : ''}" data-tab="fog" title="Kabut">
              <img src="./icons/ic_cameraoption_fog.svg" alt="Fog">
              <span>Kabut</span>
            </button>
          </div>

          <div id="am-camera-tab-content">
            ${activeTab === "view" ? `
              <div class="am-camera-mode-card">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                  <button type="button" id="perspectiveButton" class="am-perspective-btn" title="Ganti Tipe Kamera (Perspektif / Paralel)">
                    <img src="./icons/${isPersp ? 'ic_camera_perspective.svg' : 'ic_camera_parallel.svg'}" alt="Perspective">
                  </button>
                  <span class="am-badge-mode" style="${isPersp ? '' : 'background:rgba(140,147,167,0.2);color:#8c93a7;'}">
                    ${isPersp ? 'PERSPEKTIF' : 'PARALEL'}
                  </span>
                </div>

                <div class="am-frustum-preview-box">
                  <canvas id="cameraLineView" class="am-frustum-canvas"></canvas>
                </div>

                ${isPersp ? `
                  <div class="am-camera-param-block" style="margin-top:12px;">
                    <div class="am-param-header">
                      <span class="am-param-label">Sudut Pandang (FOV)</span>
                      <span class="am-val-readout" id="am-cam-fov-text">${curFov}°</span>
                    </div>
                    <div class="am-val-stepper">
                      <button type="button" class="am-cam-step-btn" id="am-cam-fov-dec">-</button>
                      <input type="range" id="cameraAngleSpinner" class="am-vol-slider" min="10" max="120" step="1" value="${curFov}">
                      <button type="button" class="am-cam-step-btn" id="am-cam-fov-inc">+</button>
                    </div>
                  </div>
                ` : ''}

                <div class="am-camera-param-block" style="margin-top:12px;">
                  <div class="am-param-header">
                    <span class="am-param-label">Zoom</span>
                    <span class="am-val-readout" id="am-cam-zoom-text">${curZoom} px</span>
                  </div>
                  <div class="am-val-stepper">
                    <button type="button" class="am-cam-step-btn" id="am-cam-zoom-dec">-</button>
                    <input type="range" id="cameraZoomSpinner" class="am-vol-slider" min="100" max="3000" step="10" value="${curZoom}">
                    <button type="button" class="am-cam-step-btn" id="am-cam-zoom-inc">+</button>
                  </div>
                </div>
              </div>
            ` : ''}

            ${activeTab === "focus_blur" ? `
              <div class="am-camera-section-card">
                <div class="am-switch-header">
                  <div>
                    <div style="font-size:13px;font-weight:700;color:#fff;">Fokus Buram (Depth of Field)</div>
                    <div style="font-size:10px;color:#8c93a7;margin-top:2px;">Mengaburkan objek di luar bidang fokus</div>
                  </div>
                  <input type="checkbox" id="focusBlurSwitch" class="am-cam-switch" ${fb.enabled ? 'checked' : ''}>
                </div>

                ${fb.enabled ? `
                  <div class="am-cam-controls-group">
                    <div class="am-camera-param-block">
                      <div class="am-param-header">
                        <span class="am-param-label">Jarak Fokus</span>
                        <span class="am-val-readout" id="am-fb-dist-text">${Math.round(fb.distance != null ? fb.distance : 500)} px</span>
                      </div>
                      <div class="am-val-stepper">
                        <button type="button" class="am-cam-step-btn" id="am-fb-dist-dec">-</button>
                        <input type="range" id="am-fb-dist-slider" class="am-vol-slider" min="50" max="3000" step="10" value="${Math.round(fb.distance != null ? fb.distance : 500)}">
                        <button type="button" class="am-cam-step-btn" id="am-fb-dist-inc">+</button>
                      </div>
                    </div>

                    <div class="am-camera-param-block">
                      <div class="am-param-header">
                        <span class="am-param-label">Kedalaman Bidang (DoF)</span>
                        <span class="am-val-readout" id="am-fb-dof-text">${Math.round(fb.depthOfField != null ? fb.depthOfField : 100)} px</span>
                      </div>
                      <div class="am-val-stepper">
                        <button type="button" class="am-cam-step-btn" id="am-fb-dof-dec">-</button>
                        <input type="range" id="am-fb-dof-slider" class="am-vol-slider" min="10" max="1000" step="10" value="${Math.round(fb.depthOfField != null ? fb.depthOfField : 100)}">
                        <button type="button" class="am-cam-step-btn" id="am-fb-dof-inc">+</button>
                      </div>
                    </div>

                    <div class="am-camera-param-block">
                      <div class="am-param-header">
                        <span class="am-param-label">Kekuatan Buram</span>
                        <span class="am-val-readout" id="am-fb-str-text">${Number(fb.strength != null ? fb.strength : 0.5).toFixed(2)}x</span>
                      </div>
                      <div class="am-val-stepper">
                        <button type="button" class="am-cam-step-btn" id="am-fb-str-dec">-</button>
                        <input type="range" id="am-fb-str-slider" class="am-vol-slider" min="0" max="2" step="0.05" value="${Number(fb.strength != null ? fb.strength : 0.5)}">
                        <button type="button" class="am-cam-step-btn" id="am-fb-str-inc">+</button>
                      </div>
                    </div>
                  </div>
                ` : ''}
              </div>
            ` : ''}

            ${activeTab === "fog" ? `
              <div class="am-camera-section-card">
                <div class="am-switch-header">
                  <div>
                    <div style="font-size:13px;font-weight:700;color:#fff;">Kabut Atmosferik (Atmospheric Fog)</div>
                    <div style="font-size:10px;color:#8c93a7;margin-top:2px;">Menambahkan kabut kedalaman berdasarkan jarak Z</div>
                  </div>
                  <input type="checkbox" id="fogSwitch" class="am-cam-switch" ${fg.enabled ? 'checked' : ''}>
                </div>

                ${fg.enabled ? `
                  <div class="am-cam-controls-group">
                    <div class="am-camera-param-block">
                      <div class="am-param-header">
                        <span class="am-param-label">Warna Kabut</span>
                        <div style="display:flex;align-items:center;gap:8px;">
                          <input type="color" id="am-fog-color-native" value="${fgColorHex}" style="width:28px;height:24px;border:0;background:transparent;cursor:pointer;padding:0;">
                          <span class="am-val-readout" id="am-fog-color-text">${fgColorHex.toUpperCase()}</span>
                        </div>
                      </div>
                      <div class="am-palette-grid" style="grid-template-columns:repeat(8, 1fr);gap:6px;margin-top:6px;">
                        ${['#ffffff', '#000000', '#888888', '#64b5f6', '#ffb74d', '#ba68c8', '#81c784', '#e57373'].map(c => `
                          <div class="am-palette-chip ${fgColorHex.toLowerCase() === c.toLowerCase() ? 'active' : ''}" data-color="${c}" style="background-color:${c};"></div>
                        `).join('')}
                      </div>
                    </div>

                    <div class="am-camera-param-block">
                      <div class="am-param-header">
                        <span class="am-param-label">Jarak Awal Z (Near Z)</span>
                        <span class="am-val-readout" id="am-fog-near-text">${Math.round(fg.nearZ != null ? fg.nearZ : 0)} px</span>
                      </div>
                      <div class="am-val-stepper">
                        <button type="button" class="am-cam-step-btn" id="am-fog-near-dec">-</button>
                        <input type="range" id="am-fog-near-slider" class="am-vol-slider" min="0" max="2000" step="25" value="${Math.round(fg.nearZ != null ? fg.nearZ : 0)}">
                        <button type="button" class="am-cam-step-btn" id="am-fog-near-inc">+</button>
                      </div>
                    </div>

                    <div class="am-camera-param-block">
                      <div class="am-param-header">
                        <span class="am-param-label">Jarak Akhir Z (Far Z)</span>
                        <span class="am-val-readout" id="am-fog-far-text">${Math.round(fg.farZ != null ? fg.farZ : 1500)} px</span>
                      </div>
                      <div class="am-val-stepper">
                        <button type="button" class="am-cam-step-btn" id="am-fog-far-dec">-</button>
                        <input type="range" id="am-fog-far-slider" class="am-vol-slider" min="100" max="5000" step="50" value="${Math.round(fg.farZ != null ? fg.farZ : 1500)}">
                        <button type="button" class="am-cam-step-btn" id="am-fog-far-inc">+</button>
                      </div>
                    </div>
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
        </div>
      `;

      contentEl.querySelectorAll(".am-camera-tab-btn").forEach(btn => {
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

        const btnPersp = contentEl.querySelector("#perspectiveButton");
        if (btnPersp) {
          btnPersp.addEventListener("click", () => {
            layer.cameraType = layer.cameraType === "orthographic" ? "perspective" : "orthographic";
            commitCamera(false);
            render();
          });
        }

        const fovSlider = contentEl.querySelector("#cameraAngleSpinner");
        const fovText = contentEl.querySelector("#am-cam-fov-text");
        const fovDec = contentEl.querySelector("#am-cam-fov-dec");
        const fovInc = contentEl.querySelector("#am-cam-fov-inc");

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
        const zoomText = contentEl.querySelector("#am-cam-zoom-text");
        const zoomDec = contentEl.querySelector("#am-cam-zoom-dec");
        const zoomInc = contentEl.querySelector("#am-cam-zoom-inc");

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

        const distSlider = contentEl.querySelector("#am-fb-dist-slider");
        const distText = contentEl.querySelector("#am-fb-dist-text");
        const distDec = contentEl.querySelector("#am-fb-dist-dec");
        const distInc = contentEl.querySelector("#am-fb-dist-inc");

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

        const dofSlider = contentEl.querySelector("#am-fb-dof-slider");
        const dofText = contentEl.querySelector("#am-fb-dof-text");
        const dofDec = contentEl.querySelector("#am-fb-dof-dec");
        const dofInc = contentEl.querySelector("#am-fb-dof-inc");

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

        const strSlider = contentEl.querySelector("#am-fb-str-slider");
        const strText = contentEl.querySelector("#am-fb-str-text");
        const strDec = contentEl.querySelector("#am-fb-str-dec");
        const strInc = contentEl.querySelector("#am-fb-str-inc");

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

        const colorInput = contentEl.querySelector("#am-fog-color-native");
        const colorText = contentEl.querySelector("#am-fog-color-text");
        const applyFogColor = (hex) => {
          fg.color = hexToRgba(hex);
          if (colorInput) colorInput.value = hex;
          if (colorText) colorText.textContent = hex.toUpperCase();
          contentEl.querySelectorAll(".am-palette-chip").forEach(chip => {
            chip.classList.toggle("active", chip.dataset.color.toLowerCase() === hex.toLowerCase());
          });
          commitCamera(false);
        };

        if (colorInput) {
          colorInput.addEventListener("input", () => applyFogColor(colorInput.value));
        }

        contentEl.querySelectorAll(".am-palette-chip").forEach(chip => {
          chip.addEventListener("click", () => applyFogColor(chip.dataset.color));
        });

        const nearSlider = contentEl.querySelector("#am-fog-near-slider");
        const nearText = contentEl.querySelector("#am-fog-near-text");
        const nearDec = contentEl.querySelector("#am-fog-near-dec");
        const nearInc = contentEl.querySelector("#am-fog-near-inc");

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

        const farSlider = contentEl.querySelector("#am-fog-far-slider");
        const farText = contentEl.querySelector("#am-fog-far-text");
        const farDec = contentEl.querySelector("#am-fog-far-dec");
        const farInc = contentEl.querySelector("#am-fog-far-inc");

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
    const I = window.__AM_INTERNAL || {};
    if (!layer) return;

    let curSpeed = (typeof layer.speed === "number" && layer.speed > 0) ? layer.speed : ((typeof layer.timeScale === "number" && layer.timeScale > 0) ? layer.timeScale : 1);
    let stretchMode = layer.timeStretchMode || "stretch";
    let isReversed = !!layer.reversed;
    let isFrozen = layer.freezeTime != null || !!layer.freezeFrame;
    let curCurve = (layer.speedCurve && layer.speedCurve.type) || "linear";
    let isCurveOpen = false;

    function getLayerDuration() {
      const s = layer.startTime || 0;
      const e = layer.endTime != null ? layer.endTime : (I.val ? I.val.totalTime : 0);
      return Math.max(0, e - s);
    }

    function render() {
      const durMs = getLayerDuration();
      const durSec = (durMs / 1000).toFixed(2);
      const origDurSec = layer._origDuration ? (layer._origDuration / 1000).toFixed(2) : durSec;

      contentEl.innerHTML = `
        <div class="am-speed-container">
          <div class="am-retime-section">
            <div class="am-retime-label-row">
              <span class="am-speed-sec-label">Retime ke Playhead</span>
              <span class="am-retime-ph-val">${(Math.round(I.H || 0) / 1000).toFixed(2)}s</span>
            </div>
            <div class="am-retime-button-group">
              <button type="button" id="am-retime-ext-start" class="am-retime-btn left" title="Perpanjang Mulai ke Playhead">
                <img src="./icons/ac_ic_retime_extend_start.svg" alt="Extend Start">
                <span>Perpanjang Mulai</span>
              </button>
              <button type="button" id="am-retime-red-start" class="am-retime-btn center" title="Perpendek Mulai ke Playhead">
                <img src="./icons/ac_ic_retime_reduce_start.svg" alt="Reduce Start">
                <span>Perpendek Mulai</span>
              </button>
              <button type="button" id="am-retime-red-end" class="am-retime-btn center" title="Perpendek Akhir ke Playhead">
                <img src="./icons/ic_ac_ic_retime_reduce_end.svg" alt="Reduce End">
                <span>Perpendek Akhir</span>
              </button>
              <button type="button" id="am-retime-ext-end" class="am-retime-btn right" title="Perpanjang Akhir ke Playhead">
                <img src="./icons/ic_ac_ic_retime_extend_end.svg" alt="Extend End">
                <span>Perpanjang Akhir</span>
              </button>
            </div>
          </div>

          <div class="am-speed-badge-card">
            <div class="am-speed-badge-main">
              <span class="am-speed-sec-label">Kecepatan Pemutaran</span>
              <div class="am-speed-badge-val-row">
                <span id="am-speed-num" class="am-speed-number">${curSpeed.toFixed(2)}x</span>
                <button type="button" id="am-speed-reset-btn" class="am-speed-reset" title="Kembalikan ke 1.00x">Reset</button>
              </div>
            </div>
            <div class="am-speed-duration-info">
              <span>Durasi: <strong>${durSec}s</strong></span>
              ${layer._origDuration && Math.abs(curSpeed - 1) > 0.01 ? `<span class="am-speed-orig-dur">Asli: ${origDurSec}s</span>` : ''}
            </div>
          </div>

          <div class="am-speed-slider-card">
            <div class="am-speed-slider-row">
              <div class="am-speed-slider-icon" title="Lambat">
                <img src="./icons/ac_ic_speed_slow.svg" alt="Slow">
              </div>
              <div class="am-speed-slider-wrap">
                <input type="range" id="am-speed-slider" min="10" max="1600" value="${Math.round(curSpeed * 100)}" class="am-speed-range-input">
                <div class="am-speed-ticks">
                  <span>0.25x</span>
                  <span>0.5x</span>
                  <span>1x</span>
                  <span>2x</span>
                  <span>4x</span>
                  <span>8x</span>
                  <span>16x</span>
                </div>
              </div>
              <div class="am-speed-slider-icon" title="Cepat">
                <img src="./icons/ac_ic_speed_fast.svg" alt="Fast">
              </div>
            </div>
          </div>

          <div class="am-speed-presets-section">
            <div class="am-speed-sec-label">Preset Kecepatan Cepat</div>
            <div class="am-speed-presets-grid">
              ${[
                { label: "1/4x", val: 0.25 },
                { label: "1/2x", val: 0.5 },
                { label: "1x", val: 1.0 },
                { label: "1.5x", val: 1.5 },
                { label: "2x", val: 2.0 },
                { label: "4x", val: 4.0 },
                { label: "8x", val: 8.0 }
              ].map(p => `
                <button type="button" class="am-speed-pbtn ${Math.abs(curSpeed - p.val) < 0.02 ? 'active' : ''}" data-speed="${p.val}">${p.label}</button>
              `).join('')}
            </div>
          </div>

          <div class="am-speed-mode-section">
            <div class="am-speed-sec-label">Mode Time-Stretch</div>
            <div class="am-speed-mode-tabs">
              <button type="button" class="am-speed-mode-btn ${stretchMode === 'stretch' ? 'active' : ''}" data-mode="stretch">
                <span>Ubah Durasi Layer</span>
                <small>Layer memendek/memanjang di timeline</small>
              </button>
              <button type="button" class="am-speed-mode-btn ${stretchMode === 'keep' ? 'active' : ''}" data-mode="keep">
                <span>Pertahankan Durasi</span>
                <small>Panjang layer tetap di timeline</small>
              </button>
            </div>
          </div>

          <div class="am-speed-actions-section">
            <div class="am-speed-sec-label">Kontrol Retiming Khusus</div>
            <div class="am-speed-actions-grid">
              <button type="button" id="am-speed-freeze-btn" class="am-speed-act-btn ${isFrozen ? 'active' : ''}">
                <div class="am-speed-act-icon">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M12 2L15 8L21 9L17 14L18 20L12 17L6 20L7 14L3 9L9 8L12 2Z"/>
                  </svg>
                </div>
                <div class="am-speed-act-text">
                  <span class="am-speed-act-title">Bekukan Frame (Freeze)</span>
                  <span class="am-speed-act-status">${isFrozen ? `Beku di ${(layer.freezeTime * 100).toFixed(0)}%` : 'Nonaktif'}</span>
                </div>
              </button>
              <button type="button" id="am-speed-reverse-btn" class="am-speed-act-btn ${isReversed ? 'active' : ''}">
                <div class="am-speed-act-icon">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M11 5V1L4 8L11 15V11C16.5 11 20 12.5 22 17C21 12 18 7 11 5Z"/>
                  </svg>
                </div>
                <div class="am-speed-act-text">
                  <span class="am-speed-act-title">Putar Balik (Reverse)</span>
                  <span class="am-speed-act-status">${isReversed ? 'Putar Balik Aktif' : 'Normal'}</span>
                </div>
              </button>
            </div>
          </div>

          <div class="am-speed-curve-section">
            <div class="am-speed-curve-header" id="am-speed-curve-toggle">
              <div class="am-speed-curve-header-left">
                <img src="./icons/ac_ic_anim_curve.svg" class="am-speed-curve-ic" alt="Curve">
                <span class="am-speed-sec-label" style="margin:0;">Kurva Kecepatan (Speed Curve)</span>
              </div>
              <div class="am-speed-curve-current-badge">${curCurve.replace('_', ' ').toUpperCase()}</div>
            </div>
            <div id="am-speed-curve-panel" class="am-speed-curve-panel ${isCurveOpen ? 'open' : ''}">
              <div class="am-speed-curves-grid">
                ${[
                  { id: "linear", label: "Linier", d: "M 4 28 L 36 4" },
                  { id: "ease_in", label: "Ease In", d: "M 4 28 Q 28 28 36 4" },
                  { id: "ease_out", label: "Ease Out", d: "M 4 28 Q 12 4 36 4" },
                  { id: "ease_in_out", label: "Ease In Out", d: "M 4 28 C 20 28 20 4 36 4" },
                  { id: "fast_start", label: "Fast Start", d: "M 4 28 C 4 8 20 4 36 4" },
                  { id: "slow_motion", label: "Slow Motion", d: "M 4 28 C 16 16 24 16 36 4" },
                  { id: "dramatic", label: "Dramatic", d: "M 4 28 C 28 28 32 16 36 4" }
                ].map(c => `
                  <button type="button" class="am-speed-curve-item ${curCurve === c.id ? 'active' : ''}" data-curve="${c.id}">
                    <svg viewBox="0 0 40 32" class="am-speed-curve-thumb">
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
      const btnExtStart = contentEl.querySelector("#am-retime-ext-start");
      const btnRedStart = contentEl.querySelector("#am-retime-red-start");
      const btnRedEnd = contentEl.querySelector("#am-retime-red-end");
      const btnExtEnd = contentEl.querySelector("#am-retime-ext-end");

      if (btnExtStart) {
        btnExtStart.onclick = () => {
          if (I.omRetime) I.omRetime("extend_start", layer);
          curSpeed = layer.speed || 1;
          render();
        };
      }
      if (btnRedStart) {
        btnRedStart.onclick = () => {
          if (I.omRetime) I.omRetime("reduce_start", layer);
          curSpeed = layer.speed || 1;
          render();
        };
      }
      if (btnRedEnd) {
        btnRedEnd.onclick = () => {
          if (I.omRetime) I.omRetime("reduce_end", layer);
          curSpeed = layer.speed || 1;
          render();
        };
      }
      if (btnExtEnd) {
        btnExtEnd.onclick = () => {
          if (I.omRetime) I.omRetime("extend_end", layer);
          curSpeed = layer.speed || 1;
          render();
        };
      }

      const slider = contentEl.querySelector("#am-speed-slider");
      const numDisplay = contentEl.querySelector("#am-speed-num");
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
          if (I.omSetLayerSpeed) {
            I.omSetLayerSpeed(layer, curSpeed, stretchMode === "stretch");
          }
        };
        slider.onchange = () => {
          render();
        };
      }

      const resetBtn = contentEl.querySelector("#am-speed-reset-btn");
      if (resetBtn) {
        resetBtn.onclick = () => {
          curSpeed = 1.0;
          if (I.omSetLayerSpeed) I.omSetLayerSpeed(layer, 1.0, stretchMode === "stretch");
          render();
        };
      }

      contentEl.querySelectorAll(".am-speed-pbtn").forEach(btn => {
        btn.onclick = () => {
          curSpeed = Number(btn.dataset.speed) || 1;
          if (I.omSetLayerSpeed) {
            I.omSetLayerSpeed(layer, curSpeed, stretchMode === "stretch");
          }
          render();
        };
      });

      contentEl.querySelectorAll(".am-speed-mode-btn").forEach(btn => {
        btn.onclick = () => {
          stretchMode = btn.dataset.mode;
          layer.timeStretchMode = stretchMode;
          if (I.omSetLayerSpeed) {
            I.omSetLayerSpeed(layer, curSpeed, stretchMode === "stretch");
          }
          render();
        };
      });

      const freezeBtn = contentEl.querySelector("#am-speed-freeze-btn");
      if (freezeBtn) {
        freezeBtn.onclick = () => {
          if (I.omToggleFreezeFrame) I.omToggleFreezeFrame(layer);
          isFrozen = layer.freezeTime != null || !!layer.freezeFrame;
          render();
        };
      }
      const revBtn = contentEl.querySelector("#am-speed-reverse-btn");
      if (revBtn) {
        revBtn.onclick = () => {
          if (I.omToggleReverse) I.omToggleReverse(layer);
          isReversed = !!layer.reversed;
          render();
        };
      }

      const curveToggle = contentEl.querySelector("#am-speed-curve-toggle");
      if (curveToggle) {
        curveToggle.onclick = () => {
          isCurveOpen = !isCurveOpen;
          const p = contentEl.querySelector("#am-speed-curve-panel");
          if (p) p.classList.toggle("open", isCurveOpen);
        };
      }
      contentEl.querySelectorAll(".am-speed-curve-item").forEach(item => {
        item.onclick = () => {
          curCurve = item.dataset.curve;
          if (I.omSetSpeedCurve) I.omSetSpeedCurve(layer, curCurve);
          render();
        };
      });
    }

    render();
  }



  async function openMobileEffectPicker(layer, onAdded) {
    const I = window.__AM_INTERNAL || {};
    const catalog = await loadEffectCatalog();
    let currentCat = "all";
    let searchQuery = "";

    const modal = document.createElement("div");
    modal.id = "am-effect-picker-sheet";
    modal.innerHTML = `
      <div class="am-fx-picker-box">
        <div class="am-fx-picker-header">
          <span style="font-size:15px;font-weight:700;color:#fff;">Tambah Efek</span>
          <button id="am-fx-picker-close" style="background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer;padding:4px 8px;">✕</button>
        </div>
        <div class="am-fx-search-bar" style="display:flex;align-items:center;gap:8px;">
          <input type="text" id="am-fx-picker-search" placeholder="Cari efek..." class="am-import-input" style="flex:1;background:#090a0e;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:8px 12px;color:#fff;font-size:13px;box-sizing:border-box;">
          <button id="am-fx-search-clear" style="background:transparent;border:0;color:#8c93a7;cursor:pointer;font-size:14px;display:none;padding:4px;">✕</button>
        </div>
        <div class="am-fx-cats-bar">
          ${EFFECT_CATEGORIES.map(c => `
            <button class="am-fx-cat-chip ${c.id === 'all' ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>
          `).join('')}
        </div>
        <div id="am-fx-grid" class="am-fx-picker-grid"></div>
      </div>
    `;

    document.body.appendChild(modal);

    const closeBtn = modal.querySelector("#am-fx-picker-close");
    closeBtn.onclick = () => modal.remove();
    modal.onclick = (e) => {
      if (e.target === modal) modal.remove();
    };

    const searchInput = modal.querySelector("#am-fx-picker-search");
    const searchClear = modal.querySelector("#am-fx-search-clear");

    searchInput.oninput = () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      searchClear.style.display = searchQuery ? "block" : "none";
      renderGrid();
    };

    searchClear.onclick = () => {
      searchInput.value = "";
      searchQuery = "";
      searchClear.style.display = "none";
      searchInput.focus();
      renderGrid();
    };

    const catChips = modal.querySelectorAll(".am-fx-cat-chip");
    catChips.forEach(chip => {
      chip.onclick = () => {
        catChips.forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        currentCat = chip.dataset.cat;
        renderGrid();
      };
    });

    const gridEl = modal.querySelector("#am-fx-grid");

    function renderGrid() {
      let filtered = catalog;
      if (currentCat !== "all") {
        filtered = filtered.filter(fx => fx.category === currentCat);
      }
      if (searchQuery) {
        filtered = filtered.filter(fx =>
          (fx.name && fx.name.toLowerCase().includes(searchQuery)) ||
          (fx.id && fx.id.toLowerCase().includes(searchQuery)) ||
          (fx.desc && fx.desc.toLowerCase().includes(searchQuery)) ||
          (fx.tags && fx.tags.some(t => t.toLowerCase().includes(searchQuery)))
        );
      }

      if (!filtered.length) {
        gridEl.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:#8c93a7;padding:30px;font-size:12px;">Tidak ada efek yang cocok</div>`;
        return;
      }

      gridEl.innerHTML = filtered.slice(0, 100).map(fx => {
        const thumbUrl = fx.thumb || "./icons/ac_ic_effects.svg";
        const tagsHtml = (fx.tags || []).slice(0, 2).map(t => `<span class="am-fx-tag-badge">${escapeHtml(t)}</span>`).join('');
        const catBadge = `<span class="am-fx-tag-badge cat">${escapeHtml(fx.categoryLabel || fx.category || "Efek")}</span>`;
        return `
          <div class="am-fx-card" data-id="${escapeHtml(fx.id)}">
            <div class="am-fx-card-thumb">
              <img src="${thumbUrl}" onerror="this.src='./icons/ac_ic_effects.svg';this.style.width='36px';this.style.height='36px';" alt="${escapeHtml(fx.name)}">
            </div>
            <div class="am-fx-card-title">${escapeHtml(fx.name)}</div>
            <div class="am-fx-card-tags">${catBadge}${tagsHtml}</div>
            ${fx.desc ? `<div class="am-fx-card-desc">${escapeHtml(fx.desc)}</div>` : ''}
          </div>
        `;
      }).join('');

      gridEl.querySelectorAll(".am-fx-card").forEach(card => {
        card.onclick = async () => {
          const fxId = card.dataset.id;
          const fxDef = catalog.find(x => x.id === fxId);
          modal.remove();

          layer.effects = layer.effects || [];

          const initialParams = (fxDef && fxDef.params ? fxDef.params : [])
            .filter(p => p.tag !== "tip")
            .map(p => {
              let val = p.default;
              if (p.dataType === "color") {
                val = typeof val === "string" ? hexToRgba(val) : (Array.isArray(val) ? val : [1, 1, 1, 1]);
              } else if (!Array.isArray(val)) {
                val = [Number(val) || 0];
              }
              return {
                id: p.id,
                dataType: p.dataType,
                channel: {
                  value: val,
                  kfs: []
                }
              };
            });

          const newFx = {
            id: fxId,
            name: fxDef ? fxDef.name : fxId.split('.').pop(),
            shortId: fxId.split('.').pop(),
            enabled: true,
            hidden: false,
            locallyApplied: true,
            params: initialParams,
            _meta: fxDef
          };
          layer.effects.push(newFx);

          if (I.loadEffect) {
            try { await I.loadEffect(fxId); } catch (e) {}
          } else if (I.val2 && typeof I.val2.loadEffect === "function") {
            try { await I.val2.loadEffect(fxId); } catch (e) {}
          }

          if (I.pushUndo && I.sceneSnapshot) I.pushUndo(I.sceneSnapshot());
          I.V = true;
          if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H || 0);

          if (onAdded) onAdded(newFx);
        };
      });
    }

    renderGrid();
  }

  function renderEffects(contentEl, layer, selectedEffect = null) {
    const I = window.__AM_INTERNAL || {};
    layer.effects = layer.effects || [];

    if (selectedEffect) {
      renderEffectInspector(contentEl, layer, selectedEffect);
      return;
    }

    contentEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <button id="am-btn-add-fx" class="am-btn-add-fx">
          <img src="./icons/ic_ac_add_mini.svg" style="width:18px;height:18px;filter:brightness(0) invert(1);" alt="+">
          <span>TAMBAH EFEK</span>
        </button>
        <div id="am-fx-list-container" class="am-fx-list"></div>
      </div>
    `;

    const listEl = contentEl.querySelector("#am-fx-list-container");
    if (!layer.effects.length) {
      listEl.innerHTML = `<div style="text-align:center;color:#8c93a7;padding:24px 16px;font-size:12px;">Belum ada efek ditambahkan ke layer ini</div>`;
    } else {
      layer.effects.forEach((fx, idx) => {
        const item = document.createElement("div");
        item.className = "am-fx-item";
        item.style.cursor = "pointer";
        const isHidden = fx.disabled || fx.hidden === true || fx.hidden === "true";
        item.innerHTML = `
          <div style="display:flex;align-items:center;gap:10px;flex:1;overflow:hidden;">
            <button class="am-fx-toggle" style="background:transparent;border:0;cursor:pointer;padding:4px;display:flex;align-items:center;">
              <img src="./icons/ic_visibility.svg" style="width:18px;height:18px;filter:brightness(0) invert(${isHidden ? '0.4' : '1'});">
            </button>
            <div style="display:flex;flex-direction:column;gap:2px;overflow:hidden;">
              <span class="am-fx-name" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(fx.name || fx.id || "Efek " + (idx + 1))}</span>
              <span style="font-size:10px;color:#8c93a7;">${(fx.params || []).length} parameter</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button class="am-fx-del" data-idx="${idx}" style="background:transparent;border:0;cursor:pointer;padding:4px;">
              <img src="./icons/ac_ic_delete.svg" alt="Hapus">
            </button>
          </div>
        `;

        item.querySelector(".am-fx-toggle").addEventListener("click", (e) => {
          e.stopPropagation();
          const curHidden = fx.disabled || fx.hidden === true || fx.hidden === "true";
          fx.disabled = !curHidden;
          fx.hidden = !curHidden;
          renderEffects(contentEl, layer);
          I.V = true;
          if (I.val2) I.val2.renderAt(I.H || 0);
        });

        item.querySelector(".am-fx-del").addEventListener("click", (e) => {
          e.stopPropagation();
          layer.effects.splice(idx, 1);
          renderEffects(contentEl, layer);
          if (I.pushUndo && I.sceneSnapshot) I.pushUndo(I.sceneSnapshot());
          I.V = true;
          if (I.val2) I.val2.renderAt(I.H || 0);
        });

        item.addEventListener("click", () => {
          renderEffects(contentEl, layer, fx);
        });

        listEl.appendChild(item);
      });
    }

    contentEl.querySelector("#am-btn-add-fx").addEventListener("click", () => {
      callUiAction('openMobileEffectPicker', layer, (newFx) => {
        renderEffects(contentEl, layer, newFx);
      });
    });
  }

  async function renderEffectInspector(contentEl, layer, fx) {
    const I = window.__AM_INTERNAL || {};
    const catalog = await loadEffectCatalog();
    const fxDef = fx._meta || catalog.find(x => x.id === fx.id) || {
      id: fx.id,
      name: fx.name || fx.id.split('.').pop(),
      params: []
    };

    if (I.loadEffect) {
      try { await I.loadEffect(fx.id); } catch (e) {}
    } else if (I.val2 && typeof I.val2.loadEffect === "function") {
      try { await I.val2.loadEffect(fx.id); } catch (e) {}
    }

    const isHidden = fx.disabled || fx.hidden === true || fx.hidden === "true";
    const playheadSec = (I.H || 0) / 1000;

    let hasKfAtCurrentTime = false;
    for (const p of fx.params || []) {
      if (p.channel && Array.isArray(p.channel.kfs)) {
        if (p.channel.kfs.some(k => Math.abs(Number(k.t) - playheadSec) < 0.002)) {
          hasKfAtCurrentTime = true;
          break;
        }
      }
    }

    contentEl.innerHTML = `
      <div class="am-fx-inspector">
        <div class="am-fx-inspector-header">
          <button id="am-fx-insp-back" class="am-fx-inspector-back">
            <span>←</span>
            <span>${escapeHtml(fx.name || fxDef.name || "Efek")}</span>
          </button>
          <div class="am-fx-inspector-actions">
            <button id="am-fx-insp-toggle" class="am-fx-inspector-btn" title="Toggle Efek">
              <img src="./icons/ic_visibility.svg" style="filter:brightness(0) invert(${isHidden ? '0.4' : '1'});">
            </button>
            <button id="am-fx-insp-delete" class="am-fx-inspector-btn" title="Hapus Efek">
              <img src="./icons/ac_ic_delete.svg" alt="Hapus">
            </button>
          </div>
        </div>

        <div class="am-fx-kf-toolbar">
          <div style="font-size:11px;font-weight:600;color:#8c93a7;">Playhead: <span style="color:#fff;">${playheadSec.toFixed(2)}s</span></div>
          <button id="am-fx-insp-kf-btn" class="am-fx-kf-btn ${hasKfAtCurrentTime ? 'active' : ''}">
            <span>${hasKfAtCurrentTime ? '◆− Hapus Keyframe' : '◆+ Tambah Keyframe'}</span>
          </button>
        </div>

        <div id="am-fx-params-box" class="am-fx-param-list"></div>
      </div>
    `;

    contentEl.querySelector("#am-fx-insp-back").onclick = () => {
      renderEffects(contentEl, layer, null);
    };

    contentEl.querySelector("#am-fx-insp-toggle").onclick = () => {
      const curHidden = fx.disabled || fx.hidden === true || fx.hidden === "true";
      fx.disabled = !curHidden;
      fx.hidden = !curHidden;
      I.V = true;
      if (I.val2) I.val2.renderAt(I.H || 0);
      renderEffectInspector(contentEl, layer, fx);
    };

    contentEl.querySelector("#am-fx-insp-delete").onclick = () => {
      const idx = layer.effects.indexOf(fx);
      if (idx >= 0) layer.effects.splice(idx, 1);
      if (I.pushUndo && I.sceneSnapshot) I.pushUndo(I.sceneSnapshot());
      I.V = true;
      if (I.val2) I.val2.renderAt(I.H || 0);
      renderEffects(contentEl, layer, null);
    };

    contentEl.querySelector("#am-fx-insp-kf-btn").onclick = () => {
      const curTime = (I.H || 0) / 1000;
      for (const p of fx.params || []) {
        if (!p.channel) continue;
        p.channel.kfs = p.channel.kfs || [];
        const kfIdx = p.channel.kfs.findIndex(k => Math.abs(Number(k.t) - curTime) < 0.002);
        if (kfIdx >= 0) {
          p.channel.kfs.splice(kfIdx, 1);
        } else {
          p.channel.kfs.push({ t: curTime, v: p.channel.value.slice(), e: null, easing: null });
          p.channel.kfs.sort((a, b) => a.t - b.t);
        }
      }
      if (I.pushUndo && I.sceneSnapshot) I.pushUndo(I.sceneSnapshot());
      I.V = true;
      if (I.val2) I.val2.renderAt(I.H || 0);
      renderEffectInspector(contentEl, layer, fx);
    };

    const paramsBox = contentEl.querySelector("#am-fx-params-box");
    const defParams = fxDef.params || [];

    if (!defParams.length && (!fx.params || !fx.params.length)) {
      paramsBox.innerHTML = `<div style="text-align:center;color:#8c93a7;padding:16px;font-size:12px;">Efek ini tidak memiliki parameter yang dapat diubah</div>`;
      return;
    }

    defParams.forEach(pDef => {
      if (pDef.tag === "tip") {
        const tipEl = document.createElement("div");
        tipEl.className = "am-fx-tip-card";
        tipEl.textContent = pDef.default || pDef.label || "";
        paramsBox.appendChild(tipEl);
        return;
      }

      let pInst = (fx.params || []).find(p => p.id === pDef.id);
      if (!pInst) {
        let defVal = pDef.default;
        if (pDef.dataType === "color") {
          defVal = typeof defVal === "string" ? hexToRgba(defVal) : (Array.isArray(defVal) ? defVal : [1, 1, 1, 1]);
        } else if (!Array.isArray(defVal)) {
          defVal = [Number(defVal) || 0];
        }
        pInst = {
          id: pDef.id,
          dataType: pDef.dataType,
          channel: {
            value: defVal,
            kfs: []
          }
        };
        fx.params.push(pInst);
      }

      const card = document.createElement("div");
      card.className = "am-fx-param-card";

      if (pDef.dataType === "bool" || pDef.tag === "switch") {
        const curVal = !!(pInst.channel.value && pInst.channel.value[0]);
        card.innerHTML = `
          <div class="am-fx-switch-row">
            <span class="am-fx-param-title">${escapeHtml(pDef.label || pDef.id)}</span>
            <label class="am-switch" style="position:relative;display:inline-block;width:38px;height:22px;margin:0;">
              <input type="checkbox" ${curVal ? 'checked' : ''} style="opacity:0;width:0;height:0;">
              <span class="am-switch-slider" style="position:absolute;cursor:pointer;inset:0;background:#252a3b;border-radius:22px;transition:0.2s;"></span>
            </label>
          </div>
        `;
        const cb = card.querySelector('input[type="checkbox"]');
        const sliderSpan = card.querySelector(".am-switch-slider");
        if (curVal) sliderSpan.style.background = "var(--am-y1)";

        cb.onchange = () => {
          const nv = cb.checked ? 1 : 0;
          sliderSpan.style.background = cb.checked ? "var(--am-y1)" : "#252a3b";
          pInst.channel.value = [nv];
          if (pInst.channel.kfs && pInst.channel.kfs.length) {
            const t = (I.H || 0) / 1000;
            const ki = pInst.channel.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.002);
            if (ki >= 0) pInst.channel.kfs[ki].v = [nv];
            else {
              pInst.channel.kfs.push({ t, v: [nv], e: null, easing: null });
              pInst.channel.kfs.sort((a, b) => a.t - b.t);
            }
          }
          I.V = true;
          if (I.val2) I.val2.renderAt(I.H || 0);
        };
      } else if (pDef.dataType === "color" || pDef.tag === "color") {
        const curHex = rgbaToHex(pInst.channel.value);
        card.innerHTML = `
          <div class="am-fx-color-row">
            <span class="am-fx-param-title">${escapeHtml(pDef.label || pDef.id)}</span>
            <div class="am-fx-color-preview-box">
              <input type="color" class="am-fx-native-color" value="${curHex}" style="width:32px;height:32px;border:0;padding:0;background:transparent;cursor:pointer;">
              <span class="am-fx-color-hex">${curHex.toUpperCase()}</span>
            </div>
          </div>
          <div class="am-fx-palette">
            ${["#ffffff", "#000000", "#ff3b30", "#34c759", "#007aff", "#5856d6", "#ff9500", "#1fc8ee"].map(c => `
              <div class="am-fx-palette-chip" data-color="${c}" style="background:${c};"></div>
            `).join('')}
          </div>
        `;

        const colorInput = card.querySelector(".am-fx-native-color");
        const hexDisplay = card.querySelector(".am-fx-color-hex");

        function applyColor(hex) {
          const rgba = hexToRgba(hex);
          pInst.channel.value = rgba;
          colorInput.value = hex;
          hexDisplay.textContent = hex.toUpperCase();
          if (pInst.channel.kfs && pInst.channel.kfs.length) {
            const t = (I.H || 0) / 1000;
            const ki = pInst.channel.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.002);
            if (ki >= 0) pInst.channel.kfs[ki].v = rgba.slice();
            else {
              pInst.channel.kfs.push({ t, v: rgba.slice(), e: null, easing: null });
              pInst.channel.kfs.sort((a, b) => a.t - b.t);
            }
          }
          I.V = true;
          if (I.val2) I.val2.renderAt(I.H || 0);
        }

        colorInput.oninput = () => applyColor(colorInput.value);
        card.querySelectorAll(".am-fx-palette-chip").forEach(chip => {
          chip.onclick = () => applyColor(chip.dataset.color);
        });
      } else if (pDef.choices && pDef.choices.length) {
        const curVal = (pInst.channel.value && pInst.channel.value[0]) || 0;
        card.innerHTML = `
          <div class="am-fx-selector-row">
            <span class="am-fx-param-title">${escapeHtml(pDef.label || pDef.id)}</span>
            <select class="am-fx-select">
              ${pDef.choices.map(c => `<option value="${c.value}" ${c.value === curVal ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
            </select>
          </div>
        `;
        const select = card.querySelector(".am-fx-select");
        select.onchange = () => {
          const nv = parseInt(select.value) || 0;
          pInst.channel.value = [nv];
          I.V = true;
          if (I.val2) I.val2.renderAt(I.H || 0);
        };
      } else {
        const minVal = pDef.min !== undefined ? pDef.min : 0;
        const maxVal = pDef.max !== undefined ? pDef.max : (pDef.isPercent ? 1 : (pDef.isAngle ? 360 : 10));
        const stepVal = pDef.step !== undefined ? pDef.step : 0.01;
        let curVal = Number(pInst.channel.value && pInst.channel.value[0]);
        if (!Number.isFinite(curVal)) curVal = Number(pDef.default) || 0;

        function formatVal(v) {
          if (pDef.isPercent) return (v * 100).toFixed(0) + "%";
          if (pDef.isAngle) return v.toFixed(1) + "°";
          if (pDef.dataType === "int") return Math.round(v).toString();
          return v.toFixed(2);
        }

        card.innerHTML = `
          <div class="am-ls-row am-ls-row-spinner" style="margin:0;padding:6px 0;">
            <span class="am-ls-prop-label">${escapeHtml(pDef.label || pDef.id)}</span>
            <div class="am-ls-spinner-wrap">
              <canvas class="am-ls-spinner-canvas"></canvas>
            </div>
            <div class="am-ls-prop-value">${formatVal(curVal)}</div>
          </div>
        `;

        const canvas = card.querySelector(".am-ls-spinner-canvas");
        const valBox = card.querySelector(".am-ls-prop-value");

        createValueSpinner(canvas, {
          min: minVal,
          max: maxVal,
          step: stepVal,
          getVal: () => {
            const v = Number(pInst.channel.value && pInst.channel.value[0]);
            return Number.isFinite(v) ? v : (Number(pDef.default) || 0);
          },
          setVal: (nv) => {
            nv = Math.max(minVal, Math.min(maxVal, nv));
            valBox.textContent = formatVal(nv);
            pInst.channel.value = [nv];

            if (pInst.channel.kfs && pInst.channel.kfs.length) {
              const t = (I.H || 0) / 1000;
              const ki = pInst.channel.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.002);
              if (ki >= 0) pInst.channel.kfs[ki].v = [nv];
              else {
                pInst.channel.kfs.push({ t, v: [nv], e: null, easing: null });
                pInst.channel.kfs.sort((a, b) => a.t - b.t);
              }
            }

            I.V = true;
            if (I.val2) I.val2.renderAt(I.H || 0);
          },
          onChange: () => {
            if (I.pushUndo && I.sceneSnapshot) I.pushUndo(I.sceneSnapshot());
          }
        });
      }

      paramsBox.appendChild(card);
    });
  }

  // Hook layer selection to seamlessly toggle panels
  const origOnLayerSelected = window.omOnLayerSelected;
  window.omOnLayerSelected = function(l) {
    const I = window.__AM_INTERNAL || {};
    if (I.omMulti && I.omMulti.size > 0) {
      return;
    }
    if (liveShapeState.activeLiveShapeLayer && liveShapeState.activeLiveShapeLayer !== l) closeLiveShape(false);
    if (liveShapeState.activeEditPointsLayer && liveShapeState.activeEditPointsLayer !== l) closeEditPoints(false);
    if (getActiveTextEditorLayer() && getActiveTextEditorLayer() !== l) closeTextEditor(false);

    uiState.currentSelectedLayer = l;
    if (typeof origOnLayerSelected === "function") {
      origOnLayerSelected(l);
    }

    const navDefault = document.getElementById("am-navbar-default");
    const navElem = document.getElementById("am-navbar-element");
    const navLiveShape = document.getElementById("am-navbar-liveshape");
    const navEditPoints = document.getElementById("am-navbar-editpoints");
    const navTextEdit = document.getElementById("am-navbar-textedit");
    const elemTitle = document.getElementById("am-elem-title");
    const tlView = document.getElementById("am-timeline-view");
    const elemPanel = document.getElementById("am-element-edit-panel");
    const ctxText = document.getElementById("am-context-text");
    const ctxIcon = document.getElementById("am-context-icon");
    const btnCam = document.getElementById("am-btn-camera");
    const btnCtx = document.getElementById("am-btn-editcontext");
    const btnColor = document.getElementById("am-btn-colorfill");
    const btnBorder = document.getElementById("am-btn-bordershadow");

    if (navLiveShape) navLiveShape.style.display = "none";
    if (navEditPoints) navEditPoints.style.display = "none";
    if (navTextEdit) navTextEdit.style.display = "none";

    if (l) {
      // Toggle Camera button vs Context Edit button
      if (l.tag === "camera") {
        if (btnCam) btnCam.style.display = "flex";
        if (btnCtx) btnCtx.style.display = "none";
        if (btnColor) {
          btnColor.style.opacity = "0.3";
          btnColor.style.pointerEvents = "none";
        }
        if (btnBorder) {
          btnBorder.style.opacity = "0.3";
          btnBorder.style.pointerEvents = "none";
        }
      } else {
        if (btnCam) btnCam.style.display = "none";
        if (btnCtx) btnCtx.style.display = "flex";
        if (btnColor) {
          btnColor.style.opacity = "1";
          btnColor.style.pointerEvents = "auto";
        }
        if (btnBorder) {
          btnBorder.style.opacity = "1";
          btnBorder.style.pointerEvents = "auto";
        }
      }

      // Show Element Action Bar
      if (navDefault) navDefault.style.display = "none";
      if (navElem) navElem.style.display = "flex";
      if (elemTitle) elemTitle.value = l.label || l.id || "Layer";
      updateParentButtonState(l);

      // Show Element Edit Panel
      if (tlView) tlView.style.display = isDockMode() ? "flex" : "none";
      if (elemPanel) elemPanel.style.display = "flex";

      // Context button label & icon
      if (ctxText && ctxIcon) {
        const I = window.__AM_INTERNAL || {};
        if (I.isGroup && I.isGroup(l)) {
          ctxText.textContent = "Edit Grup";
          ctxIcon.src = "./icons/ac_ic_groupelements.svg";
        } else if (l.tag === "text") {
          ctxText.textContent = "Edit Teks";
          ctxIcon.src = "./icons/ac_edit_text.svg";
        } else if (l.path || l.points || l.tag === "drawing" || l.tag === "vector") {
          ctxText.textContent = "Edit Poin";
          ctxIcon.src = "./icons/ac_ic_editpoint.svg";
        } else {
          ctxText.textContent = "Edit Bentuk";
          ctxIcon.src = "./icons/ac_add_shape.svg";
        }
      }
      if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
    } else {
      // Restore buttons state
      if (btnCam) btnCam.style.display = "none";
      if (btnCtx) btnCtx.style.display = "flex";
      if (btnColor) {
        btnColor.style.opacity = "1";
        btnColor.style.pointerEvents = "auto";
      }
      if (btnBorder) {
        btnBorder.style.opacity = "1";
        btnBorder.style.pointerEvents = "auto";
      }

      // Return to Default Navigation & Timeline
      if (navDefault) navDefault.style.display = "flex";
      if (navElem) navElem.style.display = "none";
      const navSetting = document.getElementById("am-navbar-setting");
      if (navSetting) navSetting.style.display = "none";
      if (tlView) tlView.style.display = "flex";
      if (elemPanel) elemPanel.style.display = "none";
      const sub = document.getElementById("am-subpanel-container");
      if (sub) sub.classList.remove("open");
      const lsPanel = document.getElementById("am-liveshape-panel");
      if (lsPanel) lsPanel.classList.remove("open");
      const epPanel = document.getElementById("am-editpoints-panel");
      if (epPanel) epPanel.classList.remove("open");
      const textEditBar = document.getElementById("am-text-edit-bar");
      if (textEditBar) textEditBar.style.display = "none";
      if (typeof closeTextPopups === "function") closeTextPopups();
      removeEditPointsCanvasOverlay();
      if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
    }
  };

  // ── 7. Authentic Project Settings Modal (project_settings_fragment.xml) ──

registerUiAction('openMobileEffectPicker', openMobileEffectPicker);
registerUiAction('loadEffectCatalog', loadEffectCatalog);
export {
  renderBlendingOpacity,
  renderColorFill,
  renderBorderShadow,
  renderAudioVolume,
  renderMoveTransform,
  renderCameraOptions,
  renderSpeedControl,
  renderEffects,
  renderEffectInspector,
  openMobileEffectPicker
};
