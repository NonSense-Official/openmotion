"use strict";

// Unpack a preset ZIP package from its central directory (stored and
// deflate methods), and read the scene title from its XML.

const zlib = require("node:zlib");

function extractZip(buf) {
  let endOffset = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { endOffset = i; break; }
  }
  if (endOffset === -1) throw new Error("Preset package is not a valid ZIP");
  const entryCount = buf.readUInt16LE(endOffset + 10);
  let p = buf.readUInt32LE(endOffset + 16);
  const files = {};
  for (let e = 0; e < entryCount; e++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const compressedSize = buf.readUInt32LE(p + 20);
    const nameLength = buf.readUInt16LE(p + 28);
    const extraLength = buf.readUInt16LE(p + 30);
    const commentLength = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLength);
    const localNameLength = buf.readUInt16LE(localOffset + 26);
    const localExtraLength = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = buf.subarray(dataStart, dataStart + compressedSize);
    if (method === 0) files[name] = Buffer.from(compressed);
    else if (method === 8) files[name] = zlib.inflateRawSync(compressed);
    p += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

const sceneTitle = (xml, fileName) => {
  const match = String(xml).match(/<scene[^>]*\btitle="([^"]*)"/i);
  return match ? match[1] : fileName.replace(/\.xml$/i, "");
};

module.exports = { extractZip, sceneTitle };
