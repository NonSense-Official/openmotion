export function createGizmoController(deps) {
  const { mcInternal, stageEl, gizmoCanvas, getCurLayer, getActiveProp, ensureTransform, setPropValue, commitTransformChange, updateMtReadouts, getLinkAspect } = deps;
  let activeGizmoDrag = null;

  function getLayerMatrix(layer) {
    const secondarySpanMs = mcInternal.renderEngine;
    if (!secondarySpanMs || !secondarySpanMs.scene || !secondarySpanMs.canvas) return null;
    const viewRect = secondarySpanMs.canvas.getBoundingClientRect();
    if (!viewRect.width || !secondarySpanMs.scene.height) return null;
    const scaleFactor = viewRect.height / secondarySpanMs.scene.height;

    const tSec = (mcInternal.playheadTimeMs || 0) / 1000;
    const localTime = Math.max(0, (mcInternal.playheadTimeMs || 0) - (layer.startTime || 0)) / 1000;
    const xVal = secondarySpanMs.X ? secondarySpanMs.X(layer, (mcInternal.playheadTimeMs || 0) - (layer.startTime || 0)) : 0;
    const te2 = secondarySpanMs.te ? secondarySpanMs.te(layer, xVal !== null ? xVal : 0, localTime) : null;
    if (!te2) return null;

    const dummyCtx = {
      matrix: [1, 0, 0, 1, 0, 0],
      translate(x, y) { applyMat(this.matrix, [1, 0, 0, 1, x, y]); },
      rotate(rad) {
        const c = Math.cos(rad), s = Math.sin(rad);
        applyMat(this.matrix, [c, s, -s, c, 0, 0]);
      },
      scale(sx, sy) { applyMat(this.matrix, [sx, 0, 0, sy, 0, 0]); },
      transform(a, b, c, d, e, f) { applyMat(this.matrix, [a, b, c, d, e, f]); }
    };

    function applyMat(m, n) {
      const a = m[0]*n[0] + m[2]*n[1];
      const b = m[1]*n[0] + m[3]*n[1];
      const c = m[0]*n[2] + m[2]*n[3];
      const d = m[1]*n[2] + m[3]*n[3];
      const e = m[0]*n[4] + m[2]*n[5] + m[4];
      const f = m[1]*n[4] + m[3]*n[5] + m[5];
      m[0]=a; m[1]=b; m[2]=c; m[3]=d; m[4]=e; m[5]=f;
    }

    secondarySpanMs.Ce(dummyCtx, layer, te2, scaleFactor, localTime);
    const size = secondarySpanMs.se ? secondarySpanMs.se(layer, secondarySpanMs.scene) : [100, 100];
    const w = size[0] * scaleFactor;
    const h = size[1] * scaleFactor;

    return { m: dummyCtx.matrix, w, h, viewRect, scaleFactor };
  }

  function transformPoint(m, x, y) {
    return {
      x: m[0] * x + m[2] * y + m[4],
      y: m[1] * x + m[3] * y + m[5]
    };
  }

  function drawGizmo() {
    if (!gizmoCanvas) return;
    const ctx = gizmoCanvas.getContext("2d");
    if (!ctx) return;

    const stageRect = stageEl.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const rw = Math.round(stageRect.width * dpr);
    const rh = Math.round(stageRect.height * dpr);
    if (gizmoCanvas.width !== rw || gizmoCanvas.height !== rh) {
      gizmoCanvas.width = rw;
      gizmoCanvas.height = rh;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, rw, rh);

    const layer = getCurLayer();
    if (!layer || layer.hidden) return;

    const geom = getLayerMatrix(layer);
    if (!geom) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const { m, w, h, viewRect } = geom;
    const offsetX = viewRect.left - stageRect.left;
    const offsetY = viewRect.top - stageRect.top;
    ctx.translate(offsetX, offsetY);

    const nw = transformPoint(m, -w/2, -h/2);
    const ne = transformPoint(m, w/2, -h/2);
    const se = transformPoint(m, w/2, h/2);
    const sw = transformPoint(m, -w/2, h/2);
    const pivot = transformPoint(m, 0, 0);

    const topMid = transformPoint(m, 0, -h/2);
    const rotNorm = { x: -m[2], y: -m[3] };
    const rotLen = Math.hypot(rotNorm.x, rotNorm.y) || 1;
    const rotKnob = {
      x: topMid.x + (rotNorm.x / rotLen) * 24,
      y: topMid.y + (rotNorm.y / rotLen) * 24
    };

    layer.__gizmoBounds = { nw, ne, se, sw, pivot, rotKnob, offsetX, offsetY, geom };

    ctx.strokeStyle = "#00ffa8";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(nw.x, nw.y);
    ctx.lineTo(ne.x, ne.y);
    ctx.lineTo(se.x, se.y);
    ctx.lineTo(sw.x, sw.y);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = "rgba(0, 255, 168, 0.6)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(topMid.x, topMid.y);
    ctx.lineTo(rotKnob.x, rotKnob.y);
    ctx.stroke();

    ctx.fillStyle = "#00ffa8";
    ctx.strokeStyle = "#141620";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rotKnob.x, rotKnob.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const corners = [nw, ne, se, sw];
    ctx.fillStyle = "#00ffa8";
    corners.forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#141620";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    ctx.fillStyle = "#ffd600";
    ctx.strokeStyle = "#141620";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#ffd600";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pivot.x - 6, pivot.y);
    ctx.lineTo(pivot.x + 6, pivot.y);
    ctx.moveTo(pivot.x, pivot.y - 6);
    ctx.lineTo(pivot.x, pivot.y + 6);
    ctx.stroke();

    ctx.restore();
  }

  if (gizmoCanvas) {
    gizmoCanvas.addEventListener("pointerdown", e => {
      const layer = getCurLayer();
      if (!layer || !layer.__gizmoBounds) return;
      const b = layer.__gizmoBounds;
      const stageRect = stageEl.getBoundingClientRect();
      const px = e.clientX - stageRect.left - b.offsetX;
      const py = e.clientY - stageRect.top - b.offsetY;

      if (Math.hypot(px - b.rotKnob.x, py - b.rotKnob.y) < 14) {
        startGizmoDrag(e, "rot", layer);
        return;
      }
      if (Math.hypot(px - b.pivot.x, py - b.pivot.y) < 12) {
        startGizmoDrag(e, "pivot", layer);
        return;
      }
      if (Math.hypot(px - b.nw.x, py - b.nw.y) < 12 || Math.hypot(px - b.ne.x, py - b.ne.y) < 12 ||
          Math.hypot(px - b.se.x, py - b.se.y) < 12 || Math.hypot(px - b.sw.x, py - b.sw.y) < 12) {
        startGizmoDrag(e, "scale", layer);
        return;
      }
      if (pointInQuad(px, py, b.nw, b.ne, b.se, b.sw)) {
        startGizmoDrag(e, "pos", layer);
        return;
      }
    });
  }

  function pointInQuad(px, py, p1, p2, p3, p4) {
    function sign(x1, y1, x2, y2, x3, y3) {
      return (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
    }
    const b1 = sign(px, py, p1.x, p1.y, p2.x, p2.y) < 0.0;
    const activeLayerItem = sign(px, py, p2.x, p2.y, p3.x, p3.y) < 0.0;
    const secondaryLineOffset = sign(px, py, p3.x, p3.y, p4.x, p4.y) < 0.0;
    const b4 = sign(px, py, p4.x, p4.y, p1.x, p1.y) < 0.0;
    return ((b1 === activeLayerItem) && (activeLayerItem === secondaryLineOffset) && (secondaryLineOffset === b4));
  }

  function startGizmoDrag(e, mode, layer) {
    e.stopPropagation();
    e.preventDefault();
    gizmoCanvas.setPointerCapture(e.pointerId);

    const tr = ensureTransform(layer);
    const snap = mcInternal.sceneSnapshot ? mcInternal.sceneSnapshot() : null;
    const scaleFactor = layer.__gizmoBounds.geom.scaleFactor || 1;

    activeGizmoDrag = {
      mode,
      layer,
      snap,
      startX: e.clientX,
      startY: e.clientY,
      initLoc: [...(tr.location.value || [0, 0, 0])],
      initScale: [...(tr.scale.value || [1, 1])],
      initRot: Number(tr.rotation.value ? tr.rotation.value[0] : 0),
      initPivot: [...(tr.pivot.value || [0, 0])],
      scaleFactor,
      pivotScreen: layer.__gizmoBounds.pivot
    };

    const onMove = ev => {
      if (!activeGizmoDrag) return;
      const d = activeGizmoDrag;
      const dx = (ev.clientX - d.startX) / d.scaleFactor;
      const dy = (ev.clientY - d.startY) / d.scaleFactor;

      if (d.mode === "pos") {
        const nx = Math.round(d.initLoc[0] + dx);
        const ny = Math.round(d.initLoc[1] + dy);
        setPropValue(d.layer, "location", [nx, ny, d.initLoc[2] || 0]);
      } else if (d.mode === "pivot") {
        const npx = Math.round(d.initPivot[0] + dx);
        const npy = Math.round(d.initPivot[1] + dy);
        setPropValue(d.layer, "pivot", [npx, npy]);
      } else if (d.mode === "rot") {
        const stageRect = stageEl.getBoundingClientRect();
        const b = d.layer.__gizmoBounds;
        const curPx = ev.clientX - stageRect.left - b.offsetX;
        const curPy = ev.clientY - stageRect.top - b.offsetY;
        const angle = Math.atan2(curPy - d.pivotScreen.y, curPx - d.pivotScreen.x) * (180 / Math.PI) + 90;
        setPropValue(d.layer, "rotation", [Math.round(angle * 10) / 10]);
      } else if (d.mode === "scale") {
        const factorX = 1 + dx / 150;
        const factorY = 1 + dy / 150;
        const factor = Math.max(0.05, getLinkAspect() ? (factorX + factorY) / 2 : factorX);
        const nsx = Math.round(d.initScale[0] * factor * 100) / 100;
        const nsy = Math.round(d.initScale[1] * (getLinkAspect() ? factor : factorY) * 100) / 100;
        setPropValue(d.layer, "scale", [nsx, nsy]);
      }

      if (mcInternal.renderEngine && mcInternal.renderEngine.renderAt) mcInternal.renderEngine.renderAt(mcInternal.playheadTimeMs || 0);
      updateMtReadouts();
      drawGizmo();
    };

    const onUp = ev => {
      try { gizmoCanvas.releasePointerCapture(ev.pointerId); } catch {}
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (activeGizmoDrag && activeGizmoDrag.snap && mcInternal.pushUndo) {
        mcInternal.pushUndo(activeGizmoDrag.snap);
      }
      activeGizmoDrag = null;
      drawGizmo();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return { getLayerMatrix, transformPoint, drawGizmo, pointInQuad, startGizmoDrag };
}
