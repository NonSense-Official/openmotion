# @motioncraft/format

Native MotionCraft project format, easing, and geometry helpers.

## Native project document

Projects are stored as versioned JSON (`project.json`):

```json
{
  "format": "motioncraft-project",
  "version": 1,
  "title": "Untitled",
  "canvas": {
    "width": 1080,
    "height": 1920,
    "exportWidth": 1080,
    "exportHeight": 1920,
    "background": [0, 0, 0, 1]
  },
  "timeline": { "durationMs": 10000, "framesPerSecond": 30, "bookmarks": [] },
  "media": [
    { "uri": "motioncraft-media:photo.png", "mimeType": "image/png",
      "fileName": "photo.png", "title": "photo.png", "durationMs": 0,
      "width": 0, "height": 0, "orientation": 0 }
  ],
  "audio": [],
  "layers": []
}
```

Each layer has a `kind` (`shape`, `text`, `group`, `composition`, `null`,
`camera`, `audio`, `drawing`), timing (`startMs`, `endMs`, trim, `parentId`),
`fill`, `shape` (native shape id such as `motioncraft.shape.rectangle`), `text`,
`transform` channels, `gain`, `camera`, `border`, `shadow`, `path`,
`pathStroke`, `strokes`, attached `effects` (semantic native ids such as
`motioncraft.effect.gaussian-blur` with label-synced property keys), nested `children`
(groups) and a nested `composition` document. An animated channel is
`{ "value": [...], "keyframes": [{ "time": 0.5, "value": [...], "easing": "bezier 0.42 0 0.58 1" }] }`
with keyframe time normalized to the layer span. Native easing names:
`bezier`, `spring`, `spring-reverse`, `cycle`, `bounce`, `steps`,
`spring-steps`, `noise`, `linear`.

Conversion between the document and the editor runtime scene lives in
`src/core/native/native-project.js` (`sceneToNativeProject`,
`sceneFromNativeProject`, `blankNativeProject`).

## External presets

The core knows nothing about external preset schemas: it only opens
native documents. External preset files and links are translated by
the bundled support addons in `addon/preset/` (Preset Support for
files, the shared-link support addon for links), which return native
documents through the generic addon import contract in
`src/core/native/addon-import-client.js`. Projects saved before the
native format open through the installed Preset Support addon and are
stored natively on the next save.
