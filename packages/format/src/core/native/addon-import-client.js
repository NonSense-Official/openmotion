// Client side of the addon import contract.
//
// The core editor only opens MotionCraft native project documents.
// External preset documents are translated by an installed addon that
// declares an "import-file" capability; this helper finds such an addon
// and asks the server to run it. Without one, the caller gets a clear
// error instead of a half-opened project.

export function looksLikeExternalXml(text) {
  return /<scene[\s>]|<element[\s>]/.test(String(text || ''));
}

let addonListPromise = null;

async function installedAddons() {
  if (!addonListPromise) {
    addonListPromise = fetch('/api/addons')
      .then((response) => (response.ok ? response.json() : { addons: [] }))
      .then((payload) => payload.addons || [])
      .catch(() => []);
  }
  return addonListPromise;
}

export function forgetAddonList() {
  addonListPromise = null;
}

export async function findImportFileAddon() {
  const addons = await installedAddons();
  return addons.find((addon) => (addon.capabilities || [])
    .some((capability) => capability.type === 'import-file')) || null;
}

// Translate one external preset document through the installed addon.
// Returns native project document text ready for sceneFromProjectText.
export async function translateExternalProjectText(text, filename = '', fallback = null) {
  const addon = await findImportFileAddon();
  if (!addon) {
    throw new Error(
      `${filename || 'project'}: external preset file. `
      + 'Install the bundled preset support addon (addon/preset) to open it.',
    );
  }
  const params = new URLSearchParams({ addon: addon.id, name: filename || 'preset.xml' });
  const response = await fetch(`/api/addon-import-file?${params.toString()}`, {
    method: 'POST',
    headers: { 'Content-Type': fallback ? 'application/json' : 'text/plain; charset=utf-8' },
    body: fallback ? JSON.stringify({ text, fallback }) : text,
  });
  let payload = null;
  try { payload = await response.json(); } catch { /* handled below */ }
  if (!response.ok || !payload || !payload.project) {
    throw new Error((payload && payload.error) || `Addon import failed (HTTP ${response.status})`);
  }
  return {
    text: JSON.stringify(payload.project),
    name: payload.projectName || filename.replace(/\.[^.]+$/, '') + '.json',
    media: payload.media || [],
  };
}
