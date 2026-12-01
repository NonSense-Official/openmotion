use egui::{Color32, Pos2, Rect, RichText, Sense, Stroke, Ui, Vec2};
use crate::ui::state::{AppState, ViewScale};
use crate::ui::controls::*;
use crate::core::*;

pub fn render_viewer(ui: &mut Ui, state: &mut AppState) {
                let scene = state.project.scenes.get(state.active_scene_idx);
                let scene_w = scene.map(|s| s.width).unwrap_or(1080) as f32;
                let scene_h = scene.map(|s| s.height).unwrap_or(1920) as f32;
                let scene_fps = scene.map(|s| s.fps).unwrap_or(30.0);

                ui.horizontal(|ui| {
                    ui.label("Ukuran:");
                    let current_scale = state.view_scale;
                    egui::ComboBox::from_id_salt("view_scale_select")
                        .selected_text(match current_scale {
                            ViewScale::Auto => "Auto",
                            ViewScale::OneX => "1x",
                            ViewScale::TwoX => "2x",
                        })
                        .show_ui(ui, |ui| {
                            ui.selectable_value(&mut state.view_scale, ViewScale::Auto, "Auto");
                            ui.selectable_value(&mut state.view_scale, ViewScale::OneX, "1x");
                            ui.selectable_value(&mut state.view_scale, ViewScale::TwoX, "2x");
                        });

                    ui.checkbox(&mut state.grid_enabled, "Kisi / Grid");

                    ui.separator();
                    ui.label(format!("{:.0} x {:.0} @ {:.0} FPS", scene_w, scene_h, scene_fps));

                    if let Some(sel_idx) = state.selected_layer_idx {
                        if let Some(l) = scene.and_then(|s| s.layers.get(sel_idx)) {
                            ui.separator();
                            if state.selected_layers.len() > 1 {
                                ui.label(
                                    RichText::new(format!("Terpilih: {} layer", state.selected_layers.len()))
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

                let scale_mult = match state.view_scale {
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

                    if state.grid_enabled {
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
                        let now_ms = state.current_time_ms as i64;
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
                                let is_sel_viewer = state.selected_layers.contains(&idx)
                                    || state.selected_layer_idx == Some(idx);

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

