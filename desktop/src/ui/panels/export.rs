use egui::Ui;
use crate::ui::state::AppState;

pub fn render_export_panel(ui: &mut Ui, _state: &mut AppState) {
    ui.strong("Ekspor Video / Proyek");
    ui.label("Fitur ekspor akan diintegrasikan pada fase render & export.");
}
