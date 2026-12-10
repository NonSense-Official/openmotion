import { mcInternal } from './ui-store.js';
import { renderAddShapes } from './mobile-add-popup.js';
import { initDockSystem } from './mobile-dock.js';
import { getMobileOverlaysHtml } from './mobile-dom-overlays.js';
import { initAnimationCurveEditor } from './curve-editor.js';

  function setupDom() {
    const isProyek = /\/proyek\/([A-Za-z0-9_-]{8,64})/.test(location.pathname);
    let root = document.getElementById("mc-mobile-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "mc-mobile-root";
      root.style.display = isProyek ? "flex" : "none";
      document.body.appendChild(root);
    } else {
      root.style.display = isProyek ? "flex" : "none";
    }

    root.innerHTML = `
      
      <header id="mc-top-container">
        
        <div id="mc-navbar-default">
          <button id="mc-btn-exit" class="mc-icon-btn" title="Keluar ke Proyek">
            <img src="./icons/mc_exitproject.svg" alt="Exit">
          </button>
          <button id="mc-btn-group-up" class="mc-icon-btn" style="display:none" title="Keluar dari Grup">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <input type="text" id="mc-project-title" class="mc-project-title-input" value="Proyek Baru" placeholder="Nama Proyek">
          <div id="mc-nav-timecode" class="mc-nav-time-chip" title="Ketuk untuk tambah/hapus penanda (bookmark)">
            <span id="mc-nav-time">00:00.00</span>
            <span id="mc-nav-fps">30 FPS</span>
          </div>
          <button id="mc-btn-settings" class="mc-icon-btn" title="Setelan Proyek">
            <img src="./icons/mc_settings.svg" alt="Settings">
          </button>
          <button id="mc-btn-share" class="mc-icon-btn" title="Ekspor Video">
            <img src="./icons/mc_share_alt.svg" alt="Share">
          </button>
        </div>

        
        <div id="mc-navbar-element">
          <button id="mc-btn-elem-back" class="mc-icon-btn" title="Kembali">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <input type="text" id="mc-elem-title" class="mc-project-title-input" value="Layer" placeholder="Nama Layer">
          <button id="mc-btn-elem-parent" class="mc-icon-btn" title="Parenting Layer">
            <img src="./icons/mc_layer_parent.svg" alt="Parent">
          </button>
          <button id="mc-btn-elem-delete" class="mc-icon-btn" title="Hapus Layer">
            <img src="./icons/mc_delete.svg" alt="Delete">
          </button>
          <button id="mc-btn-elem-overflow" class="mc-icon-btn" title="Opsi Layer">
            <img src="./icons/mc_more_vert.svg" alt="More">
          </button>
        </div>

        
        <div id="mc-navbar-setting" style="display:none;">
          <button id="mc-btn-setting-back" class="mc-icon-btn" title="Kembali">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <span id="mc-setting-title" class="mc-actionbar-title">Pengaturan</span>
          <button id="mc-btn-setting-overflow" class="mc-icon-btn" title="Opsi" style="display:none;">
            <img src="./icons/mc_more_vert.svg" alt="More">
          </button>
        </div>

        
        <div id="mc-navbar-select">
          
          <button id="mc-btn-sel-cancel" class="mc-icon-btn mc-sel-cancel-btn" title="Batal Multi-Pilih">
            <img src="./icons/mc_cancel.svg" alt="Cancel">
          </button>

          
          <div id="mc-sel-normal-holder">
            <span id="mc-select-count">1 layer terpilih</span>
            
            <button id="mc-btn-sel-group" class="mc-icon-btn" title="Gabungkan ke Grup">
              <img src="./icons/mc_groupelements.svg" alt="Group">
            </button>
            
            <button id="mc-btn-sel-mask" class="mc-icon-btn" title="Grup + Masking">
              <img src="./icons/mc_masking_group.svg" alt="Mask">
            </button>
            
            <button id="mc-btn-sel-exclude" class="mc-icon-btn" title="Grup + Exclude">
              <img src="./icons/mc_exclude_group.svg" alt="Exclude">
            </button>
            
            <button id="mc-btn-sel-del" class="mc-icon-btn" title="Hapus Terpilih">
              <img src="./icons/mc_delete.svg" alt="Delete">
            </button>
            
            <button id="mc-btn-sel-align-toggle" class="mc-icon-btn" title="Alignment Layar">
              <img src="./icons/mc_multiselect_cue.svg" alt="Align">
            </button>
          </div>

          
          <div id="mc-sel-screen-align-holder" style="display:none;">
            
            <button id="mc-btn-sel-align-back" class="mc-icon-btn mc-sel-align-back" title="Kembali">
              <img src="./icons/mc_multiselect_cue.svg" alt="Back" style="transform:rotate(180deg);">
            </button>
            <button id="mc-btn-align-left-screen" class="mc-icon-btn" title="Rata Kiri Layar" data-align="left-screen">
              <img src="./icons/mc_align_left_screen.svg" alt="Align Left">
            </button>
            <button id="mc-btn-align-center-h-screen" class="mc-icon-btn" title="Tengah Horizontal Layar" data-align="center-h-screen">
              <img src="./icons/mc_align_centerhorizontally_screen.svg" alt="Center H">
            </button>
            <button id="mc-btn-align-right-screen" class="mc-icon-btn" title="Rata Kanan Layar" data-align="right-screen">
              <img src="./icons/mc_align_right_screen.svg" alt="Align Right">
            </button>
            <button id="mc-btn-align-top-screen" class="mc-icon-btn" title="Rata Atas Layar" data-align="top-screen">
              <img src="./icons/mc_align_top_screen.svg" alt="Align Top">
            </button>
            <button id="mc-btn-align-center-v-screen" class="mc-icon-btn" title="Tengah Vertikal Layar" data-align="center-v-screen">
              <img src="./icons/mc_align_centervertically_screen.svg" alt="Center V">
            </button>
            <button id="mc-btn-align-bottom-screen" class="mc-icon-btn" title="Rata Bawah Layar" data-align="bottom-screen">
              <img src="./icons/mc_align_bottom_screen.svg" alt="Align Bottom">
            </button>
            <button id="mc-btn-align-distrib-v-screen" class="mc-icon-btn" title="Distribusi Vertikal" data-align="distribute-v-screen">
              <img src="./icons/mc_align_distribute_vertically_screen.svg" alt="Distribute V">
            </button>
            <button id="mc-btn-align-distrib-h-screen" class="mc-icon-btn" title="Distribusi Horizontal" data-align="distribute-h-screen">
              <img src="./icons/mc_align_distribute_horizontally_screen.svg" alt="Distribute H">
            </button>
          </div>
        </div>

        
        <div id="mc-navbar-liveshape">
          <button id="mc-btn-liveshape-back" class="mc-icon-btn" title="Kembali">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <span id="mc-liveshape-title" class="mc-actionbar-title">Edit Bentuk</span>
          <button id="mc-btn-liveshape-aspect" class="mc-icon-btn active" title="Kunci Rasio Aspek">
            <img id="mc-img-liveshape-aspect" src="./icons/mc_shape_aspect_lock.svg" alt="Aspect Ratio">
          </button>
          <button id="mc-btn-liveshape-center" class="mc-icon-btn active" title="Ubah Ukuran dari Tengah">
            <img id="mc-img-liveshape-center" src="./icons/mc_shape_size_from_center.svg" alt="From Center">
          </button>
        </div>

        
        <div id="mc-navbar-editpoints">
          <button id="mc-btn-editpoints-back" class="mc-icon-btn" title="Kembali / Selesai">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <span id="mc-editpoints-title" class="mc-actionbar-title">Edit Poin</span>
          <button id="mc-btn-editpoints-prev" class="mc-icon-btn" title="Kontur Sebelumnya" style="display:none;">
            <img src="./icons/mc_prev_element.svg" alt="Prev">
          </button>
          <button id="mc-btn-editpoints-next" class="mc-icon-btn" title="Kontur Berikutnya" style="display:none;">
            <img src="./icons/mc_next_element.svg" alt="Next">
          </button>
          <div class="mc-actionbar-segmented">
            <button id="mc-btn-mode-keyframes" class="mc-seg-btn" title="Animasi Titik">
              <img src="./icons/mc_keyframe_add_hollow.svg" alt="Keyframe Mode">
            </button>
            <button id="mc-btn-mode-points" class="mc-seg-btn active" title="Edit Titik">
              <img src="./icons/mc_point_add.svg" alt="Point Mode">
            </button>
          </div>
        </div>

        
        <div id="mc-navbar-drawing">
          <button id="mc-btn-drawing-back" class="mc-icon-btn" title="Kembali / Selesai">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <span id="mc-drawing-title" class="mc-actionbar-title">Gambar Bebas</span>
          <div class="mc-drawing-actionbar-tools">
            <button id="mc-btn-draw-undo" class="mc-icon-btn" title="Urungkan">
              <img src="./icons/mc_edit_undo.svg" alt="Undo">
            </button>
            <button id="mc-btn-draw-redo" class="mc-icon-btn" title="Ulangi">
              <img src="./icons/mc_edit_redo.svg" alt="Redo">
            </button>
            <button id="mc-btn-draw-done" class="mc-icon-btn active" title="Selesai">
              <img src="./icons/mc_selected_layer_checkmark.svg" alt="Done">
            </button>
          </div>
        </div>

        
        <div id="mc-navbar-textedit">
          <button id="mc-btn-text-align" class="mc-textstyle-btn mc-textstyle-btn-icon" title="Perataan Teks">
            <img id="mc-img-text-align" src="./icons/mc_textalign_center.svg" alt="Align">
          </button>
          <button id="mc-btn-text-font" class="mc-textstyle-btn mc-textstyle-btn-spinner" title="Pilihan Fon">
            <span id="mc-text-font-label">Roboto</span>
            <img src="./icons/mc_dropdown_indicator_solid.svg" class="mc-text-dropdown-arrow" alt="▼">
          </button>
          <button id="mc-btn-text-size" class="mc-textstyle-btn mc-textstyle-btn-spinner mc-textstyle-btn-size" title="Ukuran Fon">
            <span id="mc-text-size-label">28 pt</span>
            <img src="./icons/mc_dropdown_indicator_solid.svg" class="mc-text-dropdown-arrow" alt="▼">
          </button>
          <button id="mc-btn-text-spacing" class="mc-textstyle-btn mc-textstyle-btn-icon" title="Spasi Huruf & Baris">
            <img src="./icons/mc_text_spacing.svg" alt="Spacing">
          </button>
          <button id="mc-btn-text-color" class="mc-textstyle-btn mc-textstyle-btn-color" title="Warna Teks">
            <span id="mc-text-color-swatch" class="mc-text-color-swatch-circle"></span>
          </button>
          <button id="mc-btn-text-ok" class="mc-icon-btn mc-text-ok-btn" title="Selesai">
            <img src="./icons/mc_ok_accept_checkmark.svg" alt="OK">
          </button>
        </div>
      </header>

      
      <main id="mc-preview-stage">
        <div id="mc-canvas-wrapper">
          
        </div>

        <div id="mc-canvas-camera-pill" class="mc-canvas-camera-pill" style="display:none;" title="Tampilan Kamera Aktif (Klik untuk ubah)">
          <img src="./icons/mc_camera_outline.svg" alt="Camera">
          <span>Kamera</span>
        </div>

        
        <aside id="mc-viewmode-bar" style="display:none;">
          <button id="mc-btn-vm-pixel" class="mc-viewmode-btn" title="Pratinjau Piksel">
            <img src="./icons/mc_media_addpopup_view_all.svg" alt="Pixel">
          </button>
          <button id="mc-btn-vm-grid" class="mc-viewmode-btn" title="Kisi / Grid">
            <img src="./icons/mc_preview_mode_grid_off.svg" alt="Grid">
          </button>
          <button id="mc-btn-vm-camera" class="mc-viewmode-btn" title="Tampilan Kamera Aktif">
            <img src="./icons/mc_preview_mode_camera_off.svg" alt="Camera View">
          </button>
          <div id="mc-canvas-zoom-holder">
            <button id="mc-btn-vm-zoom-in" class="mc-vm-zoom-btn" title="Perbesar Kanvas">
              <img src="./icons/mc_viewmode_zoom_in.svg" alt="+">
            </button>
            <span id="mc-vm-zoom-text">100%</span>
            <button id="mc-btn-vm-zoom-out" class="mc-vm-zoom-btn" title="Perkecil Kanvas">
              <img src="./icons/mc_viewmode_zoom_out.svg" alt="-">
            </button>
          </div>
        </aside>
      </main>

      
      <nav id="mc-playbar">
        <button id="mc-btn-undo" class="mc-playbar-btn" title="Urungkan">
          <img src="./icons/mc_edit_undo.svg" alt="Undo">
        </button>
        <button id="mc-btn-redo" class="mc-playbar-btn" title="Ulangi">
          <img src="./icons/mc_edit_redo.svg" alt="Redo">
        </button>
        <button id="mc-btn-prevframe" class="mc-playbar-btn" title="Lompat Keyframe / Bookmark Sebelumnya">
          <img src="./icons/mc_edit_prevframe.svg" alt="Prev Frame">
        </button>
        <button id="mc-btn-play" class="mc-playbar-btn" title="Putar">
          <img id="mc-play-icon" src="./icons/mc_play.svg" alt="Play">
        </button>
        <button id="mc-btn-nextframe" class="mc-playbar-btn" title="Lompat Keyframe / Bookmark Berikutnya">
          <img src="./icons/mc_edit_nextframe.svg" alt="Next Frame">
        </button>
        <button id="mc-btn-copypaste" class="mc-playbar-btn" title="Salin / Tempel Layer">
          <img src="./icons/mc_layer_copy_paste_menu.svg" alt="Copy Paste">
        </button>
        <button id="mc-btn-bookmark" class="mc-playbar-btn" title="Tandai Waktu (Bookmark)">
          <img src="./icons/mc_bookmark_add.svg" alt="Bookmark">
        </button>
        <button id="mc-btn-previewmode" class="mc-playbar-btn" title="Panel Tampilan Pratinjau (ViewMode)">
          <img id="mc-previewmode-icon" src="./icons/mc_viewmode_panel_open.svg" alt="ViewMode">
        </button>

        
        <canvas id="mc-level-meter-view" class="mc-level-meter-canvas" width="600" height="4"></canvas>

        
        <div id="mc-infobar-overlay">
          <div class="mc-info-pill" id="mc-infobar-time-pill" title="Ketuk waktu untuk tambah/hapus penanda (bookmark)">
            <img src="./icons/mc_keyframe_pos.svg" alt="Time">
            <span id="mc-info-time">00:00.00</span>
          </div>
          <div class="mc-info-pill">
            <img src="./icons/mc_keyframe_sign.svg" alt="Offset">
            <span id="mc-info-offset">+0.00s</span>
          </div>
        </div>
      </nav>

      
      <section id="mc-bottom-container">
        
        <div id="mc-timeline-view">
          
          <div id="mc-timeline-mount" style="flex:1;min-height:0;position:relative;"></div>

          
          <button id="mc-timeline-overflow-btn" title="Menu Timeline">
            <img src="./icons/mc_more_vert.svg" alt="Menu">
          </button>

          
          <button id="mc-fab-add" title="Tambah Layer">
            <img src="./icons/mc_add_layer_button.svg" alt="Add Layer">
          </button>

          
          <div id="mc-select-bottom-bar" class="mc-select-bottom-bar" style="display:none;">
            <div class="mc-sel-bottom-left">
              <button id="mc-btn-multi-trim-left" class="mc-sel-bottom-btn" title="Potong Kiri (Multi)">
                <img src="./icons/mc_trimleft.svg" alt="Trim Left">
              </button>
              <button id="mc-btn-multi-split" class="mc-sel-bottom-btn" title="Bagi di Playhead (Multi)">
                <img src="./icons/mc_split.svg" alt="Split">
              </button>
              <button id="mc-btn-multi-trim-right" class="mc-sel-bottom-btn" title="Potong Kanan (Multi)">
                <img src="./icons/mc_trimright.svg" alt="Trim Right">
              </button>
            </div>
            <div class="mc-sel-bottom-right">
              <button id="mc-btn-align-left-tl" class="mc-sel-bottom-btn" title="Rata Kiri Timeline">
                <img src="./icons/mc_align_left_timeline.svg" alt="Align Left Timeline">
              </button>
              <button id="mc-btn-align-distrib-tl" class="mc-sel-bottom-btn" title="Distribusi Timeline">
                <img src="./icons/mc_align_distribute_timeline.svg" alt="Distribute Timeline">
              </button>
              <button id="mc-btn-align-right-tl" class="mc-sel-bottom-btn" title="Rata Kanan Timeline">
                <img src="./icons/mc_align_right_timeline.svg" alt="Align Right Timeline">
              </button>
            </div>
          </div>
        </div>

        
        <div id="mc-dock-splitter" class="mc-dock-splitter" title="Geser untuk mengubah ukuran panel">
          <div id="mc-dock-splitter-handle" class="mc-dock-splitter-handle"></div>
        </div>

        
        <div id="mc-dock-inspector" class="mc-dock-inspector">
          
          <div class="mc-dock-header">
            <div class="mc-dock-tabs">
              <div id="mc-dock-tab-inspector" class="mc-dock-tab active">
                <img src="./icons/mc_effects.svg" alt="Inspector">
                <span id="mc-dock-tab-title">Inspector</span>
              </div>
              <div id="mc-dock-subpanel-badge" class="mc-dock-badge" style="display:none;"></div>
            </div>
            <div class="mc-dock-actions">
              <button type="button" id="mc-dock-btn-back" class="mc-dock-btn" title="Kembali ke menu utama" style="display:none;">
                <img src="./icons/mc_back.svg" alt="Back" style="width:12px;height:12px;filter:invert(1);">
                <span>Kembali</span>
              </button>
              <button type="button" id="mc-dock-btn-close" class="mc-dock-btn" title="Tutup / Lepas Pilihan Layer" style="display:none;">
                <span style="font-size:14px;line-height:1;">&times;</span>
              </button>
            </div>
          </div>

      ${getMobileOverlaysHtml()}
    `;

    const view = document.getElementById("view");
    const debugCanvas = document.getElementById("debugCanvas");
    const canvasWrap = document.getElementById("mc-canvas-wrapper");
    if (view && canvasWrap) {
      canvasWrap.appendChild(view);
    }
    if (debugCanvas && canvasWrap) {
      canvasWrap.appendChild(debugCanvas);
    }

    const tlWrap = document.getElementById("timeline-wrap");
    const tlMount = document.getElementById("mc-timeline-mount");
    if (tlWrap && tlMount) {
      tlMount.appendChild(tlWrap);
      tlWrap.style.height = "100%";
      tlWrap.style.borderRadius = "0";
      tlWrap.style.border = "0";

      const tlCap = document.getElementById("tl-cap");
      if (tlCap && !document.getElementById("tl-cap-badge")) {
        const badge = document.createElement("div");
        badge.id = "tl-cap-badge";
        badge.className = "tl-cap-badge";
        badge.textContent = "00:00.00";
        badge.title = "Ketuk untuk tambah/hapus penanda (bookmark)";
        badge.addEventListener("click", (e) => {
          e.stopPropagation();
          if (mcInternal && mcInternal.toggleBookmark) mcInternal.toggleBookmark();
          else if (mcInternal && mcInternal.addBookmark) mcInternal.addBookmark(mcInternal.playheadTimeMs);
        });
        tlCap.appendChild(badge);
      }
    }

    if (mcInternal && mcInternal.fitCanvas) setTimeout(() => mcInternal.fitCanvas(), 50);
    if (typeof initAnimationCurveEditor === "function") initAnimationCurveEditor();
    window.addEventListener("resize", () => {
      if (mcInternal && mcInternal.fitCanvas) mcInternal.fitCanvas();
    });

    renderAddShapes();
    initDockSystem();

    setTimeout(() => {
      console.log("MC_DEBUG_LAYOUT:", JSON.stringify({
        innerWidth: window.innerWidth,
        rootWidth: root.offsetWidth,
        topWidth: document.getElementById("mc-top-container")?.offsetWidth,
        navWidth: document.getElementById("mc-navbar-default")?.offsetWidth,
        titleWidth: document.getElementById("mc-project-title")?.offsetWidth,
        playbarWidth: document.getElementById("mc-playbar")?.offsetWidth,
        bottomWidth: document.getElementById("mc-bottom-container")?.offsetWidth
      }));
    }, 100);
  }

export { setupDom };
