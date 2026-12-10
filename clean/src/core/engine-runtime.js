import { rt as _rt } from './runtime-shared.js';
import { initRuntimeExport } from './runtime-export.js';
import { initRuntimeMedia } from './runtime-media.js';
import { initRuntimeAudio } from './runtime-audio.js';
import { initRuntimeEffectsLoader } from './runtime-effects-loader.js';
import { initRuntimeSceneLoader } from './runtime-scene-loader.js';
import { initRuntimeRender } from './runtime-render.js';
import { initRuntimeControls } from './runtime-controls.js';
import { initRuntimeLayers } from './runtime-layers.js';
import { initRuntimeProject } from './runtime-project.js';
import { initRuntimeProps } from './runtime-props.js';
import { initRuntimeRetime } from './runtime-retime.js';
import { initRuntimeFxKf } from './runtime-fx-kf.js';

initRuntimeExport();
initRuntimeMedia();
initRuntimeAudio();
initRuntimeEffectsLoader();
initRuntimeSceneLoader();
initRuntimeRender();
initRuntimeControls();
initRuntimeLayers();
initRuntimeProject();
initRuntimeProps();
initRuntimeRetime();
initRuntimeFxKf();

export function getVal() { return _rt.val; }
export const TeRef = { get value() { return _rt.Te; }, set value(v) { _rt.Te = v; } };
export function getRuntimeBindings() { return _rt; }
export function getLiveState() { return _rt; }
