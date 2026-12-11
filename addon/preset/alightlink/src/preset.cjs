"use strict";

// Assemble a native project document and the media list from a
// shared preset link. The package XML is translated here, inside the
// addon, so the editor only ever receives a native document.

const { resolvePresetLink } = require("./redirect.cjs");
const { downloadPackage } = require("./download-permission.cjs");
const { extractZip, sceneTitle } = require("./unpack-package.cjs");
const { importExternalProject } = require("./translate.cjs");

async function projectFromPresetLink(link, project = null) {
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
  const document = importExternalProject(xml, selected[0]);
  return {
    project: document,
    projectName: selected[0].replace(/\.[^.]+$/, "") + ".json",
    sourceName: selected[0],
    packageId: `${uid}:${pid}`,
    meta: { title: sceneTitle(xml, selected[0]) },
    media,
    projects: xmlEntries.map(([name, content]) => ({
      name: name,
      title: sceneTitle(content.toString("utf8"), name),
    })),
  };
}

module.exports = { projectFromPresetLink };
