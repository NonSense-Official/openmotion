import { getInternalState, getPublicApi } from './core/state.js';
import './core/engine-runtime.js';
import { initDesktopToolbar } from './ui/desktop-toolbar.js';
import { initMoveTransform } from './ui/move-transform.js';
import { initMobileUi } from './ui/mobile-shell.js';

getInternalState();
getPublicApi();
initDesktopToolbar();
initMoveTransform();
initMobileUi();
