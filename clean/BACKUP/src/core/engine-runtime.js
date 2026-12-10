import { sharedRuntimeState } from './runtime-shared.js';
import { initRuntimeSceneLoader } from './runtime-scene-loader.js';
import { initRuntimeProject } from './runtime-project.js';
import { initRuntimeLayers } from './runtime-layers.js';
import { initRuntimeMedia } from './runtime-media.js';
import { initRuntimeAudio } from './runtime-audio.js';
import { initRuntimeEffectsLoader } from './runtime-effects-loader.js';
import { initRuntimeRender } from './runtime-render.js';
import { initRuntimeControls } from './runtime-controls.js';
import { initRuntimeProps } from './runtime-props.js';
import { initRuntimeRetime } from './runtime-retime.js';
import { initRuntimeFxKf } from './runtime-fx-kf.js';
import { initRuntimeExport } from './runtime-export.js';

const bootSequence = [
  initRuntimeExport,
  initRuntimeMedia,
  initRuntimeAudio,
  initRuntimeEffectsLoader,
  initRuntimeSceneLoader,
  initRuntimeRender,
  initRuntimeControls,
  initRuntimeLayers,
  initRuntimeProject,
  initRuntimeProps,
  initRuntimeRetime,
  initRuntimeFxKf,
];

for (const bootModule of bootSequence) {
  bootModule();
}

function sharedValue(key) {
  return sharedRuntimeState[key];
}

function sharedRef(key) {
  return {
    get value() {
      return sharedValue(key);
    },
    set value(next) {
      sharedRuntimeState[key] = next;
    },
  };
}

export function getActiveScene() {
  return sharedValue('activeScene');
}

export const groupStackRef = sharedRef('groupStack');

export function getRuntimeRegistry() {
  return sharedRuntimeState;
}

export function getRuntimeState() {
  return sharedRuntimeState;
}
