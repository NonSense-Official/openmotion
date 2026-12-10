import { I } from './ui-store.js';
import { renderAddShapes } from './mobile-add-popup.js';
import { initDockSystem } from './mobile-dock.js';
import { getMobileOverlaysHtml } from './mobile-dom-overlays.js';
import { initAnimationCurveEditor } from './curve-editor.js';

  function setupDom() {
    const isProyek = /\/proyek\/([A-Za-z0-9_-]{8,64})/.test(location.pathname);
    let root = document.getElementById("am-mobile-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "am-mobile-root";
      root.style.display = isProyek ? "flex" : "none";
      document.body.appendChild(root);
    } else {
      root.style.display = isProyek ? "flex" : "none";
    }

    root.innerHTML = `
      <!-- ── Top Header ── -->
      <header id="am-top-container">
        <!-- Default State: activity_edit_navbar.xml -->
        <div id="am-navbar-default">
          <button id="am-btn-exit" class="am-icon-btn" title="Keluar ke Proyek">
            <img src="./icons/ic_exitproject.svg" alt="Exit">
          </button>
          <button id="am-btn-group-up" class="am-icon-btn" style="display:none" title="Keluar dari Grup">
            <img src="./icons/ac_ic_back.svg" alt="Back">
          </button>
          <input type="text" id="am-project-title" class="am-project-title-input" value="Proyek Baru" placeholder="Nama Proyek">
          <div id="am-nav-timecode" class="am-nav-time-chip" title="Ketuk untuk tambah/hapus penanda (bookmark)">
            <span id="am-nav-time">00:00.00</span>
            <span id="am-nav-fps">30 FPS</span>
          </div>
          <button id="am-btn-settings" class="am-icon-btn" title="Setelan Proyek">
            <img src="./icons/ac_ic_settings.svg" alt="Settings">
          </button>
          <button id="am-btn-share" class="am-icon-btn" title="Ekspor Video">
            <img src="./icons/ac_ic_share.svg" alt="Share">
          </button>
        </div>

        <!-- Selected Element State: fragment_element_actionbar.xml -->
        <div id="am-navbar-element">
          <button id="am-btn-elem-back" class="am-icon-btn" title="Kembali">
            <img src="./icons/ac_ic_back.svg" alt="Back">
          </button>
          <input type="text" id="am-elem-title" class="am-project-title-input" value="Layer" placeholder="Nama Layer">
          <button id="am-btn-elem-parent" class="am-icon-btn" title="Parenting Layer">
            <img src="./icons/ic_layer_parent.svg" alt="Parent">
          </button>
          <button id="am-btn-elem-delete" class="am-icon-btn" title="Hapus Layer">
            <img src="./icons/ac_ic_delete.svg" alt="Delete">
          </button>
          <button id="am-btn-elem-overflow" class="am-icon-btn" title="Opsi Layer">
            <img src="./icons/ic_more_vert_white_24dp.svg" alt="More">
          </button>
        </div>

        <!-- Subpanel Setting Action Bar: fragment_setting_actionbar.xml -->
        <div id="am-navbar-setting" style="display:none;">
          <button id="am-btn-setting-back" class="am-icon-btn" title="Kembali">
            <img src="./icons/ac_ic_back.svg" alt="Back">
          </button>
          <span id="am-setting-title" class="am-actionbar-title">Pengaturan</span>
          <button id="am-btn-setting-overflow" class="am-icon-btn" title="Opsi" style="display:none;">
            <img src="./icons/ic_more_vert_white_24dp.svg" alt="More">
          </button>
        </div>

        <!-- Multi-Select State: activity_edit_selectbar.xml -->
        <div id="am-navbar-select">
          <!-- cancelSelectMode -->
          <button id="am-btn-sel-cancel" class="am-icon-btn am-sel-cancel-btn" title="Batal Multi-Pilih">
            <img src="./icons/ac_ic_cancel.svg" alt="Cancel">
          </button>

          <!-- normalMultiHolder -->
          <div id="am-sel-normal-holder">
            <span id="am-select-count">1 layer terpilih</span>
            <!-- buttonGroupSelected -->
            <button id="am-btn-sel-group" class="am-icon-btn" title="Gabungkan ke Grup">
              <img src="./icons/ac_ic_groupelements.svg" alt="Group">
            </button>
            <!-- buttonGroupAndMask -->
            <button id="am-btn-sel-mask" class="am-icon-btn" title="Grup + Masking">
              <img src="./icons/ic_masking_group_bl.svg" alt="Mask">
            </button>
            <!-- buttonGroupAndExclude -->
            <button id="am-btn-sel-exclude" class="am-icon-btn" title="Grup + Exclude">
              <img src="./icons/ic_exclude_group_bl.svg" alt="Exclude">
            </button>
            <!-- buttonDeleteSelected -->
            <button id="am-btn-sel-del" class="am-icon-btn" title="Hapus Terpilih">
              <img src="./icons/ac_ic_delete.svg" alt="Delete">
            </button>
            <!-- buttonRightCue: toggle ke screenAlignHolder -->
            <button id="am-btn-sel-align-toggle" class="am-icon-btn" title="Alignment Layar">
              <img src="./icons/ic_multiselect_cue.svg" alt="Align">
            </button>
          </div>

          <!-- screenAlignHolder (awalnya hidden, toggle via buttonRightCue) -->
          <div id="am-sel-screen-align-holder" style="display:none;">
            <!-- buttonLeftCue: kembali ke normalMultiHolder -->
            <button id="am-btn-sel-align-back" class="am-icon-btn am-sel-align-back" title="Kembali">
              <img src="./icons/ic_multiselect_cue.svg" alt="Back" style="transform:rotate(180deg);">
            </button>
            <button id="am-btn-align-left-screen" class="am-icon-btn" title="Rata Kiri Layar" data-align="left-screen">
              <img src="./icons/ic_align_left_screen_bl.svg" alt="Align Left">
            </button>
            <button id="am-btn-align-center-h-screen" class="am-icon-btn" title="Tengah Horizontal Layar" data-align="center-h-screen">
              <img src="./icons/ic_align_centerhorizontally_screen_bl.svg" alt="Center H">
            </button>
            <button id="am-btn-align-right-screen" class="am-icon-btn" title="Rata Kanan Layar" data-align="right-screen">
              <img src="./icons/ic_align_right_screen_bl.svg" alt="Align Right">
            </button>
            <button id="am-btn-align-top-screen" class="am-icon-btn" title="Rata Atas Layar" data-align="top-screen">
              <img src="./icons/ic_align_top_screen_bl.svg" alt="Align Top">
            </button>
            <button id="am-btn-align-center-v-screen" class="am-icon-btn" title="Tengah Vertikal Layar" data-align="center-v-screen">
              <img src="./icons/ic_align_centervertically_screen_bl.svg" alt="Center V">
            </button>
            <button id="am-btn-align-bottom-screen" class="am-icon-btn" title="Rata Bawah Layar" data-align="bottom-screen">
              <img src="./icons/ic_align_bottom_screen_bl.svg" alt="Align Bottom">
            </button>
            <button id="am-btn-align-distrib-v-screen" class="am-icon-btn" title="Distribusi Vertikal" data-align="distribute-v-screen">
              <img src="./icons/ic_align_distribute_vertically_screen_bl.svg" alt="Distribute V">
            </button>
            <button id="am-btn-align-distrib-h-screen" class="am-icon-btn" title="Distribusi Horizontal" data-align="distribute-h-screen">
              <img src="./icons/ic_align_distribute_horizontally_screen_bl.svg" alt="Distribute H">
            </button>
          </div>
        </div>

        <!-- Live Shape Action Bar: fragment_liveshape_actionbar.xml -->
        <div id="am-navbar-liveshape">
          <button id="am-btn-liveshape-back" class="am-icon-btn" title="Kembali">
            <img src="./icons/ac_ic_back.svg" alt="Back">
          </button>
          <span id="am-liveshape-title" class="am-actionbar-title">Edit Bentuk</span>
          <button id="am-btn-liveshape-aspect" class="am-icon-btn active" title="Kunci Rasio Aspek">
            <img id="am-img-liveshape-aspect" src="./icons/ic_shape_aspect_lock.svg" alt="Aspect Ratio">
          </button>
          <button id="am-btn-liveshape-center" class="am-icon-btn active" title="Ubah Ukuran dari Tengah">
            <img id="am-img-liveshape-center" src="./icons/ic_shape_size_from_center.svg" alt="From Center">
          </button>
        </div>

        <!-- Edit Points Action Bar: fragment_edit_points_actionbar.xml -->
        <div id="am-navbar-editpoints">
          <button id="am-btn-editpoints-back" class="am-icon-btn" title="Kembali / Selesai">
            <img src="./icons/ac_ic_back.svg" alt="Back">
          </button>
          <span id="am-editpoints-title" class="am-actionbar-title">Edit Poin</span>
          <button id="am-btn-editpoints-prev" class="am-icon-btn" title="Kontur Sebelumnya" style="display:none;">
            <img src="./icons/ic_prev_element.svg" alt="Prev">
          </button>
          <button id="am-btn-editpoints-next" class="am-icon-btn" title="Kontur Berikutnya" style="display:none;">
            <img src="./icons/ic_next_element.svg" alt="Next">
          </button>
          <div class="am-actionbar-segmented">
            <button id="am-btn-mode-keyframes" class="am-seg-btn" title="Animasi Titik">
              <img src="./icons/ic_keyframe_add_hollow.svg" alt="Keyframe Mode">
            </button>
            <button id="am-btn-mode-points" class="am-seg-btn active" title="Edit Titik">
              <img src="./icons/ic_point_add.svg" alt="Point Mode">
            </button>
          </div>
        </div>

        <!-- Drawing Action Bar: fragment_drawing_actionbar.xml -->
        <div id="am-navbar-drawing">
          <button id="am-btn-drawing-back" class="am-icon-btn" title="Kembali / Selesai">
            <img src="./icons/ac_ic_back.svg" alt="Back">
          </button>
          <span id="am-drawing-title" class="am-actionbar-title">Gambar Bebas</span>
          <div class="am-drawing-actionbar-tools">
            <button id="am-btn-draw-undo" class="am-icon-btn" title="Urungkan">
              <img src="./icons/ic_edit_undo.svg" alt="Undo">
            </button>
            <button id="am-btn-draw-redo" class="am-icon-btn" title="Ulangi">
              <img src="./icons/ic_edit_redo.svg" alt="Redo">
            </button>
            <button id="am-btn-draw-done" class="am-icon-btn active" title="Selesai">
              <img src="./icons/ic_selected_layer_checkmark.svg" alt="Done">
            </button>
          </div>
        </div>

        <!-- Text Edit Action Bar: edit_text_actionbar.xml -->
        <div id="am-navbar-textedit">
          <button id="am-btn-text-align" class="am-textstyle-btn am-textstyle-btn-icon" title="Perataan Teks">
            <img id="am-img-text-align" src="./icons/ac_ic_textalign_center.svg" alt="Align">
          </button>
          <button id="am-btn-text-font" class="am-textstyle-btn am-textstyle-btn-spinner" title="Pilihan Fon">
            <span id="am-text-font-label">Roboto</span>
            <img src="./icons/ac_dropdown_indicator_solid.svg" class="am-text-dropdown-arrow" alt="▼">
          </button>
          <button id="am-btn-text-size" class="am-textstyle-btn am-textstyle-btn-spinner am-textstyle-btn-size" title="Ukuran Fon">
            <span id="am-text-size-label">28 pt</span>
            <img src="./icons/ac_dropdown_indicator_solid.svg" class="am-text-dropdown-arrow" alt="▼">
          </button>
          <button id="am-btn-text-spacing" class="am-textstyle-btn am-textstyle-btn-icon" title="Spasi Huruf & Baris">
            <img src="./icons/ac_ic_text_spacing.svg" alt="Spacing">
          </button>
          <button id="am-btn-text-color" class="am-textstyle-btn am-textstyle-btn-color" title="Warna Teks">
            <span id="am-text-color-swatch" class="am-text-color-swatch-circle"></span>
          </button>
          <button id="am-btn-text-ok" class="am-icon-btn am-text-ok-btn" title="Selesai">
            <img src="./icons/ac_ic_ok_accept_checkmark.svg" alt="OK">
          </button>
        </div>
      </header>

      <!-- ── Preview Stage ── -->
      <main id="am-preview-stage">
        <div id="am-canvas-wrapper">
          <!-- Canvases will be reparented here -->
        </div>

        <div id="am-canvas-camera-pill" class="am-canvas-camera-pill" style="display:none;" title="Tampilan Kamera Aktif (Klik untuk ubah)">
          <img src="./icons/ic_camera_outline.svg" alt="Camera">
          <span>Kamera</span>
        </div>

        <!-- ViewMode Right Sidebar (viewmodeHolder: activity_edit.xml) -->
        <aside id="am-viewmode-bar" style="display:none;">
          <button id="am-btn-vm-pixel" class="am-viewmode-btn" title="Pratinjau Piksel">
            <img src="./icons/ac_media_addpopup_view_all.svg" alt="Pixel">
          </button>
          <button id="am-btn-vm-grid" class="am-viewmode-btn" title="Kisi / Grid">
            <img src="./icons/ic_preview_mode_grid_off.svg" alt="Grid">
          </button>
          <button id="am-btn-vm-camera" class="am-viewmode-btn" title="Tampilan Kamera Aktif">
            <img src="./icons/ic_preview_mode_camera_off.svg" alt="Camera View">
          </button>
          <div id="am-canvas-zoom-holder">
            <button id="am-btn-vm-zoom-in" class="am-vm-zoom-btn" title="Perbesar Kanvas">
              <img src="./icons/ic_viewmode_zoom_in.svg" alt="+">
            </button>
            <span id="am-vm-zoom-text">100%</span>
            <button id="am-btn-vm-zoom-out" class="am-vm-zoom-btn" title="Perkecil Kanvas">
              <img src="./icons/ic_viewmode_zoom_out.svg" alt="-">
            </button>
          </div>
        </aside>
      </main>

      <!-- ── Play Bar (activity_edit_playbar.xml) ── -->
      <nav id="am-playbar">
        <button id="am-btn-undo" class="am-playbar-btn" title="Urungkan">
          <img src="./icons/ic_edit_undo.svg" alt="Undo">
        </button>
        <button id="am-btn-redo" class="am-playbar-btn" title="Ulangi">
          <img src="./icons/ic_edit_redo.svg" alt="Redo">
        </button>
        <button id="am-btn-prevframe" class="am-playbar-btn" title="Lompat Keyframe / Bookmark Sebelumnya">
          <img src="./icons/ic_edit_prevframe.svg" alt="Prev Frame">
        </button>
        <button id="am-btn-play" class="am-playbar-btn" title="Putar">
          <img id="am-play-icon" src="./icons/ac_ic_play.svg" alt="Play">
        </button>
        <button id="am-btn-nextframe" class="am-playbar-btn" title="Lompat Keyframe / Bookmark Berikutnya">
          <img src="./icons/ic_edit_nextframe.svg" alt="Next Frame">
        </button>
        <button id="am-btn-copypaste" class="am-playbar-btn" title="Salin / Tempel Layer">
          <img src="./icons/ic_layer_copy_paste_menu.svg" alt="Copy Paste">
        </button>
        <button id="am-btn-bookmark" class="am-playbar-btn" title="Tandai Waktu (Bookmark)">
          <img src="./icons/ic_bookmark_add.svg" alt="Bookmark">
        </button>
        <button id="am-btn-previewmode" class="am-playbar-btn" title="Panel Tampilan Pratinjau (ViewMode)">
          <img id="am-previewmode-icon" src="./icons/ic_viewmode_panel_open.svg" alt="ViewMode">
        </button>

        <!-- Audio VU Level Meter (LevelMeterView: activity_edit_playbar.xml) -->
        <canvas id="am-level-meter-view" class="am-level-meter-canvas" width="600" height="4"></canvas>

        <!-- Scrubbing Time Info Overlay (activity_edit_infobar.xml) -->
        <div id="am-infobar-overlay">
          <div class="am-info-pill" id="am-infobar-time-pill" title="Ketuk waktu untuk tambah/hapus penanda (bookmark)">
            <img src="./icons/ic_keyframe_pos.svg" alt="Time">
            <span id="am-info-time">00:00.00</span>
          </div>
          <div class="am-info-pill">
            <img src="./icons/ic_keyframe_sign.svg" alt="Offset">
            <span id="am-info-offset">+0.00s</span>
          </div>
        </div>
      </nav>

      <!-- ── Bottom Work Area ── -->
      <section id="am-bottom-container">
        <!-- 1. Normal State: Mobile Timeline -->
        <div id="am-timeline-view">
          <!-- Timeline will be moved here -->
          <div id="am-timeline-mount" style="flex:1;min-height:0;position:relative;"></div>

          <!-- Bottom Left Overflow Menu -->
          <button id="am-timeline-overflow-btn" title="Menu Timeline">
            <img src="./icons/ic_more_vert_white_24dp.svg" alt="Menu">
          </button>

          <!-- Floating '+' Add Layer Button -->
          <button id="am-fab-add" title="Tambah Layer">
            <img src="./icons/add_layer_button.webp" alt="Add Layer">
          </button>

          <!-- Multi-Select Bottom Bar: activity_edit_select_bottomvar.xml -->
          <div id="am-select-bottom-bar" class="am-select-bottom-bar" style="display:none;">
            <div class="am-sel-bottom-left">
              <button id="am-btn-multi-trim-left" class="am-sel-bottom-btn" title="Potong Kiri (Multi)">
                <img src="./icons/ac_ic_trimleft.svg" alt="Trim Left">
              </button>
              <button id="am-btn-multi-split" class="am-sel-bottom-btn" title="Bagi di Playhead (Multi)">
                <img src="./icons/ac_ic_split.svg" alt="Split">
              </button>
              <button id="am-btn-multi-trim-right" class="am-sel-bottom-btn" title="Potong Kanan (Multi)">
                <img src="./icons/ac_ic_trimright.svg" alt="Trim Right">
              </button>
            </div>
            <div class="am-sel-bottom-right">
              <button id="am-btn-align-left-tl" class="am-sel-bottom-btn" title="Rata Kiri Timeline">
                <img src="./icons/ic_align_left_timeline.svg" alt="Align Left Timeline">
              </button>
              <button id="am-btn-align-distrib-tl" class="am-sel-bottom-btn" title="Distribusi Timeline">
                <img src="./icons/ic_align_distribute_timeline.svg" alt="Distribute Timeline">
              </button>
              <button id="am-btn-align-right-tl" class="am-sel-bottom-btn" title="Rata Kanan Timeline">
                <img src="./icons/ic_align_right_timeline.svg" alt="Align Right Timeline">
              </button>
            </div>
          </div>
        </div>

        <!-- Dock Resizer Splitter (egui_dock style) -->
        <div id="am-dock-splitter" class="am-dock-splitter" title="Geser untuk mengubah ukuran panel">
          <div id="am-dock-splitter-handle" class="am-dock-splitter-handle"></div>
        </div>

        <!-- Right Dock: Inspector / Element Edit -->
        <div id="am-dock-inspector" class="am-dock-inspector">
          <!-- Dock Tab Bar -->
          <div class="am-dock-header">
            <div class="am-dock-tabs">
              <div id="am-dock-tab-inspector" class="am-dock-tab active">
                <img src="./icons/ac_ic_effects.svg" alt="Inspector">
                <span id="am-dock-tab-title">Inspector</span>
              </div>
              <div id="am-dock-subpanel-badge" class="am-dock-badge" style="display:none;"></div>
            </div>
            <div class="am-dock-actions">
              <button type="button" id="am-dock-btn-back" class="am-dock-btn" title="Kembali ke menu utama" style="display:none;">
                <img src="./icons/ac_ic_back.svg" alt="Back" style="width:12px;height:12px;filter:invert(1);">
                <span>Kembali</span>
              </button>
              <button type="button" id="am-dock-btn-close" class="am-dock-btn" title="Tutup / Lepas Pilihan Layer" style="display:none;">
                <span style="font-size:14px;line-height:1;">&times;</span>
              </button>
            </div>
          </div>

      ${getMobileOverlaysHtml()}
    `;

    // Reparent canvas elements into #am-canvas-wrapper
    const view = document.getElementById("view");
    const debugCanvas = document.getElementById("debugCanvas");
    const canvasWrap = document.getElementById("am-canvas-wrapper");
    if (view && canvasWrap) {
      canvasWrap.appendChild(view);
    }
    if (debugCanvas && canvasWrap) {
      canvasWrap.appendChild(debugCanvas);
    }

    // Reparent timeline into #am-timeline-mount
    const tlWrap = document.getElementById("timeline-wrap");
    const tlMount = document.getElementById("am-timeline-mount");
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
          if (I && I.toggleBookmark) I.toggleBookmark();
          else if (I && I.addBookmark) I.addBookmark(I.H);
        });
        tlCap.appendChild(badge);
      }
    }

    if (I && I.fitCanvas) setTimeout(() => I.fitCanvas(), 50);
    if (typeof initAnimationCurveEditor === "function") initAnimationCurveEditor();
    window.addEventListener("resize", () => {
      if (I && I.fitCanvas) I.fitCanvas();
    });

    // Render Shape Tab Content by default
    renderAddShapes();
    initDockSystem();

    setTimeout(() => {
      console.log("AM_DEBUG_LAYOUT:", JSON.stringify({
        innerWidth: window.innerWidth,
        rootWidth: root.offsetWidth,
        topWidth: document.getElementById("am-top-container")?.offsetWidth,
        navWidth: document.getElementById("am-navbar-default")?.offsetWidth,
        titleWidth: document.getElementById("am-project-title")?.offsetWidth,
        playbarWidth: document.getElementById("am-playbar")?.offsetWidth,
        bottomWidth: document.getElementById("am-bottom-container")?.offsetWidth
      }));
    }, 100);
  }


export { setupDom };
