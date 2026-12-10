import { I, uiState, registerUiAction, callUiAction } from './ui-store.js';
import { escapeHtml } from '../utils/ui-helpers.js';
import { updateDockLayout, isDockMode } from './mobile-dock.js';
import { renderAddShapes, renderAddObjects, renderAddMedia, renderAddAudio, openAddPopup, closeAddPopup } from './mobile-add-popup.js';
import { openDrawingMode } from './drawing.js';
import { openProjectSettings } from './project-settings.js';
import { openExportSheet } from './export-sheet.js';
import { openTextEditor } from './text-editor.js';
import { loadHomeProjects, updateTabIndicator } from './home-screen.js';

export function bindPlaybarEvents(shared) {
  const { openSubpanel, closeSubpanel, formatAmTimeRef } = shared;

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


  formatAmTimeRef.fn = formatAmTime;
  shared.navDefault = navDefault;
  shared.navElem = navElem;
  shared.closeCopyPastePopup = closeCopyPastePopup;
  shared.getActiveCopyPastePopup = () => activeCopyPastePopup;
  registerUiAction('formatAmTime', formatAmTime);
}
