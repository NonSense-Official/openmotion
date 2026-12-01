use std::collections::HashMap;
use crate::model::types::*;
use crate::model::transform::*;
use crate::xml::XmlNode;
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct EffectInstance {
    pub effect_id: String,
    pub params: HashMap<String, serde_json::Value>,
}

impl EffectInstance {
    pub fn is_active(&self) -> bool {
        !self.params.get("_hidden").and_then(|v| v.as_bool()).unwrap_or(false)
    }

    pub fn get_param_str(&self, id: &str) -> Option<String> {
        self.params.get(id).and_then(|v| {
            if let Some(s) = v.as_str() {
                Some(s.to_string())
            } else if let Some(b) = v.as_bool() {
                Some(b.to_string())
            } else if let Some(n) = v.as_f64() {
                Some(n.to_string())
            } else {
                None
            }
        })
    }

    pub fn property_count(&self) -> usize {
        self.params.iter().filter(|(k, _)| !k.starts_with('_')).count()
    }
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Layer {
    pub kind: LayerKind,
    pub name: String,
    pub start_ms: i64,
    pub end_ms: i64,
    pub effects: Vec<EffectInstance>,
    pub keyframes: Vec<Keyframe>,
    pub blend_mode: BlendMode,
    pub transform: LayerTransform,
    pub fill_color: Option<String>,
    pub size: Option<(f64, f64)>,
    pub text_content: String,
    pub muted: bool,
}

impl Layer {
    pub fn is_active(&self, time_ms: i64) -> bool {
        time_ms >= self.start_ms && time_ms < self.end_ms
    }

    pub fn evaluate_transform(&self, time_ms: i64) -> EvaluatedTransform {
        let duration = (self.end_ms - self.start_ms).max(1) as f64;
        let progress = (time_ms - self.start_ms) as f64 / duration;

        let loc = self.transform.location.evaluate(progress);
        let scale = self.transform.scale.evaluate(progress);
        let rot = self.transform.rotation.evaluate(progress);
        let op = self.transform.opacity.evaluate(progress);

        EvaluatedTransform {
            pos_x: loc.first().copied().unwrap_or(0.0),
            pos_y: loc.get(1).copied().unwrap_or(0.0),
            rotation: rot.first().copied().unwrap_or(0.0),
            scale_x: scale.first().copied().unwrap_or(1.0),
            scale_y: scale.get(1).copied().unwrap_or(scale.first().copied().unwrap_or(1.0)),
            opacity: op.first().copied().unwrap_or(1.0).clamp(0.0, 1.0),
        }
    }
}

pub fn evaluate_layer_at_time(layer: &Layer, time_ms: i64) -> EvaluatedTransform {
    layer.evaluate_transform(time_ms)
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Scene {
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub fps: f64,
    pub duration_ms: i64,
    pub layers: Vec<Layer>,
    pub bookmarks: Vec<i64>,
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct LayerClipboard {
    pub layer: Layer,
    pub xml_node: XmlNode,
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct StyleClipboard {
    pub fill_color: Option<String>,
    pub fill_type: Option<String>,
    pub blend_mode: BlendMode,
    pub effects: Vec<EffectInstance>,
    pub scale: KeyableChannel,
    pub rotation: KeyableChannel,
    pub opacity: KeyableChannel,
    pub size: Option<(f64, f64)>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ProjectSummary {
    pub title: String,
    pub width: u32,
    pub height: u32,
    pub fps: f64,
    pub total_time_ms: i64,
    pub total_layers: usize,
    pub layer_kind_counts: Vec<(LayerKind, usize)>,
    pub total_effects: usize,
    pub total_keyframes: usize,
}


#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Project {
    pub name: String,
    pub scenes: Vec<Scene>,
    pub root_node: XmlNode,
    pub unrecognized: Vec<UnrecognizedItem>,
}


impl Project {
    pub fn new_empty() -> Self {
        let title = "Proyek Baru".to_string();
        let width = 1080;
        let height = 1920;
        let fps = 30.0;
        let total_time = 10000;
        let root_node = XmlNode {
            tag: "scene".to_string(),
            attributes: vec![
                ("title".to_string(), title.clone()),
                ("width".to_string(), width.to_string()),
                ("height".to_string(), height.to_string()),
                ("exportWidth".to_string(), width.to_string()),
                ("exportHeight".to_string(), height.to_string()),
                ("precompose".to_string(), "dynamicResolution".to_string()),
                ("bgcolor".to_string(), "#ff000000".to_string()),
                ("totalTime".to_string(), total_time.to_string()),
                ("fps".to_string(), fps.to_string()),
                ("modifiedTime".to_string(), "0".to_string()),
                ("amver".to_string(), "1028425".to_string()),
                ("ffver".to_string(), "106".to_string()),
                (
                    "am".to_string(),
                    "com.alightcreative.motion/5.0.273.1028425".to_string(),
                ),
                ("amplatform".to_string(), "android".to_string()),
                ("retime".to_string(), "freeze".to_string()),
                ("retimeAdaptFPS".to_string(), "false".to_string()),
            ],
            children: Vec::new(),
            text: String::new(),
        };
        let scene = Scene {
            name: title.clone(),
            width,
            height,
            fps,
            duration_ms: total_time,
            layers: Vec::new(),
            bookmarks: Vec::new(),
        };
        Project {
            name: title,
            scenes: vec![scene],
            root_node,
            unrecognized: Vec::new(),
        }
    }

}

impl Project {
    pub fn summary(&self) -> ProjectSummary {
        let title = self.name.clone();
        let width = self.scenes.first().map(|s| s.width).unwrap_or(1080);
        let height = self.scenes.first().map(|s| s.height).unwrap_or(1920);
        let fps = self.scenes.first().map(|s| s.fps).unwrap_or(30.0);
        let total_time_ms = self.scenes.first().map(|s| s.duration_ms).unwrap_or(0);

        let total_layers: usize = self.scenes.iter().map(|s| s.layers.len()).sum();

        let mut kind_counts: HashMap<LayerKind, usize> = HashMap::new();
        for scene in &self.scenes {
            for l in &scene.layers {
                *kind_counts.entry(l.kind).or_insert(0) += 1;
            }
        }

        let mut layer_kind_counts = Vec::new();
        for k in LayerKind::ALL {
            let count = kind_counts.get(&k).copied().unwrap_or(0);
            layer_kind_counts.push((k, count));
        }

        fn count_tags(curr: &XmlNode, eff_count: &mut usize, kf_count: &mut usize) {
            if curr.tag == "effect" {
                *eff_count += 1;
            }
            if curr.tag == "kf" {
                *kf_count += 1;
            }
            for child in &curr.children {
                count_tags(child, eff_count, kf_count);
            }
        }

        let mut total_effects = 0;
        let mut total_keyframes = 0;
        count_tags(&self.root_node, &mut total_effects, &mut total_keyframes);

        ProjectSummary {
            title,
            width,
            height,
            fps,
            total_time_ms,
            total_layers,
            layer_kind_counts,
            total_effects,
            total_keyframes,
        }
    }

}
