use egui::{RichText, Ui};
use crate::ui::state::AppState;
use crate::ui::controls::*;
use crate::core::*;

pub fn render_timeline_toolbar(ui: &mut Ui, state: &mut AppState, duration_ms: i64, fps: f64) {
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

                if state.active_scene_idx > 0 {
                    ui.horizontal(|ui| {
                        ui.label(RichText::new("📂 Di dalam Grup").strong());
                        if ui.button("⬆ Keluar ke Proyek").clicked() {
                            state.active_scene_idx = 0;
                            state.selected_layer_idx = None;
                            state.selected_layers.clear();
                        }
                    });
                    ui.separator();
                }

                ui.horizontal(|ui| {
                    if ui.button(if state.is_playing { "⏸" } else { "▶" }).clicked() {
                        state.is_playing = !state.is_playing;
                        state.last_frame_instant = Some(std::time::Instant::now());
                    }
                    if ui.button("⏮").clicked() {
                        state.current_time_ms = 0.0;
                    }
                    if ui.button("⏪").clicked() {
                        state.current_time_ms = (state.current_time_ms - frame_step_ms).max(0.0);
                    }
                    if ui.button("⏩").clicked() {
                        state.current_time_ms = (state.current_time_ms + frame_step_ms).min(duration_ms as f64);
                    }
                    if ui.button("⏭").clicked() {
                        state.current_time_ms = duration_ms as f64;
                    }

                    ui.checkbox(&mut state.is_looping, "Loop");

                    ui.separator();
                    ui.label(RichText::new(format_time(state.current_time_ms)).monospace().strong());
                    ui.label(format!("/ {}", format_time(duration_ms as f64)));

                    ui.separator();
                    let current_frame = (state.current_time_ms / frame_step_ms).floor() as i64;
                    let total_frames = (duration_ms as f64 / frame_step_ms).floor() as i64;
                    ui.label(format!("Frame: {} / {}", current_frame, total_frames));

                    ui.separator();
                    ui.label("Zoom:");
                    ui.add(egui::Slider::new(&mut state.zoom, 0.1..=5.0));
                });

                ui.separator();

                let now_ms = state.current_time_ms as i64;
                let target_layers: Vec<usize> = if state.multi_mode {
                    let mut list: Vec<usize> = state.selected_layers.iter().copied().collect();
                    list.sort();
                    if list.is_empty() {
                        if let Some(idx) = state.selected_layer_idx {
                            list.push(idx);
                        }
                    }
                    list
                } else {
                    state.selected_layer_idx.map(|idx| vec![idx]).unwrap_or_default()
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
                    let can_ungroup = state.selected_layer_idx.and_then(|idx| {
                        state.project.scenes.get(state.active_scene_idx).and_then(|s| s.layers.get(idx))
                    }).map(|l| l.kind == LayerKind::Grup).unwrap_or(false);
                    if ui.add_enabled(can_ungroup, egui::Button::new("📤 Bongkar")).clicked() {
                        action_ungroup_layer = true;
                    }

                    if ui.add_enabled(has_selection, egui::Button::new("Salin")).clicked() {
                        action_copy_layer = true;
                    }
                    if ui.add_enabled(state.clipboard_layer.is_some(), egui::Button::new("Tempel")).clicked() {
                        action_paste_layer = true;
                    }
                    if ui.add_enabled(has_selection, egui::Button::new("Salin Gaya")).clicked() {
                        action_copy_style = true;
                    }
                    if ui.add_enabled(has_selection && state.clipboard_style.is_some(), egui::Button::new("Tempel Gaya")).clicked() {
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
                        if let Some(l) = state
                            .project
                            .scenes
                            .get(state.active_scene_idx)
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
                        if let Some(l) = state
                            .project
                            .scenes
                            .get(state.active_scene_idx)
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
                        if let Some(l) = state
                            .project
                            .scenes
                            .get(state.active_scene_idx)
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
                    ui.checkbox(&mut state.multi_mode, "Mode Multi");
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
                    state.push_undo();
                    let mut sorted = targets.clone();
                    sorted.sort_by(|a, b| b.cmp(a));
                    for idx in sorted {
                        let _ = state.project.split_layer(idx, t);
                    }
                    if let Some(first_sel) = targets.first().copied() {
                        state.selected_layers.clear();
                        state.selected_layers.insert(first_sel);
                        state.selected_layers.insert(first_sel + 1);
                        state.selected_layer_idx = Some(first_sel);
                    }
                }
                if let Some((targets, t)) = action_trim_l {
                    state.push_undo();
                    for idx in &targets {
                        let _ = state.project.trim_layer_left(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_trim_r {
                    state.push_undo();
                    for idx in &targets {
                        let _ = state.project.trim_layer_right(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_ext_s {
                    state.push_undo();
                    for idx in &targets {
                        let _ = state.project.extend_start(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_red_s {
                    state.push_undo();
                    for idx in &targets {
                        let _ = state.project.reduce_start(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_ext_e {
                    state.push_undo();
                    for idx in &targets {
                        let _ = state.project.extend_end(*idx, t);
                    }
                }
                if let Some((targets, t)) = action_red_e {
                    state.push_undo();
                    for idx in &targets {
                        let _ = state.project.reduce_end(*idx, t);
                    }
                }
                if let Some(t) = action_bm_toggle {
                    state.push_undo();
                    let _ = state.project.toggle_bookmark(t);
                }
                if action_jump_prev {
                    state.current_time_ms = state
                        .project
                        .jump_prev_bookmark_or_keyframe(state.selected_layer_idx, state.current_time_ms);
                }
                if action_jump_next {
                    state.current_time_ms = state
                        .project
                        .jump_next_bookmark_or_keyframe(state.selected_layer_idx, state.current_time_ms);
                }
                if let Some((targets, prop, t)) = action_kf_add {
                    state.push_undo();
                    for idx in &targets {
                        let _ = state.project.add_keyframe(*idx, prop, t);
                    }
                }
                if let Some((targets, prop, t)) = action_kf_del {
                    state.push_undo();
                    for idx in &targets {
                        let _ = state.project.delete_keyframe(*idx, prop, t);
                    }
                }
                if let Some((targets, mode_str, t)) = action_align_screen {
                    state.push_undo();
                    let _ = state.project.align_screen(&targets, mode_str, t);
                }
                if let Some((targets, mode_str)) = action_align_timeline {
                    state.push_undo();
                    let _ = state.project.align_timeline(&targets, mode_str);
                }

                if let Some(kind) = action_add_layer {
                    state.push_undo();
                    if let Ok(idx) = state.project.add_layer(state.active_scene_idx, kind, None) {
                        state.selected_layers.clear();
                        state.selected_layers.insert(idx);
                        state.selected_layer_idx = Some(idx);
                    }
                }
                if action_dup_layer {
                    if let Some(idx) = state.selected_layer_idx {
                        state.push_undo();
                        if let Ok(new_idx) = state.project.duplicate_layer(state.active_scene_idx, idx) {
                            state.selected_layers.clear();
                            state.selected_layers.insert(new_idx);
                            state.selected_layer_idx = Some(new_idx);
                        }
                    }
                }
                if action_del_layer {
                    state.push_undo();
                    let _ = state.project.delete_layers(state.active_scene_idx, &target_layers);
                    state.selected_layers.clear();
                    state.selected_layer_idx = None;
                }
                if action_group_layers {
                    state.push_undo();
                    if let Ok(g_idx) = state.project.group_layers(state.active_scene_idx, &target_layers, "Grup Baru") {
                        state.selected_layers.clear();
                        state.selected_layers.insert(g_idx);
                        state.selected_layer_idx = Some(g_idx);
                    }
                }
                if action_ungroup_layer {
                    if let Some(idx) = state.selected_layer_idx {
                        state.push_undo();
                        if let Ok(new_indices) = state.project.ungroup_layer(state.active_scene_idx, idx) {
                            state.selected_layers.clear();
                            for ni in &new_indices {
                                state.selected_layers.insert(*ni);
                            }
                            state.selected_layer_idx = new_indices.first().copied();
                        }
                    }
                }
                if action_copy_layer {
                    if let Some(idx) = state.selected_layer_idx {
                        state.clipboard_layer = state.project.copy_layer(state.active_scene_idx, idx).ok();
                    }
                }
                if action_paste_layer {
                    if let Some(ref clip) = state.clipboard_layer.clone() {
                        state.push_undo();
                        if let Ok(new_idx) = state.project.paste_layer(state.active_scene_idx, clip, 0) {
                            state.selected_layers.clear();
                            state.selected_layers.insert(new_idx);
                            state.selected_layer_idx = Some(new_idx);
                        }
                    }
                }
                if action_copy_style {
                    if let Some(idx) = state.selected_layer_idx {
                        state.clipboard_style = state.project.copy_style(state.active_scene_idx, idx).ok();
                    }
                }
                if action_paste_style {
                    if let (Some(idx), Some(ref clip)) = (state.selected_layer_idx, state.clipboard_style.clone()) {
                        state.push_undo();
                        let _ = state.project.paste_style(state.active_scene_idx, &[idx], clip);
                    }
                }
                if action_select_all {
                    if let Some(s) = state.project.scenes.get(state.active_scene_idx) {
                        state.selected_layers = (0..s.layers.len()).collect();
                        state.selected_layer_idx = (0..s.layers.len()).next();
                    }
                }
                if action_deselect_all {
                    state.selected_layers.clear();
                    state.selected_layer_idx = None;
                }
}
