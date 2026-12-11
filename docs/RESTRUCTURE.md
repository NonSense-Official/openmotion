# Restructure notes

The repository follows the layout of large editor projects: the root
is only an entrance, runnable applications live in `apps/`, libraries
split per domain in `packages/`, deployable services in `services/`,
user-made extensions in `addon/`, and assets, user data, docs, and
tests each have their own folder. See `STRUCTURE.md` for the map.

The server maps the editor's URLs onto the package locations, so the
physical layout does not leak into the editor. The project route is
`/project/<id>`.

Projects use the native `motioncraft-project` v1 JSON format
(`project.json`). External XML projects enter only through the
isolated translator in `packages/format/src/core/native/`
(`external-project-import.js` + `external-id-map.js`); effect,
shape, icon, and thumbnail assets use numbered names
(`effect-001`..`315`, `shape-01`..`20`, `icon-001`..`169`,
`thumb-001`..`086`).
Import is deliberately narrow in the main codebase: external XML
files and links whose content is XML. Anything else is an addon.
Addons are installed from zip by the user, stored under
`addon/installed/`, and registered through their manifest; the
interface draws addon import controls from the manifest. Example
addons under `addon/preset/` are community addons, not part of the
main codebase, and are distributed as separate zips.

Run the editor with:

    node services/server/server.cjs

Then open http://localhost:3000/.
