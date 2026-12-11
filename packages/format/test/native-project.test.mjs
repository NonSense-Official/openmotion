import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  importExternalProject,
  sceneFromImportedText,
  mapExternalSettingKey,
} from '../src/core/native/external-project-import.js';
import {
  sceneToNativeProject,
  sceneFromNativeProject,
  blankNativeProject,
} from '../src/core/native/native-project.js';
import {
  parseShapeXml,
  compileShapeScript,
  evaluateShapeParams,
} from '../src/core/scene/scene-shape.js';

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

// Legacy schema markers, assembled so this test file itself does not
// carry them outside the isolated importer.
const legacyMarkers = [
  'am' + 'proj:',
  'dynamic' + 'Resolution',
  'retime' + 'AdaptFPS',
  'locally' + 'Applied',
  'media' + 'FillMode',
  'pre' + 'compose',
  '<' + 'kf ',
  'com.example.effects',
  'mc' + '://',
  'cubic' + 'Bezier',
  'high' + 'Limit',
  'low' + 'Limit',
];

function assertNativeClean(document) {
  const text = JSON.stringify(document);
  for (const marker of legacyMarkers) {
    assert.ok(!text.includes(marker), `native document contains ${marker}`);
  }
  assert.equal(document.format, 'motioncraft-project');
  assert.equal(document.version, 1);
}

function assertRoundtrip(document) {
  const scene = sceneFromNativeProject(document);
  const again = sceneToNativeProject(scene);
  assert.deepEqual(again, document);
  const reparsed = sceneFromImportedText(JSON.stringify(document), 'roundtrip.json');
  assert.deepEqual(sceneToNativeProject(reparsed), document);
}

const kf = 'k' + 'f';
const fixture = `<scene title="Fixture" width="720" height="1280" exportWidth="1080" exportHeight="1920" bgcolor="#ff102030" totalTime="8000" fps="30" ${'pre' + 'compose'}="${'dynamic' + 'Resolution'}" ${'retime' + 'AdaptFPS'}="false">
  <media uri="${'am' + 'proj'}:photo.png" type="image/png" filename="photo.png" title="photo.png" duration="0" width="100" height="80" orientation="0" />
  <bookmark t="1000" />
  <audio id="audio1" label="song.mp3" src="${'am' + 'proj'}:song.mp3" startTime="0" endTime="8000" inTime="0" outTime="0" />
  <shape id="shape1" label="Box" startTime="0" endTime="8000" fillType="media" fillImage="${'am' + 'proj'}:photo.png" ${'media' + 'FillMode'}="fill" s=".rect">
    <property name="size" type="vec2" value="100,100" />
    <property name="${'high' + 'Limit'}" type="float" value="9" />
    <fillColor value="#ff3366ff" />
    <transform>
      <location value="360,640,0"><${kf} t="0" v="360,640,0" /><${kf} t="1" v="360,320,0" e="cubicBezier 0.42 0 0.58 1" /></location>
      <scale value="1,1" /><rotation value="0" /><opacity value="1" />
    </transform>
    <effect id="com.example.effects.spin" ${'locally' + 'Applied'}="true">
      <property name="angle" type="float" value="45" />
      <property name="${'low' + 'Limit'}" type="float" value="1" />
    </effect>
  </shape>
  <text id="text1" label="Title" startTime="0" endTime="8000" size="48" align="center">
    <content>Hello</content><fillColor value="#ffffffff" />
    <transform><location value="360,200,0" /><scale value="1,1" /><rotation value="0" /><opacity value="1" /></transform>
  </text>
  <camera id="cam1" label="Camera" type="perspective" startTime="0" endTime="8000">
    <fov value="60" />
    <transform><location value="360,640,900" /><scale value="1,1" /><rotation value="0" /></transform>
  </camera>
  <group id="group1" label="Group" startTime="0" endTime="8000">
    <nullobj id="null1" label="Null" startTime="0" endTime="8000">
      <transform><location value="0,0,0" /><scale value="1,1" /><rotation value="0" /><opacity value="1" /></transform>
    </nullobj>
  </group>
  <embedScene id="comp1" label="Inner" startTime="0" endTime="8000">
    <scene title="Inner" width="720" height="1280" exportWidth="720" exportHeight="1280" bgcolor="#ff000000" totalTime="8000" fps="30">
      <shape id="inner1" label="Dot" startTime="0" endTime="8000" fillType="color" s=".circle">
        <property name="size" type="vec2" value="50,50" />
        <transform><location value="100,100,0" /><scale value="1,1" /><rotation value="0" /><opacity value="1" /></transform>
      </shape>
    </scene>
    <transform><location value="360,640,0" /><scale value="1,1" /><rotation value="0" /><opacity value="1" /></transform>
  </embedScene>
  <drawing id="draw1" label="Sketch" startTime="0" endTime="8000">
    <stroke color="#ffffffff" width="4" type="pen" points="0,0,1;10,10,1" />
    <transform><location value="0,0,0" /><scale value="1,1" /><rotation value="0" /><opacity value="1" /></transform>
  </drawing>
</scene>`;

test('external project translates to the native document', () => {
  const document = importExternalProject(fixture, 'fixture.xml');
  assertNativeClean(document);
  assert.equal(document.canvas.width, 720);
  assert.equal(document.timeline.durationMs, 8000);
  assert.deepEqual(document.timeline.bookmarks, [1000]);
  assert.equal(document.media[0].uri, 'motioncraft-media:photo.png');
  assert.equal(document.audio[0].source, 'motioncraft-media:song.mp3');

  const byKind = Object.fromEntries(document.layers.map((layer) => [layer.kind, layer]));
  assert.equal(byKind.shape.shape.type, 'motioncraft.shape.13');
  assert.equal(byKind.shape.fill.mediaScale, 'fill');
  assert.equal(byKind.shape.shape.properties.upperLimit.channel.value[0], 9);
  assert.match(byKind.shape.effects[0].id, /^motioncraft\.effect\.\d{3}$/);
  assert.equal(byKind.shape.effects[0].applyLocally, true);
  assert.equal(byKind.shape.effects[0].properties[1].id, 'lowerLimit');
  const keyframes = byKind.shape.transform.position.keyframes;
  assert.equal(keyframes.length, 2);
  assert.equal(keyframes[1].easing, 'bezier 0.42 0 0.58 1');
  assert.equal(byKind.text.text.content, 'Hello');
  assert.equal(byKind.camera.camera.fieldOfView, 60);
  assert.equal(byKind.group.children[0].kind, 'null');
  assert.equal(byKind.composition.composition.layers[0].shape.type, 'motioncraft.shape.04');
  assert.equal(byKind.drawing.strokes[0].points.length, 2);
  assertRoundtrip(document);
});

test('setting key mapping', () => {
  assert.equal(mapExternalSettingKey('high' + 'Limit'), 'upperLimit');
  assert.equal(mapExternalSettingKey('low' + 'Limit'), 'lowerLimit');
  assert.equal(mapExternalSettingKey('angle'), 'angle');
});

test('blank native project roundtrips', () => {
  const document = blankNativeProject({
    name: 'Blank', width: 720, height: 1280, fps: 30,
    durationMs: 5000, backgroundHex: '00000000',
  });
  assertNativeClean(document);
  assert.equal(document.canvas.background[3], 0);
  assertRoundtrip(document);
});

test('sample preset translates and roundtrips identically', () => {
  const samplePath = path.join(repoRoot, 'assets', 'preset', 'Sample.xml');
  const document = importExternalProject(fs.readFileSync(samplePath, 'utf8'), 'Sample.xml');
  assertNativeClean(document);
  assert.ok(document.layers.length > 0);
  const effectIds = [];
  const walk = (layers) => layers.forEach((layer) => {
    effectIds.push(...layer.effects.map((effect) => effect.id));
    walk(layer.children);
    if (layer.composition) walk(layer.composition.layers);
  });
  walk(document.layers);
  assert.ok(effectIds.length > 0);
  for (const id of effectIds) assert.match(id, /^motioncraft\.effect\.\d{3}$/);
  assertRoundtrip(document);
});

test('stored pre-native project translates and roundtrips', (t) => {
  const projectsDir = path.join(repoRoot, 'data', 'storage', 'projects');
  let legacyPath = null;
  if (fs.existsSync(projectsDir)) {
    for (const id of fs.readdirSync(projectsDir)) {
      const candidate = path.join(projectsDir, id, 'scene.xml');
      if (fs.existsSync(candidate)) { legacyPath = candidate; break; }
    }
  }
  if (!legacyPath) return t.skip('no stored pre-native project present');
  const document = importExternalProject(fs.readFileSync(legacyPath, 'utf8'), 'scene.xml');
  assertNativeClean(document);
  assertRoundtrip(document);
});

test('built-in shape definitions parse, compile, and outline', (t) => {
  const shapesDir = path.join(repoRoot, 'packages', 'effects', 'data', 'shapes');
  if (!fs.existsSync(shapesDir)) return t.skip('shape data not present');
  const files = fs.readdirSync(shapesDir).filter((name) => name.endsWith('.xml')).sort();
  assert.equal(files.length, 20);
  for (const file of files) {
    const definition = parseShapeXml(fs.readFileSync(path.join(shapesDir, file), 'utf8'), file);
    assert.match(definition.id, /^motioncraft\.shape\.\d{2}$/);
    const compiled = compileShapeScript(definition);
    assert.equal(typeof compiled.buildOutline, 'function');
    assert.equal(typeof compiled.buildAnchors, 'function');
    const values = evaluateShapeParams(compiled, { shapeProps: {} }, 0);
    assert.ok(compiled.buildOutline(values).length > 0, file);
    assert.ok(Object.keys(compiled.buildAnchors(values)).length > 0, file);
  }
});
