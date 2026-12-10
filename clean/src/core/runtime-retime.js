import { rt, registerRt } from './runtime-shared.js';
import { max } from './geometry.js';

export function initRuntimeRetime() {
function omLayerCur() {
  return rt.omPropsLayerId != null ? rt.omResolveLayer(rt.omPropsLayerId) : null;
}
function omHasAudioLayer(l) {
  return !!l && (l.tag === "audio" || !!l.fillVideo || !!l.src);
}
function omBarUpdate(layer) {
  const bar = document.getElementById("om-elembar");
  if (!bar) return;
  const en = {
    "Trim kiri": !!layer,
    "Split": !!layer,
    "Trim kanan": !!layer,
    "Mute": !!(layer && omHasAudioLayer(layer)),
    "Teks": !!(layer && layer.tag === "text"),
    "Color & Fill": !!layer,
    "Border & Shadow": !!layer,
    "Blending & Opacity": !!layer,
    "Move & Transform": !!layer
  };
  bar.querySelectorAll("button").forEach(b => {
    const r = b.dataset.role;
    if (r && r in en) b.disabled = !en[r];
  });
}
function omFocusSec(sec) {
  rt.omPropsRefresh();
  const el = document.getElementById(sec);
  if (el) {
    el.scrollIntoView({
      block: "nearest",
      behavior: "smooth"
    });
    const p = document.getElementById("om-props");
    p && (p.scrollTop = Math.max(0, el.offsetTop - 60));
  }
}
function omTrimSide(side, layer) {
  const ids = rt.omMulti.size ? rt.omMultiIds() : [];
  const targets = ids.length ? ids.map(id => rt.omResolveLayer(id)).filter(Boolean) : [layer || omLayerCur()].filter(Boolean);
  if (!targets.length) return rt.handle9("[EDIT] trim: pilih layer terlebih dahulu");
  const snap = rt.sceneSnapshot();
  let count = 0;
  for (const l of targets) {
    const t = rt.H,
      s = l.startTime || 0,
      e = l.endTime != null ? l.endTime : (rt.val ? rt.val.totalTime : 0);
    if (t <= s + 50 || t >= e - 50) continue;
    if (side === "l") {
      const cut = t - s;
      l.startTime = t;
      if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
        l.inTime = (l.inTime || 0) + cut;
      }
    } else {
      l.endTime = t;
      if (l.inTime != null || l.outTime != null || l.src || l.fillVideo) {
        l.outTime = (l.inTime || 0) + (t - s);
      }
    }
    count++;
  }
  if (!count) return rt.handle9("[EDIT] trim: geser playhead dulu ke dalam layer");
  rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] " + (side === "l" ? "Trim kiri" : "Trim kanan") + " (" + count + " layer) → " + Math.round(rt.H) + " ms");
  rt.bind4(), rt.val2 && rt.val2.renderAt(rt.H);
}
function omMuteToggle() {
  const l = omLayerCur();
  if (!l) return;
  const snap = rt.sceneSnapshot();
  const cur = l.gain && l.gain.value ? Number(l.gain.value[0]) : 1;
  l.gain = {
    value: [cur > 0 ? 0 : 1],
    kfs: []
  }, rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] " + (cur > 0 ? "Mute" : "Unmute") + " layer \"" + (l.label || l.id) + "\"");
  try {
    rt.val2 && rt.val2.renderAt(rt.H);
  } catch (e) {}
}
function omSetLayerSpeed(layer, speed, stretchDuration = true) {
  const l = layer || omLayerCur();
  if (!l) return;
  const snap = rt.sceneSnapshot();
  const s = Math.max(0.1, Math.min(16, Number(speed) || 1));
  const curDur = Math.max(50, (l.endTime != null ? l.endTime : (rt.val ? rt.val.totalTime : 0)) - (l.startTime || 0));
  if (!l._origDuration || typeof l._origDuration !== "number") {
    l._origDuration = curDur * (l.speed || 1);
  }
  l.speed = s;
  l.timeScale = s;
  if (stretchDuration) {
    l.timeStretchMode = "stretch";
    const newDur = Math.max(50, Math.round(l._origDuration / s));
    l.endTime = (l.startTime || 0) + newDur;
    rt.omExtendTotal(l.endTime);
  } else {
    l.timeStretchMode = "keep";
  }
  rt.pushUndo(snap), rt.V = true;
  rt.handle9("[SPEED] Kecepatan layer \"" + (l.label || l.id) + "\" diatur ke " + s + "x (" + (l.timeStretchMode === "stretch" ? "Ubah Durasi" : "Pertahankan Durasi") + ")");
  rt.bind4(), rt.val2 && rt.val2.renderAt(rt.H);
}
function omRetime(action, layer) {
  const l = layer || omLayerCur();
  if (!l) return rt.handle9("[RETIME] Pilih layer terlebih dahulu");
  const snap = rt.sceneSnapshot();
  const t = Math.round(rt.H);
  let s = l.startTime || 0;
  let e = l.endTime != null ? l.endTime : (rt.val ? rt.val.totalTime : 0);
  const curDur = Math.max(50, e - s);
  if (!l._origDuration) l._origDuration = curDur * (l.speed || 1);

  if (action === "extend_start") {
    const newStart = Math.min(t, e - 50);
    const newDur = Math.max(50, e - newStart);
    const ratio = curDur / newDur;
    l.startTime = newStart;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "reduce_start") {
    const newStart = Math.min(Math.max(t, 0), e - 50);
    const newDur = Math.max(50, e - newStart);
    const ratio = curDur / newDur;
    l.startTime = newStart;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "reduce_end") {
    const newEnd = Math.max(t, s + 50);
    const newDur = Math.max(50, newEnd - s);
    const ratio = curDur / newDur;
    l.endTime = newEnd;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
  } else if (action === "extend_end") {
    const newEnd = Math.max(t, s + 50);
    const newDur = Math.max(50, newEnd - s);
    const ratio = curDur / newDur;
    l.endTime = newEnd;
    l.speed = Number(Math.max(0.1, Math.min(16, (l.speed || 1) * ratio)).toFixed(3));
    l.timeScale = l.speed;
    rt.omExtendTotal(l.endTime);
  }
  rt.pushUndo(snap), rt.V = true;
  rt.handle9("[RETIME] " + action + " layer \"" + (l.label || l.id) + "\" (" + l.speed + "x, durasi " + Math.round(l.endTime - l.startTime) + " ms)");
  rt.bind4(), rt.val2 && rt.val2.renderAt(rt.H);
}
function omToggleFreezeFrame(layer) {
  const l = layer || omLayerCur();
  if (!l) return;
  const snap = rt.sceneSnapshot();
  if (l.freezeTime != null) {
    l.freezeTime = null;
    l.freezeFrame = false;
    rt.handle9("[SPEED] Freeze frame dinonaktifkan");
  } else {
    const s = l.startTime || 0;
    const dur = Math.max(1, (l.endTime != null ? l.endTime : (rt.val ? rt.val.totalTime : 0)) - s);
    const norm = Math.max(0, Math.min(1, (rt.H - s) / dur));
    l.freezeTime = norm;
    l.freezeFrame = true;
    rt.handle9("[SPEED] Freeze frame aktif di " + (norm * 100).toFixed(1) + "%");
  }
  rt.pushUndo(snap), rt.V = true;
  rt.val2 && rt.val2.renderAt(rt.H);
}
function omToggleReverse(layer) {
  const l = layer || omLayerCur();
  if (!l) return;
  const snap = rt.sceneSnapshot();
  l.reversed = !l.reversed;
  rt.pushUndo(snap), rt.V = true;
  rt.handle9("[SPEED] Putar balik (Reverse) " + (l.reversed ? "aktif" : "nonaktif"));
  rt.val2 && rt.val2.renderAt(rt.H);
}
function omSetSpeedCurve(layer, curveType) {
  const l = layer || omLayerCur();
  if (!l) return;
  const snap = rt.sceneSnapshot();
  if (!curveType || curveType === "linear") {
    l.speedCurve = null;
  } else {
    const curves = {
      ease_in: (t) => t * t,
      ease_out: (t) => t * (2 - t),
      ease_in_out: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
      fast_start: (t) => 1 - Math.pow(1 - t, 3),
      slow_motion: (t) => (t < 0.5 ? 0.5 * Math.pow(2 * t, 0.6) : 1 - 0.5 * Math.pow(2 * (1 - t), 0.6)),
      dramatic: (t) => Math.pow(t, 3)
    };
    l.speedCurve = {
      type: curveType,
      evaluate: curves[curveType] || ((t) => t)
    };
  }
  rt.pushUndo(snap), rt.V = true;
  rt.handle9("[SPEED] Kurva kecepatan diatur ke " + (curveType || "linear"));
  rt.val2 && rt.val2.renderAt(rt.H);
}
function omOpenTextDlg(layer) {
  const l = layer || omLayerCur();
  if (!l || l.tag !== "text") return;
  if (typeof window.omOpenTextEditor === "function" && document.getElementById("am-navbar-textedit") && document.getElementById("am-navbar-textedit").offsetParent !== null) {
    return window.omOpenTextEditor(l);
  }
  if (document.getElementById("om-txt-back")) return;
  const back = document.createElement("div");
  back.id = "om-txt-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100003;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px";

  let curFont = l.font || "Roboto";
  if (curFont.includes("name=")) {
    const m = curFont.match(/name=([^&]+)/);
    if (m) curFont = decodeURIComponent(m[1]).replace(/\.[^/.]+$/, "");
  }
  const fontList = rt.omGetFontList();
  if (!fontList.includes(curFont)) fontList.unshift(curFont);
  const fontOptions = fontList.map(f => '<option value="' + f + '"' + (f === curFont ? ' selected' : '') + '>' + f + '</option>').join("");

  back.innerHTML = '<div class="om-dialog" style="max-width:400px;width:100%">' +
    '<h2>Edit Teks</h2>' +
    '<div class="om-field" style="margin-bottom:8px">' +
      '<label>Teks</label>' +
      '<textarea id="om-txt" rows="3" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:8px;font-size:.9rem" spellcheck="false"></textarea>' +
    '</div>' +
    '<div class="om-field" style="margin-bottom:8px">' +
      '<label>Pilihan Fon</label>' +
      '<div style="display:flex;gap:6px">' +
        '<select id="om-txtfont" style="flex:1;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px">' + fontOptions + '</select>' +
        '<input type="file" id="om-txtfile" accept=".ttf,.otf,.woff,.woff2" style="display:none">' +
        '<button type="button" class="btn sm" id="om-txtimport" title="Impor file fon (.ttf, .otf, .woff)">+ Impor</button>' +
      '</div>' +
    '</div>' +
    '<div class="om-row" style="margin-bottom:8px">' +
      '<label class="field" style="flex:1">Ukuran<input type="number" id="om-txtsize" min="1" max="600" step="1"></label>' +
      '<label class="field" style="flex:1">Align<select id="om-txtalign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option><option value="justify">Rata Kiri-Kanan</option></select></label>' +
    '</div>' +
    '<div class="om-row" style="margin-bottom:12px">' +
      '<label class="field" style="flex:1">Spasi Huruf<input type="number" id="om-txtletsp" step="0.05" value="0"></label>' +
      '<label class="field" style="flex:1">Spasi Baris<input type="number" id="om-txtlinesp" step="0.05" value="1"></label>' +
    '</div>' +
    '<button class="om-btn primary" type="button" id="om-txtok">Terapkan</button>' +
    '<button class="om-btn" type="button" id="om-txtcancel" style="margin-top:8px;background:var(--card);color:var(--text)">Batal</button>' +
  '</div>';
  document.body.appendChild(back);
  const ta = back.querySelector("#om-txt");
  ta.value = l.textContent || "";
  back.querySelector("#om-txtsize").value = l.fontSize || 48;
  back.querySelector("#om-txtalign").value = l.align || "center";
  back.querySelector("#om-txtletsp").value = l.letterSpacing !== undefined ? l.letterSpacing : 0;
  back.querySelector("#om-txtlinesp").value = l.lineSpacing !== undefined ? l.lineSpacing : 1;

  const txtFontSel = back.querySelector("#om-txtfont");
  const txtImportBtn = back.querySelector("#om-txtimport");
  const txtFileInput = back.querySelector("#om-txtfile");

  txtImportBtn.addEventListener("click", () => txtFileInput.click());
  txtFileInput.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const fontName = await rt.omImportFontFile(file);
      if (fontName) {
        const fonts = rt.omGetFontList();
        if (!fonts.includes(fontName)) fonts.unshift(fontName);
        txtFontSel.innerHTML = fonts.map(f => '<option value="' + f + '"' + (f === fontName ? ' selected' : '') + '>' + f + '</option>').join("");
      }
    } catch (err) {
      alert("Gagal impor font: " + err.message);
    }
  });

  const close = () => back.remove();
  back.querySelector("#om-txtcancel").addEventListener("click", close);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) close();
  });
  back.querySelector("#om-txtok").addEventListener("click", () => {
    const layer = omLayerCur();
    if (!layer) return close();
    const snap = rt.sceneSnapshot();
    layer.textContent = ta.value;
    layer.fontSize = Math.max(1, Number(back.querySelector("#om-txtsize").value) || layer.fontSize || 48);
    layer.align = back.querySelector("#om-txtalign").value;
    layer.letterSpacing = Number(back.querySelector("#om-txtletsp").value) || 0;
    layer.lineSpacing = Math.max(0.1, Number(back.querySelector("#om-txtlinesp").value) || 1);
    const selF = txtFontSel.value;
    rt.omEnsureGoogleFont(selF);
    layer.font = (rt.val2 && rt.val2.customFonts && rt.val2.customFonts.has(selF)) ? selF : "googlefonts?name=" + encodeURIComponent(selF);
    rt.pushUndo(snap), rt.V = true, rt.handle9("[EDIT] Teks layer \"" + (layer.label || layer.id) + "\" diperbarui");
    try {
      rt.val2 && rt.val2.renderAt(rt.H);
    } catch (e) {}
    close();
  });
  setTimeout(() => ta.focus(), 60);
}
function omInitElemBar() {
  if (document.getElementById("om-elembar")) return;
  const st = document.createElement("style");
  st.textContent = "#om-elembar{position:fixed;left:50%;transform:translateX(-50%);bottom:6px;z-index:9997;display:none;gap:6px;padding:6px 8px;background:var(--panel);border:1px solid var(--line2);border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,.45);max-width:min(96vw,900px);overflow-x:auto}#om-elembar.on{display:flex}#om-elembar button{font-size:.72rem;padding:7px 9px;white-space:nowrap}#om-elembar button:disabled{opacity:.42;cursor:not-allowed}";
  document.head.appendChild(st);
  const bar = document.createElement("div");
  bar.id = "om-elembar";
  const mk = (label, fn, dis, title) => {
    const b = document.createElement("button");
    b.type = "button", b.className = "btn sm", b.textContent = label, b.dataset.role = label;
    if (dis) b.disabled = true;
    if (title) b.title = title;
    b.addEventListener("click", () => {
      try {
        fn();
      } catch (e) {
        rt.handle9("[EDIT] " + e.message);
      }
    });
    bar.appendChild(b);
    return b;
  };
  mk("Speed", () => {}, true, "Speed control menyusul");
  mk("Trim kiri", () => omTrimSide("l"), true);
  mk("Split", () => {
    const l = omLayerCur();
    l && rt.splitLayerAt(l);
  }, true);
  mk("Trim kanan", () => omTrimSide("r"), true);
  mk("Mute", () => omMuteToggle(), true, "Layer ini gak punya audio");
  mk("Teks", () => omOpenTextDlg(), true);
  mk("Color & Fill", () => omFocusSec("om-sec-fill"), true);
  mk("Border & Shadow", () => omFocusSec("om-sec-bord"), true);
  mk("Blending & Opacity", () => omFocusSec("om-sec-blend"), true);
  mk("Move & Transform", () => {
    if (typeof window.omOpenMoveTransform === "function") window.omOpenMoveTransform();
    else omFocusSec("om-sec-xf");
  }, true);
  mk("Edit Points", () => {}, true, "Editor titik vektor menyusul");
  mk("Efek", () => {}, true, "Browser efek menyusul");
  mk("Preset", () => {}, true, "Preset layer menyusul");
  document.body.appendChild(bar);
  omBarUpdate(omLayerCur());
}
omInitElemBar();
// ---------- Browser & Tambah & Setelan Efek ----------

  registerRt({ omLayerCur, omBarUpdate, omTrimSide, omMuteToggle, omSetLayerSpeed, omRetime, omToggleFreezeFrame, omToggleReverse, omSetSpeedCurve, omOpenTextDlg });
}
