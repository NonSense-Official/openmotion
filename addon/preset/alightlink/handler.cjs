"use strict";

// Bundled support addon handler for Support Alight Link. It ships
// with the repository in addon/preset/alightlink; the server calls it
// after the user installs the addon zip. It returns a MotionCraft
// native project document translated from the shared preset package.

const { projectFromPresetLink } = require("./src/preset.cjs");
const { presetPackageMedia } = require("./src/media.cjs");

module.exports = {
  async importLink({ url, project }) {
    return projectFromPresetLink(url, project);
  },
  async media({ pid, name }) {
    return presetPackageMedia(pid, name);
  },
};
