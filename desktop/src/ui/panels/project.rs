use egui::Ui;
use crate::ui::state::AppState;
use crate::core::*;

pub fn render_project_panel(ui: &mut Ui, state: &mut AppState) {
                ui.strong("Manajemen Proyek OpenMotion");
                ui.separator();

                let total_scenes = state.project.scenes.len();
                let total_layers: usize = state.project.scenes.iter().map(|s| s.layers.len()).sum();
                let (w, h, fps, dur) = state
                    .project
                    .scenes
                    .first()
                    .map(|s| (s.width, s.height, s.fps, s.duration_ms))
                    .unwrap_or((1080, 1920, 30.0, 10000));

                ui.group(|ui| {
                    ui.label(format!("Nama Proyek: {}", state.project.name));
                    ui.label(format!("Jumlah Scene: {}", total_scenes));
                    ui.label(format!("Total Layer: {}", total_layers));
                    ui.label(format!("Resolusi Scene Utama: {}x{} @ {:.1} fps", w, h, fps));
                    ui.label(format!("Durasi Scene Utama: {} ms", dur));
                });

                ui.separator();
                ui.strong("Berkas Proyek:");
                ui.horizontal(|ui| {
                    ui.label("Jalur:");
                    ui.text_edit_singleline(&mut state.project_path);
                });

                ui.horizontal(|ui| {
                    if ui.button("Buka Proyek").clicked() {
                        let path_str = state.project_path.clone();
                        if let Ok(content) = std::fs::read_to_string(&path_str) {
                            if let Ok(proj) = Project::parse_xml(&content) {
                                state.project = proj;
                                state.active_scene_idx = 0;
                                state.selected_layer_idx = None;
                                state.selected_layers.clear();
                                state.undo_stack.clear();
                                state.redo_stack.clear();
                            }
                        }
                    }

                    if ui.button("Simpan Proyek").clicked() {
                        let target_path = if state.project_path.trim().is_empty() {
                            "desktop/bukti/proyek-tersimpan.xml"
                        } else {
                            &state.project_path
                        };
                        if let Ok(xml) = state.project.serialize_xml() {
                            let _ = std::fs::write(target_path, xml);
                        }
                    }

                    if ui.button("Proyek Baru (Kosong)").clicked() {
                        state.project = Project::new_empty();
                        state.active_scene_idx = 0;
                        state.selected_layer_idx = None;
                        state.selected_layers.clear();
                        state.undo_stack.clear();
                        state.redo_stack.clear();
                    }
                });
            }

