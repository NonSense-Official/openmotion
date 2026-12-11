# Restructure notes

The repository follows the layout of large editor projects: the root
is only an entrance, runnable applications live in `apps/`, libraries
split per domain in `packages/`, deployable services in `services/`,
extensions in `addon/`, and assets, user data, docs, and
tests each have their own folder. See `STRUCTURE.md` for the map.

The server maps the editor's URLs onto the package locations, so the
physical layout does not leak into the editor. The project route is
`/project/<id>`.

Projects use the native `motioncraft-project` v1 JSON format
(`project.json`), and the core only opens native documents. External
preset files and links enter through the bundled support addons in
`addon/preset/` (Preset Support and Support Alight Link), the only
code that knows external schemas and identifier tables. Effect,
shape, and thumbnail assets use semantic names taken from each
definition's own title (`motioncraft.effect.<slug>`,
`motioncraft.shape.<slug>`).
Addons are installed from zip by the user, stored under
`addon/installed/`, and registered through their manifest; the
interface draws addon import controls from the manifest.

Run the editor with:

    node services/server/server.cjs

Then open http://localhost:3000/.
