  let cachedEffectCatalog = null;
  async function loadEffectCatalog() {
    if (cachedEffectCatalog) return cachedEffectCatalog;
    try {
      const res = await fetch("/effects-catalog.json");
      if (res.ok) cachedEffectCatalog = await res.json();
    } catch (e) {}
    if (!cachedEffectCatalog || !Array.isArray(cachedEffectCatalog)) {
      try {
        const res2 = await fetch("/effect-index.json");
        if (res2.ok) {
          const idx = await res2.json();
          cachedEffectCatalog = Object.entries(idx).map(([id, file]) => {
            const cleanName = id.split(".").pop().replace(/-/g, " ");
            const formatted = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
            return {
              id,
              file,
              name: formatted,
              category: "other",
              categoryLabel: "Lainnya",
              desc: file.replace(/\.xml$/i, ""),
              tags: [],
              thumb: "./icons/ac_ic_effects.svg",
              params: []
            };
          });
        }
      } catch (e2) {}
    }
    if (!cachedEffectCatalog) cachedEffectCatalog = [];
    return cachedEffectCatalog;
  }

  const EFFECT_CATEGORIES = [
    { id: "all", label: "Semua" },
    { id: "drawing", label: "Gambar & Tepi" },
    { id: "color", label: "Warna & Cahaya" },
    { id: "blur", label: "Buram" },
    { id: "distort", label: "Distorsi / Warp" },
    { id: "procedural", label: "Prosedural" },
    { id: "3d", label: "3D" },
    { id: "text", label: "Teks" },
    { id: "opacity", label: "Opasitas & Masker" },
    { id: "repeat", label: "Ulangi" },
    { id: "transform", label: "Transformasi" },
    { id: "other", label: "Lainnya" }
  ];

  function hexToRgba(hex) {
    hex = String(hex || "").replace("#", "").trim();
    if (hex.length === 6) hex = hex + "ff";
    if (hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      const a = parseInt(hex.slice(6, 8), 16) / 255;
      return [r, g, b, a];
    }
    return [1, 1, 1, 1];
  }

  function rgbaToHex(arr) {
    if (!Array.isArray(arr)) return "#ffffff";
    const r = Math.round(Math.max(0, Math.min(1, arr[0] || 0)) * 255).toString(16).padStart(2, "0");
    const g = Math.round(Math.max(0, Math.min(1, arr[1] || 0)) * 255).toString(16).padStart(2, "0");
    const b = Math.round(Math.max(0, Math.min(1, arr[2] || 0)) * 255).toString(16).padStart(2, "0");
    return `#${r}${g}${b}`;
  }

export { loadEffectCatalog, EFFECT_CATEGORIES, hexToRgba, rgbaToHex };
