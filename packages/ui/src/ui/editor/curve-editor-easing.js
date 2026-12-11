export const EASING_GROUPS = {
  bezier: [
    { label: 'LINEAR', value: 'linear', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_linear.svg' },
    { label: 'EASE IN', value: 'cubicBezier 0.42 0.0 1.0 1.0', from: [0.42, 0], to: [1, 1], icon: './icons/mc_easing_bezier_easein.svg' },
    { label: 'EASE OUT', value: 'cubicBezier 0.0 0.0 0.58 1.0', from: [0, 0], to: [0.58, 1], icon: './icons/mc_easing_bezier_easeout.svg' },
    { label: 'EASE IN OUT', value: 'cubicBezier 0.42 0.0 0.58 1.0', from: [0.42, 0], to: [0.58, 1], icon: './icons/mc_easing_bezier_easeinout.svg' },
  ],
  bounce: [
    { label: 'BOUNCE IN', value: 'bounce 0.3 0.8', from: [0.3, 0], to: [0.8, 1], icon: './icons/mc_easing_bouncein.svg' },
    { label: 'BOUNCE OUT', value: 'reverse bounce 0.3 0.8', from: [0.2, 0], to: [0.7, 1], icon: './icons/mc_easing_bouncein.svg' },
    { label: 'ELASTIC IN', value: 'elastic 0.5 0.5 0.5 0', from: [0.5, 0], to: [0.5, 1], icon: './icons/mc_easing_bouncein.svg' },
    { label: 'ELASTIC OUT', value: 'reverse elastic 0.5 0.5 0.5 0', from: [0.5, 0], to: [0.5, 1], icon: './icons/mc_easing_bouncein.svg' },
  ],
  steps: [
    { label: 'STEP 2', value: 'step 0.5 0', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_stairstep.svg' },
    { label: 'STEP 4', value: 'step 0.25 0', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_stairstep.svg' },
    { label: 'STEP 8', value: 'step 0.125 0', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_stairstep.svg' },
    { label: 'STEP 16', value: 'step 0.0625 0', from: [0, 0], to: [1, 1], icon: './icons/mc_easing_stairstep.svg' },
  ],
  custom: [
    { label: 'CYCLIC SINE', value: 'cyclic 0.5 0.5 0.5 0 0', from: [0.5, 0], to: [0.5, 1], icon: './icons/mc_easing_oscillate.svg' },
    { label: 'FAST OSCILLATION', value: 'cyclic 0.25 0.8 0.5 0 0', from: [0.25, 0], to: [0.8, 1], icon: './icons/mc_easing_oscillate.svg' },
    { label: 'ELASTIC STEP', value: 'elasticStep 0.25 0.5', from: [0.25, 0], to: [0.5, 1], icon: './icons/mc_easing_oscillate.svg' },
    { label: 'RANDOM', value: 'random 0.2 0.8', from: [0.2, 0], to: [0.8, 1], icon: './icons/mc_easing_oscillate.svg' },
  ],
};

export function readEasingValue(value) {
  const fallback = { first: { x: 0, y: 0 }, second: { x: 1, y: 1 } };
  if (!value) return fallback;
  const text = String(value).trim();
  if (text === 'linear' || text === 'none') return fallback;
  const bezier = text.match(/cubicBezier\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)/i);
  if (bezier) {
    return {
      first: { x: parseFloat(bezier[1]) || 0, y: parseFloat(bezier[2]) || 0 },
      second: { x: parseFloat(bezier[3]) || 1, y: parseFloat(bezier[4]) || 1 },
    };
  }
  if (text.startsWith('step')) return fallback;
  if (text.includes('bounce')) return { first: { x: 0.3, y: 0 }, second: { x: 0.8, y: 1 } };
  return { first: { x: 0.5, y: 0 }, second: { x: 0.5, y: 1 } };
}

export function groupForValue(value) {
  if (value.startsWith('step')) return 'steps';
  if (value.includes('bounce') || value.includes('elastic')) return 'bounce';
  if (value.includes('cyclic') || value.includes('random')) return 'custom';
  return 'bezier';
}

export function easingLabel(editor) {
  const value = editor.easingValue;
  if (value.startsWith('step')) return 'STEP';
  if (value.includes('bounce')) return 'BOUNCE';
  if (value.includes('elastic')) return 'ELASTIC';
  if (value.includes('cyclic')) return 'CYCLIC';
  if (value === 'linear' || value === 'none') return 'LINEAR';
  const near = (point, x, y) => Math.abs(point.x - x) < 0.03 && Math.abs(point.y - y) < 0.03;
  const first = editor.firstHandle;
  const second = editor.secondHandle;
  if (near(first, 0, 0) && near(second, 1, 1)) return 'LINEAR';
  if (near(first, 0.42, 0) && near(second, 1, 1)) return 'EASE IN';
  if (near(first, 0, 0) && near(second, 0.58, 1)) return 'EASE OUT';
  if (near(first, 0.42, 0) && near(second, 0.58, 1)) return 'EASE IN OUT';
  return 'CUSTOM BEZIER';
}
