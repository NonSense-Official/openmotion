use egui::Ui;
use crate::ui::state::AppState;
use crate::core::*;

pub fn render_audio_panel(ui: &mut Ui, state: &mut AppState) {
                ui.strong("Manajer Audio Proyek");
                ui.separator();

                ui.strong("Media Audio Terdaftar:");
                let media = state.project.list_media();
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
                if let Some(scene) = state.project.scenes.get(state.active_scene_idx) {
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
                    state.push_undo();
                    let _ = state.project.toggle_mute(state.active_scene_idx, i);
                }
            }

