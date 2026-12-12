import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const {
  importExternalProject,
  mapExternalEffectId,
  mapExternalShapeId,
  mapExternalSettingKey,
} = require('../src/translate.cjs');

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

const fixture = `<scene title="Fixture" width="720" height="1280" bgcolor="#ff102030" totalTime="8000" fps="30">
  <media uri="amproj:photo.png" type="image/png" filename="photo.png" title="photo.png" duration="0" width="100" height="80" orientation="0" />
  <shape id="shape1" label="Box" startTime="0" endTime="8000" fillType="color" s=".rect">
    <property name="size" type="vec2" value="100,100" />
    <property name="highLimit" type="float" value="9" />
    <fillColor value="#ff3366ff" />
    <transform>
      <location value="360,640,0"><kf t="0" v="360,640,0" /><kf t="1" v="360,320,0" e="cubicBezier 0.42 0 0.58 1" /></location>
      <scale value="1,1" /><rotation value="0" /><opacity value="1" />
    </transform>
    <effect id="com.alightcreative.effects.spin" locallyApplied="true">
      <property name="angle" type="float" value="45" />
      <property name="lowLimit" type="float" value="1" />
    </effect>
  </shape>
</scene>`;

test('external preset translates to a native document with semantic ids', () => {
  const document = importExternalProject(fixture, 'fixture.xml');
  assert.equal(document.format, 'motioncraft-project');
  assert.equal(document.version, 2);
  assert.equal(document.canvas.width, 720);
  assert.deepEqual(document.canvas.background, [0x10 / 255, 0x20 / 255, 0x30 / 255, 1]);
  assert.equal(document.media[0].uri, 'motioncraft-media:photo.png');
  const layer = document.layers[0];
  assert.equal(layer.shape.type, 'motioncraft.shape.rectangle');
  assert.equal(layer.shape.properties.dimensions.channel.value[0], 100);
  assert.equal(layer.shape.properties.upperLimit.channel.value[0], 9);
  assert.match(layer.effects[0].id, /^motioncraft\.effect\.[a-z][a-z0-9-]*$/);
  assert.equal(layer.effects[0].applyLocally, true);
  assert.equal(layer.effects[0].properties[1].id, 'lowerLimit');
  assert.equal(layer.transform.position.keyframes[1].easing, 'bezier 0.42 0 0.58 1');
  // External keyframe t is a fraction of the 8s layer span; native time
  // is layer-relative seconds.
  assert.deepEqual(
    layer.transform.position.keyframes.map((frame) => frame.time),
    [0, 8],
  );
});

test('identifier and key mapping', () => {
  assert.equal(mapExternalShapeId('.rect'), 'motioncraft.shape.rectangle');
  assert.equal(mapExternalShapeId('motioncraft.shape.13'), 'motioncraft.shape.rectangle');
  assert.equal(mapExternalEffectId('motioncraft.effect.001'), 'motioncraft.effect.panorama-reorientation');
  assert.equal(mapExternalSettingKey('highLimit'), 'upperLimit');
  assert.equal(mapExternalSettingKey('overlaycolor', 'motioncraft.effect.vignette-frame'), 'overlayColor');
  assert.equal(mapExternalSettingKey('inputImg', 'motioncraft.effect.studio-colour-key'), 'sourceLayer');
});

test('bundled preset source translates with no unknown effects', () => {
  const samplePath = path.join(repoRoot, 'assets', 'preset', 'TestVideo.json');
  const document = JSON.parse(fs.readFileSync(samplePath, 'utf8'));
  const ids = [];
  const walk = (layers) => layers.forEach((layer) => {
    ids.push(...(layer.effects || []).map((effect) => effect.id));
    walk(layer.children || []);
    if (layer.composition) walk(layer.composition.layers);
  });
  walk(document.layers);
  assert.ok(ids.every((id) => !id.includes('unknown')));
});
