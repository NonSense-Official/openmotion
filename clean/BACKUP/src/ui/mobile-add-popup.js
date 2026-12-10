import { escapeHtml } from './dom-formatting.js';
import { mcInternal, uiState, registerUiAction } from './ui-store.js';
import { generateLayerId } from './dom-formatting.js';
import { openTextEditor } from './text-editor.js';
import { openDrawingMode } from './drawing.js';

  function renderAddShapes() {
    const area = document.getElementById("mc-add-content-area");
    if (!area) return;
    area.innerHTML = `
      <div class="mc-shape-card" data-shape="circle" title="Lingkaran">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>
      </div>
      <div class="mc-shape-card" data-shape="rect" title="Persegi Panjang">
        <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="1"/></svg>
      </div>
      <div class="mc-shape-card" data-shape="roundrect" title="Persegi Bulat">
        <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="4"/></svg>
      </div>
      <div class="mc-shape-card" data-shape="star" title="Bintang">
        <svg viewBox="0 0 24 24"><polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9"/></svg>
      </div>
      <div class="mc-shape-card" data-shape="polygon" title="Segitiga">
        <svg viewBox="0 0 24 24"><polygon points="12,3 22,21 2,21"/></svg>
      </div>
      <div class="mc-shape-card" data-shape="heart" title="Hati">
        <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
      </div>
      <div class="mc-shape-card" data-shape="custom_draw" title="Gambar Vektor">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/></svg>
      </div>
    `;

    area.querySelectorAll(".mc-shape-card").forEach(card => {
      card.addEventListener("click", () => {
        closeAddPopup();
        if (card.dataset.shape === "custom_draw") {
          openDrawingMode();
        } else {
          addShapeLayer(card.dataset.shape);
        }
      });
    });
  }

  function renderAddObjects() {
    const area = document.getElementById("mc-add-content-area");
    if (!area) return;
    area.innerHTML = `
      <div class="mc-objects-grid mc-object-grid">
        <button type="button" class="mc-object-card" id="addCameraObject" data-id="mc-add-camera-btn" title="Kamera">
          <div class="mc-object-card-icon">
            <img src="./icons/mc_camera_outline.svg" alt="Camera">
          </div>
          <span class="mc-object-card-label">Kamera</span>
        </button>
        <button type="button" class="mc-object-card" id="addNullObject" data-id="mc-add-null-btn" title="Objek Null">
          <div class="mc-object-card-icon">
            <img src="./icons/mc_null.svg" alt="Null">
          </div>
          <span class="mc-object-card-label">Objek Null</span>
        </button>
        <button type="button" class="mc-object-card" id="addEmptyGroup" data-id="mc-add-group-btn" title="Grup Kosong">
          <div class="mc-object-card-icon">
            <img src="./icons/mc_empty_group.svg" alt="Group">
          </div>
          <span class="mc-object-card-label">Grup Kosong</span>
        </button>
        <button type="button" class="mc-object-card" id="addElementsProjects" data-id="mc-add-elements-btn" title="Elemen">
          <div class="mc-object-card-icon">
            <img src="./icons/mc_add_elements.svg" alt="Elements">
          </div>
          <span class="mc-object-card-label">Elemen</span>
        </button>
      </div>
    `;

    const btnNull = document.getElementById("addNullObject") || document.getElementById("mc-add-null-btn");
    if (btnNull) {
      btnNull.addEventListener("click", async () => {
        closeAddPopup();
        const mcInternal = window.__MC_INTERNAL;
        if (mcInternal && mcInternal.mcAddNull) {
          const l = await mcInternal.mcAddNull();
          if (l && mcInternal.selectLayer) mcInternal.selectLayer(l);
        }
      });
    }

    const btnCamera = document.getElementById("addCameraObject") || document.getElementById("mc-add-camera-btn");
    if (btnCamera) {
      btnCamera.addEventListener("click", async () => {
        closeAddPopup();
        const mcInternal = window.__MC_INTERNAL;
        if (mcInternal && mcInternal.mcAddCamera) {
          const l = await mcInternal.mcAddCamera();
          const target = l || (mcInternal.activeScene && mcInternal.activeScene.layers && mcInternal.activeScene.layers[mcInternal.activeScene.layers.length - 1]);
          if (target && mcInternal.selectLayer) mcInternal.selectLayer(target);
        }
      });
    }

    const btnGroup = document.getElementById("addEmptyGroup") || document.getElementById("mc-add-group-btn");
    if (btnGroup) {
      btnGroup.addEventListener("click", async () => {
        closeAddPopup();
        const mcInternal = window.__MC_INTERNAL;
        if (mcInternal && mcInternal.mcAddGroup) {
          const l = await mcInternal.mcAddGroup();
          if (l && mcInternal.selectLayer) mcInternal.selectLayer(l);
        }
      });
    }

    const btnElements = document.getElementById("mc-add-elements-btn");
    if (btnElements) {
      btnElements.addEventListener("click", () => {
        closeAddPopup();
        const mcInternal = window.__MC_INTERNAL;
        if (mcInternal && mcInternal.appendLogMessage) mcInternal.appendLogMessage("[ELEMEN] Pilih preset / elemen untuk ditambahkan");
      });
    }
  }

  function addShapeLayer(shapeType) {
    const mcInternal = window.__MC_INTERNAL;
    if (!mcInternal || !mcInternal.activeScene) return;
    const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
    const shapeXml = shapeType === "circle" ? ".circle" : shapeType === "star" ? ".star" : ".rect";
    const newLayer = {
      id: "shape_" + Date.now().toString(36),
      tag: "shape",
      shapeType: shapeXml,
      label: "Bentuk " + (mcInternal.activeScene.layers ? mcInternal.activeScene.layers.length + 1 : 1),
      startTime: mcInternal.playheadTimeMs || 0,
      endTime: (mcInternal.playheadTimeMs || 0) + 3000,
      color: "#00ffa8",
      fillColor: "#00ffa8",
      fillType: "color",
      transform: {
        location: { value: [0, 0, 0], kfs: [] },
        scale: { value: [100, 100], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      effects: []
    };

    if (mcInternal.activeScene.layers) {
      mcInternal.activeScene.layers.push(newLayer);
      if (snap && mcInternal.pushUndo) mcInternal.pushUndo(snap);
      mcInternal.isDirty = true;
      if (mcInternal.renderTimeline) mcInternal.renderTimeline();
      if (mcInternal.selectLayer) mcInternal.selectLayer(newLayer);
      if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
    }
  }

  function addTextLayer() {
    const mcInternal = window.__MC_INTERNAL;
    if (!mcInternal || !mcInternal.activeScene) return null;
    const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
    const newLayer = {
      id: "text_" + Date.now().toString(36),
      tag: "text",
      label: "Teks " + (mcInternal.activeScene.layers ? mcInternal.activeScene.layers.length + 1 : 1),
      textContent: "Teks MotionCraft",
      startTime: mcInternal.playheadTimeMs || 0,
      endTime: (mcInternal.playheadTimeMs || 0) + 3000,
      fontSize: 28,
      font: "Roboto",
      align: "center",
      letterSpacing: 0,
      lineSpacing: 1,
      color: "#ffffff",
      fillColor: [1, 1, 1, 1],
      fillType: "color",
      transform: {
        location: { value: [0, 0, 0], kfs: [] },
        scale: { value: [100, 100], kfs: [] },
        rotation: { value: [0], kfs: [] },
        opacity: { value: [1], kfs: [] }
      },
      effects: []
    };

    if (mcInternal.activeScene.layers) {
      mcInternal.activeScene.layers.push(newLayer);
      if (snap && mcInternal.pushUndo) mcInternal.pushUndo(snap);
      mcInternal.isDirty = true;
      if (mcInternal.renderTimeline) mcInternal.renderTimeline();
      if (mcInternal.selectLayer) mcInternal.selectLayer(newLayer);
      if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
    }
    return newLayer;
  }

  let activePreviewAudio = null;
  let activePreviewCard = null;

  function stopAudioPreview() {
    if (activePreviewAudio) {
      try {
        activePreviewAudio.pause();
        activePreviewAudio.currentTime = 0;
      } catch (e) {}
      activePreviewAudio = null;
    }
    if (activePreviewCard) {
      activePreviewCard.classList.remove("is-playing");
      const icon = activePreviewCard.querySelector(".mc-audio-preview-btn img");
      if (icon) icon.src = "./icons/mc_play.svg";
      activePreviewCard = null;
    }
  }

  function createSynthesizedAudioBlob(type, durSec) {
    const sampleRate = 22050;
    const numFrames = Math.floor(sampleRate * durSec);
    const buffer = new Float32Array(numFrames);
    if (type === "synth_pulse") {
      for (let i = 0; i < numFrames; i++) {
        const t = i / sampleRate;
        const beat = (t % 0.5) / 0.5;
        const freq = (t % 2 < 1 ? 110 : 130.81);
        const env = Math.exp(-beat * 6);
        const osc = Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(2 * Math.PI * freq * 2 * t);
        buffer[i] = osc * env * 0.7;
      }
    } else if (type === "dramatic_hit") {
      for (let i = 0; i < numFrames; i++) {
        const t = i / sampleRate;
        const f = Math.max(35, 180 * Math.exp(-t * 2.5));
        const env = Math.exp(-t * 0.8);
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 8) * 0.4;
        buffer[i] = (Math.sin(2 * Math.PI * f * t) + noise) * env * 0.8;
      }
    } else {
      for (let i = 0; i < numFrames; i++) {
        const t = i / sampleRate;
        const notes = [261.63, 329.63, 392.00, 523.25];
        const freq = notes[Math.floor(t * 4) % notes.length];
        const beat = (t % 0.25) / 0.25;
        const env = Math.exp(-beat * 8);
        buffer[i] = (Math.sin(2 * Math.PI * freq * t) + 0.2 * Math.sin(2 * Math.PI * freq * 3 * t)) * env * 0.5;
      }
    }
    const wavBytes = new ArrayBuffer(44 + numFrames * 2);
    const view = new DataView(wavBytes);
    function writeString(offset, string) {
      for (let j = 0; j < string.length; j++) view.setUint8(offset + j, string.charCodeAt(j));
    }
    writeString(0, "RIFF");
    view.setUint32(4, 36 + numFrames * 2, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, numFrames * 2, true);
    let offset = 44;
    for (let i = 0; i < numFrames; i++) {
      const s = Math.max(-1, Math.min(1, buffer[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
    return new Blob([view], { type: "audio/wav" });
  }

  function addAudioLayer(file, optName, optDurMs) {
    if (!file) return;
    const mcInternal = window.__MC_INTERNAL;
    if (mcInternal && mcInternal.addAudioLayer) {
      mcInternal.addAudioLayer(file, optName, optDurMs);
      return;
    }
    if (!mcInternal || !mcInternal.activeScene) return;
    const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
    const audioId = "audio_" + Date.now().toString(36);
    let audioUrl = "";
    let audioName = "";
    if (typeof file === "string") {
      audioUrl = file;
      audioName = optName || file.split("/").pop().replace(/\.[^/.]+$/, "") || "Audio";
    } else if (file && file.url) {
      audioUrl = file.url;
      audioName = file.name || optName || "Audio";
    } else if (file instanceof Blob || file instanceof File) {
      audioUrl = URL.createObjectURL(file);
      audioName = file.name || optName || "Audio";
    } else {
      return;
    }
    const tempAudio = new Audio(audioUrl);
    const commitLayer = (durMs) => {
      const newLayer = {
        id: audioId,
        tag: "audio",
        label: audioName.replace(/\.[^/.]+$/, "") || "Audio",
        src: audioUrl,
        startTime: mcInternal.playheadTimeMs || 0,
        endTime: (mcInternal.playheadTimeMs || 0) + (durMs || 5000),
        inTime: 0,
        outTime: durMs || 5000,
        speed: 1,
        gain: { value: [1], kfs: [] },
        transform: {
          location: { value: [0, 0, 0], kfs: [] },
          scale: { value: [1, 1], kfs: [] },
          rotation: { value: [0], kfs: [] },
          opacity: { value: [1], kfs: [] }
        },
        effects: []
      };
      if (mcInternal.activeScene.layers) {
        mcInternal.activeScene.layers.push(newLayer);
        if (snap && mcInternal.pushUndo) mcInternal.pushUndo(snap);
        mcInternal.isDirty = true;
        if (mcInternal.activeScene.totalTime < newLayer.endTime) {
          mcInternal.activeScene.totalTime = newLayer.endTime;
        }
        if (mcInternal.renderTimeline) mcInternal.renderTimeline();
        if (mcInternal.selectLayer) mcInternal.selectLayer(newLayer);
        if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
      }
    };
    if (optDurMs && optDurMs > 0) {
      commitLayer(optDurMs);
    } else {
      tempAudio.addEventListener("loadedmetadata", () => {
        const durSec = tempAudio.duration && !isNaN(tempAudio.duration) ? tempAudio.duration : 5;
        commitLayer(Math.round(durSec * 1000));
      });
      tempAudio.addEventListener("error", () => {
        commitLayer(5000);
      });
    }
  }

  function renderAddMedia(area) {
    const mcInternal = window.__MC_INTERNAL || {};
    const mediaList = (mcInternal.activeScene && mcInternal.activeScene.media) || [];

    area.innerHTML = `
      <div class="mc-media-picker-container">
        <input type="file" id="mc-input-media-upload" accept="image/*,video/*" multiple style="display:none">

        <div class="mc-media-grid">
          
          <div class="mc-media-card mc-media-upload-card" id="mc-card-upload-media" title="Pilih foto atau video dari perangkat">
            <div class="mc-media-card-thumb mc-media-upload-thumb">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#00ffa8" stroke-width="2">
                <path d="M12 5v14M5 12h14"/>
              </svg>
            </div>
            <div class="mc-media-card-name">Pilih File</div>
            <div class="mc-media-card-sub">Foto / Video</div>
          </div>

          ${mediaList.map((m, idx) => {
            const isVid = (m.type && m.type.startsWith("video")) || (m.filename && m.filename.endsWith(".mp4"));
            const thumbUrl = (mcInternal.renderEngine && mcInternal.renderEngine.images && mcInternal.renderEngine.images.get(m.filename)) ? mcInternal.renderEngine.images.get(m.filename).src : (m.url || "");
            return `
              <div class="mc-media-card" data-idx="${idx}" data-filename="${escapeHtml(m.filename)}" title="${escapeHtml(m.title || m.filename)}">
                <div class="mc-media-card-thumb">
                  ${thumbUrl ? `<img src="${thumbUrl}" alt="Media" style="width:100%;height:100%;object-fit:cover;">` : (isVid ? `<img src="./icons/mc_export_video.svg" style="width:32px;height:32px;opacity:0.7;">` : `<img src="./icons/mc_add_imagevideo.svg" style="width:32px;height:32px;opacity:0.7;">`)}
                </div>
                <div class="mc-media-card-name" title="${escapeHtml(m.title || m.filename)}">${escapeHtml(m.title || m.filename)}</div>
                <div class="mc-media-card-sub">${isVid ? 'Video' : 'Foto'}</div>
                <button class="mc-media-card-add-btn" title="Tambahkan ke Timeline">
                  <img src="./icons/mc_add_element.svg" alt="+">
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const fileInput = area.querySelector("#mc-input-media-upload");
    const uploadCard = area.querySelector("#mc-card-upload-media");

    if (uploadCard && fileInput) {
      uploadCard.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length > 0) {
          for (const file of files) {
            if (mcInternal.mcAddMediaFile) {
              await mcInternal.mcAddMediaFile(file);
            }
          }
          closeAddPopup();
        }
      });
    }

    area.querySelectorAll(".mc-media-card:not(.mc-media-upload-card)").forEach(card => {
      card.addEventListener("click", async () => {
        const fn = card.dataset.filename;
        const m = mediaList.find(x => x.filename === fn);
        if (m) {
          const meta = mcInternal.mcMeta ? mcInternal.mcMeta() : { w: 720, h: 1280, total: 5000 };
          const isVid = (m.type && m.type.startsWith("video")) || (m.filename && m.filename.endsWith(".mp4"));
          const uri = m.uri || ("mc:user:" + Date.now());
          const s = Math.round(Math.min(meta.w, meta.h) * 0.7);
          const xml = '<shape id="' + generateLayerId() + '" label="' + m.filename + '" startTime="' + (mcInternal.playheadTimeMs || 0) + '" endTime="' + ((mcInternal.playheadTimeMs || 0) + 3000) + '" fillType="media" fillImage="' + uri + '" mediaFillMode="' + (isVid ? "fit" : "fill") + '" s=".rect"><property name="size" type="vec2" value="' + s + ',' + s + '" /><transform><location value="' + Math.round(meta.w / 2) + ',' + Math.round(meta.h / 2) + ',0" /><scale value="1,1" /><rotation value="0" /></transform></shape>';
          if (mcInternal.mcParseLayer && mcInternal.mcAddLayer) {
            const layer = mcInternal.mcParseLayer(xml);
            if (layer) await mcInternal.mcAddLayer(layer, m.filename);
          }
          closeAddPopup();
        }
      });
    });
  }

  function renderAddAudio(area) {
    stopAudioPreview();
    const sampleTracks = [
      { id: "beraksi", name: "Beraksi", dur: "03:28", durMs: 208000, src: "./preset/Beraksi.mp3", art: "🎵" },
      { id: "cyber_pulse", name: "Cyber Pulse", dur: "00:15", durMs: 15000, synth: "synth_pulse", art: "⚡" },
      { id: "dramatic_hit", name: "Dramatic Hit", dur: "00:08", durMs: 8000, synth: "dramatic_hit", art: "💥" },
      { id: "upbeat_pop", name: "Upbeat Pop", dur: "00:20", durMs: 20000, synth: "upbeat_pop", art: "✨" }
    ];

    area.innerHTML = `
      <div class="mc-audio-add-panel">
        <div class="mc-audio-list-scroller" id="mc-add-audio-list">
          <div class="mc-audio-card mc-audio-upload-card" id="mc-card-upload-audio">
            <input type="file" id="mc-input-audio-upload" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg" style="display:none;">
            <div class="mc-audio-card-thumb upload">
              <img src="./icons/mc_add_audio.svg" alt="Upload">
            </div>
            <div class="mc-audio-card-name">Pilih Audio</div>
            <div class="mc-audio-card-dur">File Lokal</div>
            <button class="mc-audio-card-add-btn" id="mc-btn-choose-file" title="Pilih File Audio">
              <img src="./icons/mc_add_element.svg" alt="+">
            </button>
          </div>

          ${sampleTracks.map(t => `
            <div class="mc-audio-card" data-id="${t.id}" data-name="${t.name}" data-dur="${t.dur}" data-dur-ms="${t.durMs}" data-src="${t.src || ''}" data-synth="${t.synth || ''}">
              <div class="mc-audio-card-thumb">
                <div class="mc-audio-card-art">${t.art}</div>
              </div>
              <div class="mc-audio-card-name" title="${t.name}">${t.name}</div>
              <div class="mc-audio-card-dur">${t.dur}</div>
              <button class="mc-audio-preview-btn" title="Dengarkan">
                <img src="./icons/mc_play.svg" alt="Play">
              </button>
              <button class="mc-audio-card-add-btn" title="Tambahkan ke Timeline">
                <img src="./icons/mc_add_element.svg" alt="+">
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const fileInput = area.querySelector("#mc-input-audio-upload");
    const uploadCard = area.querySelector("#mc-card-upload-audio");
    if (uploadCard && fileInput) {
      uploadCard.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", e => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          stopAudioPreview();
          addAudioLayer(file);
          closeAddPopup();
        }
      });
    }

    area.querySelectorAll(".mc-audio-card:not(.mc-audio-upload-card)").forEach(card => {
      const previewBtn = card.querySelector(".mc-audio-preview-btn");
      const addBtn = card.querySelector(".mc-audio-card-add-btn");
      const trackName = card.dataset.name;
      const durMs = Number(card.dataset.durMs) || 5000;
      const srcUrl = card.dataset.src;
      const synthType = card.dataset.synth;

      async function getTrackBlobOrUrl() {
        if (srcUrl) return srcUrl;
        if (synthType) {
          return createSynthesizedAudioBlob(synthType, durMs / 1000);
        }
        return "./preset/Beraksi.mp3";
      }

      if (previewBtn) {
        previewBtn.addEventListener("click", async e => {
          e.stopPropagation();
          if (activePreviewCard === card) {
            stopAudioPreview();
            return;
          }
          stopAudioPreview();
          const target = await getTrackBlobOrUrl();
          const playUrl = typeof target === "string" ? target : URL.createObjectURL(target);
          const aud = new Audio(playUrl);
          activePreviewAudio = aud;
          activePreviewCard = card;
          card.classList.add("is-playing");
          const icon = previewBtn.querySelector("img");
          if (icon) icon.src = "./icons/mc_cue_collapse.svg";

          aud.addEventListener("ended", () => stopAudioPreview());
          aud.addEventListener("error", () => stopAudioPreview());
          aud.play().catch(() => stopAudioPreview());
        });
      }

      if (addBtn) {
        addBtn.addEventListener("click", async e => {
          e.stopPropagation();
          stopAudioPreview();
          const target = await getTrackBlobOrUrl();
          if (typeof target === "string") {
            addAudioLayer({ name: trackName + ".mp3", url: target }, trackName, durMs);
          } else {
            const f = new File([target], trackName + ".wav", { type: "audio/wav" });
            addAudioLayer(f, trackName, durMs);
          }
          closeAddPopup();
        });
      }
    });
  }

  function openAddPopup() {
    const pop = document.getElementById("mc-add-popup");
    const fab = document.getElementById("mc-fab-add");
    if (pop) pop.style.display = "flex";
    if (fab) fab.style.display = "none";
    uiState.isAddPopupOpen = true;
  }

  function closeAddPopup() {
    stopAudioPreview();
    const pop = document.getElementById("mc-add-popup");
    const fab = document.getElementById("mc-fab-add");
    if (pop) pop.style.display = "none";
    if (fab) fab.style.display = "block";
    uiState.isAddPopupOpen = false;
  }

registerUiAction('addTextLayer', addTextLayer);
registerUiAction('closeAddPopup', closeAddPopup);
export { renderAddShapes, renderAddObjects, addShapeLayer, addTextLayer, addAudioLayer, renderAddMedia, renderAddAudio, openAddPopup, closeAddPopup };
