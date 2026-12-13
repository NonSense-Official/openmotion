# DESKTOP LAYOUT SPEC — MotionCraft (v3)

Status: LOCKED. This document is a decision, not a suggestion. The executor does not redesign the layout. If something is not covered by this spec, stop and report; do not invent.

Created v3 2026-11-13: corrections from a direct codebase audit (motioncraft-main.zip). Changes from v2: stack added (section 0), shape count corrected 21→19, blend mode count corrected 21→26 with the complete list.

## 0. Stack

- Language: Rust 1.95+
- UI framework: egui
- Docking: egui_dock (crate: Adanos020/egui_dock)
- Renderer: WGPU (Vulkan / Metal / DX12)
- Audio: CPAL + Symphonia
- Project format: XML / MCFX (fully compatible with MotionCraft and the web version)
- Export: pure Rust encoder; FFmpeg WASM is not brought to desktop
- Cargo workspace, separate crates: motioncraft-core, motioncraft-render, motioncraft-audio, motioncraft-ui

Architecture reference: github.com/storytold/effectcraft — panel patterns, docking, command registry, and crate separation are followed 1:1 except for the project format (MotionCraft uses XML/MCFX, not .ecproj).

## 1. Sources of truth

- `effects-catalog.json` — 282 effects, 11 categories, 2,422 parameters.
- `index.html` — existing panels and dialogs: Project, Media, Audio, Layer, Export, Settings, Simple Mode.
- `mc-mobile-ui.js` — editor operations, layer/timeline menus, text/vector/audio panels. Includes `MC_FONTS` (43 fonts) and the align operation list.
- `preset.js` — project/layer model, keyframes, easing, blending, XML import/export.
- `server.cjs` — API routes: /api/projects, /api/project/\<id\>, /api/effect-xml, /api/effect-bin, /api/project-xml, /api/drive-xml. The project route is `/project/<id>`.
- `shapes/` — 19 shape XML files (testshape.xml excluded as a debug file).
- `ROADMAP.md` Phase 3 — desktop panel list.

Overarching rule: the web version is the 1:1 behavior reference. Only the container changes (desktop panels). Feature content and rules do not change.

## 2. Main window shell (fixed)

One main window, 4 zones:

- **Left:** Asset Browser — media, shapes (19 shapes), and project presets.
- **Top center:** Viewer — canvas preview.
- **Right:** Inspector (top) and Effect Library (bottom).
- **Bottom, full window width:** Timeline — layer list, playhead, keyframes, curve editor.

The default layout is locked as the starting point. The user can drag-reorder panels via egui_dock after that.

The web side panels (Project, Media, Audio, Layer, Export) become dock panels: Project and Export as separate panels/documents, Media goes into the Asset Browser, Layer goes into Timeline + scene tree, Audio becomes its own dock panel.

Above the shell is the main toolbar: new project, open, save, undo, redo, export. Web keyboard shortcuts remain in effect and appear in the Shortcuts panel in Settings.

## 3. Project and import

- Create Project / New Project, Project Name, Project Settings, Delete Project.
- Project templates and Import Presets.
- Save as Project Package and Export and Share.
- Open XML: .xml files, up to 2 files at once (preset + group/cc).
- Drag & drop files into the window: XML, photos, video, audio.
- Import from a MotionCraft link: XML and media from a share link go straight into the project.
- Import XML from Google Drive (an "anyone with the link" link); media is added manually through the gallery.
- Return to the sample preset.
- Media gallery: add photos, video, or audio; new media enters the gallery without overwriting existing media; audio goes to the Audio tab.
- Preset media slots: each slot has a Replace media button, chosen from the gallery via thumbnails.

## 4. Elements and layers

Layer types:

- Image (photo), Video, Shape, Text, Audio, Null Object, Camera, Group, Vector Image / Freehand Image (pen, brush, eraser).

Layer operations:

- Add, Copy, Paste, Duplicate, Delete.
- Copy Style / Paste Style.
- Select All, multi-select, Cancel Multi-Select.
- Layer Name can be changed.
- Group: Combine into Group, Open Group, Edit Group Contents, Exit Group / Exit to Project, Empty Group.
- Layer Parenting.
- Scene tree: tree panel with breadcrumb and up button, Open All Groups.
- Layer details: layer media preview and Layer XML viewer.
- Mute and Unmute per audio/video layer.

## 5. Timeline and editing

- Playhead, seek, time label, Play / Loop, Prev/Next Frame.
- Timeline zoom: zoom in/out, zoom label, Fit, Fit to screen.
- Bookmarks: add/remove, jump to previous/next; jump to previous/next keyframe.
- Split at Playhead + Multi mode. Trim Left / Trim Right + Multi mode.
- Extend / Shorten Start and End to Playhead.
- Align: left/right/top/bottom against the screen and timeline; horizontal, vertical, and timeline distribution.
- Keyframes: Add/Remove per property including Opacity; Keyframe Mode.
- Undo / Redo for all operations.

## 6. Inspector

Fixed group order, following the web version / MotionCraft:

1. Move & Transform (Move, Rotate, Scale, Skew) — Pivot Point Mode, Lock Aspect Ratio, Scale & Size, Resize from Center.
2. Color & Fill — Solid Color, Gradient, No Fill, Swap Colors, Color Picker, Choose Custom Color.
3. Border & Shadow — cap (Butt, Round, Square); join (Miter, Bevel, Round); shadow color.
4. Blending & Opacity — 26 blending modes (see section 7). Opacity can be keyframed.
5. Masking — Mask, Group + Masking, Group + Exclude, Exclude Mask.
6. Effect Stack — effects on the selected layer, order can be dragged, Remove Effect, Toggle Effect.

Special panels per layer type:

- **Text:** Edit Text, Font Selection (43 fonts — see section 8), Font Size, Text Color, Text Alignment, Letter & Line Spacing.
- **Shape / Vector:** Edit Shape, Edit Points, Add/Remove Points, Curvature Type, previous/next point, previous/next contour, Open/Close Contour Path.
- **Camera:** Camera Options, Change Type (Perspective / Parallel), Active Camera View.
- **Audio / Video:** Volume (% / dB), Speed & Retiming (Reverse, Slow Motion), Offset, Mute.

## 7. Blend modes (26)

From `preset.js`, the string values used in XML:

normal, multiply, screen, overlay, darken, lighten, color-dodge, color-burn, hard-light, soft-light, difference, exclusion, hue, saturation, color, luminosity, linear-dodge, linear-burn, linear-light, pin-light, vivid-light, divide, subtract, soft-overlay, darker-color, lighter-color

## 8. Built-in fonts (43)

From `MC_FONTS` in `mc-mobile-ui.js`:

Roboto, Space Grotesk, Montserrat, Poppins, Oswald, Bebas Neue, Inter, Playfair Display, Anton, Pacifico, Caveat, Dancing Script, Roboto Mono, Lobster, Cinzel, Permanent Marker, Raleway, Merriweather, Comic Neue, Fredoka, Kanit, Outfit, Comfortaa, Rubik, Righteous, Bungee, Abril Fatface, Titan One, Alfa Slab One, Archivo Black, Syne, Work Sans, Plus Jakarta Sans, DM Sans, Urbanist, Cormorant Garamond, Prata, Bodoni Moda, Great Vibes, Sacramento, Satisfy, Space Mono, JetBrains Mono

## 9. Animation and curves

- Keyframes on all animated properties: transform, opacity, effect parameters.
- Easing curves per keyframe: Linear, Ease In, Ease Out, Ease In & Out, Custom (Bezier), Bounce, Elastic, Cyclic / Sine, Oscillate, Steps, Wave.
- Reverse Curve.
- The curve editor is a mode inside the Timeline panel, not a separate window.

## 10. Effect parameter renderer: 9 controls

| tag | count | desktop control | rule |
|---|---|---|---|
| spinner | 1,275 | number field + horizontal drag | min, max, step, default from catalog. isAngle=true → degrees. isPercent=true → percent |
| slider | 263 | slider + number field | min and max from catalog |
| switch | 231 | on/off toggle | |
| selector | 174 | dropdown | int value = index |
| color | 202 | swatch + color picker + hex input | #AARRGGBB format (alpha first) |
| point | 194 | two X/Y fields | can be dragged in the Viewer |
| xyz | 40 | three X/Y/Z fields | |
| hue-disc | 13 | hue wheel | |
| tip | 30 | static text | not editable |

If a tag outside these 9 is found: stop and report.

## 11. Effect Library

- Content from `effects-catalog.json`, grouped by category:
  - 3D: 26, Blur: 30, Color & Light: 41, Distortion / Warp: 46, Image & Edge: 22, Opacity & Mask: 27, Other: 13, Procedural: 39, Repeat: 7, Text: 6, Transform: 25. Total: 282 effects.
- Search by name and tags.
- Double-click or drag onto a layer = add to the Effect Stack.
- Thumbnails generated in code per effect category.
- Effect preview available.

## 12. Shapes (19)

From `shapes/` (testshape.xml excluded):

arc, arrow, calloutrr, circle, line, moon, multifoil, penta, pie, plus, poly, quad, rect, roundrect, stamp, star, teardrop, triangle, wideline

## 13. Viewer and display

- Preview canvas, render quality set in Settings.
- Pixel Preview, Grid.
- Zoom Canvas In / Out.
- ViewMode and Preview Display Panel.
- Display sizes: Auto x2, 1x, x2.
- Camera View can be enabled.

## 14. Project audio

- Scene audio tracks from XML: each slot selects a file or a new upload.
- Synchronization: Match audio speed, Preserve pitch, Shift image relative to audio (offset ms).
- Mute all video layers.
- Audio from TikTok (link).
- Audio from Google Drive: mp3, m4a, wav, ogg, or audio extracted from video.
- Failure dialog: continue skipping the failed track, or export without audio.

## 15. Export

- Export MP4 Video:
  - Resolution: 270p, 360p, 480p, 720p, 960p, 1080p, 1440p, 2160p, 2880p, 4320p, or Same as preview.
  - FPS: 24, 30, 60, or Custom 1–120.
  - Codec: H.264; H.265 / HEVC fallback.
  - Audio: Auto / Compatible, AAC 48.0 kHz, 44.1 kHz, 32.0 kHz.
  - Range: from (seconds) to (seconds / full).
  - Progress bar, Cancel, export statistics.
- Export Image Sequence.
- Save to Gallery and Share.

## 16. Simple Mode

A mode separate from the pro shell (not merged into the Inspector). Slots: Start, Media, Text, Audio. Behavior is the same as the web version (`?mode=simple`).

## 17. Settings and diagnostics

- Preview render quality: 270p, 360p, 640p, 960p.
- Performance: Target FPS 60 / 30 / 15 or custom; Lower quality automatically when lagging.
- fx toggle and Auto Quality.
- Visual Debug Mode: Show Layer Borders.
- Renderer Configuration: Safe, Fast, Extreme profiles; Copy profile; Reset profile.
- Experimental renderer mode: off by default; Reset.
- Keyboard Shortcuts panel.
- Render info (fps, frame) and Log; Copy log.

## 18. Prohibitions for the executor

- Designing a layout outside this spec.
- Adding or removing features from the list in this spec.
- Changing the Inspector group order or shell arrangement.
- Claiming completion without the evidence in section 19.

## 19. Acceptance (required evidence)

1. Screenshot of the 4-zone shell per section 2.
2. Screenshot of the Inspector for a layer containing effects, with controls from different tags visibly working (minimum: spinner, slider, switch, selector, color, point).
3. Counts match the code: 282 effects / 11 categories / 2,422 parameters / 9 tags / 19 shapes / 26 blend modes / 43 fonts.
4. Feature checklist per section (3–17) marked one by one with a screenshot or log.
5. Roundtrip: change one parameter → preview changes → save to XML → reopen → value is the same.
