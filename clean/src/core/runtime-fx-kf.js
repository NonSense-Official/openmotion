import { rt, registerRt, defineRtProp } from './runtime-shared.js';
import { parseHexColor, on, obj, ks, vs } from './easing.js';
import { res, max } from './geometry.js';

export function initRuntimeFxKf() {
var omFxIndexCache = null,
  omFxDialogLayer = null;
async function omFxIndex() {
  if (omFxIndexCache) return omFxIndexCache;
  const idx = await (await fetch("./effect-index.json")).json();
  const seen = new Set(),
    list = [];
  for (const id of Object.keys(idx)) {
    const f = idx[id];
    if (typeof f !== "string" || !f.endsWith(".xml") || seen.has(f)) continue;
    seen.add(f), list.push({
      id,
      f
    });
  }
  const out = [];
  for (let i = 0; i < list.length; i += 24) {
    const chunkL = list.slice(i, i + 24);
    const res = await Promise.all(chunkL.map(async e => {
      let name = e.id,
        cat = "other",
        xml = "";
      try {
        const r = await fetch("./effects/" + e.f);
        if (r.ok) xml = await r.text();
      } catch (err) {}
      const nm = /<effect\b[^>]*\bname="([^"]*)"/.exec(xml);
      if (nm) name = nm[1];
      const ct = /<effect\b[^>]*\bcategory="([^"]*)"/.exec(xml);
      if (ct) cat = ct[1];
      return {
        id: e.id,
        f: e.f,
        name,
        cat,
        xml
      };
    }));
    out.push(...res);
  }
  omFxIndexCache = {
    list: out,
    byId: new Map(out.map(e => [e.id, e]))
  };
  return omFxIndexCache;
}
function omEffectObjFromXml(xml, id) {
  try {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const el = doc.querySelector("effect");
    if (!el) return null;
    const params = [];
    el.querySelectorAll("params > *").forEach(p => {
      const pid = p.getAttribute("id");
      if (!pid) return;
      const t = p.tagName,
        def = p.getAttribute("default"),
        valueList = (def || "").split(",").map(Number);
      let dt, value;
      if (t === "spinner" || t === "slider") {
        dt = "float", value = [Number(def) || 0];
      } else if (t === "switch") {
        dt = "bool", value = [(def === "true" || def === "1") ? 1 : 0];
      } else if (t === "color") {
        dt = "color", value = parseHexColor(def || "#ffffffff");
      } else if (t === "point") {
        dt = "vec2", value = valueList;
      } else if (t === "xyz" || t === "hue-disc") {
        dt = "vec3", value = valueList;
      } else if (t === "selector") {
        dt = "int", value = [parseInt(def) || 0];
      } else return;
      if (!Array.isArray(value)) value = [Number(value) || 0];
      while (dt === "vec2" && value.length < 2) value.push(0);
      while (dt === "vec3" && value.length < 3) value.push(0);
      params.push({
        id: pid,
        dataType: dt,
        channel: {
          value,
          kfs: []
        }
      });
    });
    return {
      id,
      shortId: String(id).split(".").pop(),
      locallyApplied: true,
      hidden: false,
      params
    };
  } catch (e) {
    return null;
  }
}
function omFxParamDef(entry, pid) {
  if (!entry || !entry.xml) return null;
  const m = new RegExp('<param\\s+[^>]*\\bid="' + pid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^>]*>', 'i').exec(entry.xml) || new RegExp('<' + '[a-z]+[^>]*\\bid="' + pid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^>]*/?>', 'i').exec(entry.xml);
  if (!m) return null;
  const s = m[0];
  return {
    min: s.match(/min="(-?[\d.]+)"/) ? Number(RegExp.$1) : 0,
    max: s.match(/max="(-?[\d.]+)"/) ? Number(RegExp.$1) : 100,
    step: s.match(/step="(-?[\d.]+)"/) ? Number(RegExp.$1) : 0.01,
    choices: [...(s.matchAll(/<choice\s+value="([^"]*)"/g) || [])].map(x => x[1]),
    pc: /\btype="percent"/.test(s),
    deg: /\btype="angle"/.test(s)
  };
}
function omFxWriteChannel(ch, v, animate) {
  ch.value = Array.isArray(v) ? v : [v];
  if (animate || (ch.kfs && ch.kfs.length)) {
    ch.kfs = ch.kfs || [];
    const t = rt.H / 1000,
      i = ch.kfs.findIndex(k => Math.abs(Number(k.t) - t) < 0.001);
    const arr = ch.value;
    if (i >= 0) ch.kfs[i] = { t, v: arr, e: null, easing: null };
    else ch.kfs.push({ t, v: arr, e: null, easing: null });
    ch.kfs.sort((a, b) => a.t - b.t);
  }
}
async function omAddFxToLayer(layer, entry) {
  const e = omEffectObjFromXml(entry.xml, entry.id);
  if (!e) return rt.handle9("[FX] gagal parse efek " + entry.id);
  const snap = rt.sceneSnapshot();
  layer.effects.push(e), rt.pushUndo(snap), rt.V = true;
  rt.handle9("[FX] Tambah efek \"" + entry.name + "\" ke \"" + (layer.label || layer.id) + "\"");
  await rt.omHandle21InContext();
  rt.val2 && rt.val2.renderAt(rt.H);
}
function omOpenFxDialog() {
  const l = rt.omLayerCur();
  if (!l || document.getElementById("om-fx-back")) return;
  omFxDialogLayer = l;
  const back = document.createElement("div");
  back.id = "om-fx-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100004;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="om-dialog" style="max-width:560px;min-width:min(92vw,560px)"><h2>Efek — <span id="om-fx-layer">' + (l.label || l.id) + "</span></h2>" + '<div class="om-fx-tabs"><button type="button" class="om-chip on" data-t="browse">Tambah Efek</button><button type="button" class="om-chip" data-t="set">Efek Aktif (' + (l.effects ? l.effects.length : 0) + ')</button></div>' + '<div id="om-fx-browse"><input type="search" id="om-fx-q" placeholder="Cari efek…" style="width:100%;background:var(--card);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:9px 10px;margin:8px 0"><div id="om-fx-cats" style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px"></div><div id="om-fx-list" style="max-height:46vh;overflow:auto"></div></div>' + '<div id="om-fx-set" style="display:none;max-height:52vh;overflow:auto"></div></div>';
  document.body.appendChild(back);
  back.addEventListener("pointerdown", e => {
    if (e.target === back) back.remove();
  });
  const tabBtn = (sel) => back.querySelector(sel);
  back.querySelector(".om-fx-tabs").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    back.querySelectorAll(".om-fx-tabs button").forEach(x => x.classList.toggle("on", x === b));
    const t = b.dataset.t;
    back.querySelector("#om-fx-browse").style.display = t === "browse" ? "" : "none";
    back.querySelector("#om-fx-set").style.display = t === "set" ? "" : "none";
    if (t === "set") omFxRenderSet();
  });
  const q = back.querySelector("#om-fx-q");
  q.addEventListener("input", () => omFxRenderBrowse(q.value));
  back.querySelector("#om-fx-list").addEventListener("click", e => {
    const b = e.target.closest("button[data-fx]");
    if (!b) return;
    const entry = omFxIndexCache.byId.get(b.dataset.fx);
    if (entry) omAddFxToLayer(omFxDialogLayer, entry).then(() => {
      back.querySelector(".om-fx-tabs button[data-t='set']").textContent = "Efek Aktif (" + (omFxDialogLayer.effects ? omFxDialogLayer.effects.length : 0) + ")";
      omFxRenderSet();
    });
  });
  back.querySelector("#om-fx-set").addEventListener("click", e => {
    const rm = e.target.closest("button[data-fxrm]");
    if (!rm) {
      const tog = e.target.closest("input[data-fxtg]");
      if (tog) {
        const idx = Number(tog.dataset.fxtg), l2 = omFxDialogLayer;
        if (l2 && l2.effects && l2.effects[idx]) {
          const snap = rt.sceneSnapshot();
          l2.effects[idx].hidden = !tog.checked, rt.pushUndo(snap), rt.V = true;
          try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e2) {}
        }
        return;
      }
      return;
    }
    const idx = Number(rm.dataset.fxrm), l2 = omFxDialogLayer;
    if (!l2 || !l2.effects) return;
    const snap = rt.sceneSnapshot();
    l2.effects.splice(idx, 1), rt.pushUndo(snap), rt.V = true;
    rt.handle9("[FX] Efek dihapus dari \"" + (l2.label || l2.id) + "\"");
    try {
      rt.val2.renderAt(rt.H);
    } catch (e2) {}
    omFxRenderSet();
  });
  back.querySelector("#om-fx-set").addEventListener("input", e => {
    const w = e.target.closest("[data-pi]");
    if (!w) return;
    const [fi, pi] = String(w.dataset.pi).split(":").map(Number);
    const l2 = omFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
    if (!p) return;
    if (!w.__snap) {
      w.__snap = rt.sceneSnapshot(), w.__committed = false;
    }
    w.__committed = false;
    let v;
    if (p.dataType === "bool") v = e.target.checked ? 1 : 0;
    else if (p.dataType === "color") v = parseHexColor("ff" + String(e.target.value).slice(1));
    else if (p.dataType === "int") v = parseInt(e.target.value) || 0;
    else v = Number(e.target.value) || 0;
    const animated = !!p.channel.kfs.length;
    omFxWriteChannel(p.channel, v, animated);
    rt.V = true;
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e2) {}
  });
  back.querySelector("#om-fx-set").addEventListener("change", e => {
    const w = e.target.closest("[data-pi]");
    if (!w) return;
    if (w.__snap) {
      rt.pushUndo(w.__snap);
      w.__snap = null;
    }
    rt.V = true;
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e2) {}
  });
  back.querySelector("#om-fx-set").addEventListener("click", e => {
    const cv = e.target.closest("button[data-fxcurve]");
    if (cv) {
      const [fi, pi] = String(cv.dataset.fxcurve).split(":").map(Number);
      const l2 = omFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
      if (p && p.channel && typeof window.omOpenCurveEditor === "function") {
        window.omOpenCurveEditor({
          layer: l2,
          channel: p.channel,
          title: (fx.name || fx.id) + " - " + p.id
        });
      }
      return;
    }
    const d = e.target.closest("button[data-fxkf]");
    if (!d) return;
    const [fi, pi] = String(d.dataset.fxkf).split(":").map(Number);
    const l2 = omFxDialogLayer, fx = l2 && l2.effects && l2.effects[fi], p = fx && fx.params && fx.params[pi];
    if (!p) return;
    const snap = rt.sceneSnapshot();
    const cur = p.channel.value || [0];
    omFxWriteChannel(p.channel, cur, true);
    rt.pushUndo(snap), rt.V = true;
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch (e2) {}
    omFxRenderSet();
  });
  omFxOpenBrowse();
}
function omFxOpenBrowse() {
  const list = document.getElementById("om-fx-list");
  if (!list) return;
  list.innerHTML = '<div class="hint">Menyiapkan katalog efek…</div>';
  omFxIndex().then(idx => {
    const catsEl = document.getElementById("om-fx-cats");
    const cats = [...new Set(idx.list.map(e => e.cat))].sort();
    const all = document.createElement("button");
    all.type = "button", all.className = "om-chip on", all.textContent = "Semua (" + idx.list.length + ")";
    all.addEventListener("click", () => {
      catsEl.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === all));
      omFxRenderBrowse("");
    });
    catsEl.appendChild(all);
    cats.forEach(c => {
      const n = idx.list.filter(e => e.cat === c).length;
      const b = document.createElement("button");
      b.type = "button", b.className = "om-chip", b.dataset.cat = c, b.textContent = c + " (" + n + ")";
      b.addEventListener("click", () => {
        catsEl.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
        omFxRenderBrowse(document.getElementById("om-fx-q").value);
      });
      catsEl.appendChild(b);
    });
    omFxRenderBrowse("");
  }).catch(e => {
    list.innerHTML = '<div class="hint">Katalog gagal dimuat: ' + e.message + '</div>';
  });
}
function omFxRenderBrowse(qstr) {
  const list = document.getElementById("om-fx-list");
  if (!list || !omFxIndexCache) return;
  const activeCat = document.querySelector("#om-fx-cats .om-chip.on");
  const cat = activeCat && activeCat.dataset.cat;
  const qc = (qstr || "").toLowerCase().trim();
  const items = omFxIndexCache.list.filter(e => (!cat || e.cat === cat) && (!qc || e.name.toLowerCase().includes(qc) || e.id.toLowerCase().includes(qc)));
  list.innerHTML = items.length ? items.map(e => '<button type="button" class="btn sm" data-fx="' + e.id + '" style="width:100%;text-align:left;margin-bottom:5px">' + e.name + ' <span style="opacity:.6;font-size:.68rem">' + e.cat + '</span></button>').join("") : '<div class="hint">Efek tidak ditemukan</div>';
}
function omFxWidget(dt, p, entry, fi, pi) {
  const ch = p.channel || { value: [0], kfs: [] };
  p.channel = ch;
  const v0 = ch.value[0];
  const idSafe = fi + ":" + pi;
  if (dt === "bool") return '<label class="check"><input type="checkbox" data-pi="' + idSafe + '"' + (v0 ? " checked" : "") + '><span>aktif</span></label>';
  if (dt === "color") {
    const hex = rt.omHexFrom(ch.value);
    return '<div class="om-props-row"><input type="color" data-pi="' + idSafe + '" value="' + hex + '" title="warna"></div>';
  }
  if (dt === "int") {
    const d = omFxParamDef(entry, p.id);
    if (d && d.choices && d.choices.length) return '<select data-pi="' + idSafe + '">' + d.choices.map((c, i) => '<option value="' + i + '"' + (Math.round(Number(ch.value[0])) === i ? " selected" : "") + ">" + c + "</option>").join("") + '</select>';
    return '<input type="number" data-pi="' + idSafe + '" step="1" value="' + Number(ch.value[0]) + '">';
  }
  const d = omFxParamDef(entry, p.id) || {};
  const step = d.step || 0.01;
  const min = d.min;
  const max = d.max;
  const cur = Number(ch.value[0]);
  return '<input type="range" data-pi="' + idSafe + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + cur + '"> <b data-v="' + idSafe + '">' + cur.toFixed(2) + '</b>';
}
function omFxRenderSet() {
  const box = document.getElementById("om-fx-set");
  const l2 = omFxDialogLayer;
  if (!box || !l2) return;
  box.innerHTML = "";
  (l2.effects || []).forEach((fx, fi) => {
    const entry = omFxIndexCache && omFxIndexCache.byId.get(fx.id);
    const row = document.createElement("div");
    row.style.cssText = "border:1px solid var(--line2);border-radius:10px;padding:8px;margin-bottom:8px";
    row.innerHTML = '<div class="om-props-row" style="justify-content:space-between"><span style="font-weight:600;font-size:.82rem">' + (entry ? entry.name : fx.shortId || fx.id) + '</span><span class="om-props-row"><label class="check"><input type="checkbox" data-fxtg="' + fi + '"' + ((fx.hidden === true || fx.hidden === "true") ? "" : " checked") + '><span>on</span></label><button type="button" class="btn sm" data-fxrm="' + fi + '">✕ hapus</button></span></div>';
    (fx.params || []).forEach((p, pi) => {
      if (p.dataType === "texture") return;
      const wr = document.createElement("div");
      wr.className = "om-props-row";
      wr.style.cssText = "margin-top:6px;gap:6px";
      const hasKfs = p.channel && p.channel.kfs && p.channel.kfs.length >= 2;
      wr.innerHTML = '<span style="font-size:.72rem;min-width:80px;color:var(--muted)">' + p.id + '</span>' + omFxWidget(p.dataType, p, entry, fi, pi) + '<button type="button" class="btn sm icon" style="height:26px;padding:0 6px" data-fxkf="' + fi + ':' + pi + '" title="Tambah keyframe" ' + (p.channel.kfs && p.channel.kfs.length ? 'style="height:26px;border-color:var(--accent)"' : "") + '>◇</button>' + (hasKfs ? '<button type="button" class="btn sm icon" style="height:26px;padding:0 6px;margin-left:2px" data-fxcurve="' + fi + ':' + pi + '" title="Kurva Easing Animasi"><img src="./icons/ac_ic_anim_curve.svg" style="width:14px;height:14px;filter:brightness(0) invert(1);"></button>' : '');
      wr.querySelector("[data-v]") || wr.addEventListener("input", e => {
        const vn = wr.querySelector('[data-v="' + fi + ":" + pi + '"]');
        if (vn) vn.textContent = Number(e.target.value).toFixed(2);
      });
      row.appendChild(wr);
    });
    box.appendChild(row);
  });
  if (!l2.effects || !l2.effects.length) box.innerHTML = '<div class="hint">Belum ada efek. Buka tab Tambah Efek.</div>';
}
// wiring: tombol Efek rt.di elem bar vs om-props disable -> sekarang buka dialog
if (document.getElementById("om-elembar")) {
  const btn = [...document.querySelectorAll("#om-elembar button")].find(b => b.dataset.role === "Efek");
  if (btn) {
    btn.disabled = false;
    btn.title = "Browser efek";
    btn.onclick = omOpenFxDialog;
  }
}
// ---------- Keyframe diamond & Curve Editor (transform) ----------
var omActProp = "loc";
function omKeyableOf(t, p) {
  if (p === "gain") {
    const l = rt.omPropsLayerId != null ? rt.omResolveLayer(rt.omPropsLayerId) : null;
    return l ? l.gain : null;
  }
  return p === "loc" ? t.location : p === "rot" ? t.rotation : p === "sc" ? t.scale : p === "op" ? t.opacity : p === "skew" ? t.skew : p === "pivot" ? t.pivot : null;
}
function omKfRefresh() {
  const panel = document.getElementById("om-props");
  if (!panel) return;
  const t = readGlobalT && readGlobalT() || null;
  panel.querySelectorAll("button[data-kfp]").forEach(b => {
    const k = t && omKeyableOf(t, b.dataset.kfp);
    b.classList.toggle("on", !!(k && k.kfs && k.kfs.length));
  });
  const cb = panel.querySelector("#om-open-curve");
  const any = t && (["loc", "rot", "sc", "op"].some(n => {
    const k = omKeyableOf(t, n);
    return k && k.kfs && k.kfs.length >= 2;
  }));
  cb && (cb.disabled = !any);
  panel.querySelectorAll("button[data-kfp]").forEach(b => {
    const k = t && omKeyableOf(t, b.dataset.kfp);
    b.title = (k && k.kfs && k.kfs.length) ? "KF aktif (" + k.kfs.length + ")" : "Tambah keyframe";
  });
}
function readGlobalT() {
  const l = rt.omPropsLayerId != null ? rt.omResolveLayer(rt.omPropsLayerId) : null;
  return l && l.transform ? l.transform : null;
}
function omKfInsert(propName, optLayer) {
  const l9 = optLayer || (rt.omPropsLayerId != null ? rt.omResolveLayer(rt.omPropsLayerId) : null);
  if (l9) l9.userTouched = true;
  if (propName === "gain" && l9) {
    if (!l9.gain) l9.gain = { value: [1], kfs: [] };
    else if (typeof l9.gain === "number") l9.gain = { value: [l9.gain], kfs: [] };
    const k = l9.gain;
    const snap = rt.sceneSnapshot();
    const tt = rt.H / 1000;
    const arr = Array.isArray(k.value) ? k.value.concat() : [Number(k.value) || 1];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = arr;
    else k.kfs.push({ t: tt, v: arr, e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    rt.pushUndo(snap), rt.V = true;
    rt.handle9("[EDIT] Keyframe gain @ " + tt.toFixed(3) + "s");
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch(e){}
    omKfRefresh();
    return;
  }
  if ((propName === "stroke" || propName === "strokeWidth") && l9) {
    if (!l9.strokeKeyable) {
      const curW = l9.strokeWidth !== undefined ? Number(l9.strokeWidth) : 10;
      l9.strokeKeyable = { value: [curW], kfs: [] };
    }
    const k = l9.strokeKeyable;
    const snap = rt.sceneSnapshot();
    const tt = rt.H / 1000;
    const curW = l9.strokeWidth !== undefined ? Number(l9.strokeWidth) : 10;
    k.value = [curW];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = [curW];
    else k.kfs.push({ t: tt, v: [curW], e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    rt.pushUndo(snap), rt.V = true;
    rt.handle9("[EDIT] Keyframe stroke @ " + tt.toFixed(3) + "s");
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch(e){}
    omKfRefresh();
    return;
  }
  if ((propName === "shadow" || propName === "shadowRadius") && l9) {
    if (!l9.shadowKeyable) {
      const curR = l9.shadowRadius !== undefined ? Number(l9.shadowRadius) : 25;
      l9.shadowKeyable = { value: [curR], kfs: [] };
    }
    const k = l9.shadowKeyable;
    const snap = rt.sceneSnapshot();
    const tt = rt.H / 1000;
    const curR = l9.shadowRadius !== undefined ? Number(l9.shadowRadius) : 25;
    k.value = [curR];
    k.kfs = k.kfs || [];
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i >= 0) k.kfs[i].v = [curR];
    else k.kfs.push({ t: tt, v: [curR], e: null, easing: null });
    k.kfs.sort((x, y) => x.t - y.t);
    rt.pushUndo(snap), rt.V = true;
    rt.handle9("[EDIT] Keyframe shadow @ " + tt.toFixed(3) + "s");
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch(e){}
    omKfRefresh();
    return;
  }
  const t = readGlobalT();
  if (!t) return;
  const k = omKeyableOf(t, propName);
  if (!k) return;
  const snap = rt.sceneSnapshot();
  const tt = rt.H / 1000;
  const arr = Array.isArray(k.value) ? k.value.concat() : [Number(k.value) || 0];
  k.kfs = k.kfs || [];
  const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.001);
  if (i >= 0) k.kfs[i].v = arr;
  else k.kfs.push({ t: tt, v: arr, e: null, easing: null });
  k.kfs.sort((x, y) => x.t - y.t);
  rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] Keyframe " + propName + " @ " + (rt.H / 1000).toFixed(3) + "s");
  try {
    rt.val2 && rt.val2.renderAt(rt.H);
  } catch (e) {}
  omKfRefresh();
}
function omKfRemoveAt(propName, optLayer) {
  if (propName === "gain") {
    const l = optLayer || (rt.omPropsLayerId != null ? rt.omResolveLayer(rt.omPropsLayerId) : null);
    const k = l ? l.gain : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = rt.H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return rt.handle9("[EDIT] tidak ada keyframe di playhead");
    const snap = rt.sceneSnapshot();
    k.kfs.splice(i, 1), rt.pushUndo(snap), rt.V = true;
    rt.handle9("[EDIT] Keyframe gain dihapus @ " + tt.toFixed(3) + "s");
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch(e){}
    omKfRefresh();
    return;
  }
  if (propName === "stroke" || propName === "strokeWidth") {
    const l = optLayer || (rt.omPropsLayerId != null ? rt.omResolveLayer(rt.omPropsLayerId) : null);
    const k = l ? l.strokeKeyable : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = rt.H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return rt.handle9("[EDIT] tidak ada keyframe di playhead");
    const snap = rt.sceneSnapshot();
    k.kfs.splice(i, 1), rt.pushUndo(snap), rt.V = true;
    rt.handle9("[EDIT] Keyframe stroke dihapus @ " + tt.toFixed(3) + "s");
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch(e){}
    omKfRefresh();
    return;
  }
  if (propName === "shadow" || propName === "shadowRadius") {
    const l = optLayer || (rt.omPropsLayerId != null ? rt.omResolveLayer(rt.omPropsLayerId) : null);
    const k = l ? l.shadowKeyable : null;
    if (!k || !k.kfs || !k.kfs.length) return;
    const tt = rt.H / 1000;
    const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.002);
    if (i < 0) return rt.handle9("[EDIT] tidak ada keyframe di playhead");
    const snap = rt.sceneSnapshot();
    k.kfs.splice(i, 1), rt.pushUndo(snap), rt.V = true;
    rt.handle9("[EDIT] Keyframe shadow dihapus @ " + tt.toFixed(3) + "s");
    try { rt.val2 && rt.val2.renderAt(rt.H); } catch(e){}
    omKfRefresh();
    return;
  }
  const t = readGlobalT();
  if (!t) return;
  const k = omKeyableOf(t, propName);
  if (!k || !k.kfs || !k.kfs.length) return;
  const tt = rt.H / 1000;
  const i = k.kfs.findIndex(x => Math.abs(Number(x.t) - tt) < 0.001);
  if (i < 0) return rt.handle9("[EDIT] tidak ada keyframe di playhead");
  const snap = rt.sceneSnapshot();
  k.kfs.splice(i, 1), rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] Keyframe " + propName + " dihapus @ " + tt.toFixed(3) + "s");
  try {
    rt.val2 && rt.val2.renderAt(rt.H);
  } catch (e) {}
  omKfRefresh();
}
function omKfSetEasing(propName, token) {
  const t = readGlobalT();
  if (!t) return;
  const k = omKeyableOf(t, propName);
  if (!k || !k.kfs || !k.kfs.length) return;
  const snap = rt.sceneSnapshot();
  k.kfs.forEach(f => {
    f.e = token, f.easing = obj(token);
  });
  rt.pushUndo(snap), rt.V = true;
  rt.handle9("[EDIT] Easing " + propName + " → " + token);
  try {
    rt.val2.renderAt(rt.H);
  } catch (e) {}
}
function omOpenCurve(opts) {
  if (typeof window.omOpenCurveEditor === "function") {
    window.omOpenCurveEditor(opts);
    return;
  }
  const l = rt.omPropsLayerId != null ? rt.omResolveLayer(rt.omPropsLayerId) : null;
  if (!l || !l.transform || document.getElementById("om-curve-back")) return;
  const props = [["loc", "Posisi"], ["rot", "Rotasi"], ["sc", "Skala"], ["op", "Opacity"]];
  const av = props.filter(([n]) => {
    const k = omKeyableOf(l.transform, n);
    return k && k.kfs && k.kfs.length >= 2;
  });
  if (!av.length) return rt.handle9("[EDIT] tambah keyframe dulu (tombol ◇ di panel transform)");
  const curProp = omActProp && av.some(a => a[0] === omActProp) ? omActProp : av[0][0];
  const back = document.createElement("div");
  back.id = "om-curve-back";
  back.style.cssText = "position:fixed;inset:0;z-index:100005;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px";
  back.innerHTML = '<div class="om-dialog" style="max-width:460px"><h2>Curve Editor</h2>' + '<label class="field">Properti<select id="om-curve-prop">' + av.map(([n, lab]) => '<option value="' + n + '">' + lab + "</option>").join("") + '</select></label>' + '<canvas id="om-curve-canvas" width="420" height="150" style="width:100%;background:#0c0e14;border:1px solid var(--line2);border-radius:8px"></canvas>' + '<div class="om-props-sec">Easing preset</div><div class="om-chips" id="om-curve-presets" style="margin-bottom:8px"><button type="button" class="om-chip" data-e="linear">Linear</button><button type="button" class="om-chip" data-e="cubicBezier 0.42 0.0 1.0 1.0">Ease In</button><button type="button" class="om-chip" data-e="cubicBezier 0.0 0.0 0.58 1.0">Ease Out</button><button type="button" class="om-chip" data-e="cubicBezier 0.42 0.0 0.58 1.0">Ease In-Out</button></div>' + '<button class="btn sm" type="button" id="om-curve-delkf" style="margin-right:6px">✕ Hapus KF di playhead</button><button class="btn sm primary" type="button" id="om-curve-close">Tutup</button></div>';
  document.body.appendChild(back);
  const sel = back.querySelector("#om-curve-prop");
  sel.value = curProp;
  const cv = back.querySelector("#om-curve-canvas"), g = cv.getContext("2d");
  const dur = () => rt.val && rt.val.totalTime || 10000;
  const draw = () => {
    const t = readGlobalT(), k = t && omKeyableOf(t, sel.value);
    g.clearRect(0, 0, cv.width, cv.height);
    if (!k || !k.kfs || k.kfs.length < 2) return;
    const ks = [...k.kfs].sort((a, b) => a.t - b.t);
    const t0 = ks[0].t, t1 = ks[ks.length - 1].t, span = Math.max(0.001, t1 - t0);
    let mn = Infinity, mx = -Infinity;
    ks.forEach(f => f.v.forEach(v => { mn = Math.min(mn, v), mx = Math.max(mx, v); }));
    if (mx === mn) mx = mn + 1;
    const X = s => (s - t0) / span * cv.width;
    const Y = v => cv.height - (v - mn) / (mx - mn) * (cv.height - 12) - 6;
    // grid
    g.strokeStyle = "rgba(255,255,255,.06)", g.beginPath();
    for (let i = 0; i <= 4; i++) { const x = i / 4 * cv.width; g.moveTo(x, 0), g.lineTo(x, cv.height); }
    g.stroke();
    g.strokeStyle = "#1fc8ee", g.beginPath();
    ks.forEach((f, i) => i ? g.lineTo(X(f.t), Y(f.v[0])) : g.moveTo(X(f.t), Y(f.v[0])));
    g.stroke();
    // playhead
    const pt = (rt.H / 1000 - t0) / span * cv.width;
    g.strokeStyle = "rgba(255,150,80,.9)", g.beginPath(), g.moveTo(pt, 0), g.lineTo(pt, cv.height), g.stroke();
    // kf points
    ks.forEach(f => {
      g.beginPath(), g.arc(X(f.t), Y(f.v[0]), 4, 0, 7), g.fillStyle = "#fff", g.fill();
    });
  };
  sel.addEventListener("change", draw);
  back.querySelector("#om-curve-presets").addEventListener("click", e => {
    const b = e.target.closest("button[data-e]");
    if (!b) return;
    omKfSetEasing(sel.value, b.dataset.e), draw();
  });
  back.querySelector("#om-curve-delkf").addEventListener("click", () => {
    omKfRemoveAt(sel.value), draw();
  });
  back.querySelector("#om-curve-close").addEventListener("click", () => back.remove());
  back.addEventListener("pointerdown", e => {
    if (e.target === back) back.remove();
  });
  draw();
}

  defineRtProp('omActProp', () => omActProp, v => { omActProp = v; });
  registerRt({ omEffectObjFromXml, omFxParamDef, omFxWriteChannel, omAddFxToLayer, omKeyableOf, omKfRefresh, omKfInsert, omKfRemoveAt, omKfSetEasing, omOpenCurve });
}
