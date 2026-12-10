import { I, uiState, registerUiAction, callUiAction, getUiAction, onReady, updateParentButtonState } from './ui-store.js';
import {
  renderBlendingOpacity,
  renderColorFill,
  renderBorderShadow,
  renderAudioVolume,
  renderMoveTransform,
  renderCameraOptions,
  renderSpeedControl,
  renderEffects,
  renderEffectInspector
} from './inspector.js';
import { openLiveShape, closeLiveShape, openEditPoints, closeEditPoints, liveShapeState, applyPointsToLayer, updateEditPointsUI, renderCanvasOverlay } from './live-shape.js';
import { escapeHtml, generateOmId } from '../utils/ui-helpers.js';
import { openDrawingMode } from './drawing.js';
import { openProjectSettings } from './project-settings.js';
import { openExportSheet } from './export-sheet.js';
import { openTextEditor, closeTextEditor, initTextEditorEvents, getActiveTextEditorLayer } from './text-editor.js';
import { setupHomeScreen, checkInitialRoute, updateTabIndicator, loadHomeProjects } from './home-screen.js';
import { initAnimationCurveEditor, openAnimationCurvePanel, closeAnimationCurvePanel } from './curve-editor.js';
import { updateDockLayout, initDockSystem } from './mobile-dock.js';
import { closeAddPopup } from './mobile-add-popup.js';

export function bindLayerEvents(shared) {
  const I = window.__AM_INTERNAL || {};
  const formatAmTime = (...a) => shared.formatAmTimeRef.fn(...a);
  const { navDefault, navElem, closeCopyPastePopup } = shared;

    // Layer Parenting Popup (layer_parent_menu_popup.xml)
    let activeParentPopup = null;

    function closeLayerParentPopup() {
      if (activeParentPopup) {
        activeParentPopup.remove();
        activeParentPopup = null;
      }
    }

    function updateParentButtonState(layer) {
      const btnParent = document.getElementById("am-btn-elem-parent");
      if (!btnParent) return;
      const hasParent = !!(layer && layer.parentId);
      if (hasParent) {
        btnParent.classList.add("has-parent");
        const parentName = (layer.parentLayer && (layer.parentLayer.label || layer.parentLayer.id)) || layer.parentId;
        btnParent.setAttribute("title", "Parent: " + parentName);
      } else {
        btnParent.classList.remove("has-parent");
        btnParent.setAttribute("title", "Parenting Layer");
      }
    }

    function openLayerParentPopup(anchorEl) {
      closeLayerParentPopup();
      if (!uiState.currentSelectedLayer) return;

      const I = window.__AM_INTERNAL || {};
      const layers = (I.val && I.val.layers) || [];

      const popup = document.createElement("div");
      popup.id = "am-parent-popup";
      popup.className = "am-parent-popup";

      const wouldCauseCycle = (target, candidate) => {
        if (!target || !candidate) return false;
        if (target.id === candidate.id) return true;
        let cur = candidate;
        let count = 0;
        while (cur && count++ < 32) {
          if (cur.id === target.id) return true;
          if (!cur.parentId) break;
          cur = cur.parentLayer || (I.val && I.val.layerById ? I.val.layerById.get(cur.parentId) : null);
          if (!cur && I.val && I.val.layers) {
            cur = I.val.layers.find(l => l.id === candidate.parentId);
          }
        }
        return false;
      };

      const isNoneSelected = !uiState.currentSelectedLayer.parentId;
      let itemsHtml = '';
      const displayLayers = [...layers].reverse();

      for (const l of displayLayers) {
        const isSelf = (l.id === uiState.currentSelectedLayer.id);
        const isCycle = wouldCauseCycle(uiState.currentSelectedLayer, l);
        const isDisabled = isSelf || isCycle;
        const isCurrentParent = (uiState.currentSelectedLayer.parentId === l.id);

        let iconSrc = './icons/ac_add_shape.svg';
        let tagColor = '#3366ff';
        let subText = '';

        if (l.tag === 'nullobj') {
          iconSrc = './icons/ic_null.svg';
          tagColor = '#00ffa8';
          subText = 'Objek Null';
        } else if (l.tag === 'camera') {
          iconSrc = './icons/ic_camera_outline.svg';
          tagColor = '#00c3ff';
          subText = 'Kamera';
        } else if (l.tag === 'embedScene' || l.tag === 'group' || (I.isGroup && I.isGroup(l))) {
          iconSrc = './icons/ac_ic_groupelements.svg';
          tagColor = '#a370f7';
          subText = 'Grup';
        } else if (l.tag === 'text') {
          iconSrc = './icons/ac_edit_text.svg';
          tagColor = '#ff9c00';
          subText = 'Teks';
        } else if (l.tag === 'audio') {
          iconSrc = './icons/ac_ic_audio.svg';
          tagColor = '#5cdbd3';
          subText = 'Audio';
        } else if (l.fillType === 'media' || l.fillImage || l.fillVideo) {
          iconSrc = './icons/ic_add_imagevideo.svg';
          tagColor = '#ff5c7c';
          subText = 'Media';
        }

        itemsHtml += `
          <div class="am-parent-item ${isCurrentParent ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}" data-layer-id="${l.id}">
            <div class="am-parent-select-view"></div>
            <div class="am-parent-tag-color" style="background:${tagColor};"></div>
            <div class="am-parent-icon">
              <img src="${iconSrc}" alt="${l.tag}">
            </div>
            <div class="am-parent-labels">
              <span class="am-parent-label">${l.label || l.id || 'Layer'}</span>
              ${subText ? `<span class="am-parent-sublabel">${subText}</span>` : ''}
            </div>
            <div class="am-parent-end-icon" style="${isCurrentParent ? '' : 'display:none;'}">
              <img src="./icons/ic_parent_of_layer.svg" alt="Parent">
            </div>
            <div class="am-parent-disable-view"></div>
          </div>
        `;
      }

      popup.innerHTML = `
        <div class="am-parent-card">
          <div class="am-parent-none ${isNoneSelected ? 'selected' : ''}" id="am-parent-item-none">
            <div class="am-parent-select-view"></div>
            <div class="am-parent-none-icon">
              <img src="./icons/ic_none_circle.svg" alt="None">
            </div>
            <div class="am-parent-labels">
              <span class="am-parent-none-label">Tidak ada</span>
            </div>
            <div class="am-parent-end-icon" style="${isNoneSelected ? '' : 'display:none;'}">
              <img src="./icons/ic_parent_of_layer.svg" alt="Selected">
            </div>
          </div>
          <div class="am-parent-divider"></div>
          <div class="am-parent-list" id="am-parent-layer-list">
            ${itemsHtml}
          </div>
        </div>
      `;

      document.body.appendChild(popup);
      activeParentPopup = popup;

      if (anchorEl) {
        const rect = anchorEl.getBoundingClientRect();
        const popupWidth = 260;
        let left = rect.right - popupWidth;
        if (left < 8) left = 8;
        popup.style.top = (rect.bottom + 6) + 'px';
        popup.style.left = left + 'px';
      }

      const noneBtn = popup.querySelector("#am-parent-item-none");
      if (noneBtn) {
        noneBtn.addEventListener("click", () => {
          closeLayerParentPopup();
          if (I.setLayerParent) {
            I.setLayerParent(uiState.currentSelectedLayer, '');
          } else {
            uiState.currentSelectedLayer.parentId = '';
            uiState.currentSelectedLayer.parentLayer = null;
            if (I.resolveHierarchy) I.resolveHierarchy();
            I.V = true;
            if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
          }
          updateParentButtonState(uiState.currentSelectedLayer);
        });
      }

      popup.querySelectorAll(".am-parent-item:not(.disabled)").forEach(item => {
        item.addEventListener("click", () => {
          const targetId = item.dataset.layerId;
          closeLayerParentPopup();
          if (!targetId) return;
          if (I.setLayerParent) {
            I.setLayerParent(uiState.currentSelectedLayer, targetId);
          } else {
            uiState.currentSelectedLayer.parentId = targetId;
            if (I.resolveHierarchy) I.resolveHierarchy();
            I.V = true;
            if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
          }
          updateParentButtonState(uiState.currentSelectedLayer);
        });
      });

      const closeHandler = (ev) => {
        if (!popup.contains(ev.target) && ev.target !== anchorEl && !anchorEl.contains(ev.target)) {
          closeLayerParentPopup();
          document.removeEventListener("pointerdown", closeHandler);
        }
      };
      setTimeout(() => document.addEventListener("pointerdown", closeHandler), 20);
    }

    // Element action bar controls
    const elemBack = document.getElementById("am-btn-elem-back");
    const elemParent = document.getElementById("am-btn-elem-parent");
    const elemDelete = document.getElementById("am-btn-elem-delete");
    const elemOverflow = document.getElementById("am-btn-elem-overflow");
    const elemTitleInput = document.getElementById("am-elem-title");

    if (elemTitleInput) {
      const saveElemTitle = () => {
        if (!uiState.currentSelectedLayer) return;
        const t = elemTitleInput.value.trim();
        if (t) {
          uiState.currentSelectedLayer.label = t;
          I.V = true;
          if (I.bind4) I.bind4();
          if (I.omScheduleSave) I.omScheduleSave();
        }
      };
      elemTitleInput.addEventListener("change", saveElemTitle);
      elemTitleInput.addEventListener("blur", saveElemTitle);
      elemTitleInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") elemTitleInput.blur();
      });
    }

    if (elemBack) {
      elemBack.addEventListener("click", () => {
        if (I.deselectLayer) I.deselectLayer();
      });
    }
    if (elemParent) {
      elemParent.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!uiState.currentSelectedLayer) return;
        openLayerParentPopup(elemParent);
      });
    }
    if (elemDelete) {
      elemDelete.addEventListener("click", () => {
        if (uiState.currentSelectedLayer && I.deleteLayer) {
          I.deleteLayer(uiState.currentSelectedLayer);
          if (I.deselectLayer) I.deselectLayer();
        }
      });
    }
    if (elemOverflow) {
      elemOverflow.addEventListener("click", (e) => {
        if (!uiState.currentSelectedLayer) return;
        const existing = document.getElementById("am-layer-overflow-menu");
        if (existing) { existing.remove(); return; }

        const menu = document.createElement("div");
        menu.id = "am-layer-overflow-menu";
        menu.style.cssText = "position:absolute;top:46px;right:10px;background:#1a1d26;border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,0.6);z-index:999;display:flex;flex-direction:column;gap:4px;min-width:160px;";

        const isGrp = I.isGroup && I.isGroup(uiState.currentSelectedLayer);
        const items = [];
        if (isGrp) {
          items.push({ text: "Edit Isi Grup", icon: "./icons/ac_ic_groupelements.svg", action: () => I.omEnterGroup && I.omEnterGroup(uiState.currentSelectedLayer) });
          items.push({ text: "Buka Grup (Ungroup)", icon: "./icons/ic_exclude_group_bl.svg", action: () => I.omUngroup && I.omUngroup(uiState.currentSelectedLayer) });
        }
        items.push({ text: "Duplikat Layer", icon: "./icons/ic_layer_copy_paste_menu.svg", action: () => I.duplicateLayer && I.duplicateLayer(uiState.currentSelectedLayer) });
        items.push({ text: "Hapus Layer", icon: "./icons/ac_ic_delete.svg", danger: true, action: () => {
          if (I.deleteLayer) I.deleteLayer(uiState.currentSelectedLayer);
          if (I.deselectLayer) I.deselectLayer();
          uiState.currentSelectedLayer = null;
        }});

        items.forEach(it => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.style.cssText = `background:transparent;border:0;color:${it.danger ? "#ff5252" : "#ffffff"};padding:8px 12px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;border-radius:6px;cursor:pointer;text-align:left;width:100%;`;
          btn.innerHTML = `<img src="${it.icon}" style="width:16px;height:16px;filter:${it.danger ? "none" : "brightness(0) invert(1)"}"><span>${it.text}</span>`;
          btn.addEventListener("click", () => {
            menu.remove();
            it.action();
          });
          menu.appendChild(btn);
        });

        document.body.appendChild(menu);
        const closeMenu = (ev) => {
          if (!menu.contains(ev.target) && ev.target !== elemOverflow && !elemOverflow.contains(ev.target)) {
            menu.remove();
            document.removeEventListener("pointerdown", closeMenu);
          }
        };
        setTimeout(() => document.addEventListener("pointerdown", closeMenu), 20);
      });
    }

    // Keyboard shortcuts: Escape to exit layer/subpanel, Backspace/Delete to remove selected layer
    window.addEventListener("keydown", (e) => {
      const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
      const isInput = tag === "input" || tag === "textarea" || (document.activeElement && document.activeElement.isContentEditable);

      if (e.key === "Escape") {
        if (isInput) {
          document.activeElement.blur();
          return;
        }
        if (shared.getActiveCopyPastePopup()) {
          closeCopyPastePopup();
          return;
        }
        if (activeParentPopup) {
          closeLayerParentPopup();
          return;
        }
        if (liveShapeState.activeLiveShapeLayer) {
          closeLiveShape(true);
          return;
        }
        if (liveShapeState.activeEditPointsLayer) {
          closeEditPoints(true);
          return;
        }
        if (getActiveTextEditorLayer()) {
          closeTextEditor(true);
          return;
        }
        const sub = document.getElementById("am-subpanel-container");
        if (sub && sub.classList.contains("open")) {
          closeSubpanel();
          return;
        }
        if (uiState.isAddPopupOpen) {
          closeAddPopup();
          return;
        }
        const fxSheet = document.getElementById("am-effect-picker-sheet");
        if (fxSheet) {
          fxSheet.remove();
          return;
        }
        if (typeof window.omCloseMoveTransform === "function") {
          window.omCloseMoveTransform();
        }
        if (I.deselectLayer) {
          I.deselectLayer();
        }
        uiState.currentSelectedLayer = null;
        return;
      }

      if ((e.key === "Backspace" || e.key === "Delete") && !isInput) {
        const target = uiState.currentSelectedLayer || (I.val && I.val.layers && I.val2 && I.val2.debugSelectedLayerId && I.val.layers.find(x => x.id === I.val2.debugSelectedLayerId));
        if (target && I.deleteLayer) {
          e.preventDefault();
          I.deleteLayer(target);
          if (I.deselectLayer) I.deselectLayer();
          uiState.currentSelectedLayer = null;
        }
        return;
      }
    });

    // Element edit panel buttons
    const btnTrimLeft = document.getElementById("am-btn-trim-left");
    const btnSplit = document.getElementById("am-btn-split");
    const btnTrimRight = document.getElementById("am-btn-trim-right");
    const btnAudio = document.getElementById("am-btn-audio");
    const btnMoveTrans = document.getElementById("am-btn-movetransform");
    const btnEditContext = document.getElementById("am-btn-editcontext");
    const btnEffects = document.getElementById("am-btn-effects");
    const btnColorFill = document.getElementById("am-btn-colorfill");
    const btnBorderShadow = document.getElementById("am-btn-bordershadow");
    const btnBlendOpacity = document.getElementById("am-btn-blendopacity");

    const btnSpeed = document.getElementById("am-btn-speed");
    if (btnSpeed) {
      btnSpeed.addEventListener("click", () => {
        openSubpanel("Kecepatan & Retiming", renderSpeedControl);
      });
    }
    if (btnTrimLeft) btnTrimLeft.addEventListener("click", () => I.omTrimSide && I.omTrimSide("l", uiState.currentSelectedLayer));
    if (btnSplit) btnSplit.addEventListener("click", () => I.splitLayerAt && I.splitLayerAt(uiState.currentSelectedLayer));
    if (btnTrimRight) btnTrimRight.addEventListener("click", () => I.omTrimSide && I.omTrimSide("r", uiState.currentSelectedLayer));
    if (btnAudio) {
      btnAudio.addEventListener("click", () => {
        openSubpanel("Volume & Audio", renderAudioVolume);
      });
    }
    if (btnBorderShadow) {
      btnBorderShadow.addEventListener("click", () => {
        openSubpanel("Batas & Bayangan", renderBorderShadow);
      });
    }
    if (btnMoveTrans) {
      btnMoveTrans.addEventListener("click", () => {
        openSubpanel("Move & Transform", renderMoveTransform);
      });
    }
    const elemPanel = document.getElementById("am-element-edit-panel");
    const subpanel = document.getElementById("am-subpanel-container");
    const subpanelContent = document.getElementById("am-subpanel-content");
    const navSetting = document.getElementById("am-navbar-setting");
    const navSettingTitle = document.getElementById("am-setting-title");
    const navSettingBack = document.getElementById("am-btn-setting-back");

    function openSubpanel(title, renderFn) {
      if (!uiState.currentSelectedLayer) return;
      if (elemPanel) elemPanel.style.display = "none";
      if (navElem) navElem.style.display = "none";
      if (navDefault) navDefault.style.display = "none";
      if (navSetting) {
        navSetting.style.display = "flex";
        if (navSettingTitle) navSettingTitle.textContent = title;
      }
      if (subpanel) {
        subpanel.classList.add("open");
        if (subpanelContent) {
          subpanelContent.innerHTML = "";
          renderFn(subpanelContent, uiState.currentSelectedLayer);
        }
      }
      if (typeof updateDockLayout === 'function') {
        const badge = document.getElementById("am-dock-subpanel-badge");
        if (badge) {
          badge.textContent = " › " + title;
          badge.style.display = "inline-block";
        }
        updateDockLayout();
      }
    }

    function closeSubpanel() {
      if (subpanel) subpanel.classList.remove("open");
      if (navSetting) navSetting.style.display = "none";
      if (uiState.currentSelectedLayer) {
        if (navElem) navElem.style.display = "flex";
        if (elemPanel) elemPanel.style.display = "flex";
      } else {
        if (navDefault) navDefault.style.display = "flex";
      }
      if (typeof updateDockLayout === 'function') {
        const badge = document.getElementById("am-dock-subpanel-badge");
        if (badge) badge.style.display = "none";
        updateDockLayout();
      }
    }

    if (navSettingBack) navSettingBack.addEventListener("click", closeSubpanel);
    window.omCloseSubpanel = closeSubpanel;

    const btnCamera = document.getElementById("am-btn-camera");
    if (btnCamera) {
      btnCamera.addEventListener("click", () => {
        if (!uiState.currentSelectedLayer) return;
        openSubpanel("Opsi Kamera", renderCameraOptions);
      });
    }

    if (btnEditContext) {
      btnEditContext.addEventListener("click", () => {
        if (!uiState.currentSelectedLayer) return;
        if (uiState.currentSelectedLayer.tag === "camera") {
          openSubpanel("Opsi Kamera", renderCameraOptions);
        } else if (I.isGroup && I.isGroup(uiState.currentSelectedLayer)) {
          if (I.omEnterGroup) I.omEnterGroup(uiState.currentSelectedLayer);
        } else if (uiState.currentSelectedLayer.tag === "text") {
          openTextEditor(uiState.currentSelectedLayer);
        } else if (uiState.currentSelectedLayer.path || uiState.currentSelectedLayer.points || uiState.currentSelectedLayer.tag === "drawing" || uiState.currentSelectedLayer.tag === "vector") {
          openEditPoints(uiState.currentSelectedLayer);
        } else {
          openLiveShape(uiState.currentSelectedLayer);
        }
      });
    }

    const btnLsBack = document.getElementById("am-btn-liveshape-back");
    const btnLsAspect = document.getElementById("am-btn-liveshape-aspect");
    const imgLsAspect = document.getElementById("am-img-liveshape-aspect");
    const btnLsCenter = document.getElementById("am-btn-liveshape-center");
    const imgLsCenter = document.getElementById("am-img-liveshape-center");

    if (btnLsBack) btnLsBack.addEventListener("click", () => closeLiveShape(true));
    if (btnLsAspect) {
      btnLsAspect.addEventListener("click", () => {
        liveShapeState.isShapeRatioLocked = !liveShapeState.isShapeRatioLocked;
        btnLsAspect.classList.toggle("active", liveShapeState.isShapeRatioLocked);
        if (imgLsAspect) {
          imgLsAspect.src = liveShapeState.isShapeRatioLocked ? "./icons/ic_shape_aspect_lock.svg" : "./icons/ic_shape_aspect_unlock.svg";
        }
      });
    }
    if (btnLsCenter) {
      btnLsCenter.addEventListener("click", () => {
        liveShapeState.isShapeFromCenter = !liveShapeState.isShapeFromCenter;
        btnLsCenter.classList.toggle("active", liveShapeState.isShapeFromCenter);
        if (imgLsCenter) {
          imgLsCenter.src = liveShapeState.isShapeFromCenter ? "./icons/ic_shape_size_from_center.svg" : "./icons/ic_shape_size_from_corner.svg";
        }
      });
    }

    const btnEpBack1 = document.getElementById("am-btn-editpoints-back");
    const btnEpBack2 = document.getElementById("am-ep-btn-back");
    if (btnEpBack1) btnEpBack1.addEventListener("click", () => closeEditPoints(true));
    if (btnEpBack2) btnEpBack2.addEventListener("click", () => closeEditPoints(true));

    const btnModePoints = document.getElementById("am-btn-mode-points");
    const btnModeKf = document.getElementById("am-btn-mode-keyframes");
    const btnOpenClose = document.getElementById("am-ep-btn-openclose");
    const btnCurveType = document.getElementById("am-ep-btn-curvetype");
    const btnAddDel = document.getElementById("am-ep-btn-adddelpoint");
    const btnKfToggle = document.getElementById("am-ep-btn-kf-toggle");
    const btnKfCurve = document.getElementById("am-ep-btn-kf-curve");

    if (btnModePoints && btnModeKf) {
      btnModePoints.addEventListener("click", () => {
        liveShapeState.epIsKeyframeMode = false;
        btnModePoints.classList.add("active");
        btnModeKf.classList.remove("active");
        if (btnOpenClose) btnOpenClose.style.display = "flex";
        if (btnCurveType) btnCurveType.style.display = "flex";
        if (btnAddDel) btnAddDel.style.display = "flex";
        if (btnKfToggle) btnKfToggle.style.display = "none";
        if (btnKfCurve) btnKfCurve.style.display = "none";
      });
      btnModeKf.addEventListener("click", () => {
        liveShapeState.epIsKeyframeMode = true;
        btnModeKf.classList.add("active");
        btnModePoints.classList.remove("active");
        if (btnOpenClose) btnOpenClose.style.display = "none";
        if (btnCurveType) btnCurveType.style.display = "none";
        if (btnAddDel) btnAddDel.style.display = "none";
        if (btnKfToggle) btnKfToggle.style.display = "flex";
        if (btnKfCurve) btnKfCurve.style.display = "flex";
      });
    }

    if (btnKfCurve) {
      btnKfCurve.addEventListener("click", () => {
        if (typeof window.omOpenCurveEditor === "function") {
          const epPanel = document.getElementById("am-editpoints-panel");
          if (epPanel) epPanel.classList.remove("open");
          window.omOpenCurveEditor({
            prop: "points",
            layer: liveShapeState.activeEditPointsLayer,
            title: "Edit Poin",
            onBack: () => {
              if (epPanel) epPanel.classList.add("open");
            }
          });
        }
      });
    }

    if (btnOpenClose) {
      btnOpenClose.addEventListener("click", () => {
        liveShapeState.epIsClosed = !liveShapeState.epIsClosed;
        const img = document.getElementById("am-ep-img-openclose");
        if (img) img.src = liveShapeState.epIsClosed ? "./icons/ac_ic_path_close.svg" : "./icons/ac_ic_path_open.svg";
        applyPointsToLayer();
        renderCanvasOverlay();
      });
    }

    if (btnCurveType) {
      btnCurveType.addEventListener("click", () => {
        if (!liveShapeState.epPoints[liveShapeState.epActiveIdx]) return;
        const pt = liveShapeState.epPoints[liveShapeState.epActiveIdx];
        const img = document.getElementById("am-ep-img-curvetype");
        if (pt.type === "curved") {
          pt.type = "corner";
          pt.in = null;
          pt.out = null;
          if (img) img.src = "./icons/ac_ic_vertex_sharp.svg";
        } else {
          pt.type = "curved";
          const prev = liveShapeState.epPoints[(liveShapeState.epActiveIdx - 1 + liveShapeState.epPoints.length) % liveShapeState.epPoints.length];
          const next = liveShapeState.epPoints[(liveShapeState.epActiveIdx + 1) % liveShapeState.epPoints.length];
          const vx = (next.x - prev.x) * 0.25;
          const vy = (next.y - prev.y) * 0.25;
          pt.in = [pt.x - vx, pt.y - vy];
          pt.out = [pt.x + vx, pt.y + vy];
          if (img) img.src = "./icons/ac_ic_vertex_curved.svg";
        }
        applyPointsToLayer();
        renderCanvasOverlay();
      });
    }

    if (btnAddDel) {
      btnAddDel.addEventListener("click", () => {
        if (liveShapeState.epPoints.length > 3) {
          liveShapeState.epPoints.splice(liveShapeState.epActiveIdx, 1);
          liveShapeState.epActiveIdx = Math.max(0, liveShapeState.epActiveIdx - 1);
        } else {
          const nextIdx = (liveShapeState.epActiveIdx + 1) % liveShapeState.epPoints.length;
          const p1 = liveShapeState.epPoints[liveShapeState.epActiveIdx];
          const p2 = liveShapeState.epPoints[nextIdx];
          const newPt = {
            x: Math.round((p1.x + p2.x) / 2),
            y: Math.round((p1.y + p2.y) / 2),
            type: "corner",
            in: null,
            out: null
          };
          liveShapeState.epPoints.splice(liveShapeState.epActiveIdx + 1, 0, newPt);
          liveShapeState.epActiveIdx = liveShapeState.epActiveIdx + 1;
        }
        applyPointsToLayer();
        updateEditPointsUI();
        renderCanvasOverlay();
      });
    }

    const btnPrevContour = document.getElementById("am-ep-btn-prev-contour");
    const btnNextContour = document.getElementById("am-ep-btn-next-contour");
    if (btnPrevContour) {
      btnPrevContour.addEventListener("click", () => {
        if (!liveShapeState.epPoints.length) return;
        liveShapeState.epActiveIdx = (liveShapeState.epActiveIdx - 1 + liveShapeState.epPoints.length) % liveShapeState.epPoints.length;
        updateEditPointsUI();
        renderCanvasOverlay();
      });
    }
    if (btnNextContour) {
      btnNextContour.addEventListener("click", () => {
        if (!liveShapeState.epPoints.length) return;
        liveShapeState.epActiveIdx = (liveShapeState.epActiveIdx + 1) % liveShapeState.epPoints.length;
        updateEditPointsUI();
        renderCanvasOverlay();
      });
    }

    const epTrackpad = document.getElementById("am-ep-trackpad");
    if (epTrackpad) {
      epTrackpad.addEventListener("pointerdown", (e) => {
        epTrackpad.setPointerCapture(e.pointerId);
        let lx = e.clientX, ly = e.clientY;
        function onMove(ev) {
          const dx = ev.clientX - lx;
          const dy = ev.clientY - ly;
          lx = ev.clientX;
          ly = ev.clientY;
          if (!liveShapeState.epPoints[liveShapeState.epActiveIdx]) return;
          const pt = liveShapeState.epPoints[liveShapeState.epActiveIdx];
          pt.x += dx * 1.5;
          pt.y += dy * 1.5;
          if (pt.in) { pt.in[0] += dx * 1.5; pt.in[1] += dy * 1.5; }
          if (pt.out) { pt.out[0] += dx * 1.5; pt.out[1] += dy * 1.5; }
          applyPointsToLayer();
          renderCanvasOverlay();
        }
        function onUp() {
          epTrackpad.removeEventListener("pointermove", onMove);
          epTrackpad.removeEventListener("pointerup", onUp);
          epTrackpad.removeEventListener("pointercancel", onUp);
        }
        epTrackpad.addEventListener("pointermove", onMove);
        epTrackpad.addEventListener("pointerup", onUp);
        epTrackpad.addEventListener("pointercancel", onUp);
      });
    }
    if (btnEffects) {
      btnEffects.addEventListener("click", () => {
        openSubpanel("Efek", renderEffects);
      });
    }
    if (btnColorFill) {
      btnColorFill.addEventListener("click", () => {
        openSubpanel("Warna & Isi", renderColorFill);
      });
    }
    if (btnBlendOpacity) {
      btnBlendOpacity.addEventListener("click", () => {
        openSubpanel("Blending & Opasitas", renderBlendingOpacity);
      });
    }
    registerUiAction('openSubpanel', openSubpanel);
    registerUiAction('closeSubpanel', closeSubpanel);
    registerUiAction('formatAmTime', formatAmTime);

  shared.openSubpanelRef.fn = openSubpanel;
  shared.closeSubpanelRef.fn = closeSubpanel;
}
