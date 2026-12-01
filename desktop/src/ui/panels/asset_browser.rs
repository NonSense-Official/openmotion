use egui::Ui;
use crate::ui::state::AppState;
use crate::core::*;

pub fn render_asset_browser(ui: &mut Ui, state: &mut AppState) {
                egui::CollapsingHeader::new("Media")
                    .default_open(true)
                    .show(ui, |ui| {
                        let media_list = state.project.list_media();
                        if media_list.is_empty() {
                            ui.label("Galeri media kosong.");
                        } else {
                            for (idx, m) in media_list.iter().enumerate() {
                                ui.horizontal(|ui| {
                                    ui.label(format!("{}. [{}] {}", idx + 1, m.media_type, m.filename));
                                    if let Some(l_idx) = state.selected_layer_idx {
                                        if ui.button("Pasang").clicked() {
                                            state.push_undo();
                                            let _ = state.project.attach_media_to_layer(state.active_scene_idx, l_idx, &m.uri);
                                        }
                                    }
                                });
                            }
                        }
                        ui.separator();
                        ui.horizontal(|ui| {
                            ui.text_edit_singleline(&mut state.media_input_path);
                            if ui.button("+ Tambah Media").clicked() {
                                let path_buf = std::path::PathBuf::from(&state.media_input_path);
                                if path_buf.exists() {
                                    state.push_undo();
                                    let _ = crate::core::import_media_file(&mut state.project, &path_buf);
                                    state.media_input_path.clear();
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
                                let shapes = state.shapes_catalog.clone();
                                for shape_key in shapes {
                                    if ui.button(format!("◼ {}", shape_key)).clicked() {
                                        state.push_undo();
                                        if let Ok(new_idx) = state.project.add_shape_layer(state.active_scene_idx, &shape_key, &shape_key) {
                                            state.selected_layer_idx = Some(new_idx);
                                            state.selected_layers.clear();
                                            state.selected_layers.insert(new_idx);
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
                                        state.project = p;
                                        state.active_scene_idx = 0;
                                        state.selected_layer_idx = None;
                                        state.selected_layers.clear();
                                        state.undo_stack.clear();
                                        state.redo_stack.clear();
                                        state.project_path = p_path.to_string();
                                    }
                                }
                            }
                        }
                    });
            }

