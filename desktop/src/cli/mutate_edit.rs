use crate::core;
use crate::catalog;
use crate::cli::roundtrip::run_roundtrip;
use crate::cli::summary::*;

pub fn handle_roundtrip(args: &[String], pos: usize) {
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

}

pub fn handle_set_param(args: &[String], pos: usize) {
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


pub fn handle_edit(args: &[String]) {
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


