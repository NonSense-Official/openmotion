import { uiState } from '../shared/ui-store.js';
import { updateDockLayout } from './mobile-dock.js';
import { byId, on } from './mobile-events-dom.js';

export function createLayerSubpanel(shared) {
  const { defaultNavigationBar, elementNavigationBar } = shared;
  const selected = () => uiState.currentSelectedLayer;

  function createSubpanel() {
    const elementPanel = byId('mc-element-edit-panel');
    const container = byId('mc-subpanel-container');
    const content = byId('mc-subpanel-content');
    const settingBar = byId('mc-navbar-setting');
    const settingTitle = byId('mc-setting-title');

    function syncDockBadge(title) {
      if (typeof updateDockLayout !== 'function') return;
      const badge = byId('mc-dock-subpanel-badge');
      if (badge) {
        if (title) badge.textContent = ` › ${title}`;
        badge.style.display = title ? 'inline-block' : 'none';
      }
      updateDockLayout();
    }

    function open(title, render) {
      const layer = selected();
      if (!layer) return;
      if (elementPanel) elementPanel.style.display = 'none';
      if (elementNavigationBar) elementNavigationBar.style.display = 'none';
      if (defaultNavigationBar) defaultNavigationBar.style.display = 'none';
      if (settingBar) {
        settingBar.style.display = 'flex';
        if (settingTitle) settingTitle.textContent = title;
      }
      if (container) {
        container.classList.add('open');
        if (content) {
          content.innerHTML = '';
          render(content, layer);
        }
      }
      syncDockBadge(title);
    }

    function close() {
      container?.classList.remove('open');
      if (settingBar) settingBar.style.display = 'none';
      if (selected()) {
        if (elementNavigationBar) elementNavigationBar.style.display = 'flex';
        if (elementPanel) elementPanel.style.display = 'flex';
      } else if (defaultNavigationBar) {
        defaultNavigationBar.style.display = 'flex';
      }
      syncDockBadge('');
    }

    on('mc-btn-setting-back', 'click', close);
    window.closeSubpanel = close;
    return { open, close, container };
  }

  return { createSubpanel };
}
