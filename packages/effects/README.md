# @motioncraft/effects

WebGL effect engine, shaders, scripts, catalog, and effect/shape XML data.

## Definition format

Effect definitions live in `data/effects/effect-001.xml` through
`effect-315.xml` with identifiers `motioncraft.effect.001` through
`motioncraft.effect.315`; shapes live in `data/shapes/shape-01.xml`
through `shape-20.xml` with identifiers `motioncraft.shape.01` through
`motioncraft.shape.20`. Numbering follows the codepoint sort order of
the previous file names.

A definition root is `effectDefinition` or `shapeDefinition`. Settings
are declared inside `settings` with control kinds `numeric`, `range`,
`toggle`, `color`, `vector2`, `vector3`, `choice` (with `option`
children), `media`, `rotation`, and `color-wheel`, plus `group` and
`note` entries. Setting attributes use `key`, `label`, `value`,
`minimum`, `maximum`, `increment`, `marks`, `snapPoints`, `valueKind`,
`initiallyEnabled`, and `activates`. Shape drag points are `anchor`
elements. Render steps are `renderPasses`/`renderPass`, shader code is
`program`, and script code is `behavior`.

Scripts define `evaluateFrame(frame, layer, settings)` for effects and
`buildOutline(settings)` / `buildAnchors(settings)` for shapes. The
host object passed to effect scripts is `motioncraftScript`.

Shader code uses the descriptive uniforms and helpers declared in
`src/shader/shader-types.js` and `src/shader/shader-preamble.js`
(for example `layerSizePixels`, `screenUv`, `layerUv`, `passNumber`,
`timeSeconds`, and `sampleTexture`). A media setting named `inputImg`
is sampled as `sampleTexture(inputImg.image, screenUv)` and its size
is `inputImg.dimensions`.

Catalog data (`effects-catalog.json`, `effect-index.json`,
`shape-catalog.json`, `shape-index.json`, `effect-categories.json`)
uses the same identifiers and file names. Catalog settings use `key`,
`kind`, `valueKind`, `label`, `value`, `minimum`, `maximum`,
`increment`, `percentage`, `degrees`, and `options` where applicable.
Effect thumbnails are `./effect-thumb/thumb-001.webp` through
`thumb-086.webp` in codepoint order of the previous thumbnail names,
with `./icons/icon-066.svg` as the fallback image.
