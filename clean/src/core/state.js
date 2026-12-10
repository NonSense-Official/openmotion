const store = {
  internal: {},
  am: {}
};

function mergeDescriptors(target, source) {
  if (source && typeof source === 'object' && source !== target) {
    Object.defineProperties(target, Object.getOwnPropertyDescriptors(source));
  }
  return target;
}

if (typeof window !== 'undefined') {
  if (window.__AM_INTERNAL && typeof window.__AM_INTERNAL === 'object') {
    mergeDescriptors(store.internal, window.__AM_INTERNAL);
  }
  if (window.AM && typeof window.AM === 'object') {
    mergeDescriptors(store.am, window.AM);
  }
  Object.defineProperty(window, '__AM_INTERNAL', {
    configurable: true,
    enumerable: true,
    get() {
      return store.internal;
    },
    set(v) {
      mergeDescriptors(store.internal, v);
    }
  });
  Object.defineProperty(window, 'AM', {
    configurable: true,
    enumerable: true,
    get() {
      return store.am;
    },
    set(v) {
      mergeDescriptors(store.am, v);
    }
  });
}

export function getInternalState() {
  return store.internal;
}

export function getPublicApi() {
  return store.am;
}

export function assignInternalState(source) {
  return mergeDescriptors(store.internal, source);
}

export function assignPublicApi(source) {
  return mergeDescriptors(store.am, source);
}

export function setInternalValue(key, value) {
  store.internal[key] = value;
  return value;
}

export function getInternalValue(key) {
  return store.internal[key];
}
