export function getMobileOverlaysHtml() {
  return `          <!-- Dock Content Body -->
          <div class="am-dock-body">
            <!-- Empty state when no layer is selected -->
            <div id="am-dock-empty-state" class="am-dock-empty">
              <div class="am-dock-empty-icon">
                <img src="./icons/open_motion_logo.svg" alt="OpenMotion" style="width:36px;height:36px;opacity:0.4;">
              </div>
              <div class="am-dock-empty-title">Tidak ada layer terpilih</div>
              <div class="am-dock-empty-desc">Pilih layer di timeline untuk melihat dan mengedit properti objek.</div>
            </div>

        <!-- 2. Selected State: fragment_element_edit.xml -->
        <div id="am-element-edit-panel">
          <!-- Row 1: Speed, Trim Left, Split, Trim Right, Audio -->
          <div class="am-panel-row1">
            <div id="am-btn-speed" class="am-pbtn-standalone" title="Kecepatan">
              <img src="./icons/ac_ic_speed.svg" alt="Speed">
            </div>
            <div class="am-pbtn-group">
              <button id="am-btn-trim-left" class="am-pbtn-sub" title="Potong Kiri">
                <img src="./icons/ac_ic_trimleft.svg" alt="Trim Left">
              </button>
              <button id="am-btn-split" class="am-pbtn-sub" title="Bagi di Playhead">
                <img src="./icons/ac_ic_split.svg" alt="Split">
              </button>
              <button id="am-btn-trim-right" class="am-pbtn-sub" title="Potong Kanan">
                <img src="./icons/ac_ic_trimright.svg" alt="Trim Right">
              </button>
            </div>
            <div id="am-btn-audio" class="am-pbtn-standalone" title="Audio">
              <img src="./icons/ac_ic_audio.svg" alt="Audio">
            </div>
          </div>

          <!-- Rows 2 & 3: Iconic Alight Motion Grid Buttons -->
          <div class="am-panel-grid">
            <button id="am-btn-colorfill" class="am-grid-btn">
              <img src="./icons/ac_ic_colorfill.svg" alt="Color & Fill">
              <span>Warna & Isi</span>
            </button>
            <button id="am-btn-bordershadow" class="am-grid-btn">
              <img src="./icons/ac_ic_bordersh.svg" alt="Border & Shadow">
              <span>Batas & Bayangan</span>
            </button>
            <button id="am-btn-blendopacity" class="am-grid-btn">
              <img src="./icons/ac_ic_blendop.svg" alt="Blending & Opacity">
              <span>Blending & Opasitas</span>
            </button>

            <button id="am-btn-movetransform" class="am-grid-btn">
              <img src="./icons/ac_ic_movetransform.svg" alt="Move & Transform">
              <span>Move & Transform</span>
            </button>
            <button id="am-btn-editcontext" class="am-grid-btn">
              <img id="am-context-icon" src="./icons/ac_add_shape.svg" alt="Edit">
              <span id="am-context-text">Edit Objek</span>
            </button>
            <button id="am-btn-camera" class="am-grid-btn" data-id="buttonEditCamera" style="display:none;" title="Opsi Kamera">
              <img src="./icons/ic_camera_options.svg" alt="Opsi Kamera">
              <span>Opsi Kamera</span>
            </button>
            <button id="am-btn-effects" class="am-grid-btn">
              <img src="./icons/ac_ic_effects.svg" alt="Effects">
              <span>Efek</span>
            </button>
          </div>
        </div>

        <div id="am-subpanel-container">
          <div id="am-subpanel-content" class="am-subpanel-body"></div>
        </div>

        <!-- Live Shape Panel: fragment_settings_base.xml + fragment_live_shape.xml -->
        <div id="am-liveshape-panel" class="am-ls-root">
          <div class="am-ls-sidebar-left">
            <button type="button" id="am-btn-liveshape-panel-back" class="am-ls-rail-btn" title="Kembali">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <button type="button" id="am-btn-liveshape-kf" class="am-ls-rail-btn" title="Tambah / Hapus Keyframe">
              <img id="am-img-liveshape-kf" src="./icons/ac_ic_add_keyframe.svg" alt="Keyframe">
            </button>
            <button type="button" id="am-btn-liveshape-curve" class="am-ls-rail-btn" title="Kurva Animasi">
              <img src="./icons/ac_ic_anim_curve.svg" alt="Curve">
            </button>
            <button type="button" id="am-btn-liveshape-overflow" class="am-ls-rail-btn" title="Opsi">
              <img src="./icons/ac_ic_overflow_horiz.svg" alt="More">
            </button>
          </div>
          <div class="am-ls-center">
            <div id="am-liveshape-list" class="am-liveshape-settings-list"></div>
          </div>
        </div>

        <!-- Edit Points Panel: fragment_edit_points2.xml -->
        <div id="am-editpoints-panel">
          <!-- Toolbar Kiri -->
          <div class="am-ep-toolbar-left">
            <button id="am-ep-btn-back" class="am-ep-tool-btn" title="Kembali / Selesai">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <button id="am-ep-btn-openclose" class="am-ep-tool-btn" title="Buka/Tutup Garis Kontur">
              <img id="am-ep-img-openclose" src="./icons/ac_ic_path_close.svg" alt="Open/Close">
            </button>
            <button id="am-ep-btn-curvetype" class="am-ep-tool-btn" title="Tipe Kelengkungan Titik">
              <img id="am-ep-img-curvetype" src="./icons/ac_ic_vertex_curved.svg" alt="Curve Type">
            </button>
            <button id="am-ep-btn-adddelpoint" class="am-ep-tool-btn" title="Hapus / Tambah Titik">
              <img id="am-ep-img-adddelpoint" src="./icons/ac_ic_delete_point_filled.svg" alt="Add/Del Point">
            </button>
            <button id="am-ep-btn-kf-toggle" class="am-ep-tool-btn" title="Tambah/Hapus Keyframe" style="display:none;">
              <img id="am-ep-img-kf" src="./icons/ac_ic_add_keyframe.svg" alt="Keyframe">
            </button>
            <button id="am-ep-btn-kf-curve" class="am-ep-tool-btn" title="Kurva Easing Animasi" style="display:none;">
              <img src="./icons/ac_ic_anim_curve.svg" alt="Easing">
            </button>
          </div>

          <!-- Center Trackpad -->
          <div class="am-ep-trackpad-col">
            <div id="am-ep-trackpad" class="am-ep-trackpad">
              <div class="am-trackpad-guide am-corner-nw"></div>
              <div class="am-trackpad-guide am-corner-ne"></div>
              <div class="am-trackpad-guide am-corner-sw"></div>
              <div class="am-trackpad-guide am-corner-se"></div>
              <div id="am-ep-trackpad-hint" class="am-ep-trackpad-hint">Geser di sini untuk memindahkan titik</div>
            </div>
            <!-- Bottom Contour Navigator -->
            <div class="am-ep-contour-nav">
              <button id="am-ep-btn-prev-contour" class="am-ep-contour-btn" title="Titik Sebelumnya">
                <img src="./icons/ic_prev_element.svg" alt="Prev">
              </button>
              <span id="am-ep-contour-info" class="am-ep-contour-info">Titik 1 / 4</span>
              <button id="am-ep-btn-next-contour" class="am-ep-contour-btn" title="Titik Berikutnya">
                <img src="./icons/ic_next_element.svg" alt="Next">
              </button>
            </div>
          </div>

          <!-- Scroller Kanan (OutlineScrollerView) -->
          <div class="am-ep-scroller-col">
            <div id="am-ep-outline-scroller" class="am-ep-scroller"></div>
          </div>
        </div>

        <!-- Drawing Panel: fragment_drawing.xml -->
        <div id="am-drawing-panel">
          <div class="am-drawing-body">
            <div class="am-drawing-controls">
              <div class="am-draw-row">
                <img src="./icons/ic_handdrawing_size.svg" class="am-draw-icon" alt="Size">
                <input type="range" id="am-draw-size-slider" min="0" max="41" value="11" class="am-draw-slider">
                <span id="am-draw-size-badge" class="am-draw-badge">12 px</span>
              </div>
              <div class="am-draw-row">
                <span class="am-draw-label">Kehalusan</span>
                <input type="range" id="am-draw-smooth-slider" min="0" max="100" value="35" class="am-draw-slider">
                <span id="am-draw-smooth-badge" class="am-draw-badge">35%</span>
              </div>
              <div class="am-draw-row am-draw-color-row">
                <div class="am-draw-swatches" id="am-draw-swatches"></div>
                <label class="am-draw-picker-label" title="Pilih Warna Kustom">
                  <input type="color" id="am-draw-color-picker" value="#00ffa8">
                  <div class="am-draw-picker-btn"></div>
                </label>
              </div>
            </div>
            <div class="am-drawing-divider"></div>
            <div class="am-drawing-tools-col">
              <button id="am-draw-tool-pen" class="am-draw-tool-btn active" title="Pena">
                <img src="./icons/ic_pen.svg" alt="Pen">
              </button>
              <button id="am-draw-tool-brush" class="am-draw-tool-btn" title="Kuas">
                <img src="./icons/ic_brush.svg" alt="Brush">
              </button>
              <button id="am-draw-tool-fill" class="am-draw-tool-btn" title="Isi">
                <img src="./icons/ic_fill.svg" alt="Fill">
              </button>
              <button id="am-draw-tool-eraser" class="am-draw-tool-btn" title="Penghapus">
                <img src="./icons/ic_eraser.svg" alt="Eraser">
              </button>
            </div>
          </div>
        </div>
          </div>
        </div>

        <!-- Animation Curve Panel: fragment_animation_curve.xml -->
        <div id="am-animcurve-panel">
          <div class="am-curve-rail-left">
            <button type="button" id="am-curve-btn-back" class="am-curve-rail-btn" title="Kembali">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <button type="button" id="am-curve-btn-kf" class="am-curve-rail-btn" title="Tambah / Hapus Keyframe">
              <img id="am-curve-img-kf" src="./icons/ac_ic_add_keyframe.svg" alt="Keyframe">
            </button>
            <button type="button" id="am-curve-btn-reverse" class="am-curve-rail-btn" title="Balik Kurva">
              <img src="./icons/ic_reverse.svg" alt="Reverse">
            </button>
            <div class="am-curve-overflow-wrap">
              <button type="button" id="am-curve-btn-overflow" class="am-curve-rail-btn" title="Opsi Kurva">
                <img src="./icons/ac_ic_overflow_horiz.svg" alt="More">
              </button>
              <div id="am-curve-overflow-menu" class="am-curve-overflow-menu" style="display:none;">
                <button type="button" class="am-curve-menu-item" id="am-curve-menu-copy">Salin Kurva</button>
                <button type="button" class="am-curve-menu-item" id="am-curve-menu-paste">Tempel Kurva</button>
                <button type="button" class="am-curve-menu-item" id="am-curve-menu-paste-all">Tempel Kurva ke Semua Keyframe</button>
              </div>
            </div>
          </div>

          <div class="am-curve-center-area">
            <div class="am-curve-canvas-wrap">
              <canvas id="am-curve-canvas"></canvas>
              <div id="am-curve-warning" class="am-curve-warning" style="display:none;">
                <div class="am-curve-warning-text">Sebelum menyesuaikan kurva animasi, buat minimal dua keyframe terlebih dahulu.</div>
                <button type="button" id="am-curve-btn-add-kf-prompt" class="am-curve-prompt-btn">+ Tambah Keyframe</button>
              </div>
            </div>
            <div class="am-curve-nav-bar">
              <button type="button" id="am-curve-btn-prev" class="am-curve-nav-btn" title="Keyframe Sebelumnya">
                <img src="./icons/ic_prev_element.svg" alt="Prev">
              </button>
              <span id="am-curve-label" class="am-curve-label">LINEAR</span>
              <button type="button" id="am-curve-btn-next" class="am-curve-nav-btn" title="Keyframe Berikutnya">
                <img src="./icons/ic_next_element.svg" alt="Next">
              </button>
            </div>
          </div>

          <div class="am-curve-rail-options">
            <button type="button" class="am-curve-preset-btn active" data-idx="0" id="am-curve-preset-0" title="Linear">
              <img src="./icons/ic_easing_linear.svg" alt="Curve 0">
            </button>
            <button type="button" class="am-curve-preset-btn" data-idx="1" id="am-curve-preset-1" title="Ease In">
              <img src="./icons/ic_easing_bezier_easein.svg" alt="Curve 1">
            </button>
            <button type="button" class="am-curve-preset-btn" data-idx="2" id="am-curve-preset-2" title="Ease Out">
              <img src="./icons/ic_easing_bezier_easeout.svg" alt="Curve 2">
            </button>
            <button type="button" class="am-curve-preset-btn" data-idx="3" id="am-curve-preset-3" title="Ease In & Out">
              <img src="./icons/ic_easing_bezier_easeinout.svg" alt="Curve 3">
            </button>
          </div>

          <div class="am-curve-rail-categories">
            <div class="am-curve-tab-holder">
              <button type="button" class="am-curve-cat-btn active" data-cat="bezier" id="am-curve-cat-bezier" title="Bezier">
                <img src="./icons/ic_easing_bezier_easeinout.svg" alt="Bezier">
              </button>
              <div class="am-curve-cat-cue active"></div>
            </div>
            <div class="am-curve-tab-holder">
              <button type="button" class="am-curve-cat-btn" data-cat="bounce" id="am-curve-cat-bounce" title="Bounce">
                <img src="./icons/ic_easing_bouncein.svg" alt="Bounce">
              </button>
              <div class="am-curve-cat-cue"></div>
            </div>
            <div class="am-curve-tab-holder">
              <button type="button" class="am-curve-cat-btn" data-cat="steps" id="am-curve-cat-steps" title="Steps">
                <img src="./icons/ic_easing_stairstep.svg" alt="Steps">
              </button>
              <div class="am-curve-cat-cue"></div>
            </div>
            <div class="am-curve-tab-holder">
              <button type="button" class="am-curve-cat-btn" data-cat="custom" id="am-curve-cat-custom" title="Custom / Oscillate">
                <img src="./icons/ic_easing_oscillate.svg" alt="Custom">
              </button>
              <div class="am-curve-cat-cue"></div>
            </div>
          </div>
        </div>

        <!-- 3. Add Layer Popup: activity_edit_addpopup.xml -->
        <div id="am-add-popup">
          <div class="am-add-main">
            <div class="am-add-body">
              <!-- Top Horizontal Tabs -->
              <nav class="am-add-tabs">
                <button class="am-add-tab-item active" data-tab="shape">
                  <img src="./icons/ic_add_object.svg" alt="Shape">
                  <span>Bentuk</span>
                </button>
                <button class="am-add-tab-item" data-tab="media">
                  <img src="./icons/ic_add_imagevideo.svg" alt="Media">
                  <span>Media</span>
                </button>
                <button class="am-add-tab-item" data-tab="audio">
                  <img src="./icons/ic_add_audio.svg" alt="Audio">
                  <span>Audio</span>
                </button>
                <button class="am-add-tab-item" data-tab="object">
                  <img src="./icons/ic_add_object_element.svg" alt="Object">
                  <span>Objek</span>
                </button>
                <button class="am-add-tab-item" data-tab="templates">
                  <img src="./icons/ic_add_templates.svg" alt="Templates">
                  <span>Template</span>
                </button>
              </nav>

              <!-- Tab Contents -->
              <div id="am-add-content-area" class="am-add-content">
                <!-- Shape cards injected dynamically -->
              </div>
            </div>

            <!-- Right Quick Add Bar -->
            <aside class="am-add-quickbar">
              <button id="am-btn-quick-draw" class="am-quick-item" title="Gambar Bebas">
                <img src="./icons/ic_add_freehanddrawing.svg" alt="Drawing">
                <span>Gambar</span>
              </button>
              <button id="am-btn-quick-vector" class="am-quick-item" title="Gambar Vektor">
                <img src="./icons/ic_add_vectordrawing.svg" alt="Vector">
                <span>Vektor</span>
              </button>
              <button id="am-btn-quick-text" class="am-quick-item" title="Teks">
                <img src="./icons/ic_add_text.svg" alt="Text">
                <span>Teks</span>
              </button>
              <button id="am-btn-close-add" class="am-quick-close" title="Tutup">
                <img src="./icons/ic_button_close_add.svg" alt="Close">
              </button>
            </aside>
          </div>
        </div>

        <!-- Text Edit Popups Container (sizePopup, fontPopup, spacingPopup, colorPopup) -->
        <div id="am-text-popups-container">
          <div id="am-text-popup-backdrop" class="am-text-popup-backdrop" style="display:none"></div>

          <!-- Font Popup -->
          <div id="am-text-font-popup" class="am-text-popup">
            <div class="am-text-popup-connector" style="left:88px"></div>
            <div class="am-text-minifont-list" id="am-text-minifont-list"></div>
            <button type="button" id="am-btn-view-all-fonts" class="am-font-view-all-btn">
              <img src="./icons/ac_media_addpopup_view_all.svg" alt="All">
              <span>Lihat Semua Fon</span>
            </button>
          </div>

          <!-- Size Popup -->
          <div id="am-text-size-popup" class="am-text-popup">
            <div class="am-text-popup-connector" style="left:210px"></div>
            <div class="am-text-size-content">
              <div class="am-text-size-stepper">
                <button type="button" id="am-btn-size-minus" class="am-text-step-btn">−</button>
                <span id="am-text-size-stepper-val" class="am-text-size-val-display">28 pt</span>
                <button type="button" id="am-btn-size-plus" class="am-text-step-btn">+</button>
              </div>
              <input type="range" id="am-text-size-slider" class="am-text-range-slider" min="6" max="200" step="1" value="28">
            </div>
          </div>

          <!-- Spacing Popup -->
          <div id="am-text-spacing-popup" class="am-text-popup">
            <div class="am-text-popup-connector" style="left:265px"></div>
            <div class="am-text-spacing-content">
              <div class="am-text-spacing-row">
                <div class="am-text-spacing-header">
                  <span>Spasi Huruf (Tracking)</span>
                  <b id="am-letter-spacing-val">0.00 em</b>
                </div>
                <input type="range" id="am-letter-spacing-slider" class="am-text-range-slider" min="-0.5" max="1.0" step="0.01" value="0">
              </div>
              <div class="am-text-spacing-row">
                <div class="am-text-spacing-header">
                  <span>Spasi Baris (Leading)</span>
                  <b id="am-line-spacing-val">1.00×</b>
                </div>
                <input type="range" id="am-line-spacing-slider" class="am-text-range-slider" min="0.5" max="3.0" step="0.05" value="1">
              </div>
              <button type="button" id="am-btn-spacing-reset" class="am-text-spacing-reset-btn">Reset Spasi</button>
            </div>
          </div>

          <!-- Color Popup -->
          <div id="am-text-color-popup" class="am-text-popup">
            <div class="am-text-popup-connector" style="left:308px"></div>
            <div class="am-text-color-content">
              <div class="am-text-swatches-grid" id="am-text-swatches-grid"></div>
              <div class="am-text-custom-color-row">
                <button type="button" id="am-btn-text-eyedropper" class="am-text-eyedropper-btn" title="Ambil warna dari layar">
                  <span>Pipet</span>
                </button>
                <input type="color" id="am-text-native-picker" class="am-text-native-color-picker" value="#ffffff">
                <input type="text" id="am-text-hex-input" class="am-text-hex-input" value="#FFFFFF" maxlength="9">
              </div>
            </div>
          </div>
        </div>

        <!-- Bottom Live Text Input Bar (fragment_text_edit.xml) -->
        <div id="am-text-edit-bar">
          <div class="am-text-input-frame">
            <textarea id="am-text-input-box" rows="2" placeholder="Masukkan teks di sini..." spellcheck="false"></textarea>
          </div>
        </div>

        <!-- Full Font Browser Modal (activity_fontbrowser.xml) -->
        <div id="am-font-browser-modal">
          <div class="am-fb-topbar">
            <button type="button" id="am-btn-fb-back" class="am-fb-back-btn">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <span class="am-fb-title">Semua Fon</span>
            <div class="am-fb-search-wrap">
              <img src="./icons/ic_visibility.svg" class="am-fb-search-icon" alt="Search">
              <input type="text" id="am-fb-search-input" class="am-fb-search-input" placeholder="Cari fon...">
            </div>
          </div>
          <div class="am-fb-toolbar">
            <input type="file" id="am-fb-file-input" accept=".ttf,.otf,.woff,.woff2" style="display:none">
            <button type="button" id="am-btn-fb-import" class="am-fb-import-btn">
              <span>+ Impor Fon (.ttf/.otf)</span>
            </button>
          </div>
          <div class="am-fb-grid" id="am-fb-grid"></div>
        </div>
      </section>`;
}
