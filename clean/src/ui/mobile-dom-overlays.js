const icon = (file, alt, extra = '') =>
  `<img src="./icons/${file}" alt="${alt}"${extra ? ` ${extra}` : ''}>`;

function iconButton({ id, className, title, file, alt, imgId, hidden, type, data }) {
  const attrs = [
    type ? `type="${type}"` : '',
    id ? `id="${id}"` : '',
    `class="${className}"`,
    data || '',
    hidden ? 'style="display:none;"' : '',
    title ? `title="${title}"` : '',
  ].filter(Boolean).join(' ');
  const img = icon(file, alt, imgId ? `id="${imgId}"` : '');
  return `<button ${attrs}>${img}</button>`;
}

function labelledButton({ id, className, file, alt, label, labelId, imgId, title, data, hidden }) {
  const attrs = [
    id ? `id="${id}"` : '',
    `class="${className}"`,
    data || '',
    hidden ? 'style="display:none;"' : '',
    title ? `title="${title}"` : '',
  ].filter(Boolean).join(' ');
  const caption = labelId
    ? `<span id="${labelId}">${label}</span>`
    : `<span>${label}</span>`;
  return `<button ${attrs}>${icon(file, alt, imgId ? `id="${imgId}"` : '')}${caption}</button>`;
}

function emptyDockState() {
  return `
    <div id="mc-dock-empty-state" class="mc-dock-empty">
      <div class="mc-dock-empty-icon">
        ${icon('motioncraft_logo.svg', 'MotionCraft', 'style="width:36px;height:36px;opacity:0.4;"')}
      </div>
      <div class="mc-dock-empty-title">Tidak ada layer terpilih</div>
      <div class="mc-dock-empty-desc">Pilih layer di timeline untuk melihat dan mengedit properti objek.</div>
    </div>`;
}

function elementPanel() {
  const trimGroup = [
    ['mc-btn-trim-left', 'Potong Kiri', 'mc_trimleft.svg', 'Trim Left'],
    ['mc-btn-split', 'Bagi di Playhead', 'mc_split.svg', 'Split'],
    ['mc-btn-trim-right', 'Potong Kanan', 'mc_trimright.svg', 'Trim Right'],
  ].map(([id, title, file, alt]) =>
    iconButton({ id, className: 'mc-pbtn-sub', title, file, alt })).join('');

  const grid = [
    { id: 'mc-btn-colorfill', file: 'mc_colorfill.svg', alt: 'Color & Fill', label: 'Warna & Isi' },
    { id: 'mc-btn-bordershadow', file: 'mc_bordersh.svg', alt: 'Border & Shadow', label: 'Batas & Bayangan' },
    { id: 'mc-btn-blendopacity', file: 'mc_blendop.svg', alt: 'Blending & Opacity', label: 'Blending & Opasitas' },
    { id: 'mc-btn-movetransform', file: 'mc_movetransform.svg', alt: 'Move & Transform', label: 'Move & Transform' },
    {
      id: 'mc-btn-editcontext', file: 'mc_add_shape.svg', alt: 'Edit', label: 'Edit Objek',
      imgId: 'mc-context-icon', labelId: 'mc-context-text',
    },
    {
      id: 'mc-btn-camera', file: 'mc_camera_options.svg', alt: 'Opsi Kamera', label: 'Opsi Kamera',
      data: 'data-id="buttonEditCamera"', hidden: true, title: 'Opsi Kamera',
    },
    { id: 'mc-btn-effects', file: 'mc_effects.svg', alt: 'Effects', label: 'Efek' },
  ].map((item) => labelledButton({ ...item, className: 'mc-grid-btn' })).join('');

  return `
    <div id="mc-element-edit-panel">
      <div class="mc-panel-row1">
        <div id="mc-btn-speed" class="mc-pbtn-standalone" title="Kecepatan">
          ${icon('mc_speed.svg', 'Speed')}
        </div>
        <div class="mc-pbtn-group">${trimGroup}</div>
        <div id="mc-btn-audio" class="mc-pbtn-standalone" title="Audio">
          ${icon('mc_audio.svg', 'Audio')}
        </div>
      </div>
      <div class="mc-panel-grid">${grid}</div>
    </div>
    <div id="mc-subpanel-container">
      <div id="mc-subpanel-content" class="mc-subpanel-body"></div>
    </div>`;
}

function liveShapePanel() {
  const rail = [
    ['mc-btn-liveshape-panel-back', 'Kembali', 'mc_back.svg', 'Back', ''],
    ['mc-btn-liveshape-kf', 'Tambah / Hapus Keyframe', 'mc_add_keyframe.svg', 'Keyframe', 'mc-img-liveshape-kf'],
    ['mc-btn-liveshape-curve', 'Kurva Animasi', 'mc_anim_curve.svg', 'Curve', ''],
    ['mc-btn-liveshape-overflow', 'Opsi', 'mc_overflow_horiz.svg', 'More', ''],
  ].map(([id, title, file, alt, imgId]) => iconButton({
    id, className: 'mc-ls-rail-btn', title, file, alt, imgId, type: 'button',
  })).join('');

  return `
    <div id="mc-liveshape-panel" class="mc-ls-root">
      <div class="mc-ls-sidebar-left">${rail}</div>
      <div class="mc-ls-center">
        <div id="mc-liveshape-list" class="mc-liveshape-settings-list"></div>
      </div>
    </div>`;
}

function pointEditorPanel() {
  const tools = [
    { id: 'mc-ep-btn-back', title: 'Kembali / Selesai', file: 'mc_back.svg', alt: 'Back' },
    { id: 'mc-ep-btn-openclose', title: 'Buka/Tutup Garis Kontur', file: 'mc_path_close.svg', alt: 'Open/Close', imgId: 'mc-ep-img-openclose' },
    { id: 'mc-ep-btn-curvetype', title: 'Tipe Kelengkungan Titik', file: 'mc_vertex_curved.svg', alt: 'Curve Type', imgId: 'mc-ep-img-curvetype' },
    { id: 'mc-ep-btn-adddelpoint', title: 'Hapus / Tambah Titik', file: 'mc_delete_point_filled.svg', alt: 'Add/Del Point', imgId: 'mc-ep-img-adddelpoint' },
    { id: 'mc-ep-btn-kf-toggle', title: 'Tambah/Hapus Keyframe', file: 'mc_add_keyframe.svg', alt: 'Keyframe', imgId: 'mc-ep-img-kf', hidden: true },
    { id: 'mc-ep-btn-kf-curve', title: 'Kurva Easing Animasi', file: 'mc_anim_curve.svg', alt: 'Easing', hidden: true },
  ].map((item) => iconButton({ ...item, className: 'mc-ep-tool-btn' })).join('');

  const corners = ['nw', 'ne', 'sw', 'se']
    .map((corner) => `<div class="mc-trackpad-guide mc-corner-${corner}"></div>`)
    .join('');

  return `
    <div id="mc-editpoints-panel">
      <div class="mc-ep-toolbar-left">${tools}</div>
      <div class="mc-ep-trackpad-col">
        <div id="mc-ep-trackpad" class="mc-ep-trackpad">
          ${corners}
          <div id="mc-ep-trackpad-hint" class="mc-ep-trackpad-hint">Geser di sini untuk memindahkan titik</div>
        </div>
        <div class="mc-ep-contour-nav">
          ${iconButton({ id: 'mc-ep-btn-prev-contour', className: 'mc-ep-contour-btn', title: 'Titik Sebelumnya', file: 'mc_prev_element.svg', alt: 'Prev' })}
          <span id="mc-ep-contour-info" class="mc-ep-contour-info">Titik 1 / 4</span>
          ${iconButton({ id: 'mc-ep-btn-next-contour', className: 'mc-ep-contour-btn', title: 'Titik Berikutnya', file: 'mc_next_element.svg', alt: 'Next' })}
        </div>
      </div>
      <div class="mc-ep-scroller-col">
        <div id="mc-ep-outline-scroller" class="mc-ep-scroller"></div>
      </div>
    </div>`;
}

function drawingPanel() {
  const tools = [
    ['mc-draw-tool-pen', 'Pena', 'mc_pen.svg', 'Pen', ' active'],
    ['mc-draw-tool-brush', 'Kuas', 'mc_brush.svg', 'Brush', ''],
    ['mc-draw-tool-fill', 'Isi', 'mc_fill.svg', 'Fill', ''],
    ['mc-draw-tool-eraser', 'Penghapus', 'mc_eraser.svg', 'Eraser', ''],
  ].map(([id, title, file, alt, active]) =>
    iconButton({ id, className: `mc-draw-tool-btn${active}`, title, file, alt })).join('');

  return `
    <div id="mc-drawing-panel">
      <div class="mc-drawing-body">
        <div class="mc-drawing-controls">
          <div class="mc-draw-row">
            ${icon('mc_handdrawing_size.svg', 'Size', 'class="mc-draw-icon"')}
            <input type="range" id="mc-draw-size-slider" min="0" max="41" value="11" class="mc-draw-slider">
            <span id="mc-draw-size-badge" class="mc-draw-badge">12 px</span>
          </div>
          <div class="mc-draw-row">
            <span class="mc-draw-label">Kehalusan</span>
            <input type="range" id="mc-draw-smooth-slider" min="0" max="100" value="35" class="mc-draw-slider">
            <span id="mc-draw-smooth-badge" class="mc-draw-badge">35%</span>
          </div>
          <div class="mc-draw-row mc-draw-color-row">
            <div class="mc-draw-swatches" id="mc-draw-swatches"></div>
            <label class="mc-draw-picker-label" title="Pilih Warna Kustom">
              <input type="color" id="mc-draw-color-picker" value="#00ffa8">
              <div class="mc-draw-picker-btn"></div>
            </label>
          </div>
        </div>
        <div class="mc-drawing-divider"></div>
        <div class="mc-drawing-tools-col">${tools}</div>
      </div>
    </div>`;
}

function curvePanel() {
  const menuItems = [
    ['mc-curve-menu-copy', 'Salin Kurva'],
    ['mc-curve-menu-paste', 'Tempel Kurva'],
    ['mc-curve-menu-paste-all', 'Tempel Kurva ke Semua Keyframe'],
  ].map(([id, label]) =>
    `<button type="button" class="mc-curve-menu-item" id="${id}">${label}</button>`).join('');

  const presets = [
    ['mc_easing_linear.svg', 'Linear'],
    ['mc_easing_bezier_easein.svg', 'Ease In'],
    ['mc_easing_bezier_easeout.svg', 'Ease Out'],
    ['mc_easing_bezier_easeinout.svg', 'Ease In & Out'],
  ].map(([file, title], index) => iconButton({
    id: `mc-curve-preset-${index}`,
    className: `mc-curve-preset-btn${index === 0 ? ' active' : ''}`,
    title,
    file,
    alt: `Curve ${index}`,
    type: 'button',
    data: `data-idx="${index}"`,
  })).join('');

  const categories = [
    ['bezier', 'Bezier', 'mc_easing_bezier_easeinout.svg', true],
    ['bounce', 'Bounce', 'mc_easing_bouncein.svg', false],
    ['steps', 'Steps', 'mc_easing_stairstep.svg', false],
    ['custom', 'Custom / Oscillate', 'mc_easing_oscillate.svg', false],
  ].map(([key, title, file, active]) => `
    <div class="mc-curve-tab-holder">
      ${iconButton({
        id: `mc-curve-cat-${key}`,
        className: `mc-curve-cat-btn${active ? ' active' : ''}`,
        title,
        file,
        alt: title.split(' ')[0],
        type: 'button',
        data: `data-cat="${key}"`,
      })}
      <div class="mc-curve-cat-cue${active ? ' active' : ''}"></div>
    </div>`).join('');

  const railButton = (id, title, file, alt, imgId) => iconButton({
    id, className: 'mc-curve-rail-btn', title, file, alt, imgId, type: 'button',
  });

  return `
    <div id="mc-animcurve-panel">
      <div class="mc-curve-rail-left">
        ${railButton('mc-curve-btn-back', 'Kembali', 'mc_back.svg', 'Back')}
        ${railButton('mc-curve-btn-kf', 'Tambah / Hapus Keyframe', 'mc_add_keyframe.svg', 'Keyframe', 'mc-curve-img-kf')}
        ${railButton('mc-curve-btn-reverse', 'Balik Kurva', 'mc_reverse.svg', 'Reverse')}
        <div class="mc-curve-overflow-wrap">
          ${railButton('mc-curve-btn-overflow', 'Opsi Kurva', 'mc_overflow_horiz.svg', 'More')}
          <div id="mc-curve-overflow-menu" class="mc-curve-overflow-menu" style="display:none;">${menuItems}</div>
        </div>
      </div>
      <div class="mc-curve-center-area">
        <div class="mc-curve-canvas-wrap">
          <canvas id="mc-curve-canvas"></canvas>
          <div id="mc-curve-warning" class="mc-curve-warning" style="display:none;">
            <div class="mc-curve-warning-text">Sebelum menyesuaikan kurva animasi, buat minimal dua keyframe terlebih dahulu.</div>
            <button type="button" id="mc-curve-btn-add-kf-prompt" class="mc-curve-prompt-btn">+ Tambah Keyframe</button>
          </div>
        </div>
        <div class="mc-curve-nav-bar">
          ${iconButton({ id: 'mc-curve-btn-prev', className: 'mc-curve-nav-btn', title: 'Keyframe Sebelumnya', file: 'mc_prev_element.svg', alt: 'Prev', type: 'button' })}
          <span id="mc-curve-label" class="mc-curve-label">LINEAR</span>
          ${iconButton({ id: 'mc-curve-btn-next', className: 'mc-curve-nav-btn', title: 'Keyframe Berikutnya', file: 'mc_next_element.svg', alt: 'Next', type: 'button' })}
        </div>
      </div>
      <div class="mc-curve-rail-options">${presets}</div>
      <div class="mc-curve-rail-categories">${categories}</div>
    </div>`;
}

function addPopup() {
  const tabs = [
    ['shape', 'mc_add_object.svg', 'Shape', 'Bentuk', true],
    ['media', 'mc_add_imagevideo.svg', 'Media', 'Media', false],
    ['audio', 'mc_add_audio.svg', 'Audio', 'Audio', false],
    ['object', 'mc_add_object_element.svg', 'Object', 'Objek', false],
    ['templates', 'mc_add_templates.svg', 'Templates', 'Template', false],
  ].map(([key, file, alt, label, active]) => labelledButton({
    className: `mc-add-tab-item${active ? ' active' : ''}`,
    file,
    alt,
    label,
    data: `data-tab="${key}"`,
  })).join('');

  const quick = [
    ['mc-btn-quick-draw', 'Gambar Bebas', 'mc_add_freehanddrawing.svg', 'Drawing', 'Gambar'],
    ['mc-btn-quick-vector', 'Gambar Vektor', 'mc_add_vectordrawing.svg', 'Vector', 'Vektor'],
    ['mc-btn-quick-text', 'Teks', 'mc_add_text.svg', 'Text', 'Teks'],
  ].map(([id, title, file, alt, label]) => labelledButton({
    id, className: 'mc-quick-item', title, file, alt, label,
  })).join('');

  return `
    <div id="mc-add-popup">
      <div class="mc-add-main">
        <div class="mc-add-body">
          <nav class="mc-add-tabs">${tabs}</nav>
          <div id="mc-add-content-area" class="mc-add-content"></div>
        </div>
        <aside class="mc-add-quickbar">
          ${quick}
          ${iconButton({ id: 'mc-btn-close-add', className: 'mc-quick-close', title: 'Tutup', file: 'mc_button_close_add.svg', alt: 'Close' })}
        </aside>
      </div>
    </div>`;
}

function textPopups() {
  const connector = (left) =>
    `<div class="mc-text-popup-connector" style="left:${left}px"></div>`;

  const spacingRow = (label, valueId, value, sliderId, min, max, step, start) => `
    <div class="mc-text-spacing-row">
      <div class="mc-text-spacing-header">
        <span>${label}</span>
        <b id="${valueId}">${value}</b>
      </div>
      <input type="range" id="${sliderId}" class="mc-text-range-slider" min="${min}" max="${max}" step="${step}" value="${start}">
    </div>`;

  return `
    <div id="mc-text-popups-container">
      <div id="mc-text-popup-backdrop" class="mc-text-popup-backdrop" style="display:none"></div>
      <div id="mc-text-font-popup" class="mc-text-popup">
        ${connector(88)}
        <div class="mc-text-minifont-list" id="mc-text-minifont-list"></div>
        <button type="button" id="mc-btn-view-all-fonts" class="mc-font-view-all-btn">
          ${icon('mc_media_addpopup_view_all.svg', 'All')}
          <span>Lihat Semua Fon</span>
        </button>
      </div>
      <div id="mc-text-size-popup" class="mc-text-popup">
        ${connector(210)}
        <div class="mc-text-size-content">
          <div class="mc-text-size-stepper">
            <button type="button" id="mc-btn-size-minus" class="mc-text-step-btn">−</button>
            <span id="mc-text-size-stepper-val" class="mc-text-size-val-display">28 pt</span>
            <button type="button" id="mc-btn-size-plus" class="mc-text-step-btn">+</button>
          </div>
          <input type="range" id="mc-text-size-slider" class="mc-text-range-slider" min="6" max="200" step="1" value="28">
        </div>
      </div>
      <div id="mc-text-spacing-popup" class="mc-text-popup">
        ${connector(265)}
        <div class="mc-text-spacing-content">
          ${spacingRow('Spasi Huruf (Tracking)', 'mc-letter-spacing-val', '0.00 em', 'mc-letter-spacing-slider', '-0.5', '1.0', '0.01', '0')}
          ${spacingRow('Spasi Baris (Leading)', 'mc-line-spacing-val', '1.00×', 'mc-line-spacing-slider', '0.5', '3.0', '0.05', '1')}
          <button type="button" id="mc-btn-spacing-reset" class="mc-text-spacing-reset-btn">Reset Spasi</button>
        </div>
      </div>
      <div id="mc-text-color-popup" class="mc-text-popup">
        ${connector(308)}
        <div class="mc-text-color-content">
          <div class="mc-text-swatches-grid" id="mc-text-swatches-grid"></div>
          <div class="mc-text-custom-color-row">
            <button type="button" id="mc-btn-text-eyedropper" class="mc-text-eyedropper-btn" title="Ambil warna dari layar">
              <span>Pipet</span>
            </button>
            <input type="color" id="mc-text-native-picker" class="mc-text-native-color-picker" value="#ffffff">
            <input type="text" id="mc-text-hex-input" class="mc-text-hex-input" value="#FFFFFF" maxlength="9">
          </div>
        </div>
      </div>
    </div>
    <div id="mc-text-edit-bar">
      <div class="mc-text-input-frame">
        <textarea id="mc-text-input-box" rows="2" placeholder="Masukkan teks di sini..." spellcheck="false"></textarea>
      </div>
    </div>`;
}

function fontBrowser() {
  return `
    <div id="mc-font-browser-modal">
      <div class="mc-fb-topbar">
        ${iconButton({ id: 'mc-btn-fb-back', className: 'mc-fb-back-btn', file: 'mc_back.svg', alt: 'Back', type: 'button' })}
        <span class="mc-fb-title">Semua Fon</span>
        <div class="mc-fb-search-wrap">
          ${icon('mc_visibility.svg', 'Search', 'class="mc-fb-search-icon"')}
          <input type="text" id="mc-fb-search-input" class="mc-fb-search-input" placeholder="Cari fon...">
        </div>
      </div>
      <div class="mc-fb-toolbar">
        <input type="file" id="mc-fb-file-input" accept=".ttf,.otf,.woff,.woff2" style="display:none">
        <button type="button" id="mc-btn-fb-import" class="mc-fb-import-btn">
          <span>+ Impor Fon (.ttf/.otf)</span>
        </button>
      </div>
      <div class="mc-fb-grid" id="mc-fb-grid"></div>
    </div>`;
}

export function getMobileOverlaysHtml() {
  const dockBody = [
    emptyDockState(),
    elementPanel(),
    liveShapePanel(),
    pointEditorPanel(),
    drawingPanel(),
  ].join('');

  return `
    <div class="mc-dock-body">${dockBody}</div>
    </div>
    ${curvePanel()}
    ${addPopup()}
    ${textPopups()}
    ${fontBrowser()}
  </section>`;
}
