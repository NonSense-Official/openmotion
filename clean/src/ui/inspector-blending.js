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


export { renderBlendingOpacity };
