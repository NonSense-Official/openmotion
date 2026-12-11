"use strict";

// Preset package download permission and package download, done
// directly without any third-party fetching service.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const DOWNLOAD_PERMISSION_ENDPOINT =
  "https://us-central1-alight-creative.cloudfunctions.net/requestProjectDownload";
const PACKAGE_STORAGE_HOST = "https://firebasestorage.googleapis.com";
const PACKAGE_BUCKET = "alight-creative.appspot.com";

async function requestPackagePath(uid, pid) {
  const response = await fetch(DOWNLOAD_PERMISSION_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      data: {
        uid, pid, platform: "android", appBuild: 1028425,
        isFree: false, acctTestMode: "normal",
      },
    }),
  });
  let data = null;
  try { data = await response.json(); } catch { /* not JSON */ }
  const result = data && data.result;
  if (!result || result.result !== "success" || !result.downloadUri) {
    throw new Error(
      (result && result.message)
      || (data && data.error && data.error.message)
      || `Package download permission denied (HTTP ${response.status})`,
    );
  }
  return result.downloadUri;
}

async function downloadPackage(uid, pid) {
  const cacheFile = path.join(os.tmpdir(), `motioncraft-package-${uid}-${pid}.zip`);
  try {
    const stat = fs.statSync(cacheFile);
    if (Date.now() - stat.mtimeMs < 3600 * 1000 && stat.size > 0) {
      return fs.readFileSync(cacheFile);
    }
  } catch { /* no cached copy yet */ }

  const packagePath = await requestPackagePath(uid, pid);
  const url = `${PACKAGE_STORAGE_HOST}/v0/b/${PACKAGE_BUCKET}/o/${encodeURIComponent(packagePath)}?alt=media`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Preset package download failed (HTTP ${response.status})`);
  const buf = Buffer.from(await response.arrayBuffer());
  try { fs.writeFileSync(cacheFile, buf); } catch { /* cache is optional */ }
  return buf;
}

module.exports = { requestPackagePath, downloadPackage };
