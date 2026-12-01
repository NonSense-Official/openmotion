pub mod inspect;
pub mod mutate_edit;
pub mod mutate_layer;
pub mod roundtrip;
pub mod summary;

pub fn handle_cli(args: &[String]) -> bool {
    if args.iter().any(|arg| arg == "--report") {
        inspect::handle_report();
        true
    } else if let Some(pos) = args.iter().position(|arg| arg == "--load") {
        inspect::handle_load(args, pos);
        true
    } else if let Some(pos) = args.iter().position(|arg| arg == "--roundtrip") {
        mutate_edit::handle_roundtrip(args, pos);
        true
    } else if let Some(pos) = args.iter().position(|arg| arg == "--eval") {
        inspect::handle_eval(args, pos);
        true
    } else if let Some(pos) = args.iter().position(|arg| arg == "--effects") {
        inspect::handle_effects(args, pos);
        true
    } else if let Some(pos) = args.iter().position(|arg| arg == "--set-param") {
        mutate_edit::handle_set_param(args, pos);
        true
    } else if args.len() >= 5 && args[1] == "--edit" {
        mutate_edit::handle_edit(args);
        true
    } else if args.len() >= 3 && args[1] == "--layers" {
        inspect::handle_layers(args);
        true
    } else if args.len() >= 5 && args[1] == "--layer-ops" {
        mutate_layer::handle_layer_ops(args);
        true
    } else if args.len() >= 4 && args[1] == "--media" {
        inspect::handle_media(args);
        true
    } else {
        false
    }
}
