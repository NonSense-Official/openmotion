use crate::core::{LayerKind, Project};
use egui::{
    CentralPanel, Color32, Id, Panel, Pos2, Rect, RichText, Sense, Stroke, Ui, Vec2, WidgetText,
};
use egui_dock::{DockArea, DockState, NodeIndex, TabViewer};
use std::collections::{BTreeMap, HashSet};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Tab {
    AssetBrowser,
    Viewer,
    Inspector,
    EffectLibrary,
    Timeline,
    Proyek,
    Ekspor,
    Audio,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ViewScale {
    Auto,
    OneX,
    TwoX,
}

fn format_time(ms: f64) -> String {
    let total_secs = (ms / 1000.0).max(0.0);
    let mins = (total_secs / 60.0).floor() as u32;
    let secs = (total_secs % 60.0).floor() as u32;
    let centis = ((total_secs % 1.0) * 100.0).floor() as u32;
    format!("{:02}:{:02}.{:02}", mins, secs, centis)
}

fn deterministic_color(name: &str, alpha: f32) -> Color32 {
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

fn parse_hex_color(s: &str, alpha: f32) -> Color32 {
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

fn render_param_control(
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

pub struct AppState {
    pub project: Project,
    pub active_scene_idx: usize,
    pub current_time_ms: f64,
    pub is_playing: bool,
    pub is_looping: bool,
    pub zoom: f32,
    pub grid_enabled: bool,
    pub view_scale: ViewScale,
    pub selected_layer_idx: Option<usize>,
    pub selected_layers: HashSet<usize>,
    pub multi_mode: bool,
    pub undo_stack: Vec<Project>,
    pub redo_stack: Vec<Project>,
    pub selected_fx_idx: Option<usize>,
    pub effects_catalog: Vec<crate::catalog::Effect>,
    pub fx_search_query: String,
    pub last_frame_instant: Option<std::time::Instant>,
    pub project_path: String,
    pub clipboard_layer: Option<crate::core::LayerClipboard>,
    pub clipboard_style: Option<crate::core::StyleClipboard>,
    pub expanded_groups: HashSet<usize>,
    pub shapes_catalog: Vec<String>,
    pub rename_text: String,
    pub media_input_path: String,
}

impl AppState {
    pub fn push_undo(&mut self) {
        if self.undo_stack.len() >= 60 {
            self.undo_stack.remove(0);
        }
        self.undo_stack.push(self.project.clone());
        self.redo_stack.clear();
    }

    pub fn undo(&mut self) {
        if let Some(prev) = self.undo_stack.pop() {
            self.redo_stack.push(self.project.clone());
            self.project = prev;
        }
    }

    pub fn redo(&mut self) {
        if let Some(next) = self.redo_stack.pop() {
            self.undo_stack.push(self.project.clone());
            self.project = next;
        }
    }
}

pub struct OpenMotionTabViewer<'a> {
    pub state: &'a mut AppState,
}

impl<'a> TabViewer for OpenMotionTabViewer<'a> {
    type Tab = Tab;

    fn id(&mut self, tab: &mut Self::Tab) -> Id {
        Id::new(*tab)
    }

    fn title(&mut self, tab: &mut Self::Tab) -> WidgetText {
        match tab {
            Tab::AssetBrowser => "Asset Browser".into(),
            Tab::Viewer => "Viewer".into(),
            Tab::Inspector => "Inspector".into(),
            Tab::EffectLibrary => "Effect Library".into(),
            Tab::Timeline => "Timeline".into(),
            Tab::Proyek => "Proyek".into(),
            Tab::Ekspor => "Ekspor".into(),
            Tab::Audio => "Audio".into(),
        }
    }

    fn ui(&mut self, ui: &mut Ui, tab: &mut Self::Tab) {
        match tab {
            Tab::AssetBrowser => {
                egui::CollapsingHeader::new("Media")
                    .default_open(true)
                    .show(ui, |ui| {
                        let media_list = self.state.project.list_media();
                        if media_list.is_empty() {
                            ui.label("Galeri media kosong.");
                        } else {
                            for (idx, m) in media_list.iter().enumerate() {
                                ui.horizontal(|ui| {
                                    ui.label(format!("{}. [{}] {}", idx + 1, m.media_type, m.filename));
                                    if let Some(l_idx) = self.state.selected_layer_idx {
                                        if ui.button("Pasang").clicked() {
                                            self.state.push_undo();
                                            let _ = self.state.project.attach_media_to_layer(self.state.active_scene_idx, l_idx, &m.uri);
                                        }
                                    }
                                });
                            }
                        }
                        ui.separator();
                        ui.horizontal(|ui| {
                            ui.text_edit_singleline(&mut self.state.media_input_path);
                            if ui.button("+ Tambah Media").clicked() {
                                let path_buf = std::path::PathBuf::from(&self.state.media_input_path);
                                if path_buf.exists() {
                                    self.state.push_undo();
                                    let _ = crate::core::import_media_file(&mut self.state.project, &path_buf);
                                    self.state.media_input_path.clear();
                                }
                            }
                        });
                    });

                egui::CollapsingHeader::new("Shapes")
                    .default_open(true)
                    .show(ui, |ui| {
                        egui::ScrollArea::vertical()
                            .id_salt("shapes_scroll")
                            .max_height(200.0)
                            .show(ui, |ui| {
                                let shapes = self.state.shapes_catalog.clone();
                                for shape_key in shapes {
                                    if ui.button(format!("◼ {}", shape_key)).clicked() {
                                        self.state.push_undo();
                                        if let Ok(new_idx) = self.state.project.add_shape_layer(self.state.active_scene_idx, &shape_key, &shape_key) {
                                            self.state.selected_layer_idx = Some(new_idx);
                                            self.state.selected_layers.clear();
                                            self.state.selected_layers.insert(new_idx);
                                        }
                                    }
                                }
                            });
                    });

                egui::CollapsingHeader::new("Preset")
                    .default_open(true)
                    .show(ui, |ui| {
                        let presets = ["preset/Beraksi.xml", "preset/TestVideo.xml"];
                        for p_path in presets {
                            if ui.button(format!("Muat: {}", p_path)).clicked() {
                                if let Ok(content) = std::fs::read_to_string(p_path) {
                                    if let Ok(p) = Project::parse_xml(&content) {
                                        self.state.project = p;
                                        self.state.active_scene_idx = 0;
                                        self.state.selected_layer_idx = None;
                                        self.state.selected_layers.clear();
                                        self.state.undo_stack.clear();
                                        self.state.redo_stack.clear();
                                        self.state.project_path = p_path.to_string();
                                    }
                                }
                            }
                        }
                    });
            }
            Tab::Timeline => {
                let (duration_ms, fps) = self
                    .state
                    .project
                    .scenes
                    .get(self.state.active_scene_idx)
                    .map(|s| (s.duration_ms, s.fps))
                    .unwrap_or((10000, 30.0));
                let frame_step_ms = 1000.0 / fps;

                let mut action_split: Option<(Vec<usize>, i64)> = None;
                let mut action_trim_l: Option<(Vec<usize>, i64)> = None;
                let mut action_trim_r: Option<(Vec<usize>, i64)> = None;
                let mut action_ext_s: Option<(Vec<usize>, i64)> = None;
                let mut action_red_s: Option<(Vec<usize>, i64)> = None;
                let mut action_ext_e: Option<(Vec<usize>, i64)> = None;
                let mut action_red_e: Option<(Vec<usize>, i64)> = None;
                let mut action_bm_toggle: Option<i64> = None;
                let mut action_jump_prev = false;
                let mut action_jump_next = false;
                let mut action_kf_add: Option<(Vec<usize>, &'static str, i64)> = None;
                let mut action_kf_del: Option<(Vec<usize>, &'static str, i64)> = None;
                let mut action_align_screen: Option<(Vec<usize>, &'static str, i64)> = None;
                let mut action_align_timeline: Option<(Vec<usize>, &'static str)> = None;

                if self.state.active_scene_idx > 0 {
                    ui.horizontal(|ui| {
                        ui.label(RichText::new("📂 Di dalam Grup").strong());
                        if ui.button("⬆ Keluar ke Proyek").clicked() {
                            self.state.active_scene_idx = 0;
                            self.state.selected_layer_idx = None;
                            self.state.selected_layers.clear();
                        }
                    });
                    ui.separator();
                }

                ui.horizontal(|ui| {
                    if ui.button(if self.state.is_playing { "⏸" } else { "▶" }).clicked() {
                        self.state.is_playing = !self.state.is_playing;
                        self.state.last_frame_instant = Some(std::time::Instant::now());
                    }
                    if ui.button("⏮").clicked() {
                        self.state.current_time_ms = 0.0;
                    }
                    if ui.button("⏪").clicked() {
                        self.state.current_time_ms = (self.state.current_time_ms - frame_step_ms).max(0.0);
                    }
                    if ui.button("⏩").clicked() {
                        self.state.current_time_ms = (self.state.current_time_ms + frame_step_ms).min(duration_ms as f64);
                    }
                    if ui.button("⏭").clicked() {
                        self.state.current_time_ms = duration_ms as f64;
                    }

                    ui.checkbox(&mut self.state.is_looping, "Loop");

                    ui.separator();
                    ui.label(RichText::new(format_time(self.state.current_time_ms)).monospace().strong());
                    ui.label(format!("/ {}", format_time(duration_ms as f64)));

                    ui.separator();
                    let current_frame = (self.state.current_time_ms / frame_step_ms).floor() as i64;
                    let total_frames = (duration_ms as f64 / frame_step_ms).floor() as i64;
                    ui.label(format!("Frame: {} / {}", current_frame, total_frames));

                    ui.separator();
                    ui.label("Zoom:");
                    ui.add(egui::Slider::new(&mut self.state.zoom, 0.1..=5.0));
                });

                ui.separator();

                let now_ms = self.state.current_time_ms as i64;
                let target_layers: Vec<usize> = if self.state.multi_mode {
                    let mut list: Vec<usize> = self.state.selected_layers.iter().copied().collect();
                    list.sort();
                    if list.is_empty() {
                        if let Some(idx) = self.state.selected_layer_idx {
                            list.push(idx);
                        }
                    }
                    list
                } else {
                    self.state.selected_layer_idx.map(|idx| vec![idx]).unwrap_or_default()
                };
                let has_selection = !target_layers.is_empty();

                let mut action_add_layer: Option<LayerKind> = None;
                let mut action_dup_layer = false;
                let mut action_del_layer = false;
                let mut action_group_layers = false;
                let mut action_ungroup_layer = false;
                let mut action_copy_layer = false;
                let mut action_paste_layer = false;
                let mut action_copy_style = false;
                let mut action_paste_style = false;
                let mut action_select_all = false;
                let mut action_deselect_all = false;

                ui.horizontal_wrapped(|ui| {
                    egui::ComboBox::from_id_salt("add_layer_combo")
                        .selected_text("+ Tambah Layer")
                        .show_ui(ui, |ui| {
                            for kind in &[
                                LayerKind::Gambar,
                                LayerKind::Video,
                                LayerKind::Audio,
                                LayerKind::Bentuk,
                                LayerKind::Teks,
                                LayerKind::ObjekNull,
                                LayerKind::Kamera,
                                LayerKind::Grup,
                                LayerKind::GambarVektor,
                            ] {
                                if ui.selectable_label(false, kind.as_str()).clicked() {
                                    action_add_layer = Some(*kind);
                                }
                            }
                        });

                    if ui.add_enabled(has_selection, egui::Button::new("📋 Duplikat")).clicked() {
                        action_dup_layer = true;
                    }
                    if ui.add_enabled(has_selection, egui::Button::new("🗑 Hapus")).clicked() {
                        action_del_layer = true;
                    }
                    if ui.add_enabled(target_layers.len() >= 2, egui::Button::new("📦 Grup")).clicked() {
                        action_group_layers = true;
                    }
                    let can_ungroup = self.state.selected_layer_idx.and_then(|idx| {
                        self.state.project.scenes.get(self.state.active_scene_idx).and_then(|s| s.layers.get(idx))
                    }).map(|l| l.kind == LayerKind::Grup).unwrap_or(false);
                    if ui.add_enabled(can_ungroup, egui::Button::new("📤 Bongkar")).clicked() {
                        action_ungroup_layer = true;
                    }

                    if ui.add_enabled(has_selection, egui::Button::new("Salin")).clicked() {
                        action_copy_layer = true;
                    }
                    if ui.add_enabled(self.state.clipboard_layer.is_some(), egui::Button::new("Tempel")).clicked() {
                        action_paste_layer = true;
                    }
                    if ui.add_enabled(has_selection, egui::Button::new("Salin Gaya")).clicked() {
                        action_copy_style = true;
                    }
                    if ui.add_enabled(has_selection && self.state.clipboard_style.is_some(), egui::Button::new("Tempel Gaya")).clicked() {
                        action_paste_style = true;
                    }

                    if ui.button("Pilih Semua").clicked() {
                        action_select_all = true;
                    }
                    if ui.button("Batal Pilih").clicked() {
                        action_deselect_all = true;
                    }
                });

                ui.separator();

                ui.horizontal_wrapped(|ui| {
                    let can_split = has_selection && target_layers.iter().all(|&idx| {
                        if let Some(l) = self
                            .state
                            .project
                            .scenes
                            .get(self.state.active_scene_idx)
                            .and_then(|s| s.layers.get(idx))
                        {
                            now_ms > l.start_ms + 50 && now_ms < l.end_ms - 50
                        } else {
                            false
                        }
                    });
                    if ui.add_enabled(can_split, egui::Button::new("✂ Bagi")).clicked() {
                        action_split = Some((target_layers.clone(), now_ms));
                    }

                    let can_trim_l = has_selection && target_layers.iter().all(|&idx| {
                        if let Some(l) = self
                            .state
                            .project
                            .scenes
                            .get(self.state.active_scene_idx)
                            .and_then(|s| s.layers.get(idx))
                        {
                            now_ms > l.start_ms && now_ms < l.end_ms
                        } else {
                            false
                        }
                    });
                    if ui.add_enabled(can_trim_l, egui::Button::new("◀| Potong Kiri")).clicked() {
                        action_trim_l = Some((target_layers.clone(), now_ms));
                    }

                    let can_trim_r = has_selection && target_layers.iter().all(|&idx| {
                        if let Some(l) = self
                            .state
                            .project
                            .scenes
                            .get(self.state.active_scene_idx)
                            .and_then(|s| s.layers.get(idx))
                        {
                            now_ms > l.start_ms && now_ms < l.end_ms
                        } else {
                            false
                        }
                    });
                    if ui.add_enabled(can_trim_r, egui::Button::new("|▶ Potong Kanan")).clicked() {
                        action_trim_r = Some((target_layers.clone(), now_ms));
                    }

                    if ui.add_enabled(has_selection, egui::Button::new("⇤ Perpanjang Mulai")).clicked() {
                        action_ext_s = Some((target_layers.clone(), now_ms));
                    }

                    if ui.add_enabled(has_selection, egui::Button::new("⇥ Perpendek Mulai")).clicked() {
                        action_red_s = Some((target_layers.clone(), now_ms));
                    }

                    if ui.add_enabled(has_selection, egui::Button::new("Perpanjang Akhir ⇥")).clicked() {
                        action_ext_e = Some((target_layers.clone(), now_ms));
                    }

                    if ui.add_enabled(has_selection, egui::Button::new("Perpendek Akhir ⇤")).clicked() {
                        action_red_e = Some((target_layers.clone(), now_ms));
                    }

                    ui.separator();

                    if ui.button("🔖 Bookmark").clicked() {
                        action_bm_toggle = Some(now_ms);
                    }
                    if ui.button("⏮ BM/KF").clicked() {
                        action_jump_prev = true;
                    }
                    if ui.button("⏭ BM/KF").clicked() {
                        action_jump_next = true;
                    }

                    ui.separator();
                    ui.checkbox(&mut self.state.multi_mode, "Mode Multi");
                });

                ui.separator();

                ui.horizontal_wrapped(|ui| {
                    ui.label("Keyframe:");
                    for prop in &["opacity", "location", "scale", "rotation"] {
                        let (lbl_add, lbl_del) = match *prop {
                            "opacity" => ("+KF Opasitas", "-KF Opasitas"),
                            "location" => ("+KF Posisi", "-KF Posisi"),
                            "scale" => ("+KF Skala", "-KF Skala"),
                            "rotation" => ("+KF Rotasi", "-KF Rotasi"),
                            _ => ("", ""),
                        };
                        if ui.add_enabled(has_selection, egui::Button::new(lbl_add)).clicked() {
                            action_kf_add = Some((target_layers.clone(), *prop, now_ms));
                        }
                        if ui.add_enabled(has_selection, egui::Button::new(lbl_del)).clicked() {
                            action_kf_del = Some((target_layers.clone(), *prop, now_ms));
                        }
                    }

                    ui.separator();
                    ui.label("Align Layar:");
                    for (mode_str, mode_lbl) in &[
                        ("left", "Kiri"),
                        ("center-h", "Tengah-H"),
                        ("right", "Kanan"),
                        ("top", "Atas"),
                        ("center-v", "Tengah-V"),
                        ("bottom", "Bawah"),
                        ("distribute-h", "Dist-H"),
                        ("distribute-v", "Dist-V"),
                    ] {
                        if ui.add_enabled(has_selection, egui::Button::new(*mode_lbl)).clicked() {
                            action_align_screen = Some((target_layers.clone(), *mode_str, now_ms));
                        }
                    }

                    ui.separator();
                    ui.label("Align Timeline:");
                    let can_align_tl = target_layers.len() >= 2;
                    for (mode_str, mode_lbl) in &[
                        ("left", "Kiri"),
                        ("right", "Kanan"),
                        ("distribute", "Distribusi"),
                    ] {
                        if ui.add_enabled(can_align_tl, egui::Button::new(*mode_lbl)).clicked() {
                            action_align_timeline = Some((target_layers.clone(), *mode_str));
                        }
                    }
                });

                if let Some((targets, t)) = action_split {
                    self.state.push_undo();
                    let mut sorted = targets.clone();
                    sorted.sort_by(|a, b| b.cmp(a));
                    for idx in sorted {
                        let _ = self.state.project.split_layer(idx, t);
                    }
                    if let Some(first_sel) = targets.first().copied() {
                        self.state.selected_layers.clear();
                        self.state.selected_layers.insert(first_sel);
                        self.state.selected_layers.insert(first_sel + 1);
                        self.state.selected_layer_idx = Some(first_sel);
                    }
                }
                if let Some((targets, t)) = action_trim_l {
                    self.state.push_undo();
                    for idx in &targets {
                        let _ = self.state.project.trim_layer_left(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_trim_r {
                    self.state.push_undo();
                    for idx in &targets {
                        let _ = self.state.project.trim_layer_right(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_ext_s {
                    self.state.push_undo();
                    for idx in &targets {
                        let _ = self.state.project.extend_start(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_red_s {
                    self.state.push_undo();
                    for idx in &targets {
                        let _ = self.state.project.reduce_start(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_ext_e {
                    self.state.push_undo();
                    for idx in &targets {
                        let _ = self.state.project.extend_end(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_red_e {
                    self.state.push_undo();
                    for idx in &targets {
                        let _ = self.state.project.reduce_end(*idx, t);
                    }
                }
                if let Some(t) = action_bm_toggle {
                    self.state.push_undo();
                    let _ = self.state.project.toggle_bookmark(t);
                }
                if action_jump_prev {
                    self.state.current_time_ms = self
                        .state
                        .project
                        .jump_prev_bookmark_or_keyframe(self.state.selected_layer_idx, self.state.current_time_ms);
                }
                if action_jump_next {
                    self.state.current_time_ms = self
                        .state
                        .project
                        .jump_next_bookmark_or_keyframe(self.state.selected_layer_idx, self.state.current_time_ms);
                }
                if let Some((targets, prop, t)) = action_kf_add {
                    self.state.push_undo();
                    for idx in &targets {
                        let _ = self.state.project.add_keyframe(*idx, prop, t);
                    }
                }
                if let Some((targets, prop, t)) = action_kf_del {
                    self.state.push_undo();
                    for idx in &targets {
                        let _ = self.state.project.delete_keyframe(*idx, prop, t);
                    }
                }
                if let Some((targets, mode_str, t)) = action_align_screen {
                    self.state.push_undo();
                    let _ = self.state.project.align_screen(&targets, mode_str, t);
                }
                if let Some((targets, mode_str)) = action_align_timeline {
                    self.state.push_undo();
                    let _ = self.state.project.align_timeline(&targets, mode_str);
                }

                if let Some(kind) = action_add_layer {
                    self.state.push_undo();
                    if let Ok(idx) = self.state.project.add_layer(self.state.active_scene_idx, kind, None) {
                        self.state.selected_layers.clear();
                        self.state.selected_layers.insert(idx);
                        self.state.selected_layer_idx = Some(idx);
                    }
                }
                if action_dup_layer {
                    if let Some(idx) = self.state.selected_layer_idx {
                        self.state.push_undo();
                        if let Ok(new_idx) = self.state.project.duplicate_layer(self.state.active_scene_idx, idx) {
                            self.state.selected_layers.clear();
                            self.state.selected_layers.insert(new_idx);
                            self.state.selected_layer_idx = Some(new_idx);
                        }
                    }
                }
                if action_del_layer {
                    self.state.push_undo();
                    let _ = self.state.project.delete_layers(self.state.active_scene_idx, &target_layers);
                    self.state.selected_layers.clear();
                    self.state.selected_layer_idx = None;
                }
                if action_group_layers {
                    self.state.push_undo();
                    if let Ok(g_idx) = self.state.project.group_layers(self.state.active_scene_idx, &target_layers, "Grup Baru") {
                        self.state.selected_layers.clear();
                        self.state.selected_layers.insert(g_idx);
                        self.state.selected_layer_idx = Some(g_idx);
                    }
                }
                if action_ungroup_layer {
                    if let Some(idx) = self.state.selected_layer_idx {
                        self.state.push_undo();
                        if let Ok(new_indices) = self.state.project.ungroup_layer(self.state.active_scene_idx, idx) {
                            self.state.selected_layers.clear();
                            for ni in &new_indices {
                                self.state.selected_layers.insert(*ni);
                            }
                            self.state.selected_layer_idx = new_indices.first().copied();
                        }
                    }
                }
                if action_copy_layer {
                    if let Some(idx) = self.state.selected_layer_idx {
                        self.state.clipboard_layer = self.state.project.copy_layer(self.state.active_scene_idx, idx).ok();
                    }
                }
                if action_paste_layer {
                    if let Some(ref clip) = self.state.clipboard_layer.clone() {
                        self.state.push_undo();
                        if let Ok(new_idx) = self.state.project.paste_layer(self.state.active_scene_idx, clip, 0) {
                            self.state.selected_layers.clear();
                            self.state.selected_layers.insert(new_idx);
                            self.state.selected_layer_idx = Some(new_idx);
                        }
                    }
                }
                if action_copy_style {
                    if let Some(idx) = self.state.selected_layer_idx {
                        self.state.clipboard_style = self.state.project.copy_style(self.state.active_scene_idx, idx).ok();
                    }
                }
                if action_paste_style {
                    if let (Some(idx), Some(ref clip)) = (self.state.selected_layer_idx, self.state.clipboard_style.clone()) {
                        self.state.push_undo();
                        let _ = self.state.project.paste_style(self.state.active_scene_idx, &[idx], clip);
                    }
                }
                if action_select_all {
                    if let Some(s) = self.state.project.scenes.get(self.state.active_scene_idx) {
                        self.state.selected_layers = (0..s.layers.len()).collect();
                        self.state.selected_layer_idx = (0..s.layers.len()).next();
                    }
                }
                if action_deselect_all {
                    self.state.selected_layers.clear();
                    self.state.selected_layer_idx = None;
                }

                ui.separator();

                let (layers, bookmarks) = self
                    .state
                    .project
                    .scenes
                    .get(self.state.active_scene_idx)
                    .map(|s| (s.layers.clone(), s.bookmarks.clone()))
                    .unwrap_or_default();
                let pixels_per_ms = 0.1 * self.state.zoom;

                ui.horizontal(|ui| {
                    ui.allocate_ui_with_layout(
                        egui::vec2(260.0, ui.available_height()),
                        egui::Layout::top_down(egui::Align::Min),
                        |ui| {
                            ui.horizontal(|ui| {
                                ui.strong("Daftar Layer");
                                if ui.small_button("Buka Semua").clicked() {
                                    if let Some(s) = self.state.project.scenes.get(self.state.active_scene_idx) {
                                        for (i, l) in s.layers.iter().enumerate() {
                                            if l.kind == LayerKind::Grup {
                                                self.state.expanded_groups.insert(i);
                                            }
                                        }
                                    }
                                }
                                if ui.small_button("Tutup").clicked() {
                                    self.state.expanded_groups.clear();
                                }
                            });
                            ui.add_space(8.0);

                            let mut action_toggle_mute: Option<usize> = None;
                            let mut action_enter_group: Option<usize> = None;
                            let mut action_set_parent: Option<(usize, Option<String>)> = None;
                            let mut action_rename_layer: Option<(usize, String)> = None;

                            egui::ScrollArea::vertical()
                                .id_salt("layer_headers_scroll")
                                .show(ui, |ui| {
                                    for (idx, layer) in layers.iter().enumerate() {
                                        ui.horizontal(|ui| {
                                            if layer.kind == LayerKind::Grup {
                                                let is_exp = self.state.expanded_groups.contains(&idx);
                                                let toggle_icon = if is_exp { "▼" } else { "▶" };
                                                if ui.small_button(toggle_icon).clicked() {
                                                    if is_exp {
                                                        self.state.expanded_groups.remove(&idx);
                                                    } else {
                                                        self.state.expanded_groups.insert(idx);
                                                    }
                                                }
                                            } else {
                                                ui.add_space(14.0);
                                            }

                                            if layer.kind == LayerKind::Audio || layer.kind == LayerKind::Video {
                                                let mute_icon = if layer.muted { "🔇" } else { "🔊" };
                                                if ui.small_button(mute_icon).clicked() {
                                                    action_toggle_mute = Some(idx);
                                                }
                                            } else {
                                                ui.add_space(18.0);
                                            }

                                            let is_selected = self.state.selected_layers.contains(&idx)
                                                || self.state.selected_layer_idx == Some(idx);
                                            let label_text = format!("[{}] {}", layer.kind.as_str(), layer.name);
                                            let resp = ui.selectable_label(is_selected, label_text);
                                            if resp.clicked() {
                                                let is_ctrl = ui.input(|i| i.modifiers.ctrl || i.modifiers.command);
                                                if is_ctrl {
                                                    if self.state.selected_layers.contains(&idx) {
                                                        self.state.selected_layers.remove(&idx);
                                                        if self.state.selected_layer_idx == Some(idx) {
                                                            self.state.selected_layer_idx = self.state.selected_layers.iter().next().copied();
                                                        }
                                                    } else {
                                                        self.state.selected_layers.insert(idx);
                                                        self.state.selected_layer_idx = Some(idx);
                                                    }
                                                } else {
                                                    self.state.selected_layers.clear();
                                                    self.state.selected_layers.insert(idx);
                                                    self.state.selected_layer_idx = Some(idx);
                                                }
                                                self.state.rename_text = layer.name.clone();
                                            }

                                            if let Some(ref p) = self.state.project.get_layer_parent(self.state.active_scene_idx, idx) {
                                                ui.small(format!("↳{}", p));
                                            }

                                            if layer.kind == LayerKind::Grup {
                                                if ui.small_button("Masuk").clicked() {
                                                    action_enter_group = Some(idx);
                                                }
                                            }
                                        });

                                        if self.state.selected_layer_idx == Some(idx) {
                                            ui.horizontal(|ui| {
                                                ui.add_space(18.0);
                                                ui.label("Nama:");
                                                ui.text_edit_singleline(&mut self.state.rename_text);
                                                if ui.button("OK").clicked() {
                                                    action_rename_layer = Some((idx, self.state.rename_text.clone()));
                                                }
                                            });

                                            ui.horizontal(|ui| {
                                                ui.add_space(18.0);
                                                ui.label("Induk:");
                                                let current_parent = self.state.project.get_layer_parent(self.state.active_scene_idx, idx);
                                                let parent_display = current_parent.clone().unwrap_or_else(|| "Tanpa Induk".to_string());
                                                egui::ComboBox::from_id_salt(format!("parent_combo_{}", idx))
                                                    .selected_text(parent_display)
                                                    .show_ui(ui, |ui| {
                                                        if ui.selectable_label(current_parent.is_none(), "Tanpa Induk").clicked() {
                                                            action_set_parent = Some((idx, None));
                                                        }
                                                        for (other_i, other_l) in layers.iter().enumerate() {
                                                            if other_i != idx {
                                                                let is_match = current_parent.as_deref() == Some(&other_l.name);
                                                                if ui.selectable_label(is_match, &other_l.name).clicked() {
                                                                    action_set_parent = Some((idx, Some(other_l.name.clone())));
                                                                }
                                                            }
                                                        }
                                                    });
                                            });
                                        }

                                        if layer.kind == LayerKind::Grup && self.state.expanded_groups.contains(&idx) {
                                            if let Some(sub_idx) = self.state.project.find_group_scene_idx(self.state.active_scene_idx, idx) {
                                                if let Some(sub_scene) = self.state.project.scenes.get(sub_idx) {
                                                    for sub_l in &sub_scene.layers {
                                                        ui.horizontal(|ui| {
                                                            ui.add_space(28.0);
                                                            ui.small(format!("• [{}] {}", sub_l.kind.as_str(), sub_l.name));
                                                        });
                                                    }
                                                }
                                            }
                                        }
                                    }
                                });

                            if let Some(idx) = action_toggle_mute {
                                self.state.push_undo();
                                let _ = self.state.project.toggle_mute(self.state.active_scene_idx, idx);
                            }
                            if let Some(idx) = action_enter_group {
                                if let Some(sub_idx) = self.state.project.find_group_scene_idx(self.state.active_scene_idx, idx) {
                                    self.state.active_scene_idx = sub_idx;
                                    self.state.selected_layer_idx = None;
                                    self.state.selected_layers.clear();
                                }
                            }
                            if let Some((child_idx, p_name)) = action_set_parent {
                                self.state.push_undo();
                                let _ = self.state.project.set_parent(self.state.active_scene_idx, child_idx, p_name.as_deref());
                            }
                            if let Some((idx, new_name)) = action_rename_layer {
                                self.state.push_undo();
                                let _ = self.state.project.rename_layer(self.state.active_scene_idx, idx, &new_name);
                            }
                        },
                    );

                    ui.separator();

                    egui::ScrollArea::both()
                        .id_salt("timeline_tracks_scroll")
                        .show(ui, |ui| {
                            let total_width = (duration_ms as f32 * pixels_per_ms).max(600.0);
                            let total_height = 24.0 + (layers.len() as f32 * 26.0).max(100.0);
                            let (rect, response) = ui.allocate_exact_size(
                                egui::vec2(total_width, total_height),
                                Sense::click_and_drag(),
                            );
                            let painter = ui.painter_at(rect);

                            let ruler_rect = Rect::from_min_size(rect.min, egui::vec2(rect.width(), 24.0));
                            painter.rect_filled(ruler_rect, 0.0, Color32::from_rgb(32, 34, 40));
                            painter.line_segment(
                                [
                                    Pos2::new(rect.min.x, rect.min.y + 24.0),
                                    Pos2::new(rect.max.x, rect.min.y + 24.0),
                                ],
                                Stroke::new(1.0, Color32::from_rgb(60, 60, 70)),
                            );

                            let max_sec = (duration_ms as f64 / 1000.0).ceil() as u32;
                            for sec in 0..=max_sec {
                                let x = rect.min.x + (sec as f32 * 1000.0) * pixels_per_ms;
                                if x <= rect.max.x {
                                    painter.line_segment(
                                        [Pos2::new(x, rect.min.y + 12.0), Pos2::new(x, rect.min.y + 24.0)],
                                        Stroke::new(1.0, Color32::from_rgb(140, 140, 150)),
                                    );
                                    painter.text(
                                        Pos2::new(x + 3.0, rect.min.y + 3.0),
                                        egui::Align2::LEFT_TOP,
                                        format!("{}s", sec),
                                        egui::FontId::proportional(10.0),
                                        Color32::from_rgb(180, 180, 190),
                                    );
                                }
                            }

                            for &bm_ms in &bookmarks {
                                let bm_x = rect.min.x + (bm_ms as f32 * pixels_per_ms);
                                if bm_x >= rect.min.x && bm_x <= rect.max.x {
                                    painter.line_segment(
                                        [Pos2::new(bm_x, rect.min.y), Pos2::new(bm_x, rect.max.y)],
                                        Stroke::new(1.0, Color32::from_rgb(0, 200, 255)),
                                    );
                                    let bm_diamond = vec![
                                        Pos2::new(bm_x, rect.min.y),
                                        Pos2::new(bm_x + 4.0, rect.min.y + 6.0),
                                        Pos2::new(bm_x, rect.min.y + 12.0),
                                        Pos2::new(bm_x - 4.0, rect.min.y + 6.0),
                                    ];
                                    painter.add(egui::Shape::convex_polygon(
                                        bm_diamond,
                                        Color32::from_rgb(0, 200, 255),
                                        Stroke::new(1.0, Color32::BLACK),
                                    ));
                                }
                            }

                            if response.clicked() || response.dragged() {
                                if let Some(pointer_pos) = response.interact_pointer_pos() {
                                    let rel_x = (pointer_pos.x - rect.min.x).max(0.0);
                                    let new_ms = (rel_x / pixels_per_ms) as f64;
                                    self.state.current_time_ms = new_ms.clamp(0.0, duration_ms as f64);
                                    if response.clicked() && pointer_pos.y >= rect.min.y + 24.0 {
                                        let row = ((pointer_pos.y - (rect.min.y + 24.0)) / 26.0).floor() as usize;
                                        if row < layers.len() {
                                            let is_ctrl = ui.input(|i| i.modifiers.ctrl || i.modifiers.command);
                                            if is_ctrl {
                                                if self.state.selected_layers.contains(&row) {
                                                    self.state.selected_layers.remove(&row);
                                                    if self.state.selected_layer_idx == Some(row) {
                                                        self.state.selected_layer_idx = self.state.selected_layers.iter().next().copied();
                                                    }
                                                } else {
                                                    self.state.selected_layers.insert(row);
                                                    self.state.selected_layer_idx = Some(row);
                                                }
                                            } else {
                                                self.state.selected_layers.clear();
                                                self.state.selected_layers.insert(row);
                                                self.state.selected_layer_idx = Some(row);
                                            }
                                        }
                                    }
                                }
                            }

                            for (idx, layer) in layers.iter().enumerate() {
                                let row_y = rect.min.y + 24.0 + (idx as f32 * 26.0);
                                let row_rect = Rect::from_min_size(
                                    Pos2::new(rect.min.x, row_y),
                                    egui::vec2(rect.width(), 26.0),
                                );
                                let is_selected = self.state.selected_layers.contains(&idx)
                                    || self.state.selected_layer_idx == Some(idx);
                                let bg_col = if is_selected {
                                    Color32::from_rgb(34, 45, 55)
                                } else if idx % 2 == 0 {
                                    Color32::from_rgb(24, 25, 30)
                                } else {
                                    Color32::from_rgb(28, 29, 35)
                                };
                                painter.rect_filled(row_rect, 0.0, bg_col);

                                let span_start = (rect.min.x + (layer.start_ms as f32 * pixels_per_ms))
                                    .clamp(rect.min.x, rect.max.x);
                                let span_end = (rect.min.x + (layer.end_ms as f32 * pixels_per_ms))
                                    .clamp(rect.min.x, rect.max.x);

                                if span_end > span_start {
                                    let span_rect = Rect::from_min_max(
                                        Pos2::new(span_start, row_y + 2.0),
                                        Pos2::new(span_end, row_y + 24.0),
                                    );
                                    let base_col = deterministic_color(&layer.name, 0.7);
                                    let stroke = if is_selected {
                                        Stroke::new(2.0, Color32::from_rgb(0, 220, 255))
                                    } else {
                                        Stroke::new(1.0, Color32::from_rgb(80, 80, 90))
                                    };
                                    painter.rect(span_rect, 3.0, base_col, stroke, egui::StrokeKind::Middle);
                                    painter.text(
                                        Pos2::new(span_start + 6.0, row_y + 13.0),
                                        egui::Align2::LEFT_CENTER,
                                        &layer.name,
                                        egui::FontId::proportional(11.0),
                                        Color32::WHITE,
                                    );
                                }

                                let duration = (layer.end_ms - layer.start_ms).max(1) as f64;
                                let mut all_kf_t = Vec::new();
                                for kf in &layer.transform.location.kfs {
                                    all_kf_t.push(kf.t);
                                }
                                for kf in &layer.transform.scale.kfs {
                                    all_kf_t.push(kf.t);
                                }
                                for kf in &layer.transform.rotation.kfs {
                                    all_kf_t.push(kf.t);
                                }
                                for kf in &layer.transform.opacity.kfs {
                                    all_kf_t.push(kf.t);
                                }
                                for kf in &layer.keyframes {
                                    let norm_t = if duration > 0.0 {
                                        (kf.time_ms as f64) / duration
                                    } else {
                                        0.0
                                    };
                                    all_kf_t.push(norm_t);
                                }
                                all_kf_t.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
                                all_kf_t.dedup();

                                for kf_t in all_kf_t {
                                    let kf_ms = layer.start_ms as f64 + kf_t * duration;
                                    let kf_x = rect.min.x + (kf_ms as f32 * pixels_per_ms);
                                    if kf_x >= rect.min.x && kf_x <= rect.max.x {
                                        let center = Pos2::new(kf_x, row_y + 13.0);
                                        let diamond_pts = vec![
                                            Pos2::new(center.x, center.y - 4.5),
                                            Pos2::new(center.x + 4.5, center.y),
                                            Pos2::new(center.x, center.y + 4.5),
                                            Pos2::new(center.x - 4.5, center.y),
                                        ];
                                        painter.add(egui::Shape::convex_polygon(
                                            diamond_pts,
                                            Color32::from_rgb(255, 215, 0),
                                            Stroke::new(1.0, Color32::BLACK),
                                        ));
                                    }
                                }
                            }

                            let playhead_x = rect.min.x + (self.state.current_time_ms as f32 * pixels_per_ms);
                            painter.line_segment(
                                [Pos2::new(playhead_x, rect.min.y), Pos2::new(playhead_x, rect.max.y)],
                                Stroke::new(2.0, Color32::from_rgb(255, 40, 40)),
                            );
                            let marker_pts = vec![
                                Pos2::new(playhead_x - 5.0, rect.min.y),
                                Pos2::new(playhead_x + 5.0, rect.min.y),
                                Pos2::new(playhead_x + 5.0, rect.min.y + 8.0),
                                Pos2::new(playhead_x, rect.min.y + 14.0),
                                Pos2::new(playhead_x - 5.0, rect.min.y + 8.0),
                            ];
                            painter.add(egui::Shape::convex_polygon(
                                marker_pts,
                                Color32::from_rgb(255, 40, 40),
                                Stroke::new(1.0, Color32::WHITE),
                            ));
                        });
                });
            }
            Tab::Viewer => {
                let scene = self.state.project.scenes.get(self.state.active_scene_idx);
                let scene_w = scene.map(|s| s.width).unwrap_or(1080) as f32;
                let scene_h = scene.map(|s| s.height).unwrap_or(1920) as f32;
                let scene_fps = scene.map(|s| s.fps).unwrap_or(30.0);

                ui.horizontal(|ui| {
                    ui.label("Ukuran:");
                    let current_scale = self.state.view_scale;
                    egui::ComboBox::from_id_salt("view_scale_select")
                        .selected_text(match current_scale {
                            ViewScale::Auto => "Auto",
                            ViewScale::OneX => "1x",
                            ViewScale::TwoX => "2x",
                        })
                        .show_ui(ui, |ui| {
                            ui.selectable_value(&mut self.state.view_scale, ViewScale::Auto, "Auto");
                            ui.selectable_value(&mut self.state.view_scale, ViewScale::OneX, "1x");
                            ui.selectable_value(&mut self.state.view_scale, ViewScale::TwoX, "2x");
                        });

                    ui.checkbox(&mut self.state.grid_enabled, "Kisi / Grid");

                    ui.separator();
                    ui.label(format!("{:.0} x {:.0} @ {:.0} FPS", scene_w, scene_h, scene_fps));

                    if let Some(sel_idx) = self.state.selected_layer_idx {
                        if let Some(l) = scene.and_then(|s| s.layers.get(sel_idx)) {
                            ui.separator();
                            if self.state.selected_layers.len() > 1 {
                                ui.label(
                                    RichText::new(format!("Terpilih: {} layer", self.state.selected_layers.len()))
                                        .color(Color32::from_rgb(0, 220, 255)),
                                );
                            } else {
                                ui.label(
                                    RichText::new(format!("Terpilih: [{}] {}", l.kind.as_str(), l.name))
                                        .color(Color32::from_rgb(0, 220, 255)),
                                );
                            }
                        }
                    }
                });

                ui.separator();

                let avail = ui.available_size();
                let aspect = scene_w / scene_h;
                let base_canvas_size = if avail.x / avail.y > aspect {
                    egui::vec2(avail.y * aspect, avail.y)
                } else {
                    egui::vec2(avail.x, avail.x / aspect)
                };

                let scale_mult = match self.state.view_scale {
                    ViewScale::Auto => 0.95,
                    ViewScale::OneX => 1.0,
                    ViewScale::TwoX => 1.5,
                };
                let canvas_size = base_canvas_size * scale_mult;

                ui.vertical_centered(|ui| {
                    let (canvas_rect, _) = ui.allocate_exact_size(canvas_size, Sense::hover());
                    let painter = ui.painter_at(canvas_rect);

                    painter.rect_filled(canvas_rect, 2.0, Color32::from_rgb(10, 10, 14));
                    painter.rect_stroke(
                        canvas_rect,
                        2.0,
                        Stroke::new(1.0, Color32::from_rgb(70, 70, 80)),
                        egui::StrokeKind::Middle,
                    );

                    if self.state.grid_enabled {
                        for i in 1..4 {
                            let frac = i as f32 / 4.0;
                            let gx = canvas_rect.min.x + canvas_rect.width() * frac;
                            let gy = canvas_rect.min.y + canvas_rect.height() * frac;
                            painter.line_segment(
                                [Pos2::new(gx, canvas_rect.min.y), Pos2::new(gx, canvas_rect.max.y)],
                                Stroke::new(0.5, Color32::from_rgba_unmultiplied(255, 255, 255, 25)),
                            );
                            painter.line_segment(
                                [Pos2::new(canvas_rect.min.x, gy), Pos2::new(canvas_rect.max.x, gy)],
                                Stroke::new(0.5, Color32::from_rgba_unmultiplied(255, 255, 255, 25)),
                            );
                        }
                        let cx = canvas_rect.center().x;
                        let cy = canvas_rect.center().y;
                        painter.line_segment(
                            [Pos2::new(cx, canvas_rect.min.y), Pos2::new(cx, canvas_rect.max.y)],
                            Stroke::new(1.0, Color32::from_rgba_unmultiplied(255, 255, 255, 55)),
                        );
                        painter.line_segment(
                            [Pos2::new(canvas_rect.min.x, cy), Pos2::new(canvas_rect.max.x, cy)],
                            Stroke::new(1.0, Color32::from_rgba_unmultiplied(255, 255, 255, 55)),
                        );
                    }

                    if let Some(scene) = scene {
                        let now_ms = self.state.current_time_ms as i64;
                        for (idx, layer) in scene.layers.iter().enumerate() {
                            if layer.is_active(now_ms) {
                                let eval = layer.evaluate_transform(now_ms);
                                if eval.opacity <= 0.001 {
                                    continue;
                                }

                                let layer_color = layer
                                    .fill_color
                                    .as_deref()
                                    .map(|c| parse_hex_color(c, eval.opacity as f32))
                                    .unwrap_or_else(|| deterministic_color(&layer.name, eval.opacity as f32));

                                let cx = canvas_rect.min.x
                                    + (eval.pos_x as f32 / scene_w) * canvas_rect.width();
                                let cy = canvas_rect.min.y
                                    + (eval.pos_y as f32 / scene_h) * canvas_rect.height();

                                let (base_w, base_h) = layer.size.unwrap_or_else(|| match layer.kind {
                                    LayerKind::Gambar | LayerKind::Video | LayerKind::Grup => (scene_w as f64, scene_h as f64),
                                    _ => (100.0, 100.0),
                                });
                                let lw = (base_w as f32 * eval.scale_x as f32 / scene_w) * canvas_rect.width();
                                let lh = (base_h as f32 * eval.scale_y as f32 / scene_h) * canvas_rect.height();
                                let rot_rad = (eval.rotation as f32).to_radians();
                                let is_sel_viewer = self.state.selected_layers.contains(&idx)
                                    || self.state.selected_layer_idx == Some(idx);

                                match layer.kind {
                                    LayerKind::Gambar
                                    | LayerKind::Video
                                    | LayerKind::Bentuk
                                    | LayerKind::GambarVektor
                                    | LayerKind::Grup => {
                                        let cos = rot_rad.cos();
                                        let sin = rot_rad.sin();
                                        let hw = lw * 0.5;
                                        let hh = lh * 0.5;
                                        let corners = [
                                            (-hw, -hh),
                                            (hw, -hh),
                                            (hw, hh),
                                            (-hw, hh),
                                        ];
                                        let pts: Vec<Pos2> = corners
                                            .iter()
                                            .map(|(x, y)| {
                                                Pos2::new(
                                                    cx + x * cos - y * sin,
                                                    cy + x * sin + y * cos,
                                                )
                                            })
                                            .collect();
                                        painter.add(egui::Shape::convex_polygon(
                                            pts.clone(),
                                            layer_color,
                                            Stroke::new(1.0, Color32::from_rgba_unmultiplied(255, 255, 255, 90)),
                                        ));
                                        if is_sel_viewer {
                                            painter.add(egui::Shape::convex_polygon(
                                                pts.clone(),
                                                Color32::TRANSPARENT,
                                                Stroke::new(2.0, Color32::from_rgb(0, 220, 255)),
                                            ));
                                            for pt in &pts {
                                                painter.rect_filled(
                                                    Rect::from_center_size(*pt, Vec2::splat(6.0)),
                                                    1.0,
                                                    Color32::from_rgb(0, 220, 255),
                                                );
                                            }
                                        }
                                        painter.text(
                                            Pos2::new(cx, cy),
                                            egui::Align2::CENTER_CENTER,
                                            &layer.name,
                                            egui::FontId::proportional(11.0),
                                            Color32::WHITE,
                                        );
                                    }
                                    LayerKind::Teks => {
                                        let txt = if !layer.text_content.is_empty() {
                                            &layer.text_content
                                        } else {
                                            &layer.name
                                        };
                                        painter.text(
                                            Pos2::new(cx, cy),
                                            egui::Align2::CENTER_CENTER,
                                            txt,
                                            egui::FontId::proportional(15.0),
                                            layer_color,
                                        );
                                        if is_sel_viewer {
                                            let text_rect = Rect::from_center_size(
                                                Pos2::new(cx, cy),
                                                Vec2::new(lw.max(60.0), lh.max(30.0)),
                                            );
                                            painter.rect_stroke(
                                                text_rect,
                                                2.0,
                                                Stroke::new(2.0, Color32::from_rgb(0, 220, 255)),
                                                egui::StrokeKind::Outside,
                                            );
                                        }
                                    }
                                    LayerKind::ObjekNull => {
                                        let col = Color32::from_rgb(0, 255, 168);
                                        let null_rect = Rect::from_center_size(Pos2::new(cx, cy), Vec2::new(26.0, 26.0));
                                        painter.rect_stroke(null_rect, 0.0, Stroke::new(1.5, col), egui::StrokeKind::Middle);
                                        painter.line_segment([Pos2::new(cx - 7.0, cy), Pos2::new(cx + 7.0, cy)], Stroke::new(1.5, col));
                                        painter.line_segment([Pos2::new(cx, cy - 7.0), Pos2::new(cx, cy + 7.0)], Stroke::new(1.5, col));
                                        painter.text(
                                            Pos2::new(cx, cy + 20.0),
                                            egui::Align2::CENTER_CENTER,
                                            &layer.name,
                                            egui::FontId::proportional(10.0),
                                            col,
                                        );
                                        if is_sel_viewer {
                                            painter.rect_stroke(
                                                null_rect.expand(4.0),
                                                0.0,
                                                Stroke::new(2.0, Color32::from_rgb(0, 220, 255)),
                                                egui::StrokeKind::Outside,
                                            );
                                        }
                                    }
                                    LayerKind::Kamera => {
                                        let col = Color32::from_rgb(0, 195, 255);
                                        painter.circle_stroke(Pos2::new(cx, cy), 8.0, Stroke::new(1.5, col));
                                        painter.text(
                                            Pos2::new(cx, cy + 14.0),
                                            egui::Align2::CENTER_CENTER,
                                            &layer.name,
                                            egui::FontId::proportional(10.0),
                                            col,
                                        );
                                        if is_sel_viewer {
                                            painter.circle_stroke(
                                                Pos2::new(cx, cy),
                                                12.0,
                                                Stroke::new(2.0, Color32::from_rgb(0, 220, 255)),
                                            );
                                        }
                                    }
                                    LayerKind::Audio => {
                                        let col = Color32::from_rgb(255, 170, 0);
                                        painter.circle_filled(Pos2::new(cx, cy), 5.0, col);
                                        painter.text(
                                            Pos2::new(cx, cy + 12.0),
                                            egui::Align2::CENTER_CENTER,
                                            &layer.name,
                                            egui::FontId::proportional(10.0),
                                            col,
                                        );
                                        if is_sel_viewer {
                                            painter.circle_stroke(
                                                Pos2::new(cx, cy),
                                                9.0,
                                                Stroke::new(2.0, Color32::from_rgb(0, 220, 255)),
                                            );
                                        }
                                    }
                                }
                            }
                        }
                    }
                });
            }
            Tab::Inspector => {
                let selected_idx = self.state.selected_layer_idx;
                if selected_idx.is_none() {
                    ui.centered_and_justified(|ui| {
                        ui.label(
                            RichText::new("(Pilih layer di timeline untuk memeriksa)")
                                .italics()
                                .color(Color32::from_rgb(180, 180, 190)),
                        );
                    });
                    return;
                }
                let layer_idx = selected_idx.unwrap();
                let layer_opt = self
                    .state
                    .project
                    .scenes
                    .get(self.state.active_scene_idx)
                    .and_then(|s| s.layers.get(layer_idx))
                    .cloned();

                let Some(mut layer) = layer_opt else {
                    ui.label(
                        RichText::new("(Layer tidak ditemukan)")
                            .italics()
                            .color(Color32::from_rgb(255, 100, 100)),
                    );
                    return;
                };

                let mut action_loc: Option<(f64, f64, f64)> = None;
                let mut action_rot: Option<f64> = None;
                let mut action_scale: Option<(f64, f64)> = None;
                let mut action_fill: Option<String> = None;
                let mut action_blend: Option<crate::core::BlendMode> = None;
                let mut action_opacity: Option<f64> = None;
                let mut action_toggle_fx: Option<usize> = None;
                let mut action_select_fx: Option<usize> = None;
                let mut action_reorder_fx: Option<(usize, usize)> = None;
                let mut action_remove_fx: Option<usize> = None;
                let mut action_param_change: Option<(String, String)> = None;

                egui::ScrollArea::vertical()
                    .id_salt("inspector_scroll")
                    .show(ui, |ui| {
                        ui.horizontal(|ui| {
                            ui.heading(format!("[{}] {}", layer.kind.as_str(), layer.name));
                        });
                        ui.separator();

                        egui::CollapsingHeader::new("1. Move & Transform")
                            .default_open(false)
                            .show(ui, |ui| {
                                let now_ms = self.state.current_time_ms as i64;
                                let eval = layer.evaluate_transform(now_ms);
                                let mut px = eval.pos_x;
                                let mut py = eval.pos_y;
                                let mut rot = eval.rotation;
                                let mut sx = eval.scale_x;
                                let mut sy = eval.scale_y;

                                ui.horizontal(|ui| {
                                    ui.label("Posisi:");
                                    ui.label("X");
                                    let cx = ui.add(egui::DragValue::new(&mut px).speed(1.0)).changed();
                                    ui.label("Y");
                                    let cy = ui.add(egui::DragValue::new(&mut py).speed(1.0)).changed();
                                    if cx || cy {
                                        action_loc = Some((px, py, 0.0));
                                    }
                                });

                                ui.horizontal(|ui| {
                                    ui.label("Rotasi:");
                                    if ui
                                        .add(egui::DragValue::new(&mut rot).speed(0.5).suffix("°"))
                                        .changed()
                                    {
                                        action_rot = Some(rot);
                                    }
                                });

                                ui.horizontal(|ui| {
                                    ui.label("Skala:");
                                    ui.label("X");
                                    let cx = ui
                                        .add(egui::DragValue::new(&mut sx).speed(0.01).range(0.001..=100.0))
                                        .changed();
                                    ui.label("Y");
                                    let cy = ui
                                        .add(egui::DragValue::new(&mut sy).speed(0.01).range(0.001..=100.0))
                                        .changed();
                                    if cx || cy {
                                        action_scale = Some((sx, sy));
                                    }
                                });

                                ui.label(RichText::new("Kunci Aspek: (nonaktif)").color(Color32::GRAY));
                                ui.label(RichText::new("Pivot & Skew: (nonaktif)").color(Color32::GRAY));
                            });

                        egui::CollapsingHeader::new("2. Color & Fill")
                            .default_open(false)
                            .show(ui, |ui| {
                                if let Some(ref hex) = layer.fill_color {
                                    let mut col32 = parse_hex_color(hex, 1.0);
                                    ui.horizontal(|ui| {
                                        ui.label("Warna Solid:");
                                        if ui.color_edit_button_srgba(&mut col32).changed() {
                                            let new_hex = format!(
                                                "#{:02x}{:02x}{:02x}{:02x}",
                                                col32.a(),
                                                col32.r(),
                                                col32.g(),
                                                col32.b()
                                            );
                                            action_fill = Some(new_hex);
                                        }
                                    });
                                } else {
                                    ui.label("Warna: Menggunakan konten media / aset vektor.");
                                }
                                ui.label(RichText::new("Gradien: (nonaktif)").color(Color32::GRAY));
                                ui.label(RichText::new("Pipet Warna: (nonaktif)").color(Color32::GRAY));
                            });

                        egui::CollapsingHeader::new("3. Border & Shadow")
                            .default_open(false)
                            .show(ui, |ui| {
                                ui.label(
                                    RichText::new("Border / Garis Tepi: (nonaktif — belum di model)")
                                        .color(Color32::GRAY),
                                );
                                ui.label(
                                    RichText::new("Shadow / Bayangan: (nonaktif — belum di model)")
                                        .color(Color32::GRAY),
                                );
                            });

                        egui::CollapsingHeader::new("4. Blending & Opacity")
                            .default_open(false)
                            .show(ui, |ui| {
                                ui.horizontal(|ui| {
                                    ui.label("Mode Blend:");
                                    egui::ComboBox::from_id_salt("blend_mode_select")
                                        .selected_text(layer.blend_mode.to_xml_str())
                                        .show_ui(ui, |ui| {
                                            for mode in &crate::core::BlendMode::ALL {
                                                if ui
                                                    .selectable_value(
                                                        &mut layer.blend_mode,
                                                        *mode,
                                                        mode.to_xml_str(),
                                                    )
                                                    .changed()
                                                {
                                                    action_blend = Some(*mode);
                                                }
                                            }
                                        });
                                });

                                let mut op = layer
                                    .transform
                                    .opacity
                                    .value
                                    .first()
                                    .copied()
                                    .unwrap_or(1.0) as f32;
                                ui.horizontal(|ui| {
                                    ui.label("Opacity:");
                                    if ui
                                        .add(egui::Slider::new(&mut op, 0.0..=1.0).text("Transparansi"))
                                        .changed()
                                    {
                                        action_opacity = Some(op as f64);
                                    }
                                });
                            });

                        egui::CollapsingHeader::new("5. Masking")
                            .default_open(false)
                            .show(ui, |ui| {
                                ui.label(
                                    RichText::new("Masking & Matte: (nonaktif — belum di model)")
                                        .color(Color32::GRAY),
                                );
                            });

                        egui::CollapsingHeader::new("6. Effect Stack")
                            .default_open(true)
                            .show(ui, |ui| {
                                if layer.effects.is_empty() {
                                    ui.label("Belum ada efek terpasang pada layer ini.");
                                } else {
                                    let total_effs = layer.effects.len();
                                    for (eff_idx, effect) in layer.effects.iter().enumerate() {
                                        let is_selected_fx = self.state.selected_fx_idx == Some(eff_idx);
                                        let cat_eff = self
                                            .state
                                            .effects_catalog
                                            .iter()
                                            .find(|e| e.id == effect.effect_id);
                                        let eff_title = cat_eff
                                            .map(|e| e.name.as_str())
                                            .unwrap_or(&effect.effect_id);
                                        let is_active = effect.is_active();

                                        ui.group(|ui| {
                                            ui.horizontal(|ui| {
                                                let mut active_chk = is_active;
                                                if ui.checkbox(&mut active_chk, "").changed() {
                                                    action_toggle_fx = Some(eff_idx);
                                                }

                                                let title_text = if is_selected_fx {
                                                    RichText::new(eff_title)
                                                        .strong()
                                                        .color(Color32::from_rgb(0, 220, 255))
                                                } else {
                                                    RichText::new(eff_title)
                                                };
                                                if ui.selectable_label(is_selected_fx, title_text).clicked() {
                                                    action_select_fx = Some(eff_idx);
                                                }

                                                ui.with_layout(
                                                    egui::Layout::right_to_left(egui::Align::Center),
                                                    |ui| {
                                                        if ui.button("🗑").on_hover_text("Hapus efek").clicked() {
                                                            action_remove_fx = Some(eff_idx);
                                                        }
                                                        if ui
                                                            .add_enabled(
                                                                eff_idx + 1 < total_effs,
                                                                egui::Button::new("▼"),
                                                            )
                                                            .on_hover_text("Pindah ke bawah")
                                                            .clicked()
                                                        {
                                                            action_reorder_fx = Some((eff_idx, eff_idx + 1));
                                                        }
                                                        if ui
                                                            .add_enabled(eff_idx > 0, egui::Button::new("▲"))
                                                            .on_hover_text("Pindah ke atas")
                                                            .clicked()
                                                        {
                                                            action_reorder_fx = Some((eff_idx, eff_idx - 1));
                                                        }
                                                    },
                                                );
                                            });

                                            if is_selected_fx {
                                                ui.separator();
                                                ui.strong("Parameter Efek:");
                                                if let Some(cat) = cat_eff {
                                                    for param in &cat.params {
                                                        render_param_control(
                                                            ui,
                                                            param,
                                                            effect,
                                                            &mut action_param_change,
                                                        );
                                                    }
                                                } else {
                                                    for (pk, pv) in &effect.params {
                                                        if !pk.starts_with('_') {
                                                            let mut s = pv.as_str().unwrap_or("").to_string();
                                                            ui.horizontal(|ui| {
                                                                ui.label(pk);
                                                                if ui.text_edit_singleline(&mut s).changed() {
                                                                    action_param_change =
                                                                        Some((pk.clone(), s));
                                                                }
                                                            });
                                                        }
                                                    }
                                                }
                                            }
                                        });
                                    }
                                }
                            });

                        egui::CollapsingHeader::new("7. Detail Layer (Read-Only)")
                            .default_open(true)
                            .show(ui, |ui| {
                                ui.label(format!("ID: {}", layer.name));
                                ui.label(format!("Jenis: {}", layer.kind.as_str()));
                                ui.label(format!("Rentang: {} ms - {} ms", layer.start_ms, layer.end_ms));
                                if layer.muted {
                                    ui.colored_label(Color32::from_rgb(255, 120, 120), "Status Audio: Bisu (Muted)");
                                }

                                if let Some(node) = self.state.project.find_layer_node(self.state.active_scene_idx, layer_idx) {
                                    if let Some(img) = node.attr("fillImage") {
                                        ui.label(format!("File Gambar: {}", img));
                                    }
                                    if let Some(vid) = node.attr("fillVideo") {
                                        ui.label(format!("File Video: {}", vid));
                                    }
                                    if let Some(src) = node.attr("src") {
                                        ui.label(format!("File Audio / Sumber: {}", src));
                                    }
                                }

                                ui.add_space(4.0);
                                ui.strong("Struktur XML Layer:");
                                let xml_snippet = self.state.project.get_layer_xml(self.state.active_scene_idx, layer_idx).unwrap_or_default();
                                egui::ScrollArea::vertical()
                                    .id_salt("inspector_layer_xml_scroll")
                                    .max_height(160.0)
                                    .show(ui, |ui| {
                                        let mut snippet_buf = xml_snippet;
                                        ui.add(egui::TextEdit::multiline(&mut snippet_buf).font(egui::TextStyle::Monospace).interactive(false));
                                    });
                            });
                    });

                if let Some((x, y, z)) = action_loc {
                    self.state.push_undo();
                    self.state
                        .project
                        .set_layer_transform_location(layer_idx, x, y, z);
                }
                if let Some(rot) = action_rot {
                    self.state.push_undo();
                    self.state.project.set_layer_transform_rotation(layer_idx, rot);
                }
                if let Some((sx, sy)) = action_scale {
                    self.state.push_undo();
                    self.state
                        .project
                        .set_layer_transform_scale(layer_idx, sx, sy);
                }
                if let Some(ref hex) = action_fill {
                    self.state.push_undo();
                    self.state.project.set_layer_fill_color(layer_idx, hex);
                }
                if let Some(mode) = action_blend {
                    self.state.push_undo();
                    self.state.project.set_layer_blend_mode(layer_idx, mode);
                }
                if let Some(op) = action_opacity {
                    self.state.push_undo();
                    self.state.project.set_layer_opacity(layer_idx, op);
                }
                if let Some(eff_idx) = action_toggle_fx {
                    self.state.push_undo();
                    let _ = self.state.project.toggle_effect(layer_idx, eff_idx);
                }
                if let Some(eff_idx) = action_select_fx {
                    self.state.selected_fx_idx = Some(eff_idx);
                }
                if let Some((from_idx, to_idx)) = action_reorder_fx {
                    self.state.push_undo();
                    let _ = self.state.project.reorder_effect(layer_idx, from_idx, to_idx);
                    if self.state.selected_fx_idx == Some(from_idx) {
                        self.state.selected_fx_idx = Some(to_idx);
                    } else if self.state.selected_fx_idx == Some(to_idx) {
                        self.state.selected_fx_idx = Some(from_idx);
                    }
                }
                if let Some(eff_idx) = action_remove_fx {
                    self.state.push_undo();
                    let _ = self.state.project.remove_effect(layer_idx, eff_idx);
                    if self.state.selected_fx_idx == Some(eff_idx) {
                        self.state.selected_fx_idx = None;
                    } else if let Some(sel) = self.state.selected_fx_idx {
                        if sel > eff_idx {
                            self.state.selected_fx_idx = Some(sel - 1);
                        }
                    }
                }
                if let (Some(eff_idx), Some((pid, val))) =
                    (self.state.selected_fx_idx, action_param_change)
                {
                    self.state.push_undo();
                    let _ = self
                        .state
                        .project
                        .set_effect_param(layer_idx, eff_idx, &pid, &val);
                }
            }
            Tab::EffectLibrary => {
                ui.horizontal(|ui| {
                    ui.label("🔍");
                    ui.text_edit_singleline(&mut self.state.fx_search_query);
                });
                ui.separator();

                let has_layer = self.state.selected_layer_idx.is_some();
                if !has_layer {
                    ui.colored_label(
                        Color32::from_rgb(255, 180, 0),
                        "Pilih layer di timeline untuk memasang efek.",
                    );
                }

                let query = self.state.fx_search_query.trim().to_lowercase();
                let mut categories_map: BTreeMap<String, Vec<&crate::catalog::Effect>> = BTreeMap::new();
                for eff in &self.state.effects_catalog {
                    if !query.is_empty() {
                        let matches_name = eff.name.to_lowercase().contains(&query);
                        let matches_id = eff.id.to_lowercase().contains(&query);
                        let matches_desc = eff
                            .desc
                            .as_ref()
                            .map(|d| d.to_lowercase().contains(&query))
                            .unwrap_or(false);
                        if !matches_name && !matches_id && !matches_desc {
                            continue;
                        }
                    }
                    let cat = if eff.category.is_empty() {
                        "Lainnya".to_string()
                    } else {
                        eff.category.clone()
                    };
                    categories_map.entry(cat).or_default().push(eff);
                }

                let mut to_install: Option<crate::catalog::Effect> = None;

                egui::ScrollArea::vertical()
                    .id_salt("fx_lib_scroll")
                    .show(ui, |ui| {
                        for (cat_name, effs) in categories_map {
                            let cat_label = effs
                                .first()
                                .and_then(|e| e.category_label.as_deref())
                                .unwrap_or(&cat_name);
                            let header_title = format!("{} ({})", cat_label, effs.len());
                            let open_by_default = !query.is_empty();
                            egui::CollapsingHeader::new(header_title)
                                .default_open(open_by_default)
                                .show(ui, |ui| {
                                    for eff in effs {
                                        ui.horizontal(|ui| {
                                            ui.vertical(|ui| {
                                                ui.strong(&eff.name);
                                                if let Some(ref d) = eff.desc {
                                                    ui.small(d);
                                                }
                                            });
                                            ui.with_layout(
                                                egui::Layout::right_to_left(egui::Align::Center),
                                                |ui| {
                                                    if ui
                                                        .add_enabled(
                                                            has_layer,
                                                            egui::Button::new("+ Pasang"),
                                                        )
                                                        .clicked()
                                                    {
                                                        to_install = Some((*eff).clone());
                                                    }
                                                },
                                            );
                                        });
                                        ui.separator();
                                    }
                                });
                        }
                    });

                if let (Some(l_idx), Some(eff_to_add)) =
                    (self.state.selected_layer_idx, to_install)
                {
                    self.state.push_undo();
                    let _ = self.state.project.add_effect(l_idx, &eff_to_add);
                    let eff_count = self
                        .state
                        .project
                        .scenes
                        .get(0)
                        .and_then(|s| s.layers.get(l_idx))
                        .map(|l| l.effects.len())
                        .unwrap_or(1);
                    self.state.selected_fx_idx = Some(eff_count - 1);
                }
            }
            Tab::Proyek => {
                ui.strong("Manajemen Proyek OpenMotion");
                ui.separator();

                let total_scenes = self.state.project.scenes.len();
                let total_layers: usize = self.state.project.scenes.iter().map(|s| s.layers.len()).sum();
                let (w, h, fps, dur) = self
                    .state
                    .project
                    .scenes
                    .first()
                    .map(|s| (s.width, s.height, s.fps, s.duration_ms))
                    .unwrap_or((1080, 1920, 30.0, 10000));

                ui.group(|ui| {
                    ui.label(format!("Nama Proyek: {}", self.state.project.name));
                    ui.label(format!("Jumlah Scene: {}", total_scenes));
                    ui.label(format!("Total Layer: {}", total_layers));
                    ui.label(format!("Resolusi Scene Utama: {}x{} @ {:.1} fps", w, h, fps));
                    ui.label(format!("Durasi Scene Utama: {} ms", dur));
                });

                ui.separator();
                ui.strong("Berkas Proyek:");
                ui.horizontal(|ui| {
                    ui.label("Jalur:");
                    ui.text_edit_singleline(&mut self.state.project_path);
                });

                ui.horizontal(|ui| {
                    if ui.button("Buka Proyek").clicked() {
                        let path_str = self.state.project_path.clone();
                        if let Ok(content) = std::fs::read_to_string(&path_str) {
                            if let Ok(proj) = Project::parse_xml(&content) {
                                self.state.project = proj;
                                self.state.active_scene_idx = 0;
                                self.state.selected_layer_idx = None;
                                self.state.selected_layers.clear();
                                self.state.undo_stack.clear();
                                self.state.redo_stack.clear();
                            }
                        }
                    }

                    if ui.button("Simpan Proyek").clicked() {
                        let target_path = if self.state.project_path.trim().is_empty() {
                            "desktop/bukti/proyek-tersimpan.xml"
                        } else {
                            &self.state.project_path
                        };
                        if let Ok(xml) = self.state.project.serialize_xml() {
                            let _ = std::fs::write(target_path, xml);
                        }
                    }

                    if ui.button("Proyek Baru (Kosong)").clicked() {
                        self.state.project = Project::new_empty();
                        self.state.active_scene_idx = 0;
                        self.state.selected_layer_idx = None;
                        self.state.selected_layers.clear();
                        self.state.undo_stack.clear();
                        self.state.redo_stack.clear();
                    }
                });
            }
            Tab::Audio => {
                ui.strong("Manajer Audio Proyek");
                ui.separator();

                ui.strong("Media Audio Terdaftar:");
                let media = self.state.project.list_media();
                let audio_media: Vec<_> = media
                    .iter()
                    .filter(|m| m.media_type.to_lowercase().contains("audio"))
                    .collect();
                if audio_media.is_empty() {
                    ui.label("Belum ada file audio di galeri media.");
                } else {
                    for m in audio_media {
                        ui.label(format!("🎵 {} ({})", m.uri, m.media_type));
                    }
                }

                ui.separator();
                ui.strong("Layer Audio di Scene Aktif:");
                let mut toggle_mute_idx = None;
                if let Some(scene) = self.state.project.scenes.get(self.state.active_scene_idx) {
                    for (i, layer) in scene.layers.iter().enumerate() {
                        if layer.kind == LayerKind::Audio {
                            ui.horizontal(|ui| {
                                let icon = if layer.muted { "🔇" } else { "🔊" };
                                if ui.button(icon).clicked() {
                                    toggle_mute_idx = Some(i);
                                }
                                ui.label(format!("{}: {} ms - {} ms", layer.name, layer.start_ms, layer.end_ms));
                            });
                        }
                    }
                }
                if let Some(i) = toggle_mute_idx {
                    self.state.push_undo();
                    let _ = self.state.project.toggle_mute(self.state.active_scene_idx, i);
                }
            }
            Tab::Ekspor => {
                ui.strong("Ekspor Video / Proyek");
                ui.label("Fitur ekspor akan diintegrasikan pada fase render & export.");
            }
        }
    }
}

pub struct App {
    dock_state: DockState<Tab>,
    state: AppState,
}

impl App {
    pub fn new(
        _cc: &eframe::CreationContext<'_>,
        project: Project,
        initial_time_ms: f64,
        is_playing: bool,
        selected_layer_idx: Option<usize>,
        selected_fx_idx: Option<usize>,
    ) -> Self {
        let mut dock_state = DockState::new(vec![Tab::Viewer]);
        let surface = dock_state.main_surface_mut();
        let [top_node, _timeline_node] =
            surface.split_below(NodeIndex::root(), 0.65, vec![Tab::Timeline, Tab::Audio]);
        let [center_node, _asset_node] = surface.split_left(
            top_node,
            0.80,
            vec![Tab::AssetBrowser, Tab::Proyek, Tab::Ekspor],
        );
        let [_viewer_node, inspector_node] =
            surface.split_right(center_node, 0.65, vec![Tab::Inspector]);
        let [_inspector_top, _effect_bottom] =
            surface.split_below(inspector_node, 0.65, vec![Tab::EffectLibrary]);

        let default_zoom = if let Some(scene) = project.scenes.first() {
            if scene.duration_ms > 0 {
                (950.0 / (scene.duration_ms as f32 * 0.1)).clamp(0.2, 2.0)
            } else {
                1.0
            }
        } else {
            1.0
        };

        let effects_catalog = crate::catalog::load_effects().unwrap_or_default();
        let shapes_catalog = crate::catalog::load_shapes().unwrap_or_default();

        let mut selected_layers = HashSet::new();
        if let Some(idx) = selected_layer_idx {
            selected_layers.insert(idx);
        }

        let state = AppState {
            project,
            active_scene_idx: 0,
            current_time_ms: initial_time_ms,
            is_playing,
            is_looping: false,
            zoom: default_zoom,
            grid_enabled: true,
            view_scale: ViewScale::Auto,
            selected_layer_idx,
            selected_layers,
            multi_mode: false,
            undo_stack: Vec::new(),
            redo_stack: Vec::new(),
            selected_fx_idx,
            effects_catalog,
            fx_search_query: String::new(),
            last_frame_instant: None,
            project_path: String::new(),
            clipboard_layer: None,
            clipboard_style: None,
            expanded_groups: HashSet::new(),
            shapes_catalog,
            rename_text: String::new(),
            media_input_path: String::new(),
        };

        Self { dock_state, state }
    }
}

impl eframe::App for App {
    fn ui(&mut self, ui: &mut Ui, _frame: &mut eframe::Frame) {
        if ui.input(|i| i.key_pressed(egui::Key::Space)) {
            self.state.is_playing = !self.state.is_playing;
            self.state.last_frame_instant = Some(std::time::Instant::now());
        }

        let undo_pressed = ui.input(|i| {
            (i.modifiers.ctrl || i.modifiers.command)
                && i.key_pressed(egui::Key::Z)
                && !i.modifiers.shift
        });
        let redo_pressed = ui.input(|i| {
            ((i.modifiers.ctrl || i.modifiers.command)
                && i.modifiers.shift
                && i.key_pressed(egui::Key::Z))
                || ((i.modifiers.ctrl || i.modifiers.command)
                    && i.key_pressed(egui::Key::Y))
        });
        if undo_pressed {
            self.state.undo();
        }
        if redo_pressed {
            self.state.redo();
        }

        let now = std::time::Instant::now();
        let dt = if let Some(last) = self.state.last_frame_instant {
            now.duration_since(last).as_secs_f64()
        } else {
            0.0
        };
        self.state.last_frame_instant = Some(now);

        if self.state.is_playing {
            let duration_ms = self
                .state
                .project
                .scenes
                .get(self.state.active_scene_idx)
                .map(|s| s.duration_ms)
                .unwrap_or(10000) as f64;
            self.state.current_time_ms += dt * 1000.0;
            if self.state.current_time_ms >= duration_ms {
                if self.state.is_looping && duration_ms > 0.0 {
                    self.state.current_time_ms %= duration_ms;
                } else {
                    self.state.current_time_ms = duration_ms;
                    self.state.is_playing = false;
                }
            }
            ui.ctx().request_repaint();
        }

        ui.input(|i| {
            if !i.raw.dropped_files.is_empty() {
                for file in &i.raw.dropped_files {
                    let path = file.path();
                    if !path.as_os_str().is_empty() {
                        let path_str = path.to_string_lossy().to_string();
                        if path_str.ends_with(".xml") {
                            if let Ok(content) = std::fs::read_to_string(path) {
                                if let Ok(proj) = Project::parse_xml(&content) {
                                    self.state.project = proj;
                                    self.state.project_path = path_str;
                                    self.state.active_scene_idx = 0;
                                    self.state.selected_layer_idx = None;
                                    self.state.selected_layers.clear();
                                    self.state.undo_stack.clear();
                                    self.state.redo_stack.clear();
                                }
                            }
                        } else {
                            let _ = crate::core::import_media_file(&mut self.state.project, path);
                        }
                    }
                }
            }
        });

        Panel::top("main_toolbar").show(ui, |ui| {
            ui.horizontal(|ui| {
                if ui.button("Proyek Baru").clicked() {
                    self.state.project = Project::new_empty();
                    self.state.active_scene_idx = 0;
                    self.state.selected_layer_idx = None;
                    self.state.selected_layers.clear();
                    self.state.undo_stack.clear();
                    self.state.redo_stack.clear();
                }
                if ui.button("Buka").clicked() {
                    let path_to_open = if !self.state.project_path.trim().is_empty() {
                        self.state.project_path.clone()
                    } else {
                        "preset/Beraksi.xml".to_string()
                    };
                    if let Ok(content) = std::fs::read_to_string(&path_to_open) {
                        if let Ok(proj) = Project::parse_xml(&content) {
                            self.state.project = proj;
                            self.state.project_path = path_to_open;
                            self.state.active_scene_idx = 0;
                            self.state.selected_layer_idx = None;
                            self.state.selected_layers.clear();
                            self.state.undo_stack.clear();
                            self.state.redo_stack.clear();
                        }
                    }
                }
                if ui.button("Simpan").clicked() {
                    let target = if self.state.project_path.trim().is_empty() {
                        "desktop/bukti/proyek-tersimpan.xml"
                    } else {
                        &self.state.project_path
                    };
                    if let Ok(xml) = self.state.project.serialize_xml() {
                        let _ = std::fs::write(target, xml);
                    }
                }
                if ui
                    .add_enabled(!self.state.undo_stack.is_empty(), egui::Button::new("Undo"))
                    .clicked()
                {
                    self.state.undo();
                }
                if ui
                    .add_enabled(!self.state.redo_stack.is_empty(), egui::Button::new("Redo"))
                    .clicked()
                {
                    self.state.redo();
                }
                ui.add_enabled(false, egui::Button::new("Ekspor"));
            });
        });

        CentralPanel::default().show(ui, |ui| {
            let mut tab_viewer = OpenMotionTabViewer {
                state: &mut self.state,
            };
            DockArea::new(&mut self.dock_state).show_inside(ui, &mut tab_viewer);
        });
    }
}
