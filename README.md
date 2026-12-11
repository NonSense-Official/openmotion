# MotionCraft

Web-based motion editor with WebGL rendering and in-browser video export.

## Structure

- `apps/web` web editor
- `packages/engine` core runtime
- `packages/effects` effects engine; 315 semantic effect definitions and 20 shape definitions under `data/`
- `packages/format` native project format (`motioncraft-project` v1 JSON), easing, geometry
- `packages/ui` editor interface
- `services/server` main server
- `addon/` addon system with bundled support addons in `addon/preset/`
- `assets` icons, semantic effect thumbnails, native sample projects
- `data/storage` user projects
- `docs` documentation, `tests` boot tests

## Run

    node services/server/server.cjs

Open http://localhost:3000/

Projects are saved natively as `project.json` (`motioncraft-project` version 1), and the core only opens native documents. External preset files and links open through the bundled support addons in `addon/preset/` (Preset Support and Support Alight Link): install their zip from the home page and shared presets translate into native projects, including projects saved before the native format, which are stored natively on the next save without their stored files being changed first. See `addon/README.md`.

## License

Copyright (c) DGXO. MotionCraft is dual-licensed under the MIT
License and the Apache License, Version 2.0; see `LICENSE-MIT`,
`LICENSE-APACHE`, and `docs/LICENSE.md`.
