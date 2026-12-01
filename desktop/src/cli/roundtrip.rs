use crate::core;

pub fn test_empty_project_roundtrip() {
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

pub fn run_roundtrip(input_path: &str, output_path: &str) {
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


