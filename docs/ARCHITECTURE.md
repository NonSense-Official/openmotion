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
  composites blend modes. Effects are data: 315 XML definitions
  with GLSL shaders or scripts, loaded from the catalog at runtime.
  Shapes are parametric XML definitions with their own path scripts.
- **Format** (`packages/format/`) — the scene XML format
  (`format="motioncraft/1.0"`): layers, keyframes with easing
  tokens, effect references by dotted id, and media slots. Easing
  and geometry math live here, below the engine.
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

Importing a project reads scene XML through the format package,
registers its media slots, and builds the layer tree in engine
state. Each frame, the engine evaluates layer transforms and
keyframes, then the effects engine draws the layer stack to the
stage canvas. Saving serializes the scene back to XML in user
storage; exporting renders frames through the same path into a
video file in the browser.
