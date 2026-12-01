pub mod audio;
pub mod catalog;
pub mod cli;
pub mod core;
pub mod eval;
pub mod export;
pub mod model;
pub mod ops;
pub mod render;
pub mod ui;
pub mod xml;

fn main() -> eframe::Result {
    let args: Vec<String> = std::env::args().collect();
    if cli::handle_cli(&args) {
        return Ok(());
    }
    let project_file = args.iter().skip(1).find(|arg| !arg.starts_with("--"));
    let project = if let Some(path) = project_file {
        match std::fs::read_to_string(path) {
            Ok(content) => match core::Project::parse_xml(&content) {
                Ok(p) => p,
                Err(e) => {
                    eprintln!("Gagal mem-parsing berkas {}: {}", path, e);
                    core::Project::new_empty()
                }
            },
            Err(e) => {
                eprintln!("Gagal membaca berkas {}: {}", path, e);
                core::Project::new_empty()
            }
        }
    } else {
        core::Project::new_empty()
    };

    let is_playing = args.iter().any(|arg| arg == "--play");
    let initial_time_ms = args
        .iter()
        .position(|arg| arg == "--time")
        .and_then(|pos| args.get(pos + 1))
        .and_then(|s| s.parse::<f64>().ok())
        .unwrap_or_else(|| {
            project
                .scenes
                .get(0)
                .map(|s| s.duration_ms as f64 * 0.48)
                .unwrap_or(0.0)
        });

    let selected_layer = args
        .iter()
        .position(|arg| arg == "--select-layer")
        .and_then(|pos| args.get(pos + 1))
        .and_then(|s| s.parse::<usize>().ok());

    let selected_effect = args
        .iter()
        .position(|arg| arg == "--select-effect")
        .and_then(|pos| args.get(pos + 1))
        .and_then(|s| s.parse::<usize>().ok());

    let mut native_options = eframe::NativeOptions::default();
    native_options.viewport.inner_size = Some(egui::vec2(1280.0, 720.0));
    eframe::run_native(
        "OpenMotion",
        native_options,
        Box::new(move |cc| {
            Ok(Box::new(ui::App::new(
                cc,
                project,
                initial_time_ms,
                is_playing,
                selected_layer,
                selected_effect,
            )))
        }),
    )
}

