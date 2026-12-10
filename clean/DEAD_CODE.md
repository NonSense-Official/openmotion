# Catatan kode yang tidak terpakai

Tiga pembantu lama berikut sudah tidak dipanggil jalur aktif mana pun sejak
kode dipecah per modul. Namanya dicatat di sini supaya tidak dicari lagi saat
membersihkan modul inti dan antarmuka.

- `showMcProjectDialog` di `src/core/runtime-project.js`: dialog lama yang
  perannya kini dipegang `openNewProjectModal` di `src/ui/home-screen.js`.
- `mcFillRecent` di `src/core/runtime-project.js`: pengisi daftar proyek
  terakhir versi lama, tidak lagi ikut saat aplikasi mulai.
- `mcMultiTc` di `src/ui/desktop-multi-select.js`: penanda pilihan ganda
  versi lama, digantikan penyegaran panel secara penuh.
