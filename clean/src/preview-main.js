import { parseEffectXml, parseAmfxBinary } from './effects/xml-parser.js';
import { EffectPreviewRenderer } from './effects/preview-renderer.js';

const renderCanvas = document.getElementById("render-canvas");
const logsPanel = document.getElementById("logs-panel");
const errorOverlay = document.getElementById("error-overlay");
const effectSelect = document.getElementById("effect-select");
const imageUpload = document.getElementById("image-upload");
const uploadFilename = document.getElementById("upload-filename");
const controlsContainer = document.getElementById("controls-container");

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".tab-pane").forEach(el => el.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
  });
});

function activateTab(tabName) {
  document.getElementById("tbtn-" + tabName).click();
}

function appendLog(message) {
  const entry = document.createElement("div");
  entry.className = "log-entry";
  if (message.startsWith("[XML]")) {
    entry.classList.add("log-xml");
  } else if (message.startsWith("[PARAM]")) {
    entry.classList.add("log-param");
  } else if (message.startsWith("[SHADER]")) {
    entry.classList.add("log-shader");
  } else if (message.startsWith("[WEBGL]")) {
    entry.classList.add("log-webgl");
  } else if (message.startsWith("[ERROR]")) {
    entry.classList.add("log-error");
  }
  entry.textContent = message;
  logsPanel.appendChild(entry);
  logsPanel.scrollTop = logsPanel.scrollHeight;
}

let renderer = null;
try {
  renderer = new EffectPreviewRenderer(renderCanvas, appendLog);
  initDefaultTestTexture();
} catch (err) {
  appendLog("[ERROR] WebGL Init Failed: " + err.message);
  errorOverlay.style.display = "block";
  errorOverlay.textContent = "WebGL Init Failed: " + err.message;
}

async function loadEffectById(effectId) {
  errorOverlay.style.display = "none";
  controlsContainer.innerHTML = "";
  if (!renderer) {
    appendLog("[ERROR] Renderer not available");
    return;
  }
  try {
    let effect = null;
    try {
      const binRes = await fetch("/api/effect-bin?id=" + encodeURIComponent(effectId));
      if (binRes.ok) {
        effect = parseAmfxBinary(await binRes.arrayBuffer());
      }
    } catch {}
    if (!effect) {
      let xmlText = null;
      try {
        const xmlRes = await fetch("/api/effect-xml?id=" + encodeURIComponent(effectId));
        if (xmlRes.ok) {
          xmlText = await xmlRes.text();
        }
      } catch {}
      if (xmlText === null) {
        const fileRes = await fetch("../effects/" + effectId);
        if (!fileRes.ok) throw new Error("HTTP " + fileRes.status + " loading ../effects/" + effectId);
        xmlText = await fileRes.text();
      }
      effect = parseEffectXml(xmlText, effectId);
    }
    renderer.loadEffect(effect);
    renderParamControls(effect);
    renderer.startRenderLoop();
    activateTab("params");
  } catch (err) {
    let hint = location.protocol === "file:" ? "\n\nBuka lewat web server: npm start lalu http://localhost:3000/runtime/preview.html" : "";
    if (/tidak punya fragment shader|native di Alight Motion|script bawaan/.test(err.message)) {
      hint = "\n\nEfek ini tidak punya shader/script — berjalan native di Alight Motion.";
    }
    appendLog("[ERROR] " + err.message);
    errorOverlay.style.display = "block";
    errorOverlay.textContent = err.message + hint;
  }
}

function getSliderRange(param, axisIndex, currentValue) {
  const step = typeof param.step == "number" && param.step > 0 ? param.step : 0.01;
  if (param.min !== null && param.max !== null && param.min !== param.max) {
    return [param.min, param.max, step];
  }
  if (param.type === "hue-disc") {
    return [[0, 360, 1], [0, 1, 0.01], [-1, 1, 0.01]][axisIndex] || [-1, 1, 0.01];
  }
  if (param.type === "color") {
    return [0, 1, 0.01];
  }
  if (param.type === "xyz" && (param.valueType === "rotate" || /rotat/i.test(param.id))) {
    return [-180, 180, 0.5];
  }
  const bound = Math.max(100, Math.abs(Number(currentValue) || 0) * 4);
  return [-bound, bound, step];
}

function createRangeControl(param, label, currentValue, axisIndex, onChange) {
  const [min, max, step] = getSliderRange(param, axisIndex, currentValue);
  const row = document.createElement("div");
  row.className = "param-row";
  const header = document.createElement("div");
  header.className = "param-header";
  const labelSpan = document.createElement("span");
  labelSpan.className = "param-label";
  labelSpan.textContent = label;
  const valueSpan = document.createElement("span");
  valueSpan.className = "param-val";
  valueSpan.textContent = Number(currentValue).toFixed(3);
  header.appendChild(labelSpan);
  header.appendChild(valueSpan);

  const input = document.createElement("input");
  input.type = "range";
  input.min = min;
  input.max = max;
  input.step = step;
  input.value = currentValue;
  input.addEventListener("input", event => {
    const nextValue = parseFloat(event.target.value);
    valueSpan.textContent = nextValue.toFixed(3);
    onChange(nextValue);
  });

  row.appendChild(header);
  row.appendChild(input);
  return row;
}

function createControlRow(label, valueText, controlElement) {
  const row = document.createElement("div");
  row.className = "param-row";
  const header = document.createElement("div");
  header.className = "param-header";
  const labelSpan = document.createElement("span");
  labelSpan.className = "param-label";
  labelSpan.textContent = label;
  const valueSpan = document.createElement("span");
  valueSpan.className = "param-val";
  valueSpan.textContent = valueText;
  header.appendChild(labelSpan);
  header.appendChild(valueSpan);
  row.appendChild(header);
  if (controlElement) {
    row.appendChild(controlElement);
  }
  return row;
}

function renderParamControls(effect) {
  controlsContainer.innerHTML = "";
  const paramValues = renderer.paramValues;
  if (!effect.params.length) {
    controlsContainer.innerHTML = "<div class=\"layers-empty\">Tidak ada parameter</div>";
    return;
  }

  for (const param of effect.params) {
    const value = paramValues[param.id];
    const label = param.label && !param.label.startsWith("@") ? param.label : param.id;
    if (param.type === "texture") {
      controlsContainer.appendChild(createControlRow(label, "from Input Image", null));
    } else if (["spinner", "slider", "float"].includes(param.type)) {
      controlsContainer.appendChild(createRangeControl(param, label, Number(value) || 0, 0, nextValue => renderer.setParamValue(param.id, nextValue)));
    } else if (param.type === "switch") {
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = !!value;
      const row = createControlRow(label, value ? "ON" : "OFF", checkbox);
      checkbox.addEventListener("change", () => {
        row.querySelector(".param-val").textContent = checkbox.checked ? "ON" : "OFF";
        renderer.setParamValue(param.id, checkbox.checked);
      });
      controlsContainer.appendChild(row);
    } else if (param.type === "selector") {
      const select = document.createElement("select");
      select.className = "inline-select";
      for (const choice of param.choices) {
        const option = document.createElement("option");
        option.value = choice.value;
        option.textContent = choice.label;
        select.appendChild(option);
      }
      select.value = String(value);
      select.addEventListener("change", () => renderer.setParamValue(param.id, parseInt(select.value, 10) || 0));
      controlsContainer.appendChild(createControlRow(label, String(value), select));
    } else if (param.type === "color") {
      const rgba = Array.isArray(value) ? value.slice() : [1, 1, 1, 1];
      const swatch = document.createElement("div");
      swatch.className = "color-swatch";
      const updateSwatch = () => {
        const toByte = component => Math.round(Math.max(0, Math.min(1, component)) * 255);
        swatch.style.background = "rgb(" + toByte(rgba[0]) + "," + toByte(rgba[1]) + "," + toByte(rgba[2]) + ")";
        swatch.style.opacity = String(Math.max(0.15, rgba[3]));
      };
      updateSwatch();
      controlsContainer.appendChild(createControlRow(label, "RGBA", swatch));
      ["R", "G", "B", "A"].forEach((channel, idx) => {
        controlsContainer.appendChild(createRangeControl(param, label + "." + channel, rgba[idx], idx, nextValue => {
          rgba[idx] = nextValue;
          updateSwatch();
          renderer.setParamValue(param.id, rgba.slice());
        }));
      });
    } else if (["point", "xyz", "hue-disc"].includes(param.type)) {
      const axes = param.type === "point" ? ["x", "y"] : ["x", "y", "z"];
      const coords = Array.isArray(value) ? value.slice() : axes.map(() => 0);
      axes.forEach((axis, idx) => {
        controlsContainer.appendChild(createRangeControl(param, label + "." + axis, coords[idx], idx, nextValue => {
          coords[idx] = nextValue;
          renderer.setParamValue(param.id, coords.slice());
        }));
      });
    } else {
      controlsContainer.appendChild(createControlRow(label, String(value), null));
    }
  }
}

function initDefaultTestTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tileSize = 64;
  for (let x = 0; x < 512; x += tileSize) {
    for (let y = 0; y < 512; y += tileSize) {
      ctx.fillStyle = (x / tileSize + y / tileSize) % 2 === 0 ? "#ff5722" : "#3f51b5";
      ctx.fillRect(x, y, tileSize, tileSize);
    }
  }
  ctx.fillStyle = "#fff";
  ctx.font = "bold 32px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ALIGHT MOTION", 256, 250);
  ctx.fillText("PREVIEW TEST", 256, 296);
  renderer.setInputImage(canvas);
}

imageUpload.addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  uploadFilename.textContent = file.name;
  document.getElementById("upload-btn-text").textContent = file.name;
  const image = new Image();
  image.onload = () => renderer.setInputImage(image);
  image.src = URL.createObjectURL(file);
});

effectSelect.addEventListener("change", event => loadEffectById(event.target.value));

async function fetchAvailableEffectFiles() {
  try {
    const res = await fetch("/api/effects");
    if (res.ok) {
      const files = ((await res.json()).files || []).map(item => item.name);
      if (files.length) return files;
    }
  } catch {}
  const dirRes = await fetch("../effects/");
  return dirRes.ok ? [...(await dirRes.text()).matchAll(/href="([^"]+\.xml)"/gi)].map(match => decodeURIComponent(match[1].split("/").pop().split("?")[0])) : [];
}

async function populateEffectSelector() {
  try {
    const files = [...new Set(await fetchAvailableEffectFiles())].sort((a, b) => a.localeCompare(b));
    if (!files.length) return;
    const selected = effectSelect.value || "tile.xml";
    effectSelect.innerHTML = "";
    for (const filename of files) {
      const option = document.createElement("option");
      option.value = filename;
      option.textContent = filename;
      effectSelect.appendChild(option);
    }
    effectSelect.value = files.includes(selected) ? selected : files[0];
    appendLog("[XML] " + files.length + " efek ditemukan");
  } catch (err) {
    appendLog("[XML] Gagal membaca daftar efek: " + err.message);
  }
}

populateEffectSelector().then(() => loadEffectById(effectSelect.value));
