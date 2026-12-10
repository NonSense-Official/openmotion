"use strict";

// Peladen MotionCraft: menyajikan berkas aplikasi, menyimpan proyek
// pengguna di folder storage, dan menjembatani pengambilan XML dari tautan.

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const path = require("node:path");

const APP_DIR = __dirname;
const STORE_DIR = process.env.MC_STORAGE || path.join(APP_DIR, "storage");
const PROJECTS = path.join(STORE_DIR, "projects");
const PORT = Number(process.env.MC_PORT) || 3000;
const SEHARI = 24 * 60 * 60 * 1000;
const MB = 1024 * 1024;

const JENIS_BERKAS = new Map(Object.entries({
  ".css": "text/css", ".gif": "image/gif", ".html": "text/html",
  ".jpeg": "image/jpeg", ".jpg": "image/jpeg", ".js": "text/javascript",
  ".json": "application/json", ".m4a": "audio/mp4", ".mov": "video/quicktime",
  ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".png": "image/png",
  ".svg": "image/svg+xml", ".wav": "audio/wav", ".webm": "video/webm",
  ".webp": "image/webp", ".xml": "application/xml",
}));

fs.mkdirSync(PROJECTS, { recursive: true });
process.on("uncaughtException", (e) => console.error("[galat tak tertangkap]", e?.message));
process.on("unhandledRejection", (e) => console.error("[janji gagal]", e?.message));

const folderProyek = (id) => path.join(PROJECTS, id);
const berkasMeta = (id) => path.join(folderProyek(id), "meta.json");
const berkasScene = (id) => path.join(folderProyek(id), "scene.xml");
const idSah = (id) => /^[A-Za-z0-9_-]{16,64}$/.test(id || "");
const namaAman = (nama) => String(nama || "").replace(/[\\/:*?"<>|]/g, "_").slice(0, 180);
const sidik = (teks) => crypto.createHash("sha256").update(String(teks)).digest("hex");

function buatId(panjang = 22) {
  const huruf = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return [...crypto.randomBytes(panjang)].map((b) => huruf[b % huruf.length]).join("");
}

function bacaMeta(id) {
  try { return JSON.parse(fs.readFileSync(berkasMeta(id), "utf8")); }
  catch { return null; }
}

function simpanMeta(id, meta) {
  fs.mkdirSync(folderProyek(id), { recursive: true });
  fs.writeFileSync(berkasMeta(id), JSON.stringify(meta));
}

function sentuhMeta(id) {
  const meta = bacaMeta(id);
  if (meta) { meta.lastSeen = Date.now(); simpanMeta(id, meta); }
}

function pemilikDariKuki(req) {
  for (const potong of String(req.headers.cookie || "").split(";")) {
    const isi = potong.trim();
    if (!isi.startsWith("mc_uid=")) continue;
    const nilai = decodeURIComponent(isi.slice("mc_uid=".length));
    if (/^[A-Za-z0-9_-]{10,64}$/.test(nilai)) return nilai;
  }
  return "u" + buatId(20);
}

function bacaBadan(req, batas = 200 * MB) {
  return new Promise((selesai, gagal) => {
    const potongan = [];
    let ukuran = 0;
    req.on("data", (potong) => {
      ukuran += potong.length;
      if (ukuran > batas) { gagal(new Error("body too large")); req.destroy(); return; }
      potongan.push(potong);
    });
    req.on("end", () => selesai(Buffer.concat(potongan)));
    req.on("error", gagal);
  });
}

async function bacaJson(req, batas) {
  return JSON.parse((await bacaBadan(req, batas)).toString("utf8"));
}

function kirimJson(res, kode, isi) {
  res.writeHead(kode, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(isi));
  return true;
}

function kirimBerkas(res, letak, jenis, tembolok = "no-store", kepalaLain = {}) {
  res.writeHead(200, { "Content-Type": jenis, "Cache-Control": tembolok, ...kepalaLain });
  fs.createReadStream(letak).pipe(res);
  return true;
}

// Proyek yang tidak disentuh lebih dari sehari dibuang, diperiksa tiap jam.
function bersihkanProyekLama() {
  let terbuang = 0;
  let daftar = [];
  try { daftar = fs.readdirSync(PROJECTS); } catch { return 0; }
  for (const id of daftar) {
    const meta = bacaMeta(id);
    const terakhir = meta?.lastSeen || meta?.createdAt || 0;
    if (Date.now() - terakhir <= SEHARI) continue;
    try { fs.rmSync(folderProyek(id), { recursive: true, force: true }); terbuang++; }
    catch { /* folder yang terkunci dibiarkan untuk pemeriksaan berikutnya */ }
  }
  if (terbuang) console.log(`[storage] ${terbuang} proyek kedaluwarsa dibuang`);
  return terbuang;
}
bersihkanProyekLama();
setInterval(bersihkanProyekLama, 60 * 60 * 1000).unref();

let indeksEfek = null;
function muatIndeksEfek() {
  if (!indeksEfek) {
    try { indeksEfek = JSON.parse(fs.readFileSync(path.join(APP_DIR, "effect-index.json"), "utf8")); }
    catch { indeksEfek = {}; }
  }
  return indeksEfek;
}

function ambilTeks(alamat, lompatan = 0) {
  if (lompatan > 5) return Promise.reject(new Error("Too many redirects"));
  return new Promise((selesai, gagal) => {
    const pengirim = alamat.startsWith("https:") ? https : http;
    const permintaan = pengirim.get(alamat, { headers: { "User-Agent": "MotionCraft/1.0" } }, (jawaban) => {
      const tujuan = jawaban.headers.location;
      if (jawaban.statusCode >= 300 && jawaban.statusCode < 400 && tujuan) {
        jawaban.resume();
        selesai(ambilTeks(new URL(tujuan, alamat).toString(), lompatan + 1));
        return;
      }
      let isi = "";
      jawaban.on("data", (potong) => { isi += potong; });
      jawaban.on("end", () => selesai(isi));
    });
    permintaan.on("error", gagal);
    permintaan.setTimeout(30000, () => {
      permintaan.destroy();
      gagal(new Error("Request timeout while fetching XML"));
    });
  });
}

const tampakScene = (teks) => /<scene[\s>]|<element[\s>]/i.test(teks);

// Tautan proyek diterima dalam tiga bentuk: proyek lokal /proyek/<id>,
// berkas Google Drive, dan alamat XML langsung.
async function xmlDariTautan(alamat) {
  if (!alamat) throw new Error("URL cannot be empty");
  const tautan = alamat.trim();

  const lokal = tautan.match(/\/proyek\/([A-Za-z0-9_-]{16,64})/);
  if (lokal && idSah(lokal[1])) {
    if (!fs.existsSync(berkasScene(lokal[1]))) throw new Error("Local project not found");
    return { xml: fs.readFileSync(berkasScene(lokal[1]), "utf8"), xmlName: `${lokal[1]}.xml`, media: [] };
  }

  const drive = tautan.match(/(?:\/file\/d\/|id=|\/open\?id=)([a-zA-Z0-9_-]{25,})/);
  if (drive) {
    const xml = await ambilTeks(`https://docs.google.com/uc?export=download&id=${drive[1]}`);
    if (!tampakScene(xml)) throw new Error("Google Drive file is not a valid MotionCraft XML scene");
    return { xml, xmlName: `drive-${drive[1]}.xml`, media: [] };
  }

  if (!/^https?:\/\//i.test(tautan)) {
    throw new Error("Unsupported project link format; provide a direct XML URL or local project URL");
  }
  const teks = await ambilTeks(tautan);
  if (!tampakScene(teks)) throw new Error("Target URL did not return a valid MotionCraft XML scene");
  let nama = "preset.xml";
  try { nama = path.basename(new URL(tautan).pathname) || nama; } catch { /* nama bawaan dipakai */ }
  return { xml: teks, xmlName: nama, media: [] };
}

function sandiCocok(meta, sandi) {
  return sidik((meta.passwordSalt || "") + String(sandi || "")) === meta.passwordHash;
}

function ringkasProyek(id, meta) {
  let { width, height, fps } = meta;
  if (!width || !height) {
    try {
      const xml = fs.readFileSync(berkasScene(id), "utf8");
      width = Number(xml.match(/width="(\d+)"/)?.[1]) || width;
      height = Number(xml.match(/height="(\d+)"/)?.[1]) || height;
      fps = Number(xml.match(/fps="(\d+)"/)?.[1]) || fps;
    } catch { /* ukuran bawaan di bawah dipakai */ }
  }
  return {
    id, name: meta.name || "Untitled Project",
    lastSeen: meta.lastSeen || 0, updatedAt: meta.updatedAt || 0,
    hasPassword: Boolean(meta.passwordHash),
    width: width || 720, height: height || 1280, fps: fps || 30,
    thumb: meta.thumb || null,
  };
}

async function simpanProyek(req, res, uid, idDiminta) {
  try {
    const isi = await bacaJson(req, 60 * MB);
    const id = idDiminta || (idSah(isi.id) ? isi.id : buatId(22));
    const meta = bacaMeta(id) || { createdAt: Date.now(), owner: uid };
    if (idDiminta && meta.passwordHash && meta.owner !== uid
        && !sandiCocok(meta, req.headers["x-mc-pass"] || isi.password)) {
      return kirimJson(res, 403, { error: "forbidden" });
    }
    meta.name = String(isi.name || meta.name || "Untitled Project").slice(0, 200);
    if (idDiminta) {
      if (isi.width) meta.width = Number(isi.width);
      if (isi.height) meta.height = Number(isi.height);
      if (isi.fps) meta.fps = Number(isi.fps);
    } else {
      meta.width = Number(isi.width) || 720;
      meta.height = Number(isi.height) || 1280;
      meta.fps = Number(isi.fps) || 30;
    }
    if (typeof isi.thumb === "string") meta.thumb = isi.thumb.slice(0, 300000);
    if (idDiminta && typeof isi.password === "string" && isi.password) {
      meta.passwordSalt = meta.passwordSalt || buatId(12);
      meta.passwordHash = sidik(meta.passwordSalt + isi.password);
    }
    if (idDiminta && Array.isArray(isi.uploads)) meta.uploads = isi.uploads.slice(0, 500);
    meta.lastSeen = Date.now();
    meta.updatedAt = Date.now();
    fs.mkdirSync(folderProyek(id), { recursive: true });
    if (idDiminta || isi.xml) fs.writeFileSync(berkasScene(id), String(isi.xml || ""));
    simpanMeta(id, meta);
    return kirimJson(res, 200, { ok: true, id, updatedAt: meta.updatedAt });
  } catch (e) {
    if (idDiminta && e instanceof SyntaxError) return kirimJson(res, 400, { error: "invalid_json" });
    return kirimJson(res, 500, { error: "save_failed", message: e.message });
  }
}

async function tanganiProyek(req, res, alamat, query, uid) {
  if (alamat === "/api/projects") {
    if (req.method === "POST") return simpanProyek(req, res, uid, null);
    let daftar = [];
    try { daftar = fs.readdirSync(PROJECTS); } catch { /* belum ada proyek */ }
    const proyek = [];
    for (const id of daftar) {
      const meta = bacaMeta(id);
      if (!meta) continue;
      if (process.env.MC_MULTIUSER && meta.owner && meta.owner !== uid) continue;
      proyek.push(ringkasProyek(id, meta));
    }
    proyek.sort((a, b) => b.lastSeen - a.lastSeen);
    return kirimJson(res, 200, { uid, projects: proyek });
  }

  const bagian = alamat.split("/").filter(Boolean);
  if (bagian[0] === "api" && bagian[1] === "project" && idSah(bagian[2])) {
    const id = bagian[2];
    const sisa = bagian.slice(3).join("/");
    const meta = bacaMeta(id);

    if (req.method === "GET" && sisa === "") {
      if (!meta) return kirimJson(res, 404, { error: "not_found" });
      return kirimJson(res, 200, {
        id, name: meta.name || "Untitled Project",
        hasPassword: Boolean(meta.passwordHash), owner: meta.owner === uid,
        updatedAt: meta.updatedAt || 0, uploads: meta.uploads || [],
      });
    }
    if (req.method === "GET" && sisa === "scene") {
      if (!meta) return kirimJson(res, 404, { error: "not_found" });
      if (meta.passwordHash && !sandiCocok(meta, req.headers["x-mc-pass"])) {
        return kirimJson(res, 401, { error: "need_password" });
      }
      sentuhMeta(id);
      if (!fs.existsSync(berkasScene(id))) return kirimJson(res, 404, { error: "scene_missing" });
      return kirimBerkas(res, berkasScene(id), "application/xml");
    }
    if (req.method === "POST" && sisa === "unlock") {
      if (!meta) return kirimJson(res, 404, { error: "not_found" });
      try {
        const isi = JSON.parse((await bacaBadan(req, 64 * 1024)).toString("utf8") || "{}");
        const cocok = sandiCocok(meta, isi.password);
        if (cocok) sentuhMeta(id);
        return kirimJson(res, cocok ? 200 : 403, cocok ? { ok: true } : { error: "wrong_password" });
      } catch { return kirimJson(res, 400, { error: "bad_request" }); }
    }
    if (req.method === "POST" && sisa === "") return simpanProyek(req, res, uid, id);
    if (req.method === "DELETE" && sisa === "") {
      try {
        fs.rmSync(folderProyek(id), { recursive: true, force: true });
        return kirimJson(res, 200, { ok: true, id });
      } catch (e) { return kirimJson(res, 500, { error: "delete_failed", message: e.message }); }
    }
    if (req.method === "POST" && sisa === "upload") {
      if (!meta) return kirimJson(res, 404, { error: "not_found" });
      try {
        const nama = namaAman(query.get("name") || "upload.dat");
        const isi = await bacaBadan(req, 200 * MB);
        const folder = path.join(folderProyek(id), "uploads");
        fs.mkdirSync(folder, { recursive: true });
        fs.writeFileSync(path.join(folder, nama), isi);
        meta.lastSeen = Date.now();
        simpanMeta(id, meta);
        return kirimJson(res, 200, { ok: true, url: `/uploads/${id}/${encodeURIComponent(nama)}`, name: nama });
      } catch (e) { return kirimJson(res, 500, { error: "upload_failed", message: e.message }); }
    }
    return false;
  }

  if (alamat.startsWith("/uploads/") && req.method === "GET") {
    const id = bagian[1];
    const nama = bagian.slice(2).join("/");
    if (!idSah(id) || !nama) return kirimJson(res, 404, { error: "not_found" });
    const akar = path.join(folderProyek(id), "uploads");
    const letak = path.join(akar, path.basename(nama));
    if (!letak.startsWith(akar) || !fs.existsSync(letak) || !fs.statSync(letak).isFile()) {
      return kirimJson(res, 404, { error: "not_found" });
    }
    const jenis = JENIS_BERKAS.get(path.extname(letak).toLowerCase()) || "application/octet-stream";
    return kirimBerkas(res, letak, jenis, "public, max-age=31536000, immutable");
  }
  return false;
}

function xmlDariIndeks(res, folder, berkas, kepala, galat) {
  if (berkas) {
    const letak = path.join(APP_DIR, folder, berkas);
    if (fs.existsSync(letak) && fs.statSync(letak).isFile()) {
      return kirimBerkas(res, letak, "application/xml", "no-store", { [kepala]: berkas });
    }
  }
  return kirimJson(res, 404, { error: galat });
}

const peladen = http.createServer(async (req, res) => {
  const alamatUrl = new URL(req.url, "http://localhost");
  let alamat = decodeURIComponent(alamatUrl.pathname);
  const query = alamatUrl.searchParams;
  if (alamat === "/") alamat = "/index.html";

  try {
    if (alamat.startsWith("/api/") || alamat.startsWith("/uploads/")) {
      const uid = pemilikDariKuki(req);
      res.setHeader("Set-Cookie", `mc_uid=${uid}; Path=/; Max-Age=31536000; SameSite=Lax`);
      if (await tanganiProyek(req, res, alamat, query, uid)) return;
    }

    if (alamat === "/proyek" || alamat.startsWith("/proyek/")) {
      const sisa = alamat.replace(/^\/proyek(\/[A-Za-z0-9_-]{8,64})?/, "");
      if (/\.[a-z0-9]+$/i.test(sisa)) alamat = sisa.startsWith("/") ? sisa : "/" + sisa;
      else return kirimBerkas(res, path.join(APP_DIR, "index.html"), "text/html");
    }

    if (alamat === "/api/shape-xml") {
      const id = query.get("id");
      let berkas = null;
      if (id) {
        try {
          const indeks = JSON.parse(fs.readFileSync(path.join(APP_DIR, "shape-index.json"), "utf8"));
          berkas = indeks[id] || indeks[String(id).replace(/^\./, "")];
        } catch { /* indeks rusak diperlakukan sebagai tidak ketemu */ }
      }
      return xmlDariIndeks(res, "shapes", berkas, "X-Shape-File", "shape_xml_not_found");
    }

    if (alamat === "/api/presets") {
      const folder = path.join(APP_DIR, "preset");
      const presets = fs.existsSync(folder)
        ? fs.readdirSync(folder).filter((f) => /\.(xml|xml2)$/i.test(f)) : [];
      return kirimJson(res, 200, { presets });
    }

    if (alamat === "/preset" || alamat === "/preset/") {
      const folder = path.join(APP_DIR, "preset");
      const daftar = fs.existsSync(folder) ? fs.readdirSync(folder) : [];
      const lolos = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
      const tautan = daftar.map((f) => `<li><a href="${encodeURIComponent(f)}">${lolos(f)}</a></li>`).join("");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Preset MotionCraft</title></head><body><h1>Preset MotionCraft</h1><ul>${tautan}</ul></body></html>`);
      return;
    }

    if (alamat === "/api/effect-xml") {
      const id = query.get("id");
      let berkas = null;
      if (id) {
        const indeks = muatIndeksEfek();
        berkas = indeks[id] || (id.includes(".") ? indeks[id.split(".").pop()] : null);
      }
      return xmlDariIndeks(res, "effects", berkas, "X-Effect-File", "effect_xml_not_found");
    }

    if (alamat === "/api/project-xml" || alamat === "/api/drive-xml") {
      try {
        const hasil = await xmlDariTautan(query.get("url"));
        return alamat === "/api/project-xml"
          ? kirimJson(res, 200, hasil)
          : kirimJson(res, 200, { name: hasil.xmlName, xml: hasil.xml });
      } catch (e) {
        const pesan = alamat === "/api/project-xml"
          ? "Failed to load project XML" : "Failed to fetch XML from Google Drive";
        return kirimJson(res, 400, { error: e.message || pesan });
      }
    }

    const letak = path.resolve(APP_DIR, "." + alamat);
    if (letak !== APP_DIR && !letak.startsWith(APP_DIR + path.sep)) {
      return kirimJson(res, 403, { error: "forbidden" });
    }
    if (fs.existsSync(letak) && fs.statSync(letak).isFile()) {
      const akhiran = path.extname(letak).toLowerCase();
      const jenis = JENIS_BERKAS.get(akhiran) || "application/octet-stream";
      return kirimBerkas(res, letak, jenis);
    }
    return kirimJson(res, 404, { error: "not_found", path: alamat });
  } catch (e) {
    try { kirimJson(res, 500, { error: "server_error", message: e.message }); }
    catch { /* sambungan sudah putus */ }
  }
});

peladen.listen(PORT, () => {
  console.log(`MotionCraft berjalan di http://localhost:${PORT}/ (penyimpanan: ${STORE_DIR})`);
});
