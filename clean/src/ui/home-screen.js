import { escapeHtml, generateLayerId, getAspectClass, calcDimensions } from './dom-formatting.js';
import { mcInternal, registerUiAction, callUiAction } from './ui-store.js';

function editorParts() {
  return {
    home: document.getElementById('mc-home-screen'),
    root: document.getElementById('mc-mobile-root'),
  };
}

function enterEditor() {
  const { home, root } = editorParts();
  home?.classList.add('hidden');
  if (root) root.style.display = 'flex';
}

function leaveEditor() {
  const { home, root } = editorParts();
  if (root) root.style.display = 'none';
  home?.classList.remove('hidden');
}

function freshProjectRoute() {
  const projectId = mcInternal.makeProjectId ? mcInternal.makeProjectId() : generateLayerId();
  mcInternal.currentProjectId = projectId;
  history.pushState?.({ projectId }, '', `/proyek/${projectId}`);
  return projectId;
}

function syncEditorTitle(fallback) {
  const titleField = document.getElementById('mc-project-title');
  if (titleField && mcInternal.activeScene) {
    titleField.value = mcInternal.activeScene.title || fallback;
  }
}

async function loadIntoEditor(source, fallbackTitle) {
  freshProjectRoute();
  await window.MC.loadPreset(source);
  enterEditor();
  syncEditorTitle(fallbackTitle);
  mcInternal.fitCanvas?.();
  mcInternal.scheduleProjectSave?.();
}

function openStoredProject(projectId) {
  const opener = window.__MC_INTERNAL?.openProjectById || mcInternal.openProjectById;
  if (opener) return opener(projectId);
  setTimeout(() => {
    const retry = window.__MC_INTERNAL?.openProjectById || mcInternal.openProjectById;
    retry?.(projectId);
  }, 100);
  return undefined;
}

function tutorialMarkup() {
  const lessons = [
    ['mc_keyframe_add_big.svg', 'Keyframe', 'Dasar Animasi & Keyframe', 'Pelajari cara menambahkan keyframe untuk menganimasikan posisi, ukuran, rotasi, dan opasitas layer.'],
    ['mc_curve_ease_in_out.svg', 'Easing', 'Kurva Kecepatan (Easing)', 'Kuasai editor kurva Bezier, akselerasi ease in/out, dan kurva pantulan untuk gerakan natural.'],
    ['mc_effects.svg', 'Effects', 'Efek Visual & Shaders', 'Terapkan efek distorsi, motion blur, color grade, dan efek pencahayaan pada layer apa pun.'],
    ['mc_masking_group.svg', 'Masking', 'Grup & Masking', 'Kelompokkan beberapa layer untuk pengeditan terpadu atau gunakan bentuk sebagai masking interaktif.'],
    ['mc_export_xml.svg', 'XML', 'Impor & Ekspor Format MotionCraft', 'Bagikan karya melalui XML preset (.xml, .xml2) dan tautan preset MotionCraft online.'],
  ];
  return lessons.map(([icon, alt, title, description]) => `
    <div class="mc-tutorial-card">
      <div class="mc-tutorial-icon"><img src="/icons/${icon}" alt="${alt}"></div>
      <div class="mc-tutorial-info">
        <div class="mc-tutorial-title">${title}</div>
        <div class="mc-tutorial-desc">${description}</div>
      </div>
    </div>`).join('');
}

function elementsMarkup() {
  return `
    <div class="mc-home-empty" style="grid-column: 1 / -1;">
      <img src="/icons/mc_projectlist_elements.svg" alt="Elemen">
      <p style="font-weight:700;color:#fff;margin-bottom:4px;">Paket Elemen Tersimpan</p>
      <p>Simpan animasi, teks bergaya, atau grup layer favoritmu sebagai Elemen untuk digunakan langsung di proyek mana pun.</p>
    </div>`;
}

function setImportStatus(message, kind) {
  const status = document.getElementById('mc-home-import-status');
  if (!status) return;
  status.textContent = message;
  status.className = `mc-import-status ${kind}`;
  status.style.display = 'block';
}

async function importFromHome(link) {
  if (!link) {
    setImportStatus('Isi link MotionCraft atau Drive dulu.', 'error');
    return;
  }
  setImportStatus('Mengambil XML & media...', 'info');
  try {
    if (!window.MC?.loadPreset) return;
    await loadIntoEditor(link, 'Preset Impor');
    const status = document.getElementById('mc-home-import-status');
    if (status) status.style.display = 'none';
  } catch (error) {
    setImportStatus(`Gagal memuat: ${error.message}`, 'error');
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

function setupHomeScreen() {
  if (document.getElementById('mc-home-screen')) return;
  const home = document.createElement('div');
  home.id = 'mc-home-screen';
  home.innerHTML = `
    <header class="mc-home-header">
      <div class="mc-home-topbar">
        <button id="mc-home-btn-menu" class="mc-home-btn" title="Menu">
          <img src="/icons/mc_hamburger_menu.svg" alt="Menu">
        </button>
        <div class="mc-home-logo-wrap">
          <img src="/icons/mc_motioncraft_logo_white.svg" alt="MotionCraft" class="mc-home-logo-svg">
        </div>
        <button id="mc-home-btn-profile" class="mc-home-btn" title="Profil">
          <img src="/icons/mc_account_nologin_profile.svg" alt="Profil">
        </button>
      </div>
      <nav class="mc-home-tabs" id="mc-home-tabs">
        <button class="mc-home-tab" data-tab="tutorial">
          <img src="/icons/mc_tutorial_button.svg" alt="Tutorial">
          <span>Tutorial</span>
        </button>
        <button class="mc-home-tab active" data-tab="projects">
          <img src="/icons/mc_projectlist_projects.svg" alt="Proyek">
          <span>Proyek</span>
        </button>
        <button class="mc-home-tab" data-tab="elements">
          <img src="/icons/mc_projectlist_elements.svg" alt="Elemen">
          <span>Elemen</span>
        </button>
        <div class="mc-home-tab-indicator" id="mc-home-tab-indicator"></div>
      </nav>
    </header>
    <div class="mc-home-import-bar" id="mc-home-import-bar">
      <div class="mc-import-input-wrap">
        <input type="url" id="mc-home-motioncraft-link" class="mc-import-input" placeholder="Tempel link /proyek/<id> atau URL XML atau Drive" autocapitalize="off" spellcheck="false">
        <button id="mc-home-btn-import-link" class="mc-import-btn">Buka</button>
      </div>
      <div id="mc-home-import-status" class="mc-import-status" style="display:none;"></div>
    </div>
    <main class="mc-home-content" id="mc-home-content">
      <div id="mc-home-project-list" class="mc-project-grid"></div>
    </main>
    <button id="mc-home-fab" class="mc-home-fab" title="Buat Proyek Baru">
      <img src="/icons/mc_add_element.svg" alt="Buat Proyek">
    </button>`;
  document.body.appendChild(home);

  const importButton = home.querySelector('#mc-home-btn-import-link');
  const importInput = home.querySelector('#mc-home-motioncraft-link');
  importButton?.addEventListener('click', () => importFromHome(importInput.value.trim()));
  importInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') importFromHome(importInput.value.trim());
  });
  home.querySelectorAll('.mc-home-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchHomeTab(home, tab));
  });
  home.querySelector('#mc-home-fab')?.addEventListener('click', openNewProjectModal);
}

function updateTabIndicator(button) {
  const indicator = document.getElementById('mc-home-tab-indicator');
  if (!indicator || !button) return;
  indicator.style.left = `${button.offsetLeft}px`;
  indicator.style.width = `${button.offsetWidth}px`;
}

function projectCard(project) {
  const card = document.createElement('div');
  card.className = 'mc-project-card';
  const title = project.name || project.id || 'Proyek Tanpa Judul';
  const updated = project.updatedAt
    ? new Date(project.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Baru saja';
  const width = project.width || 720;
  const height = project.height || 1280;
  const qualityLabel = height >= 1080 ? '1080p FHD' : height >= 720 ? '720p HD' : `${height}p`;
  const preview = project.thumb
    ? `<img src="${project.thumb}" alt="Thumb" loading="lazy">`
    : `<div class="mc-project-thumb-placeholder">
         <img src="/icons/mc_projectlist_projects.svg" alt="Project">
       </div>`;
  card.innerHTML = `
    <div class="mc-project-thumb">
      <div class="mc-project-canvas-preview ratio-${getAspectClass(width, height)}">${preview}</div>
      <span class="mc-project-thumb-tag">${qualityLabel}</span>
    </div>
    <div class="mc-project-meta">
      <div class="mc-project-name" title="${escapeHtml(title)}">${escapeHtml(title)}</div>
      <div class="mc-project-details-row">
        <div class="mc-project-details">${project.hasPassword ? '🔒 ' : ''}${width}×${height} • ${updated}</div>
        <button class="mc-project-del" title="Hapus Proyek" data-id="${project.id}">
          <img src="/icons/mc_delete.svg" alt="Hapus">
        </button>
      </div>
    </div>`;
  card.addEventListener('click', (event) => {
    if (!event.target.closest('.mc-project-del')) openProjectById(project.id);
  });
  card.querySelector('.mc-project-del')?.addEventListener('click', async (event) => {
    event.stopPropagation();
    try {
      await fetch(`/api/project/${project.id}`, { method: 'DELETE' });
      loadHomeProjects();
    } catch {}
  });
  return card;
}

async function loadHomeProjects() {
  const container = document.getElementById('mc-home-project-list');
  if (!container) return;
  container.className = 'mc-project-grid';
  container.innerHTML = '<div style="grid-column: 1 / -1; padding:30px; text-align:center; color:#8c93a7;">Memuat proyek...</div>';
  try {
    const response = await fetch('/api/projects');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const projects = (await response.json()).projects || [];
    if (!projects.length) {
      container.innerHTML = `
        <div class="mc-home-empty" style="grid-column: 1 / -1;">
          <img src="/icons/mc_projectlist_projects.svg" alt="Empty">
          <p>Belum ada proyek.<br>Ketuk tombol <strong>+</strong> di bawah untuk membuat proyek baru.</p>
        </div>`;
      return;
    }
    container.replaceChildren(...projects.map(projectCard));
  } catch (error) {
    container.innerHTML = `<div style="grid-column: 1 / -1; padding:30px; text-align:center; color:#ff8a8a;">Gagal memuat proyek: ${error.message}</div>`;
  }
}

async function openProjectById(id) {
  enterEditor();
  if (history.pushState && location.pathname !== `/proyek/${id}`) {
    history.pushState({ projectId: id }, '', `/proyek/${id}`);
  }
  await openStoredProject(id);
  mcInternal.fitCanvas?.();
}

function pickOne(container, selector) {
  container.querySelectorAll(selector).forEach((choice) => {
    choice.addEventListener('click', () => {
      container.querySelectorAll(selector).forEach((other) => other.classList.remove('active'));
      choice.classList.add('active');
    });
  });
}

function modalErrorBox(input) {
  let box = document.getElementById('mc-modal-import-error');
  if (box) return box;
  box = document.createElement('div');
  box.id = 'mc-modal-import-error';
  box.style.cssText = 'color:#ff6b6b;font-size:11px;line-height:1.4;margin-top:8px;background:rgba(255,107,107,0.1);border:1px solid rgba(255,107,107,0.25);border-radius:6px;padding:8px 10px;white-space:pre-wrap;display:none;';
  input.parentElement.parentElement.appendChild(box);
  return box;
}

async function importFromModal(backdrop, button, input) {
  const link = input.value.trim();
  if (!link) return;
  const errorBox = modalErrorBox(input);
  errorBox.style.display = 'none';
  errorBox.textContent = '';
  const idleLabel = button.textContent;
  button.disabled = true;
  button.textContent = 'Memuat...';
  try {
    if (!window.MC?.loadPreset) return;
    freshProjectRoute();
    await window.MC.loadPreset(link);
    backdrop.classList.remove('open');
    enterEditor();
    syncEditorTitle('Preset Impor');
    mcInternal.fitCanvas?.();
    mcInternal.scheduleProjectSave?.();
  } catch (error) {
    errorBox.textContent = error.message || 'Gagal membuka link MotionCraft.';
    errorBox.style.display = 'block';
  } finally {
    button.disabled = false;
    button.textContent = idleLabel;
  }
}

function chooseXmlFile(backdrop) {
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = '.xml,.xml2,text/xml,application/xml';
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    if (!file) return;
    backdrop.classList.remove('open');
    enterEditor();
    if (!window.MC?.loadPreset) return;
    freshProjectRoute();
    await window.MC.loadPreset(file);
    syncEditorTitle(file.name.replace(/\.[^/.]+$/, ''));
    mcInternal.fitCanvas?.();
    mcInternal.scheduleProjectSave?.();
  });
  picker.click();
}

const backgroundValues = {
  '#000000': 'ff000000',
  '#ffffff': 'ffffffff',
  '#808080': 'ff808080',
  transparent: '00000000',
};

async function createProject(backdrop) {
  const title = document.getElementById('mc-new-proj-title')?.value.trim() || 'Proyek Baru';
  const aspect = backdrop.querySelector('.mc-aspect-card.active')?.dataset.aspect || '9:16';
  const resolution = document.getElementById('mc-new-proj-res')?.value || '720';
  const { w: width, h: height } = calcDimensions(aspect, resolution);
  const frameRate = Number.parseInt(document.getElementById('mc-new-proj-fps')?.value, 10) || 30;
  const background = backdrop.querySelector('.mc-color-swatch.active')?.dataset.color || '#000000';
  const backgroundHex = backgroundValues[background] || 'ff000000';
  backdrop.classList.remove('open');

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<scene title="${escapeHtml(title)}" width="${width}" height="${height}" exportWidth="${width}" exportHeight="${height}" bgcolor="${backgroundHex}" totalTime="5000" fps="${frameRate}" modifiedTime="${Date.now()}" schema="1" format="motioncraft/1.0" retime="freeze" retimeAdaptFPS="false"></scene>`;
  const projectId = freshProjectRoute();
  try {
    await fetch(`/api/project/${projectId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: projectId, name: title, xml, width, height, fps: frameRate, uploads: [] }),
    });
  } catch {}
  if (window.MC?.loadPreset) {
    await window.MC.loadPreset(new File([xml], `${title}.xml`, { type: 'text/xml' }));
  }
  enterEditor();
  const titleField = document.getElementById('mc-project-title');
  if (titleField) titleField.value = title;
  mcInternal.fitCanvas?.();
}

function buildNewProjectModal() {
  const backdrop = document.createElement('div');
  backdrop.id = 'mc-new-project-backdrop';
  backdrop.innerHTML = `
    <div id="mc-new-project-card">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:16px;font-weight:700;color:#fff;">Buat Proyek</span>
        <button id="mc-new-proj-close" class="mc-sheet-close">
          <img src="/icons/mc_cancel.svg" alt="Close">
        </button>
      </div>
      <input type="text" id="mc-new-proj-title" class="mc-new-proj-title-input" value="Proyek Baru" placeholder="Nama Proyek">
      <div class="mc-aspect-holder">
        <div class="mc-aspect-card mc-aspect-16-9" data-aspect="16:9"><div class="mc-aspect-box"></div><span>16:9</span></div>
        <div class="mc-aspect-card mc-aspect-9-16 active" data-aspect="9:16"><div class="mc-aspect-box"></div><span>9:16</span></div>
        <div class="mc-aspect-card mc-aspect-4-5" data-aspect="4:5"><div class="mc-aspect-box"></div><span>4:5</span></div>
        <div class="mc-aspect-card mc-aspect-1-1" data-aspect="1:1"><div class="mc-aspect-box"></div><span>1:1</span></div>
        <div class="mc-aspect-card mc-aspect-4-3" data-aspect="4:3"><div class="mc-aspect-box"></div><span>4:3</span></div>
      </div>
      <div class="mc-settings-form" style="gap:10px;">
        <div class="mc-setting-row">
          <span class="mc-setting-label">Resolusi</span>
          <select id="mc-new-proj-res" class="mc-setting-control">
            <option value="1080">1080p FHD</option>
            <option value="720" selected>720p HD</option>
            <option value="480">480p SD</option>
          </select>
        </div>
        <div class="mc-setting-row">
          <span class="mc-setting-label">Frame Rate</span>
          <select id="mc-new-proj-fps" class="mc-setting-control">
            <option value="30" selected>30 fps</option>
            <option value="60">60 fps</option>
          </select>
        </div>
        <div class="mc-setting-row">
          <span class="mc-setting-label">Latar Belakang</span>
          <div class="mc-color-swatches" id="mc-new-proj-bg-holder">
            <div class="mc-color-swatch active" data-color="#000000" style="background:#000;" title="Hitam"></div>
            <div class="mc-color-swatch" data-color="#ffffff" style="background:#fff;" title="Putih"></div>
            <div class="mc-color-swatch" data-color="#808080" style="background:#808080;" title="Abu-abu"></div>
            <div class="mc-color-swatch" data-color="transparent" style="background:repeating-conic-gradient(#555 0% 25%, #222 0% 50%) 50% / 10px 10px;" title="Transparan"></div>
          </div>
        </div>
      </div>
      <button id="mc-new-proj-btn-submit" class="mc-new-proj-btn-create">BUAT PROYEK</button>
      <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:10px;display:flex;flex-direction:column;gap:8px;">
        <span style="font-size:11px;font-weight:700;color:#8c93a7;text-transform:uppercase;">Atau Impor Preset / Link</span>
        <div style="display:flex;gap:6px;">
          <input type="url" id="mc-modal-motioncraft-link" class="mc-import-input" style="background:#0f1118;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:0 10px;height:36px;flex:1;" placeholder="/proyek/<id> atau URL XML">
          <button id="mc-modal-btn-import" class="mc-import-btn" style="height:36px;">Buka</button>
        </div>
        <button id="mc-modal-btn-file-xml" class="mc-grid-btn" style="flex-direction:row;justify-content:center;height:36px;font-size:11px;padding:4px 8px;">
          <img src="/icons/mc_export_xml.svg" style="width:16px;height:16px;">
          <span>Pilih File XML (.xml / .xml2)</span>
        </button>
      </div>
    </div>`;
  document.body.appendChild(backdrop);
  pickOne(backdrop, '.mc-aspect-card');
  pickOne(backdrop, '.mc-color-swatch');
  backdrop.querySelector('#mc-new-proj-close').addEventListener('click', () => backdrop.classList.remove('open'));
  const importButton = backdrop.querySelector('#mc-modal-btn-import');
  const importInput = backdrop.querySelector('#mc-modal-motioncraft-link');
  importButton?.addEventListener('click', () => importFromModal(backdrop, importButton, importInput));
  backdrop.querySelector('#mc-modal-btn-file-xml')?.addEventListener('click', () => chooseXmlFile(backdrop));
  backdrop.querySelector('#mc-new-proj-btn-submit').addEventListener('click', () => createProject(backdrop));
  return backdrop;
}

function openNewProjectModal() {
  const backdrop = document.getElementById('mc-new-project-backdrop') || buildNewProjectModal();
  backdrop.classList.add('open');
}

function checkInitialRoute() {
  const match = /\/proyek\/([A-Za-z0-9_-]{8,64})/.exec(location.pathname);
  if (!match) {
    const { home } = editorParts();
    leaveEditor();
    if (!home) return;
    loadHomeProjects();
    setTimeout(() => updateTabIndicator(home.querySelector('.mc-home-tab.active')), 60);
    return;
  }
  enterEditor();
  if (mcInternal.currentProjectId !== match[1]) openStoredProject(match[1]);
}

registerUiAction('openNewProjectModal', openNewProjectModal);
export { updateTabIndicator, setupHomeScreen, loadHomeProjects, openProjectById, openNewProjectModal, checkInitialRoute };
