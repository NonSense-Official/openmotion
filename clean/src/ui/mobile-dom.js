import { mcInternal } from './ui-store.js';
import { renderAddShapes } from './mobile-add-popup.js';
import { initDockSystem } from './mobile-dock.js';
import { getMobileOverlaysHtml } from './mobile-dom-overlays.js';
import { initAnimationCurveEditor } from './curve-editor.js';

const icon = (file, alt, extra = '') =>
  `<img src="./icons/${file}" alt="${alt}"${extra ? ` ${extra}` : ''}>`;

function barButton(id, title, file, alt, options = {}) {
  const className = options.className || 'mc-icon-btn';
  const attrs = [
    `id="${id}"`,
    `class="${className}"`,
    options.hidden ? 'style="display:none"' : '',
    options.data ? `data-align="${options.data}"` : '',
    `title="${title}"`,
  ].filter(Boolean).join(' ');
  const imgExtra = [
    options.imgId ? `id="${options.imgId}"` : '',
    options.imgStyle ? `style="${options.imgStyle}"` : '',
  ].filter(Boolean).join(' ');
  return `<button ${attrs}>${icon(file, alt, imgExtra)}</button>`;
}

const titleField = (id, value, placeholder) =>
  `<input type="text" id="${id}" class="mc-project-title-input" value="${value}" placeholder="${placeholder}">`;

const barTitle = (id, text) =>
  `<span id="${id}" class="mc-actionbar-title">${text}</span>`;

function projectBar() {
  return `
    <div id="mc-navbar-default">
      ${barButton('mc-btn-exit', 'Keluar ke Proyek', 'mc_exitproject.svg', 'Exit')}
      ${barButton('mc-btn-group-up', 'Keluar dari Grup', 'mc_back.svg', 'Back', { hidden: true })}
      ${titleField('mc-project-title', 'Proyek Baru', 'Nama Proyek')}
      <div id="mc-nav-timecode" class="mc-nav-time-chip" title="Ketuk untuk tambah/hapus penanda (bookmark)">
        <span id="mc-nav-time">00:00.00</span>
        <span id="mc-nav-fps">30 FPS</span>
      </div>
      ${barButton('mc-btn-settings', 'Setelan Proyek', 'mc_settings.svg', 'Settings')}
      ${barButton('mc-btn-share', 'Ekspor Video', 'mc_share_alt.svg', 'Share')}
    </div>`;
}

function layerBar() {
  return `
    <div id="mc-navbar-element">
      ${barButton('mc-btn-elem-back', 'Kembali', 'mc_back.svg', 'Back')}
      ${titleField('mc-elem-title', 'Layer', 'Nama Layer')}
      ${barButton('mc-btn-elem-parent', 'Parenting Layer', 'mc_layer_parent.svg', 'Parent')}
      ${barButton('mc-btn-elem-delete', 'Hapus Layer', 'mc_delete.svg', 'Delete')}
      ${barButton('mc-btn-elem-overflow', 'Opsi Layer', 'mc_more_vert.svg', 'More')}
    </div>`;
}

function settingBar() {
  return `
    <div id="mc-navbar-setting" style="display:none;">
      ${barButton('mc-btn-setting-back', 'Kembali', 'mc_back.svg', 'Back')}
      ${barTitle('mc-setting-title', 'Pengaturan')}
      ${barButton('mc-btn-setting-overflow', 'Opsi', 'mc_more_vert.svg', 'More', { hidden: true })}
    </div>`;
}

function selectionBar() {
  const actions = [
    ['mc-btn-sel-group', 'Gabungkan ke Grup', 'mc_groupelements.svg', 'Group'],
    ['mc-btn-sel-mask', 'Grup + Masking', 'mc_masking_group.svg', 'Mask'],
    ['mc-btn-sel-exclude', 'Grup + Exclude', 'mc_exclude_group.svg', 'Exclude'],
    ['mc-btn-sel-del', 'Hapus Terpilih', 'mc_delete.svg', 'Delete'],
    ['mc-btn-sel-align-toggle', 'Alignment Layar', 'mc_multiselect_cue.svg', 'Align'],
  ].map(([id, title, file, alt]) => barButton(id, title, file, alt)).join('');

  const alignActions = [
    ['mc-btn-align-left-screen', 'Rata Kiri Layar', 'mc_align_left_screen.svg', 'Align Left', 'left-screen'],
    ['mc-btn-align-center-h-screen', 'Tengah Horizontal Layar', 'mc_align_centerhorizontally_screen.svg', 'Center H', 'center-h-screen'],
    ['mc-btn-align-right-screen', 'Rata Kanan Layar', 'mc_align_right_screen.svg', 'Align Right', 'right-screen'],
    ['mc-btn-align-top-screen', 'Rata Atas Layar', 'mc_align_top_screen.svg', 'Align Top', 'top-screen'],
    ['mc-btn-align-center-v-screen', 'Tengah Vertikal Layar', 'mc_align_centervertically_screen.svg', 'Center V', 'center-v-screen'],
    ['mc-btn-align-bottom-screen', 'Rata Bawah Layar', 'mc_align_bottom_screen.svg', 'Align Bottom', 'bottom-screen'],
    ['mc-btn-align-distrib-v-screen', 'Distribusi Vertikal', 'mc_align_distribute_vertically_screen.svg', 'Distribute V', 'distribute-v-screen'],
    ['mc-btn-align-distrib-h-screen', 'Distribusi Horizontal', 'mc_align_distribute_horizontally_screen.svg', 'Distribute H', 'distribute-h-screen'],
  ].map(([id, title, file, alt, data]) => barButton(id, title, file, alt, { data })).join('');

  return `
    <div id="mc-navbar-select">
      ${barButton('mc-btn-sel-cancel', 'Batal Multi-Pilih', 'mc_cancel.svg', 'Cancel', { className: 'mc-icon-btn mc-sel-cancel-btn' })}
      <div id="mc-sel-normal-holder">
        <span id="mc-select-count">1 layer terpilih</span>
        ${actions}
      </div>
      <div id="mc-sel-screen-align-holder" style="display:none;">
        ${barButton('mc-btn-sel-align-back', 'Kembali', 'mc_multiselect_cue.svg', 'Back', {
          className: 'mc-icon-btn mc-sel-align-back',
          imgStyle: 'transform:rotate(180deg);',
        })}
        ${alignActions}
      </div>
    </div>`;
}

function shapeBar() {
  return `
    <div id="mc-navbar-liveshape">
      ${barButton('mc-btn-liveshape-back', 'Kembali', 'mc_back.svg', 'Back')}
      ${barTitle('mc-liveshape-title', 'Edit Bentuk')}
      ${barButton('mc-btn-liveshape-aspect', 'Kunci Rasio Aspek', 'mc_shape_aspect_lock.svg', 'Aspect Ratio', {
        className: 'mc-icon-btn active', imgId: 'mc-img-liveshape-aspect',
      })}
      ${barButton('mc-btn-liveshape-center', 'Ubah Ukuran dari Tengah', 'mc_shape_size_from_center.svg', 'From Center', {
        className: 'mc-icon-btn active', imgId: 'mc-img-liveshape-center',
      })}
    </div>`;
}

function pointBar() {
  return `
    <div id="mc-navbar-editpoints">
      ${barButton('mc-btn-editpoints-back', 'Kembali / Selesai', 'mc_back.svg', 'Back')}
      ${barTitle('mc-editpoints-title', 'Edit Poin')}
      ${barButton('mc-btn-editpoints-prev', 'Kontur Sebelumnya', 'mc_prev_element.svg', 'Prev', { hidden: true })}
      ${barButton('mc-btn-editpoints-next', 'Kontur Berikutnya', 'mc_next_element.svg', 'Next', { hidden: true })}
      <div class="mc-actionbar-segmented">
        ${barButton('mc-btn-mode-keyframes', 'Animasi Titik', 'mc_keyframe_add_hollow.svg', 'Keyframe Mode', { className: 'mc-seg-btn' })}
        ${barButton('mc-btn-mode-points', 'Edit Titik', 'mc_point_add.svg', 'Point Mode', { className: 'mc-seg-btn active' })}
      </div>
    </div>`;
}

function drawingBar() {
  const tools = [
    ['mc-btn-draw-undo', 'Urungkan', 'mc_edit_undo.svg', 'Undo', 'mc-icon-btn'],
    ['mc-btn-draw-redo', 'Ulangi', 'mc_edit_redo.svg', 'Redo', 'mc-icon-btn'],
    ['mc-btn-draw-done', 'Selesai', 'mc_selected_layer_checkmark.svg', 'Done', 'mc-icon-btn active'],
  ].map(([id, title, file, alt, className]) =>
    barButton(id, title, file, alt, { className })).join('');

  return `
    <div id="mc-navbar-drawing">
      ${barButton('mc-btn-drawing-back', 'Kembali / Selesai', 'mc_back.svg', 'Back')}
      ${barTitle('mc-drawing-title', 'Gambar Bebas')}
      <div class="mc-drawing-actionbar-tools">${tools}</div>
    </div>`;
}

function textBar() {
  const dropdown = icon('mc_dropdown_indicator_solid.svg', '▼', 'class="mc-text-dropdown-arrow"');
  return `
    <div id="mc-navbar-textedit">
      <button id="mc-btn-text-align" class="mc-textstyle-btn mc-textstyle-btn-icon" title="Perataan Teks">
        ${icon('mc_textalign_center.svg', 'Align', 'id="mc-img-text-align"')}
      </button>
      <button id="mc-btn-text-font" class="mc-textstyle-btn mc-textstyle-btn-spinner" title="Pilihan Fon">
        <span id="mc-text-font-label">Roboto</span>
        ${dropdown}
      </button>
      <button id="mc-btn-text-size" class="mc-textstyle-btn mc-textstyle-btn-spinner mc-textstyle-btn-size" title="Ukuran Fon">
        <span id="mc-text-size-label">28 pt</span>
        ${dropdown}
      </button>
      <button id="mc-btn-text-spacing" class="mc-textstyle-btn mc-textstyle-btn-icon" title="Spasi Huruf & Baris">
        ${icon('mc_text_spacing.svg', 'Spacing')}
      </button>
      <button id="mc-btn-text-color" class="mc-textstyle-btn mc-textstyle-btn-color" title="Warna Teks">
        <span id="mc-text-color-swatch" class="mc-text-color-swatch-circle"></span>
      </button>
      ${barButton('mc-btn-text-ok', 'Selesai', 'mc_ok_accept_checkmark.svg', 'OK', {
        className: 'mc-icon-btn mc-text-ok-btn',
      })}
    </div>`;
}

function topBars() {
  return `<header id="mc-top-container">${[
    projectBar(),
    layerBar(),
    settingBar(),
    selectionBar(),
    shapeBar(),
    pointBar(),
    drawingBar(),
    textBar(),
  ].join('')}</header>`;
}

function previewStage() {
  const viewButtons = [
    ['mc-btn-vm-pixel', 'Pratinjau Piksel', 'mc_media_addpopup_view_all.svg', 'Pixel'],
    ['mc-btn-vm-grid', 'Kisi / Grid', 'mc_preview_mode_grid_off.svg', 'Grid'],
    ['mc-btn-vm-camera', 'Tampilan Kamera Aktif', 'mc_preview_mode_camera_off.svg', 'Camera View'],
  ].map(([id, title, file, alt]) =>
    barButton(id, title, file, alt, { className: 'mc-viewmode-btn' })).join('');

  return `
    <main id="mc-preview-stage">
      <div id="mc-canvas-wrapper"></div>
      <div id="mc-canvas-camera-pill" class="mc-canvas-camera-pill" style="display:none;" title="Tampilan Kamera Aktif (Klik untuk ubah)">
        ${icon('mc_camera_outline.svg', 'Camera')}
        <span>Kamera</span>
      </div>
      <aside id="mc-viewmode-bar" style="display:none;">
        ${viewButtons}
        <div id="mc-canvas-zoom-holder">
          ${barButton('mc-btn-vm-zoom-in', 'Perbesar Kanvas', 'mc_viewmode_zoom_in.svg', '+', { className: 'mc-vm-zoom-btn' })}
          <span id="mc-vm-zoom-text">100%</span>
          ${barButton('mc-btn-vm-zoom-out', 'Perkecil Kanvas', 'mc_viewmode_zoom_out.svg', '-', { className: 'mc-vm-zoom-btn' })}
        </div>
      </aside>
    </main>`;
}

function playBar() {
  const controls = [
    ['mc-btn-undo', 'Urungkan', 'mc_edit_undo.svg', 'Undo', ''],
    ['mc-btn-redo', 'Ulangi', 'mc_edit_redo.svg', 'Redo', ''],
    ['mc-btn-prevframe', 'Lompat Keyframe / Bookmark Sebelumnya', 'mc_edit_prevframe.svg', 'Prev Frame', ''],
    ['mc-btn-play', 'Putar', 'mc_play.svg', 'Play', 'mc-play-icon'],
    ['mc-btn-nextframe', 'Lompat Keyframe / Bookmark Berikutnya', 'mc_edit_nextframe.svg', 'Next Frame', ''],
    ['mc-btn-copypaste', 'Salin / Tempel Layer', 'mc_layer_copy_paste_menu.svg', 'Copy Paste', ''],
    ['mc-btn-bookmark', 'Tandai Waktu (Bookmark)', 'mc_bookmark_add.svg', 'Bookmark', ''],
    ['mc-btn-previewmode', 'Panel Tampilan Pratinjau (ViewMode)', 'mc_viewmode_panel_open.svg', 'ViewMode', 'mc-previewmode-icon'],
  ].map(([id, title, file, alt, imgId]) =>
    barButton(id, title, file, alt, { className: 'mc-playbar-btn', imgId })).join('');

  return `
    <nav id="mc-playbar">
      ${controls}
      <canvas id="mc-level-meter-view" class="mc-level-meter-canvas" width="600" height="4"></canvas>
      <div id="mc-infobar-overlay">
        <div class="mc-info-pill" id="mc-infobar-time-pill" title="Ketuk waktu untuk tambah/hapus penanda (bookmark)">
          ${icon('mc_keyframe_pos.svg', 'Time')}
          <span id="mc-info-time">00:00.00</span>
        </div>
        <div class="mc-info-pill">
          ${icon('mc_keyframe_sign.svg', 'Offset')}
          <span id="mc-info-offset">+0.00s</span>
        </div>
      </div>
    </nav>`;
}

function bottomSection() {
  const multiButtons = (items) => items
    .map(([id, title, file, alt]) => barButton(id, title, file, alt, { className: 'mc-sel-bottom-btn' }))
    .join('');

  const trimSide = multiButtons([
    ['mc-btn-multi-trim-left', 'Potong Kiri (Multi)', 'mc_trimleft.svg', 'Trim Left'],
    ['mc-btn-multi-split', 'Bagi di Playhead (Multi)', 'mc_split.svg', 'Split'],
    ['mc-btn-multi-trim-right', 'Potong Kanan (Multi)', 'mc_trimright.svg', 'Trim Right'],
  ]);
  const alignSide = multiButtons([
    ['mc-btn-align-left-tl', 'Rata Kiri Timeline', 'mc_align_left_timeline.svg', 'Align Left Timeline'],
    ['mc-btn-align-distrib-tl', 'Distribusi Timeline', 'mc_align_distribute_timeline.svg', 'Distribute Timeline'],
    ['mc-btn-align-right-tl', 'Rata Kanan Timeline', 'mc_align_right_timeline.svg', 'Align Right Timeline'],
  ]);

  return `
    <section id="mc-bottom-container">
      <div id="mc-timeline-view">
        <div id="mc-timeline-mount" style="flex:1;min-height:0;position:relative;"></div>
        <button id="mc-timeline-overflow-btn" title="Menu Timeline">
          ${icon('mc_more_vert.svg', 'Menu')}
        </button>
        <button id="mc-fab-add" title="Tambah Layer">
          ${icon('mc_add_layer_button.svg', 'Add Layer')}
        </button>
        <div id="mc-select-bottom-bar" class="mc-select-bottom-bar" style="display:none;">
          <div class="mc-sel-bottom-left">${trimSide}</div>
          <div class="mc-sel-bottom-right">${alignSide}</div>
        </div>
      </div>
      <div id="mc-dock-splitter" class="mc-dock-splitter" title="Geser untuk mengubah ukuran panel">
        <div id="mc-dock-splitter-handle" class="mc-dock-splitter-handle"></div>
      </div>
      <div id="mc-dock-inspector" class="mc-dock-inspector">
        <div class="mc-dock-header">
          <div class="mc-dock-tabs">
            <div id="mc-dock-tab-inspector" class="mc-dock-tab active">
              ${icon('mc_effects.svg', 'Inspector')}
              <span id="mc-dock-tab-title">Inspector</span>
            </div>
            <div id="mc-dock-subpanel-badge" class="mc-dock-badge" style="display:none;"></div>
          </div>
          <div class="mc-dock-actions">
            <button type="button" id="mc-dock-btn-back" class="mc-dock-btn" title="Kembali ke menu utama" style="display:none;">
              ${icon('mc_back.svg', 'Back', 'style="width:12px;height:12px;filter:invert(1);"')}
              <span>Kembali</span>
            </button>
            <button type="button" id="mc-dock-btn-close" class="mc-dock-btn" title="Tutup / Lepas Pilihan Layer" style="display:none;">
              <span style="font-size:14px;line-height:1;">&times;</span>
            </button>
          </div>
        </div>
        ${getMobileOverlaysHtml()}`;
}

function ensureRoot() {
  const onProjectRoute = /\/proyek\/([A-Za-z0-9_-]{8,64})/.test(location.pathname);
  let root = document.getElementById('mc-mobile-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'mc-mobile-root';
    document.body.appendChild(root);
  }
  root.style.display = onProjectRoute ? 'flex' : 'none';
  return root;
}

function adoptPreviewCanvases() {
  const wrap = document.getElementById('mc-canvas-wrapper');
  if (!wrap) return;
  for (const id of ['view', 'debugCanvas']) {
    const canvas = document.getElementById(id);
    if (canvas) wrap.appendChild(canvas);
  }
}

function addTimeBadge(timelineCap) {
  if (!timelineCap || document.getElementById('tl-cap-badge')) return;
  const badge = document.createElement('div');
  badge.id = 'tl-cap-badge';
  badge.className = 'tl-cap-badge';
  badge.textContent = '00:00.00';
  badge.title = 'Ketuk untuk tambah/hapus penanda (bookmark)';
  badge.addEventListener('click', (event) => {
    event.stopPropagation();
    if (mcInternal?.toggleBookmark) mcInternal.toggleBookmark();
    else if (mcInternal?.addBookmark) mcInternal.addBookmark(mcInternal.playheadTimeMs);
  });
  timelineCap.appendChild(badge);
}

function adoptTimeline() {
  const timeline = document.getElementById('timeline-wrap');
  const mount = document.getElementById('mc-timeline-mount');
  if (!timeline || !mount) return;
  mount.appendChild(timeline);
  timeline.style.height = '100%';
  timeline.style.borderRadius = '0';
  timeline.style.border = '0';
  addTimeBadge(document.getElementById('tl-cap'));
}

function fitPreviewSoon() {
  if (mcInternal?.fitCanvas) setTimeout(() => mcInternal.fitCanvas(), 50);
}

function setupDom() {
  const root = ensureRoot();
  root.innerHTML = [topBars(), previewStage(), playBar(), bottomSection()].join('');

  adoptPreviewCanvases();
  adoptTimeline();
  fitPreviewSoon();

  if (typeof initAnimationCurveEditor === 'function') initAnimationCurveEditor();
  window.addEventListener('resize', () => {
    if (mcInternal?.fitCanvas) mcInternal.fitCanvas();
  });

  renderAddShapes();
  initDockSystem();
}

export { setupDom };
