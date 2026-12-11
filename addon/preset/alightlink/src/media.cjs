"use strict";

// One media file from the same preset package.

const path = require("node:path");
const { downloadPackage } = require("./download-permission.cjs");
const { extractZip } = require("./unpack-package.cjs");

const MEDIA_TYPES = {
  ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav",
  ".ogg": "audio/ogg", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm",
};

async function presetPackageMedia(pidParam, name) {
  const [uid, pid] = String(pidParam || "").split(":");
  if (!uid || !pid || !name) throw new Error("pid and name parameters are required");
  const files = extractZip(await downloadPackage(uid, pid));
  const content = files[name];
  if (!content) throw new Error("Media not found in preset package");
  const contentType = MEDIA_TYPES[path.extname(name).toLowerCase()]
    || "application/octet-stream";
  return { content, contentType };
}

module.exports = { presetPackageMedia };
