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

const byId = (id) => document.getElementById(id);

function on(id, type, handler) {
  const element = byId(id);
  if (element) element.addEventListener(type, handler);
  return element;
}

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function iconImage(file, alt) {
  const image = document.createElement('img');
  image.src = `./icons/${file}`;
  image.alt = alt;
  return image;
}

export function bindLayerEvents(shared) {
  const engine = window.__MC_INTERNAL || {};
  const formatTimecodeMs = (...args) => shared.formatTimecodeMsRef.fn(...args);
  const { defaultNavigationBar, elementNavigationBar, closeCopyPastePopup } = shared;
  const selected = () => uiState.currentSelectedLayer;

  let parentPopup = null;
  let subpanel = null;

  function refreshParentButton(layer) {
    const button = byId('mc-btn-elem-parent');
    if (!button) return;
    const parentName = layer?.parentId
      ? (layer.parentLayer?.label || layer.parentLayer?.id || layer.parentId)
      : '';
    button.classList.toggle('has-parent', Boolean(parentName));
    button.title = parentName ? `Parent: ${parentName}` : 'Parenting Layer';
  }

  function dismissParentPopup() {
    parentPopup?.remove();
    parentPopup = null;
  }

  function assignParent(engineNow, layer, parentId) {
    if (engineNow.setLayerParent) {
      engineNow.setLayerParent(layer, parentId);
    } else {
      layer.parentId = parentId;
      if (!parentId) layer.parentLayer = null;
      engineNow.resolveHierarchy?.();
      engineNow.isDirty = true;
      engineNow.renderEngine?.renderAt?.(engineNow.playheadTimeMs);
    }
    refreshParentButton(layer);
  }

  function createsCycle(engineNow, layer, candidate) {
    if (!layer || !candidate) return false;
    let cursor = candidate;
    for (let depth = 0; cursor && depth < 32; depth += 1) {
      if (cursor.id === layer.id) return true;
      if (!cursor.parentId) return false;
      const scene = engineNow.activeScene;
      cursor = cursor.parentLayer
        || scene?.layerById?.get(cursor.parentId)
        || scene?.layers?.find((item) => item.id === candidate.parentId)
        || null;
    }
    return false;
  }

  function parentKind(engineNow, layer) {
    if (layer.tag === 'nullobj') return ['mc_null.svg', '#00ffa8', 'Objek Null'];
    if (layer.tag === 'camera') return ['mc_camera_outline.svg', '#00c3ff', 'Kamera'];
    if (layer.tag === 'embedScene' || layer.tag === 'group' || engineNow.isGroup?.(layer)) {
      return ['mc_groupelements.svg', '#a370f7', 'Grup'];
    }
    if (layer.tag === 'text') return ['mc_edit_text.svg', '#ff9c00', 'Teks'];
    if (layer.tag === 'audio') return ['mc_audio.svg', '#5cdbd3', 'Audio'];
    if (layer.fillType === 'media' || layer.fillImage || layer.fillVideo) {
      return ['mc_add_imagevideo.svg', '#ff5c7c', 'Media'];
    }
    return ['mc_add_shape.svg', '#3366ff', ''];
  }

  function parentRow({ engineNow, layer, candidate }) {
    const isCurrent = layer.parentId === candidate.id;
    const blocked = candidate.id === layer.id || createsCycle(engineNow, layer, candidate);
    const [file, color, subtitle] = parentKind(engineNow, candidate);

    const row = make('div', [
      'mc-parent-item',
      isCurrent ? 'selected' : '',
      blocked ? 'disabled' : '',
    ].filter(Boolean).join(' '));
    row.dataset.layerId = candidate.id;

    const tag = make('div', 'mc-parent-tag-color');
    tag.style.background = color;
    const iconBox = make('div', 'mc-parent-icon');
    iconBox.appendChild(iconImage(file, candidate.tag));

    const labels = make('div', 'mc-parent-labels');
    labels.appendChild(make('span', 'mc-parent-label', candidate.label || candidate.id || 'Layer'));
    if (subtitle) labels.appendChild(make('span', 'mc-parent-sublabel', subtitle));

    const endMark = make('div', 'mc-parent-end-icon');
    if (!isCurrent) endMark.style.display = 'none';
    endMark.appendChild(iconImage('mc_parent_of_layer.svg', 'Parent'));

    row.append(
      make('div', 'mc-parent-select-view'),
      tag,
      iconBox,
      labels,
      endMark,
      make('div', 'mc-parent-disable-view'),
    );

    if (!blocked) {
      row.addEventListener('click', () => {
        dismissParentPopup();
        assignParent(engineNow, layer, candidate.id);
      });
    }
    return row;
  }

  function openParentPicker(anchor) {
    dismissParentPopup();
    const layer = selected();
    if (!layer) return;

    const engineNow = window.__MC_INTERNAL || {};
    const layers = engineNow.activeScene?.layers || [];
    const noneSelected = !layer.parentId;

    const popup = make('div', 'mc-parent-popup');
    popup.id = 'mc-parent-popup';
    const card = make('div', 'mc-parent-card');

    const noneRow = make('div', `mc-parent-none${noneSelected ? ' selected' : ''}`);
    noneRow.id = 'mc-parent-item-none';
    const noneIcon = make('div', 'mc-parent-none-icon');
    noneIcon.appendChild(iconImage('mc_none_circle.svg', 'None'));
    const noneLabels = make('div', 'mc-parent-labels');
    noneLabels.appendChild(make('span', 'mc-parent-none-label', 'Tidak ada'));
    const noneMark = make('div', 'mc-parent-end-icon');
    if (!noneSelected) noneMark.style.display = 'none';
    noneMark.appendChild(iconImage('mc_parent_of_layer.svg', 'Selected'));
    noneRow.append(make('div', 'mc-parent-select-view'), noneIcon, noneLabels, noneMark);
    noneRow.addEventListener('click', () => {
      dismissParentPopup();
      assignParent(engineNow, layer, '');
    });

    const list = make('div', 'mc-parent-list');
    list.id = 'mc-parent-layer-list';
    for (const candidate of [...layers].reverse()) {
      list.appendChild(parentRow({ engineNow, layer, candidate }));
    }

    card.append(noneRow, make('div', 'mc-parent-divider'), list);
    popup.appendChild(card);
    document.body.appendChild(popup);
    parentPopup = popup;

    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      popup.style.top = `${rect.bottom + 6}px`;
      popup.style.left = `${Math.max(8, rect.right - 260)}px`;
    }

    const dismissOnOutside = (event) => {
      if (popup.contains(event.target) || event.target === anchor || anchor?.contains(event.target)) return;
      dismissParentPopup();
      document.removeEventListener('pointerdown', dismissOnOutside);
    };
    setTimeout(() => document.addEventListener('pointerdown', dismissOnOutside), 20);
  }

  function bindLayerHeader() {
    const titleInput = byId('mc-elem-title');
    if (titleInput) {
      const saveTitle = () => {
        const layer = selected();
        const title = titleInput.value.trim();
        if (!layer || !title) return;
        layer.label = title;
        engine.isDirty = true;
        engine.renderTimeline?.();
        engine.scheduleProjectSave?.();
      };
      titleInput.addEventListener('change', saveTitle);
      titleInput.addEventListener('blur', saveTitle);
      titleInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') titleInput.blur();
      });
    }

    on('mc-btn-elem-back', 'click', () => engine.deselectLayer?.());

    const parentButton = byId('mc-btn-elem-parent');
    parentButton?.addEventListener('click', (event) => {
      event.stopPropagation();
      if (selected()) openParentPicker(parentButton);
    });

    on('mc-btn-elem-delete', 'click', () => {
      if (!selected() || !engine.removeLayer) return;
      engine.removeLayer(selected());
      engine.deselectLayer?.();
    });

    bindOverflowMenu();
  }

  function overflowEntries(layer) {
    const entries = [];
    if (engine.isGroup?.(layer)) {
      entries.push(
        {
          label: 'Edit Isi Grup',
          file: 'mc_groupelements.svg',
          run: () => engine.enterGroup?.(layer),
        },
        {
          label: 'Buka Grup (Ungroup)',
          file: 'mc_exclude_group.svg',
          run: () => engine.ungroupLayer?.(layer),
        },
      );
    }
    entries.push(
      {
        label: 'Duplikat Layer',
        file: 'mc_layer_copy_paste_menu.svg',
        run: () => engine.duplicateLayers?.(layer),
      },
      {
        label: 'Hapus Layer',
        file: 'mc_delete.svg',
        danger: true,
        run: () => {
          engine.removeLayer?.(layer);
          engine.deselectLayer?.();
          uiState.currentSelectedLayer = null;
        },
      },
    );
    return entries;
  }

  function bindOverflowMenu() {
    const overflowButton = byId('mc-btn-elem-overflow');
    overflowButton?.addEventListener('click', () => {
      const layer = selected();
      if (!layer) return;
      const existing = byId('mc-layer-overflow-menu');
      if (existing) {
        existing.remove();
        return;
      }

      const menu = make('div');
      menu.id = 'mc-layer-overflow-menu';
      menu.style.cssText = 'position:absolute;top:46px;right:10px;background:#1a1d26;border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,0.6);z-index:999;display:flex;flex-direction:column;gap:4px;min-width:160px;';

      for (const entry of overflowEntries(layer)) {
        const button = make('button');
        button.type = 'button';
        button.style.cssText = `background:transparent;border:0;color:${entry.danger ? '#ff5252' : '#ffffff'};padding:8px 12px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;border-radius:6px;cursor:pointer;text-align:left;width:100%;`;
        const image = iconImage(entry.file, '');
        image.style.cssText = `width:16px;height:16px;filter:${entry.danger ? 'none' : 'brightness(0) invert(1)'}`;
        button.append(image, make('span', '', entry.label));
        button.addEventListener('click', () => {
          menu.remove();
          entry.run();
        });
        menu.appendChild(button);
      }

      document.body.appendChild(menu);
      const dismissOnOutside = (event) => {
        if (menu.contains(event.target) || event.target === overflowButton || overflowButton.contains(event.target)) return;
        menu.remove();
        document.removeEventListener('pointerdown', dismissOnOutside);
      };
      setTimeout(() => document.addEventListener('pointerdown', dismissOnOutside), 20);
    });
  }

  function createSubpanel() {
    const elementPanel = byId('mc-element-edit-panel');
    const container = byId('mc-subpanel-container');
    const content = byId('mc-subpanel-content');
    const settingBar = byId('mc-navbar-setting');
    const settingTitle = byId('mc-setting-title');

    function syncDockBadge(title) {
      if (typeof updateDockLayout !== 'function') return;
      const badge = byId('mc-dock-subpanel-badge');
      if (badge) {
        if (title) badge.textContent = ` › ${title}`;
        badge.style.display = title ? 'inline-block' : 'none';
      }
      updateDockLayout();
    }

    function open(title, render) {
      const layer = selected();
      if (!layer) return;
      if (elementPanel) elementPanel.style.display = 'none';
      if (elementNavigationBar) elementNavigationBar.style.display = 'none';
      if (defaultNavigationBar) defaultNavigationBar.style.display = 'none';
      if (settingBar) {
        settingBar.style.display = 'flex';
        if (settingTitle) settingTitle.textContent = title;
      }
      if (container) {
        container.classList.add('open');
        if (content) {
          content.innerHTML = '';
          render(content, layer);
        }
      }
      syncDockBadge(title);
    }

    function close() {
      container?.classList.remove('open');
      if (settingBar) settingBar.style.display = 'none';
      if (selected()) {
        if (elementNavigationBar) elementNavigationBar.style.display = 'flex';
        if (elementPanel) elementPanel.style.display = 'flex';
      } else if (defaultNavigationBar) {
        defaultNavigationBar.style.display = 'flex';
      }
      syncDockBadge('');
    }

    on('mc-btn-setting-back', 'click', close);
    window.closeSubpanel = close;
    return { open, close, container };
  }

  function handleEscape() {
    if (shared.getActiveCopyPastePopup()) {
      closeCopyPastePopup();
      return;
    }
    if (parentPopup) {
      dismissParentPopup();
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
    if (subpanel.container?.classList.contains('open')) {
      subpanel.close();
      return;
    }
    if (uiState.isAddPopupOpen) {
      closeAddPopup();
      return;
    }
    const effectSheet = byId('mc-effect-picker-sheet');
    if (effectSheet) {
      effectSheet.remove();
      return;
    }
    if (typeof window.closeMoveTransform === 'function') window.closeMoveTransform();
    engine.deselectLayer?.();
    uiState.currentSelectedLayer = null;
  }

  function deleteSelectedFromKeyboard(event) {
    const debugId = engine.renderEngine?.debugSelectedLayerId;
    const target = selected()
      || (debugId && engine.activeScene?.layers?.find((layer) => layer.id === debugId));
    if (!target || !engine.removeLayer) return;
    event.preventDefault();
    engine.removeLayer(target);
    engine.deselectLayer?.();
    uiState.currentSelectedLayer = null;
  }

  function bindKeyboard() {
    window.addEventListener('keydown', (event) => {
      const active = document.activeElement;
      const tag = active?.tagName.toLowerCase() || '';
      const editingText = tag === 'input' || tag === 'textarea' || Boolean(active?.isContentEditable);

      if (event.key === 'Escape') {
        if (editingText) active.blur();
        else handleEscape();
        return;
      }
      if ((event.key === 'Backspace' || event.key === 'Delete') && !editingText) {
        deleteSelectedFromKeyboard(event);
      }
    });
  }

  function bindInspectorGrid() {
    const panels = [
      ['mc-btn-speed', 'Kecepatan & Retiming', renderSpeedControl],
      ['mc-btn-audio', 'Volume & Audio', renderAudioVolume],
      ['mc-btn-bordershadow', 'Batas & Bayangan', renderBorderShadow],
      ['mc-btn-movetransform', 'Move & Transform', renderMoveTransform],
      ['mc-btn-effects', 'Efek', renderEffects],
      ['mc-btn-colorfill', 'Warna & Isi', renderColorFill],
      ['mc-btn-blendopacity', 'Blending & Opasitas', renderBlendingOpacity],
    ];
    for (const [id, title, render] of panels) {
      on(id, 'click', () => subpanel.open(title, render));
    }

    on('mc-btn-trim-left', 'click', () => engine.trimLayerSide?.('l', selected()));
    on('mc-btn-split', 'click', () => engine.splitLayersAtPlayhead?.(selected()));
    on('mc-btn-trim-right', 'click', () => engine.trimLayerSide?.('r', selected()));

    on('mc-btn-camera', 'click', () => {
      if (selected()) subpanel.open('Opsi Kamera', renderCameraOptions);
    });

    on('mc-btn-editcontext', 'click', () => {
      const layer = selected();
      if (!layer) return;
      if (layer.tag === 'camera') subpanel.open('Opsi Kamera', renderCameraOptions);
      else if (engine.isGroup?.(layer)) engine.enterGroup?.(layer);
      else if (layer.tag === 'text') openTextEditor(layer);
      else if (layer.path || layer.points || layer.tag === 'drawing' || layer.tag === 'vector') openEditPoints(layer);
      else openLiveShape(layer);
    });
  }

  function bindShapeBar() {
    on('mc-btn-liveshape-back', 'click', () => closeLiveShape(true));

    const toggles = [
      {
        buttonId: 'mc-btn-liveshape-aspect',
        imageId: 'mc-img-liveshape-aspect',
        stateKey: 'isShapeRatioLocked',
        onFile: 'mc_shape_aspect_lock.svg',
        offFile: 'mc_shape_aspect_unlock.svg',
      },
      {
        buttonId: 'mc-btn-liveshape-center',
        imageId: 'mc-img-liveshape-center',
        stateKey: 'isShapeFromCenter',
        onFile: 'mc_shape_size_from_center.svg',
        offFile: 'mc_shape_size_from_corner.svg',
      },
    ];

    for (const toggle of toggles) {
      const button = byId(toggle.buttonId);
      button?.addEventListener('click', () => {
        liveShapeState[toggle.stateKey] = !liveShapeState[toggle.stateKey];
        button.classList.toggle('active', liveShapeState[toggle.stateKey]);
        const image = byId(toggle.imageId);
        if (image) image.src = `./icons/${liveShapeState[toggle.stateKey] ? toggle.onFile : toggle.offFile}`;
      });
    }
  }

  function refreshPointView() {
    applyPointsToLayer();
    renderCanvasOverlay();
  }

  function bindPointModes() {
    const pointModeButton = byId('mc-btn-mode-points');
    const keyframeModeButton = byId('mc-btn-mode-keyframes');
    if (!pointModeButton || !keyframeModeButton) return;

    const pointTools = ['mc-ep-btn-openclose', 'mc-ep-btn-curvetype', 'mc-ep-btn-adddelpoint']
      .map(byId).filter(Boolean);
    const keyframeTools = ['mc-ep-btn-kf-toggle', 'mc-ep-btn-kf-curve']
      .map(byId).filter(Boolean);

    const setMode = (keyframeMode) => {
      liveShapeState.isEditPointsKeyframeMode = keyframeMode;
      keyframeModeButton.classList.toggle('active', keyframeMode);
      pointModeButton.classList.toggle('active', !keyframeMode);
      for (const tool of pointTools) tool.style.display = keyframeMode ? 'none' : 'flex';
      for (const tool of keyframeTools) tool.style.display = keyframeMode ? 'flex' : 'none';
    };

    pointModeButton.addEventListener('click', () => setMode(false));
    keyframeModeButton.addEventListener('click', () => setMode(true));
  }

  function togglePointCurve() {
    const point = liveShapeState.editPoints[liveShapeState.activeEditPointIndex];
    if (!point) return;
    const image = byId('mc-ep-img-curvetype');

    if (point.type === 'curved') {
      point.type = 'corner';
      point.in = null;
      point.out = null;
      if (image) image.src = './icons/mc_vertex_sharp.svg';
    } else {
      const points = liveShapeState.editPoints;
      const index = liveShapeState.activeEditPointIndex;
      const previous = points[(index - 1 + points.length) % points.length];
      const next = points[(index + 1) % points.length];
      const reachX = (next.x - previous.x) * 0.25;
      const reachY = (next.y - previous.y) * 0.25;
      point.type = 'curved';
      point.in = [point.x - reachX, point.y - reachY];
      point.out = [point.x + reachX, point.y + reachY];
      if (image) image.src = './icons/mc_vertex_curved.svg';
    }
    refreshPointView();
  }

  function addOrRemovePoint() {
    const points = liveShapeState.editPoints;
    const index = liveShapeState.activeEditPointIndex;
    if (points.length > 3) {
      points.splice(index, 1);
      liveShapeState.activeEditPointIndex = Math.max(0, index - 1);
    } else {
      const current = points[index];
      const next = points[(index + 1) % points.length];
      points.splice(index + 1, 0, {
        x: Math.round((current.x + next.x) / 2),
        y: Math.round((current.y + next.y) / 2),
        type: 'corner',
        in: null,
        out: null,
      });
      liveShapeState.activeEditPointIndex = index + 1;
    }
    applyPointsToLayer();
    updateEditPointsUI();
    renderCanvasOverlay();
  }

  function moveActivePoint(step) {
    const count = liveShapeState.editPoints.length;
    if (!count) return;
    liveShapeState.activeEditPointIndex = (liveShapeState.activeEditPointIndex + step + count) % count;
    updateEditPointsUI();
    renderCanvasOverlay();
  }

  function bindPointTrackpad() {
    const pad = byId('mc-ep-trackpad');
    pad?.addEventListener('pointerdown', (event) => {
      pad.setPointerCapture(event.pointerId);
      let lastX = event.clientX;
      let lastY = event.clientY;

      const drag = (moveEvent) => {
        const deltaX = (moveEvent.clientX - lastX) * 1.5;
        const deltaY = (moveEvent.clientY - lastY) * 1.5;
        lastX = moveEvent.clientX;
        lastY = moveEvent.clientY;
        const point = liveShapeState.editPoints[liveShapeState.activeEditPointIndex];
        if (!point) return;
        point.x += deltaX;
        point.y += deltaY;
        if (point.in) {
          point.in[0] += deltaX;
          point.in[1] += deltaY;
        }
        if (point.out) {
          point.out[0] += deltaX;
          point.out[1] += deltaY;
        }
        refreshPointView();
      };

      const finish = () => {
        pad.removeEventListener('pointermove', drag);
        pad.removeEventListener('pointerup', finish);
        pad.removeEventListener('pointercancel', finish);
      };

      pad.addEventListener('pointermove', drag);
      pad.addEventListener('pointerup', finish);
      pad.addEventListener('pointercancel', finish);
    });
  }

  function bindPointEditor() {
    on('mc-btn-editpoints-back', 'click', () => closeEditPoints(true));
    on('mc-ep-btn-back', 'click', () => closeEditPoints(true));
    bindPointModes();

    on('mc-ep-btn-kf-curve', 'click', () => {
      if (typeof window.openAnimationCurvePanel !== 'function') return;
      const panel = byId('mc-editpoints-panel');
      panel?.classList.remove('open');
      window.openAnimationCurvePanel({
        prop: 'points',
        layer: liveShapeState.activeEditPointsLayer,
        title: 'Edit Poin',
        onBack: () => panel?.classList.add('open'),
      });
    });

    on('mc-ep-btn-openclose', 'click', () => {
      liveShapeState.isEditPathClosed = !liveShapeState.isEditPathClosed;
      const image = byId('mc-ep-img-openclose');
      if (image) {
        image.src = liveShapeState.isEditPathClosed
          ? './icons/mc_path_close.svg'
          : './icons/mc_path_open.svg';
      }
      refreshPointView();
    });

    on('mc-ep-btn-curvetype', 'click', togglePointCurve);
    on('mc-ep-btn-adddelpoint', 'click', addOrRemovePoint);
    on('mc-ep-btn-prev-contour', 'click', () => moveActivePoint(-1));
    on('mc-ep-btn-next-contour', 'click', () => moveActivePoint(1));
    bindPointTrackpad();
  }

  subpanel = createSubpanel();
  bindLayerHeader();
  bindKeyboard();
  bindInspectorGrid();
  bindShapeBar();
  bindPointEditor();

  registerUiAction('openSubpanel', subpanel.open);
  registerUiAction('closeSubpanel', subpanel.close);
  registerUiAction('formatTimecodeMs', formatTimecodeMs);
  shared.openSubpanelRef.fn = subpanel.open;
  shared.closeSubpanelRef.fn = subpanel.close;
}
