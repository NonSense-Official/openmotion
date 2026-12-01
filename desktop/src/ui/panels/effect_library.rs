use egui::{Color32, Ui};
use std::collections::BTreeMap;
use crate::ui::state::AppState;

pub fn render_effect_library(ui: &mut Ui, state: &mut AppState) {
                ui.horizontal(|ui| {
                    ui.label("🔍");
                    ui.text_edit_singleline(&mut state.fx_search_query);
                });
                ui.separator();

                let has_layer = state.selected_layer_idx.is_some();
                if !has_layer {
                    ui.colored_label(
                        Color32::from_rgb(255, 180, 0),
                        "Pilih layer di timeline untuk memasang efek.",
                    );
                }

                let query = state.fx_search_query.trim().to_lowercase();
                let mut categories_map: BTreeMap<String, Vec<&crate::catalog::Effect>> = BTreeMap::new();
                for eff in &state.effects_catalog {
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
                    (state.selected_layer_idx, to_install)
                {
                    state.push_undo();
                    let _ = state.project.add_effect(l_idx, &eff_to_add);
                    let eff_count = state
                        .project
                        .scenes
                        .get(0)
                        .and_then(|s| s.layers.get(l_idx))
                        .map(|l| l.effects.len())
                        .unwrap_or(1);
                    state.selected_fx_idx = Some(eff_count - 1);
                }
            }

