import { mcInternal, uiState, registerUiAction, isDockMode } from './ui-store.js';
import { closeLiveShape, closeEditPoints } from './live-shape.js';
import { origOnLayerSelected } from './inspector-effects.js';

  function updateDockLayout() {
    const isDock = isDockMode();
    const bottom = document.getElementById("mc-bottom-container");
    const tlView = document.getElementById("mc-timeline-view");
    const elemPanel = document.getElementById("mc-element-edit-panel");
    const subpanel = document.getElementById("mc-subpanel-container");
    const emptyState = document.getElementById("mc-dock-empty-state");
    const dockTabTitle = document.getElementById("mc-dock-tab-title");
    const dockBadge = document.getElementById("mc-dock-subpanel-badge");
    const dockBtnBack = document.getElementById("mc-dock-btn-back");
    const dockBtnClose = document.getElementById("mc-dock-btn-close");

    if (!bottom) return;

    if (isDock) {
      bottom.classList.add("mc-dock-active");
      if (tlView) tlView.style.display = "flex";

      const hasLayer = !!uiState.currentSelectedLayer;
      const isSubpanelOpen = subpanel && subpanel.classList.contains("open");
      const isLiveShapeOpen = document.getElementById("mc-liveshape-panel")?.classList.contains("open");
      const isEditPointsOpen = document.getElementById("mc-editpoints-panel")?.classList.contains("open");
      const isDrawingOpen = document.getElementById("mc-drawing-panel")?.style.display === "flex";

      if (hasLayer) {
        if (emptyState) emptyState.style.display = "none";
        if (dockBtnClose) dockBtnClose.style.display = "flex";
        if (dockTabTitle) dockTabTitle.textContent = uiState.currentSelectedLayer.label || uiState.currentSelectedLayer.id || "Layer";

        if (isSubpanelOpen || isLiveShapeOpen || isEditPointsOpen || isDrawingOpen) {
          if (elemPanel) elemPanel.style.display = "none";
          if (dockBtnBack) dockBtnBack.style.display = "flex";
        } else {
          if (elemPanel) elemPanel.style.display = "flex";
          if (dockBtnBack) dockBtnBack.style.display = "none";
          if (dockBadge) dockBadge.style.display = "none";
        }
      } else {
        if (emptyState) emptyState.style.display = "flex";
        if (elemPanel) elemPanel.style.display = "none";
        if (dockBtnBack) dockBtnBack.style.display = "none";
        if (dockBtnClose) dockBtnClose.style.display = "none";
        if (dockBadge) dockBadge.style.display = "none";
        if (dockTabTitle) dockTabTitle.textContent = "Inspector";
      }
    } else {
      bottom.classList.remove("mc-dock-active");
      if (emptyState) emptyState.style.display = "none";
      if (dockBtnBack) dockBtnBack.style.display = "none";
      if (dockBtnClose) dockBtnClose.style.display = "none";
      if (dockBadge) dockBadge.style.display = "none";
    }
  }

  function initDockSystem() {
    const splitter = document.getElementById("mc-dock-splitter");
    const bottom = document.getElementById("mc-bottom-container");
    const inspector = document.getElementById("mc-dock-inspector");
    const btnBack = document.getElementById("mc-dock-btn-back");
    const btnClose = document.getElementById("mc-dock-btn-close");

    if (btnBack) {
      btnBack.addEventListener("click", () => {
        if (window.mcCloseSubpanel) window.mcCloseSubpanel();
        if (typeof closeLiveShape === "function") closeLiveShape();
        if (typeof closeEditPoints === "function") closeEditPoints();
        updateDockLayout();
      });
    }

    if (btnClose) {
      btnClose.addEventListener("click", () => {
        const mcInternal = window.__MC_INTERNAL || {};
        if (mcInternal.deselectLayer) mcInternal.deselectLayer();
        uiState.currentSelectedLayer = null;
        if (typeof origOnLayerSelected === "function") origOnLayerSelected(null);
        const navDefault = document.getElementById("mc-navbar-default");
        const navElem = document.getElementById("mc-navbar-element");
        if (navDefault) navDefault.style.display = "flex";
        if (navElem) navElem.style.display = "none";
        updateDockLayout();
      });
    }

    if (splitter && bottom && inspector) {
      const savedWidth = localStorage.getItem("mc_dock_inspector_width");
      if (savedWidth) {
        const w = parseInt(savedWidth, 10);
        if (w >= 260 && w <= 850) {
          inspector.style.width = w + "px";
          bottom.style.setProperty("--mc-dock-width", w + "px");
        }
      }

      let isDragging = false;
      let startX = 0;
      let startWidth = 0;

      splitter.addEventListener("pointerdown", (e) => {
        if (window.innerWidth < 768) return;
        isDragging = true;
        startX = e.clientX;
        startWidth = inspector.offsetWidth;
        splitter.classList.add("dragging");
        try { splitter.setPointerCapture(e.pointerId); } catch (_) {}
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
        e.preventDefault();
      });

      splitter.addEventListener("pointermove", (e) => {
        if (!isDragging) return;
        const dx = startX - e.clientX;
        const containerWidth = bottom.offsetWidth;
        const minWidth = 260;
        const maxWidth = Math.min(containerWidth - 300, Math.floor(containerWidth * 0.65));
        const newWidth = Math.max(minWidth, Math.min(maxWidth, startWidth + dx));
        inspector.style.width = newWidth + "px";
        bottom.style.setProperty("--mc-dock-width", newWidth + "px");
      });

      const stopDrag = (e) => {
        if (!isDragging) return;
        isDragging = false;
        splitter.classList.remove("dragging");
        try { splitter.releasePointerCapture(e.pointerId); } catch (_) {}
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        localStorage.setItem("mc_dock_inspector_width", inspector.offsetWidth);
        const mcInternal = window.__MC_INTERNAL || {};
        if (mcInternal.fitCanvas) mcInternal.fitCanvas();
      };

      splitter.addEventListener("pointerup", stopDrag);
      splitter.addEventListener("pointercancel", stopDrag);
    }

    window.addEventListener("resize", () => {
      updateDockLayout();
    });

    updateDockLayout();
  }

registerUiAction('updateDockLayout', updateDockLayout);
export { isDockMode, updateDockLayout, initDockSystem };
