"use strict";

// Support for XML from shared preset links, including alight.link:
// follow short-link redirects until the /am/share/u/<uid>/p/<pid>
// form is found.

const isSharedPresetLink = (link) =>
  link.includes("alightcreative.com/")
  || link.includes("alight.link/")
  || link.includes("alightcreative.page.link/")
  || link.includes("alight.page.link/");

const PACKAGE_PATTERN = /\/u\/([A-Za-z0-9_-]+)\/p\/([A-Za-z0-9_-]+)/;

async function resolvePresetLink(target) {
  let current = String(target || "").trim();
  if (!/^https?:\/\//i.test(current)) current = "https://" + current;
  const direct = current.match(PACKAGE_PATTERN);
  if (direct) return { uid: direct[1], pid: direct[2] };

  for (let hop = 0; hop < 6; hop++) {
    const response = await fetch(current, { method: "HEAD", redirect: "manual" });
    const location = response.headers.get("location");
    if (!location) break;
    current = new URL(location, current).toString();
    const match = current.match(PACKAGE_PATTERN);
    if (match) return { uid: match[1], pid: match[2] };
  }

  const response = await fetch(current, { redirect: "follow" });
  const fromUrl = String(response.url || "").match(PACKAGE_PATTERN);
  if (fromUrl) return { uid: fromUrl[1], pid: fromUrl[2] };
  const body = await response.text();
  const fromBody = body.match(PACKAGE_PATTERN);
  if (fromBody) return { uid: fromBody[1], pid: fromBody[2] };
  if (/dynamic link not found/i.test(body)) {
    throw new Error("Preset link is dead at its source (Dynamic Link Not Found)");
  }
  throw new Error("Preset link is invalid or its package was not found");
}

module.exports = { isSharedPresetLink, resolvePresetLink };
