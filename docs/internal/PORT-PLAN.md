# MotionCraft — Rust Desktop Port Plan

Target: replace the mobile-first MotionCraft web layout with a desktop workstation
layout (EffectCraft as layout reference), implemented in Rust.

---

## 1. What the source actually is

`deob2/` is **readable, deobfuscated source**. Logic is intact and named
(`parseNumberList`, `parseHexColor`, `parseEffectXml`, `updateParentButtonState`,
`setupHomeScreen`). Only a minority of top-level helpers still carry collapsed names
(`fn2`..`fn10` in `preset.js`, `apply7`/`build18` in the UI layer). The port is a
**direct translation**, not a black-box reimplementation.

| File | Lines | Role | Port target |
| :--- | ---: | :--- | :--- |
| `preset.js` | 13,526 | Scene graph, XML/MCFX parse, WebGL renderer, keyframe eval | `mc-core`, `mc-eval`, `mc-render` |
| `mc-mobile-ui.js` | 12,002 | UI controller (panes, timeline, inspector) | `mc-ui` |
| `mc-movetransform.js` | 1,364 | Move & Transform gizmo + property binding | `mc-ui` |
| `chunk.js` | 622 | GLSL compiler + curve math | `mc-render`, `mc-eval` |
| `ffmpeg-export-v2.js` | 599 | WebCodecs / FFmpeg WASM export | `mc-export` |
| `server.cjs` | 592 | Static server + asset proxy | drop (not needed natively) |
| `index.html` | 1,171 | Shell, 5 panes, timeline dock | replaced by egui dock |

Translation rules:

- Keep function boundaries and control flow 1:1 so behavior stays identical.
- Rename collapsed identifiers only when the body makes the intent obvious; otherwise keep
  a `// js: fn3` comment pointing at the original.
- DOM/WebGL/WebAudio calls are the only real rewrite surface — those become egui widgets,
  wgpu pipelines, and cpal streams.
- XML stays the wire format (`storage/projects/*/scene.xml`, `preset/*.xml`, 336
  `effects/*.xml`, 20 `shapes/*.xml`) so existing projects open unchanged.

---

## 2. Stack decision

| Concern | Choice | Why |
| :--- | :--- | :--- |
| Language | Rust 2024, MSRV latest stable | — |
| UI | `eframe` + `egui` + `egui_dock` | Same as EffectCraft. Dockable panels, zero web stack, one binary. |
| GPU | `wgpu` | Vulkan/Metal/DX12 + WebGPU later |
| XML | `quick-xml` (serde) | Lossless round-trip is a hard requirement |
| Audio | `cpal` + `symphonia` | Playback + decode |
| Media | `image` crate; `ffmpeg-next` (optional feature) for video | Video decode is the one place FFmpeg is acceptable initially |
| Encode | `ffmpeg-next` first, native encoders later | Ship output before optimizing |

---

## 3. Layout: MC mobile panes → desktop panels

Current MC layout is a single-column mobile stack (`#panes` with
`pane-project`, `pane-media`, `pane-audio`, `pane-layer`, `pane-export` + `#timelineDock` + stage).
On desktop that wastes all horizontal space and hides the timeline.

Mapping to an EffectCraft-style dock:

```
┌───────────┬──────────────────────────────┬───────────────┐
│ Project   │  Composition (viewer)        │ Properties    │
│ (pane-    │  + transport bar             │ (pane-layer:  │
│  project) │                              │  transform,   │
│───────────│                              │  fill, border,│
│ Media /   │                              │  shadow)      │
│ Footage   ├──────────────────────────────┼───────────────┤
│ (pane-    │  Timeline (multi-track,      │ Effect        │
│  media)   │  twirl-down, keyframes)      │ Controls (FX) │
│───────────│                              │───────────────│
│ Effects & │                              │ Audio + meters│
│ Presets   │                              │ (pane-audio)  │
│ (catalog) │                              │───────────────│
│           │                              │ Render Queue  │
│           │                              │ (pane-export) │
└───────────┴──────────────────────────────┴───────────────┘
```

Rules:

- Every MC pane becomes a **dockable panel**, never a full-screen tab.
- Inspector is split: **Properties** (static layer attrs) vs **Effect Controls** (per-effect
  params from `effects/*.xml`). MC merges them into `pane-layer`; that merge is the main
  desktop usability problem.
- Timeline is always visible, resizable, with layer twirl-down and inline keyframe rows.
- Keyboard-first: space play, J/K/L scrub, arrow nudge, `Ctrl+Z/Y`, `S`/`R`/`P`/`T` property
  jump, `I`/`O` in-out, `Delete` on selected keyframes.

---

## 4. Workspace layout

```
motioncraft/
├── crates/
│   ├── mc-core/      scene graph, layer model, time model, XML read/write
│   ├── mc-eval/      keyframe interpolation (cubicBezier, elastic, bounce, oscillate), property binding
│   ├── mc-render/    wgpu compositor: blend modes, masks, transforms, effect passes
│   ├── mc-audio/     cpal playback, symphonia decode, waveform peaks
│   ├── mc-media/     image/video decode, media cache
│   ├── mc-export/    frame sequence → encoder
│   ├── mc-ui/        egui app, dock layout, panels, gizmos
│   └── mc-cli/       headless: `mc-cli render scene.xml --frame 120 -o out.png`
└── assets/           effects/, shapes/, icons/ (moved from web tree)
```

Hard rule: `mc-ui` depends on everything; nothing depends on `mc-ui`.

---

## 5. Phases

**P0 — Contract lock (do first, do not skip)**
- `mc-core` XML model covering `scene`, `media`, `bookmark`, `audio`, `shape`, `text`,
  `null`, `transform`, `kf`, `effect`, `property`, translated from `preset.js`
  (`parseNumberList`, `parseHexColor`, the scene/effect parsers).
- Port the curve functions from `preset.js` first: `fn2` (cubicBezier), `get` (elastic),
  `fn3` (cyclic), `fn4` (bounce), `fn5` (step), `fn6` (elasticStep), `fn7` (random),
  `apply` (smoothstep), `render` (lerp). They are pure math, easy to port, and everything
  else depends on them.
- Round-trip test: parse → serialize → byte-compare against the 4 projects in
  `storage/projects/` and the 20 `shapes/*.xml`. Must be lossless before any rendering work.

**P1 — Static frame render (first visible output)**
- Parse `scene.xml`, build flat layer list, evaluate transform at `t=0`.
- Render shapes (rect/roundrect/ellipse/star/poly/line), solid colors, images, text.
- `mc-cli render scene.xml -o out.png`. Verify against MC screenshot.

**P2 — Time**
- Keyframe evaluation for all easing types present in the samples.
- Timeline scrubbing, playbar, playback loop at scene fps.
- Live re-eval at 60fps for a scene with 100+ layers.

**P3 — Desktop shell**
- `egui_dock` layout above, panel persistence, project open/save, media import.
- Gizmo: move/scale/rotate/skew handles on the viewer canvas.
- Inspector: transform, fill, border, shadow, blend/opacity as separate collapsible sections.

**P4 — Effects**
- Port `effects/*.xml` metadata to an effect registry (id, name, category, params, defaults).
- Implement passes in `mc-render` ordered by usage: blend modes → blur/sharpen → color →
  distort → stylize → simulation. 336 effects is a long tail; do not block on it.
- Effects & Presets panel reads the registry directly.

**P5 — Audio**
- Decode, waveform, VU meter, scrub-in-sync. Replace `pane-audio`.

**P6 — Export**
- Render Queue panel: range, fps, codec, bitrate, resolution. Headless CLI shares the code.

---

## 6. Definition of done for "desktop-usable"

A 720×1280 project with 100+ layers and keyframes:
- loads in under 2s,
- scrubs at ≥60fps,
- every MC pane reachable without full-screen tab switching,
- exports MP4,
- and re-saves to XML that MC still opens unchanged.

That last item is the compatibility bar. If round-trip breaks, the port failed.
