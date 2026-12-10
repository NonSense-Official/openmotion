import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction } from './ui-store.js';

  const ASPECT_RESOLUTIONS = {
    "16:9": {
      "1080": { w: 1920, h: 1080 },
      "720":  { w: 1280, h: 720 },
      "540":  { w: 960,  h: 540 },
      "480":  { w: 854,  h: 480 }
    },
    "9:16": {
      "1080": { w: 1080, h: 1920 },
      "720":  { w: 720,  h: 1280 },
      "540":  { w: 540,  h: 960 },
      "480":  { w: 480,  h: 854 }
    },
    "4:5": {
      "1080": { w: 1080, h: 1350 },
      "720":  { w: 720,  h: 900 },
      "540":  { w: 540,  h: 676 },
      "480":  { w: 480,  h: 600 }
    },
    "1:1": {
      "1080": { w: 1080, h: 1080 },
      "720":  { w: 720,  h: 720 },
      "540":  { w: 540,  h: 540 },
      "480":  { w: 480,  h: 480 }
    },
    "4:3": {
      "1080": { w: 1440, h: 1080 },
      "720":  { w: 960,  h: 720 },
      "540":  { w: 720,  h: 540 },
      "480":  { w: 640,  h: 480 }
    }
  };

  function detectProjectAspect(w, h) {
    if (!w || !h) return "9:16";
    const r = w / h;
    if (Math.abs(r - 16 / 9) < 0.05) return "16:9";
    if (Math.abs(r - 9 / 16) < 0.05) return "9:16";
    if (Math.abs(r - 4 / 5) < 0.05) return "4:5";
    if (Math.abs(r - 1) < 0.05) return "1:1";
    if (Math.abs(r - 4 / 3) < 0.05) return "4:3";
    return "custom";
  }

  function detectProjectResLevel(aspect, w, h) {
    if (aspect === "custom") return "720";
    const baseDim = (aspect === "16:9" || aspect === "4:3") ? h : w;
    if (baseDim >= 900) return "1080";
    if (baseDim >= 600) return "720";
    if (baseDim >= 500) return "540";
    return "480";
  }

  function detectProjectBgKey(bgcolor) {
    if (!bgcolor) return "black";
    if (typeof bgcolor === "string") {
      const s = bgcolor.toLowerCase();
      if (s === "transparent" || s === "#00000000") return "transparent";
      if (s === "#ffffffff" || s === "#ffffff") return "white";
      if (s.includes("b3b3b3") || s.includes("808080") || s.includes("c0c0c0") || s.includes("d0d0d0")) return "grey";
      return "black";
    }
    if (Array.isArray(bgcolor)) {
      const [r, g, b, a] = bgcolor;
      if (a === 0 || a < 0.05) return "transparent";
      if (r > 0.85 && g > 0.85 && b > 0.85) return "white";
      if (r > 0.4 && r < 0.85 && Math.abs(r - g) < 0.08 && Math.abs(g - b) < 0.08) return "grey";
      return "black";
    }
    return "black";
  }

  function applyCanvasReconfiguration(changes = {}) {
    const mcInternal = window.__MC_INTERNAL;
    if (!mcInternal || !mcInternal.activeScene) return;
    const val = mcInternal.activeScene;
    let changed = false;

    if (changes.title !== undefined) {
      const cleanTitle = String(changes.title).trim();
      if (cleanTitle && val.title !== cleanTitle) {
        val.title = cleanTitle;
        const topTitle = document.getElementById("mc-project-title");
        if (topTitle) topTitle.value = cleanTitle;
        changed = true;
      }
    }

    if (changes.width !== undefined && changes.height !== undefined) {
      const w = Math.max(16, Math.round(changes.width));
      const h = Math.max(16, Math.round(changes.height));
      if (val.width !== w || val.height !== h) {
        val.width = w;
        val.height = h;
        val.exportWidth = w;
        val.exportHeight = h;
        mcInternal.canvasWidth = w;
        mcInternal.canvasHeight = h;

        const view = document.getElementById("view");
        if (view) {
          view.width = w;
          view.height = h;
        }
        const debugCanvas = document.getElementById("debugCanvas");
        if (debugCanvas) {
          debugCanvas.width = w;
          debugCanvas.height = h;
        }

        if (mcInternal.renderEngine) {
          if (mcInternal.renderEngine.scene) {
            mcInternal.renderEngine.scene.width = w;
            mcInternal.renderEngine.scene.height = h;
          }
          if (typeof mcInternal.renderEngine.setResolution === "function") {
            mcInternal.renderEngine.setResolution(h);
          } else {
            mcInternal.renderEngine.workWidth = w;
            mcInternal.renderEngine.workHeight = h;
            mcInternal.renderEngine.baseWidth = w;
            mcInternal.renderEngine.baseHeight = h;
            if (typeof mcInternal.renderEngine.Oe === "function") mcInternal.renderEngine.Oe();
          }
        }
        changed = true;
      }
    }

    if (changes.fps !== undefined) {
      const fps = Math.max(1, Math.min(120, Math.round(changes.fps)));
      if (val.fps !== fps) {
        val.fps = fps;
        const topFps = document.getElementById("mc-nav-fps");
        if (topFps) topFps.textContent = `${fps} FPS`;
        changed = true;
      }
    }

    if (changes.bgcolor !== undefined) {
      const bg = changes.bgcolor;
      const view = document.getElementById("view");
      if (view) {
        view.classList.remove("mc-canvas-bg-black", "mc-canvas-bg-white", "mc-canvas-bg-grey", "mc-canvas-bg-transparent");
      }

      if (bg === "transparent") {
        val.bgcolor = [0, 0, 0, 0];
        if (view) view.classList.add("mc-canvas-bg-transparent");
      } else if (bg === "white") {
        val.bgcolor = [1, 1, 1, 1];
        if (view) view.classList.add("mc-canvas-bg-white");
      } else if (bg === "grey") {
        val.bgcolor = [0.7, 0.7, 0.7, 1];
        if (view) view.classList.add("mc-canvas-bg-grey");
      } else {
        val.bgcolor = [0, 0, 0, 1];
        if (view) view.classList.add("mc-canvas-bg-black");
      }
      changed = true;
    }

    if (changed) {
      if (typeof mcInternal.fitCanvas === "function") mcInternal.fitCanvas();
      if (mcInternal.renderEngine && typeof mcInternal.renderEngine.renderAt === "function") {
        mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs || 0);
      }
      if (typeof mcInternal.buildTimeline === "function") mcInternal.buildTimeline();
      if (typeof mcInternal.renderTimeline === "function") mcInternal.renderTimeline();
      if (typeof mcInternal.mcScheduleSave === "function") mcInternal.mcScheduleSave();
    }
  }

  function openProjectSettings() {
    const mcInternal = window.__MC_INTERNAL;
    if (!mcInternal || !mcInternal.activeScene) return;
    const val = mcInternal.activeScene;

    let backdrop = document.getElementById("mc-project-settings-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "mc-project-settings-backdrop";
      backdrop.innerHTML = `
        <div id="mc-project-settings-sheet">
          <div class="mc-settings-header">
            <button type="button" id="mc-settings-close" class="mc-settings-cancel-btn" title="Tutup">
              <img src="./icons/mc_cancel.svg" alt="Cancel">
            </button>
            <div class="mc-settings-title">Pengaturan Proyek</div>
            <div class="mc-settings-header-right"></div>
          </div>

          <div class="mc-aspect-holder">
            <div class="mc-aspect-card mc-aspect-16-9" data-aspect="16:9">
              <div class="mc-aspect-box"></div>
              <span>16:9</span>
            </div>
            <div class="mc-aspect-card mc-aspect-9-16" data-aspect="9:16">
              <div class="mc-aspect-box"></div>
              <span>9:16</span>
            </div>
            <div class="mc-aspect-card mc-aspect-4-5" data-aspect="4:5">
              <div class="mc-aspect-box"></div>
              <span>4:5</span>
            </div>
            <div class="mc-aspect-card mc-aspect-1-1" data-aspect="1:1">
              <div class="mc-aspect-box"></div>
              <span>1:1</span>
            </div>
            <div class="mc-aspect-card mc-aspect-4-3" data-aspect="4:3">
              <div class="mc-aspect-box"></div>
              <span>4:3</span>
            </div>
            <div class="mc-aspect-card mc-aspect-custom" data-aspect="custom">
              <div class="mc-aspect-icon">
                <img src="./icons/mc_custom_aspect.svg" alt="Custom">
              </div>
              <span>Kustom</span>
            </div>
          </div>

          <div class="mc-settings-form">
            <div class="mc-setting-row">
              <div class="mc-setting-label-col">
                <span class="mc-setting-label">Resolusi</span>
                <span id="mc-settings-size-info" class="mc-setting-sublabel">1080 × 1920</span>
              </div>
              <div id="mc-res-container">
                <select id="mc-set-res" class="mc-setting-select">
                  <option value="1080">1080p FHD</option>
                  <option value="720">720p HD</option>
                  <option value="540">540p</option>
                  <option value="480">480p</option>
                </select>
                <div id="mc-custom-res-holder" class="mc-custom-res-box" style="display:none;">
                  <input type="number" id="mc-custom-w" class="mc-custom-res-input" min="16" max="7680" step="2" />
                  <button type="button" id="mc-btn-size-link" class="mc-btn-size-link" title="Kunci Rasio Aspek">
                    <img id="mc-img-size-link" src="./icons/mc_projectsetup_link.svg" alt="Link" />
                  </button>
                  <input type="number" id="mc-custom-h" class="mc-custom-res-input" min="16" max="7680" step="2" />
                </div>
              </div>
            </div>

            <div class="mc-setting-row">
              <div class="mc-setting-label-col">
                <span class="mc-setting-label">Frame Rate</span>
              </div>
              <select id="mc-set-fps" class="mc-setting-select">
                <option value="12">12 fps</option>
                <option value="15">15 fps</option>
                <option value="24">24 fps</option>
                <option value="30">30 fps</option>
                <option value="60">60 fps</option>
              </select>
            </div>

            <div class="mc-setting-row">
              <div class="mc-setting-label-col">
                <span class="mc-setting-label">Latar Belakang</span>
              </div>
              <div class="mc-bg-container">
                <div class="mc-color-swatches" id="mc-set-bgs">
                  <div class="mc-color-swatch" data-bg="black" style="background:#000000;box-shadow:inset 0 0 0 1px #444;" title="Hitam"></div>
                  <div class="mc-color-swatch" data-bg="white" style="background:#ffffff;" title="Putih"></div>
                  <div class="mc-color-swatch" data-bg="grey" style="background:#b3b3b3;" title="Abu-abu Muda"></div>
                  <div class="mc-color-swatch" data-bg="transparent" title="Transparan"></div>
                </div>
                <select id="mc-set-bg" class="mc-setting-select" style="min-width:110px;">
                  <option value="black">Hitam</option>
                  <option value="white">Putih</option>
                  <option value="grey">Abu-abu</option>
                  <option value="transparent">Transparan</option>
                </select>
              </div>
            </div>

            <div class="mc-setting-row" style="margin-top:2px;">
              <div class="mc-setting-label-col">
                <span class="mc-setting-label">Nama Proyek</span>
              </div>
              <input type="text" id="mc-set-title" class="mc-custom-res-input" style="width:160px;text-align:right;padding:0 10px;" />
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.remove("open");
      });
      document.getElementById("mc-settings-close").addEventListener("click", () => {
        backdrop.classList.remove("open");
      });

      let isSizeLinked = true;
      let customRatio = 9 / 16;

      const sizeInfo = document.getElementById("mc-settings-size-info");
      const resSelect = document.getElementById("mc-set-res");
      const customHolder = document.getElementById("mc-custom-res-holder");
      const customW = document.getElementById("mc-custom-w");
      const customH = document.getElementById("mc-custom-h");
      const linkBtn = document.getElementById("mc-btn-size-link");
      const linkImg = document.getElementById("mc-img-size-link");
      const fpsSelect = document.getElementById("mc-set-fps");
      const bgSelect = document.getElementById("mc-set-bg");
      const titleInput = document.getElementById("mc-set-title");

      function updateSizeLabel(w, h) {
        if (sizeInfo) sizeInfo.textContent = `${w} × ${h}`;
      }

      function updateActiveAspectUI(aspect) {
        backdrop.querySelectorAll(".mc-aspect-card").forEach(c => {
          c.classList.toggle("active", c.dataset.aspect === aspect);
        });
        if (aspect === "custom") {
          resSelect.style.display = "none";
          customHolder.style.display = "flex";
        } else {
          resSelect.style.display = "block";
          customHolder.style.display = "none";
        }
      }

      function updateBgUI(key) {
        backdrop.querySelectorAll(".mc-color-swatch").forEach(s => {
          s.classList.toggle("active", s.dataset.bg === key);
        });
        if (bgSelect) bgSelect.value = key;
      }

      backdrop.querySelectorAll(".mc-aspect-card").forEach(card => {
        card.addEventListener("click", () => {
          const aspect = card.dataset.aspect;
          updateActiveAspectUI(aspect);

          if (aspect === "custom") {
            customW.value = val.width;
            customH.value = val.height;
            customRatio = (val.width / val.height) || (9 / 16);
            updateSizeLabel(val.width, val.height);
          } else {
            const level = resSelect.value || "720";
            const dims = (ASPECT_RESOLUTIONS[aspect] && ASPECT_RESOLUTIONS[aspect][level]) || { w: 720, h: 1280 };
            updateSizeLabel(dims.w, dims.h);
            customW.value = dims.w;
            customH.value = dims.h;
            applyCanvasReconfiguration({ width: dims.w, height: dims.h });
          }
        });
      });

      if (resSelect) {
        resSelect.addEventListener("change", () => {
          const activeCard = backdrop.querySelector(".mc-aspect-card.active");
          const aspect = activeCard ? activeCard.dataset.aspect : "9:16";
          if (aspect !== "custom") {
            const level = resSelect.value;
            const dims = (ASPECT_RESOLUTIONS[aspect] && ASPECT_RESOLUTIONS[aspect][level]) || { w: 720, h: 1280 };
            updateSizeLabel(dims.w, dims.h);
            customW.value = dims.w;
            customH.value = dims.h;
            applyCanvasReconfiguration({ width: dims.w, height: dims.h });
          }
        });
      }

      if (customW) {
        customW.addEventListener("input", () => {
          const w = parseInt(customW.value, 10);
          if (w >= 16) {
            let h = parseInt(customH.value, 10) || val.height;
            if (isSizeLinked && customRatio > 0) {
              h = Math.max(16, Math.round((w / customRatio) / 2) * 2);
              customH.value = h;
            }
            updateSizeLabel(w, h);
            applyCanvasReconfiguration({ width: w, height: h });
          }
        });
      }

      if (customH) {
        customH.addEventListener("input", () => {
          const h = parseInt(customH.value, 10);
          if (h >= 16) {
            let w = parseInt(customW.value, 10) || val.width;
            if (isSizeLinked && customRatio > 0) {
              w = Math.max(16, Math.round((h * customRatio) / 2) * 2);
              customW.value = w;
            }
            updateSizeLabel(w, h);
            applyCanvasReconfiguration({ width: w, height: h });
          }
        });
      }

      if (linkBtn) {
        linkBtn.addEventListener("click", () => {
          isSizeLinked = !isSizeLinked;
          if (linkImg) {
            linkImg.src = isSizeLinked ? "./icons/mc_projectsetup_link.svg" : "./icons/mc_projectsetup_unlink.svg";
          }
          if (isSizeLinked) {
            const w = parseInt(customW.value, 10) || val.width || 720;
            const h = parseInt(customH.value, 10) || val.height || 1280;
            customRatio = (w / h) || (9 / 16);
          }
        });
      }

      if (fpsSelect) {
        fpsSelect.addEventListener("change", () => {
          const fps = parseInt(fpsSelect.value, 10) || 30;
          applyCanvasReconfiguration({ fps });
        });
      }

      backdrop.querySelectorAll(".mc-color-swatch").forEach(swatch => {
        swatch.addEventListener("click", () => {
          const bgKey = swatch.dataset.bg;
          updateBgUI(bgKey);
          applyCanvasReconfiguration({ bgcolor: bgKey });
        });
      });

      if (bgSelect) {
        bgSelect.addEventListener("change", () => {
          const bgKey = bgSelect.value;
          updateBgUI(bgKey);
          applyCanvasReconfiguration({ bgcolor: bgKey });
        });
      }

      if (titleInput) {
        titleInput.addEventListener("input", () => {
          applyCanvasReconfiguration({ title: titleInput.value });
        });
      }
    }

    const curW = val.width || 720;
    const curH = val.height || 1280;
    const curAspect = detectProjectAspect(curW, curH);
    const curRes = detectProjectResLevel(curAspect, curW, curH);
    const curBg = detectProjectBgKey(val.bgcolor);
    const curFps = Math.round(val.fps || 30);

    const sizeInfo = document.getElementById("mc-settings-size-info");
    if (sizeInfo) sizeInfo.textContent = `${curW} × ${curH}`;

    const resSelect = document.getElementById("mc-set-res");
    if (resSelect) resSelect.value = curRes;

    const customHolder = document.getElementById("mc-custom-res-holder");
    if (customHolder) customHolder.style.display = curAspect === "custom" ? "flex" : "none";
    if (resSelect) resSelect.style.display = curAspect === "custom" ? "none" : "block";

    const customW = document.getElementById("mc-custom-w");
    if (customW) customW.value = curW;
    const customH = document.getElementById("mc-custom-h");
    if (customH) customH.value = curH;

    const fpsSelect = document.getElementById("mc-set-fps");
    if (fpsSelect) {
      const matchOpt = Array.from(fpsSelect.options).find(o => parseInt(o.value, 10) === curFps);
      if (matchOpt) fpsSelect.value = String(curFps);
      else fpsSelect.value = "30";
    }

    const titleInput = document.getElementById("mc-set-title");
    if (titleInput) titleInput.value = val.title || "Proyek Baru";

    backdrop.querySelectorAll(".mc-aspect-card").forEach(c => {
      c.classList.toggle("active", c.dataset.aspect === curAspect);
    });

    backdrop.querySelectorAll(".mc-color-swatch").forEach(s => {
      s.classList.toggle("active", s.dataset.bg === curBg);
    });
    const bgSelect = document.getElementById("mc-set-bg");
    if (bgSelect) bgSelect.value = curBg;

    backdrop.classList.add("open");
  }

  if (typeof window !== "undefined") {
    if (window.__MC_INTERNAL) {
      window.__MC_INTERNAL.openProjectSettings = openProjectSettings;
      window.__MC_INTERNAL.applyCanvasReconfiguration = applyCanvasReconfiguration;
      if (!Object.getOwnPropertyDescriptor(window.__MC_INTERNAL, "w")) {
        Object.defineProperty(window.__MC_INTERNAL, "w", {
          get() {
            const mcInternal = window.__MC_INTERNAL;
            return (mcInternal.activeScene && mcInternal.activeScene.width) || (document.getElementById("view") ? document.getElementById("view").width : 0);
          },
          set(v) {
            const mcInternal = window.__MC_INTERNAL;
            if (mcInternal.activeScene) {
              mcInternal.activeScene.width = Math.round(v);
              mcInternal.activeScene.exportWidth = Math.round(v);
            }
          },
          configurable: true
        });
      }
      if (!Object.getOwnPropertyDescriptor(window.__MC_INTERNAL, "h")) {
        Object.defineProperty(window.__MC_INTERNAL, "h", {
          get() {
            const mcInternal = window.__MC_INTERNAL;
            return (mcInternal.activeScene && mcInternal.activeScene.height) || (document.getElementById("view") ? document.getElementById("view").height : 0);
          },
          set(v) {
            const mcInternal = window.__MC_INTERNAL;
            if (mcInternal.activeScene) {
              mcInternal.activeScene.height = Math.round(v);
              mcInternal.activeScene.exportHeight = Math.round(v);
            }
          },
          configurable: true
        });
      }
    }
  }

registerUiAction('openProjectSettings', openProjectSettings);
export { ASPECT_RESOLUTIONS, applyCanvasReconfiguration, openProjectSettings };
