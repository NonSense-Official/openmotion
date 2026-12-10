import { registerRuntimeExports } from '../core/runtime-shared.js';
import { parseHexColor, createElasticEasing, parseEasingExpression, resolveEasingFunction } from '../core/easing.js';
import { evaluateLayerGain, indexSceneHierarchy, formatRgbaString } from '../core/geometry.js';
import { WebGLRenderEngine, probeExportCapabilities } from '../effects/webgl-engine.js';
import { getActiveScene, groupStackRef, getRuntimeState } from '../core/engine-runtime.js';

export function initDesktopMultiSelect(context) {
  const live = context.liveState;
  const { sceneSnapshot, pushUndo, findParentArray } = context.undoBridge;

  const selectedIds = new Set();
  let longPressTimer = null;
  let pressTracking = null;
  let suppressClicksUntil = 0;
  let listenersBound = false;

  function ensureSelectionStyles() {
    const styleElement = document.getElementById("mc-mc-style") || document.getElementById("mc-feature-style");
    if (!styleElement || styleElement.textContent.includes("#mcMultiBar")) return;
    styleElement.textContent += `
#mcMultiBar{position:fixed;top:52px;left:50%;transform:translateX(-50%);z-index:902;display:flex;gap:8px;background:var(--panel);border:1px solid var(--line2);border-radius:12px;padding:8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
#mcMultiBar button{background:var(--card);border:1px solid var(--line2);color:var(--text);border-radius:8px;padding:7px 12px;font-size:13px;cursor:pointer}
#mcMultiBar button:hover{background:var(--card2)}
#mcMultiBar .primary{background:var(--accent)!important;color:#03231A!important;border-color:transparent!important}
.tl-label.mc-multi{outline:2px solid var(--accent);border-radius:6px;background:rgba(0,255,169,.08)}
.tl-eye.mc-multi{color:var(--accent)}
.tl-block.mc-multi{outline:1px solid var(--accent);box-shadow:0 0 0 1px var(--accent)}
`;
  }

  function layerIdForElement(element) {
    const label = element.closest ? element.closest(".tl-label") : null;
    if (label && label.dataset) return label.dataset.key;
    return element.dataset ? element.dataset.key : undefined;
  }

  function buildSelectionBar() {
    const bar = document.createElement("div");
    bar.id = "mcMultiBar";
    const actions = [
      ["mcMGroup", "Grup", "primary", () => groupSelectedLayers()],
      ["mcMDelete", "Hapus", "", () => deleteSelectedLayers()],
      ["mcMClear", "Batal", "", () => clearSelection()]
    ];
    for (const [id, label, className, handler] of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.id = id;
      button.textContent = label;
      if (className) button.className = className;
      button.addEventListener("click", handler);
      bar.appendChild(button);
    }
    document.body.appendChild(bar);
    return bar;
  }

  function refreshSelectionUi() {
    ensureSelectionStyles();
    const existingBar = document.getElementById("mcMultiBar");
    const showBar = selectedIds.size > 0 && !document.getElementById("mc-mobile-root");
    if (showBar && !existingBar) buildSelectionBar();
    if (!showBar && existingBar) existingBar.remove();

    document.body.classList.toggle("mc-in-multiselect", selectedIds.size > 0);
    document.querySelectorAll(".tl-label, .tl-block, .tl-eye").forEach(element => {
      const id = layerIdForElement(element);
      element.classList.toggle("mc-multi", Boolean(id && selectedIds.has(id)));
    });
    if (typeof window.mcOnMultiSelectChanged === "function") {
      window.mcOnMultiSelectChanged([...selectedIds]);
    }
  }

  function toggleSelection(id) {
    if (!id) return;
    if (selectedIds.has(id)) selectedIds.delete(id);
    else selectedIds.add(id);
    refreshSelectionUi();
  }

  function clearSelection() {
    selectedIds.clear();
    refreshSelectionUi();
  }

  function selectedIdList() {
    return [...selectedIds];
  }

  function resolveSelectedLayers() {
    return selectedIdList().map(id => live.resolveLayer(id)).filter(Boolean);
  }

  function layersForAlignment() {
    if (selectedIds.size) return resolveSelectedLayers();
    const current = live.currentLayer();
    return current ? [current] : [];
  }

  function finishSceneEdit(snapshot, options = {}) {
    pushUndo(snapshot);
    live.isDirty = true;
    if (options.clearSelection) selectedIds.clear();
    if (options.refreshSelection) refreshSelectionUi();
    if (options.timeline) live.renderTimeline();
    if (live.renderEngine) live.renderEngine.renderAt(live.playheadTimeMs);
    if (options.save) live.scheduleProjectSave();
  }

  function buildGroupFromXml(layers, meta, startMs, endMs) {
    const layerXml = layers.map(layer => layer.sourceXml || "");
    if (layerXml.some(xml => !xml)) return null;
    const innerScene =
      `<scene title="Grup" width="${meta.width}" height="${meta.height}" exportWidth="${meta.width}" exportHeight="${meta.height}" ` +
      `precompose="dynamicResolution" bgcolor="#ff000000" totalTime="${endMs - startMs}" fps="${meta.fps}">` +
      `${layerXml.join("")}</scene>`;
    const groupXml =
      `<embedScene id="${live.shortLayerId()}" label="Grup" startTime="${startMs}" endTime="${endMs}">` +
      innerScene +
      live.centeredTransformMarkup(Math.round(meta.width / 2), Math.round(meta.height / 2), 1) +
      `</embedScene>`;
    return live.layerFromMarkup(groupXml);
  }

  function buildGroupObject(layers, meta, startMs, endMs) {
    return {
      id: `group_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      tag: "group",
      label: "Grup",
      startTime: startMs,
      endTime: endMs,
      inTime: 0,
      outTime: endMs - startMs,
      transform: {
        location: { value: [meta.width / 2, meta.height / 2, 0], kfs: [] },
        scale: { value: [1, 1], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      scene: {
        title: "Grup",
        width: meta.width,
        height: meta.height,
        totalTime: endMs - startMs,
        fps: meta.fps,
        layers: layers.map(layer => {
          const copy = live.copyLayer(layer);
          copy.startTime = Math.max(0, (copy.startTime || 0) - startMs);
          if (copy.endTime != null) copy.endTime = Math.max(0, copy.endTime - startMs);
          return copy;
        })
      },
      effects: []
    };
  }

  function applyGroupMode(group, mode) {
    if (mode === "mask") {
      group.mask = true;
      group.label = "Masking Grup";
      const firstChild = group.scene && group.scene.layers && group.scene.layers[0];
      if (firstChild) {
        firstChild.mask = true;
        firstChild.maskType = "alpha";
      }
    } else if (mode === "exclude") {
      group.blendMode = "exclude";
      group.label = "Exclude Grup";
    }
  }

  function groupSelectedLayers(mode) {
    if (!getActiveScene()) {
      clearSelection();
      return;
    }
    const layers = resolveSelectedLayers();
    if (!layers.length) {
      clearSelection();
      return;
    }
    const parents = new Set(layers.map(layer => findParentArray(layer)));
    if (parents.size > 1) {
      live.appendLogMessage("[GRUP] pilih layer dari tempat yang sama dulu");
      return;
    }
    const parentLayers = parents.values().next().value;
    if (!parentLayers) {
      clearSelection();
      return;
    }

    const meta = live.currentSceneDimensions();
    const snapshot = sceneSnapshot();
    const startMs = Math.min(...layers.map(layer => layer.startTime || 0));
    const endMs = Math.max(...layers.map(layer => layer.endTime != null ? layer.endTime : meta.totalTimeMs));
    const group = buildGroupFromXml(layers, meta, startMs, endMs) || buildGroupObject(layers, meta, startMs, endMs);
    applyGroupMode(group, mode);

    const insertionIndex = parentLayers.indexOf(layers[0]);
    for (const layer of layers) {
      const owner = findParentArray(layer);
      if (!owner) continue;
      const index = owner.indexOf(layer);
      if (index >= 0) owner.splice(index, 1);
    }
    if (insertionIndex >= 0) parentLayers.splice(insertionIndex, 0, group);
    else parentLayers.push(group);

    finishSceneEdit(snapshot, { clearSelection: true, refreshSelection: true, timeline: true });
    live.appendLogMessage(`[GRUP] ${layers.length} layer digabung jadi "${group.label}"`);
    live.selectLayer(group);
  }

  function measureLayer(layer, meta) {
    let width = 100;
    let height = 100;
    try {
      if (live.renderEngine && typeof live.renderEngine.measureLayerSize === "function") {
        const measured = live.renderEngine.measureLayerSize(layer, layer.ownerScene || getActiveScene());
        const fitted = typeof live.renderEngine.scaleSizeToWorkHeight === "function" ? live.renderEngine.scaleSizeToWorkHeight(layer, measured) : measured;
        if (fitted && fitted[0] > 0 && fitted[1] > 0) {
          width = fitted[0];
          height = fitted[1];
        }
      }
    } catch {}
    if (width === 100 && height === 100 && layer.size) {
      const sizeValues = Array.isArray(layer.size.value) ? layer.size.value : layer.size;
      if (Array.isArray(sizeValues)) {
        width = sizeValues[0] || width;
        height = sizeValues[1] || height;
      }
    }
    let centerX = meta.width / 2;
    let centerY = meta.height / 2;
    const location = layer.transform && layer.transform.location;
    if (location) {
      const values = Array.isArray(location.value) ? location.value : location;
      if (Array.isArray(values)) {
        centerX = values[0];
        centerY = values[1];
      }
    }
    return {
      layer,
      width,
      height,
      centerX,
      centerY,
      left: centerX - width / 2,
      right: centerX + width / 2,
      top: centerY - height / 2,
      bottom: centerY + height / 2
    };
  }

  function moveLayer(layer, deltaX, deltaY, meta) {
    if (Math.abs(deltaX) < 0.001 && Math.abs(deltaY) < 0.001) return;
    layer.transform = layer.transform || {};
    if (!layer.transform.location) {
      layer.transform.location = {
        value: [Math.round(meta.width / 2 + deltaX), Math.round(meta.height / 2 + deltaY), 0],
        kfs: []
      };
      return;
    }
    const location = layer.transform.location;
    if (Array.isArray(location.value)) {
      location.value[0] = Math.round(location.value[0] + deltaX);
      location.value[1] = Math.round(location.value[1] + deltaY);
      if (Array.isArray(location.kfs)) {
        for (const keyframe of location.kfs) {
          if (!Array.isArray(keyframe.value)) continue;
          keyframe.value[0] = Math.round(keyframe.value[0] + deltaX);
          keyframe.value[1] = Math.round(keyframe.value[1] + deltaY);
        }
      }
    } else if (Array.isArray(location)) {
      location[0] = Math.round(location[0] + deltaX);
      location[1] = Math.round(location[1] + deltaY);
    }
  }

  function alignLayersOnCanvas(kind) {
    if (!getActiveScene()) return;
    const layers = layersForAlignment();
    if (!layers.length) {
      live.appendLogMessage("[ALIGN] Pilih layer terlebih dahulu");
      return;
    }
    const meta = live.currentSceneDimensions();
    const snapshot = sceneSnapshot();
    const boxes = layers.map(layer => measureLayer(layer, meta));
    const single = boxes.length === 1 ? boxes[0] : null;
    const moveBox = (box, deltaX, deltaY) => moveLayer(box.layer, deltaX, deltaY, meta);
    const logMessages = {
      left: "[ALIGN] Rata Kiri Layar",
      "center-h": "[ALIGN] Tengah Horizontal Layar",
      right: "[ALIGN] Rata Kanan Layar",
      top: "[ALIGN] Rata Atas Layar",
      "center-v": "[ALIGN] Tengah Vertikal Layar",
      bottom: "[ALIGN] Rata Bawah Layar",
      "distribute-h": "[ALIGN] Distribusi Horizontal Layar",
      "distribute-v": "[ALIGN] Distribusi Vertikal Layar"
    };

    switch (kind) {
      case "left": {
        const target = single ? 0 : Math.min(...boxes.map(box => box.left));
        boxes.forEach(box => moveBox(box, target - box.left, 0));
        break;
      }
      case "center-h": {
        const target = single
          ? meta.width / 2
          : (Math.min(...boxes.map(box => box.left)) + Math.max(...boxes.map(box => box.right))) / 2;
        boxes.forEach(box => moveBox(box, target - box.centerX, 0));
        break;
      }
      case "right": {
        const target = single ? meta.width : Math.max(...boxes.map(box => box.right));
        boxes.forEach(box => moveBox(box, target - box.right, 0));
        break;
      }
      case "top": {
        const target = single ? 0 : Math.min(...boxes.map(box => box.top));
        boxes.forEach(box => moveBox(box, 0, target - box.top));
        break;
      }
      case "center-v": {
        const target = single
          ? meta.height / 2
          : (Math.min(...boxes.map(box => box.top)) + Math.max(...boxes.map(box => box.bottom))) / 2;
        boxes.forEach(box => moveBox(box, 0, target - box.centerY));
        break;
      }
      case "bottom": {
        const target = single ? meta.height : Math.max(...boxes.map(box => box.bottom));
        boxes.forEach(box => moveBox(box, 0, target - box.bottom));
        break;
      }
      case "distribute-h":
      case "distribute-v": {
        const horizontal = kind === "distribute-h";
        if (single) {
          moveBox(single, horizontal ? meta.width / 2 - single.centerX : 0, horizontal ? 0 : meta.height / 2 - single.centerY);
        } else if (boxes.length > 2) {
          const axis = horizontal ? "centerX" : "centerY";
          const ordered = [...boxes].sort((a, b) => a[axis] - b[axis]);
          const first = ordered[0][axis];
          const step = (ordered[ordered.length - 1][axis] - first) / (ordered.length - 1);
          ordered.forEach((box, index) => {
            if (index === 0 || index === ordered.length - 1) return;
            const delta = first + index * step - box[axis];
            moveBox(box, horizontal ? delta : 0, horizontal ? 0 : delta);
          });
        }
        break;
      }
      default:
        break;
    }

    if (logMessages[kind]) live.appendLogMessage(logMessages[kind]);
    finishSceneEdit(snapshot, { save: true });
  }

  function layerDuration(layer, totalMs) {
    return (layer.endTime != null ? layer.endTime : totalMs) - (layer.startTime || 0);
  }

  function alignLayersOnTimeline(mode) {
    if (!getActiveScene()) return;
    const layers = layersForAlignment();
    if (!layers.length) {
      live.appendLogMessage("[ALIGN] Pilih layer terlebih dahulu");
      return;
    }
    const meta = live.currentSceneDimensions();
    const totalMs = meta.totalTimeMs || (getActiveScene() ? getActiveScene().totalTime : 3000);
    const snapshot = sceneSnapshot();

    if (mode === "left") {
      const earliestStart = Math.min(...layers.map(layer => layer.startTime || 0));
      for (const layer of layers) {
        const duration = layerDuration(layer, totalMs);
        layer.startTime = earliestStart;
        layer.endTime = earliestStart + duration;
      }
      live.appendLogMessage(`[TIMELINE] Rata Kiri Timeline (${earliestStart} ms)`);
    } else if (mode === "right") {
      const latestEnd = Math.max(...layers.map(layer => layer.endTime != null ? layer.endTime : totalMs));
      for (const layer of layers) {
        const duration = layerDuration(layer, totalMs);
        layer.endTime = latestEnd;
        layer.startTime = Math.max(0, latestEnd - duration);
      }
      live.appendLogMessage(`[TIMELINE] Rata Kanan Timeline (${latestEnd} ms)`);
    } else if (mode === "distribute") {
      if (layers.length <= 2) {
        live.appendLogMessage("[TIMELINE] Distribusi memerlukan minimal 3 layer");
        return;
      }
      const ordered = [...layers].sort((a, b) => (a.startTime || 0) - (b.startTime || 0));
      const firstStart = ordered[0].startTime || 0;
      const step = ((ordered[ordered.length - 1].startTime || 0) - firstStart) / (ordered.length - 1);
      ordered.forEach((layer, index) => {
        const duration = layerDuration(layer, totalMs);
        layer.startTime = Math.round(firstStart + index * step);
        layer.endTime = layer.startTime + duration;
      });
      live.appendLogMessage("[TIMELINE] Distribusi Timeline Selesai");
    }

    finishSceneEdit(snapshot, { timeline: true, save: true });
  }

  function ungroupLayer(groupLayer) {
    const group = groupLayer || live.currentLayer();
    if (!group || !live.isGroupLayer(group)) {
      live.appendLogMessage("[GRUP] Pilih layer grup terlebih dahulu");
      return;
    }
    const parentLayers = findParentArray(group);
    if (!parentLayers) return;
    const groupIndex = parentLayers.indexOf(group);
    if (groupIndex < 0) return;

    const snapshot = sceneSnapshot();
    const children = (group.scene && group.scene.layers) || [];
    const groupStart = group.startTime || 0;
    const released = children.map(child => {
      const copy = live.copyLayer(child);
      copy.startTime = (copy.startTime || 0) + groupStart;
      if (copy.endTime != null) copy.endTime += groupStart;
      return copy;
    });
    parentLayers.splice(groupIndex, 1, ...released);

    finishSceneEdit(snapshot, { timeline: true });
    live.appendLogMessage(`[GRUP] Grup dibubarkan menjadi ${children.length} layer`);
    live.selectLayer(null);
  }

  function enterGroup(groupLayer) {
    const group = groupLayer || live.currentLayer();
    if (!group || !live.isGroupLayer(group)) return;
    live.enterGroupScene(group);
    if (typeof window.mcOnGroupStateChanged === "function") {
      window.mcOnGroupStateChanged(groupStackRef.value.length, live.sceneBreadcrumbText());
    }
  }

  function exitGroup() {
    if (!groupStackRef.value.length) return;
    live.exitGroupScene();
    if (typeof window.mcOnGroupStateChanged === "function") {
      window.mcOnGroupStateChanged(groupStackRef.value.length, live.sceneBreadcrumbText());
    }
  }

  function deleteSelectedLayers() {
    if (!getActiveScene()) {
      clearSelection();
      return;
    }
    const layers = resolveSelectedLayers();
    if (!layers.length) {
      clearSelection();
      return;
    }
    const snapshot = sceneSnapshot();
    for (const layer of layers) {
      const owner = findParentArray(layer);
      if (!owner) continue;
      const index = owner.indexOf(layer);
      if (index >= 0) owner.splice(index, 1);
    }
    finishSceneEdit(snapshot, { clearSelection: true, refreshSelection: true, timeline: true });
    live.appendLogMessage(`[EDIT] ${layers.length} layer dihapus`);
  }

  function timelineRowFromEvent(event) {
    if (!event.target || !event.target.closest) return null;
    return event.target.closest(".tl-label") || event.target.closest(".tl-block");
  }

  function stopPressTracking() {
    clearTimeout(longPressTimer);
    pressTracking = null;
  }

  function bindSelectionListeners() {
    if (listenersBound) return;
    listenersBound = true;
    ensureSelectionStyles();

    document.addEventListener("pointerdown", event => {
      const row = timelineRowFromEvent(event);
      const id = row && row.dataset && row.dataset.key;
      if (!id) return;
      pressTracking = { id, x: event.clientX, y: event.clientY, moved: false };
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(() => {
        if (pressTracking && pressTracking.id === id && !pressTracking.moved) {
          suppressClicksUntil = Date.now() + 1600;
          toggleSelection(id);
        }
      }, 420);
    }, true);

    document.addEventListener("pointermove", event => {
      if (!pressTracking) return;
      const distance = Math.abs(event.clientX - pressTracking.x) + Math.abs(event.clientY - pressTracking.y);
      if (distance > 6) pressTracking.moved = true;
    }, true);

    document.addEventListener("pointerup", stopPressTracking, true);
    document.addEventListener("pointercancel", stopPressTracking, true);

    document.addEventListener("click", event => {
      if (Date.now() < suppressClicksUntil && event.target.closest) {
        const suppressedTarget = event.target.closest(".tl-eye") || event.target.closest(".tl-thumb");
        if (suppressedTarget) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
        }
      }
      if (!selectedIds.size || !event.target.closest) return;
      if (event.target.closest("#mcMultiBar, #mc-navbar-select, #mc-select-bottom-bar")) return;

      const row = timelineRowFromEvent(event);
      if (row && row.dataset && row.dataset.key) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        toggleSelection(row.dataset.key);
        return;
      }
      const insideTimeline = event.target.closest("#mc-bottom-container, #pane-layer, .tl-timeline");
      if (!insideTimeline) clearSelection();
    }, true);

    document.addEventListener("keydown", event => {
      if (!selectedIds.size) return;
      const target = event.target;
      const tagName = target && target.tagName;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(tagName) || (target && target.isContentEditable)) return;
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteSelectedLayers();
      } else if (event.key === "Escape") {
        clearSelection();
      }
    }, true);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") clearSelection();
    }, true);
  }

  bindSelectionListeners();
  setInterval(() => {
    const needsAddButton =
      document.querySelector("#pane-layer .tl-toolbar") &&
      !document.getElementById("mc-add") &&
      typeof window.initializeAddButton === "function";
    if (!needsAddButton) return;
    try {
      window.initializeAddButton();
    } catch {}
  }, 1200);

  registerRuntimeExports({
    selectedLayerIds: selectedIds,
    refreshSelectionUi: refreshSelectionUi,
    selectedIdList: selectedIdList,
    toggleSelection: toggleSelection,
    clearSelection: clearSelection,
    groupSelectedLayers: groupSelectedLayers,
    alignLayersOnCanvas: alignLayersOnCanvas,
    alignLayersOnTimeline: alignLayersOnTimeline,
    ungroupLayer: ungroupLayer,
    enterGroup: enterGroup,
    exitGroup: exitGroup,
    deleteSelectedLayers: deleteSelectedLayers
  });
}
