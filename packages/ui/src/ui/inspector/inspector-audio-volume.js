import { uiState, callUiAction } from '../shared/ui-store.js';

function renderAudioVolume(panel, layer) {
  if (!layer) return;
  const host = window.__MC_INTERNAL || {};
  const carriesAudio = layer.tag === 'audio' || layer.tag === 'video'
    || layer.fillType === 'media' || Boolean(layer.src) || Boolean(layer.gain);
  if (!carriesAudio) {
    panel.innerHTML = `
      <div class="mc-vol-no-audio-container">
        <div class="mc-vol-no-audio-text">This layer has no audio</div>
      </div>`;
    return;
  }

  let gainFraction = 1;
  if (typeof layer.gain === 'number') gainFraction = layer.gain;
  else if (Array.isArray(layer.gain?.value) && Number.isFinite(Number(layer.gain.value[0]))) {
    gainFraction = Number(layer.gain.value[0]);
  }
  if (!Number.isFinite(gainFraction) || gainFraction < 0) gainFraction = 1;

  let volumePercent = Math.max(0, Math.min(500, Math.round(gainFraction * 100)));
  let lastAudiblePercent = volumePercent > 0 ? volumePercent : 100;

  const playheadSeconds = () => (host.playheadTimeMs || 0) / 1000;
  const keyframeIndexHere = () => {
    const frames = layer.gain?.kfs;
    if (!frames) return -1;
    const now = playheadSeconds();
    return frames.findIndex((frame) => Math.abs(Number(frame.t) - now) < 0.002);
  };

  function paint() {
    const muted = volumePercent === 0;
    const keyframed = keyframeIndexHere() >= 0;
    panel.innerHTML = `
      <div class="mc-vol-custom-base">
        <div class="mc-vol-sidebar">
          <button type="button" id="mc-vol-btn-back" class="mc-vol-side-btn" title="Back">
            <img src="./icons/mc_back.svg" alt="Back">
          </button>
          <button type="button" id="mc-vol-btn-kf" class="mc-vol-side-btn${keyframed ? ' active' : ''}" title="${keyframed ? 'Delete Keyframe' : 'Add Keyframe'}">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="${keyframed ? '#e5e5e5' : 'none'}" stroke="${keyframed ? '#e5e5e5' : '#fff'}" stroke-width="2">
              <path d="M12 2L4 12l8 10 8-10L12 2z"/>
            </svg>
          </button>
          <button type="button" id="mc-vol-btn-curve" class="mc-vol-side-btn" title="Easing Curve">
            <img src="./icons/mc_anim_curve.svg" alt="Curve">
          </button>
          <button type="button" id="mc-vol-btn-mute" class="mc-vol-side-btn${muted ? ' active' : ''}" title="${muted ? 'Unmute' : 'Mute'}">
            <img src="./icons/${muted ? 'mc_ic_audio_mute.svg' : 'mc_ic_audio.svg'}" alt="Mute">
          </button>
        </div>
        <div class="mc-vol-body">
          <div class="mc-vol-top-bar">
            <div class="mc-vol-top-tab" id="mc-vol-tab-audio">
              <img src="./icons/mc_audio.svg" alt="Audio">
              <div class="mc-vol-tab-indicator"></div>
            </div>
          </div>
          <div class="mc-vol-main-row">
            <img src="./icons/mc_audiolevel.svg" class="mc-vol-level-icon" alt="Audio Level">
            <input type="range" id="mc-gain-slider" min="0" max="500" value="${volumePercent}" class="mc-vol-slider" title="Drag Gain (0% - 500%)">
            <div id="mc-gain-value-box" class="mc-gain-value-box" title="Click to enter a percentage/dB">
              <span class="mc-gain-value-pct" id="mc-gain-pct-text">${volumePercent}%</span>
            </div>
          </div>
        </div>
      </div>`;

    const slider = panel.querySelector('#mc-gain-slider');
    const percentText = panel.querySelector('#mc-gain-pct-text');
    const muteButton = panel.querySelector('#mc-vol-btn-mute');

    const setVolume = (requestedPercent, leaveKeyframesAlone = false) => {
      volumePercent = Math.max(0, Math.min(500, Math.round(Number(requestedPercent) || 0)));
      if (volumePercent > 0) lastAudiblePercent = volumePercent;
      const fraction = volumePercent / 100;
      if (Array.isArray(layer.gain?.value)) layer.gain.value[0] = fraction;
      else layer.gain = { value: [fraction], kfs: [] };
      layer.userTouched = true;
      if (!leaveKeyframesAlone && Array.isArray(layer.gain.kfs)) {
        const index = keyframeIndexHere();
        if (index >= 0) layer.gain.kfs[index].v = [fraction];
      }
      host.setAudioGain?.(layer, fraction);
      host.isDirty = true;
      host.renderEngine?.renderAt?.(host.playheadTimeMs);
      if (slider) slider.value = volumePercent;
      if (percentText) percentText.textContent = `${volumePercent}%`;
      if (muteButton) {
        const nowMuted = volumePercent === 0;
        muteButton.classList.toggle('active', nowMuted);
        const icon = muteButton.querySelector('img');
        if (icon) icon.src = `./icons/${nowMuted ? 'mc_ic_audio_mute.svg' : 'mc_ic_audio.svg'}`;
      }
    };

    panel.querySelector('#mc-vol-btn-back')?.addEventListener('click', () => {
      document.getElementById('mc-subpanel-container')?.classList.remove('open');
      const editorPanel = document.getElementById('mc-element-edit-panel');
      if (editorPanel && uiState.currentSelectedLayer) editorPanel.style.display = 'flex';
    });
    slider?.addEventListener('input', () => setVolume(slider.value));
    muteButton?.addEventListener('click', () => {
      setVolume(volumePercent > 0 ? 0 : lastAudiblePercent);
    });

    panel.querySelector('#mc-vol-btn-kf')?.addEventListener('click', () => {
      const index = keyframeIndexHere();
      if (index >= 0) {
        if (host.removeKeyframeAtPlayhead) host.removeKeyframeAtPlayhead('gain', layer);
        else layer.gain.kfs.splice(index, 1);
      } else if (host.insertKeyframe) {
        host.insertKeyframe('gain', layer);
      } else {
        const fraction = volumePercent / 100;
        if (!layer.gain) layer.gain = { value: [fraction], kfs: [] };
        layer.gain.kfs ??= [];
        const existing = keyframeIndexHere();
        if (existing >= 0) layer.gain.kfs[existing].v = [fraction];
        else layer.gain.kfs.push({ t: playheadSeconds(), v: [fraction], e: null, easing: null });
        layer.gain.kfs.sort((left, right) => left.t - right.t);
      }
      layer.userTouched = true;
      host.isDirty = true;
      host.renderEngine?.renderAt?.(host.playheadTimeMs);
      paint();
    });

    panel.querySelector('#mc-vol-btn-curve')?.addEventListener('click', () => {
      window.openAnimationCurvePanel?.({
        prop: 'gain',
        layer,
        title: 'Volume',
        onBack: () => callUiAction('openSubpanel', 'Volume & Audio', renderAudioVolume),
      });
    });

    panel.querySelector('#mc-gain-value-box')?.addEventListener('click', () => {
      const typed = prompt('Enter volume percentage (0 - 500%):', volumePercent);
      if (typed === null) return;
      const parsed = parseFloat(typed);
      if (!Number.isNaN(parsed)) setVolume(parsed);
    });
  }

  paint();
}

export { renderAudioVolume };
