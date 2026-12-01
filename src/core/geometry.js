import { xs, parseNumberList, parseHexColor, get, obj, _r, ref, update, obj3, obj4 } from './easing.js';

function render2(a) {
  let val3 = update(a, "color")[0],
    val4 = update(a, "size")[0],
    val5 = update(a, "offset")[0],
    res5 = parseNumberList(val5 ? val5.getAttribute("value") : ''),
    val6 = update(a, "opacity")[0],
    val7 = val6 ? parseFloat(val6.getAttribute("value")) : NaN,
    val8 = val3 ? parseHexColor(val3.getAttribute("value")) : [0, 0, 0, 1];
  return Number.isFinite(val7) ? val8[3] *= val7 : val3 || (val8[3] = 0.5), {
    enabled: a.getAttribute("enabled") !== "false",
    direction: a.getAttribute("direction") || "outside",
    color: val8,
    size: parseFloat(val4 ? val4.getAttribute("value") : '') || 0,
    offset: [res5[0] || 0, res5[1] || 0]
  };
}
function obj5(a, b = 1, c = [0]) {
  let arr2 = [];
  for (let val4 of update(a, 'kf')) {
    let res6 = parseFloat(val4.getAttribute('t'));
    if (Number.isNaN(res6)) continue;
    let res7 = parseNumberList(val4.getAttribute('v')),
      val5 = val4.getAttribute('e') || null;
    arr2.push({
      t: res6,
      v: res7.length ? res7 : [0],
      e: val5,
      easing: obj(val5)
    });
  }
  arr2.sort((a2, b2) => a2.t - b2.t);
  let res5 = parseNumberList(a.getAttribute("value")),
    val3;
  res5.length ? val3 = res5 : arr2.length ? val3 = arr2[0].v.slice() : val3 = c.slice(), val3 = ref(val3, b, c);
  let items3 = arr2.map(a2 => ({
    ...a2,
    v: ref(a2.v, b, val3)
  }));
  return {
    value: val3,
    kfs: items3
  };
}
function res(a, b) {
  return ref3(a, b, []);
}
function ref3(a, b, c = [0, 0, 0, 0]) {
  if (!a) return c[0] = 0, c;
  let val3 = a.kfs;
  if (!val3 || !val3.length) {
    let val6 = a.value;
    for (let n3 = 0; n3 < val6.length; n3++) c[n3] = val6[n3];
    return c;
  }
  let val4 = val3[0],
    val5 = null,
    n = 0;
  if (b <= val3[0].t) val4 = val3[0];else {
    if (b >= val3[val3.length - 1].t) val4 = val3[val3.length - 1];else for (let n3 = 0; n3 < val3.length - 1; n3++) {
      let val6 = val3[n3],
        val7 = val3[n3 + 1];
      if (b < val6.t || b > val7.t) continue;
      val4 = val6, val5 = val7;
      let val8 = val7.t - val6.t;
      n = val8 > 1e-9 ? (b - val6.t) / val8 : 1;
      let res5 = _r(val7.e);
      res5 && (n = res5(n));
      break;
    }
  }
  for (let n3 = 0; n3 < val4.v.length; n3++) {
    let val6 = val4.v[n3];
    c[n3] = val5 ? val6 + ((val5.v[n3] ?? val6) - val6) * n : val6;
  }
  return c;
}
function build(a, b) {
  return res(a, b)[0];
}
function obj6(a) {
  let arr2 = [];
  for (let val3 of update(a, "property")) {
    let attr = val3.getAttribute("type"),
      attr2 = val3.getAttribute("value"),
      val4;
    attr === "color" ? val4 = {
      value: parseHexColor(attr2),
      kfs: []
    } : attr === "bool" ? val4 = {
      value: [attr2 === "true" || attr2 === '1' ? 1 : 0],
      kfs: []
    } : val4 = obj5(val3, xs[attr] || 1, [0]), arr2.push({
      id: val3.getAttribute("name"),
      dataType: attr,
      channel: val4
    });
  }
  return {
    id: a.getAttribute('id') || '',
    shortId: (a.getAttribute('id') || '').split('.').pop(),
    locallyApplied: a.getAttribute("locallyApplied") !== "false",
    hidden: a.getAttribute("hidden") === "true",
    params: arr2
  };
}
var Wr = {
  ...xs,
  point: 2,
  size: 2,
  offset: 2
};
function obj7(a) {
  let val3 = a.getAttribute("type") || "float";
  if (val3 === "color") return {
    dataType: val3,
    channel: {
      value: parseHexColor(a.getAttribute("value")),
      kfs: []
    }
  };
  if (val3 === "bool" || val3 === "switch") {
    let attr = a.getAttribute("value");
    return {
      dataType: val3,
      channel: {
        value: [attr === "true" || attr === '1' ? 1 : 0],
        kfs: []
      }
    };
  }
  return {
    dataType: val3,
    channel: obj5(a, Wr[val3] || 1, [0])
  };
}
function ref4(a) {
  let arr2 = [];
  if (!a) return arr2;
  for (let val3 of String(a).split(';')) {
    let trim = val3.trim();
    if (!trim) continue;
    let items3 = trim.split(',').map(a2 => parseFloat(a2));
    if (items3.length < 2 || !Number.isFinite(items3[0]) || !Number.isFinite(items3[1])) continue;
    let val4 = Number.isFinite(items3[2]) ? items3[2] : 1;
    arr2.push([items3[0], items3[1], val4]);
  }
  return arr2;
}
function obj8(a) {
  return {
    color: parseHexColor(a.getAttribute("color")),
    width: parseFloat(a.getAttribute("width")) || 0,
    type: a.getAttribute("type") || "pen",
    points: ref4(a.getAttribute("points"))
  };
}
function obj9(a) {
  let val3 = 1 / 0,
    val4 = 1 / 0,
    val5 = -1 / 0,
    val6 = -1 / 0;
  for (let val9 of a.strokes || []) {
    let val10 = Math.max(0, val9.width || 0) / 2;
    for (let val11 of val9.points) val11[0] - val10 < val3 && (val3 = val11[0] - val10), val11[0] + val10 > val5 && (val5 = val11[0] + val10), val11[1] - val10 < val4 && (val4 = val11[1] - val10), val11[1] + val10 > val6 && (val6 = val11[1] + val10);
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
function ref5(a, b) {
  let val3 = a && a.layers || [],
    val4 = null;
  for (let n = 0; n < val3.length; n++) {
    let val5 = val3[n];
    val5.tag === "camera" && (b < val5.startTime || b > val5.endTime || (val4 = {
      camera: val5,
      index: n
    }));
  }
  return val4;
}
function ref6(a) {
  let obj23 = {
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
  if (!a) return obj23;
  for (let val3 of update(a)) switch (val3.tagName) {
    case "location":
      obj23.location = obj5(val3, 3, [0, 0, 0]);
      break;
    case "scale":
      obj23.scale = obj5(val3, 2, [1, 1]);
      break;
    case "rotation":
      obj23.rotation = obj5(val3, 1, [0]);
      break;
    case "opacity":
      obj23.opacity = obj5(val3, 1, [1]);
      break;
    case "pivot":
      obj23.pivot = obj5(val3, 2, [0, 0]);
      break;
    case "skew":
      obj23.skew = obj5(val3, 2, [0, 0]);
      break;
    default:
      break;
  }
  return obj23;
}
function build2(a) {
  return a ? {
    type: a.getAttribute("type") || "linear",
    startColor: parseHexColor(a.getAttribute("startColor")),
    endColor: parseHexColor(a.getAttribute("endColor")),
    start: parseNumberList(a.getAttribute("start")),
    end: parseNumberList(a.getAttribute("end")),
    radius: parseNumberList(a.getAttribute("radius")),
    stops: update(a, "stop").map(a2 => ({
      t: parseFloat(a2.getAttribute('t')) || 0,
      color: parseHexColor(a2.getAttribute("color") || a2.getAttribute("value"))
    }))
  } : null;
}
function handle(a) {
  let obj23 = {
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
  for (let val3 of update(a)) val3.tagName === "media" ? obj23.media.push({
    uri: val3.getAttribute("uri") || '',
    type: val3.getAttribute("type") || '',
    filename: val3.getAttribute("filename") || '',
    title: val3.getAttribute("title") || '',
    duration: parseFloat(val3.getAttribute("duration")) || 0,
    width: parseFloat(val3.getAttribute("width")) || 0,
    height: parseFloat(val3.getAttribute("height")) || 0,
    orientation: parseFloat(val3.getAttribute("orientation")) || 0
  }) : val3.tagName === "audio" ? (obj23.audio.push({
    id: val3.getAttribute('id') || '',
    label: val3.getAttribute("label") || '',
    src: val3.getAttribute("src") || '',
    startTime: parseFloat(val3.getAttribute("startTime")) || 0,
    endTime: parseFloat(val3.getAttribute("endTime")) || 0,
    inTime: parseFloat(val3.getAttribute("inTime")) || 0,
    outTime: parseFloat(val3.getAttribute("outTime")) || 0
  }), obj23.layers.push(ref8(val3))) : val3.tagName === "bookmark" ? obj23.bookmarks.push(parseFloat(val3.getAttribute('t')) || 0) : Cs.has(val3.tagName) && obj23.layers.push(ref8(val3));
  return handle2(obj23), obj23;
}
var Cs = new Set(["shape", "embedScene", "group", "text", "nullobj", "camera", "audio", "drawing"]);
function process(a) {
  if (!a) return '';
  if (typeof a.outerHTML == "string") return a.outerHTML;
  let join3 = Object.entries(a.attributes || {}).map(([a2, a3]) => ' ' + a2 + '=\x22' + String(a3).replace(/"/g, "&quot;") + '\x22').join(''),
    val3 = a.tagName || "node",
    join4 = (a.children || []).map(process).join(''),
    val4 = a.textContent ? a.textContent.trim() : '';
  return join4 || val4 ? '<' + val3 + join3 + '>' + join4 + val4 + '</' + val3 + '>' : '<' + val3 + join3 + " />";
}
function ref7(a, b) {
  let arr2 = [];
  if (!a || !a.layers) return arr2;
  for (let val3 of a.layers) {
    if (val3.tag !== "audio") continue;
    let val4 = Number(b) || 0;
    val4 < val3.startTime || val4 >= val3.endTime || arr2.push(val3);
  }
  return arr2;
}
function max(a, b) {
  if (!a || (a.tag !== "audio" && a.tag !== "video" && a.fillType !== "media")) return 0;
  let val3 = Number(b) || 0;
  if (val3 < a.startTime || val3 >= a.endTime) return 0;
  let val4 = a.endTime - a.startTime,
    val5 = val4 > 0 ? Math.max(0, Math.min(1, (val3 - a.startTime) / val4)) : 0,
    res5 = build(a.gain, val5);
  return Math.max(0, Math.min(5, Number.isFinite(res5) ? res5 : 1));
}
function ref8(a) {
  let obj23 = {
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
  obj23.endTime <= obj23.startTime && (obj23.endTime = obj23.startTime + 1);
  for (let val3 of update(a)) switch (val3.tagName) {
    case "content":
      obj23.textContent = val3.textContent || '';
      break;
    case "transform":
      obj23.transform = ref6(val3);
      break;
    case "fillType":
      {
        let attr = val3.getAttribute("value");
        attr && (obj23.fillType = attr);
        let val4 = update(val3, "fillColor")[0];
        val4 && (obj23.fillColor = parseHexColor(val4.getAttribute("value")));
        break;
      }
    case "fillColor":
      obj23.fillColor = parseHexColor(val3.getAttribute("value"));
      break;
    case "gradient":
      obj23.gradient = build2(val3);
      break;
    case "path":
      obj23.path = obj3(val3);
      break;
    case "path-stroke":
      obj23.pathStroke = obj4(val3);
      break;
    case "shadow":
      obj23.shadow = render2(val3);
      break;
    case "border":
      {
        let val4 = update(val3, "color")[0],
          val5 = update(val3, "size")[0];
        obj23.border = {
          direction: val3.getAttribute("direction") || "outside",
          color: val4 ? parseHexColor(val4.getAttribute("value")) : [1, 1, 1, 1],
          size: parseFloat(val5 ? val5.getAttribute("value") : '') || 0
        };
        break;
      }
    case "effect":
      obj23.effects.push(obj6(val3));
      break;
    case "stroke":
      obj23.tag === "drawing" && obj23.strokes.push(obj8(val3));
      break;
    case "gain":
      obj23.gain = obj5(val3, 1, [1]);
      break;
    case "fov":
      {
        let res5 = parseFloat(val3.getAttribute("value"));
        Number.isFinite(res5) && res5 > 0 && (obj23.fov = res5);
        break;
      }
    case "focus-blur":
      {
        let dist = update(val3, "distance")[0];
        let dof = update(val3, "depth-of-field")[0];
        let str = update(val3, "strength")[0];
        obj23.focusBlur = {
          enabled: val3.getAttribute("enabled") !== "false",
          distance: dist ? (parseFloat(dist.getAttribute("value")) || 500) : 500,
          depthOfField: dof ? (parseFloat(dof.getAttribute("value")) || 100) : 100,
          strength: str ? (parseFloat(str.getAttribute("value")) || 0.5) : 0.5
        };
        break;
      }
    case "fog":
      {
        let col = update(val3, "color")[0];
        let nz = update(val3, "near-z")[0];
        let fz = update(val3, "far-z")[0];
        obj23.fog = {
          enabled: val3.getAttribute("enabled") !== "false",
          color: col ? parseHexColor(col.getAttribute("value")) : [1, 1, 1, 1],
          nearZ: nz ? (parseFloat(nz.getAttribute("value")) || 0) : 0,
          farZ: fz ? (parseFloat(fz.getAttribute("value")) || 500) : 500
        };
        break;
      }
    case "property":
      {
        let attr = val3.getAttribute("name");
        if (attr === "size") obj23.size = obj5(val3, 2, [0, 0]);else {
          if (attr === "cornerRadius") obj23.cornerRadius = parseFloat(val3.getAttribute("value")) || 0;else {
            if (attr === "startAngle") obj23.startAngle = obj5(val3, 1, [0]);else {
              if (attr === "endAngle") obj23.endAngle = obj5(val3, 1, [360]);else {
                if (attr === "blendMode" || attr === "blending" || attr === "blend") {
                  let attr2 = val3.getAttribute("value");
                  attr2 && (obj23.blendMode = attr2);
                }
              }
            }
          }
        }
        attr && (obj23.shapeProps[attr] = obj7(val3));
        break;
      }
    case "scene":
      obj23.scene = handle(val3);
      break;
    default:
      obj23.tag === "group" && Cs.has(val3.tagName) && obj23.children.push(ref8(val3));
      break;
  }
  return obj23;
}
function get2(a) {
  let map = new Map(),
    fn8 = a2 => {
      for (let val3 of a2.layers || []) val3.id && map.set(val3.id, val3), fn8(val3), val3.scene && fn8(val3.scene);
    };
  fn8(a);
  let fn9 = a2 => {
    for (let val3 of a2.layers || []) {
      if (val3.parentId) {
        let get23 = map.get(val3.parentId);
        val3.parentLayer = (get23 && get23 !== val3) ? get23 : null;
      } else {
        val3.parentLayer = null;
      }
      fn9(val3), val3.scene && fn9(val3.scene);
    }
  };
  fn9(a);
  let arr2 = [...map.values()];
  for (let val3 of arr2) {
    let n = 0,
      val4 = val3.parentLayer;
    for (; val4 && n++ < 64;) {
      if (val4 === val3) {
        val3.parentLayer = null;
        break;
      }
      val4 = val4.parentLayer;
    }
  }
  return a.layerById = map, map;
}
function update2(a, b = '') {
  let parseFromString = new DOMParser().parseFromString(a, "text/xml");
  if (parseFromString.getElementsByTagName("parsererror").length) throw new Error(b + ": XML tidak valid.");
  let val3 = parseFromString.documentElement;
  if ((!val3 || val3.tagName !== "scene") && (val3 = parseFromString.getElementsByTagName("scene")[0]), !val3) throw new Error(b + ": tidak menemukan elemen <scene>.");
  let res5 = handle(val3);
  return get2(res5), res5.filename = b, res5;
}
function build3(a, b) {
  let val3 = a.endTime - a.startTime;
  return val3 <= 0 ? 0 : (b - a.startTime) / val3;
}
function handle2(a) {
  if (!a || !Array.isArray(a.media)) return a;
  let map = new Map();
  for (let val3 of a.media) for (let val4 of [val3.uri, val3.filename, val3.title]) val4 && map.set(val4, val3);
  let fn8 = a2 => {
    if (!(!a2 || !Array.isArray(a2.layers))) for (let val3 of a2.layers) {
      let val4 = val3.fillVideo || val3.fillImage || '',
        val5 = val4 ? map.get(val4) : null;
      val5 && (val3.mediaNativeWidth = val5.width || 0, val3.mediaNativeHeight = val5.height || 0, val3.mediaOrientation = ((Number(val5.orientation) || 0) % 360 + 360) % 360), val3.scene && fn8(val3.scene);
    }
  };
  return fn8(a), a;
}
function process2(a, b) {
  return !a || !a.children ? [] : Array.from(a.children).filter(a2 => !b || a2.tagName === b);
}
function compute2(a, b = '') {
  let parseFromString = new DOMParser().parseFromString(a, "text/xml");
  if (parseFromString.getElementsByTagName("parsererror").length) throw new Error(b + ": XML bentuk tidak valid.");
  let val3 = parseFromString.documentElement;
  if ((!val3 || val3.tagName !== "shape") && (val3 = parseFromString.getElementsByTagName("shape")[0]), !val3) throw new Error(b + ": tidak menemukan elemen <shape>.");
  let arr2 = [],
    val4 = process2(val3, "params")[0];
  if (val4) for (let val6 of process2(val4)) {
    let attr = val6.getAttribute('id');
    attr && arr2.push({
      id: attr,
      type: val6.tagName,
      defaultValue: val6.getAttribute("default")
    });
  }
  let val5 = process2(val3, "script")[0],
    str = '';
  return val5 && (str = (val5.textContent || '').replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '')), {
    id: val3.getAttribute('id') || '',
    filename: b,
    params: arr2,
    code: str
  };
}
function render3(a) {
  let val3 = a.defaultValue;
  if (a.type === "point" || a.type === "vec2" || a.type === "size" || a.type === "offset") {
    let items3 = String(val3 || "0,0").split(',').map(a2 => parseFloat(a2));
    return {
      x: Number.isFinite(items3[0]) ? items3[0] : 0,
      y: Number.isFinite(items3[1]) ? items3[1] : 0
    };
  }
  if (a.type === "switch" || a.type === "bool") return val3 === "true" || val3 === '1';
  if (a.type === "color") return {
    r: 0,
    g: 0,
    b: 0,
    a: 1
  };
  let res5 = parseFloat(val3);
  return Number.isFinite(res5) ? res5 : 0;
}
function apply2(a, b, c) {
  let val3 = a.type;
  return val3 === "point" || val3 === "vec2" || val3 === "size" || val3 === "offset" ? ((!c || typeof c != "object" || c.x === void 0) && (c = {
    x: 0,
    y: 0
  }), c.x = b[0] || 0, c.y = b[1] || 0, c) : val3 === "color" ? ((!c || typeof c != "object" || c.r === void 0) && (c = {
    r: 0,
    g: 0,
    b: 0,
    a: 1
  }), c.r = b[0] || 0, c.g = b[1] || 0, c.b = b[2] || 0, c.a = b[3] === void 0 ? 1 : b[3], c) : val3 === "switch" || val3 === "bool" ? !!b[0] : Number.isFinite(b[0]) ? b[0] : 0;
}
function obj10(a) {
  if (!a || !a.code) throw new Error("Bentuk " + (a && a.id) + ": tidak punya script getPath.");
  let res5 = new Function(a.code + "\n;return typeof getPath === 'function' ? getPath : null;")();
  if (typeof res5 != "function") throw new Error("Bentuk " + a.id + ": script tidak mendefinisikan getPath(params).");
  return {
    definition: a,
    getPath: res5
  };
}
function ref9(a, b, c) {
  let val3 = a.definition,
    val4 = b.mt || (b.mt = {}),
    val5 = val4.obj || (val4.obj = {}),
    val6 = val4.vec || (val4.vec = [0, 0, 0, 0]);
  for (let val7 of val3.params) {
    let val8 = b.shapeProps && b.shapeProps[val7.id];
    if (!val8) {
      val5[val7.id] === void 0 && (val5[val7.id] = render3(val7));
      continue;
    }
    let val9 = val8.channel ? ref3(val8.channel, c, val6) : val6;
    val5[val7.id] = apply2(val7, val9, val5[val7.id]);
  }
  return val5;
}
function ref10(a) {
  let arr2 = [];
  if (!a || !a.length) return arr2;
  let val3 = null,
    val4 = null,
    val5 = null,
    val6 = null,
    flag3 = false;
  for (let val7 of a) {
    if (!val7) continue;
    if (val7.closed) {
      if (flag3 && val5) {
        let val11 = val4 || val3,
          val12 = val6 || val5;
        (val11[0] !== val3[0] || val11[1] !== val3[1] || val12[0] !== val5[0] || val12[1] !== val5[1]) && arr2.push(['C', val11[0], val11[1], val12[0], val12[1], val5[0], val5[1]]), arr2.push(['Z']);
      }
      val3 = null, val4 = null, val5 = null, val6 = null, flag3 = false;
      continue;
    }
    let val8 = null,
      val9 = null,
      val10 = null;
    if (Array.isArray(val7) ? val8 = [val7[0], val7[1]] : (val7.p ? val8 = [val7.p[0], val7.p[1]] : val7.x !== void 0 && (val8 = [val7.x, val7.y]), val7.in && (val9 = [val7.in[0], val7.in[1]]), val7.out && (val10 = [val7.out[0], val7.out[1]])), !(!val8 || !Number.isFinite(val8[0]) || !Number.isFinite(val8[1]))) {
      if (!flag3) arr2.push(['M', val8[0], val8[1]]), flag3 = true, val5 = val8, val6 = val9;else {
        let val11 = val4 || val3,
          val12 = val9 || val8;
        val11[0] === val3[0] && val11[1] === val3[1] && val12[0] === val8[0] && val12[1] === val8[1] ? arr2.push(['L', val8[0], val8[1]]) : arr2.push(['C', val11[0], val11[1], val12[0], val12[1], val8[0], val8[1]]);
      }
      val3 = val8, val4 = val10;
    }
  }
  return arr2;
}
var Xn = [65, 77, 83, 72],
  fd = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null,
  Wi = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null,
  zn = new Uint32Array([1634760805, 857760878, 2036477234, 1797285236]),
  ec = new Uint32Array([2654435769, 2246822507, 3266489909, 668265263, 374761393, 3550635116, 4251993797, 3042594569]),
  _e = new Uint32Array(16),
  Bs = new Uint32Array(16),
  rn = new Uint8Array(64);
function handle3(a, b) {
  return (a << b | a >>> 32 - b) >>> 0;
}
function process3(a, b, c, d, arg) {
  a[b] = a[b] + a[c] >>> 0, a[arg] = handle3(a[arg] ^ a[b], 16), a[d] = a[d] + a[arg] >>> 0, a[c] = handle3(a[c] ^ a[d], 12), a[b] = a[b] + a[c] >>> 0, a[arg] = handle3(a[arg] ^ a[b], 8), a[d] = a[d] + a[arg] >>> 0, a[c] = handle3(a[c] ^ a[d], 7);
}
function compute3(a, b) {
  for (let n = 0; n < 16; n++) b[n] = a[n];
  for (let n = 0; n < 10; n++) process3(b, 0, 4, 8, 12), process3(b, 1, 5, 9, 13), process3(b, 2, 6, 10, 14), process3(b, 3, 7, 11, 15), process3(b, 0, 5, 10, 15), process3(b, 1, 6, 11, 12), process3(b, 2, 7, 8, 13), process3(b, 3, 4, 9, 14);
  for (let n = 0; n < 16; n++) b[n] = b[n] + a[n] >>> 0;
}
function ref11(a, b) {
  let uint8Array = new Uint8Array(a.length);
  _e[0] = zn[0], _e[1] = zn[1], _e[2] = zn[2], _e[3] = zn[3];
  for (let n = 0; n < 8; n++) _e[4 + n] = ec[n];
  _e[12] = 0, _e[13] = b >>> 0, _e[14] = 0, _e[15] = 0;
  for (let n = 0; n < a.length; n += 64) {
    compute3(_e, Bs);
    for (let n3 = 0; n3 < 16; n3++) {
      let val3 = Bs[n3];
      rn[n3 * 4] = val3 & 255, rn[n3 * 4 + 1] = val3 >>> 8 & 255, rn[n3 * 4 + 2] = val3 >>> 16 & 255, rn[n3 * 4 + 3] = val3 >>> 24 & 255;
    }
    let min = Math.min(64, a.length - n);
    for (let n3 = 0; n3 < min; n3++) uint8Array[n + n3] = a[n + n3] ^ rn[n3];
  }
  return uint8Array;
}
function apply3(a) {
  throw new Error("bentuk: " + a);
}
function get3(a) {
  Wi || apply3("TextDecoder tidak tersedia");
  let val3 = a instanceof Uint8Array ? a : new Uint8Array(a);
  val3.length < 8 && apply3("data bentuk terlalu pendek"), (val3[0] !== Xn[0] || val3[1] !== Xn[1] || val3[2] !== Xn[2] || val3[3] !== Xn[3]) && apply3("header bentuk tidak dikenal (bukan AMSH)");
  let dataView = new DataView(val3.buffer, val3.byteOffset, val3.byteLength),
    n = 4,
    getUint16 = dataView.getUint16(n, true);
  n += 2, getUint16 !== 1 && apply3("versi format bentuk " + getUint16 + " tidak didukung (butuh 1)"), n += 2;
  let getUint32 = dataView.getUint32(n, true);
  n += 4;
  let array = new Array(getUint32);
  for (let n3 = 0; n3 < getUint32; n3++) {
    let getUint322 = dataView.getUint32(n, true);
    n += 4, n + getUint322 > val3.length && apply3("tabel string bentuk terpotong"), array[n3] = Wi.decode(val3.subarray(n, n + getUint322)), n += getUint322;
  }
  let fn8 = a2 => {
      n + a2 > val3.length && apply3("data bentuk terpotong");
    },
    fn9 = a2 => a2 === 65535 ? null : array[a2],
    fn10 = () => {
      fn8(2);
      let getUint162 = dataView.getUint16(n, true);
      return n += 2, getUint162;
    },
    fn11 = () => {
      fn8(4);
      let getUint322 = dataView.getUint32(n, true);
      return n += 4, getUint322;
    },
    res5 = fn9(fn10()),
    res6 = fn9(fn10()),
    res7 = fn10(),
    array2 = new Array(res7);
  for (let n3 = 0; n3 < res7; n3++) array2[n3] = {
    id: fn9(fn10()),
    type: fn9(fn10()),
    defaultValue: fn9(fn10())
  };
  let res8 = fn11(),
    str = '';
  return res8 !== 4294967295 && (fn8(res8), str = Wi.decode(ref11(val3.subarray(n, n + res8), 0)), n += res8), {
    id: res5,
    filename: res6,
    params: array2,
    code: str
  };
}
var _s = ["distort", "color", "procedural", "blur", '3d', "transform", "drawing", "matte", "opacity", "repeat", "text", "other"],
  Ds = "am.exp.config",
  $t = Object.freeze({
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
function ref12() {
  let obj23 = {
    ...$t,
    categorySet: []
  };
  try {
    if (typeof localStorage === 'undefined') return obj23;
    let getItem = localStorage.getItem(Ds);
    if (!getItem) return obj23;
    let parse = JSON.parse(getItem);
    if (parse && typeof parse == "object") {
      for (let val3 of Object.keys($t)) val3 in parse && (obj23[val3] = parse[val3]);
    }
  } catch {}
  return obj23;
}
function build4(a) {
  try {
    localStorage.setItem(Ds, JSON.stringify(a));
  
  } catch {}
}
function handle4(a) {
  if (!a || !a.enabled) return null;
  let arr2 = [],
    val3 = !!a.overdrawCapOn,
    val4 = val3 ? Math.max(0, Math.min(0.5, Number(a.overdrawCap))) : 1 / 0;
  val3 && Number.isFinite(val4) && arr2.push("overdraw<=" + val4);
  let val5 = a.categoryMode === "only" || a.categoryMode === "skip" ? a.categoryMode : "off",
    set = new Set(Array.isArray(a.categorySet) ? a.categorySet : []),
    val6 = val5 !== "off" && (val5 === "skip" ? set.size > 0 : true);
  val6 && arr2.push("kategori " + val5 + ': ' + ([...set].join(',') || "(kosong)"));
  let val7 = Number(a.domainBucket) || 0;
  val7 > 0 && arr2.push("bucket " + val7 + 'px'), a.invalidateTargets && arr2.push("invalidate");
  let val8 = a.fragPrecision === "mediump" ? "mediump" : "highp";
  return val8 === "mediump" && arr2.push("mediump"), a.profiler && arr2.push("profiler"), arr2.length ? Object.freeze({
    profiler: !!a.profiler,
    overdrawCap: val4,
    categoryMode: val6 ? val5 : "off",
    categorySet: set,
    invalidate: !!a.invalidateTargets,
    bucket: val7,
    fragPrecision: val8,
    active: arr2
  }) : null;
}
function process4(a, b) {
  if (b.categoryMode === "off") return true;
  let val3 = a && a.category || "other";
  return b.categoryMode === "only" ? b.categorySet.has(val3) : !b.categorySet.has(val3);
}
function compute4(a, b, c, d, arg, arg2) {
  if (!b || a.empty) return a;
  let ceil = Math.ceil(c + arg),
    ceil2 = Math.ceil(d + arg2),
    val3 = a.x + a.w,
    val4 = a.y + a.h,
    max5 = Math.max(val3, Math.min(a.x + Math.ceil(a.w / b) * b, ceil)),
    max6 = Math.max(val4, Math.min(a.y + Math.ceil(a.h / b) * b, ceil2));
  return a.w = max5 - a.x, a.h = max6 - a.y, a.origin[0] = a.x / c, a.origin[1] = (d - max6) / d, a.size[0] = a.w / c, a.size[1] = a.h / d, a;
}
var ic = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
function n2(a) {
  return 2;
}
var ji = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function apply4(a, b, c) {
  let val3 = b[0] * c[0] + b[2] * c[1],
    val4 = b[1] * c[0] + b[3] * c[1],
    val5 = b[0] * c[2] + b[2] * c[3],
    val6 = b[1] * c[2] + b[3] * c[3],
    val7 = b[0] * c[4] + b[2] * c[5] + b[4],
    val8 = b[1] * c[4] + b[3] * c[5] + b[5];
  a[0] = val3, a[1] = val4, a[2] = val5, a[3] = val6, a[4] = val7, a[5] = val8;
}
var qi = [1, 1],
  Gn = [36064],
  we = new Float64Array([1, 0, 0, 1, 0, 0]),
  Xs = new Float64Array(6),
  vd = new Float64Array(6);
function get4() {
  let n = 192;
  try {
    let number = Number(globalThis.navigator && globalThis.navigator.deviceMemory);
    Number.isFinite(number) && number > 0 && (n = number <= 2 ? 128 : number <= 4 ? 192 : 256);
  } catch {}
  return n * 1048576;
}
function update3(a, b, c, d, arg, arg2 = 0, arg3 = 0, arg4 = 0) {
  let max5 = Math.max(0, Number.isFinite(arg2) ? arg2 : 0),
    val3 = b * (1 + max5 * 2) / 2,
    val4 = c * (1 + max5 * 2) / 2,
    val5 = a[0],
    val6 = a[1],
    val7 = a[2],
    val8 = a[3],
    val9 = a[4],
    val10 = a[5],
    val11 = 1 / 0,
    val12 = 1 / 0,
    val13 = -1 / 0,
    val14 = -1 / 0;
  for (let n = 0; n < 4; n++) {
    let val16 = n & 1 ? val3 : -val3,
      val17 = n & 2 ? val4 : -val4,
      val18 = val5 * val16 + val7 * val17 + val9,
      val19 = val6 * val16 + val8 * val17 + val10;
    val18 < val11 && (val11 = val18), val18 > val13 && (val13 = val18), val19 < val12 && (val12 = val19), val19 > val14 && (val14 = val19);
  }
  val11 = Math.max(Math.floor(val11), Math.floor(-arg3)), val12 = Math.max(Math.floor(val12), Math.floor(-arg4)), val13 = Math.min(Math.ceil(val13), Math.ceil(d + arg3)), val14 = Math.min(Math.ceil(val14), Math.ceil(arg + arg4));
  let val15 = !(val13 > val11 && val14 > val12);
  return val15 && (val13 = val11 + 1, val14 = val12 + 1), {
    x: val11,
    y: val12,
    w: val13 - val11,
    h: val14 - val12,
    empty: val15,
    origin: [val11 / d, (arg - val14) / arg],
    size: [(val13 - val11) / d, (val14 - val12) / arg]
  };
}
function build5(a, b, c, d, arg, arg2) {
  let val3 = b[0],
    val4 = b[1],
    val5 = b[2],
    val6 = b[3],
    val7 = b[4],
    val8 = b[5],
    val9 = val3 * c / arg,
    val10 = -val5 * d / arg,
    val11 = (-val3 * c / 2 + val5 * d / 2 + val7) / arg,
    val12 = -val4 * c / arg2,
    val13 = val6 * d / arg2,
    val14 = 1 - (-val4 * c / 2 + val6 * d / 2 + val8) / arg2,
    val15 = a.toScreen;
  val15[0] = val9, val15[1] = val10, val15[2] = 0, val15[3] = val11, val15[4] = val12, val15[5] = val13, val15[6] = 0, val15[7] = val14, val15[8] = 0, val15[9] = 0, val15[10] = 1, val15[11] = 0, val15[12] = 0, val15[13] = 0, val15[14] = 0, val15[15] = 1;
  let val16 = val9 * val13 - val10 * val12;
  Math.abs(val16) < 1e-12 && (val16 = val16 < 0 ? -1e-12 : 1e-12);
  let val17 = val13 / val16,
    val18 = -val12 / val16,
    val19 = -val10 / val16,
    val20 = val9 / val16,
    val21 = a.toLayer;
  val21[0] = val17, val21[1] = val19, val21[2] = 0, val21[3] = -(val17 * val11 + val19 * val14), val21[4] = val18, val21[5] = val20, val21[6] = 0, val21[7] = -(val18 * val11 + val20 * val14), val21[8] = 0, val21[9] = 0, val21[10] = 1, val21[11] = 0, val21[12] = 0, val21[13] = 0, val21[14] = 0, val21[15] = 1, a.sizePx[0] = c * Math.hypot(val3, val4), a.sizePx[1] = d * Math.hypot(val5, val6), a.sizeNorm[0] = Math.hypot(val9, val12), a.sizeNorm[1] = Math.hypot(val10, val13), a.centerPx[0] = val7, a.centerPx[1] = val8, a.centerNorm[0] = val7 / arg, a.centerNorm[1] = 1 - val8 / arg2, a.valid = true;
}
function handle5(a) {
  if (typeof a === "string") return a;
  if (!a) return "rgba(0,0,0,1)";
  let round = Math.round(Math.max(0, Math.min(1, a[0] || 0)) * 255),
    round2 = Math.round(Math.max(0, Math.min(1, a[1] || 0)) * 255),
    round3 = Math.round(Math.max(0, Math.min(1, a[2] || 0)) * 255),
    val3 = a[3] === void 0 ? 1 : Math.max(0, Math.min(1, a[3]));
  return "rgba(" + round + ',' + round2 + ',' + round3 + ',' + val3.toFixed(3) + ')';
}
function omColorToRgba(color, alpha = 1) {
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
function process5(a) {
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
function obj11(a, b) {
  let max5 = Math.max(0, Number(a.inTime) || 0),
    val3 = Number(a.outTime) || 0,
    val4 = val3 > max5,
    val5 = Number.isFinite(b) && b > 0,
    val6 = val4 ? val3 : val5 ? b * 1000 : 1 / 0;
  return {
    startMs: max5,
    endMs: val6,
    spanMs: Math.max(1, a.endTime - a.startTime)
  };
}
function max2(a, b, c) {
  if (!(Number.isFinite(c) && c > 0)) return null;
  let {
      startMs: res5,
      endMs: res6,
      spanMs: res7
    } = obj11(a, c),
    val3 = res6 - res5;
  if (!(val3 > 1)) return res5 / 1000;
  if (a && a.freezeTime != null) {
    return Math.max(0, Math.min(c - 0.001, (res5 + a.freezeTime * val3) / 1000));
  }
  let speed = (a && typeof a.speed === "number" && a.speed > 0) ? a.speed : ((a && typeof a.timeScale === "number" && a.timeScale > 0) ? a.timeScale : 1);
  let progress = res7 > 0 ? Math.max(0, Math.min(1, b / res7)) : 0;
  if (a && a.speedCurve && typeof a.speedCurve.evaluate === "function") {
    progress = a.speedCurve.evaluate(progress);
  }
  if (a && a.reversed) {
    progress = 1 - progress;
  }
  let max5 = (a && (a.speedCurve || a.reversed || a.timeStretchMode === "keep")) ? (progress * val3) : (b * speed);
  max5 >= val3 && (max5 = res7 > val3 + 1 ? max5 % val3 : val3);
  let val4 = (res5 + max5) / 1000;
  return Math.max(0, Math.min(c - 0.001, val4));
}
function obj12(a) {
  let fn8 = a2 => Number(a2) > 0 ? Number(a2) : 0,
    val3 = fn8(a && a.width) || fn8(a && a.exportWidth) || 1080,
    val4 = fn8(a && a.height) || fn8(a && a.exportHeight) || 1920;
  return {
    w: val3,
    h: val4
  };
}
function get5(a) {
  let val3 = ((Number(a && a.mediaOrientation) || 0) % 360 + 360) % 360;
  return val3 === 90 || val3 === 180 || val3 === 270 ? val3 : 0;
}
function update4(a, b, c) {
  let res5 = get5(a);
  if (!res5) return 0;
  let val3 = Number(a && a.mediaNativeWidth) || 0,
    val4 = Number(a && a.mediaNativeHeight) || 0;
  return (res5 === 90 || res5 === 270) && val3 > 0 && val4 > 0 && val3 !== val4 && b === val3 && c === val4 ? 0 : (360 - res5) % 360;
}
function obj13(a, b, c, d, arg, arg2) {
  let val3 = a === 90 || a === 270,
    val4 = val3 ? c : b,
    val5 = val3 ? b : c,
    ref24 = d,
    arg3 = arg;
  if (arg2 !== "stretch") {
    let val6 = arg2 === "fit" ? Math.min(d / val4, arg / val5) : Math.max(d / val4, arg / val5);
    val6 > 0 && (ref24 = val4 * val6, arg3 = val5 * val6);
  }
  return {
    dw: val3 ? arg3 : ref24,
    dh: val3 ? ref24 : arg3
  };
}
function obj14(a, b, c, d, arg) {
  if (a === "stretch" || !(b > 0) || !(c > 0)) return {
    sx: 0,
    sy: 0,
    sw: b,
    sh: c
  };
  let val3 = a === "fit" ? Math.min(d / b, arg / c) : Math.max(d / b, arg / c);
  if (!(val3 > 0)) return {
    sx: 0,
    sy: 0,
    sw: b,
    sh: c
  };
  let min = Math.min(b, d / val3),
    min2 = Math.min(c, arg / val3);
  return {
    sx: (b - min) / 2,
    sy: (c - min2) / 2,
    sw: min,
    sh: min2
  };
}
function process6(a, b = 1500) {
  return !a || a.readyState >= 2 ? Promise.resolve() : new Promise(a2 => {
    let fn8 = () => {
        clearTimeout(res5), a.removeEventListener("loadedmetadata", fn8), a.removeEventListener("loadeddata", fn8), a.removeEventListener("canplay", fn8), a.removeEventListener("error", fn8), a2();
      },
      res5 = setTimeout(fn8, b);
    a.addEventListener("loadedmetadata", fn8, {
      once: true
    }), a.addEventListener("loadeddata", fn8, {
      once: true
    }), a.addEventListener("canplay", fn8, {
      once: true
    }), a.addEventListener("error", fn8, {
      once: true
    });
  });
}
function flag(a, b) {
  let val3 = a.seekable;
  if (!val3 || !val3.length) return true;
  for (let n = 0; n < val3.length; n++) if (b >= val3.start(n) - 0.05 && b <= val3.end(n) + 0.05) return true;
  return false;
}

export {
  render2, res, ref3, build, obj6, Wr, obj7, ref4, obj8, obj9, ref5, ref6, build2, handle, Cs, process, ref7, max, ref8, get2, update2, build3, handle2, process2, compute2, render3, apply2, obj10, ref9, ref10, Xn, handle3, process3, compute3, ref11, apply3, get3, _s, ref12, build4, handle4, process4, compute4, ic, n2, ji, apply4, qi, get4, update3, build5, handle5, omColorToRgba, zs, process5, rc, obj11, max2, obj12, get5, update4, obj13, obj14, process6, flag, fd, Wi, zn, ec, _e, Bs, rn, Ds, $t, Vi, Os, Gn, we, Xs, vd, Ws, Vs
};
