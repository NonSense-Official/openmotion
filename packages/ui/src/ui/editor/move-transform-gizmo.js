const HANDLE_COLOR = '#e5e5e5';
const PIVOT_COLOR = '#ffd600';
const HANDLE_OUTLINE = '#141620';
const ROTATION_HANDLE_DISTANCE = 24;
const SCALE_DRAG_RANGE = 150;

function multiplyMatrixInPlace(target, next) {
  const [a, b, c, d, e, f] = target;
  target[0] = a * next[0] + c * next[1];
  target[1] = b * next[0] + d * next[1];
  target[2] = a * next[2] + c * next[3];
  target[3] = b * next[2] + d * next[3];
  target[4] = a * next[4] + c * next[5] + e;
  target[5] = b * next[4] + d * next[5] + f;
}

function createMatrixRecorder() {
  const recorder = {
    matrix: [1, 0, 0, 1, 0, 0],
    translate(offsetX, offsetY) {
      multiplyMatrixInPlace(this.matrix, [1, 0, 0, 1, offsetX, offsetY]);
    },
    rotate(angleRadians) {
      const cosine = Math.cos(angleRadians);
      const sine = Math.sin(angleRadians);
      multiplyMatrixInPlace(this.matrix, [cosine, sine, -sine, cosine, 0, 0]);
    },
    scale(scaleX, scaleY) {
      multiplyMatrixInPlace(this.matrix, [scaleX, 0, 0, scaleY, 0, 0]);
    },
    transform(a, b, c, d, e, f) {
      multiplyMatrixInPlace(this.matrix, [a, b, c, d, e, f]);
    },
  };
  return recorder;
}

function applyMatrixToPoint(matrix, pointX, pointY) {
  return {
    x: matrix[0] * pointX + matrix[2] * pointY + matrix[4],
    y: matrix[1] * pointX + matrix[3] * pointY + matrix[5],
  };
}

function distanceBetween(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function pointInsideQuadrilateral(point, corners) {
  const sideSigns = corners.map((corner, index) => {
    const nextCorner = corners[(index + 1) % corners.length];
    return (
      (point.x - nextCorner.x) * (corner.y - nextCorner.y) -
      (corner.x - nextCorner.x) * (point.y - nextCorner.y)
    );
  });
  const firstSideIsNegative = sideSigns[0] < 0;
  return sideSigns.every((sign) => (sign < 0) === firstSideIsNegative);
}

export function createGizmoController(dependencies) {
  const {
    mcInternal,
    stageElement,
    gizmoCanvas,
    getCurrentLayer,
    ensureTransform,
    setTransformPropertyValue,
    updateMoveTransformReadouts,
    isAspectRatioLinked,
    isScreenLocked,
  } = dependencies;

  let currentDrag = null;

  function findCompositionParent(scene, layer) {
    if (scene?.layers?.includes(layer)) return null;
    for (const candidate of scene?.layers || []) {
      if (candidate.tag === 'embedScene' && candidate.scene?.layers?.includes(layer)) return candidate;
      if (candidate.scene) {
        const nested = findCompositionParent(candidate.scene, layer);
        if (nested) return nested;
      }
    }
    return null;
  }

  // Progress is null outside a layer time range, exactly like the renderer:
  // such a layer is not on screen at the playhead, so it gets no outline.
  // Evaluating it at progress 0 instead froze every inactive selected layer
  // at its start pose while the timeline played. Only the active layer may
  // be measured outside its range (clamped to the nearest edge) so its
  // handles stay grabbable while scrubbing past it.
  function clampedProgress(layer, scenePlayheadMs) {
    if (scenePlayheadMs < (layer.startTime || 0)) return 0;
    return 1;
  }

  function measureLayerGeometry(layer, options = {}) {
    const engine = mcInternal.renderEngine;
    if (!engine?.scene || !engine.canvas) return null;

    const canvasBounds = engine.canvas.getBoundingClientRect();
    if (!canvasBounds.width || !engine.scene.height) return null;
    const displayScale = canvasBounds.height / engine.scene.height;

    const playheadMs = mcInternal.playheadTimeMs || 0;
    const composition = findCompositionParent(engine.scene, layer);
    const scenePlayheadMs = composition ? playheadMs - (composition.startTime || 0) : playheadMs;
    const sampledValue = engine.layerProgressAtTime ? engine.layerProgressAtTime(layer, scenePlayheadMs) : 0;
    if (sampledValue === null && !options.allowOutsideRange) return null;
    const layerDurationMs = Math.max(0, (layer.endTime || 0) - (layer.startTime || 0));
    const layerElapsedMs = Math.min(
      layerDurationMs,
      Math.max(0, scenePlayheadMs - (layer.startTime || 0)),
    );
    const localTimeSeconds = layerElapsedMs / 1000;
    const progress = sampledValue !== null ? sampledValue : clampedProgress(layer, scenePlayheadMs);
    const evaluatedTransform = engine.evaluateLayerTransform
      ? engine.evaluateLayerTransform(layer, progress, localTimeSeconds)
      : null;
    if (!evaluatedTransform) return null;

    const recorder = createMatrixRecorder();
    if (composition) {
      const compositionProgress = engine.layerProgressAtTime
        ? engine.layerProgressAtTime(composition, playheadMs)
        : 0;
      if (compositionProgress === null && !options.allowOutsideRange) return null;
      const compositionDurationMs = Math.max(
        0,
        (composition.endTime || 0) - (composition.startTime || 0),
      );
      const compositionElapsed = Math.min(
        compositionDurationMs,
        Math.max(0, playheadMs - (composition.startTime || 0)),
      ) / 1000;
      const compositionTransform = engine.evaluateLayerTransform(
        composition,
        compositionProgress !== null ? compositionProgress : clampedProgress(composition, playheadMs),
        compositionElapsed,
      );
      engine.applyLayerChainTransform(recorder, composition, compositionTransform, displayScale, compositionElapsed);
      const compositionSize = engine.measureLayerSize(composition, engine.scene);
      recorder.scale(
        compositionSize[0] / composition.scene.width,
        compositionSize[1] / composition.scene.height,
      );
      recorder.translate(-composition.scene.width / 2, -composition.scene.height / 2);
      engine.applyLayerChainTransform(recorder, layer, evaluatedTransform, 1, localTimeSeconds);
    } else {
      engine.applyLayerChainTransform(recorder, layer, evaluatedTransform, displayScale, localTimeSeconds);
    }
    const naturalSize = engine.measureLayerSize ? engine.measureLayerSize(layer, engine.scene) : [100, 100];

    return {
      matrix: recorder.matrix,
      displayWidth: naturalSize[0] * (composition ? 1 : displayScale),
      displayHeight: naturalSize[1] * (composition ? 1 : displayScale),
      viewRect: canvasBounds,
      scaleFactor: displayScale,
      alpha: evaluatedTransform.alpha,
    };
  }

  function transformPoint(matrix, pointX, pointY) {
    return applyMatrixToPoint(matrix, pointX, pointY);
  }

  function buildHandlePositions(geometry) {
    const { matrix, displayWidth: width, displayHeight: height } = geometry;
    const corners = {
      nw: transformPoint(matrix, -width / 2, -height / 2),
      ne: transformPoint(matrix, width / 2, -height / 2),
      se: transformPoint(matrix, width / 2, height / 2),
      sw: transformPoint(matrix, -width / 2, height / 2),
    };
    const pivot = transformPoint(matrix, 0, 0);
    const topMiddle = transformPoint(matrix, 0, -height / 2);
    const outward = { x: -matrix[2], y: -matrix[3] };
    const outwardLength = Math.hypot(outward.x, outward.y) || 1;
    const rotationHandle = {
      x: topMiddle.x + (outward.x / outwardLength) * ROTATION_HANDLE_DISTANCE,
      y: topMiddle.y + (outward.y / outwardLength) * ROTATION_HANDLE_DISTANCE,
    };
    return { ...corners, pivot, topMiddle, rotationHandle };
  }

  function paintHandle(context, point, radius, fillColor, lineWidth) {
    context.beginPath();
    context.arc(point.x, point.y, radius, 0, Math.PI * 2);
    context.fillStyle = fillColor;
    context.fill();
    context.strokeStyle = HANDLE_OUTLINE;
    context.lineWidth = lineWidth;
    context.stroke();
  }

  function liveStageElement() {
    const stage = document.getElementById('mc-preview-stage') || stageElement;
    if (stage && gizmoCanvas && gizmoCanvas.parentElement !== stage) {
      stage.appendChild(gizmoCanvas);
    }
    return stage;
  }

  function cornersAreFinite(corners) {
    return corners.every((corner) => Number.isFinite(corner.x) && Number.isFinite(corner.y));
  }

  function drawGizmo() {
    if (!gizmoCanvas) return;
    const context = gizmoCanvas.getContext('2d');
    if (!context) return;

    const stage = liveStageElement();
    if (!stage) {
      // No stage to draw on: clear instead of leaving the last outlines
      // frozen on a detached canvas.
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, gizmoCanvas.width, gizmoCanvas.height);
      return;
    }
    const stageBounds = stage.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(stageBounds.width * ratio);
    const pixelHeight = Math.round(stageBounds.height * ratio);
    if (gizmoCanvas.width !== pixelWidth || gizmoCanvas.height !== pixelHeight) {
      gizmoCanvas.width = pixelWidth;
      gizmoCanvas.height = pixelHeight;
    }

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, pixelWidth, pixelHeight);

    const layer = getCurrentLayer();
    if (!layer || layer.hidden || layer.tag === 'audio') {
      // Multi-select can exist without an active layer (Select All does not
      // pick one); its outlines still have to track the playhead.
      const selectedIds = mcInternal.selectedLayerIds;
      if (!selectedIds || selectedIds.size < 2) return;
      context.save();
      try {
        context.scale(ratio, ratio);
        context.strokeStyle = HANDLE_COLOR;
        context.lineWidth = 1.8;
        context.setLineDash([]);
        for (const id of selectedIds) {
          try {
            const other = mcInternal.resolveLayer ? mcInternal.resolveLayer(id) : null;
            if (!other || other.hidden || other.tag === 'audio') continue;
            const otherGeometry = measureLayerGeometry(other);
            if (!otherGeometry) continue;
            if (otherGeometry.alpha !== undefined && Math.abs(otherGeometry.alpha) <= 0.002) continue;
            const otherHandles = buildHandlePositions(otherGeometry);
            const otherCorners = [otherHandles.nw, otherHandles.ne, otherHandles.se, otherHandles.sw];
            if (!cornersAreFinite(otherCorners)) continue;
            const shiftX = otherGeometry.viewRect.left - stageBounds.left;
            const shiftY = otherGeometry.viewRect.top - stageBounds.top;
            context.beginPath();
            otherCorners.forEach((corner, index) => {
              if (index === 0) context.moveTo(corner.x + shiftX, corner.y + shiftY);
              else context.lineTo(corner.x + shiftX, corner.y + shiftY);
            });
            context.closePath();
            context.stroke();
          } catch {
            continue;
          }
        }
      } finally {
        context.restore();
      }
      return;
    }
    const geometry = measureLayerGeometry(layer, { allowOutsideRange: true });
    if (!geometry) return;

    const offsetX = geometry.viewRect.left - stageBounds.left;
    const offsetY = geometry.viewRect.top - stageBounds.top;
    const handles = buildHandlePositions(geometry);
    if (!cornersAreFinite([handles.nw, handles.ne, handles.se, handles.sw, handles.pivot])) return;
    layer.gizmoBounds = { ...handles, offsetX, offsetY, geometry };
    delete layer.gizmoBounds.topMiddle;

    context.save();
    try {
    context.scale(ratio, ratio);
    context.translate(offsetX, offsetY);

    const selectedIds = mcInternal.selectedLayerIds;
    if (selectedIds && selectedIds.size > 1) {
      context.strokeStyle = HANDLE_COLOR;
      context.lineWidth = 1.8;
      context.setLineDash([]);
      for (const id of selectedIds) {
        if (id === layer.id) continue;
        try {
          const other = mcInternal.resolveLayer ? mcInternal.resolveLayer(id) : null;
          if (!other || other.hidden || other.tag === 'audio') continue;
          // No allowOutsideRange here: a selected layer outside its time
          // range is not rendered at this playhead, so it gets no outline.
          // This is what keeps the outlines moving with the playhead
          // instead of freezing at each layer start pose.
          const otherGeometry = measureLayerGeometry(other);
          if (!otherGeometry) continue;
          if (otherGeometry.alpha !== undefined && Math.abs(otherGeometry.alpha) <= 0.002) continue;
          const otherHandles = buildHandlePositions(otherGeometry);
          const otherCorners = [otherHandles.nw, otherHandles.ne, otherHandles.se, otherHandles.sw];
          if (!cornersAreFinite(otherCorners)) continue;
          context.beginPath();
          otherCorners.forEach((corner, index) => {
            if (index === 0) context.moveTo(corner.x, corner.y);
            else context.lineTo(corner.x, corner.y);
          });
          context.closePath();
          context.stroke();
        } catch {
          // One broken layer must not abort the whole redraw and leave
          // partial outlines stuck on screen.
          continue;
        }
      }
    }

    const cornerOrder = [handles.nw, handles.ne, handles.se, handles.sw];
    context.strokeStyle = HANDLE_COLOR;
    context.lineWidth = 1.8;
    context.setLineDash([]);
    context.beginPath();
    cornerOrder.forEach((corner, index) => {
      if (index === 0) context.moveTo(corner.x, corner.y);
      else context.lineTo(corner.x, corner.y);
    });
    context.closePath();
    context.stroke();

    context.strokeStyle = 'rgba(229, 229, 229, 0.6)';
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(handles.topMiddle.x, handles.topMiddle.y);
    context.lineTo(handles.rotationHandle.x, handles.rotationHandle.y);
    context.stroke();

    paintHandle(context, handles.rotationHandle, 5.5, HANDLE_COLOR, 2);
    cornerOrder.forEach((corner) => paintHandle(context, corner, 4.5, HANDLE_COLOR, 1.5));
    paintHandle(context, handles.pivot, 4, PIVOT_COLOR, 1.5);

    context.strokeStyle = PIVOT_COLOR;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(handles.pivot.x - 6, handles.pivot.y);
    context.lineTo(handles.pivot.x + 6, handles.pivot.y);
    context.moveTo(handles.pivot.x, handles.pivot.y - 6);
    context.lineTo(handles.pivot.x, handles.pivot.y + 6);
    context.stroke();
    } finally {
      context.restore();
    }
  }

  function pointInQuad(pointX, pointY, first, second, third, fourth) {
    return pointInsideQuadrilateral({ x: pointX, y: pointY }, [first, second, third, fourth]);
  }

  function pickDragMode(pointer, bounds) {
    if (distanceBetween(pointer, bounds.rotationHandle) < 14) return 'rot';
    if (distanceBetween(pointer, bounds.pivot) < 12) return 'pivot';
    const corners = [bounds.nw, bounds.ne, bounds.se, bounds.sw];
    if (corners.some((corner) => distanceBetween(pointer, corner) < 12)) return 'scale';
    if (pointInsideQuadrilateral(pointer, corners)) return 'pos';
    return null;
  }

  function applyDragMovement(event) {
    const drag = currentDrag;
    const deltaX = (event.clientX - drag.startX) / drag.scaleFactor;
    const deltaY = (event.clientY - drag.startY) / drag.scaleFactor;

    if (drag.mode === 'pos') {
      setTransformPropertyValue(drag.layer, 'location', [
        Math.round(drag.initialLocation[0] + deltaX),
        Math.round(drag.initialLocation[1] + deltaY),
        drag.initialLocation[2] || 0,
      ]);
    } else if (drag.mode === 'pivot') {
      setTransformPropertyValue(drag.layer, 'pivot', [
        Math.round(drag.initialPivot[0] + deltaX),
        Math.round(drag.initialPivot[1] + deltaY),
      ]);
    } else if (drag.mode === 'rot') {
      const stageBounds = liveStageElement().getBoundingClientRect();
      const bounds = drag.layer.gizmoBounds;
      const pointer = {
        x: event.clientX - stageBounds.left - bounds.offsetX,
        y: event.clientY - stageBounds.top - bounds.offsetY,
      };
      const angleDegrees =
        Math.atan2(pointer.y - drag.pivotScreen.y, pointer.x - drag.pivotScreen.x) *
          (180 / Math.PI) +
        90;
      setTransformPropertyValue(drag.layer, 'rotation', [Math.round(angleDegrees * 10) / 10]);
    } else if (drag.mode === 'scale') {
      const horizontalFactor = 1 + deltaX / SCALE_DRAG_RANGE;
      const verticalFactor = 1 + deltaY / SCALE_DRAG_RANGE;
      const linked = isAspectRatioLinked();
      const sharedFactor = Math.max(
        0.05,
        linked ? (horizontalFactor + verticalFactor) / 2 : horizontalFactor,
      );
      setTransformPropertyValue(drag.layer, 'scale', [
        Math.round(drag.initialScale[0] * sharedFactor * 100) / 100,
        Math.round(drag.initialScale[1] * (linked ? sharedFactor : verticalFactor) * 100) / 100,
      ]);
    }

    mcInternal.renderEngine?.renderAt?.(mcInternal.playheadTimeMs || 0);
    updateMoveTransformReadouts();
    drawGizmo();
  }

  function startGizmoDrag(event, mode, layer) {
    event.stopPropagation();
    event.preventDefault();
    gizmoCanvas.setPointerCapture(event.pointerId);

    const transform = ensureTransform(layer);
    currentDrag = {
      mode,
      layer,
      snapshot: mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null,
      startX: event.clientX,
      startY: event.clientY,
      initialLocation: [...(transform.location.value || [0, 0, 0])],
      initialScale: [...(transform.scale.value || [1, 1])],
      initialRotation: Number(transform.rotation.value ? transform.rotation.value[0] : 0),
      initialPivot: [...(transform.pivot.value || [0, 0])],
      scaleFactor: layer.gizmoBounds.geometry.scaleFactor || 1,
      pivotScreen: layer.gizmoBounds.pivot,
    };

    function handlePointerMove(moveEvent) {
      if (currentDrag) applyDragMovement(moveEvent);
    }

    function handlePointerUp(upEvent) {
      try {
        gizmoCanvas.releasePointerCapture(upEvent.pointerId);
      } catch {
        gizmoCanvas.dataset.pointerCaptureFailed = 'true';
      }
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      if (currentDrag?.snapshot && mcInternal.pushUndo) {
        mcInternal.pushUndo(currentDrag.snapshot);
      }
      currentDrag = null;
      drawGizmo();
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  }

  function pickLayerAtPointer(event) {
    const sceneLayers = mcInternal.activeScene?.layers || [];
    for (let index = sceneLayers.length - 1; index >= 0; index -= 1) {
      const candidate = sceneLayers[index];
      if (!candidate || candidate.hidden || candidate.tag === 'audio') continue;
      const geometry = measureLayerGeometry(candidate);
      if (!geometry) continue;
      const pointer = {
        x: event.clientX - geometry.viewRect.left,
        y: event.clientY - geometry.viewRect.top,
      };
      const handles = buildHandlePositions(geometry);
      const corners = [handles.nw, handles.ne, handles.se, handles.sw];
      if (pointInsideQuadrilateral(pointer, corners)
        || distanceBetween(pointer, handles.pivot) < 14) {
        return candidate;
      }
    }
    return null;
  }

  gizmoCanvas?.addEventListener('pointerdown', (event) => {
    if (isScreenLocked && isScreenLocked()) return;
    const layer = getCurrentLayer();
    if (layer?.gizmoBounds) {
      const bounds = layer.gizmoBounds;
      const stageBounds = liveStageElement().getBoundingClientRect();
      const pointer = {
        x: event.clientX - stageBounds.left - bounds.offsetX,
        y: event.clientY - stageBounds.top - bounds.offsetY,
      };
      const mode = pickDragMode(pointer, bounds);
      if (mode) {
        startGizmoDrag(event, mode, layer);
        return;
      }
    }
    const picked = pickLayerAtPointer(event);
    if (picked && picked !== layer) {
      if (mcInternal.selectLayer) mcInternal.selectLayer(picked);
      drawGizmo();
      if (picked.gizmoBounds) startGizmoDrag(event, 'pos', picked);
    } else if (!picked && layer && mcInternal.selectLayer) {
      mcInternal.selectLayer(null);
      drawGizmo();
    }
  });

  return {
    getLayerMatrix: measureLayerGeometry,
    transformPoint,
    drawGizmo,
    pointInQuad,
    startGizmoDrag,
  };
}
