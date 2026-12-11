import { escapeHtml, getAspectClass } from '../shared/dom-formatting.js';
import { mcInternal } from '../shared/ui-store.js';
import { enterEditor, openStoredProject } from './home-navigation.js';

export function tutorialMarkup() {
  const lessons = [
    ['mc_keyframe_add_big.svg', 'Keyframe', 'Animation Basics & Keyframe', 'Learn how to add keyframes to animate layer position, size, rotation, and opacity.'],
    ['mc_curve_ease_in_out.svg', 'Easing', 'Speed Curve (Easing)', 'Master the Bezier curve editor, ease in/out acceleration, and bounce curves for natural motion.'],
    ['mc_effects.svg', 'Effects', 'Visual Effects & Shaders', 'Apply distortion, motion blur, color grading, and lighting effects to any layer.'],
    ['mc_masking_group.svg', 'Masking', 'Group & Masking', 'Group multiple layers for unified editing or use shapes as interactive masks.'],
    ['mc_export_xml.svg', 'XML', 'Import & Export MotionCraft Format', 'Share your work through preset XML (.xml, .xml2) and online MotionCraft preset links.'],
  ];
  return lessons.map(([icon, alt, title, description]) => `
    <div class="mc-tutorial-card">
      <div class="mc-tutorial-icon"><img src="/icons/${icon}" alt="${alt}"></div>
      <div class="mc-tutorial-info">
        <div class="mc-tutorial-title">${title}</div>
        <div class="mc-tutorial-desc">${description}</div>
      </div>
    </div>`).join('');
}

export function elementsMarkup() {
  return `
    <div class="mc-home-empty" style="grid-column: 1 / -1;">
      <img src="/icons/mc_projectlist_elements.svg" alt="Element">
      <p style="font-weight:700;color:#fff;margin-bottom:4px;">Saved Element Packages</p>
      <p>Save your favorite animations, styled text, or layer groups as Elements to use directly in any project.</p>
    </div>`;
}

function projectCard(project) {
  const card = document.createElement('div');
  card.className = 'mc-project-card';
  const title = project.name || project.id || 'Untitled Project';
  const updated = project.updatedAt
    ? new Date(project.updatedAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Just now';
  const width = project.width || 720;
  const height = project.height || 1280;
  const qualityLabel = height >= 1080 ? '1080p FHD' : height >= 720 ? '720p HD' : `${height}p`;
  const preview = project.thumb
    ? `<img src="${project.thumb}" alt="Thumb" loading="lazy">`
    : `<div class="mc-project-thumb-placeholder">
         <img src="/icons/mc_projectlist_projects.svg" alt="Project">
       </div>`;
  card.innerHTML = `
    <div class="mc-project-thumb">
      <div class="mc-project-canvas-preview ratio-${getAspectClass(width, height)}">${preview}</div>
      <span class="mc-project-thumb-tag">${qualityLabel}</span>
    </div>
    <div class="mc-project-meta">
      <div class="mc-project-name" title="${escapeHtml(title)}">${escapeHtml(title)}</div>
      <div class="mc-project-details-row">
        <div class="mc-project-details">${project.hasPassword ? '🔒 ' : ''}${width}×${height} • ${updated}</div>
        <button class="mc-project-del" title="Delete Project" data-id="${project.id}">
          <img src="/icons/mc_delete.svg" alt="Delete">
        </button>
      </div>
    </div>`;
  card.addEventListener('click', (event) => {
    if (!event.target.closest('.mc-project-del')) openProjectById(project.id);
  });
  card.querySelector('.mc-project-del')?.addEventListener('click', async (event) => {
    event.stopPropagation();
    try {
      await fetch(`/api/project/${project.id}`, { method: 'DELETE' });
      loadHomeProjects();
    } catch {}
  });
  return card;
}

export async function loadHomeProjects() {
  const container = document.getElementById('mc-home-project-list');
  if (!container) return;
  container.className = 'mc-project-grid';
  container.innerHTML = '<div style="grid-column: 1 / -1; padding:30px; text-align:center; color:#8c93a7;">Loading projects...</div>';
  try {
    const response = await fetch('/api/projects');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const projects = (await response.json()).projects || [];
    if (!projects.length) {
      container.innerHTML = `
        <div class="mc-home-empty" style="grid-column: 1 / -1;">
          <img src="/icons/mc_projectlist_projects.svg" alt="Empty">
          <p>No projects yet.<br>Tap the <strong>+</strong> button below to create a new project.</p>
        </div>`;
      return;
    }
    container.replaceChildren(...projects.map(projectCard));
  } catch (error) {
    container.innerHTML = `<div style="grid-column: 1 / -1; padding:30px; text-align:center; color:#ff8a8a;">Failed to load projects: ${error.message}</div>`;
  }
}

export async function openProjectById(id) {
  enterEditor();
  if (history.pushState && location.pathname !== `/project/${id}`) {
    history.pushState({ projectId: id }, '', `/project/${id}`);
  }
  await openStoredProject(id);
  mcInternal.fitCanvas?.();
}
