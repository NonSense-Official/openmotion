import { setDefaultPrecision } from './shader-compiler.js';
import { estimateTextureBudgetBytes, loadExpConfig, compileExpProfile } from '../core/geometry.js';
import { installProgramMethods } from './webgl-programs.js';
import { installLayerDrawMethods } from './webgl-layer-draw.js';
import { installPassMethods } from './webgl-passes.js';
import { installCompositorMethods } from './webgl-compositor.js';
import {
  waitForVideoSeekFrame,
  Mp4PacketMuxer,
  MAX_VIDEO_PACKET_QUEUE,
  loadMediaMuxer,
  H264_CODEC_PROFILES,
  detectExportApis,
  probeVideoEncoderProfile,
  probeAudioEncoderProfile,
  probeExportCapabilities
} from './webgl-recorder.js';

const DEFAULT_SURFACE_WIDTH = 270;
const DEFAULT_SURFACE_HEIGHT = 480;

let effectFetcher = null;

export function setEffectFetcher(fetcher) {
  effectFetcher = fetcher;
}

function readStoredFlag(key, fallback) {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : stored === '1';
  } catch {
    return fallback;
  }
}

function readStoredText(key, fallback) {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : stored;
  } catch {
    return fallback;
  }
}

function resolveContextAttributes(options) {
  const opaque = options.opaque !== undefined
    ? options.opaque === true
    : readStoredFlag('mc.engineOpaque', false);
  return {
    alpha: !opaque,
    antialias: readStoredFlag('mc.engineAntialias', false),
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
    powerPreference: readStoredText('mc.enginePower', 'high-performance')
  };
}

function resolveForceWebGL1(options) {
  if (options.forceWebGL1 === true) return true;
  return readStoredFlag('mc.forceWebGL1', false);
}

class WebGLRenderEngine {
  constructor(canvas, logger = console.log, options = {}) {
    this.canvas = canvas;
    this.log = logger;

    const attributes = resolveContextAttributes(options);
    this.forceWebGL1 = resolveForceWebGL1(options);
    this.gl2 = this.forceWebGL1 ? null : canvas.getContext('webgl2', attributes) || null;
    this.gl = this.gl2 || canvas.getContext('webgl', attributes);
    if (!this.gl) throw new Error('WebGL tidak didukung di browser ini.');
    this.webglVersion = this.gl2 ? 2 : 1;
    this.log('[WEBGL] Backend: WebGL' + this.webglVersion + ' (GLSL ES ' + (this.webglVersion >= 2 ? '3.00' : '1.00') + ')');

    this.scene = null;
    this.images = new Map();
    this.programs = new Map();
    this.failedEffects = new Set();
    this.targets = new Map();
    this.targetBudget = options.targetBudget || estimateTextureBudgetBytes();
    this.targetBytes = 0;
    this.shapeDefs = new Map();
    this.customFonts = new Map();
    this.videoTextures = new Map();
    this.rasterCache = new Map();
    this.ke = new Map();

    this.R = 0;
    this.k = new Float64Array([1, 0, 0, 1, 0, 0]);
    this.G = false;
    this.ht = [0, 0, 0];
    this.ye = 0;
    this.u = null;
    this.i = null;
    this.W = { skipped: 0 };
    this.xe = new WeakMap();
    this.ve = [0, 0, 0, 0];
    this.Ie = new Float32Array(16);
    this.l = { input: null, comp: null };
    this.o = {
      toScreen: new Float32Array(16),
      toLayer: new Float32Array(16),
      sizePx: [0, 0],
      sizeNorm: [0, 0],
      centerPx: [0, 0],
      centerNorm: [0, 0],
      valid: false
    };
    this.O = { origin: [0, 0], size: [1, 1] };
    this.pt = new Float32Array(9);
    this.gt = new Float32Array(9);
    this.I = new Float32Array(9);
    this.bt = new Float32Array(9);
    this.j = new WeakMap();
    this.ie = new Set();
    this.Pe = false;
    this.Y = 0;
    this.ae = 0;
    this.Mn = 'fx0:';
    this._e = [];
    this.P = null;
    this.Ee = null;

    const experimental = options.experimental !== undefined
      ? compileExpProfile(options.experimental)
      : compileExpProfile(loadExpConfig());
    this.setExperimental(experimental);

    this.effectsEnabled = true;
    this.debugMode = false;
    this.debugSelectedLayerId = null;
    this.debugCanvas = null;
    this.force2DSubScene = false;

    this.mediaScale = 1;
    this.videoDriftMs = 300;
    this.sizeScale = 2;
    this.autoSizeScale = 2;
    this.workWidth = DEFAULT_SURFACE_WIDTH;
    this.workHeight = DEFAULT_SURFACE_HEIGHT;
    this.baseWidth = DEFAULT_SURFACE_WIDTH;
    this.baseHeight = DEFAULT_SURFACE_HEIGHT;
    this.surfWidth = DEFAULT_SURFACE_WIDTH;
    this.surfHeight = DEFAULT_SURFACE_HEIGHT;
    this.overscanMax = 0.5;
    this.overscan = 0;
    this.padX = 0;
    this.padY = 0;
    this.timeMs = 0;
    this.mediaMode = 'preview';
    this.mediaPlaying = false;
    this.mediaRate = 1;
    this.directVideoEnabled = true;
    this.videoFramePending = false;
    this.videoFramesSeen = 0;
    this.stats = {
      layers: 0,
      passes: 0,
      videoUploads: 0,
      videoReuses: 0,
      videoPasses: 0,
      videoAudioOnly: 0
    };

    this.raster = document.createElement('canvas');
    this.raster.width = this.workWidth;
    this.raster.height = this.workHeight;
    this.rasterCtx = this.raster.getContext('2d');
    this.rasterCache.set(this.workWidth + 'x' + this.workHeight, {
      canvas: this.raster,
      ctx: this.rasterCtx
    });

    this.yt();
  }

  get exp() {
    return this.u;
  }

  setExperimental(profile) {
    this.u = profile || null;
    this.ye++;
    setDefaultPrecision(this.u && this.u.fragPrecision === 'mediump' ? 'mediump' : null);
    if (this.u && this.u.profiler) {
      if (!this.i) this.i = this.Be();
    } else {
      this.i = null;
    }
    this.W = { skipped: 0 };
    if (this.log && this.u) {
      this.log('[EXP] Aktif: ' + this.u.active.join(' | '));
    }
  }
}

installProgramMethods(WebGLRenderEngine, () => effectFetcher);
installLayerDrawMethods(WebGLRenderEngine, () => effectFetcher);
installCompositorMethods(WebGLRenderEngine);
installPassMethods(WebGLRenderEngine);

export {
  waitForVideoSeekFrame,
  WebGLRenderEngine,
  Mp4PacketMuxer,
  MAX_VIDEO_PACKET_QUEUE,
  loadMediaMuxer,
  H264_CODEC_PROFILES,
  detectExportApis,
  probeVideoEncoderProfile,
  probeAudioEncoderProfile,
  probeExportCapabilities
};
