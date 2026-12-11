import { videoChoice, engine, saveBlob, sceneTitle } from './export-sheet-state.js';
import { showExportProgressModal } from './export-progress.js';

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
  if (heading) heading.textContent = 'Exporting Image Sequence...';
  if (!engine()?.exportImageSequenceZip) return;
  try {
    const archive = await engine().exportImageSequenceZip((progress) => {
      window.dispatchEvent(new CustomEvent('mc-export-progress', {
        detail: {
          phase: 'render',
          frame: progress.frame,
          total: progress.total,
          pct: progress.pct,
          status: `Save frame ${progress.frame}/${progress.total}`,
        },
      }));
    });
    document.getElementById('mc-export-progress-modal')?.classList.remove('open');
    if (archive) saveBlob(archive, `${sceneTitle('project')}_frames.zip`);
  } catch (error) {
    document.getElementById('mc-export-progress-modal')?.classList.remove('open');
    alert(`Image sequence export failed: ${error.message}`);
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

function serializedProject() {
  return engine()?.serializeActiveProject ? engine().serializeActiveProject() : null;
}

function runProjectExport() {
  const project = serializedProject();
  if (project) {
    saveBlob(
      new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }),
      `${sceneTitle('motioncraft_preset')}.json`,
    );
  }
}

function runPackageExport(asTemplate) {
  const payload = {
    name: sceneTitle('Template MotionCraft'),
    isTemplate: Boolean(asTemplate),
    exportedAt: new Date().toISOString(),
    project: serializedProject(),
    media: engine()?.activeScene?.media || [],
  };
  const extension = asTemplate ? '.mctemplate' : '.mcproject';
  saveBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `${sceneTitle('project')}${extension}`,
  );
}

export async function dispatchExport(sheet) {
  const chosen = sheet.querySelector('.mc-export-item.active')?.dataset.type || 'video';
  const asTemplate = sheet.querySelector('#mc-template-toggle-input')?.checked;
  sheet.classList.remove('open');
  if (chosen === 'video') await runVideoExport();
  else if (chosen === 'sequence') await runSequenceExport();
  else if (chosen === 'currentframe') await runStillFrameExport();
  else if (chosen === 'xml' || chosen === 'project') runProjectExport();
  else if (chosen === 'package' || asTemplate) runPackageExport(asTemplate);
  else if (chosen === 'gif') alert('GIF format will be handled in a later build.');
}
