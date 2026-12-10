import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { evaluateChannel, parseSceneXml } from './geometry.js';

export function initRuntimeSceneLoader() {
function outputList(a) {
  let secondaryNotifyFn = sharedRuntimeState.mediaUriMap.get(a) || a,
    primaryEntryList = sharedRuntimeState.activeSliderEl(secondaryNotifyFn);
  return !!primaryEntryList && sharedRuntimeState.pendingMatrixBuf(primaryEntryList.name || secondaryNotifyFn, primaryEntryList);
}
function primarySiblingEl(a, b) {
  if (!a || a.gain == null) return 1;
  let secondaryNotifyFn;
  try {
    secondaryNotifyFn = evaluateChannel(a.gain, b);
  } catch {
    return 1;
  }
  let secondaryCancelFn = Array.isArray(secondaryNotifyFn) ? secondaryNotifyFn[0] : secondaryNotifyFn;
  return Number.isFinite(secondaryCancelFn) ? Math.max(0, secondaryCancelFn) : 1;
}
function secondaryBadgeEl(a, b, c) {
  let primaryEndMs = [];
  for (let n = 0; n <= 16; n++) {
    let secondaryNotifyFn = n / 16;
    primaryEndMs.push([secondaryNotifyFn, primarySiblingEl(a, secondaryNotifyFn)]);
  }
  return {
    url: c,
    label: a.label || a.id || "layer audio",
    kind: "video",
    speed: a.speed || 1,
    inTimeMs: a.inTime || 0,
    layerStartMs: b + a.startTime,
    layerEndMs: b + a.endTime,
    offsetMs: sharedRuntimeState.activeExportCfg,
    rate: sharedRuntimeState.audioPlaybackRate,
    gainPoints: primaryEndMs
  };
}
function secondaryPixelSpan({
  intro: a,
  lines: secondaryCanvasCtx,
  canPartial: primaryFrameTime
}) {
  let audioProblemDlg = document.getElementById("audioProblemDlg");
  if (!audioProblemDlg || typeof audioProblemDlg.showModal != "function") {
    let siblingEl = true;
    try {
      siblingEl = typeof confirm == "function" ? confirm(a + '\x0a\x0a' + secondaryCanvasCtx.join('\x0a') + "\n\nLanjutkan ekspor TANPA audio?") : true;
    } catch {
      siblingEl = true;
    }
    return Promise.resolve(siblingEl ? "noaudio" : "cancel");
  }
  document.getElementById("audioProblemIntro").textContent = a, document.getElementById("audioProblemList").textContent = secondaryCanvasCtx.join('\x0a');
  let audioProblemPartial = document.getElementById("audioProblemPartial");
  return audioProblemPartial.hidden = !primaryFrameTime, new Promise(a4 => {
    let siblingEl = false,
      primaryIndexMap = a5 => {
        siblingEl || (siblingEl = true, audioProblemDlg.removeEventListener("close", primaryStateMap), audioProblemDlg.open && audioProblemDlg.close(), a4(a5));
      },
      primaryStateMap = () => primaryIndexMap("cancel");
    audioProblemDlg.addEventListener("close", primaryStateMap), audioProblemPartial.onclick = () => primaryIndexMap("partial"), document.getElementById("audioProblemNoAudio").onclick = () => primaryIndexMap("noaudio"), document.getElementById("audioProblemCancel").onclick = () => primaryIndexMap("cancel"), audioProblemDlg.showModal();
  });
}
function secondaryFormatFn() {
  if (!sharedRuntimeState.activeScene) return null;
  let primaryCommitFn = sharedRuntimeState.activeEntryList(sharedRuntimeState.activeScene, 0, []).map(({
      layer: a,
      offsetMs: secondaryCanvasCtx
    }) => {
      if (sharedRuntimeState.activePassCount(a)) return null;
      let {
        url: primaryEntryList
      } = sharedRuntimeState.activeDirtyFlag(a);
      return primaryEntryList ? secondaryBadgeEl(a, secondaryCanvasCtx, primaryEntryList) : null;
    }).filter(Boolean),
    videoAudioMute = document.getElementById("videoAudioMute");
  if (videoAudioMute ? videoAudioMute.checked : true) for (let {
    layer: secondaryNotifyFn,
    offsetMs: secondaryCancelFn,
    key: secondaryCharOffset
  } of sharedRuntimeState.activeInputList(sharedRuntimeState.activeScene, 0, [])) {
    if (!outputList(secondaryCharOffset)) {
      sharedRuntimeState.appendLogMessage("[EXPORT][AUDIO] Lewati \"" + (secondaryNotifyFn.label || secondaryNotifyFn.id) + "\": slot media \"" + secondaryCharOffset + "\" belum berisi file video (terpasang: " + (sharedRuntimeState.mediaUriMap.get(secondaryCharOffset) || '-') + ').');
      continue;
    }
    let {
      url: primaryEntryList
    } = sharedRuntimeState.activeShaderProg(secondaryCharOffset);
    primaryEntryList && primaryCommitFn.push(secondaryBadgeEl(secondaryNotifyFn, secondaryCancelFn, primaryEntryList));
  }
  return primaryCommitFn.length ? primaryCommitFn : null;
}
function fontEntry() {
  let secondaryNotifyFn = sharedRuntimeState.activeScene ? sharedRuntimeState.activeInputList(sharedRuntimeState.activeScene, 0, []) : [];
  sharedRuntimeState.activeEndMs = secondaryNotifyFn;
  {
    let primaryEndMs = [...new Set(secondaryNotifyFn.filter(a => !outputList(a.key)).map(a => a.key + " -> " + (sharedRuntimeState.mediaUriMap.get(a.key) || '-')))];
    primaryEndMs.length && sharedRuntimeState.appendLogMessage("[AUDIO] PERHATIAN: " + primaryEndMs.length + " slot video belum berisi file video (diganti gambar contoh), jadi tidak ada suaranya. Tambahkan file mp4 aslinya di tab Media: " + primaryEndMs.join(" | "));
  }
  for (let secondaryCleanupFn of sharedRuntimeState.activeEndMs) secondaryCleanupFn.el = sharedRuntimeState.pendingMediaAsset(secondaryCleanupFn.key);
  sharedRuntimeState.activeMediaAsset = [...new Set(secondaryNotifyFn.map(a => a.key))];
  let secondaryCancelFn = sharedRuntimeState.activeScene ? sharedRuntimeState.activeEntryList(sharedRuntimeState.activeScene, 0, []) : [],
    secondaryCharOffset = secondaryCancelFn.length > 0;
  if (sharedRuntimeState.isInstantMode = secondaryNotifyFn.length > 0, secondaryCharOffset) {
    sharedRuntimeState.activeThumbEl(), sharedRuntimeState.activeToolbarEl();
    let primaryCommitFn = secondaryCancelFn.map(({
      layer: a,
      offsetMs: secondaryCanvasCtx
    }) => {
      let secondaryCleanupFn = ((secondaryCanvasCtx + a.startTime) / 1000).toFixed(1) + '-' + ((secondaryCanvasCtx + a.endTime) / 1000).toFixed(1) + 's';
      return (a.label || a.id || "audio") + ' ' + secondaryCleanupFn;
    });
    primaryCommitFn.length && sharedRuntimeState.appendLogMessage("[AUDIO] Layer audio: " + primaryCommitFn.join(', '));
  } else sharedRuntimeState.pendingZoomRatio(), sharedRuntimeState.isInstantMode && sharedRuntimeState.activeThumbEl();
  if (sharedRuntimeState.isInstantMode) {
    let primaryCommitFn = secondaryNotifyFn.map(({
      layer: a,
      offsetMs: secondaryCanvasCtx
    }) => {
      let secondaryCleanupFn = ((secondaryCanvasCtx + a.startTime) / 1000).toFixed(1) + '-' + ((secondaryCanvasCtx + a.endTime) / 1000).toFixed(1) + 's';
      return (a.label || a.id || a.fillVideo) + ' ' + secondaryCleanupFn + (a.hidden ? " (audio-only)" : '');
    });
    sharedRuntimeState.appendLogMessage("[AUDIO] Layer video sumber suara: " + primaryCommitFn.join(', '));
  }
  return sharedRuntimeState.pendingTargetRect(), sharedRuntimeState.showRuntimeToast({
    force: true
  }), sharedRuntimeState.isInstantMode;
}
async function primaryTargetRect() {
  sharedRuntimeState.pendingGroupNode(), await sharedRuntimeState.activeInputEl(), sharedRuntimeState.groupStack = [], sharedRuntimeState.hiddenLayerIds.clear(), sharedRuntimeState.appendLogMessage("[SCENE] \"" + sharedRuntimeState.activeScene.title + '\x22 ' + sharedRuntimeState.activeScene.width + 'x' + sharedRuntimeState.activeScene.height + ' ' + (sharedRuntimeState.activeScene.totalTime / 1000).toFixed(2) + "s @ " + sharedRuntimeState.activeScene.fps + "fps"), sharedRuntimeState.activeRenderFn(), sharedRuntimeState.appendLogMessage("[SCENE] " + sharedRuntimeState.activeScene.layers.length + " layer, " + sharedRuntimeState.activeScene.media.length + " media, " + sharedRuntimeState.activeScene.audio.length + " audio, " + sharedRuntimeState.activeScene.bookmarks.length + " bookmark"), sharedRuntimeState.audioDecodeContext.textContent = sharedRuntimeState.activeScene.title + " - " + sharedRuntimeState.activeScene.layers.length + " layer - " + (sharedRuntimeState.activeScene.totalTime / 1000).toFixed(1) + 's', sharedRuntimeState.renderEngine.setScene(sharedRuntimeState.activeScene), sharedRuntimeState.renderEngine.setImages(sharedRuntimeState.collectImageMediaMap());
  let primaryEndMs = [...sharedRuntimeState.activeTokenList(sharedRuntimeState.activeScene, new Set())];
  sharedRuntimeState.appendLogMessage("[SCENE] " + primaryEndMs.length + " efek unik dipakai preset ini"), sharedRuntimeState.pendingKeyframeRec('fx', "Menyiapkan efek shader…");
  try {
    let n = 0;
    await sharedRuntimeState.renderEngine.loadEffectLibrary(primaryEndMs, async a => {
      let secondaryNotifyFn = await sharedRuntimeState.pendingMuteState(a);
      return n++, sharedRuntimeState.activeFooterEl('fx', "Menyiapkan efek shader…", n + '/' + primaryEndMs.length + ' ' + String(a).split('.').pop()), secondaryNotifyFn;
    });
  } finally {
    sharedRuntimeState.activeLayerCount('fx');
  }
  let primaryCleanupFn = [...sharedRuntimeState.activeFieldList(sharedRuntimeState.activeScene, new Set())];
  if (primaryCleanupFn.length) {
    sharedRuntimeState.pendingKeyframeRec("shape", "Menyiapkan bentuk bawaan…");
    try {
      let n = 0;
      await sharedRuntimeState.renderEngine.loadShapeLibrary(primaryCleanupFn, async a => {
        let secondaryNotifyFn = await sharedRuntimeState.activePreviewEl(a);
        return n++, sharedRuntimeState.activeFooterEl("shape", "Menyiapkan bentuk bawaan…", n + '/' + primaryCleanupFn.length + ' ' + a), secondaryNotifyFn;
      });
    } finally {
      sharedRuntimeState.activeLayerCount("shape");
    }
  }
  if (sharedRuntimeState.updateGroupBreadcrumbs(), sharedRuntimeState.refreshTimelineAndInspector(), pixelSpan(), sharedRuntimeState.isSimpleMode) {
    sharedRuntimeState.setLandingVisible(false), sharedRuntimeState.activePlayState = -1, sharedRuntimeState.activeLineOffset();
    let sTitle = document.getElementById("sTitle");
    sTitle && (sTitle.textContent = sharedRuntimeState.activeScene.title || "Preset");
  }
  sharedRuntimeState.activeWidthPx = null, sharedRuntimeState.pendingParamEntry(), fontEntry(), sharedRuntimeState.activeParseFn(), sharedRuntimeState.sceneTitleEl = false;
  let primaryEntryList = sharedRuntimeState.activeRetryCount();
  primaryEntryList.length && sharedRuntimeState.updateClock(primaryEntryList), sharedRuntimeState.videoExportActive.max = String(Math.round(sharedRuntimeState.activeScene.totalTime)), sharedRuntimeState.playheadTimeMs > sharedRuntimeState.activeScene.totalTime && (sharedRuntimeState.playheadTimeMs = 0), sharedRuntimeState.videoExportActive.value = String(Math.round(sharedRuntimeState.playheadTimeMs)), sharedRuntimeState.syncRangeInputFill(sharedRuntimeState.videoExportActive), sharedRuntimeState.isRenderLoopIdle = false, sharedRuntimeState.getPos(), await sharedRuntimeState.renderEngine.prepareMedia(Math.min(sharedRuntimeState.playheadTimeMs, sharedRuntimeState.activeScene.totalTime)), sharedRuntimeState.renderEngine.renderAt(Math.min(sharedRuntimeState.playheadTimeMs, sharedRuntimeState.activeScene.totalTime)), sharedRuntimeState.getPos(), sharedRuntimeState.pendingExportCfg.textContent = sharedRuntimeState.renderEngine.workWidth + 'x' + sharedRuntimeState.renderEngine.workHeight + " (canvas " + sharedRuntimeState.stageCanvasEl.width + 'x' + sharedRuntimeState.stageCanvasEl.height + ')', sharedRuntimeState.activeErrorList.value = "auto", sharedRuntimeState.isDirty = true, sharedRuntimeState.activeButtonEl(), typeof sharedRuntimeState.pendingChildNode == "function" && sharedRuntimeState.pendingChildNode();
}
var bi = '',
  ft = '',
  wn = '';
function pendingFieldList(a) {
  let primaryEndMs = [];
  bi && primaryEndMs.push("preset: " + bi), ft && primaryEndMs.push("audio: " + ft), wn && primaryEndMs.push("foto: " + wn), sharedRuntimeState.activeScene && primaryEndMs.push(sharedRuntimeState.activeScene.layers.length + " layer, " + (sharedRuntimeState.activeScene.totalTime / 1000).toFixed(1) + "s, " + sharedRuntimeState.activeScene.width + 'x' + sharedRuntimeState.activeScene.height), a && primaryEndMs.push(a), sharedRuntimeState.activeSpanMs.textContent = primaryEndMs.join('\x0a') || "pilih file .xml (boleh 2: preset + grup), audio (mp4 boleh), dan foto sendiri";
}
function inputList(a, b, c) {
  let replace = String(b).replace(/["<>]/g, '');
  return "<scene " + ("width=\"" + c.width + "\" height=\"" + c.height + "\" totalTime=\"" + c.totalTime + "\" fps=\"" + c.fps + "\" bgcolor=\"#00000000\" title=\"" + replace + '\x22') + '>' + a + "</scene>";
}
async function primaryButtonEl(a, b) {
  let primaryEndMs = [];
  sharedRuntimeState.pendingKeyframeRec("scene", "Menyusun scene…");
  try {
    await sharedRuntimeState.sceneFpsEl();
    let secondaryNotifyFn,
      pendingButtonEl = '';
    if (a >= 0 && sharedRuntimeState.pendingScaleVal[a]) {
      let secondaryCancelFn = sharedRuntimeState.pendingScaleVal[a];
      pendingButtonEl = secondaryCancelFn.name, secondaryNotifyFn = parseSceneXml(secondaryCancelFn.text, secondaryCancelFn.name), secondaryNotifyFn.title || (secondaryNotifyFn.title = secondaryCancelFn.name.replace(/\.xml$/i, ''));
    } else {
      if (sharedRuntimeState.activeCommitFn >= 0 && sharedRuntimeState.pendingScaleVal[sharedRuntimeState.activeCommitFn]) {
        let secondaryCancelFn = sharedRuntimeState.pendingScaleVal[sharedRuntimeState.activeCommitFn];
        pendingButtonEl = secondaryCancelFn.name, secondaryNotifyFn = parseSceneXml(secondaryCancelFn.text, secondaryCancelFn.name), secondaryNotifyFn.title || (secondaryNotifyFn.title = secondaryCancelFn.name.replace(/\.xml$/i, ''));
      } else pendingButtonEl = sharedRuntimeState.loadedSceneFilename, secondaryNotifyFn = parseSceneXml(sharedRuntimeState.loadedSceneXmlText, sharedRuntimeState.loadedSceneFilename);
    }
    let n = 0;
    for (let secondaryCancelFn of sharedRuntimeState.pendingTexHandle) if (secondaryCancelFn.name !== pendingButtonEl) try {
      let primaryEntryList = parseSceneXml(inputList(secondaryCancelFn.text, secondaryCancelFn.name, secondaryNotifyFn), secondaryCancelFn.name);
      secondaryNotifyFn.layers.push(...primaryEntryList.layers);
      for (let secondaryCharOffset of primaryEntryList.media) secondaryNotifyFn.media.some(secondaryCanvasCtx => secondaryCanvasCtx.uri === secondaryCharOffset.uri) || secondaryNotifyFn.media.push(secondaryCharOffset);
      n += primaryEntryList.layers.length;
    } catch (secondaryCharOffset) {
      primaryEndMs.push(secondaryCancelFn.name + ': ' + secondaryCharOffset.message);
    }
    return sharedRuntimeState.activeColorRgba(false), sharedRuntimeState.activeScene = secondaryNotifyFn, sharedRuntimeState.activeCommitFn = a >= 0 ? a : sharedRuntimeState.activeCommitFn, sharedRuntimeState.mediaUriMap.clear(), sharedRuntimeState.pendingBlendSpec.clear(), (typeof sharedRuntimeState.mcUploads !== "undefined" && sharedRuntimeState.mcUploads && sharedRuntimeState.mcUploads.length && typeof sharedRuntimeState.mcRestoreMediaUploads === "function" && sharedRuntimeState.mcRestoreMediaUploads(sharedRuntimeState.mcUploads)), sharedRuntimeState.playheadTimeMs = 0, sharedRuntimeState.updatePlayheadCursor(0), await primaryTargetRect(), sharedRuntimeState.audioElement && !sharedRuntimeState.playheadTimeBadgeEl && sharedRuntimeState.activeDialogEl(), sharedRuntimeState.renderEngine && sharedRuntimeState.renderEngine.renderAt(0), sharedRuntimeState.isDirty = true, bi = '' + pendingButtonEl + (sharedRuntimeState.pendingScaleVal.length > 1 ? " + " + (sharedRuntimeState.pendingScaleVal.length - 1) + " xml lain" : '') + (n ? " + " + n + " layer grup" : ''), pendingFieldList(primaryEndMs.concat(b || []).join('\x0a')), sharedRuntimeState.appendLogMessage("[IMPORT] \"" + sharedRuntimeState.activeScene.title + "\" dimuat: " + sharedRuntimeState.activeScene.layers.length + " layer, " + sharedRuntimeState.activeScene.media.length + " media, " + sharedRuntimeState.activeScene.audio.length + " audio."), true;
  } catch (secondaryNotifyFn) {
    return pendingFieldList("gagal memuat: " + secondaryNotifyFn.message), sharedRuntimeState.appendLogMessage("[IMPORT] Gagal: " + secondaryNotifyFn.message), sharedRuntimeState.pendingScrollOffset("Gagal menyusun scene: " + secondaryNotifyFn.message), false;
  } finally {
    sharedRuntimeState.activeLayerCount("scene");
  }
}
async function colIndex(a) {
  let primaryEndMs = [...a];
  if (!primaryEndMs.length) return;
  sharedRuntimeState.pendingKeyframeRec("read", "Membaca file XML…");
  let primaryCleanupFn = [],
    primaryStartMs = [],
    primarySpanMs = [];
  try {
    await sharedRuntimeState.sceneFpsEl();
    let n = 0;
    for (let secondaryCharOffset of primaryEndMs) {
      sharedRuntimeState.activeFooterEl("read", "Membaca file XML…", ++n + '/' + primaryEndMs.length + ' ' + secondaryCharOffset.name);
      let pendingButtonEl = '';
      try {
        pendingButtonEl = await secondaryCharOffset.text();
      } catch (secondaryCleanupFn) {
        primarySpanMs.push(secondaryCharOffset.name + ': ' + secondaryCleanupFn.message);
        continue;
      }
      /<scene[\s>]/.test(pendingButtonEl) ? primaryCleanupFn.push({
        name: secondaryCharOffset.name,
        text: pendingButtonEl
      }) : primaryStartMs.push({
        name: secondaryCharOffset.name,
        text: pendingButtonEl
      });
    }
  } finally {
    sharedRuntimeState.activeLayerCount("read");
  }
  if (!primaryCleanupFn.length && !primaryStartMs.length) {
    pendingFieldList(primarySpanMs.join('\x0a') || "tidak ada XML yang bisa dibaca");
    return;
  }
  sharedRuntimeState.pendingScaleVal = primaryCleanupFn, sharedRuntimeState.pendingTexHandle = primaryStartMs, sharedRuntimeState.activeLoopState.innerHTML = '', primaryCleanupFn.forEach((secondaryCanvasCtx, b) => {
    let optionEl = document.createElement("option");
    optionEl.value = String(b), optionEl.textContent = secondaryCanvasCtx.name, sharedRuntimeState.activeLoopState.appendChild(optionEl);
  }), sharedRuntimeState.activeSourceVec.style.display = primaryCleanupFn.length > 1 ? '' : "none";
  let secondaryNotifyFn = -1,
    secondaryCancelFn = -1;
  primaryCleanupFn.forEach((secondaryCanvasCtx, b) => {
    let secondaryCharOffset = (secondaryCanvasCtx.text.match(/<shape /g) || []).length;
    secondaryCharOffset > secondaryCancelFn && (secondaryCancelFn = secondaryCharOffset, secondaryNotifyFn = b);
  }), secondaryNotifyFn >= 0 && (sharedRuntimeState.activeLoopState.value = String(secondaryNotifyFn)), sharedRuntimeState.appendLogMessage("[IMPORT] " + primaryCleanupFn.length + " preset + " + primaryStartMs.length + " grup XML dibaca."), await primaryButtonEl(secondaryNotifyFn, primarySpanMs);
}
async function secondaryTileSize(a) {
  let primaryEndMs = [...a];
  if (primaryEndMs.length) {
    sharedRuntimeState.pendingKeyframeRec("photo", "Menambah media ke galeri…"), await sharedRuntimeState.sceneFpsEl();
    try {
      let primaryCleanupFn = [],
        n = 0;
      for (let secondaryNotifyFn of primaryEndMs) {
        if (n++, /^audio\//.test(secondaryNotifyFn.type) || /\.(mp3|wav|m4a|aac|ogg)$/i.test(secondaryNotifyFn.name)) {
          primaryPathCmds(secondaryNotifyFn);
          continue;
        }
        let secondaryCancelFn = /^video\//.test(secondaryNotifyFn.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(secondaryNotifyFn.name),
          secondaryCharOffset = secondaryNotifyFn.name || "media-" + n;
        for (; sharedRuntimeState.activeRateVal.has(secondaryCharOffset) || sharedRuntimeState.activePathCmds.has(secondaryCharOffset);) secondaryCharOffset = n + '-' + secondaryCharOffset;
        let secondaryLabelEl = {
          name: secondaryCharOffset,
          src: URL.createObjectURL(secondaryNotifyFn),
          isVideo: secondaryCancelFn
        };
        primaryCleanupFn.push(secondaryLabelEl), sharedRuntimeState.activeRateVal.set(secondaryCharOffset, secondaryLabelEl), sharedRuntimeState.activeColumnEl.push(secondaryLabelEl.src);
      }
      primaryCleanupFn.length && (sharedRuntimeState.pendingPitchFlag(sharedRuntimeState.layerTimeOffsetMs.concat(primaryCleanupFn)), wn = sharedRuntimeState.layerTimeOffsetMs.length + " media tersedia (+" + primaryCleanupFn.length + " baru: " + primaryCleanupFn.map(secondaryCanvasCtx => secondaryCanvasCtx.name).join(', ') + ')', pendingFieldList(), sharedRuntimeState.updateGroupBreadcrumbs(), pixelSpan(), sharedRuntimeState.appendLogMessage("[IMPORT] " + primaryCleanupFn.length + " media ditambahkan (total " + sharedRuntimeState.layerTimeOffsetMs.length + " media di Galeri)."));
    } finally {
      sharedRuntimeState.activeLayerCount("photo");
    }
  }
}
async function secondaryCacheMap(a, b) {
  let secondaryNotifyFn = a.src;
  a.src = URL.createObjectURL(b), a.isVideo = /^video\//.test(b.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(b.name), secondaryNotifyFn.startsWith("blob:") && (URL.revokeObjectURL(secondaryNotifyFn), sharedRuntimeState.activeColumnEl = sharedRuntimeState.activeColumnEl.filter(secondaryCanvasCtx => secondaryCanvasCtx !== secondaryNotifyFn)), sharedRuntimeState.activeColumnEl.push(a.src), sharedRuntimeState.activeAudioBufferMap.delete(secondaryNotifyFn), await sharedRuntimeState.runBusyIndicatorTask("media:replace", "Memuat " + a.name + '…', async () => {
    await sharedRuntimeState.activeItemIndex(a.name), sharedRuntimeState.renderEngine.setImages(sharedRuntimeState.collectImageMediaMap()), sharedRuntimeState.isDirty = true, pixelSpan(), sharedRuntimeState.updateGroupBreadcrumbs();
  }), wn = sharedRuntimeState.layerTimeOffsetMs.length + " media tersedia (terakhir diganti: " + a.name + ')', pendingFieldList(), sharedRuntimeState.appendLogMessage("[IMPORT] Media \"" + a.name + "\" diganti manual.");
}
function pixelSpan() {
  if (!sharedRuntimeState.activePitchFlag) return;
  sharedRuntimeState.activePitchFlag.innerHTML = '';
  let galleryCount = document.getElementById("galleryCount"),
    primaryCommitFn = sharedRuntimeState.activePathCmds.list().filter(a => a.kind && !a.isAudio && !sharedRuntimeState.layerTimeOffsetMs.some(secondaryCanvasCtx => secondaryCanvasCtx.name === a.name)),
    primaryEndMs = [...sharedRuntimeState.layerTimeOffsetMs.map(a => ({
      ref: a,
      local: true
    })), ...primaryCommitFn.map(a => ({
      ref: a,
      local: false
    }))];
  if (galleryCount && (galleryCount.textContent = primaryEndMs.length ? primaryEndMs.length + " file" : ''), !primaryEndMs.length) {
    sharedRuntimeState.activePitchFlag.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada media. Ketuk tombol di atas untuk menambah foto atau video.</div>";
    return;
  }
  let set = new Set(sharedRuntimeState.mediaUriMap.values());
  for (let {
    ref: secondaryNotifyFn,
    local: secondaryCancelFn
  } of primaryEndMs) {
    let divEl = document.createElement("div");
    divEl.className = "g-item";
    let primaryEntryList = sharedRuntimeState.pendingMatrixBuf(secondaryNotifyFn.name, secondaryNotifyFn);
    divEl.appendChild(sharedRuntimeState.createMediaThumbnail(secondaryNotifyFn.name, "g-thumb"));
    let divEl2 = document.createElement("div");
    divEl2.className = "g-badges", primaryEntryList && (divEl2.innerHTML += "<span class=\"badge video\">Video</span>"), secondaryCancelFn || (divEl2.innerHTML += "<span class=\"badge\">Link</span>"), set.has(secondaryNotifyFn.name) && (divEl2.innerHTML += "<span class=\"badge used\">Dipakai</span>"), divEl2.children.length && divEl.appendChild(divEl2);
    let divEl3 = document.createElement("div");
    if (divEl3.className = "g-meta", divEl3.textContent = secondaryNotifyFn.name, divEl3.title = secondaryNotifyFn.name, divEl.appendChild(divEl3), secondaryCancelFn) {
      let divEl4 = document.createElement("div");
      divEl4.className = "g-actions";
      let labelEl = document.createElement("label");
      labelEl.className = "btn sm", labelEl.innerHTML = sharedRuntimeState.iconMarkupMap.upload + "<span>Perbarui file</span>";
      let inputEl = document.createElement("input");
      inputEl.type = "file", inputEl.accept = "image/*,video/*", inputEl.hidden = true, inputEl.addEventListener("change", async a => {
        let secondaryCharOffset = a.target.files[0];
        a.target.value = '', secondaryCharOffset && (await secondaryCacheMap(secondaryNotifyFn, secondaryCharOffset).catch(secondaryCanvasCtx => sharedRuntimeState.appendLogMessage("[IMPORT] Gagal ganti media: " + secondaryCanvasCtx.message)));
      }), labelEl.appendChild(inputEl), divEl4.appendChild(labelEl), divEl.appendChild(divEl4);
    }
    sharedRuntimeState.activePitchFlag.appendChild(divEl);
  }
}
function primaryPathCmds(a) {
  if (!a) return;
  let url = URL.createObjectURL(a);
  sharedRuntimeState.activeByteCount && URL.revokeObjectURL(sharedRuntimeState.activeByteCount), sharedRuntimeState.activeByteCount = url, ft = '' + a.name + (/^video\//.test(a.type) ? " (audio dari video)" : ''), sharedRuntimeState.uploadedFileUrlMap.has(a.name) || (sharedRuntimeState.mediaSlotListEl.push({
    name: a.name,
    src: url
  }), sharedRuntimeState.uploadedFileUrlMap.set(a.name, url));
  let secondaryNotifyFn = sharedRuntimeState.activeScene ? sharedRuntimeState.activeEntryList(sharedRuntimeState.activeScene, 0, [])[0] : null;
  sharedRuntimeState.pendingBlendSpec.set(secondaryNotifyFn ? secondaryNotifyFn.layer.id || "audio-0" : "main-audio", a.name), secondaryNotifyFn || sharedRuntimeState.missingMediaList.length ? (sharedRuntimeState.activeToolbarEl(), sharedRuntimeState.showRuntimeToast({
    force: true
  })) : sharedRuntimeState.loadPresetFromUrl(url, ft), sharedRuntimeState.refreshTimelineAndInspector(), pendingFieldList(), sharedRuntimeState.appendLogMessage("[IMPORT] Audio ditambahkan: " + a.name + ' (' + (a.type || "tipe tidak dikenal") + ').');
}
async function pendingRulerEl() {
  sharedRuntimeState.pendingKeyframeRec("reset", "Kembali ke preset contoh…"), await sharedRuntimeState.sceneFpsEl();
  try {
    sharedRuntimeState.activeColorRgba(false), sharedRuntimeState.pendingScaleVal = [], sharedRuntimeState.pendingTexHandle = [], sharedRuntimeState.activeTexHandle(), sharedRuntimeState.activeLoopState.innerHTML = '', sharedRuntimeState.activeSourceVec.style.display = "none", sharedRuntimeState.activeCommitFn = -1, bi = '', ft = '', wn = '';
    for (let secondaryNotifyFn of sharedRuntimeState.activeColumnEl) URL.revokeObjectURL(secondaryNotifyFn);
    sharedRuntimeState.activeColumnEl = [], sharedRuntimeState.activeByteCount && (URL.revokeObjectURL(sharedRuntimeState.activeByteCount), sharedRuntimeState.activeByteCount = null), await sharedRuntimeState.preloadSampleMedia(), sharedRuntimeState.mediaUriMap.clear(), sharedRuntimeState.pendingBlendSpec.clear(), sharedRuntimeState.activeScene = parseSceneXml(sharedRuntimeState.loadedSceneXmlText, sharedRuntimeState.loadedSceneFilename), await primaryTargetRect(), sharedRuntimeState.loadPresetFromUrl(sharedRuntimeState.pendingCanvasCtx, sharedRuntimeState.pendingCanvasCtx.split('/').pop()), pixelSpan(), pendingFieldList(), sharedRuntimeState.appendLogMessage("[IMPORT] Kembali ke preset contoh (foto + audio bawaan).");
  } finally {
    sharedRuntimeState.activeLayerCount("reset");
  }
}
async function primaryRateVal(a, b, c = null) {
  let params = new URLSearchParams(c || {});
  params.set("url", b);
  let secondaryNotifyFn = await fetch(a + '?' + params.toString()),
    secondaryCancelFn = null;
  try {
    secondaryCancelFn = await secondaryNotifyFn.json();
  } catch {}
  if (!secondaryNotifyFn.ok) throw new Error(secondaryCancelFn && (secondaryCancelFn.error || secondaryCancelFn.message) || "HTTP " + secondaryNotifyFn.status);
  if (!secondaryCancelFn) throw new Error("Respons server kosong atau bukan JSON");
  return secondaryCancelFn;
}
async function primaryInputEl() {
  let trim = sharedRuntimeState.tiktokLinkInputEl.value.trim();
  if (!trim) {
    sharedRuntimeState.activeLookupMap.textContent = "isi URL TikTok dulu";
    return;
  }
  sharedRuntimeState.activeNotifyFn.disabled = true, sharedRuntimeState.activeLookupMap.textContent = "mengambil...";
  try {
    let secondaryNotifyFn = (await primaryRateVal("/api/tiktok", trim)).media;
    sharedRuntimeState.activeLookupMap.textContent = secondaryNotifyFn, ft = "TikTok: " + trim, sharedRuntimeState.loadPresetFromUrl(secondaryNotifyFn, "TikTok " + trim.split('/').pop()), pendingFieldList(), sharedRuntimeState.appendLogMessage("[URL] Media TikTok didapat: " + secondaryNotifyFn);
  } catch (secondaryNotifyFn) {
    sharedRuntimeState.activeLookupMap.textContent = "gagal: " + secondaryNotifyFn.message, sharedRuntimeState.appendLogMessage("[URL] TikTok gagal: " + secondaryNotifyFn.message);
  } finally {
    sharedRuntimeState.activeNotifyFn.disabled = false;
  }
}
async function lineOffset(a = null, directUrl = null) {
  let trim = directUrl ? directUrl.trim() : (sharedRuntimeState.linkInputEl ? sharedRuntimeState.linkInputEl.value.trim() : "");
  if (!trim) {
    if (sharedRuntimeState.pendingCursorPos) sharedRuntimeState.pendingCursorPos.textContent = "isi link MotionCraft dulu";
    throw new Error("Link MotionCraft kosong");
  }
  if (sharedRuntimeState.activeCleanupFn) sharedRuntimeState.activeCleanupFn.disabled = true;
  if (sharedRuntimeState.pendingCursorPos) sharedRuntimeState.pendingCursorPos.textContent = "mengambil XML + media...";
  sharedRuntimeState.pendingKeyframeRec("xml", "Mengambil XML + media dari link share…");
  try {
    let secondaryNotifyFn = await primaryRateVal("/api/project-xml", trim, a ? {
        project: a
      } : null);
    if (!secondaryNotifyFn || !secondaryNotifyFn.xml) {
      throw new Error((secondaryNotifyFn && secondaryNotifyFn.error) || "Format respon proyek tidak valid");
    }
    let secondaryCancelFn = secondaryNotifyFn.xml;
    sharedRuntimeState.activeFooterEl("xml", "Mendaftarkan media package…", (secondaryNotifyFn.media || []).length + " file");
    let primaryEntryList = sharedRuntimeState.pendingSourceVec(secondaryNotifyFn.media);
    Array.isArray(secondaryNotifyFn.projects) && secondaryNotifyFn.projects.length > 1 ? (sharedRuntimeState.layerInspectorEl.innerHTML = '', secondaryNotifyFn.projects.forEach(secondaryCanvasCtx => {
      let optionEl = document.createElement("option");
      optionEl.value = secondaryCanvasCtx.name, optionEl.textContent = secondaryCanvasCtx.title || secondaryCanvasCtx.name, secondaryCanvasCtx.name === secondaryNotifyFn.xmlName && (optionEl.selected = true), sharedRuntimeState.layerInspectorEl.appendChild(optionEl);
    }), sharedRuntimeState.pendingAlphaVal && (sharedRuntimeState.pendingAlphaVal.style.display = '')) : (sharedRuntimeState.pendingAlphaVal && (sharedRuntimeState.pendingAlphaVal.style.display = "none")), sharedRuntimeState.pendingCursorPos && (sharedRuntimeState.pendingCursorPos.textContent = "XML " + secondaryNotifyFn.xmlName + ' (' + secondaryCancelFn.length.toLocaleString("id-ID") + " karakter) + " + primaryEntryList + " media"), sharedRuntimeState.appendLogMessage("[URL] XML \"" + secondaryNotifyFn.xmlName + "\" dari link MotionCraft didapat (" + secondaryCancelFn.length + " karakter, " + primaryEntryList + " media)."), await colIndex([new File([secondaryCancelFn], secondaryNotifyFn.xmlName || "motioncraft-url.xml", {
      type: "application/xml"
    })]);
  } catch (secondaryNotifyFn) {
    if (sharedRuntimeState.pendingCursorPos) sharedRuntimeState.pendingCursorPos.textContent = "gagal: " + secondaryNotifyFn.message;
    sharedRuntimeState.appendLogMessage("[URL] MotionCraft gagal: " + secondaryNotifyFn.message);
    sharedRuntimeState.pendingScrollOffset("Gagal mengambil link MotionCraft: " + secondaryNotifyFn.message);
    throw secondaryNotifyFn;
  } finally {
    if (sharedRuntimeState.activeCleanupFn) sharedRuntimeState.activeCleanupFn.disabled = false;
    sharedRuntimeState.activeLayerCount("xml");
  }
}
async function secondaryViewportBox(directUrl = null) {
  let trim = directUrl ? directUrl.trim() : (sharedRuntimeState.audioMasterGain ? sharedRuntimeState.audioMasterGain.value.trim() : "");
  if (!trim) {
    if (sharedRuntimeState.pendingOffsetVec) sharedRuntimeState.pendingOffsetVec.textContent = "isi link Google Drive dulu";
    throw new Error("Link Google Drive kosong");
  }
  if (sharedRuntimeState.pendingTileSize) sharedRuntimeState.pendingTileSize.disabled = true;
  if (sharedRuntimeState.pendingOffsetVec) sharedRuntimeState.pendingOffsetVec.textContent = "mengambil XML dari Drive...";
  sharedRuntimeState.pendingKeyframeRec("xml", "Mengambil XML dari Google Drive…");
  try {
    let secondaryNotifyFn = await primaryRateVal("/api/drive-xml", trim);
    if (!secondaryNotifyFn || !secondaryNotifyFn.xml) {
      throw new Error((secondaryNotifyFn && secondaryNotifyFn.error) || "Gagal mengambil XML dari Google Drive");
    }
    let secondaryCancelFn = secondaryNotifyFn.xml;
    if (sharedRuntimeState.pendingOffsetVec) sharedRuntimeState.pendingOffsetVec.textContent = "XML " + secondaryNotifyFn.name + ' (' + secondaryCancelFn.length.toLocaleString("id-ID") + " karakter)";
    sharedRuntimeState.appendLogMessage("[DRIVE] XML \"" + secondaryNotifyFn.name + "\" dari Google Drive didapat (" + secondaryCancelFn.length + " karakter).");
    await colIndex([new File([secondaryCancelFn], secondaryNotifyFn.name || "drive.xml", {
      type: "application/xml"
    })]);
  } catch (secondaryNotifyFn) {
    if (sharedRuntimeState.pendingOffsetVec) sharedRuntimeState.pendingOffsetVec.textContent = "gagal: " + secondaryNotifyFn.message;
    sharedRuntimeState.appendLogMessage("[DRIVE] gagal: " + secondaryNotifyFn.message);
    sharedRuntimeState.pendingScrollOffset("Gagal mengambil XML dari Google Drive: " + secondaryNotifyFn.message);
    throw secondaryNotifyFn;
  } finally {
    if (sharedRuntimeState.pendingTileSize) sharedRuntimeState.pendingTileSize.disabled = false;
    sharedRuntimeState.activeLayerCount("xml");
  }
}
function secondaryThumbEl(a) {
  let primaryEntryList = String(a || ''),
    match = primaryEntryList.match(/filename\*=UTF-8''([^;]+)/i),
    match2 = primaryEntryList.match(/filename="?([^";]+)"?/i),
    secondaryNotifyFn = match ? match[1] : match2 ? match2[1] : '';
  if (!secondaryNotifyFn) return '';
  try {
    return decodeURIComponent(secondaryNotifyFn).trim();
  } catch {
    return secondaryNotifyFn.trim();
  }
}
async function pathCmds() {
  let trim = sharedRuntimeState.driveLinkInputEl.value.trim();
  if (!trim) {
    sharedRuntimeState.activeCacheMap.textContent = "isi link Google Drive dulu";
    return;
  }
  sharedRuntimeState.activeMuteState.disabled = true, sharedRuntimeState.activeCacheMap.textContent = "mengambil audio dari Drive...";
  try {
    let params = new URLSearchParams(trim ? {
        url: trim,
        kind: "audio",
        start: '0',
        end: '0'
      } : {}),
      secondaryNotifyFn = await fetch("/api/drive-media?" + params.toString());
    if (!secondaryNotifyFn.ok) {
      let secondaryCleanupFn = "HTTP " + secondaryNotifyFn.status;
      try {
        secondaryCleanupFn = (await secondaryNotifyFn.json()).error || secondaryCleanupFn;
      } catch {}
      throw new Error(secondaryCleanupFn);
    }
    let secondaryCancelFn = secondaryThumbEl(secondaryNotifyFn.headers.get("content-disposition")) || "audio dari Drive",
      secondaryCharOffset = "/api/drive-media?url=" + encodeURIComponent(trim) + "&kind=audio";
    sharedRuntimeState.uploadedFileUrlMap.has(secondaryCancelFn) || sharedRuntimeState.mediaSlotListEl.push({
      name: secondaryCancelFn,
      src: secondaryCharOffset
    }), sharedRuntimeState.uploadedFileUrlMap.set(secondaryCancelFn, secondaryCharOffset), sharedRuntimeState.pendingBlendSpec.set(sharedRuntimeState.activeScene && sharedRuntimeState.activeScene.audio && sharedRuntimeState.activeScene.audio[0] ? sharedRuntimeState.activeScene.audio[0].id || "audio-0" : "main-audio", secondaryCancelFn), ft = secondaryCancelFn + " (Google Drive)", sharedRuntimeState.activeCacheMap.textContent = "audio " + secondaryCancelFn + " siap dimuat", sharedRuntimeState.appendLogMessage("[DRIVE] Audio \"" + secondaryCancelFn + "\" dari Google Drive dipakai sebagai track project."), sharedRuntimeState.loadPresetFromUrl(secondaryCharOffset, ft), sharedRuntimeState.refreshTimelineAndInspector(), pendingFieldList();
  } catch (secondaryNotifyFn) {
    sharedRuntimeState.activeCacheMap.textContent = "gagal: " + secondaryNotifyFn.message, sharedRuntimeState.appendLogMessage("[DRIVE] audio gagal: " + secondaryNotifyFn.message), sharedRuntimeState.pendingScrollOffset("Gagal mengambil audio dari Google Drive: " + secondaryNotifyFn.message);
  } finally {
    sharedRuntimeState.activeMuteState.disabled = false;
  }
}
function primaryCurveSpec() {
  if (sharedRuntimeState.isInstantMode) {
    let join3 = sharedRuntimeState.activeMediaAsset.join(', ');
    return "audio: dari layer video" + (join3 ? ' (' + join3 + ')' : '') + " - Putar";
  }
  if (sharedRuntimeState.missingMediaList.length) {
    let secondaryCharOffset = sharedRuntimeState.missingMediaList.filter(a => !a.broken && !a.el.paused).length,
      secondaryCleanupFn = sharedRuntimeState.missingMediaList.filter(a => a.broken).length,
      secondarySlotIndex = sharedRuntimeState.audioPlaybackRate === 1 ? '' : " @ " + sharedRuntimeState.audioPlaybackRate.toFixed(3) + 'x';
    return "audio: " + sharedRuntimeState.missingMediaList.length + " layer (" + secondaryCharOffset + " main" + (secondaryCleanupFn ? ', ' + secondaryCleanupFn + " gagal" : '') + ')' + secondarySlotIndex + (sharedRuntimeState.isPlayingState ? " - " + (sharedRuntimeState.playheadTimeMs / 1000).toFixed(2) + 's' : " - siap");
  }
  if (!sharedRuntimeState.audioElement) return "audio: belum dibuat";
  if (sharedRuntimeState.playheadTimeBadgeEl) return "audio: GAGAL dimuat" + (sharedRuntimeState.audioElement.error ? " (kode " + sharedRuntimeState.audioElement.error.code + ')' : '') + " - timeline jalan tanpa suara";
  let secondaryNotifyFn = sharedRuntimeState.audioPlaybackRate === 1 ? '' : " @ " + sharedRuntimeState.audioPlaybackRate.toFixed(3) + 'x',
    secondaryCancelFn = Number.isFinite(sharedRuntimeState.audioElement.duration) ? " / " + sharedRuntimeState.audioElement.duration.toFixed(2) + 's' : '';
  return sharedRuntimeState.audioElement.paused ? "audio: siap" + secondaryCancelFn + " (readyState " + sharedRuntimeState.audioElement.readyState + ')' + secondaryNotifyFn + " - tekan Putar" : "audio: main @ " + sharedRuntimeState.audioElement.currentTime.toFixed(2) + 's' + secondaryCancelFn + " (readyState " + sharedRuntimeState.audioElement.readyState + ')' + secondaryNotifyFn;
}
function pendingLabelEl(a) {
  let trim = String(a || '').trim();
  if (!trim) return '';
  if (sharedRuntimeState.uploadedFileUrlMap.has(trim)) return sharedRuntimeState.uploadedFileUrlMap.get(trim);
  let primaryEntryList = sharedRuntimeState.activeSliderEl(trim);
  if (primaryEntryList) {
    let secondaryNotifyFn = primaryEntryList.src || primaryEntryList.url;
    return sharedRuntimeState.uploadedFileUrlMap.has(primaryEntryList.name) || (sharedRuntimeState.mediaSlotListEl.push({
      name: primaryEntryList.name,
      src: secondaryNotifyFn
    }), sharedRuntimeState.uploadedFileUrlMap.set(primaryEntryList.name, secondaryNotifyFn)), secondaryNotifyFn;
  }
  if (/^(blob:|data:|https?:|\.\/|\/)/i.test(trim)) return trim;
  return /^[a-z][a-z0-9+.-]*:/i.test(trim) ? '' : sharedRuntimeState.activeTileSize + encodeURIComponent(trim);
}

  registerRuntimeExports({ activeRulerEl: primarySiblingEl, pendingLoopState: secondaryPixelSpan, activeFormatFn: secondaryFormatFn, initSceneMediaElements: primaryTargetRect, resetSceneWorkspace: pendingFieldList, activeTrackEl: primaryButtonEl, activeDepthLevel: colIndex, pendingPlayState: secondaryTileSize, populateLayerSelector: pixelSpan, activeAudioBuf: primaryPathCmds, activeStatusEl: pendingRulerEl, loadTikTokMedia: primaryInputEl, activePassIndex: lineOffset, pendingDirtyFlag: secondaryViewportBox, loadDriveMedia: pathCmds, activeTrackItem: primaryCurveSpec, activeBadgeEl: pendingLabelEl });
}
