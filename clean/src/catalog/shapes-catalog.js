const OM_SHAPES = {
  ".circle": "Circle", ".rect": "Rectangle", ".plus": "Plus", ".arc": "Arc",
  ".triangle": "Triangle", ".pie": "Pie", ".poly": "Polygon", ".multifoil": "Multifoil",
  ".arrow": "Arrow", ".quad": "Quad", ".roundrect": "Rounded Rect", ".star": "Star",
  ".line": "Line", ".wideline": "Wide Line", ".callout.roundrect": "Callout",
  ".moon": "Moon", ".teardrop": "Teardrop", ".stamp": "Stamp", ".penta": "Pentagon"
};

const OM_RATIOS = {
  "16:9": [16, 9],
  "9:16": [9, 16],
  "4:5": [4, 5],
  "1:1": [1, 1],
  "4:3": [4, 3]
};
const OM_RES = [[1440, "1440p QHD"], [1080, "1080p FHD"], [720, "720p HD"], [540, "540p SD"], [360, "360p"], [270, "270p"], [180, "180p"]];
const OM_FPS = [12, 15, 18, 20, 24, 25, 30, 48, 60, 90, 120];
const OM_BGS = [["Hitam", "#ff000000", "#000000"], ["Putih", "#ffffffff", "#ffffff"], ["Abu Muda", "#ffb3b3b3", "#b3b3b3"], ["Hijau", "#ff00d62f", "#00d62f"], ["Biru", "#ff2979ff", "#2979ff"]];
function omEven(n) {
  n = Math.max(2, Math.round(n));
  return n % 2 ? n + 1 : n;
}
function omSizeFromRatio(ratioKey, resN) {
  const rr = OM_RATIOS[ratioKey] || [16, 9];
  return rr[0] >= rr[1] ? {
    w: omEven(resN * rr[0] / rr[1]),
    h: omEven(resN)
  } : {
    w: omEven(resN),
    h: omEven(resN * rr[1] / rr[0])
  };
}

export { OM_SHAPES, OM_RATIOS, OM_RES, OM_FPS, OM_BGS, omEven, omSizeFromRatio };
