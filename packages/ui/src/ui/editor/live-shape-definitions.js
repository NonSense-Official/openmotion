const sizeParam = (label = 'Size') => ({ tag: 'point', id: 'size', label, default: [100, 100], type: 'size' });
const numberParam = (id, label, fallback, extra = {}) => ({
  tag: 'spinner', id, label, min: 0, max: 2000, default: fallback, step: 1, unit: 'px', ...extra
});
const angleParam = (id, label, fallback) => ({
  tag: 'spinner', id, label, min: -3600, max: 3600, default: fallback, step: 1, unit: '°', isAngle: true
});
const countParam = (id, label, fallback) => ({
  tag: 'slider', id, label, min: 3, max: 32, default: fallback, step: 1, unit: ''
});
const pointParam = (id, label, fallback) => ({ tag: 'point', id, label, default: fallback });
const toggleParam = (fallback) => ({ tag: 'switch', id: 'closed', label: 'Closed', default: fallback });

const SHAPES = {
  rect: { name: 'Rectangle', params: [sizeParam()] },
  roundrect: { name: 'Rounded Rectangle', params: [sizeParam(), numberParam('cornerRadius', 'Radius', 25)] },
  circle: { name: 'Circle', params: [numberParam('radius', 'Radius', 100)] },
  star: {
    name: 'Star',
    params: [
      countParam('pointCount', 'Point', 5),
      numberParam('outerRadius', 'Radius 1', 100),
      numberParam('innerRadius', 'Radius 2', 50),
      angleParam('offsetAngle', 'Corner', 0)
    ]
  },
  poly: {
    name: 'Poligon',
    params: [countParam('sideCount', 'Side', 6), numberParam('radius', 'Radius', 100), angleParam('offsetAngle', 'Corner', 0)]
  },
  penta: {
    name: 'Pentagon',
    params: [countParam('sideCount', 'Side', 5), numberParam('radius', 'Radius', 100), angleParam('offsetAngle', 'Corner', 0)]
  },
  triangle: {
    name: 'Triangle',
    params: [
      pointParam('p1', 'Point 1', [-100, 100]),
      pointParam('p2', 'Point 2', [0, -100]),
      pointParam('p3', 'Point 3', [100, 100]),
      toggleParam(true)
    ]
  },
  plus: { name: 'Plus Sign', params: [sizeParam(), numberParam('stemSize', 'Thickness', 50)] },
  arrow: {
    name: 'Panah',
    params: [
      numberParam('length', 'Length', 200),
      numberParam('width', 'Width', 80),
      numberParam('headLength', 'Kepala', 100)
    ]
  },
  pie: {
    name: 'Pie',
    params: [angleParam('startAngle', 'Start', 45), angleParam('endAngle', 'End', 90), numberParam('radius', 'Radius', 100)]
  },
  arc: {
    name: 'Arc',
    params: [
      angleParam('startAngle', 'Start', 0),
      angleParam('endAngle', 'End', 90),
      numberParam('radius', 'Radius', 100),
      toggleParam(false)
    ]
  },
  wideline: {
    name: 'Thick Line',
    params: [
      pointParam('start', 'Start', [0, 0]),
      pointParam('end', 'End', [250, -250]),
      numberParam('lineWidth', 'Thickness', 40)
    ]
  }
};

export function shapeDefinition(layer) {
  if (!layer) return SHAPES.rect;
  const key = (layer.shapeType || '.rect').replace('com.motioncraft.shapes.', '').replace('.', '');
  return SHAPES[key] || SHAPES.rect;
}
