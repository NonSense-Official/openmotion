"use strict";

// Project retrieval from links: local projects, Google Drive, and
// direct URLs. A stored native project is returned as a document; an
// external project is returned as XML text for the client importer to
// translate. Links whose content is neither are rejected; such links
// are handled by user-made import addons.

const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const path = require("node:path");
const { isValidId } = require("./helpers.cjs");
const { projectFile, legacySceneFile } = require("./storage.cjs");
const { isNativeProjectDocument } = require("./project.cjs");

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
      reject(new Error("Request timeout while fetching project"));
    });
  });
}

const looksLikeScene = (text) => /<scene[\s>]|<element[\s>]/i.test(text);

function nativeDocumentFromText(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return isNativeProjectDocument(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function resultFromText(text, baseName) {
  const document = nativeDocumentFromText(text);
  if (document) {
    return { project: document, projectName: `${baseName}.json`, media: [] };
  }
  if (looksLikeScene(text)) {
    return { xml: text, xmlName: `${baseName}.xml`, media: [] };
  }
  return null;
}

async function projectFromLink(url) {
  if (!url) throw new Error("URL cannot be empty");
  const link = url.trim();

  const local = link.match(/\/project\/([A-Za-z0-9_-]{16,64})/);
  if (local && isValidId(local[1])) {
    if (fs.existsSync(projectFile(local[1]))) {
      const document = nativeDocumentFromText(
        fs.readFileSync(projectFile(local[1]), "utf8"),
      );
      if (document) {
        return { project: document, projectName: `${local[1]}.json`, media: [] };
      }
    }
    if (fs.existsSync(legacySceneFile(local[1]))) {
      return {
        xml: fs.readFileSync(legacySceneFile(local[1]), "utf8"),
        xmlName: `${local[1]}.xml`,
        media: [],
      };
    }
    throw new Error("Local project not found");
  }

  const drive = link.match(/(?:\/file\/d\/|id=|\/open\?id=)([a-zA-Z0-9_-]{25,})/);
  if (drive) {
    const text = await fetchText(`https://docs.google.com/uc?export=download&id=${drive[1]}`);
    const result = resultFromText(text, `drive-${drive[1]}`);
    if (!result) throw new Error("Google Drive file is not a valid MotionCraft project");
    return result;
  }

  if (!/^https?:\/\//i.test(link)) {
    throw new Error("Unsupported project link format; provide a direct project URL or local project URL");
  }
  let text = null;
  try { text = await fetchText(link); } catch { text = null; }
  let name = "preset";
  try {
    name = path.basename(new URL(link).pathname).replace(/\.[^.]+$/, "") || name;
  } catch { /* default name is used */ }
  const result = text ? resultFromText(text, name) : null;
  if (!result) {
    throw new Error("Link does not contain a project. Install an import addon if this link needs one.");
  }
  return result;
}

module.exports = { fetchText, looksLikeScene, projectFromLink };
