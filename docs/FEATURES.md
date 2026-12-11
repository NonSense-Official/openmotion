# MotionCraft features

What the editor does today:

- **Projects** — create, open, rename, and store projects on the
  server in the native `motioncraft-project` v1 JSON format
  (`project.json`); each project has its own `/project/<id>` address.
  Projects saved in the older format open through the installed
  bundled Preset Support addon and are stored natively on the next
  save.
- **Import** — the core opens native MotionCraft project files and
  links. External preset files and shared preset links open through
  the bundled support addons in `addon/preset/` once their zip is
  installed; see `addon/README.md`.
- **Layers** — shape, text, media, audio, group, embedded scene,
  null object, camera, and drawing layers, with parenting,
  duplication, copy/paste, and multi-select.
- **Animation** — keyframes per property with a curve editor,
  easing presets and custom cubic-bezier curves, bookmarks, and
  retiming (speed, freeze, reverse).
- **Effects** — 315 effects with semantic names and ids (`motioncraft.effect.<slug>`) (blur, colour, warp,
  masking, procedural, repeat, transform, text, and more), each
  with parameters that can be keyframed, plus blend modes, borders,
  and shadows.
- **Shapes** — 20 parametric shapes (`motioncraft.shape.<slug>`) with editable points and
  handles, plus freehand drawing.
- **Media and audio** — image, video, and audio slots with gallery
  replacement, waveforms, gain keyframes, and volume meters.
- **Export** — video export in the browser (WebCodecs and FFmpeg
  WASM paths), image export, and preset export.
- **Effect preview** — a standalone preview page for trying one
  effect at a time.
