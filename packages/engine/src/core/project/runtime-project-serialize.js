import { sharedRuntimeState as runtime } from '../state/runtime-shared.js';

export function initRuntimeProjectSerialize(ctx) {
  function escapeMarkup(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function colorChannelToHex(channel) {
    if (typeof channel === 'string') return channel;
    if (!channel) return '#ff000000';
    const byte = (component) =>
      Math.round(Math.max(0, Math.min(1, component == null ? 1 : component)) * 255)
        .toString(16)
        .padStart(2, '0');
    return '#' + byte(channel[3]) + byte(channel[0]) + byte(channel[1]) + byte(channel[2]);
  }

  function keyframesMarkup(channel) {
    return ((channel && channel.kfs) || [])
      .map(
        (frame) =>
          `<kf t="${frame.t}" v="${(frame.v || []).join(',')}"${
            frame.e ? ` e="${escapeMarkup(frame.e)}"` : ''
          }/>`,
      )
      .join('');
  }

  function animatedValueMarkup(tagName, channel) {
    if (!channel || (!channel.value && !(channel.kfs || []).length)) return '';
    const frames = keyframesMarkup(channel);
    const rawValue = (channel.value || []).join(',');
    return frames
      ? `<${tagName} value="${rawValue}">${frames}</${tagName}>`
      : `<${tagName} value="${rawValue}" />`;
  }

  function propertyMarkup(name, dataType, data) {
    const channel = data.channel || data;
    let rawValue;
    if (dataType === 'color') rawValue = colorChannelToHex(channel.value);
    else if (dataType === 'bool' || dataType === 'switch') {
      rawValue = channel.value && channel.value[0] ? 'true' : 'false';
    } else rawValue = (channel.value || []).join(',');

    const frames = keyframesMarkup(channel);
    const opening =
      `<property name="${escapeMarkup(name)}" type="${escapeMarkup(dataType || 'float')}"` +
      ` value="${rawValue}"`;
    return frames ? `${opening}>${frames}</property>` : `${opening} />`;
  }

  function effectMarkup(effect) {
    const properties = (effect.params || [])
      .map((parameter) =>
        propertyMarkup(
          parameter.id,
          parameter.dataType,
          parameter.channel
            ? { dataType: parameter.dataType, channel: parameter.channel }
            : parameter,
        ),
      )
      .join('');
    return (
      `<effect id="${escapeMarkup(effect.id)}" locallyApplied="${effect.locallyApplied !== false}"` +
      `${effect.hidden ? ' hidden="true"' : ''}>${properties}</effect>`
    );
  }

  function patchStoredLayerMarkup(layer) {
    let markup = layer.sourceXml || '';
    if (!markup) return '';

    const replaceAttribute = (attribute, value) => {
      const pattern = new RegExp('\\s' + attribute + '="[^"]*"');
      if (pattern.test(markup)) {
        markup = markup.replace(pattern, ` ${attribute}="${value}"`);
        return true;
      }
      return false;
    };
    const insertAttribute = (attribute, value) => {
      markup = markup.replace(/^<([a-zA-Z]+)/, `<$1 ${attribute}="${value}"`);
    };
    const setAttribute = (attribute, value) => {
      if (!replaceAttribute(attribute, value)) insertAttribute(attribute, value);
    };

    markup = markup.replace(/\sstartTime="[^"]*"/, ` startTime="${layer.startTime || 0}"`);
    markup = markup.replace(/\sendTime="[^"]*"/, ` endTime="${layer.endTime || 0}"`);
    if (layer.label != null) replaceAttribute('label', escapeMarkup(layer.label));
    if (layer.fillType) replaceAttribute('fillType', escapeMarkup(layer.fillType));
    if (layer.fillImage) setAttribute('fillImage', escapeMarkup(layer.fillImage));
    if (layer.fillVideo) setAttribute('fillVideo', escapeMarkup(layer.fillVideo));
    if (layer.hidden) {
      if (/\shidden=/.test(markup)) {
        markup = markup.replace(/\shidden="[^"]*"/, ' hidden="true"');
      } else {
        insertAttribute('hidden', 'true');
      }
    }
    if (layer.parentId) setAttribute('parent', escapeMarkup(layer.parentId));
    else markup = markup.replace(/\sparent="[^"]*"/, '');
    return markup;
  }

  function hasAnimatedComponent(channel) {
    return Boolean(
      channel &&
        ((channel.value && (channel.value[0] || channel.value[1])) ||
          (channel.kfs || []).length),
    );
  }

  function transformMarkup(transform) {
    if (!transform) return '';
    const parts = ['location', 'scale', 'rotation', 'opacity'].map((field) =>
      animatedValueMarkup(field, transform[field]),
    );
    if (hasAnimatedComponent(transform.pivot)) {
      parts.push(animatedValueMarkup('pivot', transform.pivot));
    }
    if (hasAnimatedComponent(transform.skew)) {
      parts.push(animatedValueMarkup('skew', transform.skew));
    }
    return '<transform>' + parts.join('') + '</transform>';
  }

  function layerAttributes(layer, tagName) {
    let attributes =
      ` id="${escapeMarkup(layer.id || runtime.shortLayerId())}"` +
      ` label="${escapeMarkup(layer.label || '')}"` +
      ` startTime="${layer.startTime || 0}" endTime="${layer.endTime || 0}"`;
    if (layer.inTime) attributes += ` inTime="${layer.inTime}"`;
    if (layer.outTime) attributes += ` outTime="${layer.outTime}"`;
    if (layer.hidden) attributes += ' hidden="true"';
    if (layer.blendMode && layer.blendMode !== 'normal') {
      attributes += ` blending="${escapeMarkup(layer.blendMode)}"`;
    }
    if (layer.speed && layer.speed !== 1) attributes += ` speed="${layer.speed}"`;
    if (layer.parentId) attributes += ` parent="${escapeMarkup(layer.parentId)}"`;

    if (tagName === 'shape') {
      if (layer.shapeType) attributes += ` s="${escapeMarkup(layer.shapeType)}"`;
      if (layer.fillType) attributes += ` fillType="${escapeMarkup(layer.fillType)}"`;
      if (layer.mediaFillMode && layer.fillType === 'media') {
        attributes += ` mediaFillMode="${escapeMarkup(layer.mediaFillMode)}"`;
      }
      if (layer.fillType === 'media') {
        if (layer.fillImage) attributes += ` fillImage="${escapeMarkup(layer.fillImage)}"`;
        if (layer.fillVideo) attributes += ` fillVideo="${escapeMarkup(layer.fillVideo)}"`;
      }
    }
    if (tagName === 'text') {
      if (layer.font) attributes += ` font="${escapeMarkup(layer.font)}"`;
      if (layer.fontSize) attributes += ` size="${layer.fontSize}"`;
      if (layer.align && layer.align !== 'center') {
        attributes += ` align="${escapeMarkup(layer.align)}"`;
      }
      if (layer.wrapWidth) attributes += ` wrapWidth="${layer.wrapWidth}"`;
      if (layer.letterSpacing) attributes += ` letterSpacing="${layer.letterSpacing}"`;
      if (layer.lineSpacing && layer.lineSpacing !== 1) {
        attributes += ` lineSpacing="${layer.lineSpacing}"`;
      }
    }
    if (tagName === 'audio' && layer.src) attributes += ` src="${escapeMarkup(layer.src)}"`;
    if (tagName === 'camera') {
      attributes += ` type="${escapeMarkup(layer.cameraType || 'perspective')}"`;
    }
    return attributes;
  }

  function gradientMarkup(gradient) {
    const start = (gradient.start || [0, 0]).join(',');
    const end = (gradient.end || [1, 0]).join(',');
    let markup =
      `<gradient type="${escapeMarkup(gradient.type || 'linear')}" start="${start}" end="${end}"` +
      ` startColor="${colorChannelToHex(gradient.startColor)}"` +
      ` endColor="${colorChannelToHex(gradient.endColor)}">`;
    if (gradient.stops && gradient.stops.length) {
      for (const stop of gradient.stops) {
        markup += `<stop t="${stop.t}" color="${colorChannelToHex(stop.color)}" />`;
      }
    }
    return markup + '</gradient>';
  }

  function cameraChildrenMarkup(layer) {
    let markup = '';
    if (layer.fov > 0) markup += `<fov value="${layer.fov}" />`;
    if (layer.focusBlur) {
      const focus = layer.focusBlur;
      markup +=
        `<focus-blur enabled="${focus.enabled ? 'true' : 'false'}">` +
        `<distance value="${focus.distance != null ? focus.distance : 500}" />` +
        `<depth-of-field value="${focus.depthOfField != null ? focus.depthOfField : 100}" />` +
        `<strength value="${focus.strength != null ? focus.strength : 0.5}" /></focus-blur>`;
    }
    if (layer.fog) {
      const fog = layer.fog;
      markup +=
        `<fog enabled="${fog.enabled ? 'true' : 'false'}">` +
        `<color value="${fog.color ? colorChannelToHex(fog.color) : '#ffffffff'}" />` +
        `<near-z value="${fog.nearZ != null ? fog.nearZ : 0}" />` +
        `<far-z value="${fog.farZ != null ? fog.farZ : 500}" /></fog>`;
    }
    return markup;
  }

  function layerChildrenMarkup(layer, tagName) {
    const parts = [transformMarkup(layer.transform)];

    if ((tagName === 'shape' || tagName === 'text') && layer.fillType !== 'media' && layer.fillColor) {
      parts.push(`<fillColor value="${colorChannelToHex(layer.fillColor)}" />`);
    }
    if (tagName === 'shape' && layer.fillType === 'gradient' && layer.gradient) {
      parts.push(gradientMarkup(layer.gradient));
    }
    if (tagName === 'shape' && layer.size) {
      parts.push(propertyMarkup('size', 'vec2', { dataType: 'vec2', channel: layer.size }));
    }
    if (layer.shapeProps) {
      Object.entries(layer.shapeProps).forEach(([name, data]) => {
        if (name === 'size' || name === 'blendMode' || name === 'blending' || !data) return;
        parts.push(propertyMarkup(name, data.dataType || 'float', data));
      });
    }
    if (tagName === 'text' || layer.textContent) {
      parts.push(`<content>${escapeMarkup(layer.textContent || '')}</content>`);
    }
    if (
      layer.gain &&
      ((layer.gain.value && layer.gain.value[0] !== 1) || (layer.gain.kfs || []).length)
    ) {
      parts.push(animatedValueMarkup('gain', layer.gain));
    }

    if (tagName === 'camera') parts.push(cameraChildrenMarkup(layer));
    else if (layer.fov > 0) parts.push(`<fov value="${layer.fov}" />`);

    if (layer.border) {
      parts.push(
        `<border direction="${escapeMarkup(layer.border.direction || 'outside')}">` +
          `<color value="${colorChannelToHex(layer.border.color)}"/>` +
          `<size value="${layer.border.size || 0}" /></border>`,
      );
    }
    if (layer.shadow) {
      parts.push(
        `<shadow ${layer.shadow.enabled === false ? 'enabled="false"' : ''}` +
          ` direction="${escapeMarkup(layer.shadow.direction || 'outside')}">` +
          `<color value="${colorChannelToHex(layer.shadow.color)}"/>` +
          `<size value="${layer.shadow.size || 0}"/>` +
          `<offset value="${(layer.shadow.offset || [0, 0]).join(',')}" /></shadow>`,
      );
    }
    if (layer.path && layer.path.commands) {
      const pathData = layer.path.commands.map((command) => command.join(' ')).join(' ');
      parts.push(`<path d="${escapeMarkup(pathData)}" />`);
    }
    if (layer.pathStroke) {
      const stroke = layer.pathStroke;
      parts.push(
        `<path-stroke enabled="${stroke.enabled !== false}"` +
          ` direction="${escapeMarkup(stroke.direction || 'centered')}"` +
          ` cap="${escapeMarkup(stroke.cap || 'round')}">` +
          `<color value="${colorChannelToHex(stroke.color)}"/>` +
          `<size value="${stroke.size || 0}"/></path-stroke>`,
      );
    }
    if (layer.strokes && layer.strokes.length) {
      layer.strokes.forEach((stroke) => {
        const points = (stroke.points || [])
          .map(
            (point) =>
              `${point[0].toFixed(2)},${point[1].toFixed(2)},${(point[2] != null ? point[2] : 1).toFixed(2)}`,
          )
          .join(';');
        parts.push(
          `<stroke color="${colorChannelToHex(stroke.color)}" width="${stroke.width || 0}"` +
            ` type="${escapeMarkup(stroke.type || 'pen')}" points="${points}" />`,
        );
      });
    }
    (layer.effects || []).forEach((effect) => parts.push(effectMarkup(effect)));
    if (layer.scene) parts.push(sceneMarkup(layer.scene));
    (layer.children || []).forEach((child) => parts.push(layerMarkup(child)));
    return parts.join('');
  }

  function layerMarkup(layer) {
    if (!layer) return '';
    const usesStoredMarkup =
      layer.path || layer.pathStroke || (layer.strokes && layer.strokes.length);
    if (usesStoredMarkup && layer.sourceXml) return patchStoredLayerMarkup(layer);
    const tagName = layer.tag || 'shape';
    const attributes = layerAttributes(layer, tagName);
    const children = layerChildrenMarkup(layer, tagName);
    return children ? `<${tagName}${attributes}>${children}</${tagName}>` : `<${tagName}${attributes} />`;
  }

  function sceneMarkup(scene) {
    let markup =
      `<scene title="${escapeMarkup(scene.title || '')}" width="${scene.width || 1080}"` +
      ` height="${scene.height || 1920}" exportWidth="${scene.exportWidth || scene.width || 1080}"` +
      ` exportHeight="${scene.exportHeight || scene.height || 1920}"` +
      `${scene.precompose ? ` precompose="${escapeMarkup(scene.precompose)}"` : ''}` +
      ` bgcolor="${colorChannelToHex(scene.bgcolor)}" totalTime="${scene.totalTime || 10000}"` +
      ` fps="${scene.fps || 30}" modifiedTime="${Date.now()}" schema="1"` +
      ' format="motioncraft/1.0" retime="freeze" retimeAdaptFPS="false">';

    const mediaByUri = new Map();
    (scene.media || []).forEach((media) => {
      if (media.uri) mediaByUri.set(media.uri, media);
    });
    (ctx.uploadedFiles || []).forEach((upload) => {
      if (upload.uri && !mediaByUri.has(upload.uri)) {
        mediaByUri.set(upload.uri, {
          uri: upload.uri,
          filename: upload.name,
          title: upload.name,
          type: 'image/png',
        });
      }
    });
    mediaByUri.forEach((media) => {
      markup +=
        `<media uri="${escapeMarkup(media.uri)}" type="${escapeMarkup(media.type || '')}"` +
        ` filename="${escapeMarkup(media.filename || '')}" title="${escapeMarkup(media.title || '')}"` +
        ` duration="${media.duration || 0}" width="${media.width || 0}"` +
        ` height="${media.height || 0}" orientation="${media.orientation || 0}" />`;
    });
    (scene.bookmarks || []).forEach((bookmarkTime) => {
      markup += `<bookmark t="${bookmarkTime}" />`;
    });
    (scene.layers || []).forEach((layer) => {
      markup += layerMarkup(layer);
    });
    return markup + '</scene>';
  }

  function serializeActiveScene() {
    return "<?xml version='1.0' encoding='UTF-8' ?>" + sceneMarkup(runtime.activeScene);
  }

  return {
    escapeMarkup,
    colorChannelToHex,
    serializeActiveScene,
  };
}
