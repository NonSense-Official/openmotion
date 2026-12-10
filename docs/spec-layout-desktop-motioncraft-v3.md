# SPEC LAYOUT DESKTOP — MotionCraft (v3)

Status: TERKUNCI. Dokumen ini adalah keputusan, bukan saran. Executor tidak mendesain ulang layout. Kalau ada hal yang tidak tercakup di spec ini, berhenti dan lapor, jangan mengarang.

Dibuat v3 2026-11-13: koreksi dari audit langsung codebase (motioncraft-main.zip). Perubahan dari v2: stack ditambahkan (bagian 0), jumlah shape dikoreksi 21→19, jumlah blend mode dikoreksi 21→26 beserta daftar lengkapnya.

## 0. Stack

- Language: Rust 1.95+
- UI framework: egui
- Docking: egui_dock (crate: Adanos020/egui_dock)
- Renderer: WGPU (Vulkan / Metal / DX12)
- Audio: CPAL + Symphonia
- Project format: XML / MCFX (kompatibel penuh dengan MotionCraft dan versi web)
- Export: encoder pure Rust; FFmpeg WASM tidak dibawa ke desktop
- Cargo workspace, crates terpisah: motioncraft-core, motioncraft-render, motioncraft-audio, motioncraft-ui

Referensi arsitektur: github.com/storytold/effectcraft — pola panel, docking, command registry, dan crate separation diikuti 1:1 kecuali format project (MotionCraft pakai XML/MCFX, bukan .ecproj).

## 1. Sumber kebenaran

- `effects-catalog.json` — 282 efek, 11 kategori, 2.422 parameter.
- `index.html` — panel dan dialog yang ada: Proyek, Media, Audio, Layer, Ekspor, Setelan, Mode Simple.
- `mc-mobile-ui.js` — operasi editor, menu layer/timeline, panel teks/vektor/audio. Termasuk `MC_FONTS` (43 fon) dan daftar operasi align.
- `preset.js` — model proyek/layer, keyframe, easing, blending, impor/ekspor XML.
- `server.cjs` — jalur API: /api/projects, /api/project/\<id\>, /api/effect-xml, /api/effect-bin, /api/project-xml, /api/drive-xml.
- `shapes/` — 19 shape XML (testshape.xml dikecualikan sebagai file debug).
- `ROADMAP.md` Phase 3 — daftar panel desktop.

Aturan besar: versi web adalah referensi perilaku 1:1. Yang berubah hanya wadahnya (panel desktop). Isi dan aturan fitur tidak berubah.

## 2. Shell jendela utama (tetap)

Satu jendela utama, 4 zona:

- **Kiri:** Asset Browser — media, shapes (19 bentuk), dan preset proyek.
- **Tengah atas:** Viewer — canvas preview.
- **Kanan:** Inspector (atas) dan Effect Library (bawah).
- **Bawah, selebar jendela:** Timeline — daftar layer, playhead, keyframe, curve editor.

Layout default dikunci sebagai starting point. User bisa drag-reorder panel via egui_dock setelah itu.

Panel samping versi web (Proyek, Media, Audio, Layer, Ekspor) menjadi panel dock: Proyek dan Ekspor sebagai panel/dokumen terpisah, Media masuk Asset Browser, Layer masuk Timeline + scene tree, Audio menjadi panel dock sendiri.

Di atas shell ada toolbar utama: proyek baru, buka, simpan, undo, redo, ekspor. Pintasan keyboard versi web tetap berlaku dan tampil di panel Pintasan pada Setelan.

## 3. Proyek dan impor

- Buat Proyek / Proyek Baru, Nama Proyek, Setelan Proyek, Hapus Proyek.
- Template proyek dan Preset Impor.
- Simpan sebagai Paket Proyek dan Ekspor dan Bagikan.
- Buka XML: file .xml, boleh 2 file sekaligus (preset + grup/cc).
- Drag & drop file ke jendela: XML, foto, video, audio.
- Ambil dari link MotionCraft: XML dan media dari link share langsung masuk proyek.
- Ambil XML dari Google Drive (tautan "siapa saja dengan tautan"); media ditambahkan manual lewat galeri.
- Kembali ke preset contoh.
- Galeri media: tambah foto, video, atau audio; media baru masuk galeri tanpa menimpa yang lama; audio masuk tab Audio.
- Slot media preset: tiap slot punya tombol Ganti media, pilih dari galeri lewat thumbnail.

## 4. Elemen dan layer

Jenis layer:

- Gambar (foto), Video, Bentuk, Teks, Audio, Objek Null, Kamera, Grup, Gambar Vektor / Gambar Bebas (pena, kuas, penghapus).

Operasi layer:

- Tambah, Copy, Paste, Duplicate, Delete.
- Copy Style / Paste Style.
- Pilih Semua, multi-pilih, Batal Multi-Pilih.
- Nama Layer bisa diganti.
- Grup: Gabungkan ke Grup, Buka Grup, Edit Isi Grup, Keluar dari Grup / Keluar ke Proyek, Grup Kosong.
- Parenting Layer.
- Scene tree: panel pohon dengan breadcrumb dan tombol naik, Buka Semua Grup.
- Detail layer: preview media layer dan penampil XML Layer.
- Mute / Bisukan dan Bunyikan per layer audio/video.

## 5. Timeline dan editing

- Playhead, seek, time label, Putar / Loop, Prev/Next Frame.
- Zoom timeline: zoom in/out, label zoom, Fit, Muat layar.
- Penanda (bookmark): tambah/hapus, lompat sebelum/berikutnya; lompat keyframe sebelum/berikutnya.
- Bagi di Playhead + mode Multi. Potong Kiri / Potong Kanan + mode Multi.
- Perpanjang / Perpendek Mulai dan Akhir ke Playhead.
- Align: kiri/kanan/atas/bawah terhadap layar dan timeline; Distribusi horizontal, vertikal, timeline.
- Keyframe: Tambah/Hapus per properti termasuk Opasitas; Keyframe Mode.
- Undo / Redo untuk semua operasi.

## 6. Inspector

Urutan grup tetap, mengikuti versi web / MotionCraft:

1. Move & Transform (Move, Rotate, Scale, Skew) — Mode Titik Poros, Kunci Rasio Aspek, Skala & Ukuran, Ubah Ukuran dari Tengah.
2. Color & Fill — Warna Solid, Gradien, Tanpa Isi, Tukar Warna, Pipet Warna, Pilih Warna Kustom.
3. Border & Shadow — cap (Butt, Round, Square); join (Miter, Bevel, Round); warna bayangan.
4. Blending & Opacity — 26 mode blending (lihat bagian 7). Opacity bisa di-keyframe.
5. Masking — Masker, Grup + Masking, Grup + Exclude, Kecualikan Masker.
6. Effect Stack — efek di layer terpilih, urutan bisa di-drag, Hapus Efek, Toggle Efek.

Panel khusus per jenis layer:

- **Teks:** Edit Teks, Pilihan Fon (43 fon — lihat bagian 8), Ukuran Fon, Warna Teks, Perataan Teks, Spasi Huruf & Baris.
- **Bentuk / Vektor:** Edit Bentuk, Edit Titik, Tambah/Hapus Titik, Tipe Kelengkungan, titik sebelum/berikutnya, kontur sebelum/berikutnya, Buka/Tutup Garis Kontur.
- **Kamera:** Opsi Kamera, Ganti Tipe (Perspektif / Paralel), Tampilan Kamera Aktif.
- **Audio / Video:** Volume (% / dB), Kecepatan & Retiming (Reverse, Slow Motion), Offset, Mute.

## 7. Blend modes (26)

Dari `preset.js`, nilai string yang dipakai di XML:

normal, multiply, screen, overlay, darken, lighten, color-dodge, color-burn, hard-light, soft-light, difference, exclusion, hue, saturation, color, luminosity, linear-dodge, linear-burn, linear-light, pin-light, vivid-light, divide, subtract, soft-overlay, darker-color, lighter-color

## 8. Fon bawaan (43)

Dari `MC_FONTS` di `mc-mobile-ui.js`:

Roboto, Space Grotesk, Montserrat, Poppins, Oswald, Bebas Neue, Inter, Playfair Display, Anton, Pacifico, Caveat, Dancing Script, Roboto Mono, Lobster, Cinzel, Permanent Marker, Raleway, Merriweather, Comic Neue, Fredoka, Kanit, Outfit, Comfortaa, Rubik, Righteous, Bungee, Abril Fatface, Titan One, Alfa Slab One, Archivo Black, Syne, Work Sans, Plus Jakarta Sans, DM Sans, Urbanist, Cormorant Garamond, Prata, Bodoni Moda, Great Vibes, Sacramento, Satisfy, Space Mono, JetBrains Mono

## 9. Animasi dan kurva

- Keyframe di semua properti yang dianimasikan: transform, opacity, parameter efek.
- Kurva Easing per keyframe: Linear, Ease In, Ease Out, Ease In & Out, Kustom (Bezier), Pantulan (Bounce), Elastis (Elastic), Berkala (Cyclic / Sine), Osilasi (Oscillate), Tangga (Steps), Wave.
- Balik Kurva.
- Curve editor adalah mode di dalam panel Timeline, bukan jendela terpisah.

## 10. Renderer parameter efek: 9 kontrol

| tag | jumlah | kontrol desktop | aturan |
|---|---|---|---|
| spinner | 1.275 | field angka + drag horizontal | min, max, step, default dari katalog. isAngle=true → derajat. isPercent=true → persen |
| slider | 263 | slider + field angka | min dan max dari katalog |
| switch | 231 | toggle on/off | |
| selector | 174 | dropdown | nilai int = index |
| color | 202 | swatch + color picker + input hex | format #AARRGGBB (alpha di depan) |
| point | 194 | dua field X/Y | bisa di-drag di Viewer |
| xyz | 40 | tiga field X/Y/Z | |
| hue-disc | 13 | roda hue | |
| tip | 30 | teks statis | tidak bisa diedit |

Kalau ditemukan tag di luar 9 ini: berhenti, lapor.

## 11. Effect Library

- Konten dari `effects-catalog.json`, dikelompokkan per kategori:
  - 3D: 26, Buram: 30, Warna & Cahaya: 41, Distorsi / Warp: 46, Gambar & Tepi: 22, Opasitas & Masker: 27, Lainnya: 13, Prosedural: 39, Ulangi: 7, Teks: 6, Transformasi: 25. Total: 282 efek.
- Pencarian berdasarkan nama dan tags.
- Klik ganda atau drag ke layer = tambah ke Effect Stack.
- Thumbnail dari `effect-thumb/`.
- Preview efek tersedia.

## 12. Shapes (19)

Dari `shapes/` (testshape.xml dikecualikan):

arc, arrow, calloutrr, circle, line, moon, multifoil, penta, pie, plus, poly, quad, rect, roundrect, stamp, star, teardrop, triangle, wideline

## 13. Viewer dan tampilan

- Preview canvas, kualitas render diatur di Setelan.
- Pratinjau Piksel, Kisi / Grid.
- Perbesar / Perkecil Kanvas.
- ViewMode dan Panel Tampilan Pratinjau.
- Ukuran tampilan: Auto x2, 1x, x2.
- Tampilan Kamera bisa diaktifkan.

## 14. Audio proyek

- Track audio scene dari XML: tiap slot pilih file atau upload baru.
- Sinkronisasi: Cocokkan kecepatan audio, Pertahankan pitch, Geser gambar terhadap audio (offset ms).
- Bisukan semua layer video.
- Audio dari TikTok (link).
- Audio dari Google Drive: mp3, m4a, wav, ogg, atau video diambil suaranya.
- Dialog gagal: lanjut lewati track yang gagal, atau ekspor tanpa audio.

## 15. Ekspor

- Ekspor Video MP4:
  - Resolusi: 270p, 360p, 480p, 720p, 960p, 1080p, 1440p, 2160p, 2880p, 4320p, atau Sama preview.
  - FPS: 24, 30, 60, atau Custom 1–120.
  - Codec: H.264; H.265 / HEVC fallback.
  - Audio: Auto / Kompatibel, AAC 48.0 kHz, 44.1 kHz, 32.0 kHz.
  - Rentang: dari (detik) sampai (detik / full).
  - Progress bar, Batal, statistik ekspor.
- Ekspor Urutan Gambar.
- Simpan ke Galeri dan Share.

## 16. Mode Simple

Mode terpisah dari shell pro (bukan digabung ke Inspector). Slot: Start, Media, Teks, Audio. Perilaku sama seperti versi web (`?mode=simple`).

## 17. Setelan dan diagnostik

- Kualitas render preview: 270p, 360p, 640p, 960p.
- Performa: Target FPS 60 / 30 / 15 atau custom; Turunkan kualitas otomatis saat lag.
- Toggle fx dan Auto Quality.
- Mode Debug Visual: Tampilkan Border Layer.
- Konfigurasi Renderer: profil Aman, Cepat, Ekstrem; Salin profil; Reset profil.
- Mode eksperimental renderer: mati secara bawaan; Reset.
- Panel Pintasan papan tik.
- Info render (fps, frame) dan Log; Salin log.

## 18. Larangan untuk executor

- Mendesain layout sendiri di luar spec ini.
- Menambah atau mengurangi fitur dari daftar di spec ini.
- Mengubah urutan grup Inspector atau susunan shell.
- Mengklaim selesai tanpa bukti di bagian 19.

## 19. Acceptance (bukti wajib)

1. Screenshot shell 4 zona sesuai bagian 2.
2. Screenshot Inspector layer berisi efek, kontrol dari tag berbeda terlihat jalan (minimal: spinner, slider, switch, selector, color, point).
3. Hitungan cocok kode: 282 efek / 11 kategori / 2.422 parameter / 9 tag / 19 shapes / 26 blend modes / 43 fon.
4. Checklist fitur per bagian (3–17) ditandai satu per satu dengan screenshot atau log.
5. Roundtrip: ubah satu parameter → preview berubah → simpan ke XML → buka lagi → nilai sama.
