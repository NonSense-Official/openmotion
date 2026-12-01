function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function generateOmId(len = 22) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let out = "";
    if (window.crypto && crypto.getRandomValues) {
      const bytes = new Uint8Array(len);
      crypto.getRandomValues(bytes);
      for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
    } else {
      for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return out;
  }

  function getAspectClass(w, h) {
    if (!w || !h) return "9-16";
    const r = w / h;
    if (Math.abs(r - 16 / 9) < 0.15) return "16-9";
    if (Math.abs(r - 9 / 16) < 0.15) return "9-16";
    if (Math.abs(r - 4 / 5) < 0.15) return "4-5";
    if (Math.abs(r - 1) < 0.15) return "1-1";
    if (Math.abs(r - 4 / 3) < 0.15) return "4-3";
    return r > 1 ? "16-9" : "9-16";
  }

  function calcDimensions(aspect, res) {
    const r = parseInt(res, 10) || 720;
    switch (aspect) {
      case "16:9":
        return { w: Math.round(r * 16 / 9 / 2) * 2, h: r };
      case "9:16":
        return { w: r, h: Math.round(r * 16 / 9 / 2) * 2 };
      case "4:5":
        return { w: r, h: Math.round(r * 5 / 4 / 2) * 2 };
      case "1:1":
        return { w: r, h: r };
      case "4:3":
        return { w: Math.round(r * 4 / 3 / 2) * 2, h: r };
      default:
        return { w: 720, h: 1280 };
    }
  }

export { escapeHtml, generateOmId, getAspectClass, calcDimensions };
