import { registerRuntimeExports, defineRuntimeProperty } from '../core/runtime-shared.js';
import { parseHexColor, createElasticEasing, SIMPLEX_PERM_TABLE, parseEasingExpression, resolveEasingFunction } from '../core/easing.js';
import { evaluateLayerGain, indexSceneHierarchy, formatRgbaString } from '../core/geometry.js';
import { WebGLRenderEngine, probeExportCapabilities } from '../effects/webgl-engine.js';
import { getActiveScene, groupStackRef, getRuntimeState } from '../core/engine-runtime.js';
import { createDesktopUndoBridge } from './desktop-undo-bridge.js';
import { initDesktopMultiSelect } from './desktop-multi-select.js';

export function initDesktopToolbar() {
  const live = getRuntimeState();
  const undoBridge = createDesktopUndoBridge({ liveState: live });
  const { undoScene, redoScene } = undoBridge;

  let presetMediaSlots = [];
  let presetTextEntries = [];
  let selectedTextIndex = -1;

  const byId = id => document.getElementById(id);

  function installThemeStyles() {
    if (byId("mc-mc-style")) return;
    const style = document.createElement("style");
    style.id = "mc-mc-style";
    style.textContent = `
:root{--bg:#141720;--bg-deep:#0D1016;--bg-alt:#191B27;--panel:#202537;--surface:#1E2239;--card:#272D3D;--card2:#2F354D;--card3:#343851;--line:#2E3446;--line2:#3D4356;--text:#fff;--muted:#848C98;--hint:#9EA1A7;--accent:#00FFA9;--accent-ink:#03231A;--accent-blue:#5D9DCB;--danger:#FF4544;--radius:8px}
body{background:var(--bg);color:var(--text)}
dialog, .mc-dialog, #mc-props, #mc-elembar, .tl-ctx, #mc-add-menu{background:var(--panel);border-color:var(--line2);color:var(--text)}
#top{background:var(--panel);border-bottom:1px solid var(--line)}
#stage{background:var(--bg-deep)}
.tl-toolbar,#timeline-wrap,#panes,#transport{background:var(--bg-alt)}
#timeline-ruler{background:#151723}
#timeline-inner{background:var(--bg-alt)}
.tl-track{border-color:var(--line)}
.tl-label{color:#fff}
.tl-block{border-radius:5px;box-shadow:none}
#tl-playhead{background:#fff;width:2px}
.btn.primary{background:var(--accent)!important;color:#03231A!important;border-color:transparent!important}
.btn:not(.primary):not(.ghost){background:var(--card);border-color:var(--line2);color:var(--text)}
.btn.ghost{background:var(--card);border-color:var(--line2);color:var(--text)}
.mc-chip.on{background:var(--accent);color:#03231A!important;border-color:transparent!important}
.mc-chip{background:var(--card);border-color:var(--line2);color:var(--text)}
.card{background:var(--surface);border-color:var(--line2)}
.status-box{background:var(--card);border-color:var(--line2)}
input,select,textarea{background:var(--card);border-color:var(--line2);color:var(--text)}
.mc-sw{border-color:var(--line2)}
.mc-sw.on{border-color:#fff;outline:2px solid var(--accent)}
#mc-landing{background:#F6F6F6}
#mc-landing .mc-logo{color:#202239;background:none;-webkit-background-clip:text;background-clip:text}
#mc-landing .mc-sub{color:#4F5858}
#mc-landing .mc-btn.primary{background:#00FFA9!important;color:#03231A!important}
.mc-recent h4{color:#202239}
.mc-recent button{background:#fff;color:#202239;border:1px solid #E3E6EC}
.mc-dialog{background:#EDEEF0;border-color:#DFE2E8;color:#202239}
.mc-dialog h2{color:#202239}
.mc-dialog label{color:#4F5858}
.mc-dialog input,.mc-dialog select,.mc-dialog textarea{background:#fff;border-color:#D9DDE4;color:#202239}
.mc-dialog .mc-chip{background:#fff;color:#202239;border-color:#D9DDE4}
.mc-dialog .mc-chip.on{background:#00FFA9;color:#03231A;border-color:transparent}
.mc-dialog .btn.primary{background:#00FFA9!important;color:#03231A!important}
.mc-dialog .mc-btn{background:var(--card);color:var(--text)}
.mc-props-sec{color:var(--muted)}
#mc-elembar button:disabled{opacity:.4}`;
    document.head.appendChild(style);
  }

  function openProjectFromPath() {
    const match = /\/proyek\/([A-Za-z0-9_-]{8,64})/.exec(location.pathname);
    if (!match) return;
    live.mcProjectId = match[1];
    setTimeout(() => live.mcOpenProject(match[1]), 0);
  }

  function bindFileDrop() {
    window.addEventListener("dragenter", event => {
      if (event.dataTransfer && [...event.dataTransfer.types].includes("Files")) {
        live.inspectorToggleBtn++;
        document.body.classList.add("dragging");
      }
    });
    window.addEventListener("dragleave", () => {
      live.inspectorToggleBtn = Math.max(0, live.inspectorToggleBtn - 1);
      if (!live.inspectorToggleBtn) document.body.classList.remove("dragging");
    });
    window.addEventListener("dragover", event => event.preventDefault());
    window.addEventListener("drop", event => {
      event.preventDefault();
      live.inspectorToggleBtn = 0;
      document.body.classList.remove("dragging");
      const files = [...((event.dataTransfer && event.dataTransfer.files) || [])];
      if (!files.length || !live.renderEngine) return;
      const isXmlFile = file => /\.xml$/i.test(file.name) || /xml/.test(file.type);
      const xmlFiles = files.filter(isXmlFile);
      const mediaFiles = files.filter(file => !xmlFiles.includes(file));
      (async () => {
        if (xmlFiles.length) await live.activeDepthLevel(xmlFiles);
        if (mediaFiles.length) await live.pendingPlayState(mediaFiles);
      })().catch(error => live.appendLogMessage("[IMPORT] " + error.message));
    });
  }

  function bindTrackContextMenu() {
    const tracks = byId("timeline-tracks");
    if (!tracks || tracks.__ctxBound) return;
    tracks.__ctxBound = true;
    tracks.addEventListener("contextmenu", event => {
      const track = event.target && event.target.closest && event.target.closest(".tl-track");
      const layer = track && track.__layer;
      if (!layer) return;
      event.preventDefault();
      event.stopPropagation();
      live.openLayerCtx(layer, event.clientX, event.clientY);
    });
  }

  function pickFiles(accept, multiple, onPicked) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = Boolean(multiple);
    input.onchange = () => {
      const files = [...input.files];
      if (files.length) onPicked(files);
    };
    input.click();
  }

  function showSimpleTab(tabName) {
    document.querySelectorAll("#sTabs .s-tab").forEach(tab => {
      tab.classList.toggle("active", tab.dataset.s === tabName);
    });
    for (const name of ["media", "audio", "text"]) {
      byId("sp-" + name).hidden = name !== tabName;
    }
  }

  async function assignMediaToSlot(slot, fileName) {
    live.mediaUriMap.set(slot.uri, fileName);
    await live.activeItemIndex(fileName);
  }

  async function refreshAfterMediaChange(taskLabel, work) {
    await live.runBusyIndicatorTask("media:pick", taskLabel, async () => {
      await work();
      live.renderEngine.setImages(live.collectImageMediaMap());
      live.isDirty = true;
    });
    live.updateGroupBreadcrumbs();
    live.populateLayerSelector();
  }

  async function replaceSingleMedia(slot, file) {
    const countBefore = live.layerTimeOffsetMs.length;
    await live.pendingPlayState([file]);
    const added = live.layerTimeOffsetMs[live.layerTimeOffsetMs.length - 1];
    if (!added || live.layerTimeOffsetMs.length === countBefore) return;
    await refreshAfterMediaChange("Memuat " + added.name + "…", () => assignMediaToSlot(slot, added.name));
  }

  async function replaceAllMedia(files) {
    const countBefore = live.layerTimeOffsetMs.length;
    await live.pendingPlayState(files);
    const added = live.layerTimeOffsetMs.slice(countBefore);
    if (!added.length) return;
    await refreshAfterMediaChange("Memasang media…", async () => {
      const limit = Math.min(presetMediaSlots.length, added.length);
      for (let index = 0; index < limit; index++) {
        await assignMediaToSlot(presetMediaSlots[index], added[index].name);
      }
    });
  }

  function renderMediaSlots(slots) {
    presetMediaSlots = slots;
    const strip = byId("sMediaStrip");
    if (!strip) return;
    strip.innerHTML = "";
    byId("sFillAll").hidden = slots.length < 2;
    if (!slots.length) {
      strip.innerHTML = '<div class="s-empty">Preset ini tidak memakai foto atau video.</div>';
      return;
    }
    slots.forEach((slot, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "s-tile";
      tile.setAttribute("aria-label", "Ganti media " + (index + 1));
      const previewName = live.mediaUriMap.get(slot.uri) || live.sampleImageNames[0] || "";
      tile.appendChild(live.createMediaThumbnail(previewName, "s-thumb", { preview: false }));

      const numberBadge = document.createElement("span");
      numberBadge.className = "s-num";
      numberBadge.textContent = String(index + 1);
      const swapBadge = document.createElement("span");
      swapBadge.className = "s-swap";
      swapBadge.innerHTML = '<svg class="i"><use href="#i-upload"/></svg>';
      tile.append(numberBadge, swapBadge);

      tile.addEventListener("click", () => {
        pickFiles("image/*,video/*", false, ([file]) => {
          replaceSingleMedia(slot, file).catch(error => live.appendLogMessage("[SIMPLE] " + error.message));
        });
      });
      strip.appendChild(tile);
    });
  }

  function renderAudioSlots(entries) {
    const list = byId("sAudioList");
    if (!list) return;
    list.innerHTML = "";
    if (!entries.length) {
      list.innerHTML = '<div class="s-empty" style="padding-left:14px">Preset ini tidak punya audio.</div>';
      return;
    }
    entries.forEach((entry, index) => {
      const row = document.createElement("div");
      row.className = "s-row";
      row.innerHTML =
        '<svg class="i"><use href="#i-music"/></svg>' +
        '<div class="s-row-body"><div class="s-row-title"></div><div class="s-row-sub"></div></div>';
      row.querySelector(".s-row-title").textContent = entries.length > 1 ? "Audio " + (index + 1) : "Audio";
      row.querySelector(".s-row-sub").textContent =
        live.pendingBlendSpec.get(entry.id) || entry.label || "-";

      const replaceButton = document.createElement("button");
      replaceButton.type = "button";
      replaceButton.className = "btn sm";
      replaceButton.innerHTML = '<svg class="i sm"><use href="#i-upload"/></svg>Ganti';
      replaceButton.addEventListener("click", () => {
        pickFiles("audio/*,video/*", false, ([file]) => {
          const scene = getActiveScene();
          const mainEntry = scene ? live.activeEntryList(scene, 0, [])[0] : null;
          const mainId = mainEntry ? mainEntry.layer.id || "audio-0" : "main-audio";
          const previousMainName = live.pendingBlendSpec.get(mainId);

          live.pendingBlendSpec.set(entry.id, file.name);
          live.activeAudioBuf(file);
          if (entry.id !== mainId) {
            if (previousMainName) live.pendingBlendSpec.set(mainId, previousMainName);
            else live.pendingBlendSpec.delete(mainId);
            live.activeToolbarEl();
            live.showRuntimeToast({ force: true });
            live.refreshTimelineAndInspector();
          }
          live.appendLogMessage("[SIMPLE] Audio " + (index + 1) + " diganti: " + file.name);
        });
      });
      row.appendChild(replaceButton);
      list.appendChild(row);
    });
  }

  function collectTextEntries(layers, offsetMs, output, visitedScenes) {
    for (const layer of layers || []) {
      if (!layer) continue;
      if (String(layer.tag || "").toLowerCase() === "text") {
        output.push({
          layer,
          start: offsetMs + (layer.startTime || 0),
          end: offsetMs + (Number(layer.endTime) || (layer.startTime || 0) + 1000)
        });
      } else if (live.isGroupContainerLayer(layer) && !visitedScenes.has(layer.scene)) {
        visitedScenes.add(layer.scene);
        collectTextEntries(layer.scene.layers, offsetMs + (layer.startTime || 0), output, visitedScenes);
      }
    }
  }

  function selectTextEntry(index) {
    const entry = presetTextEntries[index];
    if (!entry) return;
    selectedTextIndex = index;
    [...byId("sTextStrip").children].forEach((chip, chipIndex) => {
      if (chip.classList) chip.classList.toggle("on", chipIndex === index);
    });
    byId("sTextEditWrap").hidden = false;
    byId("sTextEdit").value = entry.layer.textContent || "";
    const duration = Math.max(0, entry.end - entry.start);
    live.seekPlayheadMs(entry.start + Math.min(800, duration / 2));
  }

  function renderTextSlots() {
    const scene = getActiveScene();
    if (!scene) return;
    const entries = [];
    collectTextEntries(scene.layers, 0, entries, new Set());
    presetTextEntries = entries;
    if (selectedTextIndex >= entries.length) selectedTextIndex = -1;

    const strip = byId("sTextStrip");
    strip.innerHTML = "";
    if (!entries.length) {
      strip.innerHTML = '<div class="s-empty">Preset ini tidak punya layer teks.</div>';
    }
    entries.forEach((entry, index) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "s-chip" + (index === selectedTextIndex ? " on" : "");
      chip.textContent = String(entry.layer.textContent || "").trim() || "(kosong)";
      chip.addEventListener("click", () => selectTextEntry(index));
      strip.appendChild(chip);
    });
    byId("sTextEditWrap").hidden = selectedTextIndex < 0;
    renderFontRows();
  }

  function importedFontNames() {
    const fonts = new Map();
    for (const entry of presetTextEntries) {
      const fontValue = entry.layer.font || "";
      if (!fontValue.includes("imported?name=")) continue;
      const match = fontValue.match(/name=([^&]+)/);
      if (!match) continue;
      const fullName = decodeURIComponent(match[1]);
      fonts.set(fullName.replace(/\.[^/.]+$/, ""), fullName);
    }
    return fonts;
  }

  function fontRow(title, subtitle) {
    const row = document.createElement("div");
    row.className = "s-row";
    row.innerHTML =
      '<svg class="i"><use href="#i-type"/></svg>' +
      '<div class="s-row-body"><div class="s-row-title"></div><div class="s-row-sub"></div></div>';
    row.querySelector(".s-row-title").textContent = title;
    row.querySelector(".s-row-sub").textContent = subtitle;
    return row;
  }

  function renderFontRows() {
    const box = byId("sFontBox");
    if (!box) return;
    box.innerHTML = "";
    const fonts = importedFontNames();
    const isLoaded = (baseName, fullName) => Boolean(
      live.renderEngine &&
      live.renderEngine.customFonts &&
      (live.renderEngine.customFonts.has(baseName) || live.renderEngine.customFonts.has(fullName))
    );
    const chooseFont = fontName => {
      pickFiles(".ttf,.otf,.woff,.woff2", false, async ([file]) => {
        try {
          await window.MC.loadFont(fontName || file.name, file);
        } catch (error) {
          alert("Gagal memuat font: " + error.message);
        }
        renderFontRows();
      });
    };
    const addImportButton = (row, label, primary, fontName) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn sm" + (primary ? " primary" : "");
      button.innerHTML = '<svg class="i sm"><use href="#i-upload"/></svg>' + label;
      button.addEventListener("click", () => chooseFont(fontName));
      row.appendChild(button);
      box.appendChild(row);
    };

    if (!fonts.size) {
      addImportButton(
        fontRow("Font kustom", "Preset ini tidak meminta font impor"),
        "Import font",
        false,
        null
      );
      return;
    }
    for (const [baseName, fullName] of fonts) {
      const loaded = isLoaded(baseName, fullName);
      addImportButton(
        fontRow(baseName, loaded ? "Font aktif" : "Belum diimport"),
        loaded ? "Ganti font" : "Import font",
        !loaded,
        baseName
      );
    }
  }

  function setSimpleModeInUrl(enabled) {
    const url = new URL(location.href);
    if (enabled) url.searchParams.set("mode", "simple");
    else url.searchParams.delete("mode");
    location.href = url.toString();
  }

  function setLandingVisible(showStart) {
    const startPanel = byId("sp-start");
    if (!startPanel) return;
    startPanel.hidden = !showStart;
    for (const id of ["sp-media", "sp-audio", "sp-text", "sTabs", "sTransport"]) {
      const element = byId(id);
      if (element) element.hidden = Boolean(showStart);
    }
    if (showStart) {
      byId("sTitle").textContent = "Masukkan link MotionCraft";
      byId("sMotionCraftError").hidden = true;
      byId("sMotionCraftInput").focus({ preventScroll: true });
    } else {
      byId("sTabs").hidden = false;
      byId("sTransport").hidden = false;
    }
  }

  async function loadPresetFromInput() {
    const input = byId("sMotionCraftInput");
    const errorElement = byId("sMotionCraftError");
    const value = input ? input.value.trim() : "";
    if (!value) {
      errorElement.textContent = "Masukkan link MotionCraft dulu.";
      errorElement.hidden = false;
      return;
    }
    errorElement.hidden = true;
    const loadButton = byId("sMotionCraftLoad");
    if (loadButton) loadButton.disabled = true;
    try {
      await window.MC.loadPreset(value);
      setLandingVisible(false);
      showSimpleTab("media");
    } catch (error) {
      errorElement.textContent = "Gagal membuka preset: " + error.message;
      errorElement.hidden = false;
      live.appendLogMessage("[SIMPLE] " + error.message);
    } finally {
      if (loadButton) loadButton.disabled = false;
    }
  }

  function formatClock(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return minutes + ":" + seconds;
  }

  function bindSimpleModeControls() {
    const root = document.documentElement;
    const seek = byId("sSeek");
    const playButton = byId("sPlay");
    const timeLabel = byId("sTime");
    const exportButton = byId("sExportBtn");
    const exportLabel = byId("sExportTxt");
    let scrubbing = false;
    let lastPlayingState = null;

    document.querySelectorAll("#sTabs .s-tab").forEach(tab => {
      tab.addEventListener("click", () => showSimpleTab(tab.dataset.s));
    });
    byId("sModeBtn")?.addEventListener("click", () => setSimpleModeInUrl(false));
    byId("sSettingsBtn")?.addEventListener("click", () => {
      live.activeSelectEl();
      live.inspectorPanelEl.showModal();
    });
    byId("sMotionCraftLoad")?.addEventListener("click", loadPresetFromInput);
    byId("sMotionCraftInput")?.addEventListener("keydown", event => {
      if (event.key === "Enter") loadPresetFromInput();
    });

    playButton.addEventListener("click", () => live.activeColorRgba(!live.isPlayingState));
    seek.addEventListener("pointerdown", () => { scrubbing = true; });
    window.addEventListener("pointerup", () => { scrubbing = false; });
    seek.addEventListener("input", () => {
      live.syncRangeInputFill(seek);
      live.videoExportActive.value = seek.value;
      live.videoExportActive.dispatchEvent(new Event("input", { bubbles: true }));
    });

    byId("sFillAll").addEventListener("click", () => {
      pickFiles("image/*,video/*", true, files => {
        replaceAllMedia(files).catch(error => live.appendLogMessage("[SIMPLE] " + error.message));
      });
    });

    byId("sTextEdit").addEventListener("input", event => {
      const entry = presetTextEntries[selectedTextIndex];
      if (!entry) return;
      entry.layer.textContent = event.target.value;
      const chip = byId("sTextStrip").children[selectedTextIndex];
      if (chip) chip.textContent = event.target.value.trim() || "(kosong)";
      live.isDirty = true;
    });

    const closeExportPanel = () => root.classList.remove("s-export");
    exportButton.addEventListener("click", () => {
      const codec = byId("expCodec");
      const audioRate = byId("expAudioSr");
      if (codec) codec.value = "h264";
      if (audioRate) audioRate.value = "auto";
      if (!live.timelineTracksEl) {
        const startSeconds = byId("expStartSec");
        if (startSeconds) startSeconds.value = "0";
        if (typeof live.pendingChildNode === "function") live.pendingChildNode();
      }
      root.classList.add("s-export");
    });
    byId("sExportClose").addEventListener("click", closeExportPanel);
    byId("panes").addEventListener("click", event => {
      if (event.target === byId("panes")) closeExportPanel();
    });

    setInterval(() => {
      const scene = getActiveScene();
      if (scene) {
        const totalMs = Math.round(scene.totalTime);
        if (seek.max !== String(totalMs)) seek.max = String(totalMs);
        if (!scrubbing) {
          seek.value = String(Math.round(live.playheadTimeMs));
          live.syncRangeInputFill(seek);
        }
        timeLabel.textContent = formatClock(live.playheadTimeMs) + " · " + formatClock(scene.totalTime);
      }
      if (lastPlayingState !== live.isPlayingState) {
        lastPlayingState = live.isPlayingState;
        playButton.innerHTML = '<svg class="i"><use href="#i-' + (live.isPlayingState ? "pause" : "play") + '"/></svg>';
      }
      const exportPercent = live.timelineTracksEl && live.playbackRafId.max
        ? Math.round(Number(live.playbackRafId.value) / Number(live.playbackRafId.max) * 100)
        : null;
      const nextLabel = exportPercent === null ? "Ekspor" : exportPercent + "%";
      if (exportLabel.textContent !== nextLabel) exportLabel.textContent = nextLabel;
    }, 150);
  }

  function toggleStageOverlay(overlayId) {
    const overlay = byId(overlayId);
    if (!overlay) return;
    const turningOn = !overlay.classList.contains("on");
    overlay.classList.toggle("on", turningOn);
    const isGrid = overlayId === "mcGridOverlay";
    live.appendLogMessage("[VIEW] " + (isGrid ? "Grid" : "Panduan") + (turningOn ? " tampil" : " sembunyi"));
    const check = document.querySelector(
      '#mcTopMenu button[data-act="' + (isGrid ? "grid" : "guide") + '"] .mc-mn-chk'
    );
    if (check) check.style.opacity = turningOn ? "1" : "0";
  }

  function openImportDialog() {
    if (byId("mc-import-back")) return;
    const backdrop = document.createElement("div");
    backdrop.id = "mc-import-back";
    backdrop.style.cssText =
      "position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
    backdrop.innerHTML =
      '<div class="mc-dialog" style="max-width:440px;width:100%"><h2>Impor</h2>' +
      '<div class="mc-props-sec">Dari file</div>' +
      '<button class="btn" type="button" id="mc-imp-file" style="width:100%;justify-content:center">Pilih file XML (.xml / .xml2)</button>' +
      '<div class="mc-props-sec">Link MotionCraft</div>' +
      '<div style="display:flex;gap:6px"><input id="mc-imp-am" type="url" placeholder="https://example.com/scene.xml" style="flex:1"><button class="btn" type="button" id="mc-imp-mc-go">Buka</button></div>' +
      '<div class="mc-props-sec">Link Google Drive</div>' +
      '<div style="display:flex;gap:6px"><input id="mc-imp-drive" type="url" placeholder="link berbagi Drive (file XML)" style="flex:1"><button class="btn" type="button" id="mc-imp-drive-go">Ambil</button></div>' +
      '<div class="mc-props-sec">Mulai ulang</div>' +
      '<button class="btn" type="button" id="mc-imp-reset" style="width:100%;justify-content:center">Kembali ke preset contoh</button>' +
      '<div style="margin-top:14px;text-align:right"><button class="btn primary" type="button" id="mc-imp-close">Tutup</button></div></div>';
    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", event => {
      if (event.target === backdrop) backdrop.remove();
    });
    backdrop.querySelector("#mc-imp-close").addEventListener("click", () => backdrop.remove());

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".xml,.xml2,text/xml,application/xml";
    fileInput.style.display = "none";
    document.body.appendChild(fileInput);
    backdrop.querySelector("#mc-imp-file").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const files = [...fileInput.files];
      if (files.length && live.activeDepthLevel) {
        live.activeDepthLevel(files)
          .catch(error => live.appendLogMessage("[IMPORT] " + error.message))
          .then(() => {
            const dialog = byId("mc-import-back");
            if (dialog) dialog.remove();
          });
      }
      fileInput.remove();
    });

    backdrop.querySelector("#mc-imp-mc-go").addEventListener("click", () => {
      const value = backdrop.querySelector("#mc-imp-am").value.trim();
      if (!value) return;
      if (live.linkInputEl) live.linkInputEl.value = value;
      if (live.activePassIndex) live.activePassIndex();
    });
    backdrop.querySelector("#mc-imp-drive-go").addEventListener("click", () => {
      const value = backdrop.querySelector("#mc-imp-drive").value.trim();
      if (!value) return;
      if (live.audioMasterGain) live.audioMasterGain.value = value;
      if (live.pendingDirtyFlag) live.pendingDirtyFlag();
    });
    backdrop.querySelector("#mc-imp-reset").addEventListener("click", () => {
      if (typeof live.activeStatusEl === "function") live.activeStatusEl();
    });
  }

  function installTopbarStyles() {
    const style = byId("mc-mc-style") || byId("mc-feature-style") || document.createElement("style");
    if (!style.parentNode) document.head.appendChild(style);
    style.textContent += `
#mc-top {position:relative}
#mcTopUndo,#mcTopRedo{border-radius:6px;padding:5px 7px}
#mcTopMore{border-radius:6px;padding:5px 10px}
#mcTopMenu{position:fixed;z-index:901;min-width:210px;background:var(--panel);border:1px solid var(--line2);border-radius:10px;padding:6px;display:none;flex-direction:column;gap:2px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
#mcTopMenu.on{display:flex}
#mcTopMenu button{display:flex;align-items:center;gap:8px;background:none;border:none;color:var(--text);padding:8px 10px;border-radius:6px;text-align:left;font-size:13px;cursor:pointer}
#mcTopMenu button:hover{background:var(--card)}
#mcTopMenu .mc-top-sep{height:1px;background:var(--line2);margin:4px 4px}
#mcTopMenu .mc-mn-chk{width:16px;text-align:center;color:var(--accent)}
#mc-add{position:fixed;right:18px;bottom:26px;z-index:900;padding:12px 20px;border-radius:14px;background:var(--accent);color:#03231A!important;border:none;font-weight:700;font-size:14px;box-shadow:0 6px 18px rgba(0,255,169,.25);transition:transform .1s}
#mc-add:hover{transform:translateY(-1px)}
#mcGridOverlay{position:absolute;inset:0;z-index:4;pointer-events:none;display:none;background-image:linear-gradient(rgba(0,255,169,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,169,.14) 1px,transparent 1px);background-size:18px 18px}
#mcGridOverlay.on{display:block}
#mcGuideOverlay{position:absolute;inset:0;z-index:4;pointer-events:none;display:none}
#mcGuideOverlay.on{display:block}
#mcGuideOverlay i{position:absolute;background:var(--accent-blue);opacity:.7}
#mcTopTitleBtn{background:none;border:none;color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:4px 8px;border-radius:6px}
#mcTopTitleBtn:hover{background:var(--card)}
#mcTopTitleInput{background:var(--card);border:1px solid var(--accent);color:var(--text);border-radius:6px;padding:4px 8px;font-size:14px}
`;
  }

  function topbarButton(id, content, title, onClick) {
    const button = document.createElement("button");
    button.id = id;
    button.type = "button";
    button.className = "btn ghost icon";
    button.title = title;
    button.innerHTML = content;
    button.addEventListener("click", onClick);
    return button;
  }

  function installTitleEditor() {
    const titleElement = byId("sTitle");
    if (!titleElement || byId("mcTopTitleBtn")) return;
    const titleButton = document.createElement("button");
    titleButton.id = "mcTopTitleBtn";
    titleButton.type = "button";
    titleButton.textContent = titleElement.textContent || "Proyek Baru";
    titleElement.replaceWith(titleButton);

    const commitTitle = () => {
      const input = byId("mcTopTitleInput");
      const scene = getActiveScene();
      const nextTitle = (input && input.value.trim()) || (scene && scene.title) || "Proyek Baru";
      if (scene) scene.title = nextTitle;
      const button = byId("mcTopTitleBtn");
      button.textContent = nextTitle;
      button.style.display = "";
      window.__mcTitleBtn = nextTitle;
      live.mcScheduleSave();
      live.appendLogMessage("[PROYEK] judul: " + nextTitle);
    };

    titleButton.addEventListener("click", () => {
      const currentTitle = titleButton.textContent;
      titleButton.style.display = "none";
      const input = document.createElement("input");
      input.id = "mcTopTitleInput";
      input.type = "text";
      input.value = currentTitle;
      input.maxLength = 60;
      titleButton.parentNode.insertBefore(input, titleButton);
      input.focus();
      input.select();
      const finish = () => {
        commitTitle();
        input.remove();
      };
      input.addEventListener("keydown", event => {
        if (event.key === "Enter") finish();
        if (event.key === "Escape") {
          titleButton.style.display = "";
          input.remove();
        }
      });
      input.addEventListener("blur", finish);
    });
  }

  function installOverflowMenu(moreButton) {
    const menu = document.createElement("div");
    menu.id = "mcTopMenu";
    menu.innerHTML =
      '<button data-act="import"><span>Impor…</span></button>' +
      '<button data-act="grid"><span class="mc-mn-chk">ᗄ</span>Grid</button>' +
      '<button data-act="guide"><span class="mc-mn-chk">ᗄ</span>Panduan</button>' +
      '<div class="mc-top-sep"></div>' +
      '<button data-act="save">Simpan sekarang</button>' +
      '<button data-act="settings">Setelan</button>' +
      '<button data-act="home">Ke beranda</button>';
    document.body.appendChild(menu);

    const menuActions = {
      import: () => openImportDialog(),
      grid: () => toggleStageOverlay("mcGridOverlay"),
      guide: () => toggleStageOverlay("mcGuideOverlay"),
      save: () => live.mcSaveProject(),
      settings: () => byId("openSettings").click(),
      home: () => { location.href = "/"; }
    };
    menu.querySelectorAll("button[data-act]").forEach(button => {
      button.addEventListener("click", () => {
        menu.classList.remove("on");
        const action = menuActions[button.dataset.act];
        if (action) action();
      });
    });
    menu.querySelector('[data-act="grid"] .mc-mn-chk').style.opacity = "0";
    menu.querySelector('[data-act="guide"] .mc-mn-chk').style.opacity = "0";

    document.addEventListener("click", event => {
      const currentMenu = byId("mcTopMenu");
      if (!currentMenu || !currentMenu.classList.contains("on")) return;
      if (!event.target.closest("#mcTopMenu") && !event.target.closest("#mcTopMore")) {
        currentMenu.classList.remove("on");
      }
    });
    window.addEventListener("keydown", event => {
      const currentMenu = byId("mcTopMenu");
      if (currentMenu && event.key === "Escape") currentMenu.classList.remove("on");
    });
    return menu;
  }

  function installStageOverlays() {
    const stage = byId("stage");
    if (!stage || byId("mcGridOverlay")) return;
    const grid = document.createElement("div");
    grid.id = "mcGridOverlay";
    const guides = document.createElement("div");
    guides.id = "mcGuideOverlay";
    guides.innerHTML =
      '<i style="left:33.33%;top:0;bottom:0;width:1px"></i>' +
      '<i style="left:66.66%;top:0;bottom:0;width:1px"></i>' +
      '<i style="top:33.33%;left:0;right:0;height:1px"></i>' +
      '<i style="top:66.66%;left:0;right:0;height:1px"></i>';
    stage.append(grid, guides);
  }

  function watchSceneTitle() {
    const observer = new MutationObserver(() => {
      const scene = getActiveScene();
      const titleButton = byId("mcTopTitleBtn");
      if (!scene || !titleButton) return;
      const sceneTitle = scene.title || "Proyek Baru";
      if (titleButton.textContent !== sceneTitle && !window.__mcTitleEdit) {
        titleButton.textContent = sceneTitle;
      }
    });
    observer.observe(document.querySelector("#sTop") || document.body, {
      subtree: true,
      childList: true,
      characterData: true
    });
  }

  function initTopbar() {
    installTopbarStyles();
    const actions = document.querySelector(".top-actions");
    if (!actions || byId("mcTopUndo")) return;

    const undoButton = topbarButton(
      "mcTopUndo",
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.5 15a9 9 0 1 0 2-9.5L1 10"/></svg>',
      "Batalkan (Ctrl+Z)",
      () => undoScene()
    );
    const redoButton = topbarButton(
      "mcTopRedo",
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2-9.5L23 10"/></svg>',
      "Ulangi (Ctrl+Y)",
      () => redoScene()
    );
    const moreButton = topbarButton("mcTopMore", "⋯", "Lainnya", event => {
      event.stopPropagation();
      const menu = byId("mcTopMenu");
      if (!menu) return;
      menu.classList.toggle("on");
      const rect = moreButton.getBoundingClientRect();
      menu.style.top = rect.bottom + 8 + "px";
      menu.style.left = Math.max(8, rect.right - 210) + "px";
    });

    actions.insertBefore(moreButton, actions.querySelector("#openSettings"));
    actions.insertBefore(redoButton, moreButton);
    actions.insertBefore(undoButton, redoButton);

    installTitleEditor();
    installOverflowMenu(moreButton);
    installStageOverlays();
    watchSceneTitle();
  }

  installThemeStyles();
  openProjectFromPath();
  bindFileDrop();
  bindTrackContextMenu();
  if (live.isSimpleMode) bindSimpleModeControls();
  live.pendingActiveItem().catch(error => {
    live.appendLogMessage("[ERROR] " + error.message);
    live.audioDecodeContext.textContent = "Gagal memuat preset";
    live.pendingScrollOffset("Gagal memuat preset: " + error.message);
    const bootError = byId("bootError");
    const bootErrorText = byId("bootErrorText");
    if (bootError && bootErrorText) {
      bootErrorText.textContent = "\n" + (error.stack || error.message || String(error));
      bootError.style.display = "block";
    }
  });
  initTopbar();

  defineRuntimeProperty("activePlayState", () => selectedTextIndex, value => { selectedTextIndex = value; });
  registerRuntimeExports({
    activeByteOffset: renderMediaSlots,
    activeCharOffset: renderAudioSlots,
    activeLineOffset: renderTextSlots,
    pendingEffectSpec: setSimpleModeInUrl,
    setLandingVisible
  });
  initDesktopMultiSelect({ liveState: live, undoBridge });
}
