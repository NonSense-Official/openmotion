import { loadXmlRoot, getChildElementsByTag } from './scene-xml-helpers.js';
import { evaluateChannelInto } from './scene-channels.js';

const POINT_LIKE_TYPES = new Set(['point', 'vec2', 'size', 'offset']);

function parseShapeXml(xmlText, filename = '') {
  const shapeNode = loadXmlRoot(xmlText, filename, 'shape', ': invalid shape XML.');
  const paramsNode = getChildElementsByTag(shapeNode, 'params')[0];
  const params = paramsNode
    ? getChildElementsByTag(paramsNode)
        .filter(paramNode => paramNode.getAttribute('id'))
        .map(paramNode => ({
          id: paramNode.getAttribute('id'),
          type: paramNode.tagName,
          defaultValue: paramNode.getAttribute('default')
        }))
    : [];
  const scriptNode = getChildElementsByTag(shapeNode, 'script')[0];
  const code = scriptNode
    ? (scriptNode.textContent || '').replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '')
    : '';

  return {
    id: shapeNode.getAttribute('id') || '',
    filename,
    params,
    code
  };
}

function getDefaultShapeParamValue(paramDefinition) {
  const rawValue = paramDefinition.defaultValue;
  if (POINT_LIKE_TYPES.has(paramDefinition.type)) {
    const [x, y] = String(rawValue || '0,0').split(',').map(token => parseFloat(token));
    return {
      x: Number.isFinite(x) ? x : 0,
      y: Number.isFinite(y) ? y : 0
    };
  }
  if (paramDefinition.type === 'switch' || paramDefinition.type === 'bool') {
    return rawValue === 'true' || rawValue === '1';
  }
  if (paramDefinition.type === 'color') {
    return { r: 0, g: 0, b: 0, a: 1 };
  }
  const numericValue = parseFloat(rawValue);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function assignShapeParamValue(paramDefinition, channelValues, targetSlot) {
  if (POINT_LIKE_TYPES.has(paramDefinition.type)) {
    const point = targetSlot && typeof targetSlot === 'object' && targetSlot.x !== undefined
      ? targetSlot
      : { x: 0, y: 0 };
    point.x = channelValues[0] || 0;
    point.y = channelValues[1] || 0;
    return point;
  }
  if (paramDefinition.type === 'color') {
    const color = targetSlot && typeof targetSlot === 'object' && targetSlot.r !== undefined
      ? targetSlot
      : { r: 0, g: 0, b: 0, a: 1 };
    color.r = channelValues[0] || 0;
    color.g = channelValues[1] || 0;
    color.b = channelValues[2] || 0;
    color.a = channelValues[3] === undefined ? 1 : channelValues[3];
    return color;
  }
  if (paramDefinition.type === 'switch' || paramDefinition.type === 'bool') {
    return Boolean(channelValues[0]);
  }
  return Number.isFinite(channelValues[0]) ? channelValues[0] : 0;
}

function compileShapeScript(shapeDefinition) {
  if (!shapeDefinition?.code) {
    throw new Error('Shape ' + (shapeDefinition && shapeDefinition.id) + ': has no getPath script.');
  }
  const getPath = new Function(
    shapeDefinition.code + "\n;return typeof getPath === 'function' ? getPath : null;"
  )();
  if (typeof getPath !== 'function') {
    throw new Error('Shape ' + shapeDefinition.id + ': script does not define getPath(params).');
  }
  return { definition: shapeDefinition, getPath };
}

function evaluateShapeParams(compiledShape, layer, normTime) {
  const cache = layer.shapeParamCache || (layer.shapeParamCache = {});
  const valuesById = cache.valuesById || (cache.valuesById = {});
  const scratch = cache.scratchValues || (cache.scratchValues = [0, 0, 0, 0]);

  for (const paramDefinition of compiledShape.definition.params) {
    const property = layer.shapeProps?.[paramDefinition.id];
    if (!property) {
      if (valuesById[paramDefinition.id] === undefined) {
        valuesById[paramDefinition.id] = getDefaultShapeParamValue(paramDefinition);
      }
      continue;
    }
    const evaluated = property.channel
      ? evaluateChannelInto(property.channel, normTime, scratch)
      : scratch;
    valuesById[paramDefinition.id] = assignShapeParamValue(
      paramDefinition,
      evaluated,
      valuesById[paramDefinition.id]
    );
  }
  return valuesById;
}

function readAnchor(item) {
  if (Array.isArray(item)) {
    return { point: [item[0], item[1]], incoming: null, outgoing: null };
  }
  let point = null;
  if (item.p) {
    point = [item.p[0], item.p[1]];
  } else if (item.x !== undefined) {
    point = [item.x, item.y];
  }
  return {
    point,
    incoming: item.in ? [item.in[0], item.in[1]] : null,
    outgoing: item.out ? [item.out[0], item.out[1]] : null
  };
}

function samePoint(first, second) {
  return first[0] === second[0] && first[1] === second[1];
}

function convertPointsToPathCommands(points) {
  const commands = [];
  if (!points?.length) return commands;

  let previousPoint = null;
  let previousOutgoing = null;
  let openingPoint = null;
  let openingIncoming = null;
  let subpathOpen = false;

  const resetSubpath = () => {
    previousPoint = null;
    previousOutgoing = null;
    openingPoint = null;
    openingIncoming = null;
    subpathOpen = false;
  };

  for (const item of points) {
    if (!item) continue;

    if (item.closed) {
      if (subpathOpen && openingPoint) {
        const firstControl = previousOutgoing || previousPoint;
        const secondControl = openingIncoming || openingPoint;
        if (!samePoint(firstControl, previousPoint) || !samePoint(secondControl, openingPoint)) {
          commands.push([
            'C',
            firstControl[0], firstControl[1],
            secondControl[0], secondControl[1],
            openingPoint[0], openingPoint[1]
          ]);
        }
        commands.push(['Z']);
      }
      resetSubpath();
      continue;
    }

    const { point, incoming, outgoing } = readAnchor(item);
    if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;

    if (!subpathOpen) {
      commands.push(['M', point[0], point[1]]);
      subpathOpen = true;
      openingPoint = point;
      openingIncoming = incoming;
    } else {
      const firstControl = previousOutgoing || previousPoint;
      const secondControl = incoming || point;
      if (samePoint(firstControl, previousPoint) && samePoint(secondControl, point)) {
        commands.push(['L', point[0], point[1]]);
      } else {
        commands.push([
          'C',
          firstControl[0], firstControl[1],
          secondControl[0], secondControl[1],
          point[0], point[1]
        ]);
      }
    }

    previousPoint = point;
    previousOutgoing = outgoing;
  }

  return commands;
}

export {
  parseShapeXml,
  getDefaultShapeParamValue,
  assignShapeParamValue,
  compileShapeScript,
  evaluateShapeParams,
  convertPointsToPathCommands
};
