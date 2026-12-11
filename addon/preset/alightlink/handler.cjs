"use strict";

// Community addon handler for Support Alight Link. Called by the
// MotionCraft server only after the user installs this addon from zip;
// without an installed addon, MotionCraft only imports plain XML.

const { xmlFromPresetLink } = require("./src/preset.cjs");
const { presetPackageMedia } = require("./src/media.cjs");

module.exports = {
  async importLink({ url, project }) {
    return xmlFromPresetLink(url, project);
  },
  async media({ pid, name }) {
    return presetPackageMedia(pid, name);
  },
};
