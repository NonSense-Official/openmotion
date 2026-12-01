import { I, registerUiAction } from './ui-store.js';

  function openExportSheet() {
    const I = window.__AM_INTERNAL;
    let backdrop = document.getElementById("am-export-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "am-export-backdrop";
      backdrop.innerHTML = `
        <div id="am-export-sheet">
          <div class="am-sheet-header-export">
            <button id="am-export-back" class="am-sheet-back">
              <img src="./icons/ac_ic_back.svg" alt="Back">
            </button>
            <div id="am-export-title" class="am-sheet-title">Ekspor dan Bagikan</div>
            <button id="am-export-close" class="am-sheet-close">
              <img src="./icons/ac_ic_cancel.svg" alt="Cancel">
            </button>
          </div>

          <!-- Estimates -->
          <div class="am-export-estimates">
            <span>Ruang tersedia: <strong>14.2 GB</strong></span>
            <span>Perkiraan ukuran: <strong id="am-exp-est-size">~3.8 MB</strong></span>
          </div>

          <!-- View 1: Main Export List -->
          <div id="am-export-list-view">
            <div class="am-export-list">
              <!-- 1. Video -->
              <div class="am-export-item active" data-type="video">
                <div class="am-export-radio"></div>
                <img class="am-export-icon" src="./icons/ic_export_video.svg" alt="Video">
                <div class="am-export-info">
                  <div class="am-export-name">Video</div>
                  <div class="am-export-desc" id="am-video-desc-label">MP4 · 720p HD · 30 fps</div>
                </div>
                <button type="button" id="am-btn-to-settings" class="am-export-arrow-btn" aria-label="Pengaturan Video">
                  <img src="./icons/ic_export_arrow_right.svg" alt="Settings">
                </button>
              </div>

              <!-- Quick options drawer when video selected -->
              <div class="am-export-quick-options" id="am-video-quick-options">
                <div class="am-quick-opt-row">
                  <span>Resolusi Ekspor</span>
                  <select id="am-quick-res" class="am-quick-opt-select">
                    <option value="1080">1080p FHD</option>
                    <option value="720" selected>720p HD</option>
                    <option value="540">540p</option>
                    <option value="480">480p</option>
                    <option value="360">360p</option>
                  </select>
                </div>
                <div class="am-quick-opt-row">
                  <span>Frame Rate</span>
                  <select id="am-quick-fps" class="am-quick-opt-select">
                    <option value="60">60 fps (Penuh)</option>
                    <option value="30" selected>30 fps (Dikurangi)</option>
                    <option value="24">24 fps (Rendah)</option>
                  </select>
                </div>
              </div>

              <!-- 2. GIF Animasi -->
              <div class="am-export-item" data-type="gif">
                <div class="am-export-radio"></div>
                <img class="am-export-icon" src="./icons/ic_export_gif.svg" alt="GIF">
                <div class="am-export-info">
                  <div class="am-export-name">GIF Animasi</div>
                  <div class="am-export-desc">Animasi berulang tanpa suara</div>
                </div>
              </div>

              <!-- 3. Urutan Gambar PNG -->
              <div class="am-export-item" data-type="sequence">
                <div class="am-export-radio"></div>
                <img class="am-export-icon" src="./icons/ic_export_imagesequence.svg" alt="Urutan Gambar">
                <div class="am-export-info">
                  <div class="am-export-name">Urutan Gambar PNG</div>
                  <div class="am-export-desc">Semua frame dalam paket ZIP</div>
                </div>
              </div>

              <!-- 4. Frame Saat Ini sebagai PNG -->
              <div class="am-export-item" data-type="currentframe">
                <div class="am-export-radio"></div>
                <img class="am-export-icon" src="./icons/ic_export_currentframe.svg" alt="Frame Saat Ini">
                <div class="am-export-info">
                  <div class="am-export-name">Frame Saat Ini sebagai PNG</div>
                  <div class="am-export-desc">Gambar tunggal pada playhead</div>
                </div>
              </div>

              <!-- 5. Paket Proyek -->
              <div class="am-export-item" data-type="package">
                <div class="am-export-radio"></div>
                <img class="am-export-icon" src="./icons/ic_export_package.svg" alt="Paket Proyek">
                <div class="am-export-info">
                  <div class="am-export-name">Paket Proyek</div>
                  <div class="am-export-desc">Bundel semua aset dan XML (.amproject)</div>
                </div>
              </div>

              <!-- 6. XML Preset -->
              <div class="am-export-item" data-type="xml">
                <div class="am-export-radio"></div>
                <img class="am-export-icon" src="./icons/ic_export_xml.svg" alt="XML">
                <div class="am-export-info">
                  <div class="am-export-name">XML Proyek Alight Motion</div>
                  <div class="am-export-desc">File preset standar Alight Motion / Open Motion</div>
                </div>
              </div>
            </div>

            <!-- Template Export Toggle -->
            <div class="am-template-toggle-row">
              <div class="am-template-toggle-label">
                <img src="./icons/ic_export_template.svg" alt="Template">
                <span>Ekspor sebagai Templat</span>
              </div>
              <label class="am-switch">
                <input type="checkbox" id="am-template-toggle-input">
                <span class="am-switch-slider"></span>
              </label>
            </div>
          </div>

          <!-- View 2: Video Export Settings (settingsHolder in export_list_popup_frag.xml) -->
          <div id="am-export-settings-view">
            <!-- Resolusi Ekspor -->
            <div class="am-settings-group">
              <div class="am-settings-label-row">
                <span>Resolusi Ekspor</span>
              </div>
              <select id="am-settings-res" class="am-settings-select">
                <option value="1080">1080p FHD</option>
                <option value="720" selected>720p HD</option>
                <option value="540">540p</option>
                <option value="480">480p</option>
                <option value="360">360p</option>
              </select>
            </div>

            <!-- Codec -->
            <div class="am-settings-group">
              <div class="am-settings-label-row">
                <span>Codec</span>
              </div>
              <div class="am-segmented-group" id="am-codec-segmented">
                <button type="button" class="am-segmented-btn active" data-codec="h264">H.264/AVC</button>
                <button type="button" class="am-segmented-btn" data-codec="h265">H.265/HEVC</button>
              </div>
            </div>

            <!-- Kecepatan Frame -->
            <div class="am-settings-group">
              <div class="am-settings-label-row">
                <span>Kecepatan Frame</span>
                <span id="am-settings-fps-label" class="am-settings-val-badge">30 fps</span>
              </div>
              <div class="am-segmented-group" id="am-fps-segmented">
                <button type="button" class="am-segmented-btn" data-fps="24">Rendah (24)</button>
                <button type="button" class="am-segmented-btn active" data-fps="30">Dikurangi (30)</button>
                <button type="button" class="am-segmented-btn" data-fps="60">Penuh (60)</button>
              </div>
            </div>

            <!-- Kualitas / Bitrate Slider -->
            <div class="am-settings-group">
              <div class="am-settings-label-row">
                <span>Kualitas</span>
                <span id="am-settings-quality-label" class="am-settings-val-badge">8.00 Mbps</span>
              </div>
              <div class="am-quality-range-row">
                <span>Rendah</span>
                <span>Tinggi</span>
              </div>
              <input type="range" id="am-settings-quality-slider" class="am-export-slider" min="0.1" max="2.0" step="0.05" value="0.5">
            </div>
          </div>

          <button id="am-btn-do-export" class="am-btn-apply">EKSPOR</button>
        </div>
      `;
      document.body.appendChild(backdrop);

      // State variables
      let currentMode = "list"; // "list" | "settings"
      let currentCodec = "h264";
      let currentFps = 30;
      let currentRes = "720";
      let currentQuality = 0.5;

      const listView = document.getElementById("am-export-list-view");
      const settingsView = document.getElementById("am-export-settings-view");
      const backBtn = document.getElementById("am-export-back");
      const titleEl = document.getElementById("am-export-title");
      const estSizeEl = document.getElementById("am-exp-est-size");
      const videoDescLabel = document.getElementById("am-video-desc-label");

      function updateEstimates() {
        const durSec = Math.max(1, (I?.val?.totalTime || 3000) / 1000);
        const resNum = parseInt(currentRes, 10) || 720;
        const w = Math.round(resNum * 9 / 16);
        const mbps = Math.max(1.0, Math.min(40.0, (w * resNum * currentFps * currentQuality * 0.08) / 1000000));
        const estMB = ((mbps + 0.128) * durSec) / 8;
        if (estSizeEl) estSizeEl.textContent = `~${estMB.toFixed(1)} MB`;
        const qLabel = document.getElementById("am-settings-quality-label");
        if (qLabel) qLabel.textContent = `${mbps.toFixed(2)} Mbps`;
        if (videoDescLabel) {
          videoDescLabel.textContent = `MP4 · ${resNum}p · ${currentFps} fps`;
        }
      }

      function switchMode(mode) {
        currentMode = mode;
        if (mode === "settings") {
          listView.classList.add("hidden");
          settingsView.classList.add("active");
          backBtn.classList.add("visible");
          titleEl.textContent = "Pengaturan Ekspor";
        } else {
          listView.classList.remove("hidden");
          settingsView.classList.remove("active");
          backBtn.classList.remove("visible");
          titleEl.textContent = "Ekspor dan Bagikan";
        }
        updateEstimates();
      }

      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.remove("open");
      });
      document.getElementById("am-export-close").addEventListener("click", () => {
        backdrop.classList.remove("open");
      });
      backBtn.addEventListener("click", () => {
        switchMode("list");
      });

      // Arrow button to settings
      const btnToSettings = document.getElementById("am-btn-to-settings");
      if (btnToSettings) {
        btnToSettings.addEventListener("click", (e) => {
          e.stopPropagation();
          switchMode("settings");
        });
      }

      // Format selection
      backdrop.querySelectorAll(".am-export-item").forEach(item => {
        item.addEventListener("click", () => {
          backdrop.querySelectorAll(".am-export-item").forEach(x => x.classList.remove("active"));
          item.classList.add("active");
          const quick = document.getElementById("am-video-quick-options");
          if (quick) quick.style.display = item.dataset.type === "video" ? "flex" : "none";
        });
      });

      // Quick options sync
      const quickRes = document.getElementById("am-quick-res");
      const quickFps = document.getElementById("am-quick-fps");
      const setRes = document.getElementById("am-settings-res");
      const setQualitySlider = document.getElementById("am-settings-quality-slider");

      if (quickRes) {
        quickRes.addEventListener("change", () => {
          currentRes = quickRes.value;
          if (setRes) setRes.value = currentRes;
          updateEstimates();
        });
      }
      if (quickFps) {
        quickFps.addEventListener("change", () => {
          currentFps = parseInt(quickFps.value, 10) || 30;
          const fpsBadges = document.querySelectorAll("#am-fps-segmented .am-segmented-btn");
          fpsBadges.forEach(b => {
            b.classList.toggle("active", b.dataset.fps === String(currentFps));
          });
          const lbl = document.getElementById("am-settings-fps-label");
          if (lbl) lbl.textContent = `${currentFps} fps`;
          updateEstimates();
        });
      }

      // Settings options sync
      if (setRes) {
        setRes.addEventListener("change", () => {
          currentRes = setRes.value;
          if (quickRes) quickRes.value = currentRes;
          updateEstimates();
        });
      }

      // Codec segmented
      document.querySelectorAll("#am-codec-segmented .am-segmented-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          document.querySelectorAll("#am-codec-segmented .am-segmented-btn").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          currentCodec = btn.dataset.codec || "h264";
        });
      });

      // FPS segmented
      document.querySelectorAll("#am-fps-segmented .am-segmented-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          document.querySelectorAll("#am-fps-segmented .am-segmented-btn").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          currentFps = parseInt(btn.dataset.fps, 10) || 30;
          if (quickFps) quickFps.value = String(currentFps);
          const lbl = document.getElementById("am-settings-fps-label");
          if (lbl) lbl.textContent = `${currentFps} fps`;
          updateEstimates();
        });
      });

      // Quality slider
      if (setQualitySlider) {
        setQualitySlider.addEventListener("input", () => {
          currentQuality = parseFloat(setQualitySlider.value) || 0.5;
          updateEstimates();
        });
      }

      // Initial estimates update
      updateEstimates();

      // Perform Export Button Click
      document.getElementById("am-btn-do-export").addEventListener("click", async () => {
        const active = backdrop.querySelector(".am-export-item.active");
        const isTemplate = document.getElementById("am-template-toggle-input")?.checked;
        const type = active ? active.dataset.type : "video";

        backdrop.classList.remove("open");

        if (type === "video") {
          const expRes = document.getElementById("expRes");
          if (expRes) expRes.value = currentRes;
          const expFps = document.getElementById("expFps");
          if (expFps) expFps.value = String(currentFps);
          const expBit = document.getElementById("expBitrate");
          if (expBit) expBit.value = String(currentQuality);
          const expCodec = document.getElementById("expCodec");
          if (expCodec) expCodec.value = currentCodec;

          showExportProgressModal(() => {
            if (I?.cancelVideoExport) I.cancelVideoExport();
          });

          if (I?.startVideoExport) {
            I.startVideoExport({
              resolution: currentRes,
              fps: currentFps,
              bitrate: currentQuality,
              codec: currentCodec
            });
          } else {
            const expStart = document.getElementById("expStart");
            if (expStart) expStart.click();
          }

        } else if (type === "sequence") {
          showExportProgressModal(() => {
            if (I?.cancelVideoExport) I.cancelVideoExport();
          });
          const progTitle = document.querySelector("#am-export-progress-modal .am-progress-title");
          if (progTitle) progTitle.textContent = "Mengekspor Urutan Gambar...";

          if (I?.exportImageSequenceZip) {
            const onProg = (p) => {
              window.dispatchEvent(new CustomEvent("am-export-progress", {
                detail: {
                  phase: "render",
                  frame: p.frame,
                  total: p.total,
                  pct: p.pct,
                  status: `Menyimpan frame ${p.frame}/${p.total}`
                }
              }));
            };
            try {
              const zipBlob = await I.exportImageSequenceZip(onProg);
              const modal = document.getElementById("am-export-progress-modal");
              if (modal) modal.classList.remove("open");
              if (zipBlob) {
                const a = document.createElement("a");
                a.download = (I?.val?.title || "project") + "_frames.zip";
                a.href = URL.createObjectURL(zipBlob);
                a.click();
              }
            } catch (err) {
              const modal = document.getElementById("am-export-progress-modal");
              if (modal) modal.classList.remove("open");
              alert("Ekspor urutan gambar gagal: " + err.message);
            }
          }

        } else if (type === "currentframe") {
          if (I?.exportCurrentFrameBlob) {
            const blob = await I.exportCurrentFrameBlob();
            if (blob) {
              const a = document.createElement("a");
              a.download = (I?.val?.title || "frame") + "_" + Math.round(I?.H || 0) + "ms.png";
              a.href = URL.createObjectURL(blob);
              a.click();
            }
          } else {
            const view = document.getElementById("view");
            if (view) {
              const a = document.createElement("a");
              a.download = (I?.val?.title || "frame") + "_" + Math.round(I?.H || 0) + "ms.png";
              a.href = view.toDataURL("image/png");
              a.click();
            }
          }
        } else if (type === "xml") {
          const xml = I?.omSerializeScene ? I.omSerializeScene() : "";
          if (xml) {
            const blob = new Blob([xml], { type: "application/xml" });
            const a = document.createElement("a");
            a.download = (I?.val?.title || "open_motion_preset") + ".xml";
            a.href = URL.createObjectURL(blob);
            a.click();
          }
        } else if (type === "package" || isTemplate) {
          const xml = I?.omSerializeScene ? I.omSerializeScene() : "";
          const pkg = {
            name: I?.val?.title || "Template Open Motion",
            isTemplate: !!isTemplate,
            exportedAt: new Date().toISOString(),
            xml,
            media: I?.val?.media || []
          };
          const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" });
          const a = document.createElement("a");
          a.download = (I?.val?.title || "project") + (isTemplate ? ".amtemplate" : ".amproject");
          a.href = URL.createObjectURL(blob);
          a.click();
        } else if (type === "gif") {
          alert("Format GIF akan segera diproses di build berikutnya.");
        }
      });
    }

    backdrop.classList.add("open");
  }

  // ── 9. Authentic Export Progress Modal (export_progress_dialog.xml) ──
  function showExportProgressModal(onCancel) {
    let modal = document.getElementById("am-export-progress-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "am-export-progress-modal";
      modal.innerHTML = `
        <div class="am-progress-card">
          <div class="am-progress-title">Mengekspor Video...</div>
          <div class="am-progress-track">
            <div class="am-progress-fill" id="am-prog-fill"></div>
          </div>
          <div class="am-progress-row">
            <span id="am-prog-pct">0%</span>
            <span id="am-prog-eta">Menyiapkan...</span>
          </div>
          <div class="am-progress-status" id="am-prog-status">Menyiapkan frame...</div>
          <button id="am-prog-cancel" class="am-progress-btn-cancel">BATAL</button>
          <div class="am-progress-warning">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>Harap jangan keluar dari Alight Motion atau mengunci layar Anda saat ekspor sedang berlangsung.</span>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById("am-prog-cancel").addEventListener("click", () => {
        const expCancel = document.getElementById("expCancel");
        if (expCancel) expCancel.click();
        const I = window.__AM_INTERNAL;
        if (I?.cancelVideoExport) I.cancelVideoExport();
        modal.classList.remove("open");
      });
    }

    modal.classList.add("open");
    const fillEl = document.getElementById("am-prog-fill");
    const pctEl = document.getElementById("am-prog-pct");
    const etaEl = document.getElementById("am-prog-eta");
    const statEl = document.getElementById("am-prog-status");

    if (fillEl) fillEl.style.width = "0%";
    if (pctEl) pctEl.textContent = "0%";
    if (etaEl) etaEl.textContent = "Menyiapkan...";
    if (statEl) statEl.textContent = "Menyiapkan encoder...";

    // Listen for custom export events
    function onProgress(e) {
      const d = e.detail;
      if (!d) return;
      const pct = Math.min(100, Math.max(0, d.pct || 0));
      if (fillEl) fillEl.style.width = pct + "%";
      if (pctEl) pctEl.textContent = pct + "%";

      if (etaEl) {
        if (d.etaMs && d.etaMs > 0) {
          const s = Math.round(d.etaMs / 1000);
          const m = Math.floor(s / 60);
          const remS = s % 60;
          etaEl.textContent = `${m}:${String(remS).padStart(2, "0")} tersisa`;
        } else if (pct >= 100) {
          etaEl.textContent = "Selesai";
        }
      }

      if (statEl) {
        if (d.frame && d.total) {
          statEl.textContent = `Merender frame ${d.frame}/${d.total}`;
        } else if (d.status) {
          statEl.textContent = d.status + (d.message ? ` - ${d.message}` : "");
        }
      }
    }

    function onComplete(e) {
      cleanup();
      modal.classList.remove("open");
      if (e.detail) {
        showExportPreviewModal(e.detail);
      }
    }

    function onCancelled() {
      cleanup();
      modal.classList.remove("open");
    }

    function onError(e) {
      cleanup();
      modal.classList.remove("open");
      alert("Ekspor video gagal: " + (e.detail?.message || "Kesalahan tidak diketahui"));
    }

    function cleanup() {
      window.removeEventListener("am-export-progress", onProgress);
      window.removeEventListener("am-export-complete", onComplete);
      window.removeEventListener("am-export-cancelled", onCancelled);
      window.removeEventListener("am-export-error", onError);
    }

    window.addEventListener("am-export-progress", onProgress);
    window.addEventListener("am-export-complete", onComplete);
    window.addEventListener("am-export-cancelled", onCancelled);
    window.addEventListener("am-export-error", onError);
  }

  // ── 10. Authentic Export Preview Modal (activity_export_preview.xml) ──
  function showExportPreviewModal(exportData) {
    const I = window.__AM_INTERNAL;
    let modal = document.getElementById("am-export-preview-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "am-export-preview-modal";
      modal.innerHTML = `
        <div class="am-preview-header">
          <div class="am-preview-title" id="am-prev-title">Pratinjau Ekspor</div>
        </div>
        <div class="am-preview-player-wrap">
          <video id="am-prev-video" class="am-preview-video" playsinline preload="auto"></video>
          <div class="am-preview-controls">
            <button id="am-prev-play-btn" class="am-preview-play-btn" type="button" aria-label="Play/Pause">
              <svg id="am-prev-play-icon" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>
              <svg id="am-prev-pause-icon" viewBox="0 0 24 24" fill="currentColor" style="display:none;"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
            </button>
            <input type="range" id="am-prev-seek" class="am-preview-seek-slider" min="0" max="100" step="0.1" value="0">
            <div id="am-prev-time" class="am-preview-time">00:00 / 00:00</div>
          </div>
        </div>
        <div class="am-preview-actions-panel">
          <div class="am-preview-btn-row">
            <button id="am-prev-btn-save" class="am-preview-action-btn" type="button">
              <img src="./icons/ic_share_download_wh.svg" alt="Save">
              <span id="am-prev-save-text">Simpan ke Galeri</span>
            </button>
            <button id="am-prev-btn-share" class="am-preview-action-btn" type="button">
              <img src="./icons/ic_share.svg" alt="Share">
              <span>Bagikan</span>
            </button>
          </div>
          <button id="am-prev-btn-close" class="am-preview-btn-done" type="button">Tutup</button>
        </div>
      `;
      document.body.appendChild(modal);

      const video = document.getElementById("am-prev-video");
      const playBtn = document.getElementById("am-prev-play-btn");
      const playIcon = document.getElementById("am-prev-play-icon");
      const pauseIcon = document.getElementById("am-prev-pause-icon");
      const seekSlider = document.getElementById("am-prev-seek");
      const timeDisplay = document.getElementById("am-prev-time");
      const btnSave = document.getElementById("am-prev-btn-save");
      const saveText = document.getElementById("am-prev-save-text");
      const btnShare = document.getElementById("am-prev-btn-share");
      const btnClose = document.getElementById("am-prev-btn-close");

      function formatTime(sec) {
        if (!sec || isNaN(sec)) return "00:00";
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      }

      function updatePlayState() {
        if (video.paused) {
          playIcon.style.display = "block";
          pauseIcon.style.display = "none";
        } else {
          playIcon.style.display = "none";
          pauseIcon.style.display = "block";
        }
      }

      playBtn.addEventListener("click", () => {
        if (video.paused) {
          video.play();
        } else {
          video.pause();
        }
        updatePlayState();
      });

      video.addEventListener("play", updatePlayState);
      video.addEventListener("pause", updatePlayState);
      video.addEventListener("ended", () => {
        updatePlayState();
        seekSlider.value = 0;
      });

      video.addEventListener("timeupdate", () => {
        if (video.duration) {
          const pct = (video.currentTime / video.duration) * 100;
          seekSlider.value = pct;
          timeDisplay.textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;
        }
      });

      seekSlider.addEventListener("input", () => {
        if (video.duration) {
          video.currentTime = (seekSlider.value / 100) * video.duration;
        }
      });

      // Save / Download
      btnSave.addEventListener("click", () => {
        const curData = modal._curData;
        if (!curData || !curData.blob) return;
        const a = document.createElement("a");
        a.href = curData.url || URL.createObjectURL(curData.blob);
        a.download = curData.filename || `${I?.val?.title || "video"}.mp4`;
        a.click();
        saveText.textContent = "Tersimpan ✓";
        setTimeout(() => {
          saveText.textContent = "Simpan ke Galeri";
        }, 2000);
      });

      // Share via Web Share API
      btnShare.addEventListener("click", async () => {
        const curData = modal._curData;
        if (!curData || !curData.blob) return;
        const filename = curData.filename || `${I?.val?.title || "video"}.mp4`;
        const file = new File([curData.blob], filename, { type: "video/mp4" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: I?.val?.title || "Alight Motion Video",
              files: [file]
            });
          } catch (e) {}
        } else {
          btnSave.click();
        }
      });

      // Close
      btnClose.addEventListener("click", () => {
        video.pause();
        modal.classList.remove("open");
      });
    }

    modal._curData = exportData;
    const titleEl = document.getElementById("am-prev-title");
    if (titleEl) {
      titleEl.textContent = exportData.filename || `${I?.val?.title || "Proyek"} - Hasil Ekspor`;
    }
    const video = document.getElementById("am-prev-video");
    if (video && exportData.url) {
      video.src = exportData.url;
      video.currentTime = 0;
      video.play().catch(() => {});
    }
    modal.classList.add("open");
  }

  if (window.__AM_INTERNAL) {
    window.__AM_INTERNAL.openExportSheet = openExportSheet;
  }

  // ── Authentic Text Editor (fragment_text_edit.xml & edit_text_actionbar.xml) ──

registerUiAction('openExportSheet', openExportSheet);
export { openExportSheet, showExportProgressModal, showExportPreviewModal };
