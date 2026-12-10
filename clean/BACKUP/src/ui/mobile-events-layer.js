import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction, onReady, updateParentButtonState } from './ui-store.js';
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
import { escapeHtml, generateLayerId } from './dom-formatting.js';
import { openDrawingMode } from './drawing.js';
import { openProjectSettings } from './project-settings.js';
import { openExportSheet } from './export-sheet.js';
import { openTextEditor, closeTextEditor, initTextEditorEvents, getActiveTextEditorLayer } from './text-editor.js';
import { setupHomeScreen, checkInitialRoute, updateTabIndicator, loadHomeProjects } from './home-screen.js';
import { initAnimationCurveEditor, openAnimationCurvePanel, closeAnimationCurvePanel } from './curve-editor.js';
import { updateDockLayout, initDockSystem } from './mobile-dock.js';
import { closeAddPopup } from './mobile-add-popup.js';

export function bindLayerEvents(shared) {
  const mcInternal = window.__MC_INTERNAL || {};
  const formatTimecodeMs = (...a) => shared.formatTimecodeMsRef.fn(...a);
  const { navDefault, navElem, closeCopyPastePopup } = shared;

    let activeParentPopup = null;

    function closeLayerParentPopup() {
      if (activeParentPopup) {
        activeParentPopup.remove();
        activeParentPopup = null;
      }
    }

    function updateParentButtonState(layer) {
      const btnParent = document.getElementById("mc-btn-elem-parent");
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

      const mcInternal = window.__MC_INTERNAL || {};
      const layers = (mcInternal.activeScene && mcInternal.activeScene.layers) || [];

      const popup = document.createElement("div");
      popup.id = "mc-parent-popup";
      popup.className = "mc-parent-popup";

      const wouldCauseCycle = (target, candidate) => {
        if (!target || !candidate) return false;
        if (target.id === candidate.id) return true;
        let cur = candidate;
        let count = 0;
        while (cur && count++ < 32) {
          if (cur.id === target.id) return true;
          if (!cur.parentId) break;
          cur = cur.parentLayer || (mcInternal.activeScene && mcInternal.activeScene.layerById ? mcInternal.activeScene.layerById.get(cur.parentId) : null);
          if (!cur && mcInternal.activeScene && mcInternal.activeScene.layers) {
            cur = mcInternal.activeScene.layers.find(l => l.id === candidate.parentId);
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

        let iconSrc = './icons/mc_add_shape.svg';
        let tagColor = '#3366ff';
        let subText = '';

        if (l.tag === 'nullobj') {
          iconSrc = './icons/mc_null.svg';
          tagColor = '#00ffa8';
          subText = 'Objek Null';
        } else if (l.tag === 'camera') {
          iconSrc = './icons/mc_camera_outline.svg';
          tagColor = '#00c3ff';
          subText = 'Kamera';
        } else if (l.tag === 'embedScene' || l.tag === 'group' || (mcInternal.isGroup && mcInternal.isGroup(l))) {
          iconSrc = './icons/mc_groupelements.svg';
          tagColor = '#a370f7';
          subText = 'Grup';
        } else if (l.tag === 'text') {
          iconSrc = './icons/mc_edit_text.svg';
          tagColor = '#ff9c00';
          subText = 'Teks';
        } else if (l.tag === 'audio') {
          iconSrc = './icons/mc_audio.svg';
          tagColor = '#5cdbd3';
          subText = 'Audio';
        } else if (l.fillType === 'media' || l.fillImage || l.fillVideo) {
          iconSrc = './icons/mc_add_imagevideo.svg';
          tagColor = '#ff5c7c';
          subText = 'Media';
        }

        itemsHtml += `
          <div class="mc-parent-item ${isCurrentParent ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}" data-layer-id="${l.id}">
            <div class="mc-parent-select-view"></div>
            <div class="mc-parent-tag-color" style="background:${tagColor};"></div>
            <div class="mc-parent-icon">
              <img src="${iconSrc}" alt="${l.tag}">
            </div>
            <div class="mc-parent-labels">
              <span class="mc-parent-label">${l.label || l.id || 'Layer'}</span>
              ${subText ? `<span class="mc-parent-sublabel">${subText}</span>` : ''}
            </div>
            <div class="mc-parent-end-icon" style="${isCurrentParent ? '' : 'display:none;'}">
              <img src="./icons/mc_parent_of_layer.svg" alt="Parent">
            </div>
            <div class="mc-parent-disable-view"></div>
          </div>
        `;
      }

      popup.innerHTML = `
        <div class="mc-parent-card">
          <div class="mc-parent-none ${isNoneSelected ? 'selected' : ''}" id="mc-parent-item-none">
            <div class="mc-parent-select-view"></div>
            <div class="mc-parent-none-icon">
              <img src="./icons/mc_none_circle.svg" alt="None">
            </div>
            <div class="mc-parent-labels">
              <span class="mc-parent-none-label">Tidak ada</span>
            </div>
            <div class="mc-parent-end-icon" style="${isNoneSelected ? '' : 'display:none;'}">
              <img src="./icons/mc_parent_of_layer.svg" alt="Selected">
            </div>
          </div>
          <div class="mc-parent-divider"></div>
          <div class="mc-parent-list" id="mc-parent-layer-list">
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

      const noneBtn = popup.querySelector("#mc-parent-item-none");
      if (noneBtn) {
        noneBtn.addEventListener("click", () => {
          closeLayerParentPopup();
          if (mcInternal.setLayerParent) {
            mcInternal.setLayerParent(uiState.currentSelectedLayer, '');
          } else {
            uiState.currentSelectedLayer.parentId = '';
            uiState.currentSelectedLayer.parentLayer = null;
            if (mcInternal.resolveHierarchy) mcInternal.resolveHierarchy();
            mcInternal.isDirty = true;
            if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
          }
          updateParentButtonState(uiState.currentSelectedLayer);
        });
      }

      popup.querySelectorAll(".mc-parent-item:not(.disabled)").forEach(item => {
        item.addEventListener("click", () => {
          const targetId = item.dataset.layerId;
          closeLayerParentPopup();
          if (!targetId) return;
          if (mcInternal.setLayerParent) {
            mcInternal.setLayerParent(uiState.currentSelectedLayer, targetId);
          } else {
            uiState.currentSelectedLayer.parentId = targetId;
            if (mcInternal.resolveHierarchy) mcInternal.resolveHierarchy();
            mcInternal.isDirty = true;
            if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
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

    const elemBack = document.getElementById("mc-btn-elem-back");
    const elemParent = document.getElementById("mc-btn-elem-parent");
    const elemDelete = document.getElementById("mc-btn-elem-delete");
    const elemOverflow = document.getElementById("mc-btn-elem-overflow");
    const elemTitleInput = document.getElementById("mc-elem-title");

    if (elemTitleInput) {
      const saveElemTitle = () => {
        if (!uiState.currentSelectedLayer) return;
        const t = elemTitleInput.value.trim();
        if (t) {
          uiState.currentSelectedLayer.label = t;
          mcInternal.isDirty = true;
          if (mcInternal.renderTimeline) mcInternal.renderTimeline();
          if (mcInternal.mcScheduleSave) mcInternal.mcScheduleSave();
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
        if (mcInternal.deselectLayer) mcInternal.deselectLayer();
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
        if (uiState.currentSelectedLayer && mcInternal.deleteLayer) {
          mcInternal.deleteLayer(uiState.currentSelectedLayer);
          if (mcInternal.deselectLayer) mcInternal.deselectLayer();
        }
      });
    }
    if (elemOverflow) {
      elemOverflow.addEventListener("click", (e) => {
        if (!uiState.currentSelectedLayer) return;
        const existing = document.getElementById("mc-layer-overflow-menu");
        if (existing) { existing.remove(); return; }

        const menu = document.createElement("div");
        menu.id = "mc-layer-overflow-menu";
        menu.style.cssText = "position:absolute;top:46px;right:10px;background:#1a1d26;border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,0.6);z-index:999;display:flex;flex-direction:column;gap:4px;min-width:160px;";

        const isGrp = mcInternal.isGroup && mcInternal.isGroup(uiState.currentSelectedLayer);
        const items = [];
        if (isGrp) {
          items.push({ text: "Edit Isi Grup", icon: "./icons/mc_groupelements.svg", action: () => mcInternal.mcEnterGroup && mcInternal.mcEnterGroup(uiState.currentSelectedLayer) });
          items.push({ text: "Buka Grup (Ungroup)", icon: "./icons/mc_exclude_group.svg", action: () => mcInternal.mcUngroup && mcInternal.mcUngroup(uiState.currentSelectedLayer) });
        }
        items.push({ text: "Duplikat Layer", icon: "./icons/mc_layer_copy_paste_menu.svg", action: () => mcInternal.duplicateLayer && mcInternal.duplicateLayer(uiState.currentSelectedLayer) });
        items.push({ text: "Hapus Layer", icon: "./icons/mc_delete.svg", danger: true, action: () => {
          if (mcInternal.deleteLayer) mcInternal.deleteLayer(uiState.currentSelectedLayer);
          if (mcInternal.deselectLayer) mcInternal.deselectLayer();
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
        const sub = document.getElementById("mc-subpanel-container");
        if (sub && sub.classList.contains("open")) {
          closeSubpanel();
          return;
        }
        if (uiState.isAddPopupOpen) {
          closeAddPopup();
          return;
        }
        const fxSheet = document.getElementById("mc-effect-picker-sheet");
        if (fxSheet) {
          fxSheet.remove();
          return;
        }
        if (typeof window.mcCloseMoveTransform === "function") {
          window.mcCloseMoveTransform();
        }
        if (mcInternal.deselectLayer) {
          mcInternal.deselectLayer();
        }
        uiState.currentSelectedLayer = null;
        return;
      }

      if ((e.key === "Backspace" || e.key === "Delete") && !isInput) {
        const target = uiState.currentSelectedLayer || (mcInternal.activeScene && mcInternal.activeScene.layers && mcInternal.renderEngine && mcInternal.renderEngine.debugSelectedLayerId && mcInternal.activeScene.layers.find(x => x.id === mcInternal.renderEngine.debugSelectedLayerId));
        if (target && mcInternal.deleteLayer) {
          e.preventDefault();
          mcInternal.deleteLayer(target);
          if (mcInternal.deselectLayer) mcInternal.deselectLayer();
          uiState.currentSelectedLayer = null;
        }
        return;
      }
    });

    const btnTrimLeft = document.getElementById("mc-btn-trim-left");
    const btnSplit = document.getElementById("mc-btn-split");
    const btnTrimRight = document.getElementById("mc-btn-trim-right");
    const btnAudio = document.getElementById("mc-btn-audio");
    const btnMoveTrans = document.getElementById("mc-btn-movetransform");
    const btnEditContext = document.getElementById("mc-btn-editcontext");
    const btnEffects = document.getElementById("mc-btn-effects");
    const btnColorFill = document.getElementById("mc-btn-colorfill");
    const btnBorderShadow = document.getElementById("mc-btn-bordershadow");
    const btnBlendOpacity = document.getElementById("mc-btn-blendopacity");

    const btnSpeed = document.getElementById("mc-btn-speed");
    if (btnSpeed) {
      btnSpeed.addEventListener("click", () => {
        openSubpanel("Kecepatan & Retiming", renderSpeedControl);
      });
    }
    if (btnTrimLeft) btnTrimLeft.addEventListener("click", () => mcInternal.mcTrimSide && mcInternal.mcTrimSide("l", uiState.currentSelectedLayer));
    if (btnSplit) btnSplit.addEventListener("click", () => mcInternal.splitLayerAt && mcInternal.splitLayerAt(uiState.currentSelectedLayer));
    if (btnTrimRight) btnTrimRight.addEventListener("click", () => mcInternal.mcTrimSide && mcInternal.mcTrimSide("r", uiState.currentSelectedLayer));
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
    const elemPanel = document.getElementById("mc-element-edit-panel");
    const subpanel = document.getElementById("mc-subpanel-container");
    const subpanelContent = document.getElementById("mc-subpanel-content");
    const navSetting = document.getElementById("mc-navbar-setting");
    const navSettingTitle = document.getElementById("mc-setting-title");
    const navSettingBack = document.getElementById("mc-btn-setting-back");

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
        const badge = document.getElementById("mc-dock-subpanel-badge");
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
        const badge = document.getElementById("mc-dock-subpanel-badge");
        if (badge) badge.style.display = "none";
        updateDockLayout();
      }
    }

    if (navSettingBack) navSettingBack.addEventListener("click", closeSubpanel);
    window.mcCloseSubpanel = closeSubpanel;

    const btnCamera = document.getElementById("mc-btn-camera");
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
        } else if (mcInternal.isGroup && mcInternal.isGroup(uiState.currentSelectedLayer)) {
          if (mcInternal.mcEnterGroup) mcInternal.mcEnterGroup(uiState.currentSelectedLayer);
        } else if (uiState.currentSelectedLayer.tag === "text") {
          openTextEditor(uiState.currentSelectedLayer);
        } else if (uiState.currentSelectedLayer.path || uiState.currentSelectedLayer.points || uiState.currentSelectedLayer.tag === "drawing" || uiState.currentSelectedLayer.tag === "vector") {
          openEditPoints(uiState.currentSelectedLayer);
        } else {
          openLiveShape(uiState.currentSelectedLayer);
        }
      });
    }

    const btnLsBack = document.getElementById("mc-btn-liveshape-back");
    const btnLsAspect = document.getElementById("mc-btn-liveshape-aspect");
    const imgLsAspect = document.getElementById("mc-img-liveshape-aspect");
    const btnLsCenter = document.getElementById("mc-btn-liveshape-center");
    const imgLsCenter = document.getElementById("mc-img-liveshape-center");

    if (btnLsBack) btnLsBack.addEventListener("click", () => closeLiveShape(true));
    if (btnLsAspect) {
      btnLsAspect.addEventListener("click", () => {
        liveShapeState.isShapeRatioLocked = !liveShapeState.isShapeRatioLocked;
        btnLsAspect.classList.toggle("active", liveShapeState.isShapeRatioLocked);
        if (imgLsAspect) {
          imgLsAspect.src = liveShapeState.isShapeRatioLocked ? "./icons/mc_shape_aspect_lock.svg" : "./icons/mc_shape_aspect_unlock.svg";
        }
      });
    }
    if (btnLsCenter) {
      btnLsCenter.addEventListener("click", () => {
        liveShapeState.isShapeFromCenter = !liveShapeState.isShapeFromCenter;
        btnLsCenter.classList.toggle("active", liveShapeState.isShapeFromCenter);
        if (imgLsCenter) {
          imgLsCenter.src = liveShapeState.isShapeFromCenter ? "./icons/mc_shape_size_from_center.svg" : "./icons/mc_shape_size_from_corner.svg";
        }
      });
    }

    const btnEpBack1 = document.getElementById("mc-btn-editpoints-back");
    const btnEpBack2 = document.getElementById("mc-ep-btn-back");
    if (btnEpBack1) btnEpBack1.addEventListener("click", () => closeEditPoints(true));
    if (btnEpBack2) btnEpBack2.addEventListener("click", () => closeEditPoints(true));

    const btnModePoints = document.getElementById("mc-btn-mode-points");
    const btnModeKf = document.getElementById("mc-btn-mode-keyframes");
    const btnOpenClose = document.getElementById("mc-ep-btn-openclose");
    const btnCurveType = document.getElementById("mc-ep-btn-curvetype");
    const btnAddDel = document.getElementById("mc-ep-btn-adddelpoint");
    const btnKfToggle = document.getElementById("mc-ep-btn-kf-toggle");
    const btnKfCurve = document.getElementById("mc-ep-btn-kf-curve");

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
        if (typeof window.mcOpenCurveEditor === "function") {
          const epPanel = document.getElementById("mc-editpoints-panel");
          if (epPanel) epPanel.classList.remove("open");
          window.mcOpenCurveEditor({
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
        const img = document.getElementById("mc-ep-img-openclose");
        if (img) img.src = liveShapeState.epIsClosed ? "./icons/mc_path_close.svg" : "./icons/mc_path_open.svg";
        applyPointsToLayer();
        renderCanvasOverlay();
      });
    }

    if (btnCurveType) {
      btnCurveType.addEventListener("click", () => {
        if (!liveShapeState.epPoints[liveShapeState.epActiveIdx]) return;
        const pt = liveShapeState.epPoints[liveShapeState.epActiveIdx];
        const img = document.getElementById("mc-ep-img-curvetype");
        if (pt.type === "curved") {
          pt.type = "corner";
          pt.in = null;
          pt.out = null;
          if (img) img.src = "./icons/mc_vertex_sharp.svg";
        } else {
          pt.type = "curved";
          const prev = liveShapeState.epPoints[(liveShapeState.epActiveIdx - 1 + liveShapeState.epPoints.length) % liveShapeState.epPoints.length];
          const next = liveShapeState.epPoints[(liveShapeState.epActiveIdx + 1) % liveShapeState.epPoints.length];
          const vx = (next.x - prev.x) * 0.25;
          const vy = (next.y - prev.y) * 0.25;
          pt.in = [pt.x - vx, pt.y - vy];
          pt.out = [pt.x + vx, pt.y + vy];
          if (img) img.src = "./icons/mc_vertex_curved.svg";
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

    const btnPrevContour = document.getElementById("mc-ep-btn-prev-contour");
    const btnNextContour = document.getElementById("mc-ep-btn-next-contour");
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

    const epTrackpad = document.getElementById("mc-ep-trackpad");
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
    registerUiAction('formatTimecodeMs', formatTimecodeMs);

  shared.openSubpanelRef.fn = openSubpanel;
  shared.closeSubpanelRef.fn = closeSubpanel;
}
