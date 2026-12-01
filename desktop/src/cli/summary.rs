use crate::core;

pub fn print_project_summary(path: &str, project: &core::Project) {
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

pub fn print_layers_summary(project: &core::Project) {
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

pub fn print_layers_tree(project: &core::Project) {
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

pub fn resolve_layer_path_cli(project: &core::Project, path_str: &str) -> Result<(usize, usize), String> {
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


