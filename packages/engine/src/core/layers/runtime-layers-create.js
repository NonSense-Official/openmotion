import { sharedRuntimeState as runtime } from '../state/runtime-shared.js';
import {
  parseSceneElement as readSceneNode,
  parseLayerElement as readLayerNode,
} from '../geometry/geometry.js';
import { MC_SHAPES as shapeLabels } from '../../catalog/shapes/shapes-catalog.js';

export function initRuntimeLayersCreate(ctx) {
  const commitEdit = (...args) => ctx.commitEdit(...args);

  function shortLayerId() {
    return 'layer_' + Math.random().toString(36).slice(2, 9);
  }

  function sceneContext() {
    return typeof runtime.currentSceneContext === 'function' ? runtime.currentSceneContext() : null;
  }

  function currentSceneDimensions() {
    const context = sceneContext();
    const scene = (context && context.scene) || null;
    const root = runtime.activeScene;
    return {
      width: Math.round((scene && scene.width) || (root && root.width) || 1080),
      height: Math.round((scene && scene.height) || (root && root.height) || 1920),
      totalTimeMs: Math.round((scene && scene.totalTime) || (root && root.totalTime) || 10000),
      fps: Math.round((scene && scene.fps) || (root && root.fps) || 30),
    };
  }

  function layersInCurrentScene() {
    const context = sceneContext();
    if (context && context.scene && Array.isArray(context.scene.layers)) {
      return context.scene.layers;
    }
    return runtime.activeScene ? runtime.activeScene.layers : [];
  }

  function sceneInCurrentContext() {
    const context = sceneContext();
    return context && context.scene && Array.isArray(context.scene.layers)
      ? context.scene
      : runtime.activeScene;
  }

  async function refreshMediaKeepingGroup() {
    const savedGroupStack = runtime.groupStack.slice();
    const savedHiddenIds = new Set(runtime.expandedGroupKeys);
    await runtime.prepareScene();
    if (savedGroupStack.length) {
      runtime.groupStack = savedGroupStack;
      runtime.expandedGroupKeys = savedHiddenIds;
      runtime.rerenderTimeline();
    }
  }

  function walkSceneTree(scene, visit) {
    if (!scene) return;
    visit(scene);
    (scene.layers || []).forEach((layer) => {
      if (layer.scene) walkSceneTree(layer.scene, visit);
      (layer.children || []).forEach((child) => {
        if (child.scene) walkSceneTree(child.scene, visit);
      });
    });
  }

  function centeredTransformMarkup(centerX, centerY, scale) {
    return (
      '<transform><location value="' + centerX + ',' + centerY + ',0" />' +
      '<scale value="' + scale + ',' + scale + '" />' +
      '<rotation value="0" /><opacity value="1" /></transform>'
    );
  }

  function layerFromMarkup(markup) {
    try {
      const parsed = new DOMParser().parseFromString(markup, 'text/xml');
      if (!parsed.documentElement || parsed.querySelector('parsererror')) return null;
      return readLayerNode(parsed.documentElement);
    } catch {
      return null;
    }
  }

  async function appendLayerToScene(layer, label) {
    if (!runtime.activeScene) return runtime.appendLogMessage('[EDIT] no project yet');
    if (!layer) return runtime.appendLogMessage('[EDIT] failed to create layer');
    const snapshot = runtime.sceneSnapshot();
    layersInCurrentScene().push(layer);
    commitEdit(snapshot);
    runtime.appendLogMessage(
      '[EDIT] Add layer "' +
        (layer.label || label || layer.id) +
        '"' +
        (runtime.groupStack.length ? ' (inside group)' : ''),
    );
    await refreshMediaKeepingGroup();
    return layer;
  }

  function sceneCenter(dimensions) {
    return centeredTransformMarkup(Math.round(dimensions.width / 2), Math.round(dimensions.height / 2), 1);
  }

  function addShapeLayer(shapeKey) {
    const dimensions = currentSceneDimensions();
    const side = Math.round(Math.min(dimensions.width, dimensions.height) * 0.6);
    const label = shapeLabels[shapeKey] || shapeKey;
    const markup =
      '<shape id="' + shortLayerId() + '" label="' + label +
      '" startTime="0" endTime="' + dimensions.totalTimeMs +
      '" fillType="color" s="' + shapeKey + '">' +
      '<property name="size" type="vec2" value="' + side + ',' + side + '" />' +
      '<fillColor value="#ff3366ff" />' + sceneCenter(dimensions) + '</shape>';
    return appendLayerToScene(layerFromMarkup(markup), label);
  }

  function addTextLayer() {
    const dimensions = currentSceneDimensions();
    const fontSize = Math.round(Math.min(dimensions.width, dimensions.height) * 0.12);
    const markup =
      '<text id="' + shortLayerId() + '" label="Text" startTime="0" endTime="' +
      dimensions.totalTimeMs + '" size="' + fontSize + '" align="center">' +
      '<content>Text</content><fillColor value="#ffffffff" />' +
      sceneCenter(dimensions) + '</text>';
    return appendLayerToScene(layerFromMarkup(markup), 'Text');
  }

  function addSimpleLayer(tagName, label, innerMarkup) {
    const dimensions = currentSceneDimensions();
    const markup =
      '<' + tagName + ' id="' + shortLayerId() + '" label="' + label +
      '" startTime="0" endTime="' + dimensions.totalTimeMs + '">' +
      (innerMarkup || '') + sceneCenter(dimensions) + '</' + tagName + '>';
    return appendLayerToScene(layerFromMarkup(markup), label);
  }

  function addCameraLayer() {
    const dimensions = currentSceneDimensions();
    const fieldOfView = 60;
    const workHeight =
      runtime.renderEngine && runtime.renderEngine.workHeight
        ? runtime.renderEngine.workHeight
        : dimensions.height;
    const heightRatio = workHeight / dimensions.height;
    const depth = +(workHeight / (2 * Math.tan((fieldOfView * Math.PI) / 360))).toFixed(2);
    const centerX = +((dimensions.width / 2) * heightRatio).toFixed(2);
    const centerY = +((dimensions.height / 2) * heightRatio).toFixed(2);
    const markup =
      '<camera id="' + shortLayerId() + '" label="Camera" type="perspective" startTime="0" endTime="' +
      dimensions.totalTimeMs + '"><fov value="' + fieldOfView + '" />' +
      '<transform><location value="' + centerX + ',' + centerY + ',' + depth + '" />' +
      '<scale value="1,1" /><rotation value="0" /></transform>' +
      '<focus-blur enabled="false"><distance value="' + depth + '" />' +
      '<depth-of-field value="100" /><strength value="0.5" /></focus-blur>' +
      '<fog enabled="false"><color value="#ffffffff" /><near-z value="0" />' +
      '<far-z value="' + Math.round(depth * 1.5) + '" /></fog></camera>';

    const layer = layerFromMarkup(markup);
    if (!layer) return appendLayerToScene(layer, 'Camera');
    const fallbackDepth = parseFloat(depth) || 500;
    layer.fillType = 'none';
    layer.opaque = false;
    layer.cameraType = 'perspective';
    layer.fov = 60;
    layer.cameraZoom = fallbackDepth;
    layer.focusBlur = {
      enabled: false,
      distance: fallbackDepth,
      depthOfField: 100,
      strength: 0.5,
    };
    layer.fog = {
      enabled: false,
      color: [1, 1, 1, 1],
      nearZ: 0,
      farZ: Math.round(fallbackDepth * 1.5),
    };
    return appendLayerToScene(layer, 'Camera');
  }

  function addNullLayer() {
    return addSimpleLayer('nullobj', 'Null Object');
  }

  function addGroupLayer() {
    const dimensions = currentSceneDimensions();
    const innerScene =
      '<scene title="Group" width="' + dimensions.width + '" height="' + dimensions.height +
      '" exportWidth="' + dimensions.width + '" exportHeight="' + dimensions.height +
      '" precompose="dynamicResolution" bgcolor="#ff000000" totalTime="' +
      dimensions.totalTimeMs + '" fps="' + dimensions.fps + '"></scene>';
    return addSimpleLayer('embedScene', 'Group', innerScene);
  }

  async function addMediaFileLayer(file) {
    if (!runtime.activeScene) return;
    const dimensions = currentSceneDimensions();
    const videoFile = /^video\//.test(file.type || '');
    const mediaUri = 'mc:user:' + Date.now() + ':' + Math.floor(Math.random() * 1e5);
    const uploaded = await runtime.uploadProjectFile(file);
    const sourceUrl = uploaded ? uploaded.url : URL.createObjectURL(file);
    if (uploaded) {
      runtime.uploadedFiles.push({
        uri: mediaUri,
        name: file.name,
        file: uploaded.name,
        url: uploaded.url,
      });
    }

    runtime.mediaByName.set(file.name, { name: file.name, src: sourceUrl });
    runtime.sampleEntries.push(runtime.mediaByName.get(file.name));
    if (!runtime.sampleNames.includes(file.name)) runtime.sampleNames.push(file.name);
    runtime.mediaChoiceByUri.set(mediaUri, file.name);
    runtime.activeScene.media.push({
      uri: mediaUri,
      type: file.type || 'image/png',
      filename: file.name,
      title: file.name,
      duration: 0,
      width: 0,
      height: 0,
      orientation: 0,
    });

    const side = Math.round(Math.min(dimensions.width, dimensions.height) * 0.7);
    const markup =
      '<shape id="' + shortLayerId() + '" label="' + file.name +
      '" startTime="0" endTime="' + dimensions.totalTimeMs +
      '" fillType="media" fillImage="' + mediaUri +
      '" mediaFillMode="' + (videoFile ? 'fit' : 'fill') + '" s=".rect">' +
      '<property name="size" type="vec2" value="' + side + ',' + side + '" />' +
      sceneCenter(dimensions) + '</shape>';
    const layer = layerFromMarkup(markup);
    if (!layer) return runtime.appendLogMessage('[EDIT] failed to create layer media');
    try {
      await runtime.waitMediaReady(file.name);
    } catch {}
    await appendLayerToScene(layer, file.name);
  }

  async function addAudioFileLayer(file) {
    if (!runtime.activeScene) return;
    const dimensions = currentSceneDimensions();
    const sourceUrl = URL.createObjectURL(file);
    const layer = layerFromMarkup(
      '<audio id="' + shortLayerId() + '" label="' + file.name +
        '" startTime="0" endTime="' + dimensions.totalTimeMs + '" src="' + sourceUrl + '" />',
    );
    if (!layer) return runtime.appendLogMessage('[EDIT] failed to add audio');

    const scene = sceneInCurrentContext();
    if (!Array.isArray(scene.audio)) scene.audio = [];
    const snapshot = runtime.sceneSnapshot();
    const audioEntry = {
      id: layer.id,
      label: file.name,
      src: sourceUrl,
      startTime: 0,
      endTime: dimensions.totalTimeMs,
      inTime: 0,
      outTime: 0,
    };
    layersInCurrentScene().push(layer);
    scene.audio.push(audioEntry);
    if (scene !== runtime.activeScene) runtime.activeScene.audio.push({ ...audioEntry });
    commitEdit(snapshot);
    runtime.appendLogMessage(
      '[EDIT] Add audio "' + file.name + '"' +
        (runtime.groupStack.length ? ' (inside group)' : ''),
    );
    await refreshMediaKeepingGroup();

    runtime
      .uploadProjectFile(file)
      .then((uploaded) => {
        if (!uploaded) return;
        runtime.uploadedFiles.push({
          kind: 'audio',
          layerId: layer.id,
          name: file.name,
          file: uploaded.name,
          url: uploaded.url,
        });
        walkSceneTree(runtime.activeScene, (visitedScene) => {
          (visitedScene.layers || []).forEach((candidate) => {
            if (candidate.id === layer.id) candidate.src = uploaded.url;
          });
          (visitedScene.audio || []).forEach((entry) => {
            if (entry.id === layer.id) entry.src = uploaded.url;
          });
        });
        runtime.scheduleProjectSave();
      })
      .catch(() => {});
  }

  async function addElementFileLayer(file) {
    try {
      const markup = await file.text();
      const parsed = new DOMParser().parseFromString(markup, 'text/xml');
      if (!parsed.documentElement || parsed.querySelector('parsererror')) {
        throw new Error('Invalid XML');
      }
      const importedScene = readSceneNode(parsed.documentElement);
      const dimensions = currentSceneDimensions();
      const wrapper = layerFromMarkup(
        '<embedScene id="' + shortLayerId() + '" label="' +
          (importedScene.title || file.name) +
          '" startTime="0" endTime="' + dimensions.totalTimeMs + '">' +
          sceneCenter(dimensions) + '</embedScene>',
      );
      if (!wrapper) throw new Error('failed to load element');
      wrapper.scene = importedScene;
      await appendLayerToScene(wrapper, importedScene.title || file.name);
    } catch (error) {
      runtime.appendLogMessage('[EDIT] Element failed: ' + error.message);
    }
  }

  return {
    shortLayerId,
    currentSceneDimensions,
    refreshMediaKeepingGroup,
    walkSceneTree,
    centeredTransformMarkup,
    layerFromMarkup,
    appendLayerToScene,
    addShapeLayer,
    addTextLayer,
    addCameraLayer,
    addNullLayer,
    addGroupLayer,
    addMediaFileLayer,
    addAudioFileLayer,
    addElementFileLayer,
  };
}
