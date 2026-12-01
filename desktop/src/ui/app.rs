use egui::{CentralPanel, Panel, Ui};
use egui_dock::{DockArea, DockState, NodeIndex};
use std::collections::HashSet;
use crate::core::*;
use crate::ui::state::{AppState, Tab, ViewScale};
use crate::ui::tab_viewer::OpenMotionTabViewer;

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

