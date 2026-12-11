# Support Alight Link (bundled addon)

This addon ships with the MotionCraft repository in
`addon/preset/alightlink/`. It opens shared preset links, including
alight.link, by downloading the preset package and translating its XML
into a MotionCraft native project inside the addon. The editor itself
only opens native documents.

## Usage

Zip this folder (or use the ready `supportalightlink.zip`) and install
it with the **Install addon (.zip)** button on the MotionCraft home
page. The alight.link import box appears on the home page
automatically. Remove the addon and the box disappears again.

## Contents

- `manifest.json` registers the import-link capability with the UI
- `handler.cjs` entry point called by the MotionCraft server
- `src/redirect.cjs` resolves short preset links
- `src/download-permission.cjs` requests preset package download permission
- `src/unpack-package.cjs` unpacks the preset ZIP package
- `src/preset.cjs` assembles the native document and the media list
- `src/translate.cjs` external preset XML to native document translator
- `src/id-map.cjs` external effect/shape/parameter name tables
- `src/media.cjs` serves one media file from the package
- `server.cjs` runs this addon standalone if desired, on port
  `PRESET_LINK_PORT` (default 3210)
