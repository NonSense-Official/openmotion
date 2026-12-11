# MotionCraft structure

The repository root is only an entrance: a README, a workspace
`package.json`, license files, and one folder per responsibility.

## Layout

- `apps/web/` — the web editor: `index.html`, `preview.html`,
  `partials/` (panel and dialog markup), and the entry modules
  `src/main.js` and `src/preview-main.js`.
- `packages/engine/` — the core runtime: state, media, audio,
  controls, layers, project handling, rendering orchestration,
  export, and the FFmpeg export pipeline under `src/io/ffmpeg/`.
- `packages/effects/` — the effects engine under `src/` (WebGL
  compositor, layer drawing, passes, programs, shader compiler,
  script runner, preview renderer, XML parser, catalogs) and the
  effect data under `data/`: 315 effect XML definitions, 20 shape
  XML definitions, and the catalog JSON files.
- `packages/format/` — the scene format: scene XML reading and
  writing, easing curves, and geometry math.
- `packages/ui/` — the editor interface: desktop, mobile, inspector,
  editor tools, screens, shared helpers, and styles.
- `services/server/` — the main server. `server.cjs` is a thin
  facade; the work is split per responsibility in `src/` (`config`,
  `routes`, `project`, `storage`, `link`, `addon`, `cookie`,
  `helpers`).
- `addon/` — the user-made addon system. `addon/README.md` documents
  the zip format and manifest; examples live under `addon/preset/`;
  addons a user installs are stored in `addon/installed/`.
- `assets/` — icons, effect thumbnails, and sample presets.
- `data/storage/` — user projects on disk.
- `docs/` — public documentation. Working notes are in
  `docs/internal/`.
- `tests/` — boot checks.

## Rules of the layout

- One folder, one responsibility. Code, effect data, assets, user
  data, and documentation do not mix in one folder.
- Each package and service has its own `package.json` and README.
- The server maps the editor's URLs (`/src/...`, `/effects/...`,
  `/icons/...`, catalog JSON) onto the package locations, so the
  physical layout can move without changing the editor.
- Nothing outside an addon knows how that addon works. The main
  codebase only reads addon manifests and calls the registered
  handler.
