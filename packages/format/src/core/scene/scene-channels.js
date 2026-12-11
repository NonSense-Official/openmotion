import {
  VECTOR_COMPONENT_COUNTS,
  parseNumberList,
  parseHexColor,
  parseEasingExpression,
  resolveEasingFunction,
  normalizeVectorComponents,
  getDirectChildElements
} from '../easing/easing.js';
import {
  attributeText,
  firstChildNamed,
  childValueNumber
} from './scene-xml-helpers.js';

const PROPERTY_COMPONENT_COUNTS = {
  ...VECTOR_COMPONENT_COUNTS,
  point: 2,
  size: 2,
  offset: 2
};

function fixedChannel(value) {
  return { value, kfs: [] };
}

function booleanChannel(rawValue) {
  return fixedChannel([rawValue === 'true' || rawValue === '1' ? 1 : 0]);
}

function parseShadowElement(shadowNode) {
  const colorNode = firstChildNamed(shadowNode, 'color');
  const opacityNode = firstChildNamed(shadowNode, 'opacity');
  const offsetValues = parseNumberList(firstChildNamed(shadowNode, 'offset')?.getAttribute('value') || '');
  const opacity = opacityNode ? parseFloat(opacityNode.getAttribute('value')) : NaN;
  const color = colorNode ? parseHexColor(colorNode.getAttribute('value')) : [0, 0, 0, 1];

  if (Number.isFinite(opacity)) {
    color[3] *= opacity;
  } else if (!colorNode) {
    color[3] = 0.5;
  }

  return {
    enabled: shadowNode.getAttribute('enabled') !== 'false',
    direction: attributeText(shadowNode, 'direction', 'outside'),
    color,
    size: childValueNumber(shadowNode, 'size', 0),
    offset: [offsetValues[0] || 0, offsetValues[1] || 0]
  };
}

function readKeyframes(propertyNode) {
  const frames = [];
  for (const frameNode of getDirectChildElements(propertyNode, 'kf')) {
    const time = parseFloat(frameNode.getAttribute('t'));
    if (Number.isNaN(time)) continue;
    const values = parseNumberList(frameNode.getAttribute('v'));
    const easingText = frameNode.getAttribute('e') || null;
    frames.push({
      t: time,
      v: values.length ? values : [0],
      e: easingText,
      easing: parseEasingExpression(easingText)
    });
  }
  return frames.sort((earlier, later) => earlier.t - later.t);
}

function parseAnimatedChannel(propertyNode, componentCount = 1, defaultValue = [0]) {
  const frames = readKeyframes(propertyNode);
  const declaredValues = parseNumberList(propertyNode.getAttribute('value'));
  const startingValues = declaredValues.length
    ? declaredValues
    : frames.length
      ? frames[0].v.slice()
      : defaultValue.slice();
  const baseValue = normalizeVectorComponents(startingValues, componentCount, defaultValue);

  return {
    value: baseValue,
    kfs: frames.map(frame => ({
      ...frame,
      v: normalizeVectorComponents(frame.v, componentCount, baseValue)
    }))
  };
}

function copyFrameValues(values, destination) {
  values.forEach((value, index) => {
    destination[index] = value;
  });
  return destination;
}

function evaluateChannelInto(channel, timeNorm, outBuffer = [0, 0, 0, 0]) {
  if (!channel) {
    outBuffer[0] = 0;
    return outBuffer;
  }

  const frames = channel.kfs;
  if (!frames?.length) {
    return copyFrameValues(channel.value, outBuffer);
  }

  if (timeNorm <= frames[0].t) {
    return copyFrameValues(frames[0].v, outBuffer);
  }
  if (timeNorm >= frames[frames.length - 1].t) {
    return copyFrameValues(frames[frames.length - 1].v, outBuffer);
  }

  const segmentIndex = frames
    .slice(0, -1)
    .findIndex((frame, index) => timeNorm >= frame.t && timeNorm <= frames[index + 1].t);
  if (segmentIndex < 0) {
    return copyFrameValues(frames[0].v, outBuffer);
  }
  const startFrame = frames[segmentIndex];
  const endFrame = frames[segmentIndex + 1];
  const span = endFrame.t - startFrame.t;
  let blend = span > 1e-9 ? (timeNorm - startFrame.t) / span : 1;
  const easing = resolveEasingFunction(endFrame.e);
  if (easing) blend = easing(blend);

  startFrame.v.forEach((startValue, index) => {
    const endValue = endFrame.v[index] ?? startValue;
    outBuffer[index] = startValue + (endValue - startValue) * blend;
  });
  return outBuffer;
}

function evaluateChannel(channel, timeNorm) {
  return evaluateChannelInto(channel, timeNorm, []);
}

function evaluateScalarChannel(channel, timeNorm) {
  return evaluateChannel(channel, timeNorm)[0];
}

function channelForDeclaredType(node, dataType, componentCounts, booleanTypes) {
  if (dataType === 'color') {
    return fixedChannel(parseHexColor(node.getAttribute('value')));
  }
  if (booleanTypes.has(dataType)) {
    return booleanChannel(node.getAttribute('value'));
  }
  return parseAnimatedChannel(node, componentCounts[dataType] || 1, [0]);
}

function parseEffectElement(effectNode) {
  const params = getDirectChildElements(effectNode, 'property').map(propertyNode => {
    const dataType = propertyNode.getAttribute('type');
    return {
      id: propertyNode.getAttribute('name'),
      dataType,
      channel: channelForDeclaredType(
        propertyNode,
        dataType,
        VECTOR_COMPONENT_COUNTS,
        new Set(['bool'])
      )
    };
  });
  const effectId = effectNode.getAttribute('id') || '';

  return {
    id: effectId,
    shortId: effectId.split('.').pop(),
    locallyApplied: effectNode.getAttribute('locallyApplied') !== 'false',
    hidden: effectNode.getAttribute('hidden') === 'true',
    params
  };
}

function parseShapePropertyElement(propertyNode) {
  const dataType = propertyNode.getAttribute('type') || 'float';
  return {
    dataType,
    channel: channelForDeclaredType(
      propertyNode,
      dataType,
      PROPERTY_COMPONENT_COUNTS,
      new Set(['bool', 'switch'])
    )
  };
}

export {
  PROPERTY_COMPONENT_COUNTS,
  fixedChannel,
  parseShadowElement,
  parseAnimatedChannel,
  evaluateChannel,
  evaluateChannelInto,
  evaluateScalarChannel,
  parseEffectElement,
  parseShapePropertyElement
};
