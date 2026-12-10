import { escapeHtml, generateOmId, getAspectClass, calcDimensions } from '../utils/ui-helpers.js';
import { I, registerUiAction, callUiAction } from './ui-store.js';

  function setupHomeScreen() {
    let home = document.getElementById("am-home-screen");
    if (!home) {
      home = document.createElement("div");
      home.id = "am-home-screen";
      home.innerHTML = `
        <header class="am-home-header">
          <div class="am-home-topbar">
            <button id="am-home-btn-menu" class="am-home-btn" title="Menu">
              <img src="/icons/ac_ic_hamburger_menu.svg" alt="Menu">
            </button>
            <div class="am-home-logo-wrap">
              <img src="/icons/ac_openmotion_logo_white.svg" alt="Open Motion" class="am-home-logo-svg">
            </div>
            <button id="am-home-btn-profile" class="am-home-btn" title="Profil">
              <img src="/icons/ic_account_nologin_profile.svg" alt="Profil">
            </button>
          </div>
          <nav class="am-home-tabs" id="am-home-tabs">
            <button class="am-home-tab" data-tab="tutorial">
              <img src="/icons/ic_tutorial_button.svg" alt="Tutorial">
              <span>Tutorial</span>
            </button>
            <button class="am-home-tab active" data-tab="projects">
              <img src="/icons/ac_projectlist_projects.svg" alt="Proyek">
              <span>Proyek</span>
            </button>
            <button class="am-home-tab" data-tab="elements">
              <img src="/icons/ac_projectlist_elements.svg" alt="Elemen">
              <span>Elemen</span>
            </button>
            <div class="am-home-tab-indicator" id="am-home-tab-indicator"></div>
          </nav>
        </header>

        <div class="am-home-import-bar" id="am-home-import-bar">
          <div class="am-import-input-wrap">
            <input type="url" id="am-home-alight-link" class="am-import-input" placeholder="Tempel link https://alight.link/... atau Drive" autocapitalize="off" spellcheck="false">
            <button id="am-home-btn-import-link" class="am-import-btn">Buka</button>
          </div>
          <div id="am-home-import-status" class="am-import-status" style="display:none;"></div>
        </div>

        <main class="am-home-content" id="am-home-content">
          <div id="am-home-project-list" class="am-project-grid"></div>
        </main>

        <button id="am-home-fab" class="am-home-fab" title="Buat Proyek Baru">
          <img src="/icons/ac_ic_add_element.svg" alt="Buat Proyek">
        </button>
      `;
      document.body.appendChild(home);

      async function handleImportLink(link) {
        const statusEl = document.getElementById("am-home-import-status");
        if (!link) {
          if (statusEl) {
            statusEl.textContent = "Isi link Alight Motion atau Drive dulu.";
            statusEl.className = "am-import-status error";
            statusEl.style.display = "block";
          }
          return;
        }

        if (statusEl) {
          statusEl.textContent = "Mengambil XML & media...";
          statusEl.className = "am-import-status info";
          statusEl.style.display = "block";
        }

        try {
          if (window.AM && window.AM.loadPreset) {
            const newId = (I.omNewId ? I.omNewId() : generateOmId());
            I.omProjectId = newId;
            I.omProjectId = newId;
        if (history.pushState) {
          I.omProjectId = newId; history.pushState({ projectId: newId }, "", "/proyek/" + newId);
        }
            await window.AM.loadPreset(link);
            const home = document.getElementById("am-home-screen");
            const root = document.getElementById("am-mobile-root");
            if (home) home.classList.add("hidden");
            if (root) root.style.display = "flex";
            if (statusEl) statusEl.style.display = "none";
            const topTitle = document.getElementById("am-project-title");
            if (topTitle && I.val) topTitle.value = I.val.title || "Preset Impor";
            if (I.fitCanvas) I.fitCanvas();
            if (I.omScheduleSave) I.omScheduleSave();
          }
        } catch (err) {
          if (statusEl) {
            statusEl.textContent = "Gagal memuat: " + err.message;
            statusEl.className = "am-import-status error";
            statusEl.style.display = "block";
          }
        }
      }

      const impBtn = home.querySelector("#am-home-btn-import-link");
      const impInput = home.querySelector("#am-home-alight-link");
      if (impBtn && impInput) {
        impBtn.addEventListener("click", () => handleImportLink(impInput.value.trim()));
        impInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") handleImportLink(impInput.value.trim());
        });
      }

      const tabs = home.querySelectorAll(".am-home-tab");
      tabs.forEach(t => {
        t.addEventListener("click", () => {
          tabs.forEach(x => x.classList.remove("active"));
          t.classList.add("active");
          updateTabIndicator(t);
          const importBar = document.getElementById("am-home-import-bar");
          const container = document.getElementById("am-home-project-list");

          if (t.dataset.tab === "projects") {
            if (importBar) importBar.style.display = "flex";
            if (container) container.className = "am-project-grid";
            loadHomeProjects();
          } else if (t.dataset.tab === "tutorial") {
            if (importBar) importBar.style.display = "none";
            if (container) {
              container.className = "am-tutorial-grid";
              container.innerHTML = `
                <div class="am-tutorial-card">
                  <div class="am-tutorial-icon"><img src="/icons/ic_keyframe_add_big.svg" alt="Keyframe"></div>
                  <div class="am-tutorial-info">
                    <div class="am-tutorial-title">Dasar Animasi & Keyframe</div>
                    <div class="am-tutorial-desc">Pelajari cara menambahkan keyframe untuk menganimasikan posisi, ukuran, rotasi, dan opasitas layer.</div>
                  </div>
                </div>
                <div class="am-tutorial-card">
                  <div class="am-tutorial-icon"><img src="/icons/ic_curve_ease_in_out.svg" alt="Easing"></div>
                  <div class="am-tutorial-info">
                    <div class="am-tutorial-title">Kurva Kecepatan (Easing)</div>
                    <div class="am-tutorial-desc">Kuasai editor kurva Bezier, akselerasi ease in/out, dan kurva pantulan untuk gerakan natural.</div>
                  </div>
                </div>
                <div class="am-tutorial-card">
                  <div class="am-tutorial-icon"><img src="/icons/ac_ic_effects.svg" alt="Effects"></div>
                  <div class="am-tutorial-info">
                    <div class="am-tutorial-title">Efek Visual & Shaders</div>
                    <div class="am-tutorial-desc">Terapkan efek distorsi, motion blur, color grade, dan efek pencahayaan pada layer apa pun.</div>
                  </div>
                </div>
                <div class="am-tutorial-card">
                  <div class="am-tutorial-icon"><img src="/icons/ic_masking_group_bl.svg" alt="Masking"></div>
                  <div class="am-tutorial-info">
                    <div class="am-tutorial-title">Grup & Masking</div>
                    <div class="am-tutorial-desc">Kelompokkan beberapa layer untuk pengeditan terpadu atau gunakan bentuk sebagai masking interaktif.</div>
                  </div>
                </div>
                <div class="am-tutorial-card">
                  <div class="am-tutorial-icon"><img src="/icons/ic_export_xml.svg" alt="XML"></div>
                  <div class="am-tutorial-info">
                    <div class="am-tutorial-title">Impor & Ekspor Format Alight</div>
                    <div class="am-tutorial-desc">Bagikan karya melalui XML preset (.xml, .xml2) dan tautan preset Alight Motion online.</div>
                  </div>
                </div>
              `;
            }
          } else {
            if (importBar) importBar.style.display = "none";
            if (container) {
              container.className = "am-project-grid";
              container.innerHTML = `
                <div class="am-home-empty" style="grid-column: 1 / -1;">
                  <img src="/icons/ac_projectlist_elements.svg" alt="Elemen">
                  <p style="font-weight:700;color:#fff;margin-bottom:4px;">Paket Elemen Tersimpan</p>
                  <p>Simpan animasi, teks bergaya, atau grup layer favoritmu sebagai Elemen untuk digunakan langsung di proyek mana pun.</p>
                </div>
              `;
            }
          }
        });
      });

      const fab = home.querySelector("#am-home-fab");
      if (fab) fab.addEventListener("click", openNewProjectModal);
    }
  }

  function updateTabIndicator(btn) {
    const ind = document.getElementById("am-home-tab-indicator");
    if (!ind || !btn) return;
    ind.style.left = btn.offsetLeft + "px";
    ind.style.width = btn.offsetWidth + "px";
  }

  async function loadHomeProjects() {
    const container = document.getElementById("am-home-project-list");
    if (!container) return;
    container.className = "am-project-grid";
    container.innerHTML = '<div style="grid-column: 1 / -1; padding:30px; text-align:center; color:#8c93a7;">Memuat proyek...</div>';
    try {
      const res = await fetch("/api/projects");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const list = data.projects || [];
      if (!list.length) {
        container.innerHTML = `
          <div class="am-home-empty" style="grid-column: 1 / -1;">
            <img src="/icons/ac_projectlist_projects.svg" alt="Empty">
            <p>Belum ada proyek.<br>Ketuk tombol <strong>+</strong> di bawah untuk membuat proyek baru.</p>
          </div>
        `;
        return;
      }
      container.innerHTML = "";
      list.forEach(p => {
        const item = document.createElement("div");
        item.className = "am-project-card";
        const title = p.name || p.id || "Proyek Tanpa Judul";
        const dateStr = p.updatedAt ? new Date(p.updatedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "Baru saja";
        const w = p.width || 720;
        const h = p.height || 1280;
        const aspectClass = getAspectClass(w, h);
        const resLabel = h >= 1080 ? "1080p FHD" : (h >= 720 ? "720p HD" : `${h}p`);

        item.innerHTML = `
          <div class="am-project-thumb">
            <div class="am-project-canvas-preview ratio-${aspectClass}">
              ${p.thumb ? `<img src="${p.thumb}" alt="Thumb" loading="lazy">` : `
                <div class="am-project-thumb-placeholder">
                  <img src="/icons/ac_projectlist_projects.svg" alt="Project">
                </div>
              `}
            </div>
            <span class="am-project-thumb-tag">${resLabel}</span>
          </div>
          <div class="am-project-meta">
            <div class="am-project-name" title="${escapeHtml(title)}">${escapeHtml(title)}</div>
            <div class="am-project-details-row">
              <div class="am-project-details">${p.hasPassword ? "🔒 " : ""}${w}×${h} • ${dateStr}</div>
              <button class="am-project-del" title="Hapus Proyek" data-id="${p.id}">
                <img src="/icons/ac_ic_delete.svg" alt="Hapus">
              </button>
            </div>
          </div>
        `;

        item.addEventListener("click", (e) => {
          if (e.target.closest(".am-project-del")) return;
          openProjectById(p.id);
        });

        const delBtn = item.querySelector(".am-project-del");
        if (delBtn) {
          delBtn.addEventListener("click", async (e) => {
            e.stopPropagation();
            try {
              await fetch("/api/project/" + p.id, { method: "DELETE" });
              loadHomeProjects();
            } catch (err) {}
          });
        }

        container.appendChild(item);
      });
    } catch (e) {
      container.innerHTML = '<div style="grid-column: 1 / -1; padding:30px; text-align:center; color:#ff8a8a;">Gagal memuat proyek: ' + e.message + '</div>';
    }
  }

  async function openProjectById(id) {
    const home = document.getElementById("am-home-screen");
    const root = document.getElementById("am-mobile-root");
    if (home) home.classList.add("hidden");
    if (root) root.style.display = "flex";
    if (history.pushState && location.pathname !== "/proyek/" + id) {
      history.pushState({ projectId: id }, "", "/proyek/" + id);
    }
    const fn = (window.__AM_INTERNAL && window.__AM_INTERNAL.omOpenProject) || I.omOpenProject;
    if (fn) {
      await fn(id);
    } else {
      setTimeout(() => {
        const retryFn = (window.__AM_INTERNAL && window.__AM_INTERNAL.omOpenProject) || I.omOpenProject;
        if (retryFn) retryFn(id);
      }, 100);
    }
    if (I.fitCanvas) I.fitCanvas();
  }

  function openNewProjectModal() {
    let backdrop = document.getElementById("am-new-project-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "am-new-project-backdrop";
      backdrop.innerHTML = `
        <div id="am-new-project-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:16px;font-weight:700;color:#fff;">Buat Proyek</span>
            <button id="am-new-proj-close" class="am-sheet-close">
              <img src="/icons/ac_ic_cancel.svg" alt="Close">
            </button>
          </div>

          <input type="text" id="am-new-proj-title" class="am-new-proj-title-input" value="Proyek Baru" placeholder="Nama Proyek">

          <div class="am-aspect-holder">
            <div class="am-aspect-card am-aspect-16-9" data-aspect="16:9">
              <div class="am-aspect-box"></div>
              <span>16:9</span>
            </div>
            <div class="am-aspect-card am-aspect-9-16 active" data-aspect="9:16">
              <div class="am-aspect-box"></div>
              <span>9:16</span>
            </div>
            <div class="am-aspect-card am-aspect-4-5" data-aspect="4:5">
              <div class="am-aspect-box"></div>
              <span>4:5</span>
            </div>
            <div class="am-aspect-card am-aspect-1-1" data-aspect="1:1">
              <div class="am-aspect-box"></div>
              <span>1:1</span>
            </div>
            <div class="am-aspect-card am-aspect-4-3" data-aspect="4:3">
              <div class="am-aspect-box"></div>
              <span>4:3</span>
            </div>
          </div>

          <div class="am-settings-form" style="gap:10px;">
            <div class="am-setting-row">
              <span class="am-setting-label">Resolusi</span>
              <select id="am-new-proj-res" class="am-setting-control">
                <option value="1080">1080p FHD</option>
                <option value="720" selected>720p HD</option>
                <option value="480">480p SD</option>
              </select>
            </div>

            <div class="am-setting-row">
              <span class="am-setting-label">Frame Rate</span>
              <select id="am-new-proj-fps" class="am-setting-control">
                <option value="30" selected>30 fps</option>
                <option value="60">60 fps</option>
              </select>
            </div>

            <div class="am-setting-row">
              <span class="am-setting-label">Latar Belakang</span>
              <div class="am-color-swatches" id="am-new-proj-bg-holder">
                <div class="am-color-swatch active" data-color="#000000" style="background:#000;" title="Hitam"></div>
                <div class="am-color-swatch" data-color="#ffffff" style="background:#fff;" title="Putih"></div>
                <div class="am-color-swatch" data-color="#808080" style="background:#808080;" title="Abu-abu"></div>
                <div class="am-color-swatch" data-color="transparent" style="background:repeating-conic-gradient(#555 0% 25%, #222 0% 50%) 50% / 10px 10px;" title="Transparan"></div>
              </div>
            </div>
          </div>

          <button id="am-new-proj-btn-submit" class="am-new-proj-btn-create">BUAT PROYEK</button>

          <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:10px;display:flex;flex-direction:column;gap:8px;">
            <span style="font-size:11px;font-weight:700;color:#8c93a7;text-transform:uppercase;">Atau Impor Preset / Link</span>
            <div style="display:flex;gap:6px;">
              <input type="url" id="am-modal-alight-link" class="am-import-input" style="background:#0f1118;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:0 10px;height:36px;flex:1;" placeholder="https://alight.link/...">
              <button id="am-modal-btn-import" class="am-import-btn" style="height:36px;">Buka</button>
            </div>
            <button id="am-modal-btn-file-xml" class="am-grid-btn" style="flex-direction:row;justify-content:center;height:36px;font-size:11px;padding:4px 8px;">
              <img src="/icons/ic_export_xml.svg" style="width:16px;height:16px;">
              <span>Pilih File XML (.xml / .xml2)</span>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      backdrop.querySelectorAll(".am-aspect-card").forEach(c => {
        c.addEventListener("click", () => {
          backdrop.querySelectorAll(".am-aspect-card").forEach(x => x.classList.remove("active"));
          c.classList.add("active");
        });
      });

      backdrop.querySelectorAll(".am-color-swatch").forEach(s => {
        s.addEventListener("click", () => {
          backdrop.querySelectorAll(".am-color-swatch").forEach(x => x.classList.remove("active"));
          s.classList.add("active");
        });
      });

      document.getElementById("am-new-proj-close").addEventListener("click", () => {
        backdrop.classList.remove("open");
      });

      const modalImpBtn = document.getElementById("am-modal-btn-import");
      const modalImpInput = document.getElementById("am-modal-alight-link");
      if (modalImpBtn && modalImpInput) {
        modalImpBtn.addEventListener("click", async () => {
          const link = modalImpInput.value.trim();
          if (!link) return;

          let errBox = document.getElementById("am-modal-import-error");
          if (!errBox) {
            errBox = document.createElement("div");
            errBox.id = "am-modal-import-error";
            errBox.style.cssText = "color:#ff6b6b;font-size:11px;line-height:1.4;margin-top:8px;background:rgba(255,107,107,0.1);border:1px solid rgba(255,107,107,0.25);border-radius:6px;padding:8px 10px;white-space:pre-wrap;display:none;";
            modalImpInput.parentElement.parentElement.appendChild(errBox);
          }
          errBox.style.display = "none";
          errBox.textContent = "";

          const prevBtnText = modalImpBtn.textContent;
          modalImpBtn.disabled = true;
          modalImpBtn.textContent = "Memuat...";

          try {
            if (window.AM && window.AM.loadPreset) {
              const newId = (I.omNewId ? I.omNewId() : generateOmId());
              I.omProjectId = newId;
              I.omProjectId = newId;
        if (history.pushState) {
          I.omProjectId = newId; history.pushState({ projectId: newId }, "", "/proyek/" + newId);
        }
              await window.AM.loadPreset(link);
              backdrop.classList.remove("open");
              const home = document.getElementById("am-home-screen");
              const root = document.getElementById("am-mobile-root");
              if (home) home.classList.add("hidden");
              if (root) root.style.display = "flex";
              const topTitle = document.getElementById("am-project-title");
              if (topTitle && I.val) topTitle.value = I.val.title || "Preset Impor";
              if (I.fitCanvas) I.fitCanvas();
              if (I.omScheduleSave) I.omScheduleSave();
            }
          } catch (err) {
            errBox.textContent = err.message || "Gagal membuka link Alight Motion.";
            errBox.style.display = "block";
          } finally {
            modalImpBtn.disabled = false;
            modalImpBtn.textContent = prevBtnText;
          }
        });
      }

      const modalXmlBtn = document.getElementById("am-modal-btn-file-xml");
      if (modalXmlBtn) {
        modalXmlBtn.addEventListener("click", () => {
          const fi = document.createElement("input");
          fi.type = "file";
          fi.accept = ".xml,.xml2,text/xml,application/xml";
          fi.onchange = async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            backdrop.classList.remove("open");
            const home = document.getElementById("am-home-screen");
            const root = document.getElementById("am-mobile-root");
            if (home) home.classList.add("hidden");
            if (root) root.style.display = "flex";
            if (window.AM && window.AM.loadPreset) {
              const newId = (I.omNewId ? I.omNewId() : generateOmId());
              I.omProjectId = newId;
              I.omProjectId = newId;
        if (history.pushState) {
          I.omProjectId = newId; history.pushState({ projectId: newId }, "", "/proyek/" + newId);
        }
              await window.AM.loadPreset(f);
              const topTitle = document.getElementById("am-project-title");
              if (topTitle && I.val) topTitle.value = I.val.title || f.name.replace(/\.[^/.]+$/, "");
              if (I.fitCanvas) I.fitCanvas();
              if (I.omScheduleSave) I.omScheduleSave();
            }
          };
          fi.click();
        });
      }

      document.getElementById("am-new-proj-btn-submit").addEventListener("click", async () => {
        const titleIn = document.getElementById("am-new-proj-title");
        const title = (titleIn && titleIn.value.trim()) || "Proyek Baru";
        const aspectCard = backdrop.querySelector(".am-aspect-card.active");
        const aspect = aspectCard ? aspectCard.dataset.aspect : "9:16";
        const resSelect = document.getElementById("am-new-proj-res");
        const resVal = resSelect ? resSelect.value : "720";
        const dims = calcDimensions(aspect, resVal);
        const w = dims.w;
        const h = dims.h;

        const fpsIn = document.getElementById("am-new-proj-fps");
        const fps = fpsIn ? parseInt(fpsIn.value, 10) : 30;
        const bgCard = backdrop.querySelector(".am-color-swatch.active");
        const bgHex = bgCard ? bgCard.dataset.color : "#000000";

        let bgcolorHex = "ff000000";
        if (bgHex === "transparent") bgcolorHex = "00000000";
        else if (bgHex === "#ffffff") bgcolorHex = "ffffffff";
        else if (bgHex === "#808080") bgcolorHex = "ff808080";

        backdrop.classList.remove("open");

        const xml = `<?xml version="1.0" encoding="utf-8"?>
<scene title="${escapeHtml(title)}" width="${w}" height="${h}" exportWidth="${w}" exportHeight="${h}" bgcolor="${bgcolorHex}" totalTime="5000" fps="${fps}" modifiedTime="${Date.now()}" amver="1028425" ffver="106" am="com.alightcreative.motion/5.0.273.1028425" amplatform="android" retime="freeze" retimeAdaptFPS="false"></scene>`;

        const newId = (I.omNewId ? I.omNewId() : generateOmId());
        I.omProjectId = newId;
        I.omProjectId = newId;
        if (history.pushState) {
          I.omProjectId = newId; history.pushState({ projectId: newId }, "", "/proyek/" + newId);
        }

        try {
          await fetch("/api/project/" + newId, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: newId, name: title, xml, width: w, height: h, fps, uploads: [] })
          });
        } catch (e) {}

        if (window.AM && window.AM.loadPreset) {
          await window.AM.loadPreset(new File([xml], title + ".xml", { type: "text/xml" }));
        }

        const home = document.getElementById("am-home-screen");
        const root = document.getElementById("am-mobile-root");
        if (home) home.classList.add("hidden");
        if (root) root.style.display = "flex";

        const projTitleEl = document.getElementById("am-project-title");
        if (projTitleEl) projTitleEl.value = title;
        if (I.fitCanvas) I.fitCanvas();
      });
    }

    backdrop.classList.add("open");
  }

  function checkInitialRoute() {
    const isProyek = /\/proyek\/([A-Za-z0-9_-]{8,64})/.test(location.pathname);
    const root = document.getElementById("am-mobile-root");
    const home = document.getElementById("am-home-screen");
    if (isProyek) {
      if (root) root.style.display = "flex";
      if (home) home.classList.add("hidden");
      const m = /\/proyek\/([A-Za-z0-9_-]{8,64})/.exec(location.pathname);
      if (m) {
        const id = m[1];
        if (I.omProjectId !== id) {
          const fn = (window.__AM_INTERNAL && window.__AM_INTERNAL.omOpenProject) || I.omOpenProject;
          if (fn) {
            fn(id);
          } else {
            setTimeout(() => {
              const retryFn = (window.__AM_INTERNAL && window.__AM_INTERNAL.omOpenProject) || I.omOpenProject;
              if (retryFn) retryFn(id);
            }, 100);
          }
        }
      }
    } else {
      if (root) root.style.display = "none";
      if (home) {
        home.classList.remove("hidden");
        loadHomeProjects();
        setTimeout(() => {
          const activeTab = home.querySelector(".am-home-tab.active");
          if (activeTab) updateTabIndicator(activeTab);
        }, 60);
      }
    }
  }

  // ── Authentic Animation Curve Editor (fragment_animation_curve.xml) ──

registerUiAction('openNewProjectModal', openNewProjectModal);
export { updateTabIndicator, setupHomeScreen, loadHomeProjects, openProjectById, openNewProjectModal, checkInitialRoute };
