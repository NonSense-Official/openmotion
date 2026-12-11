"use strict";

// Preset link addon, not part of the main MotionCraft codebase.
// Community addon with support for XML from shared preset links,
// including alight.link.
// Routes: GET /health, GET /project?url=<link>&project=<name>,
// GET /media?pid=<uid:pid>&name=<file>.

const http = require("node:http");
const { projectFromPresetLink } = require("./src/preset.cjs");
const { presetPackageMedia } = require("./src/media.cjs");

const PORT = Number(process.env.PRESET_LINK_PORT) || 3210;

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, "http://localhost");
  try {
    if (requestUrl.pathname === "/health") return sendJson(res, 200, { ok: true });
    if (requestUrl.pathname === "/project") {
      const result = await projectFromPresetLink(
        requestUrl.searchParams.get("url"), requestUrl.searchParams.get("project"));
      return sendJson(res, 200, result);
    }
    if (requestUrl.pathname === "/media") {
      const { content, contentType } = await presetPackageMedia(
        requestUrl.searchParams.get("pid"), requestUrl.searchParams.get("name"));
      res.writeHead(200, { "Content-Type": contentType, "Cache-Control": "public, max-age=86400" });
      return res.end(content);
    }
    return sendJson(res, 404, { error: "not_found" });
  } catch (e) {
    return sendJson(res, 400, { error: e.message || "preset_link_error" });
  }
});

server.listen(PORT, () => {
  console.log(`Preset link addon running at http://localhost:${PORT}/`);
});
