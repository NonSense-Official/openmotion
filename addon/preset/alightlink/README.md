# Support Alight Link (community addon)

A user/community-made addon for MotionCraft: support for XML from
shared preset links, including alight.link. This is not a core
MotionCraft feature and is not part of the main codebase; built-in
MotionCraft only imports XML files or links whose content is XML.

## Usage

Install `supportalightlink.zip` with the **Install addon (.zip)**
button on the MotionCraft home page. Once installed, the alight.link
import box appears on the home page automatically. Uninstall the
addon and the box disappears again.

## Addon contents

- `manifest.json` registers the import-link capability with the UI
- `handler.cjs` entry point called by the MotionCraft server
- `src/redirect.cjs` resolves short preset links
- `src/download-permission.cjs` requests preset package download permission
- `src/unpack-package.cjs` unpacks the preset ZIP package
- `src/preset.cjs` assembles scene XML and the media list
- `src/media.cjs` serves one media file from the package
- `server.cjs` runs this addon standalone if desired, on port
  `PRESET_LINK_PORT` (default 3210)
