"use strict";

// Generic XML retrieval from links: local projects, Google Drive,
// and direct XML URLs. Links whose content is not scene XML are
// rejected; such links are handled by user-made import addons.

const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const path = require("node:path");
const { isValidId } = require("./helpers.cjs");
const { sceneFile } = require("./storage.cjs");

function fetchText(url, redirects = 0) {
  if (redirects > 5) return Promise.reject(new Error("Too many redirects"));
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https:") ? https : http;
    const request = client.get(url, { headers: { "User-Agent": "MotionCraft/1.0" } }, (response) => {
      const location = response.headers.location;
      if (response.statusCode >= 300 && response.statusCode < 400 && location) {
        response.resume();
        resolve(fetchText(new URL(location, url).toString(), redirects + 1));
        return;
      }
      let body = "";
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => resolve(body));
    });
    request.on("error", reject);
    request.setTimeout(30000, () => {
      request.destroy();
      reject(new Error("Request timeout while fetching XML"));
    });
  });
}

const looksLikeScene = (text) => /<scene[\s>]|<element[\s>]/i.test(text);

async function xmlFromLink(url) {
  if (!url) throw new Error("URL cannot be empty");
  const link = url.trim();

  const local = link.match(/\/project\/([A-Za-z0-9_-]{16,64})/);
  if (local && isValidId(local[1])) {
    if (!fs.existsSync(sceneFile(local[1]))) throw new Error("Local project not found");
    return { xml: fs.readFileSync(sceneFile(local[1]), "utf8"), xmlName: `${local[1]}.xml`, media: [] };
  }

  const drive = link.match(/(?:\/file\/d\/|id=|\/open\?id=)([a-zA-Z0-9_-]{25,})/);
  if (drive) {
    const xml = await fetchText(`https://docs.google.com/uc?export=download&id=${drive[1]}`);
    if (!looksLikeScene(xml)) throw new Error("Google Drive file is not a valid MotionCraft XML scene");
    return { xml, xmlName: `drive-${drive[1]}.xml`, media: [] };
  }

  if (!/^https?:\/\//i.test(link)) {
    throw new Error("Unsupported project link format; provide a direct XML URL or local project URL");
  }
  let text = null;
  try { text = await fetchText(link); } catch { text = null; }
  if (!text || !looksLikeScene(text)) {
    throw new Error("Link does not contain scene XML. Install an import addon if this link needs one.");
  }
  let name = "preset.xml";
  try { name = path.basename(new URL(link).pathname) || name; } catch { /* default name is used */ }
  return { xml: text, xmlName: name, media: [] };
}

module.exports = { fetchText, looksLikeScene, xmlFromLink };
