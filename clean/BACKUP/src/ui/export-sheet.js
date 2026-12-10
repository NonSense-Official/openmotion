import { mcInternal, registerUiAction } from './ui-store.js';

  function openExportSheet() {
    const mcInternal = window.__MC_INTERNAL;
    let backdrop = document.getElementById("mc-export-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "mc-export-backdrop";
      backdrop.innerHTML = `
        <div id="mc-export-sheet">
          <div class="mc-sheet-header-export">
            <button id="mc-export-back" class="mc-sheet-back">
              <img src="./icons/mc_back.svg" alt="Back">
            </button>
            <div id="mc-export-title" class="mc-sheet-title">Ekspor dan Bagikan</div>
            <button id="mc-export-close" class="mc-sheet-close">
              <img src="./icons/mc_cancel.svg" alt="Cancel">
            </button>
          </div>

          
          <div class="mc-export-estimates">
            <span id="mc-storage-quota-row">Ruang tersedia: <strong id="mc-storage-quota">-</strong></span>
            <span>Perkiraan ukuran: <strong id="mc-exp-est-size">~3.8 MB</strong></span>
          </div>

          
          <div id="mc-export-list-view">
            <div class="mc-export-list">
              
              <div class="mc-export-item active" data-type="video">
                <div class="mc-export-radio"></div>
                <img class="mc-export-icon" src="./icons/mc_export_video.svg" alt="Video">
                <div class="mc-export-info">
                  <div class="mc-export-name">Video</div>
                  <div class="mc-export-desc" id="mc-video-desc-label">MP4 · 720p HD · 30 fps</div>
                </div>
                <button type="button" id="mc-btn-to-settings" class="mc-export-arrow-btn" aria-label="Pengaturan Video">
                  <img src="./icons/mc_export_arrow_right.svg" alt="Settings">
                </button>
              </div>

              
              <div class="mc-export-quick-options" id="mc-video-quick-options">
                <div class="mc-quick-opt-row">
                  <span>Resolusi Ekspor</span>
                  <select id="mc-quick-res" class="mc-quick-opt-select">
                    <option value="1080">1080p FHD</option>
                    <option value="720" selected>720p HD</option>
                    <option value="540">540p</option>
                    <option value="480">480p</option>
                    <option value="360">360p</option>
                  </select>
                </div>
                <div class="mc-quick-opt-row">
                  <span>Frame Rate</span>
                  <select id="mc-quick-fps" class="mc-quick-opt-select">
                    <option value="60">60 fps (Penuh)</option>
                    <option value="30" selected>30 fps (Dikurangi)</option>
                    <option value="24">24 fps (Rendah)</option>
                  </select>
                </div>
              </div>

              
              <div class="mc-export-item" data-type="gif">
                <div class="mc-export-radio"></div>
                <img class="mc-export-icon" src="./icons/mc_export_gif.svg" alt="GIF">
                <div class="mc-export-info">
                  <div class="mc-export-name">GIF Animasi</div>
                  <div class="mc-export-desc">Animasi berulang tanpa suara</div>
                </div>
              </div>

              
              <div class="mc-export-item" data-type="sequence">
                <div class="mc-export-radio"></div>
                <img class="mc-export-icon" src="./icons/mc_export_imagesequence.svg" alt="Urutan Gambar">
                <div class="mc-export-info">
                  <div class="mc-export-name">Urutan Gambar PNG</div>
                  <div class="mc-export-desc">Semua frame dalam paket ZIP</div>
                </div>
              </div>

              
              <div class="mc-export-item" data-type="currentframe">
                <div class="mc-export-radio"></div>
                <img class="mc-export-icon" src="./icons/mc_export_currentframe.svg" alt="Frame Saat Ini">
                <div class="mc-export-info">
                  <div class="mc-export-name">Frame Saat Ini sebagai PNG</div>
                  <div class="mc-export-desc">Gambar tunggal pada playhead</div>
                </div>
              </div>

              
              <div class="mc-export-item" data-type="package">
                <div class="mc-export-radio"></div>
                <img class="mc-export-icon" src="./icons/mc_export_package.svg" alt="Paket Proyek">
                <div class="mc-export-info">
                  <div class="mc-export-name">Paket Proyek</div>
                  <div class="mc-export-desc">Bundel semua aset dan XML (.mcproject)</div>
                </div>
              </div>

              
              <div class="mc-export-item" data-type="xml">
                <div class="mc-export-radio"></div>
                <img class="mc-export-icon" src="./icons/mc_export_xml.svg" alt="XML">
                <div class="mc-export-info">
                  <div class="mc-export-name">XML Proyek MotionCraft</div>
                  <div class="mc-export-desc">File preset standar MotionCraft / MotionCraft</div>
                </div>
              </div>
            </div>

            
            <div class="mc-template-toggle-row">
              <div class="mc-template-toggle-label">
                <img src="./icons/mc_export_template.svg" alt="Template">
                <span>Ekspor sebagai Templat</span>
              </div>
              <label class="mc-switch">
                <input type="checkbox" id="mc-template-toggle-input">
                <span class="mc-switch-slider"></span>
              </label>
            </div>
          </div>

          
          <div id="mc-export-settings-view">
            
            <div class="mc-settings-group">
              <div class="mc-settings-label-row">
                <span>Resolusi Ekspor</span>
              </div>
              <select id="mc-settings-res" class="mc-settings-select">
                <option value="1080">1080p FHD</option>
                <option value="720" selected>720p HD</option>
                <option value="540">540p</option>
                <option value="480">480p</option>
                <option value="360">360p</option>
              </select>
            </div>

            
            <div class="mc-settings-group">
              <div class="mc-settings-label-row">
                <span>Codec</span>
              </div>
              <div class="mc-segmented-group" id="mc-codec-segmented">
                <button type="button" class="mc-segmented-btn active" data-codec="h264">H.264/AVC</button>
                <button type="button" class="mc-segmented-btn" data-codec="h265">H.265/HEVC</button>
              </div>
            </div>

            
            <div class="mc-settings-group">
              <div class="mc-settings-label-row">
                <span>Kecepatan Frame</span>
                <span id="mc-settings-fps-label" class="mc-settings-val-badge">30 fps</span>
              </div>
              <div class="mc-segmented-group" id="mc-fps-segmented">
                <button type="button" class="mc-segmented-btn" data-fps="24">Rendah (24)</button>
                <button type="button" class="mc-segmented-btn active" data-fps="30">Dikurangi (30)</button>
                <button type="button" class="mc-segmented-btn" data-fps="60">Penuh (60)</button>
              </div>
            </div>

            
            <div class="mc-settings-group">
              <div class="mc-settings-label-row">
                <span>Kualitas</span>
                <span id="mc-settings-quality-label" class="mc-settings-val-badge">8.00 Mbps</span>
              </div>
              <div class="mc-quality-range-row">
                <span>Rendah</span>
                <span>Tinggi</span>
              </div>
              <input type="range" id="mc-settings-quality-slider" class="mc-export-slider" min="0.1" max="2.0" step="0.05" value="0.5">
            </div>
          </div>

          <button id="mc-btn-do-export" class="mc-btn-apply">EKSPOR</button>
        </div>
      `;
      document.body.appendChild(backdrop);

      let currentMode = "list";
      let currentCodec = "h264";
      let currentFps = 30;
      let currentRes = "720";
      let currentQuality = 0.5;

      const listView = document.getElementById("mc-export-list-view");
      const settingsView = document.getElementById("mc-export-settings-view");
      const backBtn = document.getElementById("mc-export-back");
      const titleEl = document.getElementById("mc-export-title");
      const estSizeEl = document.getElementById("mc-exp-est-size");
      const videoDescLabel = document.getElementById("mc-video-desc-label");

      function updateEstimates() {
        const durSec = Math.max(1, (mcInternal?.activeScene?.totalTime || 3000) / 1000);
        const resNum = parseInt(currentRes, 10) || 720;
        const w = Math.round(resNum * 9 / 16);
        const mbps = Math.max(1.0, Math.min(40.0, (w * resNum * currentFps * currentQuality * 0.08) / 1000000));
        const estMB = ((mbps + 0.128) * durSec) / 8;
        if (estSizeEl) estSizeEl.textContent = `~${estMB.toFixed(1)} MB`;
        const qLabel = document.getElementById("mc-settings-quality-label");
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
      document.getElementById("mc-export-close").addEventListener("click", () => {
        backdrop.classList.remove("open");
      });
      backBtn.addEventListener("click", () => {
        switchMode("list");
      });

      const btnToSettings = document.getElementById("mc-btn-to-settings");
      if (btnToSettings) {
        btnToSettings.addEventListener("click", (e) => {
          e.stopPropagation();
          switchMode("settings");
        });
      }

      backdrop.querySelectorAll(".mc-export-item").forEach(item => {
        item.addEventListener("click", () => {
          backdrop.querySelectorAll(".mc-export-item").forEach(x => x.classList.remove("active"));
          item.classList.add("active");
          const quick = document.getElementById("mc-video-quick-options");
          if (quick) quick.style.display = item.dataset.type === "video" ? "flex" : "none";
        });
      });

      const quickRes = document.getElementById("mc-quick-res");
      const quickFps = document.getElementById("mc-quick-fps");
      const setRes = document.getElementById("mc-settings-res");
      const setQualitySlider = document.getElementById("mc-settings-quality-slider");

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
          const fpsBadges = document.querySelectorAll("#mc-fps-segmented .mc-segmented-btn");
          fpsBadges.forEach(b => {
            b.classList.toggle("active", b.dataset.fps === String(currentFps));
          });
          const lbl = document.getElementById("mc-settings-fps-label");
          if (lbl) lbl.textContent = `${currentFps} fps`;
          updateEstimates();
        });
      }

      if (setRes) {
        setRes.addEventListener("change", () => {
          currentRes = setRes.value;
          if (quickRes) quickRes.value = currentRes;
          updateEstimates();
        });
      }

      document.querySelectorAll("#mc-codec-segmented .mc-segmented-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          document.querySelectorAll("#mc-codec-segmented .mc-segmented-btn").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          currentCodec = btn.dataset.codec || "h264";
        });
      });

      document.querySelectorAll("#mc-fps-segmented .mc-segmented-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          document.querySelectorAll("#mc-fps-segmented .mc-segmented-btn").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          currentFps = parseInt(btn.dataset.fps, 10) || 30;
          if (quickFps) quickFps.value = String(currentFps);
          const lbl = document.getElementById("mc-settings-fps-label");
          if (lbl) lbl.textContent = `${currentFps} fps`;
          updateEstimates();
        });
      });

      if (setQualitySlider) {
        setQualitySlider.addEventListener("input", () => {
          currentQuality = parseFloat(setQualitySlider.value) || 0.5;
          updateEstimates();
        });
      }

      updateEstimates();

      document.getElementById("mc-btn-do-export").addEventListener("click", async () => {
        const active = backdrop.querySelector(".mc-export-item.active");
        const isTemplate = document.getElementById("mc-template-toggle-input")?.checked;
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
            if (mcInternal?.cancelVideoExport) mcInternal.cancelVideoExport();
          });

          if (mcInternal?.startVideoExport) {
            mcInternal.startVideoExport({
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
            if (mcInternal?.cancelVideoExport) mcInternal.cancelVideoExport();
          });
          const progTitle = document.querySelector("#mc-export-progress-modal .mc-progress-title");
          if (progTitle) progTitle.textContent = "Mengekspor Urutan Gambar...";

          if (mcInternal?.exportImageSequenceZip) {
            const onProg = (p) => {
              window.dispatchEvent(new CustomEvent("mc-export-progress", {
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
              const zipBlob = await mcInternal.exportImageSequenceZip(onProg);
              const modal = document.getElementById("mc-export-progress-modal");
              if (modal) modal.classList.remove("open");
              if (zipBlob) {
                const a = document.createElement("a");
                a.download = (mcInternal?.activeScene?.title || "project") + "_frames.zip";
                a.href = URL.createObjectURL(zipBlob);
                a.click();
              }
            } catch (err) {
              const modal = document.getElementById("mc-export-progress-modal");
              if (modal) modal.classList.remove("open");
              alert("Ekspor urutan gambar gagal: " + err.message);
            }
          }

        } else if (type === "currentframe") {
          if (mcInternal?.exportCurrentFrameBlob) {
            const blob = await mcInternal.exportCurrentFrameBlob();
            if (blob) {
              const a = document.createElement("a");
              a.download = (mcInternal?.activeScene?.title || "frame") + "_" + Math.round(mcInternal?.playheadTimeMs || 0) + "ms.png";
              a.href = URL.createObjectURL(blob);
              a.click();
            }
          } else {
            const view = document.getElementById("view");
            if (view) {
              const a = document.createElement("a");
              a.download = (mcInternal?.activeScene?.title || "frame") + "_" + Math.round(mcInternal?.playheadTimeMs || 0) + "ms.png";
              a.href = view.toDataURL("image/png");
              a.click();
            }
          }
        } else if (type === "xml") {
          const xml = mcInternal?.mcSerializeScene ? mcInternal.mcSerializeScene() : "";
          if (xml) {
            const blob = new Blob([xml], { type: "application/xml" });
            const a = document.createElement("a");
            a.download = (mcInternal?.activeScene?.title || "motioncraft_preset") + ".xml";
            a.href = URL.createObjectURL(blob);
            a.click();
          }
        } else if (type === "package" || isTemplate) {
          const xml = mcInternal?.mcSerializeScene ? mcInternal.mcSerializeScene() : "";
          const pkg = {
            name: mcInternal?.activeScene?.title || "Template MotionCraft",
            isTemplate: !!isTemplate,
            exportedAt: new Date().toISOString(),
            xml,
            media: mcInternal?.activeScene?.media || []
          };
          const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" });
          const a = document.createElement("a");
          a.download = (mcInternal?.activeScene?.title || "project") + (isTemplate ? ".mctemplate" : ".mcproject");
          a.href = URL.createObjectURL(blob);
          a.click();
        } else if (type === "gif") {
          alert("Format GIF akan segera diproses di build berikutnya.");
        }
      });
    }

    backdrop.classList.add("open");
    try { const qEl = backdrop.querySelector("#mc-storage-quota"); if (qEl && navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(est => { if (est && Number.isFinite(est.quota) && Number.isFinite(est.usage)) { const availGb = Math.max(0, (est.quota - est.usage) / (1024 ** 3)); qEl.textContent = availGb.toFixed(1) + " GB"; } }).catch(() => {}); } catch {}
  }

  function showExportProgressModal(onCancel) {
    let modal = document.getElementById("mc-export-progress-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "mc-export-progress-modal";
      modal.innerHTML = `
        <div class="mc-progress-card">
          <div class="mc-progress-title">Mengekspor Video...</div>
          <div class="mc-progress-track">
            <div class="mc-progress-fill" id="mc-prog-fill"></div>
          </div>
          <div class="mc-progress-row">
            <span id="mc-prog-pct">0%</span>
            <span id="mc-prog-eta">Menyiapkan...</span>
          </div>
          <div class="mc-progress-status" id="mc-prog-status">Menyiapkan frame...</div>
          <button id="mc-prog-cancel" class="mc-progress-btn-cancel">BATAL</button>
          <div class="mc-progress-warning">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>Harap jangan keluar dari MotionCraft atau mengunci layar Anda saat ekspor sedang berlangsung.</span>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById("mc-prog-cancel").addEventListener("click", () => {
        const expCancel = document.getElementById("expCancel");
        if (expCancel) expCancel.click();
        const mcInternal = window.__MC_INTERNAL;
        if (mcInternal?.cancelVideoExport) mcInternal.cancelVideoExport();
        modal.classList.remove("open");
      });
    }

    modal.classList.add("open");
    const fillEl = document.getElementById("mc-prog-fill");
    const pctEl = document.getElementById("mc-prog-pct");
    const etaEl = document.getElementById("mc-prog-eta");
    const statEl = document.getElementById("mc-prog-status");

    if (fillEl) fillEl.style.width = "0%";
    if (pctEl) pctEl.textContent = "0%";
    if (etaEl) etaEl.textContent = "Menyiapkan...";
    if (statEl) statEl.textContent = "Menyiapkan encoder...";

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
      window.removeEventListener("mc-export-progress", onProgress);
      window.removeEventListener("mc-export-complete", onComplete);
      window.removeEventListener("mc-export-cancelled", onCancelled);
      window.removeEventListener("mc-export-error", onError);
    }

    window.addEventListener("mc-export-progress", onProgress);
    window.addEventListener("mc-export-complete", onComplete);
    window.addEventListener("mc-export-cancelled", onCancelled);
    window.addEventListener("mc-export-error", onError);
  }

  function showExportPreviewModal(exportData) {
    const mcInternal = window.__MC_INTERNAL;
    let modal = document.getElementById("mc-export-preview-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "mc-export-preview-modal";
      modal.innerHTML = `
        <div class="mc-preview-header">
          <div class="mc-preview-title" id="mc-prev-title">Pratinjau Ekspor</div>
        </div>
        <div class="mc-preview-player-wrap">
          <video id="mc-prev-video" class="mc-preview-video" playsinline preload="auto"></video>
          <div class="mc-preview-controls">
            <button id="mc-prev-play-btn" class="mc-preview-play-btn" type="button" aria-label="Play/Pause">
              <svg id="mc-prev-play-icon" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>
              <svg id="mc-prev-pause-icon" viewBox="0 0 24 24" fill="currentColor" style="display:none;"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
            </button>
            <input type="range" id="mc-prev-seek" class="mc-preview-seek-slider" min="0" max="100" step="0.1" value="0">
            <div id="mc-prev-time" class="mc-preview-time">00:00 / 00:00</div>
          </div>
        </div>
        <div class="mc-preview-actions-panel">
          <div class="mc-preview-btn-row">
            <button id="mc-prev-btn-save" class="mc-preview-action-btn" type="button">
              <img src="./icons/mc_share_download.svg" alt="Save">
              <span id="mc-prev-save-text">Simpan ke Galeri</span>
            </button>
            <button id="mc-prev-btn-share" class="mc-preview-action-btn" type="button">
              <img src="./icons/mc_share.svg" alt="Share">
              <span>Bagikan</span>
            </button>
          </div>
          <button id="mc-prev-btn-close" class="mc-preview-btn-done" type="button">Tutup</button>
        </div>
      `;
      document.body.appendChild(modal);

      const video = document.getElementById("mc-prev-video");
      const playBtn = document.getElementById("mc-prev-play-btn");
      const playIcon = document.getElementById("mc-prev-play-icon");
      const pauseIcon = document.getElementById("mc-prev-pause-icon");
      const seekSlider = document.getElementById("mc-prev-seek");
      const timeDisplay = document.getElementById("mc-prev-time");
      const btnSave = document.getElementById("mc-prev-btn-save");
      const saveText = document.getElementById("mc-prev-save-text");
      const btnShare = document.getElementById("mc-prev-btn-share");
      const btnClose = document.getElementById("mc-prev-btn-close");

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

      btnSave.addEventListener("click", () => {
        const curData = modal._curData;
        if (!curData || !curData.blob) return;
        const a = document.createElement("a");
        a.href = curData.url || URL.createObjectURL(curData.blob);
        a.download = curData.filename || `${mcInternal?.activeScene?.title || "video"}.mp4`;
        a.click();
        saveText.textContent = "Tersimpan ✓";
        setTimeout(() => {
          saveText.textContent = "Simpan ke Galeri";
        }, 2000);
      });

      btnShare.addEventListener("click", async () => {
        const curData = modal._curData;
        if (!curData || !curData.blob) return;
        const filename = curData.filename || `${mcInternal?.activeScene?.title || "video"}.mp4`;
        const file = new File([curData.blob], filename, { type: "video/mp4" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: mcInternal?.activeScene?.title || "MotionCraft Video",
              files: [file]
            });
          } catch (e) {}
        } else {
          btnSave.click();
        }
      });

      btnClose.addEventListener("click", () => {
        video.pause();
        modal.classList.remove("open");
      });
    }

    modal._curData = exportData;
    const titleEl = document.getElementById("mc-prev-title");
    if (titleEl) {
      titleEl.textContent = exportData.filename || `${mcInternal?.activeScene?.title || "Proyek"} - Hasil Ekspor`;
    }
    const video = document.getElementById("mc-prev-video");
    if (video && exportData.url) {
      video.src = exportData.url;
      video.currentTime = 0;
      video.play().catch(() => {});
    }
    modal.classList.add("open");
  }

  if (window.__MC_INTERNAL) {
    window.__MC_INTERNAL.openExportSheet = openExportSheet;
  }

registerUiAction('openExportSheet', openExportSheet);
export { openExportSheet, showExportProgressModal, showExportPreviewModal };
