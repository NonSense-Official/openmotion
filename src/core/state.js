const store = {
  internal: (typeof window !== 'undefined' && window.__AM_INTERNAL) || {},
  am: (typeof window !== 'undefined' && window.AM) || {}
};

if (typeof window !== 'undefined') {
  window.__AM_INTERNAL = store.internal;
  window.AM = store.am;
}

export function getInternalState() {
  return store.internal;
}

export function getPublicApi() {
  return store.am;
}

export function setInternalValue(key, value) {
  store.internal[key] = value;
  return value;
}

export function getInternalValue(key) {
  return store.internal[key];
}
