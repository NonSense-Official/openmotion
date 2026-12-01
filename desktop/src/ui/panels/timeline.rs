use egui::{Color32, Pos2, Rect, Sense, Stroke, Ui};
use crate::ui::state::AppState;
use crate::ui::controls::*;
use crate::ui::panels::scene_tree::render_scene_tree;
use crate::ui::panels::timeline_toolbar::render_timeline_toolbar;

pub fn render_timeline(ui: &mut Ui, state: &mut AppState) {
                let (duration_ms, fps) = state
                    .project
                    .scenes
                    .get(state.active_scene_idx)
                    .map(|s| (s.duration_ms, s.fps))
                    .unwrap_or((10000, 30.0));

render_timeline_toolbar(ui, state, duration_ms, fps);

    ui.separator();

    let (layers, bookmarks) = state
        .project
        .scenes
        .get(state.active_scene_idx)
        .map(|s| (s.layers.clone(), s.bookmarks.clone()))
        .unwrap_or_default();

                let pixels_per_ms = 0.1 * state.zoom;

                ui.horizontal(|ui| {
                    ui.allocate_ui_with_layout(
                        egui::vec2(260.0, ui.available_height()),
                        egui::Layout::top_down(egui::Align::Min),
                        |ui| {

render_scene_tree(ui, state, &layers);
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
                                    state.current_time_ms = new_ms.clamp(0.0, duration_ms as f64);
                                    if response.clicked() && pointer_pos.y >= rect.min.y + 24.0 {
                                        let row = ((pointer_pos.y - (rect.min.y + 24.0)) / 26.0).floor() as usize;
                                        if row < layers.len() {
                                            let is_ctrl = ui.input(|i| i.modifiers.ctrl || i.modifiers.command);
                                            if is_ctrl {
                                                if state.selected_layers.contains(&row) {
                                                    state.selected_layers.remove(&row);
                                                    if state.selected_layer_idx == Some(row) {
                                                        state.selected_layer_idx = state.selected_layers.iter().next().copied();
                                                    }
                                                } else {
                                                    state.selected_layers.insert(row);
                                                    state.selected_layer_idx = Some(row);
                                                }
                                            } else {
                                                state.selected_layers.clear();
                                                state.selected_layers.insert(row);
                                                state.selected_layer_idx = Some(row);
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
                                let is_selected = state.selected_layers.contains(&idx)
                                    || state.selected_layer_idx == Some(idx);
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

                            let playhead_x = rect.min.x + (state.current_time_ms as f32 * pixels_per_ms);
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
