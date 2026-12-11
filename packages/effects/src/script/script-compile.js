import { triangleWave, simplexNoise3D } from './script-noise.js';

function compileScriptEffect(effect, log) {
  if (!effect.script || !effect.script.code) {
    throw new Error('Effect has no executable shader or script definition.');
  }
  const host = {
    log: (message) => log('[SCRIPT] ' + message),
    triangle: triangleWave,
    simplexNoise: simplexNoise3D
  };
  const label = effect.filename || effect.id;
  let animate;
  try {
    const factory = new Function(
      'MC',
      effect.script.code + "\n;return typeof animate === 'function' ? animate : null;"
    );
    animate = factory(host);
  } catch (error) {
    throw new Error('Script error (' + label + '): ' + error.message);
  }
  if (typeof animate !== 'function') {
    throw new Error('Script in ' + label + ' must define animate(env, el, p).');
  }
  return { animate };
}

export { compileScriptEffect };
