import { escapeHtml, generateLayerId, getAspectClass, calcDimensions } from './dom-formatting.js';
import { mcInternal, uiState, registerUiAction, callUiAction, getUiAction } from './ui-store.js';
import { MC_FONTS } from '../catalog/fonts-catalog.js';

  let activeTextEditorLayer = null;
  let textEditSnapBefore = null;
  let currentActiveTextPopup = null;

  function ensureGoogleFont(fontName) {
    if (!fontName || fontName === "Roboto" || fontName === "sans-serif") return;
    if (document.querySelector(`link[data-font="${fontName}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.dataset.font = fontName;
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontName).replace(/%20/g, "+")}:wght@300;400;500;600;700;800;900&display=swap`;
    document.head.appendChild(link);
    if (document.fonts && document.fonts.load) {
      document.fonts.load(`16px "${fontName}"`).then(() => {
        if (mcInternal && mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
      }).catch(() => {});
    }
  }

  function openTextPopup(type, triggerBtn) {
    if (currentActiveTextPopup === type) {
      closeTextPopups();
      return;
    }
    closeTextPopups();
    if (type === "font") {
      populateMiniFontList();
    }
    const popupMap = {
      font: document.getElementById("mc-text-font-popup"),
      size: document.getElementById("mc-text-size-popup"),
      spacing: document.getElementById("mc-text-spacing-popup"),
      color: document.getElementById("mc-text-color-popup")
    };
    const targetPopup = popupMap[type];
    const backdrop = document.getElementById("mc-text-popup-backdrop");
    if (!targetPopup) return;

    if (triggerBtn) {
      const rect = triggerBtn.getBoundingClientRect();
      const connector = targetPopup.querySelector(".mc-text-popup-connector");
      if (connector) {
        const offset = Math.max(12, Math.min(window.innerWidth - 30, rect.left + rect.width / 2 - 8));
        connector.style.left = offset + "px";
      }
    }

    if (backdrop) backdrop.style.display = "block";
    targetPopup.classList.add("open");
    currentActiveTextPopup = type;
  }

  function closeTextPopups() {
    const popups = document.querySelectorAll(".mc-text-popup");
    popups.forEach(p => p.classList.remove("open"));
    const backdrop = document.getElementById("mc-text-popup-backdrop");
    if (backdrop) backdrop.style.display = "none";
    currentActiveTextPopup = null;
  }

  function populateMiniFontList() {
    const container = document.getElementById("mc-text-minifont-list");
    if (!container) return;
    container.innerHTML = "";
    const activeFont = (activeTextEditorLayer && activeTextEditorLayer.font) || "Roboto";

    MC_FONTS.slice(0, 12).forEach(f => {
      ensureGoogleFont(f.family);
      const item = document.createElement("div");
      item.className = "mc-mini-font-item" + (f.name === activeFont ? " active" : "");
      item.innerHTML = `
        <div class="mc-mini-font-preview" style="font-family:'${f.family}', sans-serif;">Ag</div>
        <div class="mc-mini-font-name">${f.name}</div>
      `;
      item.addEventListener("click", () => {
        applyFont(f.name);
        closeTextPopups();
      });
      container.appendChild(item);
    });
  }

  function populateFontBrowserGrid(filterText = "") {
    const grid = document.getElementById("mc-fb-grid");
    if (!grid) return;
    grid.innerHTML = "";
    const activeFont = (activeTextEditorLayer && activeTextEditorLayer.font) || "Roboto";
    const q = filterText.toLowerCase().trim();

    const filtered = MC_FONTS.filter(f => !q || f.name.toLowerCase().includes(q));

    filtered.forEach(f => {
      ensureGoogleFont(f.family);
      const card = document.createElement("div");
      card.className = "mc-fb-card" + (f.name === activeFont ? " active" : "");
      card.innerHTML = `
        <div class="mc-fb-card-preview" style="font-family:'${f.family}', sans-serif;">MotionCraft</div>
        <div class="mc-fb-card-name">${f.name}</div>
      `;
      card.addEventListener("click", () => {
        applyFont(f.name);
        const modal = document.getElementById("mc-font-browser-modal");
        if (modal) modal.classList.remove("open");
      });
      grid.appendChild(card);
    });
  }

  function applyFont(fontName) {
    if (!activeTextEditorLayer) return;
    activeTextEditorLayer.font = fontName;
    ensureGoogleFont(fontName);
    const fontLabel = document.getElementById("mc-text-font-label");
    if (fontLabel) fontLabel.textContent = fontName;
    populateMiniFontList();
    mcInternal.isDirty = true;
    if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }

  function applyFontSize(sz) {
    if (!activeTextEditorLayer) return;
    const safeSize = Math.max(6, Math.min(300, sz));
    activeTextEditorLayer.fontSize = safeSize;
    const label = document.getElementById("mc-text-size-label");
    const stepperVal = document.getElementById("mc-text-size-stepper-val");
    const slider = document.getElementById("mc-text-size-slider");
    if (label) label.textContent = safeSize + " pt";
    if (stepperVal) stepperVal.textContent = safeSize + " pt";
    if (slider) slider.value = safeSize;
    mcInternal.isDirty = true;
    if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }

  function applyTextAlign(align) {
    if (!activeTextEditorLayer) return;
    activeTextEditorLayer.align = align;
    const img = document.getElementById("mc-img-text-align");
    const iconMap = {
      left: "./icons/mc_textalign_left.svg",
      center: "./icons/mc_textalign_center.svg",
      right: "./icons/mc_textalign_right.svg",
      justify: "./icons/mc_textalign_justify.svg"
    };
    if (img) img.src = iconMap[align] || iconMap.center;
    mcInternal.isDirty = true;
    if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }

  function applyLetterSpacing(val) {
    if (!activeTextEditorLayer) return;
    activeTextEditorLayer.letterSpacing = val;
    const display = document.getElementById("mc-letter-spacing-val");
    if (display) display.textContent = (val > 0 ? "+" : "") + val.toFixed(2) + " em";
    const slider = document.getElementById("mc-letter-spacing-slider");
    if (slider) slider.value = val;
    mcInternal.isDirty = true;
    if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }

  function applyLineSpacing(val) {
    if (!activeTextEditorLayer) return;
    activeTextEditorLayer.lineSpacing = val;
    const display = document.getElementById("mc-line-spacing-val");
    if (display) display.textContent = val.toFixed(2) + "×";
    const slider = document.getElementById("mc-line-spacing-slider");
    if (slider) slider.value = val;
    mcInternal.isDirty = true;
    if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }

  function parseHexToRgbaArr(hexStr) {
    let hex = String(hexStr || "#ffffffff").trim().replace(/^#/, "");
    if (hex.length === 3) hex = hex.split("").map(c => c + c).join("") + "ff";
    else if (hex.length === 6) hex += "ff";
    else if (hex.length === 8) {}
    else hex = "ffffffff";
    const r = (parseInt(hex.slice(0, 2), 16) || 0) / 255;
    const g = (parseInt(hex.slice(2, 4), 16) || 0) / 255;
    const b = (parseInt(hex.slice(4, 6), 16) || 0) / 255;
    const a = (parseInt(hex.slice(6, 8), 16) || 255) / 255;
    return [r, g, b, a];
  }

  function applyTextColor(hex) {
    if (!activeTextEditorLayer) return;
    activeTextEditorLayer.color = hex;
    activeTextEditorLayer.fillColor = parseHexToRgbaArr(hex);

    const swatchCircle = document.getElementById("mc-text-color-swatch");
    if (swatchCircle) swatchCircle.style.background = hex;

    const hexIn = document.getElementById("mc-text-hex-input");
    if (hexIn) hexIn.value = hex.toUpperCase();

    const nativePicker = document.getElementById("mc-text-native-picker");
    if (nativePicker) nativePicker.value = hex.slice(0, 7);

    const swatches = document.querySelectorAll(".mc-text-swatch");
    swatches.forEach(s => {
      s.classList.toggle("active", s.dataset.color.toLowerCase() === hex.toLowerCase());
    });

    mcInternal.isDirty = true;
    if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
  }

  function populateColorSwatches() {
    const grid = document.getElementById("mc-text-swatches-grid");
    if (!grid) return;
    grid.innerHTML = "";
    const colorSwatches = [
      "#ffffff", "#000000", "#808080", "#c0c0c0",
      "#ff3b30", "#ff9500", "#ffcc00", "#34c759",
      "#00ffa8", "#00c7be", "#30b0c7", "#007aff",
      "#5856d6", "#af52de", "#ff2d55", "#a2845e"
    ];
    const curColor = (activeTextEditorLayer && (activeTextEditorLayer.color || "#ffffff")).toLowerCase();

    colorSwatches.forEach(c => {
      const s = document.createElement("div");
      s.className = "mc-text-swatch" + (c.toLowerCase() === curColor ? " active" : "");
      s.dataset.color = c;
      s.style.background = c;
      s.addEventListener("click", () => applyTextColor(c));
      grid.appendChild(s);
    });
  }

  function openTextEditor(layer) {
    if (!layer || layer.tag !== "text") return;
    activeTextEditorLayer = layer;
    textEditSnapBefore = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;

    const navDefault = document.getElementById("mc-navbar-default");
    const navElem = document.getElementById("mc-navbar-element");
    const navLiveShape = document.getElementById("mc-navbar-liveshape");
    const navEditPoints = document.getElementById("mc-navbar-editpoints");
    const navDrawing = document.getElementById("mc-navbar-drawing");
    const navTextEdit = document.getElementById("mc-navbar-textedit");
    const elemPanel = document.getElementById("mc-element-edit-panel");
    const tlView = document.getElementById("mc-timeline-view");
    const textEditBar = document.getElementById("mc-text-edit-bar");
    const inputBox = document.getElementById("mc-text-input-box");

    if (navDefault) navDefault.style.display = "none";
    if (navElem) navElem.style.display = "none";
    if (navLiveShape) navLiveShape.style.display = "none";
    if (navEditPoints) navEditPoints.style.display = "none";
    if (navDrawing) navDrawing.style.display = "none";
    if (navTextEdit) navTextEdit.style.display = "flex";

    if (elemPanel) elemPanel.style.display = "none";
    if (tlView) tlView.style.display = "none";
    if (textEditBar) textEditBar.style.display = "block";

    if (inputBox) {
      inputBox.value = layer.textContent || "";
      setTimeout(() => {
        inputBox.focus();
        inputBox.setSelectionRange(inputBox.value.length, inputBox.value.length);
      }, 50);
    }

    applyTextAlign(layer.align || "center");
    const fontName = layer.font || "Roboto";
    ensureGoogleFont(fontName);
    const fontLabel = document.getElementById("mc-text-font-label");
    if (fontLabel) fontLabel.textContent = fontName;

    const sz = layer.fontSize || 28;
    applyFontSize(sz);

    const letSp = layer.letterSpacing !== undefined ? layer.letterSpacing : 0;
    applyLetterSpacing(letSp);

    const lineSp = layer.lineSpacing !== undefined ? layer.lineSpacing : 1;
    applyLineSpacing(lineSp);

    let hexColor = "#ffffff";
    if (layer.color) hexColor = layer.color;
    else if (Array.isArray(layer.fillColor)) {
      const r = Math.round((layer.fillColor[0] || 0) * 255).toString(16).padStart(2, "0");
      const g = Math.round((layer.fillColor[1] || 0) * 255).toString(16).padStart(2, "0");
      const b = Math.round((layer.fillColor[2] || 0) * 255).toString(16).padStart(2, "0");
      hexColor = `#${r}${g}${b}`;
    }
    applyTextColor(hexColor);

    populateMiniFontList();
    populateColorSwatches();
    closeTextPopups();
  }

  function closeTextEditor(commit = true) {
    if (!activeTextEditorLayer) return;
    if (commit && textEditSnapBefore && mcInternal.pushUndo) {
      mcInternal.pushUndo(textEditSnapBefore);
      if (mcInternal.appendLogMessage) mcInternal.appendLogMessage(`[EDIT] Selesai edit teks: ${activeTextEditorLayer.label || "Teks"}`);
    }

    closeTextPopups();
    const modal = document.getElementById("mc-font-browser-modal");
    if (modal) modal.classList.remove("open");

    const navTextEdit = document.getElementById("mc-navbar-textedit");
    const navElem = document.getElementById("mc-navbar-element");
    const navDefault = document.getElementById("mc-navbar-default");
    const elemPanel = document.getElementById("mc-element-edit-panel");
    const tlView = document.getElementById("mc-timeline-view");
    const textEditBar = document.getElementById("mc-text-edit-bar");

    if (navTextEdit) navTextEdit.style.display = "none";
    if (textEditBar) textEditBar.style.display = "none";

    if (uiState.currentSelectedLayer) {
      if (navElem) navElem.style.display = "flex";
      if (elemPanel) elemPanel.style.display = "flex";
    } else {
      if (navDefault) navDefault.style.display = "flex";
      if (tlView) tlView.style.display = "flex";
    }

    activeTextEditorLayer = null;
    textEditSnapBefore = null;
  }

  function initTextEditorEvents() {
    const btnAlign = document.getElementById("mc-btn-text-align");
    const btnFont = document.getElementById("mc-btn-text-font");
    const btnSize = document.getElementById("mc-btn-text-size");
    const btnSpacing = document.getElementById("mc-btn-text-spacing");
    const btnColor = document.getElementById("mc-btn-text-color");
    const btnOk = document.getElementById("mc-btn-text-ok");
    const backdrop = document.getElementById("mc-text-popup-backdrop");
    const inputBox = document.getElementById("mc-text-input-box");

    if (btnAlign) {
      btnAlign.addEventListener("click", () => {
        if (!activeTextEditorLayer) return;
        const cycle = ["left", "center", "right", "justify"];
        const curIdx = cycle.indexOf(activeTextEditorLayer.align || "center");
        const next = cycle[(curIdx + 1) % cycle.length];
        applyTextAlign(next);
      });
    }

    if (btnFont) btnFont.addEventListener("click", () => openTextPopup("font", btnFont));
    if (btnSize) btnSize.addEventListener("click", () => openTextPopup("size", btnSize));
    if (btnSpacing) btnSpacing.addEventListener("click", () => openTextPopup("spacing", btnSpacing));
    if (btnColor) btnColor.addEventListener("click", () => openTextPopup("color", btnColor));
    if (backdrop) backdrop.addEventListener("click", closeTextPopups);
    if (btnOk) btnOk.addEventListener("click", () => closeTextEditor(true));

    if (inputBox) {
      inputBox.addEventListener("input", function() {
        if (!activeTextEditorLayer) return;
        activeTextEditorLayer.textContent = this.value;
        mcInternal.isDirty = true;
        if (mcInternal.renderEngine) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs);
      });
    }

    const btnSizeMinus = document.getElementById("mc-btn-size-minus");
    const btnSizePlus = document.getElementById("mc-btn-size-plus");
    const sliderSize = document.getElementById("mc-text-size-slider");

    if (btnSizeMinus) {
      btnSizeMinus.addEventListener("click", () => {
        if (!activeTextEditorLayer) return;
        applyFontSize((activeTextEditorLayer.fontSize || 28) - 2);
      });
    }
    if (btnSizePlus) {
      btnSizePlus.addEventListener("click", () => {
        if (!activeTextEditorLayer) return;
        applyFontSize((activeTextEditorLayer.fontSize || 28) + 2);
      });
    }
    if (sliderSize) {
      sliderSize.addEventListener("input", function() {
        applyFontSize(parseInt(this.value, 10));
      });
    }

    const sliderLetter = document.getElementById("mc-letter-spacing-slider");
    const sliderLine = document.getElementById("mc-line-spacing-slider");
    const btnResetSpacing = document.getElementById("mc-btn-spacing-reset");

    if (sliderLetter) {
      sliderLetter.addEventListener("input", function() {
        applyLetterSpacing(parseFloat(this.value));
      });
    }
    if (sliderLine) {
      sliderLine.addEventListener("input", function() {
        applyLineSpacing(parseFloat(this.value));
      });
    }
    if (btnResetSpacing) {
      btnResetSpacing.addEventListener("click", () => {
        applyLetterSpacing(0);
        applyLineSpacing(1);
      });
    }

    const btnEyedropper = document.getElementById("mc-btn-text-eyedropper");
    const nativePicker = document.getElementById("mc-text-native-picker");
    const hexInput = document.getElementById("mc-text-hex-input");

    if (btnEyedropper) {
      btnEyedropper.addEventListener("click", async () => {
        if (window.EyeDropper) {
          try {
            const res = await new window.EyeDropper().open();
            if (res && res.sRGBHex) applyTextColor(res.sRGBHex);
          } catch (e) {}
        } else if (nativePicker) {
          nativePicker.click();
        }
      });
    }

    if (nativePicker) {
      nativePicker.addEventListener("input", function() {
        applyTextColor(this.value);
      });
    }

    if (hexInput) {
      hexInput.addEventListener("input", function() {
        let v = this.value.trim();
        if (!v.startsWith("#")) v = "#" + v;
        if (/^#[0-9a-fA-F]{6}$/.test(v) || /^#[0-9a-fA-F]{8}$/.test(v)) {
          applyTextColor(v);
        }
      });
    }

    const btnViewAllFonts = document.getElementById("mc-btn-view-all-fonts");
    const modalFontBrowser = document.getElementById("mc-font-browser-modal");
    const btnFbBack = document.getElementById("mc-btn-fb-back");
    const fbSearch = document.getElementById("mc-fb-search-input");
    const btnFbImport = document.getElementById("mc-btn-fb-import");
    const fbFileInput = document.getElementById("mc-fb-file-input");

    if (btnViewAllFonts) {
      btnViewAllFonts.addEventListener("click", () => {
        closeTextPopups();
        if (modalFontBrowser) {
          modalFontBrowser.classList.add("open");
          populateFontBrowserGrid();
        }
      });
    }

    if (btnFbBack && modalFontBrowser) {
      btnFbBack.addEventListener("click", () => {
        modalFontBrowser.classList.remove("open");
      });
    }

    if (fbSearch) {
      fbSearch.addEventListener("input", function() {
        populateFontBrowserGrid(this.value);
      });
    }

    if (btnFbImport && fbFileInput) {
      btnFbImport.addEventListener("click", () => fbFileInput.click());
      fbFileInput.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const fontName = file.name.replace(/\.[^/.]+$/, "");
        const reader = new FileReader();
        reader.onload = async (ev) => {
          try {
            const font = new FontFace(fontName, ev.target.result);
            await font.load();
            document.fonts.add(font);
            if (mcInternal.renderEngine) {
              if (!mcInternal.renderEngine.customFonts) mcInternal.renderEngine.customFonts = new Map();
              mcInternal.renderEngine.customFonts.set(fontName, fontName);
            }
            MC_FONTS.unshift({ name: fontName, family: fontName, popular: true });
            applyFont(fontName);
            if (modalFontBrowser) modalFontBrowser.classList.remove("open");
          } catch (err) {
            alert("Gagal memuat file font: " + err.message);
          }
        };
        reader.readAsArrayBuffer(file);
      });
    }
  }

export function getActiveTextEditorLayer() { return activeTextEditorLayer; }
registerUiAction('openTextEditor', openTextEditor);
registerUiAction('closeTextEditor', closeTextEditor);
export { closeTextPopups, openTextEditor, closeTextEditor, initTextEditorEvents, ensureGoogleFont };
