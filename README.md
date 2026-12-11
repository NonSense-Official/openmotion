# MotionCraft

Web-based motion editor with WebGL rendering and in-browser video export.

## Structure

- `apps/web` web editor
- `packages/engine` core runtime
- `packages/effects` effects engine; definitions `effect-001.xml`..`effect-315.xml` and `shape-01.xml`..`shape-20.xml`
- `packages/format` native project format (`motioncraft-project` v1 JSON), isolated external-project import translator, easing, geometry
- `packages/ui` editor interface
- `services/server` main server
- `addon/` user-made addon system, examples in `addon/preset/`
- `assets` icons (`icon-001`..`icon-169`), effect thumbnails (`thumb-001`..`thumb-086`), sample presets
- `data/storage` user projects
- `docs` documentation, `tests` boot tests

## Run

    node services/server/server.cjs

Open http://localhost:3000/

Projects are saved natively as `project.json` (`motioncraft-project` version 1). Built-in import supports external XML project files or links whose content is XML; an isolated translator in `packages/format` converts them to the native format once, and older saved projects open through the same translator and are stored natively on the next save.
Other import capabilities come from user-made addons installed from
zip; see `addon/README.md`.

## License

Copyright (c) DGXO. MotionCraft is dual-licensed under the MIT
License and the Apache License, Version 2.0; see `LICENSE-MIT`,
`LICENSE-APACHE`, and `docs/LICENSE.md`.
