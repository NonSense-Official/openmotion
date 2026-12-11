"use strict";

// Assemble scene XML and the media list from a shared preset link.

const { resolvePresetLink } = require("./redirect.cjs");
const { downloadPackage } = require("./download-permission.cjs");
const { extractZip, sceneTitle } = require("./unpack-package.cjs");

async function xmlFromPresetLink(link, project = null) {
  const { uid, pid } = await resolvePresetLink(link);
  const files = extractZip(await downloadPackage(uid, pid));
  const xmlEntries = Object.entries(files)
    .filter(([name]) => name.toLowerCase().endsWith(".xml"));
  if (!xmlEntries.length) throw new Error("Preset package does not contain scene XML");
  const selected = xmlEntries.find(([name]) => name === project) || xmlEntries[0];
  const xml = selected[1].toString("utf8");
  const media = Object.keys(files)
    .filter((name) => !name.toLowerCase().endsWith(".xml") && name !== "manifest.txt")
    .map((name) => ({
      name: name,
      url: `/api/addon-media?addon=preset-alightlink&pid=${encodeURIComponent(`${uid}:${pid}`)}&name=${encodeURIComponent(name)}`,
    }));
  return {
    xml,
    xmlName: selected[0],
    packageId: `${uid}:${pid}`,
    meta: { title: sceneTitle(xml, selected[0]) },
    media,
    projects: xmlEntries.map(([name, content]) => ({
      name: name,
      title: sceneTitle(content.toString("utf8"), name),
    })),
  };
}

module.exports = { xmlFromPresetLink };
