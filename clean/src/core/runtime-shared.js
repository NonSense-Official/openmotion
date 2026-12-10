export const rt = {};

export function registerRt(obj) {
  Object.assign(rt, obj);
}

export function defineRtProp(name, getter, setter) {
  Object.defineProperty(rt, name, {
    get: getter,
    set: setter,
    enumerable: true,
    configurable: true
  });
}
