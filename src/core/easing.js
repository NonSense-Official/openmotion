var Oi = new Map(),
  xs = {
    vec2: 2,
    vec3: 3,
    vec4: 4
  };
function parseNumberList(a) {
  return a == null ? [] : String(a).trim().split(/[,\s]+/).map(a2 => parseFloat(a2)).filter(a2 => !Number.isNaN(a2));
}
function parseHexColor(a) {
  if (!a) return [0, 0, 0, 1];
  let replace = String(a).trim().replace(/^#/, '');
  if (replace.length === 3 && (replace = replace.split('').map(a2 => a2 + a2).join('')), replace.length === 6 && (replace = 'ff' + replace), replace.length !== 8) return [0, 0, 0, 1];
  let items3 = [0, 2, 4, 6].map(a2 => parseInt(replace.substr(a2, 2), 16) / 255);
  return [items3[1], items3[2], items3[3], items3[0]];
}
function fn2(a, b, c, d) {
  let val3 = 3 * a,
    val4 = 3 * (c - a) - val3,
    val5 = 1 - val3 - val4,
    val6 = 3 * b,
    val7 = 3 * (d - b) - val6,
    val8 = 1 - val6 - val7,
    fn8 = a2 => ((val5 * a2 + val4) * a2 + val3) * a2,
    fn9 = a2 => ((val8 * a2 + val7) * a2 + val6) * a2,
    fn10 = a2 => (3 * val5 * a2 + 2 * val4) * a2 + val3;
  return a2 => {
    if (a2 <= 0) return 0;
    if (a2 >= 1) return 1;
    let a22 = a2;
    for (let n4 = 0; n4 < 8; n4++) {
      let val9 = fn8(a22) - a2;
      if (Math.abs(val9) < 0.00001) return fn9(a22);
      let res5 = fn10(a22);
      if (Math.abs(res5) < 0.000001) break;
      a22 -= val9 / res5;
    }
    let n = 0,
      n3 = 1;
    a22 = a2;
    for (let n4 = 0; n4 < 24; n4++) {
      let val9 = fn8(a22) - a2;
      if (Math.abs(val9) < 0.00001) break;
      val9 > 0 ? n3 = a22 : n = a22, a22 = (n + n3) / 2;
    }
    return fn9(a22);
  };
}
function render(a, b, c) {
  return a * (1 - c) + b * c;
}
function apply(a, b, c) {
  let val3 = b - a;
  if (Math.abs(val3) < 1e-12) return c < a ? 0 : 1;
  let val4 = (c - a) / val3;
  return val4 = val4 < 0 ? 0 : val4 > 1 ? 1 : val4, val4 * val4 * (3 - 2 * val4);
}
function get(a, b, c, d, arg) {
  let val3 = Number.isFinite(a) && a > 0 ? a : 0.5,
    val4 = Number.isFinite(c) ? c : 0.5,
    val5 = Number.isFinite(d) ? d : 0,
    fn8 = a2 => {
      let cos = Math.cos(Math.PI * a2 / Math.max(val3, 0.01)),
        val6 = 1 - Math.max(a2, 0.005);
      return cos * Math.abs(Math.pow(val6, val4 * val4 * 15 + 1));
    },
    fn9 = a2 => {
      if (a2 >= val3) return 1 - fn8(a2) * val5;
      let max5 = Math.max(val3, 0.01);
      return render((1 - Math.cos(Math.PI * a2 / max5)) / 2 * (1 - fn8(val3) * val5), 1 - fn8(a2) * val5, Math.pow(a2 / max5, 3));
    };
  return arg ? a2 => 1 - fn9(1 - a2) : fn9;
}
function fn3(a, b, c, d, arg = 0) {
  let val3 = Number.isFinite(a) ? a : 0.5,
    max5 = Math.max(val3, 0.001),
    val4 = Number.isFinite(b) ? b : 0,
    val5 = Number.isFinite(c) ? c : 0.5,
    val6 = Number.isFinite(d) ? d : 0,
    fn8 = a2 => a2 % max5 / max5,
    fn9 = a2 => 1 - (Math.cos(a2 / max5 * Math.PI * 2) + 1) / 2,
    fn10 = a2 => 1 - Math.abs(fn8(a2) - 0.5) * 2,
    fn11 = a2 => {
      let res5 = fn8(a2),
        n = 0.5;
      return res5 < val5 ? n = 0.5 * res5 / (val5 || 0.000001) : res5 > val5 && (n = 0.5 + (res5 - val5) / (1 - val5 || 0.000001) / 2), a2 - res5 * max5 + max5 * n;
    };
  return a2 => {
    let res5 = fn11(a2),
      res6 = render(fn9(res5), fn10(res5), val4),
      val7 = a2 - a2 % max5;
    return max5 / 4 + val7 > 1 ? res6 = 0 : max5 / 2 + val7 < 1 && val7 + max5 * 3 / 4 > 1 && fn8(a2) > val5 && (res6 = 1), res6 * (1 - a2 * val6) + a2 * val6;
  };
}
function fn4(a, b) {
  let val3 = Number.isFinite(a) ? a : 0.3,
    val4 = Number.isFinite(b) ? b : 0.8;
  return a2 => {
    let ref24 = val3,
      val5 = a2 + val3 / 2,
      n = 0;
    if (val3 === 0) return 1;
    let n3 = 1;
    for (;;) {
      let val6 = n + ref24;
      if (val5 <= val6) return ref24 / 3 + n > val3 / 2 + 1 || ref24 < 0.1 && val6 > val3 / 2 + 1 ? 1 : Math.pow(Math.abs(((val5 - n) / ref24 - 0.5) * 2), 2) * n3 + (1 - n3);
      if (ref24 *= val4, n3 *= val4, n3 < 0.005) return 1;
      n = val6;
    }
  };
}
function fn5(a, b) {
  let val3 = Number.isFinite(a) && a > 0.000001 ? a : 0.25,
    val4 = Number.isFinite(b) ? b : 0;
  return a2 => {
    let val5 = a2 % val3;
    return a2 - val5 + apply(val3 - val4 * val3, val3, val5) * val3;
  };
}
function fn6(a, b) {
  let val3 = Number.isFinite(a) && a > 0.000001 ? a : 0.2,
    val4 = Number.isFinite(b) ? b : 0.5,
    res5 = get(0.5 - 0.45 * val4, 1, 1 - val4 * 0.5, (1 - val4) * 0.5 + 0.5, false);
  return a2 => {
    if (a2 < val3) return 0;
    let val5 = a2 % val3;
    return a2 - val5 + val3 * (res5(val5 / val3) - 1);
  };
}
var on = new Uint8Array(512),
  Un = new Uint8Array(512),
  St = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 1], [0, -1]];
{
  let arr2 = [151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148, 247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64, 52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213, 119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180];
  for (let n = 0; n < 512; n++) on[n] = arr2[n % 256], Un[n] = on[n] % 12;
}
var Br = (Math.sqrt(3) - 1) * 0.5,
  an = (3 - Math.sqrt(3)) / 6;
function compute(a, b) {
  let val3 = (a + b) * Br,
    floor = Math.floor(a + val3),
    floor2 = Math.floor(b + val3),
    val4 = (floor + floor2) * an,
    val5 = a - (floor - val4),
    val6 = b - (floor2 - val4),
    n = 0,
    n3 = 1;
  val5 > val6 && (n = 1, n3 = 0);
  let val7 = val5 - n + an,
    val8 = val6 - n3 + an,
    val9 = val5 - 1 + 2 * an,
    val10 = val6 - 1 + 2 * an,
    val11 = floor & 255,
    val12 = floor2 & 255,
    val13 = Un[val11 + on[val12]],
    val14 = Un[n + val11 + on[n3 + val12]],
    val15 = Un[val11 + 1 + on[val12 + 1]],
    n4 = 0,
    n5 = 0,
    n6 = 0,
    val16 = 0.5 - val5 * val5 - val6 * val6;
  val16 >= 0 && (val16 *= val16, n4 = val16 * val16 * (St[val13][0] * val5 + St[val13][1] * val6));
  let val17 = 0.5 - val7 * val7 - val8 * val8;
  val17 >= 0 && (val17 *= val17, n5 = val17 * val17 * (St[val14][0] * val7 + St[val14][1] * val8));
  let val18 = 0.5 - val9 * val9 - val10 * val10;
  return val18 >= 0 && (val18 *= val18, n6 = val18 * val18 * (St[val15][0] * val9 + St[val15][1] * val10)), (n4 + n5 + n6) * 70;
}
function fn7(a, b, c, d, arg, arg2) {
  let val3 = Number.isFinite(a) ? a : 0.5,
    val4 = Number.isFinite(b) ? b : 0.5,
    val5 = Number.isFinite(c) ? c : 0.5,
    val6 = Number.isFinite(d) ? d : 0.5,
    val7 = Number.isFinite(arg) ? arg : 0.5,
    val8 = Number.isFinite(arg2) ? arg2 : 0.5,
    val9 = 1 - Math.abs(1 - val4),
    val10 = Math.abs(val6 - 0.5) * 2,
    val11 = Math.abs(val7 - 0.5) * 2;
  return a2 => {
    let val12 = a2 * 2 - 1,
      val13 = 1 - Math.pow(Math.abs(val12), 3),
      val14 = val13 * compute(val3 * 30 * a2, val5 * 10) * val9 + val13 * compute(val3 * 60 * a2, val5 * 10 + 23453.234534) * val9 * 0.5,
      val15 = val6 > 0.5 ? render(1, 1 - a2, val10) : val6 < 0.5 ? render(1, a2, val10) : 1,
      a22 = a2;
    return val7 < 0.5 ? a22 = Math.pow(a2, val11 * 5 + 1) : val7 > 0.5 && (a22 = 1 - Math.pow(1 - a2, val11 * 5 + 1)), render(a22, 1 - a22, val8) + val14 * val15 * val15;
  };
}
function obj(a) {
  if (!a) return null;
  let trim = String(a).trim();
  if (!trim) return null;
  let parts = trim.split(/\s+/),
    val3 = parts[0] === "local",
    val4 = val3 ? parts[1] : parts[0],
    val5 = val4 === "reverse" && parts[1] === "elastic",
    val6 = val5 ? "elastic" : val4,
    items3 = parts.slice(val5 || val3 ? 2 : 1).map(parseFloat);
  return {
    type: val6,
    params: items3,
    raw: trim,
    reverse: val5,
    local: val3
  };
}
var ks = {
  linear: a => a <= 0 ? 0 : a >= 1 ? 1 : a,
  none: a => a <= 0 ? 0 : a >= 1 ? 1 : a
};
function _r(a) {
  let res5 = obj(a);
  if (!res5) return null;
  let val3 = res5.raw;
  if (Oi.has(val3)) return Oi.get(val3);
  let val4 = res5.params,
    fn8 = a2 => val4.length >= a2 && val4.slice(0, a2).every(a3 => Number.isFinite(a3)),
    val5 = res5.type,
    val6 = null;
  return val5 === "cubicBezier" && fn8(4) ? val6 = fn2(val4[0], val4[1], val4[2], val4[3]) : val5 === "elastic" && fn8(3) ? val6 = get(val4[0], val4[1], val4[2], val4[3], res5.reverse) : val5 === "cyclic" && fn8(5) ? val6 = fn3(val4[0], val4[1], val4[2], val4[3], val4[4]) : val5 === "bounce" ? val6 = fn4(val4[0], val4[1]) : val5 === "step" ? val6 = fn5(val4[0], val4[1]) : val5 === "elasticStep" ? val6 = fn6(val4[0], val4[1]) : val5 === "random" && fn8(2) ? val6 = fn7(val4[0], val4[1], val4[2], val4[3], val4[4], val4[5]) : ks[val5] && (val6 = ks[val5]), Oi.set(val3, val6), val6;
}
function ref(a, b, c) {
  let arr2 = [];
  for (let n = 0; n < b; n++) {
    let val3 = a[n];
    arr2.push(val3 === void 0 ? c[n] === void 0 ? 0 : c[n] : val3);
  }
  return arr2;
}
function update(a, b) {
  return !a || !a.children ? [] : Array.from(a.children).filter(a2 => !b || a2.tagName === b);
}
var vs = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
function ref2(a) {
  let arr2 = [];
  if (!a) return arr2;
  let arr3 = [],
    val3;
  for (vs.lastIndex = 0; (val3 = vs.exec(a)) !== null;) arr3.push(val3[1] ? val3[1] : parseFloat(val3[2]));
  let obj23 = {
      M: 2,
      L: 2,
      H: 1,
      V: 1,
      C: 6,
      S: 4,
      Q: 4,
      T: 2,
      A: 7
    },
    n = 0,
    val4 = null,
    str = '',
    n3 = 0,
    n4 = 0,
    n5 = 0,
    n6 = 0,
    n7 = 0,
    n8 = 0,
    fn8 = () => typeof arr3[n] == "number" ? arr3[n++] : 0;
  for (; n < arr3.length;) {
    if (typeof arr3[n] == "string") val4 = arr3[n++];else {
      if (val4) val4 === 'M' ? val4 = 'L' : val4 === 'm' && (val4 = 'l');else {
        n++;
        continue;
      }
    }
    let toUpperCase = val4.toUpperCase(),
      val5 = val4 !== toUpperCase;
    if (toUpperCase === 'Z') {
      arr2.push(['Z']), n3 = n5, n4 = n6, str = 'Z';
      continue;
    }
    let val6 = obj23[toUpperCase] || 0,
      arr4 = [];
    for (let n9 = 0; n9 < val6; n9++) arr4.push(fn8());
    switch (toUpperCase) {
      case 'M':
        n3 = val5 ? n3 + arr4[0] : arr4[0], n4 = val5 ? n4 + arr4[1] : arr4[1], n5 = n3, n6 = n4, arr2.push(['M', n3, n4]);
        break;
      case 'L':
        n3 = val5 ? n3 + arr4[0] : arr4[0], n4 = val5 ? n4 + arr4[1] : arr4[1], arr2.push(['L', n3, n4]);
        break;
      case 'H':
        n3 = val5 ? n3 + arr4[0] : arr4[0], arr2.push(['L', n3, n4]);
        break;
      case 'V':
        n4 = val5 ? n4 + arr4[0] : arr4[0], arr2.push(['L', n3, n4]);
        break;
      case 'C':
        {
          let val7 = val5 ? n3 + arr4[0] : arr4[0],
            val8 = val5 ? n4 + arr4[1] : arr4[1],
            val9 = val5 ? n3 + arr4[2] : arr4[2],
            val10 = val5 ? n4 + arr4[3] : arr4[3],
            val11 = val5 ? n3 + arr4[4] : arr4[4],
            val12 = val5 ? n4 + arr4[5] : arr4[5];
          arr2.push(['C', val7, val8, val9, val10, val11, val12]), n7 = val9, n8 = val10, n3 = val11, n4 = val12;
          break;
        }
      case 'S':
        {
          let val7 = str === 'C' || str === 'S' ? 2 * n3 - n7 : n3,
            val8 = str === 'C' || str === 'S' ? 2 * n4 - n8 : n4,
            val9 = val5 ? n3 + arr4[0] : arr4[0],
            val10 = val5 ? n4 + arr4[1] : arr4[1],
            val11 = val5 ? n3 + arr4[2] : arr4[2],
            val12 = val5 ? n4 + arr4[3] : arr4[3];
          arr2.push(['C', val7, val8, val9, val10, val11, val12]), n7 = val9, n8 = val10, n3 = val11, n4 = val12;
          break;
        }
      case 'Q':
        {
          let val7 = val5 ? n3 + arr4[0] : arr4[0],
            val8 = val5 ? n4 + arr4[1] : arr4[1],
            val9 = val5 ? n3 + arr4[2] : arr4[2],
            val10 = val5 ? n4 + arr4[3] : arr4[3];
          arr2.push(['C', n3 + 2 / 3 * (val7 - n3), n4 + 2 / 3 * (val8 - n4), val9 + 2 / 3 * (val7 - val9), val10 + 2 / 3 * (val8 - val10), val9, val10]), n7 = val7, n8 = val8, n3 = val9, n4 = val10;
          break;
        }
      case 'T':
        {
          let val7 = str === 'Q' || str === 'T' ? 2 * n3 - n7 : n3,
            val8 = str === 'Q' || str === 'T' ? 2 * n4 - n8 : n4,
            val9 = val5 ? n3 + arr4[0] : arr4[0],
            val10 = val5 ? n4 + arr4[1] : arr4[1];
          arr2.push(['C', n3 + 2 / 3 * (val7 - n3), n4 + 2 / 3 * (val8 - n4), val9 + 2 / 3 * (val7 - val9), val10 + 2 / 3 * (val8 - val10), val9, val10]), n7 = val7, n8 = val8, n3 = val9, n4 = val10;
          break;
        }
      case 'A':
        {
          let val7 = val5 ? n3 + arr4[5] : arr4[5],
            val8 = val5 ? n4 + arr4[6] : arr4[6];
          arr2.push(['L', val7, val8]), n3 = val7, n4 = val8;
          break;
        }
      default:
        break;
    }
    str = toUpperCase, toUpperCase !== 'C' && toUpperCase !== 'S' && toUpperCase !== 'Q' && toUpperCase !== 'T' && (n7 = n3, n8 = n4);
  }
  return arr2;
}
function obj2(a) {
  let val3 = 1 / 0,
    val4 = 1 / 0,
    val5 = -1 / 0,
    val6 = -1 / 0,
    fn8 = (a2, b) => {
      a2 < val3 && (val3 = a2), a2 > val5 && (val5 = a2), b < val4 && (val4 = b), b > val6 && (val6 = b);
    },
    n = 0,
    n3 = 0;
  for (let val9 of a) if (val9[0] === 'M' || val9[0] === 'L') fn8(val9[1], val9[2]), n = val9[1], n3 = val9[2];else {
    if (val9[0] === 'C') {
      let val10 = val9[1],
        val11 = val9[2],
        val12 = val9[3],
        val13 = val9[4],
        val14 = val9[5],
        val15 = val9[6];
      for (let n4 = 0; n4 <= 16; n4++) {
        let val16 = n4 / 16,
          val17 = 1 - val16;
        fn8(val17 * val17 * val17 * n + 3 * val17 * val17 * val16 * val10 + 3 * val17 * val16 * val16 * val12 + val16 * val16 * val16 * val14, val17 * val17 * val17 * n3 + 3 * val17 * val17 * val16 * val11 + 3 * val17 * val16 * val16 * val13 + val16 * val16 * val16 * val15);
      }
      n = val14, n3 = val15;
    }
  }
  if (!(val3 <= val5)) return {
    minX: 0,
    minY: 0,
    maxX: 0,
    maxY: 0,
    cx: 0,
    cy: 0,
    hx: 1,
    hy: 1,
    w: 2,
    h: 2
  };
  let val7 = val5 - val3,
    val8 = val6 - val4;
  return {
    minX: val3,
    minY: val4,
    maxX: val5,
    maxY: val6,
    cx: (val3 + val5) / 2,
    cy: (val4 + val6) / 2,
    hx: val7 / 2,
    hy: val8 / 2,
    w: val7,
    h: val8
  };
}
function obj3(a) {
  let res5 = ref2(a.getAttribute('d'));
  return {
    commands: res5,
    bounds: obj2(res5)
  };
}
function obj4(a) {
  let val3 = update(a, "color")[0],
    val4 = update(a, "size")[0];
  return {
    enabled: a.getAttribute("enabled") !== "false",
    direction: a.getAttribute("direction") || "centered",
    cap: a.getAttribute("cap") || "round",
    endSize: parseFloat(a.getAttribute("end-size")) || 1,
    color: parseHexColor(val3 ? val3.getAttribute("value") : null),
    size: parseFloat(val4 ? val4.getAttribute("value") : '') || 0
  };
}

export {
  Oi, xs, parseNumberList, parseHexColor, fn2, render, apply, get, fn3, fn4, fn5, fn6, on, Br, compute, fn7, obj, ks, _r, ref, update, vs, ref2, obj2, obj3, obj4, Un, St, an
};
