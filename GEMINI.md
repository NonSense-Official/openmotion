# ATURAN PERMANEN PENGEMBANGAN MOTIONCRAFT

1. MotionCraft adalah proyek jangka panjang, open source, proyek community dengan banyak maintainer; kode ditulis buat dibaca dan dirawat orang lain.
2. Struktur: satu package Rust, satu Cargo.toml, module di src/; workspace dan crates dilarang.
3. Spec v3 terkunci; executor tidak mendesain ulang dan tidak mengerjakan apa pun di luar spec dan prompt.
4. Data selalu dibaca dari file sumber: shapes dari folder shapes/, efek, kategori, dan parameter dari effects-catalog.json, fon dari MC_FONTS di mc-mobile-ui.js; hardcoded dilarang kecuali memang harus, dan tiap pengecualian wajib tertulis alasannya.
5. Bawaan nol komentar; komentar adalah pengecualian langka yang cuma boleh berisi alasan yang tidak kelihatan dari kode; banner, doc comment, dan komentar yang ngejelasin ulang kode dilarang.
6. Klaim tanpa artefak mentah dianggap tidak terjadi; error selalu dilaporkan mentah.
7. Kode web di luar folder desktop/ tidak boleh diubah; yang boleh dibuat dan diubah cuma GEMINI.md ini dan isi folder desktop/.
