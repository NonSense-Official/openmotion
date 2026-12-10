# Peta modul MotionCraft

Dokumen ini menjelaskan pembagian kerja di dalam folder aplikasi supaya
perubahan berikutnya tidak menumpuk di satu berkas besar. Kode sumbernya
terdiri dari 66 modul ES di `src/`, ditambah 12 berkas gaya per komponen di
`src/ui/styles/`. Tampilan antarmuka memakai hitam, putih, dan abu saja;
warna asli hanya muncul pada isi media dan gambar kecil efek.

## Arah ketergantungan

Modul disusun satu arah dan tidak boleh saling melingkar. Katalog dibaca
lebih dulu, lalu keadaan inti di `core/state.js`, kurva gerak di
`core/easing.js`, dan hitungan bentuk di `core/geometry-math.js`,
`core/geometry-scene.js`, serta `core/geometry.js`. Kelompok efek berdiri
sendiri, ekspor FFmpeg ada di `io/`, dan modul runtime inti mengikat
semuanya sebelum antarmuka di `ui/` dijalankan dari `main.js`. Halaman
pratinjau memakai jalur terpisah lewat `preview-main.js`.

## Pintu masuk

- `index.html` adalah kerangka halaman utama; gaya dan logikanya dimuat
  dari `src/ui/styles/index.css` dan `src/main.js`.
- `preview.html` adalah kerangka halaman pratinjau efek yang memuat
  `src/preview-main.js`.
- `src/main.js` menyalakan keadaan, runtime mesin, bilah alat desktop,
  panel pindah dan ubah bentuk, serta kerangka tampilan ponsel.
- `src/preview-main.js` mengatur halaman pratinjau efek.

## Katalog di `src/catalog/`

- `effects-catalog.js` memuat dan menyimpan katalog efek beserta
  kategorinya.
- `shapes-catalog.js` memuat definisi bentuk, perbandingan sisi, pilihan
  resolusi, FPS, dan latar bawaan proyek.
- `fonts-catalog.js` memuat daftar keluarga huruf `MC_FONTS`.

## Inti di `src/core/`

- `state.js` menyimpan keadaan pusat mesin dan permukaan API `MC`.
- `easing.js` menghitung kurva bezier kubik, langkah, pantulan berlebih,
  pegas, dan interpolasi keyframe.
- `geometry-math.js` membaca bentuk biner MCSH, konstanta konfigurasi,
  dan hitungan ubah bentuk 3D.
- `geometry-scene.js` membaca layer, scene, dan bentuk dari XML.
- `geometry.js` meneruskan ekspor dari dua modul geometri di atas.
- `runtime-shared.js` menjadi tempat bersama keadaan dan aksi runtime.
- `runtime-export.js` mengatur ekspor gabungan WebCodecs dan FFmpeg.
- `runtime-media.js` mengikat elemen panggung, konfigurasi percobaan,
  penanda sibuk, dan sinkronisasi media.
- `runtime-audio.js` mengurus putar audio, geser posisi, bentuk gelombang,
  dan meter volume.
- `runtime-effects-loader.js` memuat dan menyimpan biner serta XML efek.
- `runtime-scene-loader.js` memuat XML proyek dan menyiapkan media layer.
- `runtime-render.js` menjalankan lingkar render, menilai tiap frame, dan
  menggabungkan gambar di kanvas.
- `runtime-controls.js` mengurus kendali putar, zum dan geser timeline,
  pintasan papan tik, dan dialog setelan.
- `runtime-layers.js` menangani tambah, gandakan, belah, salin tempel,
  salin gaya, dan hapus layer.
- `runtime-project.js` menulis XML proyek, simpan dan muat penyimpanan,
  unggah media, dan setelan proyek.
- `runtime-props.js` memuat dan mengimpor huruf serta mengikat panel
  properti.
- `runtime-retime.js` mengatur kecepatan layer, ubah waktu, bekukan
  frame, balik arah, potong, dan bisukan.
- `runtime-fx-kf.js` membantu indeks dan pemeriksa efek serta operasi
  keyframe dan kurva.
- `engine-runtime.js` menyalakan 12 modul runtime dan meneruskan
  `getActiveScene`, `groupStackRef`, `getRuntimeRegistry`, dan
  `getRuntimeState`.

## Efek di `src/effects/`

- `xml-parser.js` membaca XML efek dan biner MCFX.
- `shader-compiler.js` menerjemahkan shader GLSL ES 1.00 dan 3.00.
- `script-runner.js` menjalankan efek skrip beserta keadaan teks, waktu,
  dan pemetaan parameternya.
- `webgl-programs.js` menyusun program shader, uniform, dan FBO.
- `webgl-layer-draw.js` menggambar layer 2D, bentuk, teks, bayangan,
  garis tepi, dan mengunggah tekstur.
- `webgl-compositor.js` menggabungkan layer dan mode campurannya.
- `webgl-passes.js` menjalankan tahapan efek dan penggabungan masker.
- `webgl-recorder.js` membantu perekaman video dan audio MediaBunny.
- `webgl-engine.js` merakit kelas `WebGLRenderEngine` dan meneruskan
  perekamnya.
- `preview-renderer.js` merender pratinjau efek secara mandiri untuk
  `preview.html`.

## Keluaran di `src/io/`

- `ffmpeg-export.js` memuat FFmpeg WASM, mengekspor frame, mengubah WAV,
  dan menggabungkan audio dengan video.

## Antarmuka di `src/ui/`

- `ui-store.js` menyimpan keadaan antarmuka bersama, memeriksa mode dok,
  dan mencatat aksi.
- `mobile-dom.js` dan `mobile-dom-overlays.js` menyediakan kerangka dan
  templat lapisan editor ponsel.
- `mobile-dock.js` mengatur tata letak dok yang menyesuaikan layar.
- `mobile-add-popup.js` menampilkan pilihan tambah layer.
- `mobile-events-playbar.js` menangani bilah putar, meter volume, salin
  tempel, mode tampilan, dan pilihan ganda.
- `mobile-events-layer.js` menangani induk layer, bilah aksi, panel
  sunting, dan subpanelnya.
- `mobile-shell.js` mengikat penyiapan antarmuka ponsel.
- Berkas `inspector-*.js` menggambar kelompok properti campuran, warna,
  tepi dan audio, ubah bentuk, kamera dan kecepatan, serta efek;
  `inspector.js` meneruskan semuanya.
- `move-transform-styles.js`, `move-transform-gizmo.js`, dan
  `move-transform.js` membentuk panel pindah dan ubah bentuk beserta
  pegangan di kanvas.
- `live-shape-widgets.js`, `live-shape.js`, dan `edit-points.js` menjadi
  penyunting bentuk langsung dan titik vektor.
- `drawing.js` menyediakan alat gambar bebas dan penghalus goresan.
- `project-settings.js` mengatur dialog setelan proyek dan ukuran kanvas.
- `export-sheet.js` mengatur lembar ekspor, dialog kemajuan, dan
  pratinjau hasil ekspor.
- `text-editor.js` mengatur dialog penyunting teks, penjelajah huruf, dan
  gaya teks.
- `curve-editor.js` menyediakan kanvas penyunting kurva gerak dan pilihan
  presetnya.
- `home-screen.js` menampilkan daftar proyek, dialog proyek baru, dan
  pengarahan alamat.
- `dom-formatting.js` membantu pelarian HTML, pembuatan id layer, kelas
  perbandingan sisi, dan hitungan ukuran.
- `desktop-undo-bridge.js`, `desktop-multi-select.js`, dan
  `desktop-toolbar.js` mengurus jembatan urungkan, bilah pilihan ganda,
  dan bilah atas desktop.

## Gaya di `src/ui/styles/`

Berkasnya adalah `index.css`, `tokens.css`, `navbar-stage.css`,
`timeline-addpopup.css`, `export-settings-modals.css`, `home-screen.css`,
`inspector-shapes-points.css`, `text-drawing.css`, `curve-speed-audio.css`,
`parent-camera-border.css`, `dock-layout.css`, dan `monochrome.css`.
