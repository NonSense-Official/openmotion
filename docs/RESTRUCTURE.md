# Restructure notes

The repository follows the layout of large editor projects: the root
is only an entrance, runnable applications live in `apps/`, libraries
split per domain in `packages/`, deployable services in `services/`,
user-made extensions in `addon/`, and assets, user data, docs, and
tests each have their own folder. See `STRUCTURE.md` for the map.

The server maps the editor's URLs onto the package locations, so the
physical layout does not leak into the editor. The project route is
`/project/<id>`.

Import is deliberately narrow in the main codebase: XML files and
links whose content is XML. Anything else is an addon. Addons are
installed from zip by the user, stored under `addon/installed/`, and
registered through their manifest; the interface draws addon import
controls from the manifest. The example addon under
`addon/preset/alightlink/` is a community addon, not part of the
main codebase, and is distributed as a separate zip.

Run the editor with:

    node services/server/server.cjs

Then open http://localhost:3000/.
