# @motioncraft/format

Native MotionCraft project format, the isolated external-project import
translator, easing, and geometry helpers.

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
`fill`, `shape` (native shape id `motioncraft.shape.01`..`20`), `text`,
`transform` channels, `gain`, `camera`, `border`, `shadow`, `path`,
`pathStroke`, `strokes`, attached `effects` (native ids
`motioncraft.effect.001`..`315` with named properties), nested `children`
(groups) and a nested `composition` document. An animated channel is
`{ "value": [...], "keyframes": [{ "time": 0.5, "value": [...], "easing": "bezier 0.42 0 0.58 1" }] }`
with keyframe time normalized to the layer span. Native easing names:
`bezier`, `spring`, `spring-reverse`, `cycle`, `bounce`, `steps`,
`spring-steps`, `noise`, `linear`.

Conversion between the document and the editor runtime scene lives in
`src/core/native/native-project.js` (`sceneToNativeProject`,
`sceneFromNativeProject`, `blankNativeProject`).

## External project import

`src/core/native/external-project-import.js` is the only module that knows
the external project XML schema. It translates an external project (file,
link, Drive, or addon handler result) once into the native document,
mapping external effect and shape ids to the numbered native ids, external
media URIs to `motioncraft-media:` URIs, and external easing names to the
native names above. `sceneFromImportedText` accepts either a native
document or external XML, so projects saved before the native format still
open and are stored natively on the next save.
