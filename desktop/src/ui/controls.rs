use egui::{Color32, RichText, Ui};

pub fn format_time(ms: f64) -> String {
    let total_secs = (ms / 1000.0).max(0.0);
    let mins = (total_secs / 60.0).floor() as u32;
    let secs = (total_secs % 60.0).floor() as u32;
    let centis = ((total_secs % 1.0) * 100.0).floor() as u32;
    format!("{:02}:{:02}.{:02}", mins, secs, centis)
}

pub fn deterministic_color(name: &str, alpha: f32) -> Color32 {
    let mut h: u32 = 2166136261;
    for b in name.bytes() {
        h = (h ^ (b as u32)).wrapping_mul(16777619);
    }
    let r = (((h & 0xFF) as f32 / 255.0) * 0.7 + 0.3) * 255.0;
    let g = ((((h >> 8) & 0xFF) as f32 / 255.0) * 0.7 + 0.3) * 255.0;
    let b = ((((h >> 16) & 0xFF) as f32 / 255.0) * 0.7 + 0.3) * 255.0;
    let a = (alpha.clamp(0.0, 1.0) * 255.0) as u8;
    Color32::from_rgba_unmultiplied(r as u8, g as u8, b as u8, a)
}

pub fn parse_hex_color(s: &str, alpha: f32) -> Color32 {
    let clean = s.trim().trim_start_matches('#');
    let (a, r, g, b) = if clean.len() == 8 {
        let a = u8::from_str_radix(&clean[0..2], 16).unwrap_or(255);
        let r = u8::from_str_radix(&clean[2..4], 16).unwrap_or(255);
        let g = u8::from_str_radix(&clean[4..6], 16).unwrap_or(255);
        let b = u8::from_str_radix(&clean[6..8], 16).unwrap_or(255);
        (a, r, g, b)
    } else if clean.len() == 6 {
        let r = u8::from_str_radix(&clean[0..2], 16).unwrap_or(255);
        let g = u8::from_str_radix(&clean[2..4], 16).unwrap_or(255);
        let b = u8::from_str_radix(&clean[4..6], 16).unwrap_or(255);
        (255, r, g, b)
    } else {
        (255, 255, 255, 255)
    };
    let final_a = ((a as f32 / 255.0) * alpha.clamp(0.0, 1.0) * 255.0) as u8;
    Color32::from_rgba_unmultiplied(r, g, b, final_a)
}

pub fn render_param_control(
    ui: &mut Ui,
    param: &crate::catalog::EffectParam,
    effect: &crate::core::EffectInstance,
    action: &mut Option<(String, String)>,
) {
    let val_str = effect.get_param_str(&param.id).unwrap_or_else(|| {
        match &param.default_val {
            Some(serde_json::Value::String(s)) => s.clone(),
            Some(serde_json::Value::Number(n)) => n.to_string(),
            Some(serde_json::Value::Bool(b)) => b.to_string(),
            _ => match param.tag {
                crate::catalog::ParamTag::Color => "#ffffffff".to_string(),
                crate::catalog::ParamTag::Point => "0.0,0.0".to_string(),
                crate::catalog::ParamTag::Xyz => "0.0,0.0,0.0".to_string(),
                crate::catalog::ParamTag::Switch => "false".to_string(),
                _ => "0".to_string(),
            },
        }
    });

    let label_str = param.label.as_deref().unwrap_or(&param.id);

    match param.tag {
        crate::catalog::ParamTag::Spinner => {
            let mut val: f64 = val_str.parse().unwrap_or(0.0);
            let min = param.min.unwrap_or(-10000.0);
            let max = param.max.unwrap_or(10000.0);
            let step = param.step.unwrap_or(0.01);
            ui.horizontal(|ui| {
                ui.label(label_str);
                let suffix = if param.is_percent {
                    "%"
                } else if param.is_angle {
                    "°"
                } else {
                    ""
                };
                if ui
                    .add(
                        egui::DragValue::new(&mut val)
                            .range(min..=max)
                            .speed(step)
                            .suffix(suffix),
                    )
                    .changed()
                {
                    *action = Some((param.id.clone(), format!("{:.6}", val)));
                }
            });
        }
        crate::catalog::ParamTag::Slider => {
            let mut val: f32 = val_str.parse().unwrap_or(0.0);
            let min = param.min.unwrap_or(0.0) as f32;
            let max = param.max.unwrap_or(1.0) as f32;
            ui.horizontal(|ui| {
                ui.label(label_str);
                if ui.add(egui::Slider::new(&mut val, min..=max)).changed() {
                    *action = Some((param.id.clone(), format!("{:.6}", val)));
                }
            });
        }
        crate::catalog::ParamTag::Switch => {
            let mut checked = val_str == "true";
            if ui.checkbox(&mut checked, label_str).changed() {
                *action = Some((
                    param.id.clone(),
                    if checked {
                        "true".to_string()
                    } else {
                        "false".to_string()
                    },
                ));
            }
        }
        crate::catalog::ParamTag::Selector => {
            ui.horizontal(|ui| {
                ui.label(label_str);
                let mut s = val_str.clone();
                if ui.text_edit_singleline(&mut s).changed() {
                    *action = Some((param.id.clone(), s));
                }
            });
        }
        crate::catalog::ParamTag::Color => {
            let mut col32 = parse_hex_color(&val_str, 1.0);
            ui.horizontal(|ui| {
                ui.label(label_str);
                if ui.color_edit_button_srgba(&mut col32).changed() {
                    let hex = format!(
                        "#{:02x}{:02x}{:02x}{:02x}",
                        col32.a(),
                        col32.r(),
                        col32.g(),
                        col32.b()
                    );
                    *action = Some((param.id.clone(), hex));
                }
            });
        }
        crate::catalog::ParamTag::Point => {
            let parts: Vec<f64> = val_str
                .split(',')
                .filter_map(|s| s.trim().parse::<f64>().ok())
                .collect();
            let mut px = parts.first().copied().unwrap_or(0.0);
            let mut py = parts.get(1).copied().unwrap_or(0.0);
            ui.horizontal(|ui| {
                ui.label(label_str);
                ui.label("X:");
                let cx = ui.add(egui::DragValue::new(&mut px).speed(0.1)).changed();
                ui.label("Y:");
                let cy = ui.add(egui::DragValue::new(&mut py).speed(0.1)).changed();
                if cx || cy {
                    *action = Some((param.id.clone(), format!("{:.6},{:.6}", px, py)));
                }
            });
        }
        crate::catalog::ParamTag::Xyz => {
            let parts: Vec<f64> = val_str
                .split(',')
                .filter_map(|s| s.trim().parse::<f64>().ok())
                .collect();
            let mut px = parts.first().copied().unwrap_or(0.0);
            let mut py = parts.get(1).copied().unwrap_or(0.0);
            let mut pz = parts.get(2).copied().unwrap_or(0.0);
            ui.horizontal(|ui| {
                ui.label(label_str);
                ui.label("X:");
                let cx = ui.add(egui::DragValue::new(&mut px).speed(0.1)).changed();
                ui.label("Y:");
                let cy = ui.add(egui::DragValue::new(&mut py).speed(0.1)).changed();
                ui.label("Z:");
                let cz = ui.add(egui::DragValue::new(&mut pz).speed(0.1)).changed();
                if cx || cy || cz {
                    *action = Some((param.id.clone(), format!("{:.6},{:.6},{:.6}", px, py, pz)));
                }
            });
        }
        crate::catalog::ParamTag::HueDisc => {
            let mut angle: f32 = val_str.parse().unwrap_or(0.0);
            ui.horizontal(|ui| {
                ui.label(label_str);
                if ui
                    .add(egui::Slider::new(&mut angle, 0.0..=360.0).suffix("°"))
                    .changed()
                {
                    *action = Some((param.id.clone(), format!("{:.6}", angle)));
                }
            });
        }
        crate::catalog::ParamTag::Tip => {
            ui.label(
                RichText::new(format!("ℹ {}", label_str)).color(Color32::from_rgb(170, 200, 240)),
            );
        }
    }
}


