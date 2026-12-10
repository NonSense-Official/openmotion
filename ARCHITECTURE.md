ARCHITECTURE

Workspace root Cargo.toml uses members crates star.
mc-core holds scene, xml, color, easing modules.
mc-render is software raster on tiny-skia 0.11 with image and cosmic-text.
mc-cli is headless binary mc-cli using mc-core.
mc-ui binary motioncraft uses eframe 0.36 and egui_dock 0.21.
Dock tabs are Project Media Effects Composition Timeline Properties EffectControls Audio RenderQueue.
