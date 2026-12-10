import { onReady } from './ui-store.js';
import { setupDom } from './mobile-dom.js';
import { addTextLayer } from './mobile-add-popup.js';
import { bindPlaybarEvents } from './mobile-events-playbar.js';
import { bindLayerEvents } from './mobile-events-layer.js';
import { openLiveShape, closeLiveShape, openEditPoints, closeEditPoints } from './live-shape.js';
import { openTextEditor, closeTextEditor, initTextEditorEvents } from './text-editor.js';
import { setupHomeScreen, checkInitialRoute } from './home-screen.js';
import { openAnimationCurvePanel, closeAnimationCurvePanel } from './curve-editor.js';
import { initLayerSelectionHook } from './inspector-effects.js';


  const _origGetElementById = document.getElementById.bind(document);
  document.getElementById = function(id) {
    if (id === "buttonEditCamera") return _origGetElementById("am-btn-camera");
    if (id === "addCameraObject") return _origGetElementById("addCameraObject") || _origGetElementById("am-add-camera-btn");
    return _origGetElementById(id);
  };


function bindEvents() {
  const shared = {
    openSubpanelRef: { fn: () => {} },
    closeSubpanelRef: { fn: () => {} },
    formatAmTimeRef: { fn: () => "00:00.00" }
  };
  const openSubpanel = (...a) => shared.openSubpanelRef.fn(...a);
  const closeSubpanel = (...a) => shared.closeSubpanelRef.fn(...a);
  shared.openSubpanel = openSubpanel;
  shared.closeSubpanel = closeSubpanel;
  bindPlaybarEvents(shared);
  bindLayerEvents(shared);
}

export function initMobileUi() {
  initLayerSelectionHook();
  onReady(() => {
    setupDom();
    setupHomeScreen();
    bindEvents();
    initTextEditorEvents();
    checkInitialRoute();
  });
  window.omOpenCurveEditor = openAnimationCurvePanel;
  window.omCloseCurveEditor = closeAnimationCurvePanel;
  window.omOpenLiveShape = openLiveShape;
  window.omCloseLiveShape = closeLiveShape;
  window.omOpenEditPoints = openEditPoints;
  window.omCloseEditPoints = closeEditPoints;
  window.omOpenTextEditor = openTextEditor;
  window.omCloseTextEditor = closeTextEditor;
  window.omAddTextLayer = addTextLayer;
  window.addEventListener("popstate", checkInitialRoute);
}
