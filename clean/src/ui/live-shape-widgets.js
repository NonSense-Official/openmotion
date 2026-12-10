  function createValueSpinner(canvas, opts) {
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    let isDragging = false;
    let startX = 0;
    let startVal = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round((rect.width || 120) * dpr);
      const h = Math.round((rect.height || 45) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw();
    }

    function draw() {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (!w || !h) return;

      const dpr = window.devicePixelRatio || 1;
      const cx = w / 2;
      const tickSpacing = 5.5 * dpr;
      const tickWidth = 1 * dpr;
      const needleWidth = 1.5 * dpr;
      const step = opts.step || 1;
      const curVal = opts.getVal();
      const offset = (curVal / step) * tickSpacing;

      const halfTicks = Math.ceil(cx / tickSpacing) + 2;
      const centerIndex = Math.round(curVal / step);

      ctx.lineWidth = tickWidth;
      ctx.lineCap = "round";

      for (let i = centerIndex - halfTicks; i <= centerIndex + halfTicks; i++) {
        const x = cx + (i * tickSpacing - offset);
        if (x < 0 || x > w) continue;

        const dist = Math.abs(x - cx);
        const alpha = Math.max(0, 1.0 - (dist / cx));
        const isMajor = (i % 10 === 0) || (i === 0);

        ctx.beginPath();
        if (isMajor) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
          ctx.moveTo(x, 6 * dpr);
          ctx.lineTo(x, h - 6 * dpr);
        } else {
          ctx.strokeStyle = `rgba(112, 121, 140, ${alpha * 0.65})`;
          ctx.moveTo(x, 14 * dpr);
          ctx.lineTo(x, h - 14 * dpr);
        }
        ctx.stroke();
      }

      // Center cyan needle line (app:needleColor="@color/C1" #00e5ff)
      ctx.beginPath();
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = needleWidth;
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();
    }

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    setTimeout(resize, 0);

    canvas.addEventListener("pointerdown", (e) => {
      isDragging = true;
      startX = e.clientX;
      startVal = opts.getVal();
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const step = opts.step || 1;
      const sensitivity = opts.isAngle ? 0.5 : 0.8;
      const dVal = -dx * step * sensitivity;
      let newVal = startVal + dVal;
      if (opts.min !== undefined) newVal = Math.max(opts.min, newVal);
      if (opts.max !== undefined) newVal = Math.min(opts.max, newVal);
      if (step >= 1) newVal = Math.round(newVal);
      else newVal = Math.round(newVal * 10) / 10;
      opts.setVal(newVal);
      draw();
      if (opts.onChange) opts.onChange(newVal);
    });

    const onUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      draw();
      if (opts.onEnd) opts.onEnd(opts.getVal());
    };

    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return { redraw: draw, resize };
  }

  // 1:1 RotateView canvas engine (matching com.alightcreative.widget.RotateView)
  function createRotateView(canvas, opts) {
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    let isDragging = false;
    let startAngle = 0;
    let initAngle = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round((rect.width || 180) * dpr);
      const h = Math.round((rect.height || 180) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw();
    }

    function draw() {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (!w || !h) return;

      const dpr = window.devicePixelRatio || 1;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(cx, cy) - (20 * dpr);
      if (radius <= 0) return;

      const curAngle = opts.getVal();
      const turns = Math.floor(Math.abs(curAngle) / 360);

      // 1. Background Track Circle (@color/Bl1_a30: rgba(255, 255, 255, 0.12))
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 3.5 * dpr;
      ctx.stroke();

      // 2. Active Arc (@color/C1: #00e5ff)
      if (Math.abs(curAngle) > 0.01) {
        ctx.beginPath();
        const startRad = -Math.PI / 2;
        const angleRad = (curAngle * Math.PI) / 180;
        ctx.arc(cx, cy, radius, startRad, startRad + angleRad, curAngle < 0);
        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = (turns > 0 ? 5.5 : 3.5) * dpr;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // 3. Outer needle/knob at current angle
      const headRad = -Math.PI / 2 + (curAngle * Math.PI) / 180;
      const hx = cx + radius * Math.cos(headRad);
      const hy = cy + radius * Math.sin(headRad);

      ctx.beginPath();
      ctx.arc(hx, hy, 7 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = "#00e5ff";
      ctx.shadowColor = "rgba(0, 229, 255, 0.5)";
      ctx.shadowBlur = 8 * dpr;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.beginPath();
      ctx.arc(hx, hy, 3.5 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      // 4. Center Rounded Rect Badge (@color/S9: #1e222d)
      const badgeW = 90 * dpr;
      const badgeH = 32 * dpr;
      const bx = cx - badgeW / 2;
      const by = cy - badgeH / 2;
      const bRad = 6 * dpr;

      ctx.beginPath();
      ctx.roundRect(bx, by, badgeW, badgeH, bRad);
      ctx.fillStyle = "#1e222d";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1 * dpr;
      ctx.stroke();

      // 5. Center Text (@color/Y1: #00ffa8, @color/P6: #8c93a7)
      ctx.textBaseline = "middle";

      const angleDisplay = (Math.round(curAngle * 10) / 10).toFixed(1) + "°";
      if (turns > 0) {
        const sign = curAngle < 0 ? "-" : "+";
        const turnStr = `${sign}${turns}× `;
        ctx.font = `bold ${10 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        const turnW = ctx.measureText(turnStr).width;

        ctx.font = `bold ${12 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        const remStr = `${Math.abs(Math.round((curAngle % 360) * 10) / 10).toFixed(1)}°`;
        const remW = ctx.measureText(remStr).width;

        const totalW = turnW + remW;
        const startX = cx - totalW / 2;

        ctx.textAlign = "left";
        ctx.fillStyle = "#8c93a7";
        ctx.font = `bold ${10 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        ctx.fillText(turnStr, startX, cy);

        ctx.fillStyle = "#00ffa8";
        ctx.font = `bold ${12 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        ctx.fillText(remStr, startX + turnW, cy);
      } else {
        ctx.textAlign = "center";
        ctx.font = `bold ${12 * dpr}px 'Space Grotesk', -apple-system, sans-serif`;
        ctx.fillStyle = "#00ffa8";
        ctx.fillText(angleDisplay, cx, cy);
      }
    }

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    setTimeout(resize, 0);

    canvas.addEventListener("pointerdown", (e) => {
      isDragging = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
      initAngle = opts.getVal();
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const cur = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
      let diff = cur - startAngle;
      if (diff > 180) diff -= 360;
      else if (diff < -180) diff += 360;

      let newAngle = Math.round((initAngle + diff) * 10) / 10;
      opts.setVal(newAngle);
      draw();
      if (opts.onChange) opts.onChange(newAngle);
    });

    const onUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      draw();
      if (opts.onEnd) opts.onEnd(opts.getVal());
    };

    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return { redraw: draw, resize };
  }


export { createValueSpinner, createRotateView };
