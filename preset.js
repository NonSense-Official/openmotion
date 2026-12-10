import { a as parseEffectXml, b as parseAmfxBinary, c as setDefaultPrecision, d as buildParamNameMap, e as buildFragmentShaderSource, f as buildVertexShaderSource, i as compileScriptEffect, j as makeTextState } from "./chunk.js";
var curveCache = new Map(),
  xs = {
    vec2: 2,
    vec3: 3,
    vec4: 4
  };
function parseNumberList(a) {
  return a == null ? [] : String(a).trim().split(/[,\s]+/).map(secondaryCanvasCtx => parseFloat(secondaryCanvasCtx)).filter(secondaryCanvasCtx => !Number.isNaN(secondaryCanvasCtx));
}
function parseHexColor(a) {
  if (!a) return [0, 0, 0, 1];
  let replace = String(a).trim().replace(/^#/, '');
  if (replace.length === 3 && (replace = replace.split('').map(secondaryCanvasCtx => secondaryCanvasCtx + secondaryCanvasCtx).join('')), replace.length === 6 && (replace = 'ff' + replace), replace.length !== 8) return [0, 0, 0, 1];
  let primaryCommitFn = [0, 2, 4, 6].map(secondaryCanvasCtx => parseInt(replace.substr(secondaryCanvasCtx, 2), 16) / 255);
  return [primaryCommitFn[1], primaryCommitFn[2], primaryCommitFn[3], primaryCommitFn[0]];
}
function primaryLookupMap(a, b, c, d) {
  let secondaryNotifyFn = 3 * a,
    secondaryCancelFn = 3 * (c - a) - secondaryNotifyFn,
    secondaryCharOffset = 1 - secondaryNotifyFn - secondaryCancelFn,
    secondaryCleanupFn = 3 * b,
    secondarySlotIndex = 3 * (d - b) - secondaryCleanupFn,
    secondaryDeltaMs = 1 - secondaryCleanupFn - secondarySlotIndex,
    primaryIndexMap = secondaryCanvasCtx => ((secondaryCharOffset * secondaryCanvasCtx + secondaryCancelFn) * secondaryCanvasCtx + secondaryNotifyFn) * secondaryCanvasCtx,
    primaryStateMap = secondaryCanvasCtx => ((secondaryDeltaMs * secondaryCanvasCtx + secondarySlotIndex) * secondaryCanvasCtx + secondaryCleanupFn) * secondaryCanvasCtx,
    primaryHandlerFn = secondaryCanvasCtx => (3 * secondaryCharOffset * secondaryCanvasCtx + 2 * secondaryCancelFn) * secondaryCanvasCtx + secondaryNotifyFn;
  return secondaryCanvasCtx => {
    if (secondaryCanvasCtx <= 0) return 0;
    if (secondaryCanvasCtx >= 1) return 1;
    let a22 = secondaryCanvasCtx;
    for (let pendingSiblingEl = 0; pendingSiblingEl < 8; pendingSiblingEl++) {
      let secondaryRateVal = primaryIndexMap(a22) - secondaryCanvasCtx;
      if (Math.abs(secondaryRateVal) < 0.00001) return primaryStateMap(a22);
      let primaryEntryList = primaryHandlerFn(a22);
      if (Math.abs(primaryEntryList) < 0.000001) break;
      a22 -= secondaryRateVal / primaryEntryList;
    }
    let n = 0,
      primaryComputeFn = 1;
    a22 = secondaryCanvasCtx;
    for (let pendingSiblingEl = 0; pendingSiblingEl < 24; pendingSiblingEl++) {
      let secondaryRateVal = primaryIndexMap(a22) - secondaryCanvasCtx;
      if (Math.abs(secondaryRateVal) < 0.00001) break;
      secondaryRateVal > 0 ? primaryComputeFn = a22 : n = a22, a22 = (n + primaryComputeFn) / 2;
    }
    return primaryStateMap(a22);
  };
}
function render(a, b, c) {
  return a * (1 - c) + b * c;
}
function apply(a, b, c) {
  let secondaryNotifyFn = b - a;
  if (Math.abs(secondaryNotifyFn) < 1e-12) return c < a ? 0 : 1;
  let secondaryCancelFn = (c - a) / secondaryNotifyFn;
  return secondaryCancelFn = secondaryCancelFn < 0 ? 0 : secondaryCancelFn > 1 ? 1 : secondaryCancelFn, secondaryCancelFn * secondaryCancelFn * (3 - 2 * secondaryCancelFn);
}
function get(a, b, c, d, primaryResolveFn) {
  let secondaryNotifyFn = Number.isFinite(a) && a > 0 ? a : 0.5,
    secondaryCancelFn = Number.isFinite(c) ? c : 0.5,
    secondaryCharOffset = Number.isFinite(d) ? d : 0,
    primaryIndexMap = secondaryCanvasCtx => {
      let cos = Math.cos(Math.PI * secondaryCanvasCtx / Math.max(secondaryNotifyFn, 0.01)),
        secondaryCleanupFn = 1 - Math.max(secondaryCanvasCtx, 0.005);
      return cos * Math.abs(Math.pow(secondaryCleanupFn, secondaryCancelFn * secondaryCancelFn * 15 + 1));
    },
    primaryStateMap = secondaryCanvasCtx => {
      if (secondaryCanvasCtx >= secondaryNotifyFn) return 1 - primaryIndexMap(secondaryCanvasCtx) * secondaryCharOffset;
      let formatFn = Math.max(secondaryNotifyFn, 0.01);
      return render((1 - Math.cos(Math.PI * secondaryCanvasCtx / formatFn)) / 2 * (1 - primaryIndexMap(secondaryNotifyFn) * secondaryCharOffset), 1 - primaryIndexMap(secondaryCanvasCtx) * secondaryCharOffset, Math.pow(secondaryCanvasCtx / formatFn, 3));
    };
  return primaryResolveFn ? secondaryCanvasCtx => 1 - primaryStateMap(1 - secondaryCanvasCtx) : primaryStateMap;
}
function primaryErrorList(a, b, c, d, primaryResolveFn = 0) {
  let secondaryNotifyFn = Number.isFinite(a) ? a : 0.5,
    formatFn = Math.max(secondaryNotifyFn, 0.001),
    secondaryCancelFn = Number.isFinite(b) ? b : 0,
    secondaryCharOffset = Number.isFinite(c) ? c : 0.5,
    secondaryCleanupFn = Number.isFinite(d) ? d : 0,
    primaryIndexMap = secondaryCanvasCtx => secondaryCanvasCtx % formatFn / formatFn,
    primaryStateMap = secondaryCanvasCtx => 1 - (Math.cos(secondaryCanvasCtx / formatFn * Math.PI * 2) + 1) / 2,
    primaryHandlerFn = secondaryCanvasCtx => 1 - Math.abs(primaryIndexMap(secondaryCanvasCtx) - 0.5) * 2,
    primaryFilterFn = secondaryCanvasCtx => {
      let primaryEntryList = primaryIndexMap(secondaryCanvasCtx),
        n = 0.5;
      return primaryEntryList < secondaryCharOffset ? n = 0.5 * primaryEntryList / (secondaryCharOffset || 0.000001) : primaryEntryList > secondaryCharOffset && (n = 0.5 + (primaryEntryList - secondaryCharOffset) / (1 - secondaryCharOffset || 0.000001) / 2), secondaryCanvasCtx - primaryEntryList * formatFn + formatFn * n;
    };
  return secondaryCanvasCtx => {
    let primaryEntryList = primaryFilterFn(secondaryCanvasCtx),
      primaryColumnEl = render(primaryStateMap(primaryEntryList), primaryHandlerFn(primaryEntryList), secondaryCancelFn),
      secondarySlotIndex = secondaryCanvasCtx - secondaryCanvasCtx % formatFn;
    return formatFn / 4 + secondarySlotIndex > 1 ? primaryColumnEl = 0 : formatFn / 2 + secondarySlotIndex < 1 && secondarySlotIndex + formatFn * 3 / 4 > 1 && primaryIndexMap(secondaryCanvasCtx) > secondaryCharOffset && (primaryColumnEl = 1), primaryColumnEl * (1 - secondaryCanvasCtx * secondaryCleanupFn) + secondaryCanvasCtx * secondaryCleanupFn;
  };
}
function primaryWarningList(a, b) {
  let secondaryNotifyFn = Number.isFinite(a) ? a : 0.3,
    secondaryCancelFn = Number.isFinite(b) ? b : 0.8;
  return secondaryCanvasCtx => {
    let primaryCharOffset = secondaryNotifyFn,
      secondaryCharOffset = secondaryCanvasCtx + secondaryNotifyFn / 2,
      n = 0;
    if (secondaryNotifyFn === 0) return 1;
    let primaryComputeFn = 1;
    for (;;) {
      let secondaryCleanupFn = n + primaryCharOffset;
      if (secondaryCharOffset <= secondaryCleanupFn) return primaryCharOffset / 3 + n > secondaryNotifyFn / 2 + 1 || primaryCharOffset < 0.1 && secondaryCleanupFn > secondaryNotifyFn / 2 + 1 ? 1 : Math.pow(Math.abs(((secondaryCharOffset - n) / primaryCharOffset - 0.5) * 2), 2) * primaryComputeFn + (1 - primaryComputeFn);
      if (primaryCharOffset *= secondaryCancelFn, primaryComputeFn *= secondaryCancelFn, primaryComputeFn < 0.005) return 1;
      n = secondaryCleanupFn;
    }
  };
}
function primaryFormatFn(a, b) {
  let secondaryNotifyFn = Number.isFinite(a) && a > 0.000001 ? a : 0.25,
    secondaryCancelFn = Number.isFinite(b) ? b : 0;
  return secondaryCanvasCtx => {
    let secondaryCharOffset = secondaryCanvasCtx % secondaryNotifyFn;
    return secondaryCanvasCtx - secondaryCharOffset + apply(secondaryNotifyFn - secondaryCancelFn * secondaryNotifyFn, secondaryNotifyFn, secondaryCharOffset) * secondaryNotifyFn;
  };
}
function primaryCacheMap(a, b) {
  let secondaryNotifyFn = Number.isFinite(a) && a > 0.000001 ? a : 0.2,
    secondaryCancelFn = Number.isFinite(b) ? b : 0.5,
    primaryEntryList = get(0.5 - 0.45 * secondaryCancelFn, 1, 1 - secondaryCancelFn * 0.5, (1 - secondaryCancelFn) * 0.5 + 0.5, false);
  return secondaryCanvasCtx => {
    if (secondaryCanvasCtx < secondaryNotifyFn) return 0;
    let secondaryCharOffset = secondaryCanvasCtx % secondaryNotifyFn;
    return secondaryCanvasCtx - secondaryCharOffset + secondaryNotifyFn * (primaryEntryList(secondaryCharOffset / secondaryNotifyFn) - 1);
  };
}
var on = new Uint8Array(512),
  Un = new Uint8Array(512),
  St = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 1], [0, -1]];
{
  let primaryEndMs = [151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148, 247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64, 52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213, 119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180];
  for (let n = 0; n < 512; n++) on[n] = primaryEndMs[n % 256], Un[n] = on[n] % 12;
}
var Br = (Math.sqrt(3) - 1) * 0.5,
  an = (3 - Math.sqrt(3)) / 6;
function compute(a, b) {
  let secondaryNotifyFn = (a + b) * Br,
    floor = Math.floor(a + secondaryNotifyFn),
    floor2 = Math.floor(b + secondaryNotifyFn),
    secondaryCancelFn = (floor + floor2) * an,
    secondaryCharOffset = a - (floor - secondaryCancelFn),
    secondaryCleanupFn = b - (floor2 - secondaryCancelFn),
    n = 0,
    primaryComputeFn = 1;
  secondaryCharOffset > secondaryCleanupFn && (n = 1, primaryComputeFn = 0);
  let secondarySlotIndex = secondaryCharOffset - n + an,
    secondaryDeltaMs = secondaryCleanupFn - primaryComputeFn + an,
    secondaryRateVal = secondaryCharOffset - 1 + 2 * an,
    secondaryGainVal = secondaryCleanupFn - 1 + 2 * an,
    secondaryWidthPx = floor & 255,
    secondaryHeightPx = floor2 & 255,
    secondaryByteOffset = Un[secondaryWidthPx + on[secondaryHeightPx]],
    secondaryByteCount = Un[n + secondaryWidthPx + on[primaryComputeFn + secondaryHeightPx]],
    secondaryFrameCount = Un[secondaryWidthPx + 1 + on[secondaryHeightPx + 1]],
    pendingSiblingEl = 0,
    pendingPanelEl = 0,
    secondaryColorRgba = 0,
    secondaryRetryCount = 0.5 - secondaryCharOffset * secondaryCharOffset - secondaryCleanupFn * secondaryCleanupFn;
  secondaryRetryCount >= 0 && (secondaryRetryCount *= secondaryRetryCount, pendingSiblingEl = secondaryRetryCount * secondaryRetryCount * (St[secondaryByteOffset][0] * secondaryCharOffset + St[secondaryByteOffset][1] * secondaryCleanupFn));
  let secondaryPassIndex = 0.5 - secondarySlotIndex * secondarySlotIndex - secondaryDeltaMs * secondaryDeltaMs;
  secondaryPassIndex >= 0 && (secondaryPassIndex *= secondaryPassIndex, pendingPanelEl = secondaryPassIndex * secondaryPassIndex * (St[secondaryByteCount][0] * secondarySlotIndex + St[secondaryByteCount][1] * secondaryDeltaMs));
  let secondaryItemIndex = 0.5 - secondaryRateVal * secondaryRateVal - secondaryGainVal * secondaryGainVal;
  return secondaryItemIndex >= 0 && (secondaryItemIndex *= secondaryItemIndex, secondaryColorRgba = secondaryItemIndex * secondaryItemIndex * (St[secondaryFrameCount][0] * secondaryRateVal + St[secondaryFrameCount][1] * secondaryGainVal)), (pendingSiblingEl + pendingPanelEl + secondaryColorRgba) * 70;
}
function primaryUpdateFn(a, b, c, d, primaryResolveFn, activeSceneNode) {
  let secondaryNotifyFn = Number.isFinite(a) ? a : 0.5,
    secondaryCancelFn = Number.isFinite(b) ? b : 0.5,
    secondaryCharOffset = Number.isFinite(c) ? c : 0.5,
    secondaryCleanupFn = Number.isFinite(d) ? d : 0.5,
    secondarySlotIndex = Number.isFinite(primaryResolveFn) ? primaryResolveFn : 0.5,
    secondaryDeltaMs = Number.isFinite(activeSceneNode) ? activeSceneNode : 0.5,
    secondaryRateVal = 1 - Math.abs(1 - secondaryCancelFn),
    secondaryGainVal = Math.abs(secondaryCleanupFn - 0.5) * 2,
    secondaryWidthPx = Math.abs(secondarySlotIndex - 0.5) * 2;
  return secondaryCanvasCtx => {
    let secondaryHeightPx = secondaryCanvasCtx * 2 - 1,
      secondaryByteOffset = 1 - Math.pow(Math.abs(secondaryHeightPx), 3),
      secondaryByteCount = secondaryByteOffset * compute(secondaryNotifyFn * 30 * secondaryCanvasCtx, secondaryCharOffset * 10) * secondaryRateVal + secondaryByteOffset * compute(secondaryNotifyFn * 60 * secondaryCanvasCtx, secondaryCharOffset * 10 + 23453.234534) * secondaryRateVal * 0.5,
      secondaryFrameCount = secondaryCleanupFn > 0.5 ? render(1, 1 - secondaryCanvasCtx, secondaryGainVal) : secondaryCleanupFn < 0.5 ? render(1, secondaryCanvasCtx, secondaryGainVal) : 1,
      a22 = secondaryCanvasCtx;
    return secondarySlotIndex < 0.5 ? a22 = Math.pow(secondaryCanvasCtx, secondaryWidthPx * 5 + 1) : secondarySlotIndex > 0.5 && (a22 = 1 - Math.pow(1 - secondaryCanvasCtx, secondaryWidthPx * 5 + 1)), render(a22, 1 - a22, secondaryDeltaMs) + secondaryByteCount * secondaryFrameCount * secondaryFrameCount;
  };
}
function obj(a) {
  if (!a) return null;
  let trim = String(a).trim();
  if (!trim) return null;
  let parts = trim.split(/\s+/),
    secondaryNotifyFn = parts[0] === "local",
    secondaryCancelFn = secondaryNotifyFn ? parts[1] : parts[0],
    secondaryCharOffset = secondaryCancelFn === "reverse" && parts[1] === "elastic",
    secondaryCleanupFn = secondaryCharOffset ? "elastic" : secondaryCancelFn,
    primaryCommitFn = parts.slice(secondaryCharOffset || secondaryNotifyFn ? 2 : 1).map(parseFloat);
  return {
    type: secondaryCleanupFn,
    params: primaryCommitFn,
    raw: trim,
    reverse: secondaryCharOffset,
    local: secondaryNotifyFn
  };
}
var ks = {
  linear: a => a <= 0 ? 0 : a >= 1 ? 1 : a,
  none: a => a <= 0 ? 0 : a >= 1 ? 1 : a
};
function _r(a) {
  let primaryEntryList = obj(a);
  if (!primaryEntryList) return null;
  let secondaryNotifyFn = primaryEntryList.raw;
  if (curveCache.has(secondaryNotifyFn)) return curveCache.get(secondaryNotifyFn);
  let secondaryCancelFn = primaryEntryList.params,
    primaryIndexMap = secondaryCanvasCtx => secondaryCancelFn.length >= secondaryCanvasCtx && secondaryCancelFn.slice(0, secondaryCanvasCtx).every(primaryFrameTime => Number.isFinite(primaryFrameTime)),
    secondaryCharOffset = primaryEntryList.type,
    secondaryCleanupFn = null;
  return secondaryCharOffset === "cubicBezier" && primaryIndexMap(4) ? secondaryCleanupFn = primaryLookupMap(secondaryCancelFn[0], secondaryCancelFn[1], secondaryCancelFn[2], secondaryCancelFn[3]) : secondaryCharOffset === "elastic" && primaryIndexMap(3) ? secondaryCleanupFn = get(secondaryCancelFn[0], secondaryCancelFn[1], secondaryCancelFn[2], secondaryCancelFn[3], primaryEntryList.reverse) : secondaryCharOffset === "cyclic" && primaryIndexMap(5) ? secondaryCleanupFn = primaryErrorList(secondaryCancelFn[0], secondaryCancelFn[1], secondaryCancelFn[2], secondaryCancelFn[3], secondaryCancelFn[4]) : secondaryCharOffset === "bounce" ? secondaryCleanupFn = primaryWarningList(secondaryCancelFn[0], secondaryCancelFn[1]) : secondaryCharOffset === "step" ? secondaryCleanupFn = primaryFormatFn(secondaryCancelFn[0], secondaryCancelFn[1]) : secondaryCharOffset === "elasticStep" ? secondaryCleanupFn = primaryCacheMap(secondaryCancelFn[0], secondaryCancelFn[1]) : secondaryCharOffset === "random" && primaryIndexMap(2) ? secondaryCleanupFn = primaryUpdateFn(secondaryCancelFn[0], secondaryCancelFn[1], secondaryCancelFn[2], secondaryCancelFn[3], secondaryCancelFn[4], secondaryCancelFn[5]) : ks[secondaryCharOffset] && (secondaryCleanupFn = ks[secondaryCharOffset]), curveCache.set(secondaryNotifyFn, secondaryCleanupFn), secondaryCleanupFn;
}
function ref(a, b, c) {
  let primaryEndMs = [];
  for (let n = 0; n < b; n++) {
    let secondaryNotifyFn = a[n];
    primaryEndMs.push(secondaryNotifyFn === void 0 ? c[n] === void 0 ? 0 : c[n] : secondaryNotifyFn);
  }
  return primaryEndMs;
}
function update(a, b) {
  return !a || !a.children ? [] : Array.from(a.children).filter(secondaryCanvasCtx => !b || secondaryCanvasCtx.tagName === b);
}
var vs = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
function primaryFrameCount(a) {
  let primaryEndMs = [];
  if (!a) return primaryEndMs;
  let primaryCleanupFn = [],
    secondaryNotifyFn;
  for (vs.lastIndex = 0; (secondaryNotifyFn = vs.exec(a)) !== null;) primaryCleanupFn.push(secondaryNotifyFn[1] ? secondaryNotifyFn[1] : parseFloat(secondaryNotifyFn[2]));
  let secondaryLabelEl = {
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
    secondaryCancelFn = null,
    pendingButtonEl = '',
    primaryComputeFn = 0,
    pendingSiblingEl = 0,
    pendingPanelEl = 0,
    secondaryColorRgba = 0,
    secondaryTrackItem = 0,
    secondaryAudioBuf = 0,
    primaryIndexMap = () => typeof primaryCleanupFn[n] == "number" ? primaryCleanupFn[n++] : 0;
  for (; n < primaryCleanupFn.length;) {
    if (typeof primaryCleanupFn[n] == "string") secondaryCancelFn = primaryCleanupFn[n++];else {
      if (secondaryCancelFn) secondaryCancelFn === 'M' ? secondaryCancelFn = 'L' : secondaryCancelFn === 'm' && (secondaryCancelFn = 'l');else {
        n++;
        continue;
      }
    }
    let toUpperCase = secondaryCancelFn.toUpperCase(),
      secondaryCharOffset = secondaryCancelFn !== toUpperCase;
    if (toUpperCase === 'Z') {
      primaryEndMs.push(['Z']), primaryComputeFn = pendingPanelEl, pendingSiblingEl = secondaryColorRgba, pendingButtonEl = 'Z';
      continue;
    }
    let secondaryCleanupFn = secondaryLabelEl[toUpperCase] || 0,
      primaryStartMs = [];
    for (let primaryTokenList = 0; primaryTokenList < secondaryCleanupFn; primaryTokenList++) primaryStartMs.push(primaryIndexMap());
    switch (toUpperCase) {
      case 'M':
        primaryComputeFn = secondaryCharOffset ? primaryComputeFn + primaryStartMs[0] : primaryStartMs[0], pendingSiblingEl = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[1] : primaryStartMs[1], pendingPanelEl = primaryComputeFn, secondaryColorRgba = pendingSiblingEl, primaryEndMs.push(['M', primaryComputeFn, pendingSiblingEl]);
        break;
      case 'L':
        primaryComputeFn = secondaryCharOffset ? primaryComputeFn + primaryStartMs[0] : primaryStartMs[0], pendingSiblingEl = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[1] : primaryStartMs[1], primaryEndMs.push(['L', primaryComputeFn, pendingSiblingEl]);
        break;
      case 'H':
        primaryComputeFn = secondaryCharOffset ? primaryComputeFn + primaryStartMs[0] : primaryStartMs[0], primaryEndMs.push(['L', primaryComputeFn, pendingSiblingEl]);
        break;
      case 'V':
        pendingSiblingEl = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[0] : primaryStartMs[0], primaryEndMs.push(['L', primaryComputeFn, pendingSiblingEl]);
        break;
      case 'C':
        {
          let secondarySlotIndex = secondaryCharOffset ? primaryComputeFn + primaryStartMs[0] : primaryStartMs[0],
            secondaryDeltaMs = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[1] : primaryStartMs[1],
            secondaryRateVal = secondaryCharOffset ? primaryComputeFn + primaryStartMs[2] : primaryStartMs[2],
            secondaryGainVal = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[3] : primaryStartMs[3],
            secondaryWidthPx = secondaryCharOffset ? primaryComputeFn + primaryStartMs[4] : primaryStartMs[4],
            secondaryHeightPx = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[5] : primaryStartMs[5];
          primaryEndMs.push(['C', secondarySlotIndex, secondaryDeltaMs, secondaryRateVal, secondaryGainVal, secondaryWidthPx, secondaryHeightPx]), secondaryTrackItem = secondaryRateVal, secondaryAudioBuf = secondaryGainVal, primaryComputeFn = secondaryWidthPx, pendingSiblingEl = secondaryHeightPx;
          break;
        }
      case 'S':
        {
          let secondarySlotIndex = pendingButtonEl === 'C' || pendingButtonEl === 'S' ? 2 * primaryComputeFn - secondaryTrackItem : primaryComputeFn,
            secondaryDeltaMs = pendingButtonEl === 'C' || pendingButtonEl === 'S' ? 2 * pendingSiblingEl - secondaryAudioBuf : pendingSiblingEl,
            secondaryRateVal = secondaryCharOffset ? primaryComputeFn + primaryStartMs[0] : primaryStartMs[0],
            secondaryGainVal = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[1] : primaryStartMs[1],
            secondaryWidthPx = secondaryCharOffset ? primaryComputeFn + primaryStartMs[2] : primaryStartMs[2],
            secondaryHeightPx = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[3] : primaryStartMs[3];
          primaryEndMs.push(['C', secondarySlotIndex, secondaryDeltaMs, secondaryRateVal, secondaryGainVal, secondaryWidthPx, secondaryHeightPx]), secondaryTrackItem = secondaryRateVal, secondaryAudioBuf = secondaryGainVal, primaryComputeFn = secondaryWidthPx, pendingSiblingEl = secondaryHeightPx;
          break;
        }
      case 'Q':
        {
          let secondarySlotIndex = secondaryCharOffset ? primaryComputeFn + primaryStartMs[0] : primaryStartMs[0],
            secondaryDeltaMs = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[1] : primaryStartMs[1],
            secondaryRateVal = secondaryCharOffset ? primaryComputeFn + primaryStartMs[2] : primaryStartMs[2],
            secondaryGainVal = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[3] : primaryStartMs[3];
          primaryEndMs.push(['C', primaryComputeFn + 2 / 3 * (secondarySlotIndex - primaryComputeFn), pendingSiblingEl + 2 / 3 * (secondaryDeltaMs - pendingSiblingEl), secondaryRateVal + 2 / 3 * (secondarySlotIndex - secondaryRateVal), secondaryGainVal + 2 / 3 * (secondaryDeltaMs - secondaryGainVal), secondaryRateVal, secondaryGainVal]), secondaryTrackItem = secondarySlotIndex, secondaryAudioBuf = secondaryDeltaMs, primaryComputeFn = secondaryRateVal, pendingSiblingEl = secondaryGainVal;
          break;
        }
      case 'T':
        {
          let secondarySlotIndex = pendingButtonEl === 'Q' || pendingButtonEl === 'T' ? 2 * primaryComputeFn - secondaryTrackItem : primaryComputeFn,
            secondaryDeltaMs = pendingButtonEl === 'Q' || pendingButtonEl === 'T' ? 2 * pendingSiblingEl - secondaryAudioBuf : pendingSiblingEl,
            secondaryRateVal = secondaryCharOffset ? primaryComputeFn + primaryStartMs[0] : primaryStartMs[0],
            secondaryGainVal = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[1] : primaryStartMs[1];
          primaryEndMs.push(['C', primaryComputeFn + 2 / 3 * (secondarySlotIndex - primaryComputeFn), pendingSiblingEl + 2 / 3 * (secondaryDeltaMs - pendingSiblingEl), secondaryRateVal + 2 / 3 * (secondarySlotIndex - secondaryRateVal), secondaryGainVal + 2 / 3 * (secondaryDeltaMs - secondaryGainVal), secondaryRateVal, secondaryGainVal]), secondaryTrackItem = secondarySlotIndex, secondaryAudioBuf = secondaryDeltaMs, primaryComputeFn = secondaryRateVal, pendingSiblingEl = secondaryGainVal;
          break;
        }
      case 'A':
        {
          let secondarySlotIndex = secondaryCharOffset ? primaryComputeFn + primaryStartMs[5] : primaryStartMs[5],
            secondaryDeltaMs = secondaryCharOffset ? pendingSiblingEl + primaryStartMs[6] : primaryStartMs[6];
          primaryEndMs.push(['L', secondarySlotIndex, secondaryDeltaMs]), primaryComputeFn = secondarySlotIndex, pendingSiblingEl = secondaryDeltaMs;
          break;
        }
      default:
        break;
    }
    pendingButtonEl = toUpperCase, toUpperCase !== 'C' && toUpperCase !== 'S' && toUpperCase !== 'Q' && toUpperCase !== 'T' && (secondaryTrackItem = primaryComputeFn, secondaryAudioBuf = pendingSiblingEl);
  }
  return primaryEndMs;
}
function secondaryParentRef(a) {
  let secondaryNotifyFn = 1 / 0,
    secondaryCancelFn = 1 / 0,
    secondaryCharOffset = -1 / 0,
    secondaryCleanupFn = -1 / 0,
    primaryIndexMap = (secondaryCanvasCtx, b) => {
      secondaryCanvasCtx < secondaryNotifyFn && (secondaryNotifyFn = secondaryCanvasCtx), secondaryCanvasCtx > secondaryCharOffset && (secondaryCharOffset = secondaryCanvasCtx), b < secondaryCancelFn && (secondaryCancelFn = b), b > secondaryCleanupFn && (secondaryCleanupFn = b);
    },
    n = 0,
    primaryComputeFn = 0;
  for (let secondaryRateVal of a) if (secondaryRateVal[0] === 'M' || secondaryRateVal[0] === 'L') primaryIndexMap(secondaryRateVal[1], secondaryRateVal[2]), n = secondaryRateVal[1], primaryComputeFn = secondaryRateVal[2];else {
    if (secondaryRateVal[0] === 'C') {
      let secondaryGainVal = secondaryRateVal[1],
        secondaryWidthPx = secondaryRateVal[2],
        secondaryHeightPx = secondaryRateVal[3],
        secondaryByteOffset = secondaryRateVal[4],
        secondaryByteCount = secondaryRateVal[5],
        secondaryFrameCount = secondaryRateVal[6];
      for (let pendingSiblingEl = 0; pendingSiblingEl <= 16; pendingSiblingEl++) {
        let secondaryRetryCount = pendingSiblingEl / 16,
          secondaryPassIndex = 1 - secondaryRetryCount;
        primaryIndexMap(secondaryPassIndex * secondaryPassIndex * secondaryPassIndex * n + 3 * secondaryPassIndex * secondaryPassIndex * secondaryRetryCount * secondaryGainVal + 3 * secondaryPassIndex * secondaryRetryCount * secondaryRetryCount * secondaryHeightPx + secondaryRetryCount * secondaryRetryCount * secondaryRetryCount * secondaryByteCount, secondaryPassIndex * secondaryPassIndex * secondaryPassIndex * primaryComputeFn + 3 * secondaryPassIndex * secondaryPassIndex * secondaryRetryCount * secondaryWidthPx + 3 * secondaryPassIndex * secondaryRetryCount * secondaryRetryCount * secondaryByteOffset + secondaryRetryCount * secondaryRetryCount * secondaryRetryCount * secondaryFrameCount);
      }
      n = secondaryByteCount, primaryComputeFn = secondaryFrameCount;
    }
  }
  if (!(secondaryNotifyFn <= secondaryCharOffset)) return {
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
  let secondarySlotIndex = secondaryCharOffset - secondaryNotifyFn,
    secondaryDeltaMs = secondaryCleanupFn - secondaryCancelFn;
  return {
    minX: secondaryNotifyFn,
    minY: secondaryCancelFn,
    maxX: secondaryCharOffset,
    maxY: secondaryCleanupFn,
    cx: (secondaryNotifyFn + secondaryCharOffset) / 2,
    cy: (secondaryCancelFn + secondaryCleanupFn) / 2,
    hx: secondarySlotIndex / 2,
    hy: secondaryDeltaMs / 2,
    w: secondarySlotIndex,
    h: secondaryDeltaMs
  };
}
function secondaryPlayState(a) {
  let primaryEntryList = primaryFrameCount(a.getAttribute('d'));
  return {
    commands: primaryEntryList,
    bounds: secondaryParentRef(primaryEntryList)
  };
}
function secondaryDirtyFlag(a) {
  let secondaryNotifyFn = update(a, "color")[0],
    secondaryCancelFn = update(a, "size")[0];
  return {
    enabled: a.getAttribute("enabled") !== "false",
    direction: a.getAttribute("direction") || "centered",
    cap: a.getAttribute("cap") || "round",
    endSize: parseFloat(a.getAttribute("end-size")) || 1,
    color: parseHexColor(secondaryNotifyFn ? secondaryNotifyFn.getAttribute("value") : null),
    size: parseFloat(secondaryCancelFn ? secondaryCancelFn.getAttribute("value") : '') || 0
  };
}
function primaryPitchFlag(a) {
  let secondaryNotifyFn = update(a, "color")[0],
    secondaryCancelFn = update(a, "size")[0],
    secondaryCharOffset = update(a, "offset")[0],
    primaryEntryList = parseNumberList(secondaryCharOffset ? secondaryCharOffset.getAttribute("value") : ''),
    secondaryCleanupFn = update(a, "opacity")[0],
    secondarySlotIndex = secondaryCleanupFn ? parseFloat(secondaryCleanupFn.getAttribute("value")) : NaN,
    secondaryDeltaMs = secondaryNotifyFn ? parseHexColor(secondaryNotifyFn.getAttribute("value")) : [0, 0, 0, 1];
  return Number.isFinite(secondarySlotIndex) ? secondaryDeltaMs[3] *= secondarySlotIndex : secondaryNotifyFn || (secondaryDeltaMs[3] = 0.5), {
    enabled: a.getAttribute("enabled") !== "false",
    direction: a.getAttribute("direction") || "outside",
    color: secondaryDeltaMs,
    size: parseFloat(secondaryCancelFn ? secondaryCancelFn.getAttribute("value") : '') || 0,
    offset: [primaryEntryList[0] || 0, primaryEntryList[1] || 0]
  };
}
function secondaryTrackEl(a, b = 1, c = [0]) {
  let primaryEndMs = [];
  for (let secondaryCancelFn of update(a, 'kf')) {
    let primaryColumnEl = parseFloat(secondaryCancelFn.getAttribute('t'));
    if (Number.isNaN(primaryColumnEl)) continue;
    let primaryOutputList = parseNumberList(secondaryCancelFn.getAttribute('v')),
      secondaryCharOffset = secondaryCancelFn.getAttribute('e') || null;
    primaryEndMs.push({
      t: primaryColumnEl,
      v: primaryOutputList.length ? primaryOutputList : [0],
      e: secondaryCharOffset,
      easing: obj(secondaryCharOffset)
    });
  }
  primaryEndMs.sort((secondaryCanvasCtx, activeLayerItem) => secondaryCanvasCtx.t - activeLayerItem.t);
  let primaryEntryList = parseNumberList(a.getAttribute("value")),
    secondaryNotifyFn;
  primaryEntryList.length ? secondaryNotifyFn = primaryEntryList : primaryEndMs.length ? secondaryNotifyFn = primaryEndMs[0].v.slice() : secondaryNotifyFn = c.slice(), secondaryNotifyFn = ref(secondaryNotifyFn, b, c);
  let primaryCommitFn = primaryEndMs.map(secondaryCanvasCtx => ({
    ...secondaryCanvasCtx,
    v: ref(secondaryCanvasCtx.v, b, secondaryNotifyFn)
  }));
  return {
    value: secondaryNotifyFn,
    kfs: primaryCommitFn
  };
}
function res(a, b) {
  return primaryGainVal(a, b, []);
}
function primaryGainVal(a, b, c = [0, 0, 0, 0]) {
  if (!a) return c[0] = 0, c;
  let secondaryNotifyFn = a.kfs;
  if (!secondaryNotifyFn || !secondaryNotifyFn.length) {
    let secondaryCleanupFn = a.value;
    for (let primaryComputeFn = 0; primaryComputeFn < secondaryCleanupFn.length; primaryComputeFn++) c[primaryComputeFn] = secondaryCleanupFn[primaryComputeFn];
    return c;
  }
  let secondaryCancelFn = secondaryNotifyFn[0],
    secondaryCharOffset = null,
    n = 0;
  if (b <= secondaryNotifyFn[0].t) secondaryCancelFn = secondaryNotifyFn[0];else {
    if (b >= secondaryNotifyFn[secondaryNotifyFn.length - 1].t) secondaryCancelFn = secondaryNotifyFn[secondaryNotifyFn.length - 1];else for (let primaryComputeFn = 0; primaryComputeFn < secondaryNotifyFn.length - 1; primaryComputeFn++) {
      let secondaryCleanupFn = secondaryNotifyFn[primaryComputeFn],
        secondarySlotIndex = secondaryNotifyFn[primaryComputeFn + 1];
      if (b < secondaryCleanupFn.t || b > secondarySlotIndex.t) continue;
      secondaryCancelFn = secondaryCleanupFn, secondaryCharOffset = secondarySlotIndex;
      let secondaryDeltaMs = secondarySlotIndex.t - secondaryCleanupFn.t;
      n = secondaryDeltaMs > 1e-9 ? (b - secondaryCleanupFn.t) / secondaryDeltaMs : 1;
      let primaryEntryList = _r(secondarySlotIndex.e);
      primaryEntryList && (n = primaryEntryList(n));
      break;
    }
  }
  for (let primaryComputeFn = 0; primaryComputeFn < secondaryCancelFn.v.length; primaryComputeFn++) {
    let secondaryCleanupFn = secondaryCancelFn.v[primaryComputeFn];
    c[primaryComputeFn] = secondaryCharOffset ? secondaryCleanupFn + ((secondaryCharOffset.v[primaryComputeFn] ?? secondaryCleanupFn) - secondaryCleanupFn) * n : secondaryCleanupFn;
  }
  return c;
}
function build(a, b) {
  return res(a, b)[0];
}
function secondaryActiveItem(a) {
  let primaryEndMs = [];
  for (let secondaryNotifyFn of update(a, "property")) {
    let attr = secondaryNotifyFn.getAttribute("type"),
      attr2 = secondaryNotifyFn.getAttribute("value"),
      secondaryCancelFn;
    attr === "color" ? secondaryCancelFn = {
      value: parseHexColor(attr2),
      kfs: []
    } : attr === "bool" ? secondaryCancelFn = {
      value: [attr2 === "true" || attr2 === '1' ? 1 : 0],
      kfs: []
    } : secondaryCancelFn = secondaryTrackEl(secondaryNotifyFn, xs[attr] || 1, [0]), primaryEndMs.push({
      id: secondaryNotifyFn.getAttribute("name"),
      dataType: attr,
      channel: secondaryCancelFn
    });
  }
  return {
    id: a.getAttribute('id') || '',
    shortId: (a.getAttribute('id') || '').split('.').pop(),
    locallyApplied: a.getAttribute("locallyApplied") !== "false",
    hidden: a.getAttribute("hidden") === "true",
    params: primaryEndMs
  };
}
var Wr = {
  ...xs,
  point: 2,
  size: 2,
  offset: 2
};
function secondaryToolbarEl(a) {
  let secondaryNotifyFn = a.getAttribute("type") || "float";
  if (secondaryNotifyFn === "color") return {
    dataType: secondaryNotifyFn,
    channel: {
      value: parseHexColor(a.getAttribute("value")),
      kfs: []
    }
  };
  if (secondaryNotifyFn === "bool" || secondaryNotifyFn === "switch") {
    let attr = a.getAttribute("value");
    return {
      dataType: secondaryNotifyFn,
      channel: {
        value: [attr === "true" || attr === '1' ? 1 : 0],
        kfs: []
      }
    };
  }
  return {
    dataType: secondaryNotifyFn,
    channel: secondaryTrackEl(a, Wr[secondaryNotifyFn] || 1, [0])
  };
}
function primaryHeightPx(a) {
  let primaryEndMs = [];
  if (!a) return primaryEndMs;
  for (let secondaryNotifyFn of String(a).split(';')) {
    let trim = secondaryNotifyFn.trim();
    if (!trim) continue;
    let primaryCommitFn = trim.split(',').map(secondaryCanvasCtx => parseFloat(secondaryCanvasCtx));
    if (primaryCommitFn.length < 2 || !Number.isFinite(primaryCommitFn[0]) || !Number.isFinite(primaryCommitFn[1])) continue;
    let secondaryCancelFn = Number.isFinite(primaryCommitFn[2]) ? primaryCommitFn[2] : 1;
    primaryEndMs.push([primaryCommitFn[0], primaryCommitFn[1], secondaryCancelFn]);
  }
  return primaryEndMs;
}
function secondaryChildNode(a) {
  return {
    color: parseHexColor(a.getAttribute("color")),
    width: parseFloat(a.getAttribute("width")) || 0,
    type: a.getAttribute("type") || "pen",
    points: primaryHeightPx(a.getAttribute("points"))
  };
}
function secondarySiblingEl(a) {
  let secondaryNotifyFn = 1 / 0,
    secondaryCancelFn = 1 / 0,
    secondaryCharOffset = -1 / 0,
    secondaryCleanupFn = -1 / 0;
  for (let secondaryRateVal of a.strokes || []) {
    let secondaryGainVal = Math.max(0, secondaryRateVal.width || 0) / 2;
    for (let secondaryWidthPx of secondaryRateVal.points) secondaryWidthPx[0] - secondaryGainVal < secondaryNotifyFn && (secondaryNotifyFn = secondaryWidthPx[0] - secondaryGainVal), secondaryWidthPx[0] + secondaryGainVal > secondaryCharOffset && (secondaryCharOffset = secondaryWidthPx[0] + secondaryGainVal), secondaryWidthPx[1] - secondaryGainVal < secondaryCancelFn && (secondaryCancelFn = secondaryWidthPx[1] - secondaryGainVal), secondaryWidthPx[1] + secondaryGainVal > secondaryCleanupFn && (secondaryCleanupFn = secondaryWidthPx[1] + secondaryGainVal);
  }
  if (!(secondaryNotifyFn <= secondaryCharOffset)) return {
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
  let secondarySlotIndex = secondaryCharOffset - secondaryNotifyFn,
    secondaryDeltaMs = secondaryCleanupFn - secondaryCancelFn;
  return {
    minX: secondaryNotifyFn,
    minY: secondaryCancelFn,
    maxX: secondaryCharOffset,
    maxY: secondaryCleanupFn,
    cx: (secondaryNotifyFn + secondaryCharOffset) / 2,
    cy: (secondaryCancelFn + secondaryCleanupFn) / 2,
    hx: secondarySlotIndex / 2,
    hy: secondaryDeltaMs / 2,
    w: secondarySlotIndex,
    h: secondaryDeltaMs
  };
}
function secondaryTexHandle(a, b) {
  let secondaryNotifyFn = a && a.layers || [],
    secondaryCancelFn = null;
  for (let n = 0; n < secondaryNotifyFn.length; n++) {
    let secondaryCharOffset = secondaryNotifyFn[n];
    secondaryCharOffset.tag === "camera" && (b < secondaryCharOffset.startTime || b > secondaryCharOffset.endTime || (secondaryCancelFn = {
      camera: secondaryCharOffset,
      index: n
    }));
  }
  return secondaryCancelFn;
}
function primaryStrideBytes(a) {
  let secondaryLabelEl = {
    location: {
      value: [0, 0, 0],
      kfs: []
    },
    scale: {
      value: [1, 1],
      kfs: []
    },
    rotation: {
      value: [0],
      kfs: []
    },
    opacity: {
      value: [1],
      kfs: []
    },
    pivot: {
      value: [0, 0],
      kfs: []
    },
    skew: {
      value: [0, 0],
      kfs: []
    }
  };
  if (!a) return secondaryLabelEl;
  for (let secondaryNotifyFn of update(a)) switch (secondaryNotifyFn.tagName) {
    case "location":
      secondaryLabelEl.location = secondaryTrackEl(secondaryNotifyFn, 3, [0, 0, 0]);
      break;
    case "scale":
      secondaryLabelEl.scale = secondaryTrackEl(secondaryNotifyFn, 2, [1, 1]);
      break;
    case "rotation":
      secondaryLabelEl.rotation = secondaryTrackEl(secondaryNotifyFn, 1, [0]);
      break;
    case "opacity":
      secondaryLabelEl.opacity = secondaryTrackEl(secondaryNotifyFn, 1, [1]);
      break;
    case "pivot":
      secondaryLabelEl.pivot = secondaryTrackEl(secondaryNotifyFn, 2, [0, 0]);
      break;
    case "skew":
      secondaryLabelEl.skew = secondaryTrackEl(secondaryNotifyFn, 2, [0, 0]);
      break;
    default:
      break;
  }
  return secondaryLabelEl;
}
function sourceVec(a) {
  return a ? {
    type: a.getAttribute("type") || "linear",
    startColor: parseHexColor(a.getAttribute("startColor")),
    endColor: parseHexColor(a.getAttribute("endColor")),
    start: parseNumberList(a.getAttribute("start")),
    end: parseNumberList(a.getAttribute("end")),
    radius: parseNumberList(a.getAttribute("radius")),
    stops: update(a, "stop").map(secondaryCanvasCtx => ({
      t: parseFloat(secondaryCanvasCtx.getAttribute('t')) || 0,
      color: parseHexColor(secondaryCanvasCtx.getAttribute("color") || secondaryCanvasCtx.getAttribute("value"))
    }))
  } : null;
}
function handle(a) {
  let secondaryLabelEl = {
    title: a.getAttribute("title") || '',
    width: parseFloat(a.getAttribute("width")) || 1080,
    height: parseFloat(a.getAttribute("height")) || 1920,
    totalTime: parseFloat(a.getAttribute("totalTime")) || 0,
    fps: parseFloat(a.getAttribute("fps")) || 30,
    bgcolor: parseHexColor(a.getAttribute("bgcolor")),
    exportWidth: parseFloat(a.getAttribute("exportWidth")) || 0,
    exportHeight: parseFloat(a.getAttribute("exportHeight")) || 0,
    precompose: a.getAttribute("precompose") || '',
    media: [],
    audio: [],
    bookmarks: [],
    layers: []
  };
  for (let secondaryNotifyFn of update(a)) secondaryNotifyFn.tagName === "media" ? secondaryLabelEl.media.push({
    uri: secondaryNotifyFn.getAttribute("uri") || '',
    type: secondaryNotifyFn.getAttribute("type") || '',
    filename: secondaryNotifyFn.getAttribute("filename") || '',
    title: secondaryNotifyFn.getAttribute("title") || '',
    duration: parseFloat(secondaryNotifyFn.getAttribute("duration")) || 0,
    width: parseFloat(secondaryNotifyFn.getAttribute("width")) || 0,
    height: parseFloat(secondaryNotifyFn.getAttribute("height")) || 0,
    orientation: parseFloat(secondaryNotifyFn.getAttribute("orientation")) || 0
  }) : secondaryNotifyFn.tagName === "audio" ? (secondaryLabelEl.audio.push({
    id: secondaryNotifyFn.getAttribute('id') || '',
    label: secondaryNotifyFn.getAttribute("label") || '',
    src: secondaryNotifyFn.getAttribute("src") || '',
    startTime: parseFloat(secondaryNotifyFn.getAttribute("startTime")) || 0,
    endTime: parseFloat(secondaryNotifyFn.getAttribute("endTime")) || 0,
    inTime: parseFloat(secondaryNotifyFn.getAttribute("inTime")) || 0,
    outTime: parseFloat(secondaryNotifyFn.getAttribute("outTime")) || 0
  }), secondaryLabelEl.layers.push(primaryPassCount(secondaryNotifyFn))) : secondaryNotifyFn.tagName === "bookmark" ? secondaryLabelEl.bookmarks.push(parseFloat(secondaryNotifyFn.getAttribute('t')) || 0) : Cs.has(secondaryNotifyFn.tagName) && secondaryLabelEl.layers.push(primaryPassCount(secondaryNotifyFn));
  return primaryTexHandle(secondaryLabelEl), secondaryLabelEl;
}
var Cs = new Set(["shape", "embedScene", "group", "text", "nullobj", "camera", "audio", "drawing"]);
function process(a) {
  if (!a) return '';
  if (typeof a.outerHTML == "string") return a.outerHTML;
  let join3 = Object.entries(a.attributes || {}).map(([secondaryCanvasCtx, primaryFrameTime]) => '\x20' + secondaryCanvasCtx + '=\x22' + String(primaryFrameTime).replace(/"/g, "&quot;") + '\x22').join(''),
    secondaryNotifyFn = a.tagName || "node",
    join4 = (a.children || []).map(process).join(''),
    secondaryCancelFn = a.textContent ? a.textContent.trim() : '';
  return join4 || secondaryCancelFn ? '<' + secondaryNotifyFn + join3 + '>' + join4 + secondaryCancelFn + '</' + secondaryNotifyFn + '>' : '<' + secondaryNotifyFn + join3 + " />";
}
function secondaryMatrixBuf(a, b) {
  let primaryEndMs = [];
  if (!a || !a.layers) return primaryEndMs;
  for (let secondaryNotifyFn of a.layers) {
    if (secondaryNotifyFn.tag !== "audio") continue;
    let secondaryCancelFn = Number(b) || 0;
    secondaryCancelFn < secondaryNotifyFn.startTime || secondaryCancelFn >= secondaryNotifyFn.endTime || primaryEndMs.push(secondaryNotifyFn);
  }
  return primaryEndMs;
}
function max(a, b) {
  if (!a || (a.tag !== "audio" && a.tag !== "video" && a.fillType !== "media")) return 0;
  let secondaryNotifyFn = Number(b) || 0;
  if (secondaryNotifyFn < a.startTime || secondaryNotifyFn >= a.endTime) return 0;
  let secondaryCancelFn = a.endTime - a.startTime,
    secondaryCharOffset = secondaryCancelFn > 0 ? Math.max(0, Math.min(1, (secondaryNotifyFn - a.startTime) / secondaryCancelFn)) : 0,
    primaryEntryList = build(a.gain, secondaryCharOffset);
  return Math.max(0, Math.min(5, Number.isFinite(primaryEntryList) ? primaryEntryList : 1));
}
function primaryPassCount(a) {
  let secondaryLabelEl = {
    tag: a.tagName,
    id: a.getAttribute('id') || '',
    label: a.getAttribute("label") || '',
    startTime: parseFloat(a.getAttribute("startTime")) || 0,
    endTime: parseFloat(a.getAttribute("endTime")) || 0,
    inTime: parseFloat(a.getAttribute("inTime")) || 0,
    outTime: parseFloat(a.getAttribute("outTime")) || 0,
    src: a.getAttribute("src") || '',
    fillType: a.getAttribute("fillType") || '',
    fillImage: a.getAttribute("fillImage") || '',
    fillVideo: a.getAttribute("fillVideo") || '',
    mediaFillMode: a.getAttribute("mediaFillMode") || "fill",
    hidden: a.getAttribute("hidden") === "true",
    shapeType: (a.getAttribute('s') || '').trim(),
    cornerRadius: 0,
    shapeProps: {},
    strokes: [],
    cameraType: a.getAttribute("type") || "perspective",
    fov: a.tagName === "camera" ? 60 : 0,
    parentId: a.getAttribute("parent") || '',
    parentLayer: null,
    blendMode: a.getAttribute("blending") || a.getAttribute("blendMode") || "normal",
    speed: parseFloat(a.getAttribute("speed")) || 1,
    gain: {
      value: [1],
      kfs: []
    },
    sourceXml: process(a),
    link: a.getAttribute("link") || '',
    fontSize: parseFloat(a.getAttribute("size")) || 18,
    font: a.getAttribute("font") || '',
    wrapWidth: parseFloat(a.getAttribute("wrapWidth")) || 0,
    align: a.getAttribute("align") || "center",
    letterSpacing: parseFloat(a.getAttribute("letterSpacing")) || 0,
    lineSpacing: parseFloat(a.getAttribute("lineSpacing")) || 1,
    textContent: '',
    transform: {
      location: {
        value: [0, 0, 0],
        kfs: []
      },
      scale: {
        value: [1, 1],
        kfs: []
      },
      rotation: {
        value: [0],
        kfs: []
      },
      opacity: {
        value: [1],
        kfs: []
      }
    },
    fillColor: [1, 1, 1, 1],
    gradient: null,
    path: null,
    pathStroke: null,
    shadow: null,
    size: {
      value: [100, 100],
      kfs: []
    },
    effects: [],
    children: [],
    scene: null
  };
  secondaryLabelEl.endTime <= secondaryLabelEl.startTime && (secondaryLabelEl.endTime = secondaryLabelEl.startTime + 1);
  for (let secondaryNotifyFn of update(a)) switch (secondaryNotifyFn.tagName) {
    case "content":
      secondaryLabelEl.textContent = secondaryNotifyFn.textContent || '';
      break;
    case "transform":
      secondaryLabelEl.transform = primaryStrideBytes(secondaryNotifyFn);
      break;
    case "fillType":
      {
        let attr = secondaryNotifyFn.getAttribute("value");
        attr && (secondaryLabelEl.fillType = attr);
        let secondaryCancelFn = update(secondaryNotifyFn, "fillColor")[0];
        secondaryCancelFn && (secondaryLabelEl.fillColor = parseHexColor(secondaryCancelFn.getAttribute("value")));
        break;
      }
    case "fillColor":
      secondaryLabelEl.fillColor = parseHexColor(secondaryNotifyFn.getAttribute("value"));
      break;
    case "gradient":
      secondaryLabelEl.gradient = sourceVec(secondaryNotifyFn);
      break;
    case "path":
      secondaryLabelEl.path = secondaryPlayState(secondaryNotifyFn);
      break;
    case "path-stroke":
      secondaryLabelEl.pathStroke = secondaryDirtyFlag(secondaryNotifyFn);
      break;
    case "shadow":
      secondaryLabelEl.shadow = primaryPitchFlag(secondaryNotifyFn);
      break;
    case "border":
      {
        let secondaryCancelFn = update(secondaryNotifyFn, "color")[0],
          secondaryCharOffset = update(secondaryNotifyFn, "size")[0];
        secondaryLabelEl.border = {
          direction: secondaryNotifyFn.getAttribute("direction") || "outside",
          color: secondaryCancelFn ? parseHexColor(secondaryCancelFn.getAttribute("value")) : [1, 1, 1, 1],
          size: parseFloat(secondaryCharOffset ? secondaryCharOffset.getAttribute("value") : '') || 0
        };
        break;
      }
    case "effect":
      secondaryLabelEl.effects.push(secondaryActiveItem(secondaryNotifyFn));
      break;
    case "stroke":
      secondaryLabelEl.tag === "drawing" && secondaryLabelEl.strokes.push(secondaryChildNode(secondaryNotifyFn));
      break;
    case "gain":
      secondaryLabelEl.gain = secondaryTrackEl(secondaryNotifyFn, 1, [1]);
      break;
    case "fov":
      {
        let primaryEntryList = parseFloat(secondaryNotifyFn.getAttribute("value"));
        Number.isFinite(primaryEntryList) && primaryEntryList > 0 && (secondaryLabelEl.fov = primaryEntryList);
        break;
      }
    case "focus-blur":
      {
        let dist = update(secondaryNotifyFn, "distance")[0];
        let dof = update(secondaryNotifyFn, "depth-of-field")[0];
        let pendingButtonEl = update(secondaryNotifyFn, "strength")[0];
        secondaryLabelEl.focusBlur = {
          enabled: secondaryNotifyFn.getAttribute("enabled") !== "false",
          distance: dist ? (parseFloat(dist.getAttribute("value")) || 500) : 500,
          depthOfField: dof ? (parseFloat(dof.getAttribute("value")) || 100) : 100,
          strength: pendingButtonEl ? (parseFloat(pendingButtonEl.getAttribute("value")) || 0.5) : 0.5
        };
        break;
      }
    case "fog":
      {
        let col = update(secondaryNotifyFn, "color")[0];
        let nz = update(secondaryNotifyFn, "near-z")[0];
        let fz = update(secondaryNotifyFn, "far-z")[0];
        secondaryLabelEl.fog = {
          enabled: secondaryNotifyFn.getAttribute("enabled") !== "false",
          color: col ? parseHexColor(col.getAttribute("value")) : [1, 1, 1, 1],
          nearZ: nz ? (parseFloat(nz.getAttribute("value")) || 0) : 0,
          farZ: fz ? (parseFloat(fz.getAttribute("value")) || 500) : 500
        };
        break;
      }
    case "property":
      {
        let attr = secondaryNotifyFn.getAttribute("name");
        if (attr === "size") secondaryLabelEl.size = secondaryTrackEl(secondaryNotifyFn, 2, [0, 0]);else {
          if (attr === "cornerRadius") secondaryLabelEl.cornerRadius = parseFloat(secondaryNotifyFn.getAttribute("value")) || 0;else {
            if (attr === "startAngle") secondaryLabelEl.startAngle = secondaryTrackEl(secondaryNotifyFn, 1, [0]);else {
              if (attr === "endAngle") secondaryLabelEl.endAngle = secondaryTrackEl(secondaryNotifyFn, 1, [360]);else {
                if (attr === "blendMode" || attr === "blending" || attr === "blend") {
                  let attr2 = secondaryNotifyFn.getAttribute("value");
                  attr2 && (secondaryLabelEl.blendMode = attr2);
                }
              }
            }
          }
        }
        attr && (secondaryLabelEl.shapeProps[attr] = secondaryToolbarEl(secondaryNotifyFn));
        break;
      }
    case "scene":
      secondaryLabelEl.scene = handle(secondaryNotifyFn);
      break;
    default:
      secondaryLabelEl.tag === "group" && Cs.has(secondaryNotifyFn.tagName) && secondaryLabelEl.children.push(primaryPassCount(secondaryNotifyFn));
      break;
  }
  return secondaryLabelEl;
}
function secondaryFontEntry(a) {
  let map = new Map(),
    primaryIndexMap = secondaryCanvasCtx => {
      for (let secondaryNotifyFn of secondaryCanvasCtx.layers || []) secondaryNotifyFn.id && map.set(secondaryNotifyFn.id, secondaryNotifyFn), primaryIndexMap(secondaryNotifyFn), secondaryNotifyFn.scene && primaryIndexMap(secondaryNotifyFn.scene);
    };
  primaryIndexMap(a);
  let primaryStateMap = secondaryCanvasCtx => {
    for (let secondaryNotifyFn of secondaryCanvasCtx.layers || []) {
      if (secondaryNotifyFn.parentId) {
        let secondaryOffsetVec = map.get(secondaryNotifyFn.parentId);
        secondaryNotifyFn.parentLayer = (secondaryOffsetVec && secondaryOffsetVec !== secondaryNotifyFn) ? secondaryOffsetVec : null;
      } else {
        secondaryNotifyFn.parentLayer = null;
      }
      primaryStateMap(secondaryNotifyFn), secondaryNotifyFn.scene && primaryStateMap(secondaryNotifyFn.scene);
    }
  };
  primaryStateMap(a);
  let primaryEndMs = [...map.values()];
  for (let secondaryNotifyFn of primaryEndMs) {
    let n = 0,
      secondaryCancelFn = secondaryNotifyFn.parentLayer;
    for (; secondaryCancelFn && n++ < 64;) {
      if (secondaryCancelFn === secondaryNotifyFn) {
        secondaryNotifyFn.parentLayer = null;
        break;
      }
      secondaryCancelFn = secondaryCancelFn.parentLayer;
    }
  }
  return a.layerById = map, map;
}
function secondaryOutputList(a, b = '') {
  let parseFromString = new DOMParser().parseFromString(a, "text/xml");
  if (parseFromString.getElementsByTagName("parsererror").length) throw new Error(b + ": XML tidak valid.");
  let secondaryNotifyFn = parseFromString.documentElement;
  if ((!secondaryNotifyFn || secondaryNotifyFn.tagName !== "scene") && (secondaryNotifyFn = parseFromString.getElementsByTagName("scene")[0]), !secondaryNotifyFn) throw new Error(b + ": tidak menemukan elemen <scene>.");
  let primaryEntryList = handle(secondaryNotifyFn);
  return secondaryFontEntry(primaryEntryList), primaryEntryList.filename = b, primaryEntryList;
}
function sceneNode(a, b) {
  let secondaryNotifyFn = a.endTime - a.startTime;
  return secondaryNotifyFn <= 0 ? 0 : (b - a.startTime) / secondaryNotifyFn;
}
function primaryTexHandle(a) {
  if (!a || !Array.isArray(a.media)) return a;
  let map = new Map();
  for (let secondaryNotifyFn of a.media) for (let secondaryCancelFn of [secondaryNotifyFn.uri, secondaryNotifyFn.filename, secondaryNotifyFn.title]) secondaryCancelFn && map.set(secondaryCancelFn, secondaryNotifyFn);
  let primaryIndexMap = secondaryCanvasCtx => {
    if (!(!secondaryCanvasCtx || !Array.isArray(secondaryCanvasCtx.layers))) for (let secondaryNotifyFn of secondaryCanvasCtx.layers) {
      let secondaryCancelFn = secondaryNotifyFn.fillVideo || secondaryNotifyFn.fillImage || '',
        secondaryCharOffset = secondaryCancelFn ? map.get(secondaryCancelFn) : null;
      secondaryCharOffset && (secondaryNotifyFn.mediaNativeWidth = secondaryCharOffset.width || 0, secondaryNotifyFn.mediaNativeHeight = secondaryCharOffset.height || 0, secondaryNotifyFn.mediaOrientation = ((Number(secondaryCharOffset.orientation) || 0) % 360 + 360) % 360), secondaryNotifyFn.scene && primaryIndexMap(secondaryNotifyFn.scene);
    }
  };
  return primaryIndexMap(a), a;
}
function pendingBadgeEl(a, b) {
  return !a || !a.children ? [] : Array.from(a.children).filter(secondaryCanvasCtx => !b || secondaryCanvasCtx.tagName === b);
}
function rowEl(a, b = '') {
  let parseFromString = new DOMParser().parseFromString(a, "text/xml");
  if (parseFromString.getElementsByTagName("parsererror").length) throw new Error(b + ": XML bentuk tidak valid.");
  let secondaryNotifyFn = parseFromString.documentElement;
  if ((!secondaryNotifyFn || secondaryNotifyFn.tagName !== "shape") && (secondaryNotifyFn = parseFromString.getElementsByTagName("shape")[0]), !secondaryNotifyFn) throw new Error(b + ": tidak menemukan elemen <shape>.");
  let primaryEndMs = [],
    secondaryCancelFn = pendingBadgeEl(secondaryNotifyFn, "params")[0];
  if (secondaryCancelFn) for (let secondaryCleanupFn of pendingBadgeEl(secondaryCancelFn)) {
    let attr = secondaryCleanupFn.getAttribute('id');
    attr && primaryEndMs.push({
      id: attr,
      type: secondaryCleanupFn.tagName,
      defaultValue: secondaryCleanupFn.getAttribute("default")
    });
  }
  let secondaryCharOffset = pendingBadgeEl(secondaryNotifyFn, "script")[0],
    pendingButtonEl = '';
  return secondaryCharOffset && (pendingButtonEl = (secondaryCharOffset.textContent || '').replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '')), {
    id: secondaryNotifyFn.getAttribute('id') || '',
    filename: b,
    params: primaryEndMs,
    code: pendingButtonEl
  };
}
function primaryViewportBox(a) {
  let secondaryNotifyFn = a.defaultValue;
  if (a.type === "point" || a.type === "vec2" || a.type === "size" || a.type === "offset") {
    let primaryCommitFn = String(secondaryNotifyFn || "0,0").split(',').map(secondaryCanvasCtx => parseFloat(secondaryCanvasCtx));
    return {
      x: Number.isFinite(primaryCommitFn[0]) ? primaryCommitFn[0] : 0,
      y: Number.isFinite(primaryCommitFn[1]) ? primaryCommitFn[1] : 0
    };
  }
  if (a.type === "switch" || a.type === "bool") return secondaryNotifyFn === "true" || secondaryNotifyFn === '1';
  if (a.type === "color") return {
    r: 0,
    g: 0,
    b: 0,
    a: 1
  };
  let primaryEntryList = parseFloat(secondaryNotifyFn);
  return Number.isFinite(primaryEntryList) ? primaryEntryList : 0;
}
function cleanupFn(a, b, c) {
  let secondaryNotifyFn = a.type;
  return secondaryNotifyFn === "point" || secondaryNotifyFn === "vec2" || secondaryNotifyFn === "size" || secondaryNotifyFn === "offset" ? ((!c || typeof c != "object" || c.x === void 0) && (c = {
    x: 0,
    y: 0
  }), c.x = b[0] || 0, c.y = b[1] || 0, c) : secondaryNotifyFn === "color" ? ((!c || typeof c != "object" || c.r === void 0) && (c = {
    r: 0,
    g: 0,
    b: 0,
    a: 1
  }), c.r = b[0] || 0, c.g = b[1] || 0, c.b = b[2] || 0, c.a = b[3] === void 0 ? 1 : b[3], c) : secondaryNotifyFn === "switch" || secondaryNotifyFn === "bool" ? !!b[0] : Number.isFinite(b[0]) ? b[0] : 0;
}
function secondaryPanelEl(a) {
  if (!a || !a.code) throw new Error("Bentuk " + (a && a.id) + ": tidak punya script getPath.");
  let primaryEntryList = new Function(a.code + "\n;return typeof getPath === 'function' ? getPath : null;")();
  if (typeof primaryEntryList != "function") throw new Error("Bentuk " + a.id + ": script tidak mendefinisikan getPath(params).");
  return {
    definition: a,
    getPath: primaryEntryList
  };
}
function primaryRetryCount(a, b, c) {
  let secondaryNotifyFn = a.definition,
    secondaryCancelFn = b.mt || (b.mt = {}),
    secondaryCharOffset = secondaryCancelFn.obj || (secondaryCancelFn.obj = {}),
    secondaryCleanupFn = secondaryCancelFn.vec || (secondaryCancelFn.vec = [0, 0, 0, 0]);
  for (let secondarySlotIndex of secondaryNotifyFn.params) {
    let secondaryDeltaMs = b.shapeProps && b.shapeProps[secondarySlotIndex.id];
    if (!secondaryDeltaMs) {
      secondaryCharOffset[secondarySlotIndex.id] === void 0 && (secondaryCharOffset[secondarySlotIndex.id] = primaryViewportBox(secondarySlotIndex));
      continue;
    }
    let secondaryRateVal = secondaryDeltaMs.channel ? primaryGainVal(secondaryDeltaMs.channel, c, secondaryCleanupFn) : secondaryCleanupFn;
    secondaryCharOffset[secondarySlotIndex.id] = cleanupFn(secondarySlotIndex, secondaryRateVal, secondaryCharOffset[secondarySlotIndex.id]);
  }
  return secondaryCharOffset;
}
function primaryDepthLevel(a) {
  let primaryEndMs = [];
  if (!a || !a.length) return primaryEndMs;
  let secondaryNotifyFn = null,
    secondaryCancelFn = null,
    secondaryCharOffset = null,
    secondaryCleanupFn = null,
    siblingEl = false;
  for (let secondarySlotIndex of a) {
    if (!secondarySlotIndex) continue;
    if (secondarySlotIndex.closed) {
      if (siblingEl && secondaryCharOffset) {
        let secondaryWidthPx = secondaryCancelFn || secondaryNotifyFn,
          secondaryHeightPx = secondaryCleanupFn || secondaryCharOffset;
        (secondaryWidthPx[0] !== secondaryNotifyFn[0] || secondaryWidthPx[1] !== secondaryNotifyFn[1] || secondaryHeightPx[0] !== secondaryCharOffset[0] || secondaryHeightPx[1] !== secondaryCharOffset[1]) && primaryEndMs.push(['C', secondaryWidthPx[0], secondaryWidthPx[1], secondaryHeightPx[0], secondaryHeightPx[1], secondaryCharOffset[0], secondaryCharOffset[1]]), primaryEndMs.push(['Z']);
      }
      secondaryNotifyFn = null, secondaryCancelFn = null, secondaryCharOffset = null, secondaryCleanupFn = null, siblingEl = false;
      continue;
    }
    let secondaryDeltaMs = null,
      secondaryRateVal = null,
      secondaryGainVal = null;
    if (Array.isArray(secondarySlotIndex) ? secondaryDeltaMs = [secondarySlotIndex[0], secondarySlotIndex[1]] : (secondarySlotIndex.p ? secondaryDeltaMs = [secondarySlotIndex.p[0], secondarySlotIndex.p[1]] : secondarySlotIndex.x !== void 0 && (secondaryDeltaMs = [secondarySlotIndex.x, secondarySlotIndex.y]), secondarySlotIndex.in && (secondaryRateVal = [secondarySlotIndex.in[0], secondarySlotIndex.in[1]]), secondarySlotIndex.out && (secondaryGainVal = [secondarySlotIndex.out[0], secondarySlotIndex.out[1]])), !(!secondaryDeltaMs || !Number.isFinite(secondaryDeltaMs[0]) || !Number.isFinite(secondaryDeltaMs[1]))) {
      if (!siblingEl) primaryEndMs.push(['M', secondaryDeltaMs[0], secondaryDeltaMs[1]]), siblingEl = true, secondaryCharOffset = secondaryDeltaMs, secondaryCleanupFn = secondaryRateVal;else {
        let secondaryWidthPx = secondaryCancelFn || secondaryNotifyFn,
          secondaryHeightPx = secondaryRateVal || secondaryDeltaMs;
        secondaryWidthPx[0] === secondaryNotifyFn[0] && secondaryWidthPx[1] === secondaryNotifyFn[1] && secondaryHeightPx[0] === secondaryDeltaMs[0] && secondaryHeightPx[1] === secondaryDeltaMs[1] ? primaryEndMs.push(['L', secondaryDeltaMs[0], secondaryDeltaMs[1]]) : primaryEndMs.push(['C', secondaryWidthPx[0], secondaryWidthPx[1], secondaryHeightPx[0], secondaryHeightPx[1], secondaryDeltaMs[0], secondaryDeltaMs[1]]);
      }
      secondaryNotifyFn = secondaryDeltaMs, secondaryCancelFn = secondaryGainVal;
    }
  }
  return primaryEndMs;
}
var shapeMagicBytes = [65, 77, 83, 72],
  utf8Encoder = typeof TextEncoder < 'u' ? new TextEncoder() : null,
  utf8Decoder = typeof TextDecoder < 'u' ? new TextDecoder() : null,
  chachaSigmaWords = new Uint32Array([1634760805, 857760878, 2036477234, 1797285236]),
  shapeKeyWords = new Uint32Array([2654435769, 2246822507, 3266489909, 668265263, 374761393, 3550635116, 4251993797, 3042594569]),
  _e = new Uint32Array(16),
  chachaWorkingWords = new Uint32Array(16),
  streamBytes = new Uint8Array(64);
function primarySourceVec(a, b) {
  return (a << b | a >>> 32 - b) >>> 0;
}
function pendingDialogEl(a, b, c, d, primaryResolveFn) {
  a[b] = a[b] + a[c] >>> 0, a[primaryResolveFn] = primarySourceVec(a[primaryResolveFn] ^ a[b], 16), a[d] = a[d] + a[primaryResolveFn] >>> 0, a[c] = primarySourceVec(a[c] ^ a[d], 12), a[b] = a[b] + a[c] >>> 0, a[primaryResolveFn] = primarySourceVec(a[primaryResolveFn] ^ a[b], 8), a[d] = a[d] + a[primaryResolveFn] >>> 0, a[c] = primarySourceVec(a[c] ^ a[d], 7);
}
function dialogEl(a, b) {
  for (let n = 0; n < 16; n++) b[n] = a[n];
  for (let n = 0; n < 10; n++) pendingDialogEl(b, 0, 4, 8, 12), pendingDialogEl(b, 1, 5, 9, 13), pendingDialogEl(b, 2, 6, 10, 14), pendingDialogEl(b, 3, 7, 11, 15), pendingDialogEl(b, 0, 5, 10, 15), pendingDialogEl(b, 1, 6, 11, 12), pendingDialogEl(b, 2, 7, 8, 13), pendingDialogEl(b, 3, 4, 9, 14);
  for (let n = 0; n < 16; n++) b[n] = b[n] + a[n] >>> 0;
}
function primaryPassIndex(a, b) {
  let uint8Array = new Uint8Array(a.length);
  _e[0] = chachaSigmaWords[0], _e[1] = chachaSigmaWords[1], _e[2] = chachaSigmaWords[2], _e[3] = chachaSigmaWords[3];
  for (let n = 0; n < 8; n++) _e[4 + n] = shapeKeyWords[n];
  _e[12] = 0, _e[13] = b >>> 0, _e[14] = 0, _e[15] = 0;
  for (let n = 0; n < a.length; n += 64) {
    dialogEl(_e, chachaWorkingWords);
    for (let primaryComputeFn = 0; primaryComputeFn < 16; primaryComputeFn++) {
      let secondaryNotifyFn = chachaWorkingWords[primaryComputeFn];
      streamBytes[primaryComputeFn * 4] = secondaryNotifyFn & 255, streamBytes[primaryComputeFn * 4 + 1] = secondaryNotifyFn >>> 8 & 255, streamBytes[primaryComputeFn * 4 + 2] = secondaryNotifyFn >>> 16 & 255, streamBytes[primaryComputeFn * 4 + 3] = secondaryNotifyFn >>> 24 & 255;
    }
    let min = Math.min(64, a.length - n);
    for (let primaryComputeFn = 0; primaryComputeFn < min; primaryComputeFn++) uint8Array[n + primaryComputeFn] = a[n + primaryComputeFn] ^ streamBytes[primaryComputeFn];
  }
  return uint8Array;
}
function resolveFn(a) {
  throw new Error("bentuk: " + a);
}
function secondaryCurveSpec(a) {
  utf8Decoder || resolveFn("TextDecoder tidak tersedia");
  let secondaryNotifyFn = a instanceof Uint8Array ? a : new Uint8Array(a);
  secondaryNotifyFn.length < 8 && resolveFn("data bentuk terlalu pendek"), (secondaryNotifyFn[0] !== shapeMagicBytes[0] || secondaryNotifyFn[1] !== shapeMagicBytes[1] || secondaryNotifyFn[2] !== shapeMagicBytes[2] || secondaryNotifyFn[3] !== shapeMagicBytes[3]) && resolveFn("header bentuk tidak dikenal (bukan MCSH)");
  let dataView = new DataView(secondaryNotifyFn.buffer, secondaryNotifyFn.byteOffset, secondaryNotifyFn.byteLength),
    n = 4,
    getUint16 = dataView.getUint16(n, true);
  n += 2, getUint16 !== 1 && resolveFn("versi format bentuk " + getUint16 + " tidak didukung (butuh 1)"), n += 2;
  let getUint32 = dataView.getUint32(n, true);
  n += 4;
  let array = new Array(getUint32);
  for (let primaryComputeFn = 0; primaryComputeFn < getUint32; primaryComputeFn++) {
    let getUint322 = dataView.getUint32(n, true);
    n += 4, n + getUint322 > secondaryNotifyFn.length && resolveFn("tabel string bentuk terpotong"), array[primaryComputeFn] = utf8Decoder.decode(secondaryNotifyFn.subarray(n, n + getUint322)), n += getUint322;
  }
  let primaryIndexMap = secondaryCanvasCtx => {
      n + secondaryCanvasCtx > secondaryNotifyFn.length && resolveFn("data bentuk terpotong");
    },
    primaryStateMap = secondaryCanvasCtx => secondaryCanvasCtx === 65535 ? null : array[secondaryCanvasCtx],
    primaryHandlerFn = () => {
      primaryIndexMap(2);
      let getUint162 = dataView.getUint16(n, true);
      return n += 2, getUint162;
    },
    primaryFilterFn = () => {
      primaryIndexMap(4);
      let getUint322 = dataView.getUint32(n, true);
      return n += 4, getUint322;
    },
    primaryEntryList = primaryStateMap(primaryHandlerFn()),
    primaryColumnEl = primaryStateMap(primaryHandlerFn()),
    primaryOutputList = primaryHandlerFn(),
    array2 = new Array(primaryOutputList);
  for (let primaryComputeFn = 0; primaryComputeFn < primaryOutputList; primaryComputeFn++) array2[primaryComputeFn] = {
    id: primaryStateMap(primaryHandlerFn()),
    type: primaryStateMap(primaryHandlerFn()),
    defaultValue: primaryStateMap(primaryHandlerFn())
  };
  let primaryFooterEl = primaryFilterFn(),
    pendingButtonEl = '';
  return primaryFooterEl !== 4294967295 && (primaryIndexMap(primaryFooterEl), pendingButtonEl = utf8Decoder.decode(primaryPassIndex(secondaryNotifyFn.subarray(n, n + primaryFooterEl), 0)), n += primaryFooterEl), {
    id: primaryEntryList,
    filename: primaryColumnEl,
    params: array2,
    code: pendingButtonEl
  };
}
var _s = ["distort", "color", "procedural", "blur", '3d', "transform", "drawing", "matte", "opacity", "repeat", "text", "other"],
  expConfigStorageKey = "am.exp.config",
  defaultExpConfig = Object.freeze({
    enabled: false,
    profiler: false,
    overdrawCapOn: false,
    overdrawCap: 0.1,
    categoryMode: "off",
    categorySet: [],
    invalidateTargets: false,
    domainBucket: '0',
    fragPrecision: "highp"
  }),
  Vi = [{
    key: "profiler",
    label: "Profiler (CPU + GPU timer)",
    kind: "bool",
    fidelity: "identical",
    hint: "Menambah overhead. Hasil lewat \"Salin profil\"."
  }, {
    key: "overdrawCapOn",
    label: "Batasi overdraw efek",
    kind: "bool",
    fidelity: "edges",
    hint: "Efek yang minta overdraw lebih besar diberi batas ini (dijepit, tidak ditolak)."
  }, {
    key: "overdrawCap",
    label: "Batas overdraw",
    kind: "num",
    min: 0,
    max: 0.5,
    step: 0.05,
    fidelity: "edges",
    hint: "0 = tanpa overdraw sama sekali; permukaan overscan ikut mengecil."
  }, {
    key: "categoryMode",
    label: "Filter kategori efek",
    kind: "select",
    options: ["off", "only", "skip"],
    fidelity: "visible",
    hint: "only = hanya kategori terpilih yang jalan; skip = kategori terpilih dilewati."
  }, {
    key: "invalidateTargets",
    label: "Invalidate framebuffer (GPU tile)",
    kind: "bool",
    fidelity: "identical",
    hint: "WebGL2 saja. Lewati pass yang bisa discard."
  }, {
    key: "domainBucket",
    label: "Bulatkan ukuran domain efek (px)",
    kind: "select",
    options: ['0', '16', '32', '64'],
    fidelity: "edges",
    hint: "Kurangi buat/buang tekstur per frame pada efek overdraw."
  }, {
    key: "fragPrecision",
    label: "Presisi fragment shader",
    kind: "select",
    options: ["highp", "mediump"],
    fidelity: "visible",
    hint: "mediump bisa bikin banding. Berlaku saat preset dimuat ulang."
  }],
  Os = {
    aman: {
      invalidateTargets: true,
      domainBucket: '64'
    },
    cepat: {
      invalidateTargets: true,
      domainBucket: '64',
      overdrawCapOn: true,
      overdrawCap: 0.1
    },
    ekstrem: {
      invalidateTargets: true,
      domainBucket: '64',
      overdrawCapOn: true,
      overdrawCap: 0,
      categoryMode: "skip",
      categorySet: ["blur"],
      fragPrecision: "mediump"
    },
    profil: {
      profiler: true
    }
  };
function primaryItemIndex() {
  let secondaryLabelEl = {
    ...defaultExpConfig,
    categorySet: []
  };
  try {
    if (typeof localStorage > 'u') return secondaryLabelEl;
    let getItem = localStorage.getItem(expConfigStorageKey);
    if (!getItem) return secondaryLabelEl;
    let parse = JSON.parse(getItem);
    if (parse && typeof parse == "object") {
      for (let secondaryNotifyFn of Object.keys(defaultExpConfig)) secondaryNotifyFn in parse && (secondaryLabelEl[secondaryNotifyFn] = parse[secondaryNotifyFn]);
    }
  } catch {}
  return secondaryLabelEl;
}
function frameTime(a) {
  try {
    localStorage.setItem(expConfigStorageKey, JSON.stringify(a));

  } catch {}
}
function primaryMatrixBuf(a) {
  if (!a || !a.enabled) return null;
  let primaryEndMs = [],
    secondaryNotifyFn = !!a.overdrawCapOn,
    secondaryCancelFn = secondaryNotifyFn ? Math.max(0, Math.min(0.5, Number(a.overdrawCap))) : 1 / 0;
  secondaryNotifyFn && Number.isFinite(secondaryCancelFn) && primaryEndMs.push("overdraw<=" + secondaryCancelFn);
  let secondaryCharOffset = a.categoryMode === "only" || a.categoryMode === "skip" ? a.categoryMode : "off",
    set = new Set(Array.isArray(a.categorySet) ? a.categorySet : []),
    secondaryCleanupFn = secondaryCharOffset !== "off" && (secondaryCharOffset === "skip" ? set.size > 0 : true);
  secondaryCleanupFn && primaryEndMs.push("kategori " + secondaryCharOffset + ':\x20' + ([...set].join(',') || "(kosong)"));
  let secondarySlotIndex = Number(a.domainBucket) || 0;
  secondarySlotIndex > 0 && primaryEndMs.push("bucket " + secondarySlotIndex + 'px'), a.invalidateTargets && primaryEndMs.push("invalidate");
  let secondaryDeltaMs = a.fragPrecision === "mediump" ? "mediump" : "highp";
  return secondaryDeltaMs === "mediump" && primaryEndMs.push("mediump"), a.profiler && primaryEndMs.push("profiler"), primaryEndMs.length ? Object.freeze({
    profiler: !!a.profiler,
    overdrawCap: secondaryCancelFn,
    categoryMode: secondaryCleanupFn ? secondaryCharOffset : "off",
    categorySet: set,
    invalidate: !!a.invalidateTargets,
    bucket: secondarySlotIndex,
    fragPrecision: secondaryDeltaMs,
    active: primaryEndMs
  }) : null;
}
function pendingSliderEl(a, b) {
  if (b.categoryMode === "off") return true;
  let secondaryNotifyFn = a && a.category || "other";
  return b.categoryMode === "only" ? b.categorySet.has(secondaryNotifyFn) : !b.categorySet.has(secondaryNotifyFn);
}
function sliderEl(a, b, c, d, primaryResolveFn, activeSceneNode) {
  if (!b || a.empty) return a;
  let ceil = Math.ceil(c + primaryResolveFn),
    ceil2 = Math.ceil(d + activeSceneNode),
    secondaryNotifyFn = a.x + a.w,
    secondaryCancelFn = a.y + a.h,
    formatFn = Math.max(secondaryNotifyFn, Math.min(a.x + Math.ceil(a.w / b) * b, ceil)),
    lookupMap = Math.max(secondaryCancelFn, Math.min(a.y + Math.ceil(a.h / b) * b, ceil2));
  return a.w = formatFn - a.x, a.h = lookupMap - a.y, a.origin[0] = a.x / c, a.origin[1] = (d - lookupMap) / d, a.size[0] = a.w / c, a.size[1] = a.h / d, a;
}
var ic = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
function n2(a) {
  return 2;
}
var ji = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function commitFn(a, b, c) {
  let secondaryNotifyFn = b[0] * c[0] + b[2] * c[1],
    secondaryCancelFn = b[1] * c[0] + b[3] * c[1],
    secondaryCharOffset = b[0] * c[2] + b[2] * c[3],
    secondaryCleanupFn = b[1] * c[2] + b[3] * c[3],
    secondarySlotIndex = b[0] * c[4] + b[2] * c[5] + b[4],
    secondaryDeltaMs = b[1] * c[4] + b[3] * c[5] + b[5];
  a[0] = secondaryNotifyFn, a[1] = secondaryCancelFn, a[2] = secondaryCharOffset, a[3] = secondaryCleanupFn, a[4] = secondarySlotIndex, a[5] = secondaryDeltaMs;
}
var qi = [1, 1],
  Gn = [36064],
  we = new Float64Array([1, 0, 0, 1, 0, 0]),
  Xs = new Float64Array(6),
  vd = new Float64Array(6);
function secondaryGroupNode() {
  let n = 192;
  try {
    let number = Number(globalThis.navigator && globalThis.navigator.deviceMemory);
    Number.isFinite(number) && number > 0 && (n = number <= 2 ? 128 : number <= 4 ? 192 : 256);
  } catch {}
  return n * 1048576;
}
function secondaryOverlayEl(a, b, c, d, primaryResolveFn, activeSceneNode = 0, pendingInputEl = 0, primaryOptionList = 0) {
  let formatFn = Math.max(0, Number.isFinite(activeSceneNode) ? activeSceneNode : 0),
    secondaryNotifyFn = b * (1 + formatFn * 2) / 2,
    secondaryCancelFn = c * (1 + formatFn * 2) / 2,
    secondaryCharOffset = a[0],
    secondaryCleanupFn = a[1],
    secondarySlotIndex = a[2],
    secondaryDeltaMs = a[3],
    secondaryRateVal = a[4],
    secondaryGainVal = a[5],
    secondaryWidthPx = 1 / 0,
    secondaryHeightPx = 1 / 0,
    secondaryByteOffset = -1 / 0,
    secondaryByteCount = -1 / 0;
  for (let n = 0; n < 4; n++) {
    let secondaryRetryCount = n & 1 ? secondaryNotifyFn : -secondaryNotifyFn,
      secondaryPassIndex = n & 2 ? secondaryCancelFn : -secondaryCancelFn,
      secondaryItemIndex = secondaryCharOffset * secondaryRetryCount + secondarySlotIndex * secondaryPassIndex + secondaryRateVal,
      secondaryColIndex = secondaryCleanupFn * secondaryRetryCount + secondaryDeltaMs * secondaryPassIndex + secondaryGainVal;
    secondaryItemIndex < secondaryWidthPx && (secondaryWidthPx = secondaryItemIndex), secondaryItemIndex > secondaryByteOffset && (secondaryByteOffset = secondaryItemIndex), secondaryColIndex < secondaryHeightPx && (secondaryHeightPx = secondaryColIndex), secondaryColIndex > secondaryByteCount && (secondaryByteCount = secondaryColIndex);
  }
  secondaryWidthPx = Math.max(Math.floor(secondaryWidthPx), Math.floor(-pendingInputEl)), secondaryHeightPx = Math.max(Math.floor(secondaryHeightPx), Math.floor(-primaryOptionList)), secondaryByteOffset = Math.min(Math.ceil(secondaryByteOffset), Math.ceil(d + pendingInputEl)), secondaryByteCount = Math.min(Math.ceil(secondaryByteCount), Math.ceil(primaryResolveFn + primaryOptionList));
  let secondaryFrameCount = !(secondaryByteOffset > secondaryWidthPx && secondaryByteCount > secondaryHeightPx);
  return secondaryFrameCount && (secondaryByteOffset = secondaryWidthPx + 1, secondaryByteCount = secondaryHeightPx + 1), {
    x: secondaryWidthPx,
    y: secondaryHeightPx,
    w: secondaryByteOffset - secondaryWidthPx,
    h: secondaryByteCount - secondaryHeightPx,
    empty: secondaryFrameCount,
    origin: [secondaryWidthPx / d, (primaryResolveFn - secondaryByteCount) / primaryResolveFn],
    size: [(secondaryByteOffset - secondaryWidthPx) / d, (secondaryByteCount - secondaryHeightPx) / primaryResolveFn]
  };
}
function offsetVec(a, b, c, d, primaryResolveFn, activeSceneNode) {
  let secondaryNotifyFn = b[0],
    secondaryCancelFn = b[1],
    secondaryCharOffset = b[2],
    secondaryCleanupFn = b[3],
    secondarySlotIndex = b[4],
    secondaryDeltaMs = b[5],
    secondaryRateVal = secondaryNotifyFn * c / primaryResolveFn,
    secondaryGainVal = -secondaryCharOffset * d / primaryResolveFn,
    secondaryWidthPx = (-secondaryNotifyFn * c / 2 + secondaryCharOffset * d / 2 + secondarySlotIndex) / primaryResolveFn,
    secondaryHeightPx = -secondaryCancelFn * c / activeSceneNode,
    secondaryByteOffset = secondaryCleanupFn * d / activeSceneNode,
    secondaryByteCount = 1 - (-secondaryCancelFn * c / 2 + secondaryCleanupFn * d / 2 + secondaryDeltaMs) / activeSceneNode,
    secondaryFrameCount = a.toScreen;
  secondaryFrameCount[0] = secondaryRateVal, secondaryFrameCount[1] = secondaryGainVal, secondaryFrameCount[2] = 0, secondaryFrameCount[3] = secondaryWidthPx, secondaryFrameCount[4] = secondaryHeightPx, secondaryFrameCount[5] = secondaryByteOffset, secondaryFrameCount[6] = 0, secondaryFrameCount[7] = secondaryByteCount, secondaryFrameCount[8] = 0, secondaryFrameCount[9] = 0, secondaryFrameCount[10] = 1, secondaryFrameCount[11] = 0, secondaryFrameCount[12] = 0, secondaryFrameCount[13] = 0, secondaryFrameCount[14] = 0, secondaryFrameCount[15] = 1;
  let secondaryRetryCount = secondaryRateVal * secondaryByteOffset - secondaryGainVal * secondaryHeightPx;
  Math.abs(secondaryRetryCount) < 1e-12 && (secondaryRetryCount = secondaryRetryCount < 0 ? -1e-12 : 1e-12);
  let secondaryPassIndex = secondaryByteOffset / secondaryRetryCount,
    secondaryItemIndex = -secondaryHeightPx / secondaryRetryCount,
    secondaryColIndex = -secondaryGainVal / secondaryRetryCount,
    secondarySampleCount = secondaryRateVal / secondaryRetryCount,
    secondaryCommitFn = a.toLayer;
  secondaryCommitFn[0] = secondaryPassIndex, secondaryCommitFn[1] = secondaryColIndex, secondaryCommitFn[2] = 0, secondaryCommitFn[3] = -(secondaryPassIndex * secondaryWidthPx + secondaryColIndex * secondaryByteCount), secondaryCommitFn[4] = secondaryItemIndex, secondaryCommitFn[5] = secondarySampleCount, secondaryCommitFn[6] = 0, secondaryCommitFn[7] = -(secondaryItemIndex * secondaryWidthPx + secondarySampleCount * secondaryByteCount), secondaryCommitFn[8] = 0, secondaryCommitFn[9] = 0, secondaryCommitFn[10] = 1, secondaryCommitFn[11] = 0, secondaryCommitFn[12] = 0, secondaryCommitFn[13] = 0, secondaryCommitFn[14] = 0, secondaryCommitFn[15] = 1, a.sizePx[0] = c * Math.hypot(secondaryNotifyFn, secondaryCancelFn), a.sizePx[1] = d * Math.hypot(secondaryCharOffset, secondaryCleanupFn), a.sizeNorm[0] = Math.hypot(secondaryRateVal, secondaryHeightPx), a.sizeNorm[1] = Math.hypot(secondaryGainVal, secondaryByteOffset), a.centerPx[0] = secondarySlotIndex, a.centerPx[1] = secondaryDeltaMs, a.centerNorm[0] = secondarySlotIndex / primaryResolveFn, a.centerNorm[1] = 1 - secondaryDeltaMs / activeSceneNode, a.valid = true;
}
function primaryPixelSpan(a) {
  if (typeof a === "string") return a;
  if (!a) return "rgba(0,0,0,1)";
  let round = Math.round(Math.max(0, Math.min(1, a[0] || 0)) * 255),
    round2 = Math.round(Math.max(0, Math.min(1, a[1] || 0)) * 255),
    round3 = Math.round(Math.max(0, Math.min(1, a[2] || 0)) * 255),
    secondaryNotifyFn = a[3] === void 0 ? 1 : Math.max(0, Math.min(1, a[3]));
  return "rgba(" + round + ',' + round2 + ',' + round3 + ',' + secondaryNotifyFn.toFixed(3) + ')';
}
function mcColorToRgba(color, alpha = 1) {
  if (!color) return `rgba(0,0,0,${alpha})`;
  if (Array.isArray(color)) {
    let r = Math.round(Math.max(0, Math.min(1, color[0] || 0)) * 255);
    let g = Math.round(Math.max(0, Math.min(1, color[1] || 0)) * 255);
    let b = Math.round(Math.max(0, Math.min(1, color[2] || 0)) * 255);
    let a = (color[3] !== undefined ? color[3] : 1) * alpha;
    return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }
  if (typeof color === "string") {
    let hex = color.trim().replace(/^#/, "");
    if (hex.length === 3) hex = hex.split("").map(c => c + c).join("") + "ff";
    else if (hex.length === 6) hex += "ff";
    if (hex.length === 8) {
      let r = parseInt(hex.slice(0, 2), 16) || 0;
      let g = parseInt(hex.slice(2, 4), 16) || 0;
      let b = parseInt(hex.slice(4, 6), 16) || 0;
      let a = ((parseInt(hex.slice(6, 8), 16) || 255) / 255) * alpha;
      return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
    }
    if (color.startsWith("rgb")) return color;
  }
  return `rgba(0,0,0,${alpha})`;
}
var zs = {
    normal: [1, 771],
    add: [1, 1],
    plus: [1, 1],
    'linear-dodge': [1, 1],
    screen: [1, 769],
    multiply: [774, 771],
    mask: [0, 770],
    'clipping-mask': [0, 770],
    'mask-fill': [1, 771],
    'mask-exclude': [0, 771],
    exclude: [0, 771],
    'dst-in': [0, 770],
    'dst-out': [0, 771]
  },
  Ws = ["vec3 blendRgb2hsv(vec3 c) {", "    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);", "    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));", "    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));", "    float d = q.x - min(q.w, q.y);", "    float e = 1.0e-10;", "    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);", '}', "vec3 blendHsv2rgb(vec3 c) {", "    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);", "    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);", "    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);", '}'].join('\x0a'),
  Vs = {
    'soft-overlay': "vec3 t = step(0.5, bot); vec3 result = t * (1. - (1.-bot) * (1.-(top-0.5))) + (1.-t) * (bot * (top+0.5));",
    'soft-light': "vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (1.-(top-0.5))) + (1.-t) * (bot * (top+0.5));",
    overlay: "vec3 t = step(0.5, bot); vec3 result = t * (1. - (1.-2.*(bot-0.5)) * (1.-top)) + (1.-t) * ((2.*bot) * top);",
    'hard-light': "vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (1.-2.*(top-0.5))) + (1.-t) * (bot * (2.*top));",
    'linear-light': "vec3 t = step(0.5, top); vec3 result = t * (bot + 2.*(top-0.5)) + (1.-t) * (bot + 2.*top - 1.);",
    'vivid-light': "vec3 t = step(0.5, top); vec3 result = t * (1. - (1.-bot) * (2.*(top-0.5))) + (1.-t) * (bot * (1.-2.*top));",
    'pin-light': "vec3 t = step(0.5, top); vec3 result = t * max(bot, 2.*(top-0.5)) + (1.-t) * min(bot, 2.*top);",
    darken: "vec3 result = min(top, bot);",
    lighten: "vec3 result = max(top, bot);",
    diff: "vec3 result = abs(bot - top);",
    difference: "vec3 result = abs(bot - top);",
    exclusion: "vec3 result = 0.5 - 2.*(bot-0.5)*(top-0.5);",
    'color-dodge': "vec3 result = bot / max(1. - top, 1e-4);",
    'color-burn': "vec3 result = 1. - (1.-bot) / max(top, 1e-4);",
    'linear-burn': "vec3 result = top + bot - 1.;",
    subtract: "vec3 result = bot - top;",
    divide: "vec3 result = bot / max(top, 1e-4);",
    'lighter-color': "vec3 lw = vec3(0.2126, 0.7152, 0.0722); vec3 result = length(lw * top) > length(lw * bot) ? top : bot;",
    'darker-color': "vec3 lw = vec3(0.2126, 0.7152, 0.0722); vec3 result = length(lw * top) > length(lw * bot) ? bot : top;",
    hue: {
      header: Ws,
      body: "vec3 result = blendHsv2rgb(vec3(blendRgb2hsv(top).r, blendRgb2hsv(bot).gb));"
    },
    saturation: {
      header: Ws,
      body: "vec3 botHsv = blendRgb2hsv(bot); vec3 result = blendHsv2rgb(vec3(botHsv.r, blendRgb2hsv(top).g, botHsv.b));"
    },
    color: "mat3 rgb2yuv = mat3(0.299, 0.587, 0.114, -0.14713, -0.28886, 0.436, 0.615, -0.51499, -0.10001); mat3 yuv2rgb = mat3(1.0, 0.0, 1.13983, 1.0, -0.39465, -0.58060, 1.0, 2.03211, 0.0); vec3 result = vec3((bot * rgb2yuv).r, (top * rgb2yuv).gb) * yuv2rgb;",
    luminance: "mat3 rgb2yuv = mat3(0.299, 0.587, 0.114, -0.14713, -0.28886, 0.436, 0.615, -0.51499, -0.10001); mat3 yuv2rgb = mat3(1.0, 0.0, 1.13983, 1.0, -0.39465, -0.58060, 1.0, 2.03211, 0.0); vec3 result = vec3((top * rgb2yuv).r, (bot * rgb2yuv).gb) * yuv2rgb;"
  };
function pendingErrorList(a) {
  return typeof a != "string" || !a ? "normal" : a.trim().replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase().replace(/[\s_]+/g, '-');
}
var rc = {
    spinner: "float",
    slider: "float",
    float: "float",
    switch: "bool",
    selector: "int",
    point: "vec2",
    xyz: "vec3",
    'hue-disc': "vec3",
    color: "vec4",
    orient: "mat4"
  },
  cc = {
    normal: "source-over",
    mask: "destination-in",
    'clipping-mask': "destination-in",
    'mask-fill': "source-over",
    'mask-exclude': "destination-out",
    exclude: "destination-out",
    multiply: "multiply",
    screen: "screen",
    add: "lighter",
    plus: "lighter",
    'linear-dodge': "lighter",
    overlay: "overlay",
    'soft-overlay': "overlay",
    'soft-light': "soft-light",
    'hard-light': "hard-light",
    'linear-light': "hard-light",
    'vivid-light': "hard-light",
    'pin-light': "hard-light",
    darken: "darken",
    lighten: "lighten",
    'lighter-color': "lighten",
    'darker-color': "darken",
    'color-dodge': "color-dodge",
    'color-burn': "color-burn",
    'linear-burn': "multiply",
    diff: "difference",
    difference: "difference",
    exclusion: "exclusion",
    subtract: "difference",
    divide: "screen",
    hue: "hue",
    saturation: "saturation",
    color: "color",
    luminance: "luminosity"
  };
function secondaryButtonEl(a, b) {
  let formatFn = Math.max(0, Number(a.inTime) || 0),
    secondaryNotifyFn = Number(a.outTime) || 0,
    secondaryCancelFn = secondaryNotifyFn > formatFn,
    secondaryCharOffset = Number.isFinite(b) && b > 0,
    secondaryCleanupFn = secondaryCancelFn ? secondaryNotifyFn : secondaryCharOffset ? b * 1000 : 1 / 0;
  return {
    startMs: formatFn,
    endMs: secondaryCleanupFn,
    spanMs: Math.max(1, a.endTime - a.startTime)
  };
}
function indexMap(a, b, c) {
  if (!(Number.isFinite(c) && c > 0)) return null;
  let {
      startMs: primaryEntryList,
      endMs: primaryColumnEl,
      spanMs: primaryOutputList
    } = secondaryButtonEl(a, c),
    secondaryNotifyFn = primaryColumnEl - primaryEntryList;
  if (!(secondaryNotifyFn > 1)) return primaryEntryList / 1000;
  if (a && a.freezeTime != null) {
    return Math.max(0, Math.min(c - 0.001, (primaryEntryList + a.freezeTime * secondaryNotifyFn) / 1000));
  }
  let speed = (a && typeof a.speed === "number" && a.speed > 0) ? a.speed : ((a && typeof a.timeScale === "number" && a.timeScale > 0) ? a.timeScale : 1);
  let progress = primaryOutputList > 0 ? Math.max(0, Math.min(1, b / primaryOutputList)) : 0;
  if (a && a.speedCurve && typeof a.speedCurve.evaluate === "function") {
    progress = a.speedCurve.evaluate(progress);
  }
  if (a && a.reversed) {
    progress = 1 - progress;
  }
  let formatFn = (a && (a.speedCurve || a.reversed || a.timeStretchMode === "keep")) ? (progress * secondaryNotifyFn) : (b * speed);
  formatFn >= secondaryNotifyFn && (formatFn = primaryOutputList > secondaryNotifyFn + 1 ? formatFn % secondaryNotifyFn : secondaryNotifyFn);
  let secondaryCancelFn = (primaryEntryList + formatFn) / 1000;
  return Math.max(0, Math.min(c - 0.001, secondaryCancelFn));
}
function secondaryInputEl(a) {
  let primaryIndexMap = secondaryCanvasCtx => Number(secondaryCanvasCtx) > 0 ? Number(secondaryCanvasCtx) : 0,
    secondaryNotifyFn = primaryIndexMap(a && a.width) || primaryIndexMap(a && a.exportWidth) || 1080,
    secondaryCancelFn = primaryIndexMap(a && a.height) || primaryIndexMap(a && a.exportHeight) || 1920;
  return {
    w: secondaryNotifyFn,
    h: secondaryCancelFn
  };
}
function secondaryMuteState(a) {
  let secondaryNotifyFn = ((Number(a && a.mediaOrientation) || 0) % 360 + 360) % 360;
  return secondaryNotifyFn === 90 || secondaryNotifyFn === 180 || secondaryNotifyFn === 270 ? secondaryNotifyFn : 0;
}
function secondaryModalEl(a, b, c) {
  let primaryEntryList = secondaryMuteState(a);
  if (!primaryEntryList) return 0;
  let secondaryNotifyFn = Number(a && a.mediaNativeWidth) || 0,
    secondaryCancelFn = Number(a && a.mediaNativeHeight) || 0;
  return (primaryEntryList === 90 || primaryEntryList === 270) && secondaryNotifyFn > 0 && secondaryCancelFn > 0 && secondaryNotifyFn !== secondaryCancelFn && b === secondaryNotifyFn && c === secondaryCancelFn ? 0 : (360 - primaryEntryList) % 360;
}
function secondaryRulerEl(a, b, c, d, primaryResolveFn, activeSceneNode) {
  let secondaryNotifyFn = a === 90 || a === 270,
    secondaryCancelFn = secondaryNotifyFn ? c : b,
    secondaryCharOffset = secondaryNotifyFn ? b : c,
    primaryCharOffset = d,
    pendingInputEl = primaryResolveFn;
  if (activeSceneNode !== "stretch") {
    let secondaryCleanupFn = activeSceneNode === "fit" ? Math.min(d / secondaryCancelFn, primaryResolveFn / secondaryCharOffset) : Math.max(d / secondaryCancelFn, primaryResolveFn / secondaryCharOffset);
    secondaryCleanupFn > 0 && (primaryCharOffset = secondaryCancelFn * secondaryCleanupFn, pendingInputEl = secondaryCharOffset * secondaryCleanupFn);
  }
  return {
    dw: secondaryNotifyFn ? pendingInputEl : primaryCharOffset,
    dh: secondaryNotifyFn ? primaryCharOffset : pendingInputEl
  };
}
function secondaryDialogEl(a, b, c, d, primaryResolveFn) {
  if (a === "stretch" || !(b > 0) || !(c > 0)) return {
    sx: 0,
    sy: 0,
    sw: b,
    sh: c
  };
  let secondaryNotifyFn = a === "fit" ? Math.min(d / b, primaryResolveFn / c) : Math.max(d / b, primaryResolveFn / c);
  if (!(secondaryNotifyFn > 0)) return {
    sx: 0,
    sy: 0,
    sw: b,
    sh: c
  };
  let min = Math.min(b, d / secondaryNotifyFn),
    min2 = Math.min(c, primaryResolveFn / secondaryNotifyFn);
  return {
    sx: (b - min) / 2,
    sy: (c - min2) / 2,
    sw: min,
    sh: min2
  };
}
function pendingSelectEl(a, b = 1500) {
  return !a || a.readyState >= 2 ? Promise.resolve() : new Promise(secondaryCanvasCtx => {
    let primaryIndexMap = () => {
        clearTimeout(primaryEntryList), a.removeEventListener("loadedmetadata", primaryIndexMap), a.removeEventListener("loadeddata", primaryIndexMap), a.removeEventListener("canplay", primaryIndexMap), a.removeEventListener("error", primaryIndexMap), secondaryCanvasCtx();
      },
      primaryEntryList = setTimeout(primaryIndexMap, b);
    a.addEventListener("loadedmetadata", primaryIndexMap, {
      once: true
    }), a.addEventListener("loadeddata", primaryIndexMap, {
      once: true
    }), a.addEventListener("canplay", primaryIndexMap, {
      once: true
    }), a.addEventListener("error", primaryIndexMap, {
      once: true
    });
  });
}
function flag(a, b) {
  let secondaryNotifyFn = a.seekable;
  if (!secondaryNotifyFn || !secondaryNotifyFn.length) return true;
  for (let n = 0; n < secondaryNotifyFn.length; n++) if (b >= secondaryNotifyFn.start(n) - 0.05 && b <= secondaryNotifyFn.end(n) + 0.05) return true;
  return false;
}
function primaryScrollOffset(a, b, c = 5000) {
  return a ? new Promise((secondaryCanvasCtx, activeLayerItem) => {
    let siblingEl = false,
      n = 0,
      primaryComputeFn = 0,
      pendingSiblingEl = 0,
      primaryIndexMap = () => {
        if (clearTimeout(n), clearTimeout(pendingSiblingEl), a.removeEventListener("seeked", primaryRenderFn), a.removeEventListener("loadeddata", primaryParseFn), primaryComputeFn && typeof a.cancelVideoFrameCallback == "function") try {
          a.cancelVideoFrameCallback(primaryComputeFn);
        } catch {}
        primaryComputeFn = 0;
      },
      primaryStateMap = primaryFrameTime => {
        siblingEl || (siblingEl = true, primaryIndexMap(), activeLayerItem(primaryFrameTime));
      },
      primaryHandlerFn = (primaryFrameTime = null) => {
        siblingEl || (siblingEl = true, primaryIndexMap(), Number.isFinite(primaryFrameTime) && (a.Re = primaryFrameTime), secondaryCanvasCtx());
      },
      primaryFilterFn = () => {
        if (!siblingEl && !(a.readyState < 2)) {
          if (typeof a.requestVideoFrameCallback == "function") try {
            primaryComputeFn = a.requestVideoFrameCallback((primaryFrameTime, secondaryLineOffset) => {
              if (siblingEl) return;
              let secondaryNotifyFn = secondaryLineOffset && Number.isFinite(secondaryLineOffset.mediaTime) ? secondaryLineOffset.mediaTime : NaN;
              primaryHandlerFn(secondaryNotifyFn);
            }), pendingSiblingEl = setTimeout(() => {
              a.readyState >= 2 && primaryHandlerFn();
            }, 100);
            return;
          } catch {}
          primaryHandlerFn();
        }
      },
      primaryRenderFn = () => {
        primaryFilterFn();
      },
      primaryParseFn = () => {
        Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002 && primaryFilterFn();
      };
    if (n = setTimeout(() => {
      primaryStateMap(new Error("Timeout menunggu frame video pada " + b.toFixed(3) + 's.'));
    }, c), Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002 && a.readyState >= 2) {
      primaryFilterFn();
      return;
    }
    if (Number.isFinite(a.currentTime) && Math.abs(a.currentTime - b) < 0.002) {
      a.addEventListener("loadeddata", primaryParseFn, {
        once: true
      }), a.readyState >= 2 && primaryFilterFn();
      return;
    }
    a.addEventListener("seeked", primaryRenderFn, {
      once: true
    });
    try {
      a.currentTime = b;
    } catch (secondaryNotifyFn) {
      primaryStateMap(secondaryNotifyFn);
    }
  }) : Promise.resolve();
}
var WebGLRenderEngine = class {
    constructor(a, b = console.log, c = {}) {
      this.canvas = a, this.log = b;
      let primaryIndexMap = (secondaryCanvasCtx, activeLayerItem) => {
          if (typeof localStorage > 'u') return activeLayerItem;
          try {
            let getItem = localStorage.getItem(secondaryCanvasCtx);
            return getItem === null ? activeLayerItem : getItem === '1';
          } catch {
            return activeLayerItem;
          }
        },
        primaryStateMap = (secondaryCanvasCtx, activeLayerItem) => {
          if (typeof localStorage > 'u') return activeLayerItem;
          try {
            let getItem = localStorage.getItem(secondaryCanvasCtx);
            return getItem === null ? activeLayerItem : getItem;
          } catch {
            return activeLayerItem;
          }
        },
        secondaryLabelEl = {
          alpha: !(c.opaque !== void 0 ? c.opaque === true : primaryIndexMap("am.engineOpaque", false)),
          antialias: primaryIndexMap("am.engineAntialias", false),
          depth: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: primaryStateMap("am.enginePower", "high-performance")
        },
        secondaryNotifyFn = c.forceWebGL1 === true;
      if (!secondaryNotifyFn && typeof localStorage < 'u') try {
        secondaryNotifyFn = localStorage.getItem("am.forceWebGL1") === '1';
      } catch {}
      if (this.forceWebGL1 = secondaryNotifyFn, this.gl2 = secondaryNotifyFn ? null : a.getContext("webgl2", secondaryLabelEl) || null, this.gl = this.gl2 || a.getContext("webgl", secondaryLabelEl), !this.gl) throw new Error("WebGL tidak didukung di browser ini.");
      this.webglVersion = this.gl2 ? 2 : 1, this.log("[WEBGL] Backend: WebGL" + this.webglVersion + " (GLSL ES " + (this.webglVersion >= 2 ? "3.00" : "1.00") + ')'), this.scene = null, this.images = new Map(), this.programs = new Map(), this.failedEffects = new Set(), this.targets = new Map(), this.targetBudget = c.targetBudget || secondaryGroupNode(), this.targetBytes = 0, this.R = 0, this.shapeDefs = new Map(), this.k = new Float64Array([1, 0, 0, 1, 0, 0]), this.G = false, this.ht = [0, 0, 0], this.ye = 0, this.u = null, this.i = null, this.W = {
        skipped: 0
      }, this.setExperimental(c.experimental !== void 0 ? primaryMatrixBuf(c.experimental) : primaryMatrixBuf(primaryItemIndex())), this.effectsEnabled = true, this.debugMode = false, this.debugSelectedLayerId = null, this.debugCanvas = null, this.force2DSubScene = false, this.xe = new WeakMap(), this.ve = [0, 0, 0, 0], this.Ie = new Float32Array(16), this.l = {
        input: null,
        comp: null
      }, this.ke = new Map(), this.o = {
        toScreen: new Float32Array(16),
        toLayer: new Float32Array(16),
        sizePx: [0, 0],
        sizeNorm: [0, 0],
        centerPx: [0, 0],
        centerNorm: [0, 0],
        valid: false
      }, this.mediaScale = 1, this.videoDriftMs = 300, this.sizeScale = 2, this.autoSizeScale = 2, this.workHeight = 480, this.workWidth = 270, this.baseWidth = 270, this.baseHeight = 480, this.overscanMax = 0.5, this.overscan = 0, this.padX = 0, this.padY = 0, this.surfWidth = 270, this.surfHeight = 480, this.O = {
        origin: [0, 0],
        size: [1, 1]
      }, this.pt = new Float32Array(9), this.timeMs = 0, this.stats = {
        layers: 0,
        passes: 0,
        videoUploads: 0,
        videoReuses: 0,
        videoPasses: 0,
        videoAudioOnly: 0
      }, this.directVideoEnabled = true, this.videoTextures = new Map(), this.j = new WeakMap(), this.ie = new Set(), this.videoFramePending = false, this.videoFramesSeen = 0, this.Pe = false, this.gt = new Float32Array(9), this.customFonts = new Map(), this.Y = 0, this.mediaMode = "preview", this.mediaPlaying = false, this.mediaRate = 1, this.rasterCache = new Map(), this.ae = 0, this.Mn = "fx0:", this.I = new Float32Array(9), this.bt = new Float32Array(9), this._e = [], this.raster = document.createElement("canvas"), this.raster.width = this.workWidth, this.raster.height = this.workHeight, this.rasterCtx = this.raster.getContext('2d'), this.rasterCache.set(this.workWidth + 'x' + this.workHeight, {
        canvas: this.raster,
        ctx: this.rasterCtx
      }), this.P = null, this.Ee = null, this.yt();
    }
    get ["exp"]() {
      return this.u;
    }
    ["setExperimental"](a) {
      this.u = a || null, this.ye++, setDefaultPrecision(this.u && this.u.fragPrecision === "mediump" ? "mediump" : null), this.u && this.u.profiler ? this.i || (this.i = this.Be()) : this.i = null, this.W = {
        skipped: 0
      }, this.log && this.u && this.log("[EXP] Aktif: " + this.u.active.join(" | "));
    }
    ['Be']() {
      let secondaryNotifyFn = this.gl;
      return {
        frames: 0,
        raster: 0,
        chain: 0,
        frame: 0,
        targetCreates: 0,
        passes: 0,
        ext: this.webglVersion === 2 && secondaryNotifyFn ? secondaryNotifyFn.getExtension("EXT_disjoint_timer_query_webgl2") : null,
        pending: [],
        gpuByCat: {},
        gpuByEffect: {},
        gpuTotalNs: 0,
        gpuSamples: 0
      };
    }
    ["resetProfile"]() {
      this.i && (this.i = this.Be());
    }
    ["profileSummary"]() {
      let secondaryNotifyFn = this.i;
      if (!secondaryNotifyFn || !secondaryNotifyFn.frames) return null;
      let secondaryCancelFn = secondaryNotifyFn.frames,
        primaryIndexMap = a => Math.round(a * 100) / 100,
        secondaryLabelEl = {},
        secondaryStatusEl = {};
      for (let secondaryCharOffset of Object.keys(secondaryNotifyFn.gpuByCat)) secondaryLabelEl[secondaryCharOffset] = {
        ms: primaryIndexMap(secondaryNotifyFn.gpuByCat[secondaryCharOffset].ns / 1000000 / secondaryCancelFn),
        passes: secondaryNotifyFn.gpuByCat[secondaryCharOffset].n
      };
      for (let secondaryCharOffset of Object.keys(secondaryNotifyFn.gpuByEffect)) secondaryStatusEl[secondaryCharOffset] = {
        ms: primaryIndexMap(secondaryNotifyFn.gpuByEffect[secondaryCharOffset].ns / 1000000 / secondaryCancelFn),
        passes: secondaryNotifyFn.gpuByEffect[secondaryCharOffset].n
      };
      return {
        frames: secondaryCancelFn,
        cpuMsPerFrame: {
          total: primaryIndexMap(secondaryNotifyFn.frame / secondaryCancelFn),
          raster: primaryIndexMap(secondaryNotifyFn.raster / secondaryCancelFn),
          chain: primaryIndexMap(secondaryNotifyFn.chain / secondaryCancelFn)
        },
        passesPerFrame: primaryIndexMap(secondaryNotifyFn.passes / secondaryCancelFn),
        targetCreatesPerFrame: primaryIndexMap(secondaryNotifyFn.targetCreates / secondaryCancelFn),
        gpuTimer: secondaryNotifyFn.ext ? "EXT_disjoint_timer_query_webgl2" : "unavailable",
        gpuEffectPassMsPerFrame: primaryIndexMap(secondaryNotifyFn.gpuTotalNs / 1000000 / secondaryCancelFn),
        gpuByCategory: secondaryLabelEl,
        gpuByEffect: secondaryStatusEl,
        surf: [this.surfWidth, this.surfHeight],
        overscan: this.overscan,
        targetMB: Math.round(this.targetBytes / 1048576),
        skippedEffectsPerFrame: primaryIndexMap(this.W.skipped / secondaryCancelFn),
        active: this.u ? this.u.active : []
      };
    }
    ['le']() {
      let secondaryNotifyFn = this.i;
      if (!secondaryNotifyFn || !secondaryNotifyFn.ext || secondaryNotifyFn.pending.length > 256) return null;
      let secondaryCancelFn = this.gl,
        createQuery = secondaryCancelFn.createQuery();
      return secondaryCancelFn.beginQuery(secondaryNotifyFn.ext.TIME_ELAPSED_EXT, createQuery), createQuery;
    }
    ['ue'](a, b) {
      let secondaryNotifyFn = this.i;
      this.gl.endQuery(secondaryNotifyFn.ext.TIME_ELAPSED_EXT), secondaryNotifyFn.pending.push({
        q: a,
        cat: b && b.category || "other",
        id: b && b.id || '?'
      });
    }
    ['xt']() {
      let secondaryNotifyFn = this.i;
      if (!secondaryNotifyFn || !secondaryNotifyFn.ext || !secondaryNotifyFn.pending.length) return;
      let secondaryCancelFn = this.gl,
        getParameter = secondaryCancelFn.getParameter(secondaryNotifyFn.ext.GPU_DISJOINT_EXT);
      for (; secondaryNotifyFn.pending.length;) {
        let secondaryCharOffset = secondaryNotifyFn.pending[0];
        if (!secondaryCancelFn.getQueryParameter(secondaryCharOffset.q, secondaryCancelFn.QUERY_RESULT_AVAILABLE)) break;
        if (secondaryNotifyFn.pending.shift(), !getParameter) {
          let getQueryParameter = secondaryCancelFn.getQueryParameter(secondaryCharOffset.q, secondaryCancelFn.QUERY_RESULT);
          secondaryNotifyFn.gpuTotalNs += getQueryParameter, secondaryNotifyFn.gpuSamples++;
          let secondaryCleanupFn = secondaryNotifyFn.gpuByCat[secondaryCharOffset.cat] || (secondaryNotifyFn.gpuByCat[secondaryCharOffset.cat] = {
            ns: 0,
            n: 0
          });
          secondaryCleanupFn.ns += getQueryParameter, secondaryCleanupFn.n++;
          let secondarySlotIndex = secondaryNotifyFn.gpuByEffect[secondaryCharOffset.id] || (secondaryNotifyFn.gpuByEffect[secondaryCharOffset.id] = {
            ns: 0,
            n: 0
          });
          secondarySlotIndex.ns += getQueryParameter, secondarySlotIndex.n++;
        }
        secondaryCancelFn.deleteQuery(secondaryCharOffset.q);
      }
    }
    ['yt']() {
      let secondaryNotifyFn = this.gl;
      this.positionBuffer = secondaryNotifyFn.createBuffer(), secondaryNotifyFn.bindBuffer(secondaryNotifyFn.ARRAY_BUFFER, this.positionBuffer), secondaryNotifyFn.bufferData(secondaryNotifyFn.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), secondaryNotifyFn.STATIC_DRAW), this.texCoordBuffer = secondaryNotifyFn.createBuffer(), secondaryNotifyFn.bindBuffer(secondaryNotifyFn.ARRAY_BUFFER, this.texCoordBuffer), secondaryNotifyFn.bufferData(secondaryNotifyFn.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), secondaryNotifyFn.STATIC_DRAW), this.placeholderTexture = secondaryNotifyFn.createTexture(), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, this.placeholderTexture), secondaryNotifyFn.texImage2D(secondaryNotifyFn.TEXTURE_2D, 0, secondaryNotifyFn.RGBA, 1, 1, 0, secondaryNotifyFn.RGBA, secondaryNotifyFn.UNSIGNED_BYTE, new Uint8Array([30, 30, 40, 255])), this.we(), this.blitProgram = this.K(this.de(), this.Ne()), this.blitUniforms = this.J(this.blitProgram), this.blitAttribs = this.Z(this.blitProgram), this.videoProgram = this.K(this.vt(), this.kt()), this.videoUniforms = this.J(this.videoProgram), this.videoAttribs = this.Z(this.videoProgram);
    }
    ['vt']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 a_position;\nin vec2 a_texCoord;\nout vec2 v_texCoord;\nuniform mat3 u_transform;\nuniform vec2 u_sizePx;\nuniform vec4 u_uvRect;\nvoid main() {\n    vec2 local = a_position * u_sizePx * 0.5;\n    vec3 pos = u_transform * vec3(local, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = mix(u_uvRect.xy, u_uvRect.zw, a_texCoord);\n}\n" : "precision highp float;\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nuniform mat3 u_transform;\nuniform vec2 u_sizePx;\nuniform vec4 u_uvRect;\nvoid main() {\n    vec2 local = a_position * u_sizePx * 0.5;\n    vec3 pos = u_transform * vec3(local, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = mix(u_uvRect.xy, u_uvRect.zw, a_texCoord);\n}\n";
    }
    ['kt']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\nuniform sampler2D u_image;\nvoid main() {\n    acFragColor = texture(u_image, v_texCoord);\n}\n" : "precision highp float;\nvarying vec2 v_texCoord;\nuniform sampler2D u_image;\nvoid main() {\n    gl_FragColor = texture2D(u_image, v_texCoord);\n}\n";
    }
    ['de']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 a_position;\nin vec2 a_texCoord;\nout vec2 v_texCoord;\nuniform mat3 u_transform;\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n" : "precision highp float;\nattribute vec2 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nuniform mat3 u_transform;\nvoid main() {\n    vec3 pos = u_transform * vec3(a_position, 1.0);\n    gl_Position = vec4(pos.xy, 0.0, 1.0);\n    v_texCoord = a_texCoord;\n}\n";
    }
    ['Ne']() {
      return this.webglVersion >= 2 ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\nuniform sampler2D u_image;\nuniform float u_alpha;\nvoid main() {\n    vec4 c = texture(u_image, v_texCoord);\n    // Tekstur premultiplied -> alpha ikut dikalikan ke rgb.\n    acFragColor = vec4(c.rgb * u_alpha, c.a * u_alpha);\n}\n" : "precision highp float;\nvarying vec2 v_texCoord;\nuniform sampler2D u_image;\nuniform float u_alpha;\nvoid main() {\n    vec4 c = texture2D(u_image, v_texCoord);\n    gl_FragColor = vec4(c.rgb * u_alpha, c.a * u_alpha);\n}\n";
    }
    ['we']() {
      let secondaryNotifyFn = this.gl;
      secondaryNotifyFn.texParameteri(secondaryNotifyFn.TEXTURE_2D, secondaryNotifyFn.TEXTURE_WRAP_S, secondaryNotifyFn.CLAMP_TO_EDGE), secondaryNotifyFn.texParameteri(secondaryNotifyFn.TEXTURE_2D, secondaryNotifyFn.TEXTURE_WRAP_T, secondaryNotifyFn.CLAMP_TO_EDGE), secondaryNotifyFn.texParameteri(secondaryNotifyFn.TEXTURE_2D, secondaryNotifyFn.TEXTURE_MIN_FILTER, secondaryNotifyFn.LINEAR), secondaryNotifyFn.texParameteri(secondaryNotifyFn.TEXTURE_2D, secondaryNotifyFn.TEXTURE_MAG_FILTER, secondaryNotifyFn.LINEAR);
    }
    ['Ue'](a, b) {
      let secondaryNotifyFn = this.gl,
        createShader = secondaryNotifyFn.createShader(a);
      if (secondaryNotifyFn.shaderSource(createShader, b), secondaryNotifyFn.compileShader(createShader), !secondaryNotifyFn.getShaderParameter(createShader, secondaryNotifyFn.COMPILE_STATUS)) {
        let getShaderInfoLog = secondaryNotifyFn.getShaderInfoLog(createShader);
        throw secondaryNotifyFn.deleteShader(createShader), new Error(getShaderInfoLog.split('\x0a')[0]);
      }
      return createShader;
    }
    ['K'](a, b) {
      let secondaryNotifyFn = this.gl,
        ue = this.Ue(secondaryNotifyFn.VERTEX_SHADER, a),
        ue2 = this.Ue(secondaryNotifyFn.FRAGMENT_SHADER, b),
        createProgram = secondaryNotifyFn.createProgram();
      if (secondaryNotifyFn.attachShader(createProgram, ue), secondaryNotifyFn.attachShader(createProgram, ue2), secondaryNotifyFn.linkProgram(createProgram), secondaryNotifyFn.deleteShader(ue), secondaryNotifyFn.deleteShader(ue2), !secondaryNotifyFn.getProgramParameter(createProgram, secondaryNotifyFn.LINK_STATUS)) {
        let getProgramInfoLog = secondaryNotifyFn.getProgramInfoLog(createProgram);
        throw secondaryNotifyFn.deleteProgram(createProgram), new Error(getProgramInfoLog.split('\x0a')[0]);
      }
      return createProgram;
    }
    ['J'](a) {
      let secondaryNotifyFn = this.gl,
        secondaryLabelEl = {},
        getProgramParameter = secondaryNotifyFn.getProgramParameter(a, secondaryNotifyFn.ACTIVE_UNIFORMS);
      for (let n = 0; n < getProgramParameter; n++) {
        let getActiveUniform = secondaryNotifyFn.getActiveUniform(a, n);
        getActiveUniform && (secondaryLabelEl[getActiveUniform.name.replace(/\[0\]$/, '')] = secondaryNotifyFn.getUniformLocation(a, getActiveUniform.name));
      }
      return secondaryLabelEl;
    }
    ['Z'](a) {
      let secondaryNotifyFn = this.gl;
      return {
        a_position: secondaryNotifyFn.getAttribLocation(a, "a_position"),
        a_texCoord: secondaryNotifyFn.getAttribLocation(a, "a_texCoord")
      };
    }
    ['E'](a) {
      let secondaryNotifyFn = this.gl;
      a.a_position >= 0 && (secondaryNotifyFn.bindBuffer(secondaryNotifyFn.ARRAY_BUFFER, this.positionBuffer), secondaryNotifyFn.enableVertexAttribArray(a.a_position), secondaryNotifyFn.vertexAttribPointer(a.a_position, 2, secondaryNotifyFn.FLOAT, false, 0, 0)), a.a_texCoord >= 0 && (secondaryNotifyFn.bindBuffer(secondaryNotifyFn.ARRAY_BUFFER, this.texCoordBuffer), secondaryNotifyFn.enableVertexAttribArray(a.a_texCoord), secondaryNotifyFn.vertexAttribPointer(a.a_texCoord, 2, secondaryNotifyFn.FLOAT, false, 0, 0));
    }
    ['F'](a, b, c = '', d = false) {
      let secondaryNotifyFn = c + a + 'x' + b,
        secondaryOffsetVec = this.targets.get(secondaryNotifyFn);
      if (secondaryOffsetVec) return secondaryOffsetVec.lastFrame = this.R, d || (secondaryOffsetVec.wantB = true), secondaryOffsetVec;
      let secondaryCancelFn = this.gl;
      this.i && this.i.targetCreates++;
      let primaryIndexMap = () => {
          let createTexture = secondaryCancelFn.createTexture();
          secondaryCancelFn.bindTexture(secondaryCancelFn.TEXTURE_2D, createTexture), secondaryCancelFn.texImage2D(secondaryCancelFn.TEXTURE_2D, 0, secondaryCancelFn.RGBA, a, b, 0, secondaryCancelFn.RGBA, secondaryCancelFn.UNSIGNED_BYTE, null), this.we();
          let createFramebuffer = secondaryCancelFn.createFramebuffer();
          return secondaryCancelFn.bindFramebuffer(secondaryCancelFn.FRAMEBUFFER, createFramebuffer), secondaryCancelFn.framebufferTexture2D(secondaryCancelFn.FRAMEBUFFER, secondaryCancelFn.COLOR_ATTACHMENT0, secondaryCancelFn.TEXTURE_2D, createTexture, 0), {
            tex: createTexture,
            fbo: createFramebuffer
          };
        },
        secondaryLabelEl = {
          make: primaryIndexMap,
          w: a,
          h: b,
          wantB: !d,
          lastFrame: this.R,
          a: primaryIndexMap(),
          ee: null
        };
      return Object.defineProperty(secondaryLabelEl, 'b', {
        enumerable: true,
        configurable: true,
        get() {
          return this.ee || (this.ee = this.make(), this.Et()), this.ee;
        }
      }), secondaryLabelEl.Et = () => {
        let secondaryCharOffset = (1 + (secondaryLabelEl.ee ? 1 : 0)) * a * b * 4,
          secondaryCleanupFn = secondaryLabelEl.wt;
        secondaryCleanupFn && (secondaryCleanupFn.targetBytes += secondaryCharOffset - secondaryLabelEl.bytes), secondaryLabelEl.bytes = secondaryCharOffset;
      }, secondaryLabelEl.wt = this, secondaryLabelEl.bytes = a * b * 4, secondaryCancelFn.bindFramebuffer(secondaryCancelFn.FRAMEBUFFER, null), this.targets.set(secondaryNotifyFn, secondaryLabelEl), this.targetBytes += secondaryLabelEl.bytes, this.targetBytes > this.targetBudget && this.De(), secondaryLabelEl;
    }
    ['De']() {
      if (this.targetBytes <= this.targetBudget) return;
      let secondaryNotifyFn = this.gl,
        sort2 = [...this.targets.keys()].filter(a => this.targets.get(a).lastFrame !== this.R).sort((a, b) => this.targets.get(a).lastFrame - this.targets.get(b).lastFrame);
      for (let secondaryCancelFn of sort2) {
        if (this.targetBytes <= this.targetBudget) break;
        let secondaryOffsetVec = this.targets.get(secondaryCancelFn);
        for (let secondaryCharOffset of [secondaryOffsetVec.a, secondaryOffsetVec.ee]) secondaryCharOffset && (secondaryNotifyFn.deleteTexture(secondaryCharOffset.tex), secondaryNotifyFn.deleteFramebuffer(secondaryCharOffset.fbo));
        this.targets.delete(secondaryCancelFn), this.targetBytes -= secondaryOffsetVec.bytes;
      }
    }
    ['Tt']() {
      let secondaryNotifyFn = this.gl;
      for (let secondaryCancelFn of this.targets.values()) for (let secondaryCharOffset of [secondaryCancelFn.a, secondaryCancelFn.ee]) secondaryCharOffset && (secondaryNotifyFn.deleteTexture(secondaryCharOffset.tex), secondaryNotifyFn.deleteFramebuffer(secondaryCharOffset.fbo));
      this.targets.clear(), this.targetBytes = 0;
    }
    ["setScene"](a) {
      if (a) secondaryFontEntry(a);
      this.scene = a, this.autoSizeScale = n2(a), this.sizeScale = this.autoSizeScale, this.log("[SCENE] Satuan ukuran layer: x" + this.sizeScale + (this.sizeScale === 2 ? " (MC menyimpan size dalam satuan proxy 1/2)" : '')), this.setResolution(this.workHeight);
    }
    ["setResolution"](a) {
      this.workHeight = Math.max(180, Math.round(a)), this.workWidth = this.scene ? Math.max(2, Math.round(this.scene.width / this.scene.height * this.workHeight)) : this.workHeight, this.canvas.width = this.workWidth, this.canvas.height = this.workHeight, this.baseWidth = this.workWidth, this.baseHeight = this.workHeight, this.Oe(), this.log("[SCENE] Resolusi render: " + this.workWidth + 'x' + this.workHeight);
    }
    ['Oe']() {
      let formatFn = Math.max(0, this.overscan || 0);
      this.padX = formatFn > 0 ? Math.round(this.baseWidth * formatFn) : 0, this.padY = formatFn > 0 ? Math.round(this.baseHeight * formatFn) : 0, this.surfWidth = this.baseWidth + 2 * this.padX, this.surfHeight = this.baseHeight + 2 * this.padY, this.raster.width = this.surfWidth, this.raster.height = this.surfHeight, this.targets && this.Tt(), this.rasterCache = new Map(), this.rasterCache.set(this.surfWidth + 'x' + this.surfHeight, {
        canvas: this.raster,
        ctx: this.rasterCtx
      }), this.O = {
        origin: [-this.padX / this.baseWidth, -this.padY / this.baseHeight],
        size: [this.surfWidth / this.baseWidth, this.surfHeight / this.baseHeight]
      }, this.P = null, this.Ee = null;
    }
    ['Mt']() {
      let secondaryNotifyFn = this.scene,
        secondaryCancelFn = this.hiddenLayers ? this.hiddenLayers.size : 0;
      (this.He !== secondaryNotifyFn || this.St !== secondaryCancelFn || this.At !== this.ye) && (this.He = secondaryNotifyFn, this.St = secondaryCancelFn, this.At = this.ye, this.Ft = this.Ct(secondaryNotifyFn));
      let secondaryCharOffset = this.Ft;
      secondaryCharOffset !== this.overscan && (this.overscan = secondaryCharOffset, this.Oe(), this.log("[SCENE] Overscan " + (secondaryCharOffset ? Math.round(secondaryCharOffset * 100) + '%' : "mati") + ": permukaan " + this.surfWidth + 'x' + this.surfHeight));
    }
    ['Ct'](a) {
      let n = 0;
      for (let secondaryCancelFn of a.layers) {
        if (this.hiddenLayers && this.hiddenLayers.has(secondaryCancelFn.id)) continue;
        let oe2 = this.oe(secondaryCancelFn);
        if (!(oe2 > 0)) continue;
        let fe2 = this.fe(secondaryCancelFn, this.se(secondaryCancelFn, a)),
          formatFn = Math.max(fe2[0] / this.baseWidth, fe2[1] / this.baseHeight, 0.5);
        n = Math.max(n, oe2 * formatFn);
      }
      let secondaryNotifyFn = this.u;
      return secondaryNotifyFn && secondaryNotifyFn.overdrawCap < this.overscanMax ? Math.min(this.overscanMax, secondaryNotifyFn.overdrawCap, Math.ceil(n * 20) / 20) : Math.min(this.overscanMax, Math.ceil(n * 20) / 20);
    }
    ["setImages"](a) {
      this.images = a;
      let set = new Set();
      for (let secondaryNotifyFn of a.values()) !secondaryNotifyFn || secondaryNotifyFn.tagName !== "VIDEO" || (set.add(secondaryNotifyFn), this.attachVideoElement(secondaryNotifyFn));
      for (let secondaryNotifyFn of [...this.ie]) set.has(secondaryNotifyFn) || this.detachVideoElement(secondaryNotifyFn);
      for (let [secondaryNotifyFn, secondaryCancelFn] of [...this.videoTextures]) if (!set.has(secondaryNotifyFn)) {
        if (typeof this.gl.deleteTexture == "function") try {
          this.gl.deleteTexture(secondaryCancelFn.tex);
        } catch {}
        this.videoTextures.delete(secondaryNotifyFn);
      }
    }
    ["attachVideoElement"](a) {
      if (!a || a.tagName !== "VIDEO" || (this.ie.add(a), typeof a.requestVideoFrameCallback != "function")) return;
      let secondaryOffsetVec = this.j.get(a);
      secondaryOffsetVec || (secondaryOffsetVec = {
        active: true,
        id: 0
      }, this.j.set(a, secondaryOffsetVec)), secondaryOffsetVec.id || this.ze(a, secondaryOffsetVec);
    }
    ['ze'](a, b) {
      if (b.active) try {
        b.id = a.requestVideoFrameCallback((secondaryCanvasCtx, activeLayerItem) => {
          if (b.active) {
            if (b.id = 0, this.videoFramePending = true, this.videoFramesSeen++, !a.paused && activeLayerItem && Number.isFinite(activeLayerItem.mediaTime)) {
              let secondaryNotifyFn = a.WebGLRenderEngine;
              if (Number.isFinite(secondaryNotifyFn) && activeLayerItem.mediaTime > secondaryNotifyFn) {
                let secondaryCancelFn = activeLayerItem.mediaTime - secondaryNotifyFn;
                if (secondaryCancelFn > 0.001 && secondaryCancelFn < 1) {
                  let secondaryCharOffset = a.Ve;
                  a.Ve = Number.isFinite(secondaryCharOffset) && secondaryCharOffset > 0 ? Math.min(secondaryCharOffset, secondaryCancelFn) : secondaryCancelFn;
                }
              }
              a.WebGLRenderEngine = activeLayerItem.mediaTime;
            }
            a.paused || this.ze(a, b);
          }
        });
      } catch {
        b.active = false, this.j.delete(a);
      }
    }
    ['groupStack'](a) {
      let secondaryOffsetVec = this.j.get(a);
      if (secondaryOffsetVec) {
        if (typeof a.cancelVideoFrameCallback == "function" && secondaryOffsetVec.id) try {
          a.cancelVideoFrameCallback(secondaryOffsetVec.id);
        } catch {}
        secondaryOffsetVec.id = 0;
      }
    }
    ["detachVideoElement"](a) {
      this.ie.delete(a);
      let secondaryOffsetVec = this.j.get(a);
      if (secondaryOffsetVec && (secondaryOffsetVec.active = false, this.j.delete(a), typeof a.cancelVideoFrameCallback == "function" && secondaryOffsetVec.id)) try {
        a.cancelVideoFrameCallback(secondaryOffsetVec.id);
      } catch {}
    }
    ["consumeVideoFrame"]() {
      let secondaryNotifyFn = this.videoFramePending;
      return this.videoFramePending = false, secondaryNotifyFn;
    }
    ["setMediaMode"](a) {
      this.mediaMode = a === "export" ? "export" : "preview";
    }
    ['Xe']() {
      let set = new Set();
      for (let secondaryNotifyFn of this.images.values()) secondaryNotifyFn && secondaryNotifyFn.tagName === "VIDEO" && set.add(secondaryNotifyFn);
      return set;
    }
    ['me'](a) {
      let secondaryNotifyFn = a.fillVideo || a.fillImage;
      return this.images.get(secondaryNotifyFn) || a.fillVideo && this.images.get(a.fillVideo) || a.fillImage && this.images.get(a.fillImage) || void 0;
    }
    ['Ge'](a) {
      let set = new Set(),
        primaryIndexMap = (secondaryCanvasCtx, b) => {
          if (!(!secondaryCanvasCtx || !secondaryCanvasCtx.layers)) for (let secondaryNotifyFn of secondaryCanvasCtx.layers) {
            if (secondaryNotifyFn.tag === "embedScene" && secondaryNotifyFn.scene) {
              primaryIndexMap(secondaryNotifyFn.scene, b - secondaryNotifyFn.startTime);
              continue;
            }
            if (secondaryNotifyFn.fillType !== "media") continue;
            let me2 = this.me(secondaryNotifyFn);
            if (!me2 || me2.tagName !== "VIDEO" || secondaryNotifyFn.hidden || secondaryNotifyFn.re || this.hiddenLayers && this.hiddenLayers.has(secondaryNotifyFn.id)) continue;
            let x = this.X(secondaryNotifyFn, b);
            x !== null && (build(secondaryNotifyFn.transform.opacity, x) <= 0.002 || this.We(secondaryNotifyFn, (b - secondaryNotifyFn.startTime) / 1000) <= 0.002 || set.add(me2));
          }
        };
      return primaryIndexMap(this.scene, a), set;
    }
    ['$t'](a) {
      if (this.ie.size === 0) {
        this.stats.videoAudioOnly = 0;
        return;
      }
      let ge2 = this.Ge(a),
        n = 0;
      for (let secondaryNotifyFn of this.ie) {
        if (ge2.has(secondaryNotifyFn)) {
          this.attachVideoElement(secondaryNotifyFn);
          continue;
        }
        this.groupStack(secondaryNotifyFn), n++;
      }
      this.stats.videoAudioOnly = n;
    }
    ["playMedia"](a = 1) {
      this.mediaPlaying = true, this.mediaRate = Math.max(0.0625, Math.min(16, Number(a) || 1));
      let ge2 = this.Ge(this.timeMs);
      for (let secondaryNotifyFn of this.Xe()) {
        secondaryNotifyFn.je = null, secondaryNotifyFn.Re = void 0, ge2.has(secondaryNotifyFn) ? this.attachVideoElement(secondaryNotifyFn) : this.groupStack(secondaryNotifyFn);
        try {
          secondaryNotifyFn.playbackRate = this.mediaRate, secondaryNotifyFn.paused && secondaryNotifyFn.play().catch(() => {});
        } catch {}
      }
    }
    ["pauseMedia"]() {
      this.mediaPlaying = false;
      for (let secondaryNotifyFn of this.Xe()) {
        this.groupStack(secondaryNotifyFn);
        try {
          secondaryNotifyFn.pause();
        } catch {}
      }
    }
    ['Rt'](a) {
      let primaryEndMs = [],
        primaryIndexMap = (secondaryCanvasCtx, b) => {
          if (!(!secondaryCanvasCtx || !secondaryCanvasCtx.layers)) for (let secondaryNotifyFn of secondaryCanvasCtx.layers) {
            if (secondaryNotifyFn.hidden || secondaryNotifyFn.re || this.hiddenLayers && this.hiddenLayers.has(secondaryNotifyFn.id)) continue;
            let x = this.X(secondaryNotifyFn, b);
            if (x === null) continue;
            let secondaryCancelFn = b - secondaryNotifyFn.startTime;
            if (secondaryNotifyFn.tag === "embedScene" && secondaryNotifyFn.scene) {
              primaryIndexMap(secondaryNotifyFn.scene, secondaryCancelFn);
              continue;
            }
            if (secondaryNotifyFn.fillType !== "media") continue;
            let me2 = this.me(secondaryNotifyFn);
            if (!me2 || me2.tagName !== "VIDEO" || build(secondaryNotifyFn.transform.opacity, x) <= 0.002) continue;
            let primaryEntryList = indexMap(secondaryNotifyFn, secondaryCancelFn, me2.duration);
            primaryEntryList !== null && primaryEndMs.push({
              layer: secondaryNotifyFn,
              video: me2,
              targetSec: primaryEntryList
            });
          }
        };
      return primaryIndexMap(this.scene, a), primaryEndMs;
    }
    ['It'](a, b) {
      let secondaryNotifyFn = a.je;
      if (secondaryNotifyFn == null) return false;
      if (Math.abs(b - secondaryNotifyFn) < 0.002) return true;
      if (b < secondaryNotifyFn) return false;
      let secondaryCancelFn = a.Re,
        secondaryCharOffset = a.Ve;
      return !Number.isFinite(secondaryCancelFn) || !Number.isFinite(secondaryCharOffset) || secondaryCharOffset <= 0 ? Math.abs(b - secondaryNotifyFn) < 0.004 : secondaryCancelFn > b + 0.000001 ? false : b < secondaryCancelFn + secondaryCharOffset - 0.002;
    }
    async ["prepareMedia"](a) {
      let rt2 = this.Rt(a);
      if (!rt2.length) return 0;
      let map = new Map();
      for (let {
        video: secondaryNotifyFn,
        targetSec: secondaryCancelFn
      } of rt2) map.set(secondaryNotifyFn, secondaryCancelFn);
      let n = 0;
      return await Promise.all([...map].map(async ([secondaryCanvasCtx, primaryFrameTime]) => {
        await pendingSelectEl(secondaryCanvasCtx), !(!secondaryCanvasCtx || secondaryCanvasCtx.readyState < 2) && (this.It(secondaryCanvasCtx, primaryFrameTime) || flag(secondaryCanvasCtx, primaryFrameTime) && (n++, await primaryScrollOffset(secondaryCanvasCtx, primaryFrameTime), secondaryCanvasCtx.je = primaryFrameTime));
      })), n;
    }
    async ["loadEffectLibrary"](a, b) {
      this.programs.clear(), this.failedEffects.clear(), this.He = null, this.xe = new WeakMap();
      let n = 0;
      for (let secondaryNotifyFn of a) if (!this.programs.has(secondaryNotifyFn)) try {
        let secondaryCancelFn = await b(secondaryNotifyFn);
        this.programs.set(secondaryNotifyFn, {
          ...this.Pt(secondaryCancelFn),
          definition: secondaryCancelFn
        }), n++;
      } catch (secondaryCancelFn) {
        this.failedEffects.add(secondaryNotifyFn), this.log("[SCENE] Efek " + secondaryNotifyFn + " dilewati: " + String(secondaryCancelFn.message).split('\x0a')[0]);
      }
      this.log("[SCENE] " + n + " program efek siap, " + this.failedEffects.size + " efek dilewati.");
    }
    async ["loadEffect"](id, b) {
      if (!id) return false;
      if (this.programs.has(id)) return true;
      try {
        let fetcher = b || secondaryExportCfg;
        let secondaryCancelFn = await fetcher(id);
        if (!secondaryCancelFn) return false;
        this.programs.set(id, {
          ...this.Pt(secondaryCancelFn),
          definition: secondaryCancelFn
        });
        return true;
      } catch (secondaryCancelFn) {
        this.failedEffects.add(id);
        this.log("[SCENE] Efek " + id + " dilewati: " + String(secondaryCancelFn.message).split('\x0a')[0]);
        return false;
      }
    }
    async ["loadShapeLibrary"](a, b) {
      this.shapeDefs.clear();
      let n = 0;
      for (let secondaryNotifyFn of a) if (!(!secondaryNotifyFn || secondaryNotifyFn[0] !== '.') && !this.shapeDefs.has(secondaryNotifyFn)) try {
        let secondaryCancelFn = await b(secondaryNotifyFn);
        if (!secondaryCancelFn) continue;
        this.shapeDefs.set(secondaryNotifyFn, secondaryPanelEl(secondaryCancelFn)), n++;
      } catch (secondaryCancelFn) {
        this.log("[SCENE] Bentuk " + secondaryNotifyFn + " dilewati: " + String(secondaryCancelFn.message).split('\x0a')[0]);
      }
      this.log("[SCENE] " + n + " bentuk bawaan siap.");
    }
    ['Pt'](a) {
      let secondaryNotifyFn = a.shaders && a.shaders.length ? a.shaders : a.shader ? [a.shader] : [],
        secondaryCancelFn = a.script && a.script.code ? compileScriptEffect(a, this.log) : null;
      if (secondaryNotifyFn.length) {
        let secondaryLabelEl = {
            webglVersion: this.webglVersion
          },
          map = new Map(),
          primaryEndMs = [];
        for (let secondaryCharOffset of secondaryNotifyFn) {
          let primaryEntryList = String(secondaryCharOffset.group);
          if (map.has(primaryEntryList)) continue;
          let secondaryStatusEl = {
            ...a,
            shader: secondaryCharOffset
          };
          try {
            let primaryColumnEl = buildVertexShaderSource(secondaryStatusEl, () => {}, secondaryLabelEl),
              primaryOutputList = buildFragmentShaderSource(secondaryStatusEl, () => {}, secondaryLabelEl),
              k = this.K(primaryColumnEl, primaryOutputList);
            map.set(primaryEntryList, {
              program: k,
              canDiscard: /\bdiscard\b/.test(primaryOutputList),
              uniforms: this.J(k),
              attribs: this.Z(k),
              uniformNames: buildParamNameMap(secondaryStatusEl),
              definition: secondaryStatusEl
            }), primaryEndMs.push(primaryEntryList);
          } catch (secondaryCleanupFn) {
            this.log("[SCENE] Shader group " + primaryEntryList + " dari " + a.id + " dilewati: " + String(secondaryCleanupFn.message).split('\x0a')[0]);
          }
        }
        if (!map.size) throw new Error("semua shader group gagal dikompilasi.");
        return {
          ...map.get(primaryEndMs[0]),
          programsByGroup: map,
          groupOrder: primaryEndMs,
          animator: secondaryCancelFn
        };
      }
      if (secondaryCancelFn) {
        let k = this.K(this.de(), this.Ne());
        return {
          program: k,
          uniforms: this.J(k),
          attribs: this.Z(k),
          uniformNames: new Map(),
          programsByGroup: null,
          groupOrder: [],
          animator: secondaryCancelFn
        };
      }

      let k = this.K(this.de(), this.Ne());
      return {
        program: k,
        uniforms: this.J(k),
        attribs: this.Z(k),
        uniformNames: new Map(),
        programsByGroup: null,
        groupOrder: [],
        animator: null,
        isNative: true,
        definition: a
      };
    }
    ['_t'](a, b, c, d, primaryResolveFn, activeSceneNode, pendingInputEl, primaryOptionList) {
      if (!b) {
        a.fillStyle = "rgba(70,70,90,0.6)", a.fillRect(c, d, primaryResolveFn, activeSceneNode);
        return;
      }
      if (b.tagName === "VIDEO" && b.readyState < 2) return;
      let secondaryNotifyFn = b.videoWidth || b.naturalWidth || b.width || 1,
        secondaryCancelFn = b.videoHeight || b.naturalHeight || b.height || 1,
        primaryEntryList = secondaryModalEl(primaryOptionList, secondaryNotifyFn, secondaryCancelFn);
      if (primaryEntryList) {
        let {
          dw: primaryOutputList,
          dh: primaryFooterEl
        } = secondaryRulerEl(primaryEntryList, secondaryNotifyFn, secondaryCancelFn, primaryResolveFn, activeSceneNode, pendingInputEl);
        a.save(), a.beginPath(), a.rect(c, d, primaryResolveFn, activeSceneNode), a.clip(), a.translate(c + primaryResolveFn / 2, d + activeSceneNode / 2), a.rotate(primaryEntryList * Math.PI / 180), a.drawImage(b, 0, 0, secondaryNotifyFn, secondaryCancelFn, -primaryOutputList / 2, -primaryFooterEl / 2, primaryOutputList, primaryFooterEl), a.restore();
        return;
      }
      if (pendingInputEl === "stretch") {
        a.drawImage(b, c, d, primaryResolveFn, activeSceneNode);
        return;
      }
      let primaryColumnEl = secondaryDialogEl(pendingInputEl, secondaryNotifyFn, secondaryCancelFn, primaryResolveFn, activeSceneNode);
      a.drawImage(b, primaryColumnEl.sx, primaryColumnEl.sy, primaryColumnEl.sw, primaryColumnEl.sh, c, d, primaryResolveFn, activeSceneNode);
    }
    ['Me'](a, b, c, d, primaryResolveFn) {
      let secondaryNotifyFn = b.shapeType || ".rect",
        secondaryOffsetVec = this.shapeDefs.get(secondaryNotifyFn);
      if (secondaryOffsetVec) {
        let secondaryCancelFn = b.he || 0,
          secondaryCharOffset = secondaryCancelFn > 0 ? (b.B || 0) / secondaryCancelFn : 0,
          secondaryCleanupFn = null;
        try {
          secondaryCleanupFn = secondaryOffsetVec.getPath(primaryRetryCount(secondaryOffsetVec, b, secondaryCharOffset));
        } catch {
          secondaryCleanupFn = null;
        }
        if (secondaryCleanupFn && secondaryCleanupFn.length) {
          let secondarySlotIndex = this.workHeight / (b.N || this.scene).height;
          this.$(a, primaryDepthLevel(secondaryCleanupFn), secondarySlotIndex);
          return;
        }
      }
      if (a.beginPath(), secondaryNotifyFn === ".circle" || secondaryNotifyFn === ".ellipse") a.ellipse(0, 0, Math.max(0.5, c / 2), Math.max(0.5, d / 2), 0, 0, Math.PI * 2);else {
        if (secondaryNotifyFn === ".pie") {
          let secondaryCancelFn = b.B !== void 0 ? b.B / Math.max(1, b.he || 1000) : 0,
            secondaryCharOffset = b.startAngle ? build(b.startAngle, secondaryCancelFn) : 0,
            secondaryCleanupFn = b.endAngle ? build(b.endAngle, secondaryCancelFn) : 360,
            secondarySlotIndex = secondaryCharOffset * Math.PI / 180,
            secondaryDeltaMs = secondaryCleanupFn * Math.PI / 180,
            formatFn = Math.max(0.5, c / 2),
            lookupMap = Math.max(0.5, d / 2);
          a.moveTo(0, 0), a.ellipse(0, 0, formatFn, lookupMap, 0, secondarySlotIndex, secondaryDeltaMs, false), a.closePath();
        } else {
          if (secondaryNotifyFn === ".roundrect" && primaryResolveFn > 0.5) {
            let min = Math.min(primaryResolveFn, Math.min(c, d) / 2),
              secondaryCancelFn = -c / 2,
              secondaryCharOffset = -d / 2;
            a.moveTo(secondaryCancelFn + min, secondaryCharOffset), a.lineTo(secondaryCancelFn + c - min, secondaryCharOffset), a.arcTo(secondaryCancelFn + c, secondaryCharOffset, secondaryCancelFn + c, secondaryCharOffset + min, min), a.lineTo(secondaryCancelFn + c, secondaryCharOffset + d - min), a.arcTo(secondaryCancelFn + c, secondaryCharOffset + d, secondaryCancelFn + c - min, secondaryCharOffset + d, min), a.lineTo(secondaryCancelFn + min, secondaryCharOffset + d), a.arcTo(secondaryCancelFn, secondaryCharOffset + d, secondaryCancelFn, secondaryCharOffset + d - min, min), a.lineTo(secondaryCancelFn, secondaryCharOffset + min), a.arcTo(secondaryCancelFn, secondaryCharOffset, secondaryCancelFn + min, secondaryCharOffset, min), a.closePath();
          } else a.rect(-c / 2, -d / 2, c, d);
        }
      }
    }
    ['fe'](a, b) {
      let secondaryNotifyFn = this.workHeight / (a.N || this.scene).height;
      return qi[0] = Math.max(1, Math.round(b[0] * secondaryNotifyFn)), qi[1] = Math.max(1, Math.round(b[1] * secondaryNotifyFn)), qi;
    }
    ['Bt'](a, b) {
      let secondaryNotifyFn = a + 'x' + b,
        secondaryOffsetVec = this.rasterCache.get(secondaryNotifyFn);
      if (!secondaryOffsetVec) {
        let canvasEl = document.createElement("canvas");
        canvasEl.width = a, canvasEl.height = b, secondaryOffsetVec = {
          canvas: canvasEl,
          ctx: canvasEl.getContext('2d')
        }, this.rasterCache.set(secondaryNotifyFn, secondaryOffsetVec);
      }
      return secondaryOffsetVec;
    }
    ['$'](a, b, c) {
      a.beginPath();
      for (let secondaryNotifyFn of b) secondaryNotifyFn[0] === 'M' ? a.moveTo(secondaryNotifyFn[1] * c, secondaryNotifyFn[2] * c) : secondaryNotifyFn[0] === 'L' ? a.lineTo(secondaryNotifyFn[1] * c, secondaryNotifyFn[2] * c) : secondaryNotifyFn[0] === 'C' ? a.bezierCurveTo(secondaryNotifyFn[1] * c, secondaryNotifyFn[2] * c, secondaryNotifyFn[3] * c, secondaryNotifyFn[4] * c, secondaryNotifyFn[5] * c, secondaryNotifyFn[6] * c) : secondaryNotifyFn[0] === 'Z' && a.closePath();
    }
    ['Nt'](a, b, c) {
      let secondaryNotifyFn = a.path.bounds,
        secondaryCancelFn = a.path.commands,
        formatFn = Math.max(0.5, secondaryNotifyFn.w * c),
        lookupMap = Math.max(0.5, secondaryNotifyFn.h * c);
      if (b.save(), b.translate(-secondaryNotifyFn.cx * c, -secondaryNotifyFn.cy * c), this.Ut(a, b, secondaryCancelFn, c), a.fillType === "media") this.Dt(a, b, secondaryCancelFn, c, formatFn, lookupMap);else {
        if (a.fillType !== "none") {
          let secondarySlotIndex = a.gradient;
          if (this.$(b, secondaryCancelFn, c), a.fillType === "gradient" && secondarySlotIndex) {
            let secondaryDeltaMs = Math.max(0.001, secondaryNotifyFn.hx) * c,
              secondaryRateVal = Math.max(0.001, secondaryNotifyFn.hy) * c,
              secondaryGainVal = -secondaryDeltaMs + (secondarySlotIndex.start[0] || 0) * 2 * secondaryDeltaMs,
              secondaryWidthPx = -secondaryRateVal + (secondarySlotIndex.start[1] || 0) * 2 * secondaryRateVal,
              secondaryHeightPx = -secondaryDeltaMs + (secondarySlotIndex.end[0] === void 0 ? 1 : secondarySlotIndex.end[0]) * 2 * secondaryDeltaMs,
              secondaryByteOffset = -secondaryRateVal + (secondarySlotIndex.end[1] === void 0 ? 0 : secondarySlotIndex.end[1]) * 2 * secondaryRateVal,
              secondaryByteCount = secondarySlotIndex.type === "radial" ? b.createRadialGradient(secondaryGainVal, secondaryWidthPx, 0, secondaryGainVal, secondaryWidthPx, Math.max(0.001, Math.hypot(secondaryHeightPx - secondaryGainVal, secondaryByteOffset - secondaryWidthPx))) : b.createLinearGradient(secondaryGainVal, secondaryWidthPx, secondaryHeightPx, secondaryByteOffset);
            if (secondarySlotIndex.stops && secondarySlotIndex.stops.length > 0) {
              for (let secondaryFrameCount of secondarySlotIndex.stops) secondaryByteCount.addColorStop(Math.max(0, Math.min(1, secondaryFrameCount.t)), primaryPixelSpan(secondaryFrameCount.color));
            } else secondaryByteCount.addColorStop(0, primaryPixelSpan(secondarySlotIndex.startColor)), secondaryByteCount.addColorStop(1, primaryPixelSpan(secondarySlotIndex.endColor));
            b.fillStyle = secondaryByteCount;
          } else b.fillStyle = primaryPixelSpan(a.fillColor);
          b.fill();
        }
      }
      let isStrokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
      let sWidth = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
      if (isStrokeOn && sWidth > 0) {
        let sColor = a.strokeColor ? (typeof a.strokeColor === "string" ? a.strokeColor : primaryPixelSpan(a.strokeColor)) : (a.border && a.border.color ? primaryPixelSpan(a.border.color) : "#ffffff");
        let sPos = a.strokePosition || (a.border ? a.border.direction : "outside");
        let sCap = a.strokeCap === "square" ? "square" : a.strokeCap === "butt" ? "butt" : "round";
        let sJoin = a.strokeJoin === "bevel" ? "bevel" : a.strokeJoin === "miter" ? "miter" : "round";
        this.qe(b, secondaryCancelFn, c, sWidth, sColor, sPos, sCap, sJoin);
      }
      let secondaryCleanupFn = a.pathStroke;
      if (secondaryCleanupFn && secondaryCleanupFn.enabled && secondaryCleanupFn.size > 0) {
        let secondarySlotIndex = secondaryCleanupFn.cap === "square" ? "square" : secondaryCleanupFn.cap === "butt" ? "butt" : "round";
        let secondaryDeltaMs = secondaryCleanupFn.join === "bevel" ? "bevel" : secondaryCleanupFn.join === "miter" ? "miter" : "round";
        this.qe(b, secondaryCancelFn, c, secondaryCleanupFn.size, primaryPixelSpan(secondaryCleanupFn.color), secondaryCleanupFn.direction, secondarySlotIndex, secondaryDeltaMs);
      }
      b.restore();
    }
    ['Dt'](a, b, c, d, primaryResolveFn, activeSceneNode) {
      let me2 = this.me(a),
        siblingEl = false;
      if (me2) {
        this.Ot(a, me2);
        let secondaryNotifyFn = me2.videoWidth || me2.naturalWidth || me2.width || 0,
          secondaryCancelFn = me2.videoHeight || me2.naturalHeight || me2.height || 0;
        if (!(me2.tagName === "VIDEO" && me2.readyState < 2) && secondaryNotifyFn > 0 && secondaryCancelFn > 0) {
          let primaryEntryList = secondaryModalEl(a, secondaryNotifyFn, secondaryCancelFn),
            {
              dw: primaryColumnEl,
              dh: primaryOutputList
            } = secondaryRulerEl(primaryEntryList, secondaryNotifyFn, secondaryCancelFn, primaryResolveFn, activeSceneNode, a.mediaFillMode);
          b.save(), this.$(b, c, d), b.clip(), primaryEntryList && b.rotate(primaryEntryList * Math.PI / 180), b.drawImage(me2, 0, 0, secondaryNotifyFn, secondaryCancelFn, -primaryColumnEl / 2, -primaryOutputList / 2, primaryColumnEl, primaryOutputList), b.restore(), siblingEl = true;
        }
      }
      siblingEl || (b.save(), this.$(b, c, d), b.fillStyle = primaryPixelSpan(a.fillColor), b.fill(), b.restore());
    }
    ['Ot'](a, b) {
      if (!b || b.tagName !== "VIDEO" || this.mediaMode === "export") return;
      let secondaryNotifyFn = a.B !== void 0 ? a.B : 0,
        primaryEntryList = indexMap(a, secondaryNotifyFn, b.duration);
      if (primaryEntryList !== null) {
        if (Math.abs(b.currentTime - primaryEntryList) > (this.mediaPlaying ? 0.3 : 0.02)) try {
          b.currentTime = primaryEntryList;
        } catch {}
        if (this.mediaPlaying && b.paused && b.readyState >= 2) try {
          b.play().catch(() => {});
        } catch {}
      }
    }
    ['Ut'](a, b, c, d) {
      let isShad = a.shadowEnabled !== undefined ? !!a.shadowEnabled : !!(a.shadow && a.shadow.enabled !== false);
      let sRad = a.shadowRadius !== undefined ? Number(a.shadowRadius) : (a.shadow ? Number(a.shadow.size) : 0);
      let sOffX = a.shadowX !== undefined ? Number(a.shadowX) : (a.shadow && a.shadow.offset ? a.shadow.offset[0] : 0);
      let sOffY = a.shadowY !== undefined ? Number(a.shadowY) : (a.shadow && a.shadow.offset ? a.shadow.offset[1] : 0);
      if (!isShad || (sRad <= 0 && sOffX === 0 && sOffY === 0)) return;
      let ht2 = this.Ht(),
        secondaryCancelFn = b.getTransform ? b.getTransform() : null;
      ht2.setTransform(secondaryCancelFn ? secondaryCancelFn.a : 1, secondaryCancelFn ? secondaryCancelFn.b : 0, secondaryCancelFn ? secondaryCancelFn.c : 0, secondaryCancelFn ? secondaryCancelFn.d : 1, secondaryCancelFn ? secondaryCancelFn.e : 0, secondaryCancelFn ? secondaryCancelFn.f : 0);
      let secondaryCharOffset = sOffX,
        secondaryCleanupFn = sOffY,
        secondarySlotIndex = secondaryCancelFn ? Math.abs(secondaryCancelFn.a * secondaryCancelFn.d - secondaryCancelFn.b * secondaryCancelFn.c) : 1,
        secondaryDeltaMs = d * (Math.sqrt(secondarySlotIndex) || 1);
      let shColArr = a.shadowColor ? (typeof a.shadowColor === "string" ? parseHexColor(a.shadowColor) : a.shadowColor) : (a.shadow && a.shadow.color ? a.shadow.color : [0, 0, 0, 1]);
      let shAlpha = a.shadowAlpha !== undefined ? Number(a.shadowAlpha) / 100 : (a.shadow && a.shadow.color ? a.shadow.color[3] : 0.6);
      let shColorStr = `rgba(${Math.round(shColArr[0] * 255)}, ${Math.round(shColArr[1] * 255)}, ${Math.round(shColArr[2] * 255)}, ${(shColArr[3] !== undefined ? shColArr[3] : 1) * shAlpha})`;
      ht2.shadowColor = shColorStr, ht2.shadowBlur = sRad * secondaryDeltaMs, ht2.shadowOffsetX = secondaryCancelFn ? d * (secondaryCancelFn.a * secondaryCharOffset + secondaryCancelFn.c * secondaryCleanupFn) : secondaryCharOffset * d, ht2.shadowOffsetY = secondaryCancelFn ? d * (secondaryCancelFn.b * secondaryCharOffset + secondaryCancelFn.d * secondaryCleanupFn) : secondaryCleanupFn * d, ht2.fillStyle = "#000", ht2.globalCompositeOperation = "source-over", this.$(ht2, c, d), ht2.fill(), ht2.shadowColor = "rgba(0,0,0,0)", ht2.shadowBlur = 0, ht2.shadowOffsetX = 0, ht2.shadowOffsetY = 0, ht2.globalCompositeOperation = "destination-out", this.$(ht2, c, d), ht2.fill(), ht2.globalCompositeOperation = "source-over", b.save(), b.setTransform(1, 0, 0, 1, 0, 0), b.drawImage(this.P, 0, 0), b.restore();
    }
    ['Ht']() {
      let secondaryNotifyFn = this.raster.width,
        secondaryCancelFn = this.raster.height;
      return !this.P || this.P.width !== secondaryNotifyFn || this.P.height !== secondaryCancelFn ? (this.P = document.createElement("canvas"), this.P.width = secondaryNotifyFn, this.P.height = secondaryCancelFn, this.Ee = this.P.getContext('2d')) : this.P.width = secondaryNotifyFn, this.Ee;
    }
    ['qe'](a, b, c, d, primaryResolveFn, activeSceneNode, pendingInputEl, primaryOptionList) {
      let secondaryNotifyFn = activeSceneNode || "centered";
      a.save(), a.strokeStyle = primaryResolveFn, a.lineJoin = primaryOptionList || "round", a.lineCap = pendingInputEl || "round", secondaryNotifyFn === "inside" ? (this.$(a, b, c), a.clip(), this.$(a, b, c), a.lineWidth = d * c * 2, a.stroke()) : secondaryNotifyFn === "outside" ? (this.$(a, b, c), a.rect(-100000, -100000, 100000 * 2, 100000 * 2), a.clip("evenodd"), this.$(a, b, c), a.lineWidth = d * c * 2, a.stroke()) : (this.$(a, b, c), a.lineWidth = d * c, a.stroke()), a.restore();
    }
    ['Ye'](a, b, c) {
      a.moveTo(b[0][0] * c, b[0][1] * c);
      for (let n = 1; n < b.length; n++) a.lineTo(b[n][0] * c, b[n][1] * c);
    }
    ['zt'](a, b) {
      let secondaryNotifyFn = this.workHeight / (b.N || this.scene).height,
        secondaryCancelFn = b.strokes || [];
      for (let secondaryCharOffset of secondaryCancelFn) {
        let secondaryCleanupFn = secondaryCharOffset.points;
        if (!(!secondaryCleanupFn || !secondaryCleanupFn.length)) {
          if (a.save(), secondaryCharOffset.type === "fill") a.beginPath(), this.Ye(a, secondaryCleanupFn, secondaryNotifyFn), a.closePath(), a.fillStyle = primaryPixelSpan(secondaryCharOffset.color), a.fill();else {
            if (secondaryCharOffset.type === "brush") {
              let secondarySlotIndex = Math.max(0, secondaryCharOffset.width) * secondaryNotifyFn,
                secondaryDeltaMs = secondaryCleanupFn.length;
              a.beginPath();
              for (let n = 0; n < secondaryDeltaMs; n++) {
                let secondaryRateVal = secondaryCleanupFn[n],
                  secondaryGainVal = secondaryCleanupFn[n > 0 ? n - 1 : 0],
                  secondaryWidthPx = secondaryCleanupFn[n < secondaryDeltaMs - 1 ? n + 1 : secondaryDeltaMs - 1],
                  secondaryHeightPx = secondaryWidthPx[0] - secondaryGainVal[0],
                  secondaryByteOffset = secondaryWidthPx[1] - secondaryGainVal[1],
                  secondaryByteCount = Math.hypot(secondaryHeightPx, secondaryByteOffset) || 1;
                secondaryHeightPx /= secondaryByteCount, secondaryByteOffset /= secondaryByteCount;
                let secondaryFrameCount = secondarySlotIndex * (Number.isFinite(secondaryRateVal[2]) ? secondaryRateVal[2] : 1) / 2,
                  secondaryRetryCount = secondaryRateVal[0] * secondaryNotifyFn,
                  secondaryPassIndex = secondaryRateVal[1] * secondaryNotifyFn;
                n === 0 ? a.moveTo(secondaryRetryCount - secondaryByteOffset * secondaryFrameCount, secondaryPassIndex + secondaryHeightPx * secondaryFrameCount) : a.lineTo(secondaryRetryCount - secondaryByteOffset * secondaryFrameCount, secondaryPassIndex + secondaryHeightPx * secondaryFrameCount);
              }
              for (let secondaryRateVal = secondaryDeltaMs - 1; secondaryRateVal >= 0; secondaryRateVal--) {
                let secondaryGainVal = secondaryCleanupFn[secondaryRateVal],
                  secondaryWidthPx = secondaryCleanupFn[secondaryRateVal > 0 ? secondaryRateVal - 1 : 0],
                  secondaryHeightPx = secondaryCleanupFn[secondaryRateVal < secondaryDeltaMs - 1 ? secondaryRateVal + 1 : secondaryDeltaMs - 1],
                  secondaryByteOffset = secondaryHeightPx[0] - secondaryWidthPx[0],
                  secondaryByteCount = secondaryHeightPx[1] - secondaryWidthPx[1],
                  secondaryFrameCount = Math.hypot(secondaryByteOffset, secondaryByteCount) || 1;
                secondaryByteOffset /= secondaryFrameCount, secondaryByteCount /= secondaryFrameCount;
                let secondaryRetryCount = secondarySlotIndex * (Number.isFinite(secondaryGainVal[2]) ? secondaryGainVal[2] : 1) / 2;
                a.lineTo(secondaryGainVal[0] * secondaryNotifyFn + secondaryByteCount * secondaryRetryCount, secondaryGainVal[1] * secondaryNotifyFn - secondaryByteOffset * secondaryRetryCount);
              }
              a.closePath(), a.fillStyle = primaryPixelSpan(secondaryCharOffset.color), a.fill();
            } else a.beginPath(), this.Ye(a, secondaryCleanupFn, secondaryNotifyFn), a.strokeStyle = primaryPixelSpan(secondaryCharOffset.color), a.lineWidth = Math.max(0.5, secondaryCharOffset.width * secondaryNotifyFn), a.lineJoin = "round", a.lineCap = "round", a.stroke();
          }
          a.restore();
        }
      }
    }
    ["setMediaMode"](a) {
      this.mediaMode = a;
    }
    ['Vt'](a, b, c, d, primaryResolveFn, activeSceneNode) {
      if (!this.directVideoEnabled || this.mediaMode === "export" || secondaryMuteState(a) || this.Y > 0 || primaryResolveFn || !b || b.tagName !== "VIDEO" || b.readyState < 2) return null;
      let secondaryNotifyFn = b.videoWidth,
        secondaryCancelFn = b.videoHeight;
      if (!(secondaryNotifyFn > 0) || !(secondaryCancelFn > 0) || typeof activeSceneNode.getTransform != "function") return null;
      let primaryEntryList = secondaryDialogEl(a.mediaFillMode, secondaryNotifyFn, secondaryCancelFn, c, d);
      if (!(primaryEntryList.sw > 0) || !(primaryEntryList.sh > 0)) return null;
      let secondaryCharOffset;
      try {
        secondaryCharOffset = activeSceneNode.getTransform();
      } catch {
        return null;
      }
      if (!secondaryCharOffset || !Number.isFinite(secondaryCharOffset.a) || !Number.isFinite(secondaryCharOffset.b) || !Number.isFinite(secondaryCharOffset.c) || !Number.isFinite(secondaryCharOffset.d) || !Number.isFinite(secondaryCharOffset.e) || !Number.isFinite(secondaryCharOffset.f)) return null;
      let secondaryCleanupFn;
      try {
        secondaryCleanupFn = this.Xt(b);
      } catch (secondarySlotIndex) {
        return this.Ke(secondarySlotIndex), null;
      }
      return secondaryCleanupFn ? {
        video: b,
        tex: secondaryCleanupFn.tex,
        iw: secondaryNotifyFn,
        ih: secondaryCancelFn,
        w: c,
        h: d,
        src: [primaryEntryList.sx, primaryEntryList.sy, primaryEntryList.sw, primaryEntryList.sh],
        m: [secondaryCharOffset.a, secondaryCharOffset.b, secondaryCharOffset.c, secondaryCharOffset.d, secondaryCharOffset.e, secondaryCharOffset.f]
      } : null;
    }
    ['Xt'](a) {
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = a.videoWidth,
        secondaryCharOffset = a.videoHeight,
        gt2 = this.Gt(a),
        secondaryCleanupFn = this.videoTextures.get(a) || {
          tex: secondaryNotifyFn.createTexture(),
          w: 0,
          h: 0,
          key: '',
          allocated: false
        };
      if (secondaryCleanupFn.key === gt2 && secondaryCleanupFn.w === secondaryCancelFn && secondaryCleanupFn.h === secondaryCharOffset) return this.videoTextures.set(a, secondaryCleanupFn), this.stats.videoReuses++, secondaryCleanupFn;
      this.videoTextures.set(a, secondaryCleanupFn), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, secondaryCleanupFn.tex), secondaryNotifyFn.pixelStorei(secondaryNotifyFn.UNPACK_FLIP_Y_WEBGL, false), secondaryNotifyFn.pixelStorei(secondaryNotifyFn.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      try {
        secondaryCleanupFn.allocated && secondaryCleanupFn.w === secondaryCancelFn && secondaryCleanupFn.h === secondaryCharOffset ? secondaryNotifyFn.texSubImage2D(secondaryNotifyFn.TEXTURE_2D, 0, 0, 0, secondaryNotifyFn.RGBA, secondaryNotifyFn.UNSIGNED_BYTE, a) : secondaryNotifyFn.texImage2D(secondaryNotifyFn.TEXTURE_2D, 0, secondaryNotifyFn.RGBA, secondaryNotifyFn.RGBA, secondaryNotifyFn.UNSIGNED_BYTE, a);
      } finally {
        secondaryNotifyFn.pixelStorei(secondaryNotifyFn.UNPACK_FLIP_Y_WEBGL, false), secondaryNotifyFn.pixelStorei(secondaryNotifyFn.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      }
      return this.we(), secondaryCleanupFn.w = secondaryCancelFn, secondaryCleanupFn.h = secondaryCharOffset, secondaryCleanupFn.key = gt2, secondaryCleanupFn.allocated = true, this.stats.videoUploads++, secondaryCleanupFn;
    }
    ['Gt'](a) {
      let secondaryNotifyFn = -1;
      if (typeof a.getVideoPlaybackQuality == "function") try {
        let getVideoPlaybackQuality = a.getVideoPlaybackQuality();
        getVideoPlaybackQuality && typeof getVideoPlaybackQuality.totalVideoFrames == "number" && (secondaryNotifyFn = getVideoPlaybackQuality.totalVideoFrames);
      } catch {}
      secondaryNotifyFn < 0 && typeof a.webkitDecodedFrameCount == "number" && (secondaryNotifyFn = a.webkitDecodedFrameCount);
      let secondaryCancelFn = Number.isFinite(a.currentTime) ? a.currentTime : 0;
      return secondaryNotifyFn + '@' + secondaryCancelFn.toFixed(4) + '@' + a.videoWidth + 'x' + a.videoHeight;
    }
    ['Wt'](a, b, c, d, primaryResolveFn, activeSceneNode, pendingInputEl) {
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = this.bt;
      secondaryCancelFn[0] = b[0] * c / activeSceneNode, secondaryCancelFn[1] = -b[1] * c / pendingInputEl, secondaryCancelFn[2] = 0, secondaryCancelFn[3] = -b[2] * d / activeSceneNode, secondaryCancelFn[4] = b[3] * d / pendingInputEl, secondaryCancelFn[5] = 0, secondaryCancelFn[6] = 2 * b[4] / activeSceneNode - 1, secondaryCancelFn[7] = 1 - 2 * b[5] / pendingInputEl, secondaryCancelFn[8] = 1, secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, primaryResolveFn.fbo), secondaryNotifyFn.viewport(0, 0, activeSceneNode, pendingInputEl), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
      let secondaryCharOffset = null;
      if (typeof secondaryNotifyFn.getParameter == "function" && secondaryNotifyFn.COLOR_CLEAR_VALUE !== void 0) try {
        secondaryCharOffset = secondaryNotifyFn.getParameter(secondaryNotifyFn.COLOR_CLEAR_VALUE);
      } catch {
        secondaryCharOffset = null;
      }
      secondaryNotifyFn.clearColor(0, 0, 0, 0), secondaryNotifyFn.clear(secondaryNotifyFn.COLOR_BUFFER_BIT), secondaryCharOffset && secondaryNotifyFn.clearColor(secondaryCharOffset[0], secondaryCharOffset[1], secondaryCharOffset[2], secondaryCharOffset[3]), secondaryNotifyFn.useProgram(this.blitProgram), this.E(this.blitAttribs), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, a), this.blitUniforms.u_image && secondaryNotifyFn.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && secondaryNotifyFn.uniform1f(this.blitUniforms.u_alpha, 1), this.blitUniforms.u_transform && secondaryNotifyFn.uniformMatrix3fv(this.blitUniforms.u_transform, false, secondaryCancelFn), secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6);
    }
    ['jt']() {
      if (this.Qe !== void 0) return this.Qe;
      let secondaryNotifyFn = this.webglVersion >= 2,
        secondaryCancelFn = secondaryNotifyFn ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\n" : "precision highp float;\nvarying vec2 v_texCoord;\n",
        secondaryCharOffset = secondaryNotifyFn ? "acFragColor" : "gl_FragColor",
        secondaryCleanupFn = secondaryNotifyFn ? "texture" : "texture2D",
        secondarySlotIndex = secondaryCancelFn + ("\nuniform sampler2D u_image;\nuniform vec2 u_texel;\nuniform float u_mode;\nuniform float u_bw;\nuniform vec4 u_bc;\nuniform float u_sr;\nuniform vec2 u_so;\nuniform vec4 u_sc;\nuniform float u_useShadow;\nuniform float u_shOut;\nfloat A(vec2 uv) { return " + secondaryCleanupFn + "(u_image, uv).a; }\nvoid main() {\n    vec4 c = " + secondaryCleanupFn + "(u_image, v_texCoord);\n    vec4 res = c;\n    const float CS = 0.8660254;\n    const float SN = 0.5;\n    if (u_bw > 0.0) {\n        float rd = u_mode < 0.5 ? u_bw : (u_mode > 1.5 ? u_bw * 0.5 : 0.0);\n        float re = u_mode < 0.5 ? 0.0 : (u_mode > 1.5 ? u_bw * 0.5 : u_bw);\n        float dil = c.a;\n        float ero = c.a;\n        for (int i = 1; i <= 6; i++) {\n            float f = float(i) / 6.0;\n            float off = (i - (i / 2) * 2 == 1) ? 0.0 : 0.2617994;\n            vec2 d = vec2(cos(off), sin(off));\n            for (int j = 0; j < 12; j++) {\n                if (rd > 0.0) dil = max(dil, A(v_texCoord + d * (rd * f) * u_texel));\n                if (re > 0.0) ero = min(ero, A(v_texCoord + d * (re * f) * u_texel));\n                d = vec2(d.x * CS - d.y * SN, d.x * SN + d.y * CS);\n            }\n        }\n        float bA = u_mode < 0.5 ? dil : (u_mode < 1.5 ? c.a - ero : dil - ero);\n        bA = clamp(bA, 0.0, 1.0);\n        vec4 bl = vec4(u_bc.rgb * u_bc.a, u_bc.a) * bA;\n        if (u_mode < 0.5) res = res + bl * (1.0 - res.a);\n        else res = bl + res * (1.0 - bl.a);\n    }\n    if (u_useShadow > 0.5) {\n        vec2 base = v_texCoord - u_so;\n        float sig = max(u_sr * 0.5, 0.0001);\n        float acc = A(base) * 0.15;\n        float wsum = 0.15;\n        if (u_sr > 0.5) {\n            for (int i = 1; i <= 6; i++) {\n                float f = float(i) / 6.0;\n                float r = u_sr * f;\n                float wg = exp(-0.5 * (r * r) / (sig * sig)) * f;\n                float off = (i - (i / 2) * 2 == 1) ? 0.0 : 0.2617994;\n                vec2 d = vec2(cos(off), sin(off));\n                for (int j = 0; j < 12; j++) {\n                    acc += A(base + d * r * u_texel) * wg;\n                    wsum += wg;\n                    d = vec2(d.x * CS - d.y * SN, d.x * SN + d.y * CS);\n                }\n            }\n        } else {\n            acc = A(base);\n            wsum = 1.0;\n        }\n        float sA = acc / wsum;\n        if (u_shOut > 0.5) sA *= (1.0 - c.a);\n        vec4 sl = vec4(u_sc.rgb * u_sc.a, u_sc.a) * sA;\n        res = res + sl * (1.0 - res.a);\n    }\n    " + secondaryCharOffset + " = res;\n}\n"),
        secondaryDeltaMs = null;
      try {
        let k = this.K(this.de(), secondarySlotIndex);
        secondaryDeltaMs = {
          program: k,
          uniforms: this.J(k),
          attribs: this.Z(k)
        };
      } catch (secondaryRateVal) {
        this.log("[SCENE] Program border/shadow gagal: " + String(secondaryRateVal.message).split('\x0a')[0]);
      }
      return this.Qe = secondaryDeltaMs, secondaryDeltaMs;
    }
    ['qt'](a, b, c, d, primaryResolveFn) {
      const strokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
      let strokeSize = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
      if (a.strokeKeyable && a.strokeKeyable.kfs && a.strokeKeyable.kfs.length) {
        strokeSize = primaryGainVal(a.strokeKeyable, this.H !== undefined ? this.H / 1000 : (H / 1000))[0] || 0;
      }
      const strokeColArr = a.strokeColor ? (typeof a.strokeColor === "string" ? parseHexColor(a.strokeColor) : a.strokeColor) : (a.border && a.border.color ? a.border.color : [1, 1, 1, 1]);
      const strokeDir = a.strokePosition || (a.border ? a.border.direction : "outside");

      const shadowOn = a.shadowEnabled !== undefined ? !!a.shadowEnabled : !!(a.shadow && a.shadow.enabled !== false);
      let shadowSize = a.shadowRadius !== undefined ? Number(a.shadowRadius) : (a.shadow ? Number(a.shadow.size) : 0);
      if (a.shadowKeyable && a.shadowKeyable.kfs && a.shadowKeyable.kfs.length) {
        shadowSize = primaryGainVal(a.shadowKeyable, this.H !== undefined ? this.H / 1000 : (H / 1000))[0] || 0;
      }
      const shadowAlpha = a.shadowAlpha !== undefined ? Number(a.shadowAlpha) / 100 : (a.shadow && a.shadow.color ? a.shadow.color[3] : 0.6);
      const shadowColArr = a.shadowColor ? (typeof a.shadowColor === "string" ? parseHexColor(a.shadowColor) : a.shadowColor.slice()) : (a.shadow && a.shadow.color ? a.shadow.color.slice() : [0, 0, 0, 1]);
      if (Array.isArray(shadowColArr)) shadowColArr[3] = (shadowColArr[3] !== undefined ? shadowColArr[3] : 1) * shadowAlpha;
      const shadowOff = [
        a.shadowX !== undefined ? Number(a.shadowX) : (a.shadow && a.shadow.offset ? a.shadow.offset[0] : 0),
        a.shadowY !== undefined ? Number(a.shadowY) : (a.shadow && a.shadow.offset ? a.shadow.offset[1] : 0)
      ];

      let secondaryCharOffset = !!(strokeOn && strokeSize > 0 && strokeColArr && strokeColArr[3] > 0.001);
      let secondaryCleanupFn = !!(shadowOn && shadowColArr && shadowColArr[3] > 0.001 && (shadowSize > 0 || shadowOff[0] !== 0 || shadowOff[1] !== 0));
      if (!secondaryCharOffset && !secondaryCleanupFn) return false;
      let jt2 = this.jt();
      if (!jt2) return false;
      let secondarySlotIndex = this.gl,
        secondaryDeltaMs = b.m,
        secondaryRateVal = this.workHeight / (a.N || this.scene).height,
        secondaryGainVal = secondaryRateVal * (Math.sqrt(Math.abs(secondaryDeltaMs[0] * secondaryDeltaMs[3] - secondaryDeltaMs[1] * secondaryDeltaMs[2])) || 1),
        secondaryWidthPx = secondaryCharOffset ? strokeSize * secondaryGainVal : 0,
        secondaryHeightPx = secondaryCleanupFn ? shadowSize * secondaryGainVal : 0,
        n = 0,
        primaryComputeFn = 0,
        pendingSiblingEl = 0;
      if (secondaryCleanupFn) {
        let secondaryStrideBytes = shadowOff[0] || 0,
          secondaryLayerCount = shadowOff[1] || 0,
          secondaryDepthLevel = secondaryRateVal * (secondaryDeltaMs[0] * secondaryStrideBytes + secondaryDeltaMs[2] * secondaryLayerCount),
          secondaryRowIndex = secondaryRateVal * (secondaryDeltaMs[1] * secondaryStrideBytes + secondaryDeltaMs[3] * secondaryLayerCount);
        n = secondaryDepthLevel / d, primaryComputeFn = -secondaryRowIndex / primaryResolveFn, pendingSiblingEl = Math.max(Math.abs(secondaryDepthLevel), Math.abs(secondaryRowIndex));
      }
      let secondaryByteOffset = b.w / 2,
        secondaryByteCount = b.h / 2,
        secondaryFrameCount = 1 / 0,
        secondaryRetryCount = 1 / 0,
        secondaryPassIndex = -1 / 0,
        secondaryItemIndex = -1 / 0;
      for (let pendingPanelEl = 0; pendingPanelEl < 4; pendingPanelEl++) {
        let secondaryStrideBytes = pendingPanelEl & 1 ? secondaryByteOffset : -secondaryByteOffset,
          secondaryLayerCount = pendingPanelEl & 2 ? secondaryByteCount : -secondaryByteCount,
          secondaryDepthLevel = secondaryDeltaMs[0] * secondaryStrideBytes + secondaryDeltaMs[2] * secondaryLayerCount + secondaryDeltaMs[4],
          secondaryRowIndex = secondaryDeltaMs[1] * secondaryStrideBytes + secondaryDeltaMs[3] * secondaryLayerCount + secondaryDeltaMs[5];
        secondaryDepthLevel < secondaryFrameCount && (secondaryFrameCount = secondaryDepthLevel), secondaryDepthLevel > secondaryPassIndex && (secondaryPassIndex = secondaryDepthLevel), secondaryRowIndex < secondaryRetryCount && (secondaryRetryCount = secondaryRowIndex), secondaryRowIndex > secondaryItemIndex && (secondaryItemIndex = secondaryRowIndex);
      }
      let secondaryColIndex = secondaryWidthPx + secondaryHeightPx + pendingSiblingEl + 2,
        formatFn = Math.max(0, Math.floor(secondaryFrameCount - secondaryColIndex)),
        min = Math.min(d, Math.ceil(secondaryPassIndex + secondaryColIndex)),
        lookupMap = Math.max(0, Math.floor(secondaryRetryCount - secondaryColIndex)),
        min2 = Math.min(primaryResolveFn, Math.ceil(secondaryItemIndex + secondaryColIndex));
      if (!(min > formatFn && min2 > lookupMap)) return false;
      let secondarySampleCount = this.Yt || (this.Yt = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1])),
        secondaryCommitFn = secondaryCharOffset ? strokeDir === "inside" ? 1 : strokeDir === "centered" || strokeDir === "center" ? 2 : 0 : 0,
        secondaryPassCount = jt2.uniforms;
      return secondarySlotIndex.enable(secondarySlotIndex.SCISSOR_TEST), secondarySlotIndex.scissor(formatFn, primaryResolveFn - min2, min - formatFn, min2 - lookupMap), secondarySlotIndex.disable(secondarySlotIndex.BLEND), secondarySlotIndex.bindFramebuffer(secondarySlotIndex.FRAMEBUFFER, c.b.fbo), secondarySlotIndex.viewport(0, 0, d, primaryResolveFn), secondarySlotIndex.useProgram(jt2.program), this.E(jt2.attribs), secondarySlotIndex.activeTexture(secondarySlotIndex.TEXTURE0), secondarySlotIndex.bindTexture(secondarySlotIndex.TEXTURE_2D, c.a.tex), secondaryPassCount.u_image && secondarySlotIndex.uniform1i(secondaryPassCount.u_image, 0), secondaryPassCount.u_transform && secondarySlotIndex.uniformMatrix3fv(secondaryPassCount.u_transform, false, secondarySampleCount), secondaryPassCount.u_texel && secondarySlotIndex.uniform2f(secondaryPassCount.u_texel, 1 / d, 1 / primaryResolveFn), secondaryPassCount.u_mode && secondarySlotIndex.uniform1f(secondaryPassCount.u_mode, secondaryCommitFn), secondaryPassCount.u_bw && secondarySlotIndex.uniform1f(secondaryPassCount.u_bw, secondaryWidthPx), secondaryPassCount.u_bc && secondarySlotIndex.uniform4f(secondaryPassCount.u_bc, secondaryCharOffset ? strokeColArr[0] : 0, secondaryCharOffset ? strokeColArr[1] : 0, secondaryCharOffset ? strokeColArr[2] : 0, secondaryCharOffset ? strokeColArr[3] : 0), secondaryPassCount.u_useShadow && secondarySlotIndex.uniform1f(secondaryPassCount.u_useShadow, secondaryCleanupFn ? 1 : 0), secondaryPassCount.u_sr && secondarySlotIndex.uniform1f(secondaryPassCount.u_sr, secondaryHeightPx), secondaryPassCount.u_so && secondarySlotIndex.uniform2f(secondaryPassCount.u_so, n, primaryComputeFn), secondaryPassCount.u_sc && secondarySlotIndex.uniform4f(secondaryPassCount.u_sc, secondaryCleanupFn ? shadowColArr[0] : 0, secondaryCleanupFn ? shadowColArr[1] : 0, secondaryCleanupFn ? shadowColArr[2] : 0, secondaryCleanupFn ? shadowColArr[3] : 0), secondaryPassCount.u_shOut && secondarySlotIndex.uniform1f(secondaryPassCount.u_shOut, secondaryCleanupFn && (a.shadow ? a.shadow.direction === "inside" : false) ? 0 : 1), secondarySlotIndex.drawArrays(secondarySlotIndex.TRIANGLES, 0, 6), secondarySlotIndex.bindFramebuffer(secondarySlotIndex.FRAMEBUFFER, c.a.fbo), secondarySlotIndex.useProgram(this.blitProgram), this.E(this.blitAttribs), secondarySlotIndex.bindTexture(secondarySlotIndex.TEXTURE_2D, c.b.tex), this.blitUniforms.u_image && secondarySlotIndex.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && secondarySlotIndex.uniform1f(this.blitUniforms.u_alpha, 1), this.blitUniforms.u_transform && secondarySlotIndex.uniformMatrix3fv(this.blitUniforms.u_transform, false, secondarySampleCount), secondarySlotIndex.drawArrays(secondarySlotIndex.TRIANGLES, 0, 6), secondarySlotIndex.disable(secondarySlotIndex.SCISSOR_TEST), this.stats.passes += 2, true;
    }
    ['sceneFilename'](a, b, c, d) {
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = a.m,
        secondaryCharOffset = this.gt;
      secondaryCharOffset[0] = 2 * secondaryCancelFn[0] / c, secondaryCharOffset[1] = -2 * secondaryCancelFn[1] / d, secondaryCharOffset[2] = 0, secondaryCharOffset[3] = 2 * secondaryCancelFn[2] / c, secondaryCharOffset[4] = -2 * secondaryCancelFn[3] / d, secondaryCharOffset[5] = 0, secondaryCharOffset[6] = 2 * secondaryCancelFn[4] / c - 1, secondaryCharOffset[7] = 1 - 2 * secondaryCancelFn[5] / d, secondaryCharOffset[8] = 1;
      let secondaryCleanupFn = a.src,
        secondarySlotIndex = secondaryCleanupFn[0] / a.iw,
        secondaryDeltaMs = secondaryCleanupFn[1] / a.ih,
        secondaryRateVal = (secondaryCleanupFn[0] + secondaryCleanupFn[2]) / a.iw,
        secondaryGainVal = (secondaryCleanupFn[1] + secondaryCleanupFn[3]) / a.ih;
      secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, b.fbo), secondaryNotifyFn.viewport(0, 0, c, d), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
      let secondaryWidthPx = null;
      if (typeof secondaryNotifyFn.getParameter == "function" && secondaryNotifyFn.COLOR_CLEAR_VALUE !== void 0) try {
        secondaryWidthPx = secondaryNotifyFn.getParameter(secondaryNotifyFn.COLOR_CLEAR_VALUE);
      } catch {
        secondaryWidthPx = null;
      }
      secondaryNotifyFn.clearColor(0, 0, 0, 0), secondaryNotifyFn.clear(secondaryNotifyFn.COLOR_BUFFER_BIT), secondaryWidthPx && secondaryNotifyFn.clearColor(secondaryWidthPx[0], secondaryWidthPx[1], secondaryWidthPx[2], secondaryWidthPx[3]), secondaryNotifyFn.useProgram(this.videoProgram), this.E(this.videoAttribs), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, a.tex);
      let secondaryHeightPx = this.videoUniforms;
      secondaryHeightPx.u_image && secondaryNotifyFn.uniform1i(secondaryHeightPx.u_image, 0), secondaryHeightPx.u_sizePx && secondaryNotifyFn.uniform2f(secondaryHeightPx.u_sizePx, a.w, a.h), secondaryHeightPx.u_uvRect && secondaryNotifyFn.uniform4f(secondaryHeightPx.u_uvRect, secondarySlotIndex, secondaryDeltaMs, secondaryRateVal, secondaryGainVal), secondaryHeightPx.u_transform && secondaryNotifyFn.uniformMatrix3fv(secondaryHeightPx.u_transform, false, secondaryCharOffset), secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), a.video && this.stats.videoPasses++;
    }
    ['Qt'](a) {
      let secondaryNotifyFn = this.rasterCtx;
      if (!secondaryNotifyFn || !a || !a.video || !a.src || !a.m || a.video.readyState < 2) return;
      let secondaryCancelFn = a.m,
        secondaryCharOffset = a.src;
      secondaryNotifyFn.save(), secondaryNotifyFn.setTransform(secondaryCancelFn[0], secondaryCancelFn[1], secondaryCancelFn[2], secondaryCancelFn[3], secondaryCancelFn[4], secondaryCancelFn[5]), secondaryNotifyFn.globalAlpha = 1, secondaryNotifyFn.globalCompositeOperation = "source-over", secondaryNotifyFn.drawImage(a.video, secondaryCharOffset[0], secondaryCharOffset[1], secondaryCharOffset[2], secondaryCharOffset[3], -a.w / 2, -a.h / 2, a.w, a.h), secondaryNotifyFn.restore();
    }
    ['Ke'](a) {
      let secondaryNotifyFn = a && a.message ? String(a.message) : String(a);
      if (a && (a.name === "SecurityError" || /security/i.test(secondaryNotifyFn))) {
        if (!this.directVideoEnabled) return;
        this.directVideoEnabled = false, this.log("[SCENE] Jalur tekstur video dimatikan (" + secondaryNotifyFn.split('\x0a')[0] + "). Kembali ke raster kanvas 2D.");
        return;
      }
      this.Pe || (this.Pe = true, this.log("[SCENE] Frame video dilewati ke jalur kanvas: " + secondaryNotifyFn.split('\x0a')[0]));
    }
    ['oe'](a) {
      if (a.Jt === this.R) return a.Zt;
      let n = 0;
      if (a.effects) {
        let secondaryNotifyFn = this.u;
        for (let secondaryCancelFn of a.effects) {
          if (secondaryCancelFn.disabled || secondaryCancelFn.hidden === true || secondaryCancelFn.hidden === "true") continue;
          let secondaryOffsetVec = this.programs.get(secondaryCancelFn.id),
            secondaryCharOffset = secondaryOffsetVec && secondaryOffsetVec.definition;
          if (!secondaryCharOffset || !secondaryCharOffset.overdraw || secondaryNotifyFn && !pendingSliderEl(secondaryCharOffset, secondaryNotifyFn)) continue;
          let secondaryCleanupFn = Number.isFinite(secondaryCharOffset.maxOverdraw) ? secondaryCharOffset.maxOverdraw : 0;
          secondaryNotifyFn && secondaryCleanupFn > secondaryNotifyFn.overdrawCap && (secondaryCleanupFn = secondaryNotifyFn.overdrawCap), secondaryCleanupFn > n && (n = secondaryCleanupFn);
        }
      }
      return a.Jt = this.R, a.Zt = n, n;
    }
    ['applyLayerShadow'](c, a) {
      const isShadowOn = a.shadowEnabled !== undefined ? !!a.shadowEnabled : !!(a.shadow && a.shadow.enabled !== false && (a.shadow.size > 0 || (a.shadow.offset && (a.shadow.offset[0] || a.shadow.offset[1]))));
      const shRad = a.shadowRadius !== undefined ? Number(a.shadowRadius) : (a.shadow ? Number(a.shadow.size) : 0);
      const shX = a.shadowX !== undefined ? Number(a.shadowX) : (a.shadow && a.shadow.offset ? a.shadow.offset[0] : 0);
      const shY = a.shadowY !== undefined ? Number(a.shadowY) : (a.shadow && a.shadow.offset ? a.shadow.offset[1] : 0);
      if (!isShadowOn || (shRad <= 0 && shX === 0 && shY === 0)) return false;

      const sScale = this.workHeight / (a.N || this.scene).height;
      const shAlpha = a.shadowAlpha !== undefined ? Number(a.shadowAlpha) / 100 : (a.shadow && a.shadow.color ? a.shadow.color[3] : 0.6);
      const shCol = a.shadowColor ? (typeof a.shadowColor === "string" ? parseHexColor(a.shadowColor) : a.shadowColor) : (a.shadow && a.shadow.color ? a.shadow.color : [0, 0, 0, 1]);
      const alpha = (shCol[3] !== undefined ? shCol[3] : 1) * Math.max(0, Math.min(1, shAlpha));
      c.shadowColor = `rgba(${Math.round(shCol[0] * 255)}, ${Math.round(shCol[1] * 255)}, ${Math.round(shCol[2] * 255)}, ${alpha.toFixed(3)})`;
      c.shadowBlur = shRad * sScale;
      c.shadowOffsetX = shX * sScale;
      c.shadowOffsetY = shY * sScale;
      return true;
    }
    ['drawLayerStroke'](c, a, secondaryNotifyFn, secondaryCancelFn, secondaryCleanupFn) {
      const isStrokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
      const sWidth = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
      if (!isStrokeOn || sWidth <= 0) return;
      const sColor = a.strokeColor ? (typeof a.strokeColor === "string" ? a.strokeColor : primaryPixelSpan(a.strokeColor)) : (a.border && a.border.color ? primaryPixelSpan(a.border.color) : "#ffffff");
      const sPos = a.strokePosition || (a.border ? a.border.direction : "outside");
      const sCap = a.strokeCap === "square" ? "square" : a.strokeCap === "butt" ? "butt" : "round";
      const sJoin = a.strokeJoin === "bevel" ? "bevel" : a.strokeJoin === "miter" ? "miter" : "round";
      const sScale = this.workHeight / (a.N || this.scene).height;
      const finalW = sWidth * sScale;

      c.save();
      c.strokeStyle = sColor;
      c.lineCap = sCap;
      c.lineJoin = sJoin;

      const secondarySlotIndex = a.shapeType && a.shapeType !== ".rect" && a.shapeType !== '';
      const drawPath = (ctx) => {
        secondarySlotIndex ? this.Me(ctx, a, secondaryNotifyFn, secondaryCancelFn, secondaryCleanupFn) : (ctx.beginPath(), ctx.rect(-secondaryNotifyFn / 2, -secondaryCancelFn / 2, secondaryNotifyFn, secondaryCancelFn));
      };

      if (sPos === "inside") {
        drawPath(c);
        c.clip();
        drawPath(c);
        c.lineWidth = finalW * 2;
        c.stroke();
      } else if (sPos === "outside") {
        drawPath(c);
        c.rect(-100000, -100000, 200000, 200000);
        c.clip("evenodd");
        drawPath(c);
        c.lineWidth = finalW * 2;
        c.stroke();
      } else {
        drawPath(c);
        c.lineWidth = finalW;
        c.stroke();
      }
      c.restore();
    }
    ['Se'](a, b, c) {
      let fe2 = this.fe(a, b),
        secondaryNotifyFn = fe2[0],
        secondaryCancelFn = fe2[1];
      if (a.tag === "embedScene" && a.scene && !this.force2DSubScene) {
        c.save(), c.beginPath(), c.rect(-secondaryNotifyFn / 2, -secondaryCancelFn / 2, secondaryNotifyFn, secondaryCancelFn), c.clip(), c.translate(-secondaryNotifyFn / 2, -secondaryCancelFn / 2), c.scale(secondaryNotifyFn / a.scene.width, secondaryCancelFn / a.scene.height), this.en(a.scene, c, a.scene.width, a.scene.height, a.B, a.he), c.restore();
        return;
      }
      let secondaryCharOffset = a.shapeType || ".rect",
        je2 = this.Je(a),
        secondaryCleanupFn = (a.cornerRadius || 0) * (je2[0] > 0 ? secondaryNotifyFn / je2[0] : 1),
        secondarySlotIndex = secondaryCharOffset !== ".rect" && secondaryCharOffset !== '';
      if (a.tag === "text") {
        c.save();
        let secondaryByteOffset = a.fillColor || a.color || [1, 1, 1, 1];
        c.fillStyle = typeof secondaryByteOffset === "string" ? secondaryByteOffset : primaryPixelSpan(secondaryByteOffset);
        let secondaryByteCount = this.workHeight / (a.N || this.scene).height,
          secondaryFrameCount = je2[1] > 0 && je2[1] !== 100 ? je2[1] / 18 : 1,
          formatFn = Math.max(1, (a.fontSize || 18) * secondaryByteCount * secondaryFrameCount * 2),
          pendingButtonEl = "Roboto",
          str2 = "normal",
          str3 = "normal";
        if (a.font) {
          let replace = a.font.replace(/&amp;/g, '&'),
            match = replace.match(/name=([^&]+)/);
          if (replace.includes("googlefonts") && match) {
            pendingButtonEl = decodeURIComponent(match[1]);
            if (typeof document < 'u' && typeof document.querySelector == "function" && !document.querySelector("link[data-font=\"" + pendingButtonEl + '\x22]')) {
              let linkEl = document.createElement("link");
              linkEl.rel = "stylesheet", linkEl.dataset.font = pendingButtonEl, linkEl.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(pendingButtonEl).replace(/%20/g, '+') + ":wght@400;500;700&display=swap", document.head.appendChild(linkEl);
            }
          } else if (replace.includes("imported?name=")) {
            let match2 = replace.match(/name=([^&]+)/);
            if (match2) {
              let primaryEntryList = decodeURIComponent(match2[1]),
                replace2 = primaryEntryList.replace(/\.[^/.]+$/, '');
              this.customFonts && (this.customFonts.has(replace2) || this.customFonts.has(primaryEntryList)) ? pendingButtonEl = this.customFonts.get(replace2) || this.customFonts.get(primaryEntryList) : pendingButtonEl = replace2;
            }
          } else {
            let clean = replace.trim();
            if (clean) {
              this.customFonts && this.customFonts.has(clean) ? pendingButtonEl = this.customFonts.get(clean) : pendingButtonEl = clean;
              if (typeof document < 'u' && typeof document.querySelector == "function" && !clean.includes("/") && clean !== "Roboto" && clean !== "sans-serif" && !document.querySelector("link[data-font=\"" + clean + '\x22]')) {
                let linkEl = document.createElement("link");
                linkEl.rel = "stylesheet", linkEl.dataset.font = clean, linkEl.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(clean).replace(/%20/g, '+') + ":wght@300;400;500;600;700;800;900&display=swap", document.head.appendChild(linkEl);
              }
            }
          }
          if (replace.includes("weight=")) {
            let match2 = replace.match(/weight=([^&]+)/);
            match2 && (str2 = match2[1]);
          }
          replace.includes("italic=1") && (str3 = "italic");
        }
        let fxSpacing = a.effects && a.effects.find(e => e.id && e.id.includes("textspacing"));
        let letSpacing = a.letterSpacing !== undefined ? a.letterSpacing : (fxSpacing && fxSpacing.params && fxSpacing.params.letterspacing !== undefined ? parseFloat(fxSpacing.params.letterspacing) : 0);
        let lineMul = a.lineSpacing !== undefined ? a.lineSpacing : (fxSpacing && fxSpacing.params && fxSpacing.params.linespacing !== undefined ? parseFloat(fxSpacing.params.linespacing) : 1);
        if (Number.isNaN(letSpacing)) letSpacing = 0;
        if (Number.isNaN(lineMul) || lineMul <= 0) lineMul = 1;

        c.font = str3 + '\x20' + str2 + '\x20' + formatFn + "px \"" + pendingButtonEl + "\", \"Roboto\", sans-serif";
        if ('letterSpacing' in c && typeof c.letterSpacing === "string") {
          c.letterSpacing = (letSpacing * formatFn) + "px";
        }
        let isJustify = a.align === "justify";
        c.textAlign = isJustify ? "left" : (a.align || "center");
        c.textBaseline = "middle";

        this.applyLayerShadow(c, a);
        let parts = (a.textContent || '').split('\x0a'),
          secondaryRetryCount = formatFn * 1.2 * lineMul,
          secondaryPassIndex = -(parts.length * secondaryRetryCount) / 2 + secondaryRetryCount / 2,
          n = 0;
        a.align === "left" || isJustify ? n = -secondaryNotifyFn / 2 : a.align === "right" && (n = secondaryNotifyFn / 2);
        for (let primaryComputeFn = 0; primaryComputeFn < parts.length; primaryComputeFn++) {
          let lineText = parts[primaryComputeFn];
          if (!lineText) continue;
          let lineY = secondaryPassIndex + primaryComputeFn * secondaryRetryCount;
          if (isJustify && primaryComputeFn < parts.length - 1 && lineText.includes(' ') && secondaryNotifyFn > 0) {
            let words = lineText.split(' ');
            let wordsWidth = 0;
            for (let w of words) wordsWidth += c.measureText(w).width;
            let spaceLeft = secondaryNotifyFn - wordsWidth;
            let spaceWidth = words.length > 1 ? spaceLeft / (words.length - 1) : 0;
            let curX = -secondaryNotifyFn / 2;
            for (let wIdx = 0; wIdx < words.length; wIdx++) {
              c.fillText(words[wIdx], curX, lineY);
              curX += c.measureText(words[wIdx]).width + spaceWidth;
            }
          } else {
            c.fillText(lineText, n, lineY);
          }
          const isStrokeOn = a.strokeEnabled !== undefined ? !!a.strokeEnabled : !!(a.border && a.border.size > 0);
          const sWidth = a.strokeWidth !== undefined ? Number(a.strokeWidth) : (a.border ? Number(a.border.size) : 0);
          if (isStrokeOn && sWidth > 0) {
            c.save();
            c.shadowColor = "rgba(0,0,0,0)";
            c.shadowBlur = 0;
            c.lineWidth = sWidth * (this.workHeight / (a.N || this.scene).height);
            c.strokeStyle = a.strokeColor ? (typeof a.strokeColor === "string" ? a.strokeColor : primaryPixelSpan(a.strokeColor)) : (a.border && a.border.color ? primaryPixelSpan(a.border.color) : "#ffffff");
            c.lineCap = a.strokeCap === "square" ? "square" : a.strokeCap === "butt" ? "butt" : "round";
            c.lineJoin = a.strokeJoin === "bevel" ? "bevel" : a.strokeJoin === "miter" ? "miter" : "round";
            c.strokeText(lineText, n, lineY);
            c.restore();
          }
        }
        c.restore();
        return;
      }
      if (a.path) {
        this.Nt(a, c, this.workHeight / (a.N || this.scene).height);
        return;
      }
      if (a.tag === "drawing") {
        this.zt(c, a);
        return;
      }
      if (a.fillType === "media") {
        let me2 = this.me(a);
        if (me2 && me2.tagName === "VIDEO" && this.mediaMode !== "export") {
          let secondaryByteOffset = a.B !== void 0 ? a.B : 0,
            primaryEntryList = indexMap(a, secondaryByteOffset, me2.duration);
          if (primaryEntryList !== null) {
            let secondaryByteCount = (this.videoDriftMs || 300) / 1000;
            if (Math.abs(me2.currentTime - primaryEntryList) > (this.mediaPlaying ? secondaryByteCount : 0.02)) try {
              me2.currentTime = primaryEntryList;
            } catch {}
            if (this.mediaPlaying && me2.paused && me2.readyState >= 2) try {
              me2.play().catch(() => {});
            } catch {}
          }
        }
        if (!me2) return;
        let vt2 = this.Vt(a, me2, secondaryNotifyFn, secondaryCancelFn, secondarySlotIndex, c);
        if (vt2) return vt2;
        c.save(), this.applyLayerShadow(c, a), secondarySlotIndex && (this.Me(c, a, secondaryNotifyFn, secondaryCancelFn, secondaryCleanupFn), c.clip()), this._t(c, me2, -secondaryNotifyFn / 2, -secondaryCancelFn / 2, secondaryNotifyFn, secondaryCancelFn, a.mediaFillMode, a), c.restore();
        this.drawLayerStroke(c, a, secondaryNotifyFn, secondaryCancelFn, secondaryCleanupFn);
        return;
      }
      if (a.tag === "audio") return;
      if (a.tag === "nullobj") {
        c.save();
        c.strokeStyle = "#00ffa8";
        c.lineWidth = 1.5;
        c.setLineDash([3, 3]);
        c.strokeRect(-26, -26, 52, 52);

        c.setLineDash([]);
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-9, 0); c.lineTo(9, 0);
        c.moveTo(0, -9); c.lineTo(0, 9);
        c.stroke();

        c.fillStyle = "#00ffa8";
        c.font = "bold 10px sans-serif";
        c.textAlign = "center";
        c.fillText(a.label || "Null", 0, 38);
        c.restore();
        return;
      }
      if (a.tag === "camera") {
        if (!this.G) {
          c.save();
          const fov = a.fov || 60;
          const zoom = a.cameraZoom || 400;
          const hw = 26;
          const hh = 18;

          c.fillStyle = "rgba(0, 195, 255, 0.2)";
          c.strokeStyle = "#00c3ff";
          c.lineWidth = 2;
          c.beginPath();
          if (c.roundRect) c.roundRect(-hw, -hh, hw * 2, hh * 2, 4);
          else c.rect(-hw, -hh, hw * 2, hh * 2);
          c.fill();
          c.stroke();

          c.beginPath();
          c.moveTo(hw, -10);
          c.lineTo(hw + 12, -16);
          c.lineTo(hw + 12, 16);
          c.lineTo(hw, 10);
          c.closePath();
          c.fillStyle = "rgba(0, 195, 255, 0.4)";
          c.fill();
          c.stroke();

          c.beginPath();
          c.arc(0, 0, 8, 0, Math.PI * 2);
          c.stroke();

          const halfFovRad = (fov / 2) * Math.PI / 180;
          const frustumLen = Math.min(500, Math.max(80, zoom * 0.6));
          const frustumSpread = frustumLen * Math.tan(halfFovRad);

          c.strokeStyle = "rgba(0, 195, 255, 0.65)";
          c.setLineDash([4, 4]);
          c.lineWidth = 1.5;

          c.beginPath();
          c.moveTo(hw + 12, 0);
          c.lineTo(hw + 12 + frustumLen, -frustumSpread);
          c.moveTo(hw + 12, 0);
          c.lineTo(hw + 12 + frustumLen, frustumSpread);
          c.moveTo(hw + 12 + frustumLen, -frustumSpread);
          c.lineTo(hw + 12 + frustumLen, frustumSpread);
          c.stroke();
          c.setLineDash([]);

          c.fillStyle = "#00c3ff";
          c.font = "bold 11px sans-serif";
          c.textAlign = "center";
          c.fillText(a.label || "Kamera", 0, hh + 15);
          c.restore();
        }
        return;
      }
      let secondaryDeltaMs = -secondaryNotifyFn / 2 + (a.gradient && a.gradient.start[0] || 0) * secondaryNotifyFn,
        secondaryRateVal = -secondaryCancelFn / 2 + (a.gradient && a.gradient.start[1] || 0) * secondaryCancelFn,
        secondaryGainVal = -secondaryNotifyFn / 2 + (a.gradient && a.gradient.end[0] || 1) * secondaryNotifyFn,
        secondaryWidthPx = -secondaryCancelFn / 2 + (a.gradient && a.gradient.end[1] || 0) * secondaryCancelFn;
      if (a.fillType !== "none") {
        if (a.fillType === "gradient" && a.gradient) {
          let secondaryByteOffset = a.gradient,
            secondaryByteCount;
          if (secondaryByteOffset.type === "radial") {
            let secondaryFrameCount = (secondaryByteOffset.start ? secondaryByteOffset.start[0] : 0.5) * secondaryNotifyFn - secondaryNotifyFn / 2,
              secondaryRetryCount = (secondaryByteOffset.start ? secondaryByteOffset.start[1] : 0.5) * secondaryCancelFn - secondaryCancelFn / 2,
              secondaryPassIndex = (secondaryByteOffset.end ? secondaryByteOffset.end[0] : 0.5) * secondaryNotifyFn - secondaryNotifyFn / 2,
              secondaryItemIndex = (secondaryByteOffset.end ? secondaryByteOffset.end[1] : 0.5) * secondaryCancelFn - secondaryCancelFn / 2,
              formatFn = Math.max(0.001, Math.hypot(secondaryPassIndex - secondaryFrameCount, secondaryItemIndex - secondaryRetryCount));
            secondaryByteCount = c.createRadialGradient(secondaryFrameCount, secondaryRetryCount, 0, secondaryFrameCount, secondaryRetryCount, formatFn);
          } else secondaryByteCount = c.createLinearGradient(secondaryDeltaMs, secondaryRateVal, secondaryGainVal, secondaryWidthPx);
          if (secondaryByteOffset.stops && secondaryByteOffset.stops.length > 0) {
            for (let secondaryFrameCount of secondaryByteOffset.stops) secondaryByteCount.addColorStop(Math.max(0, Math.min(1, secondaryFrameCount.t)), primaryPixelSpan(secondaryFrameCount.color));
          } else secondaryByteCount.addColorStop(0, primaryPixelSpan(secondaryByteOffset.startColor)), secondaryByteCount.addColorStop(1, primaryPixelSpan(secondaryByteOffset.endColor));
          c.fillStyle = secondaryByteCount;
        } else c.fillStyle = primaryPixelSpan(a.fillColor);
        c.save(), this.applyLayerShadow(c, a), secondarySlotIndex ? (this.Me(c, a, secondaryNotifyFn, secondaryCancelFn, secondaryCleanupFn), c.fill()) : c.fillRect(-secondaryNotifyFn / 2, -secondaryCancelFn / 2, secondaryNotifyFn, secondaryCancelFn), c.restore();
      }
      this.drawLayerStroke(c, a, secondaryNotifyFn, secondaryCancelFn, secondaryCleanupFn);
    }
    ['se'](a, b) {
      if (a.tn === this.R && a.nn === a.Ae) return a.an;
      let sn = this.sn(a, b);
      return a.tn = this.R, a.nn = a.Ae, a.an = sn, sn;
    }
    ['Je'](a) {
      return a.Fe && a.Ae === this.R ? a.Fe : a.size && a.size.value || [0, 0];
    }
    ['sn'](a, b) {
      if (a.tag === "embedScene" && a.scene) return [a.scene.width, a.scene.height];
      if (a.path) {
        let secondaryCharOffset = a.path.bounds;
        return [Math.max(1, secondaryCharOffset.w), Math.max(1, secondaryCharOffset.h)];
      }
      if (a.tag === "drawing") {
        let primaryEntryList = secondarySiblingEl(a);
        return [Math.max(1, primaryEntryList.w), Math.max(1, primaryEntryList.h)];
      }
      if (a.tag === "text" && a.wrapWidth > 0) {
        let secondaryCharOffset = (a.textContent || '').split('\x0a').length * (a.fontSize || 18) * 1.2;
        return [a.wrapWidth, Math.max(50, secondaryCharOffset)];
      }
      let je2 = this.Je(a),
        secondaryNotifyFn = this.sizeScale || 1,
        secondaryCancelFn = je2[0] > 0 && je2[1] > 0 ? [je2[0] * secondaryNotifyFn, je2[1] * secondaryNotifyFn] : [b.width, b.height];
      return this.mediaScale && this.mediaScale !== 1 && (secondaryCancelFn = [secondaryCancelFn[0] * this.mediaScale, secondaryCancelFn[1] * this.mediaScale]), secondaryCancelFn;
    }
    ['streamBytes'](a, b, c, d, primaryResolveFn) {
      if (!(c > 0) || !(d > 0)) return null;
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = "sub" + this.ae + ':' + (a.id || "scene") + ':',
        secondaryCharOffset = this.F(c, d, secondaryCancelFn, true).a,
        secondaryLabelEl = {
          scene: this.scene,
          sceneTarget: this.sceneTarget,
          surfWidth: this.surfWidth,
          surfHeight: this.surfHeight,
          workWidth: this.workWidth,
          workHeight: this.workHeight,
          padX: this.padX,
          padY: this.padY,
          raster: this.raster,
          rasterCtx: this.rasterCtx,
          cameraActive: this.G,
          cameraMat: this.Ze ? this.Ze : this.Ze = new Float64Array(6),
          level: this.ae,
          subDepth: this.Y
        };
      for (let n = 0; n < 6; n++) secondaryLabelEl.cameraMat[n] = this.k[n];
      let bt2 = this.Bt(c, d);
      this.scene = b, this.sceneTarget = secondaryCharOffset;
      let primaryEntryList = secondaryInputEl(b),
        secondaryCleanupFn = Math.min(c / primaryEntryList.w, d / primaryEntryList.h) || 0;
      this.surfWidth = c, this.surfHeight = d, this.workWidth = primaryEntryList.w * secondaryCleanupFn, this.workHeight = primaryEntryList.h * secondaryCleanupFn, this.padX = (c - this.workWidth) / 2, this.padY = (d - this.workHeight) / 2, this.raster = bt2.canvas, this.rasterCtx = bt2.ctx, this.ae = secondaryLabelEl.level + 1, this.Y = secondaryLabelEl.subDepth + 1;
      try {
        secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryCharOffset.fbo), secondaryNotifyFn.viewport(0, 0, c, d), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
        let secondarySlotIndex = b.bgcolor || [0, 0, 0, 0];
        secondaryNotifyFn.clearColor(secondarySlotIndex[0], secondarySlotIndex[1], secondarySlotIndex[2], secondarySlotIndex[3]), secondaryNotifyFn.clear(secondaryNotifyFn.COLOR_BUFFER_BIT), this.et(primaryResolveFn);
        for (let secondaryDeltaMs of b.layers || []) {
          if (secondaryDeltaMs.hidden || secondaryDeltaMs.re || this.hiddenLayers && this.hiddenLayers.has(secondaryDeltaMs.id)) continue;
          let x = this.X(secondaryDeltaMs, primaryResolveFn);
          x !== null && (this.stats.layers++, this.tt(secondaryDeltaMs, x, (primaryResolveFn - secondaryDeltaMs.startTime) / 1000));
        }
        return secondaryCharOffset;
      } catch (secondarySlotIndex) {
        return this.log("[SCENE] Sub-scene " + (a.id || '') + " gagal dirender ke tekstur: " + String(secondarySlotIndex.message).split('\x0a')[0]), null;
      } finally {
        this.scene = secondaryLabelEl.scene, this.sceneTarget = secondaryLabelEl.sceneTarget, this.surfWidth = secondaryLabelEl.surfWidth, this.surfHeight = secondaryLabelEl.surfHeight, this.workWidth = secondaryLabelEl.workWidth, this.workHeight = secondaryLabelEl.workHeight, this.padX = secondaryLabelEl.padX, this.padY = secondaryLabelEl.padY, this.raster = secondaryLabelEl.raster, this.rasterCtx = secondaryLabelEl.rasterCtx, this.G = secondaryLabelEl.cameraActive;
        for (let n = 0; n < 6; n++) this.k[n] = secondaryLabelEl.cameraMat[n];
        this.ae = secondaryLabelEl.level, this.Y = secondaryLabelEl.subDepth;
      }
    }
    ['en'](a, b, c, d, primaryResolveFn, activeSceneNode) {
      let secondaryNotifyFn = this.workWidth,
        secondaryCancelFn = this.workHeight;
      this.workWidth = c, this.workHeight = d, this.Y++, a.layers.forEach(secondaryCanvasCtx => {
        secondaryCanvasCtx.N = a;
      }), b.save();
      try {
        for (let secondaryCharOffset of a.layers) {
          let secondaryCleanupFn = primaryResolveFn !== void 0 ? primaryResolveFn : 0,
            x = this.X(secondaryCharOffset, secondaryCleanupFn);
          if (x === null) continue;
          let te2 = this.te(secondaryCharOffset, x, secondaryCleanupFn / 1000);
          if (te2.alpha <= 0.002) continue;
          let se2 = this.se(secondaryCharOffset, a),
            secondarySlotIndex = d / a.height;
          b.save(), b.globalAlpha = Math.max(0, Math.min(1, te2.alpha)), b.globalCompositeOperation = cc[pendingErrorList(secondaryCharOffset.blendMode)] || "source-over", this.Ce(b, secondaryCharOffset, te2, secondarySlotIndex, (secondaryCleanupFn - secondaryCharOffset.startTime) / 1000), secondaryCharOffset.B = Math.max(0, secondaryCleanupFn - secondaryCharOffset.startTime), secondaryCharOffset.he = secondaryCharOffset.endTime - secondaryCharOffset.startTime, this.Se(secondaryCharOffset, se2, b), b.restore();
        }
        b.restore();
      } finally {
        this.Y--, this.workWidth = secondaryNotifyFn, this.workHeight = secondaryCancelFn;
      }
    }
    ['nt'](a, b, c, d) {
      let secondaryNotifyFn = this.gl;
      secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, b.tex), secondaryNotifyFn.pixelStorei(secondaryNotifyFn.UNPACK_FLIP_Y_WEBGL, true), secondaryNotifyFn.pixelStorei(secondaryNotifyFn.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true), b.w === a.width && b.h === a.height ? secondaryNotifyFn.texSubImage2D(secondaryNotifyFn.TEXTURE_2D, 0, 0, 0, secondaryNotifyFn.RGBA, secondaryNotifyFn.UNSIGNED_BYTE, a) : secondaryNotifyFn.texImage2D(secondaryNotifyFn.TEXTURE_2D, 0, secondaryNotifyFn.RGBA, secondaryNotifyFn.RGBA, secondaryNotifyFn.UNSIGNED_BYTE, a), secondaryNotifyFn.pixelStorei(secondaryNotifyFn.UNPACK_FLIP_Y_WEBGL, false), secondaryNotifyFn.pixelStorei(secondaryNotifyFn.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false), secondaryNotifyFn.texParameteri(secondaryNotifyFn.TEXTURE_2D, secondaryNotifyFn.TEXTURE_WRAP_S, secondaryNotifyFn.CLAMP_TO_EDGE), secondaryNotifyFn.texParameteri(secondaryNotifyFn.TEXTURE_2D, secondaryNotifyFn.TEXTURE_WRAP_T, secondaryNotifyFn.CLAMP_TO_EDGE), secondaryNotifyFn.texParameteri(secondaryNotifyFn.TEXTURE_2D, secondaryNotifyFn.TEXTURE_MIN_FILTER, secondaryNotifyFn.LINEAR), secondaryNotifyFn.texParameteri(secondaryNotifyFn.TEXTURE_2D, secondaryNotifyFn.TEXTURE_MAG_FILTER, secondaryNotifyFn.LINEAR);
    }
    ['pe'](a, b, c, d, primaryResolveFn, activeSceneNode = 1, pendingInputEl = 1, primaryOptionList = null, primaryFieldList = null) {
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = a.uniforms;
      c = this.workWidth, d = this.workHeight;
      let secondaryCharOffset = this.o.valid ? this.o : null,
        secondaryCleanupFn = secondaryCharOffset ? secondaryCharOffset.sizePx[0] : c,
        secondarySlotIndex = secondaryCharOffset ? secondaryCharOffset.sizePx[1] : d;
      secondaryCancelFn.acLayerSize && secondaryNotifyFn.uniform2f(secondaryCancelFn.acLayerSize, secondaryCleanupFn, secondarySlotIndex), secondaryCancelFn.acScreenSize && secondaryNotifyFn.uniform2f(secondaryCancelFn.acScreenSize, c, d), secondaryCancelFn.acLayerCenter && secondaryNotifyFn.uniform2f(secondaryCancelFn.acLayerCenter, secondaryCharOffset ? secondaryCharOffset.centerPx[0] : c / 2, secondaryCharOffset ? secondaryCharOffset.centerPx[1] : d / 2), secondaryCancelFn.acLayerCenterNorm && secondaryNotifyFn.uniform2f(secondaryCancelFn.acLayerCenterNorm, secondaryCharOffset ? secondaryCharOffset.centerNorm[0] : 0.5, secondaryCharOffset ? secondaryCharOffset.centerNorm[1] : 0.5), secondaryCancelFn.acLayerSizeNorm && secondaryNotifyFn.uniform2f(secondaryCancelFn.acLayerSizeNorm, secondaryCharOffset ? secondaryCharOffset.sizeNorm[0] : 1, secondaryCharOffset ? secondaryCharOffset.sizeNorm[1] : 1), secondaryCancelFn.acLayerPivot && secondaryNotifyFn.uniform2f(secondaryCancelFn.acLayerPivot, 0, 0), secondaryCancelFn.acPreviewSize && secondaryNotifyFn.uniform2f(secondaryCancelFn.acPreviewSize, c, d), secondaryCancelFn.acProjectSize && secondaryNotifyFn.uniform2f(secondaryCancelFn.acProjectSize, c, d), secondaryCancelFn.acPass && secondaryNotifyFn.uniform1i(secondaryCancelFn.acPass, pendingInputEl), secondaryCancelFn.acTime && secondaryNotifyFn.uniform1f(secondaryCancelFn.acTime, b), secondaryCancelFn.acAngularVelocity && secondaryNotifyFn.uniform1f(secondaryCancelFn.acAngularVelocity, primaryResolveFn ? primaryResolveFn.angle : 0), secondaryCancelFn.acVelocity && secondaryNotifyFn.uniform2f(secondaryCancelFn.acVelocity, primaryResolveFn ? primaryResolveFn.x * activeSceneNode : 0, primaryResolveFn ? primaryResolveFn.y * activeSceneNode : 0), secondaryCancelFn.acScaleVelocity && secondaryNotifyFn.uniform1f(secondaryCancelFn.acScaleVelocity, primaryResolveFn ? primaryResolveFn.scale : 0), secondaryCancelFn.acShowGuides && secondaryNotifyFn.uniform1i(secondaryCancelFn.acShowGuides, 0), secondaryCancelFn.acLayerToScreen && secondaryNotifyFn.uniformMatrix4fv(secondaryCancelFn.acLayerToScreen, false, secondaryCharOffset ? secondaryCharOffset.toScreen : ji), secondaryCancelFn.acScreenToLayer && secondaryNotifyFn.uniformMatrix4fv(secondaryCancelFn.acScreenToLayer, false, secondaryCharOffset ? secondaryCharOffset.toLayer : ji);
      let secondaryDeltaMs = primaryFieldList || this.O,
        secondaryRateVal = primaryOptionList || this.O;
      secondaryCancelFn.acCompOrigin && secondaryNotifyFn.uniform2f(secondaryCancelFn.acCompOrigin, this.O.origin[0], this.O.origin[1]), secondaryCancelFn.acCompSize && secondaryNotifyFn.uniform2f(secondaryCancelFn.acCompSize, this.O.size[0], this.O.size[1]), secondaryCancelFn.acOutputOrigin && secondaryNotifyFn.uniform2f(secondaryCancelFn.acOutputOrigin, secondaryDeltaMs.origin[0], secondaryDeltaMs.origin[1]), secondaryCancelFn.acOutputSize && secondaryNotifyFn.uniform2f(secondaryCancelFn.acOutputSize, secondaryDeltaMs.size[0], secondaryDeltaMs.size[1]), secondaryCancelFn.acInputOrigin && secondaryNotifyFn.uniform2f(secondaryCancelFn.acInputOrigin, secondaryRateVal.origin[0], secondaryRateVal.origin[1]), secondaryCancelFn.acInputSize && secondaryNotifyFn.uniform2f(secondaryCancelFn.acInputSize, secondaryRateVal.size[0], secondaryRateVal.size[1]);
    }
    ['Le'](a, b) {
      let secondaryNotifyFn = b.xe || (b.xe = new WeakMap()),
        secondaryOffsetVec = secondaryNotifyFn.get(a);
      if (secondaryOffsetVec) return secondaryOffsetVec;
      let primaryEndMs = [];
      for (let secondaryCancelFn of b.definition.params) {
        let secondaryCharOffset = b.uniformNames.get(secondaryCancelFn.id) || secondaryCancelFn.id,
          find = a.params.find(secondaryCanvasCtx => secondaryCanvasCtx.id === secondaryCancelFn.id);
        if (secondaryCancelFn.type === "texture") {
          primaryEndMs.push({
            id: secondaryCancelFn.id,
            type: "texture",
            comp: secondaryCancelFn.srcType === "comp",
            buffer: secondaryCancelFn.srcType === "buffer",
            uniform: b.uniforms['u_' + secondaryCharOffset + "_texture"] || null,
            sizeUniform: b.uniforms['u_' + secondaryCharOffset + "_size"] || null
          });
          continue;
        }
        primaryEndMs.push({
          id: secondaryCancelFn.id,
          type: secondaryCancelFn.type,
          kind: rc[secondaryCancelFn.type] || null,
          valueType: secondaryCancelFn.valueType,
          loc: b.uniforms[secondaryCharOffset] || null,
          channel: find ? find.channel : null,
          fallback: secondaryCancelFn.defaultValue
        });
      }
      let secondaryLabelEl = {
        entry: b,
        items: primaryEndMs
      };
      return secondaryNotifyFn.set(a, secondaryLabelEl), a.it = null, secondaryLabelEl;
    }
    ['ge'](a, b, c, d, primaryResolveFn, activeSceneNode, pendingInputEl, primaryOptionList) {
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = this.Le(b, a).items,
        secondaryCharOffset = this.ve,
        n = 0;
      for (let secondaryCleanupFn of secondaryCancelFn) {
        if (secondaryCleanupFn.type === "texture") {
          let secondaryWidthPx;
          secondaryCleanupFn.buffer && d.passBuffers && d.passBuffers.has(secondaryCleanupFn.id) ? secondaryWidthPx = d.passBuffers.get(secondaryCleanupFn.id) : secondaryCleanupFn.comp ? secondaryWidthPx = d.comp : secondaryWidthPx = d.input, secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0 + n), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, secondaryWidthPx || this.placeholderTexture), secondaryCleanupFn.uniform && secondaryNotifyFn.uniform1i(secondaryCleanupFn.uniform, n), secondaryCleanupFn.sizeUniform && (secondaryCleanupFn.comp ? secondaryNotifyFn.uniform2f(secondaryCleanupFn.sizeUniform, primaryResolveFn, activeSceneNode) : secondaryNotifyFn.uniform2f(secondaryCleanupFn.sizeUniform, pendingInputEl || primaryResolveFn, primaryOptionList || activeSceneNode)), n++;
          continue;
        }
        let secondarySlotIndex = secondaryCleanupFn.kind,
          secondaryDeltaMs = secondaryCleanupFn.loc;
        if (!secondaryDeltaMs || !secondarySlotIndex) continue;
        let secondaryRateVal = secondaryCleanupFn.channel ? primaryGainVal(secondaryCleanupFn.channel, c, secondaryCharOffset) : secondaryCleanupFn.fallback,
          secondaryGainVal = Array.isArray(secondaryRateVal) ? secondaryRateVal[0] : secondaryRateVal;
        secondarySlotIndex === "float" ? secondaryNotifyFn.uniform1f(secondaryDeltaMs, Number.isFinite(secondaryGainVal) ? secondaryGainVal : 0) : secondarySlotIndex === "bool" ? secondaryNotifyFn.uniform1i(secondaryDeltaMs, secondaryGainVal ? 1 : 0) : secondarySlotIndex === "int" ? secondaryNotifyFn.uniform1i(secondaryDeltaMs, Math.round(Number.isFinite(secondaryGainVal) ? secondaryGainVal : 0)) : secondarySlotIndex === "vec2" ? secondaryNotifyFn.uniform2f(secondaryDeltaMs, secondaryRateVal[0] || 0, secondaryRateVal[1] || 0) : secondarySlotIndex === "vec3" ? secondaryNotifyFn.uniform3f(secondaryDeltaMs, secondaryRateVal[0] || 0, secondaryRateVal[1] || 0, secondaryRateVal[2] || 0) : secondarySlotIndex === "vec4" ? secondaryNotifyFn.uniform4f(secondaryDeltaMs, secondaryRateVal[0] || 0, secondaryRateVal[1] || 0, secondaryRateVal[2] || 0, secondaryRateVal[3] === void 0 ? 1 : secondaryRateVal[3]) : secondarySlotIndex === "mat4" && (secondaryRateVal.length === 16 ? (this.Ie.set(secondaryRateVal), secondaryNotifyFn.uniformMatrix4fv(secondaryDeltaMs, false, this.Ie)) : secondaryNotifyFn.uniformMatrix4fv(secondaryDeltaMs, false, ji));
      }
    }
    ['cn'](a, b, c, d, primaryResolveFn) {
      let secondaryNotifyFn = this.gl;
      secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, a.fbo), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, c.tex);
      let formatFn = Math.max(0, b.x + this.padX),
        lookupMap = Math.max(0, primaryResolveFn - (b.y + this.padY + b.h));
      return secondaryNotifyFn.copyTexSubImage2D(secondaryNotifyFn.TEXTURE_2D, 0, 0, 0, formatFn, lookupMap, b.w, b.h), c;
    }
    ['ln'](a, b, c, d) {
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = this.F(c, d, "fx:placed:", true).a;
      secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryCancelFn.fbo), secondaryNotifyFn.viewport(0, 0, c, d), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND), secondaryNotifyFn.clearColor(0, 0, 0, 0), secondaryNotifyFn.clear(secondaryNotifyFn.COLOR_BUFFER_BIT), secondaryNotifyFn.useProgram(this.blitProgram), this.E(this.blitAttribs);
      let secondaryCharOffset = b.w / c,
        secondaryCleanupFn = b.h / d,
        secondarySlotIndex = b.x + this.padX,
        secondaryDeltaMs = b.y + this.padY,
        secondaryRateVal = (2 * secondarySlotIndex + b.w) / c - 1,
        secondaryGainVal = 1 - (2 * secondaryDeltaMs + b.h) / d;
      return this.I[0] = secondaryCharOffset, this.I[1] = 0, this.I[2] = 0, this.I[3] = 0, this.I[4] = secondaryCleanupFn, this.I[5] = 0, this.I[6] = secondaryRateVal, this.I[7] = secondaryGainVal, this.I[8] = 1, secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, a), this.blitUniforms.u_image && secondaryNotifyFn.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && secondaryNotifyFn.uniform1f(this.blitUniforms.u_alpha, 1), this.blitUniforms.u_transform && secondaryNotifyFn.uniformMatrix3fv(this.blitUniforms.u_transform, false, this.I), secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryCancelFn.tex;
    }
    ['un'](a, b, c, d, primaryResolveFn, activeSceneNode, pendingInputEl, primaryOptionList = null) {
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = this.u,
        secondaryCharOffset = this.i,
        secondaryCleanupFn = !!primaryOptionList && this.effectsEnabled && this.oe(a) > 0,
        f = this.F(d, primaryResolveFn),
        secondarySlotIndex = f.a.tex,
        secondaryDeltaMs = f.b,
        secondaryRateVal = this.scene && this.scene.height ? this.workHeight / this.scene.height : 1;
      if (pendingInputEl && pendingInputEl.at) this.Wt(pendingInputEl.at, pendingInputEl.m, pendingInputEl.w, pendingInputEl.h, f.a, d, primaryResolveFn), this.qt(a, pendingInputEl, f, d, primaryResolveFn);else {
        if (pendingInputEl) try {
          this.sceneFilename(pendingInputEl, f.a, d, primaryResolveFn);
        } catch (secondaryFrameCount) {
          this.Ke(secondaryFrameCount), this.Qt(pendingInputEl), this.nt(this.raster, f.a, d, primaryResolveFn);
        } else this.nt(this.raster, f.a, d, primaryResolveFn);
        const bObj = pendingInputEl && pendingInputEl.m ? pendingInputEl : { m: [1, 0, 0, 1, 0, 0], w: d, h: primaryResolveFn };
        this.qt(a, bObj, f, d, primaryResolveFn);
      }
      if (!secondaryCleanupFn) {
        let secondarySceneNode = secondarySlotIndex;
        if (this.effectsEnabled) {
          secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
          for (let secondaryFrameCount of a.effects) {
            if (secondaryFrameCount.disabled || secondaryFrameCount.hidden === true || secondaryFrameCount.hidden === "true") continue;
            let secondaryOffsetVec = this.programs.get(secondaryFrameCount.id);
            if (!secondaryOffsetVec || !secondaryOffsetVec.programsByGroup) continue;
            let secondaryRetryCount = secondaryOffsetVec.definition;
            if (secondaryCancelFn && !pendingSliderEl(secondaryRetryCount, secondaryCancelFn)) {
              this.W.skipped++;
              continue;
            }
            let secondaryPassIndex = secondaryRetryCount && secondaryRetryCount.passes || [],
              map = new Map(),
              secondaryItemIndex = secondaryFrameCount.be == null ? [secondaryOffsetVec.groupOrder[0]] : secondaryFrameCount.be;
            if (secondaryPassIndex.length > 1) for (let primaryComputeFn = 0; primaryComputeFn < secondaryPassIndex.length; primaryComputeFn++) {
              let secondaryColIndex = secondaryPassIndex[primaryComputeFn],
                secondarySampleCount = secondaryItemIndex[Math.min(primaryComputeFn, secondaryItemIndex.length - 1)],
                secondaryCodecInfo = secondaryOffsetVec.programsByGroup.get(String(secondarySampleCount));
              if (!secondaryCodecInfo) continue;
              let secondaryCommitFn = secondaryColIndex && secondaryColIndex.target ? secondaryColIndex.target : null,
                secondaryPassCount = secondaryCommitFn ? this.F(d, primaryResolveFn, "fx:buf:" + secondaryCommitFn + ':', true).a : secondaryDeltaMs;
              secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryPassCount.fbo), secondaryNotifyFn.viewport(0, 0, d, primaryResolveFn), secondaryCancelFn && secondaryCancelFn.invalidate && this.gl2 && !secondaryCodecInfo.canDiscard && secondaryNotifyFn.invalidateFramebuffer(secondaryNotifyFn.FRAMEBUFFER, Gn), secondaryNotifyFn.useProgram(secondaryCodecInfo.program), this.E(secondaryCodecInfo.attribs), this.pe(secondaryCodecInfo, c, d, primaryResolveFn, activeSceneNode, secondaryRateVal, primaryComputeFn), this.l.input = secondarySlotIndex, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(secondaryCodecInfo, secondaryFrameCount, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
              let secondaryStrideBytes = secondaryCharOffset ? this.le() : null;
              secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryStrideBytes && this.ue(secondaryStrideBytes, secondaryRetryCount), secondaryCharOffset && secondaryCharOffset.passes++, this.stats.passes++, secondaryCommitFn ? map.set(secondaryCommitFn, secondaryPassCount.tex) : (secondarySlotIndex = secondaryDeltaMs.tex, secondaryDeltaMs = secondaryDeltaMs === f.a ? f.b : f.a);
            } else {
              let primaryComputeFn = 0;
              for (let secondaryColIndex of secondaryItemIndex) {
                let secondaryCodecInfo = secondaryOffsetVec.programsByGroup.get(String(secondaryColIndex));
                if (!secondaryCodecInfo) continue;
                let secondarySampleCount = secondaryPassIndex[primaryComputeFn],
                  secondaryCommitFn = secondarySampleCount && secondarySampleCount.target ? secondarySampleCount.target : null,
                  secondaryPassCount = secondaryCommitFn ? this.F(d, primaryResolveFn, "fx:buf:" + secondaryCommitFn + ':', true).a : secondaryDeltaMs;
                secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryPassCount.fbo), secondaryNotifyFn.viewport(0, 0, d, primaryResolveFn), secondaryCancelFn && secondaryCancelFn.invalidate && this.gl2 && !secondaryCodecInfo.canDiscard && secondaryNotifyFn.invalidateFramebuffer(secondaryNotifyFn.FRAMEBUFFER, Gn), secondaryNotifyFn.useProgram(secondaryCodecInfo.program), this.E(secondaryCodecInfo.attribs), this.pe(secondaryCodecInfo, c, d, primaryResolveFn, activeSceneNode, secondaryRateVal, primaryComputeFn), this.l.input = secondarySlotIndex, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(secondaryCodecInfo, secondaryFrameCount, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
                let secondaryStrideBytes = secondaryCharOffset ? this.le() : null;
                secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryStrideBytes && this.ue(secondaryStrideBytes, secondaryRetryCount), secondaryCharOffset && secondaryCharOffset.passes++, this.stats.passes++, primaryComputeFn++, secondaryCommitFn ? map.set(secondaryCommitFn, secondaryPassCount.tex) : (secondarySlotIndex = secondaryDeltaMs.tex, secondaryDeltaMs = secondaryDeltaMs === f.a ? f.b : f.a);
              }
            }
          }
          secondarySceneNode = secondarySlotIndex;
        }
        return {
          texture: secondarySceneNode,
          domain: null,
          expanded: false
        };
      }
      let secondaryGainVal = primaryOptionList.m,
        secondaryWidthPx = primaryOptionList.w,
        secondaryHeightPx = primaryOptionList.h;
      if (!(secondaryWidthPx > 0) || !(secondaryHeightPx > 0)) return {
        texture: secondarySlotIndex,
        domain: null,
        expanded: false
      };
      let primaryEntryList = secondaryOverlayEl(secondaryGainVal, secondaryWidthPx, secondaryHeightPx, this.workWidth, this.workHeight, this.oe(a), this.padX, this.padY);
      if (primaryEntryList.empty) return {
        texture: secondarySlotIndex,
        domain: null,
        expanded: false
      };
      secondaryCancelFn && secondaryCancelFn.bucket && sliderEl(primaryEntryList, secondaryCancelFn.bucket, this.workWidth, this.workHeight, this.padX, this.padY);
      let secondaryByteOffset = secondaryCancelFn && secondaryCancelFn.overdrawCap < 0.5 ? secondaryCancelFn.overdrawCap : 0.5,
        n = 0,
        secondaryByteCount = this.F(primaryEntryList.w, primaryEntryList.h, "fx:src:", true).a;
      this.cn(f.a, primaryEntryList, secondaryByteCount, d, primaryResolveFn), secondarySlotIndex = secondaryByteCount.tex;
      let primaryCharOffset = primaryEntryList;
      secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
      for (let secondaryFrameCount of a.effects) {
        if (secondaryFrameCount.disabled || secondaryFrameCount.hidden === true || secondaryFrameCount.hidden === "true") continue;
        let secondaryOffsetVec = this.programs.get(secondaryFrameCount.id);
        if (!secondaryOffsetVec || !secondaryOffsetVec.programsByGroup) continue;
        let secondaryRetryCount = secondaryOffsetVec.definition;
        if (secondaryCancelFn && !pendingSliderEl(secondaryRetryCount, secondaryCancelFn)) {
          this.W.skipped++;
          continue;
        }
        let secondaryPassIndex = secondaryRetryCount && secondaryRetryCount.overdraw && Number.isFinite(secondaryRetryCount.maxOverdraw) ? Math.max(0, secondaryRetryCount.maxOverdraw) : 0;
        secondaryCancelFn && secondaryPassIndex > secondaryCancelFn.overdrawCap && (secondaryPassIndex = secondaryCancelFn.overdrawCap);
        let formatFn = Math.max(n, secondaryPassIndex),
          lookupMap = Math.max(this.padX, this.workWidth * secondaryByteOffset),
          updateFn = Math.max(this.padY, this.workHeight * secondaryByteOffset),
          primaryColumnEl = secondaryOverlayEl(secondaryGainVal, secondaryWidthPx, secondaryHeightPx, this.workWidth, this.workHeight, formatFn, lookupMap, updateFn);
        secondaryCancelFn && secondaryCancelFn.bucket && sliderEl(primaryColumnEl, secondaryCancelFn.bucket, this.workWidth, this.workHeight, lookupMap, updateFn);
        let f2 = this.F(primaryColumnEl.w, primaryColumnEl.h, "fx:pass:"),
          secondaryItemIndex = secondarySlotIndex === f2.a.tex ? f2.b : f2.a,
          secondaryColIndex = secondaryRetryCount && secondaryRetryCount.passes || [],
          map = new Map(),
          secondarySampleCount = secondaryFrameCount.be == null ? [secondaryOffsetVec.groupOrder[0]] : secondaryFrameCount.be,
          primaryComputeFn = 0;
        if (secondaryColIndex.length > 1) for (let pendingSiblingEl = 0; pendingSiblingEl < secondaryColIndex.length; pendingSiblingEl++) {
          let secondaryCommitFn = secondaryColIndex[pendingSiblingEl],
            secondaryPassCount = secondarySampleCount[Math.min(pendingSiblingEl, secondarySampleCount.length - 1)],
            secondaryCodecInfo = secondaryOffsetVec.programsByGroup.get(String(secondaryPassCount));
          if (!secondaryCodecInfo) continue;
          let secondaryStrideBytes = secondaryCommitFn && secondaryCommitFn.target ? secondaryCommitFn.target : null,
            secondaryLayerCount = secondaryStrideBytes ? this.F(primaryColumnEl.w, primaryColumnEl.h, "fx:buf:" + secondaryStrideBytes + ':', true).a : secondaryItemIndex;
          secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryLayerCount.fbo), secondaryNotifyFn.viewport(0, 0, primaryColumnEl.w, primaryColumnEl.h), secondaryCancelFn && secondaryCancelFn.invalidate && this.gl2 && !secondaryCodecInfo.canDiscard && secondaryNotifyFn.invalidateFramebuffer(secondaryNotifyFn.FRAMEBUFFER, Gn), secondaryNotifyFn.useProgram(secondaryCodecInfo.program), this.E(secondaryCodecInfo.attribs), this.pe(secondaryCodecInfo, c, d, primaryResolveFn, activeSceneNode, secondaryRateVal, pendingSiblingEl, primaryCharOffset, primaryColumnEl), this.l.input = secondarySlotIndex, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(secondaryCodecInfo, secondaryFrameCount, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
          let secondaryDepthLevel = secondaryCharOffset ? this.le() : null;
          secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryDepthLevel && this.ue(secondaryDepthLevel, secondaryRetryCount), secondaryCharOffset && secondaryCharOffset.passes++, this.stats.passes++, secondaryStrideBytes ? map.set(secondaryStrideBytes, secondaryLayerCount.tex) : (secondarySlotIndex = secondaryItemIndex.tex, primaryCharOffset = primaryColumnEl, secondaryItemIndex = secondaryItemIndex === f2.a ? f2.b : f2.a);
        } else {
          let pendingSiblingEl = 0;
          for (let secondaryCommitFn of secondarySampleCount) {
            let secondaryCodecInfo = secondaryOffsetVec.programsByGroup.get(String(secondaryCommitFn));
            if (!secondaryCodecInfo) continue;
            let secondaryPassCount = secondaryColIndex[pendingSiblingEl],
              secondaryStrideBytes = secondaryPassCount && secondaryPassCount.target ? secondaryPassCount.target : null,
              secondaryLayerCount = secondaryStrideBytes ? this.F(primaryColumnEl.w, primaryColumnEl.h, "fx:buf:" + secondaryStrideBytes + ':', true).a : secondaryItemIndex;
            secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, secondaryLayerCount.fbo), secondaryNotifyFn.viewport(0, 0, primaryColumnEl.w, primaryColumnEl.h), secondaryCancelFn && secondaryCancelFn.invalidate && this.gl2 && !secondaryCodecInfo.canDiscard && secondaryNotifyFn.invalidateFramebuffer(secondaryNotifyFn.FRAMEBUFFER, Gn), secondaryNotifyFn.useProgram(secondaryCodecInfo.program), this.E(secondaryCodecInfo.attribs), this.pe(secondaryCodecInfo, c, d, primaryResolveFn, activeSceneNode, secondaryRateVal, pendingSiblingEl, primaryCharOffset, primaryColumnEl), this.l.input = secondarySlotIndex, this.l.comp = this.sceneTarget.tex, this.l.passBuffers = map, this.ge(secondaryCodecInfo, secondaryFrameCount, b, this.l, this.workWidth, this.workHeight, this.o.valid ? this.o.sizePx[0] : this.workWidth, this.o.valid ? this.o.sizePx[1] : this.workHeight);
            let secondaryDepthLevel = secondaryCharOffset ? this.le() : null;
            secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), secondaryDepthLevel && this.ue(secondaryDepthLevel, secondaryRetryCount), secondaryCharOffset && secondaryCharOffset.passes++, this.stats.passes++, pendingSiblingEl++, secondaryStrideBytes ? map.set(secondaryStrideBytes, secondaryLayerCount.tex) : (secondarySlotIndex = secondaryItemIndex.tex, primaryCharOffset = primaryColumnEl, secondaryItemIndex = secondaryItemIndex === f2.a ? f2.b : f2.a);
          }
        }
        n = formatFn;
      }
      return {
        texture: secondarySlotIndex,
        domain: primaryCharOffset,
        expanded: true
      };
    }
    ['dn'](a) {
      return zs[pendingErrorList(a)] || zs.normal;
    }
    ['fn'](a) {
      if (this.ke.has(a)) return this.ke.get(a);
      let secondaryNotifyFn = Vs[a],
        secondaryCancelFn = typeof secondaryNotifyFn == "string" ? secondaryNotifyFn : secondaryNotifyFn ? secondaryNotifyFn.body : null,
        secondaryCharOffset = secondaryNotifyFn && typeof secondaryNotifyFn == "object" && secondaryNotifyFn.header || '',
        secondaryCleanupFn = null;
      if (secondaryCancelFn) {
        let secondarySlotIndex = this.webglVersion >= 2,
          secondaryDeltaMs = secondarySlotIndex ? "#version 300 es\nprecision highp float;\nin vec2 v_texCoord;\nout vec4 acFragColor;\n" : "precision highp float;\nvarying vec2 v_texCoord;\n",
          secondaryRateVal = secondarySlotIndex ? "acFragColor" : "gl_FragColor",
          secondaryGainVal = secondarySlotIndex ? "texture" : "texture2D";
        try {
          let k = this.K(this.de(), secondaryDeltaMs + (secondaryCharOffset ? secondaryCharOffset + '\x0a' : '') + "uniform sampler2D u_image;\nuniform sampler2D u_comp;\nvoid main() {\n vec4 texColor = " + secondaryGainVal + "(u_image, v_texCoord);\n vec4 compColor = " + secondaryGainVal + "(u_comp, v_texCoord);\n vec3 top = texColor.rgb;\n vec3 bot = compColor.rgb * texColor.a;\n" + secondaryCancelFn + '\x0a\x20' + secondaryRateVal + " = vec4(result, texColor.a);\n}\n");
          secondaryCleanupFn = {
            program: k,
            uniforms: this.J(k),
            attribs: this.Z(k)
          };
        } catch (secondaryWidthPx) {
          this.log("[SCENE] Blend " + a + " gagal: " + String(secondaryWidthPx.message).split('\x0a')[0]), secondaryCleanupFn = null;
        }
      }
      return this.ke.set(a, secondaryCleanupFn), secondaryCleanupFn;
    }
    ['mn'](a, b, c, d) {
      let primaryIndexMap = this.fn(b);
      if (!primaryIndexMap) return a;
      let secondaryNotifyFn = this.gl,
        f = this.F(c, d, "blend:");
      return secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, f.a.fbo), secondaryNotifyFn.viewport(0, 0, c, d), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND), secondaryNotifyFn.useProgram(primaryIndexMap.program), this.E(primaryIndexMap.attribs), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, a), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE1), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, this.sceneTarget.tex), primaryIndexMap.uniforms.u_image && secondaryNotifyFn.uniform1i(primaryIndexMap.uniforms.u_image, 0), primaryIndexMap.uniforms.u_comp && secondaryNotifyFn.uniform1i(primaryIndexMap.uniforms.u_comp, 1), secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), this.stats.passes++, secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), f.a.tex;
    }
    ['te'](a, b, c) {
      let secondaryNotifyFn = a.hn;
      if (!secondaryNotifyFn) {
        let primaryEntryList = makeTextState('');
        secondaryNotifyFn = a.hn = {
          el: primaryEntryList,
          loc: primaryEntryList.transform.location,
          scale: primaryEntryList.transform.scale,
          env: {
            time: 0,
            duration: 0,
            frame: 0,
            fps: 30,
            absTime: 0,
            inTime: 0,
            velocity: {
              x: 0,
              y: 0
            },
            scaleVelocity: 0,
            angularVelocity: 0
          },
          vel: {
            x: 0,
            y: 0,
            scale: 0,
            angle: 0
          },
          vec: [0, 0, 0, 0],
          size: [0, 0],
          pivot: {
            x: 0,
            y: 0
          },
          skew: {
            x: 0,
            y: 0
          }
        };
      }
      let secondaryCancelFn = secondaryNotifyFn.el,
        secondaryCharOffset = secondaryNotifyFn.vec;
      secondaryCancelFn.transform.location !== secondaryNotifyFn.loc && (secondaryCancelFn.transform.location = secondaryNotifyFn.loc), secondaryCancelFn.transform.scale !== secondaryNotifyFn.scale && (secondaryCancelFn.transform.scale = secondaryNotifyFn.scale), secondaryCancelFn.transform.pivot !== secondaryNotifyFn.pivot && (secondaryCancelFn.transform.pivot = secondaryNotifyFn.pivot), secondaryCancelFn.transform.skew !== secondaryNotifyFn.skew && (secondaryCancelFn.transform.skew = secondaryNotifyFn.skew), primaryGainVal(a.transform.location, b, secondaryCharOffset), secondaryNotifyFn.loc.x = secondaryCharOffset[0], secondaryNotifyFn.loc.y = secondaryCharOffset[1], secondaryNotifyFn.loc.z = secondaryCharOffset[2], primaryGainVal(a.transform.scale, b, secondaryCharOffset), secondaryNotifyFn.scale.x = secondaryCharOffset[0], secondaryNotifyFn.scale.y = secondaryCharOffset[1], a.transform.pivot ? (primaryGainVal(a.transform.pivot, b, secondaryCharOffset), secondaryNotifyFn.pivot.x = secondaryCharOffset[0], secondaryNotifyFn.pivot.y = secondaryCharOffset[1]) : (secondaryNotifyFn.pivot.x = 0, secondaryNotifyFn.pivot.y = 0), a.transform.skew ? (primaryGainVal(a.transform.skew, b, secondaryCharOffset), secondaryNotifyFn.skew.x = secondaryCharOffset[0], secondaryNotifyFn.skew.y = secondaryCharOffset[1]) : (secondaryNotifyFn.skew.x = 0, secondaryNotifyFn.skew.y = 0), secondaryCancelFn.alpha = build(a.transform.opacity, b), secondaryCancelFn.transform.angle = build(a.transform.rotation, b), a.size ? (primaryGainVal(a.size, b, secondaryNotifyFn.size), a.Fe = secondaryNotifyFn.size) : a.Fe = null, a.Ae = this.R, secondaryCancelFn.shaderGroups && (secondaryCancelFn.shaderGroups = null);
      for (let secondaryCleanupFn of a.effects) {
        let secondaryOffsetVec = this.programs.get(secondaryCleanupFn.id);
        if (!(!secondaryOffsetVec || !secondaryOffsetVec.animator) && !(this.u && !pendingSliderEl(secondaryOffsetVec.definition, this.u))) try {
          let pn2 = this.pn(secondaryOffsetVec, secondaryCleanupFn, b, c),
            secondarySlotIndex = secondaryNotifyFn.env,
            secondaryDeltaMs = this.scene && this.scene.fps || 30;
          secondarySlotIndex.time = b, secondarySlotIndex.duration = (a.endTime - a.startTime) / 1000, secondarySlotIndex.frame = Math.round(c * secondaryDeltaMs), secondarySlotIndex.fps = secondaryDeltaMs, secondarySlotIndex.absTime = c, secondarySlotIndex.inTime = 0;
          let secondaryRateVal = this.scene && this.scene.width || 1,
            secondaryGainVal = this.scene && this.scene.height || 1;
          secondarySlotIndex.velocity.x = secondaryNotifyFn.vel.x / secondaryRateVal, secondarySlotIndex.velocity.y = secondaryNotifyFn.vel.y / secondaryGainVal, secondarySlotIndex.scaleVelocity = secondaryNotifyFn.vel.scale, secondarySlotIndex.angularVelocity = secondaryNotifyFn.vel.angle;
          let secondaryWidthPx = secondaryCancelFn.transform.angle;
          if (secondaryOffsetVec.animator.animate(secondarySlotIndex, secondaryCancelFn, pn2), secondaryCleanupFn.ot === void 0 && (secondaryCleanupFn.ot = secondaryCleanupFn.params.some(secondaryCanvasCtx => secondaryCanvasCtx.id === "rpm")), secondaryCleanupFn.ot && secondaryCancelFn.transform.angle !== secondaryWidthPx) {
            let gn2 = this.gn(secondaryOffsetVec, secondaryCleanupFn, "rpm", b);
            secondaryCancelFn.transform.angle = secondaryWidthPx + gn2 * c;
          }
          secondaryCleanupFn.be = Array.isArray(secondaryCancelFn.shaderGroups) ? secondaryCancelFn.shaderGroups.map(String) : null, secondaryCancelFn.shaderGroups = null;
        } catch (secondarySlotIndex) {
          a.bn || (a.bn = true, this.log("[SCENE] Script " + secondaryCleanupFn.id + " gagal: " + secondarySlotIndex.message));
        }
      }
      return this.yn(a, secondaryNotifyFn, secondaryCancelFn.transform.angle, c), secondaryCancelFn.xn = secondaryNotifyFn.vel, secondaryCancelFn;
    }
    ['yn'](a, b, c, d) {
      let secondaryNotifyFn = b.vel,
        secondaryCancelFn = a.vn || (a.vn = {
          t: NaN,
          x: 0,
          y: 0,
          sx: 0,
          a: 0
        }),
        secondaryCharOffset = a.startTime + d * 1000,
        secondaryCleanupFn = 1000 / (this.scene && this.scene.fps || 30),
        secondarySlotIndex = secondaryCharOffset - secondaryCancelFn.t;
      secondaryCancelFn.t === secondaryCancelFn.t && secondarySlotIndex >= secondaryCleanupFn * 0.25 && secondarySlotIndex <= secondaryCleanupFn * 4 ? (secondaryNotifyFn.x = b.loc.x - secondaryCancelFn.x, secondaryNotifyFn.y = b.loc.y - secondaryCancelFn.y, secondaryNotifyFn.scale = b.scale.x - secondaryCancelFn.sx, secondaryNotifyFn.angle = c - secondaryCancelFn.a) : (secondaryNotifyFn.x = 0, secondaryNotifyFn.y = 0, secondaryNotifyFn.scale = 0, secondaryNotifyFn.angle = 0), secondaryCancelFn.t = secondaryCharOffset, secondaryCancelFn.x = b.loc.x, secondaryCancelFn.y = b.loc.y, secondaryCancelFn.sx = b.scale.x, secondaryCancelFn.a = c;
    }
    ['gn'](a, b, c, d) {
      for (let secondaryNotifyFn of this.Le(b, a).items) if (!(secondaryNotifyFn.id !== c || secondaryNotifyFn.type === "texture")) return secondaryNotifyFn.channel ? primaryGainVal(secondaryNotifyFn.channel, d, this.ve)[0] || 0 : secondaryNotifyFn.fallback;
      return 0;
    }
    ['pn'](a, b, c, d) {
      let secondaryNotifyFn = this.Le(b, a).items,
        secondaryCancelFn = b.it || (b.it = {}),
        secondaryCharOffset = this.ve;
      if (a.st === void 0) {
        let secondarySlotIndex = a.definition && a.definition.script && a.definition.script.code || '';
        a.st = /env\s*\.\s*(time|absTime|duration)/.test(secondarySlotIndex);
      }
      let secondaryCleanupFn = !a.st;
      for (let secondarySlotIndex of secondaryNotifyFn) {
        let secondaryDeltaMs = secondarySlotIndex.type;
        if (secondaryDeltaMs === "texture" || secondaryDeltaMs === "tip") continue;
        let secondaryRateVal = secondarySlotIndex.channel ? primaryGainVal(secondarySlotIndex.channel, c, secondaryCharOffset) : secondarySlotIndex.fallback,
          secondaryGainVal = secondaryCancelFn[secondarySlotIndex.id];
        if (secondaryDeltaMs === "point") (!secondaryGainVal || typeof secondaryGainVal != "object") && (secondaryGainVal = secondaryCancelFn[secondarySlotIndex.id] = {
          x: 0,
          y: 0
        }), secondaryGainVal.x = secondaryRateVal[0], secondaryGainVal.y = secondaryRateVal[1];else {
          if (secondaryDeltaMs === "xyz") (!secondaryGainVal || typeof secondaryGainVal != "object" || secondaryGainVal.z === void 0) && (secondaryGainVal = secondaryCancelFn[secondarySlotIndex.id] = {
            x: 0,
            y: 0,
            z: 0
          }), secondaryGainVal.x = secondaryRateVal[0], secondaryGainVal.y = secondaryRateVal[1], secondaryGainVal.z = secondaryRateVal[2];else {
            if (secondaryDeltaMs === "color") (!secondaryGainVal || typeof secondaryGainVal != "object") && (secondaryGainVal = secondaryCancelFn[secondarySlotIndex.id] = {
              r: 0,
              g: 0,
              b: 0,
              a: 1
            }), secondaryGainVal.r = secondaryRateVal[0], secondaryGainVal.g = secondaryRateVal[1], secondaryGainVal.b = secondaryRateVal[2], secondaryGainVal.a = secondaryRateVal[3] === void 0 ? 1 : secondaryRateVal[3];else {
              if (secondaryDeltaMs === "switch") secondaryCancelFn[secondarySlotIndex.id] = !!secondaryRateVal[0];else {
                let secondaryWidthPx = Array.isArray(secondaryRateVal) ? secondaryRateVal[0] : secondaryRateVal;
                secondarySlotIndex.valueType === 'hz' && secondaryCleanupFn && typeof d == "number" && (secondaryWidthPx = secondaryWidthPx * d), secondaryCancelFn[secondarySlotIndex.id] = secondaryWidthPx;
              }
            }
          }
        }
      }
      return secondaryCancelFn;
    }
    ['kn'](a, b) {
      let primaryEndMs = [a],
        secondaryNotifyFn = a.parentLayer;
      if (!secondaryNotifyFn && a.parentId && this.scene) {
        if (!this.scene.layerById) secondaryFontEntry(this.scene);
        secondaryNotifyFn = this.scene.layerById ? this.scene.layerById.get(a.parentId) : null;
        if (secondaryNotifyFn) a.parentLayer = secondaryNotifyFn;
      }
      let n = 0;
      for (; secondaryNotifyFn && n++ < 16;) {
        primaryEndMs.push(secondaryNotifyFn);
        let next = secondaryNotifyFn.parentLayer;
        if (!next && secondaryNotifyFn.parentId && this.scene && this.scene.layerById) {
          next = this.scene.layerById.get(secondaryNotifyFn.parentId);
          if (next) secondaryNotifyFn.parentLayer = next;
        }
        secondaryNotifyFn = next;
      }
      return primaryEndMs.reverse(), primaryEndMs.length === 1 ? null : primaryEndMs;
    }
    ['runtimeRef'](a, b) {
      let secondaryNotifyFn = a.endTime - a.startTime;
      if (secondaryNotifyFn <= 0) return 0;
      let secondaryCancelFn = (b - a.startTime) / secondaryNotifyFn;
      secondaryCancelFn = secondaryCancelFn < 0 ? 0 : secondaryCancelFn > 1 ? 1 : secondaryCancelFn;
      if (a && a.freezeTime != null) return Math.max(0, Math.min(1, a.freezeTime));
      if (a && a.speedCurve && typeof a.speedCurve.evaluate === "function") {
        secondaryCancelFn = a.speedCurve.evaluate(secondaryCancelFn);
      }
      if (a && a.reversed) secondaryCancelFn = 1 - secondaryCancelFn;
      return secondaryCancelFn;
    }
    ['X'](a, b) {
      if (b < a.startTime || b > a.endTime) return null;
      let secondaryNotifyFn = a.endTime - a.startTime;
      let secondaryCancelFn = secondaryNotifyFn > 0 ? (b - a.startTime) / secondaryNotifyFn : 0;
      if (a && a.freezeTime != null) return Math.max(0, Math.min(1, a.freezeTime));
      if (a && a.speedCurve && typeof a.speedCurve.evaluate === "function") {
        secondaryCancelFn = a.speedCurve.evaluate(secondaryCancelFn);
      }
      if (a && a.reversed) secondaryCancelFn = 1 - secondaryCancelFn;
      return secondaryCancelFn;
    }
    ['tt'](a, b, c) {
      if (a.hidden || a.re) return;
      let secondaryNotifyFn = this.scene,
        te2 = this.te(a, b, c);
      if (Math.max(0, Math.min(1, te2.alpha)) <= 0.002) return;
      let formatFn = Math.max(0, Math.min(1, te2.alpha * this.We(a, c)));
      if (formatFn <= 0.002) return;
      let se2 = this.se(a, secondaryNotifyFn),
        secondaryCancelFn = this.workHeight / secondaryNotifyFn.height,
        secondaryCharOffset = this.rasterCtx;
      secondaryCharOffset.setTransform(1, 0, 0, 1, 0, 0);
      let secondaryCleanupFn = this.surfWidth,
        secondarySlotIndex = this.surfHeight;
      secondaryCharOffset.clearRect(0, 0, secondaryCleanupFn, secondarySlotIndex), secondaryCharOffset.globalCompositeOperation = "source-over", secondaryCharOffset.globalAlpha = 1, secondaryCharOffset.save(), (this.padX || this.padY) && secondaryCharOffset.translate(this.padX, this.padY);
      let en = this.En(this.ae);
      this.Ce(secondaryCharOffset, a, te2, secondaryCancelFn, c);
      if (this.G) {
        let layerMat = we;
        let lz = (te2.loc && te2.loc.z) || 0;
        if (this.activeCamera && this.activeCamera.cameraType !== "orthographic" && lz !== 0) {
          let camZ = this.camZ || 500;
          let dz = Math.max(1, camZ - lz);
          let sz = camZ / dz;
          let cx = this.camLoc ? this.camLoc[0] : (secondaryNotifyFn.width / 2);
          let cy = this.camLoc ? this.camLoc[1] : (secondaryNotifyFn.height / 2);
          layerMat = [
            we[0] * sz,
            we[1] * sz,
            we[2] * sz,
            we[3] * sz,
            cx + (we[4] - cx) * sz,
            cy + (we[5] - cy) * sz
          ];
        }
        commitFn(en, this.k, layerMat);
      } else {
        for (let n = 0; n < 6; n++) en[n] = we[n];
      }
      a.N = secondaryNotifyFn, a.B = Math.max(0, c * 1000), a.he = a.endTime - a.startTime;
      let fe2 = this.fe(a, se2),
        secondaryDeltaMs = fe2[0],
        secondaryRateVal = fe2[1],
        secondaryGainVal = this.oe(a) > 0 ? {
          m: [en[0], en[1], en[2], en[3], en[4], en[5]],
          w: secondaryDeltaMs,
          h: secondaryRateVal
        } : null;
      if (secondaryOverlayEl(en, secondaryDeltaMs, secondaryRateVal, this.workWidth, this.workHeight, this.oe(a), this.padX, this.padY).empty) {
        secondaryCharOffset.restore();
        return;
      }
      let fbApplied = false;
      if (this.G && this.activeCamera && this.activeCamera.focusBlur && this.activeCamera.focusBlur.enabled) {
        let fb = this.activeCamera.focusBlur;
        let lz = (te2.loc && te2.loc.z) || 0;
        let dist = Math.abs((this.camZ || 500) - lz);
        let fDist = fb.distance != null ? fb.distance : 500;
        let dof = fb.depthOfField != null ? fb.depthOfField : 100;
        let pendingButtonEl = fb.strength != null ? fb.strength : 0.5;
        let delta = Math.abs(dist - fDist) - (dof / 2);
        if (delta > 0) {
          let blurPx = Math.min(25, (delta / 100) * pendingButtonEl * 10);
          if (blurPx >= 0.5) {
            secondaryCharOffset.filter = "blur(" + blurPx.toFixed(1) + "px)";
            fbApplied = true;
          }
        }
      }
      let secondaryWidthPx = null;
      if (a.tag === "embedScene" && a.scene) {
        let round = Math.round(secondaryDeltaMs),
          round2 = Math.round(secondaryRateVal),
          lookupMap = Math.max(0, c * 1000),
          rn2 = this.streamBytes(a, a.scene, round, round2, lookupMap);
        if (rn2) {
          let secondaryRetryCount = this.wn || (this.wn = [0, 0, 0, 0, 0, 0]);
          secondaryRetryCount[0] = en[0], secondaryRetryCount[1] = en[1], secondaryRetryCount[2] = en[2], secondaryRetryCount[3] = en[3], secondaryRetryCount[4] = en[4] + this.padX, secondaryRetryCount[5] = en[5] + this.padY, secondaryWidthPx = {
            at: rn2.tex,
            m: secondaryRetryCount,
            w: round,
            h: round2
          };
        } else this.Se(a, se2, secondaryCharOffset);
      } else {
        let secondaryRetryCount = this.i ? performance.now() : 0;
        secondaryWidthPx = this.Se(a, se2, secondaryCharOffset), this.i && (this.i.raster += performance.now() - secondaryRetryCount);
      }
      if (fbApplied) secondaryCharOffset.filter = "none";
      if (this.G && this.activeCamera && this.activeCamera.fog && this.activeCamera.fog.enabled) {
        let fg = this.activeCamera.fog;
        let lz = (te2.loc && te2.loc.z) || 0;
        let dist = Math.abs((this.camZ || 500) - lz);
        let nz = fg.nearZ != null ? fg.nearZ : 0;
        let fz = fg.farZ != null ? fg.farZ : 500;
        if (fz > nz && dist > nz) {
          let factor = Math.max(0, Math.min(1, (dist - nz) / (fz - nz)));
          if (factor > 0.01) {
            secondaryCharOffset.save();
            secondaryCharOffset.globalCompositeOperation = "source-atop";
            let fc = fg.color || [1, 1, 1, 1];
            secondaryCharOffset.fillStyle = "rgba(" + Math.round(fc[0] * 255) + "," + Math.round(fc[1] * 255) + "," + Math.round(fc[2] * 255) + "," + (factor * 0.85).toFixed(3) + ")";
            secondaryCharOffset.fillRect(-secondaryDeltaMs / 2, -secondaryRateVal / 2, secondaryDeltaMs, secondaryRateVal);
            secondaryCharOffset.restore();
          }
        }
      }
      offsetVec(this.o, en, secondaryDeltaMs, secondaryRateVal, this.workWidth, this.workHeight), secondaryCharOffset.restore();
      let secondaryHeightPx = this.i ? performance.now() : 0,
        un = this.un(a, b, c, secondaryCleanupFn, secondarySlotIndex, te2.xn, secondaryWidthPx, secondaryGainVal);
      this.i && (this.i.chain += performance.now() - secondaryHeightPx);
      let secondaryByteOffset = un.texture;
      un.expanded && un.domain && (secondaryByteOffset = this.ln(secondaryByteOffset, un.domain, secondaryCleanupFn, secondarySlotIndex));
      let primaryEntryList = pendingErrorList(a.blendMode),
        secondaryByteCount = Vs[primaryEntryList] ? primaryEntryList : null;
      secondaryByteCount && (secondaryByteOffset = this.mn(secondaryByteOffset, secondaryByteCount, secondaryCleanupFn, secondarySlotIndex));
      let secondaryFrameCount = this.gl;
      secondaryFrameCount.bindFramebuffer(secondaryFrameCount.FRAMEBUFFER, this.sceneTarget.fbo), secondaryFrameCount.viewport(0, 0, secondaryCleanupFn, secondarySlotIndex), secondaryFrameCount.enable(secondaryFrameCount.BLEND);
      let dn = this.dn(secondaryByteCount ? "normal" : a.blendMode);
      secondaryFrameCount.blendFunc(dn[0], dn[1]), secondaryFrameCount.useProgram(this.blitProgram), this.E(this.blitAttribs), secondaryFrameCount.activeTexture(secondaryFrameCount.TEXTURE0), secondaryFrameCount.bindTexture(secondaryFrameCount.TEXTURE_2D, secondaryByteOffset), this.blitUniforms.u_image && secondaryFrameCount.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && secondaryFrameCount.uniform1f(this.blitUniforms.u_alpha, formatFn), this.blitUniforms.u_transform && secondaryFrameCount.uniformMatrix3fv(this.blitUniforms.u_transform, false, ic), secondaryFrameCount.drawArrays(secondaryFrameCount.TRIANGLES, 0, 6), secondaryFrameCount.disable(secondaryFrameCount.BLEND);
    }
    ['Ce'](a, b, c, d, primaryResolveFn) {
      let kn2 = this.kn(b);
      if (!kn2) return this.ct(a, c, d, we), we;
      we[0] = 1, we[1] = 0, we[2] = 0, we[3] = 1, we[4] = 0, we[5] = 0;
      let secondaryNotifyFn = b.startTime + primaryResolveFn * 1000;
      for (let secondaryCancelFn of kn2) {
        let secondaryCharOffset = secondaryCancelFn === b ? c : this.te(secondaryCancelFn, this.runtimeRef(secondaryCancelFn, secondaryNotifyFn), (secondaryNotifyFn - secondaryCancelFn.startTime) / 1000);
        this.ct(a, secondaryCharOffset, d, Xs), commitFn(we, we, Xs);
      }
      return we;
    }
    ['ct'](a, b, c, d) {
      let secondaryNotifyFn = b.transform,
        secondaryCancelFn = secondaryNotifyFn.location.x * c,
        secondaryCharOffset = secondaryNotifyFn.location.y * c,
        secondaryCleanupFn = secondaryNotifyFn.scale.x || 0.0001,
        secondarySlotIndex = secondaryNotifyFn.scale.y || 0.0001,
        secondaryDeltaMs = secondaryNotifyFn.angle * Math.PI / 180,
        cos = Math.cos(secondaryDeltaMs),
        sin = Math.sin(secondaryDeltaMs),
        secondaryRateVal = secondaryNotifyFn.skew && secondaryNotifyFn.skew.x || 0,
        secondaryGainVal = secondaryNotifyFn.skew && secondaryNotifyFn.skew.y || 0,
        secondaryWidthPx = (secondaryNotifyFn.pivot && secondaryNotifyFn.pivot.x || 0) * c,
        secondaryHeightPx = (secondaryNotifyFn.pivot && secondaryNotifyFn.pivot.y || 0) * c;
      if (a.translate(secondaryCancelFn, secondaryCharOffset), secondaryNotifyFn.angle && a.rotate(secondaryDeltaMs), (secondaryRateVal || secondaryGainVal) && a.transform(1, secondaryGainVal, secondaryRateVal, 1, 0, 0), a.scale(secondaryCleanupFn, secondarySlotIndex), (secondaryWidthPx || secondaryHeightPx) && a.translate(-secondaryWidthPx, -secondaryHeightPx), d) {
        let secondaryByteOffset = -secondaryCleanupFn * secondaryWidthPx - secondaryRateVal * secondarySlotIndex * secondaryHeightPx,
          secondaryByteCount = -secondaryGainVal * secondaryCleanupFn * secondaryWidthPx - secondarySlotIndex * secondaryHeightPx;
        d[0] = cos * secondaryCleanupFn - sin * secondaryGainVal * secondaryCleanupFn, d[1] = sin * secondaryCleanupFn + cos * secondaryGainVal * secondaryCleanupFn, d[2] = cos * secondaryRateVal * secondarySlotIndex - sin * secondarySlotIndex, d[3] = sin * secondaryRateVal * secondarySlotIndex + cos * secondarySlotIndex, d[4] = secondaryCancelFn + cos * secondaryByteOffset - sin * secondaryByteCount, d[5] = secondaryCharOffset + sin * secondaryByteOffset + cos * secondaryByteCount;
      }
      return d;
    }
    ['We'](a, b) {
      let secondaryNotifyFn = a.parentLayer;
      if (!secondaryNotifyFn && a.parentId && this.scene) {
        if (!this.scene.layerById) secondaryFontEntry(this.scene);
        secondaryNotifyFn = this.scene.layerById ? this.scene.layerById.get(a.parentId) : null;
        if (secondaryNotifyFn) a.parentLayer = secondaryNotifyFn;
      }
      let n = 1,
        primaryComputeFn = 0;
      for (; secondaryNotifyFn && primaryComputeFn++ < 16;) {
        let secondaryCancelFn = a.startTime + b * 1000,
          te2 = this.te(secondaryNotifyFn, this.runtimeRef(secondaryNotifyFn, secondaryCancelFn), (secondaryCancelFn - secondaryNotifyFn.startTime) / 1000);
        n *= te2.alpha;
        let next = secondaryNotifyFn.parentLayer;
        if (!next && secondaryNotifyFn.parentId && this.scene && this.scene.layerById) {
          next = this.scene.layerById.get(secondaryNotifyFn.parentId);
          if (next) secondaryNotifyFn.parentLayer = next;
        }
        secondaryNotifyFn = next;
      }
      return n;
    }
    ['En'](a) {
      let secondaryNotifyFn = this._e[a];
      return secondaryNotifyFn || (secondaryNotifyFn = this._e[a] = new Float32Array(6)), secondaryNotifyFn;
    }
    ['et'](a) {
      if (this.cameraViewEnabled === false) return this.G = false, this.activeCamera = null, false;
      let secondaryNotifyFn = this.scene,
        primaryEntryList = secondaryTexHandle(secondaryNotifyFn, a);
      if (!primaryEntryList) return this.G = false, this.activeCamera = null, false;
      let secondaryCancelFn = primaryEntryList.camera;
      if (secondaryCancelFn.hidden || (this.hiddenLayers && this.hiddenLayers.has(secondaryCancelFn.id))) {
        return this.G = false, this.activeCamera = null, false;
      }
      let secondaryCharOffset = secondaryCancelFn.endTime - secondaryCancelFn.startTime,
        secondaryCleanupFn = secondaryCharOffset > 0 ? (a - secondaryCancelFn.startTime) / secondaryCharOffset : 0;
      secondaryCleanupFn < 0 ? secondaryCleanupFn = 0 : secondaryCleanupFn > 1 && (secondaryCleanupFn = 1);
      let primaryColumnEl = primaryGainVal(secondaryCancelFn.transform.location, secondaryCleanupFn, this.ht),
        secondarySlotIndex = secondaryCancelFn.fov > 0 ? secondaryCancelFn.fov : 60,
        formatFn = Math.max(0.001, Math.abs(primaryColumnEl[2])),
        secondaryDeltaMs = secondaryCancelFn.cameraType === "orthographic"
          ? (secondaryCancelFn.cameraZoom > 0 ? (secondaryCancelFn.cameraZoom / 500) : 1)
          : (secondaryNotifyFn.height / 2 / Math.tan(secondarySlotIndex * Math.PI / 360) / formatFn),
        secondaryRateVal = this.workHeight / secondaryNotifyFn.height;
      let camScale = secondaryCancelFn.transform && secondaryCancelFn.transform.scale ? primaryGainVal(secondaryCancelFn.transform.scale, secondaryCleanupFn, this.ht) : [1, 1];
      secondaryDeltaMs *= (camScale[0] || 1);
      let camRot = (build(secondaryCancelFn.transform.rotation, secondaryCleanupFn) || 0) * Math.PI / 180;
      let cCos = Math.cos(-camRot) * secondaryDeltaMs,
        cSin = Math.sin(-camRot) * secondaryDeltaMs;
      this.k[0] = cCos;
      this.k[1] = cSin;
      this.k[2] = -cSin;
      this.k[3] = cCos;
      let ox = secondaryNotifyFn.width / 2,
        oy = secondaryNotifyFn.height / 2,
        cx = primaryColumnEl[0],
        cy = primaryColumnEl[1];
      this.k[4] = (ox - (cx * cCos - cy * cSin)) * secondaryRateVal;
      this.k[5] = (oy - (cx * cSin + cy * cCos)) * secondaryRateVal;
      this.G = true;
      this.activeCamera = secondaryCancelFn;
      this.camZ = formatFn;
      this.camLoc = [cx, cy, formatFn];
      this.camFov = secondarySlotIndex;
      return true;
    }
    ["renderAt"](a) {
      if (!this.scene) return;
      let secondaryNotifyFn = this.gl,
        secondaryCancelFn = this.i ? performance.now() : 0;
      this.i && this.xt(), this.R++, this.workWidth = this.baseWidth, this.workHeight = this.baseHeight, this.Mt(), this.timeMs = a, this.stats = {
        layers: 0,
        passes: 0,
        videoUploads: 0,
        videoReuses: 0,
        videoPasses: 0,
        videoAudioOnly: 0
      }, this.sceneTarget = this.F(this.surfWidth, this.surfHeight, "scene:", true).a, secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, this.sceneTarget.fbo), secondaryNotifyFn.viewport(0, 0, this.surfWidth, this.surfHeight), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND);
      let secondaryCharOffset = this.scene.bgcolor;
      secondaryNotifyFn.clearColor(secondaryCharOffset[0], secondaryCharOffset[1], secondaryCharOffset[2], secondaryCharOffset[3]), secondaryNotifyFn.clear(secondaryNotifyFn.COLOR_BUFFER_BIT), this.et(a);
      for (let secondarySlotIndex of this.scene.layers) {
        if (this.hiddenLayers && this.hiddenLayers.has(secondarySlotIndex.id)) continue;
        let x = this.X(secondarySlotIndex, a);
        x !== null && (this.stats.layers++, this.tt(secondarySlotIndex, x, (a - secondarySlotIndex.startTime) / 1000));
      }
      this.defaultExpConfig(a), this.De(), secondaryNotifyFn.bindFramebuffer(secondaryNotifyFn.FRAMEBUFFER, null), secondaryNotifyFn.viewport(0, 0, this.workWidth, this.workHeight), secondaryNotifyFn.disable(secondaryNotifyFn.BLEND), secondaryNotifyFn.useProgram(this.blitProgram), this.E(this.blitAttribs), secondaryNotifyFn.activeTexture(secondaryNotifyFn.TEXTURE0), secondaryNotifyFn.bindTexture(secondaryNotifyFn.TEXTURE_2D, this.sceneTarget.tex), this.blitUniforms.u_image && secondaryNotifyFn.uniform1i(this.blitUniforms.u_image, 0), this.blitUniforms.u_alpha && secondaryNotifyFn.uniform1f(this.blitUniforms.u_alpha, 1);
      let secondaryCleanupFn = this.pt;
      secondaryCleanupFn[0] = this.surfWidth / this.workWidth, secondaryCleanupFn[1] = 0, secondaryCleanupFn[2] = 0, secondaryCleanupFn[3] = 0, secondaryCleanupFn[4] = this.surfHeight / this.workHeight, secondaryCleanupFn[5] = 0, secondaryCleanupFn[6] = 0, secondaryCleanupFn[7] = 0, secondaryCleanupFn[8] = 1, this.blitUniforms.u_transform && secondaryNotifyFn.uniformMatrix3fv(this.blitUniforms.u_transform, false, secondaryCleanupFn), secondaryNotifyFn.drawArrays(secondaryNotifyFn.TRIANGLES, 0, 6), this.i && (this.i.frame += performance.now() - secondaryCancelFn, this.i.frames++), this.debugMode && this.Tn(a);
    }
    ['Tn'](a) {
      if (!this.scene || !this.scene.layers) return;
      let secondaryNotifyFn = this.debugCanvas;
      if (!secondaryNotifyFn || !this.canvas.getBoundingClientRect) return;
      let getBoundingClientRect = (secondaryNotifyFn.parentElement || secondaryNotifyFn).getBoundingClientRect(),
        getBoundingClientRect2 = this.canvas.getBoundingClientRect();
      if (!getBoundingClientRect.width || !getBoundingClientRect2.width || !this.scene.height) return;
      let formatFn = Math.max(1, Math.min(3, typeof window < 'u' && window.devicePixelRatio || 1)),
        round = Math.round(getBoundingClientRect.width * formatFn),
        round2 = Math.round(getBoundingClientRect.height * formatFn);
      (secondaryNotifyFn.width !== round || secondaryNotifyFn.height !== round2) && (secondaryNotifyFn.width = round, secondaryNotifyFn.height = round2);
      let ctx = secondaryNotifyFn.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0), ctx.clearRect(0, 0, secondaryNotifyFn.width, secondaryNotifyFn.height), ctx.save(), ctx.scale(formatFn, formatFn);
      let secondaryCancelFn = getBoundingClientRect2.height / this.scene.height;
      ctx.translate(getBoundingClientRect2.left - getBoundingClientRect.left, getBoundingClientRect2.top - getBoundingClientRect.top), ctx.save(), ctx.strokeStyle = "rgba(255,255,255,0.55)", ctx.lineWidth = 1, ctx.setLineDash([6, 4]), ctx.strokeRect(0, 0, getBoundingClientRect2.width, getBoundingClientRect2.height), ctx.restore();
      let primaryIndexMap = secondaryCanvasCtx => secondaryCanvasCtx,
        primaryStateMap = (secondaryCanvasCtx, b) => {
          if (!(!secondaryCanvasCtx || !secondaryCanvasCtx.layers)) for (let secondaryCharOffset of secondaryCanvasCtx.layers) {
            if (secondaryCharOffset.hidden || secondaryCharOffset.re || this.hiddenLayers && this.hiddenLayers.has(secondaryCharOffset.id)) continue;
            let secondaryCleanupFn = a - b,
              x = this.X(secondaryCharOffset, secondaryCleanupFn);
            if (x === null) continue;
            if (secondaryCharOffset.tag === "embedScene" && secondaryCharOffset.scene) {
              primaryStateMap(secondaryCharOffset.scene, b + (secondaryCharOffset.startTime || 0));
              continue;
            }
            let secondarySlotIndex = (secondaryCleanupFn - secondaryCharOffset.startTime) / 1000,
              te2 = this.te(secondaryCharOffset, x, secondarySlotIndex);
            if (Math.max(0, Math.min(1, te2.alpha)) <= 0.002) continue;
            ctx.save(), this.Ce(ctx, secondaryCharOffset, te2, secondaryCancelFn, secondarySlotIndex);
            let se2 = this.se(secondaryCharOffset, secondaryCanvasCtx),
              secondaryDeltaMs = se2[0] * secondaryCancelFn,
              secondaryRateVal = se2[1] * secondaryCancelFn,
              secondaryGainVal = this.debugSelectedLayerId != null && (secondaryCharOffset.id === this.debugSelectedLayerId || String(secondaryCharOffset.id) === String(this.debugSelectedLayerId));
            ctx.strokeStyle = secondaryGainVal ? "#ff3333" : "#00ff44", ctx.lineWidth = primaryIndexMap(secondaryGainVal ? 2.5 : 1.2), ctx.beginPath(), ctx.rect(-secondaryDeltaMs / 2, -secondaryRateVal / 2, secondaryDeltaMs, secondaryRateVal), ctx.stroke(), ctx.restore();
          }
        };
      primaryStateMap(this.scene, 0), ctx.restore();
    }
  },
  Qi = null,
  hc = 6;
function primarySceneNode() {
  return Qi || (Qi = import("https://cdn.jsdelivr.net/npm/mediabunny@1.55.6/+esm")), Qi;
}
var Ji = class secondaryNotifyFn {
    constructor({
      fps: a
    }, b) {
      this.mb = b, this.output = new b.Output({
        format: new b.Mp4OutputFormat(),
        target: new b.BufferTarget()
      }), this.fps = a, this.videoSource = null, this.audioSource = null, this.U = Promise.resolve(), this.ne = null, this.lt = 0, this.ut = 0, this.dt = 0, this.ft = 0;
    }
    static async ["create"]({
      fps: a
    }) {
      let secondaryCancelFn = await primarySceneNode();
      return new secondaryNotifyFn({
        fps: a
      }, secondaryCancelFn);
    }
    ["addVideoTrack"]() {
      this.videoSource = new this.mb.EncodedVideoPacketSource("avc"), this.output.addVideoTrack(this.videoSource, {
        frameRate: this.fps
      });
    }
    ["addAudioTrack"]() {
      this.audioSource = new this.mb.EncodedAudioPacketSource("aac"), this.output.addAudioTrack(this.audioSource);
    }
    async ["start"]() {
      await this.output.start();
    }
    ["queueFrame"](a, b) {
      this.lt++, this.dt += a.byteLength;
      let fromEncodedChunk = this.mb.EncodedPacket.fromEncodedChunk(a);
      return this.U = this.U.then(() => this.videoSource.add(fromEncodedChunk, b)).catch(secondaryCanvasCtx => {
        this.ne || (this.ne = secondaryCanvasCtx);
      }), this.U;
    }
    ["queueAudioPacket"](a, b) {
      this.ut++, this.ft += a.byteLength;
      let fromEncodedChunk = this.mb.EncodedPacket.fromEncodedChunk(a);
      return this.U = this.U.then(() => this.audioSource.add(fromEncodedChunk, b)).catch(secondaryCanvasCtx => {
        this.ne || (this.ne = secondaryCanvasCtx);
      }), this.U;
    }
    get ["frameCount"]() {
      return this.lt;
    }
    get ["audioCount"]() {
      return this.ut;
    }
    get ["hasAudio"]() {
      return !!this.audioSource;
    }
    get ["byteLength"]() {
      return this.dt;
    }
    get ["audioByteLength"]() {
      return this.ft;
    }
    async ["drain"]() {
      if (await this.U, this.ne) throw this.ne;
    }
    ["cancel"]() {
      this.U = this.U.catch(() => {});
      try {
        if (this.output && typeof this.output.cancel == "function") return this.output.cancel();
      } catch {}
      return Promise.resolve();
    }
    async ["finish"]() {
      return await this.drain(), await this.output.finalize(), this.output.target.buffer;
    }
  },
  pc = [{
    id: "h264",
    codec: "avc1.640033"
  }, {
    id: "h264",
    codec: "avc1.64002A"
  }, {
    id: "h264",
    codec: "avc1.4D0028"
  }, {
    id: "h264",
    codec: "avc1.42E01F"
  }];
function secondarySelectEl() {
  return {
    webcodecs: typeof globalThis.VideoEncoder == "function" && typeof globalThis.VideoFrame == "function",
    mediaRecorder: typeof globalThis.MediaRecorder == "function",
    audioEncoder: typeof globalThis.AudioEncoder == "function" && typeof globalThis.AudioData == "function" && typeof globalThis.OfflineAudioContext == "function"
  };
}
async function secondaryResolveFn({
  width: a,
  height: secondaryCanvasCtx,
  bitrate: primaryFrameTime,
  fps: a4
}) {
  for (let secondaryNotifyFn of pc) {
    let secondaryLabelEl = {
      codec: secondaryNotifyFn.codec,
      width: a,
      height: secondaryCanvasCtx,
      bitrate: primaryFrameTime,
      framerate: a4,
      latencyMode: "realtime",
      hardwareAcceleration: "prefer-hardware",
      avc: {
        format: "avc"
      }
    };
    try {
      let secondaryCancelFn = await VideoEncoder.isConfigSupported(secondaryLabelEl);
      if (secondaryCancelFn && secondaryCancelFn.supported) return {
        ...secondaryNotifyFn,
        config: secondaryLabelEl
      };
    } catch {}
  }
  return null;
}
async function secondaryRowEl({
  sampleRate: a = Ft,
  bitrate: secondaryCanvasCtx = 128000,
  channels: primaryFrameTime = 2
} = {}) {
  if (typeof globalThis.AudioEncoder != "function") return {
    ok: false,
    reason: "AudioEncoder tidak ada di browser ini"
  };
  let primaryCommitFn = [a, 48000, 44100, 32000, 24000, 22050, 16000].filter((a4, b, c) => c.indexOf(a4) === b);
  for (let secondaryNotifyFn of primaryCommitFn) for (let secondaryCancelFn of [primaryFrameTime, 2, 1].filter((a4, b, c) => c.indexOf(a4) === b)) {
    let secondaryLabelEl = {
      codec: "mp4a.40.2",
      sampleRate: secondaryNotifyFn,
      numberOfChannels: secondaryCancelFn,
      bitrate: Math.round(secondaryCanvasCtx),
      aac: {
        format: "aac"
      }
    };
    try {
      let secondaryCharOffset = await AudioEncoder.isConfigSupported(secondaryLabelEl);
      if (secondaryCharOffset && secondaryCharOffset.supported) return {
        ok: true,
        config: secondaryCharOffset.config || secondaryLabelEl,
        sampleRate: secondaryNotifyFn,
        channels: secondaryCancelFn
      };
    } catch {}
  }
  return {
    ok: false,
    reason: "AudioEncoder menolak AAC di semua kombinasi sample rate / channel"
  };
}
async function primaryParamEntry({
  width: a = 0,
  height: secondaryCanvasCtx = 0,
  bitrate: primaryFrameTime = 6000000,
  fps: a4 = 30,
  needAudio: a5 = false
} = {}) {
  let primaryEntryList = secondarySelectEl(),
    secondaryLabelEl = {
      mode: "none",
      video: {
        ok: false,
        codec: null,
        reason: ''
      },
      audio: {
        ok: !a5,
        needed: !!a5,
        reason: ''
      },
      reason: ''
    };
  if (primaryEntryList.webcodecs) {
    let secondaryNotifyFn = await secondaryResolveFn({
      width: a,
      height: secondaryCanvasCtx,
      bitrate: primaryFrameTime,
      fps: a4
    });
    secondaryNotifyFn ? (secondaryLabelEl.mode = "webcodecs", secondaryLabelEl.video = {
      ok: true,
      codec: secondaryNotifyFn.id,
      config: secondaryNotifyFn.config
    }) : secondaryLabelEl.video = {
      ok: false,
      codec: null,
      reason: "tidak ada profil H.264 yang didukung encoder perangkat ini"
    };
  } else secondaryLabelEl.video = {
    ok: false,
    codec: null,
    reason: "WebCodecs (VideoEncoder/VideoFrame) tidak ada"
  };
  if (a5) {
    if (!primaryEntryList.audioEncoder) secondaryLabelEl.audio = {
      ok: false,
      needed: true,
      reason: "WebCodecs audio (AudioEncoder/AudioData/OfflineAudioContext) tidak ada"
    };else {
      let secondaryNotifyFn = await secondaryRowEl({
        bitrate: 128000
      });
      secondaryLabelEl.audio = secondaryNotifyFn.ok ? {
        ok: true,
        needed: true,
        config: secondaryNotifyFn.config,
        sampleRate: secondaryNotifyFn.sampleRate,
        channels: secondaryNotifyFn.channels
      } : {
        ok: false,
        needed: true,
        reason: secondaryNotifyFn.reason
      };
    }
  }
  return secondaryLabelEl.audioRequestedButUnavailable = a5 && !secondaryLabelEl.audio.ok, secondaryLabelEl.video.ok ? secondaryLabelEl.mode = "webcodecs" : primaryEntryList.mediaRecorder ? secondaryLabelEl.mode = "mediarecorder" : secondaryLabelEl.mode = "none", secondaryLabelEl.mode === "none" && (secondaryLabelEl.reason = secondaryLabelEl.video.reason || "tidak ada jalur ekspor video yang didukung browser ini"), secondaryLabelEl;
}
var jn = a => new Promise(secondaryCanvasCtx => setTimeout(secondaryCanvasCtx, a)),
  Ft = 48000;
async function secondaryShaderProg(a, b, c = () => {}, {
  quick: d = false
} = {}) {
  let secondaryNotifyFn = await fetch(b);
  if (!secondaryNotifyFn.ok) throw new Error("gagal memuat audio: HTTP " + secondaryNotifyFn.status);
  let secondaryCancelFn = await secondaryNotifyFn.arrayBuffer();
  c({
    phase: "audio",
    stage: "decode",
    bytes: secondaryCancelFn.byteLength
  });
  {
    let uint8Array = new Uint8Array(secondaryCancelFn.slice(0, 12)),
      join3 = Array.from(uint8Array).map(secondaryCanvasCtx => secondaryCanvasCtx >= 32 && secondaryCanvasCtx < 127 ? String.fromCharCode(secondaryCanvasCtx) : '.').join('');
    c({
      phase: "audio",
      stage: "fallback",
      message: "sumber " + String(b).slice(-60) + " | " + (secondaryNotifyFn.headers.get("content-type") || '?') + " | " + secondaryCancelFn.byteLength + " B | header \"" + join3 + '\x22'
    });
  }
  let secondaryCharOffset;
  try {
    secondaryCharOffset = await a.decodeAudioData(secondaryCancelFn.slice(0));
  } catch (secondaryCleanupFn) {
    c({
      phase: "audio",
      stage: "fallback",
      message: "decodeAudioData gagal, coba demux Mediabunny: " + String(secondaryCleanupFn && secondaryCleanupFn.message || secondaryCleanupFn)
    });
    let secondarySlotIndex = await primarySceneNode(),
      secondaryDeltaMs = await new secondarySlotIndex.Input({
        source: new secondarySlotIndex.BlobSource(new Blob([secondaryCancelFn])),
        formats: secondarySlotIndex.ALL_FORMATS
      }).getPrimaryAudioTrack();
    if (!secondaryDeltaMs) throw new Error("file ini tidak punya track audio");
    if (d) {
      if (typeof secondaryDeltaMs.canDecode == "function" && !(await secondaryDeltaMs.canDecode())) throw new Error("codec audio \"" + (secondaryDeltaMs.codec || '?') + "\" tidak didukung decoder perangkat ini (" + String(secondaryCleanupFn && secondaryCleanupFn.message || secondaryCleanupFn) + ')');
      let secondaryGainVal = new secondarySlotIndex.AudioBufferSink(secondaryDeltaMs);
      for await (let secondaryWidthPx of secondaryGainVal.buffers()) if (secondaryWidthPx && secondaryWidthPx.buffer) break;
      return null;
    }
    let secondaryRateVal = new secondarySlotIndex.AudioBufferSink(secondaryDeltaMs),
      primaryEndMs = [],
      n = 0,
      primaryComputeFn = 0,
      pendingSiblingEl = 0;
    for await (let secondaryGainVal of secondaryRateVal.buffers()) {
      let secondaryWidthPx = secondaryGainVal.buffer;
      primaryComputeFn || (primaryComputeFn = secondaryWidthPx.sampleRate, pendingSiblingEl = secondaryWidthPx.numberOfChannels), primaryEndMs.push(secondaryWidthPx), n += secondaryWidthPx.length;
    }
    if (!n) throw new Error("track audio kosong");
    secondaryCharOffset = a.createBuffer(pendingSiblingEl, n, primaryComputeFn);
    let pendingPanelEl = 0;
    for (let secondaryGainVal of primaryEndMs) {
      for (let secondaryColorRgba = 0; secondaryColorRgba < pendingSiblingEl; secondaryColorRgba++) secondaryCharOffset.copyToChannel(secondaryGainVal.getChannelData(Math.min(secondaryColorRgba, secondaryGainVal.numberOfChannels - 1)), secondaryColorRgba, pendingPanelEl);
      pendingPanelEl += secondaryGainVal.length;
    }
  }
  return secondaryCharOffset;
}
var na = new Map(),
  ea = 0,
  gc = 96 * 1024 * 1024;
function errorList() {
  na.clear(), ea = 0;
}
async function primaryRowIndex(a, {
  sampleRate: b = Ft,
  onProgress: activeLayerItem = () => {},
  isCancelled: secondaryLineOffset = () => false
} = {}) {
  let secondaryLabelEl = {
      ok: [],
      failed: []
    },
    map = new Map(),
    primaryCommitFn = (a || []).filter(secondaryCanvasCtx => secondaryCanvasCtx && secondaryCanvasCtx.url);
  if (typeof globalThis.OfflineAudioContext != "function") {
    for (let secondaryNotifyFn of primaryCommitFn) secondaryLabelEl.failed.push({
      url: secondaryNotifyFn.url,
      label: secondaryNotifyFn.label || "audio",
      reason: "OfflineAudioContext tidak ada di browser ini"
    });
    return secondaryLabelEl;
  }
  let offlineAudioContext = new OfflineAudioContext(2, 1, b),
    n = 0;
  for (let secondaryNotifyFn of primaryCommitFn) {
    if (secondaryLineOffset()) break;
    n++;
    let secondaryCancelFn = secondaryNotifyFn.label || "audio";
    if (map.has(secondaryNotifyFn.url)) {
      let secondaryOffsetVec = map.get(secondaryNotifyFn.url);
      (secondaryOffsetVec.error ? secondaryLabelEl.failed : secondaryLabelEl.ok).push(secondaryOffsetVec.error ? {
        url: secondaryNotifyFn.url,
        label: secondaryCancelFn,
        reason: secondaryOffsetVec.error
      } : {
        url: secondaryNotifyFn.url,
        label: secondaryCancelFn
      });
      continue;
    }
    let now = performance.now(),
      primaryIndexMap = () => activeLayerItem({
        phase: "audio",
        stage: "preflight",
        message: "Memeriksa audio " + n + '/' + primaryCommitFn.length + ':\x20' + secondaryCancelFn + '\x20(' + Math.round((performance.now() - now) / 1000) + " dtk)"
      });
    primaryIndexMap();
    let primaryEntryList = setInterval(primaryIndexMap, 1000);
    try {
      let secondaryCharOffset = await secondaryShaderProg(offlineAudioContext, secondaryNotifyFn.url, () => {}, {
        quick: true
      });
      if (secondaryCharOffset) {
        let secondaryCleanupFn = secondaryCharOffset.length * secondaryCharOffset.numberOfChannels * 4;
        ea + secondaryCleanupFn <= gc && (na.set(secondaryNotifyFn.url, secondaryCharOffset), ea += secondaryCleanupFn);
      }
      map.set(secondaryNotifyFn.url, {}), secondaryLabelEl.ok.push({
        url: secondaryNotifyFn.url,
        label: secondaryCancelFn
      });
    } catch (secondaryCharOffset) {
      let primaryColumnEl = String(secondaryCharOffset && secondaryCharOffset.message || secondaryCharOffset);
      map.set(secondaryNotifyFn.url, {
        error: primaryColumnEl
      }), secondaryLabelEl.failed.push({
        url: secondaryNotifyFn.url,
        label: secondaryCancelFn,
        reason: primaryColumnEl
      });
    } finally {
      clearInterval(primaryEntryList);
    }
  }
  return secondaryLabelEl;
}
async function smoothstep({
  url: a,
  tracks: primaryFrameTime = null,
  startMs: a4 = 0,
  endMs: secondaryCanvasCtx,
  rate: a5 = 1,
  offsetMs: a6 = 0,
  inTimeMs: a7 = 0,
  sampleRate: a8 = Ft,
  channels: a9 = 2,
  onProgress: a10 = () => {}
}) {
  if (typeof globalThis.OfflineAudioContext != "function") throw new Error("OfflineAudioContext tidak ada di browser ini");
  let formatFn = Math.max(0, (secondaryCanvasCtx - a4) / 1000),
    lookupMap = Math.max(1, Math.round(formatFn * a8)),
    offlineAudioContext = new OfflineAudioContext(a9, lookupMap, a8),
    primaryIndexMap = a11 => Math.max(0.0625, Math.min(4, Number(a11) || 1)),
    map = new Map(),
    primaryStateMap = async a11 => {
      if (map.has(a11)) return map.get(a11);
      let secondaryCharOffset = na.get(a11) || (await secondaryShaderProg(offlineAudioContext, a11, a10));
      return map.set(a11, secondaryCharOffset), secondaryCharOffset;
    },
    primaryHandlerFn = (a11, b) => {
      if (!a11 || !a11.length) return 1;
      if (b <= a11[0][0]) return a11[0][1];
      for (let primaryComputeFn = 1; primaryComputeFn < a11.length; primaryComputeFn++) if (b <= a11[primaryComputeFn][0]) {
        let [secondaryCharOffset, secondaryCleanupFn] = a11[primaryComputeFn - 1],
          [secondarySlotIndex, secondaryDeltaMs] = a11[primaryComputeFn],
          secondaryRateVal = secondarySlotIndex === secondaryCharOffset ? 0 : (b - secondaryCharOffset) / (secondarySlotIndex - secondaryCharOffset);
        return secondaryCleanupFn + (secondaryDeltaMs - secondaryCleanupFn) * secondaryRateVal;
      }
      return a11[a11.length - 1][1];
    },
    secondaryNotifyFn = Array.isArray(primaryFrameTime) && primaryFrameTime.length ? primaryFrameTime : [{
      url: a,
      rate: a5,
      offsetMs: a6,
      inTimeMs: a7,
      layerStartMs: 0,
      layerEndMs: secondaryCanvasCtx,
      speed: 1
    }],
    n = 0,
    primaryEndMs = [];
  for (let secondaryCharOffset of secondaryNotifyFn) {
    if (!secondaryCharOffset || !secondaryCharOffset.url) continue;
    let secondaryCleanupFn;
    try {
      secondaryCleanupFn = await primaryStateMap(secondaryCharOffset.url);
    } catch (secondaryByteCount) {
      primaryEndMs.push(String(secondaryByteCount && secondaryByteCount.message || secondaryByteCount)), a10({
        phase: "audio",
        stage: "skip",
        url: secondaryCharOffset.url,
        message: "track dilewati: " + String(secondaryByteCount && secondaryByteCount.message || secondaryByteCount)
      });
      continue;
    }
    let primaryEntryList = primaryIndexMap((secondaryCharOffset.speed || 1) * (secondaryCharOffset.rate != null ? secondaryCharOffset.rate : a5)),
      secondarySlotIndex = Number.isFinite(secondaryCharOffset.layerStartMs) ? secondaryCharOffset.layerStartMs : a4,
      secondaryDeltaMs = Number.isFinite(secondaryCharOffset.layerEndMs) ? secondaryCharOffset.layerEndMs : secondaryCanvasCtx,
      secondaryRateVal = Number(secondaryCharOffset.offsetMs != null ? secondaryCharOffset.offsetMs : a6) || 0,
      updateFn = Math.max(0, Number(secondaryCharOffset.inTimeMs) || 0),
      stateMap = Math.max(a4, secondarySlotIndex),
      min = Math.min(secondaryCanvasCtx, secondaryDeltaMs);
    if (min <= stateMap) continue;
    let filterFn = stateMap,
      secondaryGainVal = updateFn + (filterFn - secondaryRateVal - secondarySlotIndex) * primaryEntryList;
    if (secondaryGainVal < 0 && (filterFn += -secondaryGainVal / primaryEntryList, secondaryGainVal = 0), filterFn >= min) continue;
    let secondaryWidthPx = (filterFn - a4) / 1000,
      createBufferSource = offlineAudioContext.createBufferSource();
    createBufferSource.buffer = secondaryCleanupFn, createBufferSource.playbackRate.value = primaryEntryList;
    let createGain = offlineAudioContext.createGain();
    createBufferSource.connect(createGain), createGain.connect(offlineAudioContext.destination);
    let secondaryHeightPx = Array.isArray(secondaryCharOffset.gainPoints) && secondaryCharOffset.gainPoints.length ? secondaryCharOffset.gainPoints : [[0, 1], [1, 1]],
      secondaryByteOffset = secondaryDeltaMs > secondarySlotIndex ? secondaryDeltaMs - secondarySlotIndex : 1,
      primaryComputeFn = 32;
    for (let pendingSiblingEl = 0; pendingSiblingEl <= primaryComputeFn; pendingSiblingEl++) {
      let secondaryByteCount = filterFn + (min - filterFn) * (pendingSiblingEl / primaryComputeFn),
        min2 = Math.min(1, Math.max(0, (secondaryByteCount - secondarySlotIndex) / secondaryByteOffset));
      createGain.gain.setValueAtTime(Math.max(0, Math.min(1, primaryHandlerFn(secondaryHeightPx, min2))), secondaryWidthPx + (secondaryByteCount - filterFn) / 1000);
    }
    createBufferSource.start(secondaryWidthPx, secondaryGainVal / 1000), createBufferSource.stop(secondaryWidthPx + (min - filterFn) / 1000 + 0.001), n++, a10({
      phase: "audio",
      stage: "info",
      message: "track " + String(secondaryCharOffset.url).slice(-40) + ':\x20' + secondaryCleanupFn.duration.toFixed(2) + "s, " + secondaryCleanupFn.numberOfChannels + "ch, layer " + (secondarySlotIndex / 1000).toFixed(1) + '-' + (secondaryDeltaMs / 1000).toFixed(1) + "s, mulai sumber " + (secondaryGainVal / 1000).toFixed(2) + "s, speed " + primaryEntryList + ", gain@mulai " + primaryHandlerFn(secondaryHeightPx, Math.min(1, Math.max(0, (filterFn - secondarySlotIndex) / secondaryByteOffset))).toFixed(2)
    });
  }
  if (!n) throw new Error("tidak ada audio yang bisa dicampur" + (primaryEndMs.length ? ':\x20' + primaryEndMs[0] : " (semua track di luar rentang ekspor)"));
  a10({
    phase: "audio",
    stage: "render",
    frames: lookupMap,
    decoded: map.size
  });
  let secondaryCancelFn = await offlineAudioContext.startRendering();
  {
    let primaryComputeFn = 0;
    for (let pendingSiblingEl = 0; pendingSiblingEl < secondaryCancelFn.numberOfChannels; pendingSiblingEl++) {
      let getChannelData = secondaryCancelFn.getChannelData(pendingSiblingEl);
      for (let pendingPanelEl = 0; pendingPanelEl < getChannelData.length; pendingPanelEl += 7) {
        let abs = Math.abs(getChannelData[pendingPanelEl]);
        abs > primaryComputeFn && (primaryComputeFn = abs);
      }
    }
    a10({
      phase: "audio",
      stage: "info",
      message: "hasil campuran: " + n + " track, puncak amplitudo " + primaryComputeFn.toFixed(3) + (primaryComputeFn < 0.001 ? " (SENYAP)" : '')
    });
  }
  return secondaryCancelFn;
}
async function secondaryHeaderEl({
  url: a,
  tracks: primaryFrameTime = null,
  startMs: a4 = 0,
  endMs: secondaryCanvasCtx,
  rate: a5 = 1,
  offsetMs: a6 = 0,
  inTimeMs: a7 = 0,
  sampleRate: a8 = Ft,
  bitrate: a9 = 128000,
  onProgress: a10 = () => {}
}) {
  if (typeof globalThis.AudioEncoder != "function" || typeof globalThis.AudioData != "function") throw new Error("WebCodecs audio (AudioEncoder) tidak ada di browser ini");
  let n = 2,
    formatFn = Math.max(0, (secondaryCanvasCtx - a4) / 1000),
    secondaryNotifyFn = await smoothstep({
      url: a,
      tracks: primaryFrameTime,
      startMs: a4,
      endMs: secondaryCanvasCtx,
      rate: a5,
      offsetMs: a6,
      inTimeMs: a7,
      sampleRate: a8,
      channels: n,
      onProgress: a10
    }),
    secondaryCancelFn = await secondaryRowEl({
      sampleRate: a8,
      bitrate: a9,
      channels: n
    });
  if (!secondaryCancelFn || !secondaryCancelFn.ok) throw new Error("AudioEncoder menolak AAC di semua kombinasi sample rate / channel.");
  let secondaryCharOffset = secondaryCancelFn.sampleRate,
    secondaryCleanupFn = secondaryCancelFn.channels,
    primaryCharOffset = secondaryNotifyFn;
  if (secondaryCharOffset !== a8 || secondaryCleanupFn !== n) {
    let offlineAudioContext = new OfflineAudioContext(secondaryCleanupFn, Math.round(formatFn * secondaryCharOffset), secondaryCharOffset),
      createBufferSource = offlineAudioContext.createBufferSource();
    createBufferSource.buffer = secondaryNotifyFn, createBufferSource.connect(offlineAudioContext.destination), createBufferSource.start(0), primaryCharOffset = await offlineAudioContext.startRendering();
  }
  let secondarySceneNode = secondaryCharOffset,
    secondaryParamEntry = secondaryCleanupFn,
    primaryEndMs = [],
    secondarySlotIndex = null,
    audioEncoder = new AudioEncoder({
      output: (a11, b) => {
        primaryEndMs.push({
          chunk: a11,
          metadata: b
        });
      },
      error: a11 => {
        secondarySlotIndex = a11;
      }
    });
  audioEncoder.configure(secondaryCancelFn.config || {
    codec: "mp4a.40.2",
    sampleRate: secondarySceneNode,
    numberOfChannels: secondaryParamEntry,
    bitrate: Math.round(a9),
    aac: {
      format: "aac"
    }
  });
  let lookupMap = Math.max(1024, Math.round(secondarySceneNode / 12)),
    primaryCleanupFn = [];
  for (let primaryComputeFn = 0; primaryComputeFn < secondaryParamEntry; primaryComputeFn++) primaryCleanupFn.push(primaryCharOffset.getChannelData(primaryComputeFn));
  try {
    for (let primaryComputeFn = 0; primaryComputeFn < primaryCharOffset.length; primaryComputeFn += lookupMap) {
      if (secondarySlotIndex) throw secondarySlotIndex;
      let min = Math.min(lookupMap, primaryCharOffset.length - primaryComputeFn),
        float32Array = new Float32Array(min * secondaryParamEntry);
      for (let pendingSiblingEl = 0; pendingSiblingEl < secondaryParamEntry; pendingSiblingEl++) float32Array.set(primaryCleanupFn[pendingSiblingEl].subarray(primaryComputeFn, primaryComputeFn + min), pendingSiblingEl * min);
      let audioData = new AudioData({
        format: "f32-planar",
        sampleRate: secondarySceneNode,
        numberOfFrames: min,
        numberOfChannels: secondaryParamEntry,
        timestamp: Math.round(primaryComputeFn / secondarySceneNode * 1000000),
        data: float32Array
      });
      for (audioEncoder.encode(audioData), audioData.close(); audioEncoder.encodeQueueSize > 32;) if (await jn(2), secondarySlotIndex) throw secondarySlotIndex;
      primaryComputeFn / lookupMap % 25 === 0 && a10({
        phase: "audio",
        stage: "encode",
        frames: primaryComputeFn + min,
        total: primaryCharOffset.length,
        packets: primaryEndMs.length
      });
    }
    await audioEncoder.flush();
  } finally {
    try {
      audioEncoder.close();
    } catch {}
  }
  if (secondarySlotIndex) throw secondarySlotIndex;
  if (!primaryEndMs.length) throw new Error("encoder AAC tidak menghasilkan paket audio");
  return {
    packets: primaryEndMs,
    sampleRate: secondarySceneNode,
    channels: secondaryParamEntry,
    seconds: formatFn
  };
}
function secondaryPreviewEl(a, b, c) {
  if (typeof document > 'u' || !document.createElement) return {
    canvas: c,
    ctx: null
  };
  let canvasEl = document.createElement("canvas");
  canvasEl.width = a, canvasEl.height = b;
  let ctx = canvasEl.getContext('2d');
  return !ctx || typeof ctx.drawImage != "function" ? {
    canvas: c,
    ctx: null
  } : {
    canvas: canvasEl,
    ctx: ctx
  };
}
function targetRect(a, b, c, d) {
  return a.ctx && a.ctx.drawImage(b, 0, 0, c, d), a.canvas;
}
function primaryBlendSpec(a) {
  return a ? a.cancelled || a.name === "AbortError" || a.name === "CancelledError" ? "cancelled" : a.audioFailure ? "audio" : a.codecFailure ? "codec" : a.muxFailure ? "mux" : a.ffmpegFailure ? "ffmpeg" : a.renderFailure ? "renderer" : "unknown" : "unknown";
}
function pendingEntryList(a, {
  audioRequested: b = false
} = {}) {
  switch (primaryBlendSpec(a)) {
    case "audio":
    case "codec":
    case "mux":
      return true;
    default:
      return false;
  }
}
function primaryByteOffset(a) {
  if (a && typeof a == "object" && !a.codecFailure && !a.audioFailure && !a.muxFailure) try {
    a.codecFailure = true;
  } catch {}
  return a;
}
async function primaryStatusEl({
  canvas: a,
  renderFrame: secondaryCanvasCtx,
  prepareFrame: a4 = null,
  startMs: a5 = 0,
  endMs: primaryFrameTime,
  fps: a6 = 30,
  bitrate: a7 = 6000000,
  onProgress: a8 = () => {},
  isCancelled: a9 = () => false,
  keyFrameEverySec: a10 = 2,
  audio: a11 = null
}) {
  let secondaryNotifyFn = a.width - a.width % 2,
    secondaryCancelFn = a.height - a.height % 2,
    secondaryCharOffset = 1000 / a6,
    formatFn = Math.max(1, Math.round((primaryFrameTime - a5) / secondaryCharOffset) + 1),
    primaryEntryList = secondarySelectEl(),
    primaryColumnEl = secondaryPreviewEl(secondaryNotifyFn, secondaryCancelFn, a),
    secondaryCleanupFn = !!(a11 && (a11.url || Array.isArray(a11.tracks) && a11.tracks.length)),
    now = performance.now(),
    primaryIndexMap = a12 => a8({
      total: formatFn,
      elapsedMs: performance.now() - now,
      ...a12
    });
  if (!primaryEntryList.webcodecs) {
    if (secondaryCleanupFn) throw new Error("Ekspor audio butuh WebCodecs (VideoEncoder + AudioEncoder). Browser ini tidak punya WebCodecs, dan mode MediaRecorder tidak bisa menyertakan audio. Pilih ekspor video saja, atau pakai browser yang mendukung WebCodecs.");
    primaryIndexMap({
      phase: "prepare",
      stage: "fallback",
      message: "WebCodecs tidak ada: memakai MediaRecorder (real-time, tanpa audio)"
    });
    let secondaryByteCount = await primaryColorRgba({
      canvas: a,
      snapshot: primaryColumnEl,
      renderFrame: secondaryCanvasCtx,
      startMs: a5,
      intervalMs: secondaryCharOffset,
      totalFrames: formatFn,
      fps: a6,
      report: primaryIndexMap,
      isCancelled: a9
    });
    return secondaryByteCount.status = secondaryByteCount.cancelled ? "cancelled" : "success", secondaryByteCount.audio = null, primaryIndexMap({
      phase: "selesai",
      ...secondaryByteCount,
      bytes: secondaryByteCount.blob.size
    }), secondaryByteCount;
  }
  let secondarySlotIndex = await secondaryResolveFn({
    width: secondaryNotifyFn,
    height: secondaryCancelFn,
    bitrate: a7,
    fps: a6
  });
  if (!secondarySlotIndex) {
    let error = new Error("Tidak ada codec video (H.264) yang didukung encoder browser ini.");
    throw error.codecFailure = true, error;
  }
  a8({
    phase: "mulai",
    total: formatFn,
    codec: secondarySlotIndex.id,
    width: secondaryNotifyFn,
    height: secondaryCancelFn,
    bitrate: a7,
    fps: a6
  });
  let secondaryDeltaMs = null,
    secondaryRateVal = null;
  if (secondaryCleanupFn) {
    primaryIndexMap({
      phase: "audio",
      stage: "prepare"
    });
    try {
      secondaryDeltaMs = await secondaryHeaderEl({
        url: a11.url,
        tracks: a11.tracks || null,
        startMs: a5,
        endMs: primaryFrameTime,
        rate: a11.rate,
        offsetMs: a11.offsetMs,
        inTimeMs: a11.inTimeMs || 0,
        sampleRate: a11.sampleRate || Ft,
        bitrate: a11.bitrate || 128000,
        onProgress: a12 => primaryIndexMap(a12)
      });
    } catch (secondaryByteCount) {
      primaryIndexMap({
        phase: "audio",
        stage: "gagal",
        message: secondaryByteCount.message
      });
      let error = new Error("Ekspor dibatalkan: track audio diminta tapi gagal disiapkan (" + secondaryByteCount.message + ').');
      throw error.audioFailure = true, error;
    }
  }
  primaryIndexMap({
    phase: "mux",
    stage: "open"
  });
  let secondaryGainVal = await Ji.create({
    fps: a6
  });
  if (secondaryGainVal.addVideoTrack(), secondaryDeltaMs && secondaryGainVal.addAudioTrack(), await secondaryGainVal.start(), secondaryDeltaMs) {
    for (let secondaryByteCount of secondaryDeltaMs.packets) await secondaryGainVal.queueAudioPacket(secondaryByteCount.chunk, secondaryByteCount.metadata);
    secondaryRateVal = {
      packets: secondaryDeltaMs.packets.length,
      sampleRate: secondaryDeltaMs.sampleRate,
      channels: secondaryDeltaMs.channels,
      seconds: secondaryDeltaMs.seconds,
      bytes: secondaryGainVal.audioByteLength
    }, primaryIndexMap({
      phase: "audio",
      stage: 'ok',
      ...secondaryRateVal
    });
  }
  let secondaryWidthPx = null,
    map = new Map(),
    secondaryLabelEl = {
      outputCount: 0,
      totalLatency: 0,
      minLatency: 1 / 0,
      maxLatency: 0,
      maxQueue: 0
    },
    videoEncoder = new VideoEncoder({
      output: (a12, b) => {
        let secondaryOffsetVec = map.get(a12.timestamp);
        if (secondaryOffsetVec !== void 0) {
          let secondaryByteCount = performance.now() - secondaryOffsetVec;
          map.delete(a12.timestamp), secondaryLabelEl.outputCount++, secondaryLabelEl.totalLatency += secondaryByteCount, secondaryLabelEl.minLatency = Math.min(secondaryLabelEl.minLatency, secondaryByteCount), secondaryLabelEl.maxLatency = Math.max(secondaryLabelEl.maxLatency, secondaryByteCount);
        }
        secondaryGainVal.queueFrame(a12, b);
      },
      error: a12 => {
        secondaryWidthPx = a12;
      }
    });
  try {
    videoEncoder.configure(secondarySlotIndex.config);
  } catch (secondaryByteCount) {
    try {
      videoEncoder.close();
    } catch {}
    let error = new Error("VideoEncoder menolak konfigurasi " + secondarySlotIndex.id + '\x20' + secondaryNotifyFn + 'x' + secondaryCancelFn + ':\x20' + secondaryByteCount.message);
    throw error.codecFailure = true, error;
  }
  let lookupMap = Math.max(1, Math.round(a6 * a10)),
    primaryEndMs = [],
    secondaryHeightPx = 1 / 0,
    n = 0,
    siblingEl = false,
    secondaryStatusEl = {
      prepare: 0,
      render: 0,
      encode: 0,
      queue: 0
    };
  try {
    for (let primaryComputeFn = 0; primaryComputeFn < formatFn; primaryComputeFn++) {
      if (a9()) {
        siblingEl = true;
        break;
      }
      if (secondaryWidthPx) throw primaryByteOffset(secondaryWidthPx);
      let now2 = performance.now(),
        secondaryByteCount = a5 + primaryComputeFn * secondaryCharOffset;
      a4 && (await a4(secondaryByteCount));
      let now3 = performance.now();
      secondaryCanvasCtx(secondaryByteCount);
      let now4 = performance.now(),
        videoFrame = new VideoFrame(targetRect(primaryColumnEl, a, secondaryNotifyFn, secondaryCancelFn), {
          timestamp: Math.round(primaryComputeFn * secondaryCharOffset * 1000),
          duration: Math.round(secondaryCharOffset * 1000)
        });
      map.set(videoFrame.timestamp, performance.now()), videoEncoder.encode(videoFrame, {
        keyFrame: primaryComputeFn % lookupMap === 0
      }), secondaryLabelEl.maxQueue = Math.max(secondaryLabelEl.maxQueue, videoEncoder.encodeQueueSize), videoFrame.close();
      let now5 = performance.now();
      for (; videoEncoder.encodeQueueSize > hc;) if (await jn(2), secondaryWidthPx) throw primaryByteOffset(secondaryWidthPx);
      let now6 = performance.now();
      secondaryStatusEl.prepare += now3 - now2, secondaryStatusEl.render += now4 - now3, secondaryStatusEl.encode += now5 - now4, secondaryStatusEl.queue += now6 - now5;
      let secondaryFrameCount = performance.now() - now2;
      primaryEndMs.push(secondaryFrameCount), primaryEndMs.length > 60 && primaryEndMs.shift(), secondaryHeightPx = Math.min(secondaryHeightPx, secondaryFrameCount), n = Math.max(n, secondaryFrameCount);
      let secondaryRetryCount = primaryEndMs.reduce((a12, b) => a12 + b, 0) / primaryEndMs.length;
      primaryIndexMap({
        phase: "render",
        frame: primaryComputeFn + 1,
        msPerFrame: secondaryFrameCount,
        avgMs: secondaryRetryCount,
        minMs: secondaryHeightPx,
        maxMs: n,
        renderFps: 1000 / secondaryRetryCount,
        etaMs: secondaryRetryCount * (formatFn - primaryComputeFn - 1),
        encodedBytes: secondaryGainVal.byteLength
      }), await jn(0);
    }
    if (!siblingEl) {
      primaryIndexMap({
        phase: "encode",
        stage: "flush",
        frame: secondaryGainVal.frameCount,
        encodedBytes: secondaryGainVal.byteLength
      });
      try {
        await videoEncoder.flush();
      } catch (secondaryFrameCount) {
        throw primaryByteOffset(secondaryFrameCount);
      }
      let secondaryByteCount = secondaryLabelEl.outputCount ? secondaryLabelEl.totalLatency / secondaryLabelEl.outputCount : 0;
      console.log("[VideoEncoder]", {
        outputCount: secondaryLabelEl.outputCount,
        avgLatencyMs: Math.round(secondaryByteCount * 10) / 10,
        minLatencyMs: Math.round(secondaryLabelEl.minLatency * 10) / 10,
        maxLatencyMs: Math.round(secondaryLabelEl.maxLatency * 10) / 10,
        maxQueue: secondaryLabelEl.maxQueue
      });
    }
  } catch (secondaryByteCount) {
    try {
      secondaryGainVal.cancel();
    } catch {}
    throw secondaryByteCount;
  } finally {
    try {
      videoEncoder.close();
    } catch {}
  }
  if (siblingEl) {
    try {
      secondaryGainVal.cancel();
    } catch {}
    let secondaryDockEl = {
      status: "cancelled",
      cancelled: true,
      blob: null,
      codec: secondarySlotIndex.id,
      width: secondaryNotifyFn,
      height: secondaryCancelFn,
      fps: a6,
      frames: secondaryGainVal.frameCount,
      mode: "webcodecs",
      audio: null
    };
    return primaryIndexMap({
      phase: "batal",
      ...secondaryDockEl
    }), secondaryDockEl;
  }
  primaryIndexMap({
    phase: "finalize"
  });
  let secondaryByteOffset;
  try {
    secondaryByteOffset = await secondaryGainVal.finish();
  } catch (secondaryByteCount) {
    let secondaryFrameCount = secondaryByteCount && typeof secondaryByteCount == "object" ? secondaryByteCount : new Error(String(secondaryByteCount));
    throw secondaryFrameCount.muxFailure = true, secondaryFrameCount;
  }
  let secondaryColumnEl = {
    status: "success",
    cancelled: false,
    blob: new Blob([secondaryByteOffset], {
      type: "video/mp4"
    }),
    codec: secondarySlotIndex.id,
    width: secondaryNotifyFn,
    height: secondaryCancelFn,
    fps: a6,
    frames: secondaryGainVal.frameCount,
    mode: "webcodecs",
    bitrate: a7,
    audio: secondaryRateVal,
    audioError: null,
    profile: Object.fromEntries(Object.entries(secondaryStatusEl).map(([a12, a13]) => [a12, a13 / Math.max(1, secondaryGainVal.frameCount)]))
  };
  return primaryIndexMap({
    phase: "selesai",
    ...secondaryColumnEl,
    bytes: secondaryColumnEl.blob.size
  }), secondaryColumnEl;
}
function secondaryFooterEl(a, b, c) {
  return {
    url: a.url,
    tracks: a.tracks || null,
    startMs: b,
    endMs: c,
    rate: a.rate,
    offsetMs: a.offsetMs,
    inTimeMs: a.inTimeMs || 0,
    sampleRate: a.sampleRate || Ft,
    channels: 2
  };
}
async function primaryHeaderEl(a = {}) {
  let {
      onProgress: primaryCharOffset = () => {},
      isCancelled: secondarySceneNode = () => false,
      audio: secondaryParamEntry = null,
      forceFFmpeg: primarySampleCount = false,
      codec: primaryByteCount = "h264"
    } = a,
    secondaryNotifyFn = !!(secondaryParamEntry && (secondaryParamEntry.url || Array.isArray(secondaryParamEntry.tracks) && secondaryParamEntry.tracks.length));
  if (primarySampleCount) console.warn("[Export] Falling back to FFmpeg WASM" + (secondaryNotifyFn ? " (audio requested)" : '')), primaryCharOffset({
    phase: "fallback",
    stage: "select",
    message: secondaryNotifyFn ? "WebCodecs audio failed" : "WebCodecs video tidak dipakai"
  }), primaryCharOffset({
    phase: "fallback",
    stage: "fallback-select",
    message: "Menggunakan FFmpeg WASM (software encode, bisa lambat) sebagai fallback audio/video."
  });else try {
    return await primaryStatusEl(a);
  } catch (secondaryCancelFn) {
    let primaryEntryList = primaryBlendSpec(secondaryCancelFn);
    if (primaryEntryList === "cancelled" || secondarySceneNode() || !pendingEntryList(secondaryCancelFn, {
      audioRequested: secondaryNotifyFn
    })) throw secondaryCancelFn;
    if (console.warn("[Export] WebCodecs " + (primaryEntryList === "audio" ? "audio" : "codec") + " failed: " + secondaryCancelFn.message), console.warn("[Export] Falling back to FFmpeg WASM"), primaryCharOffset({
      phase: "fallback",
      stage: "select",
      message: ((primaryEntryList === "audio" ? "WebCodecs audio failed" : "WebCodecs video codec failed") + ':\x20' + (secondaryCancelFn.message || '')).trim()
    }), primaryEntryList === "audio" && secondaryNotifyFn) {
      let secondaryCharOffset = await secondaryParseFn(a);
      if (secondaryCharOffset) return secondaryCharOffset;
    }
    primaryCharOffset({
      phase: "fallback",
      stage: "fallback-select",
      message: "Menggunakan FFmpeg WASM (software encode, bisa lambat) sebagai fallback audio/video."
    });
  }
  return exportFramesFFmpeg(a, {
    audioRequested: secondaryNotifyFn,
    codec: primaryByteCount
  });
}
async function secondaryParseFn(a) {
  let {
    onProgress: secondarySceneNode = () => {},
    isCancelled: secondaryParamEntry = () => false,
    audio: primarySampleCount = null,
    startMs: primaryByteCount = 0,
    endMs: primaryCharOffset
  } = a;
  secondarySceneNode({
    phase: "fallback",
    stage: "hybrid",
    message: "Menyiapkan audio (mode cepat)…"
  });
  let secondaryNotifyFn;
  try {
    secondaryNotifyFn = await smoothstep({
      ...secondaryFooterEl(primarySampleCount, primaryByteCount, primaryCharOffset),
      onProgress: secondarySceneNode
    });
  } catch (secondaryCharOffset) {
    let error = new Error("Campuran audio gagal disiapkan: " + (secondaryCharOffset && secondaryCharOffset.message || secondaryCharOffset));
    throw error.audioFailure = true, error.cause = secondaryCharOffset, error;
  }
  if (!secondaryNotifyFn || !secondaryNotifyFn.length) {
    let error = new Error("Campuran audio kosong; ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.");
    throw error.audioFailure = true, error;
  }
  secondarySceneNode({
    phase: "fallback",
    stage: "hybrid",
    message: "Video WebCodecs + audio FFmpeg (mode cepat)."
  });
  let secondaryCancelFn;
  try {
    secondaryCancelFn = await primaryStatusEl({
      ...a,
      audio: null,
      forceFFmpeg: void 0
    });
  } catch (secondaryCharOffset) {
    if (secondaryParamEntry() || primaryBlendSpec(secondaryCharOffset) === "cancelled" || primaryBlendSpec(secondaryCharOffset) === "renderer") throw secondaryCharOffset;
    return secondarySceneNode({
      phase: "fallback",
      stage: "hybrid-fail",
      message: "Video WebCodecs tidak bisa: " + (secondaryCharOffset && secondaryCharOffset.message || secondaryCharOffset)
    }), null;
  }
  if (!secondaryCancelFn) return null;
  if (secondaryCancelFn.cancelled || secondaryCancelFn.status === "cancelled") return secondaryCancelFn;
  if (secondaryCancelFn.status !== "success" || !secondaryCancelFn.blob) return null;
  if (secondaryParamEntry()) return secondaryCancelFn;
  try {
    let secondaryCharOffset = await import("./ffmpeg-export-v2.js"),
      uint8Array = new Uint8Array(await secondaryCancelFn.blob.arrayBuffer()),
      secondaryCleanupFn = await secondaryCharOffset.muxVideoWithAudioFFmpeg({
        videoBytes: uint8Array,
        videoCodec: secondaryCancelFn.codec,
        width: secondaryCancelFn.width,
        height: secondaryCancelFn.height,
        fps: secondaryCancelFn.fps,
        frames: secondaryCancelFn.frames,
        renderAudio: async () => secondaryNotifyFn,
        onProgress: secondarySceneNode,
        isCancelled: secondaryParamEntry
      });
    return secondaryCleanupFn.profile = secondaryCancelFn.profile, secondaryCleanupFn.bitrate = secondaryCancelFn.bitrate, secondaryCleanupFn;
  } catch (secondaryCharOffset) {
    if (secondaryCharOffset && secondaryCharOffset.ffmpegFailure) throw secondaryCharOffset;
    return secondarySceneNode({
      phase: "fallback",
      stage: "hybrid-fail",
      message: "Mux audio FFmpeg gagal: " + (secondaryCharOffset && secondaryCharOffset.message || secondaryCharOffset)
    }), null;
  }
}
async function exportFramesFFmpeg(a, {
  audioRequested: b,
  codec: activeLayerItem
}) {
  let {
    canvas: primaryCharOffset,
    renderFrame: secondarySceneNode,
    prepareFrame: primarySampleCount = null,
    startMs: primaryByteCount = 0,
    endMs: secondaryParamEntry,
    fps: secondaryTargetRect = 30,
    bitrate: primaryStepMs = 6000000,
    onProgress: primaryDeltaMs = () => {},
    isCancelled: primaryLayerCount = () => false,
    audio: primaryWidthPx = null
  } = a;
  console.log("[Export] Loading FFmpeg WASM..."), primaryDeltaMs({
    phase: "fallback",
    stage: "ffmpeg-load",
    message: "Memuat FFmpeg WASM..."
  });
  let secondaryNotifyFn = await import("./ffmpeg-export-v2.js"),
    secondaryCancelFn = primaryCharOffset.width - primaryCharOffset.width % 2,
    secondaryCharOffset = primaryCharOffset.height - primaryCharOffset.height % 2,
    primaryEntryList = secondaryPreviewEl(secondaryCancelFn, secondaryCharOffset, primaryCharOffset);
  return secondaryNotifyFn.exportFramesFFmpeg({
    canvas: primaryCharOffset,
    snapshot: primaryEntryList,
    renderFrame: secondarySceneNode,
    prepareFrame: primarySampleCount,
    startMs: primaryByteCount,
    endMs: secondaryParamEntry,
    fps: secondaryTargetRect,
    bitrate: primaryStepMs,
    codec: activeLayerItem,
    audioRequested: b,
    renderAudio: b ? () => smoothstep({
      ...secondaryFooterEl(primaryWidthPx, primaryByteCount, secondaryParamEntry),
      onProgress: primaryDeltaMs
    }) : null,
    onProgress: primaryDeltaMs,
    isCancelled: primaryLayerCount
  });
}
async function primaryColorRgba({
  canvas: a,
  snapshot: secondaryCanvasCtx,
  renderFrame: primaryFrameTime,
  startMs: a4,
  intervalMs: a5,
  totalFrames: a6,
  fps: a7,
  report: a8,
  isCancelled: a9
}) {
  let secondaryNotifyFn = secondaryCanvasCtx && secondaryCanvasCtx.canvas && typeof secondaryCanvasCtx.canvas.captureStream == "function" ? secondaryCanvasCtx.canvas : a;
  if (typeof secondaryNotifyFn.captureStream != "function") throw new Error("Browser ini tidak mendukung WebCodecs maupun captureStream.");
  let captureStream = secondaryNotifyFn.captureStream(0),
    secondaryCancelFn = captureStream.getVideoTracks()[0],
    secondaryCharOffset = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(a10 => MediaRecorder.isTypeSupported(a10)) || "video/webm",
    primaryEndMs = [],
    mediaRecorder = new MediaRecorder(captureStream, {
      mimeType: secondaryCharOffset,
      videoBitsPerSecond: 6000000
    });
  mediaRecorder.ondataavailable = a10 => {
    a10.data.size && primaryEndMs.push(a10.data);
  };
  let promise = new Promise(a10 => {
    mediaRecorder.onstop = a10;
  });
  mediaRecorder.start();
  let now = performance.now(),
    primaryCleanupFn = [],
    n = 0;
  for (let primaryComputeFn = 0; primaryComputeFn < a6 && !a9(); primaryComputeFn++) {
    let now2 = performance.now();
    primaryFrameTime(a4 + primaryComputeFn * a5), targetRect(secondaryCanvasCtx, a, a.width, a.height), secondaryCancelFn.requestFrame(), n++;
    let secondaryCleanupFn = performance.now() - now2;
    primaryCleanupFn.push(secondaryCleanupFn), primaryCleanupFn.length > 60 && primaryCleanupFn.shift();
    let secondarySlotIndex = primaryCleanupFn.reduce((a10, b) => a10 + b, 0) / primaryCleanupFn.length;
    a8({
      phase: "render",
      frame: primaryComputeFn + 1,
      msPerFrame: secondaryCleanupFn,
      avgMs: secondarySlotIndex,
      minMs: Math.min(...primaryCleanupFn),
      maxMs: Math.max(...primaryCleanupFn),
      renderFps: 1000 / secondarySlotIndex,
      etaMs: 0,
      encodedBytes: 0,
      realtime: true
    });
    let secondaryDeltaMs = a5 - (performance.now() - now2);
    await jn(Math.max(0, secondaryDeltaMs));
  }
  mediaRecorder.stop(), await promise;
  let primaryEntryList = a9();
  if (primaryEntryList) try {
    secondaryCancelFn.stop();
  } catch {}
  let blob = new Blob(primaryEndMs, {
      type: "video/webm"
    }),
    secondaryLabelEl = {
      status: primaryEntryList ? "cancelled" : "success",
      blob: blob,
      codec: secondaryCharOffset,
      width: a.width,
      height: a.height,
      fps: a7,
      frames: n,
      mode: "mediarecorder",
      realtime: true,
      cancelled: primaryEntryList,
      elapsedMs: performance.now() - now
    };
  return a8({
    phase: "selesai",
    ...secondaryLabelEl,
    bytes: blob.size
  }), secondaryLabelEl;
}
var xc = /^(?:am|amproj|amres|amv):/i,
  wc = /\.(mp4|webm|mov|m4v|ogv)$/i,
  Mc = /\.(mp3|m4a|aac|wav|ogg|opus)$/i;
function pendingRowEl(a, b) {
  let toLowerCase = String(a || '').toLowerCase();
  if (toLowerCase.startsWith("video/")) return "video";
  if (toLowerCase.startsWith("image/")) return "image";
  if (toLowerCase.startsWith("audio/")) return "audio";
  if (toLowerCase && !toLowerCase.startsWith("application/octet-stream")) return '';
  let primaryEntryList = String(b || '');
  return wc.test(primaryEntryList) ? "video" : /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(primaryEntryList) ? "image" : Mc.test(primaryEntryList) ? "audio" : '';
}
function badgeEl(a) {
  let trim = String(a || '').trim();
  if (!trim) return [];
  let set = new Set(),
    primaryIndexMap = secondaryCanvasCtx => {
      if (!secondaryCanvasCtx) return;
      let toLowerCase = String(secondaryCanvasCtx).toLowerCase();
      set.add(toLowerCase);
      try {
        set.add(decodeURIComponent(toLowerCase));
      } catch {}
    };
  primaryIndexMap(trim);
  let replace = trim.replace(xc, '');
  primaryIndexMap(replace);
  let secondaryNotifyFn = replace.split(/[\\/]/).pop() || replace;
  return primaryIndexMap(secondaryNotifyFn), primaryIndexMap(secondaryNotifyFn.replace(/\.[^.]+$/, '')), [...set];
}
function arr(a, b) {
  let trim = String(b ?? '').trim();
  if (!trim) return [];
  let primaryEndMs = [];
  for (let secondaryNotifyFn of a || []) secondaryNotifyFn && (secondaryNotifyFn.uri !== trim && secondaryNotifyFn.filename !== trim || (secondaryNotifyFn.filename && primaryEndMs.push(secondaryNotifyFn.filename), secondaryNotifyFn.uri && secondaryNotifyFn.uri !== trim && primaryEndMs.push(secondaryNotifyFn.uri)));
  return [...new Set(primaryEndMs)];
}
var Yn = class {
  constructor() {
    this.refs = [], this.byName = new Map(), this.alias = new Map();
  }
  ["add"](a) {
    let secondaryNotifyFn = a && (a.url || a.src),
      secondaryCancelFn = a && (a.name || String(secondaryNotifyFn || '').split('/').pop());
    if (!secondaryNotifyFn || !secondaryCancelFn) return false;
    let secondaryOffsetVec = this.byName.get(secondaryCancelFn);
    if (secondaryOffsetVec) return secondaryOffsetVec.url = secondaryNotifyFn, false;
    let primaryEntryList = pendingRowEl(a.mime, secondaryCancelFn),
      secondaryLabelEl = {
        name: secondaryCancelFn,
        url: secondaryNotifyFn,
        mime: String(a && a.mime || ''),
        kind: primaryEntryList,
        isVideo: primaryEntryList === "video",
        isAudio: primaryEntryList === "audio"
      };
    this.refs.push(secondaryLabelEl), this.byName.set(secondaryCancelFn, secondaryLabelEl);
    for (let secondaryCharOffset of badgeEl(secondaryCancelFn)) this.alias.has(secondaryCharOffset) || this.alias.set(secondaryCharOffset, secondaryCancelFn);
    return true;
  }
  ["list"]() {
    return this.refs;
  }
  ["has"](a) {
    return this.byName.has(String(a ?? ''));
  }
  ["byFileName"](a) {
    return this.byName.get(String(a ?? '')) || null;
  }
  ["find"](a) {
    let trim = String(a ?? '').trim();
    if (!trim) return null;
    let secondaryOffsetVec = this.byName.get(trim);
    if (secondaryOffsetVec) return secondaryOffsetVec;
    for (let secondaryNotifyFn of badgeEl(trim)) {
      let secondaryCodecInfo = this.alias.get(secondaryNotifyFn);
      if (secondaryCodecInfo) return this.byName.get(secondaryCodecInfo) || null;
    }
    return null;
  }
  ["candidates"](a, b) {
    let secondaryNotifyFn = b || new Set();
    return this.refs.filter(secondaryCanvasCtx => secondaryCanvasCtx.kind === a && !secondaryNotifyFn.has(secondaryCanvasCtx.name));
  }
  ["clear"]() {
    this.refs = [], this.byName.clear(), this.alias.clear();
  }
};
function notifyFn(a, b, c) {
  let find = a.find(b);
  if (find) return find;
  for (let secondaryNotifyFn of arr(c, b)) {
    let find2 = a.find(secondaryNotifyFn);
    if (find2) return find2;
  }
  return null;
}
function secondaryMediaAsset(a, b, c = {}) {
  if (!b) return '';
  let secondaryNotifyFn = c.mediaEntries || [],
    secondaryCancelFn = c.used || new Set(),
    secondaryCharOffset = notifyFn(a, b.uri, secondaryNotifyFn) || notifyFn(a, b.filename, secondaryNotifyFn);
  if (secondaryCharOffset) return secondaryCharOffset.name;
  let primaryEntryList = pendingRowEl(b.type, b.filename || b.uri);
  if (!primaryEntryList || primaryEntryList === "audio") return '';
  let candidates = a.candidates(primaryEntryList, secondaryCancelFn);
  return candidates.length === 1 ? candidates[0].name : '';
}
var le = primaryItemIndex(),
  Tn = document.documentElement.classList.contains("simple"),
  ya = "../preset/Beraksi.xml",
  vt = "../preset/Beraksi.mp3",
  Sn = "../preset/",
  co = vt,
  kt = vt,
  sa = vt.split('/').pop(),
  Me = [{
    name: "Beraksi.mp3",
    src: vt
  }],
  ye = new Map([["Beraksi.mp3", vt]]),
  fe = new Map(),
  oa = document.getElementById("log"),
  wi = document.getElementById("stage"),
  Ba = document.getElementById("subtitle"),
  Rt = document.getElementById("status"),
  Sc = document.getElementById("audioState"),
  Ac = document.getElementById("timeLabel"),
  Ee = document.getElementById("seek"),
  di = document.getElementById("play"),
  ai = document.getElementById("loopBtn"),
  gt = document.getElementById("scale"),
  Cc = document.getElementById("scaleLabel"),
  ra = document.getElementById("mediaRows"),
  ka = document.getElementById("quality"),
  Mi = document.getElementById("resLabel"),
  re = document.getElementById("view"),
  Re = document.getElementById("debugCanvas"),
  si = document.getElementById("sizeScale"),
  Gt = document.getElementById("fpsTarget"),
  Ti = document.getElementById("fpsCustom"),
  $c = document.getElementById("fpsCustomRow"),
  fn = document.getElementById("syncState"),
  jt = document.getElementById("rate"),
  Lc = document.getElementById("rateLabel"),
  Fc = document.getElementById("rateAuto"),
  tt = document.getElementById("pitchKeep"),
  lo = document.getElementById("offset"),
  Rc = document.getElementById("offsetLabel"),
  Po = document.getElementById("expRes"),
  uo = document.getElementById("expCodec"),
  Dt = document.getElementById("expFps"),
  Io = document.getElementById("expFpsCustom"),
  Pc = document.getElementById("expFpsCustomRow"),
  Si = document.getElementById("expBitrate"),
  Ze = document.getElementById("expStart"),
  Ea = document.getElementById("expCancel"),
  runtimeRef = document.getElementById("expBar"),
  Nt = document.getElementById("expStats"),
  mn = document.getElementById("expResult"),
  Ic = document.getElementById("autoQuality"),
  Ot = document.getElementById("fxToggle"),
  Bc = document.getElementById("perfLabel"),
  Bo = document.getElementById("impXml"),
  Nc = document.getElementById("impPhoto"),
  Ut = document.getElementById("impPick"),
  No = document.getElementById("impPickRow"),
  _c = document.getElementById("impReset"),
  Dc = document.getElementById("impState"),
  _o = document.getElementById("urlTiktok"),
  va = document.getElementById("urlTiktokGo"),
  Zn = document.getElementById("urlTiktokState"),
  xa = document.getElementById("urlMc"),
  wa = document.getElementById("urlAmGo"),
  Jn = document.getElementById("urlAmState"),
  nt = document.getElementById("urlAmPick"),
  fo = document.getElementById("urlAmPickRow"),
  Do = document.getElementById("urlDrive"),
  Ma = document.getElementById("urlDriveGo"),
  ei = document.getElementById("urlDriveState"),
  Na = document.getElementById("urlDriveAudio"),
  Ta = document.getElementById("urlDriveAudioGo"),
  ti = document.getElementById("urlDriveAudioState"),
  ni = document.getElementById("photoGallery"),
  Oc = document.getElementById("loopLabel"),
  Pt = (a, b = '') => "<svg class=\"i " + b + "\" aria-hidden=\"true\"><use href=\"#i-" + a + "\"/></svg>",
  ut = {
    play: Pt("play", 'sm'),
    pause: Pt("pause", 'sm'),
    upload: Pt("upload", 'sm'),
    eye: Pt("eye"),
    eyeOff: Pt("eyeoff")
  },
  Oo = [...document.querySelectorAll(".tab-btn")],
  Uc = ["proyek", "media", "audio", "layer", "ekspor"],
  Sa = Object.fromEntries(Uc.map(a => [a, document.getElementById("pane-" + a)])),
  Aa = document.getElementById("panes"),
  mo = document.getElementById("timelineDock"),
  ui = window.matchMedia("(min-width: 900px) and (min-height: 620px)"),
  Ca = "proyek";
function secondaryInputList(a) {
  let secondaryNotifyFn = Number(a.min) || 0,
    secondaryCancelFn = Number(a.max) || 100,
    secondaryCharOffset = (Number(a.value) - secondaryNotifyFn) / (secondaryCancelFn - secondaryNotifyFn || 1) * 100;
  a.style.setProperty("--pct", Math.max(0, Math.min(100, secondaryCharOffset)) + '%');
}
function _a(a) {
  Sa[a] || (a = "proyek"), a === "layer" && ui.matches && (a = "proyek"), Ca = a;
  for (let [secondaryNotifyFn, secondaryCancelFn] of Object.entries(Sa)) secondaryNotifyFn === "layer" && ui.matches || secondaryCancelFn.classList.toggle("active", secondaryNotifyFn === a);
  for (let secondaryNotifyFn of Oo) {
    let secondaryCancelFn = secondaryNotifyFn.dataset.tab === a;
    secondaryNotifyFn.classList.toggle("active", secondaryCancelFn), secondaryNotifyFn.setAttribute("aria-selected", secondaryCancelFn ? "true" : "false");
  }
  Aa.scrollTop = 0, a === "layer" && requestAnimationFrame(() => scaleVal());
}
for (let secondaryNotifyFn of Oo) secondaryNotifyFn.addEventListener("click", () => _a(secondaryNotifyFn.dataset.tab));
function boundsBox() {
  let secondaryNotifyFn = Sa.layer;
  ui.matches ? (secondaryNotifyFn.parentElement !== mo && mo.appendChild(secondaryNotifyFn), secondaryNotifyFn.classList.add("active"), Ca === "layer" && _a("proyek")) : (secondaryNotifyFn.parentElement !== Aa && Aa.appendChild(secondaryNotifyFn), secondaryNotifyFn.classList.toggle("active", Ca === "layer")), getPos(), requestAnimationFrame(() => {
    val && scaleVal();
  });
}
var gn = [];
function primaryCanvasCtx(a) {
  gn.push(a), gn.length > 400 && gn.shift(), oa.textContent = gn.join('\x0a'), oa.scrollTop = oa.scrollHeight;
}
document.getElementById("copyLogBtn")?.["addEventListener"]("click", async a => {
  let secondaryNotifyFn = a.currentTarget,
    join3 = gn.join('\x0a'),
    siblingEl = false;
  try {
    await navigator.clipboard.writeText(join3), siblingEl = true;
  } catch {}
  if (!siblingEl) {
    let textareaEl = document.createElement("textarea");
    textareaEl.value = join3, textareaEl.style.position = "fixed", textareaEl.style.opacity = '0', document.body.appendChild(textareaEl), textareaEl.select();
    try {
      siblingEl = document.execCommand("copy");
    } catch {
      siblingEl = false;
    }
    textareaEl.remove();
  }
  let secondaryCancelFn = secondaryNotifyFn.textContent;
  secondaryNotifyFn.textContent = siblingEl ? "Tersalin ✓" : "Gagal salin", setTimeout(() => {
    secondaryNotifyFn.textContent = secondaryCancelFn;
  }, 1500);
});
var ho = document.getElementById("stageBusy"),
  fi = document.getElementById("busyLabel"),
  yn = document.getElementById("busyDetail"),
  $a = document.getElementById("busyDismiss"),
  ct = new Map(),
  ge = false,
  Oe = '',
  Ht = false,
  Ai = false,
  oi = 0;
function pendingColumnEl() {
  let primaryEndMs = [...ct.values()];
  ge = primaryEndMs.length > 0;
  let secondaryNotifyFn = ge || !!Oe;
  if (ho.hidden = !secondaryNotifyFn, ho.classList.toggle("error", !!Oe), Oe) fi.textContent = "Gagal", yn.textContent = Oe;else {
    if (primaryEndMs.length) {
      let secondaryCancelFn = primaryEndMs[primaryEndMs.length - 1];
      fi.textContent = secondaryCancelFn.label;
      let primaryCommitFn = primaryEndMs.slice(0, -1).map(a => '•\x20' + a.label + (a.detail ? ':\x20' + a.detail : ''));
      yn.textContent = [secondaryCancelFn.detail, ...primaryCommitFn].filter(Boolean).join('\x0a');
    } else yn.textContent = '';
  }
  $a.hidden = !(Oe || ct.has("video")), $a.textContent = Oe ? "Tutup pesan" : "Putar tanpa menunggu", di.disabled = ge, di.title = ge ? "Tunggu loading selesai" : '', Ze.disabled = ge || se, Ee.disabled = ge, ge && activeFrameTime && (Ht = true, primaryShapeDef(false), primaryCanvasCtx("[LOAD] Putar dihentikan karena masih ada proses loading.")), !ge && !Oe && Ht && val && (Ht = false, primaryShapeDef(true));
}
function tokenList(a, b) {
  ct.set(a, {
    label: b,
    detail: ''
  }), pendingColumnEl();
}
function primaryZoomRatio(a, b, c = '') {
  let secondaryOffsetVec = ct.get(a);
  secondaryOffsetVec && (secondaryOffsetVec.label = b, secondaryOffsetVec.detail = c, ct.delete(a), ct.set(a, secondaryOffsetVec), pendingColumnEl());
}
function charOffset(a) {
  ct.delete(a) && pendingColumnEl();
}
function secondaryScrollOffset(a) {
  Oe = String(a || "kesalahan tidak diketahui"), activeFrameTime && primaryShapeDef(false), pendingColumnEl();
}
$a.addEventListener("click", () => {
  if (Oe) {
    Oe = '', pendingColumnEl();
    return;
  }
  Ai = true;
  for (let secondaryNotifyFn of primaryColIndex()) secondaryNotifyFn.readyState < 2 && Za.add(secondaryNotifyFn);
  Ht = true, charOffset("video");
});
var Cn = () => new Promise(a => requestAnimationFrame(() => setTimeout(a, 0)));
async function secondaryEntryList(a, b, c) {
  tokenList(a, b);
  try {
    return await Cn(), await c();
  } finally {
    charOffset(a);
  }
}
function matrixBuf() {
  let secondaryNotifyFn = val && val.audio && val.audio[0];
  return secondaryNotifyFn && secondaryNotifyFn.inTime || 0;
}
function primaryAudioBuf() {
  let secondaryNotifyFn = val && val.audio && val.audio[0];
  return secondaryNotifyFn && secondaryNotifyFn.endTime > secondaryNotifyFn.startTime ? secondaryNotifyFn.endTime - secondaryNotifyFn.startTime : val ? val.totalTime : 0;
}
function warningList(a) {
  let primaryEntryList = matrixBuf();
  return Math.max(0, primaryEntryList + (a - lt) * (Q || 1));
}
var ee = [],
  Xo = new Map();
function cacheMap(a) {
  let secondaryNotifyFn = a && Number.isFinite(a.speed) && a.speed > 0 ? a.speed : 1;
  return Math.max(0.0625, Math.min(4, secondaryNotifyFn * (Q || 1)));
}
function primaryDialogEl() {
  if (!val) return null;
  let primaryEntryList = secondaryMatrixBuf(val, H);
  return primaryEntryList.length ? primaryEntryList[0] : null;
}
function deltaMs(a) {
  let primaryEntryList = primaryDialogEl();
  return primaryEntryList ? Math.max(0, matrixBuf() + (a - primaryEntryList.startTime - lt) * cacheMap(primaryEntryList)) : warningList(a);
}
function secondaryShapeDef() {
  for (let secondaryNotifyFn of ee) {
    try {
      secondaryNotifyFn.el.pause();
    } catch {}
    try {
      secondaryNotifyFn.el.removeAttribute("src"), secondaryNotifyFn.el.load();
    } catch {}
  }
  ee.length = 0, Xo.clear();
}
function secondaryTokenList() {
  if (!Me.length) return null;
  let primaryIndexMap = a => String(a.name || '').replace(/\.[^.]+$/, '').toLowerCase(),
    toLowerCase = String(val && val.filename || '').replace(/\.[^./\\]+$/, '').toLowerCase(),
    toLowerCase2 = String(val && val.title || '').toLowerCase();
  if (toLowerCase) {
    let find = Me.find(a => primaryIndexMap(a) === toLowerCase);
    if (find) return find;
    let find2 = Me.find(a => primaryIndexMap(a).length >= 3 && toLowerCase2.includes(primaryIndexMap(a)));
    if (find2) return find2;
  }
  return Me.find(a => {
    let primaryEntryList = primaryIndexMap(a);
    return primaryEntryList.length >= 3 && toLowerCase2.includes(primaryEntryList);
  }) || null;
}
function secondaryStageEl(a) {
  let secondaryOffsetVec = fe.get(a.id),
    secondaryNotifyFn = (secondaryOffsetVec ? ye.get(secondaryOffsetVec) : '') || pendingLabelEl(a.src);
  if (!secondaryNotifyFn) {
    let primaryEntryList = secondaryTokenList();
    primaryEntryList && (secondaryNotifyFn = primaryEntryList.src, primaryCanvasCtx("[AUDIO] Sumber \"" + (a.src || "(kosong)") + "\" tidak ada di package; layer \"" + (a.label || a.id) + "\" memakai \"" + primaryEntryList.name + '\x22.'));
  }
  let secondaryCancelFn = secondaryOffsetVec || entryList(secondaryNotifyFn, a.src);
  return {
    url: secondaryNotifyFn,
    name: secondaryCancelFn
  };
}
function primaryTrackItem(a) {
  let secondaryOffsetVec = Y.get(a),
    primaryEntryList = pendingFooterEl(secondaryOffsetVec || a);
  if (primaryEntryList) return {
    url: primaryEntryList.src || primaryEntryList.url,
    name: primaryEntryList.name || secondaryOffsetVec || a
  };
  let primaryColumnEl = String(a || '');
  return primaryColumnEl ? /^[a-z][a-z0-9+.-]*:/i.test(primaryColumnEl) ? {
    url: '',
    name: primaryColumnEl
  } : {
    url: Sn + encodeURIComponent(primaryColumnEl),
    name: primaryColumnEl
  } : {
    url: '',
    name: ''
  };
}
function secondaryLayerItem(a, b, c) {
  if (!a || !a.layers) return c;
  for (let secondaryNotifyFn of a.layers) {
    if (secondaryNotifyFn.scene) {
      secondaryLayerItem(secondaryNotifyFn.scene, b + (secondaryNotifyFn.startTime || 0), c);
      continue;
    }
    if (secondaryNotifyFn.tag === "audio" || secondaryNotifyFn.fillType !== "media") continue;
    let secondaryCancelFn = secondaryNotifyFn.fillVideo || secondaryNotifyFn.fillImage;
    secondaryCancelFn && c.push({
      layer: secondaryNotifyFn,
      offsetMs: b,
      key: secondaryCancelFn
    });
  }
  return c;
}
function secondaryFrameTime(a, b, c) {
  if (!a || !a.layers) return c;
  for (let secondaryNotifyFn of a.layers) {
    if (secondaryNotifyFn.tag === "embedScene" && secondaryNotifyFn.scene) {
      secondaryFrameTime(secondaryNotifyFn.scene, b + (secondaryNotifyFn.startTime || 0), c);
      continue;
    }
    secondaryNotifyFn.tag === "audio" && c.push({
      layer: secondaryNotifyFn,
      offsetMs: b
    });
  }
  return c;
}
function primaryMuteState() {
  if (secondaryShapeDef(), !val) return 0;
  let primaryEntryList = secondaryFrameTime(val, 0, []);
  for (let n = 0; n < primaryEntryList.length; n++) {
    let {
        layer: secondaryNotifyFn,
        offsetMs: secondaryCancelFn
      } = primaryEntryList[n],
      {
        url: primaryColumnEl,
        name: primaryOutputList
      } = secondaryStageEl(secondaryNotifyFn),
      secondaryCharOffset = secondaryNotifyFn.id || "audio-" + n;
    if (!primaryColumnEl) {
      primaryCanvasCtx("[AUDIO] Layer \"" + (secondaryNotifyFn.label || secondaryCharOffset) + "\" tidak punya sumber yang bisa diputar.");
      continue;
    }
    let audio = new Audio(primaryColumnEl);
    audio.preload = "auto", audio.loop = false;
    let gainNode = null;
    try {
      if (!window.__AM_AUDIO_CTX) {
        const ACtx = window.AudioContext || window.webkitAudioContext;
        if (ACtx) window.__AM_AUDIO_CTX = new ACtx();
      }
      const actx = window.__AM_AUDIO_CTX;
      if (actx) {
        if (/^https?:\/\//i.test(primaryColumnEl)) {
          audio.crossOrigin = "anonymous";
        }
        const srcNode = actx.createMediaElementSource(audio);
        gainNode = actx.createGain();
        srcNode.connect(gainNode);
        gainNode.connect(actx.destination);
      }
    } catch(e) {}
    let secondaryLabelEl = {
      id: secondaryCharOffset,
      layer: secondaryNotifyFn,
      offsetMs: secondaryCancelFn,
      el: audio,
      gainNode: gainNode,
      src: primaryColumnEl,
      label: primaryOutputList || secondaryNotifyFn.src,
      broken: false,
      ready: false,
      durationMs: 0
    };
    audio.addEventListener("error", () => {
      secondaryLabelEl.broken = true, primaryCanvasCtx("[AUDIO] Gagal memuat \"" + secondaryLabelEl.label + '\"' + (audio.error ? " kode " + audio.error.code : '') + "; layer ini senyap.");
    }), audio.addEventListener("loadedmetadata", () => {
      secondaryLabelEl.durationMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 0, secondaryLabelEl.ready = true;
    }), audio.load(), ee.push(secondaryLabelEl), Xo.set(secondaryCharOffset, secondaryLabelEl);
  }
  window.__AM_AUDIO_EE = ee;
  return Go = ee.length > 0, primaryCanvasCtx("[AUDIO] " + ee.length + " layer audio scene (" + primaryEntryList.length + " ditemukan, timeline project independen)."), ee.length;
}
function rateVal(a) {
  return !!(!a || a.hidden === true || a.hidden === "true" || a.re || secondarySpanMs && secondarySpanMs.hiddenLayers && secondarySpanMs.hiddenLayers.has(a.id));
}
function secondarySliderEl(a) {
  return {
    start: a.offsetMs + (a.layer.startTime || 0),
    end: a.offsetMs + (a.layer.endTime || 0)
  };
}
function secondaryFieldList(a, b) {
  let {
      start: primaryEntryList
    } = secondarySliderEl(a),
    primaryColumnEl = cacheMap(a.layer);
  return (a.layer.inTime || 0) + (b - lt - primaryEntryList) * primaryColumnEl;
}
function paramEntry(a, b, c) {
  let secondaryNotifyFn = a.el;
  if (a.broken) return;
  let primaryEntryList = rateVal(a.layer);
  if (secondaryNotifyFn.muted !== primaryEntryList && (secondaryNotifyFn.muted = primaryEntryList), primaryEntryList) {
    secondaryNotifyFn.paused || secondaryNotifyFn.pause(), secondaryNotifyFn.volume !== 0 && (secondaryNotifyFn.volume = 0), a.D = false;
    return;
  }
  let {
    start: primaryColumnEl,
    end: primaryOutputList
  } = secondarySliderEl(a);
  if (!(b >= primaryColumnEl && b < primaryOutputList)) {
    secondaryNotifyFn.paused || secondaryNotifyFn.pause(), a.D = false;
    return;
  }
  let primaryFooterEl = cacheMap(a.layer);
  Math.abs(secondaryNotifyFn.playbackRate - primaryFooterEl) > 0.0001 && (secondaryNotifyFn.playbackRate = primaryFooterEl), secondaryNotifyFn.preservesPitch !== void 0 && (secondaryNotifyFn.preservesPitch = tt ? tt.checked : true), "mozPreservesPitch" in secondaryNotifyFn && (secondaryNotifyFn.mozPreservesPitch = secondaryNotifyFn.preservesPitch), "webkitPreservesPitch" in secondaryNotifyFn && (secondaryNotifyFn.webkitPreservesPitch = secondaryNotifyFn.preservesPitch);
  let primaryToolbarEl = secondaryFieldList(a, b),
    secondaryCancelFn = a.durationMs || (Number.isFinite(secondaryNotifyFn.duration) ? secondaryNotifyFn.duration * 1000 : 0);
  if (primaryToolbarEl < 0 || secondaryCancelFn > 0 && primaryToolbarEl >= secondaryCancelFn) {
    secondaryNotifyFn.volume !== 0 && (secondaryNotifyFn.volume = 0), secondaryNotifyFn.paused || secondaryNotifyFn.pause(), a.D = false;
    return;
  }
  let formatFn = Math.max(0, max(a.layer, b - a.offsetMs));
  if (a.gainNode) {
    try {
      if (window.__AM_AUDIO_CTX && window.__AM_AUDIO_CTX.state === "suspended" && activeFrameTime) {
        window.__AM_AUDIO_CTX.resume();
      }
      a.gainNode.gain.value = formatFn;
      secondaryNotifyFn.volume = 1;
    } catch(e) {
      secondaryNotifyFn.volume = Math.max(0, Math.min(1, formatFn));
    }
  } else {
    let volClamp = Math.max(0, Math.min(1, formatFn));
    Math.abs(secondaryNotifyFn.volume - volClamp) > 0.001 && (secondaryNotifyFn.volume = volClamp);
  }
  let secondaryCharOffset = primaryToolbarEl / 1000;
  if (activeFrameTime) {
    if (secondaryNotifyFn.paused && !a.D) {
      a.D = true;
      try {
        secondaryNotifyFn.currentTime = secondaryCharOffset;
      } catch {}
      secondaryNotifyFn.play().then(() => {
        a.D = false;
      }).catch(() => {
        a.D = false;
      });
    } else {
      if ((c || Math.abs(secondaryNotifyFn.currentTime - secondaryCharOffset) > 0.12) && !a.D) try {
        secondaryNotifyFn.currentTime = secondaryCharOffset;
      } catch {}
    }
  } else {
    if (a.D = false, c || Math.abs(secondaryNotifyFn.currentTime - secondaryCharOffset) * 1000 > 10) try {
      secondaryNotifyFn.currentTime = secondaryCharOffset;
    } catch {}
  }
}
function primaryKeyframeRec({
  force: a = false
} = {}) {
  if (!val) return;
  for (let secondaryNotifyFn of ee) paramEntry(secondaryNotifyFn, H, a);
  if (primaryMediaAsset(H, a), ee.length || !D || qe) return;
  if (!Go) {
    D.volume = 1;
    return;
  }
  let primaryEntryList = primaryDialogEl();
  if (primaryEntryList) {
    let primaryColumnEl = max(primaryEntryList, H);
    Math.abs(D.volume - primaryColumnEl) > 0.001 && (D.volume = primaryColumnEl);
    let primaryOutputList = cacheMap(primaryEntryList);
    Math.abs(D.playbackRate - primaryOutputList) > 0.0001 && (D.playbackRate = primaryOutputList), activeFrameTime && D.paused && !qe && D.readyState >= 2 && (pendingHeaderEl(), D.play().catch(() => {}));
  } else activeFrameTime && !D.paused && D.pause();
}
function pendingHeaderEl() {
  if (ee.length) {
    primaryKeyframeRec({
      force: true
    });
    return;
  }
  !D || qe || (D.currentTime = deltaMs(H) / 1000);
}
function columnEl(a, b) {
  Q = Math.min(1.5, Math.max(0.5, a)), jt.value = String(Q), secondaryInputList(jt), Lc.textContent = Q.toFixed(3) + 'x', D && (D.playbackRate = Q, D.preservesPitch = tt.checked, "mozPreservesPitch" in D && (D.mozPreservesPitch = tt.checked), "webkitPreservesPitch" in D && (D.webkitPreservesPitch = tt.checked)), pendingHeaderEl(), cursorPos(H), V = true, primaryLoopState(), b || primaryCanvasCtx("[SYNC] Kecepatan audio " + Q.toFixed(3) + "x (pitch " + (tt.checked ? "dipertahankan" : "ikut turun") + ')');
}
function primaryLoopState() {
  if (!val) return;
  let secondaryNotifyFn = val.totalTime;
  if (ee.length) {
    let join3 = ee.map(a => (a.durationMs / 1000).toFixed(2) + 's').join(',\x20');
    fn.textContent = "sync: project " + (secondaryNotifyFn / 1000).toFixed(2) + "s, " + ee.length + " layer audio (" + (join3 || "memuat") + ')', fn.style.color = "#8fd8a0";
    return;
  }
  let secondaryCancelFn = D && Number.isFinite(D.duration) ? D.duration * 1000 : 0,
    secondaryCharOffset = secondaryCancelFn ? secondaryCancelFn / secondaryNotifyFn : 0;
  if (!secondaryCancelFn) {
    fn.textContent = "sync: project " + (secondaryNotifyFn / 1000).toFixed(2) + "s, durasi file belum terbaca";
    return;
  }
  let secondaryCleanupFn = secondaryCancelFn / Q,
    secondarySlotIndex = Math.abs(secondaryCleanupFn - secondaryNotifyFn) < 100;
  fn.textContent = secondarySlotIndex ? "sync: COCOK - file " + (secondaryCancelFn / 1000).toFixed(2) + "s @" + Q.toFixed(3) + "x = project " + (secondaryNotifyFn / 1000).toFixed(2) + 's' : "sync: BEDA - file " + (secondaryCancelFn / 1000).toFixed(2) + "s vs project " + (secondaryNotifyFn / 1000).toFixed(2) + "s, butuh " + secondaryCharOffset.toFixed(3) + 'x', fn.style.color = secondarySlotIndex ? "#8fd8a0" : "#e8b96a";
}
function widthPx() {
  if (Gt.value !== "custom") return Number(Gt.value) || 30;
  let number = Number(Ti.value);
  return !Number.isFinite(number) || number <= 0 ? 30 : Math.min(120, Math.max(1, number));
}
var val = null,
  secondarySpanMs = null,
  D = null,
  po = 0,
  bt = false,
  Go = false,
  jo = [],
  xt = [],
  H = 0,
  ca = 0,
  go = null,
  Ge = 30,
  V = true,
  bo = 0,
  it = 0,
  yo = 0,
  It = [],
  activeFrameTime = false,
  et = true,
  qe = false,
  Rn = false,
  ko = 0,
  la = "fps - | frame -",
  Eo = 0,
  se = false,
  De = false,
  Ve = null,
  ae = "idle",
  pt = '',
  Q = 1,
  lt = 0,
  qt = null,
  ke = [],
  Y = new Map(),
  at = new Map(),
  ce = [],
  Et = new Map(),
  Pe = new Yn(),
  hi = [],
  Je = [],
  Ha = [],
  Xt = [],
  pi = '',
  sceneFilename = ya.split('/').pop(),
  Bt = -1,
  zt = null;
function secondaryPathCmds(a) {
  ce = a, secondaryOptionList();
}
function secondaryOptionList() {
  Et.clear();
  for (let secondaryNotifyFn of ce) Et.set(secondaryNotifyFn.name, secondaryNotifyFn);
  for (let secondaryNotifyFn of Pe.list()) Et.set(secondaryNotifyFn.name, secondaryNotifyFn);
  let primaryCommitFn = Pe.list().filter(a => a.kind).map(a => a.name);
  ke = [...new Set([...ce.map(a => a.name), ...primaryCommitFn])];
}
function effectSpec(a) {
  if (!Array.isArray(a) || !a.length) return 0;
  let n = 0;
  for (let secondaryNotifyFn of a) {
    let secondaryCancelFn = secondaryNotifyFn || {};
    Pe.add(secondaryCancelFn) && n++;
    let secondaryCharOffset = secondaryCancelFn.name || String(secondaryCancelFn.url || '').split('/').pop(),
      secondaryCleanupFn = secondaryCharOffset ? Pe.byFileName(secondaryCharOffset) : null;
    secondaryCleanupFn && (secondaryCleanupFn.isVideo || secondaryCleanupFn.isAudio) && !ye.has(secondaryCleanupFn.name) && (Me.push({
      name: secondaryCleanupFn.name,
      src: secondaryCleanupFn.url
    }), ye.set(secondaryCleanupFn.name, secondaryCleanupFn.url));
  }
  return n && secondaryOptionList(), primaryCanvasCtx("[API] " + n + " media package didaftarkan (" + Pe.list().length + " total)."), n;
}
function primaryFrameData() {
  for (let secondaryNotifyFn of Pe.list()) {
    ye.delete(secondaryNotifyFn.name);
    let findIndex = Me.findIndex(a => a.name === secondaryNotifyFn.name);
    findIndex >= 0 && Me.splice(findIndex, 1);
  }
  Pe.clear(), secondaryOptionList();
}
function pendingFooterEl(a) {
  return a ? Et.get(a) || notifyFn(Pe, a, hi) : null;
}
function headerEl() {
  hi = [];
  let primaryIndexMap = a => {
    for (let secondaryNotifyFn of a.media || []) hi.push(secondaryNotifyFn);
    for (let secondaryNotifyFn of a.layers || []) secondaryNotifyFn.scene && primaryIndexMap(secondaryNotifyFn.scene);
  };
  val && primaryIndexMap(val);
}
function primaryPlayState(a) {
  let primaryEntryList = pendingFooterEl(a),
    secondaryNotifyFn = primaryEntryList ? primaryEntryList.src || primaryEntryList.url : Sn + encodeURIComponent(a);
  if (at.has(secondaryNotifyFn)) return at.get(secondaryNotifyFn);
  if (/\.(mp4|webm|ogv|mov|m4v)$/i.test(a) || primaryEntryList && primaryEntryList.isVideo) {
    let videoEl = document.createElement("video");
    return videoEl.src = secondaryNotifyFn, videoEl.muted = true, videoEl.loop = true, videoEl.playsInline = true, videoEl.preload = "auto", at.set(secondaryNotifyFn, videoEl), mediaAsset(), videoEl;
  }
  let image = new Image();
  return image.src = secondaryNotifyFn, at.set(secondaryNotifyFn, image), image;
}
function heightPx(a) {
  let primaryEntryList = primaryPlayState(a);
  return primaryEntryList.tagName === "VIDEO" ? primaryEntryList.readyState >= 1 ? Promise.resolve(primaryEntryList) : new Promise(secondaryCanvasCtx => {
    primaryEntryList.addEventListener("loadedmetadata", () => secondaryCanvasCtx(primaryEntryList), {
      once: true
    }), primaryEntryList.addEventListener("error", () => secondaryCanvasCtx(primaryEntryList), {
      once: true
    });
  }) : primaryEntryList.complete && primaryEntryList.naturalWidth ? Promise.resolve(primaryEntryList) : new Promise(secondaryCanvasCtx => {
    primaryEntryList.addEventListener("load", () => secondaryCanvasCtx(primaryEntryList), {
      once: true
    }), primaryEntryList.addEventListener("error", () => {
      primaryCanvasCtx("[MEDIA] Gagal memuat " + a), secondaryCanvasCtx(primaryEntryList);
    }, {
      once: true
    });
  });
}
function secondaryBoundsBox() {
  let map = new Map();
  if (!val) return map;
  let primaryIndexMap = a => {
      if (!a) return '';
      let secondaryOffsetVec = Y.get(a);
      if (secondaryOffsetVec) return secondaryOffsetVec;
      let primaryEntryList = pendingFooterEl(a);
      return primaryEntryList ? primaryEntryList.name : '';
    },
    primaryStateMap = a => {
      for (let secondaryNotifyFn of a.media || []) {
        if ((secondaryNotifyFn.type || '').toLowerCase().startsWith("audio")) continue;
        let primaryEntryList = primaryIndexMap(secondaryNotifyFn.uri);
        primaryEntryList && map.set(secondaryNotifyFn.uri, primaryPlayState(primaryEntryList));
      }
      for (let secondaryNotifyFn of a.layers || []) {
        for (let secondaryCancelFn of [secondaryNotifyFn.fillVideo, secondaryNotifyFn.fillImage]) {
          if (!secondaryCancelFn || map.has(secondaryCancelFn)) continue;
          let primaryEntryList = primaryIndexMap(secondaryCancelFn);
          primaryEntryList && map.set(secondaryCancelFn, primaryPlayState(primaryEntryList));
        }
        secondaryNotifyFn.scene && primaryStateMap(secondaryNotifyFn.scene);
      }
    };
  return primaryStateMap(val), map;
}
function getPos() {
  let container = document.getElementById("mc-preview-stage") || (typeof wi !== 'undefined' ? wi : null) || document.getElementById("stage");
  if (!container || typeof re === 'undefined' || !re) return;
  let getBoundingClientRect = container.getBoundingClientRect(),
    secondaryNotifyFn = (re.width && re.height) ? (re.width / re.height) : (9 / 16),
    n = 24,
    formatFn = Math.max(100, getBoundingClientRect.width - n),
    lookupMap = Math.max(100, getBoundingClientRect.height - n),
    secondaryCancelFn = lookupMap * secondaryNotifyFn;
  secondaryCancelFn > formatFn && (secondaryCancelFn = formatFn, lookupMap = secondaryCancelFn / secondaryNotifyFn);
  re.style.width = Math.round(secondaryCancelFn) + 'px';
  re.style.height = Math.round(lookupMap) + 'px';
  let dbg = document.getElementById("debugCanvas");
  if (dbg) {
    dbg.style.width = re.style.width;
    dbg.style.height = re.style.height;
  }
  try {
    V = true;
  } catch {}
}
window.addEventListener("resize", getPos), window.addEventListener("orientationchange", () => setTimeout(getPos, 150));
var Yc = /\.(mp4|webm|ogv|mov|m4v)$/i;
function shaderProg(a, b) {
  return !!(b && b.isVideo) || Yc.test(a || '');
}
function primaryGroupNode(a, b = "thumb", {
  preview: c = true
} = {}) {
  let secondaryNotifyFn = a ? pendingFooterEl(a) : null,
    secondaryCancelFn = secondaryNotifyFn ? secondaryNotifyFn.src || secondaryNotifyFn.url : '';
  if (!secondaryCancelFn) {
    let divEl = document.createElement("div");
    return divEl.className = b + " thumb-empty", divEl.textContent = '?', divEl;
  }
  let secondaryCharOffset;
  return shaderProg(a, secondaryNotifyFn) ? (secondaryCharOffset = document.createElement("video"), secondaryCharOffset.muted = true, secondaryCharOffset.playsInline = true, secondaryCharOffset.preload = "metadata", secondaryCharOffset.src = secondaryCancelFn.includes('#') ? secondaryCancelFn : secondaryCancelFn + "#t=0.1") : (secondaryCharOffset = document.createElement("img"), secondaryCharOffset.alt = a, secondaryCharOffset.loading = "lazy", secondaryCharOffset.src = secondaryCancelFn), secondaryCharOffset.className = b, secondaryCharOffset.title = a, c && secondaryCharOffset.addEventListener("click", secondaryCanvasCtx => {
    secondaryCanvasCtx.stopPropagation(), pendingToolbarEl(a);
  }), secondaryCharOffset;
}
function pendingToolbarEl(a) {
  let primaryEntryList = pendingFooterEl(a);
  if (!primaryEntryList) return;
  let secondaryNotifyFn = primaryEntryList.src || primaryEntryList.url,
    lightboxBody = document.getElementById("lightboxBody");
  lightboxBody.innerHTML = '';
  let secondaryCancelFn;
  shaderProg(a, primaryEntryList) ? (secondaryCancelFn = document.createElement("video"), secondaryCancelFn.controls = true, secondaryCancelFn.loop = true, secondaryCancelFn.muted = true, secondaryCancelFn.playsInline = true, secondaryCancelFn.autoplay = true) : (secondaryCancelFn = document.createElement("img"), secondaryCancelFn.alt = a), secondaryCancelFn.src = secondaryNotifyFn, lightboxBody.appendChild(secondaryCancelFn), document.getElementById("lightboxTitle").textContent = a, document.getElementById("lightbox").showModal();
}
function footerEl() {
  ra.innerHTML = '';
  let slotCount = document.getElementById("slotCount"),
    primaryCommitFn = val.media.filter(a => {
      let toLowerCase = (a.type || '').toLowerCase();
      return toLowerCase.startsWith("audio") ? false : toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || !!a.uri;
    });
  if (slotCount && (slotCount.textContent = primaryCommitFn.length ? primaryCommitFn.length + " slot" : ''), Tn && muteState(primaryCommitFn), !primaryCommitFn.length) {
    ra.innerHTML = "<div class=\"empty\">Preset ini tidak memakai foto atau video.</div>";
    return;
  }
  primaryCommitFn.forEach((a, b) => {
    let startsWith = (a.type || '').toLowerCase().startsWith("video"),
      divEl = document.createElement("div");
    divEl.className = "slot";
    let divEl2 = document.createElement("div");
    divEl2.className = "thumb-holder";
    let primaryIndexMap = secondaryCanvasCtx => {
        divEl2.innerHTML = '', divEl2.appendChild(primaryGroupNode(secondaryCanvasCtx));
      },
      divEl3 = document.createElement("div");
    divEl3.className = "slot-body";
    let divEl4 = document.createElement("div");
    divEl4.className = "slot-title";
    let spanEl = document.createElement("span");
    spanEl.className = "badge" + (startsWith ? " video" : ''), spanEl.textContent = startsWith ? "Video" : "Gambar";
    let spanEl2 = document.createElement("span");
    spanEl2.textContent = "Slot " + (b + 1), divEl4.appendChild(spanEl), divEl4.appendChild(spanEl2);
    let divEl5 = document.createElement("div");
    divEl5.className = "slot-sub", divEl5.textContent = String(a.uri || '').split('/').pop(), divEl5.title = a.uri || '';
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn swap-btn", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-loop\"/></svg><span>Ganti media</span>";
    let secondaryNotifyFn = Y.get(a.uri) || ke[0] || '',
      primaryStateMap = async secondaryCanvasCtx => {
        secondaryNotifyFn = secondaryCanvasCtx, Y.set(a.uri, secondaryCanvasCtx), primaryIndexMap(secondaryCanvasCtx), pixelSpan(), await secondaryEntryList("media:pick", "Memuat " + secondaryCanvasCtx + '…', async () => {
          await heightPx(secondaryCanvasCtx), secondarySpanMs.setImages(secondaryBoundsBox()), V = true;
        });
      };
    Y.set(a.uri, secondaryNotifyFn), primaryIndexMap(secondaryNotifyFn), buttonEl.addEventListener("click", () => bind(secondaryNotifyFn, primaryStateMap, "Ganti media — Slot " + (b + 1))), divEl3.appendChild(divEl4), divEl3.appendChild(divEl5), divEl3.appendChild(buttonEl), divEl.appendChild(divEl2), divEl.appendChild(divEl3), ra.appendChild(divEl);
  });
}
var vo = document.getElementById("mediaPickerDlg"),
  da = document.getElementById("mediaPickerGrid"),
  Zc = document.getElementById("mediaPickerTitle");
function bind(a, b, c) {
  c && (Zc.textContent = c), da.innerHTML = '', ke.length || (da.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada foto/video. Impor dulu lewat \"Galeri media\".</div>");
  for (let secondaryNotifyFn of ke) {
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "g-item pick-btn" + (secondaryNotifyFn === a ? " g-current" : ''), buttonEl.appendChild(primaryGroupNode(secondaryNotifyFn, "g-thumb", {
      preview: false
    }));
    let divEl = document.createElement("div");
    divEl.className = "g-meta", divEl.textContent = secondaryNotifyFn, divEl.title = secondaryNotifyFn, buttonEl.appendChild(divEl), buttonEl.addEventListener("click", () => {
      vo.close(), b(secondaryNotifyFn);
    }), da.appendChild(buttonEl);
  }
  vo.showModal();
}
function frameData() {
  let audioRows = document.getElementById("audioRows");
  if (!audioRows) return;
  audioRows.innerHTML = '';
  let primaryEndMs = [];
  val && val.audio && val.audio.length ? val.audio.forEach((a, b) => {
    primaryEndMs.push({
      id: a.id || "audio-" + b,
      label: a.label || "Track Audio " + (b + 1),
      src: a.src,
      startTime: a.startTime,
      endTime: a.endTime,
      inTime: a.inTime || 0
    });
  }) : primaryEndMs.push({
    id: "main-audio",
    label: "Audio utama",
    src: kt,
    startTime: 0,
    endTime: val ? val.totalTime : 0
  }), primaryEndMs.forEach((a, b) => {
    let {
      url: primaryEntryList,
      name: primaryColumnEl
    } = secondaryStageEl(a);
    !fe.has(a.id) && primaryColumnEl && fe.set(a.id, primaryColumnEl);
    let divEl = document.createElement("div");
    divEl.className = "track";
    let divEl2 = document.createElement("div");
    divEl2.className = "track-head";
    let spanEl = document.createElement("span");
    spanEl.className = "badge audio", spanEl.textContent = "Audio " + (b + 1);
    let strongEl = document.createElement("strong");
    strongEl.textContent = a.label, strongEl.title = a.label;
    let spanEl2 = document.createElement("span");
    spanEl2.className = "track-time", spanEl2.textContent = (a.startTime / 1000).toFixed(1) + "s - " + (a.endTime / 1000).toFixed(1) + 's', divEl2.appendChild(spanEl), divEl2.appendChild(strongEl), divEl2.appendChild(spanEl2);
    let selectEl = document.createElement("select");
    selectEl.setAttribute("aria-label", "File audio untuk track " + (b + 1));
    for (let secondaryNotifyFn of Me) {
      let optionEl = document.createElement("option");
      optionEl.value = secondaryNotifyFn.name, optionEl.textContent = secondaryNotifyFn.name, selectEl.appendChild(optionEl);
    }
    selectEl.value = fe.get(a.id) || Me[0]?.["name"] || '', selectEl.addEventListener("change", () => {
      let secondaryNotifyFn = selectEl.value;
      fe.set(a.id, secondaryNotifyFn), primaryMuteState(), primaryKeyframeRec({
        force: true
      }), primaryCanvasCtx("[AUDIO] Layer Audio " + (b + 1) + " (\"" + a.label + "\") menggunakan: " + secondaryNotifyFn);
    });
    let labelEl = document.createElement("label");
    labelEl.className = "btn sm", labelEl.innerHTML = ut.upload + "<span>Unggah audio baru</span>";
    let inputEl = document.createElement("input");
    inputEl.type = "file", inputEl.accept = "audio/*,video/*", inputEl.hidden = true, inputEl.addEventListener("change", secondaryCanvasCtx => {
      let secondaryNotifyFn = secondaryCanvasCtx.target.files[0];
      secondaryCanvasCtx.target.value = '', secondaryNotifyFn && (fe.set(a.id, secondaryNotifyFn.name), primaryPathCmds(secondaryNotifyFn), primaryCanvasCtx("[AUDIO] Layer Audio " + (b + 1) + " (\"" + a.label + "\") diganti file: " + secondaryNotifyFn.name));
    }), labelEl.appendChild(inputEl), divEl.appendChild(divEl2), divEl.appendChild(selectEl), divEl.appendChild(labelEl), audioRows.appendChild(divEl);
  }), Tn && loopState(primaryEndMs);
}
var dt = 112,
  ht = {
    image: {
      bg: "#1f6f9f",
      text: "#a6e3ff"
    },
    video: {
      bg: "#2d5fb0",
      text: "#b7d0ff"
    },
    audio: {
      bg: "#2a7a4b",
      text: "#a8f0c8"
    },
    text: {
      bg: "#7245a3",
      text: "#e2c6ff"
    },
    shape: {
      bg: "#3d4f9a",
      text: "#c1ceff"
    },
    camera: {
      bg: "#8c4414",
      text: "#ffd2b3"
    },
    embedScene: {
      bg: "#8a6a1f",
      text: "#ffe2a0"
    },
    default: {
      bg: "#3a3f55",
      text: "#c9cde0"
    }
  };
function sort(a, b, c) {
  let formatFn = Math.max(1, c - b),
    set = new Set(),
    primaryIndexMap = secondaryCanvasCtx => {
      if (!(!secondaryCanvasCtx || !Array.isArray(secondaryCanvasCtx.kfs))) {
        for (let secondaryCancelFn of secondaryCanvasCtx.kfs) Number.isFinite(secondaryCancelFn.t) && set.add(Math.round(b + secondaryCancelFn.t * formatFn));
      }
    },
    secondaryNotifyFn = a.transform || {};
  primaryIndexMap(secondaryNotifyFn.location), primaryIndexMap(secondaryNotifyFn.scale), primaryIndexMap(secondaryNotifyFn.rotation), primaryIndexMap(secondaryNotifyFn.opacity), primaryIndexMap(a.size), primaryIndexMap(a.startAngle), primaryIndexMap(a.endAngle);
  for (let secondaryCancelFn of a.effects || []) for (let secondaryCharOffset of secondaryCancelFn.params || []) primaryIndexMap(secondaryCharOffset.channel);
  return [...set].sort((secondaryCanvasCtx, activeLayerItem) => secondaryCanvasCtx - activeLayerItem);
}
function secondaryComputeFn(a) {
  let primaryIndexMap = secondaryCanvasCtx => Math.max(0, Math.min(255, Math.round((Number(secondaryCanvasCtx) || 0) * 255))).toString(16).padStart(2, '0');
  return '#' + primaryIndexMap(a[0]) + primaryIndexMap(a[1]) + primaryIndexMap(a[2]) + (a[3] === void 0 ? 'ff' : primaryIndexMap(a[3]));
}
function texHandle(a) {
  let secondaryNotifyFn = a.fillVideo || a.fillImage || a.src || '';
  if (secondaryNotifyFn && secondarySpanMs && secondarySpanMs.images && secondarySpanMs.images.get) {
    let secondaryOffsetVec = secondarySpanMs.images.get(secondaryNotifyFn);
    if (secondaryOffsetVec) return secondaryOffsetVec;
  }
  return secondaryNotifyFn ? '' : a.tag === "camera" ? "camera" : a.tag === "text" ? "text" : secondaryPitchFlag(a) ? "group" : a.fillColor && a.fillColor.length >= 3 ? secondaryComputeFn(a.fillColor) : '';
}
var gi = [],
  nl = 26,
  il = 24;
function primaryFontEntry(a, b) {
  let secondaryNotifyFn = a.getContext && a.getContext('2d');
  if (!secondaryNotifyFn) return;
  let secondaryCancelFn = a.width,
    secondaryCharOffset = a.height;
  if (secondaryNotifyFn.clearRect(0, 0, secondaryCancelFn, secondaryCharOffset), typeof b == "string" && b !== "text" && b !== "group" && b !== "camera" && b.charAt(0) === '#') {
    secondaryNotifyFn.fillStyle = b, secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset), secondaryNotifyFn.strokeStyle = "rgba(255,255,255,.2)", secondaryNotifyFn.strokeRect(2.5, 2.5, secondaryCancelFn - 5, secondaryCharOffset - 5);
    return;
  }
  if (b === "camera") {
    secondaryNotifyFn.fillStyle = "#2d1607", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset);
    secondaryNotifyFn.fillStyle = "#ff9a3c", secondaryNotifyFn.beginPath();
    secondaryNotifyFn.roundRect ? secondaryNotifyFn.roundRect(4, 7, 11, 10, 2) : secondaryNotifyFn.rect(4, 7, 11, 10);
    secondaryNotifyFn.fill();
    secondaryNotifyFn.beginPath(), secondaryNotifyFn.moveTo(16, 9.5), secondaryNotifyFn.lineTo(21, 7), secondaryNotifyFn.lineTo(21, 17), secondaryNotifyFn.lineTo(16, 14.5), secondaryNotifyFn.closePath(), secondaryNotifyFn.fill();
    return;
  }
  if (b === "text" || b === "group") {
    secondaryNotifyFn.fillStyle = "#1a1f2c", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset), secondaryNotifyFn.fillStyle = "#c8d0e8", secondaryNotifyFn.font = "bold 12px ui-sans-serif, system-ui", secondaryNotifyFn.textBaseline = "middle", secondaryNotifyFn.fillText(b === "text" ? 'T' : 'es', b === "text" ? 9 : 6, secondaryCharOffset / 2 + 1);
    return;
  }
  if (!b || typeof b != "object") {
    secondaryNotifyFn.fillStyle = "#12151d", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset);
    return;
  }
  let secondaryCleanupFn = b.videoWidth || b.naturalWidth || b.width || 0,
    secondarySlotIndex = b.videoHeight || b.naturalHeight || b.height || 0;
  if (!secondaryCleanupFn || !secondarySlotIndex) {
    secondaryNotifyFn.fillStyle = "#12151d", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset);
    return;
  }
  let formatFn = Math.max(secondaryCancelFn / secondaryCleanupFn, secondaryCharOffset / secondarySlotIndex),
    secondaryDeltaMs = secondaryCleanupFn * formatFn,
    secondaryRateVal = secondarySlotIndex * formatFn;
  try {
    secondaryNotifyFn.drawImage(b, (secondaryCancelFn - secondaryDeltaMs) / 2, (secondaryCharOffset - secondaryRateVal) / 2, secondaryDeltaMs, secondaryRateVal);
  } catch {
    secondaryNotifyFn.fillStyle = "#12151d", secondaryNotifyFn.fillRect(0, 0, secondaryCancelFn, secondaryCharOffset);
  }
}
function pendingOptionList(a) {
  let toLowerCase = (a.fillType || '').toLowerCase(),
    toLowerCase2 = (a.tag || '').toLowerCase();
  return toLowerCase2 === "camera" ? ht.camera : toLowerCase2 === "audio" || toLowerCase === "audio" ? ht.audio : toLowerCase === "image" || toLowerCase === "photo" ? ht.image : toLowerCase === "video" ? ht.video : toLowerCase2 === "text" ? ht.text : toLowerCase2 === "embedscene" ? ht.embedScene : toLowerCase2 === "shape" ? ht.shape : ht.default;
}
var je = 3,
  Bn = false,
  yt = null,
  ri = false,
  te = a => String(a).replace(/[&<>"']/g, secondaryCanvasCtx => ({
    '&': "&amp;",
    '<': "&lt;",
    '>': "&gt;",
    '\x22': "&quot;",
    '\x27': "&#39;"
  })[secondaryCanvasCtx]),
  Nn = (a, b) => String(a.id || b);
function toolbarEl() {
  return je / 100;
}
function getEl() {
  return document.getElementById("timeline-body");
}
function strideBytes(a) {
  return !!(secondarySpanMs && secondarySpanMs.hiddenLayers && secondarySpanMs.hiddenLayers.has(a.id));
}
function secondaryCursorPos(a, b) {
  je = Math.min(20, Math.max(0.2, a)), b && (Bn = true);
  let tlZoom = document.getElementById("tl-zoom");
  tlZoom.value = String(je), secondaryInputList(tlZoom), document.getElementById("tl-zoom-label").textContent = je.toFixed(1) + 'x', val && exportCfg();
}
function secondaryWarningList() {
  let primaryEntryList = getEl();
  if (!val || !primaryEntryList || primaryEntryList.clientWidth < 160) return false;
  let secondaryNotifyFn = primaryEntryList.clientWidth - dt - 6;
  return Bn = false, secondaryCursorPos(secondaryNotifyFn / Math.max(1, val.totalTime / 100), false), true;
}
function scaleVal(a) {
  !val || !secondarySpanMs || !Bn && secondaryWarningList() || (exportCfg(), a && _n());
}
function _n() {
  let primaryEntryList = getEl();
  if (!primaryEntryList || primaryEntryList.clientWidth < 40) return;
  let secondaryNotifyFn = dt + Math.round(H * toolbarEl());
  (secondaryNotifyFn < primaryEntryList.scrollLeft + dt || secondaryNotifyFn > primaryEntryList.scrollLeft + primaryEntryList.clientWidth - 16) && (primaryEntryList.scrollLeft = Math.max(0, secondaryNotifyFn - dt - 32));
}
function primaryBoundsBox() {
  let primaryCommitFn = secondaryLoopState().layers.map((a, b) => ({
    layer: a,
    key: Nn(a, b)
  })).filter(a => secondaryPitchFlag(a.layer)).map(a => a.key);
  if (!primaryCommitFn.length) return false;
  let some2 = primaryCommitFn.some(a => !Ie.has(a));
  return primaryCommitFn.forEach(a => {
    some2 ? Ie.add(a) : Ie.delete(a);
  }), exportCfg(), some2;
}
function pendingStageEl(a) {
  let tlGroups = document.getElementById("tl-groups");
  if (!tlGroups) return;
  let primaryCommitFn = (a || []).filter(secondaryPitchFlag);
  if (tlGroups.hidden = primaryCommitFn.length === 0, !primaryCommitFn.length) return;
  let every = primaryCommitFn.every((secondaryCanvasCtx, b) => Ie.has(Nn(secondaryCanvasCtx, (a || []).indexOf(secondaryCanvasCtx))));
  tlGroups.textContent = every ? "Tutup Semua Grup" : "Buka Semua Grup", tlGroups.title = every ? "Kembali " + primaryCommitFn.length + " grup ke tampilan ringkas" : "Tampilkan isi " + primaryCommitFn.length + " grup sekaligus", tlGroups.classList.toggle('on', every);
}
function dockEl() {
  let layerInfo = document.getElementById("layer-info");
  layerInfo && (layerInfo.innerHTML = "<div class=\"empty\">Ketuk blok layer untuk melihat detail dan preview medianya.</div>");
}
function primaryDirtyFlag(a) {
  if (secondarySpanMs) {
    secondarySpanMs.hiddenLayers || (secondarySpanMs.hiddenLayers = new Set()), secondarySpanMs.hiddenLayers.has(a.id) ? secondarySpanMs.hiddenLayers.delete(a.id) : secondarySpanMs.hiddenLayers.add(a.id);
    try {
      primaryKeyframeRec();
    } catch {}
    exportCfg(), V = true;
  }
}
function primaryLayerItem(a, b) {
  yt = a ? Nn(a, b) : null, secondarySpanMs && (secondarySpanMs.debugSelectedLayerId = a ? a.id : null), document.querySelectorAll(".tl-block").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.toggle("tl-selected", yt && secondaryCanvasCtx.dataset.key === yt)), document.querySelectorAll(".tl-label").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.toggle("sel", yt && secondaryCanvasCtx.dataset.key === yt)), document.querySelectorAll(".st-row").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.toggle("st-sel", yt && secondaryCanvasCtx.dataset.key === yt));
  if (a) codecInfo(a, b, a.ce || 0); else dockEl();
  V = true;
  try { if (typeof window.mcOnLayerSelected === "function") window.mcOnLayerSelected(a); } catch (e) {}
}
var be = [],
  kn = [];
function secondaryScaleVal() {
  be = [...new Set(be.map(a => Math.round(Number(a) || 0)).filter(a => a >= 0))].sort((a, b) => a - b);
}
function secondaryLookupMap() {
  be = (val && Array.isArray(val.bookmarks) ? val.bookmarks : []).slice(), secondaryScaleVal();
}
function canvasCtx(a) {
  let secondaryNotifyFn = a / 1000,
    floor = Math.floor(secondaryNotifyFn / 60);
  return floor ? floor + ':' + String(Math.floor(secondaryNotifyFn % 60)).padStart(2, '0') + '.' + String(Math.round(secondaryNotifyFn % 1 * 100)).padStart(2, '0') : secondaryNotifyFn.toFixed(2) + 's';
}
function primaryScaleVal() {
  if (!val) return false;
  let round = Math.round(H),
    findIndex = be.findIndex(a => Math.abs(a - round) < 60);
  if (findIndex >= 0) be.splice(findIndex, 1);
  else be.push(round);
  secondaryScaleVal();
  if (val) val.bookmarks = be.slice();
  blendSpec();
  primaryCanvasCtx(findIndex >= 0 ? "[BOOKMARK] Penanda " + canvasCtx(round) + " dihapus (" + be.length + " tersisa)." : "[BOOKMARK] Penanda " + canvasCtx(round) + " dibuat (" + be.length + " total).");
  return true;
}
function jumpPrevKeyframeOrBookmark(layer) {
  if (!val) return false;
  const points = new Set([0]);
  for (const b of be) points.add(b);
  const l = layer || (typeof mcLayerCur === "function" ? mcLayerCur() : null);
  if (l) {
    points.add(l.startTime || 0);
    if (l.endTime != null) points.add(l.endTime);
    const kfs = sort(l, l.startTime || 0, l.endTime != null ? l.endTime : val.totalTime);
    for (const k of kfs) points.add(k);
  } else if (val.layers) {
    for (const lyr of val.layers) {
      points.add(lyr.startTime || 0);
      if (lyr.endTime != null) points.add(lyr.endTime);
    }
  }
  const sorted = [...points].filter(p => p < H - 20).sort((a, b) => b - a);
  const target = sorted.length ? sorted[0] : 0;
  pendingOverlayEl(target);
  _n();
  return true;
}
function jumpNextKeyframeOrBookmark(layer) {
  if (!val) return false;
  const points = new Set([val.totalTime || 0]);
  for (const b of be) points.add(b);
  const l = layer || (typeof mcLayerCur === "function" ? mcLayerCur() : null);
  if (l) {
    points.add(l.startTime || 0);
    if (l.endTime != null) points.add(l.endTime);
    const kfs = sort(l, l.startTime || 0, l.endTime != null ? l.endTime : val.totalTime);
    for (const k of kfs) points.add(k);
  } else if (val.layers) {
    for (const lyr of val.layers) {
      points.add(lyr.startTime || 0);
      if (lyr.endTime != null) points.add(lyr.endTime);
    }
  }
  const sorted = [...points].filter(p => p > H + 20).sort((a, b) => a - b);
  const target = sorted.length ? sorted[0] : (val.totalTime || 0);
  pendingOverlayEl(target);
  _n();
  return true;
}
function pendingTrackEl(a) {
  return a > 0 ? jumpNextKeyframeOrBookmark() : jumpPrevKeyframeOrBookmark();
}
function blendSpec() {
  let timelineRuler = document.getElementById("timeline-ruler");
  let timelineTracks = document.getElementById("timeline-tracks");
  if (!timelineRuler) return;
  timelineRuler.querySelectorAll(".tl-bm-flag").forEach(a => a.remove());
  if (timelineTracks) timelineTracks.querySelectorAll(".tl-bm-line").forEach(a => a.remove());
  if (!val) {
    kn = [];
    return;
  }
  let primaryEntryList = toolbarEl();
  kn = [];
  for (let secondaryNotifyFn of be) {
    let pxLeft = dt + Math.round(secondaryNotifyFn * primaryEntryList);
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "tl-bm-flag", buttonEl.style.left = pxLeft + 'px', buttonEl.dataset.time = canvasCtx(secondaryNotifyFn), buttonEl.dataset.ms = String(secondaryNotifyFn), buttonEl.title = "Ke " + canvasCtx(secondaryNotifyFn) + " - klik kanan untuk membuang penanda", buttonEl.setAttribute("aria-label", buttonEl.title), buttonEl.addEventListener("click", a => {
      a.stopPropagation(), pendingOverlayEl(secondaryNotifyFn), _n();
    }), buttonEl.addEventListener("contextmenu", a => {
      a.preventDefault(), a.stopPropagation();
      let indexOf = be.indexOf(secondaryNotifyFn);
      indexOf >= 0 && be.splice(indexOf, 1);
      if (val) val.bookmarks = be.slice();
      blendSpec();
      primaryCanvasCtx("[BOOKMARK] Penanda " + canvasCtx(secondaryNotifyFn) + " dihapus.");
    }), timelineRuler.appendChild(buttonEl), kn.push(buttonEl);

    if (timelineTracks) {
      let lineEl = document.createElement("div");
      lineEl.className = "tl-bm-line";
      lineEl.style.left = pxLeft + 'px';
      lineEl.dataset.ms = String(secondaryNotifyFn);
      timelineTracks.appendChild(lineEl);
    }
  }
  primaryActiveItem();
  if (typeof window.mcOnBookmarksChanged === "function") window.mcOnBookmarksChanged(be, H);
}
function primaryActiveItem() {
  let hasNear = false;
  for (let n = 0; n < kn.length; n++) {
    let secondaryNotifyFn = be[n];
    let isAct = secondaryNotifyFn !== void 0 && Math.abs(secondaryNotifyFn - H) < 60;
    kn[n].classList.toggle("active", isAct);
    if (isAct) hasNear = true;
  }
  let timelineTracks = document.getElementById("timeline-tracks");
  if (timelineTracks) {
    timelineTracks.querySelectorAll(".tl-bm-line").forEach(line => {
      let ms = Number(line.dataset.ms);
      line.classList.toggle("active", Math.abs(ms - H) < 60);
    });
  }
  if (typeof window.mcOnPlayheadBookmarkState === "function") window.mcOnPlayheadBookmarkState(hasNear, H);
}
var wo = 0;
function sampleCount(a) {
  if (!gi.length) return;
  let now = performance.now();
  if (!(!a && now - wo < 250)) {
    wo = now;
    for (let secondaryNotifyFn of gi) secondaryNotifyFn.canvas.isConnected && primaryFontEntry(secondaryNotifyFn.canvas, secondaryNotifyFn.source);
  }
}
function renderWaveformSvgBars(layer, w, h) {
  let bars = [];
  const barSpacing = 4;
  const barWidth = 2.5;
  const count = Math.max(1, Math.floor(w / barSpacing));
  const midY = h / 2;
  let pendingButtonEl = (layer.id || "") + (layer.label || "") + (layer.src || "");
  let hash = 0;
  for (let i = 0; i < pendingButtonEl.length; i++) {
    hash = ((hash << 5) - hash) + pendingButtonEl.charCodeAt(i);
    hash |= 0;
  }
  for (let i = 0; i < count; i++) {
    let x = i * barSpacing + 1;
    let norm = (i / Math.max(1, count));
    let amplitude = 0.4;
    if (layer.peaks && layer.peaks.length > 0) {
      let pIdx = Math.floor(norm * layer.peaks.length);
      amplitude = Math.max(0.12, Math.min(1, layer.peaks[pIdx] || 0.12));
    } else {
      let s1 = Math.sin(norm * 18.0 + hash * 0.1);
      let s2 = Math.cos(norm * 42.0 + hash * 0.05);
      let s3 = Math.sin(norm * 90.0 + (i % 7));
      amplitude = Math.abs(s1 * 0.45 + s2 * 0.35 + s3 * 0.2);
      let env = Math.sin(Math.min(1, Math.max(0, norm)) * Math.PI);
      amplitude = Math.min(1, Math.max(0.12, amplitude * (0.4 + 0.6 * env)));
    }
    let barH = Math.max(3, Math.round(amplitude * (h - 6)));
    let y = Math.round(midY - barH / 2);
    bars.push(`<rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="1.2" fill="#00ffa8" opacity="0.85" />`);
  }
  return bars.join("");
}
function decodeAudioPeaks(layer, url) {
  if (!url || layer.peaks) return;
  try {
    if (!window.__AM_AUDIO_CTX) {
      const ACtx = window.AudioContext || window.webkitAudioContext;
      if (ACtx) window.__AM_AUDIO_CTX = new ACtx();
    }
    const actx = window.__AM_AUDIO_CTX;
    if (!actx) return;
    fetch(url)
      .then(res => res.arrayBuffer())
      .then(buf => actx.decodeAudioData(buf))
      .then(audioBuf => {
        const rawData = audioBuf.getChannelData(0);
        const samples = 120;
        const blockSize = Math.floor(rawData.length / samples);
        const peaks = [];
        for (let i = 0; i < samples; i++) {
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(rawData[i * blockSize + j]);
          }
          peaks.push(Math.min(1, (sum / blockSize) * 2.8));
        }
        layer.peaks = peaks;
        if (exportCfg) exportCfg();
      })
      .catch(() => {});
  } catch (e) {}
}
function exportCfg() {
  let timelineTracks = document.getElementById("timeline-tracks"),
    timelineInner = document.getElementById("timeline-inner"),
    layersCount = document.getElementById("layers-count");
  if (!timelineTracks || !timelineInner) return;
  secondaryHandlerFn(), timelineTracks.innerHTML = '';
  let primaryEntryList = secondaryLoopState(),
    secondaryNotifyFn = primaryEntryList.layers;
  if (!secondaryNotifyFn.length) {
    timelineTracks.innerHTML = "<div class=\"empty\">Scene ini tidak punya layer.</div>", layersCount && (layersCount.textContent = ''), dockEl();
    return;
  }
  gi = [];
  let secondaryCancelFn = val.totalTime || 1;
  layersCount && (layersCount.textContent = secondaryNotifyFn.length + " layer" + (groupStack.length ? " (scene " + groupStack.length + ')' : '')), secondarySpanMs && !secondarySpanMs.hiddenLayers && (secondarySpanMs.hiddenLayers = new Set());
  let primaryColumnEl = toolbarEl(),
    formatFn = Math.max(160, Math.round(secondaryCancelFn * primaryColumnEl));
  timelineInner.style.width = dt + formatFn + 'px';
  let reverse = [...secondaryNotifyFn].reverse(),
    secondaryCharOffset = null;
  function childNode(a, b, c, d) {
    let primaryOutputList = Nn(a, b),
      primaryFooterEl = strideBytes(a),
      secondaryCleanupFn = primaryOutputList === yt;
    secondaryCleanupFn && (secondaryCharOffset = {
      layer: a,
      xmlIndex: b
    }), a.ce = d;
    let divEl = document.createElement("div");
    divEl.className = "tl-track" + (c > 0 ? " tl-sub-track" : '');
    divEl.__layer = a;
    let divEl2 = document.createElement("div");
    divEl2.className = "tl-label" + (primaryFooterEl ? " tl-hidden" : '') + (secondaryCleanupFn ? " sel" : '') + (c > 0 ? " tl-sub-label" : ''), divEl2.dataset.key = primaryOutputList, divEl2.title = a.label || a.id || "Layer " + (b + 1), c > 0 && (divEl2.style.paddingLeft = c * 14 + 'px');
    let buttonEl = document.createElement("button");
    if (buttonEl.type = "button", buttonEl.className = "tl-eye" + (primaryFooterEl ? " off" : ''), buttonEl.setAttribute("aria-label", primaryFooterEl ? "Tampilkan layer" : "Sembunyikan layer"), buttonEl.innerHTML = primaryFooterEl ? ut.eyeOff : ut.eye, buttonEl.addEventListener("click", secondaryCanvasCtx => {
      secondaryCanvasCtx.stopPropagation(), primaryDirtyFlag(a);
    }), divEl2.appendChild(buttonEl), secondaryPitchFlag(a)) {
      let has = Ie.has(primaryOutputList),
        buttonEl2 = document.createElement("button");
      buttonEl2.type = "button", buttonEl2.className = "tl-chev" + (has ? '' : " closed"), buttonEl2.textContent = has ? '▾' : '▸', buttonEl2.title = has ? "Tutup isi grup" : "Lihat isi grup", buttonEl2.setAttribute("aria-label", buttonEl2.title), buttonEl2.addEventListener("click", secondaryCanvasCtx => {
        secondaryCanvasCtx.stopPropagation(), depthLevel(primaryOutputList);
      }), divEl2.appendChild(buttonEl2);
    }
    let spanEl = document.createElement("span");
    spanEl.className = "tl-thumb", spanEl.title = "Lihat isi layer di posisi ini";
    if (a.tag === "audio") {
      spanEl.innerHTML = `<img src="./icons/mc_ic_audio.svg" style="width:18px;height:18px;filter:brightness(0) invert(1) drop-shadow(0 0 2px #00ffa8);" alt="Audio">`;
      spanEl.addEventListener("click", secondaryCanvasCtx => {
        secondaryCanvasCtx.stopPropagation(), primaryLayerItem(a, b), pendingOverlayEl(secondarySlotIndex);
      });
    } else {
      let canvasEl = document.createElement("canvas");
      canvasEl.width = nl, canvasEl.height = il, spanEl.appendChild(canvasEl);
      let primaryToolbarEl = texHandle(a);
      primaryFontEntry(canvasEl, primaryToolbarEl), primaryToolbarEl && typeof primaryToolbarEl == "object" && (canvasEl.dataset.thumb = "live", gi.push({
        canvas: canvasEl,
        source: primaryToolbarEl
      })), spanEl.addEventListener("click", secondaryCanvasCtx => {
        secondaryCanvasCtx.stopPropagation(), primaryLayerItem(a, b), pendingOverlayEl(secondarySlotIndex);
      });
    }
    divEl2.appendChild(spanEl);
    let spanEl2 = document.createElement("span");
    spanEl2.textContent = a.label || a.id || 'L' + (b + 1), divEl2.appendChild(spanEl2);
    let divEl3 = document.createElement("div");
    divEl3.className = "tl-canvas-area", divEl3.style.width = formatFn + 'px';
    let secondarySlotIndex = d + (a.startTime || 0),
      secondaryDeltaMs = d + (a.endTime || secondaryCancelFn),
      lookupMap = Math.max(0, secondaryDeltaMs - secondarySlotIndex),
      round = Math.round(secondarySlotIndex * primaryColumnEl),
      updateFn = Math.max(4, Math.round(lookupMap * primaryColumnEl)),
      primaryDockEl = pendingOptionList(a),
      divEl4 = document.createElement("div");
    divEl4.className = "tl-block" + (primaryFooterEl ? " tl-hidden-block" : '') + (secondaryCleanupFn ? " tl-selected" : '') + (c > 0 ? " tl-sub-block" : '') + (a.tag === "audio" ? " tl-audio-block" : ''), divEl4.dataset.key = primaryOutputList;
    let secondaryRateVal = c > 0 ? primaryDockEl.bg + 'bb' : primaryDockEl.bg;
    divEl4.style.cssText = "left:" + round + "px;width:" + updateFn + "px;background:" + secondaryRateVal + ";color:" + primaryDockEl.text + ';';
    let setDrop = secondaryCanvasCtx => {
        if (!secondaryCanvasCtx || !secondaryCanvasCtx.dataTransfer || ![...secondaryCanvasCtx.dataTransfer.types].includes("Files")) return;
        secondaryCanvasCtx.preventDefault(), secondaryCanvasCtx.dataTransfer.dropEffect = "copy", divEl.classList.add("tl-drop");
      },
      clearDrop = () => divEl.classList.remove("tl-drop"),
      dropReplace = secondaryCanvasCtx => {
        clearDrop(), vn = 0, document.body.classList.remove("dragging");
        if (!secondaryCanvasCtx || !secondaryCanvasCtx.dataTransfer) return;
        let files2 = [...(secondaryCanvasCtx.dataTransfer.files || [])];
        if (!files2.length || a.fillType !== "media") return;
        let uri2 = a.fillVideo || a.fillImage,
          slot2 = (val.media || []).find(primaryFrameTime => primaryFrameTime.uri === uri2);
        if (!slot2) return;
        secondaryCanvasCtx.preventDefault(), secondaryCanvasCtx.stopPropagation(), replaceMediaForLayer(a, files2[0]);
      };
    for (let el of [divEl, divEl2, divEl4, spanEl]) el.addEventListener("dragover", setDrop), el.addEventListener("dragleave", clearDrop), el.addEventListener("drop", dropReplace);
    let secondaryGainVal = a.label || a.id || '';
    if (a.tag === "audio") {
      let durSec = Math.max(0, ((a.endTime || 0) - (a.startTime || 0)) / 1000);
      let mins = Math.floor(durSec / 60);
      let secs = Math.floor(durSec % 60);
      let timeStr = (mins < 10 ? "0" : "") + mins + ":" + (secs < 10 ? "0" : "") + secs;
      divEl4.innerHTML = `
        <div class="tl-audio-header">
          <span class="tl-audio-title">${te(secondaryRateVal)}</span>
          <span class="tl-audio-dur">[${timeStr}]</span>
        </div>
        <svg class="tl-audio-waveform-svg" viewBox="0 0 ${Math.max(50, updateFn)} 28" preserveAspectRatio="none">
          ${renderWaveformSvgBars(a, Math.max(50, updateFn), 28)}
        </svg>
      `;
      divEl4.title = `${secondaryRateVal} [${timeStr}]`;
      let { url: aUrl } = secondaryStageEl(a);
      if (aUrl && !a.peaks) decodeAudioPeaks(a, aUrl);
    } else {
      updateFn > 28 ? divEl4.textContent = secondaryGainVal : divEl4.title = secondaryGainVal;
    }
    let primaryStageEl = sort(a, secondarySlotIndex, secondaryDeltaMs),
      secondaryWidthPx = primaryStageEl.length > 60 ? primaryStageEl.filter((secondaryCanvasCtx, activeLayerItem) => activeLayerItem % Math.ceil(primaryStageEl.length / 60) === 0) : primaryStageEl;
    for (let secondaryHeightPx of secondaryWidthPx) {
      let secondaryByteOffset = Math.round((secondaryHeightPx - d) * primaryColumnEl) - round;
      if (secondaryByteOffset < 0 || secondaryByteOffset > updateFn) continue;
      let iEl = document.createElement('i');
      iEl.className = "tl-kf" + (secondaryHeightPx <= secondarySlotIndex || secondaryHeightPx >= secondaryDeltaMs ? " tl-kf-edge" : ''), iEl.style.left = secondaryByteOffset + 'px', divEl4.appendChild(iEl);
    }
    let dragBase0 = d,
      dragStart0 = a.startTime || 0,
      dragEnd0 = a.endTime != null ? a.endTime : (val.totalTime || 0),
      mkEdge = (cls, side) => {
        let edgeEl = document.createElement("i");
        edgeEl.className = "tl-edge " + cls;
        edgeEl.title = side === "r" ? "Geser akhir layer" : "Geser awal layer";
        edgeEl.addEventListener("click", ev2 => ev2.stopPropagation());
        edgeEl.addEventListener("pointerdown", ev2 => {
          if (ev2.button != null && ev2.button !== 0) return;
          ev2.preventDefault(), ev2.stopPropagation();
          try { edgeEl.setPointerCapture(ev2.pointerId); } catch {}
          let snapBefore = sceneSnapshot();
          let x0 = ev2.clientX, scale0 = toolbarEl(), s0 = a.startTime || dragStart0,
            e0 = a.endTime != null ? a.endTime : dragEnd0, moved = false;
          let applyLive = () => {
            divEl4.style.left = Math.round((dragBase0 + (a.startTime || 0)) * scale0) + 'px';
            divEl4.style.width = Math.max(4, Math.round(((a.endTime || 0) - (a.startTime || 0)) * scale0)) + 'px';
          };
          let onMove = m => {
            let dx = (m.clientX - x0) / scale0;
            moved = Math.abs(m.clientX - x0) > 2;
            if (side === "r") a.endTime = Math.max(s0 + 100, e0 + dx);
            else a.startTime = Math.max(0, Math.min(e0 - 100, s0 + dx));
            moved && applyLive();
          };
          let onUp = () => {
            window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp), window.removeEventListener("pointercancel", onUp);
            if (!moved) {
              a.startTime = s0, a.endTime = e0;
              return;
            }
            pushUndo(snapBefore);
            V = true;
            mcExtendTotal(Math.max(a.startTime || 0, a.endTime || 0));
            primaryCanvasCtx("[EDIT] Layer \"" + (a.label || a.id) + "\" durasi " + Math.round(s0) + "→" + Math.round(e0) + " ms  (" + Math.round(a.startTime) + "–" + Math.round(a.endTime) + " ms)");
            exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
          };
          window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp), window.addEventListener("pointercancel", onUp);
        }, { passive: false });
        return edgeEl;
      };
    divEl4.appendChild(mkEdge("tl-edge-l", "l")), divEl4.appendChild(mkEdge("tl-edge-r", "r"));
    divEl4.addEventListener("pointerdown", ev2 => {
      if (ev2.button != null && ev2.button !== 0) return;
      if (ev2.target && ev2.target.classList && ev2.target.classList.contains("tl-edge")) return;
      let snapT = sceneSnapshot(), x0 = ev2.clientX, scaleT = toolbarEl(),
        s0 = a.startTime || 0, e0 = a.endTime != null ? a.endTime : (val.totalTime || 0), moved = false;
      const onMove = m => {
        let dx = m.clientX - x0;
        if (!moved && Math.abs(dx) < 5) return;
        moved = Math.abs(dx) >= 5;
        if (!moved) return;
        let dur = e0 - s0,
          ns = Math.max(0, s0 + dx / scaleT);
        a.startTime = ns, a.endTime = ns + dur;
        divEl4.style.left = Math.round((dragBase0 + ns) * scaleT) + "px";
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp);
        if (!moved) return;
        pushUndo(snapT), V = true;
        mcExtendTotal(Math.max(a.startTime || 0, a.endTime || 0));
        primaryCanvasCtx("[EDIT] Layer \"" + (a.label || a.id) + "\" dipindah ke " + Math.round(a.startTime) + " ms");
        exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
      };
      window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp);
    }, { passive: false });
    divEl2.addEventListener("pointerdown", ev2 => {
      if (ev2.button != null && ev2.button !== 0) return;
      if (ev2.target && ev2.target.closest && ev2.target.closest("button, .tl-thumb, .tl-edge")) return;
      let snapT = sceneSnapshot(), y0 = ev2.clientY, active = false;
      const onMove = m => {
        let dy = m.clientY - y0;
        if (!active && Math.abs(dy) < 7) return;
        if (!active) {
          active = true, divEl.classList.add("tl-reorder"), divEl.style.zIndex = "6";
        }
        divEl.style.transform = "translateY(" + dy + "px)";
      };
      const onUp = m => {
        window.removeEventListener("pointermove", onMove), window.removeEventListener("pointerup", onUp);
        divEl.classList.remove("tl-reorder"), divEl.style.transform = "", divEl.style.zIndex = "";
        if (!active) return;
        let arr = findParentArray(a);
        if (!arr || arr.length < 2) return;
        let rows = [...document.querySelectorAll(".tl-track")].filter(r => r.__layer && findParentArray(r.__layer) === arr && r !== divEl);
        if (!rows.length) return;
        let pos = 0;
        for (; pos < rows.length; pos++) {
          let rc = rows[pos].getBoundingClientRect();
          if (m.clientY < rc.top + rc.height / 2) break;
        }
        let domOrder = rows.map(r => r.__layer);
        domOrder.splice(pos, 0, a);
        let newArr = domOrder.slice().reverse().filter(l => arr.indexOf(l) >= 0);
        arr.forEach(l => {
          newArr.indexOf(l) < 0 && newArr.push(l);
        });
        if (newArr.length !== arr.length) return;
        let oldIdx = arr.indexOf(a), newIdx = newArr.indexOf(a);
        if (oldIdx === newIdx) return;
        pushUndo(snapT), arr.splice(0, arr.length, ...newArr), V = true;
        primaryCanvasCtx("[EDIT] Layer \"" + (a.label || a.id) + "\" urutan " + (oldIdx + 1) + " → " + (newIdx + 1));
        exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
      };
      window.addEventListener("pointermove", onMove), window.addEventListener("pointerup", onUp);
    }, { passive: false });
    divEl4.addEventListener("dblclick", ev3 => {
      if (ev3.target && ev3.target.classList && ev3.target.classList.contains("tl-edge")) return;
      if (secondaryPitchFlag(a)) {
        ev3.preventDefault(), optionList(a);
      }
    });
    divEl2.addEventListener("dblclick", ev3 => {
      if (ev3.target && ev3.target.closest && ev3.target.closest("button, .tl-thumb")) return;
      if (secondaryPitchFlag(a)) {
        ev3.preventDefault(), optionList(a);
      }
    });
    primaryStageEl.length && (divEl4.title = secondaryGainVal + " - " + primaryStageEl.length + " keyframe"), divEl4.addEventListener("click", () => primaryLayerItem(a, b)), divEl2.addEventListener("click", () => {
      primaryLayerItem(a, b), pendingOverlayEl(secondarySlotIndex);
    }), divEl3.appendChild(divEl4), divEl.appendChild(divEl2), divEl.appendChild(divEl3), timelineTracks.appendChild(divEl), secondaryPitchFlag(a) && Ie.has(primaryOutputList) && [...a.scene.layers].reverse().forEach((secondaryCanvasCtx, activeLayerItem) => {
      let secondaryHeightPx = a.scene.layers.length - 1 - activeLayerItem;
      childNode(secondaryCanvasCtx, secondaryHeightPx, c + 1, secondarySlotIndex);
    });
  }
  reverse.forEach((a, b) => {
    let secondaryCleanupFn = secondaryNotifyFn.length - 1 - b;
    childNode(a, secondaryCleanupFn, 0, primaryEntryList.offsetMs);
  }), primaryCodecInfo(), blendSpec(), sampleCount(), secondaryCharOffset ? codecInfo(secondaryCharOffset.layer, secondaryCharOffset.xmlIndex) : dockEl();
}
var groupStack = [],
  Ie = new Set();
function secondaryLoopState() {
  if (!val) return {
    scene: null,
    layers: [],
    offsetMs: 0
  };
  let n = 0,
    secondaryNotifyFn = val;
  for (let secondaryCancelFn of groupStack) if (n += secondaryCancelFn.layer.startTime || 0, secondaryNotifyFn = secondaryCancelFn.layer.scene, !secondaryNotifyFn) break;
  return {
    scene: secondaryNotifyFn,
    layers: secondaryNotifyFn && secondaryNotifyFn.layers || [],
    offsetMs: n
  };
}
function primaryAlphaVal() {
  exportCfg();
}
function join() {
  let primaryEndMs = [val && val.title || "Proyek"];
  for (let secondaryNotifyFn of groupStack) primaryEndMs.push(secondaryNotifyFn.layer.label || secondaryNotifyFn.layer.id || "Scene");
  return primaryEndMs.join(" › ");
}
function optionList(a) {
  !a || !a.scene || (a.scene.Sn = a.label || a.id || "Scene", groupStack.push({
    layer: a
  }), primaryAlphaVal());
}
function primarySelectEl() {
  groupStack.length && (groupStack.pop(), primaryAlphaVal());
}
function depthLevel(a) {
  Ie.has(a) ? Ie.delete(a) : Ie.add(a), exportCfg();
}
function secondaryPitchFlag(a) {
  let secondaryNotifyFn = a && a.scene;
  const tag = (a && a.tag || '').toLowerCase();
  return (tag === "embedscene" || tag === "group") && !!secondaryNotifyFn && Array.isArray(secondaryNotifyFn.layers);
}
function secondaryHandlerFn() {
  let sceneTreeList = document.getElementById("scene-tree-list"),
    sceneTreeBreadcrumb = document.getElementById("scene-tree-breadcrumb"),
    sceneTreeUp = document.getElementById("scene-tree-up");
  if (!sceneTreeList || !sceneTreeBreadcrumb || !sceneTreeUp) return;
  sceneTreeBreadcrumb.textContent = join(), sceneTreeBreadcrumb.title = sceneTreeBreadcrumb.textContent, sceneTreeUp.style.display = groupStack.length ? '' : "none", sceneTreeUp.onclick = primarySelectEl;
  let sceneTreePanel = document.getElementById("scene-tree-panel"),
    primaryEntryList = secondaryLoopState(),
    secondaryNotifyFn = groupStack.length > 0 || primaryEntryList.layers.some(secondaryPitchFlag);
  if (sceneTreePanel && (sceneTreePanel.style.display = secondaryNotifyFn ? '' : "none"), pendingStageEl(primaryEntryList.layers), sceneTreeList.innerHTML = '', !val) {
    sceneTreeList.innerHTML = "<div class=\"st-empty\">Belum ada scene.</div>";
    return;
  }
  if (!primaryEntryList.layers.length) {
    sceneTreeList.innerHTML = "<div class=\"st-empty\">Scene ini tidak punya layer.</div>";
    return;
  }
  let secondaryCancelFn = primaryEntryList.layers;
  [...secondaryCancelFn].reverse().forEach((a, b) => childNode(sceneTreeList, a, primaryEntryList.offsetMs, 0, secondaryCancelFn.length - 1 - b));
}
function childNode(a, b, c, d, primaryResolveFn) {
  let primaryEntryList = Nn(b, primaryResolveFn),
    secondaryNotifyFn = c + (b.startTime || 0);
  b.ce = c;
  let primaryColumnEl = secondaryPitchFlag(b),
    primaryOutputList = strideBytes(b),
    has = Ie.has(primaryEntryList),
    divEl = document.createElement("div");
  divEl.className = "st-row" + (d > 0 ? " st-sub-row" : '') + (primaryEntryList === yt ? " st-sel" : ''), divEl.dataset.key = primaryEntryList;
  for (let n = 0; n < d; n++) {
    let divEl3 = document.createElement("div");
    divEl3.className = "st-indent-line", divEl.appendChild(divEl3);
  }
  let buttonEl = document.createElement("button");
  buttonEl.type = "button", buttonEl.className = "st-chevron" + (primaryColumnEl ? has ? " open" : '' : " leaf"), buttonEl.textContent = '▶', primaryColumnEl && (buttonEl.title = has ? "Tutup isi scene" : "Lihat isi scene", buttonEl.addEventListener("click", secondaryCanvasCtx => {
    secondaryCanvasCtx.stopPropagation(), depthLevel(primaryEntryList);
  })), divEl.appendChild(buttonEl);
  let divEl2 = document.createElement("div");
  divEl2.className = "st-icon", divEl2.style.background = pendingOptionList(b).bg, divEl.appendChild(divEl2);
  let spanEl = document.createElement("span");
  spanEl.className = "st-name", spanEl.textContent = b.label || b.id || "Layer " + (primaryResolveFn + 1), spanEl.title = spanEl.textContent, divEl.appendChild(spanEl);
  let spanEl2 = document.createElement("span");
  if (spanEl2.className = "st-tag", spanEl2.textContent = primaryColumnEl ? "Scene " + b.scene.layers.length : b.tag || b.fillType || '?', divEl.appendChild(spanEl2), primaryColumnEl) {
    let buttonEl3 = document.createElement("button");
    buttonEl3.type = "button", buttonEl3.className = "st-open-btn", buttonEl3.textContent = "Buka", buttonEl3.title = "Masuk ke scene ini", buttonEl3.addEventListener("click", secondaryCanvasCtx => {
      secondaryCanvasCtx.stopPropagation(), optionList(b);
    }), divEl.appendChild(buttonEl3);
  }
  let buttonEl2 = document.createElement("button");
  if (buttonEl2.type = "button", buttonEl2.className = "st-eye" + (primaryOutputList ? '' : " on"), buttonEl2.title = primaryOutputList ? "Tampilkan layer" : "Sembunyikan layer", buttonEl2.innerHTML = primaryOutputList ? ut.eyeOff : ut.eye, buttonEl2.addEventListener("click", secondaryCanvasCtx => {
    secondaryCanvasCtx.stopPropagation(), primaryDirtyFlag(b);
  }), divEl.appendChild(buttonEl2), divEl.addEventListener("click", () => {
    primaryLayerItem(b, primaryResolveFn), pendingOverlayEl(secondaryNotifyFn);
  }), a.appendChild(divEl), primaryColumnEl && has) {
    let secondaryCancelFn = b.scene.layers;
    [...secondaryCancelFn].reverse().forEach((secondaryCanvasCtx, activeLayerItem) => childNode(a, secondaryCanvasCtx, secondaryNotifyFn, d + 1, secondaryCancelFn.length - 1 - activeLayerItem));
  }
}
function primaryCodecInfo() {
  let timelineRulerCanvas = document.getElementById("timeline-ruler-canvas");
  if (!timelineRulerCanvas || !val) return;
  let secondaryNotifyFn = val.totalTime || 1,
    primaryEntryList = toolbarEl(),
    formatFn = Math.max(160, Math.round(secondaryNotifyFn * primaryEntryList)),
    min = Math.min(2, window.devicePixelRatio || 1);
  timelineRulerCanvas.width = Math.round(formatFn * min), timelineRulerCanvas.height = Math.round(26 * min), timelineRulerCanvas.style.width = formatFn + 'px';
  let ctx = timelineRulerCanvas.getContext('2d');
  ctx.setTransform(min, 0, 0, min, 0, 0), ctx.fillStyle = "#0f1117", ctx.fillRect(0, 0, formatFn, 26);
  let n = 30000;
  for (let secondaryCancelFn of [100, 200, 500, 1000, 2000, 5000, 10000, 30000]) if (secondaryCancelFn * primaryEntryList >= 48) {
    n = secondaryCancelFn;
    break;
  }
  ctx.font = "10px ui-monospace, Menlo, monospace", ctx.textBaseline = "top";
  for (let primaryComputeFn = 0; primaryComputeFn <= secondaryNotifyFn; primaryComputeFn += n) {
    let round = Math.round(primaryComputeFn * primaryEntryList);
    ctx.fillStyle = "#343b4d", ctx.fillRect(round, 16, 1, 10), ctx.fillStyle = "#8c93a7";
    let secondaryCancelFn = primaryComputeFn >= 60000 ? Math.floor(primaryComputeFn / 60000) + 'm' + String(Math.round(primaryComputeFn % 60000 / 1000)).padStart(2, '0') + 's' : (primaryComputeFn / 1000).toFixed(n < 1000 ? 1 : 0) + 's';
    ctx.fillText(secondaryCancelFn, round + 3, 4);
  }
}
function pendingModalEl() {
  if (!val) return;
  let tlPlayhead = document.getElementById("tl-playhead"),
    tlCap = document.getElementById("tl-cap"),
    primaryEntryList = getEl();
  if (!tlPlayhead || !tlCap || !primaryEntryList) return;
  primaryActiveItem(), sampleCount();
  let secondaryNotifyFn = dt + Math.round(H * toolbarEl());
  tlPlayhead.style.left = secondaryNotifyFn + 'px', tlCap.style.left = secondaryNotifyFn + 'px', activeFrameTime && !ri && _n();
}
function items(a) {
  return (a.effects || []).map(secondaryCanvasCtx => {
    let secondaryNotifyFn = Vt.get(secondaryCanvasCtx.id) || null;
    return {
      name: secondaryNotifyFn && secondaryNotifyFn.name || secondaryCanvasCtx.shortId || String(secondaryCanvasCtx.id).split('.').pop(),
      state: secondaryCanvasCtx.hidden ? "mati" : secondarySpanMs && secondarySpanMs.failedEffects && secondarySpanMs.failedEffects.has(secondaryCanvasCtx.id) ? "dilewati" : '',
      definition: secondaryNotifyFn,
      params: secondaryCanvasCtx.params || []
    };
  });
}
function primaryParentRef(a, b, c) {
  if (!a || !a.channel) return '';
  let secondaryNotifyFn = b && b.params.find(secondaryCanvasCtx => secondaryCanvasCtx.id === a.id),
    primaryEntryList = res(a.channel, c),
    secondaryCancelFn = a.dataType || secondaryNotifyFn && secondaryNotifyFn.type || '',
    secondaryCharOffset;
  return secondaryCancelFn === "color" ? secondaryCharOffset = '#' + primaryEntryList.slice(0, 4).map(secondaryCanvasCtx => Math.round(Math.max(0, Math.min(255, secondaryCanvasCtx * 255))).toString(16).padStart(2, '0')).join('') : secondaryCancelFn === "bool" ? secondaryCharOffset = primaryEntryList[0] >= 0.5 ? 'ya' : "tidak" : secondaryCharOffset = primaryEntryList.filter(secondaryCanvasCtx => Number.isFinite(secondaryCanvasCtx)).map(secondaryCanvasCtx => Math.abs(secondaryCanvasCtx) >= 100 ? secondaryCanvasCtx.toFixed(0) : secondaryCanvasCtx.toFixed(2)).join(',\x20'), (secondaryNotifyFn && secondaryNotifyFn.label ? secondaryNotifyFn.label : a.id) + '\x20' + secondaryCharOffset;
}
var li = [],
  bn = null,
  Ya = 0;
function codecInfo(a, b, c = 0) {
  let layerInfo = document.getElementById("layer-info");
  if (!layerInfo || !val) return;
  li = [], bn = a, Ya = b;
  let primaryEntryList = secondaryLoopState(),
    secondaryNotifyFn = primaryEntryList.scene && primaryEntryList.scene.totalTime ? primaryEntryList.scene.totalTime : val.totalTime || 1,
    secondaryCancelFn = a.startTime || 0,
    secondaryCharOffset = a.endTime || secondaryNotifyFn,
    primaryColumnEl = pendingOptionList(a),
    secondaryCleanupFn = a.fillVideo || a.fillImage || '',
    secondarySlotIndex = secondaryCleanupFn ? pendingFooterEl(Y.get(secondaryCleanupFn) || secondaryCleanupFn) : null,
    secondaryDeltaMs = secondaryCleanupFn && (Y.get(secondaryCleanupFn) || secondarySlotIndex && secondarySlotIndex.name) || '',
    primaryOutputList = strideBytes(a),
    secondaryRateVal = c > 0 || groupStack.length > 0,
    primaryFooterEl = items(a),
    primaryEndMs = [["Urutan", b + 1 + " dari " + primaryEntryList.layers.length + (groupStack.length ? " (scene " + groupStack.length + ')' : '')], ["Jenis", a.tag || '-'], ["Isi", a.fillType || '-'], ["Mulai", (secondaryCancelFn / 1000).toFixed(2) + 's' + (secondaryRateVal ? " (lokal)" : '')], ["Selesai", (secondaryCharOffset / 1000).toFixed(2) + 's' + (secondaryRateVal ? " (lokal)" : '')], ["Durasi", ((secondaryCharOffset - secondaryCancelFn) / 1000).toFixed(2) + 's'], ["Blend", a.blendMode && a.blendMode !== "normal" ? a.blendMode : "normal"]];
  if (a.shapeType && a.shapeType !== ".rect" && primaryEndMs.push(["Bentuk", a.shapeType]), a.tag === "text" && primaryEndMs.push(["Teks", (a.textContent || '').slice(0, 140) || '-']), (a.inTime || a.outTime) && primaryEndMs.push(["Potong sumber", (a.inTime || 0) / 1000 + "s - " + (a.outTime || 0) / 1000 + 's']), secondaryCleanupFn && primaryEndMs.push([a.fillVideo ? "Video" : "Gambar", secondaryDeltaMs || secondaryCleanupFn]), a.fillAudio && primaryEndMs.push(["Audio", a.fillAudio]), a.tag === "audio") {
    let slice = (a.src || '').replace(/^content:\/\/.*\//, '').replace(/^am:/, "am:").slice(0, 60);
    primaryEndMs.push(["Sumber audio", slice || '-']), (a.inTime || a.outTime) && primaryEndMs.push(["Potong audio", (a.inTime || 0) / 1000 + "s → " + (a.outTime || 0) / 1000 + 's']);
  }
  let secondaryGainVal = null,
    siblingEl = false;
  if (a.tag === "text") {
    let secondaryByteOffset = a.font || '';
    if (secondaryByteOffset.includes("imported?name=")) {
      let match = secondaryByteOffset.match(/name=([^&]+)/);
      match && (secondaryGainVal = decodeURIComponent(match[1]).replace(/\.[^/.]+$/, ''), siblingEl = secondarySpanMs && secondarySpanMs.customFonts && (secondarySpanMs.customFonts.has(secondaryGainVal) || secondarySpanMs.customFonts.has(match[1])), primaryEndMs.push(["Font", '\x22' + secondaryGainVal + '\x22\x20' + (siblingEl ? "(Font kustom aktif)" : "(Font kustom — perlu diimport)")]));
    } else secondaryByteOffset && primaryEndMs.push(["Font", secondaryByteOffset]);
  }
  let secondaryWidthPx = secondaryPitchFlag(a) ? "<div class=\"li-group\"><div class=\"li-group-head\"><span>Isi grup</span><b>" + a.scene.layers.length + " layer</b></div></div>" : '',
    secondaryHeightPx = primaryFooterEl.length ? "<div class=\"li-fx\">" + primaryFooterEl.map((secondaryCanvasCtx, activeLayerItem) => "\n              <div class=\"li-fx-item\" data-fx-idx=\"" + activeLayerItem + "\">\n                <div class=\"li-fx-name\">\n                  <label class=\"check\" style=\"margin:0;font-size:inherit;display:inline-flex;align-items:center;gap:4px\">\n                    <input type=\"checkbox\" class=\"fx-toggle-cb\" data-fx-i=\"" + activeLayerItem + '\x22\x20' + (a.effects[activeLayerItem] && (a.effects[activeLayerItem].disabled || a.effects[activeLayerItem].hidden === true || a.effects[activeLayerItem].hidden === "true") ? '' : "checked") + ">\n                    <span>" + te(secondaryCanvasCtx.name) + "</span>\n                  </label>\n                  <span class=\"li-fx-state\" data-state=\"" + activeLayerItem + "\"></span>\n                </div>\n                " + (secondaryCanvasCtx.params.length ? "<div class=\"li-fx-params\">" + secondaryCanvasCtx.params.map((primaryFrameTime, secondaryLineOffset) => "<span data-pi=\"" + activeLayerItem + ':' + secondaryLineOffset + "\"></span>").join(" · ") + "</div>" : '') + "\n              </div>").join('') + "</div>" : '';
  layerInfo.innerHTML = "\n        <div class=\"li-head\"><span class=\"li-dot\" style=\"background:" + primaryColumnEl.bg + "\"></span><strong>" + te(a.label || a.id || "Layer") + "</strong></div>\n        <div class=\"li-thumb\"></div>\n        <table class=\"li-table\">" + primaryEndMs.map(([secondaryCanvasCtx, primaryFrameTime]) => "<tr><td>" + te(secondaryCanvasCtx) + "</td><td>" + te(primaryFrameTime) + "</td></tr>").join('') + "</table>\n        " + secondaryWidthPx + "\n        " + secondaryHeightPx + "\n        <div class=\"li-actions\">\n            " + (panelEl() ? "<button type=\"button\" class=\"btn sm primary\" data-act=\"addFx\">+ Tambah Efek</button>" : '') + "\n            <button type=\"button\" class=\"btn sm\" data-act=\"seek\">Ke awal layer</button>\n            <button type=\"button\" class=\"btn sm\" data-act=\"toggle\">" + (primaryOutputList ? "Tampilkan layer" : "Sembunyikan layer") + "</button>\n            " + (secondaryCleanupFn ? "<button type=\"button\" class=\"btn sm\" data-act=\"replaceMedia\">Ganti media</button>" : '') + "\n            " + (panelEl() ? "<button type=\"button\" class=\"btn sm\" data-act=\"viewXml\">Lihat XML</button>" : '') + "\n            " + (secondaryGainVal ? "<button type=\"button\" class=\"btn sm primary\" data-act=\"uploadFont\" data-font=\"" + te(secondaryGainVal) + '\x22>' + (siblingEl ? "Ganti Font" : "Import Font (.ttf/.otf)") + "</button>" : '') + "\n            " + (secondaryPitchFlag(a) ? "<button type=\"button\" class=\"btn sm\" data-act=\"open\">Buka grup</button>" : '') + "\n        </div>";
  let querySelector = layerInfo.querySelector("[data-act=\"addFx\"]");
  querySelector && querySelector.addEventListener("click", () => secondaryAlphaVal(a, b, c));
  let querySelector2 = layerInfo.querySelector(".li-thumb");
  secondaryDeltaMs ? querySelector2.appendChild(primaryGroupNode(secondaryDeltaMs, "thumb lg")) : querySelector2.remove(), layerInfo.querySelector("[data-act=\"seek\"]").addEventListener("click", () => pendingOverlayEl(c + secondaryCancelFn)), layerInfo.querySelector("[data-act=\"toggle\"]").addEventListener("click", () => primaryDirtyFlag(a));
  let querySelector3 = layerInfo.querySelector("[data-act=\"open\"]");
  querySelector3 && querySelector3.addEventListener("click", () => optionList(a));
  let querySelector4 = layerInfo.querySelector("[data-act=\"replaceMedia\"]");
  querySelector4 && querySelector4.addEventListener("click", () => {
    let secondaryByteOffset = Y.get(secondaryCleanupFn) || secondaryCleanupFn;
    bind(secondaryByteOffset, secondaryCanvasCtx => {
      let newUri2 = "am:user:" + Date.now() + ":" + Math.floor(Math.random() * 1e5);
      Y.set(newUri2, secondaryCanvasCtx);
      if (!val.media) val.media = [];
      val.media.push({ uri: newUri2, filename: secondaryCanvasCtx, title: secondaryCanvasCtx, type: "image/png" });
      if (a.fillVideo) { a.fillVideo = newUri2; a.fillImage = ''; }
      else { a.fillImage = newUri2; a.fillVideo = ''; }
      secondarySpanMs && secondarySpanMs.setImages(secondaryBoundsBox()), V = true, primaryCanvasCtx("[MEDIA] Layer \"" + (a.label || a.id) + "\" memakai media \"" + secondaryCanvasCtx + '\" (khusus kelompok/layer ini).'), codecInfo(a, b, c);
    }, "Ganti media — " + (a.label || a.id || "layer"));
  });
  let querySelector5 = layerInfo.querySelector("[data-act=\"viewXml\"]");
  querySelector5 && querySelector5.addEventListener("click", () => {
    let layerXmlDlg = document.getElementById("layerXmlDlg"),
      layerXmlBody = document.getElementById("layerXmlBody"),
      layerXmlTitle = document.getElementById("layerXmlTitle");
    layerXmlTitle && (layerXmlTitle.textContent = "XML — " + (a.label || a.id || a.tag)), layerXmlBody && (layerXmlBody.textContent = a.sourceXml || "(sumber XML tidak tersedia)"), layerXmlDlg && layerXmlDlg.showModal && layerXmlDlg.showModal();
  }), layerInfo.querySelectorAll(".fx-toggle-cb").forEach(secondaryCanvasCtx => {
    secondaryCanvasCtx.addEventListener("change", primaryFrameTime => {
      let number = Number(primaryFrameTime.target.dataset.fxI);
      if (a.effects && a.effects[number]) {
        let secondaryByteOffset = !primaryFrameTime.target.checked;
        a.effects[number].disabled = secondaryByteOffset, a.effects[number].hidden = secondaryByteOffset, V = true, primaryCanvasCtx("[DEBUG FX] Efek \"" + (primaryFooterEl[number] ? primaryFooterEl[number].name : number) + "\" pada layer \"" + a.id + '\x22\x20' + (secondaryByteOffset ? "DIMATIKAN" : "DIDAFTARKAN/DIAKTIFKAN") + '.'), typeof _t == "function" && _t(a);
      }
    });
  }), typeof _t == "function" && _t(a);
  let querySelector6 = layerInfo.querySelector("[data-act=\"uploadFont\"]");
  querySelector6 && querySelector6.addEventListener("click", () => {
    let secondaryByteOffset = querySelector6.dataset.font,
      inputEl = document.createElement("input");
    inputEl.type = "file", inputEl.accept = ".ttf,.otf,.woff,.woff2", inputEl.onchange = async secondaryCanvasCtx => {
      let secondaryByteCount = secondaryCanvasCtx.target.files[0];
      if (secondaryByteCount) try {
        await window.MC.loadFont(secondaryByteOffset, secondaryByteCount), alert("Font \"" + secondaryByteOffset + "\" berhasil diupload dan dipakai."), codecInfo(a, b, c);
      } catch (secondaryFrameCount) {
        console.error(secondaryFrameCount), alert("Gagal mengupload font: " + secondaryFrameCount.message);
      }
    }, inputEl.click();
  });
  for (let n = 0; n < primaryFooterEl.length; n++) {
    let secondaryByteOffset = primaryFooterEl[n],
      querySelector7 = layerInfo.querySelector("[data-state=\"" + n + '\x22]');
    querySelector7 && li.push({
      el: querySelector7,
      text: () => secondaryByteOffset.state || (H - c >= secondaryCancelFn && H - c < secondaryCharOffset ? "aktif" : "luar waktu")
    });
    for (let primaryComputeFn = 0; primaryComputeFn < secondaryByteOffset.params.length; primaryComputeFn++) {
      let querySelector8 = layerInfo.querySelector("[data-pi=\"" + n + ':' + primaryComputeFn + '\x22]');
      querySelector8 && li.push({
        el: querySelector8,
        text: () => primaryParentRef(secondaryByteOffset.params[primaryComputeFn], secondaryByteOffset.definition, sceneNode(a, H - c))
      });
    }
  }
  secondaryRenderFn();
}
async function secondaryAlphaVal(a, b, c) {
  let secondaryNotifyFn = null;
  try {
    qt && (secondaryNotifyFn = await qt);
  } catch {
    secondaryNotifyFn = null;
  }
  if (!secondaryNotifyFn) try {
    secondaryNotifyFn = await (await fetch("./effect-index.json")).json();
  } catch {
    primaryCanvasCtx("[FX PICKER] Gagal memuat effect-index.json");
    return;
  }
  let divEl = document.createElement("div");
  divEl.className = "lightbox-bg", divEl.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
  let divEl2 = document.createElement("div");
  divEl2.style.cssText = "background:#1a1d24;border-radius:12px;width:100%;max-width:540px;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,0.1);";
  let divEl3 = document.createElement("div");
  divEl3.style.cssText = "padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.1);display:flex;justify-content:space-between;align-items:center;", divEl3.innerHTML = "<strong style=\"font-size:16px;color:#fff;\">Tambah Efek ke " + te(a.label || a.id) + "</strong><button type=\"button\" class=\"btn sm\" style=\"min-width:32px;\">✕</button>", divEl3.querySelector("button").onclick = () => divEl.remove();
  let divEl4 = document.createElement("div");
  divEl4.style.cssText = "padding:12px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;flex:1;";
  let entries = Object.entries(secondaryNotifyFn);
  for (let [secondaryCancelFn, secondaryCharOffset] of entries) {
    let divEl5 = document.createElement("div");
    divEl5.style.cssText = "background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;cursor:pointer;text-align:center;transition:background 0.15s;", divEl5.onmouseenter = () => divEl5.style.background = "rgba(255,255,255,0.12)", divEl5.onmouseleave = () => divEl5.style.background = "rgba(255,255,255,0.05)";
    let replace = secondaryCharOffset.replace(/\.xml$/i, '').replace(/-/g, '_'),
      primaryEndMs = ["./effect-thumb/" + replace + ".webp", "/effects/thumb/" + replace + ".webp", "./effect-thumb/" + replace + "_bg.webp", "/effects/thumb/" + replace + "_bg.webp"],
      n = 0,
      secondaryCleanupFn = primaryEndMs[0],
      imgEl = document.createElement("img");
    imgEl.src = secondaryCleanupFn, imgEl.style.cssText = "width:64px;height:64px;object-fit:cover;border-radius:6px;background:#000;margin-bottom:6px;", imgEl.onerror = () => {
      n++, n < primaryEndMs.length ? imgEl.src = primaryEndMs[n] : imgEl.style.display = "none";
    };
    let spanEl = document.createElement("span");
    spanEl.style.cssText = "font-size:11px;color:#ddd;line-height:1.2;word-break:break-word;", spanEl.textContent = secondaryCancelFn.split('.').pop(), divEl5.appendChild(imgEl), divEl5.appendChild(spanEl), divEl5.onclick = async () => {
      divEl.remove(), tokenList('fx', "Menambahkan efek " + secondaryCancelFn + '…');
      try {
        a.effects || (a.effects = []);
        let secondaryLabelEl = {
          id: secondaryCancelFn,
          params: [],
          hidden: false,
          disabled: false
        };
        a.effects.push(secondaryLabelEl);
        let primaryIndexMap = secondaryCanvasCtx => secondaryExportCfg(secondaryCanvasCtx),
          set = new Set();
        secondarySourceVec(val, set), await secondarySpanMs.loadEffectLibrary([...set], primaryIndexMap);
        let secondarySlotIndex = secondarySpanMs.programs.get(secondaryCancelFn)?.["definition"];
        secondarySlotIndex && secondarySlotIndex.name && Vt.set(secondaryCancelFn, secondarySlotIndex), V = true, primaryCanvasCtx("[FX] Efek \"" + secondaryCancelFn + "\" ditambahkan ke layer \"" + (a.label || a.id) + '\x22.'), codecInfo(a, b, c);
      } catch (secondarySlotIndex) {
        primaryCanvasCtx("[FX] Gagal menambah efek: " + secondarySlotIndex.message), secondaryScrollOffset("Gagal menambah efek: " + secondarySlotIndex.message);
      } finally {
        charOffset('fx');
      }
    }, divEl4.appendChild(divEl5);
  }
  divEl2.appendChild(divEl3), divEl2.appendChild(divEl4), divEl.appendChild(divEl2), document.body.appendChild(divEl);
}
function secondaryRenderFn() {
  for (let secondaryNotifyFn of li) {
    let text = secondaryNotifyFn.text();
    text && secondaryNotifyFn.el.textContent !== text && (secondaryNotifyFn.el.textContent = text);
  }
}
function activeItem() {
  let tlZoom = document.getElementById("tl-zoom");
  tlZoom.addEventListener("input", () => secondaryCursorPos(Number(tlZoom.value), true)), document.getElementById("tl-zoom-in").addEventListener("click", () => secondaryCursorPos(je * 1.5, true)), document.getElementById("tl-zoom-out").addEventListener("click", () => secondaryCursorPos(je / 1.5, true)), document.getElementById("tl-fit").addEventListener("click", () => {
    Bn = false, scaleVal();
  }), document.getElementById("tl-here").addEventListener("click", () => _n()), document.getElementById("tl-groups").addEventListener("click", () => primaryBoundsBox());
  let timelineInner = document.getElementById("timeline-inner"),
    timelineRuler = document.getElementById("timeline-ruler"),
    primaryIndexMap = a => (a.clientX - timelineInner.getBoundingClientRect().left - dt) / toolbarEl();
  timelineInner.addEventListener("click", a => {
    if (!val || a.target.closest(".tl-block, .tl-label, .tl-eye, #timeline-ruler")) return;
    let primaryEntryList = primaryIndexMap(a);
    primaryEntryList >= 0 && pendingOverlayEl(primaryEntryList);
  });
  let scrubStartH = 0;
  timelineRuler.addEventListener("pointerdown", a => {
    if (!(!val || a.target.closest(".tl-corner"))) {
      ri = true;
      scrubStartH = H;
      try {
        timelineRuler.setPointerCapture(a.pointerId);
      } catch {}
      const targetTime = Math.max(0, primaryIndexMap(a));
      pendingOverlayEl(targetTime);
      if (typeof window.mcOnScrubStateChanged === "function") {
        window.mcOnScrubStateChanged(true, targetTime, scrubStartH);
      }
    }
  }), timelineRuler.addEventListener("pointermove", a => {
    if (ri) {
      const targetTime = Math.max(0, primaryIndexMap(a));
      pendingOverlayEl(targetTime);
      if (typeof window.mcOnScrubStateChanged === "function") {
        window.mcOnScrubStateChanged(true, targetTime, scrubStartH);
      }
    }
  });
  let primaryStateMap = () => {
    if (ri) {
      ri = false;
      if (typeof window.mcOnScrubStateChanged === "function") {
        window.mcOnScrubStateChanged(false, H, scrubStartH);
      }
    }
  };
  timelineRuler.addEventListener("pointerup", primaryStateMap), timelineRuler.addEventListener("pointercancel", primaryStateMap), tlZoom.value = String(je), secondaryInputList(tlZoom);
  let n = 0;
  window.addEventListener("resize", () => {
    clearTimeout(n), n = setTimeout(() => {
      val && scaleVal();
    }, 180);
  });
}
function secondarySourceVec(a, b) {
  for (let secondaryNotifyFn of a.layers || []) {
    for (let secondaryCancelFn of secondaryNotifyFn.effects || []) b.add(secondaryCancelFn.id);
    secondaryNotifyFn.scene && secondarySourceVec(secondaryNotifyFn.scene, b);
  }
  return b;
}
function secondaryEffectSpec(a, b) {
  for (let secondaryNotifyFn of a.layers || []) secondaryNotifyFn.shapeType && secondaryNotifyFn.shapeType[0] === '.' && b.add(secondaryNotifyFn.shapeType), secondaryNotifyFn.scene && secondaryEffectSpec(secondaryNotifyFn.scene, b);
  return b;
}
var ua = null;
function trackEl() {
  return ua || (ua = fetch("./shape-index.json").then(a => a.json())), ua;
}
async function primaryBadgeEl(a) {
  let secondaryNotifyFn = await trackEl(),
    secondaryCancelFn = secondaryNotifyFn[a] || secondaryNotifyFn[a.replace(/^\./, '')];
  if (!secondaryCancelFn) throw new Error("file bentuk untuk " + a + " tidak ketemu");
  try {
    let secondaryCleanupFn = await fetch("/api/shape-bin?id=" + encodeURIComponent(a));
    if (secondaryCleanupFn.ok) return secondaryCurveSpec(await secondaryCleanupFn.arrayBuffer());
  } catch {}
  try {
    let secondaryCleanupFn = await fetch("/api/shape-xml?id=" + encodeURIComponent(a));
    if (secondaryCleanupFn.ok) return rowEl(await secondaryCleanupFn.text(), secondaryCancelFn);
  } catch {}
  let secondaryCharOffset = await fetch("../shapes/" + secondaryCancelFn);
  if (!secondaryCharOffset.ok) throw new Error("HTTP " + secondaryCharOffset.status + " untuk " + secondaryCancelFn);
  return rowEl(await secondaryCharOffset.text(), secondaryCancelFn);
}
var Vt = new Map();
var badEffects = new Set();
async function slotIndex(a, b, c) {
  let primaryCharOffset = c;
  if (primaryCharOffset == null && le.enabled && le.categoryMode !== "off") try {
    let secondaryNotifyFn = await fetch("/api/effect-xml?id=" + encodeURIComponent(b));
    if (secondaryNotifyFn.ok) {
      let secondaryCancelFn = await secondaryNotifyFn.text();
      /^\s*<(!doctype\s+html|html)/i.test(secondaryCancelFn) || (primaryCharOffset = secondaryCancelFn);
    }
  } catch {}
  if (!primaryCharOffset) return;
  let exec = /<effect\b[^>]*\bcategory\s*=\s*"([^"]*)"/i.exec(primaryCharOffset);
  a.category = exec ? exec[1].trim().toLowerCase() : "other";
}
async function secondaryExportCfg(a) {
  if (badEffects.has(a)) throw new Error("file efek untuk " + a + " tidak ketemu");
  if (Vt.has(a)) return Vt.get(a);
  let primaryEntryList = String(a),
    secondaryNotifyFn = null,
    secondaryCancelFn = null;
  try {
    let secondaryCharOffset = await fetch("/api/effect-bin?id=" + encodeURIComponent(a));
    secondaryCharOffset.ok && (primaryEntryList = secondaryCharOffset.headers.get("X-Effect-File") || primaryEntryList, secondaryNotifyFn = parseAmfxBinary(await secondaryCharOffset.arrayBuffer()));
  } catch {}
  if (!secondaryNotifyFn) {
    let secondaryCharOffset = null;
    try {
      let secondaryCleanupFn = await fetch("/api/effect-xml?id=" + encodeURIComponent(a));
      if (secondaryCleanupFn.ok) {
        primaryEntryList = secondaryCleanupFn.headers.get("X-Effect-File") || primaryEntryList;
        let secondarySlotIndex = await secondaryCleanupFn.text();
        /^\s*<(!doctype\s+html|html)/i.test(secondarySlotIndex) || (secondaryCharOffset = secondarySlotIndex);
      }
    } catch {}
    if (secondaryCharOffset !== null) secondaryNotifyFn = parseEffectXml(secondaryCharOffset, primaryEntryList), secondaryCancelFn = secondaryCharOffset;else {
      let secondaryCleanupFn = await qt,
        secondarySlotIndex = secondaryCleanupFn[a] || secondaryCleanupFn[a.split('.').pop()];
      if (!secondarySlotIndex) {
        badEffects.add(a);
        throw new Error("file efek untuk " + a + " tidak ketemu");
      }
      primaryEntryList = secondarySlotIndex;
      let secondaryDeltaMs = await fetch("../effects/" + secondarySlotIndex);
      if (!secondaryDeltaMs.ok) {
        badEffects.add(a);
        throw new Error("HTTP " + secondaryDeltaMs.status + " untuk " + secondarySlotIndex);
      }
      let secondaryRateVal = await secondaryDeltaMs.text();
      if (/^\s*<(!doctype\s+html|html)/i.test(secondaryRateVal)) {
        badEffects.add(a);
        throw new Error("server membalas HTML (bukan XML) untuk ../effects/" + secondarySlotIndex);
      }
      secondaryNotifyFn = parseEffectXml(secondaryRateVal, primaryEntryList), secondaryCancelFn = secondaryRateVal;
    }
  }
  return secondaryNotifyFn && secondaryNotifyFn.category === void 0 && (await slotIndex(secondaryNotifyFn, a, secondaryCancelFn)), Vt.set(a, secondaryNotifyFn), secondaryNotifyFn;
}
async function primaryCancelFn() {
  try {
    let secondaryNotifyFn = await fetch("/api/presets");
    if (secondaryNotifyFn.ok) {
      let primaryCommitFn = ((await secondaryNotifyFn.json()).images || []).map(a => a.name);
      if (primaryCommitFn.length) return primaryCommitFn;
    }
  } catch {}
  return [...(await (await fetch(Sn)).text()).matchAll(/href="([^"]+\.(?:jpe?g|png|webp))"/gi)].map(a => decodeURIComponent(a[1])).filter(a => !a.includes('/') && !a.startsWith('.'));
}
async function keyframeRec() {
  let sort2 = [...new Set(await primaryCancelFn())].sort();
  return secondaryPathCmds(sort2.map(a => ({
    name: a,
    src: Sn + encodeURIComponent(a)
  }))), ke;
}
function primaryRowEl(a) {
  return secondaryMediaAsset(Pe, a, {
    mediaEntries: hi,
    used: new Set(Y.values())
  });
}
async function pendingOutputList() {
  let primaryEndMs = [],
    primaryIndexMap = a => {
      for (let secondaryNotifyFn of a.media || []) {
        let toLowerCase = (secondaryNotifyFn.type || '').toLowerCase();
        toLowerCase.startsWith("audio") || (toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || secondaryNotifyFn.uri) && primaryEndMs.push(secondaryNotifyFn);
      }
      for (let secondaryNotifyFn of a.layers || []) secondaryNotifyFn.scene && primaryIndexMap(secondaryNotifyFn.scene);
    };
  primaryIndexMap(val), primaryEndMs.forEach((a, b) => {
    if (Y.has(a.uri)) return;
    let primaryEntryList = primaryRowEl(a);
    Y.set(a.uri, primaryEntryList || ke[b % Math.max(1, ke.length)]);
  });
  let primaryCommitFn = [...new Set(Y.values())].filter(Boolean);
  tokenList("media", "Memuat media preset…");
  try {
    let n = 0;
    for (let secondaryNotifyFn of primaryCommitFn) primaryZoomRatio("media", "Memuat media preset…", n + '/' + primaryCommitFn.length + '\x20' + secondaryNotifyFn), await heightPx(secondaryNotifyFn), n++;
  } finally {
    charOffset("media");
  }
}
function overlayEl(a) {
  let secondaryNotifyFn = secondarySpanMs && secondarySpanMs.images ? secondarySpanMs.images.get(a) : null;
  if (secondaryNotifyFn && secondaryNotifyFn.tagName === "VIDEO") return secondaryNotifyFn;
  let secondaryCancelFn = pendingFooterEl(Y.get(a) || a) || pendingFooterEl(a);
  if (!secondaryCancelFn) return null;
  let secondaryCharOffset = new URL(secondaryCancelFn.src || secondaryCancelFn.url, location.href).href;
  for (let [, secondaryCleanupFn] of at) if (secondaryCleanupFn && secondaryCleanupFn.tagName === "VIDEO" && secondaryCleanupFn.src === secondaryCharOffset) return secondaryCleanupFn;
  return null;
}
function primaryColIndex() {
  let primaryEndMs = [];
  if (!secondarySpanMs || !secondarySpanMs.images) return primaryEndMs;
  for (let secondaryNotifyFn of secondarySpanMs.images.values()) secondaryNotifyFn && secondaryNotifyFn.tagName === "VIDEO" && primaryEndMs.push(secondaryNotifyFn);
  return primaryEndMs;
}
var Za = new WeakSet();
function rowIndex() {
  return Ai ? [] : primaryColIndex().filter(a => a.readyState < 2 && !Za.has(a));
}
async function updateClock(a, b = 45000) {
  let primaryCommitFn = [...a].filter(secondaryCanvasCtx => secondaryCanvasCtx.readyState < 2);
  if (!primaryCommitFn.length) return 0;
  let secondaryNotifyFn = ++oi,
    primaryIndexMap = () => secondaryNotifyFn === oi && !Ai,
    now = performance.now(),
    n = 0,
    primaryStateMap = secondaryCanvasCtx => {
      primaryIndexMap() && primaryZoomRatio("video", "Menunggu video siap…", secondaryCanvasCtx + '/' + primaryCommitFn.length + " video");
    };
  tokenList("video", "Menunggu video siap…"), primaryStateMap(n);
  try {
    await new Promise(secondaryCanvasCtx => {
      let siblingEl = false,
        primaryHandlerFn = () => {
          if (!siblingEl) {
            siblingEl = true, clearInterval(primaryEntryList);
            for (let secondaryCancelFn of primaryCommitFn) secondaryCancelFn.removeEventListener("loadeddata", primaryFilterFn), secondaryCancelFn.removeEventListener("canplay", primaryFilterFn), secondaryCancelFn.removeEventListener("error", primaryFilterFn);
            secondaryCanvasCtx();
          }
        },
        primaryFilterFn = () => {
          if (!primaryIndexMap()) {
            primaryHandlerFn();
            return;
          }
          n++, primaryStateMap(n), n >= primaryCommitFn.length && primaryHandlerFn();
        };
      for (let secondaryCancelFn of primaryCommitFn) secondaryCancelFn.addEventListener("loadeddata", primaryFilterFn, {
        once: true
      }), secondaryCancelFn.addEventListener("canplay", primaryFilterFn, {
        once: true
      }), secondaryCancelFn.addEventListener("error", primaryFilterFn, {
        once: true
      });
      let primaryEntryList = setInterval(() => {
        primaryIndexMap() ? (primaryCommitFn.every(primaryFrameTime => primaryFrameTime.readyState >= 2) || performance.now() - now > b) && primaryHandlerFn() : primaryHandlerFn();
      }, 300);
    });
    let primaryComputeFn = 0;
    for (let secondaryCancelFn of primaryCommitFn) secondaryCancelFn.readyState < 2 && (Za.add(secondaryCancelFn), primaryComputeFn++);
    return primaryComputeFn && primaryCanvasCtx("[LOAD] " + primaryComputeFn + " video belum siap setelah " + (b / 1000).toFixed(0) + "s; lanjut dengan apa adanya (bisa muncul frame hitam)."), primaryCommitFn.length - primaryComputeFn;
  } finally {
    secondaryNotifyFn === oi && charOffset("video");
  }
}
function secondaryUpdateFn() {
  oi++, charOffset("video");
}
function mediaAsset() {
  let videoAudioMute = document.getElementById("videoAudioMute"),
    secondaryNotifyFn = videoAudioMute ? videoAudioMute.checked : true,
    set = new Set(xt.map(a => overlayEl(a.key)).filter(Boolean));
  for (let [, secondaryCancelFn] of at) !secondaryCancelFn || secondaryCancelFn.tagName !== "VIDEO" || (secondaryCancelFn.muted = !(set.has(secondaryCancelFn) && secondaryNotifyFn));
}
function primaryMediaAsset(a, b = false) {
  if (!xt.length) return;
  let videoAudioMute = document.getElementById("videoAudioMute"),
    secondaryNotifyFn = videoAudioMute ? videoAudioMute.checked : true,
    secondaryCancelFn = (secondarySpanMs && secondarySpanMs.videoDriftMs || 300) / 1000,
    map = new Map();
  for (let secondaryCharOffset of xt) {
    let secondaryCleanupFn = secondaryCharOffset.el || (secondaryCharOffset.el = overlayEl(secondaryCharOffset.key));
    if (!secondaryCleanupFn || secondaryCleanupFn.tagName !== "VIDEO") continue;
    let {
        start: primaryEntryList,
        end: primaryColumnEl
      } = secondarySliderEl(secondaryCharOffset),
      secondarySlotIndex = secondaryNotifyFn && a >= primaryEntryList && a < primaryColumnEl,
      secondaryOffsetVec = map.get(secondaryCleanupFn);
    if (secondaryOffsetVec || (secondaryOffsetVec = {
      active: false,
      vol: 0,
      driver: null
    }, map.set(secondaryCleanupFn, secondaryOffsetVec)), !secondarySlotIndex) continue;
    let secondaryDeltaMs = primaryColumnEl - primaryEntryList,
      secondaryRateVal = secondaryDeltaMs > 0 ? Math.max(0, Math.min(1, (a - primaryEntryList) / secondaryDeltaMs)) : 0,
      formatFn = Math.max(0, Math.min(1, primarySiblingEl(secondaryCharOffset.layer, secondaryRateVal)));
    (!secondaryOffsetVec.active || formatFn > secondaryOffsetVec.vol) && (secondaryOffsetVec.vol = formatFn), secondaryOffsetVec.driver || (secondaryOffsetVec.driver = {
      entry: secondaryCharOffset,
      start: primaryEntryList
    }), secondaryOffsetVec.active = true;
  }
  for (let [secondaryCharOffset, secondaryCleanupFn] of map) {
    let secondarySlotIndex = !secondaryCleanupFn.active || secondaryCleanupFn.vol <= 0;
    if (secondaryCharOffset.muted !== secondarySlotIndex && (secondaryCharOffset.muted = secondarySlotIndex), Math.abs(secondaryCharOffset.volume - secondaryCleanupFn.vol) > 0.001 && (secondaryCharOffset.volume = secondaryCleanupFn.vol), !secondaryCleanupFn.active) {
      secondaryCharOffset.volume !== 0 && (secondaryCharOffset.volume = 0);
      continue;
    }
    if (secondaryCharOffset.readyState >= 2 && Number.isFinite(secondaryCharOffset.duration)) {
      let {
          entry: secondaryDeltaMs,
          start: secondaryRateVal
        } = secondaryCleanupFn.driver,
        primaryEntryList = indexMap(secondaryDeltaMs.layer, Math.max(0, a - secondaryRateVal), secondaryCharOffset.duration);
      if (primaryEntryList !== null && (b || Math.abs(secondaryCharOffset.currentTime - primaryEntryList) > secondaryCancelFn)) try {
        secondaryCharOffset.currentTime = primaryEntryList;
      } catch {}
      if (activeFrameTime && secondaryCharOffset.paused) try {
        secondaryCharOffset.play().catch(() => {});
      } catch {}
    }
  }
}
function pendingInputList(a = "diag") {
  if (!xt.length) {
    primaryCanvasCtx("[AUDIO][" + a + "] tidak ada layer video sumber suara");
    return;
  }
  let videoAudioMute = document.getElementById("videoAudioMute");
  primaryCanvasCtx("[AUDIO][" + a + "] t=" + (H / 1000).toFixed(2) + "s, opsi \"Putar suara dari layer video\"=" + (videoAudioMute ? videoAudioMute.checked : "n/a"));
  for (let secondaryNotifyFn of xt) {
    let secondaryCancelFn = secondaryNotifyFn.el || overlayEl(secondaryNotifyFn.key),
      {
        start: primaryEntryList,
        end: primaryColumnEl
      } = secondarySliderEl(secondaryNotifyFn),
      primaryOutputList = primarySiblingEl(secondaryNotifyFn.layer, 0.5);
    if (!secondaryCancelFn) {
      primaryCanvasCtx("[AUDIO][" + a + "] \"" + (secondaryNotifyFn.layer.label || secondaryNotifyFn.layer.id) + "\": ELEMEN VIDEO TIDAK KETEMU (key " + secondaryNotifyFn.key + ')');
      continue;
    }
    if (secondaryCancelFn.tagName !== "VIDEO") {
      primaryCanvasCtx("[AUDIO][" + a + "] \"" + (secondaryNotifyFn.layer.label || secondaryNotifyFn.layer.id) + "\": slot \"" + secondaryNotifyFn.key + "\" berisi " + secondaryCancelFn.tagName + " (gambar), bukan video -> tidak ada suara");
      continue;
    }
    primaryCanvasCtx("[AUDIO][" + a + "] \"" + (secondaryNotifyFn.layer.label || secondaryNotifyFn.layer.id) + "\" win " + (primaryEntryList / 1000).toFixed(1) + '-' + (primaryColumnEl / 1000).toFixed(1) + "s, gain@0.5=" + primaryOutputList.toFixed(2) + ", ready=" + secondaryCancelFn.readyState + ", paused=" + secondaryCancelFn.paused + ", muted=" + secondaryCancelFn.muted + ", vol=" + secondaryCancelFn.volume.toFixed(2) + ", t=" + secondaryCancelFn.currentTime.toFixed(2) + ", dur=" + (Number.isFinite(secondaryCancelFn.duration) ? secondaryCancelFn.duration.toFixed(1) : '?'));
  }
}
function outputList(a) {
  let secondaryNotifyFn = Y.get(a) || a,
    primaryEntryList = pendingFooterEl(secondaryNotifyFn);
  return !!primaryEntryList && shaderProg(primaryEntryList.name || secondaryNotifyFn, primaryEntryList);
}
function primarySiblingEl(a, b) {
  if (!a || a.gain == null) return 1;
  let secondaryNotifyFn;
  try {
    secondaryNotifyFn = res(a.gain, b);
  } catch {
    return 1;
  }
  let secondaryCancelFn = Array.isArray(secondaryNotifyFn) ? secondaryNotifyFn[0] : secondaryNotifyFn;
  return Number.isFinite(secondaryCancelFn) ? Math.max(0, secondaryCancelFn) : 1;
}
function secondaryBadgeEl(a, b, c) {
  let primaryEndMs = [];
  for (let n = 0; n <= 16; n++) {
    let secondaryNotifyFn = n / 16;
    primaryEndMs.push([secondaryNotifyFn, primarySiblingEl(a, secondaryNotifyFn)]);
  }
  return {
    url: c,
    label: a.label || a.id || "layer audio",
    kind: "video",
    speed: a.speed || 1,
    inTimeMs: a.inTime || 0,
    layerStartMs: b + a.startTime,
    layerEndMs: b + a.endTime,
    offsetMs: lt,
    rate: Q,
    gainPoints: primaryEndMs
  };
}
function secondaryPixelSpan({
  intro: a,
  lines: secondaryCanvasCtx,
  canPartial: primaryFrameTime
}) {
  let audioProblemDlg = document.getElementById("audioProblemDlg");
  if (!audioProblemDlg || typeof audioProblemDlg.showModal != "function") {
    let siblingEl = true;
    try {
      siblingEl = typeof confirm == "function" ? confirm(a + '\x0a\x0a' + secondaryCanvasCtx.join('\x0a') + "\n\nLanjutkan ekspor TANPA audio?") : true;
    } catch {
      siblingEl = true;
    }
    return Promise.resolve(siblingEl ? "noaudio" : "cancel");
  }
  document.getElementById("audioProblemIntro").textContent = a, document.getElementById("audioProblemList").textContent = secondaryCanvasCtx.join('\x0a');
  let audioProblemPartial = document.getElementById("audioProblemPartial");
  return audioProblemPartial.hidden = !primaryFrameTime, new Promise(a4 => {
    let siblingEl = false,
      primaryIndexMap = a5 => {
        siblingEl || (siblingEl = true, audioProblemDlg.removeEventListener("close", primaryStateMap), audioProblemDlg.open && audioProblemDlg.close(), a4(a5));
      },
      primaryStateMap = () => primaryIndexMap("cancel");
    audioProblemDlg.addEventListener("close", primaryStateMap), audioProblemPartial.onclick = () => primaryIndexMap("partial"), document.getElementById("audioProblemNoAudio").onclick = () => primaryIndexMap("noaudio"), document.getElementById("audioProblemCancel").onclick = () => primaryIndexMap("cancel"), audioProblemDlg.showModal();
  });
}
function secondaryFormatFn() {
  if (!val) return null;
  let primaryCommitFn = secondaryFrameTime(val, 0, []).map(({
      layer: a,
      offsetMs: secondaryCanvasCtx
    }) => {
      if (rateVal(a)) return null;
      let {
        url: primaryEntryList
      } = secondaryStageEl(a);
      return primaryEntryList ? secondaryBadgeEl(a, secondaryCanvasCtx, primaryEntryList) : null;
    }).filter(Boolean),
    videoAudioMute = document.getElementById("videoAudioMute");
  if (videoAudioMute ? videoAudioMute.checked : true) for (let {
    layer: secondaryNotifyFn,
    offsetMs: secondaryCancelFn,
    key: secondaryCharOffset
  } of secondaryLayerItem(val, 0, [])) {
    if (!outputList(secondaryCharOffset)) {
      primaryCanvasCtx("[EXPORT][AUDIO] Lewati \"" + (secondaryNotifyFn.label || secondaryNotifyFn.id) + "\": slot media \"" + secondaryCharOffset + "\" belum berisi file video (terpasang: " + (Y.get(secondaryCharOffset) || '-') + ').');
      continue;
    }
    let {
      url: primaryEntryList
    } = primaryTrackItem(secondaryCharOffset);
    primaryEntryList && primaryCommitFn.push(secondaryBadgeEl(secondaryNotifyFn, secondaryCancelFn, primaryEntryList));
  }
  return primaryCommitFn.length ? primaryCommitFn : null;
}
function fontEntry() {
  let secondaryNotifyFn = val ? secondaryLayerItem(val, 0, []) : [];
  xt = secondaryNotifyFn;
  {
    let primaryEndMs = [...new Set(secondaryNotifyFn.filter(a => !outputList(a.key)).map(a => a.key + " -> " + (Y.get(a.key) || '-')))];
    primaryEndMs.length && primaryCanvasCtx("[AUDIO] PERHATIAN: " + primaryEndMs.length + " slot video belum berisi file video (diganti gambar contoh), jadi tidak ada suaranya. Tambahkan file mp4 aslinya di tab Media: " + primaryEndMs.join(" | "));
  }
  for (let secondaryCleanupFn of xt) secondaryCleanupFn.el = overlayEl(secondaryCleanupFn.key);
  jo = [...new Set(secondaryNotifyFn.map(a => a.key))];
  let secondaryCancelFn = val ? secondaryFrameTime(val, 0, []) : [],
    secondaryCharOffset = secondaryCancelFn.length > 0;
  if (bt = secondaryNotifyFn.length > 0, secondaryCharOffset) {
    primaryLabelEl(), primaryMuteState();
    let primaryCommitFn = secondaryCancelFn.map(({
      layer: a,
      offsetMs: secondaryCanvasCtx
    }) => {
      let secondaryCleanupFn = ((secondaryCanvasCtx + a.startTime) / 1000).toFixed(1) + '-' + ((secondaryCanvasCtx + a.endTime) / 1000).toFixed(1) + 's';
      return (a.label || a.id || "audio") + '\x20' + secondaryCleanupFn;
    });
    primaryCommitFn.length && primaryCanvasCtx("[AUDIO] Layer audio: " + primaryCommitFn.join(',\x20'));
  } else secondaryShapeDef(), bt && primaryLabelEl();
  if (bt) {
    let primaryCommitFn = secondaryNotifyFn.map(({
      layer: a,
      offsetMs: secondaryCanvasCtx
    }) => {
      let secondaryCleanupFn = ((secondaryCanvasCtx + a.startTime) / 1000).toFixed(1) + '-' + ((secondaryCanvasCtx + a.endTime) / 1000).toFixed(1) + 's';
      return (a.label || a.id || a.fillVideo) + '\x20' + secondaryCleanupFn + (a.hidden ? " (audio-only)" : '');
    });
    primaryCanvasCtx("[AUDIO] Layer video sumber suara: " + primaryCommitFn.join(',\x20'));
  }
  return mediaAsset(), primaryKeyframeRec({
    force: true
  }), bt;
}
async function primaryTargetRect() {
  headerEl(), await pendingOutputList(), groupStack = [], Ie.clear(), primaryCanvasCtx("[SCENE] \"" + val.title + '\x22\x20' + val.width + 'x' + val.height + '\x20' + (val.totalTime / 1000).toFixed(2) + "s @ " + val.fps + "fps"), secondaryLookupMap(), primaryCanvasCtx("[SCENE] " + val.layers.length + " layer, " + val.media.length + " media, " + val.audio.length + " audio, " + val.bookmarks.length + " bookmark"), Ba.textContent = val.title + " - " + val.layers.length + " layer - " + (val.totalTime / 1000).toFixed(1) + 's', secondarySpanMs.setScene(val), secondarySpanMs.setImages(secondaryBoundsBox());
  let primaryEndMs = [...secondarySourceVec(val, new Set())];
  primaryCanvasCtx("[SCENE] " + primaryEndMs.length + " efek unik dipakai preset ini"), tokenList('fx', "Menyiapkan efek shader…");
  try {
    let n = 0;
    await secondarySpanMs.loadEffectLibrary(primaryEndMs, async a => {
      let secondaryNotifyFn = await secondaryExportCfg(a);
      return n++, primaryZoomRatio('fx', "Menyiapkan efek shader…", n + '/' + primaryEndMs.length + '\x20' + String(a).split('.').pop()), secondaryNotifyFn;
    });
  } finally {
    charOffset('fx');
  }
  let primaryCleanupFn = [...secondaryEffectSpec(val, new Set())];
  if (primaryCleanupFn.length) {
    tokenList("shape", "Menyiapkan bentuk bawaan…");
    try {
      let n = 0;
      await secondarySpanMs.loadShapeLibrary(primaryCleanupFn, async a => {
        let secondaryNotifyFn = await primaryBadgeEl(a);
        return n++, primaryZoomRatio("shape", "Menyiapkan bentuk bawaan…", n + '/' + primaryCleanupFn.length + '\x20' + a), secondaryNotifyFn;
      });
    } finally {
      charOffset("shape");
    }
  }
  if (footerEl(), frameData(), pixelSpan(), Tn) {
    primaryOffsetVec(false), ot = -1, playState();
    let sTitle = document.getElementById("sTitle");
    sTitle && (sTitle.textContent = val.title || "Preset");
  }
  yt = null, scaleVal(), fontEntry(), secondaryUpdateFn(), Ai = false;
  let primaryEntryList = rowIndex();
  primaryEntryList.length && updateClock(primaryEntryList), Ee.max = String(Math.round(val.totalTime)), H > val.totalTime && (H = 0), Ee.value = String(Math.round(H)), secondaryInputList(Ee), os = false, getPos(), await secondarySpanMs.prepareMedia(Math.min(H, val.totalTime)), secondarySpanMs.renderAt(Math.min(H, val.totalTime)), getPos(), Mi.textContent = secondarySpanMs.workWidth + 'x' + secondarySpanMs.workHeight + " (canvas " + re.width + 'x' + re.height + ')', si.value = "auto", V = true, pendingModalEl(), typeof secondaryKeyframeRec == "function" && secondaryKeyframeRec();
}
var bi = '',
  ft = '',
  wn = '';
function pendingFieldList(a) {
  let primaryEndMs = [];
  bi && primaryEndMs.push("preset: " + bi), ft && primaryEndMs.push("audio: " + ft), wn && primaryEndMs.push("foto: " + wn), val && primaryEndMs.push(val.layers.length + " layer, " + (val.totalTime / 1000).toFixed(1) + "s, " + val.width + 'x' + val.height), a && primaryEndMs.push(a), Dc.textContent = primaryEndMs.join('\x0a') || "pilih file .xml (boleh 2: preset + grup), audio (mp4 boleh), dan foto sendiri";
}
function inputList(a, b, c) {
  let replace = String(b).replace(/["<>]/g, '');
  return "<scene " + ("width=\"" + c.width + "\" height=\"" + c.height + "\" totalTime=\"" + c.totalTime + "\" fps=\"" + c.fps + "\" bgcolor=\"#00000000\" title=\"" + replace + '\x22') + '>' + a + "</scene>";
}
async function primaryButtonEl(a, b) {
  let primaryEndMs = [];
  tokenList("scene", "Menyusun scene…");
  try {
    await Cn();
    let secondaryNotifyFn,
      pendingButtonEl = '';
    if (a >= 0 && Je[a]) {
      let secondaryCancelFn = Je[a];
      pendingButtonEl = secondaryCancelFn.name, secondaryNotifyFn = secondaryOutputList(secondaryCancelFn.text, secondaryCancelFn.name), secondaryNotifyFn.title || (secondaryNotifyFn.title = secondaryCancelFn.name.replace(/\.xml$/i, ''));
    } else {
      if (Bt >= 0 && Je[Bt]) {
        let secondaryCancelFn = Je[Bt];
        pendingButtonEl = secondaryCancelFn.name, secondaryNotifyFn = secondaryOutputList(secondaryCancelFn.text, secondaryCancelFn.name), secondaryNotifyFn.title || (secondaryNotifyFn.title = secondaryCancelFn.name.replace(/\.xml$/i, ''));
      } else pendingButtonEl = sceneFilename, secondaryNotifyFn = secondaryOutputList(pi, sceneFilename);
    }
    let n = 0;
    for (let secondaryCancelFn of Ha) if (secondaryCancelFn.name !== pendingButtonEl) try {
      let primaryEntryList = secondaryOutputList(inputList(secondaryCancelFn.text, secondaryCancelFn.name, secondaryNotifyFn), secondaryCancelFn.name);
      secondaryNotifyFn.layers.push(...primaryEntryList.layers);
      for (let secondaryCharOffset of primaryEntryList.media) secondaryNotifyFn.media.some(secondaryCanvasCtx => secondaryCanvasCtx.uri === secondaryCharOffset.uri) || secondaryNotifyFn.media.push(secondaryCharOffset);
      n += primaryEntryList.layers.length;
    } catch (secondaryCharOffset) {
      primaryEndMs.push(secondaryCancelFn.name + ':\x20' + secondaryCharOffset.message);
    }
    return primaryShapeDef(false), val = secondaryNotifyFn, Bt = a >= 0 ? a : Bt, Y.clear(), fe.clear(), (typeof mcUploads !== "undefined" && mcUploads && mcUploads.length && typeof mcRestoreMediaUploads === "function" && mcRestoreMediaUploads(mcUploads)), H = 0, cursorPos(0), await primaryTargetRect(), D && !qe && pendingHeaderEl(), secondarySpanMs && secondarySpanMs.renderAt(0), V = true, bi = '' + pendingButtonEl + (Je.length > 1 ? " + " + (Je.length - 1) + " xml lain" : '') + (n ? " + " + n + " layer grup" : ''), pendingFieldList(primaryEndMs.concat(b || []).join('\x0a')), primaryCanvasCtx("[IMPORT] \"" + val.title + "\" dimuat: " + val.layers.length + " layer, " + val.media.length + " media, " + val.audio.length + " audio."), true;
  } catch (secondaryNotifyFn) {
    return pendingFieldList("gagal memuat: " + secondaryNotifyFn.message), primaryCanvasCtx("[IMPORT] Gagal: " + secondaryNotifyFn.message), secondaryScrollOffset("Gagal menyusun scene: " + secondaryNotifyFn.message), false;
  } finally {
    charOffset("scene");
  }
}
async function colIndex(a) {
  let primaryEndMs = [...a];
  if (!primaryEndMs.length) return;
  tokenList("read", "Membaca file XML…");
  let primaryCleanupFn = [],
    primaryStartMs = [],
    primarySpanMs = [];
  try {
    await Cn();
    let n = 0;
    for (let secondaryCharOffset of primaryEndMs) {
      primaryZoomRatio("read", "Membaca file XML…", ++n + '/' + primaryEndMs.length + '\x20' + secondaryCharOffset.name);
      let pendingButtonEl = '';
      try {
        pendingButtonEl = await secondaryCharOffset.text();
      } catch (secondaryCleanupFn) {
        primarySpanMs.push(secondaryCharOffset.name + ':\x20' + secondaryCleanupFn.message);
        continue;
      }
      /<scene[\s>]/.test(pendingButtonEl) ? primaryCleanupFn.push({
        name: secondaryCharOffset.name,
        text: pendingButtonEl
      }) : primaryStartMs.push({
        name: secondaryCharOffset.name,
        text: pendingButtonEl
      });
    }
  } finally {
    charOffset("read");
  }
  if (!primaryCleanupFn.length && !primaryStartMs.length) {
    pendingFieldList(primarySpanMs.join('\x0a') || "tidak ada XML yang bisa dibaca");
    return;
  }
  Je = primaryCleanupFn, Ha = primaryStartMs, Ut.innerHTML = '', primaryCleanupFn.forEach((secondaryCanvasCtx, b) => {
    let optionEl = document.createElement("option");
    optionEl.value = String(b), optionEl.textContent = secondaryCanvasCtx.name, Ut.appendChild(optionEl);
  }), No.style.display = primaryCleanupFn.length > 1 ? '' : "none";
  let secondaryNotifyFn = -1,
    secondaryCancelFn = -1;
  primaryCleanupFn.forEach((secondaryCanvasCtx, b) => {
    let secondaryCharOffset = (secondaryCanvasCtx.text.match(/<shape /g) || []).length;
    secondaryCharOffset > secondaryCancelFn && (secondaryCancelFn = secondaryCharOffset, secondaryNotifyFn = b);
  }), secondaryNotifyFn >= 0 && (Ut.value = String(secondaryNotifyFn)), primaryCanvasCtx("[IMPORT] " + primaryCleanupFn.length + " preset + " + primaryStartMs.length + " grup XML dibaca."), await primaryButtonEl(secondaryNotifyFn, primarySpanMs);
}
async function secondaryTileSize(a) {
  let primaryEndMs = [...a];
  if (primaryEndMs.length) {
    tokenList("photo", "Menambah media ke galeri…"), await Cn();
    try {
      let primaryCleanupFn = [],
        n = 0;
      for (let secondaryNotifyFn of primaryEndMs) {
        if (n++, /^audio\//.test(secondaryNotifyFn.type) || /\.(mp3|wav|m4a|aac|ogg)$/i.test(secondaryNotifyFn.name)) {
          primaryPathCmds(secondaryNotifyFn);
          continue;
        }
        let secondaryCancelFn = /^video\//.test(secondaryNotifyFn.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(secondaryNotifyFn.name),
          secondaryCharOffset = secondaryNotifyFn.name || "media-" + n;
        for (; Et.has(secondaryCharOffset) || Pe.has(secondaryCharOffset);) secondaryCharOffset = n + '-' + secondaryCharOffset;
        let secondaryLabelEl = {
          name: secondaryCharOffset,
          src: URL.createObjectURL(secondaryNotifyFn),
          isVideo: secondaryCancelFn
        };
        primaryCleanupFn.push(secondaryLabelEl), Et.set(secondaryCharOffset, secondaryLabelEl), Xt.push(secondaryLabelEl.src);
      }
      primaryCleanupFn.length && (secondaryPathCmds(ce.concat(primaryCleanupFn)), wn = ce.length + " media tersedia (+" + primaryCleanupFn.length + " baru: " + primaryCleanupFn.map(secondaryCanvasCtx => secondaryCanvasCtx.name).join(',\x20') + ')', pendingFieldList(), footerEl(), pixelSpan(), primaryCanvasCtx("[IMPORT] " + primaryCleanupFn.length + " media ditambahkan (total " + ce.length + " media di Galeri)."));
    } finally {
      charOffset("photo");
    }
  }
}
async function secondaryCacheMap(a, b) {
  let secondaryNotifyFn = a.src;
  a.src = URL.createObjectURL(b), a.isVideo = /^video\//.test(b.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(b.name), secondaryNotifyFn.startsWith("blob:") && (URL.revokeObjectURL(secondaryNotifyFn), Xt = Xt.filter(secondaryCanvasCtx => secondaryCanvasCtx !== secondaryNotifyFn)), Xt.push(a.src), at.delete(secondaryNotifyFn), await secondaryEntryList("media:replace", "Memuat " + a.name + '…', async () => {
    await heightPx(a.name), secondarySpanMs.setImages(secondaryBoundsBox()), V = true, pixelSpan(), footerEl();
  }), wn = ce.length + " media tersedia (terakhir diganti: " + a.name + ')', pendingFieldList(), primaryCanvasCtx("[IMPORT] Media \"" + a.name + "\" diganti manual.");
}
function pixelSpan() {
  if (!ni) return;
  ni.innerHTML = '';
  let galleryCount = document.getElementById("galleryCount"),
    primaryCommitFn = Pe.list().filter(a => a.kind && !a.isAudio && !ce.some(secondaryCanvasCtx => secondaryCanvasCtx.name === a.name)),
    primaryEndMs = [...ce.map(a => ({
      ref: a,
      local: true
    })), ...primaryCommitFn.map(a => ({
      ref: a,
      local: false
    }))];
  if (galleryCount && (galleryCount.textContent = primaryEndMs.length ? primaryEndMs.length + " file" : ''), !primaryEndMs.length) {
    ni.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada media. Ketuk tombol di atas untuk menambah foto atau video.</div>";
    return;
  }
  let set = new Set(Y.values());
  for (let {
    ref: secondaryNotifyFn,
    local: secondaryCancelFn
  } of primaryEndMs) {
    let divEl = document.createElement("div");
    divEl.className = "g-item";
    let primaryEntryList = shaderProg(secondaryNotifyFn.name, secondaryNotifyFn);
    divEl.appendChild(primaryGroupNode(secondaryNotifyFn.name, "g-thumb"));
    let divEl2 = document.createElement("div");
    divEl2.className = "g-badges", primaryEntryList && (divEl2.innerHTML += "<span class=\"badge video\">Video</span>"), secondaryCancelFn || (divEl2.innerHTML += "<span class=\"badge\">Link</span>"), set.has(secondaryNotifyFn.name) && (divEl2.innerHTML += "<span class=\"badge used\">Dipakai</span>"), divEl2.children.length && divEl.appendChild(divEl2);
    let divEl3 = document.createElement("div");
    if (divEl3.className = "g-meta", divEl3.textContent = secondaryNotifyFn.name, divEl3.title = secondaryNotifyFn.name, divEl.appendChild(divEl3), secondaryCancelFn) {
      let divEl4 = document.createElement("div");
      divEl4.className = "g-actions";
      let labelEl = document.createElement("label");
      labelEl.className = "btn sm", labelEl.innerHTML = ut.upload + "<span>Perbarui file</span>";
      let inputEl = document.createElement("input");
      inputEl.type = "file", inputEl.accept = "image/*,video/*", inputEl.hidden = true, inputEl.addEventListener("change", async a => {
        let secondaryCharOffset = a.target.files[0];
        a.target.value = '', secondaryCharOffset && (await secondaryCacheMap(secondaryNotifyFn, secondaryCharOffset).catch(secondaryCanvasCtx => primaryCanvasCtx("[IMPORT] Gagal ganti media: " + secondaryCanvasCtx.message)));
      }), labelEl.appendChild(inputEl), divEl4.appendChild(labelEl), divEl.appendChild(divEl4);
    }
    ni.appendChild(divEl);
  }
}
function primaryPathCmds(a) {
  if (!a) return;
  let url = URL.createObjectURL(a);
  zt && URL.revokeObjectURL(zt), zt = url, ft = '' + a.name + (/^video\//.test(a.type) ? " (audio dari video)" : ''), ye.has(a.name) || (Me.push({
    name: a.name,
    src: url
  }), ye.set(a.name, url));
  let secondaryNotifyFn = val ? secondaryFrameTime(val, 0, [])[0] : null;
  fe.set(secondaryNotifyFn ? secondaryNotifyFn.layer.id || "audio-0" : "main-audio", a.name), secondaryNotifyFn || ee.length ? (primaryMuteState(), primaryKeyframeRec({
    force: true
  })) : viewportBox(url, ft), frameData(), pendingFieldList(), primaryCanvasCtx("[IMPORT] Audio ditambahkan: " + a.name + '\x20(' + (a.type || "tipe tidak dikenal") + ').');
}
async function pendingRulerEl() {
  tokenList("reset", "Kembali ke preset contoh…"), await Cn();
  try {
    primaryShapeDef(false), Je = [], Ha = [], primaryFrameData(), Ut.innerHTML = '', No.style.display = "none", Bt = -1, bi = '', ft = '', wn = '';
    for (let secondaryNotifyFn of Xt) URL.revokeObjectURL(secondaryNotifyFn);
    Xt = [], zt && (URL.revokeObjectURL(zt), zt = null), await keyframeRec(), Y.clear(), fe.clear(), val = secondaryOutputList(pi, sceneFilename), await primaryTargetRect(), viewportBox(co, co.split('/').pop()), pixelSpan(), pendingFieldList(), primaryCanvasCtx("[IMPORT] Kembali ke preset contoh (foto + audio bawaan).");
  } finally {
    charOffset("reset");
  }
}
async function primaryRateVal(a, b, c = null) {
  let params = new URLSearchParams(c || {});
  params.set("url", b);
  let secondaryNotifyFn = await fetch(a + '?' + params.toString()),
    secondaryCancelFn = null;
  try {
    secondaryCancelFn = await secondaryNotifyFn.json();
  } catch {}
  if (!secondaryNotifyFn.ok) throw new Error(secondaryCancelFn && (secondaryCancelFn.error || secondaryCancelFn.message) || "HTTP " + secondaryNotifyFn.status);
  if (!secondaryCancelFn) throw new Error("Respons server kosong atau bukan JSON");
  return secondaryCancelFn;
}
async function primaryInputEl() {
  let trim = _o.value.trim();
  if (!trim) {
    Zn.textContent = "isi URL TikTok dulu";
    return;
  }
  va.disabled = true, Zn.textContent = "mengambil...";
  try {
    let secondaryNotifyFn = (await primaryRateVal("/api/tiktok", trim)).media;
    Zn.textContent = secondaryNotifyFn, ft = "TikTok: " + trim, viewportBox(secondaryNotifyFn, "TikTok " + trim.split('/').pop()), pendingFieldList(), primaryCanvasCtx("[URL] Media TikTok didapat: " + secondaryNotifyFn);
  } catch (secondaryNotifyFn) {
    Zn.textContent = "gagal: " + secondaryNotifyFn.message, primaryCanvasCtx("[URL] TikTok gagal: " + secondaryNotifyFn.message);
  } finally {
    va.disabled = false;
  }
}
async function lineOffset(a = null, directUrl = null) {
  let trim = directUrl ? directUrl.trim() : (xa ? xa.value.trim() : "");
  if (!trim) {
    if (Jn) Jn.textContent = "isi link MotionCraft dulu";
    throw new Error("Link MotionCraft kosong");
  }
  if (wa) wa.disabled = true;
  if (Jn) Jn.textContent = "mengambil XML + media...";
  tokenList("xml", "Mengambil XML + media dari link share…");
  try {
    let secondaryNotifyFn = await primaryRateVal("/api/project-xml", trim, a ? {
        project: a
      } : null);
    if (!secondaryNotifyFn || !secondaryNotifyFn.xml) {
      throw new Error((secondaryNotifyFn && secondaryNotifyFn.error) || "Format respon proyek tidak valid");
    }
    let secondaryCancelFn = secondaryNotifyFn.xml;
    primaryZoomRatio("xml", "Mendaftarkan media package…", (secondaryNotifyFn.media || []).length + " file");
    let primaryEntryList = effectSpec(secondaryNotifyFn.media);
    Array.isArray(secondaryNotifyFn.projects) && secondaryNotifyFn.projects.length > 1 ? (nt.innerHTML = '', secondaryNotifyFn.projects.forEach(secondaryCanvasCtx => {
      let optionEl = document.createElement("option");
      optionEl.value = secondaryCanvasCtx.name, optionEl.textContent = secondaryCanvasCtx.title || secondaryCanvasCtx.name, secondaryCanvasCtx.name === secondaryNotifyFn.xmlName && (optionEl.selected = true), nt.appendChild(optionEl);
    }), fo && (fo.style.display = '')) : (fo && (fo.style.display = "none")), Jn && (Jn.textContent = "XML " + secondaryNotifyFn.xmlName + '\x20(' + secondaryCancelFn.length.toLocaleString("id-ID") + " karakter) + " + primaryEntryList + " media"), primaryCanvasCtx("[URL] XML \"" + secondaryNotifyFn.xmlName + "\" dari link MotionCraft didapat (" + secondaryCancelFn.length + " karakter, " + primaryEntryList + " media)."), await colIndex([new File([secondaryCancelFn], secondaryNotifyFn.xmlName || "motioncraft-url.xml", {
      type: "application/xml"
    })]);
  } catch (secondaryNotifyFn) {
    if (Jn) Jn.textContent = "gagal: " + secondaryNotifyFn.message;
    primaryCanvasCtx("[URL] MotionCraft gagal: " + secondaryNotifyFn.message);
    secondaryScrollOffset("Gagal mengambil link MotionCraft: " + secondaryNotifyFn.message);
    throw secondaryNotifyFn;
  } finally {
    if (wa) wa.disabled = false;
    charOffset("xml");
  }
}
async function secondaryViewportBox(directUrl = null) {
  let trim = directUrl ? directUrl.trim() : (Do ? Do.value.trim() : "");
  if (!trim) {
    if (ei) ei.textContent = "isi link Google Drive dulu";
    throw new Error("Link Google Drive kosong");
  }
  if (Ma) Ma.disabled = true;
  if (ei) ei.textContent = "mengambil XML dari Drive...";
  tokenList("xml", "Mengambil XML dari Google Drive…");
  try {
    let secondaryNotifyFn = await primaryRateVal("/api/drive-xml", trim);
    if (!secondaryNotifyFn || !secondaryNotifyFn.xml) {
      throw new Error((secondaryNotifyFn && secondaryNotifyFn.error) || "Gagal mengambil XML dari Google Drive");
    }
    let secondaryCancelFn = secondaryNotifyFn.xml;
    if (ei) ei.textContent = "XML " + secondaryNotifyFn.name + '\x20(' + secondaryCancelFn.length.toLocaleString("id-ID") + " karakter)";
    primaryCanvasCtx("[DRIVE] XML \"" + secondaryNotifyFn.name + "\" dari Google Drive didapat (" + secondaryCancelFn.length + " karakter).");
    await colIndex([new File([secondaryCancelFn], secondaryNotifyFn.name || "drive.xml", {
      type: "application/xml"
    })]);
  } catch (secondaryNotifyFn) {
    if (ei) ei.textContent = "gagal: " + secondaryNotifyFn.message;
    primaryCanvasCtx("[DRIVE] gagal: " + secondaryNotifyFn.message);
    secondaryScrollOffset("Gagal mengambil XML dari Google Drive: " + secondaryNotifyFn.message);
    throw secondaryNotifyFn;
  } finally {
    if (Ma) Ma.disabled = false;
    charOffset("xml");
  }
}
function secondaryThumbEl(a) {
  let primaryEntryList = String(a || ''),
    match = primaryEntryList.match(/filename\*=UTF-8''([^;]+)/i),
    match2 = primaryEntryList.match(/filename="?([^";]+)"?/i),
    secondaryNotifyFn = match ? match[1] : match2 ? match2[1] : '';
  if (!secondaryNotifyFn) return '';
  try {
    return decodeURIComponent(secondaryNotifyFn).trim();
  } catch {
    return secondaryNotifyFn.trim();
  }
}
async function pathCmds() {
  let trim = Na.value.trim();
  if (!trim) {
    ti.textContent = "isi link Google Drive dulu";
    return;
  }
  Ta.disabled = true, ti.textContent = "mengambil audio dari Drive...";
  try {
    let params = new URLSearchParams(trim ? {
        url: trim,
        kind: "audio",
        start: '0',
        end: '0'
      } : {}),
      secondaryNotifyFn = await fetch("/api/drive-media?" + params.toString());
    if (!secondaryNotifyFn.ok) {
      let secondaryCleanupFn = "HTTP " + secondaryNotifyFn.status;
      try {
        secondaryCleanupFn = (await secondaryNotifyFn.json()).error || secondaryCleanupFn;
      } catch {}
      throw new Error(secondaryCleanupFn);
    }
    let secondaryCancelFn = secondaryThumbEl(secondaryNotifyFn.headers.get("content-disposition")) || "audio dari Drive",
      secondaryCharOffset = "/api/drive-media?url=" + encodeURIComponent(trim) + "&kind=audio";
    ye.has(secondaryCancelFn) || Me.push({
      name: secondaryCancelFn,
      src: secondaryCharOffset
    }), ye.set(secondaryCancelFn, secondaryCharOffset), fe.set(val && val.audio && val.audio[0] ? val.audio[0].id || "audio-0" : "main-audio", secondaryCancelFn), ft = secondaryCancelFn + " (Google Drive)", ti.textContent = "audio " + secondaryCancelFn + " siap dimuat", primaryCanvasCtx("[DRIVE] Audio \"" + secondaryCancelFn + "\" dari Google Drive dipakai sebagai track project."), viewportBox(secondaryCharOffset, ft), frameData(), pendingFieldList();
  } catch (secondaryNotifyFn) {
    ti.textContent = "gagal: " + secondaryNotifyFn.message, primaryCanvasCtx("[DRIVE] audio gagal: " + secondaryNotifyFn.message), secondaryScrollOffset("Gagal mengambil audio dari Google Drive: " + secondaryNotifyFn.message);
  } finally {
    Ta.disabled = false;
  }
}
function primaryCurveSpec() {
  if (bt) {
    let join3 = jo.join(',\x20');
    return "audio: dari layer video" + (join3 ? '\x20(' + join3 + ')' : '') + " - Putar";
  }
  if (ee.length) {
    let secondaryCharOffset = ee.filter(a => !a.broken && !a.el.paused).length,
      secondaryCleanupFn = ee.filter(a => a.broken).length,
      secondarySlotIndex = Q === 1 ? '' : " @ " + Q.toFixed(3) + 'x';
    return "audio: " + ee.length + " layer (" + secondaryCharOffset + " main" + (secondaryCleanupFn ? ',\x20' + secondaryCleanupFn + " gagal" : '') + ')' + secondarySlotIndex + (activeFrameTime ? " - " + (H / 1000).toFixed(2) + 's' : " - siap");
  }
  if (!D) return "audio: belum dibuat";
  if (qe) return "audio: GAGAL dimuat" + (D.error ? " (kode " + D.error.code + ')' : '') + " - timeline jalan tanpa suara";
  let secondaryNotifyFn = Q === 1 ? '' : " @ " + Q.toFixed(3) + 'x',
    secondaryCancelFn = Number.isFinite(D.duration) ? " / " + D.duration.toFixed(2) + 's' : '';
  return D.paused ? "audio: siap" + secondaryCancelFn + " (readyState " + D.readyState + ')' + secondaryNotifyFn + " - tekan Putar" : "audio: main @ " + D.currentTime.toFixed(2) + 's' + secondaryCancelFn + " (readyState " + D.readyState + ')' + secondaryNotifyFn;
}
function pendingLabelEl(a) {
  let trim = String(a || '').trim();
  if (!trim) return '';
  if (ye.has(trim)) return ye.get(trim);
  let primaryEntryList = pendingFooterEl(trim);
  if (primaryEntryList) {
    let secondaryNotifyFn = primaryEntryList.src || primaryEntryList.url;
    return ye.has(primaryEntryList.name) || (Me.push({
      name: primaryEntryList.name,
      src: secondaryNotifyFn
    }), ye.set(primaryEntryList.name, secondaryNotifyFn)), secondaryNotifyFn;
  }
  if (/^(blob:|data:|https?:|\.\/|\/)/i.test(trim)) return trim;
  return /^[a-z][a-z0-9+.-]*:/i.test(trim) ? '' : Sn + encodeURIComponent(trim);
}
function entryList(a, b) {
  for (let [secondaryNotifyFn, secondaryCancelFn] of ye) if (secondaryCancelFn === a) return secondaryNotifyFn;
  return b || String(a).split('/').pop();
}
function primaryLabelEl() {
  if (D) {
    try {
      D.pause();
    } catch {}
    D.removeAttribute("src");
    try {
      D.load();
    } catch {}
    D = null;
  }
  qe = false;
}
function viewportBox(a, b) {
  if (!a) {
    primaryLabelEl();
    return;
  }
  kt = a, sa = b || String(a).split('/').pop(), primaryLabelEl();
  let secondaryNotifyFn = ++po;
  tokenList("audio", "Memuat audio: " + sa);
  let audio = new Audio(a);
  audio.preload = "auto";
  let primaryIndexMap = () => {
    secondaryNotifyFn === po && charOffset("audio");
  };
  audio.addEventListener("loadeddata", primaryIndexMap, {
    once: true
  }), audio.addEventListener("canplay", primaryIndexMap, {
    once: true
  }), audio.addEventListener("error", primaryIndexMap, {
    once: true
  }), setTimeout(primaryIndexMap, 30000), audio.addEventListener("error", () => {
    D === audio && (primaryIndexMap(), qe = true, primaryCanvasCtx("[AUDIO] Gagal memuat \"" + sa + '\x22' + (audio.error ? " kode " + audio.error.code : '') + "; timeline jalan tanpa suara."));
  }), audio.addEventListener("canplaythrough", () => {
    D === audio && primaryCanvasCtx("[AUDIO] Audio siap diputar.");
  }), audio.addEventListener("ended", () => {
    D === audio && (et || primaryShapeDef(false));
  }), audio.addEventListener("loadedmetadata", () => {
    if (D !== audio) return;
    primaryLoopState();
    let primaryEntryList = primaryAudioBuf(),
      secondaryCancelFn = audio.duration * 1000;
    if (!Number.isFinite(secondaryCancelFn) || secondaryCancelFn <= 0) return;
    let secondaryCharOffset = secondaryCancelFn / primaryEntryList;
    Math.abs(secondaryCancelFn - primaryEntryList) > 100 ? (primaryCanvasCtx("[SYNC] PERINGATAN: file audio " + (secondaryCancelFn / 1000).toFixed(2) + "s != audio project " + (primaryEntryList / 1000).toFixed(2) + "s (selisih " + ((secondaryCancelFn - primaryEntryList) / 1000).toFixed(2) + "s)."), primaryCanvasCtx("[SYNC] Beat tidak akan pernah pas kalau begini. Pakai audio asli dari MC, atau tekan tombol \"Cocokkan kecepatan audio ke project\" (kecepatan " + secondaryCharOffset.toFixed(3) + "x).")) : primaryCanvasCtx("[SYNC] Durasi audio cocok dengan project.");
  }), D = audio, D.load(), columnEl(Q, true), pendingHeaderEl(), primaryLoopState(), primaryCanvasCtx("[AUDIO] Sumber: " + new URL(a, location.href).href);
}
async function secondaryZoomRatio() {
  if (location.protocol === "file:") {
    primaryCanvasCtx("Halaman ini harus dibuka lewat web server (bukan file://) karena fetch() diblokir. Jalankan \"npm start\" lalu buka http://localhost:3000/runtime/preset.html"), Ba.textContent = "Buka lewat http://, bukan file://";
    return;
  }
  tokenList("boot", "Menyiapkan player…");
  try {
    let params = new URLSearchParams(location.search),
      secondaryNotifyFn = params.get("motioncraft") || params.get("url") || params.get("drive") || params.get("project") || params.get("xml") || params.get("preset");
    if (!secondaryNotifyFn && /\/proyek\//.test(location.pathname)) {
      secondarySpanMs = new WebGLRenderEngine(re, primaryCanvasCtx), secondarySpanMs.effectsEnabled = Ot.checked, secondarySpanMs.debugCanvas = Re, Ge = widthPx(), qt = fetch("./effect-index.json").then(a => a.json()), fieldList();
      primaryCanvasCtx("[BOOT] Membuka proyek dari URL: " + location.pathname);
      return;
    }
    if (Tn && !secondaryNotifyFn) {
      secondarySpanMs = new WebGLRenderEngine(re, primaryCanvasCtx), secondarySpanMs.effectsEnabled = Ot.checked, secondarySpanMs.debugCanvas = Re, Ge = widthPx(), qt = fetch("./effect-index.json").then(a => a.json()), fieldList(), primaryOffsetVec(true);
      return;
    }
    if (secondaryNotifyFn) {
      primaryCanvasCtx("[BOOT] Deteksi query parameter (" + secondaryNotifyFn + "), membatalkan muat default preset bawaan..."), secondarySpanMs = new WebGLRenderEngine(re, primaryCanvasCtx), secondarySpanMs.effectsEnabled = Ot.checked, secondarySpanMs.debugCanvas = Re, Ge = widthPx(), qt = fetch("./effect-index.json").then(a => a.json()), pendingFieldList(), fieldList();
      let secondaryCancelFn = /^https?:\/\//i.test(secondaryNotifyFn) || secondaryNotifyFn.length >= 25 && !secondaryNotifyFn.includes('.') ? secondaryNotifyFn : "https://motioncraft.link/" + secondaryNotifyFn;
      await window.MC.loadPreset(secondaryCancelFn);
    } else await secondaryStateMap();
  } finally {
    charOffset("boot");
  }
}
async function secondaryStateMap() {
  secondarySpanMs = new WebGLRenderEngine(re, primaryCanvasCtx), secondarySpanMs.effectsEnabled = Ot.checked, secondarySpanMs.debugCanvas = Re, Ge = widthPx(), qt = fetch("./effect-index.json").then(a => a.json()), pi = await (await fetch(ya)).text(), sceneFilename = ya.split('/').pop(), val = secondaryOutputList(pi, sceneFilename), await keyframeRec(), primaryCanvasCtx("[MEDIA] " + ke.length + " gambar contoh di preset/: " + ke.join(',\x20')), pixelSpan(), await primaryTargetRect(), !ee.length && !bt && viewportBox(vt, vt.split('/').pop()), primaryCanvasCtx("[SCENE] Siap. Tekan Putar. (" + secondarySpanMs.failedEffects.size + " efek dilewati)");
  try { scaleVal(); } catch(e) {}
  let primaryEntryList = secondarySelectEl();
  primaryCanvasCtx("[EXPORT] WebCodecs: " + (primaryEntryList.webcodecs ? "ada" : "TIDAK ada") + (primaryEntryList.webcodecs ? '' : " -> ekspor pakai MediaRecorder real-time")), primaryCanvasCtx("[EXPORT] Audio track (AAC): " + (primaryEntryList.audioEncoder ? "siap" : "render audio lewat Mediabunny AAC")), Nt.textContent = primaryEntryList.webcodecs ? "siap - ekspor MP4 H.264 + AAC" : "siap - browser ini tidak punya WebCodecs, fallback hanya WebM real-time", pendingFieldList(), fieldList();
}
var Il = 0,
  os = false;
function cursorPos(a) {
  Il = a, os = false;
}
function primaryShapeDef(a) {
  if (a && ge) {
    Ht = true, primaryCanvasCtx("[LOAD] Tombol Putar masih terkunci sampai proses loading selesai.");
    return;
  }
  if (a && (!val || !secondarySpanMs)) {
    primaryCanvasCtx("[LOAD] Player belum siap: scene/renderer belum selesai dibuat.");
    return;
  }
  if (a && rowIndex().length) {
    Ht = true, ct.has("video") || updateClock(rowIndex());
    return;
  }
  if (activeFrameTime = a, a && setTimeout(() => {
    if (activeFrameTime) try {
      pendingInputList("play");
    } catch (secondaryNotifyFn) {
      primaryCanvasCtx("[AUDIO][diag] error: " + (secondaryNotifyFn && secondaryNotifyFn.message));
    }
  }, 900), wi.classList.toggle("is-playing", a), V = true, di.innerHTML = a ? ut.pause + "Jeda" : ut.play + "Putar", secondarySpanMs && (a ? secondarySpanMs.playMedia(Q) : secondarySpanMs.pauseMedia()), !!val) {
    if (a) H >= val.totalTime - 5 && (H = 0), cursorPos(H), primaryKeyframeRec({
      force: true
    });else {
      for (let secondaryNotifyFn of ee) try {
        secondaryNotifyFn.el.pause();
      } catch {}
      D && !qe && D.pause();
    }
  }
  if (typeof window.mcOnPlayStateChanged === "function") window.mcOnPlayStateChanged(activeFrameTime);
}
var To = 0;
async function pendingOverlayEl(a) {
  if (!val || ge || (H = Math.max(0, Math.min(val.totalTime, a)), cursorPos(H), primaryKeyframeRec({
    force: true
  }), V = true, pendingModalEl(), activeFrameTime || !secondarySpanMs)) return;
  if (typeof window.mcOnTimeUpdate === "function") window.mcOnTimeUpdate(H, val.totalTime, val.fps || 30);
  let secondaryNotifyFn = ++To,
    secondaryCancelFn = await secondarySpanMs.prepareMedia(H);
  secondaryNotifyFn !== To || activeFrameTime || secondaryCancelFn && secondarySpanMs.renderAt(H);
}
function fieldList(a) {
  let secondaryNotifyFn = ca ? Math.min(100, a - ca) : 0;
  if (ca = a, activeFrameTime && val && (os = false, Eo = 0, H += secondaryNotifyFn * (Q || 1), H >= val.totalTime && (H = et ? H % val.totalTime : val.totalTime, cursorPos(H), et ? primaryKeyframeRec({
    force: true
  }) : primaryShapeDef(false)), activeFrameTime && primaryKeyframeRec()), !Rn) {
    let primaryEntryList = String(Math.round(H));
    Ee.value !== primaryEntryList && (Ee.value = primaryEntryList, secondaryInputList(Ee));
  }
  let secondaryCancelFn = 1000 / Ge,
    secondaryCharOffset = !!(secondarySpanMs && secondarySpanMs.videoFramePending);
  if (secondarySpanMs && !se && !ge && (activeFrameTime || V || secondaryCharOffset) && a - bo >= secondaryCancelFn - 1) {
    bo = a, V = false, secondarySpanMs && typeof secondarySpanMs.consumeVideoFrame == "function" && secondarySpanMs.consumeVideoFrame();
    let now = performance.now();
    try {
      secondarySpanMs.renderAt(H);
      let secondarySlotIndex = secondarySpanMs.stats.layers + " layer - " + secondarySpanMs.stats.passes + " pass" + (secondarySpanMs.stats.videoPasses ? " - " + secondarySpanMs.stats.videoPasses + " video (" + secondarySpanMs.stats.videoUploads + " upload)" : '') + (secondarySpanMs.stats.videoAudioOnly ? " - " + secondarySpanMs.stats.videoAudioOnly + " audio-only" : '');
      Rt.textContent !== secondarySlotIndex && (Rt.textContent = secondarySlotIndex), Rt.style.color !== "rgb(143, 216, 160)" && (Rt.style.color = "#8fd8a0");
    } catch (secondarySlotIndex) {
      secondarySlotIndex.message !== go && (go = secondarySlotIndex.message, primaryCanvasCtx("[ERROR] Render: " + secondarySlotIndex.message), secondaryScrollOffset("Render gagal: " + secondarySlotIndex.message)), Rt.textContent = secondarySlotIndex.message.slice(0, 60), Rt.style.color = "#ff8888", primaryShapeDef(false);
    }
    let secondaryCleanupFn = performance.now() - now;
    for (it = it ? it * 0.8 + secondaryCleanupFn * 0.2 : secondaryCleanupFn, It.push(a); It.length && a - It[0] > 1000;) It.shift();
    la = "fps " + It.length + " (target " + Ge + ") | frame " + it.toFixed(0) + "ms | budget " + secondaryCancelFn.toFixed(0) + 'ms', primarySliderEl(a, secondaryCancelFn);
  }
  if (a - ko >= 250) {
    ko = a;
    let secondaryCleanupFn = val ? val.totalTime : 0;
    Ac.textContent = (H / 1000).toFixed(2) + "s / " + (secondaryCleanupFn / 1000).toFixed(2) + 's', Sc.textContent = primaryCurveSpec(), Bc.textContent = activeFrameTime ? la + " | drift " + Eo.toFixed(0) + 'ms' : la, secondaryRenderFn();
  }
  if ((activeFrameTime || V) && typeof window.mcOnTimeUpdate === "function") window.mcOnTimeUpdate(H, val ? val.totalTime : 0, val ? val.fps || 30 : 30);
  (activeFrameTime || V) && pendingModalEl(), requestAnimationFrame(fieldList);
}
var ma = [960, 640, 480, 360, 270];
function primarySliderEl(a, b) {
  if (!Ic.checked || !secondarySpanMs || a - yo < 2000 || it <= b * 1.25) return;
  let indexOf = ma.indexOf(secondarySpanMs.workHeight);
  if (indexOf < 0 || indexOf >= ma.length - 1) return;
  let secondaryNotifyFn = ma[indexOf + 1];
  yo = a, it = 0, secondarySpanMs.setResolution(secondaryNotifyFn), ka.value = String(secondaryNotifyFn), Mi.textContent = secondarySpanMs.workWidth + 'x' + secondarySpanMs.workHeight + " (canvas " + re.width + 'x' + re.height + ')', getPos(), primaryCanvasCtx("[PERF] Ngelag (frame " + it.toFixed(0) + "ms > budget " + b.toFixed(0) + "ms), kualitas diturunkan ke " + secondaryNotifyFn + 'p.');
}
di.addEventListener("click", () => primaryShapeDef(!activeFrameTime));
function retryCount() {
  if (Dt.value !== "custom") return Number(Dt.value) || 30;
  let number = Number(Io.value);
  return !Number.isFinite(number) || number <= 0 ? 30 : Math.min(120, Math.max(1, number));
}
function secondaryBlendSpec() {
  return (uo ? uo.value : "h264") === "h265" ? "h265" : "h264";
}
var Pa = '';
function _l(a) {
  let formatFn = Math.max(1, Math.round(Number(a) || 0)),
    secondaryNotifyFn = val && val.height ? val.width / val.height : 1,
    primaryEndMs = [],
    secondaryCancelFn = secondarySpanMs.gl;
  if (secondaryCancelFn && typeof secondaryCancelFn.getParameter == "function") for (let secondaryCharOffset of ["MAX_TEXTURE_SIZE", "MAX_RENDERBUFFER_SIZE"]) {
    let secondaryCleanupFn = secondaryCancelFn[secondaryCharOffset] !== void 0 ? secondaryCancelFn.getParameter(secondaryCancelFn[secondaryCharOffset]) : 0;
    Number.isFinite(secondaryCleanupFn) && secondaryCleanupFn > 0 && primaryEndMs.push(secondaryCleanupFn);
  }
  Pa = '';
  let primaryIndexMap = secondaryCanvasCtx => Math.round(secondaryCanvasCtx * Math.max(1, secondaryNotifyFn)),
    handlerFn = formatFn;
  if (primaryEndMs.length) {
    let min = Math.min(...primaryEndMs);
    primaryIndexMap(handlerFn) > min && (handlerFn = Math.max(180, Math.floor(min / Math.max(1, secondaryNotifyFn))), Pa = "GPU hanya mendukung sisi terpanjang " + min + 'px');
  }
  return handlerFn % 2 && (handlerFn -= 1), Math.max(180, handlerFn);
}
function secondaryErrorList(a) {
  if (!Number.isFinite(a) || a < 0) return '-';
  let round = Math.round(a / 1000),
    floor = Math.floor(round / 60),
    secondaryNotifyFn = round % 60;
  return floor ? floor + 'm\x20' + String(secondaryNotifyFn).padStart(2, '0') + 's' : secondaryNotifyFn + 's';
}
var Dl = "▁▂▃▄▅▆▇█";
function join2(a) {
  if (!a.length) return '';
  let formatFn = Math.max(...a),
    min = Math.min(...a),
    lookupMap = Math.max(1, formatFn - min);
  return a.map(secondaryCanvasCtx => Dl[Math.min(7, Math.round((secondaryCanvasCtx - min) / lookupMap * 7))]).join('');
}
function primaryCursorPos(a) {
  return a ? a < 1048576 ? (a / 1024).toFixed(0) + " KB" : (a / 1048576).toFixed(1) + " MB" : "0 MB";
}
function pendingDockEl(a) {
  Nt.textContent = a;
}
async function thumbEl() {
  if (se || ge || !secondarySpanMs || !val) return;
  se = true, De = false, ae = "running", pt = '', Ze.disabled = true, V = false, activeFrameTime && primaryShapeDef(false), D && !D.paused && D.pause(), mn.textContent = '', Ve && (URL.revokeObjectURL(Ve), Ve = null), tokenList("export", "Mengekspor video…");
  let secondaryNotifyFn = secondarySpanMs.workHeight,
    primaryEntryList = retryCount(),
    secondaryCancelFn = Po.value,
    secondaryCharOffset = val && val.height ? val.width / val.height : 1,
    secondaryCleanupFn = secondaryCharOffset < 1,
    secondarySlotIndex = secondaryCancelFn === "same" ? secondaryNotifyFn : secondaryCleanupFn ? Number(secondaryCancelFn) / secondaryCharOffset : Number(secondaryCancelFn),
    primaryColumnEl = _l(secondarySlotIndex);
  primaryColumnEl !== secondarySlotIndex && primaryCanvasCtx("[EXPORT] Resolusi diturunkan ke tinggi " + primaryColumnEl + "px: " + Pa);
  let secondaryDeltaMs = Number(Si.value) || 0.08,
    round = Math.round(primaryColumnEl * secondaryCharOffset),
    primaryOutputList = secondaryFormatFn();
  primaryCanvasCtx("[EXPORT][AUDIO] " + (primaryOutputList ? primaryOutputList.length : 0) + " track suara dikumpulkan"), secondarySpanMs.exp && primaryCanvasCtx("[EXPORT][EXP] EKSPERIMEN AKTIF: " + secondarySpanMs.exp.active.join(" | "));
  try {
    pendingInputList("export");
  } catch (secondarySampleCount) {
    primaryCanvasCtx("[AUDIO][diag] error: " + (secondarySampleCount && secondarySampleCount.message));
  }
  let secondaryRateVal = !!primaryOutputList || !!D || !!kt;
  pendingDockEl("memeriksa dukungan encoder perangkat…");
  let primaryFooterEl = secondaryBlendSpec(),
    secondaryGainVal = await primaryParamEntry({
      width: round,
      height: primaryColumnEl,
      bitrate: 6000000,
      fps: primaryEntryList,
      needAudio: secondaryRateVal,
      codec: primaryFooterEl
    });
  primaryCanvasCtx("[EXPORT] Probe: mode=" + secondaryGainVal.mode + ", video.ok=" + secondaryGainVal.video.ok + (secondaryGainVal.video.reason ? '\x20(' + secondaryGainVal.video.reason + ')' : '') + ", audio.diminta=" + secondaryRateVal + ", audio.ok=" + secondaryGainVal.audio.ok + (secondaryGainVal.audio.reason ? '\x20(' + secondaryGainVal.audio.reason + ')' : ''));
  let secondaryWidthPx = globalThis.MC_DISABLE_FFMPEG_FALLBACK !== true,
    siblingEl = false,
    secondaryHeightPx = secondaryRateVal && secondaryGainVal.audio.ok;
  if (primaryFooterEl === "h265" && (primaryCanvasCtx("[EXPORT] Codec H.265 dipilih: memakai FFmpeg WASM (fallback)."), siblingEl = true), secondaryGainVal.mode === "none") {
    if (secondaryWidthPx) primaryCanvasCtx("[EXPORT] Tidak ada jalur ekspor primer (" + (secondaryGainVal.reason || "tidak didukung") + "); memakai FFmpeg WASM."), siblingEl = true;else {
      let secondarySampleCount = secondaryGainVal.reason || "perangkat ini tidak punya jalur ekspor yang didukung";
      primaryCanvasCtx("[EXPORT] Tidak bisa mengekspor: " + secondarySampleCount), ae = "failed", pt = secondarySampleCount, pendingDockEl("GAGAL: " + secondarySampleCount), secondaryScrollOffset("Ekspor tidak didukung di perangkat ini: " + secondarySampleCount), se = false, charOffset("export"), Ze.disabled = false;
      return;
    }
  } else secondaryGainVal.mode !== "webcodecs" && secondaryRateVal && secondaryWidthPx && (primaryCanvasCtx("[EXPORT] WebCodecs tidak tersedia untuk audio; memakai FFmpeg WASM."), siblingEl = true);
  if (secondaryRateVal && !secondaryGainVal.audio.ok) {
    if (secondaryWidthPx) primaryCanvasCtx("[EXPORT] WebCodecs audio failed: " + (secondaryGainVal.audio.reason || "encoder audio tidak siap")), primaryCanvasCtx("[EXPORT] Falling back to FFmpeg WASM"), secondaryGainVal.mode !== "webcodecs" && (siblingEl = true), secondaryHeightPx = secondaryRateVal;else {
      let secondarySampleCount = secondaryGainVal.audio.reason || "encoder audio tidak siap";
      if (primaryCanvasCtx("[EXPORT] Audio diminta tapi tidak didukung: " + secondarySampleCount), !((await secondaryPixelSpan({
        intro: "Encoder audio (AAC) tidak didukung di perangkat ini. Video bisa tetap diekspor tanpa suara.",
        lines: [secondarySampleCount],
        canPartial: false
      })) === "noaudio")) {
        ae = "cancelled", pt = "dibatalkan user: audio tidak didukung", pendingDockEl("dibatalkan: audio tidak didukung (" + secondarySampleCount + ')'), primaryCanvasCtx("[EXPORT] Dibatalkan user: audio tidak didukung."), se = false, charOffset("export"), Ze.disabled = false;
        return;
      }
      secondaryHeightPx = false, pendingDockEl("audio tidak didukung - ekspor tanpa audio");
    }
  }
  let primaryCharOffset = primaryOutputList;
  if (secondaryHeightPx) {
    pendingDockEl("memeriksa file audio…");
    let secondarySampleCount = primaryOutputList ? primaryOutputList.map(a => ({
        url: a.url,
        label: a.label || "layer audio"
      })) : [{
        url: kt,
        label: "Audio project"
      }],
      secondaryLabelEl = {
        ok: [],
        failed: []
      };
    try {
      secondaryLabelEl = await primaryRowIndex(secondarySampleCount, {
        sampleRate: 48000,
        onProgress: a => {
          a.message && pendingDockEl(a.message);
        },
        isCancelled: () => De
      });
    } catch (secondaryCommitFn) {
      primaryCanvasCtx("[EXPORT][AUDIO] Preflight error (dilewati): " + (secondaryCommitFn && secondaryCommitFn.message));
    }
    if (De) {
      ae = "cancelled", pendingDockEl("dibatalkan saat memeriksa audio"), errorList(), se = false, charOffset("export"), Ze.disabled = false;
      return;
    }
    if (secondaryLabelEl.failed.length) {
      let secondaryCommitFn = secondaryLabelEl.ok.length === 0;
      primaryCanvasCtx("[EXPORT][AUDIO] Preflight: " + secondaryLabelEl.failed.length + " sumber gagal, " + secondaryLabelEl.ok.length + " ok");
      for (let secondaryStrideBytes of secondaryLabelEl.failed) primaryCanvasCtx("[EXPORT][AUDIO] Gagal: " + secondaryStrideBytes.label + ':\x20' + secondaryStrideBytes.reason);
      let secondaryPassCount = await secondaryPixelSpan({
        intro: secondaryCommitFn ? "Semua sumber audio gagal di-decode di perangkat ini, jadi video akan tanpa suara kalau dilanjutkan. Belum ada frame yang dirender." : secondaryLabelEl.failed.length + " dari " + (secondaryLabelEl.failed.length + secondaryLabelEl.ok.length) + " sumber audio gagal di-decode. Belum ada frame yang dirender.",
        lines: secondaryLabelEl.failed.map(a => '•\x20' + a.label + ':\x20' + a.reason),
        canPartial: !secondaryCommitFn
      });
      if (secondaryPassCount === "cancel") {
        ae = "cancelled", pt = "dibatalkan user: audio gagal di-decode", pendingDockEl("dibatalkan: audio gagal di-decode"), primaryCanvasCtx("[EXPORT] Dibatalkan user: audio gagal di-decode."), errorList(), se = false, charOffset("export"), Ze.disabled = false;
        return;
      }
      if (secondaryPassCount === "noaudio" || secondaryCommitFn) secondaryHeightPx = false, errorList(), pendingDockEl("ekspor tanpa audio"), primaryCanvasCtx("[EXPORT][AUDIO] User memilih ekspor tanpa audio.");else {
        let set = new Set(secondaryLabelEl.ok.map(a => a.url));
        primaryCharOffset = primaryOutputList && primaryOutputList.filter(a => set.has(a.url)), primaryCanvasCtx("[EXPORT][AUDIO] Lanjut dengan " + secondaryLabelEl.ok.length + " sumber; " + secondaryLabelEl.failed.length + " dilewati.");
      }
    }
  }
  primaryCanvasCtx("[EXPORT] Mulai: " + round + 'x' + primaryColumnEl + " @ " + primaryEntryList + "fps, codec " + primaryFooterEl.toUpperCase() + ", mode " + (siblingEl ? "FFmpeg WASM (fallback)" : secondaryGainVal.mode === "webcodecs" ? "WebCodecs" : "MediaRecorder (real-time)")), secondaryHeightPx && Q !== 1 && primaryCanvasCtx(tt.checked ? "[EXPORT] Kecepatan audio " + Q.toFixed(3) + "x: pitch di preview dipertahankan, tapi di file hasil ekspor ikut turun (belum ada time-stretch)." : "[EXPORT] Kecepatan audio " + Q.toFixed(3) + "x dipakai di track audio hasil ekspor."), secondarySpanMs.setResolution(primaryColumnEl), getPos();
  let secondaryByteOffset = secondarySpanMs.workWidth,
    secondaryByteCount = secondarySpanMs.workHeight,
    min = Math.min(80000000, Math.round(secondaryByteOffset * secondaryByteCount * primaryEntryList * secondaryDeltaMs)),
    secondaryFrameCount = (val.totalTime || 0) / 1000,
    formatFn = Math.max(0, Number(document.getElementById("expStartSec")?.["value"]) || 0),
    number = Number(document.getElementById("expEndSec")?.["value"]),
    secondaryRetryCount = number >= secondaryFrameCount - 0.05 ? secondaryFrameCount : number,
    min2 = Math.min(val.totalTime, formatFn * 1000),
    secondaryPassIndex = secondaryRetryCount <= 0 ? val.totalTime : Math.min(val.totalTime, Math.max(min2 + 100, secondaryRetryCount * 1000)),
    lookupMap = Math.max(100, secondaryPassIndex - min2),
    updateFn = Math.max(1, Math.round(lookupMap / (1000 / primaryEntryList)) + 1),
    primaryEndMs = [];
  runtimeRef.value = 0, runtimeRef.max = updateFn;
  let now = performance.now(),
    secondaryItemIndex = secondaryGainVal.mode !== "webcodecs" && !siblingEl;
  secondarySpanMs.setMediaMode(secondaryItemIndex ? "preview" : "export");
  let secondaryColIndex = secondarySpanMs.directVideoEnabled;
  secondaryItemIndex ? secondarySpanMs.playMedia(1) : secondarySpanMs.pauseMedia();
  try {
    let secondaryLabelEl = {
        canvas: re,
        prepareFrame: secondaryItemIndex ? null : a => secondarySpanMs.prepareMedia(Math.min(a, val.totalTime)),
        renderFrame: a => secondarySpanMs.renderAt(Math.min(a, val.totalTime)),
        startMs: min2,
        endMs: secondaryPassIndex,
        fps: primaryEntryList,
        bitrate: min,
        codec: primaryFooterEl,
        forceFFmpeg: siblingEl,
        audio: secondaryHeightPx ? {
          tracks: primaryCharOffset,
          url: primaryCharOffset ? '' : kt,
          rate: Q,
          offsetMs: lt,
          inTimeMs: matrixBuf(),
          sampleRate: (() => {
            let expAudioSr = document.getElementById("expAudioSr"),
              secondaryStrideBytes = expAudioSr ? expAudioSr.value : "auto";
            return secondaryStrideBytes === "auto" ? 44100 : Number(secondaryStrideBytes) || 44100;
          })(),
          bitrate: 128000
        } : null,
        isCancelled: () => De,
        onProgress: a => {
          let secondaryStrideBytes = {
            prepare: "Menyiapkan proyek",
            assets: "Memuat aset",
            media: "Memuat media",
            mulai: "Mulai encoding",
            render: "Merender frame",
            encode: "Encoding video",
            audio: "Memproses audio",
            mux: "Menggabungkan (mux)",
            finalize: "Menyelesaikan file",
            fallback: "Fallback FFmpeg",
            selesai: "Selesai",
            batal: "Dibatalkan",
            gagal: "Gagal"
          }[a.phase] || a.phase;
          try {
            let pctCalc = a.total && a.frame ? Math.min(100, Math.round((a.frame / a.total) * 100)) : (a.phase === "selesai" ? 100 : 0);
            let etaCalc = a.avgMs && a.total && a.frame ? Math.max(0, a.avgMs * (a.total - a.frame)) : 0;
            window.dispatchEvent(new CustomEvent("mc-export-progress", {
              detail: {
                phase: a.phase,
                frame: a.frame || 0,
                total: a.total || 0,
                pct: pctCalc,
                etaMs: etaCalc,
                avgMs: a.avgMs || 0,
                status: secondaryStrideBytes,
                message: a.message || ''
              }
            }));
          } catch(e){}
          if (a.phase !== "render" && primaryZoomRatio("export", "Mengekspor video…", secondaryStrideBytes), a.phase === "prepare" || a.phase === "mux" || a.phase === "finalize" || a.phase === "encode") {
            a.message && primaryCanvasCtx("[EXPORT] " + secondaryStrideBytes + ':\x20' + a.message), pendingDockEl('' + secondaryStrideBytes + (a.message ? " - " + a.message : ''));
            return;
          }
          if (a.phase === "fallback") {
            let secondaryLayerCount = a.message || (a.stage ? '(' + a.stage + ')' : '');
            primaryZoomRatio("export", "Mengekspor video…", '' + secondaryStrideBytes + (secondaryLayerCount ? " - " + secondaryLayerCount : '')), a.stage === "ffmpeg-core" || a.stage === "ffmpeg-wasm" || a.stage === "encode-progress" || primaryCanvasCtx("[EXPORT] " + (secondaryLayerCount || secondaryStrideBytes)), pendingDockEl('' + secondaryStrideBytes + (secondaryLayerCount ? " - " + secondaryLayerCount : ''));
            return;
          }
          if (a.phase === "mulai") {
            primaryZoomRatio("export", "Mengekspor video…", "codec " + a.codec.toUpperCase() + " | " + a.total + " frame"), pendingDockEl("codec " + a.codec.toUpperCase() + " | " + a.width + 'x' + a.height + " | " + (a.bitrate / 1000000).toFixed(1) + " Mbps | " + a.total + " frame");
            return;
          }
          if (a.phase === "render") {
            primaryZoomRatio("export", "Mengekspor video…", "frame " + a.frame + '/' + a.total + '\x20(' + (a.frame / a.total * 100).toFixed(0) + '%)'), primaryEndMs.push(a.msPerFrame), primaryEndMs.length > 48 && primaryEndMs.shift(), runtimeRef.value = a.frame;
            let secondaryLayerCount = a.avgMs * (a.total - a.frame),
              secondaryDepthLevel = a.frame / a.total * 100;
            pendingDockEl("frame " + a.frame + '/' + a.total + '\x20(' + secondaryDepthLevel.toFixed(1) + "%)  " + a.msPerFrame.toFixed(1) + " ms/frame  | total " + (a.elapsedMs / 1000).toFixed(1) + "s  (avg " + a.avgMs.toFixed(1) + ", min " + a.minMs.toFixed(1) + ", max " + a.maxMs.toFixed(1) + ")\nrender " + a.renderFps.toFixed(1) + " fps | " + primaryCursorPos(a.encodedBytes) + " | ETA " + (a.realtime ? "real-time" : secondaryErrorList(secondaryLayerCount)) + '\x0a' + join2(primaryEndMs));
            return;
          }
          if (a.phase === "audio") {
            primaryZoomRatio("export", "Menyiapkan track audio (AAC)…", a.stage || ''), (a.stage === "skip" || a.stage === "fallback" || a.stage === "gagal" || a.stage === "info") && primaryCanvasCtx("[EXPORT][AUDIO] " + a.stage + ':\x20' + (a.message || a.error || ''));
            let secondaryLayerCount = a.total ? '\x20(' + ((a.frames || 0) / a.total * 100).toFixed(0) + '%)' : '',
              secondaryDepthLevel = {
                prepare: "menyiapkan audio",
                decode: "membaca file audio",
                render: "memotong audio di grid waktu project",
                encode: "encode AAC",
                ok: "audio siap",
                gagal: "audio GAGAL"
              }[a.stage] || a.stage;
            pendingDockEl("audio: " + secondaryDepthLevel + secondaryLayerCount + (a.packets ? "  | " + a.packets + " paket" : '') + (a.stage === 'ok' ? "  | " + a.channels + "ch " + a.sampleRate + "Hz, " + a.seconds.toFixed(2) + "s, " + primaryCursorPos(a.bytes) : '') + (a.message ? '\x0a' + a.message : ''));
            return;
          }
        }
      },
      secondarySampleCount;
    try {
      secondarySampleCount = await primaryHeaderEl(secondaryLabelEl);
    } catch (secondaryStrideBytes) {
      let flag4 = false;
      if (secondaryStrideBytes.audioFailure && !De && (flag4 = (await secondaryPixelSpan({
        intro: "Audio gagal diproses di tengah ekspor. Video bisa diulang tanpa suara.",
        lines: [secondaryStrideBytes.message],
        canPartial: false
      })) === "noaudio"), flag4) primaryCanvasCtx("[EXPORT] Audio gagal; user memilih lanjut tanpa audio."), secondaryHeightPx = false, pendingDockEl("audio gagal - melanjutkan tanpa audio"), secondarySampleCount = await primaryHeaderEl({
        ...secondaryLabelEl,
        audio: null,
        forceFFmpeg: false
      });else throw secondaryStrideBytes;
    }
    let secondaryCommitFn = performance.now() - now,
      secondaryPassCount = (val.title || "preset").replace(/[^\w.-]+/g, '_') + '-' + secondaryByteCount + 'p' + primaryEntryList + "fps.mp4";
    if (De || secondarySampleCount.status === "cancelled" || secondarySampleCount.cancelled) {
      ae = "cancelled", pendingDockEl("dibatalkan di frame " + secondarySampleCount.frames + '\x20(' + secondaryErrorList(secondaryCommitFn) + ')'), primaryCanvasCtx("[EXPORT] Dibatalkan setelah " + secondarySampleCount.frames + " frame.");
      try { window.dispatchEvent(new CustomEvent("mc-export-cancelled")); } catch(e){}
    } else {
      if (secondarySampleCount.status !== "success" || !secondarySampleCount.blob) throw new Error("Ekspor tidak selesai dengan benar (status: " + (secondarySampleCount.status || "tidak diketahui") + ').');
      {
        Ve = URL.createObjectURL(secondarySampleCount.blob);
        let linkEl = document.createElement('a');
        if (linkEl.href = Ve, linkEl.download = secondaryPassCount, linkEl.className = "btn primary block", linkEl.innerHTML = Pt("download", 'sm') + "<span></span>", linkEl.lastChild.textContent = "Unduh " + secondaryPassCount + '\x20(' + primaryCursorPos(secondarySampleCount.blob.size) + ')', mn.textContent = '', secondarySampleCount.audio) {
          let videoEl = document.createElement("video");
          videoEl.controls = true, videoEl.playsInline = true, videoEl.preload = "metadata", videoEl.load(), videoEl.addEventListener("loadedmetadata", () => {
            primaryCanvasCtx("[PREVIEW] metadata: " + videoEl.videoWidth + 'x' + videoEl.videoHeight + ',\x20' + videoEl.duration.toFixed(2) + 's');
          }), videoEl.addEventListener("canplay", () => {
            primaryCanvasCtx("[PREVIEW] canplay");
          }), videoEl.addEventListener("error", () => {
            let secondaryLayerCount = videoEl.error;
            primaryCanvasCtx("[PREVIEW] ERROR code=" + secondaryLayerCount?.["code"] + " message=" + (secondaryLayerCount?.["message"] || '-'));
          }), videoEl.style.touchAction = "pan-y", videoEl.src = Ve;
          let divEl = document.createElement("div");
          divEl.className = "mono";
          let secondaryStrideBytes = secondarySampleCount.codec === "h265" ? "H.265" : "H.264";
          divEl.textContent = "preview file hasil ekspor (MP4/" + secondaryStrideBytes + " + AAC, " + secondarySampleCount.audio.channels + "ch " + secondarySampleCount.audio.sampleRate + "Hz)", mn.appendChild(videoEl), mn.appendChild(divEl);
        }
        mn.appendChild(linkEl), ae = "success", pendingDockEl("selesai: " + secondarySampleCount.frames + " frame, " + primaryCursorPos(secondarySampleCount.blob.size) + ',\x20' + secondaryErrorList(secondaryCommitFn) + "\nfile: " + secondarySampleCount.width + 'x' + secondarySampleCount.height + " @ " + secondarySampleCount.fps + "fps, " + (secondarySampleCount.bitrate ? (secondarySampleCount.bitrate / 1000000).toFixed(1) + " Mbps" : '-') + " (diminta " + secondaryByteOffset + 'x' + secondaryByteCount + ')' + (secondarySampleCount.profile ? "\nper frame: seek video " + secondarySampleCount.profile.prepare.toFixed(0) + " ms | render " + secondarySampleCount.profile.render.toFixed(0) + " | ambil+encode " + secondarySampleCount.profile.encode.toFixed(0) + " | antre " + secondarySampleCount.profile.queue.toFixed(0) : '') + ("\ntrack audio: " + (secondarySampleCount.audio ? "AAC " + secondarySampleCount.audio.channels + "ch " + secondarySampleCount.audio.sampleRate + 'Hz' : "tidak ada") + "\nrata-rata " + (secondaryCommitFn / secondarySampleCount.frames).toFixed(1) + " ms/frame (" + (secondarySampleCount.frames / (secondaryCommitFn / 1000)).toFixed(1) + " frame/detik saat ekspor)\n" + join2(primaryEndMs))), secondarySampleCount.profile && primaryCanvasCtx("[EXPORT] Profil per frame (ms): " + JSON.stringify(secondarySampleCount.profile, (a, b) => typeof b == "number" ? Math.round(b) : b) + "; file " + secondarySampleCount.width + 'x' + secondarySampleCount.height), primaryCanvasCtx("[EXPORT] Selesai: " + secondarySampleCount.frames + " frame, " + primaryCursorPos(secondarySampleCount.blob.size) + ", codec " + secondarySampleCount.codec + ", mode " + secondarySampleCount.mode + ", audio " + (secondarySampleCount.audio ? "AAC" : "tidak ada") + ',\x20' + secondaryErrorList(secondaryCommitFn) + '.');
        try {
          if (window.__MC_INTERNAL) {
            window.__MC_INTERNAL._lastExport = {
              blob: secondarySampleCount.blob,
              url: Ve,
              filename: secondaryPassCount,
              frames: secondarySampleCount.frames,
              width: secondarySampleCount.width,
              height: secondarySampleCount.height,
              fps: secondarySampleCount.fps,
              bitrate: secondarySampleCount.bitrate,
              codec: secondarySampleCount.codec,
              duration: (val?.totalTime || 0) / 1000
            };
          }
          window.dispatchEvent(new CustomEvent("mc-export-complete", {
            detail: {
              blob: secondarySampleCount.blob,
              url: Ve,
              filename: secondaryPassCount,
              frames: secondarySampleCount.frames,
              width: secondarySampleCount.width,
              height: secondarySampleCount.height,
              fps: secondarySampleCount.fps,
              bitrate: secondarySampleCount.bitrate,
              codec: secondarySampleCount.codec,
              duration: (val?.totalTime || 0) / 1000
            }
          }));
        } catch(e){}
      }
    }
  } catch (secondarySampleCount) {
    ae = De ? "cancelled" : "failed", pt = secondarySampleCount.message, secondarySampleCount.audioFailure ? (pendingDockEl("GAGAL (audio): " + secondarySampleCount.message), primaryCanvasCtx("[EXPORT] Audio gagal -> ekspor dibatalkan: " + secondarySampleCount.message), secondaryScrollOffset("Audio diminta, tetapi gagal diproses. Ekspor dibatalkan supaya tidak menghasilkan video tanpa suara.\n\n" + secondarySampleCount.message)) : De ? (pendingDockEl("dibatalkan: " + secondarySampleCount.message), primaryCanvasCtx("[EXPORT] Dibatalkan: " + secondarySampleCount.message)) : (pendingDockEl("GAGAL: " + secondarySampleCount.message), primaryCanvasCtx("[EXPORT] Gagal: " + secondarySampleCount.message), secondaryScrollOffset("Ekspor gagal: " + secondarySampleCount.message));
    try {
      window.dispatchEvent(new CustomEvent("mc-export-error", { detail: { message: secondarySampleCount.message || String(secondarySampleCount) } }));
    } catch(e){}
  } finally {
    errorList(), se = false, charOffset("export"), Ze.disabled = false, secondarySpanMs.directVideoEnabled = secondaryColIndex, secondarySpanMs.setMediaMode("preview"), secondarySpanMs.pauseMedia(), secondarySpanMs.setResolution(secondaryNotifyFn), getPos(), V = true, Mi.textContent = secondarySpanMs.workWidth + 'x' + secondarySpanMs.workHeight + " (canvas " + re.width + 'x' + re.height + ')';
  }
}
Bo.addEventListener("change", a => {
  let primaryEndMs = [...a.target.files];
  if (a.target.value = '', !secondarySpanMs) {
    primaryCanvasCtx("[IMPORT] Harap tunggu renderer selesai diinisialisasi.");
    return;
  }
  colIndex(primaryEndMs).catch(secondaryCanvasCtx => primaryCanvasCtx("[IMPORT] " + secondaryCanvasCtx.message));
}), Nc.addEventListener("change", a => {
  let primaryEndMs = [...a.target.files];
  a.target.value = '', secondaryTileSize(primaryEndMs).catch(secondaryCanvasCtx => primaryCanvasCtx("[IMPORT] " + secondaryCanvasCtx.message));
}), Ut.addEventListener("change", () => {
  primaryButtonEl(Number(Ut.value), []).catch(a => primaryCanvasCtx("[IMPORT] " + a.message));
}), _c.addEventListener("click", () => {
  pendingRulerEl().catch(a => primaryCanvasCtx("[IMPORT] " + a.message));
}), va.addEventListener("click", () => primaryInputEl()), wa.addEventListener("click", () => lineOffset()), nt.addEventListener("change", () => lineOffset(nt.value)), Ma.addEventListener("click", () => secondaryViewportBox()), Do.addEventListener("keydown", a => {
  a.key === "Enter" && secondaryViewportBox();
}), document.getElementById("tl-bm").addEventListener("click", () => primaryScaleVal()), document.getElementById("tl-bm-next").addEventListener("click", () => pendingTrackEl(1)), document.getElementById("tl-bm-prev").addEventListener("click", () => pendingTrackEl(-1)), Ta.addEventListener("click", () => pathCmds()), Na.addEventListener("keydown", a => {
  a.key === "Enter" && pathCmds();
});
function primaryChildNode(a, b) {
  if (!a) return;
  let secondaryNotifyFn = a.getAttribute("data-default") ?? b;
  a.value = String(secondaryNotifyFn ?? a.min), a.dispatchEvent(new Event("input", {
    bubbles: true
  }));
}
document.querySelectorAll(".range-reset[data-reset]").forEach(a => {
  a.addEventListener("click", () => primaryChildNode(document.getElementById(a.dataset.reset), a.dataset.default));
}), document.getElementById("seekReset").addEventListener("click", () => {
  pendingOverlayEl(0), primaryShapeDef(false);
});
var Ul = document.getElementById("expBitrateLabel");
function computeFn() {
  let secondaryNotifyFn = Number(Si.value) || 0.08,
    secondaryCancelFn = secondaryNotifyFn <= 0.05 ? "Burik Enteng" : secondaryNotifyFn <= 0.1 ? "Hemat" : secondaryNotifyFn <= 0.2 ? "Rendah" : secondaryNotifyFn <= 0.35 ? "Sedang" : secondaryNotifyFn <= 0.5 ? "Lumayan" : secondaryNotifyFn <= 0.75 ? "Jernih" : secondaryNotifyFn <= 1 ? "Makan Memory" : secondaryNotifyFn <= 1.25 ? "Boros Memory" : secondaryNotifyFn <= 1.5 ? "Ketinggian" : secondaryNotifyFn <= 2 ? "Ekstrem" : "File Jumbo";
  Ul.textContent = secondaryCancelFn + '\x20(' + secondaryNotifyFn.toFixed(2) + '×)';
}
Si.addEventListener("input", computeFn), computeFn();
var me = document.getElementById("expStartSec"),
  he = document.getElementById("expEndSec"),
  Ao = document.getElementById("expStartSecLabel"),
  Co = document.getElementById("expEndSecLabel");
function secondaryKeyframeRec() {
  if (!val) return;
  let secondaryNotifyFn = val.totalTime / 1000;
  me && (me.max = secondaryNotifyFn, me.step = Math.max(0.01, secondaryNotifyFn / 1000).toFixed(3)), he && (he.max = secondaryNotifyFn, he.step = Math.max(0.01, secondaryNotifyFn / 1000).toFixed(3), he.value = secondaryNotifyFn), secondaryIndexMap();
}
function secondaryIndexMap() {
  let secondaryNotifyFn = val && val.totalTime / 1000 || 0,
    secondaryCancelFn = Number(me?.["value"]) || 0,
    secondaryCharOffset = Number(he?.["value"]) || secondaryNotifyFn;
  Ao && (Ao.textContent = secondaryCancelFn.toFixed(1) + '\x20s'), Co && (Co.textContent = secondaryCharOffset >= secondaryNotifyFn - 0.05 ? "full" : secondaryCharOffset.toFixed(1) + '\x20s'), me && secondaryInputList(me), he && secondaryInputList(he);
}
me?.["addEventListener"]("input", () => {
  he && Number(me.value) >= Number(he.value) && (me.value = Math.max(0, Number(he.value) - 0.1)), secondaryIndexMap();
}), he?.["addEventListener"]("input", () => {
  me && Number(he.value) <= Number(me.value) && (he.value = Math.min(Number(me.max) || 100, Number(me.value) + 0.1)), secondaryIndexMap();
}), document.getElementById("expStartReset")?.["addEventListener"]("click", () => {
  me && (me.value = 0, secondaryIndexMap());
}), document.getElementById("expEndReset")?.["addEventListener"]("click", () => {
  let secondaryNotifyFn = val && val.totalTime / 1000 || 100;
  he && (he.value = secondaryNotifyFn, secondaryIndexMap());
});
function trackItem(a) {
  val && pendingOverlayEl(Math.max(0, Math.min(val.totalTime, H + a)));
}
var Hl = [["Spasi", "putar / jeda"], ["<- / ->", "mundur / maju 1 frame (Shift 1 detik, Ctrl 10 detik)"], ["Home / End", "ke awal / akhir"], ["+ / -", "zoom timeline"], ['L', "loop"], ['F', "gulir timeline ke playhead"], ['R', "reset posisi ke 0"], ['M', "bisukan suara layer"], ['B', "pasang / buang penanda (bookmark) di posisi ini"], ["N / Shift+N", "lompat ke penanda berikutnya / sebelumnya"]];
{
  let shortcutRows = document.getElementById("shortcutRows");
  shortcutRows && (shortcutRows.innerHTML = Hl.map(([a, secondaryCanvasCtx]) => "<tr><td><kbd>" + te(a) + "</kbd></td><td>" + te(secondaryCanvasCtx) + "</td></tr>").join(''));
}
function primaryExportCfg(a) {
  if (a.ctrlKey || a.metaKey || a.altKey) return;
  let secondaryNotifyFn = a.target,
    secondaryCancelFn = secondaryNotifyFn && secondaryNotifyFn.tagName;
  if (["INPUT", "SELECT", "TEXTAREA", "DIALOG", "BUTTON"].includes(secondaryCancelFn) || secondaryNotifyFn && secondaryNotifyFn.isContentEditable || se || !val) return;
  let secondaryCharOffset = 1000 / (val.fps || 30),
    secondaryCleanupFn = a.shiftKey ? 1000 : a.ctrlKey || a.metaKey ? 10000 : secondaryCharOffset;
  switch (a.key) {
    case '\x20':
    case "Spacebar":
      a.preventDefault(), primaryShapeDef(!activeFrameTime);
      break;
    case "ArrowLeft":
      a.preventDefault(), primaryShapeDef(false), trackItem(-secondaryCleanupFn);
      break;
    case "ArrowRight":
      a.preventDefault(), primaryShapeDef(false), trackItem(secondaryCleanupFn);
      break;
    case "Home":
      a.preventDefault(), trackItem(-H);
      break;
    case "End":
      a.preventDefault(), pendingOverlayEl(val.totalTime);
      break;
    case '+':
    case '=':
      a.preventDefault(), secondaryCursorPos(je * 1.5, true);
      break;
    case '-':
    case '_':
      a.preventDefault(), secondaryCursorPos(je / 1.5, true);
      break;
    case 'l':
    case 'L':
      a.preventDefault(), ai.click();
      break;
    case 'b':
    case 'B':
      primaryScaleVal();
      break;
    case 'n':
    case 'N':
      pendingTrackEl(a.shiftKey ? -1 : 1);
      break;
    case 'f':
    case 'F':
      a.preventDefault(), Bn = false, scaleVal(true);
      break;
    case 'r':
    case 'R':
      a.preventDefault(), primaryShapeDef(false), pendingOverlayEl(0);
      break;
    case 'm':
    case 'M':
      {
        let videoAudioMute = document.getElementById("videoAudioMute");
        videoAudioMute && (a.preventDefault(), videoAudioMute.checked = !videoAudioMute.checked, videoAudioMute.dispatchEvent(new Event("change", {
          bubbles: true
        })));
        break;
      }
    default:
      break;
  }
}
window.addEventListener("keydown", primaryExportCfg), Ze.addEventListener("click", () => thumbEl()), Ea.addEventListener("click", () => {
  De = true;
}), Dt.addEventListener("change", () => {
  Pc.style.display = Dt.value === "custom" ? '' : "none", Dt.value === "custom" && (Io.value = String(retryCount()));
}), jt.addEventListener("input", () => columnEl(Number(jt.value), true)), jt.addEventListener("change", () => columnEl(Number(jt.value), false)), tt.addEventListener("change", () => columnEl(Q, false)), document.getElementById("videoAudioMute")?.["addEventListener"]("change", a => {
  mediaAsset(), primaryCanvasCtx("[AUDIO] Suara video layer: " + (a.target.checked ? "Unmuted (suara video aktif)" : "Muted (di-bisu)") + (bt ? " - suara project tetap dari layer video" : ''));
}), Fc.addEventListener("click", () => {
  if (!D || !Number.isFinite(D.duration) || D.duration <= 0) {
    primaryCanvasCtx("[SYNC] Durasi file audio belum terbaca; tunggu audio siap dulu.");
    return;
  }
  let primaryEntryList = primaryAudioBuf(),
    secondaryNotifyFn = D.duration * 1000;
  columnEl(secondaryNotifyFn / primaryEntryList, true), primaryLoopState(), primaryCanvasCtx("[SYNC] Dicocokkan: file " + (secondaryNotifyFn / 1000).toFixed(2) + "s -> project " + (primaryEntryList / 1000).toFixed(2) + "s, kecepatan audio " + Q.toFixed(3) + 'x');
}), lo.addEventListener("input", () => {
  lt = Number(lo.value), Rc.textContent = '' + (lt > 0 ? '+' : '') + lt + " ms", pendingHeaderEl(), cursorPos(H), V = true;
}), document.getElementById("restart").addEventListener("click", () => {
  pendingOverlayEl(0);
}), ai.addEventListener("click", () => {
  et = !et, ai.classList.toggle('on', et), ai.title = et ? "Ulangi otomatis: nyala" : "Ulangi otomatis: mati", Oc.textContent = et ? "Loop" : "Loop mati";
}), Ee.addEventListener("pointerdown", () => {
  Rn = true;
}), Ee.addEventListener("pointerup", () => {
  Rn = false;
}), Ee.addEventListener("pointercancel", () => {
  Rn = false;
}), window.addEventListener("pointerup", () => {
  Rn = false;
}), Ee.addEventListener("input", () => {
  pendingOverlayEl(Number(Ee.value));
}), gt.addEventListener("input", () => {
  secondarySpanMs.mediaScale = Number(gt.value), Cc.textContent = Number(gt.value).toFixed(2) + 'x', V = true;
}), si.addEventListener("change", () => {
  secondarySpanMs.sizeScale = si.value === "auto" ? secondarySpanMs.autoSizeScale : Number(si.value), primaryCanvasCtx("[SCENE] Ukuran kotak layer: x" + secondarySpanMs.sizeScale + (secondarySpanMs.sizeScale === 2 ? " -> size XML dikali 2, jadi layer yang size-nya setengah layar akan menutupi seluruh layar (efek tile/mirror jadi tidak kelihatan)." : " -> size XML dipakai apa adanya, jadi kotak layer setengah layar kalau size = setengah comp (efek tile/mirror kelihatan).") + " Kalau hasilnya tidak sama dengan MC, tukar pilihannya."), V = true;
}), document.getElementById("debugModeToggle")?.["addEventListener"]("change", a => {
  if (secondarySpanMs) {
    if (secondarySpanMs.debugMode = a.target.checked, !a.target.checked && Re) {
      let ctx = Re.getContext('2d');
      ctx && ctx.clearRect(0, 0, Re.width, Re.height);
    }
    V = true, primaryCanvasCtx("[DEBUG] Mode Debug Visual: " + (secondarySpanMs.debugMode ? "AKTIF (border hijau/merah)" : "NONAKTIF"));
  }
});
function pendingThumbEl(a) {
  Ge = widthPx(), Gt.value === "custom" && !a && (Ti.value = String(Ge)), it = 0, It.length = 0, primaryCanvasCtx("[PERF] Target FPS: " + Ge + (Gt.value === "custom" ? " (custom)" : ''));
}
Gt.addEventListener("change", () => {
  $c.style.display = Gt.value === "custom" ? '' : "none", pendingThumbEl(false);
}), Ti.addEventListener("input", () => {
  Ge = widthPx();
}), Ti.addEventListener("change", () => pendingThumbEl(true)), Ot.addEventListener("change", () => {
  secondarySpanMs.effectsEnabled = Ot.checked, primaryCanvasCtx("[PERF] Rantai efek: " + (Ot.checked ? 'ON' : "OFF")), V = true;
});
var oe = document.getElementById("debugModeToggle");
{
  let debugModeToggle2 = document.getElementById("debugModeToggle2");
  debugModeToggle2 && oe && (debugModeToggle2.addEventListener("change", () => {
    oe.checked = debugModeToggle2.checked, oe.dispatchEvent(new Event("change"));
  }), oe.addEventListener("change", () => {
    debugModeToggle2.checked = oe.checked;
  }));
}
function panelEl() {
  return !!(oe && oe.checked);
}
var st = document.getElementById("debugOverlay"),
  pn = document.getElementById("dbgContent");
document.getElementById("dbgCloseBtn")?.["addEventListener"]("click", () => {
  oe && (oe.checked = false), st && (st.style.display = "none");
});
function _t(a) {
  if (!oe || !oe.checked || !st || !pn) {
    st && (st.style.display = "none");
    return;
  }
  if (st.style.display = "block", !a || !secondarySpanMs) {
    pn.innerHTML = "<div>Pilih layer pada timeline untuk inspect efek & transform.</div>";
    return;
  }
  let secondaryNotifyFn, secondaryCancelFn;
  try {
    let formatFn = Math.max(0, H - (a.ce || 0)),
      x = secondarySpanMs.X(a, formatFn);
    secondaryNotifyFn = secondarySpanMs.te(a, x ?? 0, formatFn / 1000);
    let se2 = secondarySpanMs.se(a, a.N || val);
    secondaryCancelFn = secondarySpanMs.fe(a, se2);
  } catch (secondaryHeightPx) {
    pn.innerHTML = "<div style=\"color:#ff8a8a;\">Gagal baca state layer: " + te(String(secondaryHeightPx.message || secondaryHeightPx)) + "</div>";
    return;
  }
  let secondaryCharOffset = secondaryNotifyFn.transform?.["location"] || {
      x: 0,
      y: 0
    },
    secondaryCleanupFn = secondaryNotifyFn.transform?.["scale"] || {
      x: 1,
      y: 1
    },
    secondarySlotIndex = secondaryNotifyFn.transform?.["angle"] ?? 0,
    secondaryDeltaMs = secondaryNotifyFn.alpha ?? 1,
    secondaryRateVal = secondaryCancelFn?.[0] ?? '?',
    secondaryGainVal = secondaryCancelFn?.[1] ?? '?',
    secondaryWidthPx = "<div style=\"border-bottom:1px solid rgba(255,255,255,0.15); padding-bottom:4px;\">\n        <strong style=\"color:var(--accent);\">" + te(a.label || a.id) + "</strong> (" + te(a.tag || "layer") + ")\n        <br><span style=\"color:#aaa;\">Ukuran Content:</span> " + secondaryRateVal + 'x' + secondaryGainVal + " px\n        <br><span style=\"color:#aaa;\">Opacity:</span> " + (secondaryDeltaMs * 100).toFixed(0) + "%\n        <br><span style=\"color:#aaa;\">Posisi:</span> (" + secondaryCharOffset.x.toFixed(1) + ',\x20' + secondaryCharOffset.y.toFixed(1) + ") | Rotasi: " + secondarySlotIndex.toFixed(1) + "°\n        <br><span style=\"color:#aaa;\">Skala:</span> (" + secondaryCleanupFn.x.toFixed(2) + ',\x20' + secondaryCleanupFn.y.toFixed(2) + ")\n    </div>";
  secondaryWidthPx += "<div style=\"font-weight:bold; margin-top:4px; color:#a793ff;\">Rantai Efek & Status:</div>", !a.effects || !a.effects.length ? secondaryWidthPx += "<div style=\"color:#888;\">(Layer ini tidak memiliki efek)</div>" : a.effects.forEach((secondaryCanvasCtx, b) => {
    let secondaryOffsetVec = Vt.get(secondaryCanvasCtx.id),
      secondaryHeightPx = secondaryCanvasCtx.disabled || secondaryCanvasCtx.hidden === true || secondaryCanvasCtx.hidden === "true",
      secondaryByteOffset = secondaryOffsetVec && secondaryOffsetVec.name || secondaryCanvasCtx.id;
    secondaryWidthPx += "<div style=\"background:rgba(255,255,255,0.06); padding:4px 6px; border-radius:4px; margin-top:2px; display:flex; justify-content:space-between; align-items:center;\">\n                <div>\n                    <span style=\"color:" + (secondaryHeightPx ? "#ff8a8a" : "#79dc98") + ";\">" + (secondaryHeightPx ? "OFF" : 'ON') + "</span>\n                    <strong>#" + (b + 1) + '\x20' + te(secondaryByteOffset) + "</strong>\n                </div>\n                <button type=\"button\" class=\"btn sm dbg-fx-btn\" data-fx-idx=\"" + b + "\" style=\"min-height:22px; padding:0 6px; font-size:10px;\">" + (secondaryHeightPx ? "Aktifkan" : "Matikan") + "</button>\n            </div>";
  }), pn.innerHTML = secondaryWidthPx, pn.querySelectorAll(".dbg-fx-btn").forEach(secondaryCanvasCtx => {
    secondaryCanvasCtx.addEventListener("click", primaryFrameTime => {
      let number = Number(primaryFrameTime.target.dataset.fxIdx);
      if (a.effects && a.effects[number]) {
        let secondaryHeightPx = a.effects[number].disabled || a.effects[number].hidden === true || a.effects[number].hidden === "true";
        a.effects[number].disabled = !secondaryHeightPx, a.effects[number].hidden = !secondaryHeightPx, V = true, _t(a), codecInfo(a, Ya || 0, a.ce || 0);
      }
    });
  });
}
oe?.["addEventListener"]("change", () => {
  if (primaryCanvasCtx("[DEBUG] Mode Debug Visual & Inspector: " + (oe.checked ? 'ON' : "OFF")), secondarySpanMs && (secondarySpanMs.debugMode = oe.checked), !oe.checked && Re) {
    let ctx = Re.getContext('2d');
    ctx && ctx.clearRect(0, 0, Re.width, Re.height);
  }
  V = true, bn ? (_t(bn), codecInfo(bn, Ya, bn.ce || 0)) : st && (st.style.display = oe.checked ? "block" : "none");
}), ka.addEventListener("change", () => {
  secondarySpanMs.setResolution(Number(ka.value)), Mi.textContent = secondarySpanMs.workWidth + 'x' + secondarySpanMs.workHeight + " (canvas " + re.width + 'x' + re.height + ')', getPos(), V = true;
});
var Lo = document.getElementById("engineHint"),
  pa = document.getElementById("engineRows"),
  rs = [{
    key: "directVideoEnabled",
    label: "Video lewat tekstur GPU",
    hint: "Mati = paksa kanvas 2D (fallback)",
    kind: "bool",
    def: true,
    get: a => a.directVideoEnabled,
    set: (a, b) => {
      a.directVideoEnabled = b;
    }
  }, {
    key: "force2DSubScene",
    label: "Paksa embedScene lewat kanvas 2D",
    kind: "bool",
    def: false,
    get: a => a.force2DSubScene,
    set: (a, b) => {
      a.force2DSubScene = b;
    }
  }, {
    key: "effectsEnabled",
    label: "Jalankan efek shader",
    kind: "bool",
    def: true,
    get: a => a.effectsEnabled,
    set: (a, b) => {
      a.effectsEnabled = b;
    }
  }, {
    key: "overscanMax",
    label: "Batas overscan efek",
    hint: "0-2; makin besar makin boros",
    kind: "num",
    min: 0,
    max: 2,
    step: 0.05,
    def: 0.5,
    get: a => a.overscanMax,
    set: (a, b) => {
      a.overscanMax = b;
    }
  }, {
    key: "mediaScale",
    label: "Skala media global",
    kind: "num",
    min: 0.1,
    max: 4,
    step: 0.05,
    def: 1,
    get: a => a.mediaScale,
    set: (a, b) => {
      a.mediaScale = b;
    }
  }, {
    key: "videoDriftMs",
    label: "Koreksi drift video (ms)",
    kind: "num",
    min: 10,
    max: 2000,
    step: 10,
    def: 300,
    get: a => a.videoDriftMs,
    set: (a, b) => {
      a.videoDriftMs = b;
    }
  }, {
    key: "targetBudgetMB",
    label: "Batas cache FBO (MB)",
    kind: "num",
    min: 32,
    max: 1024,
    step: 16,
    def: 192,
    get: a => Math.round((a.targetBudget || 0) / 1048576),
    set: (a, b) => {
      a.targetBudget = b * 1048576;
    }
  }, {
    key: "forceWebGL1",
    label: "Paksa WebGL1 (GLSL ES 1.00)",
    kind: "bool",
    store: "am.forceWebGL1",
    def: false,
    reload: true
  }, {
    key: "engineAntialias",
    label: "Antialias kanvas",
    kind: "bool",
    store: "am.engineAntialias",
    def: false,
    reload: true
  }, {
    key: "engineOpaque",
    label: "Kanvas opaque (tanpa alpha)",
    kind: "bool",
    store: "am.engineOpaque",
    def: false,
    reload: true
  }, {
    key: "enginePower",
    label: "Power preference GPU",
    kind: "select",
    store: "am.enginePower",
    options: ["high-performance", "low-power", "default"],
    def: "high-performance",
    reload: true
  }];
function primaryTileSize(a) {
  try {
    return localStorage.getItem(a.store);
  } catch {
    return null;
  }
}
function itemIndex(a, b) {
  try {
    localStorage.setItem(a.store, b);
  } catch {}
}
function secondaryFrameData(a) {
  if (a.store) {
    let primaryEntryList = primaryTileSize(a);
    return primaryEntryList === null ? a.def : a.kind === "bool" ? primaryEntryList === '1' : primaryEntryList;
  }
  return secondarySpanMs ? a.get(secondarySpanMs) : a.def;
}
function scrollOffset() {
  if (pa) {
    pa.innerHTML = '';
    for (let secondaryNotifyFn of rs) {
      let labelEl = document.createElement("label");
      labelEl.className = secondaryNotifyFn.kind === "bool" ? "check" : "field";
      let secondaryCancelFn;
      if (secondaryNotifyFn.kind === "select") {
        secondaryCancelFn = document.createElement("select");
        for (let secondaryCharOffset of secondaryNotifyFn.options) {
          let optionEl = document.createElement("option");
          optionEl.value = secondaryCharOffset, optionEl.textContent = secondaryCharOffset, secondaryCancelFn.appendChild(optionEl);
        }
      } else secondaryCancelFn = document.createElement("input"), secondaryCancelFn.type = secondaryNotifyFn.kind === "bool" ? "checkbox" : "number", secondaryNotifyFn.kind === "num" && (secondaryCancelFn.inputMode = "numeric", secondaryCancelFn.min = String(secondaryNotifyFn.min), secondaryCancelFn.max = String(secondaryNotifyFn.max), secondaryCancelFn.step = String(secondaryNotifyFn.step));
      secondaryCancelFn.id = "eng-" + secondaryNotifyFn.key;
      let spanEl = document.createElement("span");
      spanEl.innerHTML = "<b>" + te(secondaryNotifyFn.label) + (secondaryNotifyFn.reload ? " <small>(perlu muat ulang)</small>" : '') + "</b>" + (secondaryNotifyFn.hint ? "<small>" + te(secondaryNotifyFn.hint) + "</small>" : ''), secondaryNotifyFn.kind === "bool" && labelEl.appendChild(secondaryCancelFn), labelEl.appendChild(spanEl), secondaryNotifyFn.kind !== "bool" && labelEl.appendChild(secondaryCancelFn), secondaryCancelFn.addEventListener("change", () => layerItem(secondaryNotifyFn, secondaryCancelFn)), pa.appendChild(labelEl);
    }
  }
}
function layerItem(a, b) {
  if (a.store) {
    let secondaryCancelFn = a.kind === "bool" ? b.checked : null;
    itemIndex(a, a.kind === "bool" ? secondaryCancelFn ? '1' : '0' : b.value), primaryCanvasCtx("[ENGINE] " + a.label + ':\x20' + (a.kind === "bool" ? secondaryCancelFn ? 'ON' : "OFF" : b.value) + (a.reload ? " (muat ulang halaman untuk menerapkan)" : ''));
    return;
  }
  if (!secondarySpanMs) return;
  let secondaryNotifyFn = a.kind === "bool" ? b.checked : Number(b.value);
  a.kind === "num" && (Number.isFinite(secondaryNotifyFn) || (secondaryNotifyFn = a.def), secondaryNotifyFn = Math.max(a.min, Math.min(a.max, secondaryNotifyFn)), b.value = String(secondaryNotifyFn)), a.set(secondarySpanMs, secondaryNotifyFn), a.key === "mediaScale" && typeof gt < 'u' && gt && (gt.value = String(secondaryNotifyFn), secondaryInputList(gt)), primaryCanvasCtx("[ENGINE] " + a.label + ':\x20' + (a.kind === "bool" ? secondaryNotifyFn ? 'ON' : "OFF" : secondaryNotifyFn)), primaryShaderProg(), V = true;
}
function primaryShaderProg() {
  !Lo || !secondarySpanMs || (Lo.textContent = "WebGL" + secondarySpanMs.webglVersion + " - efek " + (secondarySpanMs.effectsEnabled ? 'ON' : "OFF") + " - video " + (secondarySpanMs.directVideoEnabled ? "tekstur GPU" : "kanvas 2D (fallback)") + " - embedScene " + (secondarySpanMs.force2DSubScene ? "kanvas 2D (fallback)" : "GPU") + " - overscan " + secondarySpanMs.overscanMax + " - media " + secondarySpanMs.mediaScale + "x - drift " + secondarySpanMs.videoDriftMs + "ms - cache FBO " + Math.round((secondarySpanMs.targetBudget || 0) / 1048576) + " MB" + (secondarySpanMs.exp ? " - EKSPERIMEN: " + secondarySpanMs.exp.active.length : ''));
}
function pendingPreviewEl() {
  for (let secondaryNotifyFn of rs) {
    let element = document.getElementById("eng-" + secondaryNotifyFn.key);
    if (!element) continue;
    let primaryEntryList = secondaryFrameData(secondaryNotifyFn);
    secondaryNotifyFn.kind === "bool" ? element.checked = !!primaryEntryList : element.value = String(primaryEntryList);
  }
  primaryShaderProg(), typeof groupNode == "function" && groupNode();
}
document.getElementById("engineReset")?.["addEventListener"]("click", () => {
  for (let secondaryNotifyFn of rs) secondaryNotifyFn.store ? itemIndex(secondaryNotifyFn, secondaryNotifyFn.kind === "bool" ? secondaryNotifyFn.def ? '1' : '0' : secondaryNotifyFn.def) : secondarySpanMs && secondaryNotifyFn.set(secondarySpanMs, secondaryNotifyFn.def);
  pendingPreviewEl(), primaryCanvasCtx("[ENGINE] Konfigurasi renderer dikembalikan ke bawaan."), V = true;
});
var ga = document.getElementById("expRows"),
  ba = document.getElementById("expCats"),
  Fo = document.getElementById("expHint"),
  xi = document.getElementById("exp-enabled"),
  jl = {
    identical: "identik",
    edges: "beda di tepi",
    visible: "tampilan berubah"
  };
function modalEl() {
  frameTime(le), secondarySpanMs && secondarySpanMs.setExperimental(primaryMatrixBuf(le)), V = true, primaryPanelEl(), primaryShaderProg();
}
function primaryPanelEl() {
  if (!Fo) return;
  let secondaryNotifyFn = secondarySpanMs && secondarySpanMs.exp;
  Fo.textContent = secondaryNotifyFn ? "EKSPERIMEN AKTIF: " + secondaryNotifyFn.active.join(" | ") + " - efek dilewati: " + (secondarySpanMs.W ? secondarySpanMs.W.skipped : 0) : "Eksperimen mati (perilaku normal)";
}
function zoomRatio() {
  if (ga) {
    ga.innerHTML = '';
    for (let secondaryNotifyFn of Vi) {
      let labelEl = document.createElement("label");
      labelEl.className = secondaryNotifyFn.kind === "bool" ? "check" : "field";
      let secondaryCancelFn;
      if (secondaryNotifyFn.kind === "select") {
        secondaryCancelFn = document.createElement("select");
        for (let secondaryCharOffset of secondaryNotifyFn.options) {
          let optionEl = document.createElement("option");
          optionEl.value = secondaryCharOffset, optionEl.textContent = secondaryCharOffset, secondaryCancelFn.appendChild(optionEl);
        }
      } else secondaryCancelFn = document.createElement("input"), secondaryCancelFn.type = secondaryNotifyFn.kind === "bool" ? "checkbox" : "number", secondaryNotifyFn.kind === "num" && (secondaryCancelFn.inputMode = "decimal", secondaryCancelFn.min = String(secondaryNotifyFn.min), secondaryCancelFn.max = String(secondaryNotifyFn.max), secondaryCancelFn.step = String(secondaryNotifyFn.step));
      secondaryCancelFn.id = "exp-" + secondaryNotifyFn.key;
      let spanEl = document.createElement("span");
      spanEl.innerHTML = "<b>" + te(secondaryNotifyFn.label) + " <small>[" + te(jl[secondaryNotifyFn.fidelity] || secondaryNotifyFn.fidelity) + "]</small></b>" + (secondaryNotifyFn.hint ? "<small>" + te(secondaryNotifyFn.hint) + "</small>" : ''), secondaryNotifyFn.kind === "bool" && labelEl.appendChild(secondaryCancelFn), labelEl.appendChild(spanEl), secondaryNotifyFn.kind !== "bool" && labelEl.appendChild(secondaryCancelFn), secondaryCancelFn.addEventListener("change", () => {
        if (secondaryNotifyFn.kind === "bool") le[secondaryNotifyFn.key] = secondaryCancelFn.checked;else {
          if (secondaryNotifyFn.kind === "num") {
            let number = Number(secondaryCancelFn.value);
            Number.isFinite(number) || (number = defaultExpConfig[secondaryNotifyFn.key]), number = Math.max(secondaryNotifyFn.min, Math.min(secondaryNotifyFn.max, number)), secondaryCancelFn.value = String(number), le[secondaryNotifyFn.key] = number;
          } else le[secondaryNotifyFn.key] = secondaryCancelFn.value;
        }
        modalEl();
      }), ga.appendChild(labelEl);
    }
  }
}
function primaryLineOffset() {
  let secondaryLabelEl = {};
  if (secondarySpanMs && secondarySpanMs.programs) for (let secondaryNotifyFn of secondarySpanMs.programs.values()) {
    let secondaryCancelFn = secondaryNotifyFn.definition && secondaryNotifyFn.definition.category || "other";
    secondaryLabelEl[secondaryCancelFn] = (secondaryLabelEl[secondaryCancelFn] || 0) + 1;
  }
  return secondaryLabelEl;
}
function pitchFlag() {
  if (!ba) return;
  let primaryEntryList = primaryLineOffset();
  ba.innerHTML = '';
  for (let secondaryNotifyFn of _s) {
    let labelEl = document.createElement("label");
    labelEl.className = "check";
    let inputEl = document.createElement("input");
    inputEl.type = "checkbox", inputEl.id = "exp-cat-" + secondaryNotifyFn, inputEl.checked = le.categorySet.includes(secondaryNotifyFn), inputEl.addEventListener("change", () => {
      let set = new Set(le.categorySet);
      inputEl.checked ? set.add(secondaryNotifyFn) : set.delete(secondaryNotifyFn), le.categorySet = [...set], modalEl();
    });
    let spanEl = document.createElement("span"),
      secondaryCancelFn = secondaryNotifyFn === "matte" || secondaryNotifyFn === "opacity" ? " <small>(ubah komposisi)</small>" : '';
    spanEl.innerHTML = "<b>" + te(secondaryNotifyFn) + '\x20(' + (primaryEntryList[secondaryNotifyFn] || 0) + ")</b>" + secondaryCancelFn, labelEl.appendChild(inputEl), labelEl.appendChild(spanEl), ba.appendChild(labelEl);
  }
}
function groupNode() {
  xi && (xi.checked = !!le.enabled);
  for (let secondaryNotifyFn of Vi) {
    let element = document.getElementById("exp-" + secondaryNotifyFn.key);
    element && (secondaryNotifyFn.kind === "bool" ? element.checked = !!le[secondaryNotifyFn.key] : element.value = String(le[secondaryNotifyFn.key]));
  }
  pitchFlag(), primaryPanelEl();
}
xi?.["addEventListener"]("change", () => {
  le.enabled = xi.checked, modalEl();
});
for (let [secondaryNotifyFn, secondaryCancelFn] of [["expPresetAman", "aman"], ["expPresetCepat", "cepat"], ["expPresetEkstrem", "ekstrem"], ["expPresetProfil", "profil"]]) document.getElementById(secondaryNotifyFn)?.["addEventListener"]("click", () => {
  let secondaryCharOffset = Os[secondaryCancelFn];
  le = {
    ...defaultExpConfig,
    ...secondaryCharOffset,
    categorySet: [...(secondaryCharOffset.categorySet || [])],
    enabled: true
  }, groupNode(), modalEl(), primaryCanvasCtx("[EXP] Preset " + secondaryCancelFn + " diterapkan.");
});
document.getElementById("expReset")?.["addEventListener"]("click", () => {
  le = {
    ...defaultExpConfig,
    categorySet: []
  }, groupNode(), modalEl(), primaryCanvasCtx("[EXP] Eksperimen direset (mati).");
}), document.getElementById("expProfReset")?.["addEventListener"]("click", () => {
  secondarySpanMs && secondarySpanMs.resetProfile(), primaryCanvasCtx("[EXP] Profil direset.");
}), document.getElementById("expProfCopy")?.["addEventListener"]("click", async () => {
  let secondaryNotifyFn = secondarySpanMs ? secondarySpanMs.profileSummary() : null;
  if (!secondaryNotifyFn) {
    primaryCanvasCtx("[EXP] Belum ada profil: aktifkan Profiler lalu putar/ekspor beberapa frame.");
    return;
  }
  let stringify = JSON.stringify(secondaryNotifyFn, null, 2);
  try {
    await navigator.clipboard.writeText(stringify), primaryCanvasCtx("[EXP] Profil disalin ke clipboard.");
  } catch {
    primaryCanvasCtx("[EXP] Clipboard ditolak, profil:\n" + stringify);
  }
}), scrollOffset(), zoomRatio(), groupNode(), activeItem(), document.addEventListener("input", a => {
  a.target && a.target.type === "range" && secondaryInputList(a.target);
}), document.querySelectorAll("input[type=range]").forEach(secondaryInputList);
var vr = document.getElementById("settingsDlg");
function some(a) {
  return document.cookie.split(';\x20').some(secondaryCanvasCtx => secondaryCanvasCtx.startsWith(a + '='));
}
function pendingTokenList(a, b, c) {
  document.cookie = encodeURIComponent(a) + '=' + encodeURIComponent(b) + "; Max-Age=" + c + "; Path=/; SameSite=Lax";
}
function parentRef() {
  let modeToggleBtn = document.getElementById("modeToggleBtn"),
    simpleHint = document.getElementById("simpleHint"),
    simpleHintClose = document.getElementById("simpleHintClose");
  if (!modeToggleBtn || !simpleHint || document.documentElement.classList.contains("simple")) return;
  let pendingButtonEl = "mc_simple_hint_seen",
    primaryIndexMap = () => {
      simpleHint.hidden = true, pendingTokenList(pendingButtonEl, '1', 3600 * 24 * 365);
    };
  some(pendingButtonEl) || (simpleHint.hidden = false), simpleHintClose?.["addEventListener"]("click", a => {
    a.stopPropagation(), primaryIndexMap();
  }), modeToggleBtn.addEventListener("click", () => {
    primaryIndexMap(), curveSpec(true);
  });
}
document.getElementById("openSettings").addEventListener("click", () => {
  pendingPreviewEl(), vr.showModal();
}), parentRef();
for (let secondaryNotifyFn of document.querySelectorAll("dialog")) secondaryNotifyFn.addEventListener("click", a => {
  a.target === secondaryNotifyFn && secondaryNotifyFn.close();
}), secondaryNotifyFn.querySelectorAll("[data-close]").forEach(a => a.addEventListener("click", () => secondaryNotifyFn.close()));
document.getElementById("lightbox").addEventListener("close", () => {
  document.getElementById("lightboxBody").innerHTML = '';
}), document.getElementById("hdrOpen").addEventListener("click", () => Bo.click()), wi.addEventListener("click", a => {
  a.target.closest("#stageBusy, .stage-btn") || primaryShapeDef(!activeFrameTime);
}), document.getElementById("stageBtnSize").addEventListener("click", a => {
  a.stopPropagation(), document.body.classList.toggle("stage-big");
}), typeof ResizeObserver == "function" && new ResizeObserver(() => getPos()).observe(wi);
var vn = 0;
function replaceMediaForLayer(a, file2) {
  if (!a || !file2) return Promise.resolve(false);
  const snap0 = sceneSnapshot ? sceneSnapshot() : null;
  const uniqueId = Date.now().toString(36) + "_" + Math.floor(Math.random() * 1e5);
  const cleanBase = (file2.name || "media").replace(/[^a-zA-Z0-9._-]/g, "_");
  const uniqueName = uniqueId + "_" + cleanBase;
  let url2 = URL.createObjectURL(file2),
    newUri2 = "am:user:" + uniqueId,
    isVid2 = /^video\//.test(file2.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(file2.name);

  Et.set(uniqueName, {
    name: uniqueName,
    src: url2
  });
  if (!ce.some(x => x.name === uniqueName)) ce.push(Et.get(uniqueName));
  if (!ke.includes(uniqueName)) ke.push(uniqueName);
  Y.set(newUri2, uniqueName);

  if (!val.media) val.media = [];
  val.media.push({
    uri: newUri2,
    type: file2.type || (isVid2 ? "video/mp4" : "image/png"),
    filename: uniqueName,
    title: file2.name,
    duration: 0,
    width: 0,
    height: 0,
    orientation: 0
  });

  const targetLayers = [];
  if (a.tag === "embedScene" && a.scene && a.scene.layers) {
    for (const sub of a.scene.layers) {
      if (sub.fillType === "media" || sub.fillImage || sub.fillVideo) {
        targetLayers.push(sub);
      }
    }
  } else {
    targetLayers.push(a);
  }

  for (const l of targetLayers) {
    l.fillType = "media";
    if (isVid2) {
      l.fillVideo = newUri2;
      l.fillImage = '';
    } else {
      l.fillImage = newUri2;
      l.fillVideo = '';
    }
    l.mediaUrl = url2;
    if (l.sourceXml) {
      if (/\sfillImage="[^"]*"/.test(l.sourceXml)) l.sourceXml = l.sourceXml.replace(/\sfillImage="[^"]*"/g, ` fillImage="${newUri2}"`);
      if (/\sfillVideo="[^"]*"/.test(l.sourceXml)) l.sourceXml = l.sourceXml.replace(/\sfillVideo="[^"]*"/g, ` fillVideo="${newUri2}"`);
    }
  }

  return heightPx(uniqueName).then(() => {
    secondarySpanMs.setImages(secondaryBoundsBox());
    V = true;
    footerEl();
    pixelSpan();
    if (snap0 && pushUndo) pushUndo(snap0);
    primaryCanvasCtx("[REPLACE] Layer \"" + (a.label || a.id) + "\" diganti: " + file2.name);
    mcUploadFile(file2, uniqueName).then(up => {
      if (!up) return;
      mcUploads = mcUploads.filter(x => x.uri !== newUri2);
      mcUploads.push({
        uri: newUri2,
        name: uniqueName,
        file: up.name,
        url: up.url
      });
      const ent = Et.get(uniqueName);
      ent && (ent.src = up.url);
      secondarySpanMs.setImages(secondaryBoundsBox());
      mcScheduleSave();
    }).catch(() => {});
    return true;
  }).catch(primaryFrameTime => {
    primaryCanvasCtx("[REPLACE] " + primaryFrameTime.message);
    return false;
  });
}
var ctxTarget = null,
  ctxMenu = null,
  ctxInput = null;
function closeLayerCtx() {
  ctxMenu && (ctxMenu.remove(), ctxMenu = null), ctxTarget = null;
}
function cloneLayerSafe(layer) {
  try {
    return structuredClone(layer);
  } catch (e) {
    return JSON.parse(JSON.stringify(layer));
  }
}
function splitLayerAt(layer) {
  const ids = mcMulti.size ? mcMultiIds() : [];
  const targets = ids.length ? ids.map(id => mcResolveLayer(id)).filter(Boolean) : [layer || mcLayerCur()].filter(Boolean);
  if (!targets.length) return primaryCanvasCtx("[EDIT] split: pilih layer terlebih dahulu");
  const snap = sceneSnapshot();
  let count = 0;
  let lastCopy = null;
  for (const l of targets) {
    const arr = findParentArray(l);
    if (!arr) continue;
    const s = l.startTime || 0,
      e = l.endTime != null ? l.endTime : (val ? val.totalTime : 0),
      t = H;
    if (t <= s + 50 || t >= e - 50) continue;
    const copy = cloneLayerSafe(l);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    copy.startTime = t;
    l.endTime = t;
    const cut = t - s;
    if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
      copy.inTime = (l.inTime || 0) + cut;
      l.outTime = (l.inTime || 0) + cut;
    }
    const i = arr.indexOf(l);
    if (i >= 0) {
      arr.splice(i + 1, 0, copy);
      count++;
      lastCopy = copy;
    }
  }
  if (!count) return primaryCanvasCtx("[EDIT] split: geser playhead dulu ke dalam layer (±50ms dari ujung)");
  pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] Split " + count + " layer di " + Math.round(H) + " ms");
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
  if (lastCopy) primaryLayerItem(lastCopy);
}
function duplicateLayer(layer) {
  const ids = mcMulti.size ? mcMultiIds() : [];
  const targets = ids.length ? ids.map(id => mcResolveLayer(id)).filter(Boolean) : [layer || mcLayerCur()].filter(Boolean);
  if (!targets.length) return;
  const snap = sceneSnapshot();
  const newLayers = [];
  targets.forEach(target => {
    const arr = findParentArray(target);
    if (!arr) return;
    const copy = cloneLayerSafe(target);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const i = arr.indexOf(target);
    i >= 0 ? arr.splice(i + 1, 0, copy) : arr.push(copy);
    newLayers.push(copy);
  });
  if (!newLayers.length) return;
  pushUndo(snap), V = true;
  primaryCanvasCtx(newLayers.length === 1 ? "Duplikat 1 lapisan" : `Duplikat ${newLayers.length} lapisan`);
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
  if (newLayers.length === 1) {
    primaryLayerItem(newLayers[0]);
  } else {
    mcMulti.clear();
    newLayers.forEach(l => mcMulti.add(l.id));
    mcMultiRefresh();
  }
  mcScheduleSave();
  return newLayers;
}
function mcCopyLayers(layers) {
  const ids = mcMulti.size ? mcMultiIds() : [];
  const targets = (layers && layers.length) ? layers : (ids.length ? ids.map(id => mcResolveLayer(id)).filter(Boolean) : [mcLayerCur()].filter(Boolean));
  if (!targets.length) return [];
  window.__omClipboardLayers = targets.map(l => cloneLayerSafe(l));
  const count = window.__omClipboardLayers.length;
  primaryCanvasCtx(count === 1 ? "1 Lapisan disalin ke papan klip" : `${count} Lapisan disalin ke papan klip`);
  return window.__omClipboardLayers;
}
function mcPasteLayers() {
  if (!window.__omClipboardLayers || !window.__omClipboardLayers.length) return;
  const arr = (val && val.layers) || [];
  if (!arr) return;
  const snap = sceneSnapshot();
  const minStart = Math.min(...window.__omClipboardLayers.map(l => l.startTime || 0));
  const offset = H - minStart;
  const newLayers = [];
  window.__omClipboardLayers.forEach(orig => {
    const copy = cloneLayerSafe(orig);
    copy.id = "layer_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const dur = (copy.endTime != null ? copy.endTime : (val ? val.totalTime : 0)) - (copy.startTime || 0);
    copy.startTime = Math.max(0, (copy.startTime || 0) + offset);
    copy.endTime = copy.startTime + Math.max(100, dur);
    arr.push(copy);
    newLayers.push(copy);
  });
  pushUndo(snap), V = true;
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
  if (newLayers.length === 1) {
    primaryLayerItem(newLayers[0]);
  } else if (newLayers.length > 1) {
    mcMulti.clear();
    newLayers.forEach(l => mcMulti.add(l.id));
    mcMultiRefresh();
  }
  primaryCanvasCtx(newLayers.length === 1 ? "1 Lapisan ditempel" : `${newLayers.length} Lapisan ditempel`);
  mcScheduleSave();
  return newLayers;
}
function mcCopyStyle(layer) {
  const target = layer || mcLayerCur();
  if (!target) return;
  window.__omClipboardStyle = {
    sourceId: target.id,
    sourceLabel: target.label || target.id,
    colorFill: {
      fillColor: target.fillColor,
      fillType: target.fillType,
      fillImage: target.fillImage,
      fillVideo: target.fillVideo,
      gradient: target.gradient ? cloneLayerSafe(target.gradient) : null,
      src: target.src
    },
    borderShadow: {
      strokeEnabled: target.strokeEnabled,
      strokeColor: target.strokeColor,
      strokeWidth: target.strokeWidth,
      strokeCap: target.strokeCap,
      strokeJoin: target.strokeJoin,
      strokePosition: target.strokePosition,
      strokeAlign: target.strokeAlign,
      strokeDash: target.strokeDash,
      shadowEnabled: target.shadowEnabled,
      shadowColor: target.shadowColor,
      shadowRadius: target.shadowRadius,
      shadowX: target.shadowX,
      shadowY: target.shadowY,
      shadowAlpha: target.shadowAlpha,
      border: target.border ? cloneLayerSafe(target.border) : null,
      shadow: target.shadow ? cloneLayerSafe(target.shadow) : null
    },
    blendingOpacity: {
      opacity: target.opacity != null ? target.opacity : 1,
      blendMode: target.blendMode || "normal",
      maskType: target.maskType
    },
    moveTransform: {
      transform: target.transform ? cloneLayerSafe(target.transform) : null,
      location: target.location ? cloneLayerSafe(target.location) : null,
      scale: target.scale ? cloneLayerSafe(target.scale) : null,
      rotation: target.rotation != null ? target.rotation : null,
      skew: target.skew != null ? target.skew : null,
      pivot: target.pivot ? cloneLayerSafe(target.pivot) : null
    },
    text: target.text != null ? {
      text: target.text,
      fontFamily: target.fontFamily,
      fontSize: target.fontSize,
      textAlign: target.textAlign,
      textColor: target.textColor,
      lineHeight: target.lineHeight,
      letterSpacing: target.letterSpacing
    } : null,
    effects: Array.isArray(target.effects) ? cloneLayerSafe(target.effects) : (target.visualEffects ? cloneLayerSafe(target.visualEffects) : []),
    speed: target.speed != null ? target.speed : (target.timeScale != null ? target.timeScale : 1.0)
  };
  primaryCanvasCtx("Gaya lapisan disalin");
  return window.__omClipboardStyle;
}
function mcPasteStyle(options = {}) {
  if (!window.__omClipboardStyle) {
    primaryCanvasCtx("Belum ada gaya lapisan yang disalin");
    return;
  }
  const targets = mcMulti.size ? mcMultiIds().map(mcResolveLayer).filter(Boolean) : [mcLayerCur()].filter(Boolean);
  if (!targets.length) {
    primaryCanvasCtx("Pilih layer tujuan terlebih dahulu");
    return;
  }
  const style = window.__omClipboardStyle;
  const snap = sceneSnapshot();
  targets.forEach(layer => {
    if (options.colorFill !== false && style.colorFill) {
      if (style.colorFill.fillColor !== undefined) layer.fillColor = style.colorFill.fillColor;
      if (style.colorFill.fillType !== undefined) layer.fillType = style.colorFill.fillType;
      if (style.colorFill.fillImage !== undefined) layer.fillImage = style.colorFill.fillImage;
      if (style.colorFill.fillVideo !== undefined) layer.fillVideo = style.colorFill.fillVideo;
      if (style.colorFill.gradient) layer.gradient = cloneLayerSafe(style.colorFill.gradient);
      if (style.colorFill.src !== undefined) layer.src = style.colorFill.src;
    }
    if (options.borderShadow !== false && style.borderShadow) {
      Object.assign(layer, cloneLayerSafe(style.borderShadow));
    }
    if (options.blendingOpacity !== false && style.blendingOpacity) {
      if (style.blendingOpacity.opacity !== undefined) layer.opacity = style.blendingOpacity.opacity;
      if (style.blendingOpacity.blendMode !== undefined) layer.blendMode = style.blendingOpacity.blendMode;
      if (style.blendingOpacity.maskType !== undefined) layer.maskType = style.blendingOpacity.maskType;
    }
    if (options.moveTransform !== false && style.moveTransform) {
      if (style.moveTransform.transform) layer.transform = cloneLayerSafe(style.moveTransform.transform);
      if (style.moveTransform.location) layer.location = cloneLayerSafe(style.moveTransform.location);
      if (style.moveTransform.scale) layer.scale = cloneLayerSafe(style.moveTransform.scale);
      if (style.moveTransform.rotation !== null) layer.rotation = style.moveTransform.rotation;
      if (style.moveTransform.skew !== null) layer.skew = style.moveTransform.skew;
      if (style.moveTransform.pivot) layer.pivot = cloneLayerSafe(style.moveTransform.pivot);
    }
    if (options.text !== false && style.text && (layer.text != null || layer.type === 'text')) {
      if (style.text.fontFamily) layer.fontFamily = style.text.fontFamily;
      if (style.text.fontSize) layer.fontSize = style.text.fontSize;
      if (style.text.textAlign) layer.textAlign = style.text.textAlign;
      if (style.text.textColor) layer.textColor = style.text.textColor;
      if (style.text.lineHeight) layer.lineHeight = style.text.lineHeight;
      if (style.text.letterSpacing) layer.letterSpacing = style.text.letterSpacing;
    }
    if (options.effects !== false && style.effects) {
      layer.effects = cloneLayerSafe(style.effects);
      if (layer.visualEffects) layer.visualEffects = cloneLayerSafe(style.effects);
    }
    if (options.speed !== false && style.speed != null) {
      layer.speed = style.speed;
      layer.timeScale = style.speed;
    }
  });
  pushUndo(snap), V = true;
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
  primaryCanvasCtx("Gaya lapisan ditempel");
  mcScheduleSave();
}
function mcMultiSelectAll() {
  const currentLayers = (val && val.layers) || [];
  mcMulti.clear();
  currentLayers.forEach(l => {
    if (l && l.id) mcMulti.add(l.id);
  });
  mcMultiRefresh();
}
function deleteLayer(layer) {
  const arr = findParentArray(layer);
  if (!arr) return;
  const i = arr.indexOf(layer);
  if (i < 0) return;
  const snap = sceneSnapshot();
  arr.splice(i, 1), pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] Hapus layer \"" + (layer.label || layer.id) + "\"");
  try { primaryMuteState(); } catch(e){}
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
}
function openLayerCtx(a, x2, y2) {
  closeLayerCtx(), ctxTarget = a;
  let menu = document.createElement("div");
  menu.className = "tl-ctx", menu.style.left = Math.max(4, Math.min(x2, innerWidth - 220)) + 'px', menu.style.top = Math.max(4, Math.min(y2, innerHeight - 220)) + 'px';
  const add = (label, fn) => {
    const b = document.createElement("button");
    b.type = "button", b.textContent = label;
    b.addEventListener("click", () => {
      closeLayerCtx();
      try { fn(); } catch (e) { primaryCanvasCtx("[EDIT] " + e.message); }
    });
    menu.appendChild(b);
  };
  if (a.fillType === "media") add("Ganti foto/video…", () => {
    ctxInput || (ctxInput = document.createElement("input"), ctxInput.type = "file", ctxInput.accept = "image/*,video/*", ctxInput.classList.add("tl-ctx-input"), ctxInput.style.display = "none", ctxInput.addEventListener("change", () => {
      let f = ctxInput.files && ctxInput.files[0];
      if (f) replaceMediaForLayer(a, f).then(() => ctxInput.value = '');
    }), document.body.appendChild(ctxInput));
    ctxTarget = a, ctxInput.click();
  });
  add("Split di playhead", () => splitLayerAt(a));
  add("Duplikat layer", () => duplicateLayer(a));
  add("Hapus layer", () => deleteLayer(a));
  if (secondaryPitchFlag(a)) add("Buka grup", () => optionList(a));
  if (groupStack.length) add("Kembali ke grup induk", () => primarySelectEl());
  if (!secondaryPitchFlag(a) && !groupStack.length) add("Masukkan ke grup…", () => {
    const groups = [];
    mcWalkScenes(val, sc => {
      (sc.layers || []).forEach(l => {
        if (l.tag === "embedScene") groups.push(l);
      });
    });
    if (!groups.length) return primaryCanvasCtx("[GRUP] belum ada grup untuk dimasukkan");
    const dlg = document.createElement("div");
    dlg.id = "mc-move-group-back";
    dlg.style.cssText = "position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
    dlg.innerHTML = '<div class="mc-dialog" style="max-width:320px;width:100%"><h2>Masukkan ke grup</h2><label class="field">Pilih grup<select id="mc-move-grp"></select></label><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn" type="button" id="mc-move-cancel">Batal</button><button class="btn primary" type="button" id="mc-move-ok">Masukkan</button></div></div>';
    document.body.appendChild(dlg);
    const sel = dlg.querySelector("#mc-move-grp");
    groups.forEach((g, i) => { const o = document.createElement("option"); o.value = g.id || String(i); o.textContent = g.label || g.id || ("Grup " + (i+1)); sel.appendChild(o); });
    dlg.querySelector("#mc-move-cancel").addEventListener("click", () => dlg.remove());
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.remove(); });
    dlg.querySelector("#mc-move-ok").addEventListener("click", () => {
      const gid = sel.value;
      const g = groups.find(x => x.id === gid) || groups[Number(gid)] || groups[0];
      if (!g || !g.scene || !Array.isArray(g.scene.layers)) return dlg.remove();
      const snap = sceneSnapshot();
      const par = findParentArray(a);
      if (par) { const idx = par.indexOf(a); if (idx >= 0) par.splice(idx, 1); }
      g.scene.layers.push(a);
      pushUndo(snap), V = true;
      dlg.remove();
      primaryCanvasCtx("[GRUP] " + (a.label || a.id) + " dimasukkan ke grup");
      mcHandle21InContext().then(() => secondarySpanMs && secondarySpanMs.renderAt(H));
    });
  });
  document.body.appendChild(menu), ctxMenu = menu, setTimeout(() => {
    let once = ev => {
      if (ev && ev.target && ctxMenu && ctxMenu.contains(ev.target)) return;
      closeLayerCtx(), window.removeEventListener("pointerdown", once), window.removeEventListener("scroll", once, true), window.removeEventListener("contextmenu", once);
    };
    window.addEventListener("pointerdown", once), window.addEventListener("scroll", once, true), window.addEventListener("contextmenu", once);
  }, 0);
}
(function injectFeatureStyles() {
  if (document.getElementById("mc-feature-style")) return;
  const s = document.createElement("style");
  s.id = "mc-feature-style";
  s.textContent = `
.tl-track.tl-drop { outline: 2px dashed var(--accent); outline-offset: -2px; border-radius: 8px; box-shadow: inset 0 0 0 999px rgba(31,200,238,.08); }
.tl-ctx { position: fixed; z-index: 9999; background: var(--card); border: 1px solid var(--line2); border-radius: 10px; padding: 4px; box-shadow: 0 8px 24px rgba(0,0,0,.5); min-width: 200px; }
.tl-ctx button { display: block; width: 100%; text-align: left; background: none; border: 0; color: var(--text); padding: 8px 10px; border-radius: 6px; cursor: pointer; font-size: 13px; }
.tl-ctx button:hover { background: var(--card2); color: var(--accent); }
.tl-edge { position: absolute; top: 0; bottom: 0; width: 9px; cursor: col-resize; touch-action: none; z-index: 3; }
.tl-edge-l { left: 0; }
.tl-edge-r { right: 0; }
.tl-edge:hover, .tl-edge:active { background: rgba(31,200,238,.4); }
.tl-track.tl-reorder { outline: 2px dashed var(--accent); outline-offset: -2px; opacity: .92; box-shadow: 0 6px 18px rgba(0,0,0,.45); }
.tl-block { cursor: move; touch-action: none; }
.tl-label { cursor: grab; touch-action: none; }
.tl-label:active { cursor: grabbing; }`;
  document.head.appendChild(s);
})();
(function mcStyles() {
  const s = document.getElementById("mc-feature-style");
  if (!s) return;
  s.textContent += `
#mc-landing { position: fixed; inset: 0; z-index: 100000; background: linear-gradient(160deg,#090a0e,#121524 60%,#0b1418); display: flex; align-items: center; justify-content: center; }
.mc-card { text-align: center; padding: 36px; max-width: 420px; }
.mc-logo { font-size: 2.1rem; font-weight: 700; letter-spacing: .5px; background: linear-gradient(90deg,#1fc8ee,#a793ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.mc-sub { color: var(--muted); margin: 10px 0 26px; font-size: .9rem; }
.mc-btn { display: block; width: 100%; padding: 13px; border: 0; border-radius: 12px; font-weight: 700; font-size: 1rem; cursor: pointer; }
.mc-btn.primary { background: var(--accent); color: var(--accent-ink); }
#mc-dialog-back { position: fixed; inset: 0; z-index: 100001; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; padding: 16px; }
.mc-dialog { width: 100%; max-width: 460px; max-height: 88vh; overflow: auto; background: var(--panel); border: 1px solid var(--line2); border-radius: 16px; padding: 18px; }
.mc-dialog h2 { font-size: 1.05rem; margin-bottom: 14px; }
.mc-field { margin-bottom: 14px; }
.mc-field > label { display: block; font-size: .78rem; color: var(--muted); margin-bottom: 6px; }
.mc-row { display: flex; gap: 6px; align-items: center; }
.mc-row input[type="text"], .mc-row input[type="number"] { flex: 1; min-width: 0; background: var(--card); border: 1px solid var(--line2); border-radius: 9px; color: var(--text); padding: 9px 10px; }
.mc-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.mc-chip { padding: 7px 11px; border-radius: 9px; border: 1px solid var(--line2); background: var(--card); color: var(--text); font-size: .78rem; cursor: pointer; }
.mc-chip.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; font-weight: 700; }
.mc-sw { width: 34px; height: 34px; border-radius: 9px; border: 2px solid var(--line2); cursor: pointer; padding: 0; }
.mc-sw.on { border-color: #fff; outline: 2px solid var(--accent); }
.iconbtn { border: 1px solid var(--line2); background: var(--card); color: var(--text); border-radius: 9px; width: 36px; height: 36px; cursor: pointer; flex: none; }
.iconbtn.on { background: var(--accent); color: var(--accent-ink); border-color: transparent; }
.mc-sizeinfo { font-size: .8rem; color: var(--muted); margin-top: 8px; }
.mc-sizeinfo b { color: var(--text); }
#mc-add-menu { position: fixed; z-index: 9999; background: var(--panel); border: 1px solid var(--line2); border-radius: 14px; box-shadow: 0 12px 34px rgba(0,0,0,.5); padding: 10px; width: 330px; max-height: 72vh; overflow: auto; }
#mc-add-menu h4 { font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: 10px 2px 6px; }
.mc-shapes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.mc-shapes button { padding: 8px 3px; font-size: .68rem; }
.mc-items { display: flex; flex-direction: column; gap: 6px; }
.mc-items button { text-align: left; padding: 9px 10px; }
.mc-recent { margin-top: 22px; text-align: left; max-height: 32vh; overflow: auto; }
.mc-recent h4 { font-size: .72rem; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 0 0 8px; }
.mc-recent button { width: 100%; text-align: left; margin-bottom: 6px; }`;
})();
(function bindTimelineWheelZoom() {
  const wrap = document.getElementById("timeline-wrap");
  if (!wrap || wrap.__zoomWheel) return;
  wrap.__zoomWheel = true;
  wrap.addEventListener("wheel", e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    secondaryCursorPos(je * (e.deltaY < 0 ? 1.25 : 0.8), true);
  }, { passive: false });
})();
const MC_SHAPES = {
  ".circle": "Circle", ".rect": "Rectangle", ".plus": "Plus", ".arc": "Arc",
  ".triangle": "Triangle", ".pie": "Pie", ".poly": "Polygon", ".multifoil": "Multifoil",
  ".arrow": "Arrow", ".quad": "Quad", ".roundrect": "Rounded Rect", ".star": "Star",
  ".line": "Line", ".wideline": "Wide Line", ".callout.roundrect": "Callout",
  ".moon": "Moon", ".teardrop": "Teardrop", ".stamp": "Stamp", ".penta": "Pentagon"
};
function mcId() {
  return "om" + Math.random().toString(36).slice(2, 9);
}
function mcMeta() {
  const ctx = typeof secondaryLoopState === "function" ? secondaryLoopState() : null;
  const sc = ctx && ctx.scene || null;
  return {
    w: Math.round(sc && sc.width || val && val.width || 1080),
    h: Math.round(sc && sc.height || val && val.height || 1920),
    total: Math.round(sc && sc.totalTime || val && val.totalTime || 10000),
    fps: Math.round(sc && sc.fps || val && val.fps || 30)
  };
}
function mcCurrentLayers() {
  const ctx = typeof secondaryLoopState === "function" ? secondaryLoopState() : null;
  if (ctx && ctx.scene && Array.isArray(ctx.scene.layers)) return ctx.scene.layers;
  return val ? val.layers : [];
}
function mcCurrentScene() {
  const ctx = typeof secondaryLoopState === "function" ? secondaryLoopState() : null;
  return ctx && ctx.scene && Array.isArray(ctx.scene.layers) ? ctx.scene : val;
}
async function mcHandle21InContext() {
  const teSave = groupStack.slice(), ieSave = new Set(Ie);
  await primaryTargetRect();
  if (teSave.length) {
    groupStack = teSave, Ie = ieSave, primaryAlphaVal();
  }
}
function mcWalkScenes(sc, cb) {
  if (!sc) return;
  cb(sc);
  (sc.layers || []).forEach(l => {
    l.scene && mcWalkScenes(l.scene, cb);
    (l.children || []).forEach(ch => {
      ch.scene && mcWalkScenes(ch.scene, cb);
    });
  });
}
function mcTransformXml(cx, cy, scale) {
  return '<transform><location value="' + cx + ',' + cy + ',0" /><scale value="' + scale + ',' + scale + '" /><rotation value="0" /><opacity value="1" /></transform>';
}
function mcParseLayer(xml) {
  try {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    if (!doc.documentElement || doc.querySelector("parsererror")) return null;
    return primaryPassCount(doc.documentElement);
  } catch (e) {
    return null;
  }
}
async function mcAddLayer(layer, label) {
  if (!val) return primaryCanvasCtx("[EDIT] belum ada proyek");
  if (!layer) return primaryCanvasCtx("[EDIT] gagal membuat layer");
  const snap = sceneSnapshot();
  mcCurrentLayers().push(layer), pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] Tambah layer \"" + (layer.label || label || layer.id) + "\"" + (groupStack.length ? " (di dalam grup)" : ""));
  await mcHandle21InContext();
  return layer;
}
function mcAddShape(key) {
  const m = mcMeta(), s = Math.round(Math.min(m.w, m.h) * 0.6), label = MC_SHAPES[key] || key;
  const xml = '<shape id="' + mcId() + '" label="' + label + '" startTime="0" endTime="' + m.total + '" fillType="color" s="' + key + '"><property name="size" type="vec2" value="' + s + ',' + s + '" /><fillColor value="#ff3366ff" />' + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</shape>';
  return mcAddLayer(mcParseLayer(xml), label);
}
function mcAddText() {
  const m = mcMeta();
  const xml = '<text id="' + mcId() + '" label="Teks" startTime="0" endTime="' + m.total + '" size="' + Math.round(Math.min(m.w, m.h) * 0.12) + '" align="center"><content>Teks</content><fillColor value="#ffffffff" />' + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</text>';
  return mcAddLayer(mcParseLayer(xml), "Teks");
}
function mcAddSimple(tag, label, child) {
  const m = mcMeta();
  const xml = '<' + tag + ' id="' + mcId() + '" label="' + label + '" startTime="0" endTime="' + m.total + '">' + (child || '') + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</' + tag + '>';
  return mcAddLayer(mcParseLayer(xml), label);
}
function mcAddCamera() {
  const m = mcMeta();
  const fov = 60;
  const wh = secondarySpanMs && secondarySpanMs.workHeight ? secondarySpanMs.workHeight : m.h;
  const secondaryRateVal = wh / m.h;
  const Z = +(wh / (2 * Math.tan(fov * Math.PI / 360))).toFixed(2);
  const X = +(m.w / 2 * secondaryRateVal).toFixed(2);
  const Y = +(m.h / 2 * secondaryRateVal).toFixed(2);
  const xml = '<camera id="' + mcId() + '" label="Kamera" type="perspective" startTime="0" endTime="' + m.total + '"><fov value="' + fov + '" /><transform><location value="' + X + ',' + Y + ',' + Z + '" /><scale value="1,1" /><rotation value="0" /></transform><focus-blur enabled="false"><distance value="' + Z + '" /><depth-of-field value="100" /><strength value="0.5" /></focus-blur><fog enabled="false"><color value="#ffffffff" /><near-z value="0" /><far-z value="' + Math.round(Z * 1.5) + '" /></fog></camera>';
  const layer = mcParseLayer(xml);
  if (!layer) return mcAddLayer(layer, "Kamera");
  layer.fillType = "none";
  layer.opaque = false;
  layer.cameraType = "perspective";
  layer.fov = 60;
  layer.cameraZoom = parseFloat(Z) || 500;
  layer.focusBlur = { enabled: false, distance: parseFloat(Z) || 500, depthOfField: 100, strength: 0.5 };
  layer.fog = { enabled: false, color: [1, 1, 1, 1], nearZ: 0, farZ: Math.round((parseFloat(Z) || 500) * 1.5) };
  return mcAddLayer(layer, "Kamera");
}
function mcAddNull() {
  return mcAddSimple("nullobj", "Objek Null");
}
function mcAddGroup() {
  const m = mcMeta();
  const inner = '<scene title="Grup" width="' + m.w + '" height="' + m.h + '" exportWidth="' + m.w + '" exportHeight="' + m.h + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + m.total + '" fps="' + m.fps + '"></scene>';
  return mcAddSimple("embedScene", "Grup", inner);
}
async function mcAddMediaFile(file) {
  if (!val) return;
  const m = mcMeta(), isVid = /^video\//.test(file.type || '');
  const uri = "am:user:" + Date.now() + ":" + Math.floor(Math.random() * 1e5);
  const up = await mcUploadFile(file);
  const srcUrl = up ? up.url : URL.createObjectURL(file);
  if (up) mcUploads.push({
    uri,
    name: file.name,
    file: up.name,
    url: up.url
  });
  Et.set(file.name, {
    name: file.name,
    src: srcUrl
  }), ce.push(Et.get(file.name)), ke.includes(file.name) || ke.push(file.name), Y.set(uri, file.name), val.media.push({
    uri,
    type: file.type || "image/png",
    filename: file.name,
    title: file.name,
    duration: 0,
    width: 0,
    height: 0,
    orientation: 0
  });
  const s = Math.round(Math.min(m.w, m.h) * 0.7);
  const xml = '<shape id="' + mcId() + '" label="' + file.name + '" startTime="0" endTime="' + m.total + '" fillType="media" fillImage="' + uri + '" mediaFillMode="' + (isVid ? "fit" : "fill") + '" s=".rect"><property name="size" type="vec2" value="' + s + ',' + s + '" />' + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</shape>';
  const layer = mcParseLayer(xml);
  if (!layer) return primaryCanvasCtx("[EDIT] gagal membuat layer media");
  try {
    await heightPx(file.name);
  } catch {}
  await mcAddLayer(layer, file.name);
}
async function mcAddAudioFile(file) {
  if (!val) return;
  const m = mcMeta(), src = URL.createObjectURL(file);
  const layer = mcParseLayer('<audio id="' + mcId() + '" label="' + file.name + '" startTime="0" endTime="' + m.total + '" src="' + src + '" />');
  if (!layer) return primaryCanvasCtx("[EDIT] gagal menambah audio");
  const sc = mcCurrentScene();
  if (!Array.isArray(sc.audio)) sc.audio = [];
  const snap = sceneSnapshot();
  const entry = {
    id: layer.id,
    label: file.name,
    src: src,
    startTime: 0,
    endTime: m.total,
    inTime: 0,
    outTime: 0
  };
  mcCurrentLayers().push(layer), sc.audio.push(entry), sc !== val && val.audio.push({ ...entry }), pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] Tambah audio \"" + file.name + "\"" + (groupStack.length ? " (di dalam grup)" : ""));
  await mcHandle21InContext();
  mcUploadFile(file).then(up => {
    if (!up) return;
    mcUploads.push({
      kind: "audio",
      layerId: layer.id,
      name: file.name,
      file: up.name,
      url: up.url
    });
    mcWalkScenes(val, s => {
      (s.layers || []).forEach(l => {
        if (l.id === layer.id) l.src = up.url;
      });
      (s.audio || []).forEach(e => {
        if (e.id === layer.id) e.src = up.url;
      });
    }), mcScheduleSave();
  }).catch(() => {});
}
async function mcAddElementFile(file) {
  try {
    const text = await file.text();
    const doc = new DOMParser().parseFromString(text, "text/xml");
    if (!doc.documentElement || doc.querySelector("parsererror")) throw new Error("XML tidak valid");
    const sc = handle(doc.documentElement);
    const m = mcMeta();
    const wrapper = mcParseLayer('<embedScene id="' + mcId() + '" label="' + (sc.title || file.name) + '" startTime="0" endTime="' + m.total + '">' + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</embedScene>');
    if (!wrapper) throw new Error("gagal memuat elemen");
    wrapper.scene = sc, await mcAddLayer(wrapper, sc.title || file.name);
  } catch (e) {
    primaryCanvasCtx("[EDIT] Elemen gagal: " + e.message);
  }
}
let mcAddMenu = null;
function mcCloseAddMenu() {
  mcAddMenu && (mcAddMenu.remove(), mcAddMenu = null);
}
function mcPickInput(cls, accept, cb) {
  let inp = document.querySelector("input.mc-" + cls);
  if (!inp) {
    inp = document.createElement("input");
    inp.type = "file", inp.accept = accept, inp.className = "mc-" + cls, inp.style.display = "none";
    document.body.appendChild(inp);
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      inp.value = "";
      if (f) cb(f);
    });
  }
  inp.click();
}
function mcOpenAddMenu(btn) {
  mcCloseAddMenu();
  const menu = document.createElement("div");
  menu.id = "mc-add-menu";
  menu.innerHTML = '<h4>Bentuk</h4><div class="mc-shapes"></div><h4>Lapisan</h4><div class="mc-items"></div>';
  const shapes = menu.querySelector(".mc-shapes");
  Object.keys(MC_SHAPES).forEach(key => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = MC_SHAPES[key];
    b.addEventListener("click", () => {
      mcCloseAddMenu(), mcAddShape(key);
    });
    shapes.appendChild(b);
  });
  const items = menu.querySelector(".mc-items");
  const item = (label, fn) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = label;
    b.addEventListener("click", () => {
      mcCloseAddMenu(), fn();
    });
    items.appendChild(b);
  };
  item("Teks", () => mcAddText());
  item("Media (Gambar / Video)", () => mcPickInput("media", "image/*,video/*", f => mcAddMediaFile(f)));
  item("Audio / Musik", () => mcPickInput("audio", "audio/*", f => mcAddAudioFile(f)));
  item("Kamera", () => mcAddCamera());
  item("Null Object", () => mcAddNull());
  item("Grup Kosong", () => mcAddGroup());
  item("Elemen / Proyek (XML)", () => mcPickInput("elem", ".xml,text/xml", f => mcAddElementFile(f)));
  document.body.appendChild(menu);
  const r = btn.getBoundingClientRect();
  menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 344)) + 'px';
  menu.style.top = Math.max(4, Math.min(r.bottom + 6, innerHeight - 430)) + 'px';
  mcAddMenu = menu;
  setTimeout(() => {
    const once = e => {
      if (e && e.target && menu.contains(e.target)) return;
      mcCloseAddMenu(), window.removeEventListener("pointerdown", once);
    };
    window.addEventListener("pointerdown", once);
  }, 0);
}
window.mcInitAddButton = function mcInitAddButton() {
  const bar = document.querySelector("#pane-layer .tl-toolbar");
  if (!bar || document.getElementById("mc-add")) return;
  const b = document.createElement("button");
  b.id = "mc-add", b.type = "button", b.className = "btn sm", b.textContent = "＋ Tambah";
  b.addEventListener("click", e => {
    e.stopPropagation(), mcOpenAddMenu(b);
  });
  const count = bar.querySelector("#layers-count");
  count && count.parentNode ? count.parentNode.insertBefore(b, count.nextSibling) : bar.insertBefore(b, bar.firstChild);
}

const MC_RATIOS = {
  "16:9": [16, 9],
  "9:16": [9, 16],
  "4:5": [4, 5],
  "1:1": [1, 1],
  "4:3": [4, 3]
};
const MC_RES = [[1440, "1440p QHD"], [1080, "1080p FHD"], [720, "720p HD"], [540, "540p SD"], [360, "360p"], [270, "270p"], [180, "180p"]];
const MC_FPS = [12, 15, 18, 20, 24, 25, 30, 48, 60, 90, 120];
const MC_BGS = [["Hitam", "#ff000000", "#000000"], ["Putih", "#ffffffff", "#ffffff"], ["Abu Muda", "#ffb3b3b3", "#b3b3b3"], ["Hijau", "#ff00d62f", "#00d62f"], ["Biru", "#ff2979ff", "#2979ff"]];
function mcEven(n) {
  n = Math.max(2, Math.round(n));
  return n % 2 ? n + 1 : n;
}
function mcSizeFromRatio(ratioKey, resN) {
  const rr = MC_RATIOS[ratioKey] || [16, 9];
  return rr[0] >= rr[1] ? {
    w: mcEven(resN * rr[0] / rr[1]),
    h: mcEven(resN)
  } : {
    w: mcEven(resN),
    h: mcEven(resN * rr[1] / rr[0])
  };
}
function mcProjectXml(cfg) {
  return '<?xml version=\'1.0\' encoding=\'UTF-8\' ?><scene title="' + cfg.name + '" width="' + cfg.w + '" height="' + cfg.h + '" exportWidth="' + cfg.w + '" exportHeight="' + cfg.h + '" precompose="dynamicResolution" bgcolor="' + cfg.bg + '" totalTime="10000" fps="' + cfg.fps + '" modifiedTime="' + Date.now() + '" amver="1028425" ffver="106" am="com.motioncraft.motion/5.0.273.1028425" amplatform="android" retime="freeze" retimeAdaptFPS="false"></scene>';
}
function showOmProjectDialog() {
  if (document.getElementById("mc-dialog-back")) return;
  const st = {
    name: "Proyek Baru",
    ratio: "9:16",
    res: 1080,
    custom: false,
    w: 1080,
    h: 1920,
    lock: true,
    fps: 30,
    bg: 0
  };
  const back = document.createElement("div");
  back.id = "mc-dialog-back";
  back.innerHTML = `
    <div class="mc-dialog">
      <h2>Buat Proyek</h2>
      <div class="mc-field"><label>Nama Proyek</label>
        <div class="mc-row"><input type="text" id="mc-name" value="Proyek Baru" /><button class="iconbtn" type="button" id="mc-name-x" aria-label="Bersihkan">✕</button></div>
      </div>
      <div class="mc-field"><label>Aspect Ratio</label><div class="mc-chips" id="mc-aspect"></div></div>
      <div class="mc-field"><label>Resolusi</label><div class="mc-chips" id="mc-res"></div></div>
      <div class="mc-field" id="mc-customrow" style="display:none"><label>Custom Resolution</label>
        <div class="mc-row">
          <input type="number" id="mc-w" min="16" max="7680" step="2" value="1080" aria-label="Width" />
          <button class="iconbtn" type="button" id="mc-lock" title="Kunci rasio">🔗</button>
          <input type="number" id="mc-h" min="16" max="7680" step="2" value="1920" aria-label="Height" />
        </div>
        <div class="mc-sizeinfo">Komposisi: <b id="mc-size">1080 × 1920</b></div>
      </div>
      <div class="mc-field"><label>Frame Rate</label><div class="mc-chips" id="mc-fps"></div></div>
      <div class="mc-field"><label>Latar Belakang</label><div class="mc-row" id="mc-bg"></div></div>
      <button class="mc-btn primary" type="button" id="mc-create">BUAT PROYEK</button>
      <button class="mc-btn" type="button" id="mc-cancel" style="margin-top:8px;background:var(--card);color:var(--text);border:1px solid var(--line2)">Batal</button>
    </div>`;
  document.body.appendChild(back);
  const $ = sel => back.querySelector(sel);
  const render = () => {
    back.querySelectorAll("#mc-aspect .mc-chip").forEach(c => c.classList.toggle("on", c.dataset.k === (st.custom ? "custom" : st.ratio)));
    back.querySelectorAll("#mc-res .mc-chip").forEach(c => c.classList.toggle("on", Number(c.dataset.k) === st.res));
    back.querySelectorAll("#mc-fps .mc-chip").forEach(c => c.classList.toggle("on", Number(c.dataset.k) === st.fps));
    back.querySelectorAll("#mc-bg .mc-sw").forEach((c, i) => c.classList.toggle("on", i === st.bg));
    $("#mc-customrow").style.display = st.custom || st.res === 0 ? "" : "none";
    $("#mc-lock").classList.toggle("on", st.lock);
    $("#mc-w").value = st.w, $("#mc-h").value = st.h;
    const sizeEl = $("#mc-size");
    if (sizeEl) sizeEl.textContent = st.w + " × " + st.h;
  };
  const aspectBox = $("#mc-aspect");
  Object.keys(MC_RATIOS).forEach(k => {
    const b = document.createElement("button");
    b.type = "button", b.className = "mc-chip", b.dataset.k = k, b.textContent = k;
    b.addEventListener("click", () => {
      st.ratio = k, st.custom = false;
      if (st.res !== 0) {
        const sz = mcSizeFromRatio(k, st.res);
        st.w = sz.w, st.h = sz.h;
      }
      render();
    });
    aspectBox.appendChild(b);
  });
  const customBtn = document.createElement("button");
  customBtn.type = "button", customBtn.className = "mc-chip", customBtn.dataset.k = "custom", customBtn.textContent = "✎ Custom";
  customBtn.addEventListener("click", () => {
    st.custom = true, st.res = 0, render();
  });
  aspectBox.appendChild(customBtn);
  const resBox = $("#mc-res");
  MC_RES.forEach(([n, label]) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "mc-chip", b.dataset.k = String(n), b.textContent = label;
    b.addEventListener("click", () => {
      st.res = n, st.custom = false;
      const sz = mcSizeFromRatio(st.ratio, n);
      st.w = sz.w, st.h = sz.h, render();
    });
    resBox.appendChild(b);
  });
  const resCustom = document.createElement("button");
  resCustom.type = "button", resCustom.className = "mc-chip", resCustom.dataset.k = "0", resCustom.textContent = "Custom";
  resCustom.addEventListener("click", () => {
    st.custom = true, st.res = 0, render();
  });
  resBox.appendChild(resCustom);
  $("#mc-w").addEventListener("input", e => {
    let w = mcEven(Number(e.target.value) || 0);
    st.w = w;
    if (st.lock) st.h = st.res === 0 && st.custom ? mcEven(w * (st.h / Math.max(1, st.w || 1)) || w) : mcEven(w * (MC_RATIOS[st.ratio] ? MC_RATIOS[st.ratio][1] / MC_RATIOS[st.ratio][0] : 1));
    render();
  });
  $("#mc-h").addEventListener("input", e => {
    let h = mcEven(Number(e.target.value) || 0);
    st.h = h;
    if (st.lock) st.w = mcEven(h * (MC_RATIOS[st.ratio] ? MC_RATIOS[st.ratio][0] / MC_RATIOS[st.ratio][1] : (st.w / Math.max(1, st.h))));
    render();
  });
  $("#mc-lock").addEventListener("click", () => {
    st.lock = !st.lock, render();
  });
  const fpsBox = $("#mc-fps");
  MC_FPS.forEach(f => {
    const b = document.createElement("button");
    b.type = "button", b.className = "mc-chip", b.dataset.k = String(f), b.textContent = f + " fps";
    b.addEventListener("click", () => {
      st.fps = f, render();
    });
    fpsBox.appendChild(b);
  });
  const bgBox = $("#mc-bg");
  MC_BGS.forEach(([, , hex], i) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "mc-sw", b.style.background = hex, b.title = MC_BGS[i][0];
    b.addEventListener("click", () => {
      st.bg = i, render();
    });
    bgBox.appendChild(b);
  });
  $("#mc-name-x").addEventListener("click", () => {
    $("#mc-name").value = "";
    $("#mc-name").focus();
  });
  const close = () => back.remove();
  $("#mc-cancel").addEventListener("click", close);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) close();
  });
  $("#mc-create").addEventListener("click", async () => {
    const cfg = {
      name: ($("#mc-name").value || "").trim() || "Proyek Baru",
      w: st.res !== 0 && !st.custom ? mcSizeFromRatio(st.ratio, st.res).w : st.w,
      h: st.res !== 0 && !st.custom ? mcSizeFromRatio(st.ratio, st.res).h : st.h,
      fps: st.fps,
      bg: MC_BGS[st.bg][1]
    };
    const xml = mcProjectXml(cfg);
    const file = new File([xml], cfg.name + ".xml", {
      type: "text/xml"
    });
    try {
      mcProjectId = mcNewId(), mcUploads = [], history.replaceState({}, "", "/proyek/" + mcProjectId);
      await window.MC.loadPreset(file);
      close();
      const land = document.getElementById("mc-landing");
      land && land.remove();
      primaryCanvasCtx("[PROYEK] Dibuat: " + cfg.name + " (" + cfg.w + "×" + cfg.h + " @ " + cfg.fps + "fps) — id " + mcProjectId);
      await mcSaveProject();
    } catch (e) {
      primaryCanvasCtx("[PROYEK] Gagal: " + e.message);
    }
  });
  render();
}
function showMcLanding() {
  const home = document.getElementById("mc-home-screen");
  const root = document.getElementById("mc-mobile-root");
  if (home) {
    if (root) root.style.display = "none";
    home.classList.remove("hidden");
    if (history.replaceState && location.pathname !== "/") {
      history.replaceState({}, "", "/");
    }
    return;
  }
}
async function mcFillRecent(wrap) {
  try {
    const r = await fetch("/api/projects");
    if (!r.ok) return;
    const data = await r.json(), list = data.projects || [];
    if (!list.length) return;
    const box = document.createElement("div");
    box.className = "mc-recent";
    box.innerHTML = "<h4>Proyek terakhir (" + list.length + ")</h4>";
    list.slice(0, 8).forEach(p => {
      const b = document.createElement("button");
      b.type = "button", b.className = "btn sm", b.textContent = (p.hasPassword ? "🔒 " : "") + (p.name || p.id);
      b.addEventListener("click", () => {
        location.href = "/proyek/" + p.id;
      });
      box.appendChild(b);
    });
    const card = wrap.querySelector(".mc-card");
    card && card.appendChild(box);
  } catch (e) {}
}

var mcProjectId = null,
  mcUploads = [],
  mcSaveTimer = null;
function mcNewId() {
  const a = "ABCDEFghijklmnopqrstuvwxyz0123456789";
  const b = new Uint8Array(22);
  crypto.getRandomValues(b);
  let s = "";
  for (let i = 0; i < b.length; i++) s += a[b[i] % a.length];
  return s;
}
function mcEnsureId() {
  if (mcProjectId) return mcProjectId;
  mcProjectId = mcNewId(), history.replaceState({}, "", "/proyek/" + mcProjectId);
  primaryCanvasCtx("[PROYEK] id baru: " + mcProjectId);
  return mcProjectId;
}
function mcPass() {
  try {
    return sessionStorage.getItem("mc_pass_" + mcProjectId) || "";
  } catch (e) {
    return "";
  }
}
function mcScheduleSave() {
  if (!val) return;
  clearTimeout(mcSaveTimer);
  mcSaveTimer = setTimeout(mcSaveProject, 3000);
}
async function mcSaveProject() {
  if (!val) return;
  mcEnsureId();
  try {
    const xml = mcSerializeScene();
    const headers = {
      "content-type": "application/json"
    };
    if (mcPass()) headers["x-mc-pass"] = mcPass();
    const view = document.getElementById("view");
    let thumb = null;
    if (view && typeof view.toDataURL === "function") {
      try {
        thumb = view.toDataURL("image/webp", 0.5);
      } catch (e) {}
    }
    const r = await fetch("/api/project/" + mcProjectId, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: val.title || "Proyek Baru",
        xml,
        width: val.width || 720,
        height: val.height || 1280,
        fps: val.fps || 30,
        thumb,
        uploads: mcUploads
      })
    });
    if (r.ok) primaryCanvasCtx("[SIMPAN] proyek tersimpan (" + new Date().toLocaleTimeString() + ")");
    else primaryCanvasCtx("[SIMPAN] gagal HTTP " + r.status);
  } catch (e) {
    primaryCanvasCtx("[SIMPAN] " + e.message);
  }
}
async function mcUploadFile(file, customName) {
  if (!file) return null;
  try {
    const id = mcEnsureId();
    const upName = customName || file.name;
    const r = await fetch("/api/project/" + id + "/upload?name=" + encodeURIComponent(upName), {
      method: "POST",
      body: file
    });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}
function mcExtendTotal(ms) {
  if (!val || !(ms > 0)) return;
  const cur = val.totalTime || 0;
  if (ms <= cur) return;
  const nt = Math.ceil(ms / 1000) * 1000;
  val.totalTime = nt;
  try {
    Ee.max = String(nt);
  } catch (e) {}
  try {
    Ba && (Ba.textContent = val.title + " - " + (val.layers ? val.layers.length : 0) + " layer - " + (nt / 1000).toFixed(1) + "s");
  } catch (e) {}
  primaryCanvasCtx("[PROYEK] Durasi timeline diperpanjang → " + (nt / 1000).toFixed(1) + "s");
  mcScheduleSave();
}

function e2a(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function mcHexFrom(c) {
  const to = v => Math.round(Math.max(0, Math.min(1, v == null ? 1 : v)) * 255).toString(16).padStart(2, "0");
  if (typeof c === "string") return c;
  if (!c) return "#ff000000";
  return "#" + to(c[3]) + to(c[0]) + to(c[1]) + to(c[2]);
}
function mcKfs(k) {
  return (k && k.kfs || []).map(f => `<kf t="${f.t}" v="${(f.v || []).join(',')}"${f.e ? ` e="${e2a(f.e)}"` : ""}/>`).join("");
}
function mcKeyable(tag, key) {
  if (!key || !key.value && !(key.kfs || []).length) return "";
  const inner = mcKfs(key);
  const val = (key.value || []).join(",");
  return inner ? `<${tag} value="${val}">${inner}</${tag}>` : `<${tag} value="${val}" />`;
}
function mcProp(name, dataType, data) {
  const ch = data.channel || data;
  let val;
  if (dataType === "color") val = mcHexFrom(ch.value);
  else if (dataType === "bool" || dataType === "switch") val = (ch.value && ch.value[0]) ? "true" : "false";
  else val = (ch.value || []).join(",");
  const inner = mcKfs(ch);
  return inner ? `<property name="${e2a(name)}" type="${e2a(dataType || "float")}" value="${val}">${inner}</property>` : `<property name="${e2a(name)}" type="${e2a(dataType || "float")}" value="${val}" />`;
}
function mcEffectXml(e) {
  const props = (e.params || []).map(p => mcProp(p.id, p.dataType, p.channel ? {
    dataType: p.dataType,
    channel: p.channel
  } : p)).join("");
  return `<effect id="${e2a(e.id)}" locallyApplied="${e.locallyApplied !== false}"${e.hidden ? ' hidden="true"' : ""}>${props}</effect>`;
}
function mcPatchSourceXml(layer) {
  let xml = layer.sourceXml || "";
  if (!xml) return "";
  xml = xml.replace(/\sstartTime="[^"]*"/, ` startTime="${layer.startTime || 0}"`);
  xml = xml.replace(/\sendTime="[^"]*"/, ` endTime="${layer.endTime || 0}"`);
  if (layer.label != null && /\slabel="[^"]*"/.test(xml)) xml = xml.replace(/\slabel="[^"]*"/, ` label="${e2a(layer.label)}"`);
  if (layer.fillType) {
    if (/\sfillType="[^"]*"/.test(xml)) xml = xml.replace(/\sfillType="[^"]*"/, ` fillType="${e2a(layer.fillType)}"`);
  }
  if (layer.fillImage) {
    if (/\sfillImage="[^"]*"/.test(xml)) xml = xml.replace(/\sfillImage="[^"]*"/, ` fillImage="${e2a(layer.fillImage)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 fillImage="${e2a(layer.fillImage)}"`);
  }
  if (layer.fillVideo) {
    if (/\sfillVideo="[^"]*"/.test(xml)) xml = xml.replace(/\sfillVideo="[^"]*"/, ` fillVideo="${e2a(layer.fillVideo)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 fillVideo="${e2a(layer.fillVideo)}"`);
  }
  if (layer.hidden) xml = /\shidden=/.test(xml) ? xml.replace(/\shidden="[^"]*"/, ' hidden="true"') : xml.replace(/^<([a-zA-Z]+)/, `<$1 hidden="true"`);
  if (layer.parentId) {
    if (/\sparent="[^"]*"/.test(xml)) xml = xml.replace(/\sparent="[^"]*"/, ` parent="${e2a(layer.parentId)}"`);
    else xml = xml.replace(/^<([a-zA-Z]+)/, `<$1 parent="${e2a(layer.parentId)}"`);
  } else {
    xml = xml.replace(/\sparent="[^"]*"/, '');
  }
  return xml;
}
function mcTransformXmlObj(tr) {
  if (!tr) return "";
  let out = "<transform>";
  out += mcKeyable("location", tr.location), out += mcKeyable("scale", tr.scale), out += mcKeyable("rotation", tr.rotation), out += mcKeyable("opacity", tr.opacity);
  if (tr.pivot && (tr.pivot.value && (tr.pivot.value[0] || tr.pivot.value[1]) || (tr.pivot.kfs || []).length)) out += mcKeyable("pivot", tr.pivot);
  if (tr.skew && (tr.skew.value && (tr.skew.value[0] || tr.skew.value[1]) || (tr.skew.kfs || []).length)) out += mcKeyable("skew", tr.skew);
  return out + "</transform>";
}
function mcLayerXml(layer) {
  if (!layer) return "";
  if ((layer.path || layer.pathStroke || (layer.strokes && layer.strokes.length)) && layer.sourceXml) return mcPatchSourceXml(layer);
  const tag = layer.tag || "shape";
  let attrs = ` id="${e2a(layer.id || mcId())}" label="${e2a(layer.label || '')}" startTime="${layer.startTime || 0}" endTime="${layer.endTime || 0}"`;
  if (layer.inTime) attrs += ` inTime="${layer.inTime}"`;
  if (layer.outTime) attrs += ` outTime="${layer.outTime}"`;
  if (layer.hidden) attrs += ' hidden="true"';
  if (layer.blendMode && layer.blendMode !== "normal") attrs += ` blending="${e2a(layer.blendMode)}"`;
  if (layer.speed && layer.speed !== 1) attrs += ` speed="${layer.speed}"`;
  if (layer.parentId) attrs += ` parent="${e2a(layer.parentId)}"`;
  if (tag === "shape") {
    if (layer.shapeType) attrs += ` s="${e2a(layer.shapeType)}"`;
    if (layer.fillType) attrs += ` fillType="${e2a(layer.fillType)}"`;
    if (layer.mediaFillMode && layer.fillType === "media") attrs += ` mediaFillMode="${e2a(layer.mediaFillMode)}"`;
    if (layer.fillType === "media") {
      if (layer.fillImage) attrs += ` fillImage="${e2a(layer.fillImage)}"`;
      if (layer.fillVideo) attrs += ` fillVideo="${e2a(layer.fillVideo)}"`;
    }
  }
  if (tag === "text") {
    if (layer.font) attrs += ` font="${e2a(layer.font)}"`;
    if (layer.fontSize) attrs += ` size="${layer.fontSize}"`;
    if (layer.align && layer.align !== "center") attrs += ` align="${e2a(layer.align)}"`;
    if (layer.wrapWidth) attrs += ` wrapWidth="${layer.wrapWidth}"`;
    if (layer.letterSpacing) attrs += ` letterSpacing="${layer.letterSpacing}"`;
    if (layer.lineSpacing && layer.lineSpacing !== 1) attrs += ` lineSpacing="${layer.lineSpacing}"`;
  }
  if (tag === "audio" && layer.src) attrs += ` src="${e2a(layer.src)}"`;
  if (tag === "camera") {
    attrs += ` type="${e2a(layer.cameraType || 'perspective')}"`;
  }
  let kids = mcTransformXmlObj(layer.transform);
  if ((tag === "shape" || tag === "text") && layer.fillType !== "media" && layer.fillColor) kids += `<fillColor value="${mcHexFrom(layer.fillColor)}" />`;
  if (tag === "shape" && layer.fillType === "gradient" && layer.gradient) {
    const g = layer.gradient;
    const sStr = (g.start || [0, 0]).join(",");
    const eStr = (g.end || [1, 0]).join(",");
    kids += `<gradient type="${e2a(g.type || 'linear')}" start="${sStr}" end="${eStr}" startColor="${mcHexFrom(g.startColor)}" endColor="${mcHexFrom(g.endColor)}">`;
    if (g.stops && g.stops.length) {
      for (const st of g.stops) {
        kids += `<stop t="${st.t}" color="${mcHexFrom(st.color)}" />`;
      }
    }
    kids += `</gradient>`;
  }
  if (tag === "shape" && layer.size) kids += mcProp("size", "vec2", {
    dataType: "vec2",
    channel: layer.size
  });
  if (layer.shapeProps) {
    for (const [name, data] of Object.entries(layer.shapeProps)) {
      if (name === "size" || name === "blendMode" || name === "blending" || !data) continue;
      const dt = data.dataType || (name === "cornerRadius" || name === "startAngle" || name === "endAngle" ? "float" : "float");
      kids += mcProp(name, dt, data);
    }
  }
  if (tag === "text" || layer.textContent) kids += `<content>${e2a(layer.textContent || '')}</content>`;
  if (layer.gain && (layer.gain.value && layer.gain.value[0] !== 1 || (layer.gain.kfs || []).length)) kids += mcKeyable("gain", layer.gain);
  if (tag === "camera") {
    if (layer.fov > 0) kids += `<fov value="${layer.fov}" />`;
    if (layer.focusBlur) {
      const fb = layer.focusBlur;
      kids += `<focus-blur enabled="${fb.enabled ? 'true' : 'false'}"><distance value="${fb.distance != null ? fb.distance : 500}" /><depth-of-field value="${fb.depthOfField != null ? fb.depthOfField : 100}" /><strength value="${fb.strength != null ? fb.strength : 0.5}" /></focus-blur>`;
    }
    if (layer.fog) {
      const fg = layer.fog;
      const cHex = fg.color ? mcHexFrom(fg.color) : "#ffffffff";
      kids += `<fog enabled="${fg.enabled ? 'true' : 'false'}"><color value="${cHex}" /><near-z value="${fg.nearZ != null ? fg.nearZ : 0}" /><far-z value="${fg.farZ != null ? fg.farZ : 500}" /></fog>`;
    }
  } else if (layer.fov > 0) kids += `<fov value="${layer.fov}" />`;
  if (layer.border) kids += `<border direction="${e2a(layer.border.direction || 'outside')}"><color value="${mcHexFrom(layer.border.color)}"/><size value="${layer.border.size || 0}" /></border>`;
  if (layer.shadow) kids += `<shadow ${layer.shadow.enabled === false ? 'enabled="false"' : ""} direction="${e2a(layer.shadow.direction || 'outside')}"><color value="${mcHexFrom(layer.shadow.color)}"/><size value="${layer.shadow.size || 0}"/><offset value="${(layer.shadow.offset || [0, 0]).join(",")}" /></shadow>`;
  if (layer.path && layer.path.commands) {
    const dStr = layer.path.commands.map(c => c.join(' ')).join(' ');
    kids += `<path d="${e2a(dStr)}" />`;
  }
  if (layer.pathStroke) {
    kids += `<path-stroke enabled="${layer.pathStroke.enabled !== false}" direction="${e2a(layer.pathStroke.direction || 'centered')}" cap="${e2a(layer.pathStroke.cap || 'round')}"><color value="${mcHexFrom(layer.pathStroke.color)}"/><size value="${layer.pathStroke.size || 0}"/></path-stroke>`;
  }
  if (layer.strokes && layer.strokes.length) {
    for (const s of layer.strokes) {
      const pts = (s.points || []).map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)},${(p[2] != null ? p[2] : 1).toFixed(2)}`).join(';');
      kids += `<stroke color="${mcHexFrom(s.color)}" width="${s.width || 0}" type="${e2a(s.type || 'pen')}" points="${pts}" />`;
    }
  }
  (layer.effects || []).forEach(e => {
    kids += mcEffectXml(e);
  });
  if (layer.scene) kids += mcSceneXmlInner(layer.scene);
  (layer.children || []).forEach(c => {
    kids += mcLayerXml(c);
  });
  const voidTags = ["nullobj", "camera", "audio"];
  if (!kids) return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${kids}</${tag}>`;
}
function mcSceneXmlInner(sc) {
  const bg = mcHexFrom(sc.bgcolor);
  let x = `<scene title="${e2a(sc.title || '')}" width="${sc.width || 1080}" height="${sc.height || 1920}" exportWidth="${sc.exportWidth || sc.width || 1080}" exportHeight="${sc.exportHeight || sc.height || 1920}"${sc.precompose ? ` precompose="${e2a(sc.precompose)}"` : ""} bgcolor="${bg}" totalTime="${sc.totalTime || 10000}" fps="${sc.fps || 30}" modifiedTime="${Date.now()}" amver="1028425" ffver="106" am="com.motioncraft.motion/5.0.273.1028425" amplatform="android" retime="freeze" retimeAdaptFPS="false">`;
  const mediaMap = new Map();
  (sc.media || []).forEach(m => m.uri && mediaMap.set(m.uri, m));
  (typeof mcUploads !== "undefined" && mcUploads || []).forEach(u => {
    if (u.uri && !mediaMap.has(u.uri)) {
      mediaMap.set(u.uri, { uri: u.uri, filename: u.name, title: u.name, type: "image/png" });
    }
  });
  for (const m of mediaMap.values()) {
    x += `<media uri="${e2a(m.uri)}" type="${e2a(m.type || '')}" filename="${e2a(m.filename || '')}" title="${e2a(m.title || '')}" duration="${m.duration || 0}" width="${m.width || 0}" height="${m.height || 0}" orientation="${m.orientation || 0}" />`;
  }
  (sc.bookmarks || []).forEach(t => {
    x += `<bookmark t="${t}" />`;
  });
  (sc.layers || []).forEach(l => {
    x += mcLayerXml(l);
  });
  return x + "</scene>";
}
function mcSerializeScene() {
  return '<?xml version=\'1.0\' encoding=\'UTF-8\' ?>' + mcSceneXmlInner(val);
}
function mcRestoreMediaUploads(list) {
  (list || []).forEach(u => {
    if (u.uri && u.name && u.url) {
      Et.set(u.name, {
        name: u.name,
        src: u.url
      }), ce.push(Et.get(u.name)), ke.includes(u.name) || ke.push(u.name), Y.set(u.uri, u.name);
    }
  });
}
function mcRewriteAudioSrcs(list) {
  const aud = (list || []).filter(u => u.kind === "audio" && u.url);
  if (!aud.length || !val) return false;
  mcWalkScenes(val, sc => {
    (sc.layers || []).forEach(l => {
      const u = aud.find(x => x.layerId === l.id);
      u && (l.src = u.url);
    });
    (sc.audio || []).forEach(e => {
      const u = aud.find(x => x.layerId === e.id);
      u && (e.src = u.url);
    });
  });
  return true;
}
async function mcLoadProjectScene(meta) {
  const id = mcProjectId, pass = mcPass();
  try {
    const headers = {};
    if (pass) headers["x-mc-pass"] = pass;
    const r = await fetch("/api/project/" + id + "/scene", {
      headers
    });
    if (r.status === 401) {
      sessionStorage.removeItem("mc_pass_" + id);
      showOmPassword(meta, () => mcLoadProjectScene(meta));
      return;
    }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const xml = await r.text();
    const uploads = meta.uploads || [];
    mcUploads = uploads;
    await window.MC.loadPreset(new File([xml], (meta.name || "proyek") + ".xml", {
      type: "text/xml"
    }));
    mcRestoreMediaUploads(uploads);
    if (secondarySpanMs) {
      secondarySpanMs.setImages(secondaryBoundsBox());
      V = true;
      secondarySpanMs.renderAt(H);
    }
    if (val && meta && meta.name) {
      val.title = meta.name;
    }
    const topTitle = document.getElementById("mc-project-title");
    if (topTitle) topTitle.value = (val && val.title) || meta.name || id;
    if (mcRewriteAudioSrcs(uploads)) await primaryTargetRect();
    primaryCanvasCtx("[PROYEK] terbuka: " + (meta.name || id));
    const land = document.getElementById("mc-landing");
    land && land.remove();
    const passBack = document.getElementById("mc-pass-back");
    passBack && passBack.remove();
  } catch (e) {
    primaryCanvasCtx("[PROYEK] gagal memuat: " + e.message);
  }
}
function showOmPassword(meta, onOk) {
  if (document.getElementById("mc-pass-back")) return;
  const back = document.createElement("div");
  back.id = "mc-pass-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px";
  back.innerHTML = `<div class="mc-dialog" style="max-width:360px"><h2>Proyek terkunci</h2><div class="mc-field"><label>Password untuk "${e2a(meta && meta.name || mcProjectId)}"</label><div class="mc-row"><input type="password" id="mc-pass-input" placeholder="Password" /></div></div><button class="mc-btn primary" type="button" id="mc-pass-ok">Buka</button></div>`;
  document.body.appendChild(back);
  const input = back.querySelector("#mc-pass-input");
  const submit = async () => {
    const v = input.value;
    if (!v) return;
    try {
      const r = await fetch("/api/project/" + mcProjectId + "/unlock", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          password: v
        })
      });
      if (r.ok) {
        sessionStorage.setItem("mc_pass_" + mcProjectId, v);
        onOk();
      } else {
        input.value = "", input.placeholder = "Password salah";
      }
    } catch (e) {
      primaryCanvasCtx("[AKUN] " + e.message);
    }
  };
  back.querySelector("#mc-pass-ok").addEventListener("click", submit);
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") submit();
  });
  setTimeout(() => input.focus(), 60);
}
async function mcOpenProject(id) {
  mcProjectId = id;
  let meta;
  try {
    const r = await fetch("/api/project/" + id);
    if (r.status === 404) {
      primaryCanvasCtx("[PROYEK] tidak ditemukan: " + id);
      showMcLanding();
      return;
    }
    meta = await r.json();
  } catch (e) {
    primaryCanvasCtx("[PROYEK] server tidak menjawab: " + e.message);
    showMcLanding();
    return;
  }
  if (meta.hasPassword && !sessionStorage.getItem("mc_pass_" + id)) {
    showOmPassword(meta, () => mcLoadProjectScene(meta));
    return;
  }
  await mcLoadProjectScene(meta);
}

function mcFillProjectSettings() {
  if (!val) return;
  const g = id => document.getElementById(id);
  if (!g("mc-pname")) return;
  g("mc-pname").value = val.title || "";
  g("mc-pw").value = Math.round(val.width || 0);
  g("mc-ph").value = Math.round(val.height || 0);
  g("mc-pfps").value = String(Math.round(val.fps || 30));
  g("mc-pdur").value = ((val.totalTime || 0) / 1000).toFixed(1);
  const hex = mcHexFrom(val.bgcolor).toLowerCase();
  g("mc-pbg").querySelectorAll(".mc-sw").forEach(b => b.classList.toggle("on", String(b.dataset.hex).toLowerCase() === hex));
  const hexIn = g("mc-pbghex");
  hexIn && (hexIn.value = hex);
  const pid = g("mc-projid");
  pid && (pid.textContent = mcProjectId || "proyek lokal");
}
function mcApplyProjectSettings() {
  if (!val) return;
  const g = id => document.getElementById(id);
  const snap = sceneSnapshot();
  const w = Math.max(16, Math.round(Number(g("mc-pw").value) || val.width));
  const h = Math.max(16, Math.round(Number(g("mc-ph").value) || val.height));
  const fps = Math.max(1, Math.min(120, Math.round(Number(g("mc-pfps").value) || val.fps)));
  const dur = Math.max(1, Number(g("mc-pdur").value) || 10);
  const hex = String(g("mc-pbghex").value || "").trim();
  const name = String(g("mc-pname").value || "").trim() || val.title;
  val.title = name, val.width = w, val.height = h, val.exportWidth = w, val.exportHeight = h, val.fps = fps, val.totalTime = Math.round(dur * 1000);
  if (/^#[0-9a-f]{8}$/i.test(hex)) val.bgcolor = parseHexColor(hex);
  pushUndo(snap);
  primaryCanvasCtx("[PROYEK] Setelan: " + name + " · " + w + "×" + h + " @ " + fps + "fps · " + dur + "s");
  try {
    primaryTargetRect();
  } catch (e) {}
}
function mcInitProjectSettingsCard() {
  const body = document.querySelector("#settingsDlg .dlg-body");
  if (!body || document.getElementById("mc-projcard")) return;
  const fpsOpts = [12, 15, 18, 20, 24, 25, 30, 48, 60, 90, 120].map(f => '<option value="' + f + '">' + f + ' fps</option>').join("");
  const bgs = MC_BGS.map(([n, hexA, hex]) => '<button type="button" class="mc-sw" data-hex="' + hexA + '" style="background:' + hex + '" title="' + n + '"></button>').join("");
  const card = document.createElement("div");
  card.className = "card", card.id = "mc-projcard";
  card.innerHTML = '<div class="card-head"><h2>Proyek</h2><span class="hint" id="mc-projid"></span></div>' + '<label class="field">Nama proyek <input type="text" id="mc-pname" /></label>' + '<div class="row"><label class="field">Lebar <input type="number" id="mc-pw" min="16" max="7680" step="2" /></label><label class="field">Tinggi <input type="number" id="mc-ph" min="16" max="7680" step="2" /></label></div>' + '<label class="field">Frame rate <select id="mc-pfps">' + fpsOpts + '</select></label>' + '<label class="field">Durasi (detik) <input type="number" id="mc-pdur" min="1" max="3600" step="0.1" /></label>' + '<div class="field">Latar belakang<div class="row" id="mc-pbg">' + bgs + '</div></div>' + '<label class="field">Warna latar (AARRGGBB) <input type="text" id="mc-pbghex" /></label>' + '<button class="btn primary" type="button" id="mc-papply">Terapkan setelan proyek</button>';
  body.insertBefore(card, body.firstChild);
  card.querySelectorAll(".mc-sw").forEach(b => b.addEventListener("click", () => {
    card.querySelectorAll(".mc-sw").forEach(x => x.classList.remove("on"));
    b.classList.add("on");
    const hexIn = card.querySelector("#mc-pbghex");
    hexIn && (hexIn.value = b.dataset.hex);
  }));
  card.querySelector("#mc-papply").addEventListener("click", () => mcApplyProjectSettings());
  ["openSettings", "sSettingsBtn"].forEach(id => {
    const btn = document.getElementById(id);
    btn && btn.addEventListener("click", () => setTimeout(mcFillProjectSettings, 60));
  });
}
mcInitProjectSettingsCard();

var mcPropsLayerId = null,
  mcPropsSnap = null;
var MC_BLENDS = [
  ["Normal", ["normal"]],
  ["Darken", ["multiply", "darken", "color-burn", "linear-burn", "darker-color"]],
  ["Lighten", ["screen", "lighten", "color-dodge", "linear-dodge", "lighter-color", "add", "plus"]],
  ["Difference", ["difference", "diff", "exclusion", "subtract", "divide"]],
  ["Contrast", ["overlay", "soft-overlay", "soft-light", "hard-light", "vivid-light", "pin-light", "linear-light"]],
  ["Color", ["hue", "saturation", "color", "luminance"]],
  ["Mask", ["mask", "clipping-mask", "mask-fill", "mask-exclude", "exclude", "dst-in", "dst-out"]]
];
var MC_PALETTE = ["#ffff00", "#ff9900", "#ff0000", "#ff00cc", "#9900ff", "#0066ff", "#00ccff", "#00cc66", "#ffffff", "#999999", "#000000"];
function mcResolveLayer(id) {
  let f = null;
  if (!val) return null;
  mcWalkScenes(val, sc => {
    (sc.layers || []).forEach(l => {
      if (!f && String(l.id) === String(id)) f = l;
    });
  });
  return f;
}
function mcPropsBegin() {
  if (!mcPropsSnap) mcPropsSnap = sceneSnapshot();
}
function mcPropsCommit() {
  if (mcPropsSnap) pushUndo(mcPropsSnap), mcPropsSnap = null;
  V = true;
  try {
    secondarySpanMs && secondarySpanMs.renderAt(H);
  } catch (e) {}
  try {
    mcKfRefresh();
  } catch (e) {}
}
function mcSetKeyable(prop, v) {
  if (!prop) return;
  prop.kfs = prop.kfs || [];
  const arr = Array.isArray(v) ? v : [v];
  prop.value = arr;
  if (prop.kfs.length) {
    const t = H / 1000;
    const i = prop.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.001);
    if (i >= 0) prop.kfs[i].v = arr;
    else prop.kfs.push({
      t,
      v: arr,
      e: null,
      easing: null
    });
    prop.kfs.sort((x, y) => x.t - y.t);
  }
}
const MC_DEFAULT_FONTS = [
  "Roboto", "Space Grotesk", "Montserrat", "Poppins", "Oswald", "Bebas Neue",
  "Inter", "Playfair Display", "Anton", "Pacifico", "Caveat", "Dancing Script",
  "Cinzel", "Permanent Marker", "Raleway", "Merriweather", "Lobster", "Roboto Mono",
  "Comic Neue", "Fredoka", "Kanit", "Outfit", "Comfortaa", "Rubik", "Righteous",
  "Bungee", "Abril Fatface", "Titan One", "Alfa Slab One", "Archivo Black",
  "Syne", "Work Sans", "Plus Jakarta Sans", "DM Sans", "Urbanist"
];

function mcGetFontList() {
  const custom = (secondarySpanMs && secondarySpanMs.customFonts ? Array.from(secondarySpanMs.customFonts.keys()) : []).filter(f => !f.includes("/"));
  const extra = (typeof window !== "undefined" && window.MC_FONTS ? window.MC_FONTS.map(f => f.name) : []);
  const set = new Set([...custom, ...extra, ...MC_DEFAULT_FONTS]);
  return Array.from(set);
}

function mcEnsureGoogleFont(fontName) {
  if (!fontName || fontName === "Roboto" || fontName === "sans-serif") return;
  if (secondarySpanMs && secondarySpanMs.customFonts && secondarySpanMs.customFonts.has(fontName)) return;
  if (typeof document !== "undefined" && document.querySelector(`link[data-font="${fontName}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.dataset.font = fontName;
  link.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(fontName).replace(/%20/g, "+") + ":wght@300;400;500;600;700;800;900&display=swap";
  document.head.appendChild(link);
  if (document.fonts && document.fonts.load) {
    document.fonts.load(`16px "${fontName}"`).then(() => {
      V = true;
      try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e) {}
    }).catch(() => {});
  }
}

async function mcImportFontFile(file) {
  if (!file) return null;
  const fontName = file.name.replace(/\.[^/.]+$/, "");
  await window.MC.loadFont(fontName, file);
  if (secondarySpanMs) {
    secondarySpanMs.customFonts.set(fontName, fontName);
  }
  if (typeof window !== "undefined" && window.MC_FONTS) {
    window.MC_FONTS.unshift({ name: fontName, family: fontName, popular: true });
  }
  mcEnsureGoogleFont(fontName);
  return fontName;
}

function mcPropsRefresh() {
  const panel = document.getElementById("mc-props");
  if (!panel) return;
  const layer = mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null;
  if (!layer) {
    panel.classList.remove("on");
    const bar0 = document.getElementById("mc-elembar");
    bar0 && bar0.classList.remove("on");
    try {
      mcBarUpdate(null);
    } catch (e) {}
    return;
  }
  panel.classList.add("on");
  const bar0 = document.getElementById("mc-elembar");
  bar0 && bar0.classList.add("on");
  try {
    mcBarUpdate(layer);
  } catch (e) {}
  const q = sel => panel.querySelector(sel);
  const xf = layer.transform || {};
  const loc = (xf.location && xf.location.value) || [0, 0];
  const rot = (xf.rotation && xf.rotation.value) || [0];
  const sc = (xf.scale && xf.scale.value) || [1, 1];
  q("#mc-propX").value = Math.round(Number(loc[0]) || 0);
  q("#mc-propY").value = Math.round(Number(loc[1]) || 0);
  q("#mc-propR").value = (Number(rot[0]) || 0).toFixed(1);
  q("#mc-propSX").value = (Number(sc[0]) * 100).toFixed(1);
  q("#mc-propSY").value = (Number(sc[1]) * 100).toFixed(1);
  try { mcKfRefresh(); } catch (e) {}
  const bd = layer.border;
  q("#mc-propBord").checked = !!(bd && bd.size > 0);
  q("#mc-propBordRow").style.display = q("#mc-propBord").checked ? "" : "none";
  if (bd) {
    q("#mc-propBordSize").value = bd.size || 0;
    q("#mc-propBordDir").value = bd.direction || "outside";
    const c = mcHexFrom(bd.color);
    q("#mc-propBordColor").value = /^#[0-9a-f]{9}$/i.test(c) ? "#" + c.slice(3) : c;
  }
  const sh = layer.shadow;
  q("#mc-propShad").checked = !!(sh && sh.enabled !== false && (sh.size > 0 || (sh.offset && (sh.offset[0] || sh.offset[1]))));
  q("#mc-propShadRow").style.display = q("#mc-propShad").checked ? "" : "none";
  if (sh) {
    q("#mc-propShadSize").value = sh.size || 0;
    q("#mc-propShadX").value = (sh.offset || [0, 0])[0];
    q("#mc-propShadY").value = (sh.offset || [0, 0])[1];
    const c2 = mcHexFrom(sh.color);
    q("#mc-propShadColor").value = /^#[0-9a-f]{9}$/i.test(c2) ? "#" + c2.slice(3) : c2;
  }
  panel.querySelector("#mc-pname2").textContent = layer.label || layer.id || "Layer";
  panel.querySelector("#mc-ptype2").textContent = (layer.tag || "") + (layer.shapeType ? " · " + layer.shapeType : "");
  const opv = layer.transform && layer.transform.opacity && layer.transform.opacity.value ? Number(layer.transform.opacity.value[0]) : 1;
  panel.querySelector("#mc-propOp").value = Math.round(opv * 100);
  panel.querySelector("#mc-propOpv").textContent = Math.round(opv * 100) + "%";
  panel.querySelector("#mc-propBlend").value = pendingErrorList(layer.blendMode);

  const isText = layer.tag === "text";
  const secText = panel.querySelector("#mc-sec-text");
  const rowText = panel.querySelector("#mc-propTextRow");
  if (secText) secText.style.display = isText ? "" : "none";
  if (rowText) rowText.style.display = isText ? "" : "none";
  if (isText) {
    const pt = panel.querySelector("#mc-propText");
    if (pt) pt.value = layer.textContent || "";
    const ps = panel.querySelector("#mc-propFontSize");
    if (ps) ps.value = layer.fontSize || 28;
    const pa = panel.querySelector("#mc-propTextAlign");
    if (pa) pa.value = layer.align || "center";
    const pl = panel.querySelector("#mc-propLetterSpacing");
    if (pl) pl.value = layer.letterSpacing !== undefined ? layer.letterSpacing : 0;
    const pm = panel.querySelector("#mc-propLineSpacing");
    if (pm) pm.value = layer.lineSpacing !== undefined ? layer.lineSpacing : 1;

    let curFont = layer.font || "Roboto";
    if (curFont.includes("name=")) {
      const m = curFont.match(/name=([^&]+)/);
      if (m) curFont = decodeURIComponent(m[1]).replace(/\.[^/.]+$/, "");
    }
    const fontSel = panel.querySelector("#mc-propFont");
    if (fontSel) {
      const fonts = mcGetFontList();
      if (!fonts.includes(curFont)) fonts.unshift(curFont);
      fontSel.innerHTML = fonts.map(f => '<option value="' + f + '"' + (f === curFont ? ' selected' : '') + '>' + f + '</option>').join("");
    }
    mcEnsureGoogleFont(curFont);
  }

  const noFill = layer.tag === "audio" || layer.fillType === "media";
  panel.querySelector("#mc-propFillRow").style.display = noFill ? "none" : "";
  if (!noFill) {
    const hex = mcHexFrom(layer.fillColor);
    panel.querySelector("#mc-propFill").value = hex;
    const ci = panel.querySelector("#mc-propColor");
    if (/^#[0-9a-f]{8}$/i.test(hex)) ci.value = hex.slice(0, 3) === "#ff" || hex.length === 9 ? "#" + hex.slice(3) : hex;
  }
}
function mcInitPropsPanel() {
  if (document.getElementById("mc-props")) return;
  const st = document.createElement("style");
  st.textContent = "#mc-props{position:fixed;top:56px;right:8px;width:268px;max-height:calc(100vh - 200px);overflow:auto;background:var(--panel);border:1px solid var(--line2);border-radius:14px;z-index:9998;display:none;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:10px 12px 14px}#mc-props.on{display:block}.mc-props-head{display:flex;gap:6px;align-items:center;justify-content:space-between}.mc-props-head strong{font-size:.9rem}.mc-props-head span{font-size:.64rem;color:var(--muted);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mc-props-sec{font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:12px 0 6px;border-top:1px solid var(--line2);padding-top:10px}.mc-props-sec:first-of-type{border-top:0;padding-top:0;margin-top:4px}.mc-props-row{display:flex;gap:6px;align-items:center}.mc-props-row input[type=text]{flex:1;min-width:0;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:7px 8px;font-size:.8rem}#mc-propColor{width:36px;height:32px;padding:0;border:1px solid var(--line2);border-radius:8px;background:var(--card);cursor:pointer}#mc-propBlend,#mc-propOp{width:100%}#mc-propSw{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#mc-propSw i{width:20px;height:20px;border-radius:5px;cursor:pointer;border:1px solid rgba(255,255,255,.3);display:block}#mc-propOpv{font-size:.78rem;min-width:38px;text-align:right}";
  document.head.appendChild(st);
  const panel = document.createElement("div");
  panel.id = "mc-props";
  const blendOpts = MC_BLENDS.map(([g, list]) => '<optgroup label="' + g + '">' + list.map(v => '<option value="' + v + '">' + v + "</option>").join("") + "</optgroup>").join("");
  panel.innerHTML = '<div class="mc-props-head"><strong id="mc-pname2">-</strong><span id="mc-ptype2"></span><button class="iconbtn" type="button" id="mc-pclose" style="width:28px;height:28px">✕</button></div>' +
    '<div class="mc-props-sec" id="mc-sec-text" style="display:none">Teks &amp; Tipografi</div>' +
    '<div id="mc-propTextRow" style="display:none">' +
      '<label class="field">Isi Teks<textarea id="mc-propText" rows="2" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px;font-size:.82rem" spellcheck="false"></textarea></label>' +
      '<label class="field" style="margin-top:6px">Pilihan Fon<div style="display:flex;gap:6px"><select id="mc-propFont" style="flex:1"></select><input type="file" id="mc-propFontFile" accept=".ttf,.otf,.woff,.woff2" style="display:none"><button type="button" class="btn sm" id="mc-propFontImport" title="Impor file fon (.ttf, .otf, .woff)" style="white-space:nowrap">+ Impor</button></div></label>' +
      '<div class="mc-props-row" style="margin-top:6px"><label class="field" style="flex:1">Ukuran<input type="number" id="mc-propFontSize" min="6" max="600" step="1"></label><label class="field" style="flex:1">Align<select id="mc-propTextAlign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label></div>' +
      '<div class="mc-props-row" style="margin-top:6px"><label class="field" style="flex:1">Spasi Huruf<input type="number" id="mc-propLetterSpacing" step="0.05" value="0"></label><label class="field" style="flex:1">Spasi Baris<input type="number" id="mc-propLineSpacing" step="0.05" value="1"></label></div>' +
    '</div>' +
    '<div class="mc-props-sec" id="mc-sec-blend">Blending &amp; Opacity</div>' + '<label class="field mc-props-row"><span style="width:56px">Opacity</span><input type="range" id="mc-propOp" min="0" max="100" step="1" value="100"><span id="mc-propOpv">100%</span></label>' + '<label class="field">Blend mode<select id="mc-propBlend">' + blendOpts + '</select></label>' + '<div class="mc-props-sec" id="mc-sec-fill">Color &amp; Fill</div>' + '<div id="mc-propFillRow"><div class="mc-props-row"><input type="color" id="mc-propColor" title="Pilih warna"><input type="text" id="mc-propFill" placeholder="#ff000000" spellcheck="false"></div><div id="mc-propSw"></div></div>' + '<div class="mc-props-sec" id="mc-sec-xf">Move &amp; Transform</div>' + '<div class="mc-props-row"><label class="field" style="flex:1">X<input type="number" id="mc-propX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="mc-propY" step="1"></label></div>' + '<div class="mc-props-row"><label class="field" style="flex:1">Rot °<input type="number" id="mc-propR" step="0.1"></label><label class="field" style="flex:1">Skala X %<input type="number" id="mc-propSX" step="0.1"></label></div>' + '<div class="mc-props-row"><label class="field" style="flex:1">Skala Y %<input type="number" id="mc-propSY" step="0.1"></label><button class="iconbtn on" type="button" id="mc-propLink" title="Kunci skala X &amp; Y biar selaras" style="width:44px;height:34px">🔗</button></div>' + '<div class="mc-props-sec" id="mc-sec-bord">Border &amp; Shadow</div>' + '<label class="check"><input type="checkbox" id="mc-propBord"><span>Border (stroke)</span></label>' + '<div class="mc-props-row" id="mc-propBordRow"><label class="field" style="flex:1">Lebar<input type="number" id="mc-propBordSize" min="0" step="1"></label><input type="color" id="mc-propBordColor" title="Warna border"><select id="mc-propBordDir" style="width:92px"><option value="outside">Luar</option><option value="center">Tengah</option><option value="inside">Dalam</option></select></div>' + '<label class="check"><input type="checkbox" id="mc-propShad"><span>Bayangan</span></label>' + '<div class="mc-props-row" id="mc-propShadRow"><label class="field" style="flex:1">Size<input type="number" id="mc-propShadSize" min="0" step="1"></label><input type="color" id="mc-propShadColor" title="Warna bayangan"><label class="field" style="flex:1">X<input type="number" id="mc-propShadX" step="1"></label><label class="field" style="flex:1">Y<input type="number" id="mc-propShadY" step="1"></label></div>';
  document.body.appendChild(panel);
  const sw = panel.querySelector("#mc-propSw");
  MC_PALETTE.forEach(c => {
    const i = document.createElement("i");
    i.style.background = c;
    i.title = c;
    i.addEventListener("click", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l) return;
      mcPropsBegin(), l.fillColor = parseHexColor("ff" + c.slice(1)), panel.querySelector("#mc-propFill").value = "#ff" + c.slice(1), panel.querySelector("#mc-propColor").value = c, mcPropsCommit();
    });
    sw.appendChild(i);
  });
  panel.querySelector("#mc-pclose").addEventListener("click", () => {
    mcPropsLayerId = null, panel.classList.remove("on");
  });
  const op = panel.querySelector("#mc-propOp");
  op.addEventListener("input", () => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l || !l.transform) return;
    mcActProp = "op", mcPropsBegin(), l.transform.opacity = l.transform.opacity || {
      value: [1],
      kfs: []
    }, mcSetKeyable(l.transform.opacity, Number(op.value) / 100), panel.querySelector("#mc-propOpv").textContent = op.value + "%", V = true;
    try {
      secondarySpanMs && secondarySpanMs.renderAt(H);
    } catch (e) {}
  });
  op.addEventListener("change", () => mcPropsCommit());
  panel.querySelector("#mc-propBlend").addEventListener("change", e => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin(), l.blendMode = e.target.value, mcPropsCommit();
  });
  const fillText = panel.querySelector("#mc-propFill");
  fillText.addEventListener("change", () => {
    const v = String(fillText.value || "").trim();
    if (!/^#?[0-9a-f]{6,8}$/i.test(v)) return mcPropsRefresh();
    const hex = (v[0] === "#" ? v.slice(1) : v);
    const full = hex.length === 6 ? "ff" + hex : hex.length === 7 ? "ff" + hex.slice(1) : hex;
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin(), l.fillColor = parseHexColor("#" + full), mcPropsCommit();
  });
  panel.querySelector("#mc-propColor").addEventListener("input", e => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin(), l.fillColor = parseHexColor("ff" + String(e.target.value).slice(1)), V = true;
    try {
      secondarySpanMs && secondarySpanMs.renderAt(H);
    } catch (e) {}
    fillText.value = "#ff" + String(e.target.value).slice(1);
  });
  panel.querySelector("#mc-propColor").addEventListener("change", () => mcPropsCommit());

  let xfLink = true;
  const num = sel => panel.querySelector(sel);
  const readT = () => {
    const l = mcResolveLayer(mcPropsLayerId);
    return l && l.transform ? l.transform : null;
  };
  num("#mc-propLink").addEventListener("click", () => {
    xfLink = !xfLink, num("#mc-propLink").classList.toggle("on", xfLink);
  });
  num("#mc-propX").addEventListener("change", () => {
    mcActProp = "loc"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    mcPropsBegin(), mcSetKeyable(t.location, [Number(num("#mc-propX").value) || 0, Number(num("#mc-propY").value) || 0, (t.location.value && t.location.value[2]) || 0]), mcPropsCommit();
  });
  num("#mc-propY").addEventListener("change", () => {
    mcActProp = "loc"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    mcPropsBegin(), mcSetKeyable(t.location, [Number(num("#mc-propX").value) || 0, Number(num("#mc-propY").value) || 0, (t.location.value && t.location.value[2]) || 0]), mcPropsCommit();
  });
  num("#mc-propR").addEventListener("change", () => {
    mcActProp = "rot"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    mcPropsBegin(), mcSetKeyable(t.rotation, Number(num("#mc-propR").value) || 0), mcPropsCommit();
  });
  num("#mc-propSX").addEventListener("change", () => {
    mcActProp = "sc"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    const v = (Number(num("#mc-propSX").value) || 0) / 100;
    xfLink && (num("#mc-propSY").value = num("#mc-propSX").value);
    mcPropsBegin(), mcSetKeyable(t.scale, [v, xfLink ? v : (Number(num("#mc-propSY").value) || 0) / 100]), mcPropsCommit();
  });
  num("#mc-propSY").addEventListener("change", () => {
    mcActProp = "sc"; const l9 = mcResolveLayer(mcPropsLayerId); if (l9) l9.userTouched = true; const t = readT();
    if (!t) return;
    const v = (Number(num("#mc-propSY").value) || 0) / 100;
    xfLink && (num("#mc-propSX").value = num("#mc-propSY").value);
    mcPropsBegin(), mcSetKeyable(t.scale, [xfLink ? v : (Number(num("#mc-propSX").value) || 0) / 100, v]), mcPropsCommit();
  });

  const bordChk = panel.querySelector("#mc-propBord");
  const applyBord = live => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin();
    if (bordChk.checked) {
      const size = Math.max(0, Number(num("#mc-propBordSize").value) || 4);
      const col = String(num("#mc-propBordColor").value || "#ffffff");
      const dir = num("#mc-propBordDir").value || "outside";
      l.border = {
        direction: dir,
        color: parseHexColor("ff" + col.slice(1)),
        size: size,
        enabled: true
      };
      num("#mc-propBordSize").value = size;
    } else delete l.border;
    if (live) V = true;
    try {
      secondarySpanMs && secondarySpanMs.renderAt(H);
    } catch (e) {}
    live && mcPropsCommit();
  };
  bordChk.addEventListener("change", () => {
    num("#mc-propBordRow").style.display = bordChk.checked ? "" : "none", applyBord(true);
  });
  num("#mc-propBordSize").addEventListener("change", () => applyBord(true));
  num("#mc-propBordDir").addEventListener("change", () => applyBord(true));
  num("#mc-propBordColor").addEventListener("input", () => applyBord(false));
  num("#mc-propBordColor").addEventListener("change", () => mcPropsCommit());
  const shadChk = panel.querySelector("#mc-propShad");
  const applyShad = live => {
    const l = mcResolveLayer(mcPropsLayerId);
    if (!l) return;
    mcPropsBegin();
    if (shadChk.checked) {
      const size = Math.max(0, Number(num("#mc-propShadSize").value) || 8);
      const ox = Number(num("#mc-propShadX").value) || 0;
      const oy = Number(num("#mc-propShadY").value) || 4;
      const col = String(num("#mc-propShadColor").value || "#000000");
      l.shadow = {
        enabled: true,
        direction: "outside",
        color: parseHexColor("80" + col.slice(1)),
        size: size,
        offset: [ox, oy]
      };
      num("#mc-propShadSize").value = size;
    } else delete l.shadow;
    if (live) V = true;
    try {
      secondarySpanMs && secondarySpanMs.renderAt(H);
    } catch (e) {}
    live && mcPropsCommit();
  };
  shadChk.addEventListener("change", () => {
    num("#mc-propShadRow").style.display = shadChk.checked ? "" : "none", applyShad(true);
  });
  num("#mc-propShadSize").addEventListener("change", () => applyShad(true));
  num("#mc-propShadX").addEventListener("change", () => applyShad(true));
  num("#mc-propShadY").addEventListener("change", () => applyShad(true));
  num("#mc-propShadColor").addEventListener("input", () => applyShad(false));
  num("#mc-propShadColor").addEventListener("change", () => mcPropsCommit());

  const txtContent = num("#mc-propText");
  if (txtContent) {
    txtContent.addEventListener("input", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.textContent = txtContent.value;
      V = true;
      try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e) {}
    });
    txtContent.addEventListener("change", () => mcPropsCommit());
  }

  const txtFont = num("#mc-propFont");
  if (txtFont) {
    txtFont.addEventListener("change", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      const sel = txtFont.value;
      mcEnsureGoogleFont(sel);
      l.font = (secondarySpanMs && secondarySpanMs.customFonts && secondarySpanMs.customFonts.has(sel)) ? sel : "googlefonts?name=" + encodeURIComponent(sel);
      V = true;
      try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e) {}
      mcPropsCommit();
    });
  }

  const txtFontImport = num("#mc-propFontImport");
  const txtFontFile = num("#mc-propFontFile");
  if (txtFontImport && txtFontFile) {
    txtFontImport.addEventListener("click", () => txtFontFile.click());
    txtFontFile.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const fontName = await mcImportFontFile(file);
        if (fontName) {
          const l = mcResolveLayer(mcPropsLayerId);
          if (l && l.tag === "text") {
            mcPropsBegin();
            l.font = "imported?name=" + encodeURIComponent(file.name);
            mcPropsCommit();
          }
          mcPropsRefresh();
          primaryCanvasCtx("[FONT] Font " + fontName + " berhasil diimpor.");
        }
      } catch (err) {
        alert("Gagal impor font: " + err.message);
      }
    });
  }

  const txtFontSize = num("#mc-propFontSize");
  if (txtFontSize) {
    txtFontSize.addEventListener("input", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.fontSize = Math.max(1, Number(txtFontSize.value) || 28);
      V = true;
      try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e) {}
    });
    txtFontSize.addEventListener("change", () => mcPropsCommit());
  }

  const txtAlign = num("#mc-propTextAlign");
  if (txtAlign) {
    txtAlign.addEventListener("change", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.align = txtAlign.value;
      mcPropsCommit();
    });
  }

  const txtLetSp = num("#mc-propLetterSpacing");
  if (txtLetSp) {
    txtLetSp.addEventListener("input", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.letterSpacing = Number(txtLetSp.value) || 0;
      V = true;
      try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e) {}
    });
    txtLetSp.addEventListener("change", () => mcPropsCommit());
  }

  const txtLineSp = num("#mc-propLineSpacing");
  if (txtLineSp) {
    txtLineSp.addEventListener("input", () => {
      const l = mcResolveLayer(mcPropsLayerId);
      if (!l || l.tag !== "text") return;
      mcPropsBegin();
      l.lineSpacing = Math.max(0.1, Number(txtLineSp.value) || 1);
      V = true;
      try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e) {}
    });
    txtLineSp.addEventListener("change", () => mcPropsCommit());
  }

  const kfSec = document.createElement("div");
  kfSec.className = "mc-props-sec", kfSec.id = "mc-sec-kf", kfSec.textContent = "Keyframe";
  const kfRow = document.createElement("div");
  kfRow.className = "mc-props-row", kfRow.style.cssText = "flex-wrap:wrap;gap:5px";
  [["P", "loc"], ["R", "rot"], ["S", "sc"], ["O", "op"]].forEach(([lab, prop2]) => {
    const b = document.createElement("button");
    b.type = "button", b.dataset.kfp = prop2, b.textContent = "◇ " + lab, b.title = "Tambah keyframe";
    b.addEventListener("click", () => {
      mcActProp = prop2, mcKfInsert(prop2);
    });
    kfRow.appendChild(b);
  });
  const cvb = document.createElement("button");
  cvb.type = "button", cvb.className = "btn sm", cvb.id = "mc-open-curve", cvb.textContent = "Curve…", cvb.disabled = true, cvb.title = "Buka curve editor";
  cvb.addEventListener("click", () => mcOpenCurve());
  kfRow.appendChild(cvb), panel.appendChild(kfSec), panel.appendChild(kfRow);
}
mcInitPropsPanel();

primaryLayerItem = (function(orig) {
  return function(a, b) {
    const r = orig(a, b);
    try {
      mcPropsLayerId = a ? a.id : null, mcPropsRefresh();
      if (typeof window.mcOnLayerSelected === "function") window.mcOnLayerSelected(a);
    } catch (e) {}
    return r;
  };
})(primaryLayerItem);

exportCfg = (function(orig) {
  return function() {
    const r = orig.apply(this, arguments);
    try {
      mcPropsRefresh();
    } catch (e) {}
    return r;
  };
})(exportCfg);

function mcLayerCur() {
  return mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null;
}
function mcHasAudioLayer(l) {
  return !!l && (l.tag === "audio" || !!l.fillVideo || !!l.src);
}
function mcBarUpdate(layer) {
  const bar = document.getElementById("mc-elembar");
  if (!bar) return;
  const en = {
    "Trim kiri": !!layer,
    "Split": !!layer,
    "Trim kanan": !!layer,
    "Mute": !!(layer && mcHasAudioLayer(layer)),
    "Teks": !!(layer && layer.tag === "text"),
    "Color & Fill": !!layer,
    "Border & Shadow": !!layer,
    "Blending & Opacity": !!layer,
    "Move & Transform": !!layer
  };
  bar.querySelectorAll("button").forEach(b => {
    const r = b.dataset.role;
    if (r && r in en) b.disabled = !en[r];
  });
}
function mcFocusSec(sec) {
  mcPropsRefresh();
  const el = document.getElementById(sec);
  if (el) {
    el.scrollIntoView({
      block: "nearest",
      behavior: "smooth"
    });
    const p = document.getElementById("mc-props");
    p && (p.scrollTop = Math.max(0, el.offsetTop - 60));
  }
}
function mcTrimSide(side, layer) {
  const ids = mcMulti.size ? mcMultiIds() : [];
  const targets = ids.length ? ids.map(id => mcResolveLayer(id)).filter(Boolean) : [layer || mcLayerCur()].filter(Boolean);
  if (!targets.length) return primaryCanvasCtx("[EDIT] trim: pilih layer terlebih dahulu");
  const snap = sceneSnapshot();
  let count = 0;
  for (const l of targets) {
    const t = H,
      s = l.startTime || 0,
      e = l.endTime != null ? l.endTime : (val ? val.totalTime : 0);
    if (t <= s + 50 || t >= e - 50) continue;
    if (side === "l") {
      const cut = t - s;
      l.startTime = t;
      if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
        l.inTime = (l.inTime || 0) + cut;
      }
    } else {
      l.endTime = t;
      if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
        l.outTime = (l.inTime || 0) + (t - s);
      }
    }
    count++;
  }
  if (!count) return primaryCanvasCtx("[EDIT] trim: geser playhead dulu ke dalam layer");
  pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] " + (side === "l" ? "Trim kiri" : "Trim kanan") + " (" + count + " layer) → " + Math.round(H) + " ms");
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
}
function mcMuteToggle() {
  const l = mcLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  const cur = l.gain && l.gain.value ? Number(l.gain.value[0]) : 1;
  l.gain = {
    value: [cur > 0 ? 0 : 1],
    kfs: []
  }, pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] " + (cur > 0 ? "Mute" : "Unmute") + " layer \"" + (l.label || l.id) + "\"");
  try {
    secondarySpanMs && secondarySpanMs.renderAt(H);
  } catch (e) {}
}
function mcSetLayerSpeed(layer, speed, stretchDuration = true) {
  const l = layer || mcLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  const s = Math.max(0.1, Math.min(16, Number(speed) || 1));
  const curDur = Math.max(50, (l.endTime != null ? l.endTime : (val ? val.totalTime : 0)) - (l.startTime || 0));
  if (!l._origDuration || typeof l._origDuration !== "number") {
    l._origDuration = curDur * (l.speed || 1);
  }
  l.speed = s;
  l.timeScale = s;
  if (stretchDuration) {
    l.timeStretchMode = "stretch";
    const newDur = Math.max(50, Math.round(l._origDuration / s));
    l.endTime = (l.startTime || 0) + newDur;
    mcExtendTotal(l.endTime);
  } else {
    l.timeStretchMode = "keep";
  }
  pushUndo(snap), V = true;
  primaryCanvasCtx("[SPEED] Kecepatan layer \"" + (l.label || l.id) + "\" diatur ke " + s + "x (" + (l.timeStretchMode === "stretch" ? "Ubah Durasi" : "Pertahankan Durasi") + ")");
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
}
function mcRetime(action, layer) {
  const l = layer || mcLayerCur();
  if (!l) return primaryCanvasCtx("[RETIME] Pilih layer terlebih dahulu");
  const snap = sceneSnapshot();
  const t = Math.round(H);
  let s = l.startTime || 0;
  let e = l.endTime != null ? l.endTime : (val ? val.totalTime : 0);
  const curDur = Math.max(50, e - s);
  if (!l._origDuration) l._origDuration = curDur * (l.speed || 1);

  if (action === "extend_start") {
    const newStart = Math.min(t, e - 50);
    const newDur = Math.max(50, e - newStart);
    const ratio = curDur / newDur;
    l.startTime = newStart;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "reduce_start") {
    const newStart = Math.min(Math.max(t, 0), e - 50);
    const newDur = Math.max(50, e - newStart);
    const ratio = curDur / newDur;
    l.startTime = newStart;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "reduce_end") {
    const newEnd = Math.max(t, s + 50);
    const newDur = Math.max(50, newEnd - s);
    const ratio = curDur / newDur;
    l.endTime = newEnd;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "extend_end") {
    const newEnd = Math.max(t, s + 50);
    const newDur = Math.max(50, newEnd - s);
    const ratio = curDur / newDur;
    l.endTime = newEnd;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
    mcExtendTotal(l.endTime);
  }
  pushUndo(snap), V = true;
  primaryCanvasCtx("[RETIME] " + action + " layer \"" + (l.label || l.id) + "\" (" + l.speed + "x, durasi " + Math.round(l.endTime - l.startTime) + " ms)");
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
}
function mcToggleFreezeFrame(layer) {
  const l = layer || mcLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  if (l.freezeTime != null) {
    l.freezeTime = null;
    l.freezeFrame = false;
    primaryCanvasCtx("[SPEED] Freeze frame dinonaktifkan");
  } else {
    const s = l.startTime || 0;
    const dur = Math.max(1, (l.endTime != null ? l.endTime : (val ? val.totalTime : 0)) - s);
    const norm = Math.max(0, Math.min(1, (H - s) / dur));
    l.freezeTime = norm;
    l.freezeFrame = true;
    primaryCanvasCtx("[SPEED] Freeze frame aktif di " + (norm * 100).toFixed(1) + "%");
  }
  pushUndo(snap), V = true;
  secondarySpanMs && secondarySpanMs.renderAt(H);
}
function mcToggleReverse(layer) {
  const l = layer || mcLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  l.reversed = !l.reversed;
  pushUndo(snap), V = true;
  primaryCanvasCtx("[SPEED] Putar balik (Reverse) " + (l.reversed ? "aktif" : "nonaktif"));
  secondarySpanMs && secondarySpanMs.renderAt(H);
}
function mcSetSpeedCurve(layer, curveType) {
  const l = layer || mcLayerCur();
  if (!l) return;
  const snap = sceneSnapshot();
  if (!curveType || curveType === "linear") {
    l.speedCurve = null;
  } else {
    const curves = {
      ease_in: (t) => t * t,
      ease_out: (t) => t * (2 - t),
      ease_in_out: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
      fast_start: (t) => 1 - Math.pow(1 - t, 3),
      slow_motion: (t) => (t < 0.5 ? 0.5 * Math.pow(2 * t, 0.6) : 1 - 0.5 * Math.pow(2 * (1 - t), 0.6)),
      dramatic: (t) => Math.pow(t, 3)
    };
    l.speedCurve = {
      type: curveType,
      evaluate: curves[curveType] || ((t) => t)
    };
  }
  pushUndo(snap), V = true;
  primaryCanvasCtx("[SPEED] Kurva kecepatan diatur ke " + (curveType || "linear"));
  secondarySpanMs && secondarySpanMs.renderAt(H);
}
function mcOpenTextDlg(layer) {
  const l = layer || mcLayerCur();
  if (!l || l.tag !== "text") return;
  if (typeof window.mcOpenTextEditor === "function" && document.getElementById("mc-navbar-textedit") && document.getElementById("mc-navbar-textedit").offsetParent !== null) {
    return window.mcOpenTextEditor(l);
  }
  if (document.getElementById("mc-txt-back")) return;
  const back = document.createElement("div");
  back.id = "mc-txt-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100003;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px";

  let curFont = l.font || "Roboto";
  if (curFont.includes("name=")) {
    const m = curFont.match(/name=([^&]+)/);
    if (m) curFont = decodeURIComponent(m[1]).replace(/\.[^/.]+$/, "");
  }
  const fontList = mcGetFontList();
  if (!fontList.includes(curFont)) fontList.unshift(curFont);
  const fontOptions = fontList.map(f => '<option value="' + f + '"' + (f === curFont ? ' selected' : '') + '>' + f + '</option>').join("");

  back.innerHTML = '<div class="mc-dialog" style="max-width:400px;width:100%">' +
    '<h2>Edit Teks</h2>' +
    '<div class="mc-field" style="margin-bottom:8px">' +
      '<label>Teks</label>' +
      '<textarea id="mc-txt" rows="3" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:8px;font-size:.9rem" spellcheck="false"></textarea>' +
    '</div>' +
    '<div class="mc-field" style="margin-bottom:8px">' +
      '<label>Pilihan Fon</label>' +
      '<div style="display:flex;gap:6px">' +
        '<select id="mc-txtfont" style="flex:1;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px">' + fontOptions + '</select>' +
        '<input type="file" id="mc-txtfile" accept=".ttf,.otf,.woff,.woff2" style="display:none">' +
        '<button type="button" class="btn sm" id="mc-txtimport" title="Impor file fon (.ttf, .otf, .woff)">+ Impor</button>' +
      '</div>' +
    '</div>' +
    '<div class="mc-row" style="margin-bottom:8px">' +
      '<label class="field" style="flex:1">Ukuran<input type="number" id="mc-txtsize" min="1" max="600" step="1"></label>' +
      '<label class="field" style="flex:1">Align<select id="mc-txtalign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label>' +
    '</div>' +
    '<div class="mc-row" style="margin-bottom:12px">' +
      '<label class="field" style="flex:1">Spasi Huruf<input type="number" id="mc-txtletsp" step="0.05" value="0"></label>' +
      '<label class="field" style="flex:1">Spasi Baris<input type="number" id="mc-txtlinesp" step="0.05" value="1"></label>' +
    '</div>' +
    '<button class="mc-btn primary" type="button" id="mc-txtok">Terapkan</button>' +
    '<button class="mc-btn" type="button" id="mc-txtcancel" style="margin-top:8px;background:var(--card);color:var(--text)">Batal</button>' +
  '</div>';
  document.body.appendChild(back);
  const ta = back.querySelector("#mc-txt");
  ta.value = l.textContent || "";
  back.querySelector("#mc-txtsize").value = l.fontSize || 48;
  back.querySelector("#mc-txtalign").value = l.align || "center";
  back.querySelector("#mc-txtletsp").value = l.letterSpacing !== undefined ? l.letterSpacing : 0;
  back.querySelector("#mc-txtlinesp").value = l.lineSpacing !== undefined ? l.lineSpacing : 1;

  const txtFontSel = back.querySelector("#mc-txtfont");
  const txtImportBtn = back.querySelector("#mc-txtimport");
  const txtFileInput = back.querySelector("#mc-txtfile");

  txtImportBtn.addEventListener("click", () => txtFileInput.click());
  txtFileInput.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const fontName = await mcImportFontFile(file);
      if (fontName) {
        const fonts = mcGetFontList();
        if (!fonts.includes(fontName)) fonts.unshift(fontName);
        txtFontSel.innerHTML = fonts.map(f => '<option value="' + f + '"' + (f === fontName ? ' selected' : '') + '>' + f + '</option>').join("");
      }
    } catch (err) {
      alert("Gagal impor font: " + err.message);
    }
  });

  const close = () => back.remove();
  back.querySelector("#mc-txtcancel").addEventListener("click", close);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) close();
  });
  back.querySelector("#mc-txtok").addEventListener("click", () => {
    const layer = mcLayerCur();
    if (!layer) return close();
    const snap = sceneSnapshot();
    layer.textContent = ta.value;
    layer.fontSize = Math.max(1, Number(back.querySelector("#mc-txtsize").value) || layer.fontSize || 48);
    layer.align = back.querySelector("#mc-txtalign").value;
    layer.letterSpacing = Number(back.querySelector("#mc-txtletsp").value) || 0;
    layer.lineSpacing = Math.max(0.1, Number(back.querySelector("#mc-txtlinesp").value) || 1);
    const selF = txtFontSel.value;
    mcEnsureGoogleFont(selF);
    layer.font = (secondarySpanMs && secondarySpanMs.customFonts && secondarySpanMs.customFonts.has(selF)) ? selF : "googlefonts?name=" + encodeURIComponent(selF);
    pushUndo(snap), V = true, primaryCanvasCtx("[EDIT] Teks layer \"" + (layer.label || layer.id) + "\" diperbarui");
    try {
      secondarySpanMs && secondarySpanMs.renderAt(H);
    } catch (e) {}
    close();
  });
  setTimeout(() => ta.focus(), 60);
}
function mcInitElemBar() {
  if (document.getElementById("mc-elembar")) return;
  const st = document.createElement("style");
  st.textContent = "#mc-elembar{position:fixed;left:50%;transform:translateX(-50%);bottom:6px;z-index:9997;display:none;gap:6px;padding:6px 8px;background:var(--panel);border:1px solid var(--line2);border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,.45);max-width:min(96vw,900px);overflow-x:auto}#mc-elembar.on{display:flex}#mc-elembar button{font-size:.72rem;padding:7px 9px;white-space:nowrap}#mc-elembar button:disabled{opacity:.42;cursor:not-allowed}";
  document.head.appendChild(st);
  const bar = document.createElement("div");
  bar.id = "mc-elembar";
  const mk = (label, fn, dis, title) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = label, b.dataset.role = label;
    if (dis) b.disabled = true;
    if (title) b.title = title;
    b.addEventListener("click", () => {
      try {
        fn();
      } catch (e) {
        primaryCanvasCtx("[EDIT] " + e.message);
      }
    });
    bar.appendChild(b);
    return b;
  };
  mk("Speed", () => {}, true, "Speed control menyusul");
  mk("Trim kiri", () => mcTrimSide("l"), true);
  mk("Split", () => {
    const l = mcLayerCur();
    l && splitLayerAt(l);
  }, true);
  mk("Trim kanan", () => mcTrimSide("r"), true);
  mk("Mute", () => mcMuteToggle(), true, "Layer ini gak punya audio");
  mk("Teks", () => mcOpenTextDlg(), true);
  mk("Color & Fill", () => mcFocusSec("mc-sec-fill"), true);
  mk("Border & Shadow", () => mcFocusSec("mc-sec-bord"), true);
  mk("Blending & Opacity", () => mcFocusSec("mc-sec-blend"), true);
  mk("Move & Transform", () => {
    if (typeof window.mcOpenMoveTransform === "function") window.mcOpenMoveTransform();
    else mcFocusSec("mc-sec-xf");
  }, true);
  mk("Edit Points", () => {}, true, "Editor titik vektor menyusul");
  mk("Efek", () => {}, true, "Browser efek menyusul");
  mk("Preset", () => {}, true, "Preset layer menyusul");
  document.body.appendChild(bar);
  mcBarUpdate(mcLayerCur());
}
mcInitElemBar();

var mcFxIndexCache = null,
  mcFxDialogLayer = null;
async function mcFxIndex() {
  if (mcFxIndexCache) return mcFxIndexCache;
  const idx = await (await fetch("./effect-index.json")).json();
  const seen = new Set(),
    list = [];
  for (const id of Object.keys(idx)) {
    const f = idx[id];
    if (typeof f !== "string" || !f.endsWith(".xml") || seen.has(f)) continue;
    seen.add(f), list.push({
      id,
      f
    });
  }
  const out = [];
  for (let i = 0; i < list.length; i += 24) {
    const chunkL = list.slice(i, i + 24);
    const res = await Promise.all(chunkL.map(async e => {
      let name = e.id,
        cat = "other",
        xml = "";
      try {
        const r = await fetch("./effects/" + e.f);
        if (r.ok) xml = await r.text();
      } catch (err) {}
      const nm = /<effect\b[^>]*\bname="([^"]*)"/.exec(xml);
      if (nm) name = nm[1];
      const ct = /<effect\b[^>]*\bcategory="([^"]*)"/.exec(xml);
      if (ct) cat = ct[1];
      return {
        id: e.id,
        f: e.f,
        name,
        cat,
        xml
      };
    }));
    out.push(...res);
  }
  mcFxIndexCache = {
    list: out,
    byId: new Map(out.map(e => [e.id, e]))
  };
  return mcFxIndexCache;
}
function mcEffectObjFromXml(xml, id) {
  try {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const el = doc.querySelector("effect");
    if (!el) return null;
    const params = [];
    el.querySelectorAll("params > *").forEach(p => {
      const pid = p.getAttribute("id");
      if (!pid) return;
      const t = p.tagName,
        def = p.getAttribute("default"),
        valueList = (def || "").split(",").map(Number);
      let dt, value;
      if (t === "spinner" || t === "slider") {
        dt = "float", value = [Number(def) || 0];
      } else if (t === "switch") {
        dt = "bool", value = [(def === "true" || def === "1") ? 1 : 0];
      } else if (t === "color") {
        dt = "color", value = parseHexColor(def || "#ffffffff");
      } else if (t === "point") {
        dt = "vec2", value = valueList;
      } else if (t === "xyz" || t === "hue-disc") {
        dt = "vec3", value = valueList;
      } else if (t === "selector") {
        dt = "int", value = [parseInt(def) || 0];
      } else return;
      if (!Array.isArray(value)) value = [Number(value) || 0];
      while (dt === "vec2" && value.length < 2) value.push(0);
      while (dt === "vec3" && value.length < 3) value.push(0);
      params.push({
        id: pid,
        dataType: dt,
        channel: {
          value,
          kfs: []
        }
      });
    });
    return {
      id,
      shortId: String(id).split(".").pop(),
      locallyApplied: true,
      hidden: false,
      params
    };
  } catch (e) {
    return null;
  }
}
function mcFxParamDef(entry, pid) {
  if (!entry || !entry.xml) return null;
  const m = new RegExp('<param\\s+[^>]*\\bid="' + pid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^>]*>', 'i').exec(entry.xml) || new RegExp('<' + '[a-z]+[^>]*\\bid="' + pid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^>]*/?>', 'i').exec(entry.xml);
  if (!m) return null;
  const s = m[0];
  return {
    min: s.match(/min="(-?[\d.]+)"/) ? Number(RegExp.$1) : 0,
    max: s.match(/max="(-?[\d.]+)"/) ? Number(RegExp.$1) : 100,
    step: s.match(/step="(-?[\d.]+)"/) ? Number(RegExp.$1) : 0.01,
    choices: [...(s.matchAll(/<choice\s+value="([^"]*)"/g) || [])].map(x => x[1]),
    pc: /\btype="percent"/.test(s),
    deg: /\btype="angle"/.test(s)
  };
}
function mcFxWriteChannel(ch, v, animate) {
  ch.value = Array.isArray(v) ? v : [v];
  if (animate || (ch.kfs && ch.kfs.length)) {
    ch.kfs = ch.kfs || [];
    const t = H / 1000,
      i = ch.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.001);
    const arr = ch.value;
    if (i >= 0) ch.kfs[i] = { t, v: arr, e: null, easing: null };
    else ch.kfs.push({ t, v: arr, e: null, easing: null });
    ch.kfs.sort((a, b) => a.t - b.t);
  }
}
async function mcAddFxToLayer(layer, entry) {
  const e = mcEffectObjFromXml(entry.xml, entry.id);
  if (!e) return primaryCanvasCtx("[FX] gagal parse efek " + entry.id);
  const snap = sceneSnapshot();
  layer.effects.push(e), pushUndo(snap), V = true;
  primaryCanvasCtx("[FX] Tambah efek \"" + entry.name + "\" ke \"" + (layer.label || layer.id) + "\"");
  await mcHandle21InContext();
  secondarySpanMs && secondarySpanMs.renderAt(H);
}
function mcOpenFxDialog() {
  const l = mcLayerCur();
  if (!l || document.getElementById("mc-fx-back")) return;
  mcFxDialogLayer = l;
  const back = document.createElement("div");
  back.id = "mc-fx-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100004;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="mc-dialog" style="max-width:560px;min-width:min(92vw,560px)"><h2>Efek — <span id="mc-fx-layer">' + (l.label || l.id) + "</span></h2>" + '<div class="mc-fx-tabs"><button type="button" class="mc-chip on" data-t="browse">Tambah Efek</button><button type="button" class="mc-chip" data-t="set">Efek Aktif (' + (l.effects ? l.effects.length : 0) + ')</button></div>' + '<div id="mc-fx-browse"><input type="search" id="mc-fx-q" placeholder="Cari efek…" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:9px 10px;margin:8px 0"><div id="mc-fx-cats" style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px"></div><div id="mc-fx-list" style="max-height:46vh;overflow:auto"></div></div>' + '<div id="mc-fx-set" style="display:none;max-height:52vh;overflow:auto"></div></div>';
  document.body.appendChild(back);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) back.remove();
  });
  const tabBtn = (sel) => back.querySelector(sel);
  back.querySelector(".mc-fx-tabs").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    back.querySelectorAll(".mc-fx-tabs button").forEach(x => x.classList.toggle("on", x === b));
    const t = b.dataset.t;
    back.querySelector("#mc-fx-browse").style.display = t === "browse" ? "" : "none";
    back.querySelector("#mc-fx-set").style.display = t === "set" ? "" : "none";
    if (t === "set") mcFxRenderSet();
  });
  const q = back.querySelector("#mc-fx-q");
  q.addEventListener("input", () => mcFxRenderBrowse(q.value));
  back.querySelector("#mc-fx-list").addEventListener("click", e => {
    const b = e.target.closest("button[data-fx]");
    if (!b) return;
    const entry = mcFxIndexCache.byId.get(b.dataset.fx);
    if (entry) mcAddFxToLayer(mcFxDialogLayer, entry).then(() => {
      back.querySelector(".mc-fx-tabs button[data-t='set']").textContent = "Efek Aktif (" + (mcFxDialogLayer.effects ? mcFxDialogLayer.effects.length : 0) + ")";
      mcFxRenderSet();
    });
  });
  back.querySelector("#mc-fx-set").addEventListener("click", e => {
    const rm = e.target.closest("button[data-fxrm]");
    if (!rm) {
      const tog = e.target.closest("input[data-fxtg]");
      if (tog) {
        const idx = Number(tog.dataset.fxtg), l2 = mcFxDialogLayer;
        if (l2 && l2.effects && l2.effects[idx]) {
          const snap = sceneSnapshot();
          l2.effects[idx].hidden = !tog.checked, pushUndo(snap), V = true;
          try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e2) {}
        }
        return;
      }
      return;
    }
    const idx = Number(rm.dataset.fxrm), l2 = mcFxDialogLayer;
    if (!l2 || !l2.effects) return;
    const snap = sceneSnapshot();
    l2.effects.splice(idx, 1), pushUndo(snap), V = true;
    primaryCanvasCtx("[FX] Efek dihapus dari \"" + (l2.label || l2.id) + "\"");
    try {
      secondarySpanMs.renderAt(H);
    } catch (e2) {}
    mcFxRenderSet();
  });
  back.querySelector("#mc-fx-set").addEventListener("input", e => {
    const w = e.target.closest("[data-pi]");
    if (!w) return;
    const [fi, pi] = String(w.dataset.pi).split(":").map(Number);
    const l2 = mcFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
    if (!p) return;
    if (!w.__snap) {
      w.__snap = sceneSnapshot(), w.__committed = false;
    }
    w.__committed = false;
    let v;
    if (p.dataType === "bool") v = e.target.checked ? 1 : 0;
    else if (p.dataType === "color") v = parseHexColor("ff" + String(e.target.value).slice(1));
    else if (p.dataType === "int") v = parseInt(e.target.value) || 0;
    else v = Number(e.target.value) || 0;
    const animated = !!p.channel.kfs.length;
    mcFxWriteChannel(p.channel, v, animated);
    V = true;
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e2) {}
  });
  back.querySelector("#mc-fx-set").addEventListener("change", e => {
    const w = e.target.closest("[data-pi]");
    if (!w) return;
    if (w.__snap) {
      pushUndo(w.__snap);
      w.__snap = null;
    }
    V = true;
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e2) {}
  });
  back.querySelector("#mc-fx-set").addEventListener("click", e => {
    const cv = e.target.closest("button[data-fxcurve]");
    if (cv) {
      const [fi, pi] = String(cv.dataset.fxcurve).split(":").map(Number);
      const l2 = mcFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
      if (p && p.channel && typeof window.mcOpenCurveEditor === "function") {
        window.mcOpenCurveEditor({
          layer: l2,
          channel: p.channel,
          title: (fx.name || fx.id) + " - " + p.id
        });
      }
      return;
    }
    const d = e.target.closest("button[data-fxkf]");
    if (!d) return;
    const [fi, pi] = String(d.dataset.fxkf).split(":").map(Number);
    const l2 = mcFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
    if (!p) return;
    const snap = sceneSnapshot();
    const cur = p.channel.value || [0];
    mcFxWriteChannel(p.channel, cur, true);
    pushUndo(snap), V = true;
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch (e2) {}
    mcFxRenderSet();
  });
  mcFxOpenBrowse();
}
function mcFxOpenBrowse() {
  const list = document.getElementById("mc-fx-list");
  if (!list) return;
  list.innerHTML = '<div class="hint">Menyiapkan katalog efek…</div>';
  mcFxIndex().then(idx => {
    const catsEl = document.getElementById("mc-fx-cats");
    const cats = [...new Set(idx.list.map(e => e.cat))].sort();
    const all = document.createElement("button");
    all.type = "button", all.className = "mc-chip on", all.textContent = "Semua (" + idx.list.length + ")";
    all.addEventListener("click", () => {
      catsEl.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === all));
      mcFxRenderBrowse("");
    });
    catsEl.appendChild(all);
    cats.forEach(c => {
      const n = idx.list.filter(e => e.cat === c).length;
      const b = document.createElement("button");
      b.type = "button", b.className = "mc-chip", b.dataset.cat = c, b.textContent = c + " (" + n + ")";
      b.addEventListener("click", () => {
        catsEl.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
        mcFxRenderBrowse(document.getElementById("mc-fx-q").value);
      });
      catsEl.appendChild(b);
    });
    mcFxRenderBrowse("");
  }).catch(e => {
    list.innerHTML = '<div class="hint">Katalog gagal dimuat: ' + e.message + '</div>';
  });
}
function mcFxRenderBrowse(qstr) {
  const list = document.getElementById("mc-fx-list");
  if (!list || !mcFxIndexCache) return;
  const activeCat = document.querySelector("#mc-fx-cats .mc-chip.on");
  const cat = activeCat && activeCat.dataset.cat;
  const qc = (qstr || "").toLowerCase().trim();
  const items = mcFxIndexCache.list.filter(e => (!cat || e.cat === cat) && (!qc || e.name.toLowerCase().includes(qc) || e.id.toLowerCase().includes(qc)));
  list.innerHTML = items.length ? items.map(e => '<button type="button" class="btn sm" data-fx="' + e.id + '" style="width:100%;text-align:left;margin-bottom:5px">' + e.name + ' <span style="opacity:.6;font-size:.68rem">' + e.cat + '</span></button>').join("") : '<div class="hint">Efek tidak ditemukan</div>';
}
function mcFxWidget(dt, p, entry, fi, pi) {
  const ch = p.channel || { value: [0], kfs: [] };
  p.channel = ch;
  const v0 = ch.value[0];
  const idSafe = fi + ":" + pi;
  if (dt === "bool") return '<label class="check"><input type="checkbox" data-pi="' + idSafe + '"' + (v0 ? " checked" : "") + '><span>aktif</span></label>';
  if (dt === "color") {
    const hex = mcHexFrom(ch.value);
    return '<div class="mc-props-row"><input type="color" data-pi="' + idSafe + '" value="' + hex + '" title="warna"></div>';
  }
  if (dt === "int") {
    const d = mcFxParamDef(entry, p.id);
    if (d && d.choices && d.choices.length) return '<select data-pi="' + idSafe + '">' + d.choices.map((c, i) => '<option value="' + i + '"' + (Math.round(Number(ch.value[0])) === i ? " selected" : "") + ">" + c + "</option>").join("") + '</select>';
    return '<input type="number" data-pi="' + idSafe + '" step="1" value="' + Number(ch.value[0]) + '">';
  }
  const d = mcFxParamDef(entry, p.id) || {};
  const step = d.step || 0.01;
  const min = d.min;
  const max = d.max;
  const cur = Number(ch.value[0]);
  return '<input type="range" data-pi="' + idSafe + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + cur + '"> <b data-v="' + idSafe + '">' + cur.toFixed(2) + '</b>';
}
function mcFxRenderSet() {
  const box = document.getElementById("mc-fx-set");
  const l2 = mcFxDialogLayer;
  if (!box || !l2) return;
  box.innerHTML = "";
  (l2.effects || []).forEach((fx, fi) => {
    const entry = mcFxIndexCache && mcFxIndexCache.byId.get(fx.id);
    const row = document.createElement("div");
    row.style.cssText = "border:1px solid var(--line2);border-radius:10px;padding:8px;margin-bottom:8px";
    row.innerHTML = '<div class="mc-props-row" style="justify-content:space-between"><span style="font-weight:600;font-size:.82rem">' + (entry ? entry.name : fx.shortId || fx.id) + '</span><span class="mc-props-row"><label class="check"><input type="checkbox" data-fxtg="' + fi + '"' + ((fx.hidden === true || fx.hidden === "true") ? "" : " checked") + '><span>on</span></label><button type="button" class="btn sm" data-fxrm="' + fi + '">✕ hapus</button></span></div>';
    (fx.params || []).forEach((p, pi) => {
      if (p.dataType === "texture") return;
      const wr = document.createElement("div");
      wr.className = "mc-props-row";
      wr.style.cssText = "margin-top:6px;gap:6px";
      const hasKfs = p.channel && p.channel.kfs && p.channel.kfs.length >= 2;
      wr.innerHTML = '<span style="font-size:.72rem;min-width:80px;color:var(--muted)">' + p.id + '</span>' + mcFxWidget(p.dataType, p, entry, fi, pi) + '<button type="button" class="btn sm icon" style="height:26px;padding:0 6px" data-fxkf="' + fi + ':' + pi + '" title="Tambah keyframe" ' + (p.channel.kfs && p.channel.kfs.length ? 'style="height:26px;border-color:var(--accent)"' : "") + '>◇</button>' + (hasKfs ? '<button type="button" class="btn sm icon" style="height:26px;padding:0 6px;margin-left:2px" data-fxcurve="' + fi + ':' + pi + '" title="Kurva Easing Animasi"><img src="./icons/mc_ic_anim_curve.svg" style="width:14px;height:14px;filter:brightness(0) invert(1);"></button>' : '');
      wr.querySelector("[data-v]") || wr.addEventListener("input", e => {
        const vn = wr.querySelector('[data-v="' + fi + ":" + pi + '"]');
        if (vn) vn.textContent = Number(e.target.value).toFixed(2);
      });
      row.appendChild(wr);
    });
    box.appendChild(row);
  });
  if (!l2.effects || !l2.effects.length) box.innerHTML = '<div class="hint">Belum ada efek. Buka tab Tambah Efek.</div>';
}

if (document.getElementById("mc-elembar")) {
  const btn = [...document.querySelectorAll("#mc-elembar button")].find(b => b.dataset.role === "Efek");
  if (btn) {
    btn.disabled = false;
    btn.title = "Browser efek";
    btn.onclick = mcOpenFxDialog;
  }
}

var mcActProp = "loc";
function mcKeyableOf(t, p) {
  if (p === "gain") {
    const l = mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null;
    return l ? l.gain : null;
  }
  return p === "loc" ? t.location : p === "rot" ? t.rotation : p === "sc" ? t.scale : p === "op" ? t.opacity : p === "skew" ? t.skew : p === "pivot" ? t.pivot : null;
}
function mcKfRefresh() {
  const panel = document.getElementById("mc-props");
  if (!panel) return;
  const t = readGlobalT && readGlobalT() || null;
  panel.querySelectorAll("button[data-kfp]").forEach(b => {
    const k = t && mcKeyableOf(t, b.dataset.kfp);
    b.classList.toggle("on", !!(k && k.kfs && k.kfs.length));
  });
  const cb = panel.querySelector("#mc-open-curve");
  const any = t && (["loc", "rot", "sc", "op"].some(n => {
    const k = mcKeyableOf(t, n);
    return k && k.kfs && k.kfs.length >= 2;
  }));
  cb && (cb.disabled = !any);
  panel.querySelectorAll("button[data-kfp]").forEach(b => {
    const k = t && mcKeyableOf(t, b.dataset.kfp);
    b.title = (k && k.kfs && k.kfs.length) ? "KF aktif (" + k.kfs.length + ")" : "Tambah keyframe";
  });
}
function readGlobalT() {
  const l = mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null;
  return l && l.transform ? l.transform : null;
}
function mcKfInsert(propName, optLayer) {
  const l9 = optLayer || (mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null);
  if (l9) l9.userTouched = true;
  if (propName === "gain" && l9) {
    if (!l9.gain) l9.gain = { value: [1], kfs: [] };
    else if (typeof l9.gain === "number") l9.gain = { value: [l9.gain], kfs: [] };
    const k = l9.gain;
    const snap = sceneSnapshot();
    const tt = H / 1000;
    const arr = Array.isArray(k.value) ? k.value.concat() : [Number(k.value) || 1];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = arr;
    else k.kfs.push({ t: tt, v: arr, e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    pushUndo(snap), V = true;
    primaryCanvasCtx("[EDIT] Keyframe gain @ " + tt.toFixed(3) + "s");
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch(e){}
    mcKfRefresh();
    return;
  }
  if ((propName === "stroke" || propName === "strokeWidth") && l9) {
    if (!l9.strokeKeyable) {
      const curW = l9.strokeWidth !== undefined ? Number(l9.strokeWidth) : 10;
      l9.strokeKeyable = { value: [curW], kfs: [] };
    }
    const k = l9.strokeKeyable;
    const snap = sceneSnapshot();
    const tt = H / 1000;
    const curW = l9.strokeWidth !== undefined ? Number(l9.strokeWidth) : 10;
    k.value = [curW];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = [curW];
    else k.kfs.push({ t: tt, v: [curW], e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    pushUndo(snap), V = true;
    primaryCanvasCtx("[EDIT] Keyframe stroke @ " + tt.toFixed(3) + "s");
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch(e){}
    mcKfRefresh();
    return;
  }
  if ((propName === "shadow" || propName === "shadowRadius") && l9) {
    if (!l9.shadowKeyable) {
      const curR = l9.shadowRadius !== undefined ? Number(l9.shadowRadius) : 25;
      l9.shadowKeyable = { value: [curR], kfs: [] };
    }
    const k = l9.shadowKeyable;
    const snap = sceneSnapshot();
    const tt = H / 1000;
    const curR = l9.shadowRadius !== undefined ? Number(l9.shadowRadius) : 25;
    k.value = [curR];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = [curR];
    else k.kfs.push({ t: tt, v: [curR], e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    pushUndo(snap), V = true;
    primaryCanvasCtx("[EDIT] Keyframe shadow @ " + tt.toFixed(3) + "s");
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch(e){}
    mcKfRefresh();
    return;
  }
  const t = readGlobalT();
  if (!t) return;
  const k = mcKeyableOf(t, propName);
  if (!k) return;
  const snap = sceneSnapshot();
  const tt = H / 1000;
  const arr = Array.isArray(k.value) ? k.value.concat() : [Number(k.value) || 0];
  k.kfs = k.kfs || [];
  const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.001);
  if (i >= 0) k.kfs[i].v = arr;
  else k.kfs.push({ t: tt, v: arr, e: null, easing: null });
  k.kfs.sort((x, y) => x.t - y.t);
  pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] Keyframe " + propName + " @ " + (H / 1000).toFixed(3) + "s");
  try {
    secondarySpanMs && secondarySpanMs.renderAt(H);
  } catch (e) {}
  mcKfRefresh();
}
function mcKfRemoveAt(propName, optLayer) {
  if (propName === "gain") {
    const l = optLayer || (mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null);
    const k = l ? l.gain : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return primaryCanvasCtx("[EDIT] tidak ada keyframe di playhead");
    const snap = sceneSnapshot();
    k.kfs.splice(i, 1), pushUndo(snap), V = true;
    primaryCanvasCtx("[EDIT] Keyframe gain dihapus @ " + tt.toFixed(3) + "s");
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch(e){}
    mcKfRefresh();
    return;
  }
  if (propName === "stroke" || propName === "strokeWidth") {
    const l = optLayer || (mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null);
    const k = l ? l.strokeKeyable : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return primaryCanvasCtx("[EDIT] tidak ada keyframe di playhead");
    const snap = sceneSnapshot();
    k.kfs.splice(i, 1), pushUndo(snap), V = true;
    primaryCanvasCtx("[EDIT] Keyframe stroke dihapus @ " + tt.toFixed(3) + "s");
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch(e){}
    mcKfRefresh();
    return;
  }
  if (propName === "shadow" || propName === "shadowRadius") {
    const l = optLayer || (mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null);
    const k = l ? l.shadowKeyable : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return primaryCanvasCtx("[EDIT] tidak ada keyframe di playhead");
    const snap = sceneSnapshot();
    k.kfs.splice(i, 1), pushUndo(snap), V = true;
    primaryCanvasCtx("[EDIT] Keyframe shadow dihapus @ " + tt.toFixed(3) + "s");
    try { secondarySpanMs && secondarySpanMs.renderAt(H); } catch(e){}
    mcKfRefresh();
    return;
  }
  const t = readGlobalT();
  if (!t) return;
  const k = mcKeyableOf(t, propName);
  if (!k || !k.kfs || !k.kfs.length) return;
  const tt = H / 1000;
  const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.001);
  if (i < 0) return primaryCanvasCtx("[EDIT] tidak ada keyframe di playhead");
  const snap = sceneSnapshot();
  k.kfs.splice(i, 1), pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] Keyframe " + propName + " dihapus @ " + tt.toFixed(3) + "s");
  try {
    secondarySpanMs && secondarySpanMs.renderAt(H);
  } catch (e) {}
  mcKfRefresh();
}
function mcKfSetEasing(propName, token) {
  const t = readGlobalT();
  if (!t) return;
  const k = mcKeyableOf(t, propName);
  if (!k || !k.kfs || !k.kfs.length) return;
  const snap = sceneSnapshot();
  k.kfs.forEach(f => {
    f.e = token, f.easing = obj(token);
  });
  pushUndo(snap), V = true;
  primaryCanvasCtx("[EDIT] Easing " + propName + " → " + token);
  try {
    secondarySpanMs.renderAt(H);
  } catch (e) {}
}
function mcOpenCurve(opts) {
  if (typeof window.mcOpenCurveEditor === "function") {
    window.mcOpenCurveEditor(opts);
    return;
  }
  const l = mcPropsLayerId != null ? mcResolveLayer(mcPropsLayerId) : null;
  if (!l || !l.transform || document.getElementById("mc-curve-back")) return;
  const props = [["loc", "Posisi"], ["rot", "Rotasi"], ["sc", "Skala"], ["op", "Opacity"]];
  const av = props.filter(([n]) => {
    const k = mcKeyableOf(l.transform, n);
    return k && k.kfs && k.kfs.length >= 2;
  });
  if (!av.length) return primaryCanvasCtx("[EDIT] tambah keyframe dulu (tombol ◇ di panel transform)");
  const curProp = mcActProp && av.some(a => a[0] === mcActProp) ? mcActProp : av[0][0];
  const back = document.createElement("div");
  back.id = "mc-curve-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100005;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="mc-dialog" style="max-width:460px"><h2>Curve Editor</h2>' + '<label class="field">Properti<select id="mc-curve-prop">' + av.map(([n, lab]) => '<option value="' + n + '">' + lab + "</option>").join("") + '</select></label>' + '<canvas id="mc-curve-canvas" width="420" height="150" style="width:100%;background:#0c0e14;border:1px solid var(--line2);border-radius:8px"></canvas>' + '<div class="mc-props-sec">Easing preset</div><div class="mc-chips" id="mc-curve-presets" style="margin-bottom:8px"><button type="button" class="mc-chip" data-e="linear">Linear</button><button type="button" class="mc-chip" data-e="cubicBezier 0.42 0.0 1.0 1.0">Ease In</button><button type="button" class="mc-chip" data-e="cubicBezier 0.0 0.0 0.58 1.0">Ease Out</button><button type="button" class="mc-chip" data-e="cubicBezier 0.42 0.0 0.58 1.0">Ease In-Out</button></div>' + '<button class="btn sm" type="button" id="mc-curve-delkf" style="margin-right:6px">✕ Hapus KF di playhead</button><button class="btn sm primary" type="button" id="mc-curve-close">Tutup</button></div>';
  document.body.appendChild(back);
  const sel = back.querySelector("#mc-curve-prop");
  sel.value = curProp;
  const cv = back.querySelector("#mc-curve-canvas"), g = cv.getContext("2d");
  const dur = () => val && val.totalTime || 10000;
  const draw = () => {
    const t = readGlobalT(), k = t && mcKeyableOf(t, sel.value);
    g.clearRect(0, 0, cv.width, cv.height);
    if (!k || !k.kfs || k.kfs.length < 2) return;
    const ks = [...k.kfs].sort((a, b) => a.t - b.t);
    const t0 = ks[0].t, t1 = ks[ks.length - 1].t, span = Math.max(0.001, t1 - t0);
    let mn = Infinity, mx = -Infinity;
    ks.forEach(f => f.v.forEach(v => { mn = Math.min(mn, v), mx = Math.max(mx, v); }));
    if (mx === mn) mx = mn + 1;
    const X = s => (s - t0) / span * cv.width;
    const Y = v => cv.height - (v - mn) / (mx - mn) * (cv.height - 12) - 6;

    g.strokeStyle = "rgba(255,255,255,.06)", g.beginPath();
    for (let i = 0; i <= 4; i++) { const x = i / 4 * cv.width; g.moveTo(x, 0), g.lineTo(x, cv.height); }
    g.stroke();
    g.strokeStyle = "#1fc8ee", g.beginPath();
    ks.forEach((f, i) => i ? g.lineTo(X(f.t), Y(f.v[0])) : g.moveTo(X(f.t), Y(f.v[0])));
    g.stroke();

    const pt = (H / 1000 - t0) / span * cv.width;
    g.strokeStyle = "rgba(255,150,80,.9)", g.beginPath(), g.moveTo(pt, 0), g.lineTo(pt, cv.height), g.stroke();

    ks.forEach(f => {
      g.beginPath(), g.arc(X(f.t), Y(f.v[0]), 4, 0, 7), g.fillStyle = "#fff", g.fill();
    });
  };
  sel.addEventListener("change", draw);
  back.querySelector("#mc-curve-presets").addEventListener("click", e => {
    const b = e.target.closest("button[data-e]");
    if (!b) return;
    mcKfSetEasing(sel.value, b.dataset.e), draw();
  });
  back.querySelector("#mc-curve-delkf").addEventListener("click", () => {
    mcKfRemoveAt(sel.value), draw();
  });
  back.querySelector("#mc-curve-close").addEventListener("click", () => back.remove());
  back.addEventListener("pointerdown", e => {
    if (e.target === back) back.remove();
  });
  draw();
}

(function mcAmStyle() {
  if (document.getElementById("mc-mc-style")) return;
  const s = document.createElement("style");
  s.id = "mc-mc-style";
  s.textContent = `
:root{--bg:#141720;--bg-deep:#0D1016;--bg-alt:#191B27;--panel:#202537;--surface:#1E2239;--card:#272D3D;--card2:#2F354D;--card3:#343851;--line:#2E3446;--line2:#3D4356;--text:#fff;--muted:#848C98;--hint:#9EA1A7;--accent:#00FFA9;--accent-ink:#03231A;--accent-blue:#5D9DCB;--danger:#FF4544;--radius:8px}
body{background:var(--bg);color:var(--text)}
dialog, .mc-dialog, #mc-props, #mc-elembar, .tl-ctx, #mc-add-menu{background:var(--panel);border-color:var(--line2);color:var(--text)}
#top{background:var(--panel);border-bottom:1px solid var(--line)}
#stage{background:var(--bg-deep)}
.tl-toolbar,#timeline-wrap,#panes,#transport{background:var(--bg-alt)}
#timeline-ruler{background:#151723}
#timeline-inner{background:var(--bg-alt)}
.tl-track{border-color:var(--line)}
.tl-label{color:#fff}
.tl-block{border-radius:5px;box-shadow:none}
#tl-playhead{background:#fff;width:2px}
.btn.primary{background:var(--accent)!important;color:#03231A!important;border-color:transparent!important}
.btn:not(.primary):not(.ghost){background:var(--card);border-color:var(--line2);color:var(--text)}
.btn.ghost{background:var(--card);border-color:var(--line2);color:var(--text)}
.mc-chip.on{background:var(--accent);color:#03231A!important;border-color:transparent!important}
.mc-chip{background:var(--card);border-color:var(--line2);color:var(--text)}
.card{background:var(--surface);border-color:var(--line2)}
.status-box{background:var(--card);border-color:var(--line2)}
input,select,textarea{background:var(--card);border-color:var(--line2);color:var(--text)}
.mc-sw{border-color:var(--line2)}
.mc-sw.on{border-color:#fff;outline:2px solid var(--accent)}
/* home/landing: tema terang ala MC */
#mc-landing{background:#F6F6F6}
#mc-landing .mc-logo{color:#202239;background:none;-webkit-background-clip:text;background-clip:text}
#mc-landing .mc-sub{color:#4F5858}
#mc-landing .mc-btn.primary{background:#00FFA9!important;color:#03231A!important}
.mc-recent h4{color:#202239}
.mc-recent button{background:#fff;color:#202239;border:1px solid #E3E6EC}
.mc-dialog{background:#EDEEF0;border-color:#DFE2E8;color:#202239}
.mc-dialog h2{color:#202239}
.mc-dialog label{color:#4F5858}
.mc-dialog input,.mc-dialog select,.mc-dialog textarea{background:#fff;border-color:#D9DDE4;color:#202239}
.mc-dialog .mc-chip{background:#fff;color:#202239;border-color:#D9DDE4}
.mc-dialog .mc-chip.on{background:#00FFA9;color:#03231A;border-color:transparent}
.mc-dialog .btn.primary{background:#00FFA9!important;color:#03231A!important}
.mc-dialog .mc-btn{background:var(--card);color:var(--text)}
.mc-props-sec{color:var(--muted)}
#mc-elembar button:disabled{opacity:.4}`;
  document.head.appendChild(s);
})();
(function mcBootGate() {
  const m = /\/proyek\/([A-Za-z0-9_-]{8,64})/.exec(location.pathname);
  if (m) {
    mcProjectId = m[1];
    setTimeout(() => mcOpenProject(m[1]), 0);
    return;
  }
  const q = location.search || '';
  if (/mode=(simple|instant)/.test(q) || /motioncraft=/.test(q) || /proj=/.test(q)) return;

})();
window.addEventListener("dragenter", a => {
  a.dataTransfer && [...a.dataTransfer.types].includes("Files") && (vn++, document.body.classList.add("dragging"));
}), window.addEventListener("dragleave", () => {
  vn = Math.max(0, vn - 1), vn || document.body.classList.remove("dragging");
}), window.addEventListener("dragover", a => a.preventDefault()), window.addEventListener("drop", a => {
  a.preventDefault(), vn = 0, document.body.classList.remove("dragging");
  let primaryEndMs = [...(a.dataTransfer && a.dataTransfer.files || [])];
  if (!primaryEndMs.length || !secondarySpanMs) return;
  let primaryCommitFn = primaryEndMs.filter(secondaryCanvasCtx => /\.xml$/i.test(secondaryCanvasCtx.name) || /xml/.test(secondaryCanvasCtx.type)),
    primaryNotifyFn = primaryEndMs.filter(secondaryCanvasCtx => !primaryCommitFn.includes(secondaryCanvasCtx));
  (async () => {
    primaryCommitFn.length && (await colIndex(primaryCommitFn)), primaryNotifyFn.length && (await secondaryTileSize(primaryNotifyFn));
  })().catch(secondaryCanvasCtx => primaryCanvasCtx("[IMPORT] " + secondaryCanvasCtx.message));
}), function bindTracksCtx() {
  let tracksButton = document.getElementById("timeline-tracks");
  if (!tracksButton || tracksButton.__ctxBound) return;
  tracksButton.__ctxBound = true;
  tracksButton.addEventListener("contextmenu", a => {
    let trackEl2 = a.target && a.target.closest && a.target.closest(".tl-track"),
      layerEl2 = trackEl2 && trackEl2.__layer;
    if (!layerEl2) return;
    a.preventDefault(), a.stopPropagation(), openLayerCtx(layerEl2, a.clientX, a.clientY);
  });
}();
var undoStack = [], redoStack = [];
function sceneSnapshot() {
  if (!val) return null;
  try {
    return structuredClone(val);
  } catch (e) {
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (e2) {
      return null;
    }
  }
}
function pushUndo(snap) {
  if (!snap) return;
  undoStack.push(snap), undoStack.length > 60 && undoStack.shift(), redoStack.length = 0, mcScheduleSave();
}
function applySceneSnapshot(s) {
  if (!val || !s) return false;
  for (const k of Object.keys(val)) delete val[k];
  for (const k of Object.keys(s)) val[k] = s[k];
  if (groupStack.length) {
    const map = new Map();
    mcWalkScenes(val, sc => (sc.layers || []).forEach(l => map.set(l.id, l)));
    groupStack = groupStack.map(t => {
      const l = t.layer && map.get(t.layer.id);
      return l ? {
        layer: l
      } : null;
    }).filter(Boolean);
    if (!groupStack.length) primaryAlphaVal();
  }
  try {
    secondarySpanMs && secondarySpanMs.setScene(val);
  } catch {}
  try {
    secondarySpanMs && secondarySpanMs.setImages(secondaryBoundsBox());
  } catch {}
  V = true;
  try {
    exportCfg(), footerEl(), pixelSpan();
  } catch {}
  try {
    secondarySpanMs && secondarySpanMs.renderAt(H);
  } catch {}
  mcScheduleSave();
  return true;
}
function findParentArray(layer) {
  if (!layer || !val) return null;
  if (val.layers && val.layers.indexOf(layer) >= 0) return val.layers;
  let found = null;
  const walk = scene => {
    if (found || !scene || !scene.layers) return;
    if (scene.layers.indexOf(layer) >= 0) {
      found = scene.layers;
      return;
    }
    for (const l of scene.layers) if (l.scene) walk(l.scene);
  };
  return walk(val), found;
}
function undoScene() {
  if (!undoStack.length) return primaryCanvasCtx("[UNDO] tidak ada langkah untuk dibatalkan");
  const cur = sceneSnapshot(), prev = undoStack.pop();
  cur && redoStack.push(cur), applySceneSnapshot(prev), primaryCanvasCtx("[UNDO] batalkan (" + undoStack.length + " tersisa)");
}
function redoScene() {
  if (!redoStack.length) return primaryCanvasCtx("[REDO] tidak ada langkah untuk diulang");
  const cur = sceneSnapshot(), next = redoStack.pop();
  cur && undoStack.push(cur), applySceneSnapshot(next), primaryCanvasCtx("[REDO] ulangi (" + redoStack.length + " tersisa)");
}
window.addEventListener("keydown", a => {
  if (!(a.ctrlKey || a.metaKey)) return;
  const k = (a.key || "").toLowerCase();
  if (k !== "z" && k !== "y") return;
  const tgt = a.target, tn = tgt && tgt.tagName;
  if (["INPUT", "SELECT", "TEXTAREA"].includes(tn) || tgt && tgt.isContentEditable) return;
  a.preventDefault(), (k === "y" || a.shiftKey) ? redoScene() : undoScene();
});
ui.addEventListener("change", boundsBox), boundsBox(), _a("proyek"), window.addEventListener("error", a => {
  !a || !a.message || (primaryCanvasCtx("[ERROR] " + a.message), secondaryScrollOffset(a.message));
}), window.addEventListener("unhandledrejection", a => {
  let secondaryNotifyFn = a && a.reason,
    secondaryCancelFn = secondaryNotifyFn && secondaryNotifyFn.message ? secondaryNotifyFn.message : String(secondaryNotifyFn);
  primaryCanvasCtx("[ERROR] " + secondaryCancelFn), secondaryScrollOffset(secondaryCancelFn);
}), window.MC = {
  async waitReady(a = 60000) {
    let now = Date.now();
    for (; ge;) {
      if (Date.now() - now > a) throw new Error("Timeout waiting for player idle");
      await new Promise(secondaryCanvasCtx => setTimeout(secondaryCanvasCtx, 50));
    }
    return this.getState();
  },
  getState() {
    return {
      isBusy: !!ge,
      busyLabel: fi ? fi.textContent : '',
      busyDetail: yn ? yn.textContent : '',
      title: val ? val.title || sceneFilename : '',
      width: val ? val.width : 0,
      height: val ? val.height : 0,
      durationMs: val ? val.totalTime : 0,
      fps: val && val.fps || 30,
      hasAudio: !!(D && !qe),
      exporting: !!se,
      availableProjects: this.getAvailableProjects()
    };
  },
  stopDefaultLoad() {
    if (typeof secondaryUpdateFn == "function" && secondaryUpdateFn(), D) {
      try {
        D.pause();
      } catch {}
      D = null;
    }
    charOffset("boot"), charOffset("xml"), charOffset("media"), charOffset('fx'), charOffset("video"), charOffset("audio"), primaryCanvasCtx("[MC] Default preset load cancelled for automation.");
  },
  async loadFont(a, b) {
    if (!a) throw new Error("Nama font tidak boleh kosong");
    let pendingButtonEl = '';
    if (typeof b == "string") pendingButtonEl = b;else {
      if (b instanceof File || b instanceof Blob) pendingButtonEl = URL.createObjectURL(b);else throw new Error("Sumber font tidak valid");
    }
    let replace = a.replace(/\.[^/.]+$/, ''),
      fontFace = new FontFace(replace, "url(\"" + pendingButtonEl + '\x22)');
    return await fontFace.load(), document.fonts.add(fontFace), secondarySpanMs && (secondarySpanMs.customFonts.set(replace, replace), secondarySpanMs.customFonts.set(a, replace), V = true), primaryCanvasCtx("[FONT] Font kustom \"" + replace + "\" berhasil dimuat."), {
      success: true,
      family: replace
    };
  },
  async loadPreset(a, b = null) {
    const land = document.getElementById("mc-landing");
    if (land) land.remove();
    if (this.stopDefaultLoad(), await this.waitReady(), typeof a == "string") {
      let trim = a.trim();
      if (/\.xml$/i.test(trim) || trim.startsWith("blob:") || trim.startsWith("data:")) {
        let secondaryNotifyFn = await fetch(trim);
        if (!secondaryNotifyFn.ok) throw new Error("HTTP " + secondaryNotifyFn.status + " fetching XML");
        let secondaryCancelFn = await secondaryNotifyFn.text(),
          file = new File([secondaryCancelFn], "preset.xml", {
            type: "text/xml"
          });
        await colIndex([file]);
      } else trim.includes("drive.google.com") || trim.includes("/api/drive-xml") || /^[a-zA-Z0-9_-]{25,50}$/.test(trim) ? await secondaryViewportBox(trim) : (xa && (xa.value = trim), await lineOffset(b, trim));
    } else {
      if (a instanceof File) await colIndex([a]);else throw new Error("Invalid preset source: must be URL string or File object");
    }
    return await this.waitReady(), this.getState();
  },
  getAvailableProjects() {
    return !nt || nt.options.length === 0 ? [] : [...nt.options].map(a => ({
      name: a.value,
      title: a.textContent,
      selected: a.selected
    }));
  },
  async selectProject(a) {
    if (await this.waitReady(), !xa.value) throw new Error("Belum ada link MotionCraft yang dimuat");
    return nt.value = a, await lineOffset(a), await this.waitReady(), this.getState();
  },
  getMediaSlots() {
    return val ? (val.media || []).filter(a => {
      let toLowerCase = (a.type || '').toLowerCase();
      return toLowerCase.startsWith("audio") ? false : toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || !!a.uri;
    }).map((a, b) => {
      let secondaryNotifyFn = Y.get(a.uri) || ke && ke[0] || a.uri,
        secondaryCancelFn = at.get(secondaryNotifyFn) || (secondarySpanMs && secondarySpanMs.images ? secondarySpanMs.images.get(secondaryNotifyFn) : null),
        pendingButtonEl = '';
      if (secondaryCancelFn) try {
        if (secondaryCancelFn.tagName === "IMG" && secondaryCancelFn.src) pendingButtonEl = secondaryCancelFn.src;else {
          if (secondaryCancelFn.tagName === "VIDEO") {
            let canvasEl = document.createElement("canvas");
            canvasEl.width = secondaryCancelFn.videoWidth || 160, canvasEl.height = secondaryCancelFn.videoHeight || 90;
            let ctx = canvasEl.getContext('2d');
            ctx && secondaryCancelFn.readyState >= 2 && (ctx.drawImage(secondaryCancelFn, 0, 0, canvasEl.width, canvasEl.height), pendingButtonEl = canvasEl.toDataURL("image/jpeg", 0.6));
          }
        }
      } catch {}
      let startsWith = (a.type || '').toLowerCase().startsWith("video");
      return {
        index: b,
        id: a.uri || "slot-" + b,
        name: secondaryNotifyFn,
        type: startsWith ? "video" : "image",
        previewUrl: pendingButtonEl,
        isReplaceable: true
      };
    }) : [];
  },
  async applyMedia(a, b) {
    if (await this.waitReady(), !val) throw new Error("No scene loaded");
    let getMediaSlots = this.getMediaSlots(),
      secondaryNotifyFn = null;
    if (typeof a == "number" ? secondaryNotifyFn = getMediaSlots[a] : secondaryNotifyFn = getMediaSlots.find(secondaryCanvasCtx => secondaryCanvasCtx.id === a || secondaryCanvasCtx.name === a), !secondaryNotifyFn) throw new Error("Slot media \"" + a + "\" tidak ditemukan");
    let secondaryCancelFn = null;
    if (b instanceof File) secondaryCancelFn = b;else {
      if (b instanceof Blob) secondaryCancelFn = new File([b], secondaryNotifyFn.name, {
        type: b.type || "image/png"
      });else {
        if (typeof b == "string") {
          if (b.startsWith("data:") || b.startsWith("blob:")) {
            let secondaryCharOffset = await (await fetch(b)).blob();
            secondaryCancelFn = new File([secondaryCharOffset], secondaryNotifyFn.name, {
              type: secondaryCharOffset.type || "image/png"
            });
          } else {
            let secondaryCharOffset = await fetch(b);
            if (!secondaryCharOffset.ok) throw new Error("HTTP " + secondaryCharOffset.status + " fetching media URL");
            let secondaryCleanupFn = await secondaryCharOffset.blob();
            secondaryCancelFn = new File([secondaryCleanupFn], secondaryNotifyFn.name, {
              type: secondaryCleanupFn.type || "image/png"
            });
          }
        }
      }
    }
    if (!secondaryCancelFn) throw new Error("Invalid media input");
    let secondaryLabelEl = {
      name: secondaryCancelFn.name,
      src: URL.createObjectURL(secondaryCancelFn)
    };
    return Et.set(secondaryCancelFn.name, secondaryLabelEl), ce.push(secondaryLabelEl), ke.includes(secondaryCancelFn.name) || ke.push(secondaryCancelFn.name), Y.set(secondaryNotifyFn.id, secondaryCancelFn.name), await secondaryEntryList("media:pick", "Memuat " + secondaryCancelFn.name + '…', async () => {
      await heightPx(secondaryCancelFn.name), secondarySpanMs.setImages(secondaryBoundsBox()), V = true;
    }), footerEl(), pixelSpan(), await this.waitReady(), {
      success: true,
      slotId: secondaryNotifyFn.id
    };
  },
  async setAudio(a) {
    if (await this.waitReady(), typeof a == "string") {
      let trim = a.trim();
      trim.includes("tiktok.com") || trim.includes("/api/tiktok") ? (_o.value = trim, await primaryInputEl()) : trim.includes("drive.google.com") || trim.includes("/api/drive-media") ? (Na.value = trim, await pathCmds()) : viewportBox(trim, trim.split('/').pop());
    } else {
      if (a instanceof File || a instanceof Blob) {
        let url = URL.createObjectURL(a),
          secondaryNotifyFn = a.name || "custom-audio.mp3";
        Me.push({
          name: secondaryNotifyFn,
          src: url
        }), ye.set(secondaryNotifyFn, url), viewportBox(url, secondaryNotifyFn);
      } else throw new Error("Invalid audio input");
    }
    return await this.waitReady(), {
      success: true,
      audioSrc: kt
    };
  },
  $e: [],
  onLog(a) {
    typeof a == "function" && this.$e.push(a);
  },
  getRenderProgress() {
    let secondaryLabelEl = {
      status: ae,
      error: pt || null,
      statsText: Nt ? Nt.textContent : ''
    };
    if (!se) return {
      exporting: false,
      progressPct: ae === "success" ? 100 : 0,
      currentFrame: 0,
      totalFrames: 0,
      phase: ae === "idle" ? "idle" : ae,
      ...secondaryLabelEl
    };
    let secondaryNotifyFn = Number(runtimeRef.max) || 1,
      secondaryCancelFn = Number(runtimeRef.value) || 0;
    return {
      exporting: true,
      phase: "running",
      progressPct: Math.min(100, Math.round(secondaryCancelFn / secondaryNotifyFn * 100)),
      currentFrame: secondaryCancelFn,
      totalFrames: secondaryNotifyFn,
      ...secondaryLabelEl
    };
  },
  async checkExportSupport(a = {}) {
    let secondaryNotifyFn = a.resolution || 720,
      secondaryCancelFn = a.fps || 30,
      secondaryCharOffset = val && val.height ? val.width / val.height : 1,
      secondaryCleanupFn = secondaryCharOffset < 1 ? Math.round(secondaryNotifyFn / secondaryCharOffset) : secondaryNotifyFn,
      round = Math.round(secondaryCleanupFn * secondaryCharOffset),
      secondarySlotIndex = a.needAudio !== void 0 ? !!a.needAudio : !!(ee.length > 0 || kt);
    return primaryParamEntry({
      width: round,
      height: secondaryCleanupFn,
      bitrate: a.bitrate || 6000000,
      fps: secondaryCancelFn,
      needAudio: secondarySlotIndex
    });
  },
  cancelRender() {
    return se ? (De = true, Ea && Ea.click(), primaryCanvasCtx("[MC] Rendering video dibatalkan via API window.MC.cancelRender()"), true) : false;
  },
  async renderVideo(a = {}) {
    if (await this.waitReady(), !val) throw new Error("No scene loaded");
    let secondaryNotifyFn = a.resolution || 720,
      secondaryCancelFn = a.fps || 30,
      secondaryCharOffset = typeof a.quality == "number" ? Math.min(2, Math.max(0.04, a.quality)) : a.quality === "high" ? 0.12 : a.quality === "low" ? 0.04 : 0.08;
    Po.value = String(secondaryNotifyFn), Dt.value = String(secondaryCancelFn), Si.value = String(secondaryCharOffset);
    let secondaryCleanupFn = typeof a.onProgress == "function" ? a.onProgress : null,
      primaryEntryList = thumbEl();
    for (; se;) {
      if (secondaryCleanupFn) try {
        secondaryCleanupFn(this.getRenderProgress());
      } catch {}
      await new Promise(secondaryCanvasCtx => setTimeout(secondaryCanvasCtx, 100));
    }
    if (await primaryEntryList, ae === "cancelled") throw new Error("Render video dibatalkan oleh pengguna/skrip");
    if (ae === "failed") throw new Error(pt || "Render video gagal");
    if (ae !== "success" || !Ve) throw new Error("Render video gagal: status " + ae);
    let secondarySlotIndex = await (await fetch(Ve)).blob(),
      reader = new FileReader(),
      promise = new Promise((secondaryCanvasCtx, b) => {
        reader.onloadend = () => secondaryCanvasCtx(reader.result), reader.onerror = b;
      });
    reader.readAsDataURL(secondarySlotIndex);
    let secondaryDeltaMs = await promise,
      secondaryLabelEl = {
        success: true,
        durationSec: val.totalTime / 1000,
        blobUrl: Ve,
        base64: secondaryDeltaMs,
        sizeBytes: secondarySlotIndex.size,
        type: secondarySlotIndex.type
      };
    if (secondaryCleanupFn) try {
      secondaryCleanupFn({
        exporting: false,
        progressPct: 100,
        statsText: Nt ? Nt.textContent : ''
      });
    } catch {}
    return secondaryLabelEl;
  }
};
window.__MC_INTERNAL = {
  get val() { return val; },
  get secondarySpanMs() { return secondarySpanMs; },
  get w() { return val ? val.width : (typeof re !== 'undefined' && re ? re.width : 0); },
  set w(v) {
    if (val) {
      const num = Math.round(v);
      val.width = num;
      val.exportWidth = num;
      if (typeof re !== 'undefined' && re) re.width = num;
      if (typeof secondarySpanMs !== 'undefined' && secondarySpanMs && typeof secondarySpanMs.setResolution === 'function') {
        secondarySpanMs.setResolution(val.height || 720);
      }
    }
  },
  get h() { return val ? val.height : (typeof re !== 'undefined' && re ? re.height : 0); },
  set h(v) {
    if (val) {
      const num = Math.round(v);
      val.height = num;
      val.exportHeight = num;
      if (typeof re !== 'undefined' && re) re.height = num;
      if (typeof secondarySpanMs !== 'undefined' && secondarySpanMs && typeof secondarySpanMs.setResolution === 'function') {
        secondarySpanMs.setResolution(num);
      }
    }
  },
  get H() { return H; },
  set H(v) { H = v; },
  set V(v) { V = v; },
  get mcMulti() { return mcMulti; },
  sceneSnapshot,
  undoScene,
  redoScene,
  pushUndo,
  applySceneSnapshot,
  parseHexColor,
  primaryPixelSpan,
  mcHexFrom,
  mcLayerCur,
  mcPropsRefresh,
  mcSetKeyable,
  mcKfInsert,
  mcKfRemoveAt,
  mcKfSetEasing,
  mcOpenCurve,
  mcKeyableOf,
  obj,
  _r,
  primaryCanvasCtx,
  exportCfg,
  findParentArray,
  mcId,
  mcMeta,
  mcParseLayer,
  mcTransformXml,
  mcHandle21InContext,
  mcScheduleSave,
  selectLayer: l => primaryLayerItem(l),
  deselectLayer: () => primaryLayerItem(null),
  get isPlaying() { return activeFrameTime; },
  togglePlay: () => primaryShapeDef(!activeFrameTime),
  play: () => primaryShapeDef(true),
  pause: () => primaryShapeDef(false),
  seek: (t) => pendingOverlayEl(t),
  splitLayerAt,
  deleteLayer,
  duplicateLayer,
  mcAddMediaFile: (file) => mcAddMediaFile(file),
  mcAddNull: () => mcAddNull(),
  mcAddCamera: () => mcAddCamera(),
  setCameraViewEnabled: (enabled) => {
    if (secondarySpanMs) {
      secondarySpanMs.cameraViewEnabled = !!enabled;
      V = true;
      if (secondarySpanMs.renderAt) secondarySpanMs.renderAt(H);
    }
  },
  mcAddGroup: () => mcAddGroup(),
  resolveHierarchy: (sc) => secondaryFontEntry(sc || val),
  setLayerParent: (layer, parentId) => {
    if (!layer) return;
    const snap = sceneSnapshot ? sceneSnapshot() : null;
    layer.parentId = parentId || '';
    if (val) secondaryFontEntry(val);
    if (snap && pushUndo) pushUndo(snap);
    V = true;
    if (secondarySpanMs && secondarySpanMs.renderAt) secondarySpanMs.renderAt(H);
    if (typeof mcScheduleSave === "function") mcScheduleSave();
  },
  mcCopyLayers: (layers) => mcCopyLayers(layers),
  mcPasteLayers: () => mcPasteLayers(),
  mcCopyStyle: (layer) => mcCopyStyle(layer),
  mcPasteStyle: (options) => mcPasteStyle(options),
  mcMultiSelectAll: () => mcMultiSelectAll(),
  mcTrimSide,
  mcSetLayerSpeed,
  mcRetime,
  mcToggleFreezeFrame,
  mcToggleReverse,
  mcSetSpeedCurve,
  mcMuteToggle,
  mcOpenTextDlg,
  get bookmarks() { return be; },
  addBookmark: (t) => { be.push(t); secondaryScaleVal(); V = true; if (val) val.bookmarks = be.slice(); blendSpec(); },
  removeBookmark: (t) => { be = be.filter(b => Math.abs(b - t) > 100); secondaryScaleVal(); V = true; if (val) val.bookmarks = be.slice(); blendSpec(); },
  toggleBookmark: () => primaryScaleVal(),
  jumpPrevKeyframeOrBookmark: (l) => jumpPrevKeyframeOrBookmark(l),
  jumpNextKeyframeOrBookmark: (l) => jumpNextKeyframeOrBookmark(l),
  mcMultiGroup: (mode) => mcMultiGroup(mode),
  mcUngroup: (l) => mcUngroup(l),
  mcEnterGroup: (l) => mcEnterGroup(l),
  mcExitGroup: () => mcExitGroup(),
  mcMultiToggle: (id) => mcMultiToggle(id),
  mcMultiClear: () => mcMultiClear(),
  mcMultiIds: () => mcMultiIds(),
  mcMultiDelete: () => mcMultiDelete(),
  mcMultiAlignScreen: (mode) => mcMultiAlignScreen(mode),
  mcMultiAlignTimeline: (mode) => mcMultiAlignTimeline(mode),
  mcMultiTrimLeft: () => mcTrimSide("l"),
  mcMultiTrimRight: () => mcTrimSide("r"),
  mcMultiSplit: () => splitLayerAt(),
  isGroup: (l) => secondaryPitchFlag(l),
  get groupStack() { return groupStack; },
  stepFrame: (delta) => {
    let fps = val ? val.fps || 30 : 30;
    pendingOverlayEl(Math.max(0, Math.min(val ? val.totalTime : 0, H + (delta * 1000 / fps))));
  },
  buildTimeline: () => { try { scaleVal(); } catch(e){} },
  fitCanvas: () => { try { getPos(); } catch(e){} },
  refreshScene: () => { try { primaryTargetRect(); } catch(e){} },
  mcSerializeScene: () => { try { return mcSerializeScene(); } catch(e){ return ''; } },
  mcOpenProject: (id) => mcOpenProject(id),
  mcProjectXml: (cfg) => mcProjectXml(cfg),
  mcNewId: () => mcNewId(),
  mcSaveProject: () => mcSaveProject(),
  openEffectPicker: (layer) => secondaryAlphaVal(layer, 0, 0),
  addAudioLayer: (file, optName, optDurMs) => {
    if (!file) return;
    const snap = sceneSnapshot ? sceneSnapshot() : null;
    const audioId = "audio_" + Date.now().toString(36);
    let audioUrl = "";
    let audioName = "";
    if (typeof file === "string") {
      audioUrl = file;
      audioName = optName || file.split("/").pop().replace(/\.[^/.]+$/, "") || "Audio";
    } else if (file && file.url) {
      audioUrl = file.url;
      audioName = file.name || optName || "Audio";
    } else if (file instanceof Blob || file instanceof File) {
      audioUrl = URL.createObjectURL(file);
      audioName = file.name || optName || "Audio";
    } else {
      return;
    }
    ye.set(audioName, audioUrl);
    ye.set(audioUrl, audioUrl);
    Me.push({ name: audioName, src: audioUrl });
    fe.set(audioId, audioName);
    const tempAudio = new Audio(audioUrl);
    const commitLayer = (durMs) => {
      const newLayer = {
        id: audioId,
        tag: "audio",
        label: audioName.replace(/\.[^/.]+$/, "") || "Audio",
        src: audioUrl,
        startTime: H || 0,
        endTime: (H || 0) + (durMs || 5000),
        inTime: 0,
        outTime: durMs || 5000,
        speed: 1,
        gain: { value: [1], kfs: [] },
        transform: {
          location: { value: [0, 0, 0], kfs: [] },
          scale: { value: [1, 1], kfs: [] },
          rotation: { value: [0], kfs: [] },
          opacity: { value: [1], kfs: [] }
        },
        effects: []
      };
      if (val && val.layers) {
        val.layers.push(newLayer);
        if (snap && pushUndo) pushUndo(snap);
        V = true;
        if (val.totalTime < newLayer.endTime) {
          val.totalTime = newLayer.endTime;
        }
        try { primaryMuteState(); } catch(e){}
        try { primaryKeyframeRec({ force: true }); } catch(e){}
        if (exportCfg) exportCfg();
        if (primaryLayerItem) primaryLayerItem(newLayer);
        if (secondarySpanMs && secondarySpanMs.renderAt) secondarySpanMs.renderAt(H);
        decodeAudioPeaks(newLayer, audioUrl);
        primaryCanvasCtx("[AUDIO] Layer audio ditambahkan: " + audioName);
      }
    };
    if (optDurMs && optDurMs > 0) {
      commitLayer(optDurMs);
    } else {
      tempAudio.addEventListener("loadedmetadata", () => {
        const durSec = tempAudio.duration && !isNaN(tempAudio.duration) ? tempAudio.duration : 5;
        commitLayer(Math.round(durSec * 1000));
      });
      tempAudio.addEventListener("error", () => {
        commitLayer(5000);
      });
    }
  },
  mcSetAudioGain: (layer, gainVal) => {
    if (!layer) return;
    const g = Math.max(0, Number(gainVal) || 0);
    if (!layer.gain) layer.gain = { value: [g], kfs: [] };
    else if (Array.isArray(layer.gain.value)) layer.gain.value[0] = g;
    else layer.gain = { value: [g], kfs: [] };
    layer.userTouched = true;
    for (let tr of ee) {
      if (tr.layer === layer || tr.id === layer.id) {
        if (tr.gainNode) {
          try {
            if (window.__AM_AUDIO_CTX && window.__AM_AUDIO_CTX.state === "suspended") {
              window.__AM_AUDIO_CTX.resume();
            }
            tr.gainNode.gain.value = g;
            tr.el.volume = 1;
          } catch(e) {
            tr.el.volume = Math.max(0, Math.min(1, g));
          }
        } else {
          tr.el.volume = Math.max(0, Math.min(1, g));
        }
      }
    }
    V = true;
  },
  replaceMediaForLayer: (layer, file) => replaceMediaForLayer(layer, file),
  get mcProjectId() { return mcProjectId; },
  set mcProjectId(v) { mcProjectId = v; },
  startVideoExport: async (opts = {}) => {
    if (opts.resolution) {
      const el = document.getElementById("expRes");
      if (el) el.value = String(opts.resolution);
    }
    if (opts.fps) {
      const el = document.getElementById("expFps");
      if (el) el.value = String(opts.fps);
    }
    if (opts.bitrate != null) {
      const el = document.getElementById("expBitrate");
      if (el) el.value = String(opts.bitrate);
    }
    if (opts.codec) {
      const el = document.getElementById("expCodec");
      if (el) el.value = String(opts.codec);
    }
    return thumbEl();
  },
  cancelVideoExport: () => {
    De = true;
    const ea = document.getElementById("expCancel");
    if (ea) ea.click();
  },
  exportCurrentFrameBlob: async () => {
    if (!secondarySpanMs) return null;
    secondarySpanMs.renderAt(H);
    const canvas = re || document.getElementById("view");
    if (!canvas) return null;
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  },
  exportImageSequenceZip: async (onProg, isCanc) => {
    if (!secondarySpanMs || !val) return null;
    const total = val.totalTime || 0;
    const fps = retryCount() || 30;
    const stepMs = 1000 / fps;
    const framesCount = Math.max(1, Math.round(total / stepMs));
    const entries = [];
    const origH = H;
    const cancelFn = isCanc || (() => De);
    try {
      secondarySpanMs.setMediaMode("export");
      for (let i = 0; i < framesCount; i++) {
        if (cancelFn()) break;
        const curMs = Math.min(total, i * stepMs);
        secondarySpanMs.renderAt(curMs);
        const canvas = re || document.getElementById("view");
        const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
        const buf = new Uint8Array(await blob.arrayBuffer());
        const name = "frame_" + String(i + 1).padStart(5, "0") + ".png";
        entries.push({ name, data: buf });
        if (onProg) onProg({ frame: i + 1, total: framesCount, pct: Math.round(((i + 1) / framesCount) * 100) });
      }
    } finally {
      secondarySpanMs.setMediaMode("preview");
      secondarySpanMs.renderAt(origH);
    }
    if (!entries.length || cancelFn()) return null;
    return createZipFromEntries(entries);
  },
  parseHexColor,
  mcEffectObjFromXml,
  mcAddFxToLayer,
  mcFxWriteChannel,
  mcFxParamDef,
  loadEffect: async (id) => {
    if (secondarySpanMs && typeof secondarySpanMs.loadEffect === "function") return await secondarySpanMs.loadEffect(id);
    return false;
  },
  getLastExport: () => window.__MC_INTERNAL._lastExport || null
};
function createZipFromEntries(entries) {
  let totalSize = 0;
  for (const e of entries) {
    totalSize += 30 + e.name.length + e.data.length + 46 + e.name.length;
  }
  totalSize += 22;
  const buf = new Uint8Array(totalSize);
  const view = new DataView(buf.buffer);
  let offset = 0;
  const cdOffsets = [];

  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
    crcTable[i] = c;
  }
  function calcCrc(r) {
    let c = -1;
    for (let i = 0; i < r.length; i++) c = (c >>> 8) ^ crcTable[(c ^ r[i]) & 0xFF];
    return (c ^ -1) >>> 0;
  }

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const nameBytes = new TextEncoder().encode(e.name);
    const crc = calcCrc(e.data);
    cdOffsets.push({ offset, nameBytes, size: e.data.length, crc });

    view.setUint32(offset, 0x04034b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 0, true);
    view.setUint16(offset + 8, 0, true);
    view.setUint16(offset + 10, 0, true);
    view.setUint16(offset + 12, 0, true);
    view.setUint32(offset + 14, crc, true);
    view.setUint32(offset + 18, e.data.length, true);
    view.setUint32(offset + 22, e.data.length, true);
    view.setUint16(offset + 26, nameBytes.length, true);
    view.setUint16(offset + 28, 0, true);
    buf.set(nameBytes, offset + 30);
    offset += 30 + nameBytes.length;
    buf.set(e.data, offset);
    offset += e.data.length;
  }

  const cdStart = offset;
  for (let i = 0; i < cdOffsets.length; i++) {
    const item = cdOffsets[i];
    view.setUint32(offset, 0x02014b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 20, true);
    view.setUint16(offset + 8, 0, true);
    view.setUint16(offset + 10, 0, true);
    view.setUint16(offset + 12, 0, true);
    view.setUint16(offset + 14, 0, true);
    view.setUint32(offset + 16, item.crc, true);
    view.setUint32(offset + 20, item.size, true);
    view.setUint32(offset + 24, item.size, true);
    view.setUint16(offset + 28, item.nameBytes.length, true);
    view.setUint16(offset + 30, 0, true);
    view.setUint16(offset + 32, 0, true);
    view.setUint16(offset + 34, 0, true);
    view.setUint16(offset + 36, 0, true);
    view.setUint32(offset + 38, 0, true);
    view.setUint32(offset + 42, item.offset, true);
    buf.set(item.nameBytes, offset + 46);
    offset += 46 + item.nameBytes.length;
  }

  const cdSize = offset - cdStart;
  view.setUint32(offset, 0x06054b50, true);
  view.setUint16(offset + 4, 0, true);
  view.setUint16(offset + 6, 0, true);
  view.setUint16(offset + 8, cdOffsets.length, true);
  view.setUint16(offset + 10, cdOffsets.length, true);
  view.setUint32(offset + 12, cdSize, true);
  view.setUint32(offset + 16, cdStart, true);
  view.setUint16(offset + 20, 0, true);
  offset += 22;

  return new Blob([buf.subarray(0, offset)], { type: "application/zip" });
}
try {
  const origRenderAt = WebGLRenderEngine.prototype.renderAt;
  WebGLRenderEngine.prototype.renderAt = function() {
    const r = origRenderAt.apply(this, arguments);
    try { if (typeof window.mcOnRender === "function") window.mcOnRender(arguments[0]); } catch (e) {}
    return r;
  };
} catch (e) {}
var ed = primaryCanvasCtx;
primaryCanvasCtx = function (a) {
  if (ed(a), window.MC && Array.isArray(window.MC.$e)) {
    for (let secondaryNotifyFn of window.MC.$e) try {
      secondaryNotifyFn(a);
    } catch {}
  }
};
var Ia = [],
  Ni = [],
  ot = -1;
function getEl2(a) {
  return document.getElementById(a);
}
function _i(a, b, c) {
  let inputEl = document.createElement("input");
  inputEl.type = "file", inputEl.accept = a, inputEl.multiple = !!b, inputEl.onchange = () => {
    let primaryEndMs = [...inputEl.files];
    primaryEndMs.length && c(primaryEndMs);
  }, inputEl.click();
}
function byteCount(a) {
  document.querySelectorAll("#sTabs .s-tab").forEach(secondaryCanvasCtx => secondaryCanvasCtx.classList.toggle("active", secondaryCanvasCtx.dataset.s === a));
  for (let secondaryNotifyFn of ["media", "audio", "text"]) getEl2("sp-" + secondaryNotifyFn).hidden = secondaryNotifyFn !== a;
}
function muteState(a) {
  Ia = a;
  let primaryEntryList = getEl2("sMediaStrip");
  if (primaryEntryList) {
    if (primaryEntryList.innerHTML = '', getEl2("sFillAll").hidden = a.length < 2, !a.length) {
      primaryEntryList.innerHTML = "<div class=\"s-empty\">Preset ini tidak memakai foto atau video.</div>";
      return;
    }
    a.forEach((secondaryCanvasCtx, b) => {
      let buttonEl = document.createElement("button");
      buttonEl.type = "button", buttonEl.className = "s-tile", buttonEl.setAttribute("aria-label", "Ganti media " + (b + 1));
      let secondaryNotifyFn = Y.get(secondaryCanvasCtx.uri) || ke[0] || '';
      buttonEl.appendChild(primaryGroupNode(secondaryNotifyFn, "s-thumb", {
        preview: false
      }));
      let spanEl = document.createElement("span");
      spanEl.className = "s-num", spanEl.textContent = String(b + 1);
      let spanEl2 = document.createElement("span");
      spanEl2.className = "s-swap", spanEl2.innerHTML = "<svg class=\"i\"><use href=\"#i-upload\"/></svg>", buttonEl.appendChild(spanEl), buttonEl.appendChild(spanEl2), buttonEl.addEventListener("click", () => {
        _i("image/*,video/*", false, ([primaryFrameTime]) => colorRgba(secondaryCanvasCtx, primaryFrameTime).catch(a4 => primaryCanvasCtx("[SIMPLE] " + a4.message)));
      }), primaryEntryList.appendChild(buttonEl);
    });
  }
}
async function secondaryFilterFn(a, b) {
  Y.set(a.uri, b), await heightPx(b);
}
async function colorRgba(a, b) {
  let secondaryNotifyFn = ce.length;
  await secondaryTileSize([b]);
  let secondaryCancelFn = ce[ce.length - 1];
  !secondaryCancelFn || ce.length === secondaryNotifyFn || (await secondaryEntryList("media:pick", "Memuat " + secondaryCancelFn.name + '…', async () => {
    await secondaryFilterFn(a, secondaryCancelFn.name), secondarySpanMs.setImages(secondaryBoundsBox()), V = true;
  }), footerEl(), pixelSpan());
}
async function primaryEffectSpec(a) {
  let secondaryNotifyFn = ce.length;
  await secondaryTileSize(a);
  let slice = ce.slice(secondaryNotifyFn);
  slice.length && (await secondaryEntryList("media:pick", "Memasang media…", async () => {
    for (let n = 0; n < Ia.length && n < slice.length; n++) await secondaryFilterFn(Ia[n], slice[n].name);
    secondarySpanMs.setImages(secondaryBoundsBox()), V = true;
  }), footerEl(), pixelSpan());
}
function loopState(a) {
  let primaryEntryList = getEl2("sAudioList");
  if (primaryEntryList) {
    if (primaryEntryList.innerHTML = '', !a.length) {
      primaryEntryList.innerHTML = "<div class=\"s-empty\" style=\"padding-left:14px\">Preset ini tidak punya audio.</div>";
      return;
    }
    a.forEach((secondaryCanvasCtx, b) => {
      let divEl = document.createElement("div");
      divEl.className = "s-row";
      let secondaryNotifyFn = fe.get(secondaryCanvasCtx.id) || '';
      divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-music\"/></svg>\n            <div class=\"s-row-body\">\n                <div class=\"s-row-title\"></div>\n                <div class=\"s-row-sub\"></div>\n            </div>", divEl.querySelector(".s-row-title").textContent = a.length > 1 ? "Audio " + (b + 1) : "Audio", divEl.querySelector(".s-row-sub").textContent = secondaryNotifyFn || secondaryCanvasCtx.label || '-';
      let buttonEl = document.createElement("button");
      buttonEl.type = "button", buttonEl.className = "btn sm", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>Ganti", buttonEl.addEventListener("click", () => {
        _i("audio/*,video/*", false, ([primaryFrameTime]) => {
          let secondaryCancelFn = val ? secondaryFrameTime(val, 0, [])[0] : null,
            secondaryCharOffset = secondaryCancelFn ? secondaryCancelFn.layer.id || "audio-0" : "main-audio",
            secondaryOffsetVec = fe.get(secondaryCharOffset);
          fe.set(secondaryCanvasCtx.id, primaryFrameTime.name), primaryPathCmds(primaryFrameTime), secondaryCanvasCtx.id !== secondaryCharOffset && (secondaryOffsetVec ? fe.set(secondaryCharOffset, secondaryOffsetVec) : fe.delete(secondaryCharOffset), primaryMuteState(), primaryKeyframeRec({
            force: true
          }), frameData()), primaryCanvasCtx("[SIMPLE] Audio " + (b + 1) + " diganti: " + primaryFrameTime.name);
        });
      }), divEl.appendChild(buttonEl), primaryEntryList.appendChild(divEl);
    });
  }
}
function rulerEl(a, b, c, d) {
  for (let secondaryNotifyFn of a || []) {
    if (!secondaryNotifyFn) continue;
    if (String(secondaryNotifyFn.tag || '').toLowerCase() === "text") {
      let secondaryCancelFn = b + (secondaryNotifyFn.startTime || 0);
      c.push({
        layer: secondaryNotifyFn,
        start: secondaryCancelFn,
        end: b + (Number(secondaryNotifyFn.endTime) || (secondaryNotifyFn.startTime || 0) + 1000)
      });
    } else {
      if (secondaryPitchFlag(secondaryNotifyFn)) {
        if (d.has(secondaryNotifyFn.scene)) continue;
        d.add(secondaryNotifyFn.scene), rulerEl(secondaryNotifyFn.scene.layers, b + (secondaryNotifyFn.startTime || 0), c, d);
      }
    }
  }
}
function playState() {
  if (!val) return;
  let primaryEndMs = [];
  rulerEl(val.layers, 0, primaryEndMs, new Set()), Ni = primaryEndMs, ot >= primaryEndMs.length && (ot = -1);
  let primaryEntryList = getEl2("sTextStrip");
  primaryEntryList.innerHTML = '', primaryEndMs.length || (primaryEntryList.innerHTML = "<div class=\"s-empty\">Preset ini tidak punya layer teks.</div>"), primaryEndMs.forEach((a, b) => {
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "s-chip" + (b === ot ? " on" : ''), buttonEl.textContent = String(a.layer.textContent || '').trim() || "(kosong)", buttonEl.addEventListener("click", () => passIndex(b)), primaryEntryList.appendChild(buttonEl);
  }), getEl2("sTextEditWrap").hidden = ot < 0, dirtyFlag();
}
function passIndex(a) {
  let secondaryNotifyFn = Ni[a];
  if (!secondaryNotifyFn) return;
  ot = a, [...getEl2("sTextStrip").children].forEach((secondaryCanvasCtx, b) => secondaryCanvasCtx.classList && secondaryCanvasCtx.classList.toggle('on', b === a)), getEl2("sTextEditWrap").hidden = false, getEl2("sTextEdit").value = secondaryNotifyFn.layer.textContent || '';
  let formatFn = Math.max(0, secondaryNotifyFn.end - secondaryNotifyFn.start);
  pendingOverlayEl(secondaryNotifyFn.start + Math.min(800, formatFn / 2));
}
function primarySlotIndex() {
  let map = new Map();
  for (let secondaryNotifyFn of Ni) {
    let secondaryCancelFn = secondaryNotifyFn.layer.font || '';
    if (!secondaryCancelFn.includes("imported?name=")) continue;
    let match = secondaryCancelFn.match(/name=([^&]+)/);
    if (!match) continue;
    let primaryEntryList = decodeURIComponent(match[1]);
    map.set(primaryEntryList.replace(/\.[^/.]+$/, ''), primaryEntryList);
  }
  return map;
}
function dirtyFlag() {
  let primaryEntryList = getEl2("sFontBox");
  if (!primaryEntryList) return;
  primaryEntryList.innerHTML = '';
  let primaryColumnEl = primarySlotIndex(),
    primaryIndexMap = (a, b) => !!(secondarySpanMs && secondarySpanMs.customFonts && (secondarySpanMs.customFonts.has(a) || secondarySpanMs.customFonts.has(b))),
    primaryStateMap = a => _i(".ttf,.otf,.woff,.woff2", false, async ([secondaryCanvasCtx]) => {
      try {
        await window.MC.loadFont(a || secondaryCanvasCtx.name, secondaryCanvasCtx);
      } catch (secondaryNotifyFn) {
        alert("Gagal memuat font: " + secondaryNotifyFn.message);
      }
      dirtyFlag();
    });
  if (!primaryColumnEl.size) {
    let divEl = document.createElement("div");
    divEl.className = "s-row", divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-type\"/></svg><div class=\"s-row-body\"><div class=\"s-row-title\">Font kustom</div><div class=\"s-row-sub\">Preset ini tidak meminta font impor</div></div>";
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn sm", buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>Import font", buttonEl.addEventListener("click", () => primaryStateMap(null)), divEl.appendChild(buttonEl), primaryEntryList.appendChild(divEl);
    return;
  }
  for (let [secondaryNotifyFn, secondaryCancelFn] of primaryColumnEl) {
    let primaryOutputList = primaryIndexMap(secondaryNotifyFn, secondaryCancelFn),
      divEl = document.createElement("div");
    divEl.className = "s-row", divEl.innerHTML = "<svg class=\"i\"><use href=\"#i-type\"/></svg><div class=\"s-row-body\"><div class=\"s-row-title\"></div><div class=\"s-row-sub\"></div></div>", divEl.querySelector(".s-row-title").textContent = secondaryNotifyFn, divEl.querySelector(".s-row-sub").textContent = primaryOutputList ? "Font aktif" : "Belum diimport";
    let buttonEl = document.createElement("button");
    buttonEl.type = "button", buttonEl.className = "btn sm" + (primaryOutputList ? '' : " primary"), buttonEl.innerHTML = "<svg class=\"i sm\"><use href=\"#i-upload\"/></svg>" + (primaryOutputList ? "Ganti font" : "Import font"), buttonEl.addEventListener("click", () => primaryStateMap(secondaryNotifyFn)), divEl.appendChild(buttonEl), primaryEntryList.appendChild(divEl);
  }
}
function curveSpec(a) {
  let url = new URL(location.href);
  a ? url.searchParams.set("mode", "simple") : url.searchParams.delete("mode"), location.href = url.toString();
}
function primaryOffsetVec(a) {
  let primaryEntryList = getEl2("sp-start");
  if (primaryEntryList) {
    primaryEntryList.hidden = !a;
    for (let secondaryNotifyFn of ["sp-media", "sp-audio", "sp-text", "sTabs", "sTransport"]) {
      let primaryColumnEl = getEl2(secondaryNotifyFn);
      primaryColumnEl && (primaryColumnEl.hidden = !!a);
    }
    a ? (getEl2("sTitle").textContent = "Masukkan link MotionCraft", getEl2("sMotionCraftError").hidden = true, getEl2("sMotionCraftInput").focus({
      preventScroll: true
    })) : (getEl2("sTabs").hidden = false, getEl2("sTransport").hidden = false);
  }
}
async function pendingStatusEl() {
  let primaryEntryList = getEl2("sMotionCraftInput"),
    primaryColumnEl = getEl2("sMotionCraftError"),
    secondaryNotifyFn = primaryEntryList ? primaryEntryList.value.trim() : '';
  if (!secondaryNotifyFn) {
    primaryColumnEl.textContent = "Masukkan link MotionCraft dulu.", primaryColumnEl.hidden = false;
    return;
  }
  primaryColumnEl.hidden = true;
  let primaryOutputList = getEl2("sMotionCraftLoad");
  primaryOutputList && (primaryOutputList.disabled = true);
  try {
    await window.MC.loadPreset(secondaryNotifyFn), primaryOffsetVec(false), byteCount("media");
  } catch (secondaryCancelFn) {
    primaryColumnEl.textContent = "Gagal membuka preset: " + secondaryCancelFn.message, primaryColumnEl.hidden = false, primaryCanvasCtx("[SIMPLE] " + secondaryCancelFn.message);
  } finally {
    primaryOutputList && (primaryOutputList.disabled = false);
  }
}
function updateClock2() {
  let secondaryNotifyFn = document.documentElement,
    primaryEntryList = getEl2("sSeek"),
    primaryColumnEl = getEl2("sPlay"),
    primaryOutputList = getEl2("sTime"),
    primaryFooterEl = getEl2("sExportBtn"),
    primaryToolbarEl = getEl2("sExportTxt"),
    siblingEl = false,
    secondaryCancelFn = null;
  document.querySelectorAll("#sTabs .s-tab").forEach(a => a.addEventListener("click", () => byteCount(a.dataset.s))), getEl2("sModeBtn")?.["addEventListener"]("click", () => curveSpec(false)), getEl2("sSettingsBtn")?.["addEventListener"]("click", () => {
    pendingPreviewEl(), vr.showModal();
  }), getEl2("sMotionCraftLoad")?.["addEventListener"]("click", pendingStatusEl), getEl2("sMotionCraftInput")?.["addEventListener"]("keydown", a => {
    a.key === "Enter" && pendingStatusEl();
  }), primaryColumnEl.addEventListener("click", () => primaryShapeDef(!activeFrameTime)), primaryEntryList.addEventListener("pointerdown", () => {
    siblingEl = true;
  }), window.addEventListener("pointerup", () => {
    siblingEl = false;
  }), primaryEntryList.addEventListener("input", () => {
    secondaryInputList(primaryEntryList), Ee.value = primaryEntryList.value, Ee.dispatchEvent(new Event("input", {
      bubbles: true
    }));
  }), getEl2("sFillAll").addEventListener("click", () => {
    _i("image/*,video/*", true, a => primaryIndexMap(a));
  });
  let primaryIndexMap = a => primaryEffectSpec(a).catch(secondaryCanvasCtx => primaryCanvasCtx("[SIMPLE] " + secondaryCanvasCtx.message));
  getEl2("sTextEdit").addEventListener("input", a => {
    let secondaryCharOffset = Ni[ot];
    if (!secondaryCharOffset) return;
    secondaryCharOffset.layer.textContent = a.target.value;
    let secondaryCleanupFn = getEl2("sTextStrip").children[ot];
    secondaryCleanupFn && (secondaryCleanupFn.textContent = a.target.value.trim() || "(kosong)"), V = true;
  });
  let primaryStateMap = () => secondaryNotifyFn.classList.remove("s-export");
  primaryFooterEl.addEventListener("click", () => {
    let primaryDockEl = getEl2("expCodec"),
      primaryStageEl = getEl2("expAudioSr");
    if (primaryDockEl && (primaryDockEl.value = "h264"), primaryStageEl && (primaryStageEl.value = "auto"), !se) {
      let primaryRulerEl = getEl2("expStartSec");
      primaryRulerEl && (primaryRulerEl.value = '0'), typeof secondaryKeyframeRec == "function" && secondaryKeyframeRec();
    }
    secondaryNotifyFn.classList.add("s-export");
  }), getEl2("sExportClose").addEventListener("click", primaryStateMap), getEl2("panes").addEventListener("click", a => {
    a.target === getEl2("panes") && primaryStateMap();
  }), setInterval(() => {
    if (val) {
      let round = Math.round(val.totalTime);
      primaryEntryList.max !== String(round) && (primaryEntryList.max = String(round)), siblingEl || (primaryEntryList.value = String(Math.round(H)), secondaryInputList(primaryEntryList));
      let primaryHandlerFn = a => {
        let floor = Math.floor(a / 1000);
        return String(Math.floor(floor / 60)).padStart(2, '0') + ':' + String(floor % 60).padStart(2, '0');
      };
      primaryOutputList.textContent = primaryHandlerFn(H) + " · " + primaryHandlerFn(val.totalTime);
    }
    secondaryCancelFn !== activeFrameTime && (secondaryCancelFn = activeFrameTime, primaryColumnEl.innerHTML = "<svg class=\"i\"><use href=\"#i-" + (activeFrameTime ? "pause" : "play") + "\"/></svg>");
    let secondaryCharOffset = se && runtimeRef.max ? Math.round(Number(runtimeRef.value) / Number(runtimeRef.max) * 100) : null,
      secondaryCleanupFn = secondaryCharOffset === null ? "Ekspor" : secondaryCharOffset + '%';
    primaryToolbarEl.textContent !== secondaryCleanupFn && (primaryToolbarEl.textContent = secondaryCleanupFn);
  }, 150);
}
Tn && updateClock2(), secondaryZoomRatio().catch(a => {
  primaryCanvasCtx("[ERROR] " + a.message), Ba.textContent = "Gagal memuat preset", secondaryScrollOffset("Gagal memuat preset: " + a.message);
  let bootError = document.getElementById("bootError"),
    bootErrorText = document.getElementById("bootErrorText");
  bootError && bootErrorText && (bootErrorText.textContent = '\x0a' + (a.stack || a.message || String(a)), bootError.style.display = "block");
});

function mcInitTopbar() {
  const style = document.getElementById("mc-mc-style") || document.getElementById("mc-feature-style") || document.createElement("style");
  if (!style.parentNode) document.head.appendChild(style);
  style.textContent += `
#mc-top {position:relative}
#mcTopUndo,#mcTopRedo{border-radius:6px;padding:5px 7px}
#mcTopMore{border-radius:6px;padding:5px 10px}
#mcTopMenu{position:fixed;z-index:901;min-width:210px;background:var(--panel);border:1px solid var(--line2);border-radius:10px;padding:6px;display:none;flex-direction:column;gap:2px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
#mcTopMenu.on{display:flex}
#mcTopMenu button{display:flex;align-items:center;gap:8px;background:none;border:none;color:var(--text);padding:8px 10px;border-radius:6px;text-align:left;font-size:13px;cursor:pointer}
#mcTopMenu button:hover{background:var(--card)}
#mcTopMenu .mc-top-sep{height:1px;background:var(--line2);margin:4px 4px}
#mcTopMenu .mc-mn-chk{width:16px;text-align:center;color:var(--accent)}
#mc-add{position:fixed;right:18px;bottom:26px;z-index:900;padding:12px 20px;border-radius:14px;background:var(--accent);color:#03231A!important;border:none;font-weight:700;font-size:14px;box-shadow:0 6px 18px rgba(0,255,169,.25);transition:transform .1s}
#mc-add:hover{transform:translateY(-1px)}
#mcGridOverlay{position:absolute;inset:0;z-index:4;pointer-events:none;display:none;background-image:linear-gradient(rgba(0,255,169,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,169,.14) 1px,transparent 1px);background-size:18px 18px}
#mcGridOverlay.on{display:block}
#mcGuideOverlay{position:absolute;inset:0;z-index:4;pointer-events:none;display:none}
#mcGuideOverlay.on{display:block}
#mcGuideOverlay i{position:absolute;background:var(--accent-blue);opacity:.7}
#mcTopTitleBtn{background:none;border:none;color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:4px 8px;border-radius:6px}
#mcTopTitleBtn:hover{background:var(--card)}
#mcTopTitleInput{background:var(--card);border:1px solid var(--accent);color:var(--text);border-radius:6px;padding:4px 8px;font-size:14px}
`;
  const actions = document.querySelector(".top-actions");
  if (!actions || document.getElementById("mcTopUndo")) return;
  const mk = (id, html, title, fn) => {
    const b = document.createElement("button");
    b.id = id, b.type = "button", b.className = "btn ghost icon", b.title = title, b.innerHTML = html;
    b.addEventListener("click", fn);
    return b;
  };
  const undo = mk("mcTopUndo", '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.5 15a9 9 0 1 0 2-9.5L1 10"/></svg>', "Batalkan (Ctrl+Z)", () => undoScene());
  const redo = mk("mcTopRedo", '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2-9.5L23 10"/></svg>', "Ulangi (Ctrl+Y)", () => redoScene());
  const more = mk("mcTopMore", "⋯", "Lainnya", e => {
    e.stopPropagation();
    const m = document.getElementById("mcTopMenu");
    if (!m) return;
    m.classList.toggle("on");
    const r = more.getBoundingClientRect();
    m.style.top = r.bottom + 8 + "px";
    m.style.left = Math.max(8, r.right - 210) + "px";
  });
  actions.insertBefore(more, actions.querySelector("#openSettings"));
  actions.insertBefore(redo, more);
  actions.insertBefore(undo, redo);

  const sTitle = document.getElementById("sTitle");
  if (sTitle && !document.getElementById("mcTopTitleBtn")) {
    const b = document.createElement("button");
    b.id = "mcTopTitleBtn", b.type = "button", b.textContent = sTitle.textContent || "Proyek Baru";
    sTitle.replaceWith(b);
    const commit = () => {
      const inp = document.getElementById("mcTopTitleInput");
      const nm = (inp && inp.value.trim()) || val && val.title || "Proyek Baru";
      if (val) val.title = nm;
      document.getElementById("mcTopTitleBtn").textContent = nm;
      document.getElementById("mcTopTitleBtn").style.display = "";
      window.__omTitleBtn = nm;
      mcScheduleSave();
      primaryCanvasCtx("[PROYEK] judul: " + nm);
    };
    b.addEventListener("click", () => {
      const cur = b.textContent;
      b.style.display = "none";
      const inp = document.createElement("input");
      inp.id = "mcTopTitleInput", inp.type = "text", inp.value = cur, inp.maxLength = 60;
      b.parentNode.insertBefore(inp, b);
      inp.focus();
      inp.select();
      const done = () => {
        commit();
        inp.remove();
      };
      inp.addEventListener("keydown", ev => {
        if (ev.key === "Enter") done();
        if (ev.key === "Escape") {
          b.style.display = "";
          inp.remove();
        }
      });
      inp.addEventListener("blur", done);
    });
  }

  const menu = document.createElement("div");
  menu.id = "mcTopMenu";
  menu.innerHTML =
    '<button data-act="import"><span>Impor…</span></button>' +
    '<button data-act="grid"><span class="mc-mn-chk">ᗄ</span>Grid</button>' +
    '<button data-act="guide"><span class="mc-mn-chk">ᗄ</span>Panduan</button>' +
    '<div class="mc-top-sep"></div>' +
    '<button data-act="save">Simpan sekarang</button>' +
    '<button data-act="settings">Setelan</button>' +
    '<button data-act="home">Ke beranda</button>';
  document.body.appendChild(menu);
  menu.querySelectorAll("button[data-act]").forEach(b => b.addEventListener("click", () => {
    menu.classList.remove("on");
    const act = b.dataset.act;
    if (act === "import") return mcOpenImportDlg();
    if (act === "grid") return mcToggleStageOverlay("mcGridOverlay");
    if (act === "guide") return mcToggleStageOverlay("mcGuideOverlay");
    if (act === "save") return mcSaveProject();
    if (act === "settings") return document.getElementById("openSettings").click();
    if (act === "home") location.href = "/";
  }));

  menu.querySelector('[data-act="grid"] .mc-mn-chk').style.opacity = "0";
  menu.querySelector('[data-act="guide"] .mc-mn-chk').style.opacity = "0";
  document.addEventListener("click", e => {
    const m = document.getElementById("mcTopMenu");
    if (m && m.classList.contains("on") && !e.target.closest("#mcTopMenu") && !e.target.closest("#mcTopMore")) m.classList.remove("on");
  });
  window.addEventListener("keydown", e => {
    const m = document.getElementById("mcTopMenu");
    if (m && e.key === "Escape") m.classList.remove("on");
  });

  const st = document.getElementById("stage");
  if (st && !document.getElementById("mcGridOverlay")) {
    const g = document.createElement("div"), gd = document.createElement("div");
    g.id = "mcGridOverlay", gd.id = "mcGuideOverlay";
    gd.innerHTML = '<i style="left:33.33%;top:0;bottom:0;width:1px"></i><i style="left:66.66%;top:0;bottom:0;width:1px"></i><i style="top:33.33%;left:0;right:0;height:1px"></i><i style="top:66.66%;left:0;right:0;height:1px"></i>';
    st.appendChild(g), st.appendChild(gd);
  }

  const stObs = new MutationObserver(() => {
    if (!val || !document.getElementById("mcTopTitleBtn")) return;
    const s = val.title || "Proyek Baru";
    const b = document.getElementById("mcTopTitleBtn");
    if (b.textContent !== s && !window.__omTitleEdit) b.textContent = s;
  });
  stObs.observe(document.querySelector("#sTop") || document.body, { subtree: true, childList: true, characterData: true });
}
function mcToggleStageOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const on = !el.classList.contains("on");
  el.classList.toggle("on", on);
  const term = id === "mcGridOverlay" ? "Grid" : "Panduan";
  primaryCanvasCtx("[VIEW] " + term + (on ? " tampil" : " sembunyi"));
  const btn = document.querySelector('#mcTopMenu button[data-act="' + (id === "mcGridOverlay" ? "grid" : "guide") + '"] .mc-mn-chk');
  btn && (btn.style.opacity = on ? "1" : "0");
}
function mcOpenImportDlg() {
  if (document.getElementById("mc-import-back")) return;
  const back = document.createElement("div");
  back.id = "mc-import-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="mc-dialog" style="max-width:440px;width:100%"><h2>Impor</h2>' +
    '<div class="mc-props-sec">Dari file</div>' +
    '<button class="btn" type="button" id="mc-imp-file" style="width:100%;justify-content:center">Pilih file XML (.xml / .xml2)</button>' +
    '<div class="mc-props-sec">Link MotionCraft</div>' +
    '<div style="display:flex;gap:6px"><input id="mc-imp-am" type="url" placeholder="https://motioncraft.link/..." style="flex:1"><button class="btn" type="button" id="mc-imp-mc-go">Buka</button></div>' +
    '<div class="mc-props-sec">Link Google Drive</div>' +
    '<div style="display:flex;gap:6px"><input id="mc-imp-drive" type="url" placeholder="link berbagi Drive (file XML)" style="flex:1"><button class="btn" type="button" id="mc-imp-drive-go">Ambil</button></div>' +
    '<div class="mc-props-sec">Mulai ulang</div>' +
    '<button class="btn" type="button" id="mc-imp-reset" style="width:100%;justify-content:center">Kembali ke preset contoh</button>' +
    '<div style="margin-top:14px;text-align:right"><button class="btn primary" type="button" id="mc-imp-close">Tutup</button></div></div>';
  document.body.appendChild(back);
  back.addEventListener("click", e => { if (e.target === back) back.remove(); });
  back.querySelector("#mc-imp-close").addEventListener("click", () => back.remove());
  const fi = document.createElement("input");
  fi.type = "file", fi.accept = ".xml,.xml2,text/xml,application/xml", fi.style.display = "none";
  document.body.appendChild(fi);
  back.querySelector("#mc-imp-file").addEventListener("click", () => fi.click());
  fi.addEventListener("change", () => {
    const fs = [...fi.files];
    if (fs.length && colIndex) colIndex(fs).catch(e6 => primaryCanvasCtx("[IMPORT] " + e6.message)).then(() => {
      if (document.getElementById("mc-import-back")) document.getElementById("mc-import-back").remove();
    });
    fi.remove();
  });
  back.querySelector("#mc-imp-mc-go").addEventListener("click", () => {
    const v = back.querySelector("#mc-imp-am").value.trim();
    if (!v) return;
    if (xa) xa.value = v;
    (lineOffset ? lineOffset() : null);
  });
  back.querySelector("#mc-imp-drive-go").addEventListener("click", () => {
    const v = back.querySelector("#mc-imp-drive").value.trim();
    if (!v) return;
    if (Do) Do.value = v;
    (secondaryViewportBox ? secondaryViewportBox() : null);
  });
  back.querySelector("#mc-imp-reset").addEventListener("click", () => {
    if (typeof pendingRulerEl == "function") pendingRulerEl();
  });
}
mcInitTopbar();

var mcMulti = new Set(),
  mcMultiTimer = null,
  mcMultiTrack = null;
var mcMultiSuppress = 0;

function mcMultiRefreshStyles() {
  const st = document.getElementById("mc-mc-style") || document.getElementById("mc-feature-style");
  if (!st) return;
  if (st.textContent.indexOf("#mcMultiBar") < 0) st.textContent += `
#mcMultiBar{position:fixed;top:52px;left:50%;transform:translateX(-50%);z-index:902;display:flex;gap:8px;background:var(--panel);border:1px solid var(--line2);border-radius:12px;padding:8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
#mcMultiBar button{background:var(--card);border:1px solid var(--line2);color:var(--text);border-radius:8px;padding:7px 12px;font-size:13px;cursor:pointer}
#mcMultiBar button:hover{background:var(--card2)}
#mcMultiBar .primary{background:var(--accent)!important;color:#03231A!important;border-color:transparent!important}
.tl-label.mc-multi{outline:2px solid var(--accent);border-radius:6px;background:rgba(0,255,169,.08)}
.tl-eye.mc-multi{color:var(--accent)}
.tl-block.mc-multi{outline:1px solid var(--accent);box-shadow:0 0 0 1px var(--accent)}
`;
}
function mcMultiTc(id) {
  const rows = [...document.querySelectorAll(".tl-label")].concat([...document.querySelectorAll(".tl-block")]);
  rows.forEach(r => {
    if (r.dataset && r.dataset.key === id) r.classList.toggle("mc-multi", mcMulti.has(id));
  });
  const eyes = [...document.querySelectorAll(".tl-eye")].forEach(ey => {
    const lb = ey.closest(".tl-label");
    if (lb && lb.dataset && lb.dataset.key === id) ey.classList.toggle("mc-multi", mcMulti.has(id));
  });
}
function mcMultiRefresh() {
  mcMultiRefreshStyles();
  let bar = document.getElementById("mcMultiBar");
  const isMobileUi = !!document.getElementById("mc-mobile-root");
  if (mcMulti.size && !isMobileUi) {
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "mcMultiBar";
      bar.innerHTML = '<button type="button" class="primary" id="mcMGroup">Grup</button><button type="button" id="mcMDelete">Hapus</button><button type="button" id="mcMClear">Batal</button>';
      document.body.appendChild(bar);
      bar.querySelector("#mcMGroup").addEventListener("click", mcMultiGroup);
      bar.querySelector("#mcMDelete").addEventListener("click", mcMultiDelete);
      bar.querySelector("#mcMClear").addEventListener("click", () => mcMultiClear());
    }
  } else if (bar) {
    bar.remove();
    bar = null;
  }
  document.body.classList.toggle("mc-in-multiselect", mcMulti.size > 0);
  document.querySelectorAll(".tl-label, .tl-block, .tl-eye").forEach(el => {
    const id = el.closest && el.closest(".tl-label") ? (el.closest(".tl-label").dataset && el.closest(".tl-label").dataset.key) : (el.dataset && el.dataset.key);
    if (el.classList.contains("tl-label") || el.classList.contains("tl-block")) el.classList.toggle("mc-multi", !!(id && mcMulti.has(id)));
    else if (el.classList.contains("tl-eye") && id) el.classList.toggle("mc-multi", mcMulti.has(id));
  });
  if (typeof window.mcOnMultiSelectChanged === "function") window.mcOnMultiSelectChanged([...mcMulti]);
}
function mcMultiToggle(id) {
  if (!id) return;
  mcMulti.has(id) ? mcMulti.delete(id) : mcMulti.add(id);
  mcMultiRefresh();
}
function mcMultiClear() {
  mcMulti.clear(), mcMultiRefresh();
}
function mcMultiIds() {
  return [...mcMulti];
}
function mcMultiGroup(mode) {
  if (!val) return mcMultiClear();
  const ids = mcMultiIds();
  const layers = ids.map(id => mcResolveLayer(id)).filter(Boolean);
  if (!layers.length) return mcMultiClear();
  const m = mcMeta();
  const parents = new Set(layers.map(l => findParentArray(l)));
  if (parents.size > 1) {
    primaryCanvasCtx("[GRUP] pilih layer dari tempat yang sama dulu");
    return;
  }
  const par = parents.values().next().value;
  if (!par) return mcMultiClear();
  const snap = sceneSnapshot();
  const minStart = Math.min(...layers.map(l => l.startTime || 0));
  const maxEnd = Math.max(...layers.map(l => l.endTime != null ? l.endTime : m.total));

  let g = null;
  const xmls = layers.map(l => l.sourceXml || "").filter(Boolean);
  if (xmls.length === layers.length) {
    const inner = '<scene title="Grup" width="' + m.w + '" height="' + m.h + '" exportWidth="' + m.w + '" exportHeight="' + m.h + '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' + (maxEnd - minStart) + '" fps="' + m.fps + '">' + xmls.join('') + '</scene>';
    const gXml = '<embedScene id="' + mcId() + '" label="Grup" startTime="' + minStart + '" endTime="' + maxEnd + '">' + inner + mcTransformXml(Math.round(m.w / 2), Math.round(m.h / 2), 1) + '</embedScene>';
    g = mcParseLayer(gXml);
  }
  if (!g) {
    const groupId = "group_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    g = {
      id: groupId,
      tag: "group",
      label: "Grup",
      startTime: minStart,
      endTime: maxEnd,
      inTime: 0,
      outTime: maxEnd - minStart,
      transform: {
        location: { value: [m.w / 2, m.h / 2, 0], kfs: [] },
        scale: { value: [1, 1], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      scene: {
        title: "Grup",
        width: m.w,
        height: m.h,
        totalTime: maxEnd - minStart,
        fps: m.fps,
        layers: layers.map(l => {
          const cl = cloneLayerSafe(l);
          cl.startTime = Math.max(0, (cl.startTime || 0) - minStart);
          if (cl.endTime != null) cl.endTime = Math.max(0, cl.endTime - minStart);
          return cl;
        })
      },
      effects: []
    };
  }
  if (mode === "mask") {
    g.mask = true;
    g.label = "Masking Grup";
    if (g.scene && g.scene.layers && g.scene.layers.length > 0) {
      g.scene.layers[0].mask = true;
      g.scene.layers[0].maskType = "alpha";
    }
  } else if (mode === "exclude") {
    g.blendMode = "exclude";
    g.label = "Exclude Grup";
  }
  const firstIndex = par.indexOf(layers[0]);
  layers.forEach(l => {
    const p = findParentArray(l);
    if (p) {
      const idx = p.indexOf(l);
      if (idx >= 0) p.splice(idx, 1);
    }
  });
  if (firstIndex >= 0) par.splice(firstIndex, 0, g);
  else par.push(g);

  pushUndo(snap), V = true, mcMulti.clear();
  primaryCanvasCtx("[GRUP] " + layers.length + " layer digabung jadi \"" + g.label + "\"");
  mcMultiRefresh();
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
  primaryLayerItem(g);
}
function mcMultiAlignScreen(type) {
  if (!val) return;
  const ids = mcMulti.size ? mcMultiIds() : [];
  const layers = ids.length ? ids.map(mcResolveLayer).filter(Boolean) : [mcLayerCur()].filter(Boolean);
  if (!layers.length) return primaryCanvasCtx("[ALIGN] Pilih layer terlebih dahulu");

  const m = mcMeta();
  const snap = sceneSnapshot();

  function getBounds(layer) {
    let w = 100, h = 100;
    try {
      if (secondarySpanMs && typeof secondarySpanMs.se === "function") {
        const se2 = secondarySpanMs.se(layer, layer.N || val);
        const fe2 = typeof secondarySpanMs.fe === "function" ? secondarySpanMs.fe(layer, se2) : se2;
        if (fe2 && fe2[0] > 0 && fe2[1] > 0) {
          w = fe2[0];
          h = fe2[1];
        }
      }
    } catch {}
    if ((!w || !h || (w === 100 && h === 100)) && layer.size) {
      if (Array.isArray(layer.size.value)) {
        w = layer.size.value[0] || w;
        h = layer.size.value[1] || h;
      } else if (Array.isArray(layer.size)) {
        w = layer.size[0] || w;
        h = layer.size[1] || h;
      }
    }
    let cx = m.w / 2, cy = m.h / 2;
    if (layer.transform && layer.transform.location) {
      const loc = layer.transform.location;
      if (Array.isArray(loc.value)) {
        cx = loc.value[0];
        cy = loc.value[1];
      } else if (Array.isArray(loc)) {
        cx = loc[0];
        cy = loc[1];
      }
    }
    return {
      layer,
      w,
      h,
      cx,
      cy,
      left: cx - w / 2,
      right: cx + w / 2,
      top: cy - h / 2,
      bottom: cy + h / 2
    };
  }

  function translateLayer(layer, dx, dy) {
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return;
    layer.transform = layer.transform || {};
    if (!layer.transform.location) {
      layer.transform.location = { value: [Math.round(m.w / 2 + dx), Math.round(m.h / 2 + dy), 0], kfs: [] };
      return;
    }
    const loc = layer.transform.location;
    if (Array.isArray(loc.value)) {
      loc.value[0] = Math.round(loc.value[0] + dx);
      loc.value[1] = Math.round(loc.value[1] + dy);
      if (Array.isArray(loc.kfs)) {
        loc.kfs.forEach(kf => {
          if (Array.isArray(kf.value)) {
            kf.value[0] = Math.round(kf.value[0] + dx);
            kf.value[1] = Math.round(kf.value[1] + dy);
          }
        });
      }
    } else if (Array.isArray(loc)) {
      loc[0] = Math.round(loc[0] + dx);
      loc[1] = Math.round(loc[1] + dy);
    }
  }

  const items = layers.map(getBounds);

  if (type === "left") {
    if (layers.length === 1) {
      translateLayer(layers[0], -items[0].left, 0);
    } else {
      const minLeft = Math.min(...items.map(it => it.left));
      items.forEach(it => translateLayer(it.layer, minLeft - it.left, 0));
    }
    primaryCanvasCtx("[ALIGN] Rata Kiri Layar");
  } else if (type === "center-h") {
    if (layers.length === 1) {
      translateLayer(layers[0], (m.w / 2) - items[0].cx, 0);
    } else {
      const minLeft = Math.min(...items.map(it => it.left));
      const maxRight = Math.max(...items.map(it => it.right));
      const targetCx = (minLeft + maxRight) / 2;
      items.forEach(it => translateLayer(it.layer, targetCx - it.cx, 0));
    }
    primaryCanvasCtx("[ALIGN] Tengah Horizontal Layar");
  } else if (type === "right") {
    if (layers.length === 1) {
      translateLayer(layers[0], m.w - items[0].right, 0);
    } else {
      const maxRight = Math.max(...items.map(it => it.right));
      items.forEach(it => translateLayer(it.layer, maxRight - it.right, 0));
    }
    primaryCanvasCtx("[ALIGN] Rata Kanan Layar");
  } else if (type === "top") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, -items[0].top);
    } else {
      const minTop = Math.min(...items.map(it => it.top));
      items.forEach(it => translateLayer(it.layer, 0, minTop - it.top));
    }
    primaryCanvasCtx("[ALIGN] Rata Atas Layar");
  } else if (type === "center-v") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, (m.h / 2) - items[0].cy);
    } else {
      const minTop = Math.min(...items.map(it => it.top));
      const maxBottom = Math.max(...items.map(it => it.bottom));
      const targetCy = (minTop + maxBottom) / 2;
      items.forEach(it => translateLayer(it.layer, 0, targetCy - it.cy));
    }
    primaryCanvasCtx("[ALIGN] Tengah Vertikal Layar");
  } else if (type === "bottom") {
    if (layers.length === 1) {
      translateLayer(layers[0], 0, m.h - items[0].bottom);
    } else {
      const maxBottom = Math.max(...items.map(it => it.bottom));
      items.forEach(it => translateLayer(it.layer, 0, maxBottom - it.bottom));
    }
    primaryCanvasCtx("[ALIGN] Rata Bawah Layar");
  } else if (type === "distribute-h") {
    if (layers.length <= 2) {
      if (layers.length === 1) translateLayer(layers[0], (m.w / 2) - items[0].cx, 0);
    } else {
      const sorted = [...items].sort((a, b) => a.cx - b.cx);
      const firstCx = sorted[0].cx;
      const lastCx = sorted[sorted.length - 1].cx;
      const step = (lastCx - firstCx) / (sorted.length - 1);
      sorted.forEach((it, idx) => {
        if (idx > 0 && idx < sorted.length - 1) {
          const target = firstCx + idx * step;
          translateLayer(it.layer, target - it.cx, 0);
        }
      });
    }
    primaryCanvasCtx("[ALIGN] Distribusi Horizontal Layar");
  } else if (type === "distribute-v") {
    if (layers.length <= 2) {
      if (layers.length === 1) translateLayer(layers[0], 0, (m.h / 2) - items[0].cy);
    } else {
      const sorted = [...items].sort((a, b) => a.cy - b.cy);
      const firstCy = sorted[0].cy;
      const lastCy = sorted[sorted.length - 1].cy;
      const step = (lastCy - firstCy) / (sorted.length - 1);
      sorted.forEach((it, idx) => {
        if (idx > 0 && idx < sorted.length - 1) {
          const target = firstCy + idx * step;
          translateLayer(it.layer, 0, target - it.cy);
        }
      });
    }
    primaryCanvasCtx("[ALIGN] Distribusi Vertikal Layar");
  }

  pushUndo(snap);
  V = true;
  secondarySpanMs && secondarySpanMs.renderAt(H);
  mcScheduleSave();
}
function mcMultiAlignTimeline(mode) {
  if (!val) return;
  const ids = mcMulti.size ? mcMultiIds() : [];
  const layers = ids.length ? ids.map(mcResolveLayer).filter(Boolean) : [mcLayerCur()].filter(Boolean);
  if (!layers.length) return primaryCanvasCtx("[ALIGN] Pilih layer terlebih dahulu");
  const m = mcMeta();
  const total = m.total || (val ? val.totalTime : 3000);
  const snap = sceneSnapshot();

  if (mode === "left") {
    const minStart = Math.min(...layers.map(l => l.startTime || 0));
    layers.forEach(l => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      l.startTime = minStart;
      l.endTime = minStart + dur;
    });
    primaryCanvasCtx("[TIMELINE] Rata Kiri Timeline (" + minStart + " ms)");
  } else if (mode === "right") {
    const maxEnd = Math.max(...layers.map(l => l.endTime != null ? l.endTime : total));
    layers.forEach(l => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      l.endTime = maxEnd;
      l.startTime = Math.max(0, maxEnd - dur);
    });
    primaryCanvasCtx("[TIMELINE] Rata Kanan Timeline (" + maxEnd + " ms)");
  } else if (mode === "distribute") {
    if (layers.length <= 2) {
      primaryCanvasCtx("[TIMELINE] Distribusi memerlukan minimal 3 layer");
      return;
    }
    const sorted = [...layers].sort((a, b) => (a.startTime || 0) - (b.startTime || 0));
    const firstStart = sorted[0].startTime || 0;
    const lastStart = sorted[sorted.length - 1].startTime || 0;
    const step = (lastStart - firstStart) / (sorted.length - 1);
    sorted.forEach((l, idx) => {
      const dur = (l.endTime != null ? l.endTime : total) - (l.startTime || 0);
      const newStart = Math.round(firstStart + idx * step);
      l.startTime = newStart;
      l.endTime = newStart + dur;
    });
    primaryCanvasCtx("[TIMELINE] Distribusi Timeline Selesai");
  }

  pushUndo(snap);
  V = true;
  exportCfg();
  secondarySpanMs && secondarySpanMs.renderAt(H);
  mcScheduleSave();
}
function mcUngroup(groupLayer) {
  const g = groupLayer || mcLayerCur();
  if (!g || !secondaryPitchFlag(g)) return primaryCanvasCtx("[GRUP] Pilih layer grup terlebih dahulu");
  const par = findParentArray(g);
  if (!par) return;
  const snap = sceneSnapshot();
  const children = (g.scene && g.scene.layers) || [];
  const gStart = g.startTime || 0;
  const idx = par.indexOf(g);
  if (idx < 0) return;
  par.splice(idx, 1);
  children.forEach((c, i) => {
    const cl = cloneLayerSafe(c);
    cl.startTime = (cl.startTime || 0) + gStart;
    if (cl.endTime != null) cl.endTime += gStart;
    par.splice(idx + i, 0, cl);
  });
  pushUndo(snap), V = true;
  primaryCanvasCtx("[GRUP] Grup dibubarkan menjadi " + children.length + " layer");
  exportCfg(), secondarySpanMs && secondarySpanMs.renderAt(H);
  primaryLayerItem(null);
}
function mcEnterGroup(groupLayer) {
  const g = groupLayer || mcLayerCur();
  if (!g || !secondaryPitchFlag(g)) return;
  optionList(g);
  if (typeof window.mcOnGroupStateChanged === "function") window.mcOnGroupStateChanged(groupStack.length, join());
}
function mcExitGroup() {
  if (!groupStack.length) return;
  primarySelectEl();
  if (typeof window.mcOnGroupStateChanged === "function") window.mcOnGroupStateChanged(groupStack.length, join());
}
function mcMultiDelete() {
  if (!val) return mcMultiClear();
  const ids = mcMultiIds();
  const layers = ids.map(id => mcResolveLayer(id)).filter(Boolean);
  if (!layers.length) return mcMultiClear();
  const snap = sceneSnapshot();
  layers.forEach(l => {
    const p = findParentArray(l);
    if (p) p.splice(p.indexOf(l), 1);
  });
  pushUndo(snap), V = true, mcMulti.clear();
  primaryCanvasCtx("[EDIT] " + layers.length + " layer dihapus");
  mcMultiRefresh();
  secondarySpanMs && secondarySpanMs.renderAt(H);
  exportCfg();
}
function mcBindMulti() {
  if (mcMultiBound) return;
  mcMultiBound = true;
  mcMultiRefreshStyles();
  document.addEventListener("pointerdown", e => {
    const label = e.target && e.target.closest && (e.target.closest(".tl-label") || e.target.closest(".tl-block"));
    if (!label || !label.dataset || !label.dataset.key) return;
    const id = label.dataset.key;
    const rec = mcMultiTrack = { id, x: e.clientX, y: e.clientY, moved: false };
    clearTimeout(mcMultiTimer);
    mcMultiTimer = setTimeout(() => {
      const cur = mcMultiTrack;
      if (cur && cur.id === id && !cur.moved) {
        mcMultiSuppress = Date.now() + 1600;
        mcMultiToggle(id);
      }
    }, 420);
  }, true);
  document.addEventListener("pointermove", e => {
    if (mcMultiTrack && Math.abs(e.clientX - mcMultiTrack.x) + Math.abs(e.clientY - mcMultiTrack.y) > 6) mcMultiTrack.moved = true;
  }, true);
  const cancelTrack = e => {
    if (mcMultiTrack) clearTimeout(mcMultiTimer), mcMultiTrack = null;
  };
  document.addEventListener("pointerup", cancelTrack, true);
  document.addEventListener("pointercancel", cancelTrack, true);
  document.addEventListener("click", e => {
    if (Date.now() < mcMultiSuppress) {
      const eye = e.target && e.target.closest && (e.target.closest(".tl-eye") || e.target.closest(".tl-thumb"));
      if (eye) {
        e.preventDefault(), e.stopPropagation(), e.stopImmediatePropagation();
      }
    }
    if (mcMulti.size) {
      if (e.target.closest("#mcMultiBar") || e.target.closest("#mc-navbar-select") || e.target.closest("#mc-select-bottom-bar")) {
        return;
      }
      const targetLabel = e.target.closest && (e.target.closest(".tl-label") || e.target.closest(".tl-block"));
      if (targetLabel && targetLabel.dataset && targetLabel.dataset.key) {
        e.preventDefault(), e.stopPropagation(), e.stopImmediatePropagation();
        mcMultiToggle(targetLabel.dataset.key);
        return;
      }
      const insideTimeline = e.target.closest && (e.target.closest("#mc-bottom-container") || e.target.closest("#pane-layer") || e.target.closest(".tl-timeline"));
      if (!insideTimeline) {
        mcMultiClear();
      }
    }
  }, true);

  document.addEventListener("keydown", e => {
    if (!mcMulti.size) return;
    const tgt = e.target, tn = tgt && tgt.tagName;
    if (["INPUT", "SELECT", "TEXTAREA"].includes(tn) || tgt && tgt.isContentEditable) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault(), mcMultiDelete();
    } else if (e.key === "Escape") mcMultiClear();
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") mcMultiClear(); }, true);
}
var mcMultiBound = false;

mcBindMulti();

setInterval(()=>{ if(document.querySelector("#pane-layer .tl-toolbar") && !document.getElementById("mc-add") && typeof window.mcInitAddButton==="function"){ try{window.mcInitAddButton()}catch(e){} } },1200);
