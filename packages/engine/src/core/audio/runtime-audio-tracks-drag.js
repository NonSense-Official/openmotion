import { sharedRuntimeState } from '../state/runtime-shared.js';

export function initRuntimeAudioTracksDrag(ctx) {
  const state = sharedRuntimeState;
  const pixelsPerMs = (...args) => ctx.pixelsPerMs(...args);

    function attachDropHandlers(row, labelEl, block, thumb, layer) {
      const onDragOver = (event) => {
        if (!event || !event.dataTransfer || ![...event.dataTransfer.types].includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        row.classList.add("tl-drop");
      };
      const clearDrop = () => row.classList.remove("tl-drop");
      const onDrop = (event) => {
        clearDrop();
        state.inspectorToggleValue = 0;
        document.body.classList.remove("dragging");
        if (!event || !event.dataTransfer) return;
        const files = [...(event.dataTransfer.files || [])];
        if (!files.length || layer.fillType !== "media") return;
        const uri = layer.fillVideo || layer.fillImage;
        const slot = (state.activeScene.media || []).find((entry) => entry.uri === uri);
        if (!slot) return;
        event.preventDefault();
        event.stopPropagation();
        state.replaceLayerMedia(layer, files[0]);
      };
      for (const el of [row, labelEl, block, thumb]) {
        el.addEventListener("dragover", onDragOver);
        el.addEventListener("dragleave", clearDrop);
        el.addEventListener("drop", onDrop);
      }
    }

    function makeEdgeHandle(layer, offsetMs, className, side) {
      const handle = document.createElement("i");
      handle.className = "tl-edge " + className;
      handle.title = side === "r" ? "Drag layer end" : "Drag layer start";
      handle.addEventListener("click", (event) => event.stopPropagation());
      handle.addEventListener("pointerdown", (event) => {
        if (event.button != null && event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        try { handle.setPointerCapture(event.pointerId); } catch {}
        const block = handle.parentElement;
        const snapshot = state.sceneSnapshot();
        const startX = event.clientX;
        const dragScale = pixelsPerMs();
        const originalStart = layer.startTime || 0;
        const originalEnd = layer.endTime != null ? layer.endTime : (state.activeScene.totalTime || 0);
        const companions = (state.selectedLayerIds && state.selectedLayerIds.size > 1 && state.selectedLayerIds.has(layer.id))
          ? state.selectedIdList().map((id) => state.resolveLayer(id)).filter((entry) => entry && entry !== layer)
              .map((entry) => ({ entry, start: entry.startTime || 0, end: entry.endTime != null ? entry.endTime : (state.activeScene.totalTime || 0) }))
          : [];
        let moved = false;
        const paintLive = () => {
          block.style.left = Math.round((offsetMs + (layer.startTime || 0)) * dragScale) + "px";
          block.style.width = Math.max(4, Math.round(((layer.endTime || 0) - (layer.startTime || 0)) * dragScale)) + "px";
        };
        const onMove = (moveEvent) => {
          const deltaMs = (moveEvent.clientX - startX) / dragScale;
          moved = Math.abs(moveEvent.clientX - startX) > 2;
          if (side === "r") layer.endTime = Math.max(originalStart + 100, originalEnd + deltaMs);
          else layer.startTime = Math.max(0, Math.min(originalEnd - 100, originalStart + deltaMs));
          for (const companion of companions) {
            if (side === "r") companion.entry.endTime = Math.max(companion.start + 100, companion.end + deltaMs);
            else companion.entry.startTime = Math.max(0, Math.min(companion.end - 100, companion.start + deltaMs));
          }
          if (moved) paintLive();
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          if (!moved) {
            layer.startTime = originalStart;
            layer.endTime = originalEnd;
            for (const companion of companions) {
              companion.entry.startTime = companion.start;
              companion.entry.endTime = companion.end;
            }
            return;
          }
          state.pushUndo(snapshot);
          state.isDirty = true;
          state.extendTimelineDuration(Math.max(layer.startTime || 0, layer.endTime || 0));
          state.appendLogMessage("[EDIT] Layer \"" + (layer.label || layer.id) + "\" duration " + Math.round(originalStart) + "→" + Math.round(originalEnd) + " ms  (" + Math.round(layer.startTime) + "–" + Math.round(layer.endTime) + " ms)");
          state.renderTimeline();
          if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      }, { passive: false });
      return handle;
    }

    function attachBlockDrag(block, layer, offsetMs) {
      block.addEventListener("pointerdown", (event) => {
        if (event.button != null && event.button !== 0) return;
        if (event.target && event.target.classList && event.target.classList.contains("tl-edge")) return;
        const snapshot = state.sceneSnapshot();
        const startX = event.clientX;
        const dragScale = pixelsPerMs();
        const originalStart = layer.startTime || 0;
        const originalEnd = layer.endTime != null ? layer.endTime : (state.activeScene.totalTime || 0);
        const companions = (state.selectedLayerIds && state.selectedLayerIds.size > 1 && state.selectedLayerIds.has(layer.id))
          ? state.selectedIdList().map((id) => state.resolveLayer(id)).filter((entry) => entry && entry !== layer)
              .map((entry) => ({ entry, start: entry.startTime || 0, end: entry.endTime != null ? entry.endTime : (state.activeScene.totalTime || 0) }))
          : [];
        let moved = false;
        const onMove = (moveEvent) => {
          const deltaPx = moveEvent.clientX - startX;
          if (!moved && Math.abs(deltaPx) < 5) return;
          moved = Math.abs(deltaPx) >= 5;
          if (!moved) return;
          const durationMs = originalEnd - originalStart;
          const nextStart = Math.max(0, originalStart + deltaPx / dragScale);
          layer.startTime = nextStart;
          layer.endTime = nextStart + durationMs;
          for (const companion of companions) {
            const shift = nextStart - originalStart;
            companion.entry.startTime = Math.max(0, companion.start + shift);
            companion.entry.endTime = companion.entry.startTime + (companion.end - companion.start);
          }
          block.style.left = Math.round((offsetMs + nextStart) * dragScale) + "px";
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (!moved) return;
          state.pushUndo(snapshot);
          state.isDirty = true;
          state.extendTimelineDuration(Math.max(layer.startTime || 0, layer.endTime || 0));
          state.appendLogMessage("[EDIT] Layer \"" + (layer.label || layer.id) + "\" moved to " + Math.round(layer.startTime) + " ms");
          state.renderTimeline();
          if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      }, { passive: false });
    }

    function attachLabelReorder(row, labelEl, layer) {
      labelEl.addEventListener("pointerdown", (event) => {
        if (event.button != null && event.button !== 0) return;
        if (event.target && event.target.closest && event.target.closest("button, .tl-thumb, .tl-edge")) return;
        const snapshot = state.sceneSnapshot();
        const startY = event.clientY;
        let active = false;
        const onMove = (moveEvent) => {
          const deltaY = moveEvent.clientY - startY;
          if (!active && Math.abs(deltaY) < 7) return;
          if (!active) {
            active = true;
            row.classList.add("tl-reorder");
            row.style.zIndex = "6";
          }
          row.style.transform = "translateY(" + deltaY + "px)";
        };
        const onUp = (upEvent) => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          row.classList.remove("tl-reorder");
          row.style.transform = "";
          row.style.zIndex = "";
          if (!active) return;
          const parentArray = state.findParentArray(layer);
          if (!parentArray || parentArray.length < 2) return;
          const siblingRows = [...document.querySelectorAll(".tl-track")]
            .filter((candidate) => candidate.layerRef && state.findParentArray(candidate.layerRef) === parentArray && candidate !== row);
          if (!siblingRows.length) return;
          let insertAt = 0;
          while (insertAt < siblingRows.length) {
            const rect = siblingRows[insertAt].getBoundingClientRect();
            if (upEvent.clientY < rect.top + rect.height / 2) break;
            insertAt++;
          }
          const domOrder = siblingRows.map((candidate) => candidate.layerRef);
          domOrder.splice(insertAt, 0, layer);
          const reordered = domOrder.slice().reverse().filter((entry) => parentArray.indexOf(entry) >= 0);
          for (const entry of parentArray) {
            if (reordered.indexOf(entry) < 0) reordered.push(entry);
          }
          if (reordered.length !== parentArray.length) return;
          const oldIndex = parentArray.indexOf(layer);
          const newIndex = reordered.indexOf(layer);
          if (oldIndex === newIndex) return;
          state.pushUndo(snapshot);
          parentArray.splice(0, parentArray.length, ...reordered);
          state.isDirty = true;
          state.appendLogMessage("[EDIT] Layer \"" + (layer.label || layer.id) + "\" order " + (oldIndex + 1) + " → " + (newIndex + 1));
          state.renderTimeline();
          if (state.renderEngine) state.renderEngine.renderAt(state.playheadTimeMs);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      }, { passive: false });
    }

  return {
    attachDropHandlers,
    makeEdgeHandle,
    attachBlockDrag,
    attachLabelReorder,
  };
}
