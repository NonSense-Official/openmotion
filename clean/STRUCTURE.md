OPENMOTION CLEAN MODULAR STRUCTURE

Overview
The OpenMotion web application is organized into 68 ES modules under src/ (all under 40 KB) and 12 per-component CSS files under src/ui/styles/.
All UI chrome uses a strictly monochrome palette (black, white, and grays only); media content and effect thumbnails retain their original colors.

Import Direction (Strictly Acyclic, Zero Circular Imports)
utils/ -> catalog/ -> core/state.js -> core/easing.js -> core/geometry-math.js -> core/geometry-scene.js -> core/geometry.js
effects/ (xml-parser, shader-compiler, script-runner, webgl-programs, webgl-layer-draw, webgl-compositor, webgl-passes, webgl-recorder, webgl-engine)
io/ (ffmpeg-export)
core/runtime-shared.js -> core/runtime-*.js -> core/engine-runtime.js
ui/ -> main.js
preview-main.js -> effects/xml-parser.js, effects/preview-renderer.js

Module Responsibilities

Entry & Shell
- index.html: Thin shell loading src/ui/styles/index.css and src/main.js.
- preview.html: Thin effect preview shell loading src/preview-main.js.
- src/main.js: Entry point initializing state, engine-runtime, desktop-toolbar, move-transform, and mobile-shell.
- src/preview-main.js: Effect preview page controller.

Utils (src/utils/)
- math.js: Identity matrix and fixed-length number list parsing.
- color.js: Hex and OpenMotion color-to-RGBA conversion helpers.
- ui-helpers.js: Shared DOM/formatting helpers (escapeHtml, generateOmId, getAspectClass, calcDimensions).

Catalog (src/catalog/)
- effects-catalog.js: Loads and caches effects-catalog.json and effect categories.
- shapes-catalog.js: Shape definitions, aspect ratios, resolution, FPS, and background presets.
- fonts-catalog.js: Font family catalog (AM_FONTS).

Core (src/core/)
- state.js: Central state store backing internal engine state and public AM API.
- easing.js: Cubic bezier, step, overshoot, spring, bounce, and keyframe curve interpolation.
- geometry-math.js: AMSH binary shape parser, config constants, and 3D transform math.
- geometry-scene.js: XML layer, scene, and shape parsing.
- geometry.js: Facade re-exporting geometry-scene.js and geometry-math.js.
- runtime-shared.js: Central runtime state/action registry for core domain modules.
- runtime-export.js: WebCodecs and FFmpeg hybrid export orchestration.
- runtime-media.js: Stage DOM bindings, experimental config, busy indicator, and media sync.
- runtime-audio.js: Audio playback, scrubbing, waveform peak decoding, and VU meter.
- runtime-effects-loader.js: Effect binary/XML loader and cache.
- runtime-scene-loader.js: Project XML/scene loading and layer media initialization.
- runtime-render.js: Scene render loop, frame evaluation, and canvas compositing.
- runtime-controls.js: Playback controls, timeline zoom/scrub, keyboard shortcuts, and settings dialog.
- runtime-layers.js: Layer add, clone, split, duplicate, copy/paste, style copy, and delete operations.
- runtime-project.js: Project XML serialization, storage save/load, media upload, and project settings.
- runtime-props.js: Font loading/import and properties panel bindings.
- runtime-retime.js: Layer speed, retime, freeze frame, reverse, trim, and mute controls.
- runtime-fx-kf.js: Effect index/inspector helpers and keyframe/curve operations.
- engine-runtime.js: Thin facade initializing all 12 runtime domain modules and exporting getVal, TeRef, getRuntimeBindings, getLiveState.

Effects (src/effects/)
- xml-parser.js: Effect XML and AMFX binary parser.
- shader-compiler.js: GLSL ES 1.00/3.00 shader transpiler and source builders.
- script-runner.js: Script effect compiler, text state, time environment, and parameter mapping.
- webgl-programs.js: WebGL shader/program compilation, uniforms, and FBO management.
- webgl-layer-draw.js: 2D/shape/text/shadow/stroke drawing and texture upload.
- webgl-compositor.js: Layer compositing and blend mode helpers.
- webgl-passes.js: Effect pass execution and mask compositing.
- webgl-recorder.js: MediaBunny video/audio recording helpers.
- webgl-engine.js: Thin facade assembling Lt class and re-exporting webgl-recorder.
- preview-renderer.js: Standalone WebGL effect preview renderer for preview.html.

IO (src/io/)
- ffmpeg-export.js: FFmpeg WASM loader, frame export, WAV conversion, and audio/video muxing.

UI (src/ui/)
- ui-store.js: Shared UI state proxy, dock mode check, and action registry.
- mobile-dom.js, mobile-dom-overlays.js: Mobile editor DOM shell and overlay templates.
- mobile-dock.js: Responsive dock layout system.
- mobile-add-popup.js: Add layer popup (shapes, objects, media, audio).
- mobile-events-playbar.js: Playbar, VU meter, copy/paste popup, viewmode, and multi-select events.
- mobile-events-layer.js: Layer parenting, action bar, edit panel, and subpanel events.
- mobile-shell.js: Thin facade wiring mobile UI initialization.
- inspector-blending.js, inspector-color.js, inspector-border-audio.js, inspector-transform.js, inspector-camera-speed.js, inspector-effects.js: Property group inspector panels.
- inspector.js: Thin facade re-exporting all inspector renderers.
- move-transform-styles.js, move-transform-gizmo.js, move-transform.js: Move & Transform panel, styles, and canvas gizmo.
- live-shape-widgets.js, live-shape.js, edit-points.js: Live shape and vector point editors.
- drawing.js: Freehand drawing tool and stroke smoothing.
- project-settings.js: Project settings modal and canvas reconfiguration.
- export-sheet.js: Export sheet, progress modal, and export preview modal.
- text-editor.js: Text editor modal, font browser, and styling controls.
- curve-editor.js: Animation curve editor canvas and preset selector.
- home-screen.js: Project list home screen, new project modal, and URL routing.
- desktop-undo-bridge.js, desktop-multi-select.js, desktop-toolbar.js: Desktop undo/AM bridge, multi-select toolbar, and top bar.

Styles (src/ui/styles/)
- index.css, tokens.css, navbar-stage.css, timeline-addpopup.css, export-settings-modals.css, home-screen.css, inspector-shapes-points.css, text-drawing.css, curve-speed-audio.css, parent-camera-border.css, dock-layout.css, monochrome.css.
