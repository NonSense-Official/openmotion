use egui::{Id, Ui, WidgetText};
use egui_dock::TabViewer;
use crate::ui::state::{AppState, Tab};
use crate::ui::panels::*;

pub struct OpenMotionTabViewer<'a> {
    pub state: &'a mut AppState,
}

impl<'a> TabViewer for OpenMotionTabViewer<'a> {
    type Tab = Tab;

    fn id(&mut self, tab: &mut Self::Tab) -> Id {
        Id::new(*tab)
    }

    fn title(&mut self, tab: &mut Self::Tab) -> WidgetText {
        match tab {
            Tab::AssetBrowser => "Asset Browser".into(),
            Tab::Viewer => "Viewer".into(),
            Tab::Inspector => "Inspector".into(),
            Tab::EffectLibrary => "Effect Library".into(),
            Tab::Timeline => "Timeline".into(),
            Tab::Proyek => "Proyek".into(),
            Tab::Ekspor => "Ekspor".into(),
            Tab::Audio => "Audio".into(),
        }
    }

    fn ui(&mut self, ui: &mut Ui, tab: &mut Self::Tab) {

        match tab {
            Tab::AssetBrowser => render_asset_browser(ui, self.state),
            Tab::Timeline => render_timeline(ui, self.state),
            Tab::Viewer => render_viewer(ui, self.state),
            Tab::Inspector => render_inspector(ui, self.state),
            Tab::EffectLibrary => render_effect_library(ui, self.state),
            Tab::Proyek => render_project_panel(ui, self.state),
            Tab::Audio => render_audio_panel(ui, self.state),
            Tab::Ekspor => render_export_panel(ui, self.state),
        }
    }
}
