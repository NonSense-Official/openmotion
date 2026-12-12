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
import { layerTypeFlags } from '../shared/layer-type-flags.js';

export let previousOnLayerSelected = null;

function setDisplay(element, display) {
  if (element) element.style.display = display;
}

function setEnabledLook(element, enabled) {
  if (!element) return;
  element.style.opacity = enabled ? '1' : '0.3';
  element.style.pointerEvents = enabled ? 'auto' : 'none';
}

// The gain button is only live when the layer carries audio, or when
// its gain is keyframed (more than one keyframe) so the keyframes stay
// editable on a layer without audio. Otherwise it is dimmed and
// disabled, matching the reference element panel.
function layerCarriesAudio(layer, app) {
  if (!layer) return false;
  if (layer.tag === 'audio' || layer.tag === 'video') return true;
  if (layer.fillVideo) return true;
  const mediaRef = layer.fillImage || layer.src;
  const media = app?.activeScene?.media;
  if (mediaRef && Array.isArray(media)) {
    const entry = media.find((item) => item.uri === mediaRef || item.url === mediaRef);
    if (entry && /^(video|audio)\//.test(entry.type || '')) return true;
  }
  const inner = layer.scene?.layers || layer.layers || layer.children;
  if (Array.isArray(inner)) return inner.some((child) => layerCarriesAudio(child, app));
  return false;
}

function gainButtonLive(layer, app) {
  if (layerCarriesAudio(layer, app)) return true;
  const frames = layer?.gain?.kfs;
  return Array.isArray(frames) && frames.length > 1;
}

// Unsupported panel buttons stay in the grid as invisible placeholders
// (the reference panel uses INVISIBLE, not GONE), so the remaining
// buttons keep their positions for every layer type.
function setPanelButtonShown(element, shown) {
  if (!element) return;
  element.style.display = 'flex';
  element.style.visibility = shown ? 'visible' : 'hidden';
  element.style.pointerEvents = shown ? 'auto' : 'none';
  element.style.opacity = '1';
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
      const flags = layerTypeFlags(layer);
      const grid = document.querySelector('.mc-panel-grid');
      setDisplay(grid, 'grid');
      // Reference layout: Color & Fill / Border & Shadow / Blending &
      // Opacity on the first row, Move & Transform / type-specific
      // edit / Effects on the second. A null object has no
      // type-specific button, and its constraints are rewired so Move
      // & Transform and Effects split the second row between them
      // instead of leaving an empty middle cell.
      const nullObject = layer.tag === 'nullobj';
      if (grid) grid.style.gridTemplateColumns = nullObject ? 'repeat(6, minmax(0, 1fr))' : '';
      const place = (element, area) => {
        if (element) element.style.gridArea = area;
      };
      place(parts.colorButton, nullObject ? '1 / 1 / 2 / 3' : '1 / 1');
      place(parts.borderButton, nullObject ? '1 / 3 / 2 / 5' : '1 / 2');
      place(byId('mc-btn-blendopacity'), nullObject ? '1 / 5 / 2 / 7' : '1 / 3');
      place(byId('mc-btn-movetransform'), nullObject ? '2 / 1 / 3 / 4' : '2 / 1');
      place(byId('mc-btn-effects'), nullObject ? '2 / 4 / 3 / 7' : '2 / 3');
      setPanelButtonShown(parts.colorButton, flags.hasFill);
      setPanelButtonShown(parts.borderButton, flags.hasBorderAndShadow);
      setPanelButtonShown(
        byId('mc-btn-blendopacity'),
        flags.hasBlendingMode || flags.hasOpacity,
      );
      setPanelButtonShown(byId('mc-btn-movetransform'), flags.hasTransform);
      setPanelButtonShown(byId('mc-btn-effects'), flags.hasVisualEffects);
      // The type-specific edit button: camera layers get the camera
      // button in its place, audio and null objects get neither.
      const hasEditContext = !camera && layer.tag !== 'audio' && layer.tag !== 'nullobj';
      setPanelButtonShown(parts.contextButton, hasEditContext);
      // Camera and edit-context share one grid cell, like the
      // type-specific buttons sharing one slot in the reference panel.
      place(parts.cameraButton, nullObject ? '2 / 3 / 3 / 5' : '2 / 2');
      place(parts.contextButton, nullObject ? '2 / 3 / 3 / 5' : '2 / 2');
      setPanelButtonShown(parts.cameraButton, camera);
      const gainLive = gainButtonLive(layer, app);
      setEnabledLook(byId('mc-btn-audio'), gainLive);
      const gainIcon = byId('mc-btn-audio')?.querySelector('img');
      if (gainIcon) {
        gainIcon.src = layerCarriesAudio(layer, app)
          ? './icons/icon-029.svg'
          : './icons/icon-102.svg';
      }
      setDisplay(parts.defaultBar, 'none');
      setDisplay(parts.elementBar, 'flex');
      const titleField = byId('mc-elem-title');
      if (titleField) titleField.value = layer.label || layer.id || 'Layer';
      updateParentButtonState(layer);
      setDisplay(parts.timeline, isDockMode() ? 'flex' : 'none');
      setDisplay(parts.elementPanel, 'flex');

      if (parts.contextLabel && parts.contextIcon) {
        // Type-specific button labels from the reference panel: a
        // linked scene reads Element Properties instead of Edit
        // Group, a freeform shape reads Edit Points, a live shape
        // reads Edit Shape, and a drawing reads Edit Drawing.
        const linkedScene = Boolean(
          layer.linkedSceneUUID || layer.linkedSceneId || layer.linkedScene,
        );
        const contexts = [
          [Boolean(app.isGroup?.(layer)) && linkedScene, 'Element Properties', './icons/icon-080.svg'],
          [Boolean(app.isGroup?.(layer)), 'Edit Group', './icons/icon-080.svg'],
          [layer.tag === 'text', 'Edit Text', './icons/icon-063.svg'],
          [layer.tag === 'drawing', 'Edit Drawing', './icons/icon-065.svg'],
          [Boolean(layer.path || layer.points || layer.tag === 'vector'), 'Edit Points', './icons/icon-065.svg'],
          [true, 'Edit Shape', './icons/icon-013.svg'],
        ];
        const [, label, icon] = contexts.find(([matches]) => matches);
        parts.contextLabel.textContent = label;
        parts.contextIcon.src = icon;
      }
    } else {
      const grid = document.querySelector('.mc-panel-grid');
      setDisplay(grid, 'grid');
      if (grid) grid.style.gridTemplateColumns = '';
      const areas = {
        'mc-btn-colorfill': '1 / 1',
        'mc-btn-bordershadow': '1 / 2',
        'mc-btn-blendopacity': '1 / 3',
        'mc-btn-movetransform': '2 / 1',
        'mc-btn-effects': '2 / 3',
        'mc-btn-editcontext': '2 / 2',
      };
      for (const [id, area] of Object.entries(areas)) {
        const element = byId(id);
        if (element) element.style.gridArea = area;
        setPanelButtonShown(element, true);
      }
      if (parts.cameraButton) parts.cameraButton.style.gridArea = '2 / 2';
      setPanelButtonShown(parts.cameraButton, false);
      setEnabledLook(byId('mc-btn-audio'), true);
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
