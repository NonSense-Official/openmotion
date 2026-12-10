const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const url = require("url");
const crypto = require("crypto");

const PORT = Number(process.env.MC_PORT) || 3000;
const PUBLIC_DIR = __dirname;
const ROOT = process.env.MC_STORAGE || path.join(__dirname, "storage");
const PROJECTS_DIR = path.join(ROOT, "projects");
const DAY_MS = 24 * 3600 * 1000;

const MIME_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".css": "text/css",
  ".xml": "application/xml",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime"
};

fs.mkdirSync(PROJECTS_DIR, { recursive: true });
process.on("uncaughtException", e => console.error("[uncaught]", e && e.message));
process.on("unhandledRejection", e => console.error("[unhandled]", e && e.message));

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function randomId(length = 22) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

const isValidId = id => /^[A-Za-z0-9_-]{16,64}$/.test(id || "");
const sanitizeFilename = name => String(name || "").replace(/[\\/:*?"<>|]/g, "_").slice(0, 180);
const projectDir = id => path.join(PROJECTS_DIR, id);
const metaFilePath = id => path.join(projectDir(id), "meta.json");
const sceneFilePath = id => path.join(projectDir(id), "scene.xml");

function readMeta(id) {
  try {
    return JSON.parse(fs.readFileSync(metaFilePath(id), "utf8"));
  } catch {
    return null;
  }
}

function writeMeta(id, meta) {
  ensureDir(projectDir(id));
  fs.writeFileSync(metaFilePath(id), JSON.stringify(meta));
}

function touchMeta(id) {
  const meta = readMeta(id);
  if (!meta) return;
  meta.lastSeen = Date.now();
  writeMeta(id, meta);
}

function resolveUserId(req) {
  const cookies = String(req.headers.cookie || "").split(";").map(s => s.trim());
  for (const entry of cookies) {
    if (entry.startsWith("mc_uid=")) {
      const value = decodeURIComponent(entry.slice(7));
      if (/^[A-Za-z0-9_-]{10,64}$/.test(value)) return value;
    }
  }
  return "u" + randomId(20);
}

function formatUserCookie(uid) {
  return `mc_uid=${uid}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

function readRequestBody(req, limitBytes = 200 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", chunk => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(body);
  return true;
}

function cleanupExpiredProjects() {
  let removed = 0;
  let entries = [];
  try {
    entries = fs.readdirSync(PROJECTS_DIR);
  } catch {
    return removed;
  }
  const now = Date.now();
  for (const id of entries) {
    const meta = readMeta(id);
    const lastActive = (meta && (meta.lastSeen || meta.createdAt)) || 0;
    if (now - lastActive > DAY_MS) {
      try {
        fs.rmSync(projectDir(id), { recursive: true, force: true });
        removed++;
      } catch {}
    }
  }
  if (removed) console.log(`[storage] pruned ${removed} expired projects`);
  return removed;
}

cleanupExpiredProjects();
setInterval(cleanupExpiredProjects, 60 * 60 * 1000).unref();

let cachedEffectIndex = null;
function loadEffectIndex() {
  if (!cachedEffectIndex) {
    try {
      cachedEffectIndex = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, "effect-index.json"), "utf8"));
    } catch {
      cachedEffectIndex = {};
    }
  }
  return cachedEffectIndex;
}

function fetchUrlText(targetUrl, depth = 0) {
  if (depth > 5) return Promise.reject(new Error("Too many redirects"));
  return new Promise((resolve, reject) => {
    const mod = targetUrl.startsWith("https:") ? https : http;
    const req = mod.get(targetUrl, { headers: { "User-Agent": "MotionCraft/1.0" } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        const nextUrl = new URL(res.headers.location, targetUrl).toString();
        return resolve(fetchUrlText(nextUrl, depth + 1));
      }
      let data = "";
      res.on("data", chunk => { data += chunk; });
      res.on("end", () => resolve(data));
    });
    req.on("error", reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error("Request timeout while fetching XML"));
    });
  });
}

async function resolveProjectXml(targetUrl) {
  if (!targetUrl) throw new Error("URL cannot be empty");
  const trimmed = targetUrl.trim();

  const localProjMatch = trimmed.match(/\/proyek\/([A-Za-z0-9_-]{16,64})/);
  if (localProjMatch && isValidId(localProjMatch[1])) {
    const id = localProjMatch[1];
    const xmlPath = sceneFilePath(id);
    if (!fs.existsSync(xmlPath)) throw new Error("Local project not found");
    return { xml: fs.readFileSync(xmlPath, "utf8"), xmlName: `${id}.xml`, media: [] };
  }

  const driveMatch = trimmed.match(/(?:\/file\/d\/|id=|\/open\?id=)([a-zA-Z0-9_-]{25,})/);
  if (driveMatch) {
    const fileId = driveMatch[1];
    const downloadUrl = `https://docs.google.com/uc?export=download&id=${fileId}`;
    const xml = await fetchUrlText(downloadUrl);
    if (!/<scene[\s>]|<element[\s>]/i.test(xml)) {
      throw new Error("Google Drive file is not a valid MotionCraft XML scene");
    }
    return { xml, xmlName: "drive-" + fileId + ".xml", media: [] };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error("Unsupported project link format; provide a direct XML URL or local project URL");
  }

  const text = await fetchUrlText(trimmed);
  if (/<scene[\s>]|<element[\s>]/i.test(text)) {
    let name = "preset.xml";
    try { name = path.basename(new URL(trimmed).pathname) || name; } catch {}
    return { xml: text, xmlName: name, media: [] };
  }

  throw new Error("Target URL did not return a valid MotionCraft XML scene");
}

async function handleApi(req, res, pathname, query) {
  const uid = resolveUserId(req);
  res.setHeader("Set-Cookie", formatUserCookie(uid));
  const parts = pathname.split("/").filter(Boolean);

  if (pathname === "/api/projects") {
    if (req.method === "POST") {
      try {
        const raw = (await readRequestBody(req, 60 * 1024 * 1024)).toString("utf8");
        const body = JSON.parse(raw);
        const id = (body.id && isValidId(body.id)) ? body.id : randomId(22);
        const meta = readMeta(id) || { createdAt: Date.now(), owner: uid };
        meta.name = String(body.name || "Untitled Project").slice(0, 200);
        meta.width = Number(body.width) || 720;
        meta.height = Number(body.height) || 1280;
        meta.fps = Number(body.fps) || 30;
        if (typeof body.thumb === "string") meta.thumb = body.thumb.slice(0, 300000);
        meta.lastSeen = Date.now();
        meta.updatedAt = Date.now();
        ensureDir(projectDir(id));
        if (body.xml) fs.writeFileSync(sceneFilePath(id), String(body.xml));
        writeMeta(id, meta);
        return sendJson(res, 200, { ok: true, id, updatedAt: meta.updatedAt });
      } catch (e) {
        return sendJson(res, 500, { error: "save_failed", message: e.message });
      }
    }

    const projects = [];
    let entries = [];
    try {
      entries = fs.readdirSync(PROJECTS_DIR);
    } catch {}
    for (const id of entries) {
      const meta = readMeta(id);
      if (!meta) continue;
      if (process.env.MC_MULTIUSER && meta.owner && meta.owner !== uid) continue;
      let width = meta.width;
      let height = meta.height;
      let fps = meta.fps;
      if (!width || !height) {
        try {
          const xml = fs.readFileSync(sceneFilePath(id), "utf8");
          const matchW = xml.match(/width="(\d+)"/);
          const matchH = xml.match(/height="(\d+)"/);
          const matchF = xml.match(/fps="(\d+)"/);
          if (matchW) width = parseInt(matchW[1], 10);
          if (matchH) height = parseInt(matchH[1], 10);
          if (matchF) fps = parseInt(matchF[1], 10);
        } catch {}
      }
      projects.push({
        id,
        name: meta.name || "Untitled Project",
        lastSeen: meta.lastSeen || 0,
        updatedAt: meta.updatedAt || 0,
        hasPassword: !!meta.passwordHash,
        width: width || 720,
        height: height || 1280,
        fps: fps || 30,
        thumb: meta.thumb || null
      });
    }
    projects.sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0));
    return sendJson(res, 200, { uid, projects });
  }

  if (parts[0] === "api" && parts[1] === "project" && isValidId(parts[2])) {
    const id = parts[2];
    const rest = parts.slice(3).join("/");

    if (req.method === "GET" && rest === "") {
      const meta = readMeta(id);
      if (!meta) return sendJson(res, 404, { error: "not_found" });
      return sendJson(res, 200, {
        id,
        name: meta.name || "Untitled Project",
        hasPassword: !!meta.passwordHash,
        owner: meta.owner === uid,
        updatedAt: meta.updatedAt || 0,
        uploads: meta.uploads || []
      });
    }

    if (req.method === "GET" && rest === "scene") {
      const meta = readMeta(id);
      if (!meta) return sendJson(res, 404, { error: "not_found" });
      if (meta.passwordHash) {
        const pass = String(req.headers["x-mc-pass"] || "");
        if (sha256Hex((meta.passwordSalt || "") + pass) !== meta.passwordHash) {
          return sendJson(res, 401, { error: "need_password" });
        }
      }
      touchMeta(id);
      try {
        const xml = fs.readFileSync(sceneFilePath(id), "utf8");
        res.writeHead(200, { "Content-Type": "application/xml", "Cache-Control": "no-store" });
        res.end(xml);
      } catch {
        sendJson(res, 404, { error: "scene_missing" });
      }
      return true;
    }

    if (req.method === "POST" && rest === "unlock") {
      const meta = readMeta(id);
      if (!meta) return sendJson(res, 404, { error: "not_found" });
      try {
        const body = JSON.parse((await readRequestBody(req, 64 * 1024)).toString("utf8") || "{}");
        const ok = sha256Hex((meta.passwordSalt || "") + String(body.password || "")) === meta.passwordHash;
        if (ok) touchMeta(id);
        return sendJson(res, ok ? 200 : 403, ok ? { ok: true } : { error: "wrong_password" });
      } catch {
        return sendJson(res, 400, { error: "bad_request" });
      }
    }

    if (req.method === "POST" && rest === "") {
      try {
        const raw = (await readRequestBody(req, 60 * 1024 * 1024)).toString("utf8");
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          return sendJson(res, 400, { error: "invalid_json" });
        }
        const meta = readMeta(id) || { createdAt: Date.now(), owner: uid };
        if (meta.passwordHash && meta.owner !== uid) {
          const pass = String(req.headers["x-mc-pass"] || body.password || "");
          if (sha256Hex((meta.passwordSalt || "") + pass) !== meta.passwordHash) {
            return sendJson(res, 403, { error: "forbidden" });
          }
        }
        meta.name = String(body.name || meta.name || "Untitled Project").slice(0, 200);
        if (body.width) meta.width = Number(body.width);
        if (body.height) meta.height = Number(body.height);
        if (body.fps) meta.fps = Number(body.fps);
        if (typeof body.thumb === "string") meta.thumb = body.thumb.slice(0, 300000);
        if (typeof body.password === "string" && body.password.length > 0) {
          meta.passwordSalt = meta.passwordSalt || randomId(12);
          meta.passwordHash = sha256Hex(meta.passwordSalt + body.password);
        }
        if (Array.isArray(body.uploads)) meta.uploads = body.uploads.slice(0, 500);
        meta.lastSeen = Date.now();
        meta.updatedAt = Date.now();
        ensureDir(projectDir(id));
        fs.writeFileSync(sceneFilePath(id), String(body.xml || ""));
        writeMeta(id, meta);
        return sendJson(res, 200, { ok: true, id, updatedAt: meta.updatedAt });
      } catch (e) {
        return sendJson(res, 500, { error: "save_failed", message: e.message });
      }
    }

    if (req.method === "DELETE" && rest === "") {
      try {
        const dir = projectDir(id);
        if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
        return sendJson(res, 200, { ok: true, id });
      } catch (e) {
        return sendJson(res, 500, { error: "delete_failed", message: e.message });
      }
    }

    if (req.method === "POST" && rest === "upload") {
      const meta = readMeta(id);
      if (!meta) return sendJson(res, 404, { error: "not_found" });
      try {
        const rawName = typeof query.get === "function" ? query.get("name") : query.name;
        const name = sanitizeFilename(rawName || "upload.dat");
        const buf = await readRequestBody(req, 200 * 1024 * 1024);
        ensureDir(path.join(projectDir(id), "uploads"));
        fs.writeFileSync(path.join(projectDir(id), "uploads", name), buf);
        meta.lastSeen = Date.now();
        writeMeta(id, meta);
        return sendJson(res, 200, { ok: true, url: `/uploads/${id}/${encodeURIComponent(name)}`, name });
      } catch (e) {
        return sendJson(res, 500, { error: "upload_failed", message: e.message });
      }
    }
    return false;
  }

  if (pathname.startsWith("/uploads/") && req.method === "GET") {
    const id = parts[1];
    const file = parts.slice(2).join("/");
    if (!isValidId(id) || !file) return sendJson(res, 404, { error: "not_found" });
    const uploadsRoot = path.join(projectDir(id), "uploads");
    const full = path.join(uploadsRoot, path.basename(file));
    if (!full.startsWith(uploadsRoot) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
      return sendJson(res, 404, { error: "not_found" });
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable" });
    fs.createReadStream(full).pipe(res);
    return true;
  }
  return false;
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  let pathname = decodeURIComponent(parsedUrl.pathname);
  const query = parsedUrl.query;
  if (pathname === "/") pathname = "/index.html";

  try {
    if (pathname.startsWith("/api/") || pathname.startsWith("/uploads/")) {
      const handled = await handleApi(req, res, pathname, query);
      if (handled) return;
    }

    if (pathname === "/proyek" || pathname.startsWith("/proyek/")) {
      const cleaned = pathname.replace(/^\/proyek(\/[A-Za-z0-9_-]{8,64})?/, "");
      if (/\.[a-z0-9]+$/i.test(cleaned)) {
        pathname = cleaned.startsWith("/") ? cleaned : "/" + cleaned;
      } else {
        res.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-store" });
        fs.createReadStream(path.join(PUBLIC_DIR, "index.html")).pipe(res);
        return;
      }
    }

    if (pathname === "/api/shape-xml") {
      const shapeId = query.id;
      if (shapeId) {
        try {
          const shapeIdx = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, "shape-index.json"), "utf8"));
          const file = shapeIdx[shapeId] || shapeIdx[String(shapeId).replace(/^\./, "")];
          if (file) {
            const full = path.join(PUBLIC_DIR, "shapes", file);
            if (fs.existsSync(full) && fs.statSync(full).isFile()) {
              res.writeHead(200, { "Content-Type": "application/xml", "Cache-Control": "no-store", "X-Shape-File": file });
              fs.createReadStream(full).pipe(res);
              return;
            }
          }
        } catch {}
      }
      return sendJson(res, 404, { error: "shape_xml_not_found" });
    }

    if (pathname === "/api/presets") {
      const presetDir = path.join(PUBLIC_DIR, "preset");
      const files = fs.existsSync(presetDir) ? fs.readdirSync(presetDir).filter(f => /\.(xml|xml2)$/i.test(f)) : [];
      return sendJson(res, 200, { presets: files });
    }

    if (pathname === "/preset" || pathname === "/preset/") {
      const presetDir = path.join(PUBLIC_DIR, "preset");
      const files = fs.existsSync(presetDir) ? fs.readdirSync(presetDir) : [];
      const links = files.map(f => `<a href="${encodeURIComponent(f)}">${f}</a>`).join("\n");
      res.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-store" });
      res.end(`<!doctype html><html><body>${links}</body></html>`);
      return;
    }

    if (pathname === "/api/effect-xml") {
      const effectId = query.id;
      if (effectId) {
        const idx = loadEffectIndex();
        const file = idx[effectId] || (effectId.includes(".") ? idx[effectId.split(".").pop()] : null);
        if (file) {
          const full = path.join(PUBLIC_DIR, "effects", file);
          if (fs.existsSync(full) && fs.statSync(full).isFile()) {
            res.writeHead(200, {
              "Content-Type": "application/xml",
              "Cache-Control": "no-store",
              "X-Effect-File": file
            });
            fs.createReadStream(full).pipe(res);
            return;
          }
        }
      }
      return sendJson(res, 404, { error: "effect_xml_not_found" });
    }

    if (pathname === "/api/project-xml") {
      try {
        const result = await resolveProjectXml(query.url);
        return sendJson(res, 200, result);
      } catch (err) {
        return sendJson(res, 400, { error: err.message || "Failed to load project XML" });
      }
    }

    if (pathname === "/api/drive-xml") {
      try {
        const result = await resolveProjectXml(query.url);
        return sendJson(res, 200, { name: result.xmlName, xml: result.xml });
      } catch (err) {
        return sendJson(res, 400, { error: err.message || "Failed to fetch XML from Google Drive" });
      }
    }

    const resolved = path.resolve(PUBLIC_DIR, "." + pathname);
    if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== PUBLIC_DIR) {
      return sendJson(res, 403, { error: "forbidden" });
    }

    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      const ext = path.extname(resolved).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      const headers = { "Content-Type": contentType };
      if ([".html", ".js", ".json", ".css", ".xml", ""].includes(ext)) headers["Cache-Control"] = "no-store";
      res.writeHead(200, headers);
      fs.createReadStream(resolved).pipe(res);
      return;
    }

    return sendJson(res, 404, { error: "not_found", path: pathname });
  } catch (e) {
    try {
      sendJson(res, 500, { error: "server_error", message: e.message });
    } catch {}
  }
});

server.listen(PORT, () => {
  console.log(`MotionCraft server -> http://localhost:${PORT}/ (storage: ${ROOT})`);
});
