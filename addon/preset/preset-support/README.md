# Preset Support (bundled addon)

This addon ships with the MotionCraft repository in
`addon/preset/preset-support/`. MotionCraft itself only opens native
project documents; this support addon translates external preset XML
files into native projects so shared presets keep opening.

## Usage

Zip this folder (or use the ready `preset-support.zip`) and install it
with the **Install addon (.zip)** button on the MotionCraft home page.
An **Import preset file** button appears; pick an external preset
`.xml` file and it opens in the editor and saves back in the native
format. Projects saved before the native format also open through this
addon, without their stored files being changed. Remove the addon and
the button disappears again.

## Contents

- `manifest.json` registers the import-file capability with the UI
- `handler.cjs` entry point called by the MotionCraft server
- `src/translate.cjs` external preset XML to native document translator
- `src/id-map.cjs` external effect/shape/parameter name tables

## Trademark notice

Alight Motion is a trademark of its respective owner. The name is used here only to identify file-format compatibility. This project is not affiliated with, endorsed by, or sponsored by Alight Motion.
