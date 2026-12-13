"use strict";

// Bundled preset support addon. It ships with the MotionCraft
// repository in addon/preset/preset-support so anyone who clones the
// repo already has it; install preset-support.zip from the home page
// and external preset XML files open in the editor. The translation
// itself lives in src/translate.cjs with its tables in src/id-map.cjs.

const { importExternalProject } = require("./src/translate.cjs");

module.exports = {
  async importFile({ text, filename, fallback }) {
    const startedAt = Date.now();
    console.log(
      `[IMPORT] preset-support translating ${filename} (${String(text).length} chars)`,
    );
    const project = importExternalProject(text, filename || "preset.xml", {
      fallback: fallback || undefined,
    });
    console.log(
      `[IMPORT] preset-support translated ${filename}: "${project.title}" `
      + `${project.layers.length} layers, ${project.media.length} media, `
      + `${project.audio.length} audio (${Date.now() - startedAt}ms)`,
    );
    const baseName = String(filename || "preset").replace(/\.[^.]+$/, "");
    return {
      project,
      projectName: `${baseName}.json`,
      media: [],
      projects: [],
    };
  },
};
