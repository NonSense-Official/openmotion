import { openDrawingMode } from '../editor/drawing.js';
import {
  host, contentArea, element, image, freshTransform, sceneSnapshot,
  layerWindow, nextLabel, publishLayer, closeAddPopup
} from './mobile-add-shared.js';

const SHAPE_CHOICES = [
  ['circle', 'Circle', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>'],
  ['rect', 'Rectangle', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="1"/></svg>'],
  ['roundrect', 'Rounded Rectangle', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="4"/></svg>'],
  ['star', 'Star', '<svg viewBox="0 0 24 24"><polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9"/></svg>'],
  ['polygon', 'Triangle', '<svg viewBox="0 0 24 24"><polygon points="12,3 22,21 2,21"/></svg>'],
  ['heart', 'Heart', '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>'],
  ['custom_draw', 'Vector Drawing', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/></svg>']
];

export function renderAddShapes() {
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
  { id: 'addCameraObject', dataId: 'mc-add-camera-btn', title: 'Camera', icon: './icons/icon-039.svg', alt: 'Camera' },
  { id: 'addNullObject', dataId: 'mc-add-null-btn', title: 'Null Object', icon: './icons/icon-103.svg', alt: 'Null' },
  { id: 'addEmptyGroup', dataId: 'mc-add-group-btn', title: 'Empty Group', icon: './icons/icon-067.svg', alt: 'Group' },
  { id: 'addElementsProjects', dataId: 'mc-add-elements-btn', title: 'Elements', icon: './icons/icon-004.svg', alt: 'Elements' }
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

export function renderAddObjects() {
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
        internal.appendLogMessage('[ELEMENT] Choose a preset / element to add');
      }
    });
  }
}

export function addShapeLayer(shapeType) {
  const internal = host();
  if (!internal || !internal.activeScene) return;
  const snapshot = sceneSnapshot(internal);
  const storedType = shapeType === 'circle' ? 'motioncraft.shape.circle' : shapeType === 'star' ? 'motioncraft.shape.star' : 'motioncraft.shape.rectangle';

  publishLayer(internal, {
    id: `shape_${Date.now().toString(36)}`,
    tag: 'shape',
    shapeType: storedType,
    label: nextLabel(internal, 'Shape'),
    ...layerWindow(internal, 3000),
    color: '#00ffa8',
    fillColor: '#00ffa8',
    fillType: 'color',
    transform: freshTransform([100, 100]),
    effects: []
  }, snapshot);
}

export function addTextLayer() {
  const internal = host();
  if (!internal || !internal.activeScene) return null;
  const snapshot = sceneSnapshot(internal);

  const layer = {
    id: `text_${Date.now().toString(36)}`,
    tag: 'text',
    label: nextLabel(internal, 'Text'),
    textContent: 'MotionCraft Text',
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
