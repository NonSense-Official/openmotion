import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  sceneToNativeProject,
  sceneFromNativeProject,
  blankNativeProject,
  sceneFromProjectText,
  parseNativeProjectText,
  parsePackageMediaAssets,
} from '../src/core/native/native-project.js';
import {
  parseShapeXml,
  compileShapeScript,
  evaluateShapeParams,
} from '../src/core/scene/scene-shape.js';

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

function assertRoundtrip(document) {
  const clone = () => JSON.parse(JSON.stringify(document));
  const asJson = (value) => JSON.parse(JSON.stringify(value));
  assert.deepEqual(asJson(sceneToNativeProject(sceneFromNativeProject(clone()))), document);
  const reparsed = sceneFromProjectText(JSON.stringify(clone()), 'roundtrip.json');
  assert.deepEqual(asJson(sceneToNativeProject(reparsed)), document);
}

test('blank native project roundtrips', () => {
  const document = blankNativeProject({
    name: 'Blank', width: 720, height: 1280, fps: 30,
    durationMs: 5000, backgroundHex: '00000000',
  });
  assert.equal(document.format, 'motioncraft-project');
  assert.equal(document.version, 2);
  assert.equal(document.canvas.background[3], 0);
  assertRoundtrip(document);
});

test('core rejects external preset XML without the support addon', () => {
  const external = '<scene title="Preset" width="720" height="1280"></scene>';
  assert.equal(parseNativeProjectText(external), null);
  assert.throws(
    () => sceneFromProjectText(external, 'preset.xml'),
    /preset support addon/,
  );
});

test('bundled preset project is native and roundtrips identically', () => {
  const samplePath = path.join(repoRoot, 'assets', 'preset', 'TestVideo.json');
  const document = JSON.parse(fs.readFileSync(samplePath, 'utf8'));
  assert.equal(document.format, 'motioncraft-project');
  assert.ok(document.layers.length > 0);
  const effectIds = [];
  const walk = (layers) => layers.forEach((layer) => {
    effectIds.push(...(layer.effects || []).map((effect) => effect.id));
    walk(layer.children || []);
    if (layer.composition) walk(layer.composition.layers);
  });
  walk(document.layers);
  for (const id of effectIds) {
    assert.match(id, /^motioncraft\.effect\.[a-z][a-z0-9-]*$/);
  }
  // The bundled document is version 1: keyframe times are normalized
  // and media durations are microseconds. Loading migrates both, and
  // the migrated version 2 document then roundtrips identically.
  const migrated = JSON.parse(JSON.stringify(
    sceneToNativeProject(sceneFromNativeProject(JSON.parse(JSON.stringify(document)))),
  ));
  assert.equal(migrated.version, 2);
  assert.equal(migrated.media[0].durationMs, document.media[0].durationMs / 1000);
  assertRoundtrip(migrated);
});

test('package envelope opens as its native project', () => {
  const document = blankNativeProject({ name: 'Wrapped' });
  const envelope = JSON.stringify({
    name: 'Wrapped', isTemplate: false, project: document, media: [],
  });
  assert.deepEqual(parseNativeProjectText(envelope), document);
  // Older packages carry no media bytes.
  assert.deepEqual(parsePackageMediaAssets(envelope), []);
});

test('package envelope exposes bundled media assets', () => {
  const document = blankNativeProject({ name: 'Bundled' });
  const asset = {
    uri: 'motioncraft-media:photo.png',
    name: 'photo.png',
    mimeType: 'image/png',
    dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  };
  const envelope = JSON.stringify({
    name: 'Bundled',
    isTemplate: false,
    project: document,
    media: [],
    mediaAssets: [asset, { name: 'broken.png', dataUrl: 'https://example.invalid/x.png' }],
  });
  assert.deepEqual(parsePackageMediaAssets(envelope), [asset]);
  assert.deepEqual(parsePackageMediaAssets(JSON.stringify(document)), []);
});

test('built-in shape definitions parse, compile, and outline', (t) => {
  const shapesDir = path.join(repoRoot, 'packages', 'effects', 'data', 'shapes');
  if (!fs.existsSync(shapesDir)) return t.skip('shape data not present');
  const files = fs.readdirSync(shapesDir).filter((name) => name.endsWith('.xml')).sort();
  assert.equal(files.length, 20);
  for (const file of files) {
    const definition = parseShapeXml(fs.readFileSync(path.join(shapesDir, file), 'utf8'), file);
    assert.match(definition.id, /^motioncraft\.shape\.[a-z][a-z0-9-]*$/);
    const compiled = compileShapeScript(definition);
    assert.equal(typeof compiled.buildOutline, 'function');
    assert.equal(typeof compiled.buildAnchors, 'function');
    const values = evaluateShapeParams(compiled, { shapeProps: {} }, 0);
    assert.ok(compiled.buildOutline(values).length > 0, file);
    assert.ok(Object.keys(compiled.buildAnchors(values)).length > 0, file);
  }
});

test('effect and shape indexes cover every definition file', () => {
  const dataDir = path.join(repoRoot, 'packages', 'effects', 'data');
  const effectIndex = JSON.parse(fs.readFileSync(path.join(dataDir, 'effect-index.json'), 'utf8'));
  const shapeIndex = JSON.parse(fs.readFileSync(path.join(dataDir, 'shape-index.json'), 'utf8'));
  assert.equal(Object.keys(effectIndex).length, 315);
  assert.equal(Object.keys(shapeIndex).length, 20);
  for (const [id, file] of Object.entries(effectIndex)) {
    assert.match(id, /^motioncraft\.effect\.[a-z][a-z0-9-]*$/);
    assert.ok(fs.existsSync(path.join(dataDir, 'effects', file)), file);
  }
  for (const [id, file] of Object.entries(shapeIndex)) {
    assert.match(id, /^motioncraft\.shape\.[a-z][a-z0-9-]*$/);
    assert.ok(fs.existsSync(path.join(dataDir, 'shapes', file)), file);
  }
});
