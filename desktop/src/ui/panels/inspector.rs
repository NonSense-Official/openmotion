use egui::{Color32, RichText, Ui};
use crate::ui::state::AppState;
use crate::ui::controls::*;

pub fn render_inspector(ui: &mut Ui, state: &mut AppState) {
                let selected_idx = state.selected_layer_idx;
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
                let layer_opt = state
                    .project
                    .scenes
                    .get(state.active_scene_idx)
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
                                let now_ms = state.current_time_ms as i64;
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
                                        let is_selected_fx = state.selected_fx_idx == Some(eff_idx);
                                        let cat_eff = state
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

                                if let Some(node) = state.project.find_layer_node(state.active_scene_idx, layer_idx) {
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
                                let xml_snippet = state.project.get_layer_xml(state.active_scene_idx, layer_idx).unwrap_or_default();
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
                    state.push_undo();
                    state
                        .project
                        .set_layer_transform_location(layer_idx, x, y, z);
                }
                if let Some(rot) = action_rot {
                    state.push_undo();
                    state.project.set_layer_transform_rotation(layer_idx, rot);
                }
                if let Some((sx, sy)) = action_scale {
                    state.push_undo();
                    state
                        .project
                        .set_layer_transform_scale(layer_idx, sx, sy);
                }
                if let Some(ref hex) = action_fill {
                    state.push_undo();
                    state.project.set_layer_fill_color(layer_idx, hex);
                }
                if let Some(mode) = action_blend {
                    state.push_undo();
                    state.project.set_layer_blend_mode(layer_idx, mode);
                }
                if let Some(op) = action_opacity {
                    state.push_undo();
                    state.project.set_layer_opacity(layer_idx, op);
                }
                if let Some(eff_idx) = action_toggle_fx {
                    state.push_undo();
                    let _ = state.project.toggle_effect(layer_idx, eff_idx);
                }
                if let Some(eff_idx) = action_select_fx {
                    state.selected_fx_idx = Some(eff_idx);
                }
                if let Some((from_idx, to_idx)) = action_reorder_fx {
                    state.push_undo();
                    let _ = state.project.reorder_effect(layer_idx, from_idx, to_idx);
                    if state.selected_fx_idx == Some(from_idx) {
                        state.selected_fx_idx = Some(to_idx);
                    } else if state.selected_fx_idx == Some(to_idx) {
                        state.selected_fx_idx = Some(from_idx);
                    }
                }
                if let Some(eff_idx) = action_remove_fx {
                    state.push_undo();
                    let _ = state.project.remove_effect(layer_idx, eff_idx);
                    if state.selected_fx_idx == Some(eff_idx) {
                        state.selected_fx_idx = None;
                    } else if let Some(sel) = state.selected_fx_idx {
                        if sel > eff_idx {
                            state.selected_fx_idx = Some(sel - 1);
                        }
                    }
                }
                if let (Some(eff_idx), Some((pid, val))) =
                    (state.selected_fx_idx, action_param_change)
                {
                    state.push_undo();
                    let _ = state
                        .project
                        .set_effect_param(layer_idx, eff_idx, &pid, &val);
                }
            }

