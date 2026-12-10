import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { parseEffectXml } from '../effects/xml-parser.js';
import { computeNormalizedLayerProgress, parseShapeXml, evaluateMediaTimeSec } from './geometry.js';
import { setEffectFetcher } from '../effects/webgl-engine.js';

export function initRuntimeEffectsLoader() {
function codecInfo(a, b, c = 0) {
  let layerInfo = document.getElementById("layer-info");
  if (!layerInfo || !sharedRuntimeState.activeScene) return;
  sharedRuntimeState.liveInspectorBindings = [], sharedRuntimeState.inspectedLayer = a, sharedRuntimeState.inspectedLayerIndex = b;
  let primaryEntryList = sharedRuntimeState.activeParentRef(),
    secondaryNotifyFn = primaryEntryList.scene && primaryEntryList.scene.totalTime ? primaryEntryList.scene.totalTime : sharedRuntimeState.activeScene.totalTime || 1,
    secondaryCancelFn = a.startTime || 0,
    secondaryCharOffset = a.endTime || secondaryNotifyFn,
    primaryColumnEl = sharedRuntimeState.getLayerPreviewStyle(a),
    secondaryCleanupFn = a.fillVideo || a.fillImage || '',
    secondarySlotIndex = secondaryCleanupFn ? sharedRuntimeState.activeSliderEl(sharedRuntimeState.mediaUriMap.get(secondaryCleanupFn) || secondaryCleanupFn) : null,
    secondaryDeltaMs = secondaryCleanupFn && (sharedRuntimeState.mediaUriMap.get(secondaryCleanupFn) || secondarySlotIndex && secondarySlotIndex.name) || '',
    primaryOutputList = sharedRuntimeState.isLayerHidden(a),
    secondaryRateVal = c > 0 || sharedRuntimeState.groupStack.length > 0,
    primaryFooterEl = sharedRuntimeState.collectLayerEffectSummaries(a),
    primaryEndMs = [["Urutan", b + 1 + " dari " + primaryEntryList.layers.length + (sharedRuntimeState.groupStack.length ? " (scene " + sharedRuntimeState.groupStack.length + ')' : '')], ["Jenis", a.tag || '-'], ["Isi", a.fillType || '-'], ["Mulai", (secondaryCancelFn / 1000).toFixed(2) + 's' + (secondaryRateVal ? " (lokal)" : '')], ["Selesai", (secondaryCharOffset / 1000).toFixed(2) + 's' + (secondaryRateVal ? " (lokal)" : '')], ["Durasi", ((secondaryCharOffset - secondaryCancelFn) / 1000).toFixed(2) + 's'], ["Blend", a.blendMode && a.blendMode !== "normal" ? a.blendMode : "normal"]];
  if (a.shapeType && a.shapeType !== ".rect" && primaryEndMs.push(["Bentuk", a.shapeType]), a.tag === "text" && primaryEndMs.push(["Teks", (a.textContent || '').slice(0, 140) || '-']), (a.inTime || a.outTime) && primaryEndMs.push(["Potong sumber", (a.inTime || 0) / 1000 + "s - " + (a.outTime || 0) / 1000 + 's']), secondaryCleanupFn && primaryEndMs.push([a.fillVideo ? "Video" : "Gambar", secondaryDeltaMs || secondaryCleanupFn]), a.fillAudio && primaryEndMs.push(["Audio", a.fillAudio]), a.tag === "audio") {
    let slice = (a.src || '').replace(/^content:\/\/.*\//, '').replace(/^mc:/, "mc:").slice(0, 60);
    primaryEndMs.push(["Sumber audio", slice || '-']), (a.inTime || a.outTime) && primaryEndMs.push(["Potong audio", (a.inTime || 0) / 1000 + "s → " + (a.outTime || 0) / 1000 + 's']);
  }
  let secondaryGainVal = null,
    siblingEl = false;
  if (a.tag === "text") {
    let secondaryByteOffset = a.font || '';
    if (secondaryByteOffset.includes("imported?name=")) {
      let match = secondaryByteOffset.match(/name=([^&]+)/);
      match && (secondaryGainVal = decodeURIComponent(match[1]).replace(/\.[^/.]+$/, ''), siblingEl = sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.customFonts && (sharedRuntimeState.renderEngine.customFonts.has(secondaryGainVal) || sharedRuntimeState.renderEngine.customFonts.has(match[1])), primaryEndMs.push(["Font", '\x22' + secondaryGainVal + '\x22 ' + (siblingEl ? "(Font kustom aktif)" : "(Font kustom — perlu diimport)")]));
    } else secondaryByteOffset && primaryEndMs.push(["Font", secondaryByteOffset]);
  }
  let secondaryWidthPx = sharedRuntimeState.isGroupContainerLayer(a) ? "<div class=\"li-group\"><div class=\"li-group-head\"><span>Isi grup</span><b>" + a.scene.layers.length + " layer</b></div></div>" : '',
    secondaryHeightPx = primaryFooterEl.length ? "<div class=\"li-fx\">" + primaryFooterEl.map((secondaryCanvasCtx, activeLayerItem) => "\n              <div class=\"li-fx-item\" data-fx-idx=\"" + activeLayerItem + "\">\n                <div class=\"li-fx-name\">\n                  <label class=\"check\" style=\"margin:0;font-size:inherit;display:inline-flex;align-items:center;gap:4px\">\n                    <input type=\"checkbox\" class=\"fx-toggle-cb\" data-fx-i=\"" + activeLayerItem + '\x22 ' + (a.effects[activeLayerItem] && (a.effects[activeLayerItem].disabled || a.effects[activeLayerItem].hidden === true || a.effects[activeLayerItem].hidden === "true") ? '' : "checked") + ">\n                    <span>" + sharedRuntimeState.activeHandlerFn(secondaryCanvasCtx.name) + "</span>\n                  </label>\n                  <span class=\"li-fx-state\" data-state=\"" + activeLayerItem + "\"></span>\n                </div>\n                " + (secondaryCanvasCtx.params.length ? "<div class=\"li-fx-params\">" + secondaryCanvasCtx.params.map((primaryFrameTime, secondaryLineOffset) => "<span data-pi=\"" + activeLayerItem + ':' + secondaryLineOffset + "\"></span>").join(" · ") + "</div>" : '') + "\n              </div>").join('') + "</div>" : '';
  layerInfo.innerHTML = "\n        <div class=\"li-head\"><span class=\"li-dot\" style=\"background:" + primaryColumnEl.bg + "\"></span><strong>" + sharedRuntimeState.activeHandlerFn(a.label || a.id || "Layer") + "</strong></div>\n        <div class=\"li-thumb\"></div>\n        <table class=\"li-table\">" + primaryEndMs.map(([secondaryCanvasCtx, primaryFrameTime]) => "<tr><td>" + sharedRuntimeState.activeHandlerFn(secondaryCanvasCtx) + "</td><td>" + sharedRuntimeState.activeHandlerFn(primaryFrameTime) + "</td></tr>").join('') + "</table>\n        " + secondaryWidthPx + "\n        " + secondaryHeightPx + "\n        <div class=\"li-actions\">\n            " + (sharedRuntimeState.isInspectorAdvanced() ? "<button type=\"button\" class=\"btn sm primary\" data-act=\"addFx\">+ Tambah Efek</button>" : '') + "\n            <button type=\"button\" class=\"btn sm\" data-act=\"seek\">Ke awal layer</button>\n            <button type=\"button\" class=\"btn sm\" data-act=\"toggle\">" + (primaryOutputList ? "Tampilkan layer" : "Sembunyikan layer") + "</button>\n            " + (secondaryCleanupFn ? "<button type=\"button\" class=\"btn sm\" data-act=\"replaceMedia\">Ganti media</button>" : '') + "\n            " + (sharedRuntimeState.isInspectorAdvanced() ? "<button type=\"button\" class=\"btn sm\" data-act=\"viewXml\">Lihat XML</button>" : '') + "\n            " + (secondaryGainVal ? "<button type=\"button\" class=\"btn sm primary\" data-act=\"uploadFont\" data-font=\"" + sharedRuntimeState.activeHandlerFn(secondaryGainVal) + '\x22>' + (siblingEl ? "Ganti Font" : "Import Font (.ttf/.otf)") + "</button>" : '') + "\n            " + (sharedRuntimeState.isGroupContainerLayer(a) ? "<button type=\"button\" class=\"btn sm\" data-act=\"open\">Buka grup</button>" : '') + "\n        </div>";
  let querySelector = layerInfo.querySelector("[data-act=\"addFx\"]");
  querySelector && querySelector.addEventListener("click", () => secondaryAlphaVal(a, b, c));
  let querySelector2 = layerInfo.querySelector(".li-thumb");
  secondaryDeltaMs ? querySelector2.appendChild(sharedRuntimeState.createMediaThumbnail(secondaryDeltaMs, "thumb lg")) : querySelector2.remove(), layerInfo.querySelector("[data-act=\"seek\"]").addEventListener("click", () => sharedRuntimeState.seekPlayheadMs(c + secondaryCancelFn)), layerInfo.querySelector("[data-act=\"toggle\"]").addEventListener("click", () => sharedRuntimeState.toggleLayerVisibility(a));
  let querySelector3 = layerInfo.querySelector("[data-act=\"open\"]");
  querySelector3 && querySelector3.addEventListener("click", () => sharedRuntimeState.enterGroupScene(a));
  let querySelector4 = layerInfo.querySelector("[data-act=\"replaceMedia\"]");
  querySelector4 && querySelector4.addEventListener("click", () => {
    let secondaryByteOffset = sharedRuntimeState.mediaUriMap.get(secondaryCleanupFn) || secondaryCleanupFn;
    sharedRuntimeState.bind(secondaryByteOffset, secondaryCanvasCtx => {
      let newUri2 = "mc:user:" + Date.now() + ":" + Math.floor(Math.random() * 1e5);
      sharedRuntimeState.mediaUriMap.set(newUri2, secondaryCanvasCtx);
      if (!sharedRuntimeState.activeScene.media) sharedRuntimeState.activeScene.media = [];
      sharedRuntimeState.activeScene.media.push({ uri: newUri2, filename: secondaryCanvasCtx, title: secondaryCanvasCtx, type: "image/png" });
      if (a.fillVideo) { a.fillVideo = newUri2; a.fillImage = ''; }
      else { a.fillImage = newUri2; a.fillVideo = ''; }
      sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.setImages(sharedRuntimeState.collectImageMediaMap()), sharedRuntimeState.isDirty = true, sharedRuntimeState.appendLogMessage("[MEDIA] Layer \"" + (a.label || a.id) + "\" memakai media \"" + secondaryCanvasCtx + '\" (khusus kelompok/layer ini).'), codecInfo(a, b, c);
    }, "Ganti media — " + (a.label || a.id || "layer"));
  });
  let querySelector5 = layerInfo.querySelector("[data-act=\"viewXml\"]");
  querySelector5 && querySelector5.addEventListener("click", () => {
    let layerXmlDlg = document.getElementById("layerXmlDlg"),
      layerXmlBody = document.getElementById("layerXmlBody"),
      layerXmlTitle = document.getElementById("layerXmlTitle");
    layerXmlTitle && (layerXmlTitle.textContent = "XML — " + (a.label || a.id || a.tag)), layerXmlBody && (layerXmlBody.textContent = a.sourceXml || "(sumber XML tidak tersedia)"), layerXmlDlg && layerXmlDlg.showModal && layerXmlDlg.showModal();
  }), layerInfo.querySelectorAll(".fx-toggle-cb").forEach(secondaryCanvasCtx => {
    secondaryCanvasCtx.addEventListener("change", primaryFrameTime => {
      let number = Number(primaryFrameTime.target.dataset.fxI);
      if (a.effects && a.effects[number]) {
        let secondaryByteOffset = !primaryFrameTime.target.checked;
        a.effects[number].disabled = secondaryByteOffset, a.effects[number].hidden = secondaryByteOffset, sharedRuntimeState.isDirty = true, sharedRuntimeState.appendLogMessage("[DEBUG FX] Efek \"" + (primaryFooterEl[number] ? primaryFooterEl[number].name : number) + "\" pada layer \"" + a.id + '\x22 ' + (secondaryByteOffset ? "DIMATIKAN" : "DIDAFTARKAN/DIAKTIFKAN") + '.'), typeof sharedRuntimeState.activeGainVal == "function" && sharedRuntimeState.activeGainVal(a);
      }
    });
  }), typeof sharedRuntimeState.activeGainVal == "function" && sharedRuntimeState.activeGainVal(a);
  let querySelector6 = layerInfo.querySelector("[data-act=\"uploadFont\"]");
  querySelector6 && querySelector6.addEventListener("click", () => {
    let secondaryByteOffset = querySelector6.dataset.font,
      inputEl = document.createElement("input");
    inputEl.type = "file", inputEl.accept = ".ttf,.otf,.woff,.woff2", inputEl.onchange = async secondaryCanvasCtx => {
      let secondaryByteCount = secondaryCanvasCtx.target.files[0];
      if (secondaryByteCount) try {
        await window.MC.loadFont(secondaryByteOffset, secondaryByteCount), alert("Font \"" + secondaryByteOffset + "\" berhasil diupload dan dipakai."), codecInfo(a, b, c);
      } catch (secondaryFrameCount) {
        console.error(secondaryFrameCount), alert("Gagal mengupload font: " + secondaryFrameCount.message);
      }
    }, inputEl.click();
  });
  for (let n = 0; n < primaryFooterEl.length; n++) {
    let secondaryByteOffset = primaryFooterEl[n],
      querySelector7 = layerInfo.querySelector("[data-state=\"" + n + '\x22]');
    querySelector7 && sharedRuntimeState.liveInspectorBindings.push({
      el: querySelector7,
      text: () => secondaryByteOffset.state || (sharedRuntimeState.playheadTimeMs - c >= secondaryCancelFn && sharedRuntimeState.playheadTimeMs - c < secondaryCharOffset ? "aktif" : "luar waktu")
    });
    for (let primaryComputeFn = 0; primaryComputeFn < secondaryByteOffset.params.length; primaryComputeFn++) {
      let querySelector8 = layerInfo.querySelector("[data-pi=\"" + n + ':' + primaryComputeFn + '\x22]');
      querySelector8 && sharedRuntimeState.liveInspectorBindings.push({
        el: querySelector8,
        text: () => sharedRuntimeState.activeStageEl(secondaryByteOffset.params[primaryComputeFn], secondaryByteOffset.definition, computeNormalizedLayerProgress(a, sharedRuntimeState.playheadTimeMs - c))
      });
    }
  }
  secondaryRenderFn();
}
async function secondaryAlphaVal(a, b, c) {
  let secondaryNotifyFn = null;
  try {
    sharedRuntimeState.effectIndexPromise && (secondaryNotifyFn = await sharedRuntimeState.effectIndexPromise);
  } catch {
    secondaryNotifyFn = null;
  }
  if (!secondaryNotifyFn) try {
    secondaryNotifyFn = await (await fetch("./effect-index.json")).json();
  } catch {
    sharedRuntimeState.appendLogMessage("[FX PICKER] Gagal memuat effect-index.json");
    return;
  }
  let divEl = document.createElement("div");
  divEl.className = "lightbox-bg", divEl.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
  let divEl2 = document.createElement("div");
  divEl2.style.cssText = "background:#1a1d24;border-radius:12px;width:100%;max-width:540px;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,0.1);";
  let divEl3 = document.createElement("div");
  divEl3.style.cssText = "padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.1);display:flex;justify-content:space-between;align-items:center;", divEl3.innerHTML = "<strong style=\"font-size:16px;color:#fff;\">Tambah Efek ke " + sharedRuntimeState.activeHandlerFn(a.label || a.id) + "</strong><button type=\"button\" class=\"btn sm\" style=\"min-width:32px;\">✕</button>", divEl3.querySelector("button").onclick = () => divEl.remove();
  let divEl4 = document.createElement("div");
  divEl4.style.cssText = "padding:12px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;flex:1;";
  let entries = Object.entries(secondaryNotifyFn);
  for (let [secondaryCancelFn, secondaryCharOffset] of entries) {
    let divEl5 = document.createElement("div");
    divEl5.style.cssText = "background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;cursor:pointer;text-align:center;transition:background 0.15s;", divEl5.onmouseenter = () => divEl5.style.background = "rgba(255,255,255,0.12)", divEl5.onmouseleave = () => divEl5.style.background = "rgba(255,255,255,0.05)";
    let replace = secondaryCharOffset.replace(/\.xml$/i, '').replace(/-/g, '_'),
      primaryEndMs = ["./effect-thumb/" + replace + ".webp", "/effects/thumb/" + replace + ".webp", "./effect-thumb/" + replace + "_bg.webp", "/effects/thumb/" + replace + "_bg.webp"],
      n = 0,
      secondaryCleanupFn = primaryEndMs[0],
      imgEl = document.createElement("img");
    imgEl.src = secondaryCleanupFn, imgEl.style.cssText = "width:64px;height:64px;object-fit:cover;border-radius:6px;background:#000;margin-bottom:6px;", imgEl.onerror = () => {
      n++, n < primaryEndMs.length ? imgEl.src = primaryEndMs[n] : imgEl.style.display = "none";
    };
    let spanEl = document.createElement("span");
    spanEl.style.cssText = "font-size:11px;color:#ddd;line-height:1.2;word-break:break-word;", spanEl.textContent = secondaryCancelFn.split('.').pop(), divEl5.appendChild(imgEl), divEl5.appendChild(spanEl), divEl5.onclick = async () => {
      divEl.remove(), sharedRuntimeState.pendingKeyframeRec('fx', "Menambahkan efek " + secondaryCancelFn + '…');
      try {
        a.effects || (a.effects = []);
        let secondaryLabelEl = {
          id: secondaryCancelFn,
          params: [],
          hidden: false,
          disabled: false
        };
        a.effects.push(secondaryLabelEl);
        let primaryIndexMap = secondaryCanvasCtx => secondaryExportCfg(secondaryCanvasCtx),
          set = new Set();
        secondarySourceVec(sharedRuntimeState.activeScene, set), await sharedRuntimeState.renderEngine.loadEffectLibrary([...set], primaryIndexMap);
        let secondarySlotIndex = sharedRuntimeState.renderEngine.programs.get(secondaryCancelFn)?.["definition"];
        secondarySlotIndex && secondarySlotIndex.name && Vt.set(secondaryCancelFn, secondarySlotIndex), sharedRuntimeState.isDirty = true, sharedRuntimeState.appendLogMessage("[FX] Efek \"" + secondaryCancelFn + "\" ditambahkan ke layer \"" + (a.label || a.id) + '\x22.'), codecInfo(a, b, c);
      } catch (secondarySlotIndex) {
        sharedRuntimeState.appendLogMessage("[FX] Gagal menambah efek: " + secondarySlotIndex.message), sharedRuntimeState.pendingScrollOffset("Gagal menambah efek: " + secondarySlotIndex.message);
      } finally {
        sharedRuntimeState.activeLayerCount('fx');
      }
    }, divEl4.appendChild(divEl5);
  }
  divEl2.appendChild(divEl3), divEl2.appendChild(divEl4), divEl.appendChild(divEl2), document.body.appendChild(divEl);
}
function secondaryRenderFn() {
  for (let secondaryNotifyFn of sharedRuntimeState.liveInspectorBindings) {
    let text = secondaryNotifyFn.text();
    text && secondaryNotifyFn.el.textContent !== text && (secondaryNotifyFn.el.textContent = text);
  }
}
function activeItem() {
  let tlZoom = document.getElementById("tl-zoom");
  tlZoom.addEventListener("input", () => sharedRuntimeState.pendingParentRef(Number(tlZoom.value), true)), document.getElementById("tl-zoom-in").addEventListener("click", () => sharedRuntimeState.pendingParentRef(sharedRuntimeState.timelineZoomLevel * 1.5, true)), document.getElementById("tl-zoom-out").addEventListener("click", () => sharedRuntimeState.pendingParentRef(sharedRuntimeState.timelineZoomLevel / 1.5, true)), document.getElementById("tl-fit").addEventListener("click", () => {
    sharedRuntimeState.autoFitZoomEnabled = false, sharedRuntimeState.pendingParamEntry();
  }), document.getElementById("tl-here").addEventListener("click", () => sharedRuntimeState.activeStepMs()), document.getElementById("tl-groups").addEventListener("click", () => sharedRuntimeState.openGroupsDialog());
  let timelineInner = document.getElementById("timeline-inner"),
    timelineRuler = document.getElementById("timeline-ruler"),
    primaryIndexMap = a => (a.clientX - timelineInner.getBoundingClientRect().left - sharedRuntimeState.timelineLeftPadPx) / sharedRuntimeState.getPixelsPerMs();
  timelineInner.addEventListener("click", a => {
    if (!sharedRuntimeState.activeScene || a.target.closest(".tl-block, .tl-label, .tl-eye, #timeline-ruler")) return;
    let primaryEntryList = primaryIndexMap(a);
    primaryEntryList >= 0 && sharedRuntimeState.seekPlayheadMs(primaryEntryList);
  });
  let scrubStartH = 0;
  timelineRuler.addEventListener("pointerdown", a => {
    if (!(!sharedRuntimeState.activeScene || a.target.closest(".tl-corner"))) {
      sharedRuntimeState.isScrubbingRuler = true;
      scrubStartH = sharedRuntimeState.playheadTimeMs;
      try {
        timelineRuler.setPointerCapture(a.pointerId);
      } catch {}
      const targetTime = Math.max(0, primaryIndexMap(a));
      sharedRuntimeState.seekPlayheadMs(targetTime);
      if (typeof window.mcOnScrubStateChanged === "function") {
        window.mcOnScrubStateChanged(true, targetTime, scrubStartH);
      }
    }
  }), timelineRuler.addEventListener("pointermove", a => {
    if (sharedRuntimeState.isScrubbingRuler) {
      const targetTime = Math.max(0, primaryIndexMap(a));
      sharedRuntimeState.seekPlayheadMs(targetTime);
      if (typeof window.mcOnScrubStateChanged === "function") {
        window.mcOnScrubStateChanged(true, targetTime, scrubStartH);
      }
    }
  });
  let primaryStateMap = () => {
    if (sharedRuntimeState.isScrubbingRuler) {
      sharedRuntimeState.isScrubbingRuler = false;
      if (typeof window.mcOnScrubStateChanged === "function") {
        window.mcOnScrubStateChanged(false, sharedRuntimeState.playheadTimeMs, scrubStartH);
      }
    }
  };
  timelineRuler.addEventListener("pointerup", primaryStateMap), timelineRuler.addEventListener("pointercancel", primaryStateMap), tlZoom.value = String(sharedRuntimeState.timelineZoomLevel), sharedRuntimeState.syncRangeInputFill(tlZoom);
  let n = 0;
  window.addEventListener("resize", () => {
    clearTimeout(n), n = setTimeout(() => {
      sharedRuntimeState.activeScene && sharedRuntimeState.pendingParamEntry();
    }, 180);
  });
}
function secondarySourceVec(a, b) {
  for (let secondaryNotifyFn of a.layers || []) {
    for (let secondaryCancelFn of secondaryNotifyFn.effects || []) b.add(secondaryCancelFn.id);
    secondaryNotifyFn.scene && secondarySourceVec(secondaryNotifyFn.scene, b);
  }
  return b;
}
function secondaryEffectSpec(a, b) {
  for (let secondaryNotifyFn of a.layers || []) secondaryNotifyFn.shapeType && secondaryNotifyFn.shapeType[0] === '.' && b.add(secondaryNotifyFn.shapeType), secondaryNotifyFn.scene && secondaryEffectSpec(secondaryNotifyFn.scene, b);
  return b;
}
var ua = null;
function trackEl() {
  return ua || (ua = fetch("./shape-index.json").then(a => a.json())), ua;
}
async function primaryBadgeEl(a) {
  let secondaryNotifyFn = await trackEl(),
    secondaryCancelFn = secondaryNotifyFn[a] || secondaryNotifyFn[a.replace(/^\./, '')];
  if (!secondaryCancelFn) throw new Error("file bentuk untuk " + a + " tidak ketemu");
  try {
    let secondaryCleanupFn = await fetch("/api/shape-xml?id=" + encodeURIComponent(a));
    if (secondaryCleanupFn.ok) return parseShapeXml(await secondaryCleanupFn.text(), secondaryCancelFn);
  } catch {}
  let secondaryCharOffset = await fetch("../shapes/" + secondaryCancelFn);
  if (!secondaryCharOffset.ok) throw new Error("HTTP " + secondaryCharOffset.status + " untuk " + secondaryCancelFn);
  return parseShapeXml(await secondaryCharOffset.text(), secondaryCancelFn);
}
var Vt = new Map();
var badEffects = new Set();
async function slotIndex(a, b, c) {
  let primaryCharOffset = c;
  if (primaryCharOffset == null && sharedRuntimeState.activePixelSpan.enabled && sharedRuntimeState.activePixelSpan.categoryMode !== "off") try {
    let secondaryNotifyFn = await fetch("/api/effect-xml?id=" + encodeURIComponent(b));
    if (secondaryNotifyFn.ok) {
      let secondaryCancelFn = await secondaryNotifyFn.text();
      /^\s*<(!doctype\s+html|html)/i.test(secondaryCancelFn) || (primaryCharOffset = secondaryCancelFn);
    }
  } catch {}
  if (!primaryCharOffset) return;
  let exec = /<effect\b[^>]*\bcategory\s*=\s*"([^"]*)"/i.exec(primaryCharOffset);
  a.category = exec ? exec[1].trim().toLowerCase() : "other";
}
setEffectFetcher(secondaryExportCfg);
async function secondaryExportCfg(a) {
  if (badEffects.has(a)) throw new Error("file efek untuk " + a + " tidak ketemu");
  if (Vt.has(a)) return Vt.get(a);
  let primaryEntryList = String(a),
    secondaryNotifyFn = null,
    secondaryCancelFn = null;
  {
    let secondaryCharOffset = null;
    try {
      let secondaryCleanupFn = await fetch("/api/effect-xml?id=" + encodeURIComponent(a));
      if (secondaryCleanupFn.ok) {
        primaryEntryList = secondaryCleanupFn.headers.get("X-Effect-File") || primaryEntryList;
        let secondarySlotIndex = await secondaryCleanupFn.text();
        /^\s*<(!doctype\s+html|html)/i.test(secondarySlotIndex) || (secondaryCharOffset = secondarySlotIndex);
      }
    } catch {}
    if (secondaryCharOffset !== null) secondaryNotifyFn = parseEffectXml(secondaryCharOffset, primaryEntryList), secondaryCancelFn = secondaryCharOffset;else {
      let secondaryCleanupFn = await sharedRuntimeState.effectIndexPromise,
        secondarySlotIndex = secondaryCleanupFn[a] || secondaryCleanupFn[a.split('.').pop()];
      if (!secondarySlotIndex) {
        badEffects.add(a);
        throw new Error("file efek untuk " + a + " tidak ketemu");
      }
      primaryEntryList = secondarySlotIndex;
      let secondaryDeltaMs = await fetch("../effects/" + secondarySlotIndex);
      if (!secondaryDeltaMs.ok) {
        badEffects.add(a);
        throw new Error("HTTP " + secondaryDeltaMs.status + " untuk " + secondarySlotIndex);
      }
      let secondaryRateVal = await secondaryDeltaMs.text();
      if (/^\s*<(!doctype\s+html|html)/i.test(secondaryRateVal)) {
        badEffects.add(a);
        throw new Error("server membalas HTML (bukan XML) untuk ../effects/" + secondarySlotIndex);
      }
      secondaryNotifyFn = parseEffectXml(secondaryRateVal, primaryEntryList), secondaryCancelFn = secondaryRateVal;
    }
  }
  return secondaryNotifyFn && secondaryNotifyFn.category === void 0 && (await slotIndex(secondaryNotifyFn, a, secondaryCancelFn)), Vt.set(a, secondaryNotifyFn), secondaryNotifyFn;
}
async function primaryCancelFn() {
  try {
    let secondaryNotifyFn = await fetch("/api/presets");
    if (secondaryNotifyFn.ok) {
      let primaryCommitFn = ((await secondaryNotifyFn.json()).images || []).map(a => a.name);
      if (primaryCommitFn.length) return primaryCommitFn;
    }
  } catch {}
  return [...(await (await fetch(sharedRuntimeState.activeTileSize)).text()).matchAll(/href="([^"]+\.(?:jpe?g|png|webp))"/gi)].map(a => decodeURIComponent(a[1])).filter(a => !a.includes('/') && !a.startsWith('.'));
}
async function keyframeRec() {
  let sort2 = [...new Set(await primaryCancelFn())].sort();
  return sharedRuntimeState.pendingPitchFlag(sort2.map(a => ({
    name: a,
    src: sharedRuntimeState.activeTileSize + encodeURIComponent(a)
  }))), sharedRuntimeState.sampleImageNames;
}
function primaryRowEl(a) {
  return sharedRuntimeState.pendingViewportBox(sharedRuntimeState.activePathCmds, a, {
    mediaEntries: sharedRuntimeState.activeTargetRect,
    used: new Set(sharedRuntimeState.mediaUriMap.values())
  });
}
async function pendingOutputList() {
  let primaryEndMs = [],
    primaryIndexMap = a => {
      for (let secondaryNotifyFn of a.media || []) {
        let toLowerCase = (secondaryNotifyFn.type || '').toLowerCase();
        toLowerCase.startsWith("audio") || (toLowerCase.startsWith("image") || toLowerCase.startsWith("video") || secondaryNotifyFn.uri) && primaryEndMs.push(secondaryNotifyFn);
      }
      for (let secondaryNotifyFn of a.layers || []) secondaryNotifyFn.scene && primaryIndexMap(secondaryNotifyFn.scene);
    };
  primaryIndexMap(sharedRuntimeState.activeScene), primaryEndMs.forEach((a, b) => {
    if (sharedRuntimeState.mediaUriMap.has(a.uri)) return;
    let primaryEntryList = primaryRowEl(a);
    sharedRuntimeState.mediaUriMap.set(a.uri, primaryEntryList || sharedRuntimeState.sampleImageNames[b % Math.max(1, sharedRuntimeState.sampleImageNames.length)]);
  });
  let primaryCommitFn = [...new Set(sharedRuntimeState.mediaUriMap.values())].filter(Boolean);
  sharedRuntimeState.pendingKeyframeRec("media", "Memuat media preset…");
  try {
    let n = 0;
    for (let secondaryNotifyFn of primaryCommitFn) sharedRuntimeState.activeFooterEl("media", "Memuat media preset…", n + '/' + primaryCommitFn.length + ' ' + secondaryNotifyFn), await sharedRuntimeState.activeItemIndex(secondaryNotifyFn), n++;
  } finally {
    sharedRuntimeState.activeLayerCount("media");
  }
}
function overlayEl(a) {
  let secondaryNotifyFn = sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.images ? sharedRuntimeState.renderEngine.images.get(a) : null;
  if (secondaryNotifyFn && secondaryNotifyFn.tagName === "VIDEO") return secondaryNotifyFn;
  let secondaryCancelFn = sharedRuntimeState.activeSliderEl(sharedRuntimeState.mediaUriMap.get(a) || a) || sharedRuntimeState.activeSliderEl(a);
  if (!secondaryCancelFn) return null;
  let secondaryCharOffset = new URL(secondaryCancelFn.src || secondaryCancelFn.url, location.href).href;
  for (let [, secondaryCleanupFn] of sharedRuntimeState.activeAudioBufferMap) if (secondaryCleanupFn && secondaryCleanupFn.tagName === "VIDEO" && secondaryCleanupFn.src === secondaryCharOffset) return secondaryCleanupFn;
  return null;
}
function primaryColIndex() {
  let primaryEndMs = [];
  if (!sharedRuntimeState.renderEngine || !sharedRuntimeState.renderEngine.images) return primaryEndMs;
  for (let secondaryNotifyFn of sharedRuntimeState.renderEngine.images.values()) secondaryNotifyFn && secondaryNotifyFn.tagName === "VIDEO" && primaryEndMs.push(secondaryNotifyFn);
  return primaryEndMs;
}
var Za = new WeakSet();
function rowIndex() {
  return sharedRuntimeState.sceneTitleEl ? [] : primaryColIndex().filter(a => a.readyState < 2 && !Za.has(a));
}
async function updateClock(a, b = 45000) {
  let primaryCommitFn = [...a].filter(secondaryCanvasCtx => secondaryCanvasCtx.readyState < 2);
  if (!primaryCommitFn.length) return 0;
  let secondaryNotifyFn = ++sharedRuntimeState.sceneTotalTimeEl,
    primaryIndexMap = () => secondaryNotifyFn === sharedRuntimeState.sceneTotalTimeEl && !sharedRuntimeState.sceneTitleEl,
    now = performance.now(),
    n = 0,
    primaryStateMap = secondaryCanvasCtx => {
      primaryIndexMap() && sharedRuntimeState.activeFooterEl("video", "Menunggu video siap…", secondaryCanvasCtx + '/' + primaryCommitFn.length + " video");
    };
  sharedRuntimeState.pendingKeyframeRec("video", "Menunggu video siap…"), primaryStateMap(n);
  try {
    await new Promise(secondaryCanvasCtx => {
      let siblingEl = false,
        primaryHandlerFn = () => {
          if (!siblingEl) {
            siblingEl = true, clearInterval(primaryEntryList);
            for (let secondaryCancelFn of primaryCommitFn) secondaryCancelFn.removeEventListener("loadeddata", primaryFilterFn), secondaryCancelFn.removeEventListener("canplay", primaryFilterFn), secondaryCancelFn.removeEventListener("error", primaryFilterFn);
            secondaryCanvasCtx();
          }
        },
        primaryFilterFn = () => {
          if (!primaryIndexMap()) {
            primaryHandlerFn();
            return;
          }
          n++, primaryStateMap(n), n >= primaryCommitFn.length && primaryHandlerFn();
        };
      for (let secondaryCancelFn of primaryCommitFn) secondaryCancelFn.addEventListener("loadeddata", primaryFilterFn, {
        once: true
      }), secondaryCancelFn.addEventListener("canplay", primaryFilterFn, {
        once: true
      }), secondaryCancelFn.addEventListener("error", primaryFilterFn, {
        once: true
      });
      let primaryEntryList = setInterval(() => {
        primaryIndexMap() ? (primaryCommitFn.every(primaryFrameTime => primaryFrameTime.readyState >= 2) || performance.now() - now > b) && primaryHandlerFn() : primaryHandlerFn();
      }, 300);
    });
    let primaryComputeFn = 0;
    for (let secondaryCancelFn of primaryCommitFn) secondaryCancelFn.readyState < 2 && (Za.add(secondaryCancelFn), primaryComputeFn++);
    return primaryComputeFn && sharedRuntimeState.appendLogMessage("[LOAD] " + primaryComputeFn + " video belum siap setelah " + (b / 1000).toFixed(0) + "s; lanjut dengan apa adanya (bisa muncul frame hitam)."), primaryCommitFn.length - primaryComputeFn;
  } finally {
    secondaryNotifyFn === sharedRuntimeState.sceneTotalTimeEl && sharedRuntimeState.activeLayerCount("video");
  }
}
function secondaryUpdateFn() {
  sharedRuntimeState.sceneTotalTimeEl++, sharedRuntimeState.activeLayerCount("video");
}
function mediaAsset() {
  let videoAudioMute = document.getElementById("videoAudioMute"),
    secondaryNotifyFn = videoAudioMute ? videoAudioMute.checked : true,
    set = new Set(sharedRuntimeState.activeEndMs.map(a => overlayEl(a.key)).filter(Boolean));
  for (let [, secondaryCancelFn] of sharedRuntimeState.activeAudioBufferMap) !secondaryCancelFn || secondaryCancelFn.tagName !== "VIDEO" || (secondaryCancelFn.muted = !(set.has(secondaryCancelFn) && secondaryNotifyFn));
}
function primaryMediaAsset(a, b = false) {
  if (!sharedRuntimeState.activeEndMs.length) return;
  let videoAudioMute = document.getElementById("videoAudioMute"),
    secondaryNotifyFn = videoAudioMute ? videoAudioMute.checked : true,
    secondaryCancelFn = (sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.videoDriftMs || 300) / 1000,
    map = new Map();
  for (let secondaryCharOffset of sharedRuntimeState.activeEndMs) {
    let secondaryCleanupFn = secondaryCharOffset.el || (secondaryCharOffset.el = overlayEl(secondaryCharOffset.key));
    if (!secondaryCleanupFn || secondaryCleanupFn.tagName !== "VIDEO") continue;
    let {
        start: primaryEntryList,
        end: primaryColumnEl
      } = sharedRuntimeState.activeActiveItem(secondaryCharOffset),
      secondarySlotIndex = secondaryNotifyFn && a >= primaryEntryList && a < primaryColumnEl,
      secondaryOffsetVec = map.get(secondaryCleanupFn);
    if (secondaryOffsetVec || (secondaryOffsetVec = {
      active: false,
      vol: 0,
      driver: null
    }, map.set(secondaryCleanupFn, secondaryOffsetVec)), !secondarySlotIndex) continue;
    let secondaryDeltaMs = primaryColumnEl - primaryEntryList,
      secondaryRateVal = secondaryDeltaMs > 0 ? Math.max(0, Math.min(1, (a - primaryEntryList) / secondaryDeltaMs)) : 0,
      formatFn = Math.max(0, Math.min(1, sharedRuntimeState.activeRulerEl(secondaryCharOffset.layer, secondaryRateVal)));
    (!secondaryOffsetVec.active || formatFn > secondaryOffsetVec.vol) && (secondaryOffsetVec.vol = formatFn), secondaryOffsetVec.driver || (secondaryOffsetVec.driver = {
      entry: secondaryCharOffset,
      start: primaryEntryList
    }), secondaryOffsetVec.active = true;
  }
  for (let [secondaryCharOffset, secondaryCleanupFn] of map) {
    let secondarySlotIndex = !secondaryCleanupFn.active || secondaryCleanupFn.vol <= 0;
    if (secondaryCharOffset.muted !== secondarySlotIndex && (secondaryCharOffset.muted = secondarySlotIndex), Math.abs(secondaryCharOffset.volume - secondaryCleanupFn.vol) > 0.001 && (secondaryCharOffset.volume = secondaryCleanupFn.vol), !secondaryCleanupFn.active) {
      secondaryCharOffset.volume !== 0 && (secondaryCharOffset.volume = 0);
      continue;
    }
    if (secondaryCharOffset.readyState >= 2 && Number.isFinite(secondaryCharOffset.duration)) {
      let {
          entry: secondaryDeltaMs,
          start: secondaryRateVal
        } = secondaryCleanupFn.driver,
        primaryEntryList = evaluateMediaTimeSec(secondaryDeltaMs.layer, Math.max(0, a - secondaryRateVal), secondaryCharOffset.duration);
      if (primaryEntryList !== null && (b || Math.abs(secondaryCharOffset.currentTime - primaryEntryList) > secondaryCancelFn)) try {
        secondaryCharOffset.currentTime = primaryEntryList;
      } catch {}
      if (sharedRuntimeState.isPlayingState && secondaryCharOffset.paused) try {
        secondaryCharOffset.play().catch(() => {});
      } catch {}
    }
  }
}
function pendingInputList(a = "diag") {
  if (!sharedRuntimeState.activeEndMs.length) {
    sharedRuntimeState.appendLogMessage("[AUDIO][" + a + "] tidak ada layer video sumber suara");
    return;
  }
  let videoAudioMute = document.getElementById("videoAudioMute");
  sharedRuntimeState.appendLogMessage("[AUDIO][" + a + "] t=" + (sharedRuntimeState.playheadTimeMs / 1000).toFixed(2) + "s, opsi \"Putar suara dari layer video\"=" + (videoAudioMute ? videoAudioMute.checked : "n/a"));
  for (let secondaryNotifyFn of sharedRuntimeState.activeEndMs) {
    let secondaryCancelFn = secondaryNotifyFn.el || overlayEl(secondaryNotifyFn.key),
      {
        start: primaryEntryList,
        end: primaryColumnEl
      } = sharedRuntimeState.activeActiveItem(secondaryNotifyFn),
      primaryOutputList = sharedRuntimeState.activeRulerEl(secondaryNotifyFn.layer, 0.5);
    if (!secondaryCancelFn) {
      sharedRuntimeState.appendLogMessage("[AUDIO][" + a + "] \"" + (secondaryNotifyFn.layer.label || secondaryNotifyFn.layer.id) + "\": ELEMEN VIDEO TIDAK KETEMU (key " + secondaryNotifyFn.key + ')');
      continue;
    }
    if (secondaryCancelFn.tagName !== "VIDEO") {
      sharedRuntimeState.appendLogMessage("[AUDIO][" + a + "] \"" + (secondaryNotifyFn.layer.label || secondaryNotifyFn.layer.id) + "\": slot \"" + secondaryNotifyFn.key + "\" berisi " + secondaryCancelFn.tagName + " (gambar), bukan video -> tidak ada suara");
      continue;
    }
    sharedRuntimeState.appendLogMessage("[AUDIO][" + a + "] \"" + (secondaryNotifyFn.layer.label || secondaryNotifyFn.layer.id) + "\" win " + (primaryEntryList / 1000).toFixed(1) + '-' + (primaryColumnEl / 1000).toFixed(1) + "s, gain@0.5=" + primaryOutputList.toFixed(2) + ", ready=" + secondaryCancelFn.readyState + ", paused=" + secondaryCancelFn.paused + ", muted=" + secondaryCancelFn.muted + ", vol=" + secondaryCancelFn.volume.toFixed(2) + ", t=" + secondaryCancelFn.currentTime.toFixed(2) + ", dur=" + (Number.isFinite(secondaryCancelFn.duration) ? secondaryCancelFn.duration.toFixed(1) : '?'));
  }
}

  defineRuntimeProperty('activeRowEl', () => Vt, v => { Vt = v; });
  defineRuntimeProperty('activeIndexMap', () => Za, v => { Za = v; });
  registerRuntimeExports({ inspectLayerDetails: codecInfo, openAddEffectModal: secondaryAlphaVal, activeUpdateFn: secondaryRenderFn, bindTimelineControls: activeItem, activePreviewEl: primaryBadgeEl, activeTokenList: secondarySourceVec, activeFieldList: secondaryEffectSpec, pendingMuteState: secondaryExportCfg, preloadSampleMedia: keyframeRec, activeInputEl: pendingOutputList, pendingMediaAsset: overlayEl, activeOptionList: primaryColIndex, activeRetryCount: rowIndex, updateClock, activeParseFn: secondaryUpdateFn, pendingTargetRect: mediaAsset, activeCanvasCtx: primaryMediaAsset, activeLabelEl: pendingInputList });
}
