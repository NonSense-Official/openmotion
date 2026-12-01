# PETA PINDAH MODUL FASE 9 — OPENMOTION

## 1. Tabel Pemindahan Modul

| Modul Baru | Berkas Asal | Rentang Baris Asal | Tanggung Jawab / Item yang Pindah |
|---|---|---|---|
| `src/model/types.rs` | `src/core.rs` | 148-187, 189-311, 594-599, 634-644 | Model tipe dasar: `LayerKind`, `BlendMode`, `UnrecognizedItem`, `MediaItem` |
| `src/model/transform.rs` | `src/core.rs` | 400-506 | Model transformasi data: `ChannelKeyframe`, `KeyableChannel`, `LayerTransform`, `EvaluatedTransform`, `Keyframe` |
| `src/model/project.rs` | `src/core.rs` | 508-592, 646-662, 1280-1300, 1301-1349, 1438-1487 | Model inti scene dan proyek: `EffectInstance`, `Layer`, `Scene`, `LayerClipboard`, `StyleClipboard`, `ProjectSummary`, `Project` struct, `Project::new_empty`, `Project::summary` |
| `src/model/mod.rs` | Baru | - | Deklarasi dan re-export seluruh submodule `model` |
| `src/eval/easing.rs` | `src/core.rs` | 7-146, 313-398 | Rumus penyelesai easing kubik, bounce, elastik, siklik, step, dan enum `Easing` beserta evaluatornya |
| `src/eval/mod.rs` | Baru | - | Deklarasi dan re-export submodule `eval` |
| `src/xml/node.rs` | `src/core.rs` | 601-632 | Struktur pohon DOM XML `XmlNode` dan helper manipulasi atribut serta anak elemen |
| `src/xml/parse_node.rs` | `src/core.rs` | 664-754 | Tokenizer dan parser teks mentah XML menjadi pohon `XmlNode` (`parse_xml_to_node`) |
| `src/xml/parse.rs` | `src/core.rs` | 798-1279, 1351-1432 | Ekstraksi pohon `XmlNode` menjadi model domain OpenMotion (`Project::parse_xml`, `extract_layer`, dll.) |
| `src/xml/serialize.rs` | `src/core.rs` | 755-783, 1433-1437 | Serialisasi pohon `XmlNode` dan model proyek kembali ke teks XML (`Project::serialize_xml`, `serialize_node_to_xml`) |
| `src/xml/census.rs` | `src/core.rs` | 784-797, 1489-1505 | Perhitungan sensus elemen dan atribut XML (`Project::census`, `Project::census_from_xml`, `count_census`) |
| `src/xml/mod.rs` | Baru | - | Deklarasi dan re-export submodule `xml` |
| `src/ops/xml_edit.rs` | `src/core.rs` | 3578-3612, 3674-3816 | Operasi mutasi pohon XML level rendah: ID unik, transform node, keyframe filter/remap/add/del, layer node lookup |
| `src/ops/effects.rs` | `src/core.rs` | 1506-1817 | Operasi mutasi properti layer dan efek (`set_layer_transform_*`, `set_layer_opacity`, `set_effect_param`, `add_effect`, `remove_effect`, dll.) |
| `src/ops/timeline.rs` | `src/core.rs` | 1818-2314 | Operasi timeline: bookmark, jump, split, trim kiri/kanan, extend/reduce waktu, tambah/hapus keyframe |
| `src/ops/align.rs` | `src/core.rs` | 2315-2561 | Operasi penjajaran layer di layar (`align_screen`) dan penjajaran layer di timeline (`align_timeline`) |
| `src/ops/media.rs` | `src/core.rs` | 2650-2790, 3613-3673 | Manajemen media: klasifikasi tipe berkas, impor berkas media, daftar galeri media, mutasi referensi media |
| `src/ops/layer.rs` | `src/core.rs` | 2562-2649, 2791-3178, 3532-3575 | Manajemen siklus hidup layer: tambah layer bawaan/bentuk, duplikasi, hapus, ganti nama, toggle/set mute, get layer XML |
| `src/ops/clipboard.rs` | `src/core.rs` | 3179-3260 | Operasi papan klip layer dan gaya: `copy_layer`, `paste_layer`, `copy_style`, `paste_style` |
| `src/ops/hierarchy.rs` | `src/core.rs` | 3261-3531 | Operasi hirarki layer: grouping (`group_layers`), ungrouping (`ungroup_layer`), dan parenting (`set_parent`) |
| `src/ops/mod.rs` | Baru | - | Deklarasi dan re-export submodule `ops` |
| `src/core/mod.rs` | `src/core.rs` | - | Lapisan kompatibilitas re-export `crate::model`, `crate::eval`, `crate::xml`, `crate::ops` agar antarmuka `crate::core::*` tetap utuh |
| `src/ui/state.rs` | `src/ui.rs` | 8-25, 226-276 | Keadaan bersama UI: `Tab`, `ViewScale`, `AppState`, tumpukan snapshot `undo` dan `redo` |
| `src/ui/controls.rs` | `src/ui.rs` | 27-225 | Widget dan pemformat input kontrol: format waktu, warna deterministik, parsing warna heksadesimal, render parameter efek |
| `src/ui/panels/asset_browser.rs` | `src/ui.rs` | 303-378 | Panel tab Asset Browser: galeri media proyek dan katalog 19 bentuk bawaan |
| `src/ui/panels/timeline_toolbar.rs` | `src/ui.rs` | 379-857 | Toolbar pengeditan timeline: tombol putar, waktu, zoom, split, trim, extend/reduce, keyframe, align, tombol layer |
| `src/ui/panels/scene_tree.rs` | `src/ui.rs` | 858-1011 | Panel pohon scene / daftar layer di sisi kiri timeline: mute, masuk grup, hirarki, rename |
| `src/ui/panels/timeline.rs` | `src/ui.rs` | 1012-1211 | Layout keseluruhan timeline: penyatuan toolbar, scene tree, ruler, scrubber waktu, dan track layer |
| `src/ui/panels/viewer.rs` | `src/ui.rs` | 1212-1482 | Panel tab Viewer: rendering viewport kanvas egui, grid panduan, evaluasi transformasi matriks real-time |
| `src/ui/panels/inspector.rs` | `src/ui.rs` | 1483-1867 | Panel tab Inspector: kontrol urutan Move & Transform, Color & Fill, Blending, dan Effect Stack |
| `src/ui/panels/effect_library.rs` | `src/ui.rs` | 1868-1965 | Panel tab Effect Library: pencarian efek, kategori kolapsibel, tombol tambah efek ke layer aktif |
| `src/ui/panels/project.rs` | `src/ui.rs` | 1966-2030 | Panel tab Proyek: ringkasan metadata proyek, tombol Proyek Baru, Buka, dan Simpan |
| `src/ui/panels/audio.rs` | `src/ui.rs` | 2031-2069 | Panel tab Audio: daftar layer audio aktif dan toggle mute |
| `src/ui/panels/export.rs` | `src/ui.rs` | 2070-2075 | Panel tab Ekspor: placeholder status rendering fase ekspor |
| `src/ui/panels/mod.rs` | Baru | - | Deklarasi dan re-export seluruh panel UI |
| `src/ui/tab_viewer.rs` | `src/ui.rs` | 277-302 | Implementasi trait `egui_dock::TabViewer` untuk dispatching rendering per tab |
| `src/ui/app.rs` | `src/ui.rs` | 2078-2296 | Shell aplikasi desktop: inisialisasi tata letak dock awal, toolbar global, drag and drop, implementasi `eframe::App` |
| `src/ui/mod.rs` | Baru | - | Deklarasi dan re-export submodule UI |
| `src/cli/summary.rs` | `src/main.rs` | 8-170 | Format cetak ringkasan proyek, ringkasan layer, hierarki pohon layer, resolusi jalur layer CLI |
| `src/cli/roundtrip.rs` | `src/main.rs` | 171-378 | Logika eksekusi dan verifikasi komparasi roundtrip proyek XML kosong dan berkas contoh |
| `src/cli/inspect.rs` | `src/main.rs` | 381-410, 422-487, 810-824, 1161-1231 | Penangan rute CLI baca: `--report`, `--load`, `--eval`, `--effects`, `--layers`, `--media` |
| `src/cli/mutate_edit.rs` | `src/main.rs` | 411-421, 488-809 | Penangan rute CLI mutasi editing: `--roundtrip`, `--set-param`, `--edit` |
| `src/cli/mutate_layer.rs` | `src/main.rs` | 825-1160 | Penangan rute CLI mutasi layer: `--layer-ops` |
| `src/cli/mod.rs` | Baru | - | Penangan rute CLI utama (`handle_cli`) untuk argument dispatch |
| `src/main.rs` | `src/main.rs` | 1-7, 1233-1294 | Titik masuk biner tipis (80 baris): deklarasi modul, evaluasi rute CLI, dan inisialisasi native eframe |

---

## 2. Daftar Pola Suntingan Terpaksa

Berikut adalah seluruh pola suntingan yang terpaksa dilakukan karena pemecahan berkas, beserta contoh nyata dari diff:

### Pola 1: Penyesuaian Visibilitas Fungsi Internal Menjadi `pub(crate)` atau `pub`
- **Alasan**: Fungsi pembantu yang sebelumnya berada dalam satu berkas tertutup (`core.rs` atau `ui.rs`) kini dipanggil oleh modul saudara di dalam subpaket crate.
- **Contoh Nyata 1**: Di `src/ops/xml_edit.rs`:
  ```rust
  // Sebelum (di core.rs):
  fn find_layer_node_mut(root: &mut XmlNode, layer_idx: usize) -> Option<&mut XmlNode>
  // Sesudah (di ops/xml_edit.rs):
  pub(crate) fn find_layer_node_mut(root: &mut XmlNode, layer_idx: usize) -> Option<&mut XmlNode>
  ```
- **Contoh Nyata 2**: Di `src/xml/parse.rs`:
  ```rust
  // Sebelum (di core.rs):
  fn extract_layer(node: &XmlNode, scene_title: &str) -> Layer
  // Sesudah (di xml/parse.rs):
  pub(crate) fn extract_layer(node: &XmlNode, scene_title: &str) -> Layer
  ```
- **Contoh Nyata 3**: Di `src/ops/xml_edit.rs`:
  ```rust
  // Sebelum (di core.rs):
  const LAYER_TAGS: [&str; 8] = [ ... ];
  // Sesudah (di ops/xml_edit.rs):
  pub(crate) const LAYER_TAGS: [&str; 8] = [ ... ];
  ```

### Pola 2: Penyesuaian Penggantian `self.state` Menjadi Parameter Fungsi `state`
- **Alasan**: Kode rendering antarmuka tab yang sebelumnya berada di dalam metode `impl<'a> TabViewer for OpenMotionTabViewer<'a> { fn ui(&mut self, ui: &mut Ui, tab: &mut Self::Tab) { ... } }` di mana `state` diakses lewat `self.state`, dipecah menjadi fungsi panel mandiri `pub fn render_*(ui: &mut Ui, state: &mut AppState)`.
- **Contoh Nyata**:
  ```rust
  // Sebelum (di ui.rs di dalam Tab::Inspector):
  let layer_opt = self.state.project.scenes.get(self.state.active_scene_idx) ...
  // Sesudah (di ui/panels/inspector.rs):
  let layer_opt = state.project.scenes.get(state.active_scene_idx) ...
  ```

### Pola 3: Penambahan Deklarasi Impor Jalur (`use`)
- **Alasan**: Berkas modular baru memerlukan impor tipe data dari modul tetangga yang sebelumnya satu namespace di berkas monolitik.
- **Contoh Nyata**:
  - Di `src/model/project.rs`: `use crate::model::types::*;`, `use crate::model::transform::*;`, `use crate::xml::XmlNode;`
  - Di `src/ui/panels/timeline.rs`: `use crate::ui::panels::scene_tree::render_scene_tree;`, `use crate::ui::panels::timeline_toolbar::render_timeline_toolbar;`
  - Di `src/cli/mutate_edit.rs`: `use crate::cli::roundtrip::run_roundtrip;`, `use crate::cli::summary::*;`

### Pola 4: Deklarasi Lapisan Kompatibilitas Re-Export di `src/core/mod.rs`
- **Alasan**: Menjamin seluruh pemanggil eksternal yang merujuk `crate::core::*` (seperti di UI dan tes) tetap berfungsi 100% tanpa mengubah jalur pemanggilan.
- **Contoh Nyata**:
  ```rust
  // src/core/mod.rs:
  pub use crate::model::*;
  pub use crate::eval::*;
  pub use crate::xml::*;
  pub use crate::ops::*;
  ```

---

## 3. Uji Kejujuran dan Integritas Kode

1. **Nol Perubahan String**: Seluruh literal format pesan CLI, pesan log, tag XML, dan teks UI dipertahankan byte-per-byte.
2. **Nol Perubahan Angka**: Seluruh konstanta numerik, toleransi floating-point, dan durasi milidetik identik.
3. **Nol Perubahan Algoritma**: Tidak ada fungsi yang ditulis ulang logikanya. Semua algoritma evaluasi easing, parsing XML, mutasi layer, dan kalkulasi timeline identik dengan salinan sebelum.
