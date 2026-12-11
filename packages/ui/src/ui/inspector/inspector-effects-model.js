import { hexToRgba } from '../../catalog/effects/effects-catalog.js';

export const appState = () => window.__MC_INTERNAL || {};
export const playheadSeconds = (app) => (app.playheadTimeMs || 0) / 1000;
export const isEffectOff = (effect) => Boolean(effect.disabled || effect.hidden === true || effect.hidden === 'true');

export function repaint(app) {
  app.isDirty = true;
  app.renderEngine?.renderAt(app.playheadTimeMs || 0);
}

export function snapshotForUndo(app) {
  if (app.pushUndo && app.sceneSnapshot) app.pushUndo(app.sceneSnapshot());
}

export async function ensureEffectLoaded(app, effectId) {
  try {
    if (app.loadEffect) await app.loadEffect(effectId);
    else if (typeof app.renderEngine?.loadEffect === 'function') await app.renderEngine.loadEffect(effectId);
  } catch {}
}

function startingValue(definition) {
  const raw = definition.value;
  if (definition.valueKind === 'color') {
    if (typeof raw === 'string') return hexToRgba(raw);
    return Array.isArray(raw) ? raw : [1, 1, 1, 1];
  }
  return Array.isArray(raw) ? raw : [Number(raw) || 0];
}

export function freshParameter(definition) {
  return {
    id: definition.key,
    dataType: definition.valueKind,
    channel: { value: startingValue(definition), kfs: [] },
  };
}

export function recordValueAtPlayhead(app, parameter, value) {
  const frames = parameter.channel.kfs;
  if (!frames?.length) return;
  const at = playheadSeconds(app);
  const existing = frames.find((frame) => Math.abs(Number(frame.t) - at) < 0.002);
  if (existing) {
    existing.v = value;
    return;
  }
  frames.push({ t: at, v: value, e: null, easing: null });
  frames.sort((left, right) => left.t - right.t);
}
