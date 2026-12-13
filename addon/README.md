# MotionCraft Addons

Addons extend MotionCraft without touching the core in `apps`,
`packages`, or `services`. Each addon is a folder with a
`manifest.json` describing its capabilities and a `handler.cjs` entry
point the server calls after the user installs the addon zip from the
home page. Removing an addon removes its UI again.

## Bundled support addons

These ship with the repository, so cloning MotionCraft already
includes them. Zip the folder (or use the ready zip next to the
codebase) and install it from the home page.

- `preset/preset-support` - **Preset Support**: opens external preset
  XML files. MotionCraft itself only opens native project documents;
  this addon translates external presets into native projects.

## Writing an addon

A capability is either `import-link` (a labelled link box on the home
page; the handler exports `importLink({ url, project })`) or
`import-file` (a labelled file button; the handler exports
`importFile({ text, filename, fallback })` and the manifest capability
carries `buttonLabel` and `accept`). Both return a MotionCraft native
project document:

```json
{
  "project": { "format": "motioncraft-project", "version": 1, "layers": [] },
  "projectName": "preset.json",
  "media": [{ "name": "song.mp3", "url": "/api/addon-media?..." }],
  "projects": [{ "name": "scene.xml", "title": "Scene" }]
}
```

Raw external XML is not accepted; translating it is the addon's job.
Addons that serve package media also export
`media({ pid, name })` returning `{ content, contentType }`.

## Installing

Zip the addon folder with `manifest.json` at the zip root, then use
**Install addon (.zip)** on the home page. Installed addons live in
`addon/installed/<id>` and can be removed from the home page.

## Trademark notice

Alight Motion is a trademark of its respective owner. The name is used here only to identify file-format compatibility. This project is not affiliated with, endorsed by, or sponsored by Alight Motion.
