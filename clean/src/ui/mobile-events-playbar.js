import { mcInternal, uiState, registerUiAction, callUiAction } from './ui-store.js';
import { escapeHtml } from './dom-formatting.js';
import { updateDockLayout, isDockMode } from './mobile-dock.js';
import { renderAddShapes, renderAddObjects, renderAddMedia, renderAddAudio, openAddPopup, closeAddPopup } from './mobile-add-popup.js';
import { openDrawingMode } from './drawing.js';
import { openProjectSettings } from './project-settings.js';
import { openExportSheet } from './export-sheet.js';
import { openTextEditor } from './text-editor.js';
import { loadHomeProjects, updateTabIndicator } from './home-screen.js';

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

export function bindPlaybarEvents(shared) {
  const { formatTimecodeMsRef } = shared;
  const engine = window.__MC_INTERNAL || {};
  const sceneLayers = () => engine.activeScene?.layers || [];

  let copyPastePopup = null;
  let defaultNavigationBar = null;
  let elementNavigationBar = null;

  function toggleBookmarkAtPlayhead() {
    if (engine.toggleBookmark) engine.toggleBookmark();
    else engine.addBookmark?.(engine.playheadTimeMs);
  }

  function bindTransport() {
    const playIcon = byId('mc-play-icon');
    const showPlayState = (playing) => {
      const isPlaying = playing !== undefined ? playing : engine.isPlaying;
      if (playIcon) playIcon.src = `./icons/${isPlaying ? 'mc_pause.svg' : 'mc_play.svg'}`;
    };

    on('mc-btn-play', 'click', () => {
      engine.togglePlay?.();
      showPlayState();
    });
    window.mcOnPlayStateChanged = showPlayState;

    const stepOrJump = (direction, jumpName) => (event) => {
      if (event.shiftKey || event.altKey) engine.stepFrame?.(direction);
      else if (engine[jumpName]) engine[jumpName](uiState.currentSelectedLayer);
      else engine.stepFrame?.(direction);
    };
    on('mc-btn-prevframe', 'click', stepOrJump(-1, 'jumpPrevKeyframeOrBookmark'));
    on('mc-btn-nextframe', 'click', stepOrJump(1, 'jumpNextKeyframeOrBookmark'));

    on('mc-btn-undo', 'click', () => engine.undoScene?.());
    on('mc-btn-redo', 'click', () => engine.redoScene?.());
    on('mc-btn-bookmark', 'click', toggleBookmarkAtPlayhead);
    on('mc-nav-timecode', 'click', toggleBookmarkAtPlayhead);
    on('mc-infobar-time-pill', 'click', toggleBookmarkAtPlayhead);
  }

  function startLevelMeter() {
    const canvas = byId('mc-level-meter-view');
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    let displayedLevel = 0;
    let peakLevel = 0;

    const audibleLevel = () => {
      if (!engine.isPlaying) return 0;
      const hasAudio = sceneLayers().some(
        (layer) => layer.tag === 'audio' || layer.tag === 'video' || layer.src || layer.gain,
      );
      if (!hasAudio) return 0;
      const phase = Date.now() / 120;
      const wave = 0.35
        + 0.35 * Math.abs(Math.sin(phase * 1.7) * Math.cos(phase * 2.3))
        + 0.2 * (Math.random() - 0.5);
      return Math.max(0.1, Math.min(1, wave));
    };

    const paint = () => {
      const bounds = canvas.getBoundingClientRect();
      const width = Math.max(10, Math.round(bounds.width || 400));
      const height = Math.max(2, Math.round(bounds.height || 2));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.clearRect(0, 0, width, height);

      const target = audibleLevel();
      displayedLevel += (target - displayedLevel) * (target > displayedLevel ? 0.4 : 0.1);
      peakLevel = displayedLevel > peakLevel
        ? displayedLevel
        : Math.max(0, peakLevel - 0.01);

      if (displayedLevel > 0.01) {
        const gradient = context.createLinearGradient(0, 0, width, 0);
        const stops = [
          [0, '#FF0000'],
          [0.2, '#F3C507'],
          [0.4, '#00FF36'],
          [0.6, '#00FF36'],
          [0.8, '#F3C507'],
          [1, '#FF0000'],
        ];
        for (const [offset, color] of stops) gradient.addColorStop(offset, color);

        const centre = width / 2;
        const halfSpan = centre * displayedLevel;
        context.fillStyle = gradient;
        context.globalAlpha = 0.25;
        context.fillRect(0, 0, width, height);
        context.globalAlpha = 1;
        context.fillRect(centre - halfSpan, 0, halfSpan * 2, height);
      }

      requestAnimationFrame(paint);
    };

    paint();
  }

  function currentLayer() {
    const debugId = engine.renderEngine?.debugSelectedLayerId;
    return uiState.currentSelectedLayer
      || engine.currentLayer?.()
      || (debugId && sceneLayers().find((layer) => layer.id === debugId))
      || null;
  }

  function closeCopyPastePopup() {
    copyPastePopup?.remove();
    copyPastePopup = null;
    document.removeEventListener('pointerdown', dismissCopyPasteOnOutside);
  }

  function dismissCopyPasteOnOutside(event) {
    if (!copyPastePopup) return;
    const trigger = byId('mc-btn-copypaste');
    if (copyPastePopup.contains(event.target) || trigger?.contains(event.target)) return;
    closeCopyPastePopup();
  }

  function copyPasteEntry({ id, file, alt, label, enabled, arrow, run }) {
    const button = make('button', `mc-copypaste-item${enabled ? '' : ' disabled'}`);
    button.type = 'button';
    button.id = id;
    const iconBox = make('span', 'mc-copypaste-item-icon');
    iconBox.appendChild(iconImage(file, alt));
    button.append(iconBox, make('span', 'mc-copypaste-item-label', label));
    if (arrow) button.appendChild(make('span', 'mc-copypaste-item-arrow', '›'));
    if (enabled && run) {
      button.addEventListener('click', () => {
        run();
        closeCopyPastePopup();
      });
    }
    return button;
  }

  function pasteStyleView() {
    const chosen = {
      colorFill: true,
      borderShadow: true,
      blendingOpacity: true,
      moveTransform: true,
      text: true,
      effects: true,
      speed: true,
    };
    const names = {
      colorFill: 'Warna & Isi',
      borderShadow: 'Batas & Bayangan',
      blendingOpacity: 'Blending & Opasitas',
      moveTransform: 'Move & Transform',
      text: 'Teks',
      effects: 'Efek',
      speed: 'Kecepatan',
    };
    const rows = [
      [
        ['mc-ps-btn-color', 'colorFill', 'mc_colorfill.svg', 'Color & Fill', 'Warna & Isi'],
        ['mc-ps-btn-border', 'borderShadow', 'mc_bordersh.svg', 'Border & Shadow', 'Batas & Bayangan'],
        ['mc-ps-btn-blend', 'blendingOpacity', 'mc_blendop.svg', 'Blending & Opacity', 'Blending & Opasitas'],
      ],
      [
        ['mc-ps-btn-transform', 'moveTransform', 'mc_movetransform.svg', 'Move & Transform', 'Move & Transform'],
        ['mc-ps-btn-text', 'text', 'mc_edit_text.svg', 'Edit Text', 'Teks'],
        ['mc-ps-btn-effects', 'effects', 'mc_effects.svg', 'Effects', 'Efek'],
        ['mc-ps-btn-speed', 'speed', 'mc_speed.svg', 'Speed', 'Kecepatan'],
      ],
    ];

    const view = make('div', 'mc-copypaste-view');
    view.id = 'mc-copypaste-subview';
    view.style.display = 'none';

    const header = make('div', 'mc-pastestyle-header');
    const back = make('button', 'mc-pastestyle-back');
    back.type = 'button';
    back.id = 'mc-pastestyle-back';
    back.title = 'Kembali';
    back.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
    const heading = make('span', 'mc-pastestyle-title', 'Tempel Gaya');
    heading.id = 'mc-pastestyle-title';
    header.append(back, heading);

    const grid = make('div', 'mc-pastestyle-grid');
    for (const rowSpec of rows) {
      const row = make('div', 'mc-pastestyle-row');
      for (const [id, property, file, alt, label] of rowSpec) {
        const button = make('button', 'mc-pastestyle-btn active');
        button.type = 'button';
        button.id = id;
        button.dataset.prop = property;
        button.title = property === 'text' ? 'Edit Teks' : label;
        button.append(iconImage(file, alt), make('span', '', label));
        button.addEventListener('click', () => {
          chosen[property] = !chosen[property];
          button.classList.toggle('active', chosen[property]);
          heading.textContent = `${names[property] || 'Opsi'} ${chosen[property] ? 'Diaktifkan' : 'Dinonaktifkan'}`;
          heading.style.color = chosen[property] ? '#00ffa8' : '#a4acba';
          setTimeout(() => {
            heading.textContent = 'Tempel Gaya';
            heading.style.color = '#ffffff';
          }, 1000);
        });
        row.appendChild(button);
      }
      grid.appendChild(row);
    }

    const footer = make('div', 'mc-pastestyle-footer');
    const cancel = make('button', 'mc-pastestyle-btn-cancel', 'Batal');
    cancel.type = 'button';
    cancel.id = 'mc-ps-btn-cancel';
    cancel.addEventListener('click', closeCopyPastePopup);
    const confirm = make('button', 'mc-pastestyle-btn-paste', 'Tempel');
    confirm.type = 'button';
    confirm.id = 'mc-ps-btn-paste';
    confirm.addEventListener('click', () => {
      engine.applyClipboardStyle?.(chosen);
      closeCopyPastePopup();
    });
    footer.append(cancel, confirm);

    view.append(header, grid, footer);
    return { view, back };
  }

  function openCopyPastePopup(trigger) {
    if (copyPastePopup) {
      closeCopyPastePopup();
      return;
    }

    const layer = currentLayer();
    const layers = sceneLayers();
    const multiIds = engine.selectedLayerIds?.size ? engine.selectedIdList() : [];
    const selectedCount = multiIds.length || (layer ? 1 : 0);
    const allSelected = layers.length > 0 && selectedCount >= layers.length;
    const clipboardLayers = window.__mcClipboardLayers || [];
    const hasClipboardLayers = clipboardLayers.length > 0;
    const hasClipboardStyle = Boolean(window.__mcClipboardStyle);
    const hasSelection = selectedCount > 0;
    const countLabel = (verb, count) => `${verb} ${count > 1 ? count : 1} Lapisan`;

    const stylePanel = pasteStyleView();
    const menuView = make('div', 'mc-copypaste-view');
    menuView.id = 'mc-copypaste-menu-view';
    const list = make('div', 'mc-copypaste-list');
    list.id = 'mc-copypaste-items';

    const pasteStyleEntry = copyPasteEntry({
      id: 'mc-cp-pastestyle',
      file: 'mc_paste_style.svg',
      alt: 'Paste Style',
      label: 'Tempel Gaya',
      enabled: hasClipboardStyle && hasSelection,
      arrow: true,
      run: null,
    });
    if (hasClipboardStyle && hasSelection) {
      pasteStyleEntry.addEventListener('click', () => {
        menuView.style.display = 'none';
        stylePanel.view.style.display = 'block';
      });
    }
    stylePanel.back.addEventListener('click', () => {
      stylePanel.view.style.display = 'none';
      menuView.style.display = 'block';
    });

    list.append(
      copyPasteEntry({
        id: 'mc-cp-selectall',
        file: allSelected ? 'mc_layer_clearselection.svg' : 'mc_layer_allmultiselect.svg',
        alt: 'Select',
        label: allSelected ? 'Batal Memilih Semua' : 'Pilih Semua Lapisan',
        enabled: true,
        run: () => (allSelected ? engine.clearSelection?.() : engine.selectEveryLayer?.()),
      }),
      copyPasteEntry({
        id: 'mc-cp-duplicate',
        file: 'mc_copy_layer.svg',
        alt: 'Duplicate',
        label: countLabel('Duplikat', selectedCount),
        enabled: hasSelection,
        run: () => engine.duplicateLayers?.(layer),
      }),
      copyPasteEntry({
        id: 'mc-cp-copystyle',
        file: 'mc_copy_style_layer.svg',
        alt: 'Copy Style',
        label: 'Salin Gaya Lapisan',
        enabled: hasSelection,
        run: () => engine.captureLayerStyle?.(layer),
      }),
      copyPasteEntry({
        id: 'mc-cp-copylayer',
        file: 'mc_copy_layer.svg',
        alt: 'Copy Layer',
        label: countLabel('Salin', selectedCount),
        enabled: hasSelection,
        run: () => engine.copyLayersToClipboard?.(),
      }),
      copyPasteEntry({
        id: 'mc-cp-pastelayer',
        file: 'mc_paste_layer.svg',
        alt: 'Paste Layer',
        label: countLabel('Tempel', clipboardLayers.length),
        enabled: hasClipboardLayers,
        run: () => engine.pasteLayersFromClipboard?.(),
      }),
      pasteStyleEntry,
    );
    menuView.appendChild(list);

    const popup = make('div', 'mc-copypaste-popup');
    popup.id = 'mc-copypaste-popup';
    popup.append(menuView, stylePanel.view);
    document.body.appendChild(popup);
    copyPastePopup = popup;

    const rect = trigger.getBoundingClientRect();
    popup.style.left = `${Math.max(8, Math.min(window.innerWidth - 270, rect.left + rect.width / 2 - 130))}px`;
    if (rect.bottom + 270 < window.innerHeight) {
      popup.style.top = `${rect.bottom + 6}px`;
      popup.style.bottom = 'auto';
    } else {
      popup.style.bottom = `${window.innerHeight - rect.top + 6}px`;
      popup.style.top = 'auto';
    }

    setTimeout(() => document.addEventListener('pointerdown', dismissCopyPasteOnOutside), 20);
  }

  function bindCopyPaste() {
    const trigger = byId('mc-btn-copypaste');
    trigger?.addEventListener('click', (event) => {
      event.stopPropagation();
      openCopyPastePopup(trigger);
    });
  }

  function bindPreviewModes() {
    const bar = byId('mc-viewmode-bar');
    const panelIcon = byId('mc-previewmode-icon');
    const cameraButton = byId('mc-btn-vm-camera');
    const cameraPill = byId('mc-canvas-camera-pill');
    const zoomText = byId('mc-vm-zoom-text');
    const state = {
      panelOpen: false,
      cameraView: true,
      grid: false,
      pixelPreview: false,
      zoomPercent: 100,
    };

    const sceneHasCamera = () => sceneLayers().some((layer) => layer.tag === 'camera');

    function syncCameraButton() {
      const hasCamera = sceneHasCamera();
      if (cameraButton) {
        cameraButton.disabled = !hasCamera;
        const active = state.cameraView && hasCamera;
        cameraButton.classList.toggle('active', active);
        const image = cameraButton.querySelector('img');
        if (image) {
          image.src = `./icons/${active ? 'mc_preview_mode_camera_on.svg' : 'mc_preview_mode_camera_off.svg'}`;
        }
      }
      if (cameraPill) {
        cameraPill.style.display = state.cameraView && hasCamera ? 'flex' : 'none';
      }
    }

    function toggleCameraView() {
      if (!sceneHasCamera()) return;
      state.cameraView = !state.cameraView;
      if (engine.setCameraViewEnabled) {
        engine.setCameraViewEnabled(state.cameraView);
      } else if (engine.renderEngine) {
        engine.renderEngine.cameraViewEnabled = state.cameraView;
        engine.renderEngine.renderAt?.(engine.playheadTimeMs);
      }
      syncCameraButton();
    }

    cameraPill?.addEventListener('click', toggleCameraView);
    cameraButton?.addEventListener('click', toggleCameraView);

    on('mc-btn-previewmode', 'click', () => {
      state.panelOpen = !state.panelOpen;
      if (bar) bar.style.display = state.panelOpen ? 'flex' : 'none';
      if (panelIcon) {
        panelIcon.src = `./icons/${state.panelOpen ? 'mc_viewmode_panel_close.svg' : 'mc_viewmode_panel_open.svg'}`;
      }
      syncCameraButton();
    });

    const gridButton = byId('mc-btn-vm-grid');
    gridButton?.addEventListener('click', () => {
      state.grid = !state.grid;
      gridButton.classList.toggle('active', state.grid);
      const image = gridButton.querySelector('img');
      if (image) {
        image.src = `./icons/${state.grid ? 'mc_preview_mode_grid_on.svg' : 'mc_preview_mode_grid_off.svg'}`;
      }
      const stage = byId('mc-canvas-wrapper');
      if (stage) {
        stage.style.backgroundImage = state.grid
          ? 'linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)'
          : '';
        stage.style.backgroundSize = state.grid ? '20px 20px' : '';
      }
    });

    const pixelButton = byId('mc-btn-vm-pixel');
    pixelButton?.addEventListener('click', () => {
      state.pixelPreview = !state.pixelPreview;
      pixelButton.classList.toggle('active', state.pixelPreview);
      const canvas = document.querySelector('#mc-canvas-wrapper canvas');
      if (canvas) canvas.style.imageRendering = state.pixelPreview ? 'pixelated' : 'auto';
    });

    const applyZoom = () => {
      const wrapper = byId('mc-canvas-wrapper');
      if (!wrapper) return;
      wrapper.style.transform = `scale(${state.zoomPercent / 100})`;
      wrapper.style.transformOrigin = 'center center';
    };
    const changeZoom = (delta) => () => {
      state.zoomPercent = Math.max(25, Math.min(400, state.zoomPercent + delta));
      if (zoomText) zoomText.textContent = `${state.zoomPercent}%`;
      applyZoom();
    };
    on('mc-btn-vm-zoom-in', 'click', changeZoom(25));
    on('mc-btn-vm-zoom-out', 'click', changeZoom(-25));

    window.syncCameraButton = syncCameraButton;
  }

  function formatTimecodeMs(milliseconds, fps = 30) {
    const safeMs = Number.isNaN(milliseconds) || milliseconds < 0 ? 0 : milliseconds;
    const totalSeconds = safeMs / 1000;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const hundredths = Math.floor((totalSeconds % 1) * 100);
    const pad = (value) => String(value).padStart(2, '0');
    return `${pad(minutes)}:${pad(seconds)}.${pad(hundredths)}`;
  }

  function bindTimeDisplays() {
    window.mcOnTimeUpdate = (currentTime, totalTime, fps) => {
      const text = formatTimecodeMs(currentTime, fps);
      const navTime = byId('mc-nav-time');
      const navFps = byId('mc-nav-fps');
      const infoTime = byId('mc-info-time');
      const capBadge = byId('tl-cap-badge');
      if (navTime) navTime.textContent = text;
      if (navFps) navFps.textContent = `${fps || 30} FPS`;
      if (infoTime) infoTime.textContent = text;
      if (capBadge) capBadge.textContent = text;
    };

    window.mcOnPlayheadBookmarkState = (hasNearBookmark) => {
      byId('mc-nav-timecode')?.classList.toggle('bookmark-active', hasNearBookmark);
      byId('mc-btn-bookmark')?.classList.toggle('active', hasNearBookmark);
      byId('tl-cap-badge')?.classList.toggle('bookmark-active', hasNearBookmark);
    };

    let scrubStartMs = 0;
    let hideTimer = null;
    window.mcOnScrubStateChanged = (isScrubbing, currentMs, startMs) => {
      const overlay = byId('mc-infobar-overlay');
      const offset = byId('mc-info-offset');
      if (!overlay) return;
      clearTimeout(hideTimer);
      if (isScrubbing) {
        overlay.classList.add('on');
        if (startMs != null) scrubStartMs = startMs;
        const offsetSeconds = ((currentMs || 0) - (scrubStartMs || 0)) / 1000;
        if (offset) {
          offset.textContent = `${offsetSeconds >= 0 ? '+' : ''}${offsetSeconds.toFixed(2)}s`;
        }
      } else {
        hideTimer = setTimeout(() => overlay.classList.remove('on'), 400);
      }
    };
  }

  function bindMultiSelect() {
    defaultNavigationBar = byId('mc-navbar-default');
    elementNavigationBar = byId('mc-navbar-element');
    const navSelect = byId('mc-navbar-select');
    const normalHolder = byId('mc-sel-normal-holder');
    const alignHolder = byId('mc-sel-screen-align-holder');
    const countLabel = byId('mc-select-count');

    const engineCalls = [
      ['mc-btn-sel-cancel', () => engine.clearSelection?.()],
      ['mc-btn-sel-group', () => engine.groupSelectedLayers?.('normal')],
      ['mc-btn-sel-mask', () => engine.groupSelectedLayers?.('mask')],
      ['mc-btn-sel-exclude', () => engine.groupSelectedLayers?.('exclude')],
      ['mc-btn-sel-del', () => engine.deleteSelectedLayers?.()],
      ['mc-btn-multi-trim-left', () => engine.trimLayerSide?.('l')],
      ['mc-btn-multi-split', () => engine.splitLayersAtPlayhead?.()],
      ['mc-btn-multi-trim-right', () => engine.trimLayerSide?.('r')],
    ];
    for (const [id, run] of engineCalls) on(id, 'click', run);

    on('mc-btn-sel-align-toggle', 'click', () => {
      if (normalHolder) normalHolder.style.display = 'none';
      if (alignHolder) alignHolder.style.display = 'flex';
    });
    on('mc-btn-sel-align-back', 'click', () => {
      if (alignHolder) alignHolder.style.display = 'none';
      if (normalHolder) normalHolder.style.display = 'flex';
    });

    const screenAlign = [
      ['mc-btn-align-left-screen', 'left'],
      ['mc-btn-align-center-h-screen', 'center-h'],
      ['mc-btn-align-right-screen', 'right'],
      ['mc-btn-align-top-screen', 'top'],
      ['mc-btn-align-center-v-screen', 'center-v'],
      ['mc-btn-align-bottom-screen', 'bottom'],
      ['mc-btn-align-distrib-v-screen', 'distribute-v'],
      ['mc-btn-align-distrib-h-screen', 'distribute-h'],
    ];
    for (const [id, mode] of screenAlign) {
      on(id, 'click', () => engine.alignLayersOnCanvas?.(mode));
    }

    const timelineAlign = [
      ['mc-btn-align-left-tl', 'left'],
      ['mc-btn-align-distrib-tl', 'distribute'],
      ['mc-btn-align-right-tl', 'right'],
    ];
    for (const [id, mode] of timelineAlign) {
      on(id, 'click', () => engine.alignLayersOnTimeline?.(mode));
    }

    const setDisplay = (element, value) => {
      if (element) element.style.display = value;
    };

    window.mcOnMultiSelectChanged = (ids) => {
      const count = ids ? ids.length : 0;
      const elementPanel = byId('mc-element-edit-panel');
      const timelineView = byId('mc-timeline-view');
      const bottomBar = byId('mc-select-bottom-bar');
      const addButton = byId('mc-fab-add');
      const timelineOverflow = byId('mc-timeline-overflow-btn');

      if (count > 0) {
        setDisplay(defaultNavigationBar, 'none');
        setDisplay(elementNavigationBar, 'none');
        setDisplay(navSelect, 'flex');
        setDisplay(normalHolder, 'flex');
        setDisplay(alignHolder, 'none');
        if (countLabel) countLabel.textContent = `${count} terpilih`;
        setDisplay(elementPanel, 'none');
        setDisplay(timelineView, 'flex');
        setDisplay(bottomBar, 'flex');
        setDisplay(addButton, 'none');
        setDisplay(timelineOverflow, 'none');
        return;
      }

      setDisplay(navSelect, 'none');
      setDisplay(bottomBar, 'none');
      setDisplay(addButton, 'flex');
      setDisplay(timelineOverflow, 'flex');
      if (uiState.currentSelectedLayer) {
        setDisplay(elementNavigationBar, 'flex');
        setDisplay(elementPanel, 'flex');
        setDisplay(timelineView, isDockMode() ? 'flex' : 'none');
      } else {
        setDisplay(defaultNavigationBar, 'flex');
        setDisplay(timelineView, 'flex');
      }
      if (typeof updateDockLayout === 'function') updateDockLayout();
    };

    const groupUpButton = byId('mc-btn-group-up');
    groupUpButton?.addEventListener('click', () => engine.exitGroup?.());
    window.mcOnGroupStateChanged = (depth, pathTitle) => {
      if (groupUpButton) groupUpButton.style.display = depth > 0 ? 'flex' : 'none';
      const projectTitle = byId('mc-project-title');
      if (projectTitle && depth > 0 && pathTitle) projectTitle.value = pathTitle;
    };
  }

  function bindAddPopup() {
    on('mc-fab-add', 'click', openAddPopup);
    on('mc-btn-close-add', 'click', closeAddPopup);

    on('mc-btn-quick-text', 'click', () => {
      closeAddPopup();
      const layer = callUiAction('addTextLayer');
      if (layer) openTextEditor(layer);
    });
    const startDrawing = () => {
      closeAddPopup();
      openDrawingMode();
    };
    on('mc-btn-quick-draw', 'click', startDrawing);
    on('mc-btn-quick-vector', 'click', startDrawing);

    const tabs = document.querySelectorAll('.mc-add-tab-item');
    tabs.forEach((tabButton) => {
      tabButton.addEventListener('click', () => {
        tabs.forEach((item) => item.classList.remove('active'));
        tabButton.classList.add('active');
        const area = byId('mc-add-content-area');
        if (!area) return;
        const tab = tabButton.dataset.tab;
        if (tab === 'shape') renderAddShapes();
        else if (tab === 'media') renderAddMedia(area);
        else if (tab === 'audio') renderAddAudio(area);
        else if (tab === 'object') renderAddObjects();
        else {
          const placeholder = make('div', '', `Kategori ${tab} siap digunakan`);
          placeholder.style.cssText = 'padding:20px;color:#888;font-size:12px;width:100%;text-align:center;';
          area.replaceChildren(placeholder);
        }
      });
    });
  }

  function bindProjectHeader() {
    on('mc-btn-settings', 'click', () => openProjectSettings());
    on('mc-btn-share', 'click', () => openExportSheet());

    on('mc-btn-exit', 'click', async () => {
      if (engine.saveProjectToServer) {
        try {
          await engine.saveProjectToServer();
        } catch (error) {
          void error;
        }
      }
      const home = byId('mc-home-screen');
      const root = byId('mc-mobile-root');
      if (root) root.style.display = 'none';
      if (home) {
        home.classList.remove('hidden');
        loadHomeProjects();
        const activeTab = home.querySelector('.mc-home-tab.active');
        if (activeTab) updateTabIndicator(activeTab);
      }
      if (history.pushState && location.pathname !== '/') {
        history.pushState({ page: 'home' }, '', '/');
      }
    });

    const titleInput = byId('mc-project-title');
    if (!titleInput) return;
    const saveTitle = () => {
      const title = titleInput.value.trim();
      if (!title) return;
      if (engine.activeScene) engine.activeScene.title = title;
      if (engine.saveProjectToServer) engine.saveProjectToServer();
      else engine.scheduleProjectSave?.();
    };
    titleInput.addEventListener('change', saveTitle);
    titleInput.addEventListener('blur', saveTitle);
    titleInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') titleInput.blur();
    });
  }

  bindTransport();
  startLevelMeter();
  bindCopyPaste();
  bindPreviewModes();
  bindTimeDisplays();
  bindMultiSelect();
  bindAddPopup();
  bindProjectHeader();

  formatTimecodeMsRef.fn = formatTimecodeMs;
  shared.defaultNavigationBar = defaultNavigationBar;
  shared.elementNavigationBar = elementNavigationBar;
  shared.closeCopyPastePopup = closeCopyPastePopup;
  shared.getActiveCopyPastePopup = () => copyPastePopup;
  registerUiAction('formatTimecodeMs', formatTimecodeMs);
}
