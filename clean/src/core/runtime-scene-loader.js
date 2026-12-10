import { rt as _rt, registerRt, defineRtProp } from './runtime-shared.js';
import { res, update2 } from './geometry.js';

export function initRuntimeSceneLoader() {
function compute16(a) {
  let val3 = _rt.Y.get(a) || a,
    res5 = _rt.process11(val3);
  return !!res5 && _rt.build11(res5.name || val3, res5);
}
function render15(a, b) {
  if (!a || a.gain == null) return 1;
  let val3;
  try {
    val3 = res(a.gain, b);
  } catch {
    return 1;
  }
  let val4 = Array.isArray(val3) ? val3[0] : val3;
  return Number.isFinite(val4) ? Math.max(0, val4) : 1;
}
function obj22(a, b, c) {
  let arr2 = [];
  for (let n = 0; n <= 16; n++) {
    let val3 = n / 16;
    arr2.push([val3, render15(a, val3)]);
  }
  return {
    url: c,
    label: a.label || a.id || "layer audio",
    kind: "video",
    speed: a.speed || 1,
    inTimeMs: a.inTime || 0,
    layerStartMs: b + a.startTime,
    layerEndMs: b + a.endTime,
    offsetMs: _rt.lt,
    rate: _rt.Q,
    gainPoints: arr2
  };
}
function get16({
  intro: a,
  lines: a2,
  canPartial: a3
}) {
  let audioProblemDlg = document.getElementById("audioProblemDlg");
  if (!audioProblemDlg || typeof audioProblemDlg.showModal != "function") {
    let flag3 = true;
    try {
      flag3 = typeof confirm == "function" ? confirm(a + '\x0a\x0a' + a2.join('\x0a') + "\n\nLanjutkan ekspor TANPA audio?") : true;
    } catch {
      flag3 = true;
    }
    return Promise.resolve(flag3 ? "noaudio" : "cancel");
  }
  document.getElementById("audioProblemIntro").textContent = a, document.getElementById("audioProblemList").textContent = a2.join('\x0a');
  let audioProblemPartial = document.getElementById("audioProblemPartial");
  return audioProblemPartial.hidden = !a3, new Promise(a4 => {
    let flag3 = false,
      fn8 = a5 => {
        flag3 || (flag3 = true, audioProblemDlg.removeEventListener("close", fn9), audioProblemDlg.open && audioProblemDlg.close(), a4(a5));
      },
      fn9 = () => fn8("cancel");
    audioProblemDlg.addEventListener("close", fn9), audioProblemPartial.onclick = () => fn8("partial"), document.getElementById("audioProblemNoAudio").onclick = () => fn8("noaudio"), document.getElementById("audioProblemCancel").onclick = () => fn8("cancel"), audioProblemDlg.showModal();
  });
}
function update19() {
  if (!_rt.val) return null;
  let items3 = _rt.ref17(_rt.val, 0, []).map(({
      layer: a,
      offsetMs: a2
    }) => {
      if (_rt.apply9(a)) return null;
      let {
        url: res5
      } = _rt.obj19(a);
      return res5 ? obj22(a, a2, res5) : null;
    }).filter(Boolean),
    videoAudioMute = document.getElementById("videoAudioMute");
  if (videoAudioMute ? videoAudioMute.checked : true) for (let {
    layer: val3,
    offsetMs: val4,
    key: val5
  } of _rt.ref16(_rt.val, 0, [])) {
    if (!compute16(val5)) {
      _rt.handle9("[EXPORT][AUDIO] Lewati \"" + (val3.label || val3.id) + "\": slot media \"" + val5 + "\" belum berisi file video (terpasang: " + (_rt.Y.get(val5) || '-') + ').');
      continue;
    }
    let {
      url: res5
    } = _rt.handle11(val5);
    res5 && items3.push(obj22(val3, val4, res5));
  }
  return items3.length ? items3 : null;
}
function build17() {
  let val3 = _rt.val ? _rt.ref16(_rt.val, 0, []) : [];
  _rt.xt = val3;
  {
    let arr2 = [...new Set(val3.filter(a => !compute16(a.key)).map(a => a.key + " -> " + (_rt.Y.get(a.key) || '-')))];
    arr2.length && _rt.handle9("[AUDIO] PERHATIAN: " + arr2.length + " slot video belum berisi file video (diganti gambar contoh), jadi tidak ada suaranya. Tambahkan file mp4 aslinya di tab Media: " + arr2.join(" | "));
  }
  for (let val6 of _rt.xt) val6.el = _rt.compute15(val6.key);
  _rt.jo = [...new Set(val3.map(a => a.key))];
  let val4 = _rt.val ? _rt.ref17(_rt.val, 0, []) : [],
    val5 = val4.length > 0;
  if (_rt.bt = val3.length > 0, val5) {
    _rt.render18(), _rt.render8();
    let items3 = val4.map(({
      layer: a,
      offsetMs: a2
    }) => {
      let val6 = ((a2 + a.startTime) / 1000).toFixed(1) + '-' + ((a2 + a.endTime) / 1000).toFixed(1) + 's';
      return (a.label || a.id || "audio") + ' ' + val6;
    });
    items3.length && _rt.handle9("[AUDIO] Layer audio: " + items3.join(', '));
  } else _rt.get8(), _rt.bt && _rt.render18();
  if (_rt.bt) {
    let items3 = val3.map(({
      layer: a,
      offsetMs: a2
    }) => {
      let val6 = ((a2 + a.startTime) / 1000).toFixed(1) + '-' + ((a2 + a.endTime) / 1000).toFixed(1) + 's';
      return (a.label || a.id || a.fillVideo) + ' ' + val6 + (a.hidden ? " (audio-only)" : '');
    });
    _rt.handle9("[AUDIO] Layer video sumber suara: " + items3.join(', '));
  }
  return _rt.build16(), _rt.handle12({
    force: true
  }), _rt.bt;
}
async function handle21() {
  _rt.compute9(), await _rt.process17(), _rt.Te = [], _rt.Ie.clear(), _rt.handle9("[SCENE] \"" + _rt.val.title + '\x22 ' + _rt.val.width + 'x' + _rt.val.height + ' ' + (_rt.val.totalTime / 1000).toFixed(2) + "s @ " + _rt.val.fps + "fps"), _rt.update15(), _rt.handle9("[SCENE] " + _rt.val.layers.length + " layer, " + _rt.val.media.length + " media, " + _rt.val.audio.length + " audio, " + _rt.val.bookmarks.length + " bookmark"), _rt.Ba.textContent = _rt.val.title + " - " + _rt.val.layers.length + " layer - " + (_rt.val.totalTime / 1000).toFixed(1) + 's', _rt.val2.setScene(_rt.val), _rt.val2.setImages(_rt.get10());
  let arr2 = [..._rt.ref18(_rt.val, new Set())];
  _rt.handle9("[SCENE] " + arr2.length + " efek unik dipakai preset ini"), _rt.compute7('fx', "Menyiapkan efek shader…");
  try {
    let n = 0;
    await _rt.val2.loadEffectLibrary(arr2, async a => {
      let val3 = await _rt.get15(a);
      return n++, _rt.render6('fx', "Menyiapkan efek shader…", n + '/' + arr2.length + ' ' + String(a).split('.').pop()), val3;
    });
  } finally {
    _rt.apply7('fx');
  }
  let arr3 = [..._rt.ref19(_rt.val, new Set())];
  if (arr3.length) {
    _rt.compute7("shape", "Menyiapkan bentuk bawaan…");
    try {
      let n = 0;
      await _rt.val2.loadShapeLibrary(arr3, async a => {
        let val3 = await _rt.res3(a);
        return n++, _rt.render6("shape", "Menyiapkan bentuk bawaan…", n + '/' + arr3.length + ' ' + a), val3;
      });
    } finally {
      _rt.apply7("shape");
    }
  }
  if (_rt.compute10(), _rt.bind2(), bind8(), _rt.Tn) {
    _rt.handle29(false), _rt.ot = -1, _rt.bind16();
    let sTitle = document.getElementById("sTitle");
    sTitle && (sTitle.textContent = _rt.val.title || "Preset");
  }
  _rt.yt = null, _rt.build13(), build17(), _rt.update18(), _rt.Ai = false;
  let res5 = _rt.apply17();
  res5.length && _rt.updateClock(res5), _rt.Ee.max = String(Math.round(_rt.val.totalTime)), _rt.H > _rt.val.totalTime && (_rt.H = 0), _rt.Ee.value = String(Math.round(_rt.H)), _rt.update8(_rt.Ee), _rt.os = false, _rt.getPos(), await _rt.val2.prepareMedia(Math.min(_rt.H, _rt.val.totalTime)), _rt.val2.renderAt(Math.min(_rt.H, _rt.val.totalTime)), _rt.getPos(), _rt.Mi.textContent = _rt.val2.workWidth + 'x' + _rt.val2.workHeight + " (canvas " + _rt.re.width + 'x' + _rt.re.height + ')', _rt.si.value = "auto", _rt.V = true, _rt.process16(), typeof _rt.get21 == "function" && _rt.get21();
}
var bi = '',
  ft = '',
  wn = '';
function process19(a) {
  let arr2 = [];
  bi && arr2.push("preset: " + bi), ft && arr2.push("audio: " + ft), wn && arr2.push("foto: " + wn), _rt.val && arr2.push(_rt.val.layers.length + " layer, " + (_rt.val.totalTime / 1000).toFixed(1) + "s, " + _rt.val.width + 'x' + _rt.val.height), a && arr2.push(a), _rt.Dc.textContent = arr2.join('\x0a') || "pilih file .xml (boleh 2: preset + grup), audio (mp4 boleh), dan foto sendiri";
}
function compute17(a, b, c) {
  let replace = String(b).replace(/["<>]/g, '');
  return "<scene " + ("width=\"" + c.width + "\" height=\"" + c.height + "\" totalTime=\"" + c.totalTime + "\" fps=\"" + c.fps + "\" bgcolor=\"#00000000\" title=\"" + replace + '\x22') + '>' + a + "</scene>";
}
async function render16(a, b) {
  let arr2 = [];
  _rt.compute7("scene", "Menyusun scene…");
  try {
    await _rt.Cn();
    let val3,
      str = '';
    if (a >= 0 && _rt.Je[a]) {
      let val4 = _rt.Je[a];
      str = val4.name, val3 = update2(val4.text, val4.name), val3.title || (val3.title = val4.name.replace(/\.xml$/i, ''));
    } else {
      if (_rt.Bt >= 0 && _rt.Je[_rt.Bt]) {
        let val4 = _rt.Je[_rt.Bt];
        str = val4.name, val3 = update2(val4.text, val4.name), val3.title || (val3.title = val4.name.replace(/\.xml$/i, ''));
      } else str = _rt.Kt, val3 = update2(_rt.pi, _rt.Kt);
    }
    let n = 0;
    for (let val4 of _rt.Ha) if (val4.name !== str) try {
      let res5 = update2(compute17(val4.text, val4.name, val3), val4.name);
      val3.layers.push(...res5.layers);
      for (let val5 of res5.media) val3.media.some(a2 => a2.uri === val5.uri) || val3.media.push(val5);
      n += res5.layers.length;
    } catch (val5) {
      arr2.push(val4.name + ': ' + val5.message);
    }
    return _rt.handle24(false), _rt.val = val3, _rt.Bt = a >= 0 ? a : _rt.Bt, _rt.Y.clear(), _rt.fe.clear(), (typeof _rt.omUploads !== "undefined" && _rt.omUploads && _rt.omUploads.length && typeof _rt.omRestoreMediaUploads === "function" && _rt.omRestoreMediaUploads(_rt.omUploads)), _rt.H = 0, _rt.build19(0), await handle21(), _rt.D && !_rt.qe && _rt.process10(), _rt.val2 && _rt.val2.renderAt(0), _rt.V = true, bi = '' + str + (_rt.Je.length > 1 ? " + " + (_rt.Je.length - 1) + " xml lain" : '') + (n ? " + " + n + " layer grup" : ''), process19(arr2.concat(b || []).join('\x0a')), _rt.handle9("[IMPORT] \"" + _rt.val.title + "\" dimuat: " + _rt.val.layers.length + " layer, " + _rt.val.media.length + " media, " + _rt.val.audio.length + " audio."), true;
  } catch (val3) {
    return process19("gagal memuat: " + val3.message), _rt.handle9("[IMPORT] Gagal: " + val3.message), _rt.get7("Gagal menyusun scene: " + val3.message), false;
  } finally {
    _rt.apply7("scene");
  }
}
async function apply18(a) {
  let arr2 = [...a];
  if (!arr2.length) return;
  _rt.compute7("read", "Membaca file XML…");
  let arr3 = [],
    arr4 = [],
    arr5 = [];
  try {
    await _rt.Cn();
    let n = 0;
    for (let val5 of arr2) {
      _rt.render6("read", "Membaca file XML…", ++n + '/' + arr2.length + ' ' + val5.name);
      let str = '';
      try {
        str = await val5.text();
      } catch (val6) {
        arr5.push(val5.name + ': ' + val6.message);
        continue;
      }
      /<scene[\s>]/.test(str) ? arr3.push({
        name: val5.name,
        text: str
      }) : arr4.push({
        name: val5.name,
        text: str
      });
    }
  } finally {
    _rt.apply7("read");
  }
  if (!arr3.length && !arr4.length) {
    process19(arr5.join('\x0a') || "tidak ada XML yang bisa dibaca");
    return;
  }
  _rt.Je = arr3, _rt.Ha = arr4, _rt.Ut.innerHTML = '', arr3.forEach((a2, b) => {
    let optionEl = document.createElement("option");
    optionEl.value = String(b), optionEl.textContent = a2.name, _rt.Ut.appendChild(optionEl);
  }), _rt.No.style.display = arr3.length > 1 ? '' : "none";
  let val3 = -1,
    val4 = -1;
  arr3.forEach((a2, b) => {
    let val5 = (a2.text.match(/<shape /g) || []).length;
    val5 > val4 && (val4 = val5, val3 = b);
  }), val3 >= 0 && (_rt.Ut.value = String(val3)), _rt.handle9("[IMPORT] " + arr3.length + " preset + " + arr4.length + " grup XML dibaca."), await render16(val3, arr5);
}
async function get17(a) {
  let arr2 = [...a];
  if (arr2.length) {
    _rt.compute7("photo", "Menambah media ke galeri…"), await _rt.Cn();
    try {
      let arr3 = [],
        n = 0;
      for (let val3 of arr2) {
        if (n++, /^audio\//.test(val3.type) || /\.(mp3|wav|m4a|aac|ogg)$/i.test(val3.name)) {
          handle22(val3);
          continue;
        }
        let val4 = /^video\//.test(val3.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(val3.name),
          val5 = val3.name || "media-" + n;
        for (; _rt.Et.has(val5) || _rt.Pe.has(val5);) val5 = n + '-' + val5;
        let obj23 = {
          name: val5,
          src: URL.createObjectURL(val3),
          isVideo: val4
        };
        arr3.push(obj23), _rt.Et.set(val5, obj23), _rt.Xt.push(obj23.src);
      }
      arr3.length && (_rt.get9(_rt.ce.concat(arr3)), wn = _rt.ce.length + " media tersedia (+" + arr3.length + " baru: " + arr3.map(a2 => a2.name).join(', ') + ')', process19(), _rt.compute10(), bind8(), _rt.handle9("[IMPORT] " + arr3.length + " media ditambahkan (total " + _rt.ce.length + " media di Galeri)."));
    } finally {
      _rt.apply7("photo");
    }
  }
}
async function update20(a, b) {
  let val3 = a.src;
  a.src = URL.createObjectURL(b), a.isVideo = /^video\//.test(b.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(b.name), val3.startsWith("blob:") && (URL.revokeObjectURL(val3), _rt.Xt = _rt.Xt.filter(a2 => a2 !== val3)), _rt.Xt.push(a.src), _rt.at.delete(val3), await _rt.update9("media:replace", "Memuat " + a.name + '…', async () => {
    await _rt.apply11(a.name), _rt.val2.setImages(_rt.get10()), _rt.V = true, bind8(), _rt.compute10();
  }), wn = _rt.ce.length + " media tersedia (terakhir diganti: " + a.name + ')', process19(), _rt.handle9("[IMPORT] Media \"" + a.name + "\" diganti manual.");
}
function bind8() {
  if (!_rt.ni) return;
  _rt.ni.innerHTML = '';
  let galleryCount = document.getElementById("galleryCount"),
    items3 = _rt.Pe.list().filter(a => a.kind && !a.isAudio && !_rt.ce.some(a2 => a2.name === a.name)),
    arr2 = [..._rt.ce.map(a => ({
      ref: a,
      local: true
    })), ...items3.map(a => ({
      ref: a,
      local: false
    }))];
  if (galleryCount && (galleryCount.textContent = arr2.length ? arr2.length + " file" : ''), !arr2.length) {
    _rt.ni.innerHTML = "<div class=\"empty\" style=\"grid-column:1/-1\">Belum ada media. Ketuk tombol di atas untuk menambah foto atau video.</div>";
    return;
  }
  let set = new Set(_rt.Y.values());
  for (let {
    ref: val3,
    local: val4
  } of arr2) {
    let divEl = document.createElement("div");
    divEl.className = "g-item";
    let res5 = _rt.build11(val3.name, val3);
    divEl.appendChild(_rt.handle14(val3.name, "g-thumb"));
    let divEl2 = document.createElement("div");
    divEl2.className = "g-badges", res5 && (divEl2.innerHTML += "<span class=\"badge video\">Video</span>"), val4 || (divEl2.innerHTML += "<span class=\"badge\">Link</span>"), set.has(val3.name) && (divEl2.innerHTML += "<span class=\"badge used\">Dipakai</span>"), divEl2.children.length && divEl.appendChild(divEl2);
    let divEl3 = document.createElement("div");
    if (divEl3.className = "g-meta", divEl3.textContent = val3.name, divEl3.title = val3.name, divEl.appendChild(divEl3), val4) {
      let divEl4 = document.createElement("div");
      divEl4.className = "g-actions";
      let labelEl = document.createElement("label");
      labelEl.className = "btn sm", labelEl.innerHTML = _rt.ut.upload + "<span>Perbarui file</span>";
      let inputEl = document.createElement("input");
      inputEl.type = "file", inputEl.accept = "image/*,video/*", inputEl.hidden = true, inputEl.addEventListener("change", async a => {
        let val5 = a.target.files[0];
        a.target.value = '', val5 && (await update20(val3, val5).catch(a2 => _rt.handle9("[IMPORT] Gagal ganti media: " + a2.message)));
      }), labelEl.appendChild(inputEl), divEl4.appendChild(labelEl), divEl.appendChild(divEl4);
    }
    _rt.ni.appendChild(divEl);
  }
}
function handle22(a) {
  if (!a) return;
  let url = URL.createObjectURL(a);
  _rt.zt && URL.revokeObjectURL(_rt.zt), _rt.zt = url, ft = '' + a.name + (/^video\//.test(a.type) ? " (audio dari video)" : ''), _rt.ye.has(a.name) || (_rt.Me.push({
    name: a.name,
    src: url
  }), _rt.ye.set(a.name, url));
  let val3 = _rt.val ? _rt.ref17(_rt.val, 0, [])[0] : null;
  _rt.fe.set(val3 ? val3.layer.id || "audio-0" : "main-audio", a.name), val3 || _rt.ee.length ? (_rt.render8(), _rt.handle12({
    force: true
  })) : _rt.bind9(url, ft), _rt.bind2(), process19(), _rt.handle9("[IMPORT] Audio ditambahkan: " + a.name + ' (' + (a.type || "tipe tidak dikenal") + ').');
}
async function process20() {
  _rt.compute7("reset", "Kembali ke preset contoh…"), await _rt.Cn();
  try {
    _rt.handle24(false), _rt.Je = [], _rt.Ha = [], _rt.handle13(), _rt.Ut.innerHTML = '', _rt.No.style.display = "none", _rt.Bt = -1, bi = '', ft = '', wn = '';
    for (let val3 of _rt.Xt) URL.revokeObjectURL(val3);
    _rt.Xt = [], _rt.zt && (URL.revokeObjectURL(_rt.zt), _rt.zt = null), await _rt.build15(), _rt.Y.clear(), _rt.fe.clear(), _rt.val = update2(_rt.pi, _rt.Kt), await handle21(), _rt.bind9(_rt.co, _rt.co.split('/').pop()), bind8(), process19(), _rt.handle9("[IMPORT] Kembali ke preset contoh (foto + audio bawaan).");
  } finally {
    _rt.apply7("reset");
  }
}
async function ref21(a, b, c = null) {
  let params = new URLSearchParams(c || {});
  params.set("url", b);
  let val3 = await fetch(a + '?' + params.toString()),
    val4 = null;
  try {
    val4 = await val3.json();
  } catch {}
  if (!val3.ok) throw new Error(val4 && (val4.error || val4.message) || "HTTP " + val3.status);
  if (!val4) throw new Error("Respons server kosong atau bukan JSON");
  return val4;
}
async function render17() {
  let trim = _rt._o.value.trim();
  if (!trim) {
    _rt.Zn.textContent = "isi URL TikTok dulu";
    return;
  }
  _rt.va.disabled = true, _rt.Zn.textContent = "mengambil...";
  try {
    let val3 = (await ref21("/api/tiktok", trim)).media;
    _rt.Zn.textContent = val3, ft = "TikTok: " + trim, _rt.bind9(val3, "TikTok " + trim.split('/').pop()), process19(), _rt.handle9("[URL] Media TikTok didapat: " + val3);
  } catch (val3) {
    _rt.Zn.textContent = "gagal: " + val3.message, _rt.handle9("[URL] TikTok gagal: " + val3.message);
  } finally {
    _rt.va.disabled = false;
  }
}
async function apply19(a = null, directUrl = null) {
  let trim = directUrl ? directUrl.trim() : (_rt.xa ? _rt.xa.value.trim() : "");
  if (!trim) {
    if (_rt.Jn) _rt.Jn.textContent = "isi link Alight Motion dulu";
    throw new Error("Link Alight Motion kosong");
  }
  if (_rt.wa) _rt.wa.disabled = true;
  if (_rt.Jn) _rt.Jn.textContent = "mengambil XML + media...";
  _rt.compute7("xml", "Mengambil XML + media dari link share…");
  try {
    let val3 = await ref21("/api/project-xml", trim, a ? {
        project: a
      } : null);
    if (!val3 || !val3.xml) {
      throw new Error((val3 && val3.error) || "Format respon proyek tidak valid");
    }
    let val4 = val3.xml;
    _rt.render6("xml", "Mendaftarkan media package…", (val3.media || []).length + " file");
    let res5 = _rt.build10(val3.media);
    Array.isArray(val3.projects) && val3.projects.length > 1 ? (_rt.nt.innerHTML = '', val3.projects.forEach(a2 => {
      let optionEl = document.createElement("option");
      optionEl.value = a2.name, optionEl.textContent = a2.title || a2.name, a2.name === val3.xmlName && (optionEl.selected = true), _rt.nt.appendChild(optionEl);
    }), _rt.fo && (_rt.fo.style.display = '')) : (_rt.fo && (_rt.fo.style.display = "none")), _rt.Jn && (_rt.Jn.textContent = "XML " + val3.xmlName + ' (' + val4.length.toLocaleString("id-ID") + " karakter) + " + res5 + " media"), _rt.handle9("[URL] XML \"" + val3.xmlName + "\" dari link Alight Motion didapat (" + val4.length + " karakter, " + res5 + " media)."), await apply18([new File([val4], val3.xmlName || "alight-url.xml", {
      type: "application/xml"
    })]);
  } catch (val3) {
    if (_rt.Jn) _rt.Jn.textContent = "gagal: " + val3.message;
    _rt.handle9("[URL] Alight Motion gagal: " + val3.message);
    _rt.get7("Gagal mengambil link Alight Motion: " + val3.message);
    throw val3;
  } finally {
    if (_rt.wa) _rt.wa.disabled = false;
    _rt.apply7("xml");
  }
}
async function get18(directUrl = null) {
  let trim = directUrl ? directUrl.trim() : (_rt.Do ? _rt.Do.value.trim() : "");
  if (!trim) {
    if (_rt.ei) _rt.ei.textContent = "isi link Google Drive dulu";
    throw new Error("Link Google Drive kosong");
  }
  if (_rt.Ma) _rt.Ma.disabled = true;
  if (_rt.ei) _rt.ei.textContent = "mengambil XML dari Drive...";
  _rt.compute7("xml", "Mengambil XML dari Google Drive…");
  try {
    let val3 = await ref21("/api/drive-xml", trim);
    if (!val3 || !val3.xml) {
      throw new Error((val3 && val3.error) || "Gagal mengambil XML dari Google Drive");
    }
    let val4 = val3.xml;
    if (_rt.ei) _rt.ei.textContent = "XML " + val3.name + ' (' + val4.length.toLocaleString("id-ID") + " karakter)";
    _rt.handle9("[DRIVE] XML \"" + val3.name + "\" dari Google Drive didapat (" + val4.length + " karakter).");
    await apply18([new File([val4], val3.name || "drive.xml", {
      type: "application/xml"
    })]);
  } catch (val3) {
    if (_rt.ei) _rt.ei.textContent = "gagal: " + val3.message;
    _rt.handle9("[DRIVE] gagal: " + val3.message);
    _rt.get7("Gagal mengambil XML dari Google Drive: " + val3.message);
    throw val3;
  } finally {
    if (_rt.Ma) _rt.Ma.disabled = false;
    _rt.apply7("xml");
  }
}
function update21(a) {
  let res5 = String(a || ''),
    match = res5.match(/filename\*=UTF-8''([^;]+)/i),
    match2 = res5.match(/filename="?([^";]+)"?/i),
    val3 = match ? match[1] : match2 ? match2[1] : '';
  if (!val3) return '';
  try {
    return decodeURIComponent(val3).trim();
  } catch {
    return val3.trim();
  }
}
async function build18() {
  let trim = _rt.Na.value.trim();
  if (!trim) {
    _rt.ti.textContent = "isi link Google Drive dulu";
    return;
  }
  _rt.Ta.disabled = true, _rt.ti.textContent = "mengambil audio dari Drive...";
  try {
    let params = new URLSearchParams(trim ? {
        url: trim,
        kind: "audio",
        start: '0',
        end: '0'
      } : {}),
      val3 = await fetch("/api/drive-media?" + params.toString());
    if (!val3.ok) {
      let val6 = "HTTP " + val3.status;
      try {
        val6 = (await val3.json()).error || val6;
      } catch {}
      throw new Error(val6);
    }
    let val4 = update21(val3.headers.get("content-disposition")) || "audio dari Drive",
      val5 = "/api/drive-media?url=" + encodeURIComponent(trim) + "&kind=audio";
    _rt.ye.has(val4) || _rt.Me.push({
      name: val4,
      src: val5
    }), _rt.ye.set(val4, val5), _rt.fe.set(_rt.val && _rt.val.audio && _rt.val.audio[0] ? _rt.val.audio[0].id || "audio-0" : "main-audio", val4), ft = val4 + " (Google Drive)", _rt.ti.textContent = "audio " + val4 + " siap dimuat", _rt.handle9("[DRIVE] Audio \"" + val4 + "\" dari Google Drive dipakai sebagai track project."), _rt.bind9(val5, ft), _rt.bind2(), process19();
  } catch (val3) {
    _rt.ti.textContent = "gagal: " + val3.message, _rt.handle9("[DRIVE] audio gagal: " + val3.message), _rt.get7("Gagal mengambil audio dari Google Drive: " + val3.message);
  } finally {
    _rt.Ta.disabled = false;
  }
}
function handle23() {
  if (_rt.bt) {
    let join3 = _rt.jo.join(', ');
    return "audio: dari layer video" + (join3 ? ' (' + join3 + ')' : '') + " - Putar";
  }
  if (_rt.ee.length) {
    let val5 = _rt.ee.filter(a => !a.broken && !a.el.paused).length,
      val6 = _rt.ee.filter(a => a.broken).length,
      val7 = _rt.Q === 1 ? '' : " @ " + _rt.Q.toFixed(3) + 'x';
    return "audio: " + _rt.ee.length + " layer (" + val5 + " main" + (val6 ? ', ' + val6 + " gagal" : '') + ')' + val7 + (_rt.flag2 ? " - " + (_rt.H / 1000).toFixed(2) + 's' : " - siap");
  }
  if (!_rt.D) return "audio: belum dibuat";
  if (_rt.qe) return "audio: GAGAL dimuat" + (_rt.D.error ? " (kode " + _rt.D.error.code + ')' : '') + " - timeline jalan tanpa suara";
  let val3 = _rt.Q === 1 ? '' : " @ " + _rt.Q.toFixed(3) + 'x',
    val4 = Number.isFinite(_rt.D.duration) ? " / " + _rt.D.duration.toFixed(2) + 's' : '';
  return _rt.D.paused ? "audio: siap" + val4 + " (readyState " + _rt.D.readyState + ')' + val3 + " - tekan Putar" : "audio: main @ " + _rt.D.currentTime.toFixed(2) + 's' + val4 + " (readyState " + _rt.D.readyState + ')' + val3;
}
function process21(a) {
  let trim = String(a || '').trim();
  if (!trim) return '';
  if (_rt.ye.has(trim)) return _rt.ye.get(trim);
  let res5 = _rt.process11(trim);
  if (res5) {
    let val3 = res5.src || res5.url;
    return _rt.ye.has(res5.name) || (_rt.Me.push({
      name: res5.name,
      src: val3
    }), _rt.ye.set(res5.name, val3)), val3;
  }
  if (/^(blob:|data:|https?:|\.\/|\/)/i.test(trim)) return trim;
  return /^[a-z][a-z0-9+.-]*:/i.test(trim) ? '' : _rt.Sn + encodeURIComponent(trim);
}

  registerRt({ render15, get16, update19, handle21, process19, render16, apply18, get17, bind8, handle22, process20, render17, apply19, get18, build18, handle23, process21 });
}
