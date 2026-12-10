import { xs, parseNumberList, parseHexColor, obj, _r, ref, update, obj3, obj4 } from './easing.js';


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

export { render2, res, ref3, build, obj6, Wr, obj7, ref4, obj8, obj9, ref5, ref6, build2, handle, Cs, process, ref7, max, ref8, get2, update2, build3, handle2, process2, compute2, render3, apply2, obj10, ref9, ref10 };
