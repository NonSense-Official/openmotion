import {
  channelTimeSeconds,
  evaluateChannelInto,
  evaluateScalarChannel,
  findActiveCamera,
} from '../../../core/geometry/geometry.js';
import { clamp01 } from './webgl-passes-shared.js';

export const frameRenderingMethods = {
  updateActiveCamera(timeMs) {
    const clearCamera = () => {
      this.cameraActive = false;
      this.activeCamera = null;
      return false;
    };
    if (this.cameraViewEnabled === false) return clearCamera();
    const scene = this.scene;
    const found = findActiveCamera(scene, timeMs);
    if (!found) return clearCamera();
    const camera = found.camera;
    if (camera.hidden) return clearCamera();
    if (this.hiddenLayers && this.hiddenLayers.has(camera.id)) return clearCamera();

    const durationMs = camera.endTime - camera.startTime;
    const rawProgress = durationMs > 0 ? (timeMs - camera.startTime) / durationMs : 0;
    const progress = clamp01(rawProgress);
    const channelTimeSec = channelTimeSeconds(camera, progress);
    const location = evaluateChannelInto(camera.transform.location, channelTimeSec, this.cameraLocationScratch);
    const fov = camera.fov > 0 ? camera.fov : 60;
    const cameraDistance = Math.max(0.001, Math.abs(location[2]));
    let viewScale = camera.cameraType === 'orthographic'
      ? (camera.cameraZoom > 0 ? camera.cameraZoom / 500 : 1)
      : scene.height / 2 / Math.tan(fov * Math.PI / 360) / cameraDistance;
    const sceneScale = this.workHeight / scene.height;
    const cameraScale = camera.transform && camera.transform.scale
      ? evaluateChannelInto(camera.transform.scale, channelTimeSec, this.cameraLocationScratch)
      : [1, 1];
    viewScale *= cameraScale[0] || 1;
    const rotationRad = (evaluateScalarChannel(camera.transform.rotation, channelTimeSec) || 0)
      * Math.PI / 180;
    const rotatedX = Math.cos(-rotationRad) * viewScale;
    const rotatedY = Math.sin(-rotationRad) * viewScale;
    this.cameraMatrix[0] = rotatedX;
    this.cameraMatrix[1] = rotatedY;
    this.cameraMatrix[2] = -rotatedY;
    this.cameraMatrix[3] = rotatedX;
    const originX = scene.width / 2;
    const originY = scene.height / 2;
    const cameraX = location[0];
    const cameraY = location[1];
    this.cameraMatrix[4] = (originX - (cameraX * rotatedX - cameraY * rotatedY)) * sceneScale;
    this.cameraMatrix[5] = (originY - (cameraX * rotatedY + cameraY * rotatedX)) * sceneScale;
    this.cameraActive = true;
    this.activeCamera = camera;
    this.cameraDistance = cameraDistance;
    this.cameraLocation = [cameraX, cameraY, cameraDistance];
    this.cameraFov = fov;
    return true;
  },

  renderAt(timeMs) {
    if (!this.scene) return;
    const gl = this.gl;
    const frameStart = this.profiler ? performance.now() : 0;
    if (this.profiler) this.collectGpuTimerResults();
    this.frameCounter += 1;
    this.workWidth = this.baseWidth;
    this.workHeight = this.baseHeight;
    this.updateOverscanForScene();
    this.timeMs = timeMs;
    this.stats = {
      layers: 0,
      passes: 0,
      videoUploads: 0,
      videoReuses: 0,
      videoPasses: 0,
      videoAudioOnly: 0,
    };
    this.sceneTarget = this.acquireRenderTarget(this.surfWidth, this.surfHeight, 'scene:', true).surfaceA;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneTarget.fbo);
    gl.viewport(0, 0, this.surfWidth, this.surfHeight);
    gl.disable(gl.BLEND);
    const background = this.scene.bgcolor;
    gl.clearColor(background[0], background[1], background[2], background[3]);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.updateActiveCamera(timeMs);

    for (const layer of this.scene.layers) {
      if (this.hiddenLayers && this.hiddenLayers.has(layer.id)) continue;
      const progress = this.layerProgressAtTime(layer, timeMs);
      if (progress !== null) {
        this.stats.layers += 1;
        this.renderLayer(layer, progress, (timeMs - layer.startTime) / 1000);
      }
    }
    this.syncActiveVideos(timeMs);
    this.evictRenderTargetsOverBudget();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.workWidth, this.workHeight);
    gl.disable(gl.BLEND);
    gl.useProgram(this.blitProgram);
    this.bindQuadAttribs(this.blitAttribs);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTarget.tex);
    if (this.blitUniforms.u_image) gl.uniform1i(this.blitUniforms.u_image, 0);
    if (this.blitUniforms.u_alpha) gl.uniform1f(this.blitUniforms.u_alpha, 1);
    const presentMatrix = this.presentMatrixScratch;
    presentMatrix[0] = this.surfWidth / this.workWidth;
    presentMatrix[1] = 0;
    presentMatrix[2] = 0;
    presentMatrix[3] = 0;
    presentMatrix[4] = this.surfHeight / this.workHeight;
    presentMatrix[5] = 0;
    presentMatrix[6] = 0;
    presentMatrix[7] = 0;
    presentMatrix[8] = 1;
    if (this.blitUniforms.u_transform) {
      gl.uniformMatrix3fv(this.blitUniforms.u_transform, false, presentMatrix);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (this.profiler) {
      this.profiler.frame += performance.now() - frameStart;
      this.profiler.frames += 1;
    }
    if (this.debugMode) this.drawDebugLayerBoxes(timeMs);
  },

  drawDebugLayerBoxes(timeMs) {
    if (!this.scene || !this.scene.layers) return;
    const debugCanvas = this.debugCanvas;
    if (!debugCanvas || !this.canvas.getBoundingClientRect) return;
    const debugRect = (debugCanvas.parentElement || debugCanvas).getBoundingClientRect();
    const canvasRect = this.canvas.getBoundingClientRect();
    if (!debugRect.width || !canvasRect.width || !this.scene.height) return;
    const pixelRatio = Math.max(
      1,
      Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1),
    );
    const debugWidth = Math.round(debugRect.width * pixelRatio);
    const debugHeight = Math.round(debugRect.height * pixelRatio);
    if (debugCanvas.width !== debugWidth || debugCanvas.height !== debugHeight) {
      debugCanvas.width = debugWidth;
      debugCanvas.height = debugHeight;
    }
    const ctx = debugCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, debugCanvas.width, debugCanvas.height);
    ctx.save();
    ctx.scale(pixelRatio, pixelRatio);
    const sceneScale = canvasRect.height / this.scene.height;
    ctx.translate(canvasRect.left - debugRect.left, canvasRect.top - debugRect.top);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(0, 0, canvasRect.width, canvasRect.height);
    ctx.restore();

    const visitScene = (scene, timeOffsetMs) => {
      if (!scene || !scene.layers) return;
      for (const layer of scene.layers) {
        if (layer.hidden || layer.hiddenFlag) continue;
        if (this.hiddenLayers && this.hiddenLayers.has(layer.id)) continue;
        const sceneTimeMs = timeMs - timeOffsetMs;
        const progress = this.layerProgressAtTime(layer, sceneTimeMs);
        if (progress === null) continue;
        if (layer.tag === 'embedScene' && layer.scene) {
          visitScene(layer.scene, timeOffsetMs + (layer.startTime || 0));
          continue;
        }
        const layerTimeSec = (sceneTimeMs - layer.startTime) / 1000;
        const element = this.evaluateLayerTransform(layer, progress, layerTimeSec);
        if (clamp01(element.alpha) <= 0.002) continue;
        ctx.save();
        this.applyLayerChainTransform(ctx, layer, element, sceneScale, layerTimeSec);
        const layerSize = this.measureLayerSize(layer, scene);
        const boxWidth = layerSize[0] * sceneScale;
        const boxHeight = layerSize[1] * sceneScale;
        const isSelected = this.debugSelectedLayerId != null
          && (layer.id === this.debugSelectedLayerId
            || String(layer.id) === String(this.debugSelectedLayerId));
        ctx.strokeStyle = isSelected ? '#ff3333' : '#00ff44';
        ctx.lineWidth = isSelected ? 2.5 : 1.2;
        ctx.beginPath();
        ctx.rect(-boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight);
        ctx.stroke();
        ctx.restore();
      }
    };
    visitScene(this.scene, 0);
    ctx.restore();
  },
};
