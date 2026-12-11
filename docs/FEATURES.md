# MotionCraft features

What the editor does today:

- **Projects** — create, open, rename, and store projects on the
  server; each project has its own `/project/<id>` address.
- **Import** — built-in import accepts XML scene files (file picker
  or drag and drop) and links whose content is XML: direct XML
  URLs, Google Drive files, and local project links. Other import
  capabilities come from user-made addons installed from zip; see
  `addon/README.md`.
- **Layers** — shape, text, media, audio, group, embedded scene,
  null object, camera, and drawing layers, with parenting,
  duplication, copy/paste, and multi-select.
- **Animation** — keyframes per property with a curve editor,
  easing presets and custom cubic-bezier curves, bookmarks, and
  retiming (speed, freeze, reverse).
- **Effects** — 315 effects in the catalog (blur, color, distortion,
  masking, procedural, repeat, transform, text, and more), each
  with parameters that can be keyframed, plus blend modes, borders,
  and shadows.
- **Shapes** — 20 parametric shapes with editable points and
  handles, plus freehand drawing.
- **Media and audio** — image, video, and audio slots with gallery
  replacement, waveforms, gain keyframes, and volume meters.
- **Export** — video export in the browser (WebCodecs and FFmpeg
  WASM paths), image export, and XML preset export.
- **Effect preview** — a standalone preview page for trying one
  effect at a time.
