mod core;
mod catalog;
mod render;
mod audio;
mod ui;
mod export;

fn print_project_summary(path: &str, project: &core::Project) {
    let summary = project.summary();
    println!("=== RINGKASAN PROYEK: {} ===", path);
    println!("Judul scene: {}", summary.title);
    println!("Lebar: {}", summary.width);
    println!("Tinggi: {}", summary.height);
    println!("FPS: {}", summary.fps);
    println!("Total waktu: {} ms", summary.total_time_ms);
    println!("Jumlah layer: {}", summary.total_layers);
    println!("Rincian jumlah layer per LayerKind:");
    for (k, c) in &summary.layer_kind_counts {
        println!("  - {}: {}", k.as_str(), c);
    }
    println!("Jumlah efek terpasang total: {}", summary.total_effects);
    println!("Jumlah keyframe total: {}", summary.total_keyframes);
    println!("Daftar item tidak dikenal (preset.js):");
    if project.unrecognized.is_empty() {
        println!("  (nol item tidak dikenal)");
    } else {
        for u in &project.unrecognized {
            println!("  - [{}] {} di {}", u.kind, u.name, u.location);
        }
    }
}

fn print_layers_summary(project: &core::Project) {
    if let Some(scene) = project.scenes.first() {
        for (idx, l) in scene.layers.iter().enumerate() {
            println!(
                "Layer {} '{}': masuk={}ms, keluar={}ms, kf: location={}, scale={}, rotation={}, opacity={}",
                idx,
                l.name,
                l.start_ms,
                l.end_ms,
                l.transform.location.kfs.len(),
                l.transform.scale.kfs.len(),
                l.transform.rotation.kfs.len(),
                l.transform.opacity.kfs.len(),
            );
        }
    }
}

fn print_layers_tree(project: &core::Project) {
    if let Some(root_scene) = project.scenes.first() {
        for (i, layer) in root_scene.layers.iter().enumerate() {
            let num_str = format!("{}", i + 1);
            let parent_str = project
                .get_layer_parent(0, i)
                .map(|p| format!(" (parent: {})", p))
                .unwrap_or_default();
            let mute_str = if layer.kind == core::LayerKind::Audio || layer.kind == core::LayerKind::Video {
                if layer.muted {
                    " [MUTE]"
                } else {
                    " [UNMUTE]"
                }
            } else {
                ""
            };
            println!(
                "[{}] {}: {} ({}ms - {}ms){}{}",
                num_str,
                layer.kind.as_str(),
                layer.name,
                layer.start_ms,
                layer.end_ms,
                mute_str,
                parent_str
            );
            if layer.kind == core::LayerKind::Grup {
                if let Some(sub_scene_idx) = project.find_group_scene_idx(0, i) {
                    if let Some(sub_scene) = project.scenes.get(sub_scene_idx) {
                        for (ci, child) in sub_scene.layers.iter().enumerate() {
                            let c_num_str = format!("{}.{}", i + 1, ci + 1);
                            let c_parent_str = project
                                .get_layer_parent(sub_scene_idx, ci)
                                .map(|p| format!(" (parent: {})", p))
                                .unwrap_or_default();
                            let c_mute_str = if child.kind == core::LayerKind::Audio || child.kind == core::LayerKind::Video {
                                if child.muted {
                                    " [MUTE]"
                                } else {
                                    " [UNMUTE]"
                                }
                            } else {
                                ""
                            };
                            println!(
                                "  [{}] {}: {} ({}ms - {}ms){}{}",
                                c_num_str,
                                child.kind.as_str(),
                                child.name,
                                child.start_ms,
                                child.end_ms,
                                c_mute_str,
                                c_parent_str
                            );
                        }
                    }
                }
            }
        }
    }
}

fn resolve_layer_path_cli(project: &core::Project, path_str: &str) -> Result<(usize, usize), String> {
    let parts: Vec<&str> = path_str.split('.').collect();
    if parts.is_empty() {
        return Err("Path layer kosong".to_string());
    }
    if let Ok(top_num) = parts[0].parse::<usize>() {
        if top_num == 0 {
            return Err("Nomor layer harus mulai dari 1".to_string());
        }
        let top_idx = top_num - 1;

        let root_scene = project
            .scenes
            .first()
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        if top_idx >= root_scene.layers.len() {
            return Err(format!("Layer {} tidak ditemukan di scene proyek", top_num));
        }

        if parts.len() == 1 {
            Ok((0, top_idx))
        } else if parts.len() == 2 {
            let child_num: usize = parts[1]
                .parse()
                .map_err(|_| format!("Nomor anak layer '{}' tidak valid", parts[1]))?;
            if child_num == 0 {
                return Err("Nomor anak layer harus mulai dari 1".to_string());
            }
            let child_idx = child_num - 1;
            let sub_idx = project
                .find_group_scene_idx(0, top_idx)
                .ok_or_else(|| format!("Layer {} bukan grup atau tidak memiliki subscene", top_num))?;
            let sub_scene = project
                .scenes
                .get(sub_idx)
                .ok_or_else(|| "Subscene tidak ditemukan".to_string())?;
            if child_idx >= sub_scene.layers.len() {
                return Err(format!("Anak layer {} tidak ditemukan di grup {}", child_num, top_num));
            }
            Ok((sub_idx, child_idx))
        } else {
            Err(format!("Kedalaman path '{}' tidak didukung", path_str))
        }
    } else {
        let root_scene = project
            .scenes
            .first()
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        for (i, l) in root_scene.layers.iter().enumerate() {
            if l.name == path_str {
                return Ok((0, i));
            }
        }
        Err(format!("Layer dengan nama '{}' tidak ditemukan", path_str))
    }
}

fn test_empty_project_roundtrip() {
    let p_empty = core::Project::new_empty();
    let xml_empty = p_empty.serialize_xml().unwrap_or_default();
    let p_empty_round = core::Project::parse_xml(&xml_empty).unwrap_or_else(|e| {
        eprintln!("Gagal mem-parsing ulang proyek kosong: {}", e);
        std::process::exit(1);
    });
    let s1 = p_empty.summary();
    let s2 = p_empty_round.summary();
    let match_ok = s1 == s2 && p_empty.census() == p_empty_round.census();
    println!(
        "Uji Proyek Kosong: serialize dan parse ulang menghasilkan model {}",
        if match_ok {
            "identik (COCOK)"
        } else {
            "TIDAK COCOK"
        }
    );
}

fn run_roundtrip(input_path: &str, output_path: &str) {
    let content = std::fs::read_to_string(input_path).unwrap_or_else(|e| {
        eprintln!("Gagal membaca berkas sumber {}: {}", input_path, e);
        std::process::exit(1);
    });

    let p1 = core::Project::parse_xml(&content).unwrap_or_else(|e| {
        eprintln!("Gagal mem-parsing berkas sumber {}: {}", input_path, e);
        std::process::exit(1);
    });

    let out_xml = p1.serialize_xml().unwrap_or_else(|e| {
        eprintln!("Gagal men-serialize proyek: {}", e);
        std::process::exit(1);
    });

    if let Some(parent) = std::path::Path::new(output_path).parent() {
        let _ = std::fs::create_dir_all(parent);
    }

    std::fs::write(output_path, &out_xml).unwrap_or_else(|e| {
        eprintln!("Gagal menulis berkas keluaran {}: {}", output_path, e);
        std::process::exit(1);
    });

    let round_content = std::fs::read_to_string(output_path).unwrap_or_else(|e| {
        eprintln!("Gagal membaca berkas keluaran {}: {}", output_path, e);
        std::process::exit(1);
    });

    let p2 = core::Project::parse_xml(&round_content).unwrap_or_else(|e| {
        eprintln!("Gagal mem-parsing berkas keluaran {}: {}", output_path, e);
        std::process::exit(1);
    });

    let s1 = p1.summary();
    let s2 = p2.summary();

    println!("=== ROUNDTRIP: {} -> {} ===", input_path, output_path);
    println!("PERBANDINGAN MODEL (Sumber vs Hasil Roundtrip):");
    println!(
        "  Judul scene: '{}' vs '{}' ({})",
        s1.title,
        s2.title,
        if s1.title == s2.title {
            "COCOK"
        } else {
            "BEDA"
        }
    );
    println!(
        "  Lebar: {} vs {} ({})",
        s1.width,
        s2.width,
        if s1.width == s2.width {
            "COCOK"
        } else {
            "BEDA"
        }
    );
    println!(
        "  Tinggi: {} vs {} ({})",
        s1.height,
        s2.height,
        if s1.height == s2.height {
            "COCOK"
        } else {
            "BEDA"
        }
    );
    println!(
        "  FPS: {} vs {} ({})",
        s1.fps,
        s2.fps,
        if s1.fps == s2.fps {
            "COCOK"
        } else {
            "BEDA"
        }
    );
    println!(
        "  Total waktu: {} ms vs {} ms ({})",
        s1.total_time_ms,
        s2.total_time_ms,
        if s1.total_time_ms == s2.total_time_ms {
            "COCOK"
        } else {
            "BEDA"
        }
    );
    println!(
        "  Jumlah layer: {} vs {} ({})",
        s1.total_layers,
        s2.total_layers,
        if s1.total_layers == s2.total_layers {
            "COCOK"
        } else {
            "BEDA"
        }
    );
    println!("  Rincian per LayerKind:");
    for (k, c1) in &s1.layer_kind_counts {
        let c2 = s2
            .layer_kind_counts
            .iter()
            .find(|(k2, _)| k2 == k)
            .map(|(_, c)| *c)
            .unwrap_or(0);
        println!(
            "    - {}: {} vs {} ({})",
            k.as_str(),
            c1,
            c2,
            if *c1 == c2 { "COCOK" } else { "BEDA" }
        );
    }
    println!(
        "  Jumlah efek terpasang total: {} vs {} ({})",
        s1.total_effects,
        s2.total_effects,
        if s1.total_effects == s2.total_effects {
            "COCOK"
        } else {
            "BEDA"
        }
    );
    println!(
        "  Jumlah keyframe total: {} vs {} ({})",
        s1.total_keyframes,
        s2.total_keyframes,
        if s1.total_keyframes == s2.total_keyframes {
            "COCOK"
        } else {
            "BEDA"
        }
    );

    let (elems_src, attrs_src) = p1.census();
    let (elems_out, attrs_out) = p2.census();

    println!("\nSENSUS ELEMEN (Sumber vs Hasil Roundtrip):");
    let all_elem_keys: std::collections::BTreeSet<String> = elems_src
        .keys()
        .chain(elems_out.keys())
        .cloned()
        .collect();
    for k in all_elem_keys {
        let v1 = elems_src.get(&k).copied().unwrap_or(0);
        let v2 = elems_out.get(&k).copied().unwrap_or(0);
        println!(
            "  {}: {} vs {} ({})",
            k,
            v1,
            v2,
            if v1 == v2 { "COCOK" } else { "BEDA" }
        );
    }

    println!("\nSENSUS ATRIBUT (Sumber vs Hasil Roundtrip):");
    let all_attr_keys: std::collections::BTreeSet<String> = attrs_src
        .keys()
        .chain(attrs_out.keys())
        .cloned()
        .collect();
    for k in all_attr_keys {
        let v1 = attrs_src.get(&k).copied().unwrap_or(0);
        let v2 = attrs_out.get(&k).copied().unwrap_or(0);
        println!(
            "  {}: {} vs {} ({})",
            k,
            v1,
            v2,
            if v1 == v2 { "COCOK" } else { "BEDA" }
        );
    }

    println!("\nDAFTAR ITEM TIDAK DIKENAL (PRESET.JS):");
    if p1.unrecognized.is_empty() {
        println!("  (nol item tidak dikenal)");
    } else {
        for u in &p1.unrecognized {
            println!("  - [{}] {} di {}", u.kind, u.name, u.location);
        }
    }

    test_empty_project_roundtrip();
}

fn main() -> eframe::Result {
    let args: Vec<String> = std::env::args().collect();
    if args.iter().any(|arg| arg == "--report") {
        match catalog::count_report() {
            Ok(report) => {
                catalog::print_report(&report);
                std::process::exit(0);
            }
            Err(e) => {
                eprintln!("Error katalog: {}", e);
                std::process::exit(1);
            }
        }
    } else if let Some(pos) = args.iter().position(|arg| arg == "--load") {
        let files: Vec<&str> = args[pos + 1..].iter().map(|s| s.as_str()).collect();
        if files.is_empty() {
            eprintln!("Argumen --load membutuhkan minimal satu jalur berkas XML");
            std::process::exit(1);
        }
        for file in &files {
            let content = std::fs::read_to_string(file).unwrap_or_else(|e| {
                eprintln!("Gagal membaca {}: {}", file, e);
                std::process::exit(1);
            });
            let project = core::Project::parse_xml(&content).unwrap_or_else(|e| {
                eprintln!("Gagal mem-parsing {}: {}", file, e);
                std::process::exit(1);
            });
            print_project_summary(file, &project);
        }
        test_empty_project_roundtrip();
        std::process::exit(0);
    } else if let Some(pos) = args.iter().position(|arg| arg == "--roundtrip") {
        let input_path = args.get(pos + 1).unwrap_or_else(|| {
            eprintln!("Argumen --roundtrip membutuhkan jalur berkas masukan");
            std::process::exit(1);
        });
        let output_path = args.get(pos + 2).unwrap_or_else(|| {
            eprintln!("Argumen --roundtrip membutuhkan jalur berkas keluaran");
            std::process::exit(1);
        });
        run_roundtrip(input_path, output_path);
        std::process::exit(0);
    } else if let Some(pos) = args.iter().position(|arg| arg == "--eval") {
        let file = args.get(pos + 1).unwrap_or_else(|| {
            eprintln!("Argumen --eval membutuhkan jalur berkas XML");
            std::process::exit(1);
        });
        let time_str = args.get(pos + 2).unwrap_or_else(|| {
            eprintln!("Argumen --eval membutuhkan waktu dalam milidetik (time_ms)");
            std::process::exit(1);
        });
        let time_ms: i64 = time_str.parse().unwrap_or_else(|e| {
            eprintln!("Gagal mem-parsing time_ms '{}': {}", time_str, e);
            std::process::exit(1);
        });
        let content = std::fs::read_to_string(file).unwrap_or_else(|e| {
            eprintln!("Gagal membaca berkas {}: {}", file, e);
            std::process::exit(1);
        });
        let project = core::Project::parse_xml(&content).unwrap_or_else(|e| {
            eprintln!("Gagal mem-parsing berkas {}: {}", file, e);
            std::process::exit(1);
        });
        for scene in &project.scenes {
            for layer in &scene.layers {
                let t = layer.evaluate_transform(time_ms);
                println!(
                    "{}, {}, {:.6}, {:.6}, {:.6}, {:.6}, {:.6}, {:.6}",
                    layer.name,
                    layer.kind.as_str(),
                    t.pos_x,
                    t.pos_y,
                    t.rotation,
                    t.scale_x,
                    t.scale_y,
                    t.opacity
                );
            }
        }
        std::process::exit(0);
    } else if let Some(pos) = args.iter().position(|arg| arg == "--effects") {
        let file = args.get(pos + 1).unwrap_or_else(|| {
            eprintln!("Argumen --effects membutuhkan jalur berkas XML");
            std::process::exit(1);
        });
        let content = std::fs::read_to_string(file).unwrap_or_else(|e| {
            eprintln!("Gagal membaca berkas {}: {}", file, e);
            std::process::exit(1);
        });
        let project = core::Project::parse_xml(&content).unwrap_or_else(|e| {
            eprintln!("Gagal mem-parsing berkas {}: {}", file, e);
            std::process::exit(1);
        });
        if let Some(scene) = project.scenes.first() {
            for layer in &scene.layers {
                if layer.effects.is_empty() {
                    println!("{}: (nol efek)", layer.name);
                } else {
                    let eff_strs: Vec<String> = layer
                        .effects
                        .iter()
                        .map(|e| format!("{} ({} param)", e.effect_id, e.property_count()))
                        .collect();
                    println!("{}: {}", layer.name, eff_strs.join(", "));
                }
            }
        }
        std::process::exit(0);
    } else if let Some(pos) = args.iter().position(|arg| arg == "--set-param") {
        let file = args.get(pos + 1).unwrap_or_else(|| {
            eprintln!("Argumen --set-param membutuhkan: <file> <indeks_layer> <indeks_efek> <id_parameter> <nilai> <file_keluar>");
            std::process::exit(1);
        });
        let layer_idx_str = args.get(pos + 2).unwrap_or_else(|| {
            eprintln!("Argumen --set-param membutuhkan indeks_layer");
            std::process::exit(1);
        });
        let eff_idx_str = args.get(pos + 3).unwrap_or_else(|| {
            eprintln!("Argumen --set-param membutuhkan indeks_efek");
            std::process::exit(1);
        });
        let param_id = args.get(pos + 4).unwrap_or_else(|| {
            eprintln!("Argumen --set-param membutuhkan id_parameter");
            std::process::exit(1);
        });
        let new_val = args.get(pos + 5).unwrap_or_else(|| {
            eprintln!("Argumen --set-param membutuhkan nilai");
            std::process::exit(1);
        });
        let out_file = args.get(pos + 6).unwrap_or_else(|| {
            eprintln!("Argumen --set-param membutuhkan file_keluar");
            std::process::exit(1);
        });

        let layer_idx: usize = layer_idx_str.parse().unwrap_or_else(|e| {
            eprintln!("Indeks layer tidak valid: {}", e);
            std::process::exit(1);
        });
        let eff_idx: usize = eff_idx_str.parse().unwrap_or_else(|e| {
            eprintln!("Indeks efek tidak valid: {}", e);
            std::process::exit(1);
        });

        let content = std::fs::read_to_string(file).unwrap_or_else(|e| {
            eprintln!("Gagal membaca berkas sumber {}: {}", file, e);
            std::process::exit(1);
        });
        let mut project = core::Project::parse_xml(&content).unwrap_or_else(|e| {
            eprintln!("Gagal mem-parsing berkas sumber {}: {}", file, e);
            std::process::exit(1);
        });

        let (eff_id, val_sebelum) = {
            let scene = project.scenes.get(0).unwrap_or_else(|| {
                eprintln!("Proyek tidak memiliki scene");
                std::process::exit(1);
            });
            let layer = scene.layers.get(layer_idx).unwrap_or_else(|| {
                eprintln!("Layer pada indeks {} tidak ditemukan", layer_idx);
                std::process::exit(1);
            });
            let effect = layer.effects.get(eff_idx).unwrap_or_else(|| {
                eprintln!("Efek pada indeks {} tidak ditemukan pada layer {}", eff_idx, layer_idx);
                std::process::exit(1);
            });
            (
                effect.effect_id.clone(),
                effect.get_param_str(param_id).unwrap_or_default(),
            )
        };

        let catalog_effects = catalog::load_effects().unwrap_or_default();
        if let Some(cat_eff) = catalog_effects.iter().find(|e| e.id == eff_id) {
            if let Some(cat_p) = cat_eff.params.iter().find(|p| p.id == *param_id) {
                match cat_p.tag {
                    catalog::ParamTag::Spinner | catalog::ParamTag::Slider => {
                        if new_val.parse::<f64>().is_err() {
                            eprintln!("Nilai '{}' tidak valid untuk parameter bertag {:?} (harus float)", new_val, cat_p.tag);
                            std::process::exit(1);
                        }
                    }
                    catalog::ParamTag::Switch => {
                        if new_val != "true" && new_val != "false" {
                            eprintln!("Nilai '{}' tidak valid untuk parameter bertag Switch (harus 'true' atau 'false')", new_val);
                            std::process::exit(1);
                        }
                    }
                    catalog::ParamTag::Selector => {
                        if new_val.is_empty() {
                            eprintln!("Nilai parameter Selector tidak boleh kosong");
                            std::process::exit(1);
                        }
                    }
                    _ => {}
                }
            }
        }

        project
            .set_effect_param(layer_idx, eff_idx, param_id, new_val)
            .unwrap_or_else(|e| {
                eprintln!("Gagal mengatur parameter efek: {}", e);
                std::process::exit(1);
            });

        let serialized = project.serialize_xml().unwrap_or_else(|e| {
            eprintln!("Gagal men-serialize XML: {}", e);
            std::process::exit(1);
        });

        if let Some(parent) = std::path::Path::new(out_file).parent() {
            let _ = std::fs::create_dir_all(parent);
        }

        std::fs::write(out_file, &serialized).unwrap_or_else(|e| {
            eprintln!("Gagal menulis berkas keluar {}: {}", out_file, e);
            std::process::exit(1);
        });

        let reload_content = std::fs::read_to_string(out_file).unwrap_or_else(|e| {
            eprintln!("Gagal membaca ulang berkas keluar {}: {}", out_file, e);
            std::process::exit(1);
        });
        let reloaded_project = core::Project::parse_xml(&reload_content).unwrap_or_else(|e| {
            eprintln!("Gagal mem-parsing ulang berkas keluar {}: {}", out_file, e);
            std::process::exit(1);
        });

        let val_sesudah = reloaded_project
            .scenes
            .get(0)
            .and_then(|s| s.layers.get(layer_idx))
            .and_then(|l| l.effects.get(eff_idx))
            .and_then(|e| e.get_param_str(param_id))
            .unwrap_or_default();

        println!("=== SET PARAMETER EFEK ===");
        println!("Berkas: {}", file);
        println!("Layer {}: {}", layer_idx, project.scenes[0].layers[layer_idx].name);
        println!("Efek {}: {}", eff_idx, eff_id);
        println!("Parameter: {}", param_id);
        println!("Sebelum: {}", val_sebelum);
        println!("Sesudah: {}", val_sesudah);
        println!("Tersimpan ke: {}", out_file);
        std::process::exit(0);
    }

    if args.len() >= 5 && args[1] == "--edit" {
        let file_in = &args[2];
        let ops_str = &args[3];
        let file_out = &args[4];

        let mut project = if file_in == "new" || file_in == "empty" {
            core::Project::new_empty()
        } else {
            let content = std::fs::read_to_string(file_in).unwrap_or_else(|e| {
                eprintln!("GAGAL DI BUKTI: Gagal membaca berkas {}: {}", file_in, e);
                std::process::exit(1);
            });
            core::Project::parse_xml(&content).unwrap_or_else(|e| {
                eprintln!("GAGAL DI BUKTI: Gagal mem-parsing XML {}: {}", file_in, e);
                std::process::exit(1);
            })
        };

        let mut undo_stack: Vec<core::Project> = Vec::new();
        let mut redo_stack: Vec<core::Project> = Vec::new();

        println!("=== MULAI EDIT: {} ===", file_in);
        print_layers_summary(&project);

        let ops: Vec<&str> = ops_str
            .split(';')
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .collect();
        for op in ops {
            println!("=== OPERASI: {} ===", op);
            if op == "undo" {
                if let Some(prev) = undo_stack.pop() {
                    redo_stack.push(project.clone());
                    project = prev;
                } else {
                    eprintln!("GAGAL DI BUKTI: Undo stack kosong");
                    std::process::exit(1);
                }
            } else if op == "redo" {
                if let Some(next) = redo_stack.pop() {
                    undo_stack.push(project.clone());
                    project = next;
                } else {
                    eprintln!("GAGAL DI BUKTI: Redo stack kosong");
                    std::process::exit(1);
                }
            } else {
                undo_stack.push(project.clone());
                redo_stack.clear();

                let tokens: Vec<&str> = op.split(':').collect();
                let cmd = tokens[0];
                match cmd {
                    "split" => {
                        if tokens.len() < 3 {
                            eprintln!("GAGAL DI BUKTI: Format split tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let l_idx: usize = tokens[1].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Indeks layer split tidak valid");
                            std::process::exit(1);
                        });
                        let t_ms: i64 = tokens[2].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Waktu ms split tidak valid");
                            std::process::exit(1);
                        });
                        if let Err(e) = project.split_layer(l_idx, t_ms) {
                            eprintln!("GAGAL DI BUKTI: Split gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "triml" => {
                        if tokens.len() < 3 {
                            eprintln!("GAGAL DI BUKTI: Format triml tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let l_idx: usize = tokens[1].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Indeks layer triml tidak valid");
                            std::process::exit(1);
                        });
                        let t_ms: i64 = tokens[2].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Waktu ms triml tidak valid");
                            std::process::exit(1);
                        });
                        if let Err(e) = project.trim_layer_left(l_idx, t_ms) {
                            eprintln!("GAGAL DI BUKTI: Triml gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "trimr" => {
                        if tokens.len() < 3 {
                            eprintln!("GAGAL DI BUKTI: Format trimr tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let l_idx: usize = tokens[1].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Indeks layer trimr tidak valid");
                            std::process::exit(1);
                        });
                        let t_ms: i64 = tokens[2].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Waktu ms trimr tidak valid");
                            std::process::exit(1);
                        });
                        if let Err(e) = project.trim_layer_right(l_idx, t_ms) {
                            eprintln!("GAGAL DI BUKTI: Trimr gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "keyadd" => {
                        if tokens.len() < 4 {
                            eprintln!("GAGAL DI BUKTI: Format keyadd tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let l_idx: usize = tokens[1].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Indeks layer keyadd tidak valid");
                            std::process::exit(1);
                        });
                        let prop = tokens[2];
                        let t_ms: i64 = tokens[3].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Waktu ms keyadd tidak valid");
                            std::process::exit(1);
                        });
                        if let Err(e) = project.add_keyframe(l_idx, prop, t_ms) {
                            eprintln!("GAGAL DI BUKTI: Keyadd gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "keydel" => {
                        if tokens.len() < 4 {
                            eprintln!("GAGAL DI BUKTI: Format keydel tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let l_idx: usize = tokens[1].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Indeks layer keydel tidak valid");
                            std::process::exit(1);
                        });
                        let prop = tokens[2];
                        let t_ms: i64 = tokens[3].parse().unwrap_or_else(|_| {
                            eprintln!("GAGAL DI BUKTI: Waktu ms keydel tidak valid");
                            std::process::exit(1);
                        });
                        if let Err(e) = project.delete_keyframe(l_idx, prop, t_ms) {
                            eprintln!("GAGAL DI BUKTI: Keydel gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    unknown => {
                        eprintln!("GAGAL DI BUKTI: Perintah edit tidak dikenal: {}", unknown);
                        std::process::exit(1);
                    }
                }
            }
            print_layers_summary(&project);
        }

        let out_xml = project.serialize_xml().unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal men-serialize XML keluar: {}", e);
            std::process::exit(1);
        });

        if let Some(parent) = std::path::Path::new(file_out).parent() {
            let _ = std::fs::create_dir_all(parent);
        }

        std::fs::write(file_out, &out_xml).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal menulis berkas keluar {}: {}", file_out, e);
            std::process::exit(1);
        });

        let reload_content = std::fs::read_to_string(file_out).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal membaca ulang berkas keluar {}: {}", file_out, e);
            std::process::exit(1);
        });
        let reloaded_project = core::Project::parse_xml(&reload_content).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal mem-parsing ulang berkas keluar {}: {}", file_out, e);
            std::process::exit(1);
        });

        println!("=== BUKTI HASIL TERBACA ULANG: {} ===", file_out);
        print_layers_summary(&reloaded_project);
        std::process::exit(0);
    }

    if args.len() >= 3 && args[1] == "--layers" {
        let file_path = &args[2];
        let content = std::fs::read_to_string(file_path).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal membaca berkas {}: {}", file_path, e);
            std::process::exit(1);
        });
        let project = core::Project::parse_xml(&content).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal mem-parsing XML {}: {}", file_path, e);
            std::process::exit(1);
        });
        println!("=== DAFTAR LAYER: {} ===", file_path);
        print_layers_tree(&project);
        std::process::exit(0);
    }

    if args.len() >= 5 && args[1] == "--layer-ops" {
        let file_in = &args[2];
        let ops_str = &args[3];
        let file_out = &args[4];

        let mut project = if file_in == "new" || file_in == "empty" {
            core::Project::new_empty()
        } else {
            let content = std::fs::read_to_string(file_in).unwrap_or_else(|e| {
                eprintln!("GAGAL DI BUKTI: Gagal membaca berkas {}: {}", file_in, e);
                std::process::exit(1);
            });
            core::Project::parse_xml(&content).unwrap_or_else(|e| {
                eprintln!("GAGAL DI BUKTI: Gagal mem-parsing XML {}: {}", file_in, e);
                std::process::exit(1);
            })
        };

        let mut undo_stack: Vec<core::Project> = Vec::new();
        let mut redo_stack: Vec<core::Project> = Vec::new();
        let mut clipboard_layer: Option<core::LayerClipboard> = None;
        let mut clipboard_style: Option<core::StyleClipboard> = None;

        println!("=== MULAI LAYER-OPS: {} ===", file_in);
        print_layers_tree(&project);

        let ops: Vec<&str> = ops_str
            .split(';')
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .collect();

        for op in ops {
            println!("=== OPERASI: {} ===", op);
            if op == "undo" {
                if let Some(prev) = undo_stack.pop() {
                    redo_stack.push(project.clone());
                    project = prev;
                } else {
                    eprintln!("GAGAL DI BUKTI: Undo stack kosong");
                    std::process::exit(1);
                }
            } else if op == "redo" {
                if let Some(next) = redo_stack.pop() {
                    undo_stack.push(project.clone());
                    project = next;
                } else {
                    eprintln!("GAGAL DI BUKTI: Redo stack kosong");
                    std::process::exit(1);
                }
            } else {
                undo_stack.push(project.clone());
                redo_stack.clear();

                let tokens: Vec<&str> = op.split(':').collect();
                match tokens[0] {
                    "add" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format add tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let kind = match tokens[1].to_lowercase().as_str() {
                            "gambar" | "image" => core::LayerKind::Gambar,
                            "video" => core::LayerKind::Video,
                            "bentuk" | "shape" => core::LayerKind::Bentuk,
                            "teks" | "text" => core::LayerKind::Teks,
                            "audio" => core::LayerKind::Audio,
                            "objeknull" | "null" => core::LayerKind::ObjekNull,
                            "kamera" | "camera" => core::LayerKind::Kamera,
                            "grup" | "group" => core::LayerKind::Grup,
                            "gambarvektor" | "drawing" | "vector" => core::LayerKind::GambarVektor,
                            unknown => {
                                eprintln!("GAGAL DI BUKTI: Jenis layer tidak dikenal: {}", unknown);
                                std::process::exit(1);
                            }
                        };
                        let name = if tokens.len() >= 3 { Some(tokens[2]) } else { None };
                        if let Err(e) = project.add_layer(0, kind, name) {
                            eprintln!("GAGAL DI BUKTI: add gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "dup" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format dup tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        if let Err(e) = project.duplicate_layer(sc_idx, l_idx) {
                            eprintln!("GAGAL DI BUKTI: dup gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "del" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format del tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        if let Err(e) = project.delete_layer(sc_idx, l_idx) {
                            eprintln!("GAGAL DI BUKTI: del gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "rename" => {
                        if tokens.len() < 3 {
                            eprintln!("GAGAL DI BUKTI: Format rename tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        if let Err(e) = project.rename_layer(sc_idx, l_idx, tokens[2]) {
                            eprintln!("GAGAL DI BUKTI: rename gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "copy" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format copy tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        match project.copy_layer(sc_idx, l_idx) {
                            Ok(c) => clipboard_layer = Some(c),
                            Err(e) => {
                                eprintln!("GAGAL DI BUKTI: copy gagal: {}", e);
                                std::process::exit(1);
                            }
                        }
                    }
                    "paste" => {
                        if let Some(c) = &clipboard_layer {
                            if let Err(e) = project.paste_layer(0, c, 0) {
                                eprintln!("GAGAL DI BUKTI: paste gagal: {}", e);
                                std::process::exit(1);
                            }
                        } else {
                            eprintln!("GAGAL DI BUKTI: Clipboard layer kosong");
                            std::process::exit(1);
                        }
                    }
                    "copystyle" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format copystyle tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        match project.copy_style(sc_idx, l_idx) {
                            Ok(s) => clipboard_style = Some(s),
                            Err(e) => {
                                eprintln!("GAGAL DI BUKTI: copystyle gagal: {}", e);
                                std::process::exit(1);
                            }
                        }
                    }
                    "pastestyle" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format pastestyle tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        if let Some(s) = &clipboard_style {
                            if let Err(e) = project.paste_style(sc_idx, &[l_idx], s) {
                                eprintln!("GAGAL DI BUKTI: pastestyle gagal: {}", e);
                                std::process::exit(1);
                            }
                        } else {
                            eprintln!("GAGAL DI BUKTI: Clipboard style kosong");
                            std::process::exit(1);
                        }
                    }
                    "group" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format group tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let indices_res: Result<Vec<usize>, String> = tokens[1]
                            .split(',')
                            .map(|s| {
                                s.trim()
                                    .parse::<usize>()
                                    .map(|n| if n > 0 { n - 1 } else { 0 })
                                    .map_err(|_| format!("Nomor layer group tidak valid: {}", s))
                            })
                            .collect();
                        let indices = indices_res.unwrap_or_else(|e| {
                            eprintln!("GAGAL DI BUKTI: {}", e);
                            std::process::exit(1);
                        });
                        let group_name = if tokens.len() >= 3 { tokens[2] } else { "Grup" };
                        if let Err(e) = project.group_layers(0, &indices, group_name) {
                            eprintln!("GAGAL DI BUKTI: group gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "ungroup" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format ungroup tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        if let Err(e) = project.ungroup_layer(sc_idx, l_idx) {
                            eprintln!("GAGAL DI BUKTI: ungroup gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "parent" => {
                        if tokens.len() < 3 {
                            eprintln!("GAGAL DI BUKTI: Format parent tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (c_sc, c_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        let (p_sc, p_idx) = resolve_layer_path_cli(&project, tokens[2])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        let parent_name = project.scenes[p_sc].layers[p_idx].name.clone();
                        if let Err(e) = project.set_parent(c_sc, c_idx, Some(&parent_name)) {
                            eprintln!("GAGAL DI BUKTI: parent gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "unparent" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format unparent tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        if let Err(e) = project.set_parent(sc_idx, l_idx, None) {
                            eprintln!("GAGAL DI BUKTI: unparent gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "mute" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format mute tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        if let Err(e) = project.set_mute(sc_idx, l_idx, true) {
                            eprintln!("GAGAL DI BUKTI: mute gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    "unmute" => {
                        if tokens.len() < 2 {
                            eprintln!("GAGAL DI BUKTI: Format unmute tidak valid: {}", op);
                            std::process::exit(1);
                        }
                        let (sc_idx, l_idx) = resolve_layer_path_cli(&project, tokens[1])
                            .unwrap_or_else(|e| {
                                eprintln!("GAGAL DI BUKTI: {}", e);
                                std::process::exit(1);
                            });
                        if let Err(e) = project.set_mute(sc_idx, l_idx, false) {
                            eprintln!("GAGAL DI BUKTI: unmute gagal: {}", e);
                            std::process::exit(1);
                        }
                    }
                    unknown => {
                        eprintln!("GAGAL DI BUKTI: Perintah layer-ops tidak dikenal: {}", unknown);
                        std::process::exit(1);
                    }
                }
            }
            print_layers_tree(&project);
        }

        let out_xml = project.serialize_xml().unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal men-serialize XML keluar: {}", e);
            std::process::exit(1);
        });

        if let Some(parent) = std::path::Path::new(file_out).parent() {
            let _ = std::fs::create_dir_all(parent);
        }

        std::fs::write(file_out, &out_xml).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal menulis berkas keluar {}: {}", file_out, e);
            std::process::exit(1);
        });

        let reload_content = std::fs::read_to_string(file_out).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal membaca ulang berkas keluar {}: {}", file_out, e);
            std::process::exit(1);
        });
        let reloaded_project = core::Project::parse_xml(&reload_content).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal mem-parsing ulang berkas keluar {}: {}", file_out, e);
            std::process::exit(1);
        });

        println!("=== BUKTI HASIL TERBACA ULANG: {} ===", file_out);
        print_layers_tree(&reloaded_project);
        std::process::exit(0);
    }

    if args.len() >= 4 && args[1] == "--media" {
        let file_project = &args[2];
        let media_list_str = &args[3];

        let content = std::fs::read_to_string(file_project).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal membaca proyek {}: {}", file_project, e);
            std::process::exit(1);
        });
        let mut project = core::Project::parse_xml(&content).unwrap_or_else(|e| {
            eprintln!("GAGAL DI BUKTI: Gagal mem-parsing proyek {}: {}", file_project, e);
            std::process::exit(1);
        });

        println!("=== IMPORT MEDIA KE GALERI: {} ===", file_project);
        let media_paths: Vec<&str> = media_list_str
            .split(',')
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .collect();

        for m_path in media_paths {
            let path = std::path::Path::new(m_path);
            let fname = path.file_name().and_then(|s| s.to_str()).unwrap_or(m_path);
            match core::classify_media_file(fname) {
                Some((mime, kind_str)) => {
                    let uri = format!("am:user:{}:{}", core::generate_unique_id(), fname);
                    let item = core::MediaItem {
                        uri: uri.clone(),
                        media_type: mime.to_string(),
                        filename: fname.to_string(),
                        title: fname.to_string(),
                        duration_ms: 0,
                        width: 0,
                        height: 0,
                        orientation: 0,
                    };
                    if let Err(e) = project.add_media(item) {
                        eprintln!("Berkas '{}': Gagal menambahkan ke galeri: {}", fname, e);
                    } else {
                        println!(
                            "Berkas '{}': jenis '{}' ({}) -> DITERIMA (masuk galeri)",
                            fname, kind_str, mime
                        );
                    }
                }
                None => {
                    println!(
                        "Berkas '{}': jenis 'Tidak Dikenal' -> DITOLAK (ekstensi tidak didukung deob2)",
                        fname
                    );
                }
            }
        }

        println!("=== DAFTAR GALERI MEDIA PROYEK ===");
        let media_list = project.list_media();
        if media_list.is_empty() {
            println!("  (galeri media kosong)");
        } else {
            for (idx, m) in media_list.iter().enumerate() {
                println!(
                    "[{}] URI: {}, Nama: {}, Tipe: {}",
                    idx + 1,
                    m.uri,
                    m.filename,
                    m.media_type
                );
            }
        }
        std::process::exit(0);
    }

    let project_file = args.iter().skip(1).find(|arg| !arg.starts_with("--"));
    let project = if let Some(path) = project_file {
        match std::fs::read_to_string(path) {
            Ok(content) => match core::Project::parse_xml(&content) {
                Ok(p) => p,
                Err(e) => {
                    eprintln!("Gagal mem-parsing berkas {}: {}", path, e);
                    core::Project::new_empty()
                }
            },
            Err(e) => {
                eprintln!("Gagal membaca berkas {}: {}", path, e);
                core::Project::new_empty()
            }
        }
    } else {
        core::Project::new_empty()
    };

    let is_playing = args.iter().any(|arg| arg == "--play");
    let initial_time_ms = args
        .iter()
        .position(|arg| arg == "--time")
        .and_then(|pos| args.get(pos + 1))
        .and_then(|s| s.parse::<f64>().ok())
        .unwrap_or_else(|| {
            project
                .scenes
                .get(0)
                .map(|s| s.duration_ms as f64 * 0.48)
                .unwrap_or(0.0)
        });

    let selected_layer = args
        .iter()
        .position(|arg| arg == "--select-layer")
        .and_then(|pos| args.get(pos + 1))
        .and_then(|s| s.parse::<usize>().ok());

    let selected_effect = args
        .iter()
        .position(|arg| arg == "--select-effect")
        .and_then(|pos| args.get(pos + 1))
        .and_then(|s| s.parse::<usize>().ok());

    let mut native_options = eframe::NativeOptions::default();
    native_options.viewport.inner_size = Some(egui::vec2(1280.0, 720.0));
    eframe::run_native(
        "OpenMotion",
        native_options,
        Box::new(move |cc| {
            Ok(Box::new(ui::App::new(
                cc,
                project,
                initial_time_ms,
                is_playing,
                selected_layer,
                selected_effect,
            )))
        }),
    )
}
