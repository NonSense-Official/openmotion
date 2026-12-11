# MotionCraft Addons

MotionCraft is prepared so users can build their own addons and add
capabilities that the main codebase does not ship. This is a future
feature under preparation: the format already works, but there is no
addon catalog or gallery yet.

Built-in MotionCraft import only supports XML files (file picker) or
links whose content is XML (direct XML URL, Google Drive, local
`/project/<id>`). Other import capabilities come from addons that
users install themselves.

## Installing

On the MotionCraft home page, use the **Install addon (.zip)** button
and select the addon zip. Once installed, the addon's import
button/box appears automatically, following its manifest. The
**Uninstall** button next to it removes the addon and its button
disappears again.

Installed addons are stored in `addon/installed/<id>/`. Installing and
uninstalling are only accepted from this device itself.

## Addon zip format

The zip contains at its root:

- `manifest.json` (required)
- the handler `.cjs` file referenced by the manifest
- other addon code, split into files by responsibility
- `README.md` and `package.json` (recommended)

Only `.cjs`, `.js`, `.json`, `.md`, and `.txt` files are accepted.
Limits: 10 MB zip, 200 files, 50 MB total content. File names that
escape the folder are rejected.

## Manifest

```json
{
  "id": "sample-preset",
  "name": "Addon Name",
  "version": "0.1.0",
  "category": "preset",
  "description": "Short description of this addon.",
  "entry": "handler.cjs",
  "capabilities": [
    {
      "type": "import-link",
      "id": "sample-link",
      "label": "Import sample link",
      "placeholder": "Paste a sample link",
      "buttonLabel": "Import"
    }
  ]
}
```

The UI does not hardcode addon buttons. It reads the list of installed
addons from the server and draws the import box from the manifest
`capabilities`: `placeholder` becomes the box text, `buttonLabel`
becomes the button text, and `label` becomes the capability name.

## Handler

A handler is a CommonJS module that exports:

```js
module.exports = {
  // Required. Returns MotionCraft scene XML.
  async importLink({ url, project }) {
    return { xml, xmlName, media: [], projects: [] };
  },
  // Optional, when media in the import result is referenced via
  // /api/addon-media?addon=<id>&pid=...&name=...
  async media({ pid, name }) {
    return { content, contentType };
  },
};
```

`media` is a list of `{ name, url }` entries registered with the
editor before the XML is loaded. `projects` is filled in when one link
contains more than one XML file and the user may choose.

Note: an addon handler is code that runs on the user's device after
the user installs it, just like installing an extension. Only install
addons from trusted sources.

## Example

`preset/alightlink/` is the first example addon in this format, a
community addon with support for XML from shared preset links. Its
release zip is distributed separately from the main codebase; users
install it themselves if they need it.
