use crate::core;
use crate::cli::summary::*;

pub fn handle_layer_ops(args: &[String]) {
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

