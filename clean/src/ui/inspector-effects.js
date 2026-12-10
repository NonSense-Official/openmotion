import { I, uiState, registerUiAction, callUiAction, getUiAction, isDockMode, updateParentButtonState } from './ui-store.js';
import { escapeHtml } from '../utils/ui-helpers.js';
import { liveShapeState, closeLiveShape, createValueSpinner, createRotateView, closeEditPoints, removeEditPointsCanvasOverlay } from './live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from './text-editor.js';
import { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex } from '../catalog/effects-catalog.js';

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
  let origOnLayerSelected = null;
  function initLayerSelectionHook() {
    origOnLayerSelected = window.omOnLayerSelected;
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
  }

  // ── 7. Authentic Project Settings Modal (project_settings_fragment.xml) ──


registerUiAction('openMobileEffectPicker', openMobileEffectPicker);
registerUiAction('loadEffectCatalog', loadEffectCatalog);
export { openMobileEffectPicker, renderEffects, renderEffectInspector, origOnLayerSelected, initLayerSelectionHook };
