import {
  uiState,
  callUiAction,
  getUiAction,
  isDockMode,
  updateParentButtonState,
} from '../shared/ui-store.js';
import {
  liveShapeState,
  closeLiveShape,
  closeEditPoints,
  removeEditPointsCanvasOverlay,
} from '../editor/live-shape.js';
import { closeTextPopups, closeTextEditor, getActiveTextEditorLayer } from '../editor/text-editor.js';
import { appState } from './inspector-effects-model.js';

export let previousOnLayerSelected = null;

function setDisplay(element, display) {
  if (element) element.style.display = display;
}

function setEnabledLook(element, enabled) {
  if (!element) return;
  element.style.opacity = enabled ? '1' : '0.3';
  element.style.pointerEvents = enabled ? 'auto' : 'none';
}

export function initLayerSelectionHook() {
  previousOnLayerSelected = window.mcOnLayerSelected;
  window.mcOnLayerSelected = (layer) => {
    const app = appState();
    if (app.selectedLayerIds?.size > 0) return;

    if (liveShapeState.activeLiveShapeLayer && liveShapeState.activeLiveShapeLayer !== layer) closeLiveShape(false);
    if (liveShapeState.activeEditPointsLayer && liveShapeState.activeEditPointsLayer !== layer) closeEditPoints(false);
    const editingText = getActiveTextEditorLayer();
    if (editingText && editingText !== layer) closeTextEditor(false);

    uiState.currentSelectedLayer = layer;
    if (typeof previousOnLayerSelected === 'function') previousOnLayerSelected(layer);

    const byId = (id) => document.getElementById(id);
    const parts = {
      defaultBar: byId('mc-navbar-default'),
      elementBar: byId('mc-navbar-element'),
      timeline: byId('mc-timeline-view'),
      elementPanel: byId('mc-element-edit-panel'),
      contextLabel: byId('mc-context-text'),
      contextIcon: byId('mc-context-icon'),
      cameraButton: byId('mc-btn-camera'),
      contextButton: byId('mc-btn-editcontext'),
      colorButton: byId('mc-btn-colorfill'),
      borderButton: byId('mc-btn-bordershadow'),
    };
    setDisplay(byId('mc-navbar-liveshape'), 'none');
    setDisplay(byId('mc-navbar-editpoints'), 'none');
    setDisplay(byId('mc-navbar-textedit'), 'none');

    if (layer) {
      const camera = layer.tag === 'camera';
      const audio = layer.tag === 'audio';
      const nullObject = layer.tag === 'nullobj';
      const media = layer.fillType === 'media' || layer.fillImage || layer.fillVideo;
      setDisplay(document.querySelector('.mc-panel-grid'), audio ? 'none' : 'grid');
      for (const id of ['mc-btn-colorfill', 'mc-btn-bordershadow', 'mc-btn-blendopacity']) {
        setDisplay(byId(id), nullObject ? 'none' : 'flex');
      }
      setDisplay(byId('mc-btn-editcontext'), nullObject || media ? 'none' : 'flex');
      setDisplay(parts.cameraButton, camera ? 'flex' : 'none');
      setDisplay(parts.contextButton, camera ? 'none' : 'flex');
      setEnabledLook(parts.colorButton, !camera);
      setEnabledLook(parts.borderButton, !camera);
      setDisplay(parts.defaultBar, 'none');
      setDisplay(parts.elementBar, 'flex');
      const titleField = byId('mc-elem-title');
      if (titleField) titleField.value = layer.label || layer.id || 'Layer';
      updateParentButtonState(layer);
      setDisplay(parts.timeline, isDockMode() ? 'flex' : 'none');
      setDisplay(parts.elementPanel, 'flex');

      if (parts.contextLabel && parts.contextIcon) {
        const contexts = [
          [Boolean(app.isGroup?.(layer)), 'Edit Group', './icons/icon-080.svg'],
          [layer.tag === 'text', 'Edit Text', './icons/icon-063.svg'],
          [Boolean(layer.path || layer.points || layer.tag === 'drawing' || layer.tag === 'vector'), 'Edit Point', './icons/icon-065.svg'],
          [true, 'Edit Shape', './icons/icon-013.svg'],
        ];
        const [, label, icon] = contexts.find(([matches]) => matches);
        parts.contextLabel.textContent = label;
        parts.contextIcon.src = icon;
      }
    } else {
      setDisplay(document.querySelector('.mc-panel-grid'), 'grid');
      for (const id of ['mc-btn-colorfill', 'mc-btn-bordershadow', 'mc-btn-blendopacity', 'mc-btn-editcontext']) {
        setDisplay(byId(id), 'flex');
      }
      setDisplay(parts.cameraButton, 'none');
      setDisplay(parts.contextButton, 'flex');
      setEnabledLook(parts.colorButton, true);
      setEnabledLook(parts.borderButton, true);
      setDisplay(parts.defaultBar, 'flex');
      setDisplay(parts.elementBar, 'none');
      setDisplay(byId('mc-navbar-setting'), 'none');
      setDisplay(parts.timeline, 'flex');
      setDisplay(parts.elementPanel, 'none');
      byId('mc-subpanel-container')?.classList.remove('open');
      byId('mc-liveshape-panel')?.classList.remove('open');
      byId('mc-editpoints-panel')?.classList.remove('open');
      setDisplay(byId('mc-text-edit-bar'), 'none');
      if (typeof closeTextPopups === 'function') closeTextPopups();
      removeEditPointsCanvasOverlay();
    }

    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
    // Last, so an open subpanel re-rendering for the new layer is not
    // undone by the element panel/bar display changes above.
    window.dispatchEvent(new CustomEvent('mc-layer-selected', { detail: { layer } }));
  };
}
