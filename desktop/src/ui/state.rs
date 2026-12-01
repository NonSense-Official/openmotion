use std::collections::HashSet;
use crate::core::*;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Tab {
    AssetBrowser,
    Viewer,
    Inspector,
    EffectLibrary,
    Timeline,
    Proyek,
    Ekspor,
    Audio,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ViewScale {
    Auto,
    OneX,
    TwoX,
}

pub struct AppState {
    pub project: Project,
    pub active_scene_idx: usize,
    pub current_time_ms: f64,
    pub is_playing: bool,
    pub is_looping: bool,
    pub zoom: f32,
    pub grid_enabled: bool,
    pub view_scale: ViewScale,
    pub selected_layer_idx: Option<usize>,
    pub selected_layers: HashSet<usize>,
    pub multi_mode: bool,
    pub undo_stack: Vec<Project>,
    pub redo_stack: Vec<Project>,
    pub selected_fx_idx: Option<usize>,
    pub effects_catalog: Vec<crate::catalog::Effect>,
    pub fx_search_query: String,
    pub last_frame_instant: Option<std::time::Instant>,
    pub project_path: String,
    pub clipboard_layer: Option<crate::core::LayerClipboard>,
    pub clipboard_style: Option<crate::core::StyleClipboard>,
    pub expanded_groups: HashSet<usize>,
    pub shapes_catalog: Vec<String>,
    pub rename_text: String,
    pub media_input_path: String,
}

impl AppState {
    pub fn push_undo(&mut self) {
        if self.undo_stack.len() >= 60 {
            self.undo_stack.remove(0);
        }
        self.undo_stack.push(self.project.clone());
        self.redo_stack.clear();
    }

    pub fn undo(&mut self) {
        if let Some(prev) = self.undo_stack.pop() {
            self.redo_stack.push(self.project.clone());
            self.project = prev;
        }
    }

    pub fn redo(&mut self) {
        if let Some(next) = self.redo_stack.pop() {
            self.undo_stack.push(self.project.clone());
            self.project = next;
        }
    }
}


