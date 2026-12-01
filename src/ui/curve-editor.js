import { I, uiState, registerUiAction, callUiAction, getUiAction, isDockMode } from './ui-store.js';

  const CURVE_CATEGORIES = {
    bezier: {
      name: "BEZIER",
      presets: [
        { name: "LINEAR", token: "linear", p1: [0, 0], p2: [1, 1], icon: "./icons/ic_easing_linear.svg" },
        { name: "MASUK MUDAH", token: "cubicBezier 0.42 0.0 1.0 1.0", p1: [0.42, 0], p2: [1, 1], icon: "./icons/ic_easing_bezier_easein.svg" },
        { name: "KELUAR MUDAH", token: "cubicBezier 0.0 0.0 0.58 1.0", p1: [0, 0], p2: [0.58, 1], icon: "./icons/ic_easing_bezier_easeout.svg" },
        { name: "MASUK-KELUAR MUDAH", token: "cubicBezier 0.42 0.0 0.58 1.0", p1: [0.42, 0], p2: [0.58, 1], icon: "./icons/ic_easing_bezier_easeinout.svg" }
      ]
    },
    bounce: {
      name: "BOUNCE",
      presets: [
        { name: "PANTULAN MASUK", token: "bounce 0.3 0.8", p1: [0.3, 0], p2: [0.8, 1], icon: "./icons/ic_easing_bouncein.svg" },
        { name: "PANTULAN KELUAR", token: "reverse bounce 0.3 0.8", p1: [0.2, 0], p2: [0.7, 1], icon: "./icons/ic_easing_bouncein.svg" },
        { name: "ELASTIS MASUK", token: "elastic 0.5 0.5 0.5 0", p1: [0.5, 0], p2: [0.5, 1], icon: "./icons/ic_easing_bouncein.svg" },
        { name: "ELASTIS KELUAR", token: "reverse elastic 0.5 0.5 0.5 0", p1: [0.5, 0], p2: [0.5, 1], icon: "./icons/ic_easing_bouncein.svg" }
      ]
    },
    steps: {
      name: "STEPS",
      presets: [
        { name: "TANGGA 2", token: "step 0.5 0", p1: [0, 0], p2: [1, 1], icon: "./icons/ic_easing_stairstep.svg" },
        { name: "TANGGA 4", token: "step 0.25 0", p1: [0, 0], p2: [1, 1], icon: "./icons/ic_easing_stairstep.svg" },
        { name: "TANGGA 8", token: "step 0.125 0", p1: [0, 0], p2: [1, 1], icon: "./icons/ic_easing_stairstep.svg" },
        { name: "TANGGA 16", token: "step 0.0625 0", p1: [0, 0], p2: [1, 1], icon: "./icons/ic_easing_stairstep.svg" }
      ]
    },
    custom: {
      name: "CUSTOM",
      presets: [
        { name: "SINE BERKALA", token: "cyclic 0.5 0.5 0.5 0 0", p1: [0.5, 0], p2: [0.5, 1], icon: "./icons/ic_easing_oscillate.svg" },
        { name: "OSILASI CEPAT", token: "cyclic 0.25 0.8 0.5 0 0", p1: [0.25, 0], p2: [0.8, 1], icon: "./icons/ic_easing_oscillate.svg" },
        { name: "TANGGA ELASTIS", token: "elasticStep 0.25 0.5", p1: [0.25, 0], p2: [0.5, 1], icon: "./icons/ic_easing_oscillate.svg" },
        { name: "ACAK", token: "random 0.2 0.8", p1: [0.2, 0], p2: [0.8, 1], icon: "./icons/ic_easing_oscillate.svg" }
      ]
    }
  };

  let cvActiveProp = "loc";
  let cvActiveLayer = null;
  let cvActiveChannel = null;
  let cvActiveCat = "bezier";
  let cvActivePresetIdx = 3;
  let cvP1 = { x: 0.42, y: 0.0 };
  let cvP2 = { x: 0.58, y: 1.0 };
  let cvCurrentToken = "cubicBezier 0.42 0.0 0.58 1.0";
  let cvOnBackCallback = null;
  let cvDragTarget = 0;
  let cvCopiedToken = null;

  function parseCurveToken(token) {
    if (!token) return { type: "linear", p1: { x: 0, y: 0 }, p2: { x: 1, y: 1 } };
    const s = String(token).trim();
    if (s === "linear" || s === "none") {
      return { type: "linear", p1: { x: 0, y: 0 }, p2: { x: 1, y: 1 } };
    }
    const m = s.match(/cubicBezier\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)/i);
    if (m) {
      return {
        type: "bezier",
        p1: { x: parseFloat(m[1]) || 0, y: parseFloat(m[2]) || 0 },
        p2: { x: parseFloat(m[3]) || 1, y: parseFloat(m[4]) || 1 }
      };
    }
    if (s.startsWith("step")) {
      return { type: "steps", p1: { x: 0, y: 0 }, p2: { x: 1, y: 1 }, raw: s };
    }
    if (s.includes("bounce")) {
      return { type: "bounce", p1: { x: 0.3, y: 0 }, p2: { x: 0.8, y: 1 }, raw: s };
    }
    if (s.includes("elastic")) {
      return { type: "bounce", p1: { x: 0.5, y: 0 }, p2: { x: 0.5, y: 1 }, raw: s };
    }
    return { type: "custom", p1: { x: 0.5, y: 0 }, p2: { x: 0.5, y: 1 }, raw: s };
  }

  function resolveCurveKeyable(layer, prop, channel) {
    if (channel && channel.kfs) return channel;
    if (!layer) return null;
    const tr = layer.transform || {};
    if (prop === "loc") return tr.location;
    if (prop === "rot") return tr.rotation;
    if (prop === "sc") return tr.scale;
    if (prop === "op") return tr.opacity || layer.opacity;
    if (prop === "skew") return tr.skew;
    if (prop === "pivot") return tr.pivot;
    if (prop === "points" && layer.pointsKeyable) return layer.pointsKeyable;
    if (tr[prop] && tr[prop].kfs) return tr[prop];
    if (layer[prop] && layer[prop].kfs) return layer[prop];
    return null;
  }

  function getActiveCurveInterval(k) {
    if (!k || !k.kfs || k.kfs.length < 2) return null;
    const sorted = [...k.kfs].sort((a, b) => a.t - b.t);
    const tt = (I.H || 0) / 1000;
    let idx = 0;
    for (let i = 0; i < sorted.length - 1; i++) {
      if (tt >= sorted[i].t - 0.001) {
        idx = i;
      }
    }
    return {
      index: idx,
      total: sorted.length - 1,
      kf0: sorted[idx],
      kf1: sorted[idx + 1],
      sorted
    };
  }

  function setCurveEasingOnKeyable(k, token, allKeyframes = false) {
    if (!k || !k.kfs || !k.kfs.length) return;
    const snap = I.sceneSnapshot ? I.sceneSnapshot() : null;
    const parseFn = (window.__AM_INTERNAL && window.__AM_INTERNAL.obj) || I.obj;
    const easingObj = parseFn ? parseFn(token) : null;
    const interval = getActiveCurveInterval(k);

    if (allKeyframes || !interval) {
      k.kfs.forEach(f => {
        f.e = token;
        f.easing = easingObj;
      });
    } else {
      interval.kf1.e = token;
      interval.kf1.easing = easingObj;
    }

    if (snap && I.pushUndo) I.pushUndo(snap);
    I.V = true;
    if (I.val2 && I.val2.renderAt) {
      try { I.val2.renderAt(I.H); } catch (e) {}
    }
  }

  function getCurveDisplayLabel(token, p1, p2) {
    if (token && token.startsWith("step")) return "TANGGA (STEPS)";
    if (token && token.includes("bounce")) return "PANTULAN (BOUNCE)";
    if (token && token.includes("elastic")) return "ELASTIS (ELASTIC)";
    if (token && token.includes("cyclic")) return "BERKALA (CYCLIC)";
    if (token === "linear" || token === "none") return "LINEAR";

    const eps = 0.03;
    const isNear = (a, b) => Math.abs(a - b) < eps;
    if (isNear(p1.x, 0) && isNear(p1.y, 0) && isNear(p2.x, 1) && isNear(p2.y, 1)) return "LINEAR";
    if (isNear(p1.x, 0.42) && isNear(p1.y, 0) && isNear(p2.x, 1) && isNear(p2.y, 1)) return "MASUK MUDAH";
    if (isNear(p1.x, 0) && isNear(p1.y, 0) && isNear(p2.x, 0.58) && isNear(p2.y, 1)) return "KELUAR MUDAH";
    if (isNear(p1.x, 0.42) && isNear(p1.y, 0) && isNear(p2.x, 0.58) && isNear(p2.y, 1)) return "MASUK-KELUAR MUDAH";
    return "KUSTOM (BEZIER)";
  }

  function renderCurveCanvas() {
    const labelEl = document.getElementById("am-curve-label");
    if (labelEl) {
      labelEl.textContent = getCurveDisplayLabel(cvCurrentToken, cvP1, cvP2);
    }

    const canvas = document.getElementById("am-curve-canvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d");

    const padX = 36 * dpr;
    const padY = 36 * dpr;
    const boxW = canvas.width - 2 * padX;
    const boxH = canvas.height - 2 * padY;

    const toX = u => padX + u * boxW;
    const toY = v => padY + (1 - v) * boxH;

    ctx.fillStyle = "#474d70";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      const gx = toX(i / 4);
      const gy = toY(i / 4);
      ctx.moveTo(gx, toY(0));
      ctx.lineTo(gx, toY(1));
      ctx.moveTo(toX(0), gy);
      ctx.lineTo(toX(1), gy);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1.2 * dpr;
    ctx.strokeRect(toX(0), toY(1), boxW, boxH);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.setLineDash([4 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(1), toY(1));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(cvP1.x), toY(cvP1.y));
    ctx.moveTo(toX(1), toY(1));
    ctx.lineTo(toX(cvP2.x), toY(cvP2.y));
    ctx.stroke();

    ctx.strokeStyle = "#00ffa8";
    ctx.lineWidth = 3.5 * dpr;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));

    const evalFn = (window.__AM_INTERNAL && window.__AM_INTERNAL._r) || I._r;
    if (cvActiveCat === "bezier" || cvCurrentToken.startsWith("cubicBezier") || cvCurrentToken === "linear") {
      ctx.bezierCurveTo(toX(cvP1.x), toY(cvP1.y), toX(cvP2.x), toY(cvP2.y), toX(1), toY(1));
    } else if (evalFn) {
      const fn = evalFn(cvCurrentToken);
      if (fn) {
        const steps = 80;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const val = fn(t);
          ctx.lineTo(toX(t), toY(val));
        }
      } else {
        ctx.bezierCurveTo(toX(cvP1.x), toY(cvP1.y), toX(cvP2.x), toY(cvP2.y), toX(1), toY(1));
      }
    } else {
      ctx.bezierCurveTo(toX(cvP1.x), toY(cvP1.y), toX(cvP2.x), toY(cvP2.y), toX(1), toY(1));
    }
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), 3.5 * dpr, 0, Math.PI * 2);
    ctx.arc(toX(1), toY(1), 3.5 * dpr, 0, Math.PI * 2);
    ctx.fill();

    const drawHandle = (p, isTarget) => {
      const hx = toX(p.x);
      const hy = toY(p.y);

      if (isTarget) {
        ctx.fillStyle = "rgba(0, 255, 168, 0.25)";
        ctx.beginPath();
        ctx.arc(hx, hy, 16 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5 * dpr;
      ctx.fillStyle = "#00ffa8";
      ctx.beginPath();
      ctx.arc(hx, hy, 7.5 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    drawHandle(cvP1, cvDragTarget === 1);
    drawHandle(cvP2, cvDragTarget === 2);

    if (labelEl) {
      labelEl.textContent = getCurveDisplayLabel(cvCurrentToken, cvP1, cvP2);
    }
  }

  function updateCategoryTabsUI() {
    document.querySelectorAll(".am-curve-cat-btn").forEach(btn => {
      const cat = btn.dataset.cat;
      const isActive = cat === cvActiveCat;
      btn.classList.toggle("active", isActive);
      const holder = btn.closest(".am-curve-tab-holder");
      const cue = holder ? holder.querySelector(".am-curve-cat-cue") : null;
      if (cue) cue.classList.toggle("active", isActive);
    });

    const catData = CURVE_CATEGORIES[cvActiveCat] || CURVE_CATEGORIES.bezier;
    catData.presets.forEach((preset, i) => {
      const btn = document.getElementById(`am-curve-preset-${i}`);
      if (!btn) return;
      btn.title = preset.name;
      const img = btn.querySelector("img");
      if (img) img.src = preset.icon;

      const isPresetActive = preset.token === cvCurrentToken ||
        (cvActiveCat === "bezier" && preset.p1 &&
         Math.abs(preset.p1[0] - cvP1.x) < 0.02 && Math.abs(preset.p1[1] - cvP1.y) < 0.02 &&
         Math.abs(preset.p2[0] - cvP2.x) < 0.02 && Math.abs(preset.p2[1] - cvP2.y) < 0.02);
      btn.classList.toggle("active", isPresetActive);
    });
  }

  function updateCurvePanelUI() {
    const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
    const interval = getActiveCurveInterval(k);
    const warning = document.getElementById("am-curve-warning");
    const kfImg = document.getElementById("am-curve-img-kf");

    if (!k || !k.kfs || k.kfs.length < 2) {
      if (warning) warning.style.display = "flex";
      if (kfImg) kfImg.src = "./icons/ac_ic_add_keyframe.svg";
      renderCurveCanvas();
      return;
    }

    if (warning) warning.style.display = "none";

    const tt = (I.H || 0) / 1000;
    const hasKfAtPh = !!(k.kfs.some(f => Math.abs(Number(f.t) - tt) < 0.002));
    if (kfImg) {
      kfImg.src = hasKfAtPh ? "./icons/ac_ic_delete_keyframe.svg" : "./icons/ac_ic_add_keyframe.svg";
    }

    if (interval) {
      const tok = interval.kf1.e || "linear";
      cvCurrentToken = tok;
      const parsed = parseCurveToken(tok);
      cvP1 = { ...parsed.p1 };
      cvP2 = { ...parsed.p2 };

      if (tok.startsWith("step")) cvActiveCat = "steps";
      else if (tok.includes("bounce") || tok.includes("elastic")) cvActiveCat = "bounce";
      else if (tok.includes("cyclic") || tok.includes("random")) cvActiveCat = "custom";
      else cvActiveCat = "bezier";
    }

    const labelEl = document.getElementById("am-curve-label");
    if (labelEl) {
      labelEl.textContent = getCurveDisplayLabel(cvCurrentToken, cvP1, cvP2);
    }

    updateCategoryTabsUI();
    renderCurveCanvas();
  }

  function initAnimationCurveEditor() {
    const canvas = document.getElementById("am-curve-canvas");
    if (!canvas) return;

    let dragSnap = null;

    canvas.addEventListener("pointerdown", e => {
      const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
      if (!k || !k.kfs || k.kfs.length < 2) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const padX = 36 * dpr;
      const padY = 36 * dpr;
      const boxW = canvas.width - 2 * padX;
      const boxH = canvas.height - 2 * padY;

      const toX = u => padX + u * boxW;
      const toY = v => padY + (1 - v) * boxH;

      const px = (e.clientX - rect.left) * dpr;
      const py = (e.clientY - rect.top) * dpr;

      const d1 = Math.hypot(px - toX(cvP1.x), py - toY(cvP1.y));
      const d2 = Math.hypot(px - toX(cvP2.x), py - toY(cvP2.y));
      const threshold = 32 * dpr;

      if (d1 <= threshold && d1 <= d2) {
        cvDragTarget = 1;
      } else if (d2 <= threshold) {
        cvDragTarget = 2;
      } else {
        cvDragTarget = 0;
        return;
      }

      dragSnap = I.sceneSnapshot ? I.sceneSnapshot() : null;
      canvas.setPointerCapture(e.pointerId);
      renderCurveCanvas();
    });

    canvas.addEventListener("pointermove", e => {
      if (!cvDragTarget) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const padX = 36 * dpr;
      const padY = 36 * dpr;
      const boxW = canvas.width - 2 * padX;
      const boxH = canvas.height - 2 * padY;

      const px = (e.clientX - rect.left) * dpr;
      const py = (e.clientY - rect.top) * dpr;

      let u = (px - padX) / boxW;
      let v = 1 - (py - padY) / boxH;

      u = Math.max(0, Math.min(1, u));
      v = Math.max(-0.5, Math.min(1.5, v));

      if (cvDragTarget === 1) {
        cvP1.x = +u.toFixed(4);
        cvP1.y = +v.toFixed(4);
      } else if (cvDragTarget === 2) {
        cvP2.x = +u.toFixed(4);
        cvP2.y = +v.toFixed(4);
      }

      cvActiveCat = "bezier";
      cvCurrentToken = `cubicBezier ${cvP1.x} ${cvP1.y} ${cvP2.x} ${cvP2.y}`;

      const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
      const interval = getActiveCurveInterval(k);
      if (k && interval) {
        const parseFn = (window.__AM_INTERNAL && window.__AM_INTERNAL.obj) || I.obj;
        interval.kf1.e = cvCurrentToken;
        interval.kf1.easing = parseFn ? parseFn(cvCurrentToken) : null;
        I.V = true;
        if (I.val2 && I.val2.renderAt) {
          try { I.val2.renderAt(I.H); } catch (err) {}
        }
      }

      updateCategoryTabsUI();
      renderCurveCanvas();
    });

    const finishDrag = () => {
      if (!cvDragTarget) return;
      cvDragTarget = 0;
      if (dragSnap && I.pushUndo) I.pushUndo(dragSnap);
      dragSnap = null;
      renderCurveCanvas();
    };

    canvas.addEventListener("pointerup", finishDrag);
    canvas.addEventListener("pointercancel", finishDrag);

    document.querySelectorAll(".am-curve-preset-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.dataset.idx, 10) || 0;
        const catData = CURVE_CATEGORIES[cvActiveCat] || CURVE_CATEGORIES.bezier;
        const preset = catData.presets[idx];
        if (!preset) return;

        cvActivePresetIdx = idx;
        cvCurrentToken = preset.token;
        if (preset.p1) cvP1 = { x: preset.p1[0], y: preset.p1[1] };
        if (preset.p2) cvP2 = { x: preset.p2[0], y: preset.p2[1] };

        const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
        setCurveEasingOnKeyable(k, cvCurrentToken, false);
        updateCategoryTabsUI();
        renderCurveCanvas();
      });
    });

    document.querySelectorAll(".am-curve-cat-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const cat = btn.dataset.cat;
        if (!CURVE_CATEGORIES[cat]) return;
        cvActiveCat = cat;
        const defaultPreset = CURVE_CATEGORIES[cat].presets[0];
        if (defaultPreset) {
          cvCurrentToken = defaultPreset.token;
          if (defaultPreset.p1) cvP1 = { x: defaultPreset.p1[0], y: defaultPreset.p1[1] };
          if (defaultPreset.p2) cvP2 = { x: defaultPreset.p2[0], y: defaultPreset.p2[1] };
          const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
          setCurveEasingOnKeyable(k, cvCurrentToken, false);
        }
        updateCategoryTabsUI();
        renderCurveCanvas();
      });
    });

    const btnReverse = document.getElementById("am-curve-btn-reverse");
    if (btnReverse) {
      btnReverse.addEventListener("click", () => {
        const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
        if (!k || !k.kfs || k.kfs.length < 2) return;

        if (cvCurrentToken.startsWith("cubicBezier") || cvCurrentToken === "linear" || cvActiveCat === "bezier") {
          const nx1 = +(1 - cvP2.x).toFixed(4);
          const ny1 = +(1 - cvP2.y).toFixed(4);
          const nx2 = +(1 - cvP1.x).toFixed(4);
          const ny2 = +(1 - cvP1.y).toFixed(4);
          cvP1 = { x: nx1, y: ny1 };
          cvP2 = { x: nx2, y: ny2 };
          cvCurrentToken = `cubicBezier ${nx1} ${ny1} ${nx2} ${ny2}`;
        } else if (cvCurrentToken.startsWith("reverse ")) {
          cvCurrentToken = cvCurrentToken.replace(/^reverse\s+/, "");
        } else {
          cvCurrentToken = "reverse " + cvCurrentToken;
        }

        setCurveEasingOnKeyable(k, cvCurrentToken, false);
        updateCategoryTabsUI();
        renderCurveCanvas();
        if (I.handle9) I.handle9("[EDIT] Balik Kurva");
      });
    }

    const btnOverflow = document.getElementById("am-curve-btn-overflow");
    const menuOverflow = document.getElementById("am-curve-overflow-menu");
    if (btnOverflow && menuOverflow) {
      btnOverflow.addEventListener("click", e => {
        e.stopPropagation();
        menuOverflow.style.display = menuOverflow.style.display === "none" ? "flex" : "none";
      });

      document.addEventListener("pointerdown", ev => {
        if (!menuOverflow.contains(ev.target) && ev.target !== btnOverflow && !btnOverflow.contains(ev.target)) {
          menuOverflow.style.display = "none";
        }
      });
    }

    const btnCopy = document.getElementById("am-curve-menu-copy");
    if (btnCopy) {
      btnCopy.addEventListener("click", () => {
        cvCopiedToken = cvCurrentToken;
        if (menuOverflow) menuOverflow.style.display = "none";
        if (I.handle9) I.handle9("[EDIT] Kurva disalin");
      });
    }

    const btnPaste = document.getElementById("am-curve-menu-paste");
    if (btnPaste) {
      btnPaste.addEventListener("click", () => {
        if (menuOverflow) menuOverflow.style.display = "none";
        if (!cvCopiedToken) {
          if (I.handle9) I.handle9("[EDIT] Belum ada kurva yang disalin");
          return;
        }
        cvCurrentToken = cvCopiedToken;
        const parsed = parseCurveToken(cvCurrentToken);
        cvP1 = { ...parsed.p1 };
        cvP2 = { ...parsed.p2 };

        const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
        setCurveEasingOnKeyable(k, cvCurrentToken, false);
        updateCategoryTabsUI();
        renderCurveCanvas();
        if (I.handle9) I.handle9("[EDIT] Kurva ditempel");
      });
    }

    const btnPasteAll = document.getElementById("am-curve-menu-paste-all");
    if (btnPasteAll) {
      btnPasteAll.addEventListener("click", () => {
        if (menuOverflow) menuOverflow.style.display = "none";
        const tok = cvCopiedToken || cvCurrentToken;
        const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
        setCurveEasingOnKeyable(k, tok, true);
        updateCategoryTabsUI();
        renderCurveCanvas();
        if (I.handle9) I.handle9("[EDIT] Kurva ditempel ke semua keyframe");
      });
    }

    const btnKf = document.getElementById("am-curve-btn-kf");
    if (btnKf) {
      btnKf.addEventListener("click", () => {
        const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
        if (!k) return;
        const tt = (I.H || 0) / 1000;
        const hasKf = !!(k.kfs && k.kfs.some(f => Math.abs(Number(f.t) - tt) < 0.002));
        if (hasKf) {
          if (I.omKfRemoveAt && typeof cvActiveProp === "string") I.omKfRemoveAt(cvActiveProp);
          else if (k.kfs) {
            const idx = k.kfs.findIndex(f => Math.abs(Number(f.t) - tt) < 0.002);
            if (idx >= 0) k.kfs.splice(idx, 1);
          }
        } else {
          if (I.omKfInsert && typeof cvActiveProp === "string") I.omKfInsert(cvActiveProp);
          else if (k.kfs) {
            const val = Array.isArray(k.value) ? k.value.slice() : [Number(k.value) || 0];
            k.kfs.push({ t: tt, v: val, e: cvCurrentToken, easing: null });
            k.kfs.sort((a, b) => a.t - b.t);
          }
        }
        I.V = true;
        if (I.val2 && I.val2.renderAt) {
          try { I.val2.renderAt(I.H); } catch (e) {}
        }
        updateCurvePanelUI();
      });
    }

    const btnPromptAddKf = document.getElementById("am-curve-btn-add-kf-prompt");
    if (btnPromptAddKf) {
      btnPromptAddKf.addEventListener("click", () => {
        const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
        if (!k) return;
        k.kfs = k.kfs || [];
        const val = Array.isArray(k.value) ? k.value.slice() : [Number(k.value) || 0];
        if (k.kfs.length === 0) {
          k.kfs.push({ t: 0, v: val.slice(), e: null, easing: null });
          k.kfs.push({ t: 1, v: val.slice(), e: cvCurrentToken, easing: null });
        } else if (k.kfs.length === 1) {
          const t0 = k.kfs[0].t;
          const t1 = t0 >= 1 ? 0 : Math.min(t0 + 1, (I.val ? I.val.totalTime / 1000 : 2));
          k.kfs.push({ t: t1, v: val.slice(), e: cvCurrentToken, easing: null });
          k.kfs.sort((a, b) => a.t - b.t);
        }
        I.V = true;
        if (I.val2 && I.val2.renderAt) {
          try { I.val2.renderAt(I.H); } catch (e) {}
        }
        updateCurvePanelUI();
      });
    }

    const btnPrev = document.getElementById("am-curve-btn-prev");
    const btnNext = document.getElementById("am-curve-btn-next");

    if (btnPrev) {
      btnPrev.addEventListener("click", () => {
        const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
        if (!k || !k.kfs || k.kfs.length < 2) return;
        const sorted = [...k.kfs].sort((a, b) => a.t - b.t);
        const tt = (I.H || 0) / 1000;
        for (let i = sorted.length - 1; i >= 0; i--) {
          if (sorted[i].t < tt - 0.01) {
            I.H = Math.round(sorted[i].t * 1000);
            if (I.seek) I.seek(I.H);
            else if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
            updateCurvePanelUI();
            return;
          }
        }
        I.H = Math.round(sorted[0].t * 1000);
        if (I.seek) I.seek(I.H);
        updateCurvePanelUI();
      });
    }

    if (btnNext) {
      btnNext.addEventListener("click", () => {
        const k = resolveCurveKeyable(cvActiveLayer, cvActiveProp, cvActiveChannel);
        if (!k || !k.kfs || k.kfs.length < 2) return;
        const sorted = [...k.kfs].sort((a, b) => a.t - b.t);
        const tt = (I.H || 0) / 1000;
        for (let i = 0; i < sorted.length; i++) {
          if (sorted[i].t > tt + 0.01) {
            I.H = Math.round(sorted[i].t * 1000);
            if (I.seek) I.seek(I.H);
            else if (I.val2 && I.val2.renderAt) I.val2.renderAt(I.H);
            updateCurvePanelUI();
            return;
          }
        }
        I.H = Math.round(sorted[sorted.length - 1].t * 1000);
        if (I.seek) I.seek(I.H);
        updateCurvePanelUI();
      });
    }

    const btnBack = document.getElementById("am-curve-btn-back");
    if (btnBack) {
      btnBack.addEventListener("click", () => closeAnimationCurvePanel());
    }

    window.addEventListener("resize", () => {
      const panel = document.getElementById("am-animcurve-panel");
      if (panel && panel.classList.contains("open")) {
        renderCurveCanvas();
      }
    });
  }

  function openAnimationCurvePanel(options = {}) {
    cvActiveProp = options.prop || "loc";
    cvActiveLayer = options.layer || uiState.currentSelectedLayer || (I.omLayerCur && I.omLayerCur()) || null;
    cvActiveChannel = options.channel || null;
    cvOnBackCallback = options.onBack || null;

    const panel = document.getElementById("am-animcurve-panel");
    if (!panel) return;

    const elemPanel = document.getElementById("am-element-edit-panel");
    const subpanel = document.getElementById("am-subpanel-container");
    const liveShapePanel = document.getElementById("am-liveshape-panel");
    const editPointsPanel = document.getElementById("am-editpoints-panel");
    const drawingPanel = document.getElementById("am-drawing-panel");
    const tlView = document.getElementById("am-timeline-view");
    const root = document.getElementById("am-mobile-root");

    if (elemPanel) elemPanel.style.display = "none";
    if (subpanel) subpanel.classList.remove("open");
    if (liveShapePanel) liveShapePanel.classList.remove("open");
    if (editPointsPanel) editPointsPanel.classList.remove("open");
    if (drawingPanel) drawingPanel.style.display = "none";
    if (tlView) tlView.style.display = isDockMode() ? "flex" : "none";

    const isMobileMode = root && root.offsetWidth <= 920;
    if (isMobileMode) {
      panel.classList.remove("am-curve-floating");
    } else {
      panel.classList.add("am-curve-floating");
    }

    panel.classList.add("open");
    updateCurvePanelUI();
    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
    setTimeout(() => {
      updateCurvePanelUI();
    }, 30);
  }

  function closeAnimationCurvePanel() {
    const panel = document.getElementById("am-animcurve-panel");
    if (panel) {
      panel.classList.remove("open");
      panel.classList.remove("am-curve-floating");
    }

    if (typeof cvOnBackCallback === "function") {
      const cb = cvOnBackCallback;
      cvOnBackCallback = null;
      cb();
      if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
      return;
    }

    const elemPanel = document.getElementById("am-element-edit-panel");
    const tlView = document.getElementById("am-timeline-view");
    if (uiState.currentSelectedLayer && elemPanel) {
      elemPanel.style.display = "flex";
    } else if (tlView) {
      tlView.style.display = "flex";
    }
    if (typeof getUiAction('updateDockLayout') === 'function') callUiAction('updateDockLayout');
  }

registerUiAction('openAnimationCurvePanel', openAnimationCurvePanel);
registerUiAction('closeAnimationCurvePanel', closeAnimationCurvePanel);
export { initAnimationCurveEditor, openAnimationCurvePanel, closeAnimationCurvePanel };
