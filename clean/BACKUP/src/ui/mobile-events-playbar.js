import { mcInternal, uiState, registerUiAction, callUiAction } from './ui-store.js';
import { escapeHtml } from './dom-formatting.js';
import { updateDockLayout, isDockMode } from './mobile-dock.js';
import { renderAddShapes, renderAddObjects, renderAddMedia, renderAddAudio, openAddPopup, closeAddPopup } from './mobile-add-popup.js';
import { openDrawingMode } from './drawing.js';
import { openProjectSettings } from './project-settings.js';
import { openExportSheet } from './export-sheet.js';
import { openTextEditor } from './text-editor.js';
import { loadHomeProjects, updateTabIndicator } from './home-screen.js';

export function bindPlaybarEvents(shared) {
  const { openSubpanel, closeSubpanel, formatTimecodeMsRef } = shared;

    const mcInternal = window.__MC_INTERNAL || {};

    const btnPlay = document.getElementById("mc-btn-play");
    const playIcon = document.getElementById("mc-play-icon");
    if (btnPlay) {
      btnPlay.addEventListener("click", () => {
        if (mcInternal.togglePlay) mcInternal.togglePlay();
        updatePlayState();
      });
    }

    function updatePlayState(playing) {
      const isPlaying = playing !== undefined ? playing : mcInternal.isPlaying;
      if (playIcon) {
        playIcon.src = isPlaying ? "./icons/mc_pause.svg" : "./icons/mc_play.svg";
      }
    }
    window.mcOnPlayStateChanged = updatePlayState;

    function initLevelMeterView() {
      const canvas = document.getElementById("mc-level-meter-view");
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

        const isPlaying = !!(mcInternal && mcInternal.isPlaying);
        let targetLevel = 0;

        if (isPlaying) {
          const layers = (mcInternal.activeScene && mcInternal.activeScene.layers) || [];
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

          const grad = ctx.createLinearGradient(0, 0, w, 0);
          grad.addColorStop(0.0, "#FF0000");
          grad.addColorStop(0.2, "#F3C507");
          grad.addColorStop(0.4, "#00FF36");
          grad.addColorStop(0.6, "#00FF36");
          grad.addColorStop(0.8, "#F3C507");
          grad.addColorStop(1.0, "#FF0000");

          ctx.globalAlpha = 0.25;
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          ctx.globalAlpha = 1.0;
          ctx.fillStyle = grad;
          ctx.fillRect(left, 0, right - left, h);
        }

        requestAnimationFrame(renderMeter);
      }

      renderMeter();
    }
    initLevelMeterView();

    const btnPrev = document.getElementById("mc-btn-prevframe");
    const btnNext = document.getElementById("mc-btn-nextframe");
    if (btnPrev) {
      btnPrev.addEventListener("click", (e) => {
        if (e.shiftKey || e.altKey) {
          mcInternal.stepFrame && mcInternal.stepFrame(-1);
        } else if (mcInternal.jumpPrevKeyframeOrBookmark) {
          mcInternal.jumpPrevKeyframeOrBookmark(uiState.currentSelectedLayer);
        } else if (mcInternal.stepFrame) {
          mcInternal.stepFrame(-1);
        }
      });
    }
    if (btnNext) {
      btnNext.addEventListener("click", (e) => {
        if (e.shiftKey || e.altKey) {
          mcInternal.stepFrame && mcInternal.stepFrame(1);
        } else if (mcInternal.jumpNextKeyframeOrBookmark) {
          mcInternal.jumpNextKeyframeOrBookmark(uiState.currentSelectedLayer);
        } else if (mcInternal.stepFrame) {
          mcInternal.stepFrame(1);
        }
      });
    }

    const btnUndo = document.getElementById("mc-btn-undo");
    const btnRedo = document.getElementById("mc-btn-redo");
    if (btnUndo) btnUndo.addEventListener("click", () => mcInternal.undoScene && mcInternal.undoScene());
    if (btnRedo) btnRedo.addEventListener("click", () => mcInternal.redoScene && mcInternal.redoScene());

    function toggleBookmarkAtPlayhead() {
      if (mcInternal.toggleBookmark) {
        mcInternal.toggleBookmark();
      } else if (mcInternal.addBookmark) {
        mcInternal.addBookmark(mcInternal.playheadTimeMs);
      }
    }
    const btnBm = document.getElementById("mc-btn-bookmark");
    if (btnBm) btnBm.addEventListener("click", toggleBookmarkAtPlayhead);

    const btnCopyPaste = document.getElementById("mc-btn-copypaste");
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

      const curLayer = uiState.currentSelectedLayer || (mcInternal.mcLayerCur && mcInternal.mcLayerCur()) || (mcInternal.renderEngine && mcInternal.renderEngine.debugSelectedLayerId && mcInternal.activeScene && mcInternal.activeScene.layers && mcInternal.activeScene.layers.find(x => x.id === mcInternal.renderEngine.debugSelectedLayerId));
      const allLayers = (mcInternal.activeScene && mcInternal.activeScene.layers) || [];
      const multiIds = (mcInternal.mcMulti && mcInternal.mcMulti.size) ? mcInternal.mcMultiIds() : [];
      const selectedCount = multiIds.length || (curLayer ? 1 : 0);
      const allSelected = allLayers.length > 0 && selectedCount >= allLayers.length;
      const hasClipboardLayers = !!(window.__mcClipboardLayers && window.__mcClipboardLayers.length);
      const hasClipboardStyle = !!window.__mcClipboardStyle;
      const hasSelected = selectedCount > 0;

      const popup = document.createElement("div");
      popup.id = "mc-copypaste-popup";
      popup.className = "mc-copypaste-popup";

      popup.innerHTML = `
        <div id="mc-copypaste-menu-view" class="mc-copypaste-view">
          <div class="mc-copypaste-list" id="mc-copypaste-items">
            
            <button type="button" class="mc-copypaste-item" id="mc-cp-selectall">
              <span class="mc-copypaste-item-icon">
                <img src="${allSelected ? './icons/mc_layer_clearselection.svg' : './icons/mc_layer_allmultiselect.svg'}" alt="Select">
              </span>
              <span class="mc-copypaste-item-label">${allSelected ? 'Batal Memilih Semua' : 'Pilih Semua Lapisan'}</span>
            </button>

            
            <button type="button" class="mc-copypaste-item ${!hasSelected ? 'disabled' : ''}" id="mc-cp-duplicate">
              <span class="mc-copypaste-item-icon">
                <img src="./icons/mc_copy_layer.svg" alt="Duplicate">
              </span>
              <span class="mc-copypaste-item-label">${selectedCount > 1 ? `Duplikat ${selectedCount} Lapisan` : 'Duplikat 1 Lapisan'}</span>
            </button>

            
            <button type="button" class="mc-copypaste-item ${!hasSelected ? 'disabled' : ''}" id="mc-cp-copystyle">
              <span class="mc-copypaste-item-icon">
                <img src="./icons/mc_copy_style_layer.svg" alt="Copy Style">
              </span>
              <span class="mc-copypaste-item-label">Salin Gaya Lapisan</span>
            </button>

            
            <button type="button" class="mc-copypaste-item ${!hasSelected ? 'disabled' : ''}" id="mc-cp-copylayer">
              <span class="mc-copypaste-item-icon">
                <img src="./icons/mc_copy_layer.svg" alt="Copy Layer">
              </span>
              <span class="mc-copypaste-item-label">${selectedCount > 1 ? `Salin ${selectedCount} Lapisan` : 'Salin 1 Lapisan'}</span>
            </button>

            
            <button type="button" class="mc-copypaste-item ${!hasClipboardLayers ? 'disabled' : ''}" id="mc-cp-pastelayer">
              <span class="mc-copypaste-item-icon">
                <img src="./icons/mc_paste_layer.svg" alt="Paste Layer">
              </span>
              <span class="mc-copypaste-item-label">${(window.__mcClipboardLayers && window.__mcClipboardLayers.length > 1) ? `Tempel ${window.__mcClipboardLayers.length} Lapisan` : 'Tempel 1 Lapisan'}</span>
            </button>

            
            <button type="button" class="mc-copypaste-item ${(!hasClipboardStyle || !hasSelected) ? 'disabled' : ''}" id="mc-cp-pastestyle">
              <span class="mc-copypaste-item-icon">
                <img src="./icons/mc_paste_style.svg" alt="Paste Style">
              </span>
              <span class="mc-copypaste-item-label">Tempel Gaya</span>
              <span class="mc-copypaste-item-arrow">›</span>
            </button>
          </div>
        </div>

        <div id="mc-copypaste-subview" class="mc-copypaste-view" style="display:none;">
          <div class="mc-pastestyle-header">
            <button type="button" class="mc-pastestyle-back" id="mc-pastestyle-back" title="Kembali">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <span class="mc-pastestyle-title" id="mc-pastestyle-title">Tempel Gaya</span>
          </div>
          <div class="mc-pastestyle-grid">
            <div class="mc-pastestyle-row">
              <button type="button" class="mc-pastestyle-btn active" id="mc-ps-btn-color" data-prop="colorFill" title="Warna & Isi">
                <img src="./icons/mc_colorfill.svg" alt="Color & Fill">
                <span>Warna &amp; Isi</span>
              </button>
              <button type="button" class="mc-pastestyle-btn active" id="mc-ps-btn-border" data-prop="borderShadow" title="Batas & Bayangan">
                <img src="./icons/mc_bordersh.svg" alt="Border & Shadow">
                <span>Batas &amp; Bayangan</span>
              </button>
              <button type="button" class="mc-pastestyle-btn active" id="mc-ps-btn-blend" data-prop="blendingOpacity" title="Blending & Opasitas">
                <img src="./icons/mc_blendop.svg" alt="Blending & Opacity">
                <span>Blending &amp; Opasitas</span>
              </button>
            </div>
            <div class="mc-pastestyle-row">
              <button type="button" class="mc-pastestyle-btn active" id="mc-ps-btn-transform" data-prop="moveTransform" title="Move & Transform">
                <img src="./icons/mc_movetransform.svg" alt="Move & Transform">
                <span>Move &amp; Transform</span>
              </button>
              <button type="button" class="mc-pastestyle-btn active" id="mc-ps-btn-text" data-prop="text" title="Edit Teks">
                <img src="./icons/mc_edit_text.svg" alt="Edit Text">
                <span>Teks</span>
              </button>
              <button type="button" class="mc-pastestyle-btn active" id="mc-ps-btn-effects" data-prop="effects" title="Efek">
                <img src="./icons/mc_effects.svg" alt="Effects">
                <span>Efek</span>
              </button>
              <button type="button" class="mc-pastestyle-btn active" id="mc-ps-btn-speed" data-prop="speed" title="Kecepatan">
                <img src="./icons/mc_speed.svg" alt="Speed">
                <span>Kecepatan</span>
              </button>
            </div>
          </div>
          <div class="mc-pastestyle-footer">
            <button type="button" class="mc-pastestyle-btn-cancel" id="mc-ps-btn-cancel">Batal</button>
            <button type="button" class="mc-pastestyle-btn-paste" id="mc-ps-btn-paste">Tempel</button>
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

      const menuView = popup.querySelector("#mc-copypaste-menu-view");
      const subView = popup.querySelector("#mc-copypaste-subview");
      const titleEl = popup.querySelector("#mc-pastestyle-title");

      const btnSelAll = popup.querySelector("#mc-cp-selectall");
      if (btnSelAll) {
        btnSelAll.addEventListener("click", () => {
          if (allSelected) {
            mcInternal.mcMultiClear && mcInternal.mcMultiClear();
          } else {
            mcInternal.mcMultiSelectAll && mcInternal.mcMultiSelectAll();
          }
          closeCopyPastePopup();
        });
      }

      const btnDup = popup.querySelector("#mc-cp-duplicate");
      if (btnDup && hasSelected) {
        btnDup.addEventListener("click", () => {
          mcInternal.duplicateLayer && mcInternal.duplicateLayer(curLayer);
          closeCopyPastePopup();
        });
      }

      const btnCopySt = popup.querySelector("#mc-cp-copystyle");
      if (btnCopySt && hasSelected) {
        btnCopySt.addEventListener("click", () => {
          mcInternal.mcCopyStyle && mcInternal.mcCopyStyle(curLayer);
          closeCopyPastePopup();
        });
      }

      const btnCopyL = popup.querySelector("#mc-cp-copylayer");
      if (btnCopyL && hasSelected) {
        btnCopyL.addEventListener("click", () => {
          mcInternal.mcCopyLayers && mcInternal.mcCopyLayers();
          closeCopyPastePopup();
        });
      }

      const btnPasteL = popup.querySelector("#mc-cp-pastelayer");
      if (btnPasteL && hasClipboardLayers) {
        btnPasteL.addEventListener("click", () => {
          mcInternal.mcPasteLayers && mcInternal.mcPasteLayers();
          closeCopyPastePopup();
        });
      }

      const btnPasteSt = popup.querySelector("#mc-cp-pastestyle");
      if (btnPasteSt && hasClipboardStyle && hasSelected) {
        btnPasteSt.addEventListener("click", () => {
          menuView.style.display = "none";
          subView.style.display = "block";
        });
      }

      const btnBack = popup.querySelector("#mc-pastestyle-back");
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

      popup.querySelectorAll(".mc-pastestyle-btn").forEach(btn => {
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

      const btnCancel = popup.querySelector("#mc-ps-btn-cancel");
      if (btnCancel) btnCancel.addEventListener("click", closeCopyPastePopup);

      const btnConfirmPaste = popup.querySelector("#mc-ps-btn-paste");
      if (btnConfirmPaste) {
        btnConfirmPaste.addEventListener("click", () => {
          mcInternal.mcPasteStyle && mcInternal.mcPasteStyle(styleOptions);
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

    const navTimecode = document.getElementById("mc-nav-timecode");
    if (navTimecode) navTimecode.addEventListener("click", toggleBookmarkAtPlayhead);

    const infobarTimePill = document.getElementById("mc-infobar-time-pill");
    if (infobarTimePill) infobarTimePill.addEventListener("click", toggleBookmarkAtPlayhead);

    const btnPreviewMode = document.getElementById("mc-btn-previewmode");
    const previewModeIcon = document.getElementById("mc-previewmode-icon");
    const viewmodeBar = document.getElementById("mc-viewmode-bar");
    const btnVmCamera = document.getElementById("mc-btn-vm-camera");
    const btnVmGrid = document.getElementById("mc-btn-vm-grid");
    const btnVmPixel = document.getElementById("mc-btn-vm-pixel");
    const btnVmZoomIn = document.getElementById("mc-btn-vm-zoom-in");
    const btnVmZoomOut = document.getElementById("mc-btn-vm-zoom-out");
    const vmZoomText = document.getElementById("mc-vm-zoom-text");

    let isViewModeBarOpen = false;
    let isCameraViewActive = true;
    let isGridActive = false;
    let isPixelPreviewActive = false;
    let canvasZoomPercent = 100;

    function hasCameraLayerInScene() {
      const layers = (mcInternal.activeScene && mcInternal.activeScene.layers) || [];
      return layers.some(l => l.tag === "camera");
    }

    const camPill = document.getElementById("mc-canvas-camera-pill");

    function updateCameraViewModeButton() {
      const hasCam = hasCameraLayerInScene();
      if (btnVmCamera) {
        btnVmCamera.disabled = !hasCam;
        const camImg = btnVmCamera.querySelector("img");
        if (isCameraViewActive && hasCam) {
          btnVmCamera.classList.add("active");
          if (camImg) camImg.src = "./icons/mc_preview_mode_camera_on.svg";
        } else {
          btnVmCamera.classList.remove("active");
          if (camImg) camImg.src = "./icons/mc_preview_mode_camera_off.svg";
        }
      }
      if (camPill) {
        camPill.style.display = (isCameraViewActive && hasCam) ? "flex" : "none";
      }
    }

    function toggleCameraView() {
      if (!hasCameraLayerInScene()) return;
      isCameraViewActive = !isCameraViewActive;
      if (mcInternal.setCameraViewEnabled) {
        mcInternal.setCameraViewEnabled(isCameraViewActive);
      } else if (mcInternal.renderEngine) {
        mcInternal.renderEngine.cameraViewEnabled = isCameraViewActive;
        if (mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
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
            ? "./icons/mc_viewmode_panel_close.svg"
            : "./icons/mc_viewmode_panel_open.svg";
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
            ? "./icons/mc_preview_mode_grid_on.svg"
            : "./icons/mc_preview_mode_grid_off.svg";
        }
        const stage = document.getElementById("mc-canvas-wrapper");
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
        const canvas = document.querySelector("#mc-canvas-wrapper canvas");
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
      const wrapper = document.getElementById("mc-canvas-wrapper");
      if (wrapper) {
        wrapper.style.transform = `scale(${canvasZoomPercent / 100})`;
        wrapper.style.transformOrigin = "center center";
      }
    }

    window.mcUpdateCameraStatus = updateCameraViewModeButton;

    function formatTimecodeMs(ms, fps = 30) {
      if (isNaN(ms) || ms < 0) ms = 0;
      const totalSec = ms / 1000;
      const m = Math.floor(totalSec / 60);
      const s = Math.floor(totalSec % 60);
      const hundredths = Math.floor((totalSec % 1) * 100);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
    }

    window.mcOnTimeUpdate = (currentTime, totalTime, fps) => {
      const curStr = formatTimecodeMs(currentTime, fps);
      const navTime = document.getElementById("mc-nav-time");
      const navFps = document.getElementById("mc-nav-fps");
      const infoTime = document.getElementById("mc-info-time");
      const capBadge = document.getElementById("tl-cap-badge");

      if (navTime) navTime.textContent = curStr;
      if (navFps) navFps.textContent = `${fps || 30} FPS`;
      if (infoTime) infoTime.textContent = curStr;
      if (capBadge) capBadge.textContent = curStr;
    };

    window.mcOnPlayheadBookmarkState = (hasNear) => {
      const navTimeChip = document.getElementById("mc-nav-timecode");
      const btnBm = document.getElementById("mc-btn-bookmark");
      const capBadge = document.getElementById("tl-cap-badge");
      if (navTimeChip) navTimeChip.classList.toggle("bookmark-active", hasNear);
      if (btnBm) btnBm.classList.toggle("active", hasNear);
      if (capBadge) capBadge.classList.toggle("bookmark-active", hasNear);
    };

    let scrubStartMs = 0;
    let infobarTimer = null;
    window.mcOnScrubStateChanged = (isScrubbing, currentMs, startMs) => {
      const overlay = document.getElementById("mc-infobar-overlay");
      const infoOffset = document.getElementById("mc-info-offset");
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

    const btnSelCancel = document.getElementById("mc-btn-sel-cancel");
    const btnSelGroup = document.getElementById("mc-btn-sel-group");
    const btnSelMask = document.getElementById("mc-btn-sel-mask");
    const btnSelExclude = document.getElementById("mc-btn-sel-exclude");
    const btnSelDel = document.getElementById("mc-btn-sel-del");
    const selCount = document.getElementById("mc-select-count");
    const navDefault = document.getElementById("mc-navbar-default");
    const navElem = document.getElementById("mc-navbar-element");
    const navSelect = document.getElementById("mc-navbar-select");
    const selNormalHolder = document.getElementById("mc-sel-normal-holder");
    const selAlignHolder = document.getElementById("mc-sel-screen-align-holder");
    const btnSelAlignToggle = document.getElementById("mc-btn-sel-align-toggle");
    const btnSelAlignBack = document.getElementById("mc-btn-sel-align-back");

    if (btnSelCancel) btnSelCancel.addEventListener("click", () => mcInternal.mcMultiClear && mcInternal.mcMultiClear());
    if (btnSelGroup) btnSelGroup.addEventListener("click", () => mcInternal.mcMultiGroup && mcInternal.mcMultiGroup("normal"));
    if (btnSelMask) btnSelMask.addEventListener("click", () => mcInternal.mcMultiGroup && mcInternal.mcMultiGroup("mask"));
    if (btnSelExclude) btnSelExclude.addEventListener("click", () => mcInternal.mcMultiGroup && mcInternal.mcMultiGroup("exclude"));
    if (btnSelDel) btnSelDel.addEventListener("click", () => mcInternal.mcMultiDelete && mcInternal.mcMultiDelete());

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

    const btnAlignLeft = document.getElementById("mc-btn-align-left-screen");
    const btnAlignCenterH = document.getElementById("mc-btn-align-center-h-screen");
    const btnAlignRight = document.getElementById("mc-btn-align-right-screen");
    const btnAlignTop = document.getElementById("mc-btn-align-top-screen");
    const btnAlignCenterV = document.getElementById("mc-btn-align-center-v-screen");
    const btnAlignBottom = document.getElementById("mc-btn-align-bottom-screen");
    const btnAlignDistribV = document.getElementById("mc-btn-align-distrib-v-screen");
    const btnAlignDistribH = document.getElementById("mc-btn-align-distrib-h-screen");

    if (btnAlignLeft) btnAlignLeft.addEventListener("click", () => mcInternal.mcMultiAlignScreen && mcInternal.mcMultiAlignScreen("left"));
    if (btnAlignCenterH) btnAlignCenterH.addEventListener("click", () => mcInternal.mcMultiAlignScreen && mcInternal.mcMultiAlignScreen("center-h"));
    if (btnAlignRight) btnAlignRight.addEventListener("click", () => mcInternal.mcMultiAlignScreen && mcInternal.mcMultiAlignScreen("right"));
    if (btnAlignTop) btnAlignTop.addEventListener("click", () => mcInternal.mcMultiAlignScreen && mcInternal.mcMultiAlignScreen("top"));
    if (btnAlignCenterV) btnAlignCenterV.addEventListener("click", () => mcInternal.mcMultiAlignScreen && mcInternal.mcMultiAlignScreen("center-v"));
    if (btnAlignBottom) btnAlignBottom.addEventListener("click", () => mcInternal.mcMultiAlignScreen && mcInternal.mcMultiAlignScreen("bottom"));
    if (btnAlignDistribV) btnAlignDistribV.addEventListener("click", () => mcInternal.mcMultiAlignScreen && mcInternal.mcMultiAlignScreen("distribute-v"));
    if (btnAlignDistribH) btnAlignDistribH.addEventListener("click", () => mcInternal.mcMultiAlignScreen && mcInternal.mcMultiAlignScreen("distribute-h"));

    const btnMultiTrimLeft = document.getElementById("mc-btn-multi-trim-left");
    const btnMultiSplit = document.getElementById("mc-btn-multi-split");
    const btnMultiTrimRight = document.getElementById("mc-btn-multi-trim-right");
    const btnAlignLeftTl = document.getElementById("mc-btn-align-left-tl");
    const btnAlignDistribTl = document.getElementById("mc-btn-align-distrib-tl");
    const btnAlignRightTl = document.getElementById("mc-btn-align-right-tl");

    if (btnMultiTrimLeft) btnMultiTrimLeft.addEventListener("click", () => mcInternal.mcTrimSide && mcInternal.mcTrimSide("l"));
    if (btnMultiSplit) btnMultiSplit.addEventListener("click", () => mcInternal.splitLayerAt && mcInternal.splitLayerAt());
    if (btnMultiTrimRight) btnMultiTrimRight.addEventListener("click", () => mcInternal.mcTrimSide && mcInternal.mcTrimSide("r"));
    if (btnAlignLeftTl) btnAlignLeftTl.addEventListener("click", () => mcInternal.mcMultiAlignTimeline && mcInternal.mcMultiAlignTimeline("left"));
    if (btnAlignDistribTl) btnAlignDistribTl.addEventListener("click", () => mcInternal.mcMultiAlignTimeline && mcInternal.mcMultiAlignTimeline("distribute"));
    if (btnAlignRightTl) btnAlignRightTl.addEventListener("click", () => mcInternal.mcMultiAlignTimeline && mcInternal.mcMultiAlignTimeline("right"));

    window.mcOnMultiSelectChanged = (ids) => {
      const count = ids ? ids.length : 0;
      const elemPanel = document.getElementById("mc-element-edit-panel");
      const tlView = document.getElementById("mc-timeline-view");
      const selectBottomBar = document.getElementById("mc-select-bottom-bar");
      const fabBtn = document.getElementById("mc-fab-add");
      const tlOverflow = document.getElementById("mc-timeline-overflow-btn");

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

    const btnGroupUp = document.getElementById("mc-btn-group-up");
    if (btnGroupUp) {
      btnGroupUp.addEventListener("click", () => {
        if (mcInternal.mcExitGroup) mcInternal.mcExitGroup();
      });
    }

    window.mcOnGroupStateChanged = (depth, pathTitle) => {
      if (btnGroupUp) btnGroupUp.style.display = depth > 0 ? "flex" : "none";
      const projTitle = document.getElementById("mc-project-title");
      if (projTitle && depth > 0 && pathTitle) {
        projTitle.value = pathTitle;
      }
    };

    const fabAdd = document.getElementById("mc-fab-add");
    const closeAdd = document.getElementById("mc-btn-close-add");
    if (fabAdd) fabAdd.addEventListener("click", openAddPopup);
    if (closeAdd) closeAdd.addEventListener("click", closeAddPopup);

    const quickText = document.getElementById("mc-btn-quick-text");
    if (quickText) {
      quickText.addEventListener("click", () => {
        closeAddPopup();
        const l = callUiAction('addTextLayer', );
        if (l) openTextEditor(l);
      });
    }

    const quickDraw = document.getElementById("mc-btn-quick-draw");
    if (quickDraw) {
      quickDraw.addEventListener("click", () => {
        closeAddPopup();
        openDrawingMode();
      });
    }

    const quickVector = document.getElementById("mc-btn-quick-vector");
    if (quickVector) {
      quickVector.addEventListener("click", () => {
        closeAddPopup();
        openDrawingMode();
      });
    }

    const addTabs = document.querySelectorAll(".mc-add-tab-item");
    addTabs.forEach(t => {
      t.addEventListener("click", () => {
        addTabs.forEach(x => x.classList.remove("active"));
        t.classList.add("active");
        const tab = t.dataset.tab;
        const area = document.getElementById("mc-add-content-area");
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

    const btnSettings = document.getElementById("mc-btn-settings");
    const btnShare = document.getElementById("mc-btn-share");
    const btnExit = document.getElementById("mc-btn-exit");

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
        if (mcInternal.mcSaveProject) {
          try { await mcInternal.mcSaveProject(); } catch (e) {}
        }
        const home = document.getElementById("mc-home-screen");
        const root = document.getElementById("mc-mobile-root");
        if (root) root.style.display = "none";
        if (home) {
          home.classList.remove("hidden");
          loadHomeProjects();
          const activeTab = home.querySelector(".mc-home-tab.active");
          if (activeTab) updateTabIndicator(activeTab);
        }
        if (history.pushState && location.pathname !== "/") {
          history.pushState({ page: "home" }, "", "/");
        }
      });
    }

    const projTitleInput = document.getElementById("mc-project-title");
    if (projTitleInput) {
      const saveTitle = () => {
        const t = projTitleInput.value.trim();
        if (!t) return;
        if (mcInternal.activeScene) {
          mcInternal.activeScene.title = t;
        }
        if (mcInternal.mcSaveProject) {
          mcInternal.mcSaveProject();
        } else if (mcInternal.mcScheduleSave) {
          mcInternal.mcScheduleSave();
        }
      };
      projTitleInput.addEventListener("change", saveTitle);
      projTitleInput.addEventListener("blur", saveTitle);
      projTitleInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") projTitleInput.blur();
      });
    }

  formatTimecodeMsRef.fn = formatTimecodeMs;
  shared.navDefault = navDefault;
  shared.navElem = navElem;
  shared.closeCopyPastePopup = closeCopyPastePopup;
  shared.getActiveCopyPastePopup = () => activeCopyPastePopup;
  registerUiAction('formatTimecodeMs', formatTimecodeMs);
}
