"use strict";

// Small shared helpers: ids, hashing, safe names, reading request
// bodies, and sending JSON / file responses.

const crypto = require("node:crypto");
const fs = require("node:fs");
const { MB } = require("./config.cjs");

const isValidId = (id) => /^[A-Za-z0-9_-]{16,64}$/.test(id || "");
const safeName = (name) => String(name || "").replace(/[\\/:*?"<>|]/g, "_").slice(0, 180);
const hashText = (text) => crypto.createHash("sha256").update(String(text)).digest("hex");

function createId(length = 22) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return [...crypto.randomBytes(length)].map((b) => alphabet[b % alphabet.length]).join("");
}

function readBody(req, limit = 200 * MB) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) { reject(new Error("body too large")); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req, limit) {
  return JSON.parse((await readBody(req, limit)).toString("utf8"));
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(payload));
  return true;
}

function sendFile(res, filePath, contentType, cacheControl = "no-store", extraHeaders = {}) {
  res.writeHead(200, { "Content-Type": contentType, "Cache-Control": cacheControl, ...extraHeaders });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

module.exports = {
  isValidId, safeName, hashText, createId, readBody, readJson, sendJson, sendFile,
};
