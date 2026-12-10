import { mcInternal, registerUiAction } from './ui-store.js';

const videoChoice = { resolution: '720', frameRate: 30, quality: 0.5, codec: 'h264' };

function engine() {
  return window.__MC_INTERNAL || mcInternal;
}

function saveBlob(blob, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = URL.createObjectURL(blob);
  link.click();
}

function sceneTitle(fallback) {
  return engine()?.activeScene?.title || fallback;
}

function bitrateMbps() {
  const height = Number.parseInt(videoChoice.resolution, 10) || 720;
  const width = Math.round((height * 9) / 16);
  const raw = (width * height * videoChoice.frameRate * videoChoice.quality * 0.08) / 1000000;
  return Math.max(1, Math.min(40, raw));
}

function refreshEstimates(sheet) {
  const seconds = Math.max(1, (engine()?.activeScene?.totalTime || 3000) / 1000);
  const megabits = bitrateMbps();
  const sizeMb = ((megabits + 0.128) * seconds) / 8;
  const sizeNode = sheet.querySelector('#mc-exp-est-size');
  if (sizeNode) sizeNode.textContent = `~${sizeMb.toFixed(1)} MB`;
  const qualityNode = sheet.querySelector('#mc-settings-quality-label');
  if (qualityNode) qualityNode.textContent = `${megabits.toFixed(2)} Mbps`;
  const summary = sheet.querySelector('#mc-video-desc-label');
  if (summary) {
    const height = Number.parseInt(videoChoice.resolution, 10) || 720;
    summary.textContent = `MP4 · ${height}p · ${videoChoice.frameRate} fps`;
  }
}

function syncVideoControls(sheet) {
  const quickResolution = sheet.querySelector('#mc-quick-res');
  const quickFrameRate = sheet.querySelector('#mc-quick-fps');
  const detailResolution = sheet.querySelector('#mc-settings-res');
  if (quickResolution) quickResolution.value = videoChoice.resolution;
  if (detailResolution) detailResolution.value = videoChoice.resolution;
  if (quickFrameRate) quickFrameRate.value = String(videoChoice.frameRate);
  sheet.querySelectorAll('#mc-fps-segmented .mc-segmented-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.fps === String(videoChoice.frameRate));
  });
  sheet.querySelectorAll('#mc-codec-segmented .mc-segmented-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.codec === videoChoice.codec);
  });
  const frameRateLabel = sheet.querySelector('#mc-settings-fps-label');
  if (frameRateLabel) frameRateLabel.textContent = `${videoChoice.frameRate} fps`;
  refreshEstimates(sheet);
}

function showSheetPage(sheet, page) {
  const showingSettings = page === 'settings';
  sheet.querySelector('#mc-export-list-view').classList.toggle('hidden', showingSettings);
  sheet.querySelector('#mc-export-settings-view').classList.toggle('active', showingSettings);
  sheet.querySelector('#mc-export-back').classList.toggle('visible', showingSettings);
  sheet.querySelector('#mc-export-title').textContent = showingSettings
    ? 'Pengaturan Ekspor'
    : 'Ekspor dan Bagikan';
  refreshEstimates(sheet);
}

async function runVideoExport() {
  const fields = {
    expRes: videoChoice.resolution,
    expFps: String(videoChoice.frameRate),
    expBitrate: String(videoChoice.quality),
    expCodec: videoChoice.codec,
  };
  for (const [id, value] of Object.entries(fields)) {
    const field = document.getElementById(id);
    if (field) field.value = value;
  }
  showExportProgressModal(() => engine()?.cancelVideoExport?.());
  if (engine()?.startVideoExport) {
    engine().startVideoExport({
      resolution: videoChoice.resolution,
      fps: videoChoice.frameRate,
      bitrate: videoChoice.quality,
      codec: videoChoice.codec,
    });
  } else {
    document.getElementById('expStart')?.click();
  }
}

async function runSequenceExport() {
  showExportProgressModal(() => engine()?.cancelVideoExport?.());
  const heading = document.querySelector('#mc-export-progress-modal .mc-progress-title');
  if (heading) heading.textContent = 'Mengekspor Urutan Gambar...';
  if (!engine()?.exportImageSequenceZip) return;
  try {
    const archive = await engine().exportImageSequenceZip((progress) => {
      window.dispatchEvent(new CustomEvent('mc-export-progress', {
        detail: {
          phase: 'render',
          frame: progress.frame,
          total: progress.total,
          pct: progress.pct,
          status: `Menyimpan frame ${progress.frame}/${progress.total}`,
        },
      }));
    });
    document.getElementById('mc-export-progress-modal')?.classList.remove('open');
    if (archive) saveBlob(archive, `${sceneTitle('project')}_frames.zip`);
  } catch (error) {
    document.getElementById('mc-export-progress-modal')?.classList.remove('open');
    alert(`Ekspor urutan gambar gagal: ${error.message}`);
  }
}

async function runStillFrameExport() {
  const filename = `${sceneTitle('frame')}_${Math.round(engine()?.playheadTimeMs || 0)}ms.png`;
  if (engine()?.exportCurrentFrameBlob) {
    const image = await engine().exportCurrentFrameBlob();
    if (image) saveBlob(image, filename);
    return;
  }
  const canvas = document.getElementById('view');
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function serializedScene() {
  return engine()?.serializeActiveScene ? engine().serializeActiveScene() : '';
}

function runXmlExport() {
  const xml = serializedScene();
  if (xml) saveBlob(new Blob([xml], { type: 'application/xml' }), `${sceneTitle('motioncraft_preset')}.xml`);
}

function runPackageExport(asTemplate) {
  const payload = {
    name: sceneTitle('Template MotionCraft'),
    isTemplate: Boolean(asTemplate),
    exportedAt: new Date().toISOString(),
    xml: serializedScene(),
    media: engine()?.activeScene?.media || [],
  };
  const extension = asTemplate ? '.mctemplate' : '.mcproject';
  saveBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `${sceneTitle('project')}${extension}`,
  );
}

async function dispatchExport(sheet) {
  const chosen = sheet.querySelector('.mc-export-item.active')?.dataset.type || 'video';
  const asTemplate = sheet.querySelector('#mc-template-toggle-input')?.checked;
  sheet.classList.remove('open');
  if (chosen === 'video') await runVideoExport();
  else if (chosen === 'sequence') await runSequenceExport();
  else if (chosen === 'currentframe') await runStillFrameExport();
  else if (chosen === 'xml') runXmlExport();
  else if (chosen === 'package' || asTemplate) runPackageExport(asTemplate);
  else if (chosen === 'gif') alert('Format GIF akan segera diproses di build berikutnya.');
}

function buildExportSheet() {
  const sheet = document.createElement('div');
  sheet.id = 'mc-export-backdrop';
  sheet.innerHTML = `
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
          <div class="mc-settings-label-row"><span>Resolusi Ekspor</span></div>
          <select id="mc-settings-res" class="mc-settings-select">
            <option value="1080">1080p FHD</option>
            <option value="720" selected>720p HD</option>
            <option value="540">540p</option>
            <option value="480">480p</option>
            <option value="360">360p</option>
          </select>
        </div>
        <div class="mc-settings-group">
          <div class="mc-settings-label-row"><span>Codec</span></div>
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
          <div class="mc-quality-range-row"><span>Rendah</span><span>Tinggi</span></div>
          <input type="range" id="mc-settings-quality-slider" class="mc-export-slider" min="0.1" max="2.0" step="0.05" value="0.5">
        </div>
      </div>
      <button id="mc-btn-do-export" class="mc-btn-apply">EKSPOR</button>
    </div>`;
  document.body.appendChild(sheet);

  sheet.addEventListener('click', (event) => {
    if (event.target === sheet) sheet.classList.remove('open');
  });
  sheet.querySelector('#mc-export-close').addEventListener('click', () => sheet.classList.remove('open'));
  sheet.querySelector('#mc-export-back').addEventListener('click', () => showSheetPage(sheet, 'list'));
  sheet.querySelector('#mc-btn-to-settings').addEventListener('click', (event) => {
    event.stopPropagation();
    showSheetPage(sheet, 'settings');
  });
  sheet.querySelectorAll('.mc-export-item').forEach((item) => {
    item.addEventListener('click', () => {
      sheet.querySelectorAll('.mc-export-item').forEach((other) => other.classList.remove('active'));
      item.classList.add('active');
      const quickOptions = sheet.querySelector('#mc-video-quick-options');
      if (quickOptions) quickOptions.style.display = item.dataset.type === 'video' ? 'flex' : 'none';
    });
  });
  sheet.querySelector('#mc-quick-res').addEventListener('change', (event) => {
    videoChoice.resolution = event.target.value;
    syncVideoControls(sheet);
  });
  sheet.querySelector('#mc-settings-res').addEventListener('change', (event) => {
    videoChoice.resolution = event.target.value;
    syncVideoControls(sheet);
  });
  sheet.querySelector('#mc-quick-fps').addEventListener('change', (event) => {
    videoChoice.frameRate = Number.parseInt(event.target.value, 10) || 30;
    syncVideoControls(sheet);
  });
  sheet.querySelectorAll('#mc-codec-segmented .mc-segmented-btn').forEach((button) => {
    button.addEventListener('click', () => {
      videoChoice.codec = button.dataset.codec || 'h264';
      syncVideoControls(sheet);
    });
  });
  sheet.querySelectorAll('#mc-fps-segmented .mc-segmented-btn').forEach((button) => {
    button.addEventListener('click', () => {
      videoChoice.frameRate = Number.parseInt(button.dataset.fps, 10) || 30;
      syncVideoControls(sheet);
    });
  });
  sheet.querySelector('#mc-settings-quality-slider').addEventListener('input', (event) => {
    videoChoice.quality = Number.parseFloat(event.target.value) || 0.5;
    refreshEstimates(sheet);
  });
  sheet.querySelector('#mc-btn-do-export').addEventListener('click', () => dispatchExport(sheet));
  refreshEstimates(sheet);
  return sheet;
}

function refreshStorageQuota(sheet) {
  const quotaNode = sheet.querySelector('#mc-storage-quota');
  if (!quotaNode || !navigator.storage?.estimate) return;
  navigator.storage.estimate().then((estimate) => {
    if (!Number.isFinite(estimate?.quota) || !Number.isFinite(estimate?.usage)) return;
    const freeGb = Math.max(0, (estimate.quota - estimate.usage) / 1024 ** 3);
    quotaNode.textContent = `${freeGb.toFixed(1)} GB`;
  }).catch(() => {});
}

function openExportSheet() {
  const sheet = document.getElementById('mc-export-backdrop') || buildExportSheet();
  sheet.classList.add('open');
  refreshStorageQuota(sheet);
}

function buildProgressModal() {
  const modal = document.createElement('div');
  modal.id = 'mc-export-progress-modal';
  modal.innerHTML = `
    <div class="mc-progress-card">
      <div class="mc-progress-title">Mengekspor Video...</div>
      <div class="mc-progress-track"><div class="mc-progress-fill" id="mc-prog-fill"></div></div>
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
    </div>`;
  document.body.appendChild(modal);
  modal.querySelector('#mc-prog-cancel').addEventListener('click', () => {
    document.getElementById('expCancel')?.click();
    engine()?.cancelVideoExport?.();
    modal.classList.remove('open');
  });
  return modal;
}

function showExportProgressModal(onCancel) {
  const modal = document.getElementById('mc-export-progress-modal') || buildProgressModal();
  const fill = modal.querySelector('#mc-prog-fill');
  const percent = modal.querySelector('#mc-prog-pct');
  const remaining = modal.querySelector('#mc-prog-eta');
  const status = modal.querySelector('#mc-prog-status');
  if (fill) fill.style.width = '0%';
  if (percent) percent.textContent = '0%';
  if (remaining) remaining.textContent = 'Menyiapkan...';
  if (status) status.textContent = 'Menyiapkan encoder...';
  modal.classList.add('open');

  const detach = () => {
    window.removeEventListener('mc-export-progress', handleProgress);
    window.removeEventListener('mc-export-complete', handleComplete);
    window.removeEventListener('mc-export-cancelled', handleCancelled);
    window.removeEventListener('mc-export-error', handleError);
  };
  const handleProgress = (event) => {
    const detail = event.detail;
    if (!detail) return;
    const value = Math.min(100, Math.max(0, detail.pct || 0));
    if (fill) fill.style.width = `${value}%`;
    if (percent) percent.textContent = `${value}%`;
    if (remaining && detail.etaMs > 0) {
      const totalSeconds = Math.round(detail.etaMs / 1000);
      remaining.textContent = `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')} tersisa`;
    } else if (remaining && value >= 100) {
      remaining.textContent = 'Selesai';
    }
    if (!status) return;
    if (detail.frame && detail.total) status.textContent = `Merender frame ${detail.frame}/${detail.total}`;
    else if (detail.status) status.textContent = detail.status + (detail.message ? ` - ${detail.message}` : '');
  };
  const handleComplete = (event) => {
    detach();
    modal.classList.remove('open');
    if (event.detail) showExportPreviewModal(event.detail);
  };
  const handleCancelled = () => {
    detach();
    modal.classList.remove('open');
  };
  const handleError = (event) => {
    detach();
    modal.classList.remove('open');
    alert(`Ekspor video gagal: ${event.detail?.message || 'Kesalahan tidak diketahui'}`);
  };
  window.addEventListener('mc-export-progress', handleProgress);
  window.addEventListener('mc-export-complete', handleComplete);
  window.addEventListener('mc-export-cancelled', handleCancelled);
  window.addEventListener('mc-export-error', handleError);
}

function clockText(seconds) {
  if (!seconds || Number.isNaN(seconds)) return '00:00';
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

function buildPreviewModal() {
  const modal = document.createElement('div');
  modal.id = 'mc-export-preview-modal';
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
    </div>`;
  document.body.appendChild(modal);

  const player = modal.querySelector('#mc-prev-video');
  const playIcon = modal.querySelector('#mc-prev-play-icon');
  const pauseIcon = modal.querySelector('#mc-prev-pause-icon');
  const seekBar = modal.querySelector('#mc-prev-seek');
  const timeLabel = modal.querySelector('#mc-prev-time');
  const saveButton = modal.querySelector('#mc-prev-btn-save');
  const saveLabel = modal.querySelector('#mc-prev-save-text');

  const paintPlayState = () => {
    playIcon.style.display = player.paused ? 'block' : 'none';
    pauseIcon.style.display = player.paused ? 'none' : 'block';
  };
  modal.querySelector('#mc-prev-play-btn').addEventListener('click', () => {
    if (player.paused) player.play();
    else player.pause();
    paintPlayState();
  });
  player.addEventListener('play', paintPlayState);
  player.addEventListener('pause', paintPlayState);
  player.addEventListener('ended', () => {
    paintPlayState();
    seekBar.value = 0;
  });
  player.addEventListener('timeupdate', () => {
    if (!player.duration) return;
    seekBar.value = (player.currentTime / player.duration) * 100;
    timeLabel.textContent = `${clockText(player.currentTime)} / ${clockText(player.duration)}`;
  });
  seekBar.addEventListener('input', () => {
    if (player.duration) player.currentTime = (seekBar.value / 100) * player.duration;
  });
  saveButton.addEventListener('click', () => {
    const result = modal.exportResultData;
    if (!result?.blob) return;
    const link = document.createElement('a');
    link.href = result.url || URL.createObjectURL(result.blob);
    link.download = result.filename || `${sceneTitle('video')}.mp4`;
    link.click();
    saveLabel.textContent = 'Tersimpan ✓';
    setTimeout(() => { saveLabel.textContent = 'Simpan ke Galeri'; }, 2000);
  });
  modal.querySelector('#mc-prev-btn-share').addEventListener('click', async () => {
    const result = modal.exportResultData;
    if (!result?.blob) return;
    const filename = result.filename || `${sceneTitle('video')}.mp4`;
    const file = new File([result.blob], filename, { type: 'video/mp4' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ title: sceneTitle('MotionCraft Video'), files: [file] });
      } catch {}
    } else {
      saveButton.click();
    }
  });
  modal.querySelector('#mc-prev-btn-close').addEventListener('click', () => {
    player.pause();
    modal.classList.remove('open');
  });
  return modal;
}

function showExportPreviewModal(exportData) {
  const modal = document.getElementById('mc-export-preview-modal') || buildPreviewModal();
  modal.exportResultData = exportData;
  const heading = modal.querySelector('#mc-prev-title');
  if (heading) heading.textContent = exportData.filename || `${sceneTitle('Proyek')} - Hasil Ekspor`;
  const player = modal.querySelector('#mc-prev-video');
  if (player && exportData.url) {
    player.src = exportData.url;
    player.currentTime = 0;
    player.play().catch(() => {});
  }
  modal.classList.add('open');
}

if (window.__MC_INTERNAL) window.__MC_INTERNAL.openExportSheet = openExportSheet;

registerUiAction('openExportSheet', openExportSheet);
export { openExportSheet, showExportProgressModal, showExportPreviewModal };
