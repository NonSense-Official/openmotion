import { sharedRuntimeState } from '../state/runtime-shared.js';
import { scaleLayerKeyframes, shiftLayerKeyframes } from '../geometry/geometry.js';

export function initRuntimeRetimeActions() {
  const runtime = sharedRuntimeState;

  function currentLayer() {
    if (runtime.selectedLayerObject) return runtime.selectedLayerObject;
    if (runtime.selectedLayerId == null) return null;
    return runtime.resolveLayer(runtime.selectedLayerId);
  }

  function layerEndMs(layer) {
    if (layer.endTime != null) return layer.endTime;
    return runtime.activeScene ? runtime.activeScene.totalTime : 0;
  }

  function layerHasAudio(layer) {
    return Boolean(layer && (layer.tag === 'audio' || layer.fillVideo || layer.src));
  }

  function refreshElementBar(layer) {
    const bar = document.getElementById('mc-elembar');
    if (!bar) return;
    const hasLayer = Boolean(layer);
    const enabledByRole = {
      'Trim left': hasLayer,
      Split: hasLayer,
      'Trim right': hasLayer,
      Mute: layerHasAudio(layer),
      Text: Boolean(layer && layer.tag === 'text'),
      'Color & Fill': hasLayer,
      'Border & Shadow': hasLayer,
      'Blending & Opacity': hasLayer,
      'Move & Transform': hasLayer,
    };
    for (const button of bar.querySelectorAll('button')) {
      const role = button.dataset.role;
      if (role && role in enabledByRole) button.disabled = !enabledByRole[role];
    }
  }

  function focusPanelSection(sectionId) {
    runtime.refreshPropsPanel();
    const section = document.getElementById(sectionId);
    if (!section) return;
    section.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const panel = document.getElementById('mc-props');
    if (panel) panel.scrollTop = Math.max(0, section.offsetTop - 60);
  }

  function renderAtPlayhead() {
    if (runtime.renderEngine) runtime.renderEngine.renderAt(runtime.playheadTimeMs);
  }

  function trimLayerSide(side, layer) {
    const selectedIds = runtime.selectedLayerIds.size ? runtime.selectedIdList() : [];
    const targets = layer
      ? [layer]
      : selectedIds.length > 1
        ? selectedIds.map((id) => runtime.resolveLayer(id)).filter(Boolean)
        : [currentLayer()].filter(Boolean);
    if (!targets.length) {
      runtime.appendLogMessage('[EDIT] trim: choose a layer first');
      return;
    }

    const snapshot = runtime.sceneSnapshot();
    const playhead = runtime.playheadTimeMs;
    let trimmedCount = 0;

    for (const target of targets) {
      const start = target.startTime || 0;
      const end = layerEndMs(target);
      if (playhead <= start + 50 || playhead >= end - 50) continue;

      const usesSourceRange = target.inTime != null || target.outTime != null || target.src || target.fillVideo;
      if (side === 'l') {
        if (usesSourceRange) target.inTime = (target.inTime || 0) + (playhead - start);
        // Keyframe time is relative to the layer start; shifting it
        // back by the trim amount keeps every keyframe at the same
        // absolute timeline position, including ones now before the
        // layer start.
        shiftLayerKeyframes(target, -(playhead - start) / 1000);
        target.startTime = playhead;
      } else {
        if (usesSourceRange) target.outTime = (target.inTime || 0) + (playhead - start);
        target.endTime = playhead;
      }
      trimmedCount += 1;
    }

    if (!trimmedCount) {
      runtime.appendLogMessage('[EDIT] trim: drag the playhead into the layer first');
      return;
    }
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    const label = side === 'l' ? 'Trim left' : 'Trim right';
    runtime.appendLogMessage(`[EDIT] ${label} (${trimmedCount} layer) → ${Math.round(playhead)} ms`);
    runtime.renderTimeline();
    renderAtPlayhead();
  }

  function toggleLayerMute() {
    const layer = currentLayer();
    if (!layer) return;
    const snapshot = runtime.sceneSnapshot();
    const currentGain = layer.gain && layer.gain.value ? Number(layer.gain.value[0]) : 1;
    layer.gain = { value: [currentGain > 0 ? 0 : 1], kfs: [] };
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    runtime.appendLogMessage(`[EDIT] ${currentGain > 0 ? 'Mute' : 'Unmute'} layer "${layer.label || layer.id}"`);
    try {
      renderAtPlayhead();
    } catch {}
  }

  function rememberSourceDuration(layer) {
    if (layer.originalDurationMs && typeof layer.originalDurationMs === 'number') return;
    const duration = Math.max(50, layerEndMs(layer) - (layer.startTime || 0));
    layer.originalDurationMs = duration * (layer.speed || 1);
  }

  function setLayerSpeed(layer, speed, stretchDuration = true) {
    const target = layer || currentLayer();
    if (!target) return;
    const snapshot = runtime.sceneSnapshot();
    const clampedSpeed = Math.max(0.1, Math.min(16, Number(speed) || 1));
    rememberSourceDuration(target);
    target.speed = clampedSpeed;
    target.timeScale = clampedSpeed;

    if (stretchDuration) {
      target.timeStretchMode = 'stretch';
      const stretchedDuration = Math.max(50, Math.round(target.originalDurationMs / clampedSpeed));
      const previousDuration = Math.max(50, layerEndMs(target) - (target.startTime || 0));
      scaleLayerKeyframes(target, stretchedDuration / previousDuration);
      target.endTime = (target.startTime || 0) + stretchedDuration;
      runtime.extendTimelineDuration(target.endTime);
    } else {
      target.timeStretchMode = 'keep';
    }

    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    const modeLabel = target.timeStretchMode === 'stretch' ? 'Change Duration' : 'Keep Duration';
    runtime.appendLogMessage(`[SPEED] Speed layer "${target.label || target.id}" set to ${clampedSpeed}x (${modeLabel})`);
    runtime.renderTimeline();
    renderAtPlayhead();
  }

  function applyRetimeSpeed(layer, previousDuration, nextDuration) {
    const ratio = previousDuration / nextDuration;
    const scaled = (layer.speed || 1) * ratio;
    layer.speed = Number(Math.max(0.1, Math.min(16, scaled)).toFixed(3));
    layer.timeScale = layer.speed;
  }

  function retimeLayer(action, layer) {
    const target = layer || currentLayer();
    if (!target) {
      runtime.appendLogMessage('[RETIME] Choose a layer first');
      return;
    }
    const snapshot = runtime.sceneSnapshot();
    const playhead = Math.round(runtime.playheadTimeMs);
    const start = target.startTime || 0;
    const end = layerEndMs(target);
    const previousDuration = Math.max(50, end - start);
    if (!target.originalDurationMs) target.originalDurationMs = previousDuration * (target.speed || 1);

    if (action === 'extend_start' || action === 'reduce_start') {
      const nextStart = action === 'extend_start'
        ? Math.min(playhead, end - 50)
        : Math.min(Math.max(playhead, 0), end - 50);
      const nextDuration = Math.max(50, end - nextStart);
      scaleLayerKeyframes(target, nextDuration / previousDuration);
      target.startTime = nextStart;
      applyRetimeSpeed(target, previousDuration, nextDuration);
    } else if (action === 'reduce_end' || action === 'extend_end') {
      const nextEnd = Math.max(playhead, start + 50);
      const nextDuration = Math.max(50, nextEnd - start);
      scaleLayerKeyframes(target, nextDuration / previousDuration);
      target.endTime = nextEnd;
      applyRetimeSpeed(target, previousDuration, nextDuration);
      if (action === 'extend_end') runtime.extendTimelineDuration(target.endTime);
    }

    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    runtime.appendLogMessage(
      `[RETIME] ${action} layer "${target.label || target.id}" (${target.speed}x, duration ${Math.round(target.endTime - target.startTime)} ms)`,
    );
    runtime.renderTimeline();
    renderAtPlayhead();
  }

  function toggleFreezeFrame(layer) {
    const target = layer || currentLayer();
    if (!target) return;
    const snapshot = runtime.sceneSnapshot();

    if (target.freezeTime != null) {
      target.freezeTime = null;
      target.freezeFrame = false;
      runtime.appendLogMessage('[SPEED] Freeze frame disabled');
    } else {
      const start = target.startTime || 0;
      const duration = Math.max(1, layerEndMs(target) - start);
      const position = Math.max(0, Math.min(1, (runtime.playheadTimeMs - start) / duration));
      target.freezeTime = position;
      target.freezeFrame = true;
      runtime.appendLogMessage(`[SPEED] Freeze frame active at ${(position * 100).toFixed(1)}%`);
    }

    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    renderAtPlayhead();
  }

  function toggleReverse(layer) {
    const target = layer || currentLayer();
    if (!target) return;
    const snapshot = runtime.sceneSnapshot();
    target.reversed = !target.reversed;
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    runtime.appendLogMessage(`[SPEED] Reverse playback ${target.reversed ? 'active' : 'inactive'}`);
    renderAtPlayhead();
  }

  const speedCurves = {
    ease_in: (t) => t * t,
    ease_out: (t) => t * (2 - t),
    ease_in_out: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
    fast_start: (t) => 1 - Math.pow(1 - t, 3),
    slow_motion: (t) => (t < 0.5
      ? 0.5 * Math.pow(2 * t, 0.6)
      : 1 - 0.5 * Math.pow(2 * (1 - t), 0.6)),
    dramatic: (t) => Math.pow(t, 3),
  };

  function setSpeedCurve(layer, curveType) {
    const target = layer || currentLayer();
    if (!target) return;
    const snapshot = runtime.sceneSnapshot();
    target.speedCurve = !curveType || curveType === 'linear'
      ? null
      : { type: curveType, evaluate: speedCurves[curveType] || ((t) => t) };
    runtime.pushUndo(snapshot);
    runtime.isDirty = true;
    runtime.appendLogMessage(`[SPEED] Speed curve set to ${curveType || 'linear'}`);
    renderAtPlayhead();
  }

  return {
    currentLayer,
    refreshElementBar,
    focusPanelSection,
    renderAtPlayhead,
    trimLayerSide,
    toggleLayerMute,
    setLayerSpeed,
    retimeLayer,
    toggleFreezeFrame,
    toggleReverse,
    setSpeedCurve,
  };
}
