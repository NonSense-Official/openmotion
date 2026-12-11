import { resolveEasingFunction } from '../easing/easing.js';

// Runtime animated channels: { value: [...], kfs: [{ t, v, e, easing }] }
// where t is normalized to the layer span. The native project document
// stores the same data as { value, keyframes: [{ time, value, easing }] };
// conversion lives in ../native/native-project.js.

function fixedChannel(value) {
  return { value, kfs: [] };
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

export {
  fixedChannel,
  evaluateChannel,
  evaluateChannelInto,
  evaluateScalarChannel
};
