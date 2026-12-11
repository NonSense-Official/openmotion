# MotionCraft architecture

MotionCraft is a web-based motion editor. The editor runs in the
browser with WebGL rendering and in-browser video export; a small
Node server serves the application, stores user projects, and hosts
the addon system.

## Parts

- **Web editor** (`apps/web/`, `packages/ui/`) — home screen with the
  project list, the editor shell (stage, timeline, panels for
  project, media, audio, layers, and export), inspector, curve
  editor, drawing and shape tools. The interface is monochrome;
  color appears only in media content and effect thumbnails.
- **Engine** (`packages/engine/`) — runtime state, playback, media
  and audio synchronization, layer operations, project save/load,
  and export orchestration (WebCodecs and FFmpeg WASM).
- **Effects** (`packages/effects/`) — a WebGL render engine that
  draws layers, applies effect chains as shader passes, and
  composites blend modes. Effects are data: `effect-001.xml`..
  `effect-315.xml` (ids `motioncraft.effect.001`..`315`) with GLSL
  shaders or `evaluateFrame` scripts, loaded from the catalog at
  runtime. Shapes are `shape-01.xml`..`shape-20.xml` (ids
  `motioncraft.shape.01`..`20`), parametric definitions with
  `buildOutline(settings)` / `buildAnchors(settings)` scripts.
- **Format** (`packages/format/`) — the native project format:
  JSON with `format: "motioncraft-project"`, `version: 1`, stored as
  `project.json`. Layers, keyframes with native easing names,
  effect/shape references by numbered id, and media slots using
  `motioncraft-media:` URIs. An isolated translator
  (`src/core/native/external-project-import.js` +
  `external-id-map.js`) is the only module that understands the
  external XML project schema; it converts imports and older saved
  projects to the native document once. Easing and geometry math
  live here, below the engine.
- **Server** (`services/server/`) — dependency-free Node. It serves
  the application files, stores projects under `data/storage/`,
  fetches XML from links whose content is XML (direct XML URLs,
  Google Drive files, local `/project/<id>` links), and runs the
  addon system.
- **Addons** (`addon/`) — user-made extensions installed from zip.
  An addon registers capabilities in a manifest; the interface
  draws its import controls from that manifest, so installing an
  addon adds its button and removing it takes the button away.
  Built-in import only supports XML files and XML links; other
  import capabilities come from addons.

## Data flow

Importing an external project passes its XML through the isolated
translator in the format package, which returns a native document;
native projects load directly. The engine registers media slots and
builds the layer tree from the native document. Each frame, the
engine evaluates layer transforms and keyframes, then the effects
engine draws the layer stack to the stage canvas. Saving writes the
native `project.json` in user storage (replacing any older project
file); exporting renders frames through the same path into a video
file in the browser.
