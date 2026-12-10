import {
  sharedRuntimeState as runtime,
  registerRuntimeExports as publishLayerTools,
  defineRuntimeProperty as defineSharedProperty,
} from './runtime-shared.js';
import {
  parseSceneElement as readSceneNode,
  evaluateLayerGain as measureLayerGain,
  parseLayerElement as readLayerNode,
} from './geometry.js';
import { MC_SHAPES as shapeLabels } from '../catalog/shapes-catalog.js';

export function initRuntimeLayers() {
  const layerMenu = { layer: null, element: null, filePicker: null };
  const addMenu = { element: null };

  function copyLayer(layer) {
    try {
      return structuredClone(layer);
    } catch {
      return JSON.parse(JSON.stringify(layer));
    }
  }

  function freshLayerId() {
    return 'layer_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function chosenLayers(fallbackLayer) {
    const selectedIds = runtime.selectedLayerIds.size ? runtime.selectedIdList() : [];
    if (selectedIds.length) {
      return selectedIds.map((id) => runtime.resolveLayer(id)).filter(Boolean);
    }
    return [fallbackLayer || runtime.currentLayer()].filter(Boolean);
  }

  function redrawTimeline() {
    runtime.renderTimeline();
    if (runtime.renderEngine) runtime.renderEngine.renderAt(runtime.playheadTimeMs);
  }

  function commitEdit(snapshot) {
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
  }

  function selectCreatedLayers(created, selectManyWhenEmpty) {
    if (created.length === 1) {
      runtime.selectLayer(created[0]);
    } else if (created.length > 1 || selectManyWhenEmpty) {
      runtime.selectedLayerIds.clear();
      created.forEach((layer) => runtime.selectedLayerIds.add(layer.id));
      runtime.refreshSelectionUi();
    }
  }

  function mediaTargetsFor(layer) {
    if (layer.tag === 'embedScene' && layer.scene && layer.scene.layers) {
      return layer.scene.layers.filter(
        (child) => child.fillType === 'media' || child.fillImage || child.fillVideo,
      );
    }
    return [layer];
  }

  function applyMediaToLayer(layer, mediaUri, objectUrl, videoFile) {
    layer.fillType = 'media';
    if (videoFile) {
      layer.fillVideo = mediaUri;
      layer.fillImage = '';
    } else {
      layer.fillImage = mediaUri;
      layer.fillVideo = '';
    }
    layer.mediaUrl = objectUrl;
    if (!layer.sourceXml) return;
    if (/\sfillImage="[^"]*"/.test(layer.sourceXml)) {
      layer.sourceXml = layer.sourceXml.replace(/\sfillImage="[^"]*"/g, ` fillImage="${mediaUri}"`);
    }
    if (/\sfillVideo="[^"]*"/.test(layer.sourceXml)) {
      layer.sourceXml = layer.sourceXml.replace(/\sfillVideo="[^"]*"/g, ` fillVideo="${mediaUri}"`);
    }
  }

  function replaceLayerMedia(layer, pickedFile) {
    if (!layer || !pickedFile) return Promise.resolve(false);

    const snapshot = runtime.sceneSnapshot ? runtime.sceneSnapshot() : null;
    const stamp = Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e5);
    const safeFileName = (pickedFile.name || 'media').replace(/[^a-zA-Z0-9._-]/g, '_');
    const storedName = stamp + '_' + safeFileName;
    const objectUrl = URL.createObjectURL(pickedFile);
    const mediaUri = 'mc:user:' + stamp;
    const videoFile =
      /^video\//.test(pickedFile.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(pickedFile.name);

    runtime.mediaByName.set(storedName, { name: storedName, src: objectUrl });
    if (!runtime.sampleEntries.some((entry) => entry.name === storedName)) {
      runtime.sampleEntries.push(runtime.mediaByName.get(storedName));
    }
    if (!runtime.sampleNames.includes(storedName)) {
      runtime.sampleNames.push(storedName);
    }
    runtime.mediaChoiceByUri.set(mediaUri, storedName);

    if (!runtime.activeScene.media) runtime.activeScene.media = [];
    runtime.activeScene.media.push({
      uri: mediaUri,
      type: pickedFile.type || (videoFile ? 'video/mp4' : 'image/png'),
      filename: storedName,
      title: pickedFile.name,
      duration: 0,
      width: 0,
      height: 0,
      orientation: 0,
    });

    mediaTargetsFor(layer).forEach((target) =>
      applyMediaToLayer(target, mediaUri, objectUrl, videoFile),
    );

    return runtime
      .waitMediaReady(storedName)
      .then(() => {
        runtime.renderEngine.setImages(runtime.buildImageMediaMap());
        runtime.isDirty = true;
        runtime.renderMediaSlots();
        runtime.renderGallery();
        if (snapshot && runtime.pushUndo) runtime.pushUndo(snapshot);
        runtime.appendLogMessage(
          '[REPLACE] Layer "' + (layer.label || layer.id) + '" diganti: ' + pickedFile.name,
        );
        runtime
          .uploadProjectFile(pickedFile, storedName)
          .then((uploaded) => {
            if (!uploaded) return;
            runtime.uploadedFiles = runtime.uploadedFiles.filter((entry) => entry.uri !== mediaUri);
            runtime.uploadedFiles.push({
              uri: mediaUri,
              name: storedName,
              file: uploaded.name,
              url: uploaded.url,
            });
            const registered = runtime.mediaByName.get(storedName);
            if (registered) registered.src = uploaded.url;
            runtime.renderEngine.setImages(runtime.buildImageMediaMap());
            runtime.scheduleProjectSave();
          })
          .catch(() => {});
        return true;
      })
      .catch((error) => {
        runtime.appendLogMessage('[REPLACE] ' + error.message);
        return false;
      });
  }

  function splitLayersAtPlayhead(layer) {
    const targets = chosenLayers(layer);
    if (!targets.length) {
      return runtime.appendLogMessage('[EDIT] split: pilih layer terlebih dahulu');
    }

    const snapshot = runtime.sceneSnapshot();
    const playhead = runtime.playheadTimeMs;
    let splitCount = 0;
    let newestCopy = null;

    for (const target of targets) {
      const siblings = runtime.findParentArray(target);
      if (!siblings) continue;
      const startsAt = target.startTime || 0;
      const endsAt =
        target.endTime != null
          ? target.endTime
          : runtime.activeScene
            ? runtime.activeScene.totalTime
            : 0;
      if (playhead <= startsAt + 50 || playhead >= endsAt - 50) continue;

      const laterHalf = copyLayer(target);
      laterHalf.id = freshLayerId();
      laterHalf.startTime = playhead;
      target.endTime = playhead;

      const elapsedInside = playhead - startsAt;
      if (target.inTime != null || target.outTime != null || target.src || target.fillVideo) {
        laterHalf.inTime = (target.inTime || 0) + elapsedInside;
        target.outTime = (target.inTime || 0) + elapsedInside;
      }

      const position = siblings.indexOf(target);
      if (position >= 0) {
        siblings.splice(position + 1, 0, laterHalf);
        splitCount += 1;
        newestCopy = laterHalf;
      }
    }

    if (!splitCount) {
      return runtime.appendLogMessage(
        '[EDIT] split: geser playhead dulu ke dalam layer (±50ms dari ujung)',
      );
    }
    commitEdit(snapshot);
    runtime.appendLogMessage(
      '[EDIT] Split ' + splitCount + ' layer di ' + Math.round(runtime.playheadTimeMs) + ' ms',
    );
    redrawTimeline();
    if (newestCopy) runtime.selectLayer(newestCopy);
  }

  function duplicateLayers(layer) {
    const targets = chosenLayers(layer);
    if (!targets.length) return;

    const snapshot = runtime.sceneSnapshot();
    const created = [];
    targets.forEach((target) => {
      const siblings = runtime.findParentArray(target);
      if (!siblings) return;
      const copy = copyLayer(target);
      copy.id = freshLayerId();
      const position = siblings.indexOf(target);
      if (position >= 0) siblings.splice(position + 1, 0, copy);
      else siblings.push(copy);
      created.push(copy);
    });
    if (!created.length) return;

    commitEdit(snapshot);
    runtime.appendLogMessage(
      created.length === 1 ? 'Duplikat 1 lapisan' : `Duplikat ${created.length} lapisan`,
    );
    redrawTimeline();
    selectCreatedLayers(created, true);
    runtime.scheduleProjectSave();
    return created;
  }

  function copyLayersToClipboard(layers) {
    const targets = layers && layers.length ? layers : chosenLayers(null);
    if (!targets.length) return [];
    window.__mcClipboardLayers = targets.map((layer) => copyLayer(layer));
    const count = window.__mcClipboardLayers.length;
    runtime.appendLogMessage(
      count === 1 ? '1 Lapisan disalin ke papan klip' : `${count} Lapisan disalin ke papan klip`,
    );
    return window.__mcClipboardLayers;
  }

  function pasteLayersFromClipboard() {
    const clipboard = window.__mcClipboardLayers;
    if (!clipboard || !clipboard.length) return;
    const destination = (runtime.activeScene && runtime.activeScene.layers) || [];
    if (!destination) return;

    const snapshot = runtime.sceneSnapshot();
    const earliestStart = Math.min(...clipboard.map((layer) => layer.startTime || 0));
    const shift = runtime.playheadTimeMs - earliestStart;
    const created = clipboard.map((original) => {
      const copy = copyLayer(original);
      copy.id = freshLayerId();
      const originalEnd =
        copy.endTime != null
          ? copy.endTime
          : runtime.activeScene
            ? runtime.activeScene.totalTime
            : 0;
      const duration = originalEnd - (copy.startTime || 0);
      copy.startTime = Math.max(0, (copy.startTime || 0) + shift);
      copy.endTime = copy.startTime + Math.max(100, duration);
      destination.push(copy);
      return copy;
    });

    commitEdit(snapshot);
    redrawTimeline();
    selectCreatedLayers(created, false);
    runtime.appendLogMessage(
      created.length === 1 ? '1 Lapisan ditempel' : `${created.length} Lapisan ditempel`,
    );
    runtime.scheduleProjectSave();
    return created;
  }

  function pickFields(source, fields) {
    const picked = {};
    fields.forEach((field) => {
      picked[field] = source[field];
    });
    return picked;
  }

  function clonedOrNull(value) {
    return value ? copyLayer(value) : null;
  }

  function captureLayerStyle(layer) {
    const source = layer || runtime.currentLayer();
    if (!source) return;

    const paint = pickFields(source, ['fillColor', 'fillType', 'fillImage', 'fillVideo']);
    paint.gradient = clonedOrNull(source.gradient);
    paint.src = source.src;

    const outline = pickFields(source, [
      'strokeEnabled',
      'strokeColor',
      'strokeWidth',
      'strokeCap',
      'strokeJoin',
      'strokePosition',
      'strokeAlign',
      'strokeDash',
      'shadowEnabled',
      'shadowColor',
      'shadowRadius',
      'shadowX',
      'shadowY',
      'shadowAlpha',
    ]);
    outline.border = clonedOrNull(source.border);
    outline.shadow = clonedOrNull(source.shadow);

    const placement = {
      transform: clonedOrNull(source.transform),
      location: clonedOrNull(source.location),
      scale: clonedOrNull(source.scale),
      rotation: source.rotation != null ? source.rotation : null,
      skew: source.skew != null ? source.skew : null,
      pivot: clonedOrNull(source.pivot),
    };

    window.__mcClipboardStyle = {
      sourceId: source.id,
      sourceLabel: source.label || source.id,
      colorFill: paint,
      borderShadow: outline,
      blendingOpacity: {
        opacity: source.opacity != null ? source.opacity : 1,
        blendMode: source.blendMode || 'normal',
        maskType: source.maskType,
      },
      moveTransform: placement,
      text:
        source.text != null
          ? pickFields(source, [
              'text',
              'fontFamily',
              'fontSize',
              'textAlign',
              'textColor',
              'lineHeight',
              'letterSpacing',
            ])
          : null,
      effects: Array.isArray(source.effects)
        ? copyLayer(source.effects)
        : source.visualEffects
          ? copyLayer(source.visualEffects)
          : [],
      speed: source.speed != null ? source.speed : source.timeScale != null ? source.timeScale : 1.0,
    };
    runtime.appendLogMessage('Gaya lapisan disalin');
    return window.__mcClipboardStyle;
  }

  function assignDefinedValues(layer, section, fields) {
    fields.forEach((field) => {
      if (section[field] !== undefined) layer[field] = section[field];
    });
  }

  function applyStyleToLayer(layer, style, options) {
    if (options.colorFill !== false && style.colorFill) {
      assignDefinedValues(layer, style.colorFill, ['fillColor', 'fillType', 'fillImage', 'fillVideo']);
      if (style.colorFill.gradient) layer.gradient = copyLayer(style.colorFill.gradient);
      assignDefinedValues(layer, style.colorFill, ['src']);
    }
    if (options.borderShadow !== false && style.borderShadow) {
      Object.assign(layer, copyLayer(style.borderShadow));
    }
    if (options.blendingOpacity !== false && style.blendingOpacity) {
      assignDefinedValues(layer, style.blendingOpacity, ['opacity', 'blendMode', 'maskType']);
    }
    if (options.moveTransform !== false && style.moveTransform) {
      const placement = style.moveTransform;
      if (placement.transform) layer.transform = copyLayer(placement.transform);
      if (placement.location) layer.location = copyLayer(placement.location);
      if (placement.scale) layer.scale = copyLayer(placement.scale);
      if (placement.rotation !== null) layer.rotation = placement.rotation;
      if (placement.skew !== null) layer.skew = placement.skew;
      if (placement.pivot) layer.pivot = copyLayer(placement.pivot);
    }
    if (options.text !== false && style.text && (layer.text != null || layer.type === 'text')) {
      ['fontFamily', 'fontSize', 'textAlign', 'textColor', 'lineHeight', 'letterSpacing'].forEach(
        (field) => {
          if (style.text[field]) layer[field] = style.text[field];
        },
      );
    }
    if (options.effects !== false && style.effects) {
      layer.effects = copyLayer(style.effects);
      if (layer.visualEffects) layer.visualEffects = copyLayer(style.effects);
    }
    if (options.speed !== false && style.speed != null) {
      layer.speed = style.speed;
      layer.timeScale = style.speed;
    }
  }

  function applyClipboardStyle(options = {}) {
    const style = window.__mcClipboardStyle;
    if (!style) {
      runtime.appendLogMessage('Belum ada gaya lapisan yang disalin');
      return;
    }
    const targets = runtime.selectedLayerIds.size
      ? runtime.selectedIdList().map(runtime.resolveLayer).filter(Boolean)
      : [runtime.currentLayer()].filter(Boolean);
    if (!targets.length) {
      runtime.appendLogMessage('Pilih layer tujuan terlebih dahulu');
      return;
    }

    const snapshot = runtime.sceneSnapshot();
    targets.forEach((layer) => applyStyleToLayer(layer, style, options));
    commitEdit(snapshot);
    redrawTimeline();
    runtime.appendLogMessage('Gaya lapisan ditempel');
    runtime.scheduleProjectSave();
  }

  function selectEveryLayer() {
    const layers = (runtime.activeScene && runtime.activeScene.layers) || [];
    runtime.selectedLayerIds.clear();
    layers.forEach((layer) => {
      if (layer && layer.id) runtime.selectedLayerIds.add(layer.id);
    });
    runtime.refreshSelectionUi();
  }

  function removeLayer(layer) {
    const siblings = runtime.findParentArray(layer);
    if (!siblings) return;
    const position = siblings.indexOf(layer);
    if (position < 0) return;

    const snapshot = runtime.sceneSnapshot();
    siblings.splice(position, 1);
    commitEdit(snapshot);
    runtime.appendLogMessage('[EDIT] Hapus layer "' + (layer.label || layer.id) + '"');
    try {
      runtime.rebuildAudioTracks();
    } catch {}
    redrawTimeline();
  }

  function closeLayerMenu() {
    if (layerMenu.element) {
      layerMenu.element.remove();
      layerMenu.element = null;
    }
    layerMenu.layer = null;
  }

  function ensureMediaPicker(layer) {
    if (layerMenu.filePicker) return layerMenu.filePicker;
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'image/*,video/*';
    picker.classList.add('tl-ctx-input');
    picker.style.display = 'none';
    picker.addEventListener('change', () => {
      const picked = picker.files && picker.files[0];
      if (picked) replaceLayerMedia(layer, picked).then(() => (picker.value = ''));
    });
    document.body.appendChild(picker);
    layerMenu.filePicker = picker;
    return picker;
  }

  function openMoveToGroupDialog(layer) {
    const groups = [];
    walkSceneTree(runtime.activeScene, (scene) => {
      (scene.layers || []).forEach((candidate) => {
        if (candidate.tag === 'embedScene') groups.push(candidate);
      });
    });
    if (!groups.length) {
      return runtime.appendLogMessage('[GRUP] belum ada grup untuk dimasukkan');
    }

    const backdrop = document.createElement('div');
    backdrop.id = 'mc-move-group-back';
    backdrop.style.cssText =
      'position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    backdrop.innerHTML =
      '<div class="mc-dialog" style="max-width:320px;width:100%"><h2>Masukkan ke grup</h2><label class="field">Pilih grup<select id="mc-move-grp"></select></label><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn" type="button" id="mc-move-cancel">Batal</button><button class="btn primary" type="button" id="mc-move-ok">Masukkan</button></div></div>';
    document.body.appendChild(backdrop);

    const groupSelect = backdrop.querySelector('#mc-move-grp');
    groups.forEach((group, index) => {
      const option = document.createElement('option');
      option.value = group.id || String(index);
      option.textContent = group.label || group.id || 'Grup ' + (index + 1);
      groupSelect.appendChild(option);
    });
    backdrop.querySelector('#mc-move-cancel').addEventListener('click', () => backdrop.remove());
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) backdrop.remove();
    });
    backdrop.querySelector('#mc-move-ok').addEventListener('click', () => {
      const chosenId = groupSelect.value;
      const group =
        groups.find((candidate) => candidate.id === chosenId) ||
        groups[Number(chosenId)] ||
        groups[0];
      if (!group || !group.scene || !Array.isArray(group.scene.layers)) {
        backdrop.remove();
        return;
      }
      const snapshot = runtime.sceneSnapshot();
      const previousSiblings = runtime.findParentArray(layer);
      if (previousSiblings) {
        const position = previousSiblings.indexOf(layer);
        if (position >= 0) previousSiblings.splice(position, 1);
      }
      group.scene.layers.push(layer);
      commitEdit(snapshot);
      backdrop.remove();
      runtime.appendLogMessage('[GRUP] ' + (layer.label || layer.id) + ' dimasukkan ke grup');
      refreshMediaKeepingGroup().then(() => {
        if (runtime.renderEngine) runtime.renderEngine.renderAt(runtime.playheadTimeMs);
      });
    });
  }

  function openLayerMenu(layer, clientX, clientY) {
    closeLayerMenu();
    layerMenu.layer = layer;

    const menu = document.createElement('div');
    menu.className = 'tl-ctx';
    menu.style.left = Math.max(4, Math.min(clientX, innerWidth - 220)) + 'px';
    menu.style.top = Math.max(4, Math.min(clientY, innerHeight - 220)) + 'px';

    const addMenuItem = (label, action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        closeLayerMenu();
        try {
          action();
        } catch (error) {
          runtime.appendLogMessage('[EDIT] ' + error.message);
        }
      });
      menu.appendChild(button);
    };

    if (layer.fillType === 'media') {
      addMenuItem('Ganti foto/video…', () => {
        const picker = ensureMediaPicker(layer);
        layerMenu.layer = layer;
        picker.click();
      });
    }
    addMenuItem('Split di playhead', () => splitLayersAtPlayhead(layer));
    addMenuItem('Duplikat layer', () => duplicateLayers(layer));
    addMenuItem('Hapus layer', () => removeLayer(layer));
    if (runtime.isGroupLayer(layer)) {
      addMenuItem('Buka grup', () => runtime.enterGroupScene(layer));
    }
    if (runtime.groupStack.length) {
      addMenuItem('Kembali ke grup induk', () => runtime.exitGroupScene());
    }
    if (!runtime.isGroupLayer(layer) && !runtime.groupStack.length) {
      addMenuItem('Masukkan ke grup…', () => openMoveToGroupDialog(layer));
    }

    document.body.appendChild(menu);
    layerMenu.element = menu;
    setTimeout(() => {
      const dismissFromOutside = (event) => {
        if (event && event.target && layerMenu.element && layerMenu.element.contains(event.target)) {
          return;
        }
        closeLayerMenu();
        window.removeEventListener('pointerdown', dismissFromOutside);
        window.removeEventListener('scroll', dismissFromOutside, true);
        window.removeEventListener('contextmenu', dismissFromOutside);
      };
      window.addEventListener('pointerdown', dismissFromOutside);
      window.addEventListener('scroll', dismissFromOutside, true);
      window.addEventListener('contextmenu', dismissFromOutside);
    }, 0);
  }

  function installTimelineStyles() {
    if (document.getElementById('mc-feature-style')) return;
    const styleElement = document.createElement('style');
    styleElement.id = 'mc-feature-style';
    styleElement.textContent = `
.tl-track.tl-drop { outline: 2px dashed var(--accent); outline-offset: -2px; border-radius: 8px; box-shadow: inset 0 0 0 999px rgba(31,200,238,.08); }
.tl-ctx { position: fixed; z-index: 9999; background: var(--card); border: 1px solid var(--line2); border-radius: 10px; padding: 4px; box-shadow: 0 8px 24px rgba(0,0,0,.5); min-width: 200px; }
.tl-ctx button { display: block; width: 100%; text-align: left; background: none; border: 0; color: var(--text); padding: 8px 10px; border-radius: 6px; cursor: pointer; font-size: 13px; }
.tl-ctx button:hover { background: var(--card2); color: var(--accent); }
.tl-edge { position: absolute; top: 0; bottom: 0; width: 9px; cursor: col-resize; touch-action: none; z-index: 3; }
.tl-edge-l { left: 0; }
.tl-edge-r { right: 0; }
.tl-edge:hover, .tl-edge:active { background: rgba(31,200,238,.4); }
.tl-track.tl-reorder { outline: 2px dashed var(--accent); outline-offset: -2px; opacity: .92; box-shadow: 0 6px 18px rgba(0,0,0,.45); }
.tl-block { cursor: move; touch-action: none; }
.tl-label { cursor: grab; touch-action: none; }
.tl-label:active { cursor: grabbing; }`;
    document.head.appendChild(styleElement);
  }

  function installDialogStyles() {
    const styleElement = document.getElementById('mc-feature-style');
    if (!styleElement) return;
    styleElement.textContent += `
#mc-landing { position: fixed; inset: 0; z-index: 100000; background: linear-gradient(160deg,#090a0e,#121524 60%,#0b1418); display: flex; align-items: center; justify-content: center; }
.mc-card { text-align: center; padding: 36px; max-width: 420px; }
.mc-logo { font-size: 2.1rem; font-weight: 700; letter-spacing: .5px; background: linear-gradient(90deg,#1fc8ee,#a793ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.mc-sub { color: var(--muted); margin: 10px 0 26px; font-size: .9rem; }
.mc-btn { display: block; width: 100%; padding: 13px; border: 0; border-radius: 12px; font-weight: 700; font-size: 1rem; cursor: pointer; }
.mc-btn.primary { background: var(--accent); color: var(--accent-ink); }
#mc-dialog-back { position: fixed; inset: 0; z-index: 100001; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; padding: 16px; }
.mc-dialog { width: 100%; max-width: 460px; max-height: 88vh; overflow: auto; background: var(--panel); border: 1px solid var(--line2); border-radius: 16px; padding: 18px; }
.mc-dialog h2 { font-size: 1.05rem; margin-bottom: 14px; }
.mc-field { margin-bottom: 14px; }
.mc-field > label { display: block; font-size: .78rem; color: var(--muted); margin-bottom: 6px; }
.mc-row { display: flex; gap: 6px; align-items: center; }
.mc-row input[type="text"], .mc-row input[type="number"] { flex: 1; min-width: 0; background: var(--card); border: 1px solid var(--line2); border-radius: 9px; color: var(--text); padding: 9px 10px; }
.mc-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.mc-chip { padding: 7px 11px; border-radius: 9px; border: 1px solid var(--line2); background: var(--card); color: var(--text); font-size: .78rem; cursor: pointer; }
.mc-chip.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; font-weight: 700; }
.mc-sw { width: 34px; height: 34px; border-radius: 9px; border: 2px solid var(--line2); cursor: pointer; padding: 0; }
.mc-sw.on { border-color: #fff; outline: 2px solid var(--accent); }
.iconbtn { border: 1px solid var(--line2); background: var(--card); color: var(--text); border-radius: 9px; width: 36px; height: 36px; cursor: pointer; flex: none; }
.iconbtn.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; }
.mc-sizeinfo { font-size: .8rem; color: var(--muted); margin-top: 8px; }
.mc-sizeinfo b { color: var(--text); }
#mc-add-menu { position: fixed; z-index: 9999; background: var(--panel); border: 1px solid var(--line2); border-radius: 14px; box-shadow: 0 12px 34px rgba(0,0,0,.5); padding: 10px; width: 330px; max-height: 72vh; overflow: auto; }
#mc-add-menu h4 { font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: 10px 2px 6px; }
.mc-shapes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.mc-shapes button { padding: 8px 3px; font-size: .68rem; }
.mc-items { display: flex; flex-direction: column; gap: 6px; }
.mc-items button { text-align: left; padding: 9px 10px; }
.mc-recent { margin-top: 22px; text-align: left; max-height: 32vh; overflow: auto; }
.mc-recent h4 { font-size: .72rem; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 0 0 8px; }
.mc-recent button { width: 100%; text-align: left; margin-bottom: 6px; }`;
  }

  function installTimelineWheelZoom() {
    const timelineWrap = document.getElementById('timeline-wrap');
    if (!timelineWrap || timelineWrap.zoomWheelInstalled) return;
    timelineWrap.zoomWheelInstalled = true;
    timelineWrap.addEventListener(
      'wheel',
      (event) => {
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        runtime.setTimelineZoom(runtime.timelineZoomLevel * (event.deltaY < 0 ? 1.25 : 0.8), true);
      },
      { passive: false },
    );
  }

  function shortLayerId() {
    return 'layer_' + Math.random().toString(36).slice(2, 9);
  }

  function sceneContext() {
    return typeof runtime.currentSceneContext === 'function' ? runtime.currentSceneContext() : null;
  }

  function currentSceneDimensions() {
    const context = sceneContext();
    const scene = (context && context.scene) || null;
    const root = runtime.activeScene;
    return {
      width: Math.round((scene && scene.width) || (root && root.width) || 1080),
      height: Math.round((scene && scene.height) || (root && root.height) || 1920),
      totalTimeMs: Math.round((scene && scene.totalTime) || (root && root.totalTime) || 10000),
      fps: Math.round((scene && scene.fps) || (root && root.fps) || 30),
    };
  }

  function layersInCurrentScene() {
    const context = sceneContext();
    if (context && context.scene && Array.isArray(context.scene.layers)) {
      return context.scene.layers;
    }
    return runtime.activeScene ? runtime.activeScene.layers : [];
  }

  function sceneInCurrentContext() {
    const context = sceneContext();
    return context && context.scene && Array.isArray(context.scene.layers)
      ? context.scene
      : runtime.activeScene;
  }

  async function refreshMediaKeepingGroup() {
    const savedGroupStack = runtime.groupStack.slice();
    const savedHiddenIds = new Set(runtime.expandedGroupKeys);
    await runtime.prepareScene();
    if (savedGroupStack.length) {
      runtime.groupStack = savedGroupStack;
      runtime.expandedGroupKeys = savedHiddenIds;
      runtime.rerenderTimeline();
    }
  }

  function walkSceneTree(scene, visit) {
    if (!scene) return;
    visit(scene);
    (scene.layers || []).forEach((layer) => {
      if (layer.scene) walkSceneTree(layer.scene, visit);
      (layer.children || []).forEach((child) => {
        if (child.scene) walkSceneTree(child.scene, visit);
      });
    });
  }

  function centeredTransformMarkup(centerX, centerY, scale) {
    return (
      '<transform><location value="' + centerX + ',' + centerY + ',0" />' +
      '<scale value="' + scale + ',' + scale + '" />' +
      '<rotation value="0" /><opacity value="1" /></transform>'
    );
  }

  function layerFromMarkup(markup) {
    try {
      const parsed = new DOMParser().parseFromString(markup, 'text/xml');
      if (!parsed.documentElement || parsed.querySelector('parsererror')) return null;
      return readLayerNode(parsed.documentElement);
    } catch {
      return null;
    }
  }

  async function appendLayerToScene(layer, label) {
    if (!runtime.activeScene) return runtime.appendLogMessage('[EDIT] belum ada proyek');
    if (!layer) return runtime.appendLogMessage('[EDIT] gagal membuat layer');
    const snapshot = runtime.sceneSnapshot();
    layersInCurrentScene().push(layer);
    commitEdit(snapshot);
    runtime.appendLogMessage(
      '[EDIT] Tambah layer "' +
        (layer.label || label || layer.id) +
        '"' +
        (runtime.groupStack.length ? ' (di dalam grup)' : ''),
    );
    await refreshMediaKeepingGroup();
    return layer;
  }

  function sceneCenter(dimensions) {
    return centeredTransformMarkup(Math.round(dimensions.width / 2), Math.round(dimensions.height / 2), 1);
  }

  function addShapeLayer(shapeKey) {
    const dimensions = currentSceneDimensions();
    const side = Math.round(Math.min(dimensions.width, dimensions.height) * 0.6);
    const label = shapeLabels[shapeKey] || shapeKey;
    const markup =
      '<shape id="' + shortLayerId() + '" label="' + label +
      '" startTime="0" endTime="' + dimensions.totalTimeMs +
      '" fillType="color" s="' + shapeKey + '">' +
      '<property name="size" type="vec2" value="' + side + ',' + side + '" />' +
      '<fillColor value="#ff3366ff" />' + sceneCenter(dimensions) + '</shape>';
    return appendLayerToScene(layerFromMarkup(markup), label);
  }

  function addTextLayer() {
    const dimensions = currentSceneDimensions();
    const fontSize = Math.round(Math.min(dimensions.width, dimensions.height) * 0.12);
    const markup =
      '<text id="' + shortLayerId() + '" label="Teks" startTime="0" endTime="' +
      dimensions.totalTimeMs + '" size="' + fontSize + '" align="center">' +
      '<content>Teks</content><fillColor value="#ffffffff" />' +
      sceneCenter(dimensions) + '</text>';
    return appendLayerToScene(layerFromMarkup(markup), 'Teks');
  }

  function addSimpleLayer(tagName, label, innerMarkup) {
    const dimensions = currentSceneDimensions();
    const markup =
      '<' + tagName + ' id="' + shortLayerId() + '" label="' + label +
      '" startTime="0" endTime="' + dimensions.totalTimeMs + '">' +
      (innerMarkup || '') + sceneCenter(dimensions) + '</' + tagName + '>';
    return appendLayerToScene(layerFromMarkup(markup), label);
  }

  function addCameraLayer() {
    const dimensions = currentSceneDimensions();
    const fieldOfView = 60;
    const workHeight =
      runtime.renderEngine && runtime.renderEngine.workHeight
        ? runtime.renderEngine.workHeight
        : dimensions.height;
    const heightRatio = workHeight / dimensions.height;
    const depth = +(workHeight / (2 * Math.tan((fieldOfView * Math.PI) / 360))).toFixed(2);
    const centerX = +((dimensions.width / 2) * heightRatio).toFixed(2);
    const centerY = +((dimensions.height / 2) * heightRatio).toFixed(2);
    const markup =
      '<camera id="' + shortLayerId() + '" label="Kamera" type="perspective" startTime="0" endTime="' +
      dimensions.totalTimeMs + '"><fov value="' + fieldOfView + '" />' +
      '<transform><location value="' + centerX + ',' + centerY + ',' + depth + '" />' +
      '<scale value="1,1" /><rotation value="0" /></transform>' +
      '<focus-blur enabled="false"><distance value="' + depth + '" />' +
      '<depth-of-field value="100" /><strength value="0.5" /></focus-blur>' +
      '<fog enabled="false"><color value="#ffffffff" /><near-z value="0" />' +
      '<far-z value="' + Math.round(depth * 1.5) + '" /></fog></camera>';

    const layer = layerFromMarkup(markup);
    if (!layer) return appendLayerToScene(layer, 'Kamera');
    const fallbackDepth = parseFloat(depth) || 500;
    layer.fillType = 'none';
    layer.opaque = false;
    layer.cameraType = 'perspective';
    layer.fov = 60;
    layer.cameraZoom = fallbackDepth;
    layer.focusBlur = {
      enabled: false,
      distance: fallbackDepth,
      depthOfField: 100,
      strength: 0.5,
    };
    layer.fog = {
      enabled: false,
      color: [1, 1, 1, 1],
      nearZ: 0,
      farZ: Math.round(fallbackDepth * 1.5),
    };
    return appendLayerToScene(layer, 'Kamera');
  }

  function addNullLayer() {
    return addSimpleLayer('nullobj', 'Objek Null');
  }

  function addGroupLayer() {
    const dimensions = currentSceneDimensions();
    const innerScene =
      '<scene title="Grup" width="' + dimensions.width + '" height="' + dimensions.height +
      '" exportWidth="' + dimensions.width + '" exportHeight="' + dimensions.height +
      '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' +
      dimensions.totalTimeMs + '" fps="' + dimensions.fps + '"></scene>';
    return addSimpleLayer('embedScene', 'Grup', innerScene);
  }

  async function addMediaFileLayer(file) {
    if (!runtime.activeScene) return;
    const dimensions = currentSceneDimensions();
    const videoFile = /^video\//.test(file.type || '');
    const mediaUri = 'mc:user:' + Date.now() + ':' + Math.floor(Math.random() * 1e5);
    const uploaded = await runtime.uploadProjectFile(file);
    const sourceUrl = uploaded ? uploaded.url : URL.createObjectURL(file);
    if (uploaded) {
      runtime.uploadedFiles.push({
        uri: mediaUri,
        name: file.name,
        file: uploaded.name,
        url: uploaded.url,
      });
    }

    runtime.mediaByName.set(file.name, { name: file.name, src: sourceUrl });
    runtime.sampleEntries.push(runtime.mediaByName.get(file.name));
    if (!runtime.sampleNames.includes(file.name)) runtime.sampleNames.push(file.name);
    runtime.mediaChoiceByUri.set(mediaUri, file.name);
    runtime.activeScene.media.push({
      uri: mediaUri,
      type: file.type || 'image/png',
      filename: file.name,
      title: file.name,
      duration: 0,
      width: 0,
      height: 0,
      orientation: 0,
    });

    const side = Math.round(Math.min(dimensions.width, dimensions.height) * 0.7);
    const markup =
      '<shape id="' + shortLayerId() + '" label="' + file.name +
      '" startTime="0" endTime="' + dimensions.totalTimeMs +
      '" fillType="media" fillImage="' + mediaUri +
      '" mediaFillMode="' + (videoFile ? 'fit' : 'fill') + '" s=".rect">' +
      '<property name="size" type="vec2" value="' + side + ',' + side + '" />' +
      sceneCenter(dimensions) + '</shape>';
    const layer = layerFromMarkup(markup);
    if (!layer) return runtime.appendLogMessage('[EDIT] gagal membuat layer media');
    try {
      await runtime.waitMediaReady(file.name);
    } catch {}
    await appendLayerToScene(layer, file.name);
  }

  async function addAudioFileLayer(file) {
    if (!runtime.activeScene) return;
    const dimensions = currentSceneDimensions();
    const sourceUrl = URL.createObjectURL(file);
    const layer = layerFromMarkup(
      '<audio id="' + shortLayerId() + '" label="' + file.name +
        '" startTime="0" endTime="' + dimensions.totalTimeMs + '" src="' + sourceUrl + '" />',
    );
    if (!layer) return runtime.appendLogMessage('[EDIT] gagal menambah audio');

    const scene = sceneInCurrentContext();
    if (!Array.isArray(scene.audio)) scene.audio = [];
    const snapshot = runtime.sceneSnapshot();
    const audioEntry = {
      id: layer.id,
      label: file.name,
      src: sourceUrl,
      startTime: 0,
      endTime: dimensions.totalTimeMs,
      inTime: 0,
      outTime: 0,
    };
    layersInCurrentScene().push(layer);
    scene.audio.push(audioEntry);
    if (scene !== runtime.activeScene) runtime.activeScene.audio.push({ ...audioEntry });
    commitEdit(snapshot);
    runtime.appendLogMessage(
      '[EDIT] Tambah audio "' + file.name + '"' +
        (runtime.groupStack.length ? ' (di dalam grup)' : ''),
    );
    await refreshMediaKeepingGroup();

    runtime
      .uploadProjectFile(file)
      .then((uploaded) => {
        if (!uploaded) return;
        runtime.uploadedFiles.push({
          kind: 'audio',
          layerId: layer.id,
          name: file.name,
          file: uploaded.name,
          url: uploaded.url,
        });
        walkSceneTree(runtime.activeScene, (visitedScene) => {
          (visitedScene.layers || []).forEach((candidate) => {
            if (candidate.id === layer.id) candidate.src = uploaded.url;
          });
          (visitedScene.audio || []).forEach((entry) => {
            if (entry.id === layer.id) entry.src = uploaded.url;
          });
        });
        runtime.scheduleProjectSave();
      })
      .catch(() => {});
  }

  async function addElementFileLayer(file) {
    try {
      const markup = await file.text();
      const parsed = new DOMParser().parseFromString(markup, 'text/xml');
      if (!parsed.documentElement || parsed.querySelector('parsererror')) {
        throw new Error('XML tidak valid');
      }
      const importedScene = readSceneNode(parsed.documentElement);
      const dimensions = currentSceneDimensions();
      const wrapper = layerFromMarkup(
        '<embedScene id="' + shortLayerId() + '" label="' +
          (importedScene.title || file.name) +
          '" startTime="0" endTime="' + dimensions.totalTimeMs + '">' +
          sceneCenter(dimensions) + '</embedScene>',
      );
      if (!wrapper) throw new Error('gagal memuat elemen');
      wrapper.scene = importedScene;
      await appendLayerToScene(wrapper, importedScene.title || file.name);
    } catch (error) {
      runtime.appendLogMessage('[EDIT] Elemen gagal: ' + error.message);
    }
  }

  function closeAddMenu() {
    if (addMenu.element) {
      addMenu.element.remove();
      addMenu.element = null;
    }
  }

  function openFilePicker(kind, accept, onPicked) {
    let picker = document.querySelector('input.mc-' + kind);
    if (!picker) {
      picker = document.createElement('input');
      picker.type = 'file';
      picker.accept = accept;
      picker.className = 'mc-' + kind;
      picker.style.display = 'none';
      document.body.appendChild(picker);
      picker.addEventListener('change', () => {
        const picked = picker.files && picker.files[0];
        picker.value = '';
        if (picked) onPicked(picked);
      });
    }
    picker.click();
  }

  function openAddMenu(anchorButton) {
    closeAddMenu();
    const menu = document.createElement('div');
    menu.id = 'mc-add-menu';
    menu.innerHTML = '<h4>Bentuk</h4><div class="mc-shapes"></div><h4>Lapisan</h4><div class="mc-items"></div>';

    const shapeGrid = menu.querySelector('.mc-shapes');
    Object.keys(shapeLabels).forEach((shapeKey) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn sm';
      button.textContent = shapeLabels[shapeKey];
      button.addEventListener('click', () => {
        closeAddMenu();
        addShapeLayer(shapeKey);
      });
      shapeGrid.appendChild(button);
    });

    const itemList = menu.querySelector('.mc-items');
    const entries = [
      ['Teks', () => addTextLayer()],
      ['Media (Gambar / Video)', () => openFilePicker('media', 'image/*,video/*', (file) => addMediaFileLayer(file))],
      ['Audio / Musik', () => openFilePicker('audio', 'audio/*', (file) => addAudioFileLayer(file))],
      ['Kamera', () => addCameraLayer()],
      ['Null Object', () => addNullLayer()],
      ['Grup Kosong', () => addGroupLayer()],
      ['Elemen / Proyek (XML)', () => openFilePicker('elem', '.xml,text/xml', (file) => addElementFileLayer(file))],
    ];
    entries.forEach(([label, action]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn sm';
      button.textContent = label;
      button.addEventListener('click', () => {
        closeAddMenu();
        action();
      });
      itemList.appendChild(button);
    });

    document.body.appendChild(menu);
    const anchorRect = anchorButton.getBoundingClientRect();
    menu.style.left = Math.max(4, Math.min(anchorRect.left, innerWidth - 344)) + 'px';
    menu.style.top = Math.max(4, Math.min(anchorRect.bottom + 6, innerHeight - 430)) + 'px';
    addMenu.element = menu;
    setTimeout(() => {
      const dismissFromOutside = (event) => {
        if (event && event.target && menu.contains(event.target)) return;
        closeAddMenu();
        window.removeEventListener('pointerdown', dismissFromOutside);
      };
      window.addEventListener('pointerdown', dismissFromOutside);
    }, 0);
  }

  installTimelineStyles();
  installDialogStyles();
  installTimelineWheelZoom();

  window.initializeAddButton = function initializeAddButton() {
    const toolbar = document.querySelector('#pane-layer .tl-toolbar');
    if (!toolbar || document.getElementById('mc-add')) return;
    const button = document.createElement('button');
    button.id = 'mc-add';
    button.type = 'button';
    button.className = 'btn sm';
    button.textContent = '＋ Tambah';
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openAddMenu(button);
    });
    const countLabel = toolbar.querySelector('#layers-count');
    if (countLabel && countLabel.parentNode) {
      countLabel.parentNode.insertBefore(button, countLabel.nextSibling);
    } else {
      toolbar.insertBefore(button, toolbar.firstChild);
    }
  };

  publishLayerTools({
    replaceLayerMedia: replaceLayerMedia,
    copyLayer: copyLayer,
    splitLayersAtPlayhead: splitLayersAtPlayhead,
    duplicateLayers: duplicateLayers,
    copyLayersToClipboard: copyLayersToClipboard,
    pasteLayersFromClipboard: pasteLayersFromClipboard,
    captureLayerStyle: captureLayerStyle,
    applyClipboardStyle: applyClipboardStyle,
    selectEveryLayer: selectEveryLayer,
    removeLayer: removeLayer,
    openLayerMenu: openLayerMenu,
    shortLayerId: shortLayerId,
    currentSceneDimensions: currentSceneDimensions,
    refreshMediaKeepingGroup: refreshMediaKeepingGroup,
    walkSceneTree: walkSceneTree,
    centeredTransformMarkup: centeredTransformMarkup,
    layerFromMarkup: layerFromMarkup,
    appendLayerToScene: appendLayerToScene,
    addCameraLayer: addCameraLayer,
    addNullLayer: addNullLayer,
    addGroupLayer: addGroupLayer,
    addMediaFileLayer: addMediaFileLayer,
  });
}
