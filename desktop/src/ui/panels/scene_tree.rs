use egui::Ui;
use crate::ui::state::AppState;
use crate::core::*;

pub fn render_scene_tree(ui: &mut Ui, state: &mut AppState, layers: &[Layer]) {
                            ui.horizontal(|ui| {
                                ui.strong("Daftar Layer");
                                if ui.small_button("Buka Semua").clicked() {
                                    if let Some(s) = state.project.scenes.get(state.active_scene_idx) {
                                        for (i, l) in s.layers.iter().enumerate() {
                                            if l.kind == LayerKind::Grup {
                                                state.expanded_groups.insert(i);
                                            }
                                        }
                                    }
                                }
                                if ui.small_button("Tutup").clicked() {
                                    state.expanded_groups.clear();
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
                                                let is_exp = state.expanded_groups.contains(&idx);
                                                let toggle_icon = if is_exp { "▼" } else { "▶" };
                                                if ui.small_button(toggle_icon).clicked() {
                                                    if is_exp {
                                                        state.expanded_groups.remove(&idx);
                                                    } else {
                                                        state.expanded_groups.insert(idx);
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

                                            let is_selected = state.selected_layers.contains(&idx)
                                                || state.selected_layer_idx == Some(idx);
                                            let label_text = format!("[{}] {}", layer.kind.as_str(), layer.name);
                                            let resp = ui.selectable_label(is_selected, label_text);
                                            if resp.clicked() {
                                                let is_ctrl = ui.input(|i| i.modifiers.ctrl || i.modifiers.command);
                                                if is_ctrl {
                                                    if state.selected_layers.contains(&idx) {
                                                        state.selected_layers.remove(&idx);
                                                        if state.selected_layer_idx == Some(idx) {
                                                            state.selected_layer_idx = state.selected_layers.iter().next().copied();
                                                        }
                                                    } else {
                                                        state.selected_layers.insert(idx);
                                                        state.selected_layer_idx = Some(idx);
                                                    }
                                                } else {
                                                    state.selected_layers.clear();
                                                    state.selected_layers.insert(idx);
                                                    state.selected_layer_idx = Some(idx);
                                                }
                                                state.rename_text = layer.name.clone();
                                            }

                                            if let Some(ref p) = state.project.get_layer_parent(state.active_scene_idx, idx) {
                                                ui.small(format!("↳{}", p));
                                            }

                                            if layer.kind == LayerKind::Grup {
                                                if ui.small_button("Masuk").clicked() {
                                                    action_enter_group = Some(idx);
                                                }
                                            }
                                        });

                                        if state.selected_layer_idx == Some(idx) {
                                            ui.horizontal(|ui| {
                                                ui.add_space(18.0);
                                                ui.label("Nama:");
                                                ui.text_edit_singleline(&mut state.rename_text);
                                                if ui.button("OK").clicked() {
                                                    action_rename_layer = Some((idx, state.rename_text.clone()));
                                                }
                                            });

                                            ui.horizontal(|ui| {
                                                ui.add_space(18.0);
                                                ui.label("Induk:");
                                                let current_parent = state.project.get_layer_parent(state.active_scene_idx, idx);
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

                                        if layer.kind == LayerKind::Grup && state.expanded_groups.contains(&idx) {
                                            if let Some(sub_idx) = state.project.find_group_scene_idx(state.active_scene_idx, idx) {
                                                if let Some(sub_scene) = state.project.scenes.get(sub_idx) {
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
                                state.push_undo();
                                let _ = state.project.toggle_mute(state.active_scene_idx, idx);
                            }
                            if let Some(idx) = action_enter_group {
                                if let Some(sub_idx) = state.project.find_group_scene_idx(state.active_scene_idx, idx) {
                                    state.active_scene_idx = sub_idx;
                                    state.selected_layer_idx = None;
                                    state.selected_layers.clear();
                                }
                            }
                            if let Some((child_idx, p_name)) = action_set_parent {
                                state.push_undo();
                                let _ = state.project.set_parent(state.active_scene_idx, child_idx, p_name.as_deref());
                            }
                            if let Some((idx, new_name)) = action_rename_layer {
                                state.push_undo();
                                let _ = state.project.rename_layer(state.active_scene_idx, idx, &new_name);
                            }

}
