import { evaluateScalarChannel, indexSceneHierarchy, getMaxVertexTextureUnits } from '../core/geometry.js';

function roundToTwoDecimals(value) {
  return Math.round(value * 100) / 100;
}

function summarizeGpuBuckets(buckets, frameCount) {
  const summary = {};
  for (const key of Object.keys(buckets)) {
    summary[key] = {
      ms: roundToTwoDecimals(buckets[key].totalNs / 1000000 / frameCount),
      passes: buckets[key].count
    };
  }
  return summary;
}

function videoVertexShader(isWebGL2) {
  if (isWebGL2) {
    return `#version 300 es
precision highp float;
in vec2 a_position;
in vec2 a_texCoord;
out vec2 v_texCoord;
uniform mat3 u_transform;
uniform vec2 u_sizePx;
uniform vec4 u_uvRect;
void main() {
    vec2 local = a_position * u_sizePx * 0.5;
    vec3 pos = u_transform * vec3(local, 1.0);
    gl_Position = vec4(pos.xy, 0.0, 1.0);
    v_texCoord = mix(u_uvRect.xy, u_uvRect.zw, a_texCoord);
}
`;
  }
  return `precision highp float;
attribute vec2 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;
uniform mat3 u_transform;
uniform vec2 u_sizePx;
uniform vec4 u_uvRect;
void main() {
    vec2 local = a_position * u_sizePx * 0.5;
    vec3 pos = u_transform * vec3(local, 1.0);
    gl_Position = vec4(pos.xy, 0.0, 1.0);
    v_texCoord = mix(u_uvRect.xy, u_uvRect.zw, a_texCoord);
}
`;
}

function videoFragmentShader(isWebGL2) {
  if (isWebGL2) {
    return `#version 300 es
precision highp float;
in vec2 v_texCoord;
out vec4 mcFragColor;
uniform sampler2D u_image;
void main() {
    mcFragColor = texture(u_image, v_texCoord);
}
`;
  }
  return `precision highp float;
varying vec2 v_texCoord;
uniform sampler2D u_image;
void main() {
    gl_FragColor = texture2D(u_image, v_texCoord);
}
`;
}

function blitVertexShader(isWebGL2) {
  if (isWebGL2) {
    return `#version 300 es
precision highp float;
in vec2 a_position;
in vec2 a_texCoord;
out vec2 v_texCoord;
uniform mat3 u_transform;
void main() {
    vec3 pos = u_transform * vec3(a_position, 1.0);
    gl_Position = vec4(pos.xy, 0.0, 1.0);
    v_texCoord = a_texCoord;
}
`;
  }
  return `precision highp float;
attribute vec2 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;
uniform mat3 u_transform;
void main() {
    vec3 pos = u_transform * vec3(a_position, 1.0);
    gl_Position = vec4(pos.xy, 0.0, 1.0);
    v_texCoord = a_texCoord;
}
`;
}

function blitFragmentShader(isWebGL2) {
  if (isWebGL2) {
    return `#version 300 es
precision highp float;
in vec2 v_texCoord;
out vec4 mcFragColor;
uniform sampler2D u_image;
uniform float u_alpha;
void main() {
    vec4 c = texture(u_image, v_texCoord);
    mcFragColor = vec4(c.rgb * u_alpha, c.a * u_alpha);
}
`;
  }
  return `precision highp float;
varying vec2 v_texCoord;
uniform sampler2D u_image;
uniform float u_alpha;
void main() {
    vec4 c = texture2D(u_image, v_texCoord);
    gl_FragColor = vec4(c.rgb * u_alpha, c.a * u_alpha);
}
`;
}

export function installProgramMethods(WebGLRenderEngine, getFetcher) {
  Object.assign(WebGLRenderEngine.prototype, {
    createProfilerState() {
      const gl = this.gl;
      return {
        frames: 0,
        raster: 0,
        chain: 0,
        frame: 0,
        targetCreates: 0,
        passes: 0,
        timerQueryExt: this.webglVersion === 2 && gl ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null,
        pending: [],
        gpuByCategory: {},
        gpuByEffect: {},
        gpuTotalNs: 0,
        gpuSamples: 0
      };
    },

    resetProfile() {
      if (this.profiler) this.profiler = this.createProfilerState();
    },

    profileSummary() {
      const profile = this.profiler;
      if (!profile || !profile.frames) return null;
      const frameCount = profile.frames;
      return {
        frames: frameCount,
        cpuMsPerFrame: {
          total: roundToTwoDecimals(profile.frame / frameCount),
          raster: roundToTwoDecimals(profile.raster / frameCount),
          chain: roundToTwoDecimals(profile.chain / frameCount)
        },
        passesPerFrame: roundToTwoDecimals(profile.passes / frameCount),
        targetCreatesPerFrame: roundToTwoDecimals(profile.targetCreates / frameCount),
        gpuTimer: profile.timerQueryExt ? 'EXT_disjoint_timer_query_webgl2' : 'unavailable',
        gpuEffectPassMsPerFrame: roundToTwoDecimals(profile.gpuTotalNs / 1000000 / frameCount),
        gpuByCategory: summarizeGpuBuckets(profile.gpuByCategory, frameCount),
        gpuByEffect: summarizeGpuBuckets(profile.gpuByEffect, frameCount),
        surf: [this.surfWidth, this.surfHeight],
        overscan: this.overscan,
        targetMB: Math.round(this.targetBytes / 1048576),
        skippedEffectsPerFrame: roundToTwoDecimals(this.frameStats.skipped / frameCount),
        active: this.experimentalProfile ? this.experimentalProfile.active : []
      };
    },

    beginGpuTimerQuery() {
      const profile = this.profiler;
      if (!profile || !profile.timerQueryExt || profile.pending.length > 256) return null;
      const query = this.gl.createQuery();
      this.gl.beginQuery(profile.timerQueryExt.TIME_ELAPSED_EXT, query);
      return query;
    },

    endGpuTimerQuery(query, info) {
      const profile = this.profiler;
      this.gl.endQuery(profile.timerQueryExt.TIME_ELAPSED_EXT);
      profile.pending.push({
        query,
        category: (info && info.category) || 'other',
        id: (info && info.id) || '?'
      });
    },

    collectGpuTimerResults() {
      const profile = this.profiler;
      if (!profile || !profile.timerQueryExt || !profile.pending.length) return;
      const gl = this.gl;
      const disjoint = gl.getParameter(profile.timerQueryExt.GPU_DISJOINT_EXT);
      while (profile.pending.length) {
        const entry = profile.pending[0];
        if (!gl.getQueryParameter(entry.query, gl.QUERY_RESULT_AVAILABLE)) break;
        profile.pending.shift();
        if (!disjoint) {
          const elapsedNs = gl.getQueryParameter(entry.query, gl.QUERY_RESULT);
          profile.gpuTotalNs += elapsedNs;
          profile.gpuSamples += 1;
          const categoryBucket =
            profile.gpuByCategory[entry.category] || (profile.gpuByCategory[entry.category] = { totalNs: 0, count: 0 });
          categoryBucket.totalNs += elapsedNs;
          categoryBucket.count += 1;
          const effectBucket =
            profile.gpuByEffect[entry.id] || (profile.gpuByEffect[entry.id] = { totalNs: 0, count: 0 });
          effectBucket.totalNs += elapsedNs;
          effectBucket.count += 1;
        }
        gl.deleteQuery(entry.query);
      }
    },

    initGlResources() {
      const gl = this.gl;

      this.positionBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      this.texCoordBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
        gl.STATIC_DRAW
      );

      this.placeholderTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.placeholderTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([30, 30, 40, 255])
      );
      this.applyLinearClampTextureParams();

      this.blitProgram = this.linkProgram(this.getBlitVertexShaderSource(), this.getBlitFragmentShaderSource());
      this.blitUniforms = this.collectUniformLocations(this.blitProgram);
      this.blitAttribs = this.collectAttribLocations(this.blitProgram);

      this.videoProgram = this.linkProgram(this.getVideoVertexShaderSource(), this.getVideoFragmentShaderSource());
      this.videoUniforms = this.collectUniformLocations(this.videoProgram);
      this.videoAttribs = this.collectAttribLocations(this.videoProgram);
    },

    getVideoVertexShaderSource() {
      return videoVertexShader(this.webglVersion >= 2);
    },

    getVideoFragmentShaderSource() {
      return videoFragmentShader(this.webglVersion >= 2);
    },

    getBlitVertexShaderSource() {
      return blitVertexShader(this.webglVersion >= 2);
    },

    getBlitFragmentShaderSource() {
      return blitFragmentShader(this.webglVersion >= 2);
    },

    applyLinearClampTextureParams() {
      const gl = this.gl;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    },

    compileShader(shaderType, source) {
      const gl = this.gl;
      const shader = gl.createShader(shaderType);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const infoLog = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(infoLog.split('\n')[0]);
      }
      return shader;
    },

    linkProgram(vertexSource, fragmentSource) {
      const gl = this.gl;
      const vertexShader = this.compileShader(gl.VERTEX_SHADER, vertexSource);
      const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);
      const program = gl.createProgram();
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const infoLog = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error(infoLog.split('\n')[0]);
      }
      return program;
    },

    collectUniformLocations(program) {
      const gl = this.gl;
      const locations = {};
      const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let index = 0; index < uniformCount; index += 1) {
        const uniform = gl.getActiveUniform(program, index);
        if (uniform) {
          locations[uniform.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(program, uniform.name);
        }
      }
      return locations;
    },

    collectAttribLocations(program) {
      return {
        a_position: this.gl.getAttribLocation(program, 'a_position'),
        a_texCoord: this.gl.getAttribLocation(program, 'a_texCoord')
      };
    },

    bindQuadAttribs(attribs) {
      const gl = this.gl;
      if (attribs.a_position >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
        gl.enableVertexAttribArray(attribs.a_position);
        gl.vertexAttribPointer(attribs.a_position, 2, gl.FLOAT, false, 0, 0);
      }
      if (attribs.a_texCoord >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
        gl.enableVertexAttribArray(attribs.a_texCoord);
        gl.vertexAttribPointer(attribs.a_texCoord, 2, gl.FLOAT, false, 0, 0);
      }
    },

    acquireRenderTarget(width, height, keyPrefix = '', singleSurface = false) {
      const key = keyPrefix + width + 'x' + height;
      const cached = this.targets.get(key);
      if (cached) {
        cached.lastFrame = this.frameCounter;
        if (!singleSurface) cached.wantB = true;
        return cached;
      }

      const gl = this.gl;
      if (this.profiler) this.profiler.targetCreates += 1;

      const createSurface = () => {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        this.applyLinearClampTextureParams();
        const framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        return { tex: texture, fbo: framebuffer };
      };

      const target = {
        createSurface,
        width,
        height,
        wantB: !singleSurface,
        lastFrame: this.frameCounter,
        surfaceA: createSurface(),
        surfaceBStorage: null
      };

      Object.defineProperty(target, 'surfaceB', {
        enumerable: true,
        configurable: true,
        get() {
          if (!this.surfaceBStorage) {
            this.surfaceBStorage = this.createSurface();
            this.refreshByteCount();
          }
          return this.surfaceBStorage;
        }
      });

      target.refreshByteCount = () => {
        const totalBytes = (target.surfaceBStorage ? 2 : 1) * width * height * 4;
        if (target.ownerEngine) {
          target.ownerEngine.targetBytes += totalBytes - target.bytes;
        }
        target.bytes = totalBytes;
      };
      target.ownerEngine = this;
      target.bytes = width * height * 4;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.targets.set(key, target);
      this.targetBytes += target.bytes;
      if (this.targetBytes > this.targetBudget) this.evictRenderTargetsOverBudget();
      return target;
    },

    evictRenderTargetsOverBudget() {
      if (this.targetBytes <= this.targetBudget) return;
      const gl = this.gl;
      const evictableKeys = [...this.targets.keys()]
        .filter((key) => this.targets.get(key).lastFrame !== this.frameCounter)
        .sort((left, right) => this.targets.get(left).lastFrame - this.targets.get(right).lastFrame);
      for (const key of evictableKeys) {
        if (this.targetBytes <= this.targetBudget) break;
        const target = this.targets.get(key);
        for (const surface of [target.surfaceA, target.surfaceBStorage]) {
          if (surface) {
            gl.deleteTexture(surface.tex);
            gl.deleteFramebuffer(surface.fbo);
          }
        }
        this.targets.delete(key);
        this.targetBytes -= target.bytes;
      }
    },

    disposeRenderTargets() {
      const gl = this.gl;
      for (const target of this.targets.values()) {
        for (const surface of [target.surfaceA, target.surfaceBStorage]) {
          if (surface) {
            gl.deleteTexture(surface.tex);
            gl.deleteFramebuffer(surface.fbo);
          }
        }
      }
      this.targets.clear();
      this.targetBytes = 0;
    },

    setScene(scene) {
      if (scene) indexSceneHierarchy(scene);
      this.scene = scene;
      this.autoSizeScale = getMaxVertexTextureUnits(scene);
      this.sizeScale = this.autoSizeScale;
      this.log(
        '[SCENE] Satuan ukuran layer: x' +
          this.sizeScale +
          (this.sizeScale === 2 ? ' (MC menyimpan size dalam satuan proxy 1/2)' : '')
      );
      this.setResolution(this.workHeight);
    },

    setResolution(workHeight) {
      this.workHeight = Math.max(180, Math.round(workHeight));
      this.workWidth = this.scene
        ? Math.max(2, Math.round((this.scene.width / this.scene.height) * this.workHeight))
        : this.workHeight;
      this.canvas.width = this.workWidth;
      this.canvas.height = this.workHeight;
      this.baseWidth = this.workWidth;
      this.baseHeight = this.workHeight;
      this.applyOverscanSurfaceSize();
      this.log('[SCENE] Resolusi render: ' + this.workWidth + 'x' + this.workHeight);
    },

    applyOverscanSurfaceSize() {
      const overscan = Math.max(0, this.overscan || 0);
      this.padX = overscan > 0 ? Math.round(this.baseWidth * overscan) : 0;
      this.padY = overscan > 0 ? Math.round(this.baseHeight * overscan) : 0;
      this.surfWidth = this.baseWidth + 2 * this.padX;
      this.surfHeight = this.baseHeight + 2 * this.padY;
      this.raster.width = this.surfWidth;
      this.raster.height = this.surfHeight;
      if (this.targets) this.disposeRenderTargets();
      this.rasterCache = new Map();
      this.rasterCache.set(this.surfWidth + 'x' + this.surfHeight, {
        canvas: this.raster,
        ctx: this.rasterCtx
      });
      this.compRegion = {
        origin: [-this.padX / this.baseWidth, -this.padY / this.baseHeight],
        size: [this.surfWidth / this.baseWidth, this.surfHeight / this.baseHeight]
      };
      this.shadowCanvas = null;
      this.shadowCanvasCtx = null;
    },

    updateOverscanForScene() {
      const scene = this.scene;
      const hiddenCount = this.hiddenLayers ? this.hiddenLayers.size : 0;
      if (this.overscanSceneCache !== scene || this.overscanHiddenCountCache !== hiddenCount || this.overscanExperimentalVersionCache !== this.experimentalVersion) {
        this.overscanSceneCache = scene;
        this.overscanHiddenCountCache = hiddenCount;
        this.overscanExperimentalVersionCache = this.experimentalVersion;
        this.cachedRequiredOverscan = this.computeRequiredOverscan(scene);
      }
      const requiredOverscan = this.cachedRequiredOverscan;
      if (requiredOverscan !== this.overscan) {
        this.overscan = requiredOverscan;
        this.applyOverscanSurfaceSize();
        this.log(
          '[SCENE] Overscan ' +
            (requiredOverscan ? Math.round(requiredOverscan * 100) + '%' : 'mati') +
            ': permukaan ' +
            this.surfWidth +
            'x' +
            this.surfHeight
        );
      }
    },

    computeRequiredOverscan(scene) {
      let required = 0;
      for (const layer of scene.layers) {
        if (this.hiddenLayers && this.hiddenLayers.has(layer.id)) continue;
        const layerReach = this.layerOverdrawReach(layer);
        if (!(layerReach > 0)) continue;
        const layerSize = this.scaleSizeToWorkHeight(layer, this.measureLayerSize(layer, scene));
        const sizeRatio = Math.max(layerSize[0] / this.baseWidth, layerSize[1] / this.baseHeight, 0.5);
        required = Math.max(required, layerReach * sizeRatio);
      }
      const rounded = Math.ceil(required * 20) / 20;
      if (this.experimentalProfile && this.experimentalProfile.overdrawCap < this.overscanMax) {
        return Math.min(this.overscanMax, this.experimentalProfile.overdrawCap, rounded);
      }
      return Math.min(this.overscanMax, rounded);
    },

    setImages(images) {
      this.images = images;
      const currentVideos = new Set();
      for (const media of images.values()) {
        if (media && media.tagName === 'VIDEO') {
          currentVideos.add(media);
          this.attachVideoElement(media);
        }
      }
      for (const video of [...this.trackedVideos]) {
        if (!currentVideos.has(video)) this.detachVideoElement(video);
      }
      for (const [video, textureEntry] of [...this.videoTextures]) {
        if (!currentVideos.has(video)) {
          if (typeof this.gl.deleteTexture === 'function') {
            try {
              this.gl.deleteTexture(textureEntry.tex);
            } catch {}
          }
          this.videoTextures.delete(video);
        }
      }
    },

    attachVideoElement(video) {
      if (!video || video.tagName !== 'VIDEO') return;
      this.trackedVideos.add(video);
      if (typeof video.requestVideoFrameCallback !== 'function') return;
      let state = this.videoFrameCallbackStates.get(video);
      if (!state) {
        state = { active: true, callbackId: 0 };
        this.videoFrameCallbackStates.set(video, state);
      }
      if (!state.callbackId) this.scheduleVideoFrameCallback(video, state);
    },

    scheduleVideoFrameCallback(video, state) {
      if (!state.active) return;
      try {
        state.callbackId = video.requestVideoFrameCallback((_now, metadata) => {
          if (!state.active) return;
          state.callbackId = 0;
          this.videoFramePending = true;
          this.videoFramesSeen += 1;
          if (!video.paused && metadata && Number.isFinite(metadata.mediaTime)) {
            const previousMediaTime = video.mcLastPresentedMediaTime;
            if (Number.isFinite(previousMediaTime) && metadata.mediaTime > previousMediaTime) {
              const frameInterval = metadata.mediaTime - previousMediaTime;
              if (frameInterval > 0.001 && frameInterval < 1) {
                const knownInterval = video.frameIntervalSec;
                video.frameIntervalSec =
                  Number.isFinite(knownInterval) && knownInterval > 0
                    ? Math.min(knownInterval, frameInterval)
                    : frameInterval;
              }
            }
            video.mcLastPresentedMediaTime = metadata.mediaTime;
          }
          if (!video.paused) this.scheduleVideoFrameCallback(video, state);
        });
      } catch {
        state.active = false;
        this.videoFrameCallbackStates.delete(video);
      }
    },

    disposeLayerResources(video) {
      const state = this.videoFrameCallbackStates.get(video);
      if (!state) return;
      if (typeof video.cancelVideoFrameCallback === 'function' && state.callbackId) {
        try {
          video.cancelVideoFrameCallback(state.callbackId);
        } catch {}
      }
      state.callbackId = 0;
    },

    detachVideoElement(video) {
      this.trackedVideos.delete(video);
      const state = this.videoFrameCallbackStates.get(video);
      if (!state) return;
      state.active = false;
      this.videoFrameCallbackStates.delete(video);
      if (typeof video.cancelVideoFrameCallback === 'function' && state.callbackId) {
        try {
          video.cancelVideoFrameCallback(state.callbackId);
        } catch {}
      }
    },

    consumeVideoFrame() {
      const wasPending = this.videoFramePending;
      this.videoFramePending = false;
      return wasPending;
    },

    setMediaMode(mode) {
      this.mediaMode = mode === 'export' ? 'export' : 'preview';
    },

    collectSceneVideos() {
      const videos = new Set();
      for (const media of this.images.values()) {
        if (media && media.tagName === 'VIDEO') videos.add(media);
      }
      return videos;
    },

    resolveLayerMedia(layer) {
      const fillKey = layer.fillVideo || layer.fillImage;
      return (
        this.images.get(fillKey) ||
        (layer.fillVideo && this.images.get(layer.fillVideo)) ||
        (layer.fillImage && this.images.get(layer.fillImage)) ||
        undefined
      );
    },

    collectActiveVideos(timeMs) {
      const activeVideos = new Set();
      const collectFromScene = (scene, sceneTimeMs) => {
        if (!scene || !scene.layers) return;
        for (const layer of scene.layers) {
          if (layer.tag === 'embedScene' && layer.scene) {
            collectFromScene(layer.scene, sceneTimeMs - layer.startTime);
            continue;
          }
          if (layer.fillType !== 'media') continue;
          const media = this.resolveLayerMedia(layer);
          if (!media || media.tagName !== 'VIDEO') continue;
          if (layer.hidden || layer.hiddenFlag) continue;
          if (this.hiddenLayers && this.hiddenLayers.has(layer.id)) continue;
          const layerTime = this.layerProgressAtTime(layer, sceneTimeMs);
          if (layerTime === null) continue;
          if (evaluateScalarChannel(layer.transform.opacity, layerTime) <= 0.002) continue;
          if (this.combinedAncestorAlpha(layer, (sceneTimeMs - layer.startTime) / 1000) <= 0.002) continue;
          activeVideos.add(media);
        }
      };
      collectFromScene(this.scene, timeMs);
      return activeVideos;
    }
  });
}
