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
  const startedAt = Date.now();
  console.log(`[IMPORT] translate start: ${filename} (${text.length} chars)`);
  const addon = await findImportFileAddon();
  console.log(`[IMPORT] translate addon: ${addon ? addon.id : 'none installed'}`);
  if (!addon) {
    throw new Error(
      `${filename || 'project'}: external preset file. `
      + 'Install the bundled preset support addon (addon/preset) to open it.',
    );
  }
  const params = new URLSearchParams({ addon: addon.id, name: filename || 'preset.xml' });
  let response;
  try {
    response = await fetch(`/api/addon-import-file?${params.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': fallback ? 'application/json' : 'text/plain; charset=utf-8' },
      body: fallback ? JSON.stringify({ text, fallback }) : text,
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    const reason = error.name === 'TimeoutError'
      ? 'translator did not answer within 30s'
      : error.message;
    console.log(`[IMPORT] translate request failed: ${filename}: ${reason}`);
    throw new Error(`${filename}: ${reason}`);
  }
  console.log(
    `[IMPORT] translate response: HTTP ${response.status} (${Date.now() - startedAt}ms)`,
  );
  let payload = null;
  try { payload = await response.json(); } catch { /* handled below */ }
  if (!response.ok || !payload || !payload.project) {
    const reason = (payload && payload.error) || `Addon import failed (HTTP ${response.status})`;
    console.log(`[IMPORT] translate failed: ${filename}: ${reason}`);
    throw new Error(reason);
  }
  console.log(
    `[IMPORT] translate done: ${filename} -> ${payload.project.layers.length} layers `
    + `(${Date.now() - startedAt}ms)`,
  );
  return {
    text: JSON.stringify(payload.project),
    name: payload.projectName || filename.replace(/\.[^.]+$/, '') + '.json',
    media: payload.media || [],
  };
}
