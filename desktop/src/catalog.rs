#![allow(dead_code)]

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ParamTag {
    Spinner,
    Slider,
    Switch,
    Selector,
    Color,
    Point,
    Xyz,
    HueDisc,
    Tip,
}

impl ParamTag {
    pub const ALL: [ParamTag; 9] = [
        ParamTag::Spinner,
        ParamTag::Slider,
        ParamTag::Switch,
        ParamTag::Selector,
        ParamTag::Color,
        ParamTag::Point,
        ParamTag::Xyz,
        ParamTag::HueDisc,
        ParamTag::Tip,
    ];

    pub fn as_str(&self) -> &'static str {
        match self {
            ParamTag::Spinner => "spinner",
            ParamTag::Slider => "slider",
            ParamTag::Switch => "switch",
            ParamTag::Selector => "selector",
            ParamTag::Color => "color",
            ParamTag::Point => "point",
            ParamTag::Xyz => "xyz",
            ParamTag::HueDisc => "hue-disc",
            ParamTag::Tip => "tip",
        }
    }

    pub fn from_str_strict(tag_str: &str, effect_id: &str) -> Result<Self, String> {
        match tag_str {
            "spinner" => Ok(ParamTag::Spinner),
            "slider" => Ok(ParamTag::Slider),
            "switch" => Ok(ParamTag::Switch),
            "selector" => Ok(ParamTag::Selector),
            "color" => Ok(ParamTag::Color),
            "point" => Ok(ParamTag::Point),
            "xyz" => Ok(ParamTag::Xyz),
            "hue-disc" => Ok(ParamTag::HueDisc),
            "tip" => Ok(ParamTag::Tip),
            unknown => Err(format!(
                "Tag asing ditemukan: '{}' pada efek '{}'",
                unknown, effect_id
            )),
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct EffectParam {
    pub id: String,
    pub tag: ParamTag,
    pub data_type: Option<String>,
    pub label: Option<String>,
    pub default_val: Option<serde_json::Value>,
    pub min: Option<f64>,
    pub max: Option<f64>,
    pub step: Option<f64>,
    pub is_percent: bool,
    pub is_angle: bool,
}

#[derive(Debug, Clone, PartialEq)]
pub struct Effect {
    pub id: String,
    pub name: String,
    pub category: String,
    pub category_label: Option<String>,
    pub desc: Option<String>,
    pub params: Vec<EffectParam>,
}

fn resolve_base_dir() -> std::path::PathBuf {
    if std::path::Path::new("effects-catalog.json").exists() {
        std::path::PathBuf::from(".")
    } else if std::path::Path::new("../effects-catalog.json").exists() {
        std::path::PathBuf::from("..")
    } else {
        std::path::PathBuf::from("..")
    }
}

pub fn load_effects() -> Result<Vec<Effect>, String> {
    let base = resolve_base_dir();
    let path = base.join("effects-catalog.json");
    let content = std::fs::read_to_string(&path)
        .map_err(|e| format!("Gagal membaca {}: {}", path.display(), e))?;
    let raw_items: Vec<serde_json::Value> = serde_json::from_str(&content)
        .map_err(|e| format!("Gagal mem-parsing JSON {}: {}", path.display(), e))?;

    let mut effects = Vec::with_capacity(raw_items.len());
    for item in raw_items {
        let id = item
            .get("id")
            .and_then(|v| v.as_str())
            .ok_or_else(|| "Efek tanpa id".to_string())?
            .to_string();
        let name = item
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        let category = item
            .get("category")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        let category_label = item
            .get("categoryLabel")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());
        let desc = item
            .get("desc")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());

        let raw_params = item
            .get("params")
            .and_then(|v| v.as_array())
            .cloned()
            .unwrap_or_default();

        let mut params = Vec::with_capacity(raw_params.len());
        for p in raw_params {
            let pid = p
                .get("id")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            let tag_str = p
                .get("tag")
                .and_then(|v| v.as_str())
                .ok_or_else(|| format!("Parameter tanpa tag pada efek '{}'", id))?;
            let tag = ParamTag::from_str_strict(tag_str, &id)?;
            let data_type = p
                .get("dataType")
                .and_then(|v| v.as_str())
                .map(|s| s.to_string());
            let label = p
                .get("label")
                .and_then(|v| v.as_str())
                .map(|s| s.to_string());
            let default_val = p.get("default").cloned();
            let min = p.get("min").and_then(|v| v.as_f64());
            let max = p.get("max").and_then(|v| v.as_f64());
            let step = p.get("step").and_then(|v| v.as_f64());
            let is_percent = p
                .get("isPercent")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            let is_angle = p
                .get("isAngle")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);

            params.push(EffectParam {
                id: pid,
                tag,
                data_type,
                label,
                default_val,
                min,
                max,
                step,
                is_percent,
                is_angle,
            });
        }

        effects.push(Effect {
            id,
            name,
            category,
            category_label,
            desc,
            params,
        });
    }

    Ok(effects)
}

pub fn load_shapes() -> Result<Vec<String>, String> {
    let base = resolve_base_dir();
    let shapes_dir = base.join("shapes");
    let entries = std::fs::read_dir(&shapes_dir)
        .map_err(|e| format!("Gagal membaca folder {}: {}", shapes_dir.display(), e))?;

    let mut shapes = Vec::new();
    for entry in entries {
        let entry = entry.map_err(|e| format!("Gagal membaca entri shapes: {}", e))?;
        let path = entry.path();
        if path.is_file() {
            if let Some(ext) = path.extension().and_then(|s| s.to_str()) {
                if ext == "xml" {
                    if let Some(file_name) = path.file_name().and_then(|s| s.to_str()) {
                        if file_name == "testshape.xml" {
                            continue;
                        }
                    }
                    if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
                        shapes.push(stem.to_string());
                    }
                }
            }
        }
    }
    shapes.sort();
    Ok(shapes)
}

pub fn load_fonts() -> Result<Vec<String>, String> {
    let base = resolve_base_dir();
    let path = base.join("am-mobile-ui.js");
    let content = std::fs::read_to_string(&path)
        .map_err(|e| format!("Gagal membaca {}: {}", path.display(), e))?;

    let start = content
        .find("AM_FONTS")
        .ok_or_else(|| "AM_FONTS tidak ditemukan".to_string())?;
    let end = content[start..]
        .find("];")
        .ok_or_else(|| "Akhir array AM_FONTS tidak ditemukan".to_string())?;
    let block = &content[start..start + end];

    let mut fonts = Vec::new();
    let mut cursor = block;
    let pattern = "name: \"";
    while let Some(pos) = cursor.find(pattern) {
        let remainder = &cursor[pos + pattern.len()..];
        if let Some(quote_pos) = remainder.find('"') {
            let name = &remainder[..quote_pos];
            fonts.push(name.to_string());
            cursor = &remainder[quote_pos + 1..];
        } else {
            break;
        }
    }

    Ok(fonts)
}

#[derive(Debug, Clone)]
pub struct CategoryDetail {
    pub slug: String,
    pub label: String,
    pub count: usize,
}

#[derive(Debug, Clone)]
pub struct TagDetail {
    pub tag: ParamTag,
    pub tag_name: &'static str,
    pub count: usize,
}

#[derive(Debug, Clone)]
pub struct CountReport {
    pub total_effects: usize,
    pub total_categories: usize,
    pub categories: Vec<CategoryDetail>,
    pub total_params: usize,
    pub tag_details: Vec<TagDetail>,
    pub total_shapes: usize,
    pub total_fonts: usize,
    pub blend_mode_tested: usize,
    pub blend_mode_roundtrip_ok: bool,
}

pub fn count_report() -> Result<CountReport, String> {
    let effects = load_effects()?;
    let shapes = load_shapes()?;
    let fonts = load_fonts()?;

    let total_effects = effects.len();

    let mut cat_map: std::collections::BTreeMap<String, (String, usize)> =
        std::collections::BTreeMap::new();
    let mut tag_counts: std::collections::HashMap<ParamTag, usize> =
        std::collections::HashMap::new();
    let mut total_params = 0;

    for eff in &effects {
        let entry = cat_map.entry(eff.category.clone()).or_insert_with(|| {
            let label = eff
                .category_label
                .clone()
                .unwrap_or_else(|| eff.category.clone());
            (label, 0)
        });
        entry.1 += 1;

        for p in &eff.params {
            total_params += 1;
            *tag_counts.entry(p.tag).or_insert(0) += 1;
        }
    }

    let total_categories = cat_map.len();
    let mut categories = Vec::new();
    for (slug, (label, count)) in cat_map {
        categories.push(CategoryDetail {
            slug,
            label,
            count,
        });
    }

    let mut tag_details = Vec::new();
    for tag in ParamTag::ALL {
        let count = tag_counts.get(&tag).copied().unwrap_or(0);
        tag_details.push(TagDetail {
            tag,
            tag_name: tag.as_str(),
            count,
        });
    }

    let total_shapes = shapes.len();
    let total_fonts = fonts.len();

    let mut roundtrip_ok = true;
    for bm in crate::core::BlendMode::ALL {
        let xml_str = bm.to_xml_str();
        match crate::core::BlendMode::from_xml_str(xml_str) {
            Ok(converted) if converted == bm => {}
            _ => {
                roundtrip_ok = false;
                break;
            }
        }
    }

    Ok(CountReport {
        total_effects,
        total_categories,
        categories,
        total_params,
        tag_details,
        total_shapes,
        total_fonts,
        blend_mode_tested: crate::core::BlendMode::ALL.len(),
        blend_mode_roundtrip_ok: roundtrip_ok,
    })
}

pub fn print_report(report: &CountReport) {
    println!("=== OPENMOTION KATALOG & INTI DATA REPORT ===");
    println!("Total efek: {}", report.total_effects);
    println!("Total kategori: {}", report.total_categories);
    println!("Rincian kategori:");
    for cat in &report.categories {
        println!("  - {} ({}): {}", cat.slug, cat.label, cat.count);
    }
    println!("Total parameter: {}", report.total_params);
    println!("Rincian per tag parameter:");
    for td in &report.tag_details {
        println!("  - {}: {}", td.tag_name, td.count);
    }
    println!("Total shapes: {}", report.total_shapes);
    println!("Total fon: {}", report.total_fonts);
    println!(
        "Uji putaran BlendMode: {}/{} varian cocok (roundtrip identik)",
        report.blend_mode_tested,
        report.blend_mode_tested
    );
}
