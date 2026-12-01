import { IDENTITY_MAT4 } from '../utils/math.js';

function triangleWave(phase) {
  const frac = phase - Math.floor(phase);
  return 4 * Math.abs(frac - 0.5) - 1;
}

const NOISE_GRAD3 = new Float32Array([
  1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0,
  1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1,
  0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1
]);
const NOISE_PERM = new Uint8Array(512);
{
  const basePerm = [
    151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225,
    140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148,
    247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32,
    57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175,
    74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122,
    60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54,
    65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169,
    200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64,
    52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212,
    207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213,
    119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9,
    129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104,
    218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241,
    81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157,
    184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93,
    222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180
  ];
  for (let i = 0; i < 512; i++) {
    NOISE_PERM[i] = basePerm[i & 255];
  }
}

function simplexNoise3D(rawX, rawY, rawZ) {
  const x = Number(rawX) || 0;
  const y = Number(rawY) || 0;
  const z = (rawZ === undefined ? 0 : Number(rawZ)) || 0;

  const skew = (x + y + z) * (1 / 3);
  const i = Math.floor(x + skew);
  const j = Math.floor(y + skew);
  const k = Math.floor(z + skew);

  const unskew = (i + j + k) * (1 / 6);
  const x0 = x - (i - unskew);
  const y0 = y - (j - unskew);
  const z0 = z - (k - unskew);

  let i1, j1, k1, i2, j2, k2;
  if (x0 >= y0) {
    if (y0 >= z0) {
      i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0;
    } else if (x0 >= z0) {
      i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1;
    } else {
      i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1;
    }
  } else {
    if (y0 < z0) {
      i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1;
    } else if (x0 < z0) {
      i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1;
    } else {
      i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0;
    }
  }

  const x1 = x0 - i1 + 1 / 6;
  const y1 = y0 - j1 + 1 / 6;
  const z1 = z0 - k1 + 1 / 6;
  const x2 = x0 - i2 + 1 / 3;
  const y2 = y0 - j2 + 1 / 3;
  const z2 = z0 - k2 + 1 / 3;
  const x3 = x0 - 0.5;
  const y3 = y0 - 0.5;
  const z3 = z0 - 0.5;

  const ii = i & 255;
  const jj = j & 255;
  const kk = k & 255;

  const contrib = (gradIdx, dx, dy, dz) => {
    let t = 0.6 - dx * dx - dy * dy - dz * dz;
    if (t < 0) return 0;
    t *= t;
    const g = gradIdx * 3;
    return t * t * (NOISE_GRAD3[g] * dx + NOISE_GRAD3[g + 1] * dy + NOISE_GRAD3[g + 2] * dz);
  };

  const n0 = contrib(NOISE_PERM[ii + NOISE_PERM[jj + NOISE_PERM[kk]]] % 12, x0, y0, z0);
  const n1 = contrib(NOISE_PERM[ii + i1 + NOISE_PERM[jj + j1 + NOISE_PERM[kk + k1]]] % 12, x1, y1, z1);
  const n2 = contrib(NOISE_PERM[ii + i2 + NOISE_PERM[jj + j2 + NOISE_PERM[kk + k2]]] % 12, x2, y2, z2);
  const n3 = contrib(NOISE_PERM[ii + 1 + NOISE_PERM[jj + 1 + NOISE_PERM[kk + 1]]] % 12, x3, y3, z3);

  return 32 * (n0 + n1 + n2 + n3);
}

function compileScriptEffect(effect, log) {
  if (!effect.script || !effect.script.code) {
    throw new Error('Efek ini tidak punya shader maupun script yang bisa dijalankan.');
  }
  const amApi = {
    log: (msg) => log('[SCRIPT] ' + msg),
    triangle: triangleWave,
    simplexNoise: simplexNoise3D
  };
  let animateFn = null;
  try {
    animateFn = new Function('AM', effect.script.code + "\n;return typeof animate === 'function' ? animate : null;")(amApi);
  } catch (err) {
    throw new Error('Script error (' + (effect.filename || effect.id) + '): ' + err.message);
  }
  if (typeof animateFn !== 'function') {
    throw new Error('Script di ' + (effect.filename || effect.id) + ' tidak mendefinisikan animate(env, el, p).');
  }
  return {
    animate: animateFn
  };
}

function makeTextState(text = '') {
  return {
    alpha: 1,
    text,
    transform: {
      angle: 0,
      location: {
        x: 0,
        y: 0,
        z: 0
      },
      scale: {
        x: 1,
        y: 1
      }
    }
  };
}

function makeTimeEnv(absTime) {
  return {
    time: (absTime % 5) / 5,
    duration: 5,
    frame: Math.round(absTime * 30),
    fps: 30,
    absTime,
    inTime: 0,
    velocity: {
      x: 0,
      y: 0
    }
  };
}

function buildParamValueMap(effect, values) {
  const result = {};
  for (const param of effect.params || []) {
    const val = values[param.id];
    if (param.type === 'point') {
      result[param.id] = { x: val[0], y: val[1] };
    } else if (param.type === 'xyz') {
      result[param.id] = { x: val[0], y: val[1], z: val[2] };
    } else if (param.type === 'color') {
      result[param.id] = { r: val[0], g: val[1], b: val[2], a: val[3] };
    } else {
      result[param.id] = val;
    }
  }
  return result;
}

export { compileScriptEffect, makeTextState, makeTimeEnv, buildParamValueMap };
