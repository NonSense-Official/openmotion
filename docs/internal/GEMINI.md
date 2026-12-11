# PERMANENT MOTIONCRAFT DEVELOPMENT RULES

1. MotionCraft is a long-term, open source, community project with many maintainers; code is written to be read and maintained by others.
2. Structure: one Rust package, one Cargo.toml, modules in src/; workspaces and crates are prohibited.
3. Spec v3 is locked; the executor does not redesign anything and does not work on anything outside the spec and the prompt.
4. Data is always read from source files: shapes from the shapes/ folder, effects, categories, and parameters from effects-catalog.json, fonts from MC_FONTS in mc-mobile-ui.js; hardcoding is prohibited unless truly necessary, and every exception must have its reason written down.
5. Zero comments by default; a comment is a rare exception that may only contain a reason not visible from the code; banners, doc comments, and comments that restate the code are prohibited.
6. A claim without a raw artifact is considered not to have happened; errors are always reported raw.
7. Web code outside the desktop/ folder must not be changed; the only things that may be created and changed are this GEMINI.md and the contents of the desktop/ folder.
