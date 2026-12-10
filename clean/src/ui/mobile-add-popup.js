import { escapeHtml, generateLayerId } from './dom-formatting.js';
import { mcInternal, uiState, registerUiAction } from './ui-store.js';
import { openTextEditor } from './text-editor.js';
import { openDrawingMode } from './drawing.js';

const host = () => window.__MC_INTERNAL;
const contentArea = () => document.getElementById('mc-add-content-area');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function image(src, alt) {
  const node = element('img');
  node.src = src;
  if (alt !== undefined) node.alt = alt;
  return node;
}

function freshTransform(scale) {
  return {
    location: { value: [0, 0, 0], kfs: [] },
    scale: { value: scale, kfs: [] },
    rotation: { value: [0], kfs: [] },
    opacity: { value: [1], kfs: [] }
  };
}

function sceneSnapshot(internal) {
  return internal.sceneSnapshot ? internal.sceneSnapshot() : null;
}

function layerWindow(internal, lengthMs) {
  const start = internal.playheadTimeMs || 0;
  return { startTime: start, endTime: start + lengthMs };
}

function nextLabel(internal, prefix) {
  const count = internal.activeScene.layers ? internal.activeScene.layers.length + 1 : 1;
  return `${prefix} ${count}`;
}

function publishLayer(internal, layer, snapshot) {
  if (!internal.activeScene.layers) return;
  internal.activeScene.layers.push(layer);
  if (snapshot && internal.pushUndo) internal.pushUndo(snapshot);
  internal.isDirty = true;
  if (internal.renderTimeline) internal.renderTimeline();
  if (internal.selectLayer) internal.selectLayer(layer);
  if (internal.renderEngine) internal.renderEngine.renderAt(internal.playheadTimeMs);
}

const SHAPE_CHOICES = [
  ['circle', 'Lingkaran', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>'],
  ['rect', 'Persegi Panjang', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="1"/></svg>'],
  ['roundrect', 'Persegi Bulat', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="4"/></svg>'],
  ['star', 'Bintang', '<svg viewBox="0 0 24 24"><polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9"/></svg>'],
  ['polygon', 'Segitiga', '<svg viewBox="0 0 24 24"><polygon points="12,3 22,21 2,21"/></svg>'],
  ['heart', 'Hati', '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>'],
  ['custom_draw', 'Gambar Vektor', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/></svg>']
];

function renderAddShapes() {
  const area = contentArea();
  if (!area) return;
  area.replaceChildren();

  for (const [shape, title, artwork] of SHAPE_CHOICES) {
    const card = element('div', 'mc-shape-card');
    card.dataset.shape = shape;
    card.title = title;
    card.innerHTML = artwork;
    card.addEventListener('click', () => {
      closeAddPopup();
      if (shape === 'custom_draw') openDrawingMode();
      else addShapeLayer(shape);
    });
    area.appendChild(card);
  }
}

const OBJECT_CHOICES = [
  { id: 'addCameraObject', dataId: 'mc-add-camera-btn', title: 'Kamera', icon: './icons/mc_camera_outline.svg', alt: 'Camera' },
  { id: 'addNullObject', dataId: 'mc-add-null-btn', title: 'Objek Null', icon: './icons/mc_null.svg', alt: 'Null' },
  { id: 'addEmptyGroup', dataId: 'mc-add-group-btn', title: 'Grup Kosong', icon: './icons/mc_empty_group.svg', alt: 'Group' },
  { id: 'addElementsProjects', dataId: 'mc-add-elements-btn', title: 'Elemen', icon: './icons/mc_add_elements.svg', alt: 'Elements' }
];

function wireObjectButton(primaryId, fallbackId, action) {
  const button = document.getElementById(primaryId) || document.getElementById(fallbackId);
  if (button) button.addEventListener('click', action);
}

async function addObjectThrough(method, pickFallback) {
  closeAddPopup();
  const internal = host();
  if (!internal || !internal[method]) return;
  const created = await internal[method]();
  const target = created || (pickFallback ? pickFallback(internal) : null);
  if (target && internal.selectLayer) internal.selectLayer(target);
}

function renderAddObjects() {
  const area = contentArea();
  if (!area) return;

  const grid = element('div', 'mc-objects-grid mc-object-grid');
  for (const choice of OBJECT_CHOICES) {
    const card = element('button', 'mc-object-card');
    card.type = 'button';
    card.id = choice.id;
    card.dataset.id = choice.dataId;
    card.title = choice.title;
    const iconWrap = element('div', 'mc-object-card-icon');
    iconWrap.appendChild(image(choice.icon, choice.alt));
    card.append(iconWrap, element('span', 'mc-object-card-label', choice.title));
    grid.appendChild(card);
  }
  area.replaceChildren(grid);

  wireObjectButton('addNullObject', 'mc-add-null-btn', () => addObjectThrough('addNullLayer'));
  wireObjectButton('addCameraObject', 'mc-add-camera-btn', () => addObjectThrough('addCameraLayer', (internal) => {
    const layers = internal.activeScene && internal.activeScene.layers;
    return layers ? layers[layers.length - 1] : null;
  }));
  wireObjectButton('addEmptyGroup', 'mc-add-group-btn', () => addObjectThrough('addGroupLayer'));

  const elementsButton = document.getElementById('mc-add-elements-btn');
  if (elementsButton) {
    elementsButton.addEventListener('click', () => {
      closeAddPopup();
      const internal = host();
      if (internal && internal.appendLogMessage) {
        internal.appendLogMessage('[ELEMEN] Pilih preset / elemen untuk ditambahkan');
      }
    });
  }
}

function addShapeLayer(shapeType) {
  const internal = host();
  if (!internal || !internal.activeScene) return;
  const snapshot = sceneSnapshot(internal);
  const storedType = shapeType === 'circle' ? '.circle' : shapeType === 'star' ? '.star' : '.rect';

  publishLayer(internal, {
    id: `shape_${Date.now().toString(36)}`,
    tag: 'shape',
    shapeType: storedType,
    label: nextLabel(internal, 'Bentuk'),
    ...layerWindow(internal, 3000),
    color: '#00ffa8',
    fillColor: '#00ffa8',
    fillType: 'color',
    transform: freshTransform([100, 100]),
    effects: []
  }, snapshot);
}

function addTextLayer() {
  const internal = host();
  if (!internal || !internal.activeScene) return null;
  const snapshot = sceneSnapshot(internal);

  const layer = {
    id: `text_${Date.now().toString(36)}`,
    tag: 'text',
    label: nextLabel(internal, 'Teks'),
    textContent: 'Teks MotionCraft',
    ...layerWindow(internal, 3000),
    fontSize: 28,
    font: 'Roboto',
    align: 'center',
    letterSpacing: 0,
    lineSpacing: 1,
    color: '#ffffff',
    fillColor: [1, 1, 1, 1],
    fillType: 'color',
    transform: freshTransform([100, 100]),
    effects: []
  };
  publishLayer(internal, layer, snapshot);
  return layer;
}

const preview = { audio: null, card: null };

function stopAudioPreview() {
  if (preview.audio) {
    try {
      preview.audio.pause();
      preview.audio.currentTime = 0;
    } catch (error) {}
    preview.audio = null;
  }
  if (preview.card) {
    preview.card.classList.remove('is-playing');
    const icon = preview.card.querySelector('.mc-audio-preview-btn img');
    if (icon) icon.src = './icons/mc_play.svg';
    preview.card = null;
  }
}

const TONE_BUILDERS = {
  synth_pulse(time) {
    const beat = (time % 0.5) / 0.5;
    const frequency = time % 2 < 1 ? 110 : 130.81;
    const envelope = Math.exp(-beat * 6);
    const wave = Math.sin(2 * Math.PI * frequency * time)
      + 0.3 * Math.sin(2 * Math.PI * frequency * 2 * time);
    return wave * envelope * 0.7;
  },
  dramatic_hit(time) {
    const frequency = Math.max(35, 180 * Math.exp(-time * 2.5));
    const envelope = Math.exp(-time * 0.8);
    const noise = (Math.random() * 2 - 1) * Math.exp(-time * 8) * 0.4;
    return (Math.sin(2 * Math.PI * frequency * time) + noise) * envelope * 0.8;
  },
  upbeat(time) {
    const notes = [261.63, 329.63, 392.00, 523.25];
    const frequency = notes[Math.floor(time * 4) % notes.length];
    const beat = (time % 0.25) / 0.25;
    const envelope = Math.exp(-beat * 8);
    const wave = Math.sin(2 * Math.PI * frequency * time)
      + 0.2 * Math.sin(2 * Math.PI * frequency * 3 * time);
    return wave * envelope * 0.5;
  }
};

function encodeWav(samples, sampleRate) {
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  const writeText = (offset, text) => {
    for (let index = 0; index < text.length; index++) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };

  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  samples.forEach((sample, index) => {
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + index * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF, true);
  });
  return new Blob([view], { type: 'audio/wav' });
}

function createSynthesizedAudioBlob(type, durationSeconds) {
  const sampleRate = 22050;
  const frameCount = Math.floor(sampleRate * durationSeconds);
  const samples = new Float32Array(frameCount);
  const build = TONE_BUILDERS[type] || TONE_BUILDERS.upbeat;
  for (let frame = 0; frame < frameCount; frame++) {
    samples[frame] = build(frame / sampleRate);
  }
  return encodeWav(samples, sampleRate);
}

function describeAudioSource(file, preferredName) {
  if (typeof file === 'string') {
    return {
      url: file,
      name: preferredName || file.split('/').pop().replace(/\.[^/.]+$/, '') || 'Audio'
    };
  }
  if (file && file.url) return { url: file.url, name: file.name || preferredName || 'Audio' };
  if (file instanceof Blob || file instanceof File) {
    return { url: URL.createObjectURL(file), name: file.name || preferredName || 'Audio' };
  }
  return null;
}

function addAudioLayer(file, preferredName, knownDurationMs) {
  if (!file) return;
  const internal = host();
  if (internal && internal.addAudioLayer) {
    internal.addAudioLayer(file, preferredName, knownDurationMs);
    return;
  }
  if (!internal || !internal.activeScene) return;

  const source = describeAudioSource(file, preferredName);
  if (!source) return;

  const snapshot = sceneSnapshot(internal);
  const layerId = `audio_${Date.now().toString(36)}`;
  const probe = new Audio(source.url);

  const commit = (durationMs) => {
    const layer = {
      id: layerId,
      tag: 'audio',
      label: source.name.replace(/\.[^/.]+$/, '') || 'Audio',
      src: source.url,
      ...layerWindow(internal, durationMs || 5000),
      inTime: 0,
      outTime: durationMs || 5000,
      speed: 1,
      gain: { value: [1], kfs: [] },
      transform: freshTransform([1, 1]),
      effects: []
    };
    if (!internal.activeScene.layers) return;
    internal.activeScene.layers.push(layer);
    if (snapshot && internal.pushUndo) internal.pushUndo(snapshot);
    internal.isDirty = true;
    if (internal.activeScene.totalTime < layer.endTime) internal.activeScene.totalTime = layer.endTime;
    if (internal.renderTimeline) internal.renderTimeline();
    if (internal.selectLayer) internal.selectLayer(layer);
    if (internal.renderEngine) internal.renderEngine.renderAt(internal.playheadTimeMs);
  };

  if (knownDurationMs && knownDurationMs > 0) {
    commit(knownDurationMs);
  } else {
    probe.addEventListener('loadedmetadata', () => {
      const seconds = probe.duration && !isNaN(probe.duration) ? probe.duration : 5;
      commit(Math.round(seconds * 1000));
    });
    probe.addEventListener('error', () => commit(5000));
  }
}

function isVideoItem(item) {
  return Boolean((item.type && item.type.startsWith('video'))
    || (item.filename && item.filename.endsWith('.mp4')));
}

function mediaThumbnail(internal, item) {
  const cached = internal.renderEngine && internal.renderEngine.images
    ? internal.renderEngine.images.get(item.filename)
    : null;
  return cached ? cached.src : item.url || '';
}

function renderAddMedia(area) {
  const internal = host() || {};
  const mediaItems = (internal.activeScene && internal.activeScene.media) || [];

  const picker = element('div', 'mc-media-picker-container');
  const fileInput = element('input');
  fileInput.type = 'file';
  fileInput.id = 'mc-input-media-upload';
  fileInput.accept = 'image/*,video/*';
  fileInput.multiple = true;
  fileInput.style.display = 'none';

  const grid = element('div', 'mc-media-grid');
  const uploadCard = element('div', 'mc-media-card mc-media-upload-card');
  uploadCard.id = 'mc-card-upload-media';
  uploadCard.title = 'Pilih foto atau video dari perangkat';
  const uploadThumb = element('div', 'mc-media-card-thumb mc-media-upload-thumb');
  uploadThumb.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#00ffa8" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>';
  uploadCard.append(
    uploadThumb,
    element('div', 'mc-media-card-name', 'Pilih File'),
    element('div', 'mc-media-card-sub', 'Foto / Video')
  );
  grid.appendChild(uploadCard);

  mediaItems.forEach((item, index) => {
    const video = isVideoItem(item);
    const thumbUrl = mediaThumbnail(internal, item);
    const card = element('div', 'mc-media-card');
    card.dataset.idx = index;
    card.dataset.filename = item.filename;
    card.title = item.title || item.filename;

    const thumb = element('div', 'mc-media-card-thumb');
    if (thumbUrl) {
      const picture = image(thumbUrl, 'Media');
      picture.style.cssText = 'width:100%;height:100%;object-fit:cover;';
      thumb.appendChild(picture);
    } else {
      const fallback = image(video ? './icons/mc_export_video.svg' : './icons/mc_add_imagevideo.svg');
      fallback.style.cssText = 'width:32px;height:32px;opacity:0.7;';
      thumb.appendChild(fallback);
    }

    const name = element('div', 'mc-media-card-name', item.title || item.filename);
    name.title = item.title || item.filename;
    const addButton = element('button', 'mc-media-card-add-btn');
    addButton.title = 'Tambahkan ke Timeline';
    addButton.appendChild(image('./icons/mc_add_element.svg', '+'));

    card.append(thumb, name, element('div', 'mc-media-card-sub', video ? 'Video' : 'Foto'), addButton);
    card.addEventListener('click', async () => {
      const meta = internal.currentSceneDimensions ? internal.currentSceneDimensions() : { w: 720, h: 1280, total: 5000 };
      const uri = item.uri || `mc:user:${Date.now()}`;
      const side = Math.round(Math.min(meta.width, meta.height) * 0.7);
      const start = internal.playheadTimeMs || 0;
      const markup = `<shape id="${generateLayerId()}" label="${item.filename}" startTime="${start}" endTime="${start + 3000}" fillType="media" fillImage="${uri}" mediaFillMode="${video ? 'fit' : 'fill'}" s=".rect"><property name="size" type="vec2" value="${side},${side}" /><transform><location value="${Math.round(meta.width / 2)},${Math.round(meta.height / 2)},0" /><scale value="1,1" /><rotation value="0" /></transform></shape>`;
      if (internal.layerFromMarkup && internal.appendLayerToScene) {
        const layer = internal.layerFromMarkup(markup);
        if (layer) await internal.appendLayerToScene(layer, item.filename);
      }
      closeAddPopup();
    });
    grid.appendChild(card);
  });

  picker.append(fileInput, grid);
  area.replaceChildren(picker);

  uploadCard.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    for (const file of files) {
      if (internal.addMediaFileLayer) await internal.addMediaFileLayer(file);
    }
    closeAddPopup();
  });
}

const SAMPLE_TRACKS = [
  { id: 'beraksi', name: 'Beraksi', durationLabel: '03:28', durationMs: 208000, src: './preset/Beraksi.mp3', artwork: '🎵' },
  { id: 'cyber_pulse', name: 'Cyber Pulse', durationLabel: '00:15', durationMs: 15000, synth: 'synth_pulse', artwork: '⚡' },
  { id: 'dramatic_hit', name: 'Dramatic Hit', durationLabel: '00:08', durationMs: 8000, synth: 'dramatic_hit', artwork: '💥' },
  { id: 'upbeat_pop', name: 'Upbeat Pop', durationLabel: '00:20', durationMs: 20000, synth: 'upbeat_pop', artwork: '✨' }
];

function addButton(title) {
  const button = element('button', 'mc-audio-card-add-btn');
  button.title = title;
  button.appendChild(image('./icons/mc_add_element.svg', '+'));
  return button;
}

function renderAddAudio(area) {
  stopAudioPreview();

  const panel = element('div', 'mc-audio-add-panel');
  const scroller = element('div', 'mc-audio-list-scroller');
  scroller.id = 'mc-add-audio-list';

  const uploadCard = element('div', 'mc-audio-card mc-audio-upload-card');
  uploadCard.id = 'mc-card-upload-audio';
  const fileInput = element('input');
  fileInput.type = 'file';
  fileInput.id = 'mc-input-audio-upload';
  fileInput.accept = 'audio/*,.mp3,.wav,.m4a,.aac,.ogg';
  fileInput.style.display = 'none';
  const uploadThumb = element('div', 'mc-audio-card-thumb upload');
  uploadThumb.appendChild(image('./icons/mc_add_audio.svg', 'Upload'));
  const chooseButton = addButton('Pilih File Audio');
  chooseButton.id = 'mc-btn-choose-file';
  uploadCard.append(
    fileInput,
    uploadThumb,
    element('div', 'mc-audio-card-name', 'Pilih Audio'),
    element('div', 'mc-audio-card-dur', 'File Lokal'),
    chooseButton
  );
  scroller.appendChild(uploadCard);

  uploadCard.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    stopAudioPreview();
    addAudioLayer(file);
    closeAddPopup();
  });

  for (const track of SAMPLE_TRACKS) {
    const card = element('div', 'mc-audio-card');
    card.dataset.id = track.id;
    card.dataset.name = track.name;
    card.dataset.durationLabel = track.durationLabel;
    card.dataset.durationMs = track.durationMs;
    card.dataset.src = track.src || '';
    card.dataset.synth = track.synth || '';

    const thumb = element('div', 'mc-audio-card-thumb');
    thumb.appendChild(element('div', 'mc-audio-card-art', track.artwork));
    const name = element('div', 'mc-audio-card-name', track.name);
    name.title = track.name;
    const previewButton = element('button', 'mc-audio-preview-btn');
    previewButton.title = 'Dengarkan';
    previewButton.appendChild(image('./icons/mc_play.svg', 'Play'));
    const insertButton = addButton('Tambahkan ke Timeline');

    card.append(thumb, name, element('div', 'mc-audio-card-dur', track.durationLabel), previewButton, insertButton);
    scroller.appendChild(card);

    const trackSource = async () => {
      if (track.src) return track.src;
      if (track.synth) return createSynthesizedAudioBlob(track.synth, track.durationMs / 1000);
      return './preset/Beraksi.mp3';
    };

    previewButton.addEventListener('click', async (event) => {
      event.stopPropagation();
      if (preview.card === card) {
        stopAudioPreview();
        return;
      }
      stopAudioPreview();
      const target = await trackSource();
      const audio = new Audio(typeof target === 'string' ? target : URL.createObjectURL(target));
      preview.audio = audio;
      preview.card = card;
      card.classList.add('is-playing');
      const icon = previewButton.querySelector('img');
      if (icon) icon.src = './icons/mc_cue_collapse.svg';
      audio.addEventListener('ended', stopAudioPreview);
      audio.addEventListener('error', stopAudioPreview);
      audio.play().catch(stopAudioPreview);
    });

    insertButton.addEventListener('click', async (event) => {
      event.stopPropagation();
      stopAudioPreview();
      const target = await trackSource();
      if (typeof target === 'string') {
        addAudioLayer({ name: `${track.name}.mp3`, url: target }, track.name, track.durationMs);
      } else {
        addAudioLayer(new File([target], `${track.name}.wav`, { type: 'audio/wav' }), track.name, track.durationMs);
      }
      closeAddPopup();
    });
  }

  panel.appendChild(scroller);
  area.replaceChildren(panel);
}

function setPopupVisibility(open) {
  const popup = document.getElementById('mc-add-popup');
  const fab = document.getElementById('mc-fab-add');
  if (popup) popup.style.display = open ? 'flex' : 'none';
  if (fab) fab.style.display = open ? 'none' : 'block';
  uiState.isAddPopupOpen = open;
}

function openAddPopup() {
  setPopupVisibility(true);
}

function closeAddPopup() {
  stopAudioPreview();
  setPopupVisibility(false);
}

registerUiAction('addTextLayer', addTextLayer);
registerUiAction('closeAddPopup', closeAddPopup);

export {
  renderAddShapes, renderAddObjects, addShapeLayer, addTextLayer, addAudioLayer,
  renderAddMedia, renderAddAudio, openAddPopup, closeAddPopup
};
