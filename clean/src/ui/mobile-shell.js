import { I, uiState, registerUiAction, callUiAction, getUiAction, onReady, updateParentButtonState } from './ui-store.js';
import {
  renderBlendingOpacity,
  renderColorFill,
  renderBorderShadow,
  renderAudioVolume,
  renderMoveTransform,
  renderCameraOptions,
  renderSpeedControl,
  renderEffects,
  renderEffectInspector
} from './inspector.js';
import { openLiveShape, closeLiveShape, openEditPoints, closeEditPoints, liveShapeState, applyPointsToLayer, updateEditPointsUI, renderCanvasOverlay } from './live-shape.js';
import { escapeHtml, generateOmId } from '../utils/ui-helpers.js';
import { openDrawingMode } from './drawing.js';
import { openProjectSettings } from './project-settings.js';
import { openExportSheet } from './export-sheet.js';
import { openTextEditor, closeTextEditor, initTextEditorEvents, getActiveTextEditorLayer } from './text-editor.js';
import { setupHomeScreen, checkInitialRoute, updateTabIndicator, loadHomeProjects } from './home-screen.js';
import { initAnimationCurveEditor, openAnimationCurvePanel, closeAnimationCurvePanel } from './curve-editor.js';

  const _origGetElementById = document.getElementById.bind(document);
  document.getElementById = function(id) {
    if (id === "buttonEditCamera") return _origGetElementById("am-btn-camera");
    if (id === "addCameraObject") return _origGetElementById("addCameraObject") || _origGetElementById("am-add-camera-btn");
    return _origGetElementById(id);
  };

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
            <img src="./icons/viewmode_pixel_selector.svg" alt="Pixel">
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
            <img src="./icons/ic_offset_amount.svg" alt="Offset">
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

          <!-- Dock Content Body -->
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
              <img src="./icons/ic_search_white_24dp.svg" class="am-fb-search-icon" alt="Search">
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
      </section>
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

  function isDockMode() {
    return window.innerWidth >= 768;
  }

  function updateDockLayout() {
    const isDock = isDockMode();
    const bottom = document.getElementById("am-bottom-container");
    const tlView = document.getElementById("am-timeline-view");
    const elemPanel = document.getElementById("am-element-edit-panel");
    const subpanel = document.getElementById("am-subpanel-container");
    const emptyState = document.getElementById("am-dock-empty-state");
    const dockTabTitle = document.getElementById("am-dock-tab-title");
    const dockBadge = document.getElementById("am-dock-subpanel-badge");
    const dockBtnBack = document.getElementById("am-dock-btn-back");
    const dockBtnClose = document.getElementById("am-dock-btn-close");

    if (!bottom) return;

    if (isDock) {
      bottom.classList.add("am-dock-active");
      if (tlView) tlView.style.display = "flex";

      const hasLayer = !!uiState.currentSelectedLayer;
      const isSubpanelOpen = subpanel && subpanel.classList.contains("open");
      const isLiveShapeOpen = document.getElementById("am-liveshape-panel")?.classList.contains("open");
      const isEditPointsOpen = document.getElementById("am-editpoints-panel")?.classList.contains("open");
      const isDrawingOpen = document.getElementById("am-drawing-panel")?.style.display === "flex";

      if (hasLayer) {
        if (emptyState) emptyState.style.display = "none";
        if (dockBtnClose) dockBtnClose.style.display = "flex";
        if (dockTabTitle) dockTabTitle.textContent = uiState.currentSelectedLayer.label || uiState.currentSelectedLayer.id || "Layer";

        if (isSubpanelOpen || isLiveShapeOpen || isEditPointsOpen || isDrawingOpen) {
          if (elemPanel) elemPanel.style.display = "none";
          if (dockBtnBack) dockBtnBack.style.display = "flex";
        } else {
          if (elemPanel) elemPanel.style.display = "flex";
          if (dockBtnBack) dockBtnBack.style.display = "none";
          if (dockBadge) dockBadge.style.display = "none";
        }
      } else {
        if (emptyState) emptyState.style.display = "flex";
        if (elemPanel) elemPanel.style.display = "none";
        if (dockBtnBack) dockBtnBack.style.display = "none";
        if (dockBtnClose) dockBtnClose.style.display = "none";
        if (dockBadge) dockBadge.style.display = "none";
        if (dockTabTitle) dockTabTitle.textContent = "Inspector";
      }
    } else {
      bottom.classList.remove("am-dock-active");
      if (emptyState) emptyState.style.display = "none";
      if (dockBtnBack) dockBtnBack.style.display = "none";
      if (dockBtnClose) dockBtnClose.style.display = "none";
      if (dockBadge) dockBadge.style.display = "none";
    }
  }

  function initDockSystem() {
    const splitter = document.getElementById("am-dock-splitter");
    const bottom = document.getElementById("am-bottom-container");
    const inspector = document.getElementById("am-dock-inspector");
    const btnBack = document.getElementById("am-dock-btn-back");
    const btnClose = document.getElementById("am-dock-btn-close");

    if (btnBack) {
      btnBack.addEventListener("click", () => {
        if (window.omCloseSubpanel) window.omCloseSubpanel();
        if (typeof closeLiveShape === "function") closeLiveShape();
        if (typeof closeEditPoints === "function") closeEditPoints();
        updateDockLayout();
      });
    }

    if (btnClose) {
      btnClose.addEventListener("click", () => {
        const I = window.__AM_INTERNAL || {};
        if (I.deselectLayer) I.deselectLayer();
        uiState.currentSelectedLayer = null;
        if (typeof origOnLayerSelected === "function") origOnLayerSelected(null);
        const navDefault = document.getElementById("am-navbar-default");
        const navElem = document.getElementById("am-navbar-element");
        if (navDefault) navDefault.style.display = "flex";
        if (navElem) navElem.style.display = "none";
        updateDockLayout();
      });
    }

    if (splitter && bottom && inspector) {
      const savedWidth = localStorage.getItem("om_dock_inspector_width");
      if (savedWidth) {
        const w = parseInt(savedWidth, 10);
        if (w >= 260 && w <= 850) {
          inspector.style.width = w + "px";
          bottom.style.setProperty("--am-dock-width", w + "px");
        }
      }

      let isDragging = false;
      let startX = 0;
      let startWidth = 0;

      splitter.addEventListener("pointerdown", (e) => {
        if (window.innerWidth < 768) return;
        isDragging = true;
        startX = e.clientX;
        startWidth = inspector.offsetWidth;
        splitter.classList.add("dragging");
        try { splitter.setPointerCapture(e.pointerId); } catch (_) {}
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
        e.preventDefault();
      });

      splitter.addEventListener("pointermove", (e) => {
        if (!isDragging) return;
        const dx = startX - e.clientX;
        const containerWidth = bottom.offsetWidth;
        const minWidth = 260;
        const maxWidth = Math.min(containerWidth - 300, Math.floor(containerWidth * 0.65));
        const newWidth = Math.max(minWidth, Math.min(maxWidth, startWidth + dx));
        inspector.style.width = newWidth + "px";
        bottom.style.setProperty("--am-dock-width", newWidth + "px");
      });

      const stopDrag = (e) => {
        if (!isDragging) return;
        isDragging = false;
        splitter.classList.remove("dragging");
        try { splitter.releasePointerCapture(e.pointerId); } catch (_) {}
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        localStorage.setItem("om_dock_inspector_width", inspector.offsetWidth);
        const I = window.__AM_INTERNAL || {};
        if (I.fitCanvas) I.fitCanvas();
      };

      splitter.addEventListener("pointerup", stopDrag);
      splitter.addEventListener("pointercancel", stopDrag);
    }

    window.addEventListener("resize", () => {
      updateDockLayout();
    });

    updateDockLayout();
  }

  function renderAddShapes() {
    const area = document.getElementById("am-add-content-area");
    if (!area) return;
    area.innerHTML = `
      <div class="am-shape-card" data-shape="circle" title="Lingkaran">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>
      </div>
      <div class="am-shape-card" data-shape="rect" title="Persegi Panjang">
        <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="1"/></svg>
      </div>
      <div class="am-shape-card" data-shape="roundrect" title="Persegi Bulat">
        <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="4"/></svg>
      </div>
      <div class="am-shape-card" data-shape="star" title="Bintang">
        <svg viewBox="0 0 24 24"><polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9"/></svg>
      </div>
      <div class="am-shape-card" data-shape="polygon" title="Segitiga">
        <svg viewBox="0 0 24 24"><polygon points="12,3 22,21 2,21"/></svg>
      </div>
      <div class="am-shape-card" data-shape="heart" title="Hati">
        <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
      </div>
      <div class="am-shape-card" data-shape="custom_draw" title="Gambar Vektor">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/></svg>
      </div>
    `;

    area.querySelectorAll(".am-shape-card").forEach(card => {
      card.addEventListener("click", () => {
        closeAddPopup();
        if (card.dataset.shape === "custom_draw") {
          openDrawingMode();
        } else {
          addShapeLayer(card.dataset.shape);
        }
      });
    });
  }

  function renderAddObjects() {
    const area = document.getElementById("am-add-content-area");
    if (!area) return;
    area.innerHTML = `
      <div class="am-objects-grid am-object-grid">
        <button type="button" class="am-object-card" id="addCameraObject" data-id="am-add-camera-btn" title="Kamera">
          <div class="am-object-card-icon">
            <img src="./icons/ic_camera_outline.svg" alt="Camera">
          </div>
          <span class="am-object-card-label">Kamera</span>
        </button>
        <button type="button" class="am-object-card" id="addNullObject" data-id="am-add-null-btn" title="Objek Null">
          <div class="am-object-card-icon">
            <img src="./icons/ic_null.svg" alt="Null">
          </div>
          <span class="am-object-card-label">Objek Null</span>
        </button>
        <button type="button" class="am-object-card" id="addEmptyGroup" data-id="am-add-group-btn" title="Grup Kosong">
          <div class="am-object-card-icon">
            <img src="./icons/ic_empty_group.svg" alt="Group">
          </div>
          <span class="am-object-card-label">Grup Kosong</span>
        </button>
        <button type="button" class="am-object-card" id="addElementsProjects" data-id="am-add-elements-btn" title="Elemen">
          <div class="am-object-card-icon">
            <img src="./icons/ic_add_elements.svg" alt="Elements">
          </div>
          <span class="am-object-card-label">Elemen</span>
        </button>
      </div>
    `;

    const btnNull = document.getElementById("addNullObject") || document.getElementById("am-add-null-btn");
    if (btnNull) {
      btnNull.addEventListener("click", async () => {
        closeAddPopup();
        const I = window.__AM_INTERNAL;
        if (I && I.omAddNull) {
          const l = await I.omAddNull();
          if (l && I.selectLayer) I.selectLayer(l);
        }
      });
    }

    const btnCamera = document.getElementById("addCameraObject") || document.getElementById("am-add-camera-btn");
    if (btnCamera) {
      btnCamera.addEventListener("click", async () => {
        closeAddPopup();
        const I = window.__AM_INTERNAL;
        if (I && I.omAddCamera) {
          const l = await I.omAddCamera();
          const target = l || (I.val && I.val.layers && I.val.layers[I.val.layers.length - 1]);
          if (target && I.selectLayer) I.selectLayer(target);
        }
      });
    }

    const btnGroup = document.getElementById("addEmptyGroup") || document.getElementById("am-add-group-btn");
    if (btnGroup) {
      btnGroup.addEventListener("click", async () => {
        closeAddPopup();
        const I = window.__AM_INTERNAL;
        if (I && I.omAddGroup) {
          const l = await I.omAddGroup();
          if (l && I.selectLayer) I.selectLayer(l);
        }
      });
    }

    const btnElements = document.getElementById("am-add-elements-btn");
    if (btnElements) {
      btnElements.addEventListener("click", () => {
        closeAddPopup();
        const I = window.__AM_INTERNAL;
        if (I && I.handle9) I.handle9("[ELEMEN] Pilih preset / elemen untuk ditambahkan");
      });
    }
  }

  function addShapeLayer(shapeType) {
    const I = window.__AM_INTERNAL;
    if (!I || !I.val) return;
    const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
    const shapeXml = shapeType === "circle" ? ".circle" : shapeType === "star" ? ".star" : ".rect";
    const newLayer = {
      id: "shape_" + Date.now().toString(36),
      tag: "shape",
      shapeType: shapeXml,
      label: "Bentuk " + (I.val.layers ? I.val.layers.length + 1 : 1),
      startTime: I.H || 0,
      endTime: (I.H || 0) + 3000,
      color: "#00ffa8",
      fillColor: "#00ffa8",
      fillType: "color",
      transform: {
        location: { value: [0, 0, 0], kfs: [] },
        scale: { value: [100, 100], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      effects: []
    };

    if (I.val.layers) {
      I.val.layers.push(newLayer);
      if (snap && I.pushUndo) I.pushUndo(snap);
      I.V = true;
      if (I.bind4) I.bind4();
      if (I.selectLayer) I.selectLayer(newLayer);
      if (I.val2) I.val2.renderAt(I.H);
    }
  }

  function addTextLayer() {
    const I = window.__AM_INTERNAL;
    if (!I || !I.val) return null;
    const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
    const newLayer = {
      id: "text_" + Date.now().toString(36),
      tag: "text",
      label: "Teks " + (I.val.layers ? I.val.layers.length + 1 : 1),
      textContent: "Teks Open Motion",
      startTime: I.H || 0,
      endTime: (I.H || 0) + 3000,
      fontSize: 28,
      font: "Roboto",
      align: "center",
      letterSpacing: 0,
      lineSpacing: 1,
      color: "#ffffff",
      fillColor: [1, 1, 1, 1],
      fillType: "color",
      transform: {
        location: { value: [0, 0, 0], kfs: [] },
        scale: { value: [100, 100], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      effects: []
    };

    if (I.val.layers) {
      I.val.layers.push(newLayer);
      if (snap && I.pushUndo) I.pushUndo(snap);
      I.V = true;
      if (I.bind4) I.bind4();
      if (I.selectLayer) I.selectLayer(newLayer);
      if (I.val2) I.val2.renderAt(I.H);
    }
    return newLayer;
  }

  let activePreviewAudio = null;
  let activePreviewCard = null;

  function stopAudioPreview() {
    if (activePreviewAudio) {
      try {
        activePreviewAudio.pause();
        activePreviewAudio.currentTime = 0;
      } catch (e) {}
      activePreviewAudio = null;
    }
    if (activePreviewCard) {
      activePreviewCard.classList.remove("is-playing");
      const icon = activePreviewCard.querySelector(".am-audio-preview-btn img");
      if (icon) icon.src = "./icons/ac_ic_play.svg";
      activePreviewCard = null;
    }
  }

  function createSynthesizedAudioBlob(type, durSec) {
    const sampleRate = 22050;
    const numFrames = Math.floor(sampleRate * durSec);
    const buffer = new Float32Array(numFrames);
    if (type === "synth_pulse") {
      for (let i = 0; i < numFrames; i++) {
        const t = i / sampleRate;
        const beat = (t % 0.5) / 0.5;
        const freq = (t % 2 < 1 ? 110 : 130.81);
        const env = Math.exp(-beat * 6);
        const osc = Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(2 * Math.PI * freq * 2 * t);
        buffer[i] = osc * env * 0.7;
      }
    } else if (type === "dramatic_hit") {
      for (let i = 0; i < numFrames; i++) {
        const t = i / sampleRate;
        const f = Math.max(35, 180 * Math.exp(-t * 2.5));
        const env = Math.exp(-t * 0.8);
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 8) * 0.4;
        buffer[i] = (Math.sin(2 * Math.PI * f * t) + noise) * env * 0.8;
      }
    } else {
      for (let i = 0; i < numFrames; i++) {
        const t = i / sampleRate;
        const notes = [261.63, 329.63, 392.00, 523.25];
        const freq = notes[Math.floor(t * 4) % notes.length];
        const beat = (t % 0.25) / 0.25;
        const env = Math.exp(-beat * 8);
        buffer[i] = (Math.sin(2 * Math.PI * freq * t) + 0.2 * Math.sin(2 * Math.PI * freq * 3 * t)) * env * 0.5;
      }
    }
    const wavBytes = new ArrayBuffer(44 + numFrames * 2);
    const view = new DataView(wavBytes);
    function writeString(offset, string) {
      for (let j = 0; j < string.length; j++) view.setUint8(offset + j, string.charCodeAt(j));
    }
    writeString(0, "RIFF");
    view.setUint32(4, 36 + numFrames * 2, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, numFrames * 2, true);
    let offset = 44;
    for (let i = 0; i < numFrames; i++) {
      const s = Math.max(-1, Math.min(1, buffer[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
    return new Blob([view], { type: "audio/wav" });
  }

  function addAudioLayer(file, optName, optDurMs) {
    if (!file) return;
    const I = window.__AM_INTERNAL;
    if (I && I.addAudioLayer) {
      I.addAudioLayer(file, optName, optDurMs);
      return;
    }
    if (!I || !I.val) return;
    const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
    const audioId = "audio_" + Date.now().toString(36);
    let audioUrl = "";
    let audioName = "";
    if (typeof file === "string") {
      audioUrl = file;
      audioName = optName || file.split("/").pop().replace(/\.[^/.]+$/, "") || "Audio";
    } else if (file && file.url) {
      audioUrl = file.url;
      audioName = file.name || optName || "Audio";
    } else if (file instanceof Blob || file instanceof File) {
      audioUrl = URL.createObjectURL(file);
      audioName = file.name || optName || "Audio";
    } else {
      return;
    }
    const tempAudio = new Audio(audioUrl);
    const commitLayer = (durMs) => {
      const newLayer = {
        id: audioId,
        tag: "audio",
        label: audioName.replace(/\.[^/.]+$/, "") || "Audio",
        src: audioUrl,
        startTime: I.H || 0,
        endTime: (I.H || 0) + (durMs || 5000),
        inTime: 0,
        outTime: durMs || 5000,
        speed: 1,
        gain: { value: [1], kfs: [] },
        transform: {
          location: { value: [0, 0, 0], kfs: [] },
          scale: { value: [1, 1], kfs: [] },
          rotation: { value: [0], kfs: [] },
          opacity: { value: [1], kfs: [] }
        },
        effects: []
      };
      if (I.val.layers) {
        I.val.layers.push(newLayer);
        if (snap && I.pushUndo) I.pushUndo(snap);
        I.V = true;
        if (I.val.totalTime < newLayer.endTime) {
          I.val.totalTime = newLayer.endTime;
        }
        if (I.bind4) I.bind4();
        if (I.selectLayer) I.selectLayer(newLayer);
        if (I.val2) I.val2.renderAt(I.H);
      }
    };
    if (optDurMs && optDurMs > 0) {
      commitLayer(optDurMs);
    } else {
      tempAudio.addEventListener("loadedmetadata", () => {
        const durSec = tempAudio.duration && !isNaN(tempAudio.duration) ? tempAudio.duration : 5;
        commitLayer(Math.round(durSec * 1000));
      });
      tempAudio.addEventListener("error", () => {
        commitLayer(5000);
      });
    }
  }

  function renderAddMedia(area) {
    const I = window.__AM_INTERNAL || {};
    const mediaList = (I.val && I.val.media) || [];

    area.innerHTML = `
      <div class="am-media-picker-container">
        <input type="file" id="am-input-media-upload" accept="image/*,video/*" multiple style="display:none">
        
        <div class="am-media-grid">
          <!-- Upload / Pick Media Card -->
          <div class="am-media-card am-media-upload-card" id="am-card-upload-media" title="Pilih foto atau video dari perangkat">
            <div class="am-media-card-thumb am-media-upload-thumb">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#00ffa8" stroke-width="2">
                <path d="M12 5v14M5 12h14"/>
              </svg>
            </div>
            <div class="am-media-card-name">Pilih File</div>
            <div class="am-media-card-sub">Foto / Video</div>
          </div>

          ${mediaList.map((m, idx) => {
            const isVid = (m.type && m.type.startsWith("video")) || (m.filename && m.filename.endsWith(".mp4"));
            const thumbUrl = (I.val2 && I.val2.images && I.val2.images.get(m.filename)) ? I.val2.images.get(m.filename).src : (m.url || "");
            return `
              <div class="am-media-card" data-idx="${idx}" data-filename="${escapeHtml(m.filename)}" title="${escapeHtml(m.title || m.filename)}">
                <div class="am-media-card-thumb">
                  ${thumbUrl ? `<img src="${thumbUrl}" alt="Media" style="width:100%;height:100%;object-fit:cover;">` : (isVid ? `<img src="./icons/ic_export_video.svg" style="width:32px;height:32px;opacity:0.7;">` : `<img src="./icons/ic_add_imagevideo.svg" style="width:32px;height:32px;opacity:0.7;">`)}
                </div>
                <div class="am-media-card-name" title="${escapeHtml(m.title || m.filename)}">${escapeHtml(m.title || m.filename)}</div>
                <div class="am-media-card-sub">${isVid ? 'Video' : 'Foto'}</div>
                <button class="am-media-card-add-btn" title="Tambahkan ke Timeline">
                  <img src="./icons/ac_ic_add_element.svg" alt="+">
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const fileInput = area.querySelector("#am-input-media-upload");
    const uploadCard = area.querySelector("#am-card-upload-media");

    if (uploadCard && fileInput) {
      uploadCard.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length > 0) {
          for (const file of files) {
            if (I.omAddMediaFile) {
              await I.omAddMediaFile(file);
            }
          }
          closeAddPopup();
        }
      });
    }

    area.querySelectorAll(".am-media-card:not(.am-media-upload-card)").forEach(card => {
      card.addEventListener("click", async () => {
        const fn = card.dataset.filename;
        const m = mediaList.find(x => x.filename === fn);
        if (m) {
          const meta = I.omMeta ? I.omMeta() : { w: 720, h: 1280, total: 5000 };
          const isVid = (m.type && m.type.startsWith("video")) || (m.filename && m.filename.endsWith(".mp4"));
          const uri = m.uri || ("am:user:" + Date.now());
          const s = Math.round(Math.min(meta.w, meta.h) * 0.7);
          const xml = '<shape id="' + generateOmId() + '" label="' + m.filename + '" startTime="' + (I.H || 0) + '" endTime="' + ((I.H || 0) + 3000) + '" fillType="media" fillImage="' + uri + '" mediaFillMode="' + (isVid ? "fit" : "fill") + '" s=".rect"><property name="size" type="vec2" value="' + s + ',' + s + '" /><transform><location value="' + Math.round(meta.w / 2) + ',' + Math.round(meta.h / 2) + ',0" /><scale value="1,1" /><rotation value="0" /></transform></shape>';
          if (I.omParseLayer && I.omAddLayer) {
            const layer = I.omParseLayer(xml);
            if (layer) await I.omAddLayer(layer, m.filename);
          }
          closeAddPopup();
        }
      });
    });
  }

  function renderAddAudio(area) {
    stopAudioPreview();
    const sampleTracks = [
      { id: "beraksi", name: "Beraksi", dur: "03:28", durMs: 208000, src: "./preset/Beraksi.mp3", art: "🎵" },
      { id: "cyber_pulse", name: "Cyber Pulse", dur: "00:15", durMs: 15000, synth: "synth_pulse", art: "⚡" },
      { id: "dramatic_hit", name: "Dramatic Hit", dur: "00:08", durMs: 8000, synth: "dramatic_hit", art: "💥" },
      { id: "upbeat_pop", name: "Upbeat Pop", dur: "00:20", durMs: 20000, synth: "upbeat_pop", art: "✨" }
    ];

    area.innerHTML = `
      <div class="am-audio-add-panel">
        <div class="am-audio-list-scroller" id="am-add-audio-list">
          <div class="am-audio-card am-audio-upload-card" id="am-card-upload-audio">
            <input type="file" id="am-input-audio-upload" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg" style="display:none;">
            <div class="am-audio-card-thumb upload">
              <img src="./icons/ic_add_audio.svg" alt="Upload">
            </div>
            <div class="am-audio-card-name">Pilih Audio</div>
            <div class="am-audio-card-dur">File Lokal</div>
            <button class="am-audio-card-add-btn" id="am-btn-choose-file" title="Pilih File Audio">
              <img src="./icons/ac_ic_add_element.svg" alt="+">
            </button>
          </div>

          ${sampleTracks.map(t => `
            <div class="am-audio-card" data-id="${t.id}" data-name="${t.name}" data-dur="${t.dur}" data-dur-ms="${t.durMs}" data-src="${t.src || ''}" data-synth="${t.synth || ''}">
              <div class="am-audio-card-thumb">
                <div class="am-audio-card-art">${t.art}</div>
              </div>
              <div class="am-audio-card-name" title="${t.name}">${t.name}</div>
              <div class="am-audio-card-dur">${t.dur}</div>
              <button class="am-audio-preview-btn" title="Dengarkan">
                <img src="./icons/ac_ic_play.svg" alt="Play">
              </button>
              <button class="am-audio-card-add-btn" title="Tambahkan ke Timeline">
                <img src="./icons/ac_ic_add_element.svg" alt="+">
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const fileInput = area.querySelector("#am-input-audio-upload");
    const uploadCard = area.querySelector("#am-card-upload-audio");
    if (uploadCard && fileInput) {
      uploadCard.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", e => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          stopAudioPreview();
          addAudioLayer(file);
          closeAddPopup();
        }
      });
    }

    area.querySelectorAll(".am-audio-card:not(.am-audio-upload-card)").forEach(card => {
      const previewBtn = card.querySelector(".am-audio-preview-btn");
      const addBtn = card.querySelector(".am-audio-card-add-btn");
      const trackName = card.dataset.name;
      const durMs = Number(card.dataset.durMs) || 5000;
      const srcUrl = card.dataset.src;
      const synthType = card.dataset.synth;

      async function getTrackBlobOrUrl() {
        if (srcUrl) return srcUrl;
        if (synthType) {
          return createSynthesizedAudioBlob(synthType, durMs / 1000);
        }
        return "./preset/Beraksi.mp3";
      }

      if (previewBtn) {
        previewBtn.addEventListener("click", async e => {
          e.stopPropagation();
          if (activePreviewCard === card) {
            stopAudioPreview();
            return;
          }
          stopAudioPreview();
          const target = await getTrackBlobOrUrl();
          const playUrl = typeof target === "string" ? target : URL.createObjectURL(target);
          const aud = new Audio(playUrl);
          activePreviewAudio = aud;
          activePreviewCard = card;
          card.classList.add("is-playing");
          const icon = previewBtn.querySelector("img");
          if (icon) icon.src = "./icons/ac_cue_collapse.svg";

          aud.addEventListener("ended", () => stopAudioPreview());
          aud.addEventListener("error", () => stopAudioPreview());
          aud.play().catch(() => stopAudioPreview());
        });
      }

      if (addBtn) {
        addBtn.addEventListener("click", async e => {
          e.stopPropagation();
          stopAudioPreview();
          const target = await getTrackBlobOrUrl();
          if (typeof target === "string") {
            addAudioLayer({ name: trackName + ".mp3", url: target }, trackName, durMs);
          } else {
            const f = new File([target], trackName + ".wav", { type: "audio/wav" });
            addAudioLayer(f, trackName, durMs);
          }
          closeAddPopup();
        });
      }
    });
  }

  function openAddPopup() {
    const pop = document.getElementById("am-add-popup");
    const fab = document.getElementById("am-fab-add");
    if (pop) pop.style.display = "flex";
    if (fab) fab.style.display = "none";
    uiState.isAddPopupOpen = true;
  }

  function closeAddPopup() {
    stopAudioPreview();
    const pop = document.getElementById("am-add-popup");
    const fab = document.getElementById("am-fab-add");
    if (pop) pop.style.display = "none";
    if (fab) fab.style.display = "block";
    uiState.isAddPopupOpen = false;
  }

  function bindEvents() {
    const I = window.__AM_INTERNAL || {};

    // Play/Pause button
    const btnPlay = document.getElementById("am-btn-play");
    const playIcon = document.getElementById("am-play-icon");
    if (btnPlay) {
      btnPlay.addEventListener("click", () => {
        if (I.togglePlay) I.togglePlay();
        updatePlayState();
      });
    }

    function updatePlayState(playing) {
      const isPlaying = playing !== undefined ? playing : I.isPlaying;
      if (playIcon) {
        playIcon.src = isPlaying ? "./icons/ac_ic_pause.svg" : "./icons/ac_ic_play.svg";
      }
    }
    window.omOnPlayStateChanged = updatePlayState;

    // Audio VU Level Meter (LevelMeterView.smali: com.alightcreative.widget.LevelMeterView)
    function initLevelMeterView() {
      const canvas = document.getElementById("am-level-meter-view");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      let smoothedLevel = 0;
      let peakLevel = 0;

      function renderMeter() {
        const rect = canvas.getBoundingClientRect();
        const targetW = Math.max(10, Math.round(rect.width || 400));
        const targetH = Math.max(2, Math.round(rect.height || 2));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const isPlaying = !!(I && I.isPlaying);
        let targetLevel = 0;

        if (isPlaying) {
          const layers = (I.val && I.val.layers) || [];
          const hasAudio = layers.some(l => l.tag === "audio" || l.tag === "video" || l.src || l.gain);
          if (hasAudio) {
            const t = Date.now() / 120;
            targetLevel = 0.35 + 0.35 * Math.abs(Math.sin(t * 1.7) * Math.cos(t * 2.3)) + 0.2 * (Math.random() - 0.5);
            targetLevel = Math.max(0.1, Math.min(1.0, targetLevel));
          }
        }

        if (targetLevel > smoothedLevel) {
          smoothedLevel += (targetLevel - smoothedLevel) * 0.4;
        } else {
          smoothedLevel += (targetLevel - smoothedLevel) * 0.1;
        }
        if (smoothedLevel > peakLevel) peakLevel = smoothedLevel;
        else peakLevel = Math.max(0, peakLevel - 0.01);

        if (smoothedLevel > 0.01) {
          const half = w / 2;
          const span = half * smoothedLevel;
          const left = half - span;
          const right = half + span;

          // Symmetric linear gradient matching LevelMeterView.smali:
          // 0.0: #FF0000, 0.2: #F3C507, 0.4: #00FF36, 0.6: #00FF36, 0.8: #F3C507, 1.0: #FF0000
          const grad = ctx.createLinearGradient(0, 0, w, 0);
          grad.addColorStop(0.0, "#FF0000");
          grad.addColorStop(0.2, "#F3C507");
          grad.addColorStop(0.4, "#00FF36");
          grad.addColorStop(0.6, "#00FF36");
          grad.addColorStop(0.8, "#F3C507");
          grad.addColorStop(1.0, "#FF0000");

          // Background track (alpha 0x4d approx 0.25)
          ctx.globalAlpha = 0.25;
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Active level expanding bilaterally outward from center
          ctx.globalAlpha = 1.0;
          ctx.fillStyle = grad;
          ctx.fillRect(left, 0, right - left, h);
        }

        requestAnimationFrame(renderMeter);
      }

      renderMeter();
    }
    initLevelMeterView();

    // Jump keyframe / bookmark (click) or step 1 frame (shift/alt click)
    const btnPrev = document.getElementById("am-btn-prevframe");
    const btnNext = document.getElementById("am-btn-nextframe");
    if (btnPrev) {
      btnPrev.addEventListener("click", (e) => {
        if (e.shiftKey || e.altKey) {
          I.stepFrame && I.stepFrame(-1);
        } else if (I.jumpPrevKeyframeOrBookmark) {
          I.jumpPrevKeyframeOrBookmark(uiState.currentSelectedLayer);
        } else if (I.stepFrame) {
          I.stepFrame(-1);
        }
      });
    }
    if (btnNext) {
      btnNext.addEventListener("click", (e) => {
        if (e.shiftKey || e.altKey) {
          I.stepFrame && I.stepFrame(1);
        } else if (I.jumpNextKeyframeOrBookmark) {
          I.jumpNextKeyframeOrBookmark(uiState.currentSelectedLayer);
        } else if (I.stepFrame) {
          I.stepFrame(1);
        }
      });
    }

    // Undo / Redo
    const btnUndo = document.getElementById("am-btn-undo");
    const btnRedo = document.getElementById("am-btn-redo");
    if (btnUndo) btnUndo.addEventListener("click", () => I.undoScene && I.undoScene());
    if (btnRedo) btnRedo.addEventListener("click", () => I.redoScene && I.redoScene());

    // Bookmark toggling via timecode or bookmark button
    function toggleBookmarkAtPlayhead() {
      if (I.toggleBookmark) {
        I.toggleBookmark();
      } else if (I.addBookmark) {
        I.addBookmark(I.H);
      }
    }
    const btnBm = document.getElementById("am-btn-bookmark");
    if (btnBm) btnBm.addEventListener("click", toggleBookmarkAtPlayhead);

    // ── Copy / Paste Menu Popup (activity_edit_playbar.xml / layer_copy_paste_menu_popup.xml) ──
    const btnCopyPaste = document.getElementById("am-btn-copypaste");
    let activeCopyPastePopup = null;

    function closeCopyPastePopup() {
      if (activeCopyPastePopup) {
        activeCopyPastePopup.remove();
        activeCopyPastePopup = null;
      }
      document.removeEventListener("pointerdown", handleOutsideCopyPaste);
    }

    function handleOutsideCopyPaste(e) {
      if (!activeCopyPastePopup) return;
      if (activeCopyPastePopup.contains(e.target) || (btnCopyPaste && btnCopyPaste.contains(e.target))) return;
      closeCopyPastePopup();
    }

    function openCopyPastePopup() {
      if (activeCopyPastePopup) {
        closeCopyPastePopup();
        return;
      }

      const curLayer = uiState.currentSelectedLayer || (I.omLayerCur && I.omLayerCur()) || (I.val2 && I.val2.debugSelectedLayerId && I.val && I.val.layers && I.val.layers.find(x => x.id === I.val2.debugSelectedLayerId));
      const allLayers = (I.val && I.val.layers) || [];
      const multiIds = (I.omMulti && I.omMulti.size) ? I.omMultiIds() : [];
      const selectedCount = multiIds.length || (curLayer ? 1 : 0);
      const allSelected = allLayers.length > 0 && selectedCount >= allLayers.length;
      const hasClipboardLayers = !!(window.__omClipboardLayers && window.__omClipboardLayers.length);
      const hasClipboardStyle = !!window.__omClipboardStyle;
      const hasSelected = selectedCount > 0;

      const popup = document.createElement("div");
      popup.id = "am-copypaste-popup";
      popup.className = "am-copypaste-popup";

      popup.innerHTML = `
        <div id="am-copypaste-menu-view" class="am-copypaste-view">
          <div class="am-copypaste-list" id="am-copypaste-items">
            <!-- 1. Select / Deselect All -->
            <button type="button" class="am-copypaste-item" id="am-cp-selectall">
              <span class="am-copypaste-item-icon">
                <img src="${allSelected ? './icons/ic_layer_clearselection.svg' : './icons/ic_layer_allmultiselect.svg'}" alt="Select">
              </span>
              <span class="am-copypaste-item-label">${allSelected ? 'Batal Memilih Semua' : 'Pilih Semua Lapisan'}</span>
            </button>

            <!-- 2. Duplicate Layer -->
            <button type="button" class="am-copypaste-item ${!hasSelected ? 'disabled' : ''}" id="am-cp-duplicate">
              <span class="am-copypaste-item-icon">
                <img src="./icons/ic_copy_layer.svg" alt="Duplicate">
              </span>
              <span class="am-copypaste-item-label">${selectedCount > 1 ? `Duplikat ${selectedCount} Lapisan` : 'Duplikat 1 Lapisan'}</span>
            </button>

            <!-- 3. Copy Layer Style -->
            <button type="button" class="am-copypaste-item ${!hasSelected ? 'disabled' : ''}" id="am-cp-copystyle">
              <span class="am-copypaste-item-icon">
                <img src="./icons/ic_copy_style_layer.svg" alt="Copy Style">
              </span>
              <span class="am-copypaste-item-label">Salin Gaya Lapisan</span>
            </button>

            <!-- 4. Copy Layer -->
            <button type="button" class="am-copypaste-item ${!hasSelected ? 'disabled' : ''}" id="am-cp-copylayer">
              <span class="am-copypaste-item-icon">
                <img src="./icons/ic_copy_layer.svg" alt="Copy Layer">
              </span>
              <span class="am-copypaste-item-label">${selectedCount > 1 ? `Salin ${selectedCount} Lapisan` : 'Salin 1 Lapisan'}</span>
            </button>

            <!-- 5. Paste Layer -->
            <button type="button" class="am-copypaste-item ${!hasClipboardLayers ? 'disabled' : ''}" id="am-cp-pastelayer">
              <span class="am-copypaste-item-icon">
                <img src="./icons/ic_paste_layer.svg" alt="Paste Layer">
              </span>
              <span class="am-copypaste-item-label">${(window.__omClipboardLayers && window.__omClipboardLayers.length > 1) ? `Tempel ${window.__omClipboardLayers.length} Lapisan` : 'Tempel 1 Lapisan'}</span>
            </button>

            <!-- 6. Paste Style (with Submenu) -->
            <button type="button" class="am-copypaste-item ${(!hasClipboardStyle || !hasSelected) ? 'disabled' : ''}" id="am-cp-pastestyle">
              <span class="am-copypaste-item-icon">
                <img src="./icons/ic_paste_style.svg" alt="Paste Style">
              </span>
              <span class="am-copypaste-item-label">Tempel Gaya</span>
              <span class="am-copypaste-item-arrow">›</span>
            </button>
          </div>
        </div>

        <div id="am-copypaste-subview" class="am-copypaste-view" style="display:none;">
          <div class="am-pastestyle-header">
            <button type="button" class="am-pastestyle-back" id="am-pastestyle-back" title="Kembali">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <span class="am-pastestyle-title" id="am-pastestyle-title">Tempel Gaya</span>
          </div>
          <div class="am-pastestyle-grid">
            <div class="am-pastestyle-row">
              <button type="button" class="am-pastestyle-btn active" id="am-ps-btn-color" data-prop="colorFill" title="Warna & Isi">
                <img src="./icons/ac_ic_colorfill.svg" alt="Color & Fill">
                <span>Warna &amp; Isi</span>
              </button>
              <button type="button" class="am-pastestyle-btn active" id="am-ps-btn-border" data-prop="borderShadow" title="Batas & Bayangan">
                <img src="./icons/ac_ic_bordersh.svg" alt="Border & Shadow">
                <span>Batas &amp; Bayangan</span>
              </button>
              <button type="button" class="am-pastestyle-btn active" id="am-ps-btn-blend" data-prop="blendingOpacity" title="Blending & Opasitas">
                <img src="./icons/ac_ic_blendop.svg" alt="Blending & Opacity">
                <span>Blending &amp; Opasitas</span>
              </button>
            </div>
            <div class="am-pastestyle-row">
              <button type="button" class="am-pastestyle-btn active" id="am-ps-btn-transform" data-prop="moveTransform" title="Move & Transform">
                <img src="./icons/ac_ic_movetransform.svg" alt="Move & Transform">
                <span>Move &amp; Transform</span>
              </button>
              <button type="button" class="am-pastestyle-btn active" id="am-ps-btn-text" data-prop="text" title="Edit Teks">
                <img src="./icons/ac_edit_text.svg" alt="Edit Text">
                <span>Teks</span>
              </button>
              <button type="button" class="am-pastestyle-btn active" id="am-ps-btn-effects" data-prop="effects" title="Efek">
                <img src="./icons/ac_ic_effects.svg" alt="Effects">
                <span>Efek</span>
              </button>
              <button type="button" class="am-pastestyle-btn active" id="am-ps-btn-speed" data-prop="speed" title="Kecepatan">
                <img src="./icons/ac_ic_speed.svg" alt="Speed">
                <span>Kecepatan</span>
              </button>
            </div>
          </div>
          <div class="am-pastestyle-footer">
            <button type="button" class="am-pastestyle-btn-cancel" id="am-ps-btn-cancel">Batal</button>
            <button type="button" class="am-pastestyle-btn-paste" id="am-ps-btn-paste">Tempel</button>
          </div>
        </div>
      `;

      document.body.appendChild(popup);
      activeCopyPastePopup = popup;

      const rect = btnCopyPaste.getBoundingClientRect();
      popup.style.left = Math.max(8, Math.min(window.innerWidth - 270, rect.left + rect.width / 2 - 130)) + "px";
      if (rect.bottom + 270 < window.innerHeight) {
        popup.style.top = (rect.bottom + 6) + "px";
        popup.style.bottom = "auto";
      } else {
        popup.style.bottom = (window.innerHeight - rect.top + 6) + "px";
        popup.style.top = "auto";
      }

      const menuView = popup.querySelector("#am-copypaste-menu-view");
      const subView = popup.querySelector("#am-copypaste-subview");
      const titleEl = popup.querySelector("#am-pastestyle-title");

      const btnSelAll = popup.querySelector("#am-cp-selectall");
      if (btnSelAll) {
        btnSelAll.addEventListener("click", () => {
          if (allSelected) {
            I.omMultiClear && I.omMultiClear();
          } else {
            I.omMultiSelectAll && I.omMultiSelectAll();
          }
          closeCopyPastePopup();
        });
      }

      const btnDup = popup.querySelector("#am-cp-duplicate");
      if (btnDup && hasSelected) {
        btnDup.addEventListener("click", () => {
          I.duplicateLayer && I.duplicateLayer(curLayer);
          closeCopyPastePopup();
        });
      }

      const btnCopySt = popup.querySelector("#am-cp-copystyle");
      if (btnCopySt && hasSelected) {
        btnCopySt.addEventListener("click", () => {
          I.omCopyStyle && I.omCopyStyle(curLayer);
          closeCopyPastePopup();
        });
      }

      const btnCopyL = popup.querySelector("#am-cp-copylayer");
      if (btnCopyL && hasSelected) {
        btnCopyL.addEventListener("click", () => {
          I.omCopyLayers && I.omCopyLayers();
          closeCopyPastePopup();
        });
      }

      const btnPasteL = popup.querySelector("#am-cp-pastelayer");
      if (btnPasteL && hasClipboardLayers) {
        btnPasteL.addEventListener("click", () => {
          I.omPasteLayers && I.omPasteLayers();
          closeCopyPastePopup();
        });
      }

      const btnPasteSt = popup.querySelector("#am-cp-pastestyle");
      if (btnPasteSt && hasClipboardStyle && hasSelected) {
        btnPasteSt.addEventListener("click", () => {
          menuView.style.display = "none";
          subView.style.display = "block";
        });
      }

      const btnBack = popup.querySelector("#am-pastestyle-back");
      if (btnBack) {
        btnBack.addEventListener("click", () => {
          subView.style.display = "none";
          menuView.style.display = "block";
        });
      }

      const styleOptions = {
        colorFill: true,
        borderShadow: true,
        blendingOpacity: true,
        moveTransform: true,
        text: true,
        effects: true,
        speed: true
      };

      const optionNames = {
        colorFill: "Warna & Isi",
        borderShadow: "Batas & Bayangan",
        blendingOpacity: "Blending & Opasitas",
        moveTransform: "Move & Transform",
        text: "Teks",
        effects: "Efek",
        speed: "Kecepatan"
      };

      popup.querySelectorAll(".am-pastestyle-btn").forEach(btn => {
        const prop = btn.dataset.prop;
        btn.addEventListener("click", () => {
          styleOptions[prop] = !styleOptions[prop];
          btn.classList.toggle("active", styleOptions[prop]);
          if (titleEl) {
            titleEl.textContent = `${optionNames[prop] || 'Opsi'} ${styleOptions[prop] ? 'Diaktifkan' : 'Dinonaktifkan'}`;
            titleEl.style.color = styleOptions[prop] ? '#00ffa8' : '#a4acba';
            setTimeout(() => {
              if (titleEl) {
                titleEl.textContent = "Tempel Gaya";
                titleEl.style.color = "#ffffff";
              }
            }, 1000);
          }
        });
      });

      const btnCancel = popup.querySelector("#am-ps-btn-cancel");
      if (btnCancel) btnCancel.addEventListener("click", closeCopyPastePopup);

      const btnConfirmPaste = popup.querySelector("#am-ps-btn-paste");
      if (btnConfirmPaste) {
        btnConfirmPaste.addEventListener("click", () => {
          I.omPasteStyle && I.omPasteStyle(styleOptions);
          closeCopyPastePopup();
        });
      }

      setTimeout(() => {
        document.addEventListener("pointerdown", handleOutsideCopyPaste);
      }, 20);
    }

    if (btnCopyPaste) {
      btnCopyPaste.addEventListener("click", (e) => {
        e.stopPropagation();
        openCopyPastePopup();
      });
    }

    const navTimecode = document.getElementById("am-nav-timecode");
    if (navTimecode) navTimecode.addEventListener("click", toggleBookmarkAtPlayhead);

    const infobarTimePill = document.getElementById("am-infobar-time-pill");
    if (infobarTimePill) infobarTimePill.addEventListener("click", toggleBookmarkAtPlayhead);

    // ── ViewMode Toolbar & Camera View Toggle (activity_edit.xml / viewmodeHolder) ──
    const btnPreviewMode = document.getElementById("am-btn-previewmode");
    const previewModeIcon = document.getElementById("am-previewmode-icon");
    const viewmodeBar = document.getElementById("am-viewmode-bar");
    const btnVmCamera = document.getElementById("am-btn-vm-camera");
    const btnVmGrid = document.getElementById("am-btn-vm-grid");
    const btnVmPixel = document.getElementById("am-btn-vm-pixel");
    const btnVmZoomIn = document.getElementById("am-btn-vm-zoom-in");
    const btnVmZoomOut = document.getElementById("am-btn-vm-zoom-out");
    const vmZoomText = document.getElementById("am-vm-zoom-text");

    let isViewModeBarOpen = false;
    let isCameraViewActive = true;
    let isGridActive = false;
    let isPixelPreviewActive = false;
    let canvasZoomPercent = 100;

    function hasCameraLayerInScene() {
      const layers = (I.val && I.val.layers) || [];
      return layers.some(l => l.tag === "camera");
    }

    const camPill = document.getElementById("am-canvas-camera-pill");

    function updateCameraViewModeButton() {
      const hasCam = hasCameraLayerInScene();
      if (btnVmCamera) {
        btnVmCamera.disabled = !hasCam;
        const camImg = btnVmCamera.querySelector("img");
        if (isCameraViewActive && hasCam) {
          btnVmCamera.classList.add("active");
          if (camImg) camImg.src = "./icons/ic_preview_mode_camera_on.svg";
        } else {
          btnVmCamera.classList.remove("active");
          if (camImg) camImg.src = "./icons/ic_preview_mode_camera_off.svg";
        }
      }
      if (camPill) {
        camPill.style.display = (isCameraViewActive && hasCam) ? "flex" : "none";
      }
    }

    function toggleCameraView() {
      if (!hasCameraLayerInScene()) return;
      isCameraViewActive = !isCameraViewActive;
      if (I.setCameraViewEnabled) {
        I.setCameraViewEnabled(isCameraViewActive);
      } else if (I.val2) {
        I.val2.cameraViewEnabled = isCameraViewActive;
        if (I.val2.renderAt) I.val2.renderAt(I.H);
      }
      updateCameraViewModeButton();
    }

    if (camPill) {
      camPill.addEventListener("click", toggleCameraView);
    }

    if (btnPreviewMode) {
      btnPreviewMode.addEventListener("click", () => {
        isViewModeBarOpen = !isViewModeBarOpen;
        if (viewmodeBar) {
          viewmodeBar.style.display = isViewModeBarOpen ? "flex" : "none";
        }
        if (previewModeIcon) {
          previewModeIcon.src = isViewModeBarOpen
            ? "./icons/ic_viewmode_panel_close.svg"
            : "./icons/ic_viewmode_panel_open.svg";
        }
        updateCameraViewModeButton();
      });
    }

    if (btnVmCamera) {
      btnVmCamera.addEventListener("click", toggleCameraView);
    }

    if (btnVmGrid) {
      btnVmGrid.addEventListener("click", () => {
        isGridActive = !isGridActive;
        btnVmGrid.classList.toggle("active", isGridActive);
        const gridImg = btnVmGrid.querySelector("img");
        if (gridImg) {
          gridImg.src = isGridActive
            ? "./icons/ic_preview_mode_grid_on.svg"
            : "./icons/ic_preview_mode_grid_off.svg";
        }
        const stage = document.getElementById("am-canvas-wrapper");
        if (stage) {
          if (isGridActive) {
            stage.style.backgroundImage = "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)";
            stage.style.backgroundSize = "20px 20px";
          } else {
            stage.style.backgroundImage = "";
            stage.style.backgroundSize = "";
          }
        }
      });
    }

    if (btnVmPixel) {
      btnVmPixel.addEventListener("click", () => {
        isPixelPreviewActive = !isPixelPreviewActive;
        btnVmPixel.classList.toggle("active", isPixelPreviewActive);
        const canvas = document.querySelector("#am-canvas-wrapper canvas");
        if (canvas) {
          canvas.style.imageRendering = isPixelPreviewActive ? "pixelated" : "auto";
        }
      });
    }

    if (btnVmZoomIn) {
      btnVmZoomIn.addEventListener("click", () => {
        canvasZoomPercent = Math.min(400, canvasZoomPercent + 25);
        if (vmZoomText) vmZoomText.textContent = `${canvasZoomPercent}%`;
        applyCanvasZoom();
      });
    }

    if (btnVmZoomOut) {
      btnVmZoomOut.addEventListener("click", () => {
        canvasZoomPercent = Math.max(25, canvasZoomPercent - 25);
        if (vmZoomText) vmZoomText.textContent = `${canvasZoomPercent}%`;
        applyCanvasZoom();
      });
    }

    function applyCanvasZoom() {
      const wrapper = document.getElementById("am-canvas-wrapper");
      if (wrapper) {
        wrapper.style.transform = `scale(${canvasZoomPercent / 100})`;
        wrapper.style.transformOrigin = "center center";
      }
    }

    window.omUpdateCameraStatus = updateCameraViewModeButton;

    // Authentic Alight Motion Timecode & FPS Sync
    function formatAmTime(ms, fps = 30) {
      if (isNaN(ms) || ms < 0) ms = 0;
      const totalSec = ms / 1000;
      const m = Math.floor(totalSec / 60);
      const s = Math.floor(totalSec % 60);
      const hundredths = Math.floor((totalSec % 1) * 100);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
    }

    window.omOnTimeUpdate = (currentTime, totalTime, fps) => {
      const curStr = formatAmTime(currentTime, fps);
      const navTime = document.getElementById("am-nav-time");
      const navFps = document.getElementById("am-nav-fps");
      const infoTime = document.getElementById("am-info-time");
      const capBadge = document.getElementById("tl-cap-badge");

      if (navTime) navTime.textContent = curStr;
      if (navFps) navFps.textContent = `${fps || 30} FPS`;
      if (infoTime) infoTime.textContent = curStr;
      if (capBadge) capBadge.textContent = curStr;
    };

    window.omOnPlayheadBookmarkState = (hasNear) => {
      const navTimeChip = document.getElementById("am-nav-timecode");
      const btnBm = document.getElementById("am-btn-bookmark");
      const capBadge = document.getElementById("tl-cap-badge");
      if (navTimeChip) navTimeChip.classList.toggle("bookmark-active", hasNear);
      if (btnBm) btnBm.classList.toggle("active", hasNear);
      if (capBadge) capBadge.classList.toggle("bookmark-active", hasNear);
    };

    let scrubStartMs = 0;
    let infobarTimer = null;
    window.omOnScrubStateChanged = (isScrubbing, currentMs, startMs) => {
      const overlay = document.getElementById("am-infobar-overlay");
      const infoOffset = document.getElementById("am-info-offset");
      if (!overlay) return;
      if (isScrubbing) {
        clearTimeout(infobarTimer);
        overlay.classList.add("on");
        if (startMs != null) scrubStartMs = startMs;
        const offsetSec = ((currentMs || 0) - (scrubStartMs || 0)) / 1000;
        const sign = offsetSec >= 0 ? "+" : "";
        if (infoOffset) infoOffset.textContent = `${sign}${offsetSec.toFixed(2)}s`;
      } else {
        clearTimeout(infobarTimer);
        infobarTimer = setTimeout(() => {
          overlay.classList.remove("on");
        }, 400);
      }
    };

    // Multi-Select Top Bar (activity_edit_selectbar.xml) & Bottom Bar (activity_edit_select_bottomvar.xml)
    const btnSelCancel = document.getElementById("am-btn-sel-cancel");
    const btnSelGroup = document.getElementById("am-btn-sel-group");
    const btnSelMask = document.getElementById("am-btn-sel-mask");
    const btnSelExclude = document.getElementById("am-btn-sel-exclude");
    const btnSelDel = document.getElementById("am-btn-sel-del");
    const selCount = document.getElementById("am-select-count");
    const navDefault = document.getElementById("am-navbar-default");
    const navElem = document.getElementById("am-navbar-element");
    const navSelect = document.getElementById("am-navbar-select");
    const selNormalHolder = document.getElementById("am-sel-normal-holder");
    const selAlignHolder = document.getElementById("am-sel-screen-align-holder");
    const btnSelAlignToggle = document.getElementById("am-btn-sel-align-toggle");
    const btnSelAlignBack = document.getElementById("am-btn-sel-align-back");

    if (btnSelCancel) btnSelCancel.addEventListener("click", () => I.omMultiClear && I.omMultiClear());
    if (btnSelGroup) btnSelGroup.addEventListener("click", () => I.omMultiGroup && I.omMultiGroup("normal"));
    if (btnSelMask) btnSelMask.addEventListener("click", () => I.omMultiGroup && I.omMultiGroup("mask"));
    if (btnSelExclude) btnSelExclude.addEventListener("click", () => I.omMultiGroup && I.omMultiGroup("exclude"));
    if (btnSelDel) btnSelDel.addEventListener("click", () => I.omMultiDelete && I.omMultiDelete());

    if (btnSelAlignToggle) {
      btnSelAlignToggle.addEventListener("click", () => {
        if (selNormalHolder) selNormalHolder.style.display = "none";
        if (selAlignHolder) selAlignHolder.style.display = "flex";
      });
    }
    if (btnSelAlignBack) {
      btnSelAlignBack.addEventListener("click", () => {
        if (selAlignHolder) selAlignHolder.style.display = "none";
        if (selNormalHolder) selNormalHolder.style.display = "flex";
      });
    }

    // Alignment Screen Buttons
    const btnAlignLeft = document.getElementById("am-btn-align-left-screen");
    const btnAlignCenterH = document.getElementById("am-btn-align-center-h-screen");
    const btnAlignRight = document.getElementById("am-btn-align-right-screen");
    const btnAlignTop = document.getElementById("am-btn-align-top-screen");
    const btnAlignCenterV = document.getElementById("am-btn-align-center-v-screen");
    const btnAlignBottom = document.getElementById("am-btn-align-bottom-screen");
    const btnAlignDistribV = document.getElementById("am-btn-align-distrib-v-screen");
    const btnAlignDistribH = document.getElementById("am-btn-align-distrib-h-screen");

    if (btnAlignLeft) btnAlignLeft.addEventListener("click", () => I.omMultiAlignScreen && I.omMultiAlignScreen("left"));
    if (btnAlignCenterH) btnAlignCenterH.addEventListener("click", () => I.omMultiAlignScreen && I.omMultiAlignScreen("center-h"));
    if (btnAlignRight) btnAlignRight.addEventListener("click", () => I.omMultiAlignScreen && I.omMultiAlignScreen("right"));
    if (btnAlignTop) btnAlignTop.addEventListener("click", () => I.omMultiAlignScreen && I.omMultiAlignScreen("top"));
    if (btnAlignCenterV) btnAlignCenterV.addEventListener("click", () => I.omMultiAlignScreen && I.omMultiAlignScreen("center-v"));
    if (btnAlignBottom) btnAlignBottom.addEventListener("click", () => I.omMultiAlignScreen && I.omMultiAlignScreen("bottom"));
    if (btnAlignDistribV) btnAlignDistribV.addEventListener("click", () => I.omMultiAlignScreen && I.omMultiAlignScreen("distribute-v"));
    if (btnAlignDistribH) btnAlignDistribH.addEventListener("click", () => I.omMultiAlignScreen && I.omMultiAlignScreen("distribute-h"));

    // Multi-Select Bottom Bar Buttons (activity_edit_select_bottomvar.xml)
    const btnMultiTrimLeft = document.getElementById("am-btn-multi-trim-left");
    const btnMultiSplit = document.getElementById("am-btn-multi-split");
    const btnMultiTrimRight = document.getElementById("am-btn-multi-trim-right");
    const btnAlignLeftTl = document.getElementById("am-btn-align-left-tl");
    const btnAlignDistribTl = document.getElementById("am-btn-align-distrib-tl");
    const btnAlignRightTl = document.getElementById("am-btn-align-right-tl");

    if (btnMultiTrimLeft) btnMultiTrimLeft.addEventListener("click", () => I.omTrimSide && I.omTrimSide("l"));
    if (btnMultiSplit) btnMultiSplit.addEventListener("click", () => I.splitLayerAt && I.splitLayerAt());
    if (btnMultiTrimRight) btnMultiTrimRight.addEventListener("click", () => I.omTrimSide && I.omTrimSide("r"));
    if (btnAlignLeftTl) btnAlignLeftTl.addEventListener("click", () => I.omMultiAlignTimeline && I.omMultiAlignTimeline("left"));
    if (btnAlignDistribTl) btnAlignDistribTl.addEventListener("click", () => I.omMultiAlignTimeline && I.omMultiAlignTimeline("distribute"));
    if (btnAlignRightTl) btnAlignRightTl.addEventListener("click", () => I.omMultiAlignTimeline && I.omMultiAlignTimeline("right"));

    window.omOnMultiSelectChanged = (ids) => {
      const count = ids ? ids.length : 0;
      const elemPanel = document.getElementById("am-element-edit-panel");
      const tlView = document.getElementById("am-timeline-view");
      const selectBottomBar = document.getElementById("am-select-bottom-bar");
      const fabBtn = document.getElementById("am-fab-add");
      const tlOverflow = document.getElementById("am-timeline-overflow-btn");

      if (count > 0) {
        if (navDefault) navDefault.style.display = "none";
        if (navElem) navElem.style.display = "none";
        if (navSelect) navSelect.style.display = "flex";
        if (selNormalHolder) selNormalHolder.style.display = "flex";
        if (selAlignHolder) selAlignHolder.style.display = "none";
        if (selCount) selCount.textContent = `${count} terpilih`;
        if (elemPanel) elemPanel.style.display = "none";
        if (tlView) tlView.style.display = "flex";
        if (selectBottomBar) selectBottomBar.style.display = "flex";
        if (fabBtn) fabBtn.style.display = "none";
        if (tlOverflow) tlOverflow.style.display = "none";
      } else {
        if (navSelect) navSelect.style.display = "none";
        if (selectBottomBar) selectBottomBar.style.display = "none";
        if (fabBtn) fabBtn.style.display = "flex";
        if (tlOverflow) tlOverflow.style.display = "flex";
        if (uiState.currentSelectedLayer) {
          if (navElem) navElem.style.display = "flex";
          if (elemPanel) elemPanel.style.display = "flex";
          if (tlView) tlView.style.display = isDockMode() ? "flex" : "none";
        } else {
          if (navDefault) navDefault.style.display = "flex";
          if (tlView) tlView.style.display = "flex";
        }
        if (typeof updateDockLayout === 'function') updateDockLayout();
      }
    };

    // Group Navigation (Up / Exit Group)
    const btnGroupUp = document.getElementById("am-btn-group-up");
    if (btnGroupUp) {
      btnGroupUp.addEventListener("click", () => {
        if (I.omExitGroup) I.omExitGroup();
      });
    }

    window.omOnGroupStateChanged = (depth, pathTitle) => {
      if (btnGroupUp) btnGroupUp.style.display = depth > 0 ? "flex" : "none";
      const projTitle = document.getElementById("am-project-title");
      if (projTitle && depth > 0 && pathTitle) {
        projTitle.value = pathTitle;
      }
    };

    // Floating '+' Add Button
    const fabAdd = document.getElementById("am-fab-add");
    const closeAdd = document.getElementById("am-btn-close-add");
    if (fabAdd) fabAdd.addEventListener("click", openAddPopup);
    if (closeAdd) closeAdd.addEventListener("click", closeAddPopup);

    // Quick text add
    const quickText = document.getElementById("am-btn-quick-text");
    if (quickText) {
      quickText.addEventListener("click", () => {
        closeAddPopup();
        const l = callUiAction('addTextLayer', );
        if (l) openTextEditor(l);
      });
    }

    const quickDraw = document.getElementById("am-btn-quick-draw");
    if (quickDraw) {
      quickDraw.addEventListener("click", () => {
        closeAddPopup();
        openDrawingMode();
      });
    }

    const quickVector = document.getElementById("am-btn-quick-vector");
    if (quickVector) {
      quickVector.addEventListener("click", () => {
        closeAddPopup();
        openDrawingMode();
      });
    }

    // Media tab in Add Popup
    const addTabs = document.querySelectorAll(".am-add-tab-item");
    addTabs.forEach(t => {
      t.addEventListener("click", () => {
        addTabs.forEach(x => x.classList.remove("active"));
        t.classList.add("active");
        const tab = t.dataset.tab;
        const area = document.getElementById("am-add-content-area");
        if (!area) return;
        if (tab === "shape") renderAddShapes();
        else if (tab === "media") {
          renderAddMedia(area);
        } else if (tab === "audio") {
          renderAddAudio(area);
        } else if (tab === "object") {
          renderAddObjects();
        } else {
          area.innerHTML = `<div style="padding:20px;color:#888;font-size:12px;width:100%;text-align:center;">Kategori ${tab} siap digunakan</div>`;
        }
      });
    });

    // Top Settings and Share (Export)
    const btnSettings = document.getElementById("am-btn-settings");
    const btnShare = document.getElementById("am-btn-share");
    const btnExit = document.getElementById("am-btn-exit");

    if (btnSettings) {
      btnSettings.addEventListener("click", () => {
        openProjectSettings();
      });
    }
    if (btnShare) {
      btnShare.addEventListener("click", () => {
        openExportSheet();
      });
    }
    if (btnExit) {
      btnExit.addEventListener("click", async () => {
        if (I.omSaveProject) {
          try { await I.omSaveProject(); } catch (e) {}
        }
        const home = document.getElementById("am-home-screen");
        const root = document.getElementById("am-mobile-root");
        if (root) root.style.display = "none";
        if (home) {
          home.classList.remove("hidden");
          loadHomeProjects();
          const activeTab = home.querySelector(".am-home-tab.active");
          if (activeTab) updateTabIndicator(activeTab);
        }
        if (history.pushState && location.pathname !== "/") {
          history.pushState({ page: "home" }, "", "/");
        }
      });
    }

    // Project title rename & auto-save
    const projTitleInput = document.getElementById("am-project-title");
    if (projTitleInput) {
      const saveTitle = () => {
        const t = projTitleInput.value.trim();
        if (!t) return;
        if (I.val) {
          I.val.title = t;
        }
        if (I.omSaveProject) {
          I.omSaveProject();
        } else if (I.omScheduleSave) {
          I.omScheduleSave();
        }
      };
      projTitleInput.addEventListener("change", saveTitle);
      projTitleInput.addEventListener("blur", saveTitle);
      projTitleInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") projTitleInput.blur();
      });
    }

    // Layer Parenting Popup (layer_parent_menu_popup.xml)
    let activeParentPopup = null;

    function closeLayerParentPopup() {
      if (activeParentPopup) {
        activeParentPopup.remove();
        activeParentPopup = null;
      }
    }

    function updateParentButtonState(layer) {
      const btnParent = document.getElementById("am-btn-elem-parent");
      if (!btnParent) return;
      const hasParent = !!(layer && layer.parentId);
      if (hasParent) {
        btnParent.classList.add("has-parent");
        const parentName = (layer.parentLayer && (layer.parentLayer.label || layer.parentLayer.id)) || layer.parentId;
        btnParent.setAttribute("title", "Parent: " + parentName);
      } else {
        btnParent.classList.remove("has-parent");
        btnParent.setAttribute("title", "Parenting Layer");
      }
    }

    function openLayerParentPopup(anchorEl) {
      closeLayerParentPopup();
      if (!uiState.currentSelectedLayer) return;

      const I = window.__AM_INTERNAL || {};
      const layers = (I.val && I.val.layers) || [];

      const popup = document.createElement("div");
      popup.id = "am-parent-popup";
      popup.className = "am-parent-popup";

      const wouldCauseCycle = (target, candidate) => {
        if (!target || !candidate) return false;
        if (target.id === candidate.id) return true;
        let cur = candidate;
        let count = 0;
        while (cur && count++ < 32) {
          if (cur.id === target.id) return true;
          if (!cur.parentId) break;
          cur = cur.parentLayer || (I.val && I.val.layerById ? I.val.layerById.get(cur.parentId) : null);
          if (!cur && I.val && I.val.layers) {
            cur = I.val.layers.find(l => l.id === candidate.parentId);
          }
        }
        return false;
      };

      const isNoneSelected = !uiState.currentSelectedLayer.parentId;
      let itemsHtml = '';
      const displayLayers = [...layers].reverse();

      for (const l of displayLayers) {
        const isSelf = (l.id === uiState.currentSelectedLayer.id);
        const isCycle = wouldCauseCycle(uiState.currentSelectedLayer, l);
        const isDisabled = isSelf || isCycle;
        const isCurrentParent = (uiState.currentSelectedLayer.parentId === l.id);

        let iconSrc = './icons/ac_add_shape.svg';
        let tagColor = '#3366ff';
        let subText = '';

        if (l.tag === 'nullobj') {
          iconSrc = './icons/ic_null.svg';
          tagColor = '#00ffa8';
          subText = 'Objek Null';
        } else if (l.tag === 'camera') {
          iconSrc = './icons/ic_camera_outline.svg';
          tagColor = '#00c3ff';
          subText = 'Kamera';
        } else if (l.tag === 'embedScene' || l.tag === 'group' || (I.isGroup && I.isGroup(l))) {
          iconSrc = './icons/ac_ic_groupelements.svg';
          tagColor = '#a370f7';
          subText = 'Grup';
        } else if (l.tag === 'text') {
          iconSrc = './icons/ac_edit_text.svg';
          tagColor = '#ff9c00';
          subText = 'Teks';
        } else if (l.tag === 'audio') {
          iconSrc = './icons/ac_ic_audio.svg';
          tagColor = '#5cdbd3';
          subText = 'Audio';
        } else if (l.fillType === 'media' || l.fillImage || l.fillVideo) {
          iconSrc = './icons/ic_add_imagevideo.svg';
          tagColor = '#ff5c7c';
          subText = 'Media';
        }

        itemsHtml += `
          <div class="am-parent-item ${isCurrentParent ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}" data-layer-id="${l.id}">
            <div class="am-parent-select-view"></div>
            <div class="am-parent-tag-color" style="background:${tagColor};"></div>
            <div class="am-parent-icon">
              <img src="${iconSrc}" alt="${l.tag}">
            </div>
            <div class="am-parent-labels">
              <span class="am-parent-label">${l.label || l.id || 'Layer'}</span>
              ${subText ? `<span class="am-parent-sublabel">${subText}</span>` : ''}
            </div>
            <div class="am-parent-end-icon" style="${isCurrentParent ? '' : 'display:none;'}">
              <img src="./icons/ic_parent_of_layer.svg" alt="Parent">
            </div>
            <div class="am-parent-disable-view"></div>
          </div>
        `;
      }

      popup.innerHTML = `
        <div class="am-parent-card">
          <div class="am-parent-none ${isNoneSelected ? 'selected' : ''}" id="am-parent-item-none">
            <div class="am-parent-select-view"></div>
            <div class="am-parent-none-icon">
              <img src="./icons/ic_none_circle.svg" alt="None">
            </div>
            <div class="am-parent-labels">
              <span class="am-parent-none-label">Tidak ada</span>
            </div>
            <div class="am-parent-end-icon" style="${isNoneSelected ? '' : 'display:none;'}">
              <img src="./icons/ic_parent_of_layer.svg" alt="Selected">
            </div>
          </div>
          <div class="am-parent-divider"></div>
          <div class="am-parent-list" id="am-parent-layer-list">
            ${itemsHtml}
          </div>
        </div>
      `;

      document.body.appendChild(popup);
      activeParentPopup = popup;

      if (anchorEl) {
        const rect = anchorEl.getBoundingClientRect();
        const popupWidth = 260;
        let left = rect.right - popupWidth;
        if (left < 8) left = 8;
        popup.style.top = (rect.bottom + 6) + 'px';
        popup.style.left = left + 'px';
      }

      const noneBtn = popup.querySelector("#am-parent-item-none");
      if (noneBtn) {
        noneBtn.addEventListener("click", () => {
          closeLayerParentPopup();
          if (I.setLayerParent) {
            I.setLayerParent(uiState.currentSelectedLayer, '');
          } else {
            uiState.currentSelectedLayer.parentId = '';
            uiState.currentSelectedLayer.parentLayer = null;
            if (I.resolveHierarchy) I.resolveHierarchy();
            I.V = true;
            if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
          }
          updateParentButtonState(uiState.currentSelectedLayer);
        });
      }

      popup.querySelectorAll(".am-parent-item:not(.disabled)").forEach(item => {
        item.addEventListener("click", () => {
          const targetId = item.dataset.layerId;
          closeLayerParentPopup();
          if (!targetId) return;
          if (I.setLayerParent) {
            I.setLayerParent(uiState.currentSelectedLayer, targetId);
          } else {
            uiState.currentSelectedLayer.parentId = targetId;
            if (I.resolveHierarchy) I.resolveHierarchy();
            I.V = true;
            if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
          }
          updateParentButtonState(uiState.currentSelectedLayer);
        });
      });

      const closeHandler = (ev) => {
        if (!popup.contains(ev.target) && ev.target !== anchorEl && !anchorEl.contains(ev.target)) {
          closeLayerParentPopup();
          document.removeEventListener("pointerdown", closeHandler);
        }
      };
      setTimeout(() => document.addEventListener("pointerdown", closeHandler), 20);
    }

    // Element action bar controls
    const elemBack = document.getElementById("am-btn-elem-back");
    const elemParent = document.getElementById("am-btn-elem-parent");
    const elemDelete = document.getElementById("am-btn-elem-delete");
    const elemOverflow = document.getElementById("am-btn-elem-overflow");
    const elemTitleInput = document.getElementById("am-elem-title");

    if (elemTitleInput) {
      const saveElemTitle = () => {
        if (!uiState.currentSelectedLayer) return;
        const t = elemTitleInput.value.trim();
        if (t) {
          uiState.currentSelectedLayer.label = t;
          I.V = true;
          if (I.bind4) I.bind4();
          if (I.omScheduleSave) I.omScheduleSave();
        }
      };
      elemTitleInput.addEventListener("change", saveElemTitle);
      elemTitleInput.addEventListener("blur", saveElemTitle);
      elemTitleInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") elemTitleInput.blur();
      });
    }

    if (elemBack) {
      elemBack.addEventListener("click", () => {
        if (I.deselectLayer) I.deselectLayer();
      });
    }
    if (elemParent) {
      elemParent.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!uiState.currentSelectedLayer) return;
        openLayerParentPopup(elemParent);
      });
    }
    if (elemDelete) {
      elemDelete.addEventListener("click", () => {
        if (uiState.currentSelectedLayer && I.deleteLayer) {
          I.deleteLayer(uiState.currentSelectedLayer);
          if (I.deselectLayer) I.deselectLayer();
        }
      });
    }
    if (elemOverflow) {
      elemOverflow.addEventListener("click", (e) => {
        if (!uiState.currentSelectedLayer) return;
        const existing = document.getElementById("am-layer-overflow-menu");
        if (existing) { existing.remove(); return; }

        const menu = document.createElement("div");
        menu.id = "am-layer-overflow-menu";
        menu.style.cssText = "position:absolute;top:46px;right:10px;background:#1a1d26;border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,0.6);z-index:999;display:flex;flex-direction:column;gap:4px;min-width:160px;";

        const isGrp = I.isGroup && I.isGroup(uiState.currentSelectedLayer);
        const items = [];
        if (isGrp) {
          items.push({ text: "Edit Isi Grup", icon: "./icons/ac_ic_groupelements.svg", action: () => I.omEnterGroup && I.omEnterGroup(uiState.currentSelectedLayer) });
          items.push({ text: "Buka Grup (Ungroup)", icon: "./icons/ic_exclude_group_bl.svg", action: () => I.omUngroup && I.omUngroup(uiState.currentSelectedLayer) });
        }
        items.push({ text: "Duplikat Layer", icon: "./icons/ic_layer_copy_paste_menu.svg", action: () => I.duplicateLayer && I.duplicateLayer(uiState.currentSelectedLayer) });
        items.push({ text: "Hapus Layer", icon: "./icons/ac_ic_delete.svg", danger: true, action: () => {
          if (I.deleteLayer) I.deleteLayer(uiState.currentSelectedLayer);
          if (I.deselectLayer) I.deselectLayer();
          uiState.currentSelectedLayer = null;
        }});

        items.forEach(it => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.style.cssText = `background:transparent;border:0;color:${it.danger ? "#ff5252" : "#ffffff"};padding:8px 12px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;border-radius:6px;cursor:pointer;text-align:left;width:100%;`;
          btn.innerHTML = `<img src="${it.icon}" style="width:16px;height:16px;filter:${it.danger ? "none" : "brightness(0) invert(1)"}"><span>${it.text}</span>`;
          btn.addEventListener("click", () => {
            menu.remove();
            it.action();
          });
          menu.appendChild(btn);
        });

        document.body.appendChild(menu);
        const closeMenu = (ev) => {
          if (!menu.contains(ev.target) && ev.target !== elemOverflow && !elemOverflow.contains(ev.target)) {
            menu.remove();
            document.removeEventListener("pointerdown", closeMenu);
          }
        };
        setTimeout(() => document.addEventListener("pointerdown", closeMenu), 20);
      });
    }

    // Keyboard shortcuts: Escape to exit layer/subpanel, Backspace/Delete to remove selected layer
    window.addEventListener("keydown", (e) => {
      const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
      const isInput = tag === "input" || tag === "textarea" || (document.activeElement && document.activeElement.isContentEditable);

      if (e.key === "Escape") {
        if (isInput) {
          document.activeElement.blur();
          return;
        }
        if (activeCopyPastePopup) {
          closeCopyPastePopup();
          return;
        }
        if (activeParentPopup) {
          closeLayerParentPopup();
          return;
        }
        if (liveShapeState.activeLiveShapeLayer) {
          closeLiveShape(true);
          return;
        }
        if (liveShapeState.activeEditPointsLayer) {
          closeEditPoints(true);
          return;
        }
        if (getActiveTextEditorLayer()) {
          closeTextEditor(true);
          return;
        }
        const sub = document.getElementById("am-subpanel-container");
        if (sub && sub.classList.contains("open")) {
          closeSubpanel();
          return;
        }
        if (uiState.isAddPopupOpen) {
          closeAddPopup();
          return;
        }
        const fxSheet = document.getElementById("am-effect-picker-sheet");
        if (fxSheet) {
          fxSheet.remove();
          return;
        }
        if (typeof window.omCloseMoveTransform === "function") {
          window.omCloseMoveTransform();
        }
        if (I.deselectLayer) {
          I.deselectLayer();
        }
        uiState.currentSelectedLayer = null;
        return;
      }

      if ((e.key === "Backspace" || e.key === "Delete") && !isInput) {
        const target = uiState.currentSelectedLayer || (I.val && I.val.layers && I.val2 && I.val2.debugSelectedLayerId && I.val.layers.find(x => x.id === I.val2.debugSelectedLayerId));
        if (target && I.deleteLayer) {
          e.preventDefault();
          I.deleteLayer(target);
          if (I.deselectLayer) I.deselectLayer();
          uiState.currentSelectedLayer = null;
        }
        return;
      }
    });

    // Element edit panel buttons
    const btnTrimLeft = document.getElementById("am-btn-trim-left");
    const btnSplit = document.getElementById("am-btn-split");
    const btnTrimRight = document.getElementById("am-btn-trim-right");
    const btnAudio = document.getElementById("am-btn-audio");
    const btnMoveTrans = document.getElementById("am-btn-movetransform");
    const btnEditContext = document.getElementById("am-btn-editcontext");
    const btnEffects = document.getElementById("am-btn-effects");
    const btnColorFill = document.getElementById("am-btn-colorfill");
    const btnBorderShadow = document.getElementById("am-btn-bordershadow");
    const btnBlendOpacity = document.getElementById("am-btn-blendopacity");

    const btnSpeed = document.getElementById("am-btn-speed");
    if (btnSpeed) {
      btnSpeed.addEventListener("click", () => {
        openSubpanel("Kecepatan & Retiming", renderSpeedControl);
      });
    }
    if (btnTrimLeft) btnTrimLeft.addEventListener("click", () => I.omTrimSide && I.omTrimSide("l", uiState.currentSelectedLayer));
    if (btnSplit) btnSplit.addEventListener("click", () => I.splitLayerAt && I.splitLayerAt(uiState.currentSelectedLayer));
    if (btnTrimRight) btnTrimRight.addEventListener("click", () => I.omTrimSide && I.omTrimSide("r", uiState.currentSelectedLayer));
    if (btnAudio) {
      btnAudio.addEventListener("click", () => {
        openSubpanel("Volume & Audio", renderAudioVolume);
      });
    }
    if (btnBorderShadow) {
      btnBorderShadow.addEventListener("click", () => {
        openSubpanel("Batas & Bayangan", renderBorderShadow);
      });
    }
    if (btnMoveTrans) {
      btnMoveTrans.addEventListener("click", () => {
        openSubpanel("Move & Transform", renderMoveTransform);
      });
    }
    const elemPanel = document.getElementById("am-element-edit-panel");
    const subpanel = document.getElementById("am-subpanel-container");
    const subpanelContent = document.getElementById("am-subpanel-content");
    const navSetting = document.getElementById("am-navbar-setting");
    const navSettingTitle = document.getElementById("am-setting-title");
    const navSettingBack = document.getElementById("am-btn-setting-back");

    function openSubpanel(title, renderFn) {
      if (!uiState.currentSelectedLayer) return;
      if (elemPanel) elemPanel.style.display = "none";
      if (navElem) navElem.style.display = "none";
      if (navDefault) navDefault.style.display = "none";
      if (navSetting) {
        navSetting.style.display = "flex";
        if (navSettingTitle) navSettingTitle.textContent = title;
      }
      if (subpanel) {
        subpanel.classList.add("open");
        if (subpanelContent) {
          subpanelContent.innerHTML = "";
          renderFn(subpanelContent, uiState.currentSelectedLayer);
        }
      }
      if (typeof updateDockLayout === 'function') {
        const badge = document.getElementById("am-dock-subpanel-badge");
        if (badge) {
          badge.textContent = " › " + title;
          badge.style.display = "inline-block";
        }
        updateDockLayout();
      }
    }

    function closeSubpanel() {
      if (subpanel) subpanel.classList.remove("open");
      if (navSetting) navSetting.style.display = "none";
      if (uiState.currentSelectedLayer) {
        if (navElem) navElem.style.display = "flex";
        if (elemPanel) elemPanel.style.display = "flex";
      } else {
        if (navDefault) navDefault.style.display = "flex";
      }
      if (typeof updateDockLayout === 'function') {
        const badge = document.getElementById("am-dock-subpanel-badge");
        if (badge) badge.style.display = "none";
        updateDockLayout();
      }
    }

    if (navSettingBack) navSettingBack.addEventListener("click", closeSubpanel);
    window.omCloseSubpanel = closeSubpanel;

    const btnCamera = document.getElementById("am-btn-camera");
    if (btnCamera) {
      btnCamera.addEventListener("click", () => {
        if (!uiState.currentSelectedLayer) return;
        openSubpanel("Opsi Kamera", renderCameraOptions);
      });
    }

    if (btnEditContext) {
      btnEditContext.addEventListener("click", () => {
        if (!uiState.currentSelectedLayer) return;
        if (uiState.currentSelectedLayer.tag === "camera") {
          openSubpanel("Opsi Kamera", renderCameraOptions);
        } else if (I.isGroup && I.isGroup(uiState.currentSelectedLayer)) {
          if (I.omEnterGroup) I.omEnterGroup(uiState.currentSelectedLayer);
        } else if (uiState.currentSelectedLayer.tag === "text") {
          openTextEditor(uiState.currentSelectedLayer);
        } else if (uiState.currentSelectedLayer.path || uiState.currentSelectedLayer.points || uiState.currentSelectedLayer.tag === "drawing" || uiState.currentSelectedLayer.tag === "vector") {
          openEditPoints(uiState.currentSelectedLayer);
        } else {
          openLiveShape(uiState.currentSelectedLayer);
        }
      });
    }

    const btnLsBack = document.getElementById("am-btn-liveshape-back");
    const btnLsAspect = document.getElementById("am-btn-liveshape-aspect");
    const imgLsAspect = document.getElementById("am-img-liveshape-aspect");
    const btnLsCenter = document.getElementById("am-btn-liveshape-center");
    const imgLsCenter = document.getElementById("am-img-liveshape-center");

    if (btnLsBack) btnLsBack.addEventListener("click", () => closeLiveShape(true));
    if (btnLsAspect) {
      btnLsAspect.addEventListener("click", () => {
        liveShapeState.isShapeRatioLocked = !liveShapeState.isShapeRatioLocked;
        btnLsAspect.classList.toggle("active", liveShapeState.isShapeRatioLocked);
        if (imgLsAspect) {
          imgLsAspect.src = liveShapeState.isShapeRatioLocked ? "./icons/ic_shape_aspect_lock.svg" : "./icons/ic_shape_aspect_unlock.svg";
        }
      });
    }
    if (btnLsCenter) {
      btnLsCenter.addEventListener("click", () => {
        liveShapeState.isShapeFromCenter = !liveShapeState.isShapeFromCenter;
        btnLsCenter.classList.toggle("active", liveShapeState.isShapeFromCenter);
        if (imgLsCenter) {
          imgLsCenter.src = liveShapeState.isShapeFromCenter ? "./icons/ic_shape_size_from_center.svg" : "./icons/ic_shape_size_from_corner.svg";
        }
      });
    }

    const btnEpBack1 = document.getElementById("am-btn-editpoints-back");
    const btnEpBack2 = document.getElementById("am-ep-btn-back");
    if (btnEpBack1) btnEpBack1.addEventListener("click", () => closeEditPoints(true));
    if (btnEpBack2) btnEpBack2.addEventListener("click", () => closeEditPoints(true));

    const btnModePoints = document.getElementById("am-btn-mode-points");
    const btnModeKf = document.getElementById("am-btn-mode-keyframes");
    const btnOpenClose = document.getElementById("am-ep-btn-openclose");
    const btnCurveType = document.getElementById("am-ep-btn-curvetype");
    const btnAddDel = document.getElementById("am-ep-btn-adddelpoint");
    const btnKfToggle = document.getElementById("am-ep-btn-kf-toggle");
    const btnKfCurve = document.getElementById("am-ep-btn-kf-curve");

    if (btnModePoints && btnModeKf) {
      btnModePoints.addEventListener("click", () => {
        liveShapeState.epIsKeyframeMode = false;
        btnModePoints.classList.add("active");
        btnModeKf.classList.remove("active");
        if (btnOpenClose) btnOpenClose.style.display = "flex";
        if (btnCurveType) btnCurveType.style.display = "flex";
        if (btnAddDel) btnAddDel.style.display = "flex";
        if (btnKfToggle) btnKfToggle.style.display = "none";
        if (btnKfCurve) btnKfCurve.style.display = "none";
      });
      btnModeKf.addEventListener("click", () => {
        liveShapeState.epIsKeyframeMode = true;
        btnModeKf.classList.add("active");
        btnModePoints.classList.remove("active");
        if (btnOpenClose) btnOpenClose.style.display = "none";
        if (btnCurveType) btnCurveType.style.display = "none";
        if (btnAddDel) btnAddDel.style.display = "none";
        if (btnKfToggle) btnKfToggle.style.display = "flex";
        if (btnKfCurve) btnKfCurve.style.display = "flex";
      });
    }

    if (btnKfCurve) {
      btnKfCurve.addEventListener("click", () => {
        if (typeof window.omOpenCurveEditor === "function") {
          const epPanel = document.getElementById("am-editpoints-panel");
          if (epPanel) epPanel.classList.remove("open");
          window.omOpenCurveEditor({
            prop: "points",
            layer: liveShapeState.activeEditPointsLayer,
            title: "Edit Poin",
            onBack: () => {
              if (epPanel) epPanel.classList.add("open");
            }
          });
        }
      });
    }

    if (btnOpenClose) {
      btnOpenClose.addEventListener("click", () => {
        liveShapeState.epIsClosed = !liveShapeState.epIsClosed;
        const img = document.getElementById("am-ep-img-openclose");
        if (img) img.src = liveShapeState.epIsClosed ? "./icons/ac_ic_path_close.svg" : "./icons/ac_ic_path_open.svg";
        applyPointsToLayer();
        renderCanvasOverlay();
      });
    }

    if (btnCurveType) {
      btnCurveType.addEventListener("click", () => {
        if (!liveShapeState.epPoints[liveShapeState.epActiveIdx]) return;
        const pt = liveShapeState.epPoints[liveShapeState.epActiveIdx];
        const img = document.getElementById("am-ep-img-curvetype");
        if (pt.type === "curved") {
          pt.type = "corner";
          pt.in = null;
          pt.out = null;
          if (img) img.src = "./icons/ac_ic_vertex_sharp.svg";
        } else {
          pt.type = "curved";
          const prev = liveShapeState.epPoints[(liveShapeState.epActiveIdx - 1 + liveShapeState.epPoints.length) % liveShapeState.epPoints.length];
          const next = liveShapeState.epPoints[(liveShapeState.epActiveIdx + 1) % liveShapeState.epPoints.length];
          const vx = (next.x - prev.x) * 0.25;
          const vy = (next.y - prev.y) * 0.25;
          pt.in = [pt.x - vx, pt.y - vy];
          pt.out = [pt.x + vx, pt.y + vy];
          if (img) img.src = "./icons/ac_ic_vertex_curved.svg";
        }
        applyPointsToLayer();
        renderCanvasOverlay();
      });
    }

    if (btnAddDel) {
      btnAddDel.addEventListener("click", () => {
        if (liveShapeState.epPoints.length > 3) {
          liveShapeState.epPoints.splice(liveShapeState.epActiveIdx, 1);
          liveShapeState.epActiveIdx = Math.max(0, liveShapeState.epActiveIdx - 1);
        } else {
          const nextIdx = (liveShapeState.epActiveIdx + 1) % liveShapeState.epPoints.length;
          const p1 = liveShapeState.epPoints[liveShapeState.epActiveIdx];
          const p2 = liveShapeState.epPoints[nextIdx];
          const newPt = {
            x: Math.round((p1.x + p2.x) / 2),
            y: Math.round((p1.y + p2.y) / 2),
            type: "corner",
            in: null,
            out: null
          };
          liveShapeState.epPoints.splice(liveShapeState.epActiveIdx + 1, 0, newPt);
          liveShapeState.epActiveIdx = liveShapeState.epActiveIdx + 1;
        }
        applyPointsToLayer();
        updateEditPointsUI();
        renderCanvasOverlay();
      });
    }

    const btnPrevContour = document.getElementById("am-ep-btn-prev-contour");
    const btnNextContour = document.getElementById("am-ep-btn-next-contour");
    if (btnPrevContour) {
      btnPrevContour.addEventListener("click", () => {
        if (!liveShapeState.epPoints.length) return;
        liveShapeState.epActiveIdx = (liveShapeState.epActiveIdx - 1 + liveShapeState.epPoints.length) % liveShapeState.epPoints.length;
        updateEditPointsUI();
        renderCanvasOverlay();
      });
    }
    if (btnNextContour) {
      btnNextContour.addEventListener("click", () => {
        if (!liveShapeState.epPoints.length) return;
        liveShapeState.epActiveIdx = (liveShapeState.epActiveIdx + 1) % liveShapeState.epPoints.length;
        updateEditPointsUI();
        renderCanvasOverlay();
      });
    }

    const epTrackpad = document.getElementById("am-ep-trackpad");
    if (epTrackpad) {
      epTrackpad.addEventListener("pointerdown", (e) => {
        epTrackpad.setPointerCapture(e.pointerId);
        let lx = e.clientX, ly = e.clientY;
        function onMove(ev) {
          const dx = ev.clientX - lx;
          const dy = ev.clientY - ly;
          lx = ev.clientX;
          ly = ev.clientY;
          if (!liveShapeState.epPoints[liveShapeState.epActiveIdx]) return;
          const pt = liveShapeState.epPoints[liveShapeState.epActiveIdx];
          pt.x += dx * 1.5;
          pt.y += dy * 1.5;
          if (pt.in) { pt.in[0] += dx * 1.5; pt.in[1] += dy * 1.5; }
          if (pt.out) { pt.out[0] += dx * 1.5; pt.out[1] += dy * 1.5; }
          applyPointsToLayer();
          renderCanvasOverlay();
        }
        function onUp() {
          epTrackpad.removeEventListener("pointermove", onMove);
          epTrackpad.removeEventListener("pointerup", onUp);
          epTrackpad.removeEventListener("pointercancel", onUp);
        }
        epTrackpad.addEventListener("pointermove", onMove);
        epTrackpad.addEventListener("pointerup", onUp);
        epTrackpad.addEventListener("pointercancel", onUp);
      });
    }
    if (btnEffects) {
      btnEffects.addEventListener("click", () => {
        openSubpanel("Efek", renderEffects);
      });
    }
    if (btnColorFill) {
      btnColorFill.addEventListener("click", () => {
        openSubpanel("Warna & Isi", renderColorFill);
      });
    }
    if (btnBlendOpacity) {
      btnBlendOpacity.addEventListener("click", () => {
        openSubpanel("Blending & Opasitas", renderBlendingOpacity);
      });
    }
    registerUiAction('openSubpanel', openSubpanel);
    registerUiAction('closeSubpanel', closeSubpanel);
    registerUiAction('formatAmTime', formatAmTime);
  }


registerUiAction('updateDockLayout', updateDockLayout);
registerUiAction('addTextLayer', addTextLayer);
registerUiAction('closeAddPopup', closeAddPopup);

export function initMobileUi() {
  onReady(() => {
    setupDom();
    setupHomeScreen();
    bindEvents();
    initTextEditorEvents();
    checkInitialRoute();
  });
  window.omOpenCurveEditor = openAnimationCurvePanel;
  window.omCloseCurveEditor = closeAnimationCurvePanel;
  window.omOpenLiveShape = openLiveShape;
  window.omCloseLiveShape = closeLiveShape;
  window.omOpenEditPoints = openEditPoints;
  window.omCloseEditPoints = closeEditPoints;
  window.omOpenTextEditor = openTextEditor;
  window.omCloseTextEditor = closeTextEditor;
  window.omAddTextLayer = addTextLayer;
  window.addEventListener("popstate", checkInitialRoute);
}
