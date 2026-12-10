import { sharedRuntimeState, registerRuntimeExports, defineRuntimeProperty } from './runtime-shared.js';
import { evaluateChannel, parseSceneXml } from './geometry.js';

export function initRuntimeSceneLoader() {
  const runtime = sharedRuntimeState;

  let presetSummary = '';
  let audioSummary = '';
  let mediaSummary = '';

  function isVideoSlot(key) {
    const resolved = runtime.mediaUriMap.get(key) || key;
    const media = runtime.activeSliderEl(resolved);
    return Boolean(media && runtime.pendingMatrixBuf(media.name || resolved, media));
  }

  function layerGainAt(layer, progress) {
    if (!layer || layer.gain == null) return 1;
    let value;
    try {
      value = evaluateChannel(layer.gain, progress);
    } catch {
      return 1;
    }
    const gain = Array.isArray(value) ? value[0] : value;
    return Number.isFinite(gain) ? Math.max(0, gain) : 1;
  }

  function buildAudioTrack(layer, offsetMs, url) {
    const gainPoints = [];
    for (let step = 0; step <= 16; step += 1) {
      const progress = step / 16;
      gainPoints.push([progress, layerGainAt(layer, progress)]);
    }
    return {
      url,
      label: layer.label || layer.id || 'layer audio',
      kind: 'video',
      speed: layer.speed || 1,
      inTimeMs: layer.inTime || 0,
      layerStartMs: offsetMs + layer.startTime,
      layerEndMs: offsetMs + layer.endTime,
      offsetMs: runtime.activeExportCfg,
      rate: runtime.audioPlaybackRate,
      gainPoints,
    };
  }

  function askAudioProblem({ intro, lines, canPartial }) {
    const dialog = document.getElementById('audioProblemDlg');
    if (!dialog || typeof dialog.showModal !== 'function') {
      let proceed = true;
      try {
        proceed = typeof confirm === 'function'
          ? confirm(`${intro}\n\n${lines.join('\n')}\n\nLanjutkan ekspor TANPA audio?`)
          : true;
      } catch {
        proceed = true;
      }
      return Promise.resolve(proceed ? 'noaudio' : 'cancel');
    }

    document.getElementById('audioProblemIntro').textContent = intro;
    document.getElementById('audioProblemList').textContent = lines.join('\n');
    const partialButton = document.getElementById('audioProblemPartial');
    partialButton.hidden = !canPartial;

    return new Promise((resolve) => {
      let settled = false;
      const settle = (choice) => {
        if (settled) return;
        settled = true;
        dialog.removeEventListener('close', onClose);
        if (dialog.open) dialog.close();
        resolve(choice);
      };
      const onClose = () => settle('cancel');
      dialog.addEventListener('close', onClose);
      partialButton.onclick = () => settle('partial');
      document.getElementById('audioProblemNoAudio').onclick = () => settle('noaudio');
      document.getElementById('audioProblemCancel').onclick = () => settle('cancel');
      dialog.showModal();
    });
  }

  function collectExportAudioTracks() {
    if (!runtime.activeScene) return null;

    const tracks = runtime.activeEntryList(runtime.activeScene, 0, [])
      .map(({ layer, offsetMs }) => {
        if (runtime.activePassCount(layer)) return null;
        const { url } = runtime.activeDirtyFlag(layer);
        return url ? buildAudioTrack(layer, offsetMs, url) : null;
      })
      .filter(Boolean);

    const videoAudioToggle = document.getElementById('videoAudioMute');
    const includeVideoAudio = videoAudioToggle ? videoAudioToggle.checked : true;
    if (includeVideoAudio) {
      for (const { layer, offsetMs, key } of runtime.activeInputList(runtime.activeScene, 0, [])) {
        if (!isVideoSlot(key)) {
          runtime.appendLogMessage(`[EXPORT][AUDIO] Lewati "${layer.label || layer.id}": slot media "${key}" belum berisi file video (terpasang: ${runtime.mediaUriMap.get(key) || '-'}).`);
          continue;
        }
        const { url } = runtime.activeShaderProg(key);
        if (url) tracks.push(buildAudioTrack(layer, offsetMs, url));
      }
    }
    return tracks.length ? tracks : null;
  }

  function entryRangeText(entry) {
    const startSec = ((entry.offsetMs + entry.layer.startTime) / 1000).toFixed(1);
    const endSec = ((entry.offsetMs + entry.layer.endTime) / 1000).toFixed(1);
    return `${startSec}-${endSec}s`;
  }

  function refreshSceneAudio() {
    const videoEntries = runtime.activeScene
      ? runtime.activeInputList(runtime.activeScene, 0, [])
      : [];
    runtime.activeEndMs = videoEntries;

    const missingSlots = [...new Set(videoEntries
      .filter((entry) => !isVideoSlot(entry.key))
      .map((entry) => `${entry.key} -> ${runtime.mediaUriMap.get(entry.key) || '-'}`))];
    if (missingSlots.length) {
      runtime.appendLogMessage(`[AUDIO] PERHATIAN: ${missingSlots.length} slot video belum berisi file video (diganti gambar contoh), jadi tidak ada suaranya. Tambahkan file mp4 aslinya di tab Media: ${missingSlots.join(' | ')}`);
    }

    for (const entry of runtime.activeEndMs) {
      entry.el = runtime.pendingMediaAsset(entry.key);
    }
    runtime.activeMediaAsset = [...new Set(videoEntries.map((entry) => entry.key))];

    const audioEntries = runtime.activeScene
      ? runtime.activeEntryList(runtime.activeScene, 0, [])
      : [];
    runtime.isInstantMode = videoEntries.length > 0;

    if (audioEntries.length) {
      runtime.activeThumbEl();
      runtime.activeToolbarEl();
      const labels = audioEntries.map((entry) => (
        `${entry.layer.label || entry.layer.id || 'audio'} ${entryRangeText(entry)}`
      ));
      if (labels.length) runtime.appendLogMessage(`[AUDIO] Layer audio: ${labels.join(', ')}`);
    } else {
      runtime.pendingZoomRatio();
      if (runtime.isInstantMode) runtime.activeThumbEl();
    }

    if (runtime.isInstantMode) {
      const labels = videoEntries.map((entry) => (
        `${entry.layer.label || entry.layer.id || entry.layer.fillVideo} ${entryRangeText(entry)}${entry.layer.hidden ? ' (audio-only)' : ''}`
      ));
      runtime.appendLogMessage(`[AUDIO] Layer video sumber suara: ${labels.join(', ')}`);
    }

    runtime.pendingTargetRect();
    runtime.showRuntimeToast({ force: true });
    return runtime.isInstantMode;
  }

  async function loadLibrary({ kind, heading, ids, loadOne, labelFor }) {
    if (kind !== 'fx' && !ids.length) return;
    runtime.pendingKeyframeRec(kind, heading);
    try {
      let done = 0;
      const loader = kind === 'fx'
        ? runtime.renderEngine.loadEffectLibrary
        : runtime.renderEngine.loadShapeLibrary;
      await loader.call(runtime.renderEngine, ids, async (id) => {
        const loaded = await loadOne(id);
        done += 1;
        runtime.activeFooterEl(kind, heading, `${done}/${ids.length} ${labelFor(id)}`);
        return loaded;
      });
    } finally {
      runtime.activeLayerCount(kind);
    }
  }

  async function prepareScene() {
    const scene = runtime.activeScene;
    runtime.pendingGroupNode();
    await runtime.activeInputEl();
    runtime.groupStack = [];
    runtime.hiddenLayerIds.clear();
    runtime.appendLogMessage(`[SCENE] "${scene.title}" ${scene.width}x${scene.height} ${(scene.totalTime / 1000).toFixed(2)}s @ ${scene.fps}fps`);
    runtime.activeRenderFn();
    runtime.appendLogMessage(`[SCENE] ${scene.layers.length} layer, ${scene.media.length} media, ${scene.audio.length} audio, ${scene.bookmarks.length} bookmark`);
    runtime.audioDecodeContext.textContent = `${scene.title} - ${scene.layers.length} layer - ${(scene.totalTime / 1000).toFixed(1)}s`;
    runtime.renderEngine.setScene(scene);
    runtime.renderEngine.setImages(runtime.collectImageMediaMap());

    const effectIds = [...runtime.activeTokenList(scene, new Set())];
    runtime.appendLogMessage(`[SCENE] ${effectIds.length} efek unik dipakai preset ini`);
    await loadLibrary({
      kind: 'fx',
      heading: 'Menyiapkan efek shader…',
      ids: effectIds,
      loadOne: (id) => runtime.pendingMuteState(id),
      labelFor: (id) => String(id).split('.').pop(),
    });

    const shapeIds = [...runtime.activeFieldList(scene, new Set())];
    await loadLibrary({
      kind: 'shape',
      heading: 'Menyiapkan bentuk bawaan…',
      ids: shapeIds,
      loadOne: (id) => runtime.activePreviewEl(id),
      labelFor: (id) => id,
    });

    runtime.updateGroupBreadcrumbs();
    runtime.refreshTimelineAndInspector();
    renderGallery();
    if (runtime.isSimpleMode) {
      runtime.setLandingVisible(false);
      runtime.activePlayState = -1;
      runtime.activeLineOffset();
      const titleEl = document.getElementById('sTitle');
      if (titleEl) titleEl.textContent = scene.title || 'Preset';
    }

    runtime.activeWidthPx = null;
    runtime.pendingParamEntry();
    refreshSceneAudio();
    runtime.activeParseFn();
    runtime.sceneTitleEl = false;

    const blockers = runtime.activeRetryCount();
    if (blockers.length) runtime.updateClock(blockers);
    runtime.videoExportActive.max = String(Math.round(scene.totalTime));
    if (runtime.playheadTimeMs > scene.totalTime) runtime.playheadTimeMs = 0;
    runtime.videoExportActive.value = String(Math.round(runtime.playheadTimeMs));
    runtime.syncRangeInputFill(runtime.videoExportActive);
    runtime.isRenderLoopIdle = false;
    runtime.getPos();
    const frameMs = Math.min(runtime.playheadTimeMs, scene.totalTime);
    await runtime.renderEngine.prepareMedia(frameMs);
    runtime.renderEngine.renderAt(frameMs);
    runtime.getPos();
    runtime.pendingExportCfg.textContent = `${runtime.renderEngine.workWidth}x${runtime.renderEngine.workHeight} (canvas ${runtime.stageCanvasEl.width}x${runtime.stageCanvasEl.height})`;
    runtime.activeErrorList.value = 'auto';
    runtime.isDirty = true;
    runtime.activeButtonEl();
    if (typeof runtime.pendingChildNode === 'function') runtime.pendingChildNode();
  }

  function updateImportSummary(extraMessage) {
    const parts = [];
    if (presetSummary) parts.push(`preset: ${presetSummary}`);
    if (audioSummary) parts.push(`audio: ${audioSummary}`);
    if (mediaSummary) parts.push(`foto: ${mediaSummary}`);
    if (runtime.activeScene) {
      const scene = runtime.activeScene;
      parts.push(`${scene.layers.length} layer, ${(scene.totalTime / 1000).toFixed(1)}s, ${scene.width}x${scene.height}`);
    }
    if (extraMessage) parts.push(extraMessage);
    runtime.activeSpanMs.textContent = parts.join('\n')
      || 'pilih file .xml (boleh 2: preset + grup), audio (mp4 boleh), dan foto sendiri';
  }

  function wrapGroupXml(innerXml, title, scene) {
    const safeTitle = String(title).replace(/["<>]/g, '');
    return `<scene width="${scene.width}" height="${scene.height}" totalTime="${scene.totalTime}" fps="${scene.fps}" bgcolor="#00000000" title="${safeTitle}">${innerXml}</scene>`;
  }

  function uploadedPresetAt(index) {
    return index >= 0 && runtime.pendingScaleVal[index]
      ? runtime.pendingScaleVal[index]
      : null;
  }

  async function assembleScene(selectedIndex, extraMessages) {
    const problems = [];
    runtime.pendingKeyframeRec('scene', 'Menyusun scene…');
    try {
      await runtime.sceneFpsEl();

      const uploaded = uploadedPresetAt(selectedIndex) || uploadedPresetAt(runtime.activeCommitFn);
      let scene;
      let chosenName = '';
      if (uploaded) {
        chosenName = uploaded.name;
        scene = parseSceneXml(uploaded.text, uploaded.name);
        if (!scene.title) scene.title = uploaded.name.replace(/\.xml$/i, '');
      } else {
        chosenName = runtime.loadedSceneFilename;
        scene = parseSceneXml(runtime.loadedSceneXmlText, runtime.loadedSceneFilename);
      }

      let addedGroupLayers = 0;
      for (const groupFile of runtime.pendingTexHandle) {
        if (groupFile.name === chosenName) continue;
        try {
          const groupScene = parseSceneXml(
            wrapGroupXml(groupFile.text, groupFile.name, scene),
            groupFile.name,
          );
          scene.layers.push(...groupScene.layers);
          for (const media of groupScene.media) {
            if (!scene.media.some((existing) => existing.uri === media.uri)) {
              scene.media.push(media);
            }
          }
          addedGroupLayers += groupScene.layers.length;
        } catch (error) {
          problems.push(`${groupFile.name}: ${error.message}`);
        }
      }

      runtime.activeColorRgba(false);
      runtime.activeScene = scene;
      runtime.activeCommitFn = selectedIndex >= 0 ? selectedIndex : runtime.activeCommitFn;
      runtime.mediaUriMap.clear();
      runtime.pendingBlendSpec.clear();
      if (runtime.mcUploads && runtime.mcUploads.length
        && typeof runtime.mcRestoreMediaUploads === 'function') {
        runtime.mcRestoreMediaUploads(runtime.mcUploads);
      }
      runtime.playheadTimeMs = 0;
      runtime.updatePlayheadCursor(0);
      await prepareScene();
      if (runtime.audioElement && !runtime.playheadTimeBadgeEl) runtime.activeDialogEl();
      if (runtime.renderEngine) runtime.renderEngine.renderAt(0);
      runtime.isDirty = true;

      presetSummary = chosenName;
      if (runtime.pendingScaleVal.length > 1) {
        presetSummary += ` + ${runtime.pendingScaleVal.length - 1} xml lain`;
      }
      if (addedGroupLayers) presetSummary += ` + ${addedGroupLayers} layer grup`;
      updateImportSummary(problems.concat(extraMessages || []).join('\n'));
      runtime.appendLogMessage(`[IMPORT] "${scene.title}" dimuat: ${scene.layers.length} layer, ${scene.media.length} media, ${scene.audio.length} audio.`);
      return true;
    } catch (error) {
      updateImportSummary(`gagal memuat: ${error.message}`);
      runtime.appendLogMessage(`[IMPORT] Gagal: ${error.message}`);
      runtime.pendingScrollOffset(`Gagal menyusun scene: ${error.message}`);
      return false;
    } finally {
      runtime.activeLayerCount('scene');
    }
  }

  async function importXmlFiles(files) {
    const list = [...files];
    if (!list.length) return;

    runtime.pendingKeyframeRec('read', 'Membaca file XML…');
    const sceneFiles = [];
    const groupFiles = [];
    const problems = [];
    try {
      await runtime.sceneFpsEl();
      let done = 0;
      for (const file of list) {
        done += 1;
        runtime.activeFooterEl('read', 'Membaca file XML…', `${done}/${list.length} ${file.name}`);
        let text = '';
        try {
          text = await file.text();
        } catch (error) {
          problems.push(`${file.name}: ${error.message}`);
          continue;
        }
        const entry = { name: file.name, text };
        if (/<scene[\s>]/.test(text)) sceneFiles.push(entry);
        else groupFiles.push(entry);
      }
    } finally {
      runtime.activeLayerCount('read');
    }

    if (!sceneFiles.length && !groupFiles.length) {
      updateImportSummary(problems.join('\n') || 'tidak ada XML yang bisa dibaca');
      return;
    }

    runtime.pendingScaleVal = sceneFiles;
    runtime.pendingTexHandle = groupFiles;
    runtime.activeLoopState.innerHTML = '';
    sceneFiles.forEach((entry, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = entry.name;
      runtime.activeLoopState.appendChild(option);
    });
    runtime.activeSourceVec.style.display = sceneFiles.length > 1 ? '' : 'none';

    let bestIndex = -1;
    let bestShapeCount = -1;
    sceneFiles.forEach((entry, index) => {
      const shapeCount = (entry.text.match(/<shape /g) || []).length;
      if (shapeCount > bestShapeCount) {
        bestShapeCount = shapeCount;
        bestIndex = index;
      }
    });
    if (bestIndex >= 0) runtime.activeLoopState.value = String(bestIndex);
    runtime.appendLogMessage(`[IMPORT] ${sceneFiles.length} preset + ${groupFiles.length} grup XML dibaca.`);
    await assembleScene(bestIndex, problems);
  }

  function isAudioFile(file) {
    return /^audio\//.test(file.type) || /\.(mp3|wav|m4a|aac|ogg)$/i.test(file.name);
  }

  function isVideoFile(file) {
    return /^video\//.test(file.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(file.name);
  }

  async function importMediaFiles(files) {
    const list = [...files];
    if (!list.length) return;

    runtime.pendingKeyframeRec('photo', 'Menambah media ke galeri…');
    await runtime.sceneFpsEl();
    try {
      const added = [];
      let position = 0;
      for (const file of list) {
        position += 1;
        if (isAudioFile(file)) {
          addAudioFile(file);
          continue;
        }
        let name = file.name || `media-${position}`;
        while (runtime.activeRateVal.has(name) || runtime.activePathCmds.has(name)) {
          name = `${position}-${name}`;
        }
        const entry = {
          name,
          src: URL.createObjectURL(file),
          isVideo: isVideoFile(file),
        };
        added.push(entry);
        runtime.activeRateVal.set(name, entry);
        runtime.activeColumnEl.push(entry.src);
      }

      if (added.length) {
        runtime.pendingPitchFlag(runtime.layerTimeOffsetMs.concat(added));
        mediaSummary = `${runtime.layerTimeOffsetMs.length} media tersedia (+${added.length} baru: ${added.map((entry) => entry.name).join(', ')})`;
        updateImportSummary();
        runtime.updateGroupBreadcrumbs();
        renderGallery();
        runtime.appendLogMessage(`[IMPORT] ${added.length} media ditambahkan (total ${runtime.layerTimeOffsetMs.length} media di Galeri).`);
      }
    } finally {
      runtime.activeLayerCount('photo');
    }
  }

  async function replaceGalleryMedia(entry, file) {
    const oldSrc = entry.src;
    entry.src = URL.createObjectURL(file);
    entry.isVideo = isVideoFile(file);
    if (oldSrc.startsWith('blob:')) {
      URL.revokeObjectURL(oldSrc);
      runtime.activeColumnEl = runtime.activeColumnEl.filter((url) => url !== oldSrc);
    }
    runtime.activeColumnEl.push(entry.src);
    runtime.activeAudioBufferMap.delete(oldSrc);
    await runtime.runBusyIndicatorTask('media:replace', `Memuat ${entry.name}…`, async () => {
      await runtime.activeItemIndex(entry.name);
      runtime.renderEngine.setImages(runtime.collectImageMediaMap());
      runtime.isDirty = true;
      renderGallery();
      runtime.updateGroupBreadcrumbs();
    });
    mediaSummary = `${runtime.layerTimeOffsetMs.length} media tersedia (terakhir diganti: ${entry.name})`;
    updateImportSummary();
    runtime.appendLogMessage(`[IMPORT] Media "${entry.name}" diganti manual.`);
  }

  function renderGallery() {
    if (!runtime.activePitchFlag) return;
    runtime.activePitchFlag.innerHTML = '';

    const galleryCount = document.getElementById('galleryCount');
    const remoteItems = runtime.activePathCmds.list().filter((item) => (
      item.kind && !item.isAudio
      && !runtime.layerTimeOffsetMs.some((local) => local.name === item.name)
    ));
    const items = [
      ...runtime.layerTimeOffsetMs.map((item) => ({ item, local: true })),
      ...remoteItems.map((item) => ({ item, local: false })),
    ];

    if (galleryCount) galleryCount.textContent = items.length ? `${items.length} file` : '';
    if (!items.length) {
      runtime.activePitchFlag.innerHTML = '<div class="empty" style="grid-column:1/-1">Belum ada media. Ketuk tombol di atas untuk menambah foto atau video.</div>';
      return;
    }

    const usedNames = new Set(runtime.mediaUriMap.values());
    for (const { item, local } of items) {
      const card = document.createElement('div');
      card.className = 'g-item';
      const isVideo = runtime.pendingMatrixBuf(item.name, item);
      card.appendChild(runtime.createMediaThumbnail(item.name, 'g-thumb'));

      const badges = document.createElement('div');
      badges.className = 'g-badges';
      if (isVideo) badges.innerHTML += '<span class="badge video">Video</span>';
      if (!local) badges.innerHTML += '<span class="badge">Link</span>';
      if (usedNames.has(item.name)) badges.innerHTML += '<span class="badge used">Dipakai</span>';
      if (badges.children.length) card.appendChild(badges);

      const meta = document.createElement('div');
      meta.className = 'g-meta';
      meta.textContent = item.name;
      meta.title = item.name;
      card.appendChild(meta);

      if (local) {
        const actions = document.createElement('div');
        actions.className = 'g-actions';
        const label = document.createElement('label');
        label.className = 'btn sm';
        label.innerHTML = `${runtime.iconMarkupMap.upload}<span>Perbarui file</span>`;
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*,video/*';
        input.hidden = true;
        input.addEventListener('change', async (event) => {
          const file = event.target.files[0];
          event.target.value = '';
          if (!file) return;
          await replaceGalleryMedia(item, file).catch((error) => {
            runtime.appendLogMessage(`[IMPORT] Gagal ganti media: ${error.message}`);
          });
        });
        label.appendChild(input);
        actions.appendChild(label);
        card.appendChild(actions);
      }
      runtime.activePitchFlag.appendChild(card);
    }
  }

  function addAudioFile(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (runtime.activeByteCount) URL.revokeObjectURL(runtime.activeByteCount);
    runtime.activeByteCount = url;
    audioSummary = file.name + (/^video\//.test(file.type) ? ' (audio dari video)' : '');

    if (!runtime.uploadedFileUrlMap.has(file.name)) {
      runtime.mediaSlotListEl.push({ name: file.name, src: url });
      runtime.uploadedFileUrlMap.set(file.name, url);
    }

    const firstAudio = runtime.activeScene
      ? runtime.activeEntryList(runtime.activeScene, 0, [])[0]
      : null;
    runtime.pendingBlendSpec.set(
      firstAudio ? firstAudio.layer.id || 'audio-0' : 'main-audio',
      file.name,
    );
    if (firstAudio || runtime.missingMediaList.length) {
      runtime.activeToolbarEl();
      runtime.showRuntimeToast({ force: true });
    } else {
      runtime.loadPresetFromUrl(url, audioSummary);
    }
    runtime.refreshTimelineAndInspector();
    updateImportSummary();
    runtime.appendLogMessage(`[IMPORT] Audio ditambahkan: ${file.name} (${file.type || 'tipe tidak dikenal'}).`);
  }

  async function resetToSamplePreset() {
    runtime.pendingKeyframeRec('reset', 'Kembali ke preset contoh…');
    await runtime.sceneFpsEl();
    try {
      runtime.activeColorRgba(false);
      runtime.pendingScaleVal = [];
      runtime.pendingTexHandle = [];
      runtime.activeTexHandle();
      runtime.activeLoopState.innerHTML = '';
      runtime.activeSourceVec.style.display = 'none';
      runtime.activeCommitFn = -1;
      presetSummary = '';
      audioSummary = '';
      mediaSummary = '';
      for (const url of runtime.activeColumnEl) URL.revokeObjectURL(url);
      runtime.activeColumnEl = [];
      if (runtime.activeByteCount) {
        URL.revokeObjectURL(runtime.activeByteCount);
        runtime.activeByteCount = null;
      }
      await runtime.preloadSampleMedia();
      runtime.mediaUriMap.clear();
      runtime.pendingBlendSpec.clear();
      runtime.activeScene = parseSceneXml(runtime.loadedSceneXmlText, runtime.loadedSceneFilename);
      await prepareScene();
      runtime.loadPresetFromUrl(runtime.pendingCanvasCtx, runtime.pendingCanvasCtx.split('/').pop());
      renderGallery();
      updateImportSummary();
      runtime.appendLogMessage('[IMPORT] Kembali ke preset contoh (foto + audio bawaan).');
    } finally {
      runtime.activeLayerCount('reset');
    }
  }

  async function fetchJsonForUrl(endpoint, url, extraParams = null) {
    const params = new URLSearchParams(extraParams || {});
    params.set('url', url);
    const response = await fetch(`${endpoint}?${params.toString()}`);
    let payload = null;
    try { payload = await response.json(); } catch {}
    if (!response.ok) {
      throw new Error((payload && (payload.error || payload.message)) || `HTTP ${response.status}`);
    }
    if (!payload) throw new Error('Respons server kosong atau bukan JSON');
    return payload;
  }

  async function loadTikTokMedia() {
    const url = runtime.tiktokLinkInputEl.value.trim();
    if (!url) {
      runtime.activeLookupMap.textContent = 'isi URL TikTok dulu';
      return;
    }
    runtime.activeNotifyFn.disabled = true;
    runtime.activeLookupMap.textContent = 'mengambil...';
    try {
      const mediaUrl = (await fetchJsonForUrl('/api/tiktok', url)).media;
      runtime.activeLookupMap.textContent = mediaUrl;
      audioSummary = `TikTok: ${url}`;
      runtime.loadPresetFromUrl(mediaUrl, `TikTok ${url.split('/').pop()}`);
      updateImportSummary();
      runtime.appendLogMessage(`[URL] Media TikTok didapat: ${mediaUrl}`);
    } catch (error) {
      runtime.activeLookupMap.textContent = `gagal: ${error.message}`;
      runtime.appendLogMessage(`[URL] TikTok gagal: ${error.message}`);
    } finally {
      runtime.activeNotifyFn.disabled = false;
    }
  }

  async function loadShareLink(projectName = null, directUrl = null) {
    const url = directUrl
      ? directUrl.trim()
      : runtime.linkInputEl ? runtime.linkInputEl.value.trim() : '';
    if (!url) {
      if (runtime.pendingCursorPos) runtime.pendingCursorPos.textContent = 'isi link MotionCraft dulu';
      throw new Error('Link MotionCraft kosong');
    }

    if (runtime.activeCleanupFn) runtime.activeCleanupFn.disabled = true;
    if (runtime.pendingCursorPos) runtime.pendingCursorPos.textContent = 'mengambil XML + media...';
    runtime.pendingKeyframeRec('xml', 'Mengambil XML + media dari link share…');
    try {
      const payload = await fetchJsonForUrl(
        '/api/project-xml',
        url,
        projectName ? { project: projectName } : null,
      );
      if (!payload || !payload.xml) {
        throw new Error((payload && payload.error) || 'Format respon proyek tidak valid');
      }
      const xml = payload.xml;
      runtime.activeFooterEl('xml', 'Mendaftarkan media package…', `${(payload.media || []).length} file`);
      const mediaCount = runtime.pendingSourceVec(payload.media);

      if (Array.isArray(payload.projects) && payload.projects.length > 1) {
        runtime.layerInspectorEl.innerHTML = '';
        for (const project of payload.projects) {
          const option = document.createElement('option');
          option.value = project.name;
          option.textContent = project.title || project.name;
          if (project.name === payload.xmlName) option.selected = true;
          runtime.layerInspectorEl.appendChild(option);
        }
        if (runtime.pendingAlphaVal) runtime.pendingAlphaVal.style.display = '';
      } else if (runtime.pendingAlphaVal) {
        runtime.pendingAlphaVal.style.display = 'none';
      }

      if (runtime.pendingCursorPos) {
        runtime.pendingCursorPos.textContent = `XML ${payload.xmlName} (${xml.length.toLocaleString('id-ID')} karakter) + ${mediaCount} media`;
      }
      runtime.appendLogMessage(`[URL] XML "${payload.xmlName}" dari link MotionCraft didapat (${xml.length} karakter, ${mediaCount} media).`);
      await importXmlFiles([new File([xml], payload.xmlName || 'motioncraft-url.xml', {
        type: 'application/xml',
      })]);
    } catch (error) {
      if (runtime.pendingCursorPos) runtime.pendingCursorPos.textContent = `gagal: ${error.message}`;
      runtime.appendLogMessage(`[URL] MotionCraft gagal: ${error.message}`);
      runtime.pendingScrollOffset(`Gagal mengambil link MotionCraft: ${error.message}`);
      throw error;
    } finally {
      if (runtime.activeCleanupFn) runtime.activeCleanupFn.disabled = false;
      runtime.activeLayerCount('xml');
    }
  }

  async function loadDriveXml(directUrl = null) {
    const url = directUrl
      ? directUrl.trim()
      : runtime.audioMasterGain ? runtime.audioMasterGain.value.trim() : '';
    if (!url) {
      if (runtime.pendingOffsetVec) runtime.pendingOffsetVec.textContent = 'isi link Google Drive dulu';
      throw new Error('Link Google Drive kosong');
    }

    if (runtime.pendingTileSize) runtime.pendingTileSize.disabled = true;
    if (runtime.pendingOffsetVec) runtime.pendingOffsetVec.textContent = 'mengambil XML dari Drive...';
    runtime.pendingKeyframeRec('xml', 'Mengambil XML dari Google Drive…');
    try {
      const payload = await fetchJsonForUrl('/api/drive-xml', url);
      if (!payload || !payload.xml) {
        throw new Error((payload && payload.error) || 'Gagal mengambil XML dari Google Drive');
      }
      const xml = payload.xml;
      if (runtime.pendingOffsetVec) {
        runtime.pendingOffsetVec.textContent = `XML ${payload.name} (${xml.length.toLocaleString('id-ID')} karakter)`;
      }
      runtime.appendLogMessage(`[DRIVE] XML "${payload.name}" dari Google Drive didapat (${xml.length} karakter).`);
      await importXmlFiles([new File([xml], payload.name || 'drive.xml', {
        type: 'application/xml',
      })]);
    } catch (error) {
      if (runtime.pendingOffsetVec) runtime.pendingOffsetVec.textContent = `gagal: ${error.message}`;
      runtime.appendLogMessage(`[DRIVE] gagal: ${error.message}`);
      runtime.pendingScrollOffset(`Gagal mengambil XML dari Google Drive: ${error.message}`);
      throw error;
    } finally {
      if (runtime.pendingTileSize) runtime.pendingTileSize.disabled = false;
      runtime.activeLayerCount('xml');
    }
  }

  function filenameFromContentDisposition(header) {
    const text = String(header || '');
    const utf8Match = text.match(/filename\*=UTF-8''([^;]+)/i);
    const plainMatch = text.match(/filename="?([^";]+)"?/i);
    const encoded = utf8Match ? utf8Match[1] : plainMatch ? plainMatch[1] : '';
    if (!encoded) return '';
    try {
      return decodeURIComponent(encoded).trim();
    } catch {
      return encoded.trim();
    }
  }

  async function loadDriveAudio() {
    const url = runtime.driveLinkInputEl.value.trim();
    if (!url) {
      runtime.activeCacheMap.textContent = 'isi link Google Drive dulu';
      return;
    }
    runtime.activeMuteState.disabled = true;
    runtime.activeCacheMap.textContent = 'mengambil audio dari Drive...';
    try {
      const params = new URLSearchParams({ url, kind: 'audio', start: '0', end: '0' });
      const response = await fetch(`/api/drive-media?${params.toString()}`);
      if (!response.ok) {
        let message = `HTTP ${response.status}`;
        try {
          message = (await response.json()).error || message;
        } catch {}
        throw new Error(message);
      }

      const name = filenameFromContentDisposition(response.headers.get('content-disposition'))
        || 'audio dari Drive';
      const mediaUrl = `/api/drive-media?url=${encodeURIComponent(url)}&kind=audio`;
      if (!runtime.uploadedFileUrlMap.has(name)) {
        runtime.mediaSlotListEl.push({ name, src: mediaUrl });
      }
      runtime.uploadedFileUrlMap.set(name, mediaUrl);

      const firstAudioId = runtime.activeScene && runtime.activeScene.audio && runtime.activeScene.audio[0]
        ? runtime.activeScene.audio[0].id || 'audio-0'
        : 'main-audio';
      runtime.pendingBlendSpec.set(firstAudioId, name);
      audioSummary = `${name} (Google Drive)`;
      runtime.activeCacheMap.textContent = `audio ${name} siap dimuat`;
      runtime.appendLogMessage(`[DRIVE] Audio "${name}" dari Google Drive dipakai sebagai track project.`);
      runtime.loadPresetFromUrl(mediaUrl, audioSummary);
      runtime.refreshTimelineAndInspector();
      updateImportSummary();
    } catch (error) {
      runtime.activeCacheMap.textContent = `gagal: ${error.message}`;
      runtime.appendLogMessage(`[DRIVE] audio gagal: ${error.message}`);
      runtime.pendingScrollOffset(`Gagal mengambil audio dari Google Drive: ${error.message}`);
    } finally {
      runtime.activeMuteState.disabled = false;
    }
  }

  function describeAudioState() {
    if (runtime.isInstantMode) {
      const names = runtime.activeMediaAsset.join(', ');
      return `audio: dari layer video${names ? ` (${names})` : ''} - Putar`;
    }
    if (runtime.missingMediaList.length) {
      const playing = runtime.missingMediaList.filter((item) => !item.broken && !item.el.paused).length;
      const broken = runtime.missingMediaList.filter((item) => item.broken).length;
      const rateText = runtime.audioPlaybackRate === 1
        ? ''
        : ` @ ${runtime.audioPlaybackRate.toFixed(3)}x`;
      const positionText = runtime.isPlayingState
        ? ` - ${(runtime.playheadTimeMs / 1000).toFixed(2)}s`
        : ' - siap';
      return `audio: ${runtime.missingMediaList.length} layer (${playing} main${broken ? `, ${broken} gagal` : ''})${rateText}${positionText}`;
    }
    if (!runtime.audioElement) return 'audio: belum dibuat';
    if (runtime.playheadTimeBadgeEl) {
      const code = runtime.audioElement.error ? ` (kode ${runtime.audioElement.error.code})` : '';
      return `audio: GAGAL dimuat${code} - timeline jalan tanpa suara`;
    }
    const rateText = runtime.audioPlaybackRate === 1
      ? ''
      : ` @ ${runtime.audioPlaybackRate.toFixed(3)}x`;
    const durationText = Number.isFinite(runtime.audioElement.duration)
      ? ` / ${runtime.audioElement.duration.toFixed(2)}s`
      : '';
    if (runtime.audioElement.paused) {
      return `audio: siap${durationText} (readyState ${runtime.audioElement.readyState})${rateText} - tekan Putar`;
    }
    return `audio: main @ ${runtime.audioElement.currentTime.toFixed(2)}s${durationText} (readyState ${runtime.audioElement.readyState})${rateText}`;
  }

  function resolveMediaUrl(value) {
    const name = String(value || '').trim();
    if (!name) return '';
    if (runtime.uploadedFileUrlMap.has(name)) return runtime.uploadedFileUrlMap.get(name);

    const media = runtime.activeSliderEl(name);
    if (media) {
      const src = media.src || media.url;
      if (!runtime.uploadedFileUrlMap.has(media.name)) {
        runtime.mediaSlotListEl.push({ name: media.name, src });
        runtime.uploadedFileUrlMap.set(media.name, src);
      }
      return src;
    }
    if (/^(blob:|data:|https?:|\.\/|\/)/i.test(name)) return name;
    return /^[a-z][a-z0-9+.-]*:/i.test(name)
      ? ''
      : runtime.activeTileSize + encodeURIComponent(name);
  }

  registerRuntimeExports({
    activeRulerEl: layerGainAt,
    pendingLoopState: askAudioProblem,
    activeFormatFn: collectExportAudioTracks,
    initSceneMediaElements: prepareScene,
    resetSceneWorkspace: updateImportSummary,
    activeTrackEl: assembleScene,
    activeDepthLevel: importXmlFiles,
    pendingPlayState: importMediaFiles,
    populateLayerSelector: renderGallery,
    activeAudioBuf: addAudioFile,
    activeStatusEl: resetToSamplePreset,
    loadTikTokMedia,
    activePassIndex: loadShareLink,
    pendingDirtyFlag: loadDriveXml,
    loadDriveMedia: loadDriveAudio,
    activeTrackItem: describeAudioState,
    activeBadgeEl: resolveMediaUrl,
  });
}
