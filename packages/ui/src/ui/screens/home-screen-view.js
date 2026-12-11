import { loadIntoEditor } from './home-navigation.js';
import { tutorialMarkup, elementsMarkup, loadHomeProjects } from './home-projects.js';
import { openNewProjectModal } from './home-new-project.js';

function setImportStatus(message, kind) {
  const status = document.getElementById('mc-home-import-status');
  if (!status) return;
  status.textContent = message;
  status.className = `mc-import-status ${kind}`;
  status.style.display = 'block';
}

async function importFromHome(link, addonId = null) {
  if (!link) {
    setImportStatus(addonId ? 'Enter a link first.' : 'Enter a project link, /project/<id>, or Drive link first.', 'error');
    return;
  }
  setImportStatus('Fetching project...', 'info');
  try {
    if (!window.MC?.loadPreset) return;
    await loadIntoEditor(link, 'Imported Preset', addonId ? { addon: addonId } : null);
    const status = document.getElementById('mc-home-import-status');
    if (status) status.style.display = 'none';
  } catch (error) {
    setImportStatus(`Failed to load: ${error.message}`, 'error');
  }
}

async function importAddonFile(file, addonId) {
  if (!file) return;
  setImportStatus(`Loading ${file.name}...`, 'info');
  try {
    const params = new URLSearchParams({ addon: addonId, name: file.name });
    const response = await fetch(`/api/addon-import-file?${params.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: await file.text(),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.project) {
      throw new Error(data?.error || `HTTP ${response.status}`);
    }
    if (!window.MC?.loadPreset) return;
    const nativeFile = new File(
      [JSON.stringify(data.project)],
      data.projectName || 'imported-project.json',
      { type: 'application/json' },
    );
    await loadIntoEditor(nativeFile, 'Imported Preset');
    const status = document.getElementById('mc-home-import-status');
    if (status) status.style.display = 'none';
  } catch (error) {
    setImportStatus(`Failed to load: ${error.message}`, 'error');
  }
}

async function importXmlFile(file) {
  if (!file) return;
  setImportStatus(`Loading ${file.name}...`, 'info');
  try {
    if (!window.MC?.loadPreset) return;
    await loadIntoEditor(file, 'Imported Preset');
    const status = document.getElementById('mc-home-import-status');
    if (status) status.style.display = 'none';
  } catch (error) {
    setImportStatus(`Failed to load: ${error.message}`, 'error');
  }
}

// Addon import buttons are rendered from the installed addon manifest;
// nothing is hardcoded in the UI. Installing an addon shows its button,
// removing it hides the button.
async function renderAddonImports() {
  const container = document.getElementById('mc-home-addon-imports');
  if (!container) return;
  container.innerHTML = '';
  let addons = [];
  try {
    const response = await fetch('/api/addons');
    if (response.ok) addons = (await response.json()).addons || [];
  } catch { addons = []; }
  for (const addon of addons) {
    for (const capability of addon.capabilities || []) {
      if (capability.type === 'import-file') {
        const row = document.createElement('div');
        row.className = 'mc-import-input-wrap mc-addon-import-wrap';
        row.dataset.addonId = addon.id;
        const label = document.createElement('label');
        label.className = 'mc-import-file-btn mc-addon-import-file-btn';
        label.textContent = capability.buttonLabel;
        label.title = capability.label;
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.className = 'mc-addon-import-file';
        picker.accept = capability.accept || '.xml,text/xml';
        picker.hidden = true;
        picker.addEventListener('change', (event) => {
          importAddonFile(event.target.files?.[0], addon.id);
          event.target.value = '';
        });
        label.appendChild(picker);
        const removeButton = document.createElement('button');
        removeButton.className = 'mc-addon-remove-btn';
        removeButton.textContent = 'Remove';
        removeButton.title = `Remove addon ${addon.name}`;
        removeButton.addEventListener('click', async () => {
          try {
            const response = await fetch('/api/addons/uninstall', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: addon.id }),
            });
            const data = await response.json().catch(() => null);
            if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`);
            setImportStatus(`Addon ${addon.name} removed.`, 'info');
            renderAddonImports();
          } catch (error) {
            setImportStatus(`Failed to remove addon: ${error.message}`, 'error');
          }
        });
        row.append(label, removeButton);
        container.appendChild(row);
        continue;
      }
      if (capability.type !== 'import-link') continue;
      const row = document.createElement('div');
      row.className = 'mc-import-input-wrap mc-addon-import-wrap';
      row.dataset.addonId = addon.id;
      const input = document.createElement('input');
      input.type = 'url';
      input.className = 'mc-import-input mc-addon-import-input';
      input.placeholder = capability.placeholder;
      input.setAttribute('aria-label', capability.label);
      input.autocapitalize = 'off';
      input.spellcheck = false;
      const button = document.createElement('button');
      button.className = 'mc-import-btn mc-addon-import-btn';
      button.textContent = capability.buttonLabel;
      button.title = capability.label;
      button.addEventListener('click', () => importFromHome(input.value.trim(), addon.id));
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') importFromHome(input.value.trim(), addon.id);
      });
      const removeButton = document.createElement('button');
      removeButton.className = 'mc-addon-remove-btn';
      removeButton.textContent = 'Remove';
      removeButton.title = `Remove addon ${addon.name}`;
      removeButton.addEventListener('click', async () => {
        try {
          const response = await fetch('/api/addons/uninstall', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: addon.id }),
          });
          const data = await response.json().catch(() => null);
          if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`);
          setImportStatus(`Addon ${addon.name} removed.`, 'info');
          renderAddonImports();
        } catch (error) {
          setImportStatus(`Failed to remove addon: ${error.message}`, 'error');
        }
      });
      row.append(input, button, removeButton);
      container.appendChild(row);
    }
  }
}

async function installAddonFile(file) {
  if (!file) return;
  setImportStatus(`Installing addon ${file.name}...`, 'info');
  try {
    const response = await fetch('/api/addons/install', { method: 'POST', body: file });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`);
    setImportStatus(`Addon ${data.addon.name} installed.`, 'info');
    renderAddonImports();
  } catch (error) {
    setImportStatus(`Failed to install addon: ${error.message}`, 'error');
  }
}

function switchHomeTab(home, tab) {
  home.querySelectorAll('.mc-home-tab').forEach((other) => other.classList.remove('active'));
  tab.classList.add('active');
  updateTabIndicator(tab);
  const importBar = document.getElementById('mc-home-import-bar');
  const container = document.getElementById('mc-home-project-list');
  const showingProjects = tab.dataset.tab === 'projects';
  if (importBar) importBar.style.display = showingProjects ? 'flex' : 'none';
  if (!container) return;
  if (showingProjects) {
    container.className = 'mc-project-grid';
    loadHomeProjects();
  } else if (tab.dataset.tab === 'tutorial') {
    container.className = 'mc-tutorial-grid';
    container.innerHTML = tutorialMarkup();
  } else {
    container.className = 'mc-project-grid';
    container.innerHTML = elementsMarkup();
  }
}

export function setupHomeScreen() {
  if (document.getElementById('mc-home-screen')) return;
  const home = document.createElement('div');
  home.id = 'mc-home-screen';
  home.innerHTML = `
    <header class="mc-home-header">
      <div class="mc-home-topbar">
        <button id="mc-home-btn-menu" class="mc-home-btn" title="Menu">
          <img src="/icons/icon-081.svg" alt="Menu">
        </button>
        <div class="mc-home-logo-wrap">
          <img src="/icons/icon-095.svg" alt="MotionCraft" class="mc-home-logo-svg">
        </div>
        <button id="mc-home-btn-profile" class="mc-home-btn" title="Profile">
          <img src="/icons/icon-001.svg" alt="Profile">
        </button>
      </div>
      <nav class="mc-home-tabs" id="mc-home-tabs">
        <button class="mc-home-tab" data-tab="tutorial">
          <img src="/icons/icon-161.svg" alt="Tutorial">
          <span>Tutorial</span>
        </button>
        <button class="mc-home-tab active" data-tab="projects">
          <img src="/icons/icon-122.svg" alt="Projects">
          <span>Projects</span>
        </button>
        <button class="mc-home-tab" data-tab="elements">
          <img src="/icons/icon-121.svg" alt="Elements">
          <span>Elements</span>
        </button>
        <div class="mc-home-tab-indicator" id="mc-home-tab-indicator"></div>
      </nav>
    </header>
    <div class="mc-home-import-bar" id="mc-home-import-bar">
      <div class="mc-import-input-wrap">
        <input type="url" id="mc-home-motioncraft-link" class="mc-import-input" placeholder="Paste a project link, /project/<id>, or Drive" autocapitalize="off" spellcheck="false">
        <button id="mc-home-btn-import-link" class="mc-import-btn">Open</button>
      </div>
      <div id="mc-home-addon-imports"></div>
      <div class="mc-import-actions">
        <label class="mc-import-file-btn">Choose project file
          <input type="file" id="mc-home-import-xml" accept=".json,.xml,.xml2,application/json,text/xml,application/xml" hidden>
        </label>
        <label class="mc-import-file-btn">Install addon (.zip)
          <input type="file" id="mc-home-install-addon" accept=".zip,application/zip" hidden>
        </label>
      </div>
      <div id="mc-home-import-status" class="mc-import-status" style="display:none;"></div>
    </div>
    <main class="mc-home-content" id="mc-home-content">
      <div id="mc-home-project-list" class="mc-project-grid"></div>
    </main>
    <button id="mc-home-fab" class="mc-home-fab" title="Create New Project">
      <img src="/icons/icon-003.svg" alt="Create Project">
    </button>`;
  document.body.appendChild(home);

  const importButton = home.querySelector('#mc-home-btn-import-link');
  const importInput = home.querySelector('#mc-home-motioncraft-link');
  importButton?.addEventListener('click', () => importFromHome(importInput.value.trim()));
  importInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') importFromHome(importInput.value.trim());
  });
  home.querySelector('#mc-home-import-xml')?.addEventListener('change', (event) => {
    importXmlFile(event.target.files?.[0]);
    event.target.value = '';
  });
  home.querySelector('#mc-home-install-addon')?.addEventListener('change', (event) => {
    installAddonFile(event.target.files?.[0]);
    event.target.value = '';
  });
  renderAddonImports();
  home.querySelectorAll('.mc-home-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchHomeTab(home, tab));
  });
  home.querySelector('#mc-home-fab')?.addEventListener('click', openNewProjectModal);
}

export function updateTabIndicator(button) {
  const indicator = document.getElementById('mc-home-tab-indicator');
  if (!indicator || !button) return;
  indicator.style.left = `${button.offsetLeft}px`;
  indicator.style.width = `${button.offsetWidth}px`;
}
