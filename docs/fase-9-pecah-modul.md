# PROMPT GEMINI — MOTIONCRAFT FASE 9: PECAH MODUL (REFACTOR STRUKTURAL, NOL PERUBAHAN PERILAKU)

Kamu adalah eksekutor. Jalankan prompt ini dalam SATU run sampai selesai, tanpa bertanya, tanpa menunggu konfirmasi di tengah jalan. Kalau ada satu langkah yang buntu, berhenti di langkah itu, tulis kegagalannya apa adanya di laporan, dan jangan mengarang jalan keluar. Laporan yang jujur soal kegagalan lebih berharga daripada laporan sukses yang palsu. Semua klaim di laporanmu harus bisa diverifikasi dari artefak mentah yang kamu hasilkan sendiri di run ini: file, log, diff, screenshot. Klaim tanpa artefak dianggap tidak terjadi.

Fase ini beda dari semua fase sebelumnya. Fase 1 sampai 8 membangun fitur. Fase 9 TIDAK membangun fitur apa pun. Fase 9 hanya memecah kode yang sudah ada menjadi modul-modul kecil yang jelas tanggung jawabnya, tanpa mengubah perilaku program sedikit pun. Musuhmu di fase ini bukan kesulitan teknis, melainkan godaan untuk sekalian memperbaiki, sekalian membersihkan logika, sekalian mengganti nama yang menurutmu kurang bagus. Semua itu DILARANG. Kode yang pindah harus tiba di tempat barunya dalam keadaan sama persis. Satu-satunya perubahan yang boleh terjadi pada baris yang pindah adalah penyesuaian jalur impor dan penyesuaian visibilitas yang memang dipaksa oleh pemecahan modul, dan setiap perubahan semacam itu wajib tercatat di peta pindah.

Bukti utama fase ini adalah DIFF. Di akhir fase kamu wajib menghasilkan satu file diff lengkap yang memperlihatkan seluruh refactor, dari keadaan sebelum sampai keadaan sesudah, sehingga manusia bisa membaca diff itu dan memastikan sendiri bahwa yang terjadi hanya pemindahan kode. Tanpa diff itu, fase ini otomatis GAGAL, seberapa pun rapi hasil akhirnya.

---

## BAGIAN 1 — KONTEKS PROYEK

MotionCraft adalah proyek open source jangka panjang: penulisan ulang MotionCraft versi desktop sebagai aplikasi native, dibangun dari deob2 (versi web MotionCraft yang sudah di-deobfuscate) sebagai rujukan perilaku. Proyek ini akan dibaca, dipakai, dan dikembangkan oleh komunitas. Karena itu kode dinilai seperti pull request manusia di proyek open source sungguhan: file kecil dengan satu tanggung jawab yang jelas, nama yang bisa dipahami tanpa penjelasan, tanpa komentar yang tidak perlu, tanpa data hardcoded, dan struktur yang membuat kontributor baru bisa menemukan sesuatu dalam hitungan detik.

Keadaan proyek saat prompt ini ditulis: Fase 1 sampai Fase 8 sudah LOLOS semua. Fondasi, shell desktop, katalog efek, proyek XML dengan roundtrip identik, timeline dan viewer dan playback, inspector dan effect library dan parameter efek, editing timeline dengan undo redo, lalu layer dan asset browser, semuanya sudah jadi dan terverifikasi lewat jalur headless dan screenshot. Yang belum beres adalah bentuk kodenya. Seluruh kode desktop saat ini hanya terdiri dari 7 file di desktop/src/, dan file-file terbesarnya sudah melewati 1000 baris: ui.rs menampung semua panel antarmuka sekaligus, core.rs menampung model data, parser XML, evaluasi keyframe, dan operasi editing sekaligus. Keadaan ini terjadi karena fase-fase sebelumnya membatasi file mana saja yang boleh disentuh, jadi semua pekerjaan menumpuk di file yang sama. Itu bisa diterima selama pembangunan fitur, tapi tidak bisa dibiarkan sebagai bentuk akhir proyek open source.

Sebagai pembanding arah: proyek sejenis yang jadi patokan komunitas menyimpan kodenya dalam ratusan sampai ribuan file kecil, satu file satu pekerjaan. MotionCraft tidak perlu sampai seekstrem itu, tapi 7 file untuk aplikasi sebesar ini jelas salah bentuk. Fase 9 memperbaikinya sekarang, sebelum Fase 10 dan seterusnya menambah fitur lagi di atas fondasi yang bentuknya salah. Refactor dilakukan selagi perilaku program masih bisa dibuktikan identik dengan rangkaian regresi yang sudah ada; menunda refactor hanya membuat pembuktiannya makin mahal.

Satu hal yang harus kamu pegang dari awal sampai akhir: proyek ini SATU package Rust dengan SATU Cargo.toml. Tidak ada workspace. Tidak ada folder crates. Tidak ada pemecahan menjadi crate-crate terpisah. Pemecahan modul terjadi di dalam satu crate biner yang sama, lewat file-file modul di desktop/src/ dan subfolder modul bila perlu. Usulan apa pun yang mengubah struktur package ditolak sebelum ditulis.

## BAGIAN 2 — SUMBER DAN ATURAN TERKUNCI

Sumber kebenaran proyek, tidak berubah oleh fase ini:

1. SPEC Layout Desktop MotionCraft v3. Fase ini tidak mengimplementasikan pasal baru dari SPEC; SPEC hanya jadi konteks kenapa panel dan fungsi tertentu ada.
2. GEMINI.md di folder desktop/. Isinya 7 aturan permanen proyek. Baca sebelum mulai, patuhi selama run, jangan diubah.
3. LAPORAN-MOTIONCRAFT.md di folder desktop/. Laporan fase-fase sebelumnya ada di sana. Laporan Fase 9 ditambahkan di file yang sama dengan format di Bagian 10.
4. Kode desktop/src/ sebagaimana adanya di awal run ini. Itulah satu-satunya bahan refactor. Perilaku yang sudah terverifikasi di Fase 1 sampai 8 adalah perilaku yang wajib dipertahankan persis.
5. deob2 di folder proyek. Read-only mutlak. Fase ini pada dasarnya tidak membutuhkan deob2 sama sekali, karena tidak ada pertanyaan perilaku baru. Kalau di tengah refactor kamu merasa perlu membuka deob2 untuk memutuskan sesuatu, itu tanda kamu sedang mengubah perilaku, dan itu dilarang. Berhenti dan catat di laporan sebagai RUJUKAN TIDAK KETEMU versi fase ini: keputusan perilaku yang muncul di tengah refactor struktural.

Aturan kode proyek yang berlaku penuh di fase ini:

- Data selalu dari file sumber. Tidak ada daftar hardcoded baru. Refactor tidak boleh melahirkan konstanta daftar baru apa pun; konstanta yang sudah ada pindah apa adanya.
- Komentar: NOL. Default nol, dan fase ini tidak memberi pengecualian baru. Baris komentar yang sudah ada jumlahnya nol; hasil akhir juga harus nol. Dilarang menambah komentar header modul, komentar pemisah seksi, doc comment, atau komentar penjelasan selama memecah file. Nama modul dan nama item harus cukup jelas tanpa komentar.
- Nama jelas tanpa penjelasan. Nama modul baru dipilih dari kosakata yang sudah dipakai kode dan SPEC: nama panel, nama konsep model, nama operasi. Dilarang nama generik yang tidak mengatakan apa-apa.
- File kecil, satu pekerjaan per file. Ukuran panduan: file hasil pecahan sebaiknya di bawah 600 baris; file yang masih di atas itu wajib dijelaskan di laporan kenapa tidak bisa dipecah lebih jauh tanpa mengubah perilaku.
- Dilarang file penampung sisa. Nama seperti utils.rs, helpers.rs, common.rs, misc.rs DILARANG sebagai tempat membuang fungsi yang tidak jelas rumahnya. Setiap fungsi punya rumah berdasarkan tanggung jawabnya. Kalau sebuah fungsi benar-benar dipakai lintas modul dan tidak dimiliki satu tanggung jawab pun, catat kasusnya secara eksplisit di peta pindah dan beri nama modul sesuai isi sebenarnya.
- Tidak ada dependensi baru. Cargo.toml tidak berubah kecuali terbukti mutlak perlu, dan bila berubah alasannya ditulis di laporan dengan huruf besar di bagian perubahan di luar pemindahan. Harapan dasarnya: Cargo.toml identik sebelum dan sesudah.
- Build bersih: 0 warning, 0 error, dengan perintah build yang sama seperti fase-fase sebelumnya, output penuh masuk build.log.

## BAGIAN 3 — RUANG LINGKUP PERSIS

Yang BOLEH disentuh:

- Semua file .rs di dalam desktop/src/, termasuk membuat file .rs baru dan subfolder baru di dalam desktop/src/ untuk pengelompokan modul.
- desktop/bukti/ untuk artefak fase ini.
- LAPORAN-MOTIONCRAFT.md, hanya ditambah di bagian akhir, tidak mengubah isi lama.

Yang TIDAK boleh disentuh:

- desktop/preset/ dalam bentuk apa pun. Hash SHA-256 kedua preset adalah gerbang integritas fase ini.
- GEMINI.md.
- File SPEC dan file proyek lain di luar daftar boleh sentuh.
- deob2 (read-only mutlak, dan fase ini tidak perlu membacanya).
- Perilaku CLI: nama rute, format argumen, format output, dan isi output semua rute headless yang sudah ada. Byte per byte harus sama.
- Perilaku GUI: tata letak, label, urutan panel, keadaan awal, dan interaksi yang sudah terverifikasi di Fase 1 sampai 8.
- Model data: nama struct, nama field, tipe field, urutan field, dan representasi XML-nya. Field muted yang ditambahkan Fase 8 dan semua field sebelumnya pindah apa adanya.
- Semantik operasi: semua fungsi murni di core dan semua perilaku editing, undo redo, evaluasi, dan parsing mempertahankan masukan dan keluaran yang sama persis.

Kalau kamu menemukan sesuatu yang menurutmu bug selama membaca kode untuk refactor, JANGAN perbaiki. Catat di laporan di bagian TEMUAN DI LUAR RUANG LINGKUP, satu baris per temuan, tanpa mengubah kodenya. Memperbaiki bug di fase ini meracuni diff dan menghancurkan pembuktian nol perubahan perilaku.

## BAGIAN 4 — PEKERJAAN A: INVENTARIS DAN GOLDEN (SEBELUM MENYENTUH KODE)

Langkah pertama bukan memecah. Langkah pertama adalah membuktikan kamu tahu persis apa yang ada dan mengunci keadaan sebelum sebagai pembanding. Urutan ini tidak boleh dibalik: golden yang diambil sesudah kode disentuh tidak bernilai apa pun.

A1. Inventaris file. Tulis di laporan: daftar semua file di desktop/src/ di awal run, jumlah baris per file, dan untuk setiap file peta tanggung jawabnya berdasarkan isi sebenarnya: blok fungsi dan blok struct apa saja yang tinggal di file itu, dikelompokkan menurut pekerjaan. Peta ini yang jadi dasar peta modul target di Pekerjaan B. Inventaris ditulis dari membaca file, bukan dari ingatan fase sebelumnya.

A2. Salinan sebelum. Salin seluruh folder desktop/src/ ke desktop/bukti/src-sebelum/ sebelum satu baris pun diubah. Salinan ini bahan baku diff di Pekerjaan D dan jaring pengaman kalau refactor harus dibatalkan. Verifikasi salinan lengkap: jumlah file sama, dan hash per file cocok dengan aslinya; catat hasilnya di laporan.

A3. Golden headless. Jalankan SEMUA rute headless yang sudah ada sampai Fase 8, dengan masukan yang sama seperti yang dipakai laporan fase-fase sebelumnya, dan simpan setiap output mentahnya ke desktop/bukti/golden-sebelum/. Rute yang wajib masuk golden: --report, --load, --roundtrip, --eval, --effects, --set-param, --edit, --layers, --layer-ops, --media. Untuk rute yang menghasilkan file XML, simpan file hasilnya juga. Untuk rute yang mencetak ke stdout, simpan stdout apa adanya ke file teks per rute. Nama file golden menyebut nama rutenya. Tidak boleh ada rute yang dilewati dengan alasan apa pun; rute yang gagal di keadaan sebelum justru paling penting dicatat apa adanya, karena keadaan sesudah harus gagal dengan cara yang sama persis.

A4. Golden GUI. Ambil screenshot keadaan GUI yang sama seperti bukti fase-fase sebelumnya, minimal: shell default, timeline dalam keadaan terisi dari preset contoh, inspector dengan satu layer terpilih, asset browser. Simpan ke desktop/bukti/golden-sebelum/ dengan nama yang jelas. Screenshot ini pembanding visual di Pekerjaan E.

A5. Hash preset. Hitung SHA-256 preset/Beraksi.xml dan preset/TestVideo.xml, catat di laporan. Nilai acuan dari fase sebelumnya: Beraksi 09e3d439478393ca4d5a1a7d26af8877ae36c1f83fc44bb6e756c5c7ea25867b, TestVideo 717598f6d6d3eac0d2de762de672a0d6ccb400c8f0d53c3b94042a24e5b5ce75. Kalau hash awal run ini beda dari acuan itu, berhenti dan laporkan; jangan refactor di atas preset yang sudah berubah.

## BAGIAN 5 — PEKERJAAN B: PETA MODUL TARGET

Berdasarkan inventaris Pekerjaan A, susun peta modul target dan tulis peta itu di laporan SEBELUM mulai memecah, supaya manusia bisa menilai rencananya sebelum hasilnya. Peta menyebut: setiap modul baru, tanggung jawabnya dalam satu kalimat, isi yang pindah ke sana (blok struct dan fungsi dari inventaris), dan modul lama asal setiap isi. Peta yang ditulis sesudah refactor selesai tidak diterima.

Arah pengelompokan yang diharapkan, disesuaikan dengan isi sebenarnya yang kamu temukan di inventaris:

- Model data inti (struct Project, Scene, Layer, EffectInstance, Keyframe, dan enum pendukungnya) menjadi modul model tersendiri, terpisah dari logika yang mengoperasikannya.
- Parsing dan serialisasi XML proyek menjadi modul xml tersendiri: yang membaca dan menulis format file tidak tinggal serumah dengan model atau dengan operasi editing.
- Evaluasi keyframe dan interpolasi easing menjadi modul evaluasi tersendiri.
- Operasi murni atas scene dan layer (split, trim, extend, keyframe tambah hapus, bookmark, align, dan operasi layer Fase 8: duplikat, salin tempel, gaya, grup, parenting, mute) menjadi modul operasi, boleh dipecah lagi menurut kelompok operasi bila ukurannya menuntut.
- Katalog (efek, shapes, fonts) tetap modul katalog tersendiri; pecah hanya bila inventaris menunjukkan ada tanggung jawab asing menumpang di dalamnya.
- Antarmuka dipecah per panel atau per kelompok panel yang kohesif: shell dan dock, timeline, viewer, inspector, effect library, asset browser, tab proyek dan audio, daftar layer dan scene tree. Setiap panel satu file. Kode keadaan bersama antarmuka (seleksi, snapshot undo redo, sinkronisasi antar panel) menjadi modul keadaan UI tersendiri, bukan disebar dan bukan ditumpuk di file panel terbesar.
- main.rs menjadi tipis: hanya titik masuk, deklarasi modul, dan perutean CLI. Badan logika rute headless pindah ke modul cli tersendiri per kelompok rute bila ukurannya menuntut, dengan format output yang sama persis.
- Akar crate menata modul dengan deklarasi mod yang eksplisit. Bila pengelompokan memakai subfolder, gunakan file mod.rs atau pola modul bernama folder sesuai konvensi edisi Rust yang dipakai proyek, konsisten satu pola saja.

Aturan main pemecahan:

- Pindah dulu, jangan tulis ulang. Isi modul baru adalah salinan baris yang sudah ada. Penulisan ulang fungsi dengan kata-katamu sendiri, walau maksudnya sama, adalah perubahan perilaku yang menyamar dan dilarang.
- Satu-satunya suntingan yang diizinkan pada baris yang pindah: jalur use dan impor, awalan visibilitas (pub, pub(crate)) sejauh yang dipaksa struktur modul baru, dan kualifikasi jalur pemanggilan (misalnya nama::fungsi) di titik panggil. Setiap jenis suntingan ini dicatat polanya di peta pindah, bukan diklaim tidak ada.
- Urutan field struct, urutan varian enum, urutan item dalam file sejauh yang masuk akal, dan urutan deklarasi dipertahankan. Mengurutkan ulang demi kerapian adalah perubahan yang tidak perlu dan mengotori diff.
- Tidak ada penggabungan fungsi, tidak ada pemecahan fungsi, tidak ada penggantian nama fungsi atau variabel lokal selama pemindahan. Nama yang menurutmu jelek dicatat di laporan sebagai temuan, bukan diganti.
- Siklus antar modul diselesaikan dengan memindahkan pemilik data ke tempat yang benar menurut inventaris, bukan dengan jalan pintas visibilitas publik untuk semua hal. pub(crate) adalah alat utama; pub penuh hanya bila keadaan sebelum memang begitu atau bila titik masuk biner menuntutnya, dan alasannya tercatat.

### Rincian arah per wilayah kode

Supaya peta modul targetmu tidak berhenti sebagai daftar nama, berikut rincian arah untuk tiga wilayah besar. Rincian ini adalah arah, bukan cetakan: bila inventaris menunjukkan isi sebenarnya berbeda, inventaris yang menang, dan penyimpangan dari rincian ini ditulis alasannya di laporan.

Wilayah model dan format. Di core lama, model data, parser XML, serializer XML, dan evaluasi hidup bercampur. Pisahkan berdasarkan arah ketergantungan: model tidak bergantung pada siapa pun; xml bergantung pada model; evaluasi bergantung pada model; operasi bergantung pada model dan evaluasi. Arah ketergantungan ini yang menentukan rumah fungsi ketika sebuah fungsi terasa bisa tinggal di dua tempat: fungsi tinggal di modul terbawah yang masih bisa memahaminya tanpa menjangkau ke atas. Fungsi bantu parsing yang hanya dipakai parser tinggal di modul xml walau bentuknya umum; menaikkannya ke modul bersama hanya karena terlihat umum adalah awal lahirnya file penampung sisa. Atribut XML, nama elemen, dan string format apa pun yang ada di kode adalah data format: pindah persis, jangan diganti dengan konstanta baru berformat lain, jangan digabungkan, jangan dipecah.

Wilayah katalog. Katalog memuat tiga keluarga data (efek, shapes, fonts) dari file sumber. Bila ketiganya saat ini tinggal satu file dengan pola muat yang mirip, godaan untuk mengabstraksikannya menjadi satu pemuat generik akan muncul. Tahan godaan itu: abstraksi baru adalah logika baru, dan logika baru di luar ruang lingkup. Pecah katalog per keluarga data hanya bila ukuran file menuntutnya, dengan pola muat masing-masing pindah apa adanya, pengulangan pola dan semuanya. Pengulangan yang jujur lebih baik daripada abstraksi yang mengubah perilaku diam-diam.

Wilayah antarmuka. ui.rs adalah file terbesar dan paling terhubung, karena semua panel berbagi keadaan: seleksi saat ini, proyek yang terbuka, snapshot undo redo, dan sinkronisasi antar panel. Pecah panel satu per satu, dan perlakukan keadaan bersama sebagai warga kelas satu: keadaan itu mendapat modulnya sendiri lebih dulu, sebelum panel pertama dipindah, supaya panel-panel meminjam dari satu rumah yang jelas dan bukan saling mengimpor antar panel. Panel tidak boleh mengimpor panel lain; panel hanya bicara dengan keadaan bersama dan dengan model serta operasi. Bila keadaan sebelum menunjukkan panel memang saling memanggil secara langsung, catat pola itu di peta pindah dan selesaikan lewat keadaan bersama dengan pemindahan murni, bukan dengan merancang ulang aliran datanya. Fungsi gambar (draw) dan fungsi logika interaksi yang tercampur dalam satu berkas panel dipindah bersama panelnya; memisahkan gambar dari logika di dalam panel adalah refactor babak kedua dan bukan urusan fase ini.

Wilayah titik masuk. main.rs saat ini memuat perutean CLI beserta badan beberapa rute. Keadaan akhir yang dituju: main.rs hanya menyatakan modul, membaca argumen, dan menyerahkan pekerjaan ke modul cli; setiap kelompok rute headless tinggal di modul cli-nya sendiri dengan fungsi yang badannya pindah apa adanya dari badan rute semula. String bantuan, pesan kesalahan, dan format keluaran rute adalah permukaan publik program: semuanya data yang pindah persis, termasuk spasi dan baris barunya.

## BAGIAN 6 — PEKERJAAN C: EKSEKUSI PECAH BERTAHAP

Pecah dalam tahapan kecil yang masing-masing bisa diverifikasi. Urutan tahapan yang diharapkan: pertama model dan xml dan evaluasi dari core lama, lalu operasi, lalu katalog bila perlu, lalu panel-panel ui satu per satu dari yang paling mandiri sampai yang paling terhubung, terakhir penipisan main dan modul cli. Kamu boleh menyesuaikan urutan berdasarkan inventaris, tapi penyesuaian itu ditulis di laporan beserta alasannya.

Di setiap tahapan:

1. Pindahkan isi tahap itu saja. Jangan mencampur dua tahap dalam satu gerakan.
2. Build. Harus 0 warning 0 error sebelum lanjut. Warning yang muncul karena refactor (impor tak terpakai, item mati) diselesaikan di tahap itu juga dengan menghapus sisa pemindahan, bukan dengan atribut penekan warning.
3. Jalankan subset regresi cepat yang relevan dengan tahap itu (minimal --report dan --roundtrip untuk tahap core, dan rute panel terkait untuk tahap ui bila ada rute headless-nya). Bandingkan dengan golden sebelum secara byte. Beda byte di tahap mana pun berarti berhenti, cari sebabnya dari diff tahap itu, dan perbaiki pemindahannya, bukan hasilnya.
4. Catat tahap itu di catatan kerja laporan: modul yang lahir, baris yang pindah (jumlah), dan hasil build serta regresi cepatnya.

Aturan berhenti: kesalahan build yang sama muncul 3 kali berturut-turut tanpa kemajuan berarti tahap itu dibatalkan, keadaan dikembalikan ke akhir tahap sebelumnya yang bersih (salinan sebelum dan catatan tahap membantumu), dan kegagalannya ditulis apa adanya. Dilarang keras menambal perilaku supaya build lewat: kalau sebuah fungsi tidak bisa pindah tanpa mengubah cara ia dipanggil dari banyak tempat, itu informasi tentang struktur, dan penyelesaiannya adalah penyesuaian jalur dan visibilitas, bukan menulis fungsi pembungkus baru yang mengubah alur. Fungsi pembungkus baru hanya boleh lahir bila ia murni meneruskan pemanggilan tanpa logika, dan kelahirannya tercatat di peta pindah.

Selama seluruh Pekerjaan C, folder preset tidak disentuh, file di luar daftar boleh sentuh tidak disentuh, dan tidak ada fitur yang ditambah, dikurangi, atau diubah namanya di permukaan CLI maupun GUI.

### Jebakan refactor yang sudah diketahui, hindari dari awal

Jebakan pertama: aturan orphan dan kepemilikan trait. Memindahkan implementasi trait atau fungsi bantu antar modul di crate biner jarang menimbulkan masalah kepemilikan, tapi memindahkan definisi ke submodul bisa mengubah jalur yang dipakai kode lain dan memancing perbaikan berlebihan. Obatnya selalu yang paling kecil: sesuaikan jalur di titik pakai, jangan pindahkan definisi kedua kalinya untuk menghindari satu baris use.

Jebakan kedua: visibilitas yang membengkak. Cara tercepat membuat potongan modul lolos build adalah menandai semua hal pub. Itu merusak hasil akhir: struktur modul yang semua pintunya terbuka lebar sama tidak terbacanya dengan monolit. Setiap tahap, periksa daftar item yang kamu buat pub atau pub(crate) karena pemindahan; daftar itu masuk catatan tahap. Item yang sebelum pemindahan bersifat privat di dalam file lama dan tidak dipakai modul lain harus tetap privat di rumah barunya. Yang dipakai lintas modul cukup pub(crate). Yang benar-benar pub hanya yang memang sudah pub sebelum refactor atau yang dipakai titik masuk.

Jebakan ketiga: item mati dan impor sisa. Sesudah pemindahan, file lama sering menyisakan use yang tidak terpakai dan fungsi yang sudah tidak dipanggil dari mana pun karena salinannya hidup di tempat baru. Keadaan akhir tidak boleh menyimpan dua salinan fungsi yang sama. Sebelum tahap dinyatakan selesai, buktikan tidak ada duplikasi: setiap fungsi dan struct dari inventaris punya tepat satu rumah di struktur final, dan peta pindah menunjukkan rumah itu. Fungsi yang ternyata memang sudah mati sebelum refactor (tidak dipanggil siapa pun di keadaan sebelum) TIDAK dihapus di fase ini; ia pindah bersama berkasnya dan kematiannya dicatat sebagai temuan. Menghapus kode mati adalah perubahan yang harus punya fasenya sendiri.

Jebakan keempat: godaan menata ulang. Mengurutkan use menurut abjad, mengelompokkan ulang item, menyelaraskan format dengan selera pribadi, semuanya mengotori diff dan tidak membeli apa pun. Satu pengecualian sempit: penyesuaian yang dilakukan alat format resmi proyek BILA proyek memang sudah memakainya sebelum fase ini dan keadaan sebelum sudah bersih terhadapnya. Bila keadaan sebelum tidak bersih terhadap formatter, jangan jalankan formatter sama sekali di fase ini; selisih format dicatat sebagai temuan.

Jebakan kelima: memecah terlalu halus. File berisi sepuluh baris yang hanya meneruskan ke file lain bukan modularitas, itu labirin. Modul baru harus punya isi yang pantas disebut satu pekerjaan. Bila hasil pecahanmu melahirkan file di bawah kurang lebih 40 baris yang bukan file deklarasi modul murni, pertanyakan kembali di catatan tahap: gabungkan ke tetangga terdekatnya yang satu tanggung jawab, dan tulis keputusan itu. Keseimbangan yang dicari: jauh lebih banyak dari 7 file, setiap file bisa diringkas tanggung jawabnya dalam satu kalimat tanpa kata dan yang kabur.

### Aturan pembatalan tahap

Pembatalan bukan kegagalan yang memalukan; pembatalan yang bersih adalah bagian dari metode. Syarat pembatalan yang sah: build tidak hijau sesudah tiga percobaan perbaikan pemindahan, atau regresi cepat menunjukkan beda byte yang tidak bisa dijelaskan dari diff tahap itu. Cara membatalkan: kembalikan file-file yang tersentuh tahap itu dari salinan sebelum dan dari hasil akhir tahap sebelumnya, build ulang sampai hijau, uji regresi cepat sampai identik, lalu tulis pembatalannya di catatan kerja dengan sebab teknisnya. Sesudah dibatalkan, tahap yang sama boleh dicoba ulang dengan potongan yang lebih kecil. Yang dilarang adalah melanjutkan ke tahap berikutnya di atas tahap yang belum hijau, dengan alasan apa pun. Utang tahap tidak pernah lunas dengan sendirinya; ia hanya menular.

## BAGIAN 7 — PEKERJAAN D: DIFF WAJIB

Ini bukti utama fase. Kerjakan sesudah Pekerjaan C selesai dan sebelum Pekerjaan E, dari bahan yang sudah kamu kunci di Pekerjaan A.

D1. Hasilkan diff lengkap antara desktop/bukti/src-sebelum/ dan desktop/src/ dalam format unified diff, satu file: desktop/bukti/fase9.diff. Kalau proyek ternyata berada di dalam repo git dengan keadaan sebelum terekam bersih, diff boleh dihasilkan dari git, tapi salinan sebelum tetap jadi acuan silang dan hasil akhirnya tetap satu file diff yang sama. Diff harus mencakup semua file yang berubah, lahir, dan hilang, tanpa pengecualian dan tanpa dipotong.

D2. Hasilkan statistik diff: jumlah file berubah, lahir, hilang; jumlah baris ditambah dan dihapus total; dan jumlah baris per file asal dan per file tujuan. Tulis statistik ini di laporan dan simpan juga sebagai desktop/bukti/fase9-stat.txt.

D3. Hasilkan peta pindah: desktop/bukti/peta-pindah.md. Isinya tabel pemindahan: untuk setiap modul baru, asal setiap blok isinya (file lama dan rentang itemnya), dan daftar pola suntingan yang terpaksa dilakukan (impor, visibilitas, kualifikasi jalur) dengan contoh nyata masing-masing satu. Peta pindah adalah tempat kamu menyatakan dengan jujur setiap baris yang TIDAK pindah apa adanya. Klaim umum seperti hampir semua sama tidak diterima; yang diterima adalah daftar pola suntingan yang konkret dan bisa diperiksa silang ke diff.

D4. Uji kejujuran diff: dari diff itu sendiri, manusia harus bisa merekonstruksi cerita fase ini: kode yang sama, rumah yang baru. Kalau diff menunjukkan perubahan pada literal string, angka, urutan field, nama item, atau badan fungsi di luar pola suntingan yang tercatat di peta pindah, itu temuan gagal. Temukan semuanya sendiri sebelum menulis laporan, klasifikasikan satu per satu: suntingan terpaksa yang tercatat, atau perubahan perilaku yang harus dibatalkan. Perubahan perilaku yang ditemukan di tahap ini dibatalkan dengan mengembalikan barisnya ke bentuk sebelum, lalu build dan regresi cepat diulang, lalu diff dihasilkan ulang dari keadaan final. Diff yang dilampirkan adalah diff keadaan final, bukan diff percobaan.

## BAGIAN 8 — PEKERJAAN E: VERIFIKASI NOL PERUBAHAN PERILAKU

Sesudah diff final bersih, buktikan perilaku identik secara menyeluruh:

E1. Regresi penuh. Jalankan semua rute headless yang sama dengan golden: --report, --load, --roundtrip, --eval, --effects, --set-param, --edit, --layers, --layer-ops, --media, dengan masukan yang sama persis seperti Pekerjaan A3. Simpan outputnya ke desktop/bukti/golden-sesudah/.

E2. Banding byte. Bandingkan setiap output golden-sesudah dengan golden-sebelum secara byte (hash per file pasangan). Hasil yang dituntut: identik semua. Satu saja beda berarti fase belum lolos: telusuri bedanya ke diff, tentukan apakah itu perubahan perilaku (batalkan) atau perbedaan yang memang sudah ada sebelum refactor dan tidak terkait (buktikan dari golden sebelum dan catatan fase asal). Tabel hasil banding per rute masuk laporan.

E3. Roundtrip preset. Ulangi pembuktian roundtrip Fase 4 pada kedua preset dari keadaan kode final: hasil serialisasi harus identik seperti sebelumnya, dan hash kedua preset sumber tetap sama dengan acuan Bagian 4 A5.

E4. GUI sesudah. Ambil screenshot yang sama dengan golden GUI sebelum, dari keadaan program yang sama, simpan ke desktop/bukti/ dengan nama pasangan yang jelas (misalnya shell-default-sesudah.png). Perbedaan visual apa pun dijelaskan; perbedaan yang tidak bisa dijelaskan dianggap perubahan perilaku.

E5. Audit aturan. Grep dan buktikan: 0 komentar di semua file .rs hasil akhir, 0 stub dan placeholder (pola todo, unimplemented, dan penanda sejenisnya), 0 daftar hardcoded baru (tunjukkan bahwa tidak ada literal daftar baru di diff), Cargo.toml tidak berubah (atau perubahan tercatat sesuai Bagian 2), dan jumlah file serta jumlah baris per file keadaan final tertulis lengkap di laporan.

E6. Build final dari bersih. Jalankan build penuh sekali lagi di akhir, output lengkap masuk desktop/bukti/build.log, 0 warning 0 error.

## BAGIAN 9 — GERBANG ANTI-HALUSINASI

Sepuluh gerbang ini wajib semua. Melompati satu gerbang membuat seluruh laporan tidak bisa dipercaya.

1. Semua angka di laporan (jumlah file, jumlah baris, jumlah rute, statistik diff) berasal dari output alat yang kamu jalankan di run ini (penghitung baris, hash, diff), bukan dari ingatan atau perkiraan. Angka yang tidak bisa kamu tunjukkan alatnya, jangan ditulis.
2. Golden sebelum diambil sebelum kode disentuh. Urutan waktu dibuktikan dari catatan kerja dan keberadaan salinan sebelum. Golden yang diambil belakangan membatalkan fase.
3. Diff yang dilampirkan adalah diff keadaan final terhadap salinan sebelum, lengkap dan tidak dipotong. Diff ringkasan buatan tangan bukan pengganti.
4. Setiap baris yang tidak pindah apa adanya tercatat sebagai pola suntingan di peta pindah. Tidak ada kategori lain-lain.
5. Tabel banding byte golden menyebut setiap rute satu per satu dengan hasil identik atau beda. Rute yang hilang dari tabel dianggap belum diuji.
6. Hash preset ditulis sebelum dan sesudah, dan keduanya sama dengan acuan fase sebelumnya.
7. Cargo.toml: nyatakan berubah atau tidak berubah. Berubah tanpa penjelasan huruf besar di laporan berarti gagal.
8. Tangkapan layar sesudah diambil dari build final, bukan dari build tengah refactor.
9. Tidak ada klaim perilaku identik untuk hal yang tidak punya pembanding. Yang tidak masuk golden dan tidak masuk screenshot dinyatakan belum terbukti, bukan diklaim aman.
10. Laporan ditulis dalam urutan format Bagian 10. Temuan gagal dan temuan di luar ruang lingkup ditulis di bagiannya masing-masing, tidak disembunyikan di tengah kabar baik.

## BAGIAN 10 — FORMAT LAPORAN DAN CHECKLIST LOLOS

Tambahkan laporan Fase 9 ke akhir LAPORAN-MOTIONCRAFT.md dengan urutan bagian persis seperti ini:

1. Ringkasan satu paragraf: apa yang dipecah, berapa file sebelum dan sesudah, dan verdict awalmu.
2. Inventaris sebelum: daftar file, baris per file, peta tanggung jawab per file.
3. Peta modul target sebagaimana direncanakan sebelum eksekusi.
4. Catatan kerja per tahap: modul lahir, baris pindah, hasil build dan regresi cepat per tahap.
5. Struktur final: daftar semua file hasil akhir, baris per file, tanggung jawab per file dalam satu kalimat.
6. Statistik diff dan ringkasan peta pindah, termasuk daftar pola suntingan terpaksa.
7. Tabel regresi dan banding byte golden per rute.
8. Bukti GUI: daftar screenshot sebelum dan sesudah berpasangan.
9. Audit aturan: hasil grep komentar, stub, hardcoded; keadaan Cargo.toml; hash preset sebelum dan sesudah.
10. Temuan di luar ruang lingkup (bug atau nama buruk yang kamu temukan tapi tidak kamu sentuh).
11. Hambatan dan kegagalan apa adanya, termasuk tahap yang dibatalkan bila ada.
12. Artefak: daftar semua file bukti yang dihasilkan fase ini dengan jalurnya.
13. Checklist LOLOS di bawah ini, diisi jujur satu per satu.

Checklist LOLOS Fase 9. Fase hanya LOLOS bila semua baris terpenuhi:

- Struktur akhir lebih dari 7 file dengan tanggung jawab yang jelas per file, tetap satu package dan satu Cargo.toml, tanpa workspace dan tanpa folder crates.
- Tidak ada file penampung sisa bernama generik; setiap modul bernama sesuai isinya.
- Diff lengkap keadaan final tersedia di bukti/fase9.diff dan konsisten dengan peta pindah.
- Semua rute headless Fase 1 sampai 8 identik byte per byte dengan golden sebelum.
- Roundtrip kedua preset identik dan hash sumber tidak berubah.
- Screenshot GUI sesudah cocok dengan sebelum pada keadaan yang sama.
- Build final 0 warning 0 error, tercatat di build.log.
- Komentar 0, stub 0, hardcoded baru 0.
- Tidak ada fitur ditambah, dikurangi, atau diganti namanya; tidak ada bug diperbaiki di tengah jalan.
- Laporan mengikuti format 13 bagian ini dan semua gerbang Bagian 9 terpenuhi.

Tutup laporan dengan satu baris verdict: LOLOS atau GAGAL, diikuti kata SELESAI TOTAL hanya bila LOLOS.

## BAGIAN 11 — DOKTRIN DEOB2

deob2 adalah rujukan perilaku proyek ini: versi web MotionCraft yang sudah di-deobfuscate, dan setiap jawaban perilaku dibaca dari sana, bukan ditebak. Sekitar 20 persen perilaku memang tidak ada di deob2; bagian itu tidak pernah ditebak, melainkan dilaporkan sebagai rujukan tidak ketemu. Doktrin ini tetap berlaku penuh, dan justru karena itu fase ini hampir tidak menyentuh deob2 sama sekali: refactor struktural tidak mengajukan pertanyaan perilaku baru. Setiap keputusan di fase ini adalah keputusan tentang rumah kode, bukan tentang perilaku. Bila di tengah pekerjaan muncul pertanyaan yang jawabannya perilaku (urutan evaluasi, nilai bawaan, semantik operasi), pertanyaan itu di luar fase ini: jangan putuskan, jangan buka deob2 untuk memutuskannya di run ini, catat pertanyaannya di temuan luar ruang lingkup, dan pertahankan perilaku kode apa adanya. Kode yang berjalan hari ini adalah kebenaran perilaku untuk fase ini; deob2 adalah kebenaran perilaku untuk fase fitur.

## BAGIAN 12 — BATAS CLEAN-ROOM XML

Definisi efek di folder effects proyek adalah karya berhak cipta milik MotionCraft Creative. Fase clean-room untuk menulis ulang definisi-definisi itu dari fakta fungsional murni adalah fase tersendiri di masa depan dengan promptnya sendiri, dan BUKAN bagian dari fase ini maupun fase mana pun yang sedang berjalan. Untuk fase ini batasnya sederhana: jangan menyentuh, memindahkan, menulis ulang, atau menjadikan definisi efek sebagai bahan refactor dalam bentuk apa pun. Yang boleh pindah di fase ini hanyalah kode Rust milik proyek ini sendiri. Katalog tetap memuat datanya dari file sumber seperti sebelumnya; cara memuat itu tidak berubah di fase ini. Kalau refactor modul katalog membuatmu ingin mengubah cara data efek dibaca atau ditulis, berhenti: itu perubahan perilaku dan di luar ruang lingkup.

## PENUTUP

Kerjakan dalam satu run: inventaris dan golden dulu, peta modul kedua, pecah bertahap ketiga dengan build dan regresi cepat di setiap tahap, diff dan peta pindah keempat, verifikasi penuh kelima, laporan terakhir. Jangan membalik urutan ini, jangan mengambil jalan pintas di gerbang mana pun, dan jangan mengklaim yang tidak bisa kamu tunjukkan artefaknya. Hasil akhir yang diharapkan sederhana untuk dikatakan dan mahal untuk dibuktikan: kode yang sama persis, tingkah laku yang sama persis, rumah yang jauh lebih jelas, dan selembar diff yang membuktikan ketiganya. Fase-fase sesudah ini akan berdiri di atas struktur yang kamu hasilkan; setiap jalan pintas yang kamu ambil hari ini menjadi utang yang dibayar fase berikutnya dengan bunga. Sebaliknya, struktur yang bersih dan terbukti identik membuat setiap fase fitur berikutnya lebih murah, lebih aman, dan lebih mudah dinilai manusia. Karena itu kerjakan fase ini seolah kamu sendiri yang akan mewarisi kodenya besok pagi, karena dalam arti yang sebenarnya, memang begitu: laporanmu dibaca, diffmu diperiksa, dan namamu sebagai eksekutor melekat pada hasilnya.
