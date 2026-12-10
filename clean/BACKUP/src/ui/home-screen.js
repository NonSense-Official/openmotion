import { escapeHtml, generateLayerId, getAspectClass, calcDimensions } from './dom-formatting.js';
import { mcInternal, registerUiAction, callUiAction } from './ui-store.js';

  function setupHomeScreen() {
    let home = document.getElementById("mc-home-screen");
    if (!home) {
      home = document.createElement("div");
      home.id = "mc-home-screen";
      home.innerHTML = `
        <header class="mc-home-header">
          <div class="mc-home-topbar">
            <button id="mc-home-btn-menu" class="mc-home-btn" title="Menu">
              <img src="/icons/mc_hamburger_menu.svg" alt="Menu">
            </button>
            <div class="mc-home-logo-wrap">
              <img src="/icons/mc_motioncraft_logo_white.svg" alt="MotionCraft" class="mc-home-logo-svg">
            </div>
            <button id="mc-home-btn-profile" class="mc-home-btn" title="Profil">
              <img src="/icons/mc_account_nologin_profile.svg" alt="Profil">
            </button>
          </div>
          <nav class="mc-home-tabs" id="mc-home-tabs">
            <button class="mc-home-tab" data-tab="tutorial">
              <img src="/icons/mc_tutorial_button.svg" alt="Tutorial">
              <span>Tutorial</span>
            </button>
            <button class="mc-home-tab active" data-tab="projects">
              <img src="/icons/mc_projectlist_projects.svg" alt="Proyek">
              <span>Proyek</span>
            </button>
            <button class="mc-home-tab" data-tab="elements">
              <img src="/icons/mc_projectlist_elements.svg" alt="Elemen">
              <span>Elemen</span>
            </button>
            <div class="mc-home-tab-indicator" id="mc-home-tab-indicator"></div>
          </nav>
        </header>

        <div class="mc-home-import-bar" id="mc-home-import-bar">
          <div class="mc-import-input-wrap">
            <input type="url" id="mc-home-motioncraft-link" class="mc-import-input" placeholder="Tempel link /proyek/<id> atau URL XML atau Drive" autocapitalize="off" spellcheck="false">
            <button id="mc-home-btn-import-link" class="mc-import-btn">Buka</button>
          </div>
          <div id="mc-home-import-status" class="mc-import-status" style="display:none;"></div>
        </div>

        <main class="mc-home-content" id="mc-home-content">
          <div id="mc-home-project-list" class="mc-project-grid"></div>
        </main>

        <button id="mc-home-fab" class="mc-home-fab" title="Buat Proyek Baru">
          <img src="/icons/mc_add_element.svg" alt="Buat Proyek">
        </button>
      `;
      document.body.appendChild(home);

      async function handleImportLink(link) {
        const statusEl = document.getElementById("mc-home-import-status");
        if (!link) {
          if (statusEl) {
            statusEl.textContent = "Isi link MotionCraft atau Drive dulu.";
            statusEl.className = "mc-import-status error";
            statusEl.style.display = "block";
          }
          return;
        }

        if (statusEl) {
          statusEl.textContent = "Mengambil XML & media...";
          statusEl.className = "mc-import-status info";
          statusEl.style.display = "block";
        }

        try {
          if (window.MC && window.MC.loadPreset) {
            const newId = (mcInternal.mcNewId ? mcInternal.mcNewId() : generateLayerId());
            mcInternal.mcProjectId = newId;
            mcInternal.mcProjectId = newId;
        if (history.pushState) {
          mcInternal.mcProjectId = newId; history.pushState({ projectId: newId }, "", "/proyek/" + newId);
        }
            await window.MC.loadPreset(link);
            const home = document.getElementById("mc-home-screen");
            const root = document.getElementById("mc-mobile-root");
            if (home) home.classList.add("hidden");
            if (root) root.style.display = "flex";
            if (statusEl) statusEl.style.display = "none";
            const topTitle = document.getElementById("mc-project-title");
            if (topTitle && mcInternal.activeScene) topTitle.value = mcInternal.activeScene.title || "Preset Impor";
            if (mcInternal.fitCanvas) mcInternal.fitCanvas();
            if (mcInternal.mcScheduleSave) mcInternal.mcScheduleSave();
          }
        } catch (err) {
          if (statusEl) {
            statusEl.textContent = "Gagal memuat: " + err.message;
            statusEl.className = "mc-import-status error";
            statusEl.style.display = "block";
          }
        }
      }

      const impBtn = home.querySelector("#mc-home-btn-import-link");
      const impInput = home.querySelector("#mc-home-motioncraft-link");
      if (impBtn && impInput) {
        impBtn.addEventListener("click", () => handleImportLink(impInput.value.trim()));
        impInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") handleImportLink(impInput.value.trim());
        });
      }

      const tabs = home.querySelectorAll(".mc-home-tab");
      tabs.forEach(t => {
        t.addEventListener("click", () => {
          tabs.forEach(x => x.classList.remove("active"));
          t.classList.add("active");
          updateTabIndicator(t);
          const importBar = document.getElementById("mc-home-import-bar");
          const container = document.getElementById("mc-home-project-list");

          if (t.dataset.tab === "projects") {
            if (importBar) importBar.style.display = "flex";
            if (container) container.className = "mc-project-grid";
            loadHomeProjects();
          } else if (t.dataset.tab === "tutorial") {
            if (importBar) importBar.style.display = "none";
            if (container) {
              container.className = "mc-tutorial-grid";
              container.innerHTML = `
                <div class="mc-tutorial-card">
                  <div class="mc-tutorial-icon"><img src="/icons/mc_keyframe_add_big.svg" alt="Keyframe"></div>
                  <div class="mc-tutorial-info">
                    <div class="mc-tutorial-title">Dasar Animasi & Keyframe</div>
                    <div class="mc-tutorial-desc">Pelajari cara menambahkan keyframe untuk menganimasikan posisi, ukuran, rotasi, dan opasitas layer.</div>
                  </div>
                </div>
                <div class="mc-tutorial-card">
                  <div class="mc-tutorial-icon"><img src="/icons/mc_curve_ease_in_out.svg" alt="Easing"></div>
                  <div class="mc-tutorial-info">
                    <div class="mc-tutorial-title">Kurva Kecepatan (Easing)</div>
                    <div class="mc-tutorial-desc">Kuasai editor kurva Bezier, akselerasi ease in/out, dan kurva pantulan untuk gerakan natural.</div>
                  </div>
                </div>
                <div class="mc-tutorial-card">
                  <div class="mc-tutorial-icon"><img src="/icons/mc_effects.svg" alt="Effects"></div>
                  <div class="mc-tutorial-info">
                    <div class="mc-tutorial-title">Efek Visual & Shaders</div>
                    <div class="mc-tutorial-desc">Terapkan efek distorsi, motion blur, color grade, dan efek pencahayaan pada layer apa pun.</div>
                  </div>
                </div>
                <div class="mc-tutorial-card">
                  <div class="mc-tutorial-icon"><img src="/icons/mc_masking_group.svg" alt="Masking"></div>
                  <div class="mc-tutorial-info">
                    <div class="mc-tutorial-title">Grup & Masking</div>
                    <div class="mc-tutorial-desc">Kelompokkan beberapa layer untuk pengeditan terpadu atau gunakan bentuk sebagai masking interaktif.</div>
                  </div>
                </div>
                <div class="mc-tutorial-card">
                  <div class="mc-tutorial-icon"><img src="/icons/mc_export_xml.svg" alt="XML"></div>
                  <div class="mc-tutorial-info">
                    <div class="mc-tutorial-title">Impor & Ekspor Format MotionCraft</div>
                    <div class="mc-tutorial-desc">Bagikan karya melalui XML preset (.xml, .xml2) dan tautan preset MotionCraft online.</div>
                  </div>
                </div>
              `;
            }
          } else {
            if (importBar) importBar.style.display = "none";
            if (container) {
              container.className = "mc-project-grid";
              container.innerHTML = `
                <div class="mc-home-empty" style="grid-column: 1 / -1;">
                  <img src="/icons/mc_projectlist_elements.svg" alt="Elemen">
                  <p style="font-weight:700;color:#fff;margin-bottom:4px;">Paket Elemen Tersimpan</p>
                  <p>Simpan animasi, teks bergaya, atau grup layer favoritmu sebagai Elemen untuk digunakan langsung di proyek mana pun.</p>
                </div>
              `;
            }
          }
        });
      });

      const fab = home.querySelector("#mc-home-fab");
      if (fab) fab.addEventListener("click", openNewProjectModal);
    }
  }

  function updateTabIndicator(btn) {
    const ind = document.getElementById("mc-home-tab-indicator");
    if (!ind || !btn) return;
    ind.style.left = btn.offsetLeft + "px";
    ind.style.width = btn.offsetWidth + "px";
  }

  async function loadHomeProjects() {
    const container = document.getElementById("mc-home-project-list");
    if (!container) return;
    container.className = "mc-project-grid";
    container.innerHTML = '<div style="grid-column: 1 / -1; padding:30px; text-align:center; color:#8c93a7;">Memuat proyek...</div>';
    try {
      const res = await fetch("/api/projects");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const list = data.projects || [];
      if (!list.length) {
        container.innerHTML = `
          <div class="mc-home-empty" style="grid-column: 1 / -1;">
            <img src="/icons/mc_projectlist_projects.svg" alt="Empty">
            <p>Belum ada proyek.<br>Ketuk tombol <strong>+</strong> di bawah untuk membuat proyek baru.</p>
          </div>
        `;
        return;
      }
      container.innerHTML = "";
      list.forEach(p => {
        const item = document.createElement("div");
        item.className = "mc-project-card";
        const title = p.name || p.id || "Proyek Tanpa Judul";
        const dateStr = p.updatedAt ? new Date(p.updatedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "Baru saja";
        const w = p.width || 720;
        const h = p.height || 1280;
        const aspectClass = getAspectClass(w, h);
        const resLabel = h >= 1080 ? "1080p FHD" : (h >= 720 ? "720p HD" : `${h}p`);

        item.innerHTML = `
          <div class="mc-project-thumb">
            <div class="mc-project-canvas-preview ratio-${aspectClass}">
              ${p.thumb ? `<img src="${p.thumb}" alt="Thumb" loading="lazy">` : `
                <div class="mc-project-thumb-placeholder">
                  <img src="/icons/mc_projectlist_projects.svg" alt="Project">
                </div>
              `}
            </div>
            <span class="mc-project-thumb-tag">${resLabel}</span>
          </div>
          <div class="mc-project-meta">
            <div class="mc-project-name" title="${escapeHtml(title)}">${escapeHtml(title)}</div>
            <div class="mc-project-details-row">
              <div class="mc-project-details">${p.hasPassword ? "🔒 " : ""}${w}×${h} • ${dateStr}</div>
              <button class="mc-project-del" title="Hapus Proyek" data-id="${p.id}">
                <img src="/icons/mc_delete.svg" alt="Hapus">
              </button>
            </div>
          </div>
        `;

        item.addEventListener("click", (e) => {
          if (e.target.closest(".mc-project-del")) return;
          openProjectById(p.id);
        });

        const delBtn = item.querySelector(".mc-project-del");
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
    const home = document.getElementById("mc-home-screen");
    const root = document.getElementById("mc-mobile-root");
    if (home) home.classList.add("hidden");
    if (root) root.style.display = "flex";
    if (history.pushState && location.pathname !== "/proyek/" + id) {
      history.pushState({ projectId: id }, "", "/proyek/" + id);
    }
    const fn = (window.__MC_INTERNAL && window.__MC_INTERNAL.mcOpenProject) || mcInternal.mcOpenProject;
    if (fn) {
      await fn(id);
    } else {
      setTimeout(() => {
        const retryFn = (window.__MC_INTERNAL && window.__MC_INTERNAL.mcOpenProject) || mcInternal.mcOpenProject;
        if (retryFn) retryFn(id);
      }, 100);
    }
    if (mcInternal.fitCanvas) mcInternal.fitCanvas();
  }

  function openNewProjectModal() {
    let backdrop = document.getElementById("mc-new-project-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "mc-new-project-backdrop";
      backdrop.innerHTML = `
        <div id="mc-new-project-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:16px;font-weight:700;color:#fff;">Buat Proyek</span>
            <button id="mc-new-proj-close" class="mc-sheet-close">
              <img src="/icons/mc_cancel.svg" alt="Close">
            </button>
          </div>

          <input type="text" id="mc-new-proj-title" class="mc-new-proj-title-input" value="Proyek Baru" placeholder="Nama Proyek">

          <div class="mc-aspect-holder">
            <div class="mc-aspect-card mc-aspect-16-9" data-aspect="16:9">
              <div class="mc-aspect-box"></div>
              <span>16:9</span>
            </div>
            <div class="mc-aspect-card mc-aspect-9-16 active" data-aspect="9:16">
              <div class="mc-aspect-box"></div>
              <span>9:16</span>
            </div>
            <div class="mc-aspect-card mc-aspect-4-5" data-aspect="4:5">
              <div class="mc-aspect-box"></div>
              <span>4:5</span>
            </div>
            <div class="mc-aspect-card mc-aspect-1-1" data-aspect="1:1">
              <div class="mc-aspect-box"></div>
              <span>1:1</span>
            </div>
            <div class="mc-aspect-card mc-aspect-4-3" data-aspect="4:3">
              <div class="mc-aspect-box"></div>
              <span>4:3</span>
            </div>
          </div>

          <div class="mc-settings-form" style="gap:10px;">
            <div class="mc-setting-row">
              <span class="mc-setting-label">Resolusi</span>
              <select id="mc-new-proj-res" class="mc-setting-control">
                <option value="1080">1080p FHD</option>
                <option value="720" selected>720p HD</option>
                <option value="480">480p SD</option>
              </select>
            </div>

            <div class="mc-setting-row">
              <span class="mc-setting-label">Frame Rate</span>
              <select id="mc-new-proj-fps" class="mc-setting-control">
                <option value="30" selected>30 fps</option>
                <option value="60">60 fps</option>
              </select>
            </div>

            <div class="mc-setting-row">
              <span class="mc-setting-label">Latar Belakang</span>
              <div class="mc-color-swatches" id="mc-new-proj-bg-holder">
                <div class="mc-color-swatch active" data-color="#000000" style="background:#000;" title="Hitam"></div>
                <div class="mc-color-swatch" data-color="#ffffff" style="background:#fff;" title="Putih"></div>
                <div class="mc-color-swatch" data-color="#808080" style="background:#808080;" title="Abu-abu"></div>
                <div class="mc-color-swatch" data-color="transparent" style="background:repeating-conic-gradient(#555 0% 25%, #222 0% 50%) 50% / 10px 10px;" title="Transparan"></div>
              </div>
            </div>
          </div>

          <button id="mc-new-proj-btn-submit" class="mc-new-proj-btn-create">BUAT PROYEK</button>

          <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:10px;display:flex;flex-direction:column;gap:8px;">
            <span style="font-size:11px;font-weight:700;color:#8c93a7;text-transform:uppercase;">Atau Impor Preset / Link</span>
            <div style="display:flex;gap:6px;">
              <input type="url" id="mc-modal-motioncraft-link" class="mc-import-input" style="background:#0f1118;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:0 10px;height:36px;flex:1;" placeholder="/proyek/<id> atau URL XML">
              <button id="mc-modal-btn-import" class="mc-import-btn" style="height:36px;">Buka</button>
            </div>
            <button id="mc-modal-btn-file-xml" class="mc-grid-btn" style="flex-direction:row;justify-content:center;height:36px;font-size:11px;padding:4px 8px;">
              <img src="/icons/mc_export_xml.svg" style="width:16px;height:16px;">
              <span>Pilih File XML (.xml / .xml2)</span>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      backdrop.querySelectorAll(".mc-aspect-card").forEach(c => {
        c.addEventListener("click", () => {
          backdrop.querySelectorAll(".mc-aspect-card").forEach(x => x.classList.remove("active"));
          c.classList.add("active");
        });
      });

      backdrop.querySelectorAll(".mc-color-swatch").forEach(s => {
        s.addEventListener("click", () => {
          backdrop.querySelectorAll(".mc-color-swatch").forEach(x => x.classList.remove("active"));
          s.classList.add("active");
        });
      });

      document.getElementById("mc-new-proj-close").addEventListener("click", () => {
        backdrop.classList.remove("open");
      });

      const modalImpBtn = document.getElementById("mc-modal-btn-import");
      const modalImpInput = document.getElementById("mc-modal-motioncraft-link");
      if (modalImpBtn && modalImpInput) {
        modalImpBtn.addEventListener("click", async () => {
          const link = modalImpInput.value.trim();
          if (!link) return;

          let errBox = document.getElementById("mc-modal-import-error");
          if (!errBox) {
            errBox = document.createElement("div");
            errBox.id = "mc-modal-import-error";
            errBox.style.cssText = "color:#ff6b6b;font-size:11px;line-height:1.4;margin-top:8px;background:rgba(255,107,107,0.1);border:1px solid rgba(255,107,107,0.25);border-radius:6px;padding:8px 10px;white-space:pre-wrap;display:none;";
            modalImpInput.parentElement.parentElement.appendChild(errBox);
          }
          errBox.style.display = "none";
          errBox.textContent = "";

          const prevBtnText = modalImpBtn.textContent;
          modalImpBtn.disabled = true;
          modalImpBtn.textContent = "Memuat...";

          try {
            if (window.MC && window.MC.loadPreset) {
              const newId = (mcInternal.mcNewId ? mcInternal.mcNewId() : generateLayerId());
              mcInternal.mcProjectId = newId;
              mcInternal.mcProjectId = newId;
        if (history.pushState) {
          mcInternal.mcProjectId = newId; history.pushState({ projectId: newId }, "", "/proyek/" + newId);
        }
              await window.MC.loadPreset(link);
              backdrop.classList.remove("open");
              const home = document.getElementById("mc-home-screen");
              const root = document.getElementById("mc-mobile-root");
              if (home) home.classList.add("hidden");
              if (root) root.style.display = "flex";
              const topTitle = document.getElementById("mc-project-title");
              if (topTitle && mcInternal.activeScene) topTitle.value = mcInternal.activeScene.title || "Preset Impor";
              if (mcInternal.fitCanvas) mcInternal.fitCanvas();
              if (mcInternal.mcScheduleSave) mcInternal.mcScheduleSave();
            }
          } catch (err) {
            errBox.textContent = err.message || "Gagal membuka link MotionCraft.";
            errBox.style.display = "block";
          } finally {
            modalImpBtn.disabled = false;
            modalImpBtn.textContent = prevBtnText;
          }
        });
      }

      const modalXmlBtn = document.getElementById("mc-modal-btn-file-xml");
      if (modalXmlBtn) {
        modalXmlBtn.addEventListener("click", () => {
          const fi = document.createElement("input");
          fi.type = "file";
          fi.accept = ".xml,.xml2,text/xml,application/xml";
          fi.onchange = async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            backdrop.classList.remove("open");
            const home = document.getElementById("mc-home-screen");
            const root = document.getElementById("mc-mobile-root");
            if (home) home.classList.add("hidden");
            if (root) root.style.display = "flex";
            if (window.MC && window.MC.loadPreset) {
              const newId = (mcInternal.mcNewId ? mcInternal.mcNewId() : generateLayerId());
              mcInternal.mcProjectId = newId;
              mcInternal.mcProjectId = newId;
        if (history.pushState) {
          mcInternal.mcProjectId = newId; history.pushState({ projectId: newId }, "", "/proyek/" + newId);
        }
              await window.MC.loadPreset(f);
              const topTitle = document.getElementById("mc-project-title");
              if (topTitle && mcInternal.activeScene) topTitle.value = mcInternal.activeScene.title || f.name.replace(/\.[^/.]+$/, "");
              if (mcInternal.fitCanvas) mcInternal.fitCanvas();
              if (mcInternal.mcScheduleSave) mcInternal.mcScheduleSave();
            }
          };
          fi.click();
        });
      }

      document.getElementById("mc-new-proj-btn-submit").addEventListener("click", async () => {
        const titleIn = document.getElementById("mc-new-proj-title");
        const title = (titleIn && titleIn.value.trim()) || "Proyek Baru";
        const aspectCard = backdrop.querySelector(".mc-aspect-card.active");
        const aspect = aspectCard ? aspectCard.dataset.aspect : "9:16";
        const resSelect = document.getElementById("mc-new-proj-res");
        const resVal = resSelect ? resSelect.value : "720";
        const dims = calcDimensions(aspect, resVal);
        const w = dims.w;
        const h = dims.h;

        const fpsIn = document.getElementById("mc-new-proj-fps");
        const fps = fpsIn ? parseInt(fpsIn.value, 10) : 30;
        const bgCard = backdrop.querySelector(".mc-color-swatch.active");
        const bgHex = bgCard ? bgCard.dataset.color : "#000000";

        let bgcolorHex = "ff000000";
        if (bgHex === "transparent") bgcolorHex = "00000000";
        else if (bgHex === "#ffffff") bgcolorHex = "ffffffff";
        else if (bgHex === "#808080") bgcolorHex = "ff808080";

        backdrop.classList.remove("open");

        const xml = `<?xml version="1.0" encoding="utf-8"?>
<scene title="${escapeHtml(title)}" width="${w}" height="${h}" exportWidth="${w}" exportHeight="${h}" bgcolor="${bgcolorHex}" totalTime="5000" fps="${fps}" modifiedTime="${Date.now()}" schema="1" format="motioncraft/1.0" retime="freeze" retimeAdaptFPS="false"></scene>`;

        const newId = (mcInternal.mcNewId ? mcInternal.mcNewId() : generateLayerId());
        mcInternal.mcProjectId = newId;
        mcInternal.mcProjectId = newId;
        if (history.pushState) {
          mcInternal.mcProjectId = newId; history.pushState({ projectId: newId }, "", "/proyek/" + newId);
        }

        try {
          await fetch("/api/project/" + newId, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: newId, name: title, xml, width: w, height: h, fps, uploads: [] })
          });
        } catch (e) {}

        if (window.MC && window.MC.loadPreset) {
          await window.MC.loadPreset(new File([xml], title + ".xml", { type: "text/xml" }));
        }

        const home = document.getElementById("mc-home-screen");
        const root = document.getElementById("mc-mobile-root");
        if (home) home.classList.add("hidden");
        if (root) root.style.display = "flex";

        const projTitleEl = document.getElementById("mc-project-title");
        if (projTitleEl) projTitleEl.value = title;
        if (mcInternal.fitCanvas) mcInternal.fitCanvas();
      });
    }

    backdrop.classList.add("open");
  }

  function checkInitialRoute() {
    const isProyek = /\/proyek\/([A-Za-z0-9_-]{8,64})/.test(location.pathname);
    const root = document.getElementById("mc-mobile-root");
    const home = document.getElementById("mc-home-screen");
    if (isProyek) {
      if (root) root.style.display = "flex";
      if (home) home.classList.add("hidden");
      const m = /\/proyek\/([A-Za-z0-9_-]{8,64})/.exec(location.pathname);
      if (m) {
        const id = m[1];
        if (mcInternal.mcProjectId !== id) {
          const fn = (window.__MC_INTERNAL && window.__MC_INTERNAL.mcOpenProject) || mcInternal.mcOpenProject;
          if (fn) {
            fn(id);
          } else {
            setTimeout(() => {
              const retryFn = (window.__MC_INTERNAL && window.__MC_INTERNAL.mcOpenProject) || mcInternal.mcOpenProject;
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
          const activeTab = home.querySelector(".mc-home-tab.active");
          if (activeTab) updateTabIndicator(activeTab);
        }, 60);
      }
    }
  }

registerUiAction('openNewProjectModal', openNewProjectModal);
export { updateTabIndicator, setupHomeScreen, loadHomeProjects, openProjectById, openNewProjectModal, checkInitialRoute };
