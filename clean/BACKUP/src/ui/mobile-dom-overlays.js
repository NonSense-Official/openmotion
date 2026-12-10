export function getMobileOverlaysHtml() {
  return `          
          <div class="mc-dock-body">
            
            <div id="mc-dock-empty-state" class="mc-dock-empty">
              <div class="mc-dock-empty-icon">
                <img src="./icons/motioncraft_logo.svg" alt="MotionCraft" style="width:36px;height:36px;opacity:0.4;">
              </div>
              <div class="mc-dock-empty-title">Tidak ada layer terpilih</div>
              <div class="mc-dock-empty-desc">Pilih layer di timeline untuk melihat dan mengedit properti objek.</div>
            </div>

        
        <div id="mc-element-edit-panel">
          
          <div class="mc-panel-row1">
            <div id="mc-btn-speed" class="mc-pbtn-standalone" title="Kecepatan">
              <img src="./icons/mc_speed.svg" alt="Speed">
            </div>
            <div class="mc-pbtn-group">
              <button id="mc-btn-trim-left" class="mc-pbtn-sub" title="Potong Kiri">
                <img src="./icons/mc_trimleft.svg" alt="Trim Left">
              </button>
              <button id="mc-btn-split" class="mc-pbtn-sub" title="Bagi di Playhead">
                <img src="./icons/mc_split.svg" alt="Split">
              </button>
              <button id="mc-btn-trim-right" class="mc-pbtn-sub" title="Potong Kanan">
                <img src="./icons/mc_trimright.svg" alt="Trim Right">
              </button>
            </div>
            <div id="mc-btn-audio" class="mc-pbtn-standalone" title="Audio">
              <img src="./icons/mc_audio.svg" alt="Audio">
            </div>
          </div>

          
          <div class="mc-panel-grid">
            <button id="mc-btn-colorfill" class="mc-grid-btn">
              <img src="./icons/mc_colorfill.svg" alt="Color & Fill">
              <span>Warna & Isi</span>
            </button>
            <button id="mc-btn-bordershadow" class="mc-grid-btn">
              <img src="./icons/mc_bordersh.svg" alt="Border & Shadow">
              <span>Batas & Bayangan</span>
            </button>
            <button id="mc-btn-blendopacity" class="mc-grid-btn">
              <img src="./icons/mc_blendop.svg" alt="Blending & Opacity">
              <span>Blending & Opasitas</span>
            </button>

            <button id="mc-btn-movetransform" class="mc-grid-btn">
              <img src="./icons/mc_movetransform.svg" alt="Move & Transform">
              <span>Move & Transform</span>
            </button>
            <button id="mc-btn-editcontext" class="mc-grid-btn">
              <img id="mc-context-icon" src="./icons/mc_add_shape.svg" alt="Edit">
              <span id="mc-context-text">Edit Objek</span>
            </button>
            <button id="mc-btn-camera" class="mc-grid-btn" data-id="buttonEditCamera" style="display:none;" title="Opsi Kamera">
              <img src="./icons/mc_camera_options.svg" alt="Opsi Kamera">
              <span>Opsi Kamera</span>
            </button>
            <button id="mc-btn-effects" class="mc-grid-btn">
              <img src="./icons/mc_effects.svg" alt="Effects">
              <span>Efek</span>
            </button>
          </div>
        </div>

        <div id="mc-subpanel-container">
          <div id="mc-subpanel-content" class="mc-subpanel-body"></div>
        </div>

        
        <div id="mc-liveshape-panel" class="mc-ls-root">
          <div class="mc-ls-sidebar-left">
            <button type="button" id="mc-btn-liveshape-panel-back" class="mc-ls-rail-btn" title="Kembali">
              <img src="./icons/mc_back.svg" alt="Back">
            </button>
            <button type="button" id="mc-btn-liveshape-kf" class="mc-ls-rail-btn" title="Tambah / Hapus Keyframe">
              <img id="mc-img-liveshape-kf" src="./icons/mc_add_keyframe.svg" alt="Keyframe">
            </button>
            <button type="button" id="mc-btn-liveshape-curve" class="mc-ls-rail-btn" title="Kurva Animasi">
              <img src="./icons/mc_anim_curve.svg" alt="Curve">
            </button>
            <button type="button" id="mc-btn-liveshape-overflow" class="mc-ls-rail-btn" title="Opsi">
              <img src="./icons/mc_overflow_horiz.svg" alt="More">
            </button>
          </div>
          <div class="mc-ls-center">
            <div id="mc-liveshape-list" class="mc-liveshape-settings-list"></div>
          </div>
        </div>

        
        <div id="mc-editpoints-panel">
          
          <div class="mc-ep-toolbar-left">
            <button id="mc-ep-btn-back" class="mc-ep-tool-btn" title="Kembali / Selesai">
              <img src="./icons/mc_back.svg" alt="Back">
            </button>
            <button id="mc-ep-btn-openclose" class="mc-ep-tool-btn" title="Buka/Tutup Garis Kontur">
              <img id="mc-ep-img-openclose" src="./icons/mc_path_close.svg" alt="Open/Close">
            </button>
            <button id="mc-ep-btn-curvetype" class="mc-ep-tool-btn" title="Tipe Kelengkungan Titik">
              <img id="mc-ep-img-curvetype" src="./icons/mc_vertex_curved.svg" alt="Curve Type">
            </button>
            <button id="mc-ep-btn-adddelpoint" class="mc-ep-tool-btn" title="Hapus / Tambah Titik">
              <img id="mc-ep-img-adddelpoint" src="./icons/mc_delete_point_filled.svg" alt="Add/Del Point">
            </button>
            <button id="mc-ep-btn-kf-toggle" class="mc-ep-tool-btn" title="Tambah/Hapus Keyframe" style="display:none;">
              <img id="mc-ep-img-kf" src="./icons/mc_add_keyframe.svg" alt="Keyframe">
            </button>
            <button id="mc-ep-btn-kf-curve" class="mc-ep-tool-btn" title="Kurva Easing Animasi" style="display:none;">
              <img src="./icons/mc_anim_curve.svg" alt="Easing">
            </button>
          </div>

          
          <div class="mc-ep-trackpad-col">
            <div id="mc-ep-trackpad" class="mc-ep-trackpad">
              <div class="mc-trackpad-guide mc-corner-nw"></div>
              <div class="mc-trackpad-guide mc-corner-ne"></div>
              <div class="mc-trackpad-guide mc-corner-sw"></div>
              <div class="mc-trackpad-guide mc-corner-se"></div>
              <div id="mc-ep-trackpad-hint" class="mc-ep-trackpad-hint">Geser di sini untuk memindahkan titik</div>
            </div>
            
            <div class="mc-ep-contour-nav">
              <button id="mc-ep-btn-prev-contour" class="mc-ep-contour-btn" title="Titik Sebelumnya">
                <img src="./icons/mc_prev_element.svg" alt="Prev">
              </button>
              <span id="mc-ep-contour-info" class="mc-ep-contour-info">Titik 1 / 4</span>
              <button id="mc-ep-btn-next-contour" class="mc-ep-contour-btn" title="Titik Berikutnya">
                <img src="./icons/mc_next_element.svg" alt="Next">
              </button>
            </div>
          </div>

          
          <div class="mc-ep-scroller-col">
            <div id="mc-ep-outline-scroller" class="mc-ep-scroller"></div>
          </div>
        </div>

        
        <div id="mc-drawing-panel">
          <div class="mc-drawing-body">
            <div class="mc-drawing-controls">
              <div class="mc-draw-row">
                <img src="./icons/mc_handdrawing_size.svg" class="mc-draw-icon" alt="Size">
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
            <div class="mc-drawing-tools-col">
              <button id="mc-draw-tool-pen" class="mc-draw-tool-btn active" title="Pena">
                <img src="./icons/mc_pen.svg" alt="Pen">
              </button>
              <button id="mc-draw-tool-brush" class="mc-draw-tool-btn" title="Kuas">
                <img src="./icons/mc_brush.svg" alt="Brush">
              </button>
              <button id="mc-draw-tool-fill" class="mc-draw-tool-btn" title="Isi">
                <img src="./icons/mc_fill.svg" alt="Fill">
              </button>
              <button id="mc-draw-tool-eraser" class="mc-draw-tool-btn" title="Penghapus">
                <img src="./icons/mc_eraser.svg" alt="Eraser">
              </button>
            </div>
          </div>
        </div>
          </div>
        </div>

        
        <div id="mc-animcurve-panel">
          <div class="mc-curve-rail-left">
            <button type="button" id="mc-curve-btn-back" class="mc-curve-rail-btn" title="Kembali">
              <img src="./icons/mc_back.svg" alt="Back">
            </button>
            <button type="button" id="mc-curve-btn-kf" class="mc-curve-rail-btn" title="Tambah / Hapus Keyframe">
              <img id="mc-curve-img-kf" src="./icons/mc_add_keyframe.svg" alt="Keyframe">
            </button>
            <button type="button" id="mc-curve-btn-reverse" class="mc-curve-rail-btn" title="Balik Kurva">
              <img src="./icons/mc_reverse.svg" alt="Reverse">
            </button>
            <div class="mc-curve-overflow-wrap">
              <button type="button" id="mc-curve-btn-overflow" class="mc-curve-rail-btn" title="Opsi Kurva">
                <img src="./icons/mc_overflow_horiz.svg" alt="More">
              </button>
              <div id="mc-curve-overflow-menu" class="mc-curve-overflow-menu" style="display:none;">
                <button type="button" class="mc-curve-menu-item" id="mc-curve-menu-copy">Salin Kurva</button>
                <button type="button" class="mc-curve-menu-item" id="mc-curve-menu-paste">Tempel Kurva</button>
                <button type="button" class="mc-curve-menu-item" id="mc-curve-menu-paste-all">Tempel Kurva ke Semua Keyframe</button>
              </div>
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
              <button type="button" id="mc-curve-btn-prev" class="mc-curve-nav-btn" title="Keyframe Sebelumnya">
                <img src="./icons/mc_prev_element.svg" alt="Prev">
              </button>
              <span id="mc-curve-label" class="mc-curve-label">LINEAR</span>
              <button type="button" id="mc-curve-btn-next" class="mc-curve-nav-btn" title="Keyframe Berikutnya">
                <img src="./icons/mc_next_element.svg" alt="Next">
              </button>
            </div>
          </div>

          <div class="mc-curve-rail-options">
            <button type="button" class="mc-curve-preset-btn active" data-idx="0" id="mc-curve-preset-0" title="Linear">
              <img src="./icons/mc_easing_linear.svg" alt="Curve 0">
            </button>
            <button type="button" class="mc-curve-preset-btn" data-idx="1" id="mc-curve-preset-1" title="Ease In">
              <img src="./icons/mc_easing_bezier_easein.svg" alt="Curve 1">
            </button>
            <button type="button" class="mc-curve-preset-btn" data-idx="2" id="mc-curve-preset-2" title="Ease Out">
              <img src="./icons/mc_easing_bezier_easeout.svg" alt="Curve 2">
            </button>
            <button type="button" class="mc-curve-preset-btn" data-idx="3" id="mc-curve-preset-3" title="Ease In & Out">
              <img src="./icons/mc_easing_bezier_easeinout.svg" alt="Curve 3">
            </button>
          </div>

          <div class="mc-curve-rail-categories">
            <div class="mc-curve-tab-holder">
              <button type="button" class="mc-curve-cat-btn active" data-cat="bezier" id="mc-curve-cat-bezier" title="Bezier">
                <img src="./icons/mc_easing_bezier_easeinout.svg" alt="Bezier">
              </button>
              <div class="mc-curve-cat-cue active"></div>
            </div>
            <div class="mc-curve-tab-holder">
              <button type="button" class="mc-curve-cat-btn" data-cat="bounce" id="mc-curve-cat-bounce" title="Bounce">
                <img src="./icons/mc_easing_bouncein.svg" alt="Bounce">
              </button>
              <div class="mc-curve-cat-cue"></div>
            </div>
            <div class="mc-curve-tab-holder">
              <button type="button" class="mc-curve-cat-btn" data-cat="steps" id="mc-curve-cat-steps" title="Steps">
                <img src="./icons/mc_easing_stairstep.svg" alt="Steps">
              </button>
              <div class="mc-curve-cat-cue"></div>
            </div>
            <div class="mc-curve-tab-holder">
              <button type="button" class="mc-curve-cat-btn" data-cat="custom" id="mc-curve-cat-custom" title="Custom / Oscillate">
                <img src="./icons/mc_easing_oscillate.svg" alt="Custom">
              </button>
              <div class="mc-curve-cat-cue"></div>
            </div>
          </div>
        </div>

        
        <div id="mc-add-popup">
          <div class="mc-add-main">
            <div class="mc-add-body">
              
              <nav class="mc-add-tabs">
                <button class="mc-add-tab-item active" data-tab="shape">
                  <img src="./icons/mc_add_object.svg" alt="Shape">
                  <span>Bentuk</span>
                </button>
                <button class="mc-add-tab-item" data-tab="media">
                  <img src="./icons/mc_add_imagevideo.svg" alt="Media">
                  <span>Media</span>
                </button>
                <button class="mc-add-tab-item" data-tab="audio">
                  <img src="./icons/mc_add_audio.svg" alt="Audio">
                  <span>Audio</span>
                </button>
                <button class="mc-add-tab-item" data-tab="object">
                  <img src="./icons/mc_add_object_element.svg" alt="Object">
                  <span>Objek</span>
                </button>
                <button class="mc-add-tab-item" data-tab="templates">
                  <img src="./icons/mc_add_templates.svg" alt="Templates">
                  <span>Template</span>
                </button>
              </nav>

              
              <div id="mc-add-content-area" class="mc-add-content">
                
              </div>
            </div>

            
            <aside class="mc-add-quickbar">
              <button id="mc-btn-quick-draw" class="mc-quick-item" title="Gambar Bebas">
                <img src="./icons/mc_add_freehanddrawing.svg" alt="Drawing">
                <span>Gambar</span>
              </button>
              <button id="mc-btn-quick-vector" class="mc-quick-item" title="Gambar Vektor">
                <img src="./icons/mc_add_vectordrawing.svg" alt="Vector">
                <span>Vektor</span>
              </button>
              <button id="mc-btn-quick-text" class="mc-quick-item" title="Teks">
                <img src="./icons/mc_add_text.svg" alt="Text">
                <span>Teks</span>
              </button>
              <button id="mc-btn-close-add" class="mc-quick-close" title="Tutup">
                <img src="./icons/mc_button_close_add.svg" alt="Close">
              </button>
            </aside>
          </div>
        </div>

        
        <div id="mc-text-popups-container">
          <div id="mc-text-popup-backdrop" class="mc-text-popup-backdrop" style="display:none"></div>

          
          <div id="mc-text-font-popup" class="mc-text-popup">
            <div class="mc-text-popup-connector" style="left:88px"></div>
            <div class="mc-text-minifont-list" id="mc-text-minifont-list"></div>
            <button type="button" id="mc-btn-view-all-fonts" class="mc-font-view-all-btn">
              <img src="./icons/mc_media_addpopup_view_all.svg" alt="All">
              <span>Lihat Semua Fon</span>
            </button>
          </div>

          
          <div id="mc-text-size-popup" class="mc-text-popup">
            <div class="mc-text-popup-connector" style="left:210px"></div>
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
            <div class="mc-text-popup-connector" style="left:265px"></div>
            <div class="mc-text-spacing-content">
              <div class="mc-text-spacing-row">
                <div class="mc-text-spacing-header">
                  <span>Spasi Huruf (Tracking)</span>
                  <b id="mc-letter-spacing-val">0.00 em</b>
                </div>
                <input type="range" id="mc-letter-spacing-slider" class="mc-text-range-slider" min="-0.5" max="1.0" step="0.01" value="0">
              </div>
              <div class="mc-text-spacing-row">
                <div class="mc-text-spacing-header">
                  <span>Spasi Baris (Leading)</span>
                  <b id="mc-line-spacing-val">1.00×</b>
                </div>
                <input type="range" id="mc-line-spacing-slider" class="mc-text-range-slider" min="0.5" max="3.0" step="0.05" value="1">
              </div>
              <button type="button" id="mc-btn-spacing-reset" class="mc-text-spacing-reset-btn">Reset Spasi</button>
            </div>
          </div>

          
          <div id="mc-text-color-popup" class="mc-text-popup">
            <div class="mc-text-popup-connector" style="left:308px"></div>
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
        </div>

        
        <div id="mc-font-browser-modal">
          <div class="mc-fb-topbar">
            <button type="button" id="mc-btn-fb-back" class="mc-fb-back-btn">
              <img src="./icons/mc_back.svg" alt="Back">
            </button>
            <span class="mc-fb-title">Semua Fon</span>
            <div class="mc-fb-search-wrap">
              <img src="./icons/mc_visibility.svg" class="mc-fb-search-icon" alt="Search">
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
        </div>
      </section>`;
}
