const sizeParam = (label = 'Dimensions') => ({ kind: 'vector2', key: 'size', label, value: [100, 100], valueKind: 'dimensions' });
const numberParam = (key, label, fallback, extra = {}) => ({
  kind: 'numeric', key, label, minimum: 0, maximum: 2000, value: fallback, increment: 1, unit: 'px', ...extra
});
const angleParam = (key, label, fallback) => ({
  kind: 'numeric', key, label, minimum: -3600, maximum: 3600, value: fallback, increment: 1, unit: '°', degrees: true
});
const countParam = (key, label, fallback) => ({
  kind: 'range', key, label, minimum: 3, maximum: 32, value: fallback, increment: 1, unit: ''
});
const pointParam = (key, label, fallback) => ({ kind: 'vector2', key, label, value: fallback });
const toggleParam = (fallback) => ({ kind: 'toggle', key: 'closed', label: 'Close Outline', value: fallback });

const SHAPE_KEYS = {
  'motioncraft.shape.01': 'arc', 'motioncraft.shape.02': 'arrow',
  'motioncraft.shape.04': 'circle', 'motioncraft.shape.08': 'penta',
  'motioncraft.shape.09': 'pie', 'motioncraft.shape.10': 'plus',
  'motioncraft.shape.11': 'poly', 'motioncraft.shape.13': 'rect',
  'motioncraft.shape.14': 'roundrect', 'motioncraft.shape.16': 'star',
  'motioncraft.shape.19': 'triangle', 'motioncraft.shape.20': 'wideline'
};

const SHAPES = {
  rect: { title: 'Rectangle', settings: [sizeParam()] },
  roundrect: { title: 'Rounded Rectangle', settings: [sizeParam(), numberParam('cornerRadius', 'Radius', 25)] },
  circle: { title: 'Circle', settings: [numberParam('radius', 'Radius', 100)] },
  star: {
    title: 'Star',
    settings: [
      countParam('pointCount', 'Point', 5),
      numberParam('outerRadius', 'Radius 1', 100),
      numberParam('innerRadius', 'Radius 2', 50),
      angleParam('offsetAngle', 'Corner', 0)
    ]
  },
  poly: {
    title: 'Polygon',
    settings: [countParam('sideCount', 'Side', 6), numberParam('radius', 'Radius', 100), angleParam('offsetAngle', 'Corner', 0)]
  },
  penta: {
    title: 'Pentagon',
    settings: [countParam('sideCount', 'Side', 5), numberParam('radius', 'Radius', 100), angleParam('offsetAngle', 'Corner', 0)]
  },
  triangle: {
    title: 'Triangle',
    settings: [
      pointParam('p1', 'Point 1', [-100, 100]),
      pointParam('p2', 'Point 2', [0, -100]),
      pointParam('p3', 'Point 3', [100, 100]),
      toggleParam(true)
    ]
  },
  plus: { title: 'Plus Sign', settings: [sizeParam(), numberParam('stemSize', 'Thickness', 50)] },
  arrow: {
    title: 'Arrow',
    settings: [
      numberParam('length', 'Length', 200),
      numberParam('width', 'Width', 80),
      numberParam('headLength', 'Arrowhead Length', 100)
    ]
  },
  pie: {
    title: 'Pie',
    settings: [angleParam('startAngle', 'Start', 45), angleParam('endAngle', 'End', 90), numberParam('radius', 'Radius', 100)]
  },
  arc: {
    title: 'Arc',
    settings: [
      angleParam('startAngle', 'Start', 0),
      angleParam('endAngle', 'End', 90),
      numberParam('radius', 'Radius', 100),
      toggleParam(false)
    ]
  },
  wideline: {
    title: 'Thick Line',
    settings: [
      pointParam('start', 'Start', [0, 0]),
      pointParam('end', 'End', [250, -250]),
      numberParam('lineWidth', 'Thickness', 40)
    ]
  }
};

export function shapeDefinition(layer) {
  if (!layer) return SHAPES.rect;
  const key = SHAPE_KEYS[layer.shapeType] || 'rect';
  return SHAPES[key] || SHAPES.rect;
}
