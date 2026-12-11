# MotionCraft

Web-based motion editor with WebGL rendering and in-browser video export.

## Structure

- `apps/web` web editor
- `packages/engine` core runtime
- `packages/effects` effects engine and effect/shape XML data
- `packages/format` scene format, easing, geometry
- `packages/ui` editor interface
- `services/server` main server
- `addon/` user-made addon system, examples in `addon/preset/`
- `assets` icons, effect thumbnails, sample presets
- `data/storage` user projects
- `docs` documentation, `tests` boot tests

## Run

    node services/server/server.cjs

Open http://localhost:3000/

Built-in import only supports XML files or links whose content is XML.
Other import capabilities come from user-made addons installed from
zip; see `addon/README.md`.

## License

Copyright (c) DGXO. MotionCraft is dual-licensed under the MIT
License and the Apache License, Version 2.0; see `LICENSE-MIT`,
`LICENSE-APACHE`, and `docs/LICENSE.md`.
