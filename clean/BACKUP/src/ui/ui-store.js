import { getInternalState, getPublicApi } from '../core/state.js';

export const mcInternal = new Proxy({}, {
  get(_, prop) {
    const internal = getInternalState();
    if (internal && prop in internal) {
      return internal[prop];
    }
    const pub = getPublicApi();
    if (pub && prop in pub) {
      const val = pub[prop];
      return typeof val === 'function' ? val.bind(pub) : val;
    }
    return undefined;
  },
  set(_, prop, val) {
    const internal = getInternalState();
    if (internal) internal[prop] = val;
    return true;
  },
  has(_, prop) {
    const internal = getInternalState();
    const pub = getPublicApi();
    return Boolean((internal && prop in internal) || (pub && prop in pub));
  }
});

export const uiState = {
  currentSelectedLayer: null,
  isAddPopupOpen: false
};

const actions = new Map();

export function registerUiAction(name, fn) {
  actions.set(name, fn);
}

export function getUiAction(name) {
  return actions.get(name);
}

export function callUiAction(name, ...args) {
  const fn = actions.get(name);
  if (typeof fn === 'function') return fn(...args);
  return undefined;
}

export function onReady(fn) {
  if (document.readyState !== 'loading') fn();
  else document.addEventListener('DOMContentLoaded', fn);
}

export function updateParentButtonState(layer) {
  const btnParent = document.getElementById('mc-btn-elem-parent');
  if (!btnParent) return;
  const hasParent = !!(layer && layer.parentId);
  if (hasParent) {
    btnParent.classList.add('has-parent');
    const parentName = (layer.parentLayer && (layer.parentLayer.label || layer.parentLayer.id)) || layer.parentId;
    btnParent.setAttribute('title', 'Parent: ' + parentName);
  } else {
    btnParent.classList.remove('has-parent');
    btnParent.setAttribute('title', 'Parenting Layer');
  }
}

export function isDockMode() {
  return window.innerWidth >= 768;
}
