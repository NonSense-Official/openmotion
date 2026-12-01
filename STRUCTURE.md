OPENMOTION CLEAN MODULAR STRUCTURE

Overview
The monolithic 1.28 MB engine and 162 KB stylesheet were split into ES modules and per-component CSS files under src/.
All UI chrome uses a strictly monochrome palette (black, white, and grays only); media content and effect thumbnails retain their original colors.

Import Direction (Strictly Acyclic, Zero Circular Imports)
utils/ -> catalog/ -> core/state.js -> core/easing.js -> core/geometry.js -> effects/ -> io/ -> core/engine-runtime.js -> ui/ -> main.js
preview-main.js -> effects/xml-parser.js, effects/preview-renderer.js

Module Responsibilities

Entry & Shell
- index.html: Thin application shell loading src/ui/styles/index.css and src/main.js.
- preview.html: Thin effect preview shell loading src/preview-main.js.
- src/main.js: Application entry point initializing state, engine runtime, desktop toolbar, move/transform, and mobile UI.
- src/preview-main.js: Effect preview page controller.

Utils (src/utils/)
- math.js: Identity matrix and fixed-length number list parsing.
- color.js: Hex and OpenMotion color-to-RGBA conversion helpers.

Catalog (src/catalog/)
- effects-catalog.js: Loads and caches effects-catalog.json and effect categories.
- shapes-catalog.js: Shape definitions, aspect ratios, resolution presets, FPS presets, and background presets.
- fonts-catalog.js: Font family catalog (AM_FONTS).

Core (src/core/)
- state.js: Central state store backing internal engine state and public AM API.
- easing.js: Cubic bezier, step, overshoot, spring, bounce, and keyframe curve interpolation.
- geometry.js: SVG path parsing, bounds calculation, transform matrices, and XML scene helpers.
- engine-runtime.js: Scene graph evaluation, timeline playback, audio decoding/VU meter, WebCodecs/FFmpeg export orchestration, and project ops.

Effects (src/effects/)
- xml-parser.js: Effect XML and AMFX binary parser.
- shader-compiler.js: GLSL ES 1.00/3.00 shader transpiler, uniform/buffer rewriter, and source builders.
- script-runner.js: Script effect compiler, text state, time environment, and parameter mapping.
- webgl-engine.js: WebGL2/2D compositing pass engine, blend modes, and mask rendering.
- preview-renderer.js: Standalone WebGL effect preview renderer for preview.html.

IO (src/io/)
- ffmpeg-export.js: FFmpeg WASM loader, frame export, WAV conversion, and audio/video muxing.

UI (src/ui/)
- ui-store.js: Shared UI state proxy and action registry preventing circular imports between UI modules.
- mobile-shell.js: Top navbar, playbar, add-layer popup, dock layout, and layer parenting menus.
- inspector.js: Blending/opacity, color/fill, border/shadow, audio volume, camera options, speed control, and effect inspector.
- move-transform.js: Move & Transform gizmo and property panel.
- live-shape.js: Live shape parameter editor and vector point editor.
- drawing.js: Freehand drawing tool and stroke smoothing.
- project-settings.js: Project settings modal and canvas reconfiguration.
- export-sheet.js: Export sheet, progress modal, and export preview modal.
- text-editor.js: Text editor modal, font browser, and styling controls.
- curve-editor.js: Animation curve editor canvas and preset selector.
- home-screen.js: Project list home screen, new project modal, and URL route handling.
- desktop-toolbar.js: Desktop top bar, import dialog, add FAB, guides, and multi-select toolbar.

Styles (src/ui/styles/)
- index.css: Imports all component stylesheets and monochrome.css.
- tokens.css, navbar-stage.css, timeline-addpopup.css, export-settings-modals.css, home-screen.css, inspector-shapes-points.css, text-drawing.css, curve-speed-audio.css, parent-camera-border.css, dock-layout.css: Per-component styles.
- monochrome.css: Enforces monochrome chrome while preserving media and effect thumbnail colors.

Dead Code Found in Legacy Engine (Preserved List)
1. showOmProjectDialog (legacy project creation modal replaced by openNewProjectModal in home-screen.js)
2. omFillRecent (legacy recent-projects list filler with no remaining callers)
3. omMultiTc (legacy multi-select timecode helper with no remaining callers)
