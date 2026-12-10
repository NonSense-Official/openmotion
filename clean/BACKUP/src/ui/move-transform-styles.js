export function injectMoveTransformStyles() {
  if (document.getElementById('mc-mt-style')) return;
  const style = document.createElement("style");
  style.id = "mc-mt-style";
  style.textContent = `
    #mcMtPanel {
      position: fixed;
      left: 50%;
      transform: translateX(-50%);
      bottom: 0;
      width: min(100vw, 920px);
      height: 260px;
      background: #171717;
      border: 1px solid #2e2e2e;
      border-bottom: 0;
      border-radius: 16px 16px 0 0;
      box-shadow: 0 -8px 32px rgba(0,0,0,0.65);
      z-index: 9998;
      display: none;
      flex-direction: column;
      user-select: none;
      font-family: 'Space Grotesk', -apple-system, sans-serif;
      color: #fff;
    }
    #mcMtPanel.on { display: flex; }

    .mc-mt-header {
      padding: 6px 12px;
      background: #1c1c1c;
      border-bottom: 1px solid #2e2e2e;
      border-radius: 16px 16px 0 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .mc-mt-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .mc-mt-title {
      font-size: 13px;
      font-weight: 700;
      color: #a9a9a9;
      letter-spacing: 0.02em;
    }
    .mc-mt-layer-name {
      font-size: 11px;
      color: #8b8b8b;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
    }
    .mc-mt-close {
      background: transparent;
      border: 0;
      color: #fff;
      cursor: pointer;
      padding: 4px;
      border-radius: 6px;
      display: flex;
      align-items: center;
    }
    .mc-mt-close:hover { background: rgba(255,255,255,0.1); }

    .mc-mt-readout {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .mc-mt-pill {
      display: inline-flex;
      align-items: center;
      background: #242424;
      border: 1px solid #2e2e2e;
      border-radius: 6px;
      padding: 2px 6px;
      font-size: 11px;
      gap: 4px;
    }
    .mc-mt-pill span { color: #8b8b8b; font-weight: 600; font-size: 10px; }
    .mc-mt-pill input {
      background: transparent;
      border: 0;
      color: #a9a9a9;
      font-family: monospace;
      font-size: 11px;
      font-weight: 600;
      width: 58px;
      outline: none;
      padding: 0;
    }
    .mc-mt-pill input:focus { color: #fff; }
    .mc-mt-btn-toggle {
      background: #242424;
      border: 1px solid #2e2e2e;
      border-radius: 6px;
      padding: 2px 8px;
      color: #8b8b8b;
      font-size: 11px;
      cursor: pointer;
    }
    .mc-mt-btn-toggle.active {
      background: rgba(169, 169, 169,0.15);
      border-color: #a9a9a9;
      color: #a9a9a9;
    }

    .mc-mt-body {
      display: flex;
      flex: 1;
      min-height: 0;
    }

    .mc-mt-left-rail {
      width: 62px;
      border-right: 1px solid #2e2e2e;
      display: flex;
      flex-direction: column;
      padding: 6px 4px;
      gap: 6px;
    }
    .mc-mt-tab-btn {
      flex: 1;
      border-radius: 8px;
      background: #242424;
      border: 1px solid transparent;
      color: #8b8b8b;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      cursor: pointer;
      font-size: 10px;
      font-weight: 600;
      transition: all 0.15s;
    }
    .mc-mt-tab-btn img {
      width: 22px;
      height: 22px;
      opacity: 0.7;
      transition: opacity 0.15s;
    }
    .mc-mt-tab-btn:hover { background: #2e2e2e; color: #fff; }
    .mc-mt-tab-btn:hover img { opacity: 1; }
    .mc-mt-tab-btn.active {
      background: rgba(169, 169, 169,0.12);
      border-color: #a9a9a9;
      color: #a9a9a9;
    }
    .mc-mt-tab-btn.active img {
      opacity: 1;
      filter: drop-shadow(0 0 4px rgba(169, 169, 169,0.4));
    }
    .mc-mt-tab-btn.pivot-mode {
      background: rgba(202, 202, 202,0.16);
      border-color: #cacaca;
      color: #cacaca;
    }
    .mc-mt-tab-btn.pivot-mode img {
      opacity: 1;
      filter: drop-shadow(0 0 4px rgba(202, 202, 202,0.4));
    }

    .mc-mt-center {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 8px;
      position: relative;
      touch-action: none;
    }
    .mc-mt-pad {
      width: 100%;
      height: 100%;
      background: radial-gradient(circle, rgba(255,255,255,0.06) 1.5px, transparent 1.5px) 0 0 / 18px 18px, #171717;
      border: 1px solid #2e2e2e;
      border-radius: 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: crosshair;
      position: relative;
      overflow: hidden;
    }
    .mc-mt-pad:active { border-color: #a9a9a9; background-color: #131313; }
    .mc-mt-pad-guide {
      font-size: 11px;
      color: #8b8b8b;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      z-index: 2;
    }
    .mc-mt-corner {
      position: absolute;
      width: 18px;
      height: 18px;
      pointer-events: none;
      opacity: 0.6;
      z-index: 2;
    }
    .mc-mt-corner img {
      width: 100%;
      height: 100%;
      display: block;
    }
    .mc-mt-corner.nw { top: 8px; left: 8px; }
    .mc-mt-corner.ne { top: 8px; right: 8px; }
    .mc-mt-corner.sw { bottom: 8px; left: 8px; }
    .mc-mt-corner.se { bottom: 8px; right: 8px; }

    .mc-mt-axis-h {
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      height: 1px;
      background: rgba(255,255,255,0.08);
      pointer-events: none;
      z-index: 1;
    }
    .mc-mt-axis-v {
      position: absolute;
      left: 50%;
      top: 0;
      bottom: 0;
      width: 1px;
      background: rgba(255,255,255,0.08);
      pointer-events: none;
      z-index: 1;
    }
    .mc-mt-axis-tag-x {
      position: absolute;
      right: 12px;
      top: calc(50% + 4px);
      font-size: 9px;
      font-weight: 700;
      color: #8b8b8b;
      pointer-events: none;
      z-index: 1;
    }
    .mc-mt-axis-tag-y {
      position: absolute;
      bottom: 12px;
      left: calc(50% + 4px);
      font-size: 9px;
      font-weight: 700;
      color: #8b8b8b;
      pointer-events: none;
      z-index: 1;
    }

    .mc-mt-wheel-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .mc-mt-wheel-val {
      font-size: 13px;
      font-weight: 700;
      color: #cacaca;
      font-family: monospace;
    }
    .mc-mt-wheel {
      width: 130px;
      height: 130px;
      border-radius: 50%;
      border: 2px solid #a9a9a9;
      background: #171717;
      position: relative;
      cursor: grab;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 16px rgba(169, 169, 169,0.15);
    }
    .mc-mt-wheel:active { cursor: grabbing; }
    .mc-mt-needle {
      position: absolute;
      top: 10px;
      width: 3px;
      height: 55px;
      background: #a9a9a9;
      transform-origin: bottom center;
      border-radius: 2px;
      pointer-events: none;
      box-shadow: 0 0 6px rgba(169, 169, 169,0.6);
    }
    .mc-mt-wheel-center {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #cacaca;
      pointer-events: none;
      z-index: 2;
    }

    .mc-mt-right-rail {
      width: 54px;
      border-left: 1px solid #2e2e2e;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 8px 0;
      gap: 8px;
    }
    .mc-mt-rail-btn {
      width: 38px;
      height: 38px;
      border-radius: 8px;
      background: #242424;
      border: 1px solid #2e2e2e;
      color: #8b8b8b;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s;
      padding: 0;
    }
    .mc-mt-rail-btn img {
      width: 20px;
      height: 20px;
      opacity: 0.75;
      display: block;
    }
    .mc-mt-rail-btn:hover {
      background: #2e2e2e;
      color: #fff;
    }
    .mc-mt-rail-btn:hover img {
      opacity: 1;
    }
    .mc-mt-rail-btn.active {
      color: #cacaca;
      border-color: #cacaca;
      background: rgba(202, 202, 202,0.12);
    }
    .mc-mt-rail-btn.active img {
      opacity: 1;
      filter: drop-shadow(0 0 4px rgba(202, 202, 202,0.5));
    }

    #mcGizmoCanvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 6;
      pointer-events: auto;
      touch-action: none;
    }

    #mcMultiBar {
      position: fixed;
      top: 56px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 9999;
      display: flex;
      align-items: center;
      gap: 8px;
      background: #cacaca;
      border: 1px solid #d6d6d6;
      border-radius: 12px;
      padding: 6px 12px;
      box-shadow: 0 8px 30px rgba(0,0,0,0.6);
      color: #101010;
      font-family: 'Space Grotesk', sans-serif;
    }
    #mcMultiCount {
      font-weight: 700;
      font-size: 13px;
      margin-right: 6px;
    }
    #mcMultiBar button {
      background: #101010;
      border: 1px solid #222;
      color: #fff;
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: background 0.15s;
    }
    #mcMultiBar button:hover { background: #2d2d2d; }
    #mcMultiBar button svg { stroke: currentColor; }
    #mcMultiBar button.danger { background: #7d7d7d; border-color: #7d7d7d; color: #fff; }
    #mcMultiBar button.danger:hover { background: #656565; }
    #mcMultiBar button.ghost-cancel { background: transparent; border-color: transparent; color: #101010; padding: 4px; }
    #mcMultiBar button.ghost-cancel:hover { background: rgba(0,0,0,0.1); }
  `;
  document.head.appendChild(style);
}
