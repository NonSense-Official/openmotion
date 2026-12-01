use crate::core;
use crate::cli::roundtrip::*;
use crate::catalog;
use crate::cli::summary::*;

pub fn handle_report() {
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

}

pub fn handle_load(args: &[String], pos: usize) {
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

}

pub fn handle_eval(args: &[String], pos: usize) {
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

}

pub fn handle_effects(args: &[String], pos: usize) {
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

}

pub fn handle_layers(args: &[String]) {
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

pub fn handle_media(args: &[String]) {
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
