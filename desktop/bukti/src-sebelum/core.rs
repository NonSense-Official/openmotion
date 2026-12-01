#![allow(dead_code)]

use quick_xml::events::Event;
use quick_xml::reader::Reader;
use std::collections::{BTreeMap, HashMap, HashSet};

fn solve_cubic_bezier(x1: f64, y1: f64, x2: f64, y2: f64, t: f64) -> f64 {
    if t <= 0.0 {
        return 0.0;
    }
    if t >= 1.0 {
        return 1.0;
    }
    let cx = 3.0 * x1;
    let bx = 3.0 * (x2 - x1) - cx;
    let ax = 1.0 - cx - bx;

    let cy = 3.0 * y1;
    let by = 3.0 * (y2 - y1) - cy;
    let ay = 1.0 - cy - by;

    let sample_x = |u: f64| ((ax * u + bx) * u + cx) * u;
    let sample_y = |u: f64| ((ay * u + by) * u + cy) * u;
    let sample_dx = |u: f64| (3.0 * ax * u + 2.0 * bx) * u + cx;

    let mut u = t;
    for _ in 0..8 {
        let x = sample_x(u) - t;
        if x.abs() < 1e-5 {
            return sample_y(u);
        }
        let d = sample_dx(u);
        if d.abs() < 1e-6 {
            break;
        }
        u -= x / d;
    }

    let mut t0 = 0.0;
    let mut t1 = 1.0;
    u = t;
    for _ in 0..24 {
        let x = sample_x(u) - t;
        if x.abs() < 1e-5 {
            break;
        }
        if x > 0.0 {
            t1 = u;
        } else {
            t0 = u;
        }
        u = (t0 + t1) * 0.5;
    }
    sample_y(u)
}

fn solve_bounce(a: f64, b: f64, t: f64) -> f64 {
    let p_a = if a.is_finite() { a } else { 0.3 };
    let p_b = if b.is_finite() { b } else { 0.8 };
    if p_a == 0.0 {
        return 1.0;
    }
    let mut ref24 = p_a;
    let val5 = t + p_a / 2.0;
    let mut n = 0.0;
    let mut n3 = 1.0;
    loop {
        let val6 = n + ref24;
        if val5 <= val6 {
            return if ref24 / 3.0 + n > p_a / 2.0 + 1.0 || (ref24 < 0.1 && val6 > p_a / 2.0 + 1.0) {
                1.0
            } else {
                (((val5 - n) / ref24 - 0.5) * 2.0).abs().powi(2) * n3 + (1.0 - n3)
            };
        }
        ref24 *= p_b;
        n3 *= p_b;
        if n3 < 0.005 {
            return 1.0;
        }
        n = val6;
    }
}

fn solve_elastic(a: f64, _b: f64, c: f64, d: f64, reverse: bool, t: f64) -> f64 {
    let val3 = if a.is_finite() && a > 0.0 { a } else { 0.5 };
    let val4 = if c.is_finite() { c } else { 0.5 };
    let val5 = if d.is_finite() { d } else { 0.0 };
    let fn8 = |u: f64| {
        let max_val3 = val3.max(0.01);
        let cos = (std::f64::consts::PI * u / max_val3).cos();
        let val6 = 1.0 - u.max(0.005);
        cos * (val6.powf(val4 * val4 * 15.0 + 1.0)).abs()
    };
    let fn9 = |u: f64| {
        if u >= val3 {
            1.0 - fn8(u) * val5
        } else {
            let max5 = val3.max(0.01);
            let p1 = (1.0 - (std::f64::consts::PI * u / max5).cos()) / 2.0 * (1.0 - fn8(val3) * val5);
            let p2 = 1.0 - fn8(u) * val5;
            let factor = (u / max5).powi(3);
            p1 * (1.0 - factor) + p2 * factor
        }
    };
    if reverse {
        1.0 - fn9(1.0 - t)
    } else {
        fn9(t)
    }
}

fn solve_cyclic(a: f64, b: f64, c: f64, d: f64, _arg: f64, t: f64) -> f64 {
    let val3 = if a.is_finite() { a } else { 0.5 };
    let max5 = val3.max(0.001);
    let val4 = if b.is_finite() { b } else { 0.0 };
    let val5 = if c.is_finite() { c } else { 0.5 };
    let val6 = if d.is_finite() { d } else { 0.0 };
    let fn8 = |u: f64| (u % max5) / max5;
    let fn9 = |u: f64| 1.0 - ((u / max5 * std::f64::consts::PI * 2.0).cos() + 1.0) / 2.0;
    let fn10 = |u: f64| 1.0 - (fn8(u) - 0.5).abs() * 2.0;
    let fn11 = |u: f64| {
        let res5 = fn8(u);
        let mut n = 0.5;
        if res5 < val5 {
            n = 0.5 * res5 / (if val5 != 0.0 { val5 } else { 0.000001 });
        } else if res5 > val5 {
            n = 0.5 + (res5 - val5) / (if 1.0 - val5 != 0.0 { 1.0 - val5 } else { 0.000001 }) / 2.0;
        }
        u - res5 * max5 + max5 * n
    };
    let res5 = fn11(t);
    let mut res6 = fn9(res5) * (1.0 - val4) + fn10(res5) * val4;
    let val7 = t - (t % max5);
    if max5 / 4.0 + val7 > 1.0 {
        res6 = 0.0;
    } else if max5 / 2.0 + val7 < 1.0 && val7 + max5 * 3.0 / 4.0 > 1.0 && fn8(t) > val5 {
        res6 = 1.0;
    }
    res6 * (1.0 - t * val6) + t * val6
}

fn solve_step(a: f64, _count: u32, t: f64) -> f64 {
    let step_size = if a.is_finite() && a > 1e-6 { a } else { 0.25 };
    (t / step_size).floor() * step_size
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, serde::Serialize, serde::Deserialize)]
pub enum LayerKind {
    Gambar,
    Video,
    Bentuk,
    Teks,
    Audio,
    ObjekNull,
    Kamera,
    Grup,
    GambarVektor,
}

impl LayerKind {
    pub const ALL: [LayerKind; 9] = [
        LayerKind::Gambar,
        LayerKind::Video,
        LayerKind::Bentuk,
        LayerKind::Teks,
        LayerKind::Audio,
        LayerKind::ObjekNull,
        LayerKind::Kamera,
        LayerKind::Grup,
        LayerKind::GambarVektor,
    ];

    pub fn as_str(&self) -> &'static str {
        match self {
            LayerKind::Gambar => "Gambar",
            LayerKind::Video => "Video",
            LayerKind::Bentuk => "Bentuk",
            LayerKind::Teks => "Teks",
            LayerKind::Audio => "Audio",
            LayerKind::ObjekNull => "ObjekNull",
            LayerKind::Kamera => "Kamera",
            LayerKind::Grup => "Grup",
            LayerKind::GambarVektor => "GambarVektor",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, serde::Serialize, serde::Deserialize)]
pub enum BlendMode {
    Normal,
    Multiply,
    Screen,
    Overlay,
    Darken,
    Lighten,
    ColorDodge,
    ColorBurn,
    HardLight,
    SoftLight,
    Difference,
    Exclusion,
    Hue,
    Saturation,
    Color,
    Luminosity,
    LinearDodge,
    LinearBurn,
    LinearLight,
    PinLight,
    VividLight,
    Divide,
    Subtract,
    SoftOverlay,
    DarkerColor,
    LighterColor,
}

impl BlendMode {
    pub const ALL: [BlendMode; 26] = [
        BlendMode::Normal,
        BlendMode::Multiply,
        BlendMode::Screen,
        BlendMode::Overlay,
        BlendMode::Darken,
        BlendMode::Lighten,
        BlendMode::ColorDodge,
        BlendMode::ColorBurn,
        BlendMode::HardLight,
        BlendMode::SoftLight,
        BlendMode::Difference,
        BlendMode::Exclusion,
        BlendMode::Hue,
        BlendMode::Saturation,
        BlendMode::Color,
        BlendMode::Luminosity,
        BlendMode::LinearDodge,
        BlendMode::LinearBurn,
        BlendMode::LinearLight,
        BlendMode::PinLight,
        BlendMode::VividLight,
        BlendMode::Divide,
        BlendMode::Subtract,
        BlendMode::SoftOverlay,
        BlendMode::DarkerColor,
        BlendMode::LighterColor,
    ];

    pub fn to_xml_str(&self) -> &'static str {
        match self {
            BlendMode::Normal => "normal",
            BlendMode::Multiply => "multiply",
            BlendMode::Screen => "screen",
            BlendMode::Overlay => "overlay",
            BlendMode::Darken => "darken",
            BlendMode::Lighten => "lighten",
            BlendMode::ColorDodge => "color-dodge",
            BlendMode::ColorBurn => "color-burn",
            BlendMode::HardLight => "hard-light",
            BlendMode::SoftLight => "soft-light",
            BlendMode::Difference => "difference",
            BlendMode::Exclusion => "exclusion",
            BlendMode::Hue => "hue",
            BlendMode::Saturation => "saturation",
            BlendMode::Color => "color",
            BlendMode::Luminosity => "luminosity",
            BlendMode::LinearDodge => "linear-dodge",
            BlendMode::LinearBurn => "linear-burn",
            BlendMode::LinearLight => "linear-light",
            BlendMode::PinLight => "pin-light",
            BlendMode::VividLight => "vivid-light",
            BlendMode::Divide => "divide",
            BlendMode::Subtract => "subtract",
            BlendMode::SoftOverlay => "soft-overlay",
            BlendMode::DarkerColor => "darker-color",
            BlendMode::LighterColor => "lighter-color",
        }
    }

    pub fn from_xml_str(s: &str) -> Result<Self, String> {
        match s {
            "normal" => Ok(BlendMode::Normal),
            "multiply" => Ok(BlendMode::Multiply),
            "screen" => Ok(BlendMode::Screen),
            "overlay" => Ok(BlendMode::Overlay),
            "darken" => Ok(BlendMode::Darken),
            "lighten" => Ok(BlendMode::Lighten),
            "color-dodge" => Ok(BlendMode::ColorDodge),
            "color-burn" => Ok(BlendMode::ColorBurn),
            "hard-light" => Ok(BlendMode::HardLight),
            "soft-light" => Ok(BlendMode::SoftLight),
            "difference" => Ok(BlendMode::Difference),
            "exclusion" => Ok(BlendMode::Exclusion),
            "hue" => Ok(BlendMode::Hue),
            "saturation" => Ok(BlendMode::Saturation),
            "color" => Ok(BlendMode::Color),
            "luminosity" => Ok(BlendMode::Luminosity),
            "linear-dodge" => Ok(BlendMode::LinearDodge),
            "linear-burn" => Ok(BlendMode::LinearBurn),
            "linear-light" => Ok(BlendMode::LinearLight),
            "pin-light" => Ok(BlendMode::PinLight),
            "vivid-light" => Ok(BlendMode::VividLight),
            "divide" => Ok(BlendMode::Divide),
            "subtract" => Ok(BlendMode::Subtract),
            "soft-overlay" => Ok(BlendMode::SoftOverlay),
            "darker-color" => Ok(BlendMode::DarkerColor),
            "lighter-color" => Ok(BlendMode::LighterColor),
            unknown => Err(format!("Unknown blend mode: {}", unknown)),
        }
    }
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub enum Easing {
    Linear,
    EaseIn,
    EaseOut,
    EaseInOut,
    CustomBezier { x1: f64, y1: f64, x2: f64, y2: f64 },
    Bounce,
    Elastic { reverse: bool, params: Vec<f64> },
    Cyclic,
    Oscillate,
    Steps { count: u32 },
    Wave,
}

impl Easing {
    pub fn parse(s: &str) -> Self {
        let parts: Vec<&str> = s.split_whitespace().collect();
        if parts.is_empty() {
            return Easing::Linear;
        }
        if parts[0] == "cubicBezier" && parts.len() >= 5 {
            let x1 = parts[1].parse::<f64>().unwrap_or(0.0);
            let y1 = parts[2].parse::<f64>().unwrap_or(0.0);
            let x2 = parts[3].parse::<f64>().unwrap_or(1.0);
            let y2 = parts[4].parse::<f64>().unwrap_or(1.0);
            return Easing::CustomBezier { x1, y1, x2, y2 };
        }
        if parts[0] == "reverse" && parts.get(1) == Some(&"elastic") {
            let params: Vec<f64> = parts[2..].iter().filter_map(|p| p.parse::<f64>().ok()).collect();
            return Easing::Elastic { reverse: true, params };
        }
        if parts[0] == "elastic" {
            let params: Vec<f64> = parts[1..].iter().filter_map(|p| p.parse::<f64>().ok()).collect();
            return Easing::Elastic { reverse: false, params };
        }
        if parts[0] == "bounce" {
            return Easing::Bounce;
        }
        if parts[0] == "cyclic" {
            return Easing::Cyclic;
        }
        if parts[0] == "oscillate" {
            return Easing::Oscillate;
        }
        if parts[0] == "step" || parts[0] == "steps" {
            let count = parts.get(1).and_then(|p| p.parse::<u32>().ok()).unwrap_or(1);
            return Easing::Steps { count };
        }
        if parts[0] == "easeIn" {
            return Easing::EaseIn;
        }
        if parts[0] == "easeOut" {
            return Easing::EaseOut;
        }
        if parts[0] == "easeInOut" {
            return Easing::EaseInOut;
        }
        if parts[0] == "wave" {
            return Easing::Wave;
        }
        Easing::Linear
    }

    pub fn evaluate(&self, t: f64) -> f64 {
        match self {
            Easing::Linear => t.clamp(0.0, 1.0),
            Easing::EaseIn => solve_cubic_bezier(0.42, 0.0, 1.0, 1.0, t),
            Easing::EaseOut => solve_cubic_bezier(0.0, 0.0, 0.58, 1.0, t),
            Easing::EaseInOut => solve_cubic_bezier(0.42, 0.0, 0.58, 1.0, t),
            Easing::CustomBezier { x1, y1, x2, y2 } => solve_cubic_bezier(*x1, *y1, *x2, *y2, t),
            Easing::Bounce => solve_bounce(0.3, 0.8, t),
            Easing::Elastic { reverse, params } => {
                let p0 = params.first().copied().unwrap_or(0.5);
                let p1 = params.get(1).copied().unwrap_or(1.0);
                let p2 = params.get(2).copied().unwrap_or(0.5);
                let p3 = params.get(3).copied().unwrap_or(1.0);
                solve_elastic(p0, p1, p2, p3, *reverse, t)
            }
            Easing::Cyclic => solve_cyclic(0.5, 0.0, 0.5, 0.0, 0.0, t),
            Easing::Oscillate => solve_cyclic(0.5, 0.0, 0.5, 0.0, 0.0, t),
            Easing::Steps { count } => solve_step(1.0 / (*count as f64).max(1.0), *count, t),
            Easing::Wave => ((t * std::f64::consts::PI * 2.0).sin() + 1.0) * 0.5,
        }
    }
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct ChannelKeyframe {
    pub t: f64,
    pub v: Vec<f64>,
    pub easing: Easing,
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct KeyableChannel {
    pub value: Vec<f64>,
    pub kfs: Vec<ChannelKeyframe>,
}

impl KeyableChannel {
    pub fn new(default_value: Vec<f64>) -> Self {
        Self {
            value: default_value,
            kfs: Vec::new(),
        }
    }

    pub fn evaluate(&self, progress: f64) -> Vec<f64> {
        let dim = self.value.len();
        if self.kfs.is_empty() {
            return self.value.clone();
        }
        let kfs = &self.kfs;
        let mut val4 = &kfs[0];
        let mut val5: Option<&ChannelKeyframe> = None;
        let mut factor = 0.0;

        if progress <= kfs[0].t {
            val4 = &kfs[0];
        } else if progress >= kfs[kfs.len() - 1].t {
            val4 = &kfs[kfs.len() - 1];
        } else {
            for i in 0..kfs.len() - 1 {
                let kf1 = &kfs[i];
                let kf2 = &kfs[i + 1];
                if progress >= kf1.t && progress <= kf2.t {
                    val4 = kf1;
                    val5 = Some(kf2);
                    let dt = kf2.t - kf1.t;
                    factor = if dt > 1e-9 {
                        (progress - kf1.t) / dt
                    } else {
                        1.0
                    };
                    factor = kf2.easing.evaluate(factor);
                    break;
                }
            }
        }

        let mut out = vec![0.0; dim];
        for i in 0..dim {
            let v0 = val4.v.get(i).copied().unwrap_or(0.0);
            out[i] = if let Some(next) = val5 {
                let v1 = next.v.get(i).copied().unwrap_or(v0);
                v0 + (v1 - v0) * factor
            } else {
                v0
            };
        }
        out
    }
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct LayerTransform {
    pub location: KeyableChannel,
    pub scale: KeyableChannel,
    pub rotation: KeyableChannel,
    pub opacity: KeyableChannel,
    pub pivot: KeyableChannel,
    pub skew: KeyableChannel,
}

impl Default for LayerTransform {
    fn default() -> Self {
        Self {
            location: KeyableChannel::new(vec![0.0, 0.0, 0.0]),
            scale: KeyableChannel::new(vec![1.0, 1.0]),
            rotation: KeyableChannel::new(vec![0.0]),
            opacity: KeyableChannel::new(vec![1.0]),
            pivot: KeyableChannel::new(vec![0.0, 0.0]),
            skew: KeyableChannel::new(vec![0.0, 0.0]),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct EvaluatedTransform {
    pub pos_x: f64,
    pub pos_y: f64,
    pub rotation: f64,
    pub scale_x: f64,
    pub scale_y: f64,
    pub opacity: f64,
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Keyframe {
    pub time_ms: i64,
    pub value: f64,
    pub easing: Easing,
}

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
pub struct UnrecognizedItem {
    pub kind: String,
    pub name: String,
    pub location: String,
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct XmlNode {
    pub tag: String,
    pub attributes: Vec<(String, String)>,
    pub children: Vec<XmlNode>,
    pub text: String,
}

impl XmlNode {
    pub fn attr(&self, name: &str) -> Option<&str> {
        self.attributes
            .iter()
            .find(|(k, _)| k == name)
            .map(|(_, v)| v.as_str())
    }

    pub fn set_attr(&mut self, name: &str, value: &str) {
        if let Some((_, v)) = self.attributes.iter_mut().find(|(k, _)| k == name) {
            *v = value.to_string();
        } else {
            self.attributes.push((name.to_string(), value.to_string()));
        }
    }

    pub fn remove_attr(&mut self, name: &str) {
        self.attributes.retain(|(k, _)| k != name);
    }

    pub fn children_by_tag(&self, tag: &str) -> Vec<&XmlNode> {
        self.children.iter().filter(|c| c.tag == tag).collect()
    }
}

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct MediaItem {
    pub uri: String,
    pub media_type: String,
    pub filename: String,
    pub title: String,
    pub duration_ms: i64,
    pub width: u32,
    pub height: u32,
    pub orientation: i32,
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

pub fn parse_xml_to_node(xml: &str) -> Result<XmlNode, String> {
    let mut reader = Reader::from_str(xml);
    reader.config_mut().trim_text(true);
    let mut stack: Vec<XmlNode> = Vec::new();
    let mut root: Option<XmlNode> = None;

    loop {
        match reader.read_event() {
            Ok(Event::Start(ref e)) => {
                let tag = e.name().as_ref().to_string();
                let mut attributes = Vec::new();
                for attr in e.attributes() {
                    let attr = attr.map_err(|err| err.to_string())?;
                    let key = attr.key.as_ref().to_string();
                    let val = quick_xml::escape::unescape(&attr.value)
                        .map_err(|err| err.to_string())?
                        .to_string();
                    attributes.push((key, val));
                }
                stack.push(XmlNode {
                    tag,
                    attributes,
                    children: Vec::new(),
                    text: String::new(),
                });
            }
            Ok(Event::Empty(ref e)) => {
                let tag = e.name().as_ref().to_string();
                let mut attributes = Vec::new();
                for attr in e.attributes() {
                    let attr = attr.map_err(|err| err.to_string())?;
                    let key = attr.key.as_ref().to_string();
                    let val = quick_xml::escape::unescape(&attr.value)
                        .map_err(|err| err.to_string())?
                        .to_string();
                    attributes.push((key, val));
                }
                let node = XmlNode {
                    tag,
                    attributes,
                    children: Vec::new(),
                    text: String::new(),
                };
                if let Some(parent) = stack.last_mut() {
                    parent.children.push(node);
                } else if root.is_none() {
                    root = Some(node);
                }
            }
            Ok(Event::End(_)) => {
                if let Some(finished) = stack.pop() {
                    if let Some(parent) = stack.last_mut() {
                        parent.children.push(finished);
                    } else if root.is_none() {
                        root = Some(finished);
                    }
                }
            }
            Ok(Event::Text(ref e)) => {
                let txt = quick_xml::escape::unescape(e.as_ref())
                    .map_err(|err| err.to_string())?
                    .to_string();
                if !txt.trim().is_empty() {
                    if let Some(current) = stack.last_mut() {
                        current.text.push_str(&txt);
                    }
                }
            }
            Ok(Event::CData(ref e)) => {
                let txt = e.as_ref().to_string();
                if !txt.trim().is_empty() {
                    if let Some(current) = stack.last_mut() {
                        current.text.push_str(&txt);
                    }
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => {
                return Err(format!(
                    "Error parsing XML pada offset {}: {}",
                    reader.buffer_position(),
                    e
                ))
            }
            _ => {}
        }
    }

    root.ok_or_else(|| "Dokumen XML tidak memiliki elemen root".to_string())
}

pub fn serialize_node_to_xml(node: &XmlNode, depth: usize) -> String {
    let indent = "  ".repeat(depth);
    let mut s = format!("{}<{}", indent, node.tag);
    for (k, v) in &node.attributes {
        s.push_str(&format!(" {}=\"{}\"", k, quick_xml::escape::escape(v)));
    }
    if node.children.is_empty() && node.text.is_empty() {
        s.push_str(" />\n");
    } else if node.children.is_empty() {
        s.push('>');
        s.push_str(&quick_xml::escape::escape(&node.text));
        s.push_str(&format!("</{}>\n", node.tag));
    } else {
        s.push_str(">\n");
        if !node.text.is_empty() {
            s.push_str(&format!(
                "{}  {}\n",
                indent,
                quick_xml::escape::escape(&node.text)
            ));
        }
        for child in &node.children {
            s.push_str(&serialize_node_to_xml(child, depth + 1));
        }
        s.push_str(&format!("{}</{}>\n", indent, node.tag));
    }
    s
}

pub fn count_census(
    node: &XmlNode,
    elems: &mut BTreeMap<String, usize>,
    attrs: &mut BTreeMap<String, usize>,
) {
    *elems.entry(node.tag.clone()).or_insert(0) += 1;
    for (k, _) in &node.attributes {
        *attrs.entry(k.clone()).or_insert(0) += 1;
    }
    for child in &node.children {
        count_census(child, elems, attrs);
    }
}

fn determine_layer_kind(tag: &str, attrs: &[(String, String)]) -> LayerKind {
    match tag {
        "audio" => LayerKind::Audio,
        "camera" => LayerKind::Kamera,
        "nullobj" => LayerKind::ObjekNull,
        "group" | "embedScene" => LayerKind::Grup,
        "text" => LayerKind::Teks,
        "drawing" => LayerKind::GambarVektor,
        "shape" => {
            let has_video = attrs.iter().any(|(k, _)| k == "fillVideo");
            let has_image = attrs.iter().any(|(k, _)| k == "fillImage");
            let fill_type = attrs
                .iter()
                .find(|(k, _)| k == "fillType")
                .map(|(_, v)| v.as_str())
                .unwrap_or("");
            if has_video {
                LayerKind::Video
            } else if has_image {
                LayerKind::Gambar
            } else if fill_type == "media" {
                LayerKind::Gambar
            } else {
                LayerKind::Bentuk
            }
        }
        _ => LayerKind::Bentuk,
    }
}

fn parse_number_list(s: &str) -> Vec<f64> {
    s.split(|c: char| c == ',' || c.is_whitespace())
        .filter_map(|part| part.trim().parse::<f64>().ok())
        .collect()
}

fn parse_channel(node: &XmlNode, dim: usize, default_val: &[f64]) -> KeyableChannel {
    let mut kfs = Vec::new();
    for kf_node in node.children_by_tag("kf") {
        if let Some(t_str) = kf_node.attr("t") {
            if let Ok(t) = t_str.parse::<f64>() {
                let mut v = kf_node
                    .attr("v")
                    .map(parse_number_list)
                    .unwrap_or_default();
                if v.len() < dim {
                    v.resize(dim, default_val.get(v.len()).copied().unwrap_or(0.0));
                }
                let easing = kf_node
                    .attr("e")
                    .map(Easing::parse)
                    .unwrap_or(Easing::Linear);
                kfs.push(ChannelKeyframe { t, v, easing });
            }
        }
    }
    kfs.sort_by(|a, b| a.t.partial_cmp(&b.t).unwrap_or(std::cmp::Ordering::Equal));

    let mut val = node
        .attr("value")
        .map(parse_number_list)
        .unwrap_or_default();
    if val.is_empty() {
        if let Some(first) = kfs.first() {
            val = first.v.clone();
        } else {
            val = default_val.to_vec();
        }
    }
    if val.len() < dim {
        val.resize(dim, default_val.get(val.len()).copied().unwrap_or(0.0));
    }

    KeyableChannel { value: val, kfs }
}

fn parse_transform(node: Option<&XmlNode>) -> LayerTransform {
    let mut transform = LayerTransform::default();
    let Some(t_node) = node else {
        return transform;
    };
    for child in &t_node.children {
        match child.tag.as_str() {
            "location" => transform.location = parse_channel(child, 3, &[0.0, 0.0, 0.0]),
            "scale" => transform.scale = parse_channel(child, 2, &[1.0, 1.0]),
            "rotation" => transform.rotation = parse_channel(child, 1, &[0.0]),
            "opacity" => transform.opacity = parse_channel(child, 1, &[1.0]),
            "pivot" => transform.pivot = parse_channel(child, 2, &[0.0, 0.0]),
            "skew" => transform.skew = parse_channel(child, 2, &[0.0, 0.0]),
            _ => {}
        }
    }
    transform
}

fn extract_layer(node: &XmlNode, scene_title: &str) -> Layer {
    let kind = determine_layer_kind(&node.tag, &node.attributes);
    let label = node
        .attr("label")
        .or_else(|| node.attr("id"))
        .unwrap_or(&node.tag)
        .to_string();
    let start_ms = node
        .attr("startTime")
        .and_then(|v| v.parse::<f64>().ok())
        .map(|v| v.round() as i64)
        .unwrap_or(0);
    let end_ms = node
        .attr("endTime")
        .and_then(|v| v.parse::<f64>().ok())
        .map(|v| v.round() as i64)
        .unwrap_or(0);

    let blend_str = node
        .attr("blending")
        .or_else(|| node.attr("blendMode"))
        .unwrap_or("normal");
    let blend_mode = BlendMode::from_xml_str(blend_str).unwrap_or(BlendMode::Normal);

    let mut effects = Vec::new();
    let mut keyframes = Vec::new();

    fn collect_effects_and_kfs(
        curr: &XmlNode,
        effs: &mut Vec<EffectInstance>,
        kfs: &mut Vec<Keyframe>,
    ) {
        if curr.tag == "effect" {
            let eff_id = curr.attr("id").unwrap_or("").to_string();
            let mut params = HashMap::new();
            if curr.attr("hidden") == Some("true") {
                params.insert("_hidden".to_string(), serde_json::Value::Bool(true));
            }
            for p in curr.children_by_tag("property") {
                let pname = p.attr("name").unwrap_or("").to_string();
                let pval = p.attr("value").unwrap_or("");
                params.insert(pname, serde_json::Value::String(pval.to_string()));
            }
            effs.push(EffectInstance {
                effect_id: eff_id,
                params,
            });
        }
        if curr.tag == "kf" {
            let t = curr
                .attr("t")
                .and_then(|v| v.parse::<f64>().ok())
                .map(|v| v.round() as i64)
                .unwrap_or(0);
            let v = curr
                .attr("v")
                .and_then(|val| val.split(',').next())
                .and_then(|val| val.parse::<f64>().ok())
                .unwrap_or(0.0);
            let easing = curr
                .attr("e")
                .map(|e| Easing::parse(e))
                .unwrap_or(Easing::Linear);
            kfs.push(Keyframe {
                time_ms: t,
                value: v,
                easing,
            });
        }
        for child in &curr.children {
            if child.tag != "scene" {
                collect_effects_and_kfs(child, effs, kfs);
            }
        }
    }

    collect_effects_and_kfs(node, &mut effects, &mut keyframes);

    let transform_node = node.children.iter().find(|c| c.tag == "transform");
    let transform = parse_transform(transform_node);

    let mut fill_color = node.attr("fillColor").map(|s| s.to_string());
    if fill_color.is_none() {
        for child in &node.children {
            if child.tag == "fillColor" {
                fill_color = child.attr("value").map(|s| s.to_string());
                break;
            } else if child.tag == "fillType" {
                for fc in &child.children {
                    if fc.tag == "fillColor" {
                        fill_color = fc.attr("value").map(|s| s.to_string());
                        break;
                    }
                }
            }
        }
    }

    let mut size = None;
    for child in &node.children {
        if child.tag == "property" && child.attr("name") == Some("size") {
            if let Some(v) = child.attr("value") {
                let nums = parse_number_list(v);
                if nums.len() >= 2 {
                    size = Some((nums[0], nums[1]));
                }
            }
            break;
        }
    }

    let text_content = node
        .children
        .iter()
        .find(|c| c.tag == "content")
        .map(|c| c.text.clone())
        .unwrap_or_default();

    let muted = node.attr("hidden") == Some("true")
        || node
            .children
            .iter()
            .any(|c| c.tag == "gain" && c.attr("value") == Some("0.000000"));

    let _ = scene_title;
    Layer {
        kind,
        name: label,
        start_ms,
        end_ms,
        effects,
        keyframes,
        blend_mode,
        transform,
        fill_color,
        size,
        text_content,
        muted,
    }
}

fn collect_layers_recursive(
    scene_node: &XmlNode,
    scene_title: &str,
    layers: &mut Vec<Layer>,
    scenes: &mut Vec<Scene>,
) {
    let layer_tags = [
        "shape",
        "embedScene",
        "group",
        "text",
        "nullobj",
        "camera",
        "audio",
        "drawing",
    ];

    for child in &scene_node.children {
        if layer_tags.contains(&child.tag.as_str()) {
            let layer = extract_layer(child, scene_title);
            layers.push(layer);

            for sub in &child.children {
                if sub.tag == "scene" {
                    let sub_title = sub.attr("title").unwrap_or("SubScene").to_string();
                    let sub_w = sub
                        .attr("width")
                        .and_then(|v| v.parse::<u32>().ok())
                        .unwrap_or(1080);
                    let sub_h = sub
                        .attr("height")
                        .and_then(|v| v.parse::<u32>().ok())
                        .unwrap_or(1920);
                    let sub_fps = sub
                        .attr("fps")
                        .and_then(|v| v.parse::<f64>().ok())
                        .unwrap_or(30.0);
                    let sub_time = sub
                        .attr("totalTime")
                        .and_then(|v| v.parse::<f64>().ok())
                        .map(|v| v.round() as i64)
                        .unwrap_or(0);
                    let mut sub_layers = Vec::new();
                    collect_layers_recursive(sub, &sub_title, &mut sub_layers, scenes);
                    scenes.push(Scene {
                        name: sub_title,
                        width: sub_w,
                        height: sub_h,
                        fps: sub_fps,
                        duration_ms: sub_time,
                        layers: sub_layers,
                        bookmarks: Vec::new(),
                    });
                }
            }
        }
    }
}

fn validate_unrecognized(
    root: &XmlNode,
    catalog_map: Option<&HashMap<String, HashSet<String>>>,
) -> Vec<UnrecognizedItem> {
    let known_elements: HashSet<&str> = [
        "scene",
        "media",
        "bookmark",
        "audio",
        "shape",
        "embedScene",
        "group",
        "text",
        "nullobj",
        "camera",
        "drawing",
        "transform",
        "location",
        "scale",
        "rotation",
        "opacity",
        "pivot",
        "skew",
        "fillColor",
        "fillType",
        "gradient",
        "stop",
        "property",
        "path",
        "path-stroke",
        "color",
        "size",
        "shadow",
        "offset",
        "border",
        "effect",
        "stroke",
        "gain",
        "fov",
        "focus-blur",
        "distance",
        "depth-of-field",
        "strength",
        "fog",
        "near-z",
        "far-z",
        "kf",
        "content",
    ]
    .iter()
    .cloned()
    .collect();

    let known_attributes: HashSet<&str> = [
        "title",
        "width",
        "height",
        "totalTime",
        "fps",
        "bgcolor",
        "exportWidth",
        "exportHeight",
        "precompose",
        "modifiedTime",
        "amver",
        "ffver",
        "am",
        "amplatform",
        "retime",
        "retimeAdaptFPS",
        "uri",
        "type",
        "filename",
        "duration",
        "orientation",
        "id",
        "label",
        "src",
        "startTime",
        "endTime",
        "inTime",
        "outTime",
        "fillType",
        "fillImage",
        "fillVideo",
        "mediaFillMode",
        "hidden",
        "s",
        "parent",
        "blending",
        "blendMode",
        "speed",
        "link",
        "font",
        "wrapWidth",
        "align",
        "letterSpacing",
        "lineSpacing",
        "value",
        "t",
        "v",
        "e",
        "direction",
        "enabled",
        "end-size",
        "locallyApplied",
        "name",
        "d",
        "cap",
        "size",
    ]
    .iter()
    .cloned()
    .collect();

    let mut unrec = Vec::new();

    fn walk(
        curr: &XmlNode,
        parent_loc: &str,
        known_elems: &HashSet<&str>,
        known_attrs: &HashSet<&str>,
        cat_map: Option<&HashMap<String, HashSet<String>>>,
        unrec: &mut Vec<UnrecognizedItem>,
    ) {
        let loc = if curr.tag == "scene" {
            let t = curr.attr("title").unwrap_or("scene");
            format!("scene '{}'", t)
        } else if let Some(id) = curr.attr("id") {
            format!("{} '{}'", curr.tag, id)
        } else {
            format!("{} di {}", curr.tag, parent_loc)
        };

        if !known_elems.contains(curr.tag.as_str()) {
            unrec.push(UnrecognizedItem {
                kind: "elemen".to_string(),
                name: curr.tag.clone(),
                location: loc.clone(),
            });
        }

        for (k, _) in &curr.attributes {
            if !known_attrs.contains(k.as_str()) {
                unrec.push(UnrecognizedItem {
                    kind: "atribut".to_string(),
                    name: k.clone(),
                    location: loc.clone(),
                });
            }
        }

        if curr.tag == "effect" {
            if let Some(eff_id) = curr.attr("id") {
                if let Some(cmap) = cat_map {
                    if let Some(param_set) = cmap.get(eff_id) {
                        for p in curr.children_by_tag("property") {
                            if let Some(pname) = p.attr("name") {
                                if !param_set.contains(pname) {
                                    unrec.push(UnrecognizedItem {
                                        kind: "parameter efek".to_string(),
                                        name: pname.to_string(),
                                        location: format!("efek '{}' di {}", eff_id, loc),
                                    });
                                }
                            }
                        }
                    } else {
                        unrec.push(UnrecognizedItem {
                            kind: "efek".to_string(),
                            name: eff_id.to_string(),
                            location: loc.clone(),
                        });
                    }
                }
            }
        }

        for child in &curr.children {
            walk(child, &loc, known_elems, known_attrs, cat_map, unrec);
        }
    }

    walk(root, "root", &known_elements, &known_attributes, catalog_map, &mut unrec);
    unrec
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

    pub fn parse_xml(xml: &str) -> Result<Self, String> {
        let root_node = parse_xml_to_node(xml)?;
        if root_node.tag != "scene" {
            return Err(format!(
                "Elemen root bukan <scene>, melainkan <{}>",
                root_node.tag
            ));
        }

        let title = root_node
            .attr("title")
            .unwrap_or("Proyek Tanpa Judul")
            .to_string();
        let width = root_node
            .attr("width")
            .and_then(|v| v.parse::<u32>().ok())
            .unwrap_or(1080);
        let height = root_node
            .attr("height")
            .and_then(|v| v.parse::<u32>().ok())
            .unwrap_or(1920);
        let fps = root_node
            .attr("fps")
            .and_then(|v| v.parse::<f64>().ok())
            .unwrap_or(30.0);
        let duration_ms = root_node
            .attr("totalTime")
            .and_then(|v| v.parse::<f64>().ok())
            .map(|v| v.round() as i64)
            .unwrap_or(0);

        let mut root_layers = Vec::new();
        let mut all_scenes = Vec::new();
        collect_layers_recursive(
            &root_node,
            &title,
            &mut root_layers,
            &mut all_scenes,
        );

        let mut bookmarks: Vec<i64> = root_node
            .children_by_tag("bookmark")
            .iter()
            .filter_map(|b| b.attr("t").and_then(|v| v.parse::<f64>().ok()).map(|v| v.round() as i64))
            .collect();
        bookmarks.sort();

        let main_scene = Scene {
            name: title.clone(),
            width,
            height,
            fps,
            duration_ms,
            layers: root_layers,
            bookmarks,
        };

        let mut scenes = vec![main_scene];
        scenes.extend(all_scenes);

        let cat_map = match crate::catalog::load_effects() {
            Ok(effects) => {
                let mut map = HashMap::new();
                for eff in effects {
                    let pids: HashSet<String> = eff.params.into_iter().map(|p| p.id).collect();
                    map.insert(eff.id, pids);
                }
                Some(map)
            }
            Err(_) => None,
        };

        let unrecognized = validate_unrecognized(&root_node, cat_map.as_ref());

        Ok(Project {
            name: title,
            scenes,
            root_node,
            unrecognized,
        })
    }

    pub fn serialize_xml(&self) -> Result<String, String> {
        let body = serialize_node_to_xml(&self.root_node, 0);
        Ok(format!("<?xml version='1.0' encoding='UTF-8' ?>\n{}", body))
    }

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

    pub fn census(&self) -> (BTreeMap<String, usize>, BTreeMap<String, usize>) {
        let mut elems = BTreeMap::new();
        let mut attrs = BTreeMap::new();
        count_census(&self.root_node, &mut elems, &mut attrs);
        (elems, attrs)
    }

    pub fn census_from_xml(
        xml: &str,
    ) -> Result<(BTreeMap<String, usize>, BTreeMap<String, usize>), String> {
        let node = parse_xml_to_node(xml)?;
        let mut elems = BTreeMap::new();
        let mut attrs = BTreeMap::new();
        count_census(&node, &mut elems, &mut attrs);
        Ok((elems, attrs))
    }

    pub fn set_layer_transform_location(&mut self, layer_idx: usize, x: f64, y: f64, z: f64) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.transform.location.value = vec![x, y, z];
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            let t_node = ensure_child_mut(layer_node, "transform");
            let loc_node = ensure_child_mut(t_node, "location");
            loc_node.set_attr("value", &format!("{:.6},{:.6},{:.6}", x, y, z));
        }
    }

    pub fn set_layer_transform_rotation(&mut self, layer_idx: usize, rot: f64) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.transform.rotation.value = vec![rot];
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            let t_node = ensure_child_mut(layer_node, "transform");
            let rot_node = ensure_child_mut(t_node, "rotation");
            rot_node.set_attr("value", &format!("{:.6}", rot));
        }
    }

    pub fn set_layer_transform_scale(&mut self, layer_idx: usize, sx: f64, sy: f64) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.transform.scale.value = vec![sx, sy];
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            let t_node = ensure_child_mut(layer_node, "transform");
            let scale_node = ensure_child_mut(t_node, "scale");
            scale_node.set_attr("value", &format!("{:.6},{:.6}", sx, sy));
        }
    }

    pub fn set_layer_opacity(&mut self, layer_idx: usize, op: f64) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.transform.opacity.value = vec![op];
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            let t_node = ensure_child_mut(layer_node, "transform");
            let op_node = ensure_child_mut(t_node, "opacity");
            op_node.set_attr("value", &format!("{:.6}", op));
        }
    }

    pub fn set_layer_blend_mode(&mut self, layer_idx: usize, mode: BlendMode) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.blend_mode = mode;
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            layer_node.set_attr("blending", mode.to_xml_str());
        }
    }

    pub fn set_layer_fill_color(&mut self, layer_idx: usize, hex: &str) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.fill_color = Some(hex.to_string());
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            if layer_node.attr("fillColor").is_some() {
                layer_node.set_attr("fillColor", hex);
            } else if let Some(fc) = layer_node.children.iter_mut().find(|c| c.tag == "fillColor") {
                fc.set_attr("value", hex);
            } else {
                layer_node.set_attr("fillColor", hex);
            }
        }
    }

    pub fn set_effect_param(
        &mut self,
        layer_idx: usize,
        eff_idx: usize,
        param_id: &str,
        value: &str,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let effect = layer
            .effects
            .get_mut(eff_idx)
            .ok_or_else(|| format!("Efek {} tidak ditemukan pada layer {}", eff_idx, layer_idx))?;
        effect
            .params
            .insert(param_id.to_string(), serde_json::Value::String(value.to_string()));

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan di XML", layer_idx))?;
        let eff_node = layer_node
            .children
            .iter_mut()
            .filter(|c| c.tag == "effect")
            .nth(eff_idx)
            .ok_or_else(|| format!("Node efek {} tidak ditemukan di XML", eff_idx))?;

        if let Some(prop_node) = eff_node
            .children
            .iter_mut()
            .find(|c| c.tag == "property" && c.attr("name") == Some(param_id))
        {
            prop_node.set_attr("value", value);
        } else {
            eff_node.children.push(XmlNode {
                tag: "property".to_string(),
                attributes: vec![
                    ("name".to_string(), param_id.to_string()),
                    ("value".to_string(), value.to_string()),
                ],
                children: Vec::new(),
                text: String::new(),
            });
        }
        Ok(())
    }

    pub fn reorder_effect(
        &mut self,
        layer_idx: usize,
        from_idx: usize,
        to_idx: usize,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        if from_idx >= layer.effects.len() || to_idx >= layer.effects.len() {
            return Err("Indeks efek di luar batas".to_string());
        }
        layer.effects.swap(from_idx, to_idx);

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        let eff_indices: Vec<usize> = layer_node
            .children
            .iter()
            .enumerate()
            .filter(|(_, c)| c.tag == "effect")
            .map(|(i, _)| i)
            .collect();
        if from_idx >= eff_indices.len() || to_idx >= eff_indices.len() {
            return Err("Indeks node efek di luar batas".to_string());
        }
        layer_node.children.swap(eff_indices[from_idx], eff_indices[to_idx]);
        Ok(())
    }

    pub fn remove_effect(&mut self, layer_idx: usize, eff_idx: usize) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        if eff_idx >= layer.effects.len() {
            return Err("Indeks efek di luar batas".to_string());
        }
        layer.effects.remove(eff_idx);

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        let eff_indices: Vec<usize> = layer_node
            .children
            .iter()
            .enumerate()
            .filter(|(_, c)| c.tag == "effect")
            .map(|(i, _)| i)
            .collect();
        if eff_idx >= eff_indices.len() {
            return Err("Indeks node efek di luar batas".to_string());
        }
        layer_node.children.remove(eff_indices[eff_idx]);
        Ok(())
    }

    pub fn toggle_effect(&mut self, layer_idx: usize, eff_idx: usize) -> Result<bool, String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let effect = layer
            .effects
            .get_mut(eff_idx)
            .ok_or_else(|| format!("Efek {} tidak ditemukan", eff_idx))?;
        let is_hidden = effect
            .params
            .get("_hidden")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);
        let new_hidden = !is_hidden;
        if new_hidden {
            effect
                .params
                .insert("_hidden".to_string(), serde_json::Value::Bool(true));
        } else {
            effect.params.remove("_hidden");
        }

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        let eff_node = layer_node
            .children
            .iter_mut()
            .filter(|c| c.tag == "effect")
            .nth(eff_idx)
            .ok_or_else(|| format!("Node efek {} tidak ditemukan", eff_idx))?;

        if new_hidden {
            eff_node.set_attr("hidden", "true");
        } else {
            eff_node.remove_attr("hidden");
        }

        Ok(!new_hidden)
    }

    pub fn add_effect(
        &mut self,
        layer_idx: usize,
        effect: &crate::catalog::Effect,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;

        let mut params = HashMap::new();
        let mut prop_nodes = Vec::new();
        for p in &effect.params {
            let val_str = match &p.default_val {
                Some(serde_json::Value::String(s)) => s.clone(),
                Some(serde_json::Value::Number(n)) => n.to_string(),
                Some(serde_json::Value::Bool(b)) => b.to_string(),
                _ => match p.tag {
                    crate::catalog::ParamTag::Color => "#ffffffff".to_string(),
                    crate::catalog::ParamTag::Point => "0.0,0.0".to_string(),
                    crate::catalog::ParamTag::Xyz => "0.0,0.0,0.0".to_string(),
                    crate::catalog::ParamTag::Switch => "false".to_string(),
                    _ => "0".to_string(),
                },
            };
            params.insert(p.id.clone(), serde_json::Value::String(val_str.clone()));
            let type_str = match p.tag {
                crate::catalog::ParamTag::Switch => "bool",
                crate::catalog::ParamTag::Selector => "int",
                crate::catalog::ParamTag::Color => "color",
                crate::catalog::ParamTag::Point => "vec2",
                crate::catalog::ParamTag::Xyz => "vec3",
                _ => "float",
            };
            prop_nodes.push(XmlNode {
                tag: "property".to_string(),
                attributes: vec![
                    ("name".to_string(), p.id.clone()),
                    ("type".to_string(), type_str.to_string()),
                    ("value".to_string(), val_str),
                ],
                children: Vec::new(),
                text: String::new(),
            });
        }

        layer.effects.push(EffectInstance {
            effect_id: effect.id.clone(),
            params,
        });

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        layer_node.children.push(XmlNode {
            tag: "effect".to_string(),
            attributes: vec![
                ("id".to_string(), effect.id.clone()),
                ("locallyApplied".to_string(), "false".to_string()),
            ],
            children: prop_nodes,
            text: String::new(),
        });

        Ok(())
    }

    pub fn toggle_bookmark(&mut self, time_ms: i64) -> Result<bool, String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let found_pos = scene.bookmarks.iter().position(|&t| (t - time_ms).abs() < 60);
        if let Some(pos) = found_pos {
            let removed_t = scene.bookmarks.remove(pos);
            let mut to_remove = None;
            for (i, c) in self.root_node.children.iter().enumerate() {
                if c.tag == "bookmark" {
                    if let Some(t_val) = c.attr("t").and_then(|v| v.parse::<f64>().ok()) {
                        if (t_val.round() as i64 - removed_t).abs() < 60 {
                            to_remove = Some(i);
                            break;
                        }
                    }
                }
            }
            if let Some(i) = to_remove {
                self.root_node.children.remove(i);
            }
            Ok(false)
        } else {
            scene.bookmarks.push(time_ms);
            scene.bookmarks.sort();
            self.root_node.children.push(XmlNode {
                tag: "bookmark".to_string(),
                attributes: vec![("t".to_string(), time_ms.to_string())],
                children: Vec::new(),
                text: String::new(),
            });
            Ok(true)
        }
    }

    pub fn jump_prev_bookmark_or_keyframe(
        &self,
        active_layer_idx: Option<usize>,
        current_time_ms: f64,
    ) -> f64 {
        let mut points = vec![0.0];
        if let Some(scene) = self.scenes.first() {
            for &bm in &scene.bookmarks {
                points.push(bm as f64);
            }
            if let Some(idx) = active_layer_idx {
                if let Some(l) = scene.layers.get(idx) {
                    points.push(l.start_ms as f64);
                    points.push(l.end_ms as f64);
                    for kf in &l.keyframes {
                        points.push(kf.time_ms as f64);
                    }
                    let dur = (l.end_ms - l.start_ms).max(1) as f64;
                    for kf in &l.transform.location.kfs {
                        points.push(l.start_ms as f64 + kf.t * dur);
                    }
                    for kf in &l.transform.scale.kfs {
                        points.push(l.start_ms as f64 + kf.t * dur);
                    }
                    for kf in &l.transform.rotation.kfs {
                        points.push(l.start_ms as f64 + kf.t * dur);
                    }
                    for kf in &l.transform.opacity.kfs {
                        points.push(l.start_ms as f64 + kf.t * dur);
                    }
                }
            } else {
                for l in &scene.layers {
                    points.push(l.start_ms as f64);
                    points.push(l.end_ms as f64);
                }
            }
        }
        points.sort_by(|a, b| b.partial_cmp(a).unwrap_or(std::cmp::Ordering::Equal));
        for p in points {
            if p < current_time_ms - 20.0 {
                return p;
            }
        }
        0.0
    }

    pub fn jump_next_bookmark_or_keyframe(
        &self,
        active_layer_idx: Option<usize>,
        current_time_ms: f64,
    ) -> f64 {
        let total_dur = self
            .scenes
            .first()
            .map(|s| s.duration_ms as f64)
            .unwrap_or(10000.0);
        let mut points = vec![total_dur];
        if let Some(scene) = self.scenes.first() {
            for &bm in &scene.bookmarks {
                points.push(bm as f64);
            }
            if let Some(idx) = active_layer_idx {
                if let Some(l) = scene.layers.get(idx) {
                    points.push(l.start_ms as f64);
                    points.push(l.end_ms as f64);
                    for kf in &l.keyframes {
                        points.push(kf.time_ms as f64);
                    }
                    let dur = (l.end_ms - l.start_ms).max(1) as f64;
                    for kf in &l.transform.location.kfs {
                        points.push(l.start_ms as f64 + kf.t * dur);
                    }
                    for kf in &l.transform.scale.kfs {
                        points.push(l.start_ms as f64 + kf.t * dur);
                    }
                    for kf in &l.transform.rotation.kfs {
                        points.push(l.start_ms as f64 + kf.t * dur);
                    }
                    for kf in &l.transform.opacity.kfs {
                        points.push(l.start_ms as f64 + kf.t * dur);
                    }
                }
            } else {
                for l in &scene.layers {
                    points.push(l.start_ms as f64);
                    points.push(l.end_ms as f64);
                }
            }
        }
        points.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
        for p in points {
            if p > current_time_ms + 20.0 {
                return p;
            }
        }
        total_dur
    }

    pub fn split_layer(&mut self, layer_idx: usize, time_ms: i64) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let orig_layer = scene
            .layers
            .get(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?
            .clone();

        if time_ms <= orig_layer.start_ms + 50 || time_ms >= orig_layer.end_ms - 50 {
            return Err(format!(
                "Waktu split {} ms berada di luar atau terlalu dekat dengan batas layer (±50ms)",
                time_ms
            ));
        }

        let mut l1 = orig_layer.clone();
        l1.end_ms = time_ms;
        l1.keyframes.retain(|kf| kf.time_ms <= time_ms);
        remap_channel_kfs(&mut l1.transform.location, orig_layer.start_ms, orig_layer.end_ms, l1.start_ms, l1.end_ms, true);
        remap_channel_kfs(&mut l1.transform.scale, orig_layer.start_ms, orig_layer.end_ms, l1.start_ms, l1.end_ms, true);
        remap_channel_kfs(&mut l1.transform.rotation, orig_layer.start_ms, orig_layer.end_ms, l1.start_ms, l1.end_ms, true);
        remap_channel_kfs(&mut l1.transform.opacity, orig_layer.start_ms, orig_layer.end_ms, l1.start_ms, l1.end_ms, true);

        let mut l2 = orig_layer.clone();
        l2.name = format!("{} (Bagian 2)", orig_layer.name);
        l2.start_ms = time_ms;
        l2.keyframes.retain(|kf| kf.time_ms >= time_ms);
        remap_channel_kfs(&mut l2.transform.location, orig_layer.start_ms, orig_layer.end_ms, l2.start_ms, l2.end_ms, false);
        remap_channel_kfs(&mut l2.transform.scale, orig_layer.start_ms, orig_layer.end_ms, l2.start_ms, l2.end_ms, false);
        remap_channel_kfs(&mut l2.transform.rotation, orig_layer.start_ms, orig_layer.end_ms, l2.start_ms, l2.end_ms, false);
        remap_channel_kfs(&mut l2.transform.opacity, orig_layer.start_ms, orig_layer.end_ms, l2.start_ms, l2.end_ms, false);

        scene.layers[layer_idx] = l1;
        scene.layers.insert(layer_idx + 1, l2);

        let mut layer_counter = 0;
        let mut target_child_idx = None;
        for (i, c) in self.root_node.children.iter().enumerate() {
            if LAYER_TAGS.contains(&c.tag.as_str()) {
                if layer_counter == layer_idx {
                    target_child_idx = Some(i);
                    break;
                }
                layer_counter += 1;
            }
        }

        let Some(t_idx) = target_child_idx else {
            return Err(format!("Node XML untuk layer {} tidak ditemukan", layer_idx));
        };

        let mut copy_node = self.root_node.children[t_idx].clone();
        let orig_node = &mut self.root_node.children[t_idx];
        orig_node.set_attr("endTime", &time_ms.to_string());
        let t_sec = time_ms as f64 / 1000.0;
        filter_xml_kfs(orig_node, t_sec, true);

        let new_id = format!("{}_split", copy_node.attr("id").unwrap_or("layer"));
        let new_label = format!("{} (Bagian 2)", copy_node.attr("label").unwrap_or(&copy_node.tag));
        copy_node.set_attr("id", &new_id);
        copy_node.set_attr("label", &new_label);
        copy_node.set_attr("startTime", &time_ms.to_string());
        filter_xml_kfs(&mut copy_node, t_sec, false);

        let cut = time_ms - orig_layer.start_ms;
        if let Some(in_t) = copy_node.attr("inTime").and_then(|v| v.parse::<i64>().ok()) {
            copy_node.set_attr("inTime", &(in_t + cut).to_string());
        }
        if let Some(out_t) = orig_node.attr("outTime").and_then(|v| v.parse::<i64>().ok()) {
            orig_node.set_attr("outTime", &(out_t - (orig_layer.end_ms - time_ms)).to_string());
        }

        self.root_node.children.insert(t_idx + 1, copy_node);

        Ok(())
    }

    pub fn trim_layer_left(&mut self, layer_idx: usize, time_ms: i64) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;

        if time_ms <= layer.start_ms || time_ms >= layer.end_ms - 50 {
            return Err(format!(
                "Waktu potong kiri {} ms tidak valid (harus di dalam layer dan tidak memotong habis layer)",
                time_ms
            ));
        }

        let old_start = layer.start_ms;
        let cut = time_ms - old_start;
        layer.start_ms = time_ms;
        layer.keyframes.retain(|kf| kf.time_ms >= time_ms);
        remap_channel_kfs(&mut layer.transform.location, old_start, layer.end_ms, time_ms, layer.end_ms, false);
        remap_channel_kfs(&mut layer.transform.scale, old_start, layer.end_ms, time_ms, layer.end_ms, false);
        remap_channel_kfs(&mut layer.transform.rotation, old_start, layer.end_ms, time_ms, layer.end_ms, false);
        remap_channel_kfs(&mut layer.transform.opacity, old_start, layer.end_ms, time_ms, layer.end_ms, false);

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        layer_node.set_attr("startTime", &time_ms.to_string());
        let t_sec = time_ms as f64 / 1000.0;
        filter_xml_kfs(layer_node, t_sec, false);
        if let Some(in_t) = layer_node.attr("inTime").and_then(|v| v.parse::<i64>().ok()) {
            layer_node.set_attr("inTime", &(in_t + cut).to_string());
        }

        Ok(())
    }

    pub fn trim_layer_right(&mut self, layer_idx: usize, time_ms: i64) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;

        if time_ms >= layer.end_ms || time_ms <= layer.start_ms + 50 {
            return Err(format!(
                "Waktu potong kanan {} ms tidak valid (harus di dalam layer dan tidak memotong habis layer)",
                time_ms
            ));
        }

        let old_end = layer.end_ms;
        layer.end_ms = time_ms;
        layer.keyframes.retain(|kf| kf.time_ms <= time_ms);
        remap_channel_kfs(&mut layer.transform.location, layer.start_ms, old_end, layer.start_ms, time_ms, true);
        remap_channel_kfs(&mut layer.transform.scale, layer.start_ms, old_end, layer.start_ms, time_ms, true);
        remap_channel_kfs(&mut layer.transform.rotation, layer.start_ms, old_end, layer.start_ms, time_ms, true);
        remap_channel_kfs(&mut layer.transform.opacity, layer.start_ms, old_end, layer.start_ms, time_ms, true);

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        layer_node.set_attr("endTime", &time_ms.to_string());
        let t_sec = time_ms as f64 / 1000.0;
        filter_xml_kfs(layer_node, t_sec, true);

        Ok(())
    }

    pub fn extend_start(&mut self, layer_idx: usize, time_ms: i64) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let new_start = time_ms.min(layer.end_ms - 50);
        layer.start_ms = new_start;
        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        layer_node.set_attr("startTime", &new_start.to_string());
        Ok(())
    }

    pub fn reduce_start(&mut self, layer_idx: usize, time_ms: i64) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let new_start = time_ms.clamp(0, layer.end_ms - 50);
        layer.start_ms = new_start;
        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        layer_node.set_attr("startTime", &new_start.to_string());
        Ok(())
    }

    pub fn extend_end(&mut self, layer_idx: usize, time_ms: i64) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let new_end = time_ms.max(layer.start_ms + 50);
        layer.end_ms = new_end;
        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        layer_node.set_attr("endTime", &new_end.to_string());
        Ok(())
    }

    pub fn reduce_end(&mut self, layer_idx: usize, time_ms: i64) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let new_end = time_ms.max(layer.start_ms + 50);
        layer.end_ms = new_end;
        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        layer_node.set_attr("endTime", &new_end.to_string());
        Ok(())
    }

    pub fn add_keyframe(
        &mut self,
        layer_idx: usize,
        property: &str,
        time_ms: i64,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        if time_ms < layer.start_ms || time_ms > layer.end_ms {
            return Err(format!(
                "Waktu keyframe {} ms di luar rentang layer ({}..{})",
                time_ms, layer.start_ms, layer.end_ms
            ));
        }

        let eval = layer.evaluate_transform(time_ms);
        let dur = (layer.end_ms - layer.start_ms).max(1) as f64;
        let progress = ((time_ms - layer.start_ms) as f64 / dur).clamp(0.0, 1.0);
        let t_sec = time_ms as f64 / 1000.0;

        let (ch_tag, val_vec, val_str) = match property {
            "location" => (
                "location",
                vec![eval.pos_x, eval.pos_y, 0.0],
                format!("{:.6},{:.6},0.000000", eval.pos_x, eval.pos_y),
            ),
            "scale" => (
                "scale",
                vec![eval.scale_x, eval.scale_y],
                format!("{:.6},{:.6}", eval.scale_x, eval.scale_y),
            ),
            "rotation" => (
                "rotation",
                vec![eval.rotation],
                format!("{:.6}", eval.rotation),
            ),
            "opacity" => (
                "opacity",
                vec![eval.opacity],
                format!("{:.6}", eval.opacity),
            ),
            unknown => return Err(format!("Properti '{}' tidak didukung untuk keyframe", unknown)),
        };

        let ch = match ch_tag {
            "location" => &mut layer.transform.location,
            "scale" => &mut layer.transform.scale,
            "rotation" => &mut layer.transform.rotation,
            "opacity" => &mut layer.transform.opacity,
            _ => unreachable!(),
        };

        if let Some(existing) = ch.kfs.iter_mut().find(|kf| (kf.t - progress).abs() < 0.005) {
            existing.v = val_vec.clone();
        } else {
            ch.kfs.push(ChannelKeyframe {
                t: progress,
                v: val_vec.clone(),
                easing: Easing::Linear,
            });
            ch.kfs.sort_by(|a, b| a.t.partial_cmp(&b.t).unwrap_or(std::cmp::Ordering::Equal));
        }

        if !layer.keyframes.iter().any(|kf| (kf.time_ms - time_ms).abs() <= 5) {
            layer.keyframes.push(Keyframe {
                time_ms,
                value: val_vec.first().copied().unwrap_or(0.0),
                easing: Easing::Linear,
            });
            layer.keyframes.sort_by_key(|kf| kf.time_ms);
        }

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        add_xml_kf(layer_node, ch_tag, t_sec, &val_str);

        Ok(())
    }

    pub fn delete_keyframe(
        &mut self,
        layer_idx: usize,
        property: &str,
        time_ms: i64,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;

        let dur = (layer.end_ms - layer.start_ms).max(1) as f64;
        let progress = ((time_ms - layer.start_ms) as f64 / dur).clamp(0.0, 1.0);
        let t_sec = time_ms as f64 / 1000.0;

        let ch_tag = match property {
            "location" => "location",
            "scale" => "scale",
            "rotation" => "rotation",
            "opacity" => "opacity",
            unknown => return Err(format!("Properti '{}' tidak didukung untuk keyframe", unknown)),
        };

        let ch = match ch_tag {
            "location" => &mut layer.transform.location,
            "scale" => &mut layer.transform.scale,
            "rotation" => &mut layer.transform.rotation,
            "opacity" => &mut layer.transform.opacity,
            _ => unreachable!(),
        };

        let pos = ch.kfs.iter().position(|kf| {
            (kf.t - progress).abs() < 0.01
                || ((layer.start_ms as f64 + kf.t * dur) - time_ms as f64).abs() <= 5.0
        });

        let Some(idx) = pos else {
            return Err(format!(
                "Tidak ada keyframe untuk properti '{}' pada {} ms",
                property, time_ms
            ));
        };

        ch.kfs.remove(idx);
        layer.keyframes.retain(|kf| (kf.time_ms - time_ms).abs() > 5);

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        del_xml_kf(layer_node, ch_tag, t_sec);

        Ok(())
    }

    pub fn align_screen(
        &mut self,
        layer_indices: &[usize],
        align_type: &str,
        time_ms: i64,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        if layer_indices.is_empty() {
            return Err("Pilih layer terlebih dahulu".to_string());
        }
        let screen_w = scene.width as f64;
        let screen_h = scene.height as f64;

        struct ItemBounds {
            layer_idx: usize,
            cx: f64,
            cy: f64,
            left: f64,
            right: f64,
            top: f64,
            bottom: f64,
        }

        let mut items = Vec::new();
        for &idx in layer_indices {
            let l = scene
                .layers
                .get(idx)
                .ok_or_else(|| format!("Layer {} tidak ditemukan", idx))?;
            let eval = l.evaluate_transform(time_ms);
            let (w, h) = l.size.unwrap_or((100.0, 100.0));
            let cx = eval.pos_x;
            let cy = eval.pos_y;
            items.push(ItemBounds {
                layer_idx: idx,
                cx,
                cy,
                left: cx - w / 2.0,
                right: cx + w / 2.0,
                top: cy - h / 2.0,
                bottom: cy + h / 2.0,
            });
        }

        let mut translations: Vec<(usize, f64, f64)> = Vec::new();

        match align_type {
            "left" => {
                if items.len() == 1 {
                    translations.push((items[0].layer_idx, -items[0].left, 0.0));
                } else {
                    let min_left = items.iter().map(|it| it.left).fold(f64::INFINITY, f64::min);
                    for it in &items {
                        translations.push((it.layer_idx, min_left - it.left, 0.0));
                    }
                }
            }
            "center-h" => {
                if items.len() == 1 {
                    translations.push((items[0].layer_idx, (screen_w / 2.0) - items[0].cx, 0.0));
                } else {
                    let min_left = items.iter().map(|it| it.left).fold(f64::INFINITY, f64::min);
                    let max_right = items.iter().map(|it| it.right).fold(f64::NEG_INFINITY, f64::max);
                    let target_cx = (min_left + max_right) / 2.0;
                    for it in &items {
                        translations.push((it.layer_idx, target_cx - it.cx, 0.0));
                    }
                }
            }
            "right" => {
                if items.len() == 1 {
                    translations.push((items[0].layer_idx, screen_w - items[0].right, 0.0));
                } else {
                    let max_right = items.iter().map(|it| it.right).fold(f64::NEG_INFINITY, f64::max);
                    for it in &items {
                        translations.push((it.layer_idx, max_right - it.right, 0.0));
                    }
                }
            }
            "top" => {
                if items.len() == 1 {
                    translations.push((items[0].layer_idx, 0.0, -items[0].top));
                } else {
                    let min_top = items.iter().map(|it| it.top).fold(f64::INFINITY, f64::min);
                    for it in &items {
                        translations.push((it.layer_idx, 0.0, min_top - it.top));
                    }
                }
            }
            "center-v" => {
                if items.len() == 1 {
                    translations.push((items[0].layer_idx, 0.0, (screen_h / 2.0) - items[0].cy));
                } else {
                    let min_top = items.iter().map(|it| it.top).fold(f64::INFINITY, f64::min);
                    let max_bottom = items.iter().map(|it| it.bottom).fold(f64::NEG_INFINITY, f64::max);
                    let target_cy = (min_top + max_bottom) / 2.0;
                    for it in &items {
                        translations.push((it.layer_idx, 0.0, target_cy - it.cy));
                    }
                }
            }
            "bottom" => {
                if items.len() == 1 {
                    translations.push((items[0].layer_idx, 0.0, screen_h - items[0].bottom));
                } else {
                    let max_bottom = items.iter().map(|it| it.bottom).fold(f64::NEG_INFINITY, f64::max);
                    for it in &items {
                        translations.push((it.layer_idx, 0.0, max_bottom - it.bottom));
                    }
                }
            }
            "distribute-h" => {
                if items.len() <= 2 {
                    if items.len() == 1 {
                        translations.push((items[0].layer_idx, (screen_w / 2.0) - items[0].cx, 0.0));
                    }
                } else {
                    let mut sorted = items;
                    sorted.sort_by(|a, b| a.cx.partial_cmp(&b.cx).unwrap_or(std::cmp::Ordering::Equal));
                    let first_cx = sorted[0].cx;
                    let last_cx = sorted[sorted.len() - 1].cx;
                    let step = (last_cx - first_cx) / (sorted.len() - 1) as f64;
                    for (idx, it) in sorted.iter().enumerate() {
                        if idx > 0 && idx < sorted.len() - 1 {
                            let target = first_cx + idx as f64 * step;
                            translations.push((it.layer_idx, target - it.cx, 0.0));
                        }
                    }
                }
            }
            "distribute-v" => {
                if items.len() <= 2 {
                    if items.len() == 1 {
                        translations.push((items[0].layer_idx, 0.0, (screen_h / 2.0) - items[0].cy));
                    }
                } else {
                    let mut sorted = items;
                    sorted.sort_by(|a, b| a.cy.partial_cmp(&b.cy).unwrap_or(std::cmp::Ordering::Equal));
                    let first_cy = sorted[0].cy;
                    let last_cy = sorted[sorted.len() - 1].cy;
                    let step = (last_cy - first_cy) / (sorted.len() - 1) as f64;
                    for (idx, it) in sorted.iter().enumerate() {
                        if idx > 0 && idx < sorted.len() - 1 {
                            let target = first_cy + idx as f64 * step;
                            translations.push((it.layer_idx, 0.0, target - it.cy));
                        }
                    }
                }
            }
            unknown => return Err(format!("Tipe align layar tidak dikenal: {}", unknown)),
        }

        for (l_idx, dx, dy) in translations {
            if dx.abs() > 1e-4 || dy.abs() > 1e-4 {
                let cur_loc = self.scenes[0].layers[l_idx].transform.location.value.clone();
                let new_x = (cur_loc.first().copied().unwrap_or(0.0) + dx).round();
                let new_y = (cur_loc.get(1).copied().unwrap_or(0.0) + dy).round();
                let new_z = cur_loc.get(2).copied().unwrap_or(0.0);
                self.set_layer_transform_location(l_idx, new_x, new_y, new_z);
            }
        }

        Ok(())
    }

    pub fn align_timeline(&mut self, layer_indices: &[usize], mode: &str) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        if layer_indices.is_empty() {
            return Err("Pilih layer terlebih dahulu".to_string());
        }

        let updates: Vec<(usize, i64, i64)> = match mode {
            "left" => {
                let min_start = layer_indices
                    .iter()
                    .filter_map(|&i| scene.layers.get(i).map(|l| l.start_ms))
                    .fold(i64::MAX, i64::min);
                layer_indices
                    .iter()
                    .filter_map(|&i| {
                        scene
                            .layers
                            .get(i)
                            .map(|l| (i, min_start, min_start + (l.end_ms - l.start_ms)))
                    })
                    .collect()
            }
            "right" => {
                let max_end = layer_indices
                    .iter()
                    .filter_map(|&i| scene.layers.get(i).map(|l| l.end_ms))
                    .fold(i64::MIN, i64::max);
                layer_indices
                    .iter()
                    .filter_map(|&i| {
                        scene.layers.get(i).map(|l| {
                            let dur = l.end_ms - l.start_ms;
                            (i, (max_end - dur).max(0), max_end)
                        })
                    })
                    .collect()
            }
            "distribute" => {
                if layer_indices.len() <= 2 {
                    return Err("Distribusi timeline memerlukan minimal 3 layer".to_string());
                }
                let mut sorted: Vec<(usize, i64, i64)> = layer_indices
                    .iter()
                    .filter_map(|&i| scene.layers.get(i).map(|l| (i, l.start_ms, l.end_ms)))
                    .collect();
                sorted.sort_by_key(|&(_, st, _)| st);
                let first_start = sorted[0].1;
                let last_start = sorted[sorted.len() - 1].1;
                let step = (last_start - first_start) as f64 / (sorted.len() - 1) as f64;
                sorted
                    .iter()
                    .enumerate()
                    .map(|(idx, &(l_idx, st, en))| {
                        let dur = en - st;
                        let new_start = (first_start as f64 + idx as f64 * step).round() as i64;
                        (l_idx, new_start, new_start + dur)
                    })
                    .collect()
            }
            unknown => return Err(format!("Mode align timeline tidak dikenal: {}", unknown)),
        };

        for &(i, new_start, new_end) in &updates {
            if let Some(l) = scene.layers.get_mut(i) {
                l.start_ms = new_start;
                l.end_ms = new_end;
            }
            if let Some(lnode) = find_layer_node_mut(&mut self.root_node, i) {
                lnode.set_attr("startTime", &new_start.to_string());
                lnode.set_attr("endTime", &new_end.to_string());
            }
        }

        Ok(())
    }

    pub fn get_scene_node(&self, scene_idx: usize) -> Option<&XmlNode> {
        if scene_idx == 0 {
            Some(&self.root_node)
        } else {
            let mut counter = 0;
            fn walk<'a>(node: &'a XmlNode, target: usize, counter: &mut usize) -> Option<&'a XmlNode> {
                for child in &node.children {
                    if LAYER_TAGS.contains(&child.tag.as_str()) {
                        for sub in &child.children {
                            if sub.tag == "scene" {
                                *counter += 1;
                                if *counter == target {
                                    return Some(sub);
                                }
                                if let Some(res) = walk(sub, target, counter) {
                                    return Some(res);
                                }
                            }
                        }
                    }
                }
                None
            }
            walk(&self.root_node, scene_idx, &mut counter)
        }
    }

    pub fn get_scene_node_mut(&mut self, scene_idx: usize) -> Option<&mut XmlNode> {
        if scene_idx == 0 {
            Some(&mut self.root_node)
        } else {
            let mut counter = 0;
            fn walk<'a>(node: &'a mut XmlNode, target: usize, counter: &mut usize) -> Option<&'a mut XmlNode> {
                for child in &mut node.children {
                    if LAYER_TAGS.contains(&child.tag.as_str()) {
                        for sub in &mut child.children {
                            if sub.tag == "scene" {
                                *counter += 1;
                                if *counter == target {
                                    return Some(sub);
                                }
                                if let Some(res) = walk(sub, target, counter) {
                                    return Some(res);
                                }
                            }
                        }
                    }
                }
                None
            }
            walk(&mut self.root_node, scene_idx, &mut counter)
        }
    }

    pub fn find_layer_node(&self, scene_idx: usize, layer_idx: usize) -> Option<&XmlNode> {
        let scene_node = self.get_scene_node(scene_idx)?;
        scene_node
            .children
            .iter()
            .filter(|c| LAYER_TAGS.contains(&c.tag.as_str()))
            .nth(layer_idx)
    }

    pub fn find_layer_node_mut(&mut self, scene_idx: usize, layer_idx: usize) -> Option<&mut XmlNode> {
        let scene_node = self.get_scene_node_mut(scene_idx)?;
        scene_node
            .children
            .iter_mut()
            .filter(|c| LAYER_TAGS.contains(&c.tag.as_str()))
            .nth(layer_idx)
    }

    pub fn find_group_scene_idx(&self, scene_idx: usize, layer_idx: usize) -> Option<usize> {
        let l_node = self.find_layer_node(scene_idx, layer_idx)?;
        if l_node.tag != "embedScene" && l_node.tag != "group" {
            return None;
        }
        let target_sub = l_node.children.iter().find(|c| c.tag == "scene")?;
        for (idx, _sc) in self.scenes.iter().enumerate().skip(1) {
            if let Some(sn) = self.get_scene_node(idx) {
                if std::ptr::eq(sn, target_sub) {
                    return Some(idx);
                }
            }
        }
        None
    }

    pub fn list_media(&self) -> Vec<MediaItem> {
        let mut media = Vec::new();
        for child in &self.root_node.children {
            if child.tag == "media" {
                let uri = child.attr("uri").unwrap_or("").to_string();
                let media_type = child.attr("type").unwrap_or("").to_string();
                let filename = child.attr("filename").unwrap_or("").to_string();
                let title = child.attr("title").unwrap_or("").to_string();
                let duration_ms = child
                    .attr("duration")
                    .and_then(|v| v.parse::<f64>().ok())
                    .map(|v| v.round() as i64)
                    .unwrap_or(0);
                let width = child
                    .attr("width")
                    .and_then(|v| v.parse::<u32>().ok())
                    .unwrap_or(0);
                let height = child
                    .attr("height")
                    .and_then(|v| v.parse::<u32>().ok())
                    .unwrap_or(0);
                let orientation = child
                    .attr("orientation")
                    .and_then(|v| v.parse::<i32>().ok())
                    .unwrap_or(0);
                media.push(MediaItem {
                    uri,
                    media_type,
                    filename,
                    title,
                    duration_ms,
                    width,
                    height,
                    orientation,
                });
            }
        }
        media
    }

    pub fn add_media(&mut self, item: MediaItem) -> Result<(), String> {
        let mut node = XmlNode {
            tag: "media".to_string(),
            attributes: vec![
                ("uri".to_string(), item.uri),
                ("type".to_string(), item.media_type),
                ("duration".to_string(), item.duration_ms.to_string()),
                ("orientation".to_string(), item.orientation.to_string()),
                ("width".to_string(), item.width.to_string()),
                ("height".to_string(), item.height.to_string()),
            ],
            children: Vec::new(),
            text: String::new(),
        };
        if !item.filename.is_empty() {
            node.attributes.push(("filename".to_string(), item.filename.clone()));
        }
        if !item.title.is_empty() {
            node.attributes.push(("title".to_string(), item.title));
        }
        let insert_pos = self
            .root_node
            .children
            .iter()
            .position(|c| LAYER_TAGS.contains(&c.tag.as_str()))
            .unwrap_or(self.root_node.children.len());
        self.root_node.children.insert(insert_pos, node);
        Ok(())
    }

    pub fn replace_media_slot(&mut self, slot_idx: usize, item: MediaItem) -> Result<(), String> {
        let mut media_counter = 0;
        let mut found = false;
        let mut old_uri = String::new();
        for child in &mut self.root_node.children {
            if child.tag == "media" {
                if media_counter == slot_idx {
                    if let Some(u) = child.attr("uri") {
                        old_uri = u.to_string();
                    }
                    child.set_attr("uri", &item.uri);
                    child.set_attr("type", &item.media_type);
                    if !item.filename.is_empty() {
                        child.set_attr("filename", &item.filename);
                    }
                    if !item.title.is_empty() {
                        child.set_attr("title", &item.title);
                    }
                    found = true;
                    break;
                }
                media_counter += 1;
            }
        }
        if !found {
            return Err(format!("Slot media {} tidak ditemukan", slot_idx));
        }
        if !old_uri.is_empty() {
            self.update_media_references(&old_uri, &item.uri);
        }
        Ok(())
    }

    pub fn update_media_references(&mut self, old_uri: &str, new_uri: &str) {
        fn walk(node: &mut XmlNode, old_u: &str, new_u: &str) {
            for (k, v) in &mut node.attributes {
                if (k == "fillImage" || k == "fillVideo" || k == "src") && v == old_u {
                    *v = new_u.to_string();
                }
            }
            for child in &mut node.children {
                walk(child, old_u, new_u);
            }
        }
        walk(&mut self.root_node, old_uri, new_uri);
    }

    pub fn attach_media_to_layer(&mut self, scene_idx: usize, layer_idx: usize, uri: &str) -> Result<(), String> {
        let kind = {
            let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
            let layer = scene.layers.get(layer_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
            layer.kind
        };
        let target_node = self.find_layer_node_mut(scene_idx, layer_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
        match kind {
            LayerKind::Gambar => {
                target_node.set_attr("fillType", "media");
                target_node.set_attr("fillImage", uri);
            }
            LayerKind::Video => {
                target_node.set_attr("fillType", "media");
                target_node.set_attr("fillVideo", uri);
            }
            LayerKind::Audio => {
                target_node.set_attr("src", uri);
            }
            _ => return Err("Jenis layer tidak mendukung pemasangan media".to_string()),
        }
        Ok(())
    }

    pub fn add_layer(&mut self, scene_idx: usize, kind: LayerKind, name: Option<&str>) -> Result<usize, String> {
        let (w, h, fps, dur) = {
            let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
            (scene.width, scene.height, scene.fps, scene.duration_ms)
        };
        let cx = w as f64 / 2.0;
        let cy = h as f64 / 2.0;
        let id = generate_unique_id();
        let label = name.map(|s| s.to_string()).unwrap_or_else(|| match kind {
            LayerKind::Gambar => "Gambar Baru".to_string(),
            LayerKind::Video => "Video Baru".to_string(),
            LayerKind::Bentuk => "Bentuk Baru".to_string(),
            LayerKind::Teks => "Teks".to_string(),
            LayerKind::Audio => "Audio Baru".to_string(),
            LayerKind::ObjekNull => "Objek Null".to_string(),
            LayerKind::Kamera => "Kamera".to_string(),
            LayerKind::Grup => "Grup Kosong".to_string(),
            LayerKind::GambarVektor => "Gambar Vektor".to_string(),
        });

        let node = match kind {
            LayerKind::Gambar => XmlNode {
                tag: "shape".to_string(),
                attributes: vec![
                    ("id".to_string(), id.clone()),
                    ("label".to_string(), label.clone()),
                    ("startTime".to_string(), "0".to_string()),
                    ("endTime".to_string(), dur.to_string()),
                    ("fillType".to_string(), "media".to_string()),
                    ("fillImage".to_string(), String::new()),
                    ("mediaFillMode".to_string(), "fill".to_string()),
                    ("s".to_string(), ".rect".to_string()),
                ],
                children: vec![
                    XmlNode {
                        tag: "property".to_string(),
                        attributes: vec![
                            ("name".to_string(), "size".to_string()),
                            ("type".to_string(), "vec2".to_string()),
                            ("value".to_string(), "480.000000,480.000000".to_string()),
                        ],
                        children: Vec::new(),
                        text: String::new(),
                    },
                    make_transform_node(cx, cy, 0.0),
                ],
                text: String::new(),
            },
            LayerKind::Video => XmlNode {
                tag: "shape".to_string(),
                attributes: vec![
                    ("id".to_string(), id.clone()),
                    ("label".to_string(), label.clone()),
                    ("startTime".to_string(), "0".to_string()),
                    ("endTime".to_string(), dur.to_string()),
                    ("fillType".to_string(), "media".to_string()),
                    ("fillVideo".to_string(), String::new()),
                    ("mediaFillMode".to_string(), "fit".to_string()),
                    ("s".to_string(), ".rect".to_string()),
                ],
                children: vec![
                    XmlNode {
                        tag: "property".to_string(),
                        attributes: vec![
                            ("name".to_string(), "size".to_string()),
                            ("type".to_string(), "vec2".to_string()),
                            ("value".to_string(), "640.000000,360.000000".to_string()),
                        ],
                        children: Vec::new(),
                        text: String::new(),
                    },
                    make_transform_node(cx, cy, 0.0),
                ],
                text: String::new(),
            },
            LayerKind::Bentuk => XmlNode {
                tag: "shape".to_string(),
                attributes: vec![
                    ("id".to_string(), id.clone()),
                    ("label".to_string(), label.clone()),
                    ("startTime".to_string(), "0".to_string()),
                    ("endTime".to_string(), dur.to_string()),
                    ("fillType".to_string(), "color".to_string()),
                    ("s".to_string(), ".rect".to_string()),
                ],
                children: vec![
                    XmlNode {
                        tag: "property".to_string(),
                        attributes: vec![
                            ("name".to_string(), "size".to_string()),
                            ("type".to_string(), "vec2".to_string()),
                            ("value".to_string(), "480.000000,480.000000".to_string()),
                        ],
                        children: Vec::new(),
                        text: String::new(),
                    },
                    XmlNode {
                        tag: "fillColor".to_string(),
                        attributes: vec![("value".to_string(), "#ff3366ff".to_string())],
                        children: Vec::new(),
                        text: String::new(),
                    },
                    make_transform_node(cx, cy, 0.0),
                ],
                text: String::new(),
            },
            LayerKind::Teks => XmlNode {
                tag: "text".to_string(),
                attributes: vec![
                    ("id".to_string(), id.clone()),
                    ("label".to_string(), label.clone()),
                    ("startTime".to_string(), "0".to_string()),
                    ("endTime".to_string(), dur.to_string()),
                    ("size".to_string(), "86.000000".to_string()),
                    ("align".to_string(), "center".to_string()),
                ],
                children: vec![
                    XmlNode {
                        tag: "content".to_string(),
                        attributes: Vec::new(),
                        children: Vec::new(),
                        text: "Teks Baru".to_string(),
                    },
                    XmlNode {
                        tag: "fillColor".to_string(),
                        attributes: vec![("value".to_string(), "#ffffffff".to_string())],
                        children: Vec::new(),
                        text: String::new(),
                    },
                    make_transform_node(cx, cy, 0.0),
                ],
                text: String::new(),
            },
            LayerKind::Audio => XmlNode {
                tag: "audio".to_string(),
                attributes: vec![
                    ("id".to_string(), id.clone()),
                    ("label".to_string(), label.clone()),
                    ("startTime".to_string(), "0".to_string()),
                    ("endTime".to_string(), dur.to_string()),
                    ("src".to_string(), String::new()),
                    ("outTime".to_string(), dur.to_string()),
                    ("mediaFillMode".to_string(), "fill".to_string()),
                ],
                children: Vec::new(),
                text: String::new(),
            },
            LayerKind::ObjekNull => XmlNode {
                tag: "nullobj".to_string(),
                attributes: vec![
                    ("id".to_string(), id.clone()),
                    ("label".to_string(), label.clone()),
                    ("startTime".to_string(), "0".to_string()),
                    ("endTime".to_string(), dur.to_string()),
                ],
                children: vec![make_transform_node(cx, cy, 0.0)],
                text: String::new(),
            },
            LayerKind::Kamera => XmlNode {
                tag: "camera".to_string(),
                attributes: vec![
                    ("id".to_string(), id.clone()),
                    ("label".to_string(), label.clone()),
                    ("type".to_string(), "perspective".to_string()),
                    ("startTime".to_string(), "0".to_string()),
                    ("endTime".to_string(), dur.to_string()),
                ],
                children: vec![
                    XmlNode {
                        tag: "fov".to_string(),
                        attributes: vec![("value".to_string(), "60".to_string())],
                        children: Vec::new(),
                        text: String::new(),
                    },
                    make_transform_node(cx, cy, 500.0),
                ],
                text: String::new(),
            },
            LayerKind::Grup => {
                let inner_sc = XmlNode {
                    tag: "scene".to_string(),
                    attributes: vec![
                        ("title".to_string(), label.clone()),
                        ("width".to_string(), w.to_string()),
                        ("height".to_string(), h.to_string()),
                        ("exportWidth".to_string(), w.to_string()),
                        ("exportHeight".to_string(), h.to_string()),
                        ("precompose".to_string(), "dynamicResolution".to_string()),
                        ("bgcolor".to_string(), "#ff000000".to_string()),
                        ("totalTime".to_string(), dur.to_string()),
                        ("fps".to_string(), fps.to_string()),
                    ],
                    children: Vec::new(),
                    text: String::new(),
                };
                XmlNode {
                    tag: "embedScene".to_string(),
                    attributes: vec![
                        ("id".to_string(), id.clone()),
                        ("label".to_string(), label.clone()),
                        ("startTime".to_string(), "0".to_string()),
                        ("endTime".to_string(), dur.to_string()),
                    ],
                    children: vec![make_transform_node(cx, cy, 0.0), inner_sc],
                    text: String::new(),
                }
            }
            LayerKind::GambarVektor => XmlNode {
                tag: "drawing".to_string(),
                attributes: vec![
                    ("id".to_string(), id.clone()),
                    ("label".to_string(), label.clone()),
                    ("startTime".to_string(), "0".to_string()),
                    ("endTime".to_string(), dur.to_string()),
                ],
                children: vec![make_transform_node(cx, cy, 0.0)],
                text: String::new(),
            },
        };

        let new_layer = extract_layer(&node, &label);
        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        scene.layers.push(new_layer);
        let new_idx = scene.layers.len() - 1;

        if kind == LayerKind::Grup {
            self.scenes.push(Scene {
                name: label,
                width: w,
                height: h,
                fps,
                duration_ms: dur,
                layers: Vec::new(),
                bookmarks: Vec::new(),
            });
        }

        let scene_node = self.get_scene_node_mut(scene_idx).ok_or_else(|| "Node scene tidak ditemukan".to_string())?;
        scene_node.children.push(node);

        Ok(new_idx)
    }

    pub fn add_shape_layer(&mut self, scene_idx: usize, shape_key: &str, label: &str) -> Result<usize, String> {
        let (w, h, _fps, dur) = {
            let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
            (scene.width, scene.height, scene.fps, scene.duration_ms)
        };
        let cx = w as f64 / 2.0;
        let cy = h as f64 / 2.0;
        let id = generate_unique_id();
        let node = XmlNode {
            tag: "shape".to_string(),
            attributes: vec![
                ("id".to_string(), id),
                ("label".to_string(), label.to_string()),
                ("startTime".to_string(), "0".to_string()),
                ("endTime".to_string(), dur.to_string()),
                ("fillType".to_string(), "color".to_string()),
                ("s".to_string(), shape_key.to_string()),
            ],
            children: vec![
                XmlNode {
                    tag: "property".to_string(),
                    attributes: vec![
                        ("name".to_string(), "size".to_string()),
                        ("type".to_string(), "vec2".to_string()),
                        ("value".to_string(), "480.000000,480.000000".to_string()),
                    ],
                    children: Vec::new(),
                    text: String::new(),
                },
                XmlNode {
                    tag: "fillColor".to_string(),
                    attributes: vec![("value".to_string(), "#ff3366ff".to_string())],
                    children: Vec::new(),
                    text: String::new(),
                },
                make_transform_node(cx, cy, 0.0),
            ],
            text: String::new(),
        };

        let new_layer = extract_layer(&node, label);
        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        scene.layers.push(new_layer);
        let new_idx = scene.layers.len() - 1;

        let scene_node = self.get_scene_node_mut(scene_idx).ok_or_else(|| "Node scene tidak ditemukan".to_string())?;
        scene_node.children.push(node);

        Ok(new_idx)
    }

    pub fn duplicate_layer(&mut self, scene_idx: usize, layer_idx: usize) -> Result<usize, String> {
        let (orig_layer, orig_node) = {
            let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
            let layer = scene.layers.get(layer_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?.clone();
            let node = self.find_layer_node(scene_idx, layer_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?.clone();
            (layer, node)
        };
        let new_id = generate_unique_id();
        let mut new_layer = orig_layer.clone();
        new_layer.name = format!("{} Copy", orig_layer.name);
        let mut new_node = orig_node;
        new_node.set_attr("id", &new_id);
        new_node.set_attr("label", &new_layer.name);

        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        scene.layers.insert(layer_idx + 1, new_layer);

        let scene_node = self.get_scene_node_mut(scene_idx).ok_or_else(|| "Node scene tidak ditemukan".to_string())?;
        let mut counter = 0;
        let mut insert_pos = scene_node.children.len();
        for (i, c) in scene_node.children.iter().enumerate() {
            if LAYER_TAGS.contains(&c.tag.as_str()) {
                if counter == layer_idx {
                    insert_pos = i + 1;
                    break;
                }
                counter += 1;
            }
        }
        scene_node.children.insert(insert_pos, new_node);
        Ok(layer_idx + 1)
    }

    pub fn delete_layer(&mut self, scene_idx: usize, layer_idx: usize) -> Result<(), String> {
        let is_group = {
            let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
            if layer_idx >= scene.layers.len() {
                return Err(format!("Layer {} tidak ditemukan", layer_idx));
            }
            scene.layers[layer_idx].kind == LayerKind::Grup
        };

        if is_group {
            if let Some(sub_idx) = self.find_group_scene_idx(scene_idx, layer_idx) {
                if sub_idx < self.scenes.len() {
                    self.scenes.remove(sub_idx);
                }
            }
        }

        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        scene.layers.remove(layer_idx);

        let scene_node = self.get_scene_node_mut(scene_idx).ok_or_else(|| "Node scene tidak ditemukan".to_string())?;
        let mut counter = 0;
        let mut remove_pos = None;
        for (i, c) in scene_node.children.iter().enumerate() {
            if LAYER_TAGS.contains(&c.tag.as_str()) {
                if counter == layer_idx {
                    remove_pos = Some(i);
                    break;
                }
                counter += 1;
            }
        }
        if let Some(pos) = remove_pos {
            scene_node.children.remove(pos);
        }
        Ok(())
    }

    pub fn delete_layers(&mut self, scene_idx: usize, indices: &[usize]) -> Result<(), String> {
        let mut sorted = indices.to_vec();
        sorted.sort_unstable();
        sorted.dedup();
        for &idx in sorted.iter().rev() {
            self.delete_layer(scene_idx, idx)?;
        }
        Ok(())
    }

    pub fn rename_layer(&mut self, scene_idx: usize, layer_idx: usize, new_name: &str) -> Result<(), String> {
        let trimmed = new_name.trim();
        if trimmed.is_empty() {
            return Err("Nama layer tidak boleh kosong".to_string());
        }
        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        let layer = scene.layers.get_mut(layer_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        layer.name = trimmed.to_string();
        let node = self.find_layer_node_mut(scene_idx, layer_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
        node.set_attr("label", trimmed);
        Ok(())
    }

    pub fn copy_layer(&self, scene_idx: usize, layer_idx: usize) -> Result<LayerClipboard, String> {
        let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        let layer = scene.layers.get(layer_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?.clone();
        let xml_node = self.find_layer_node(scene_idx, layer_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?.clone();
        Ok(LayerClipboard { layer, xml_node })
    }

    pub fn paste_layer(&mut self, scene_idx: usize, clip: &LayerClipboard, offset_ms: i64) -> Result<usize, String> {
        let dur = (clip.layer.end_ms - clip.layer.start_ms).max(100);
        let new_start = (clip.layer.start_ms + offset_ms).max(0);
        let new_end = new_start + dur;
        let new_id = generate_unique_id();

        let mut new_layer = clip.layer.clone();
        new_layer.start_ms = new_start;
        new_layer.end_ms = new_end;
        new_layer.name = format!("{} Copy", clip.layer.name);

        let mut new_node = clip.xml_node.clone();
        new_node.set_attr("id", &new_id);
        new_node.set_attr("label", &new_layer.name);
        new_node.set_attr("startTime", &new_start.to_string());
        new_node.set_attr("endTime", &new_end.to_string());

        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        scene.layers.push(new_layer);
        let new_idx = scene.layers.len() - 1;

        let scene_node = self.get_scene_node_mut(scene_idx).ok_or_else(|| "Node scene tidak ditemukan".to_string())?;
        scene_node.children.push(new_node);

        Ok(new_idx)
    }

    pub fn copy_style(&self, scene_idx: usize, layer_idx: usize) -> Result<StyleClipboard, String> {
        let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        let layer = scene.layers.get(layer_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let node = self.find_layer_node(scene_idx, layer_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
        let fill_type = node.attr("fillType").map(|s| s.to_string());
        Ok(StyleClipboard {
            fill_color: layer.fill_color.clone(),
            fill_type,
            blend_mode: layer.blend_mode,
            effects: layer.effects.clone(),
            scale: layer.transform.scale.clone(),
            rotation: layer.transform.rotation.clone(),
            opacity: layer.transform.opacity.clone(),
            size: layer.size,
        })
    }

    pub fn paste_style(&mut self, scene_idx: usize, target_indices: &[usize], style: &StyleClipboard) -> Result<(), String> {
        if target_indices.is_empty() {
            return Err("Pilih layer tujuan terlebih dahulu".to_string());
        }
        for &t_idx in target_indices {
            let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
            let layer = scene.layers.get_mut(t_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", t_idx))?;
            if let Some(fc) = &style.fill_color {
                layer.fill_color = Some(fc.clone());
            }
            layer.blend_mode = style.blend_mode;
            layer.effects = style.effects.clone();
            layer.transform.scale = style.scale.clone();
            layer.transform.rotation = style.rotation.clone();
            layer.transform.opacity = style.opacity.clone();
            if style.size.is_some() {
                layer.size = style.size;
            }

            let node = self.find_layer_node_mut(scene_idx, t_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
            if let Some(fc) = &style.fill_color {
                node.set_attr("fillColor", fc);
            }
            if let Some(ft) = &style.fill_type {
                node.set_attr("fillType", ft);
            }
            node.set_attr("blending", style.blend_mode.to_xml_str());
        }
        Ok(())
    }

    pub fn group_layers(&mut self, scene_idx: usize, indices: &[usize], group_name: &str) -> Result<usize, String> {
        if indices.is_empty() {
            return Err("Pilih minimal satu layer untuk digabungkan ke grup".to_string());
        }
        let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        for &i in indices {
            if i >= scene.layers.len() {
                return Err(format!("Indeks layer {} di luar rentang", i));
            }
        }
        let mut sorted = indices.to_vec();
        sorted.sort_unstable();
        sorted.dedup();

        let first_idx = sorted[0];
        let min_start = sorted.iter().map(|&i| scene.layers[i].start_ms).min().unwrap_or(0);
        let max_end = sorted.iter().map(|&i| scene.layers[i].end_ms).max().unwrap_or(min_start + 100);
        let group_dur = (max_end - min_start).max(100);
        let group_id = generate_unique_id();
        let g_name = if group_name.trim().is_empty() { "Grup" } else { group_name.trim() };

        let mut child_nodes = Vec::new();
        let mut child_layers = Vec::new();
        for &i in &sorted {
            let mut l = scene.layers[i].clone();
            let mut n = self.find_layer_node(scene_idx, i).ok_or_else(|| "Node anak tidak ditemukan".to_string())?.clone();
            let rel_start = (l.start_ms - min_start).max(0);
            let rel_end = (l.end_ms - min_start).max(rel_start + 50);
            l.start_ms = rel_start;
            l.end_ms = rel_end;
            n.set_attr("startTime", &rel_start.to_string());
            n.set_attr("endTime", &rel_end.to_string());
            child_layers.push(l);
            child_nodes.push(n);
        }

        let inner_scene_node = XmlNode {
            tag: "scene".to_string(),
            attributes: vec![
                ("title".to_string(), g_name.to_string()),
                ("width".to_string(), scene.width.to_string()),
                ("height".to_string(), scene.height.to_string()),
                ("exportWidth".to_string(), scene.width.to_string()),
                ("exportHeight".to_string(), scene.height.to_string()),
                ("precompose".to_string(), "dynamicResolution".to_string()),
                ("bgcolor".to_string(), "#ff000000".to_string()),
                ("totalTime".to_string(), group_dur.to_string()),
                ("fps".to_string(), scene.fps.to_string()),
            ],
            children: child_nodes,
            text: String::new(),
        };

        let center_x = scene.width as f64 / 2.0;
        let center_y = scene.height as f64 / 2.0;
        let transform_node = XmlNode {
            tag: "transform".to_string(),
            attributes: Vec::new(),
            children: vec![
                XmlNode {
                    tag: "location".to_string(),
                    attributes: vec![("value".to_string(), format!("{:.6},{:.6},0.000000", center_x, center_y))],
                    children: Vec::new(),
                    text: String::new(),
                },
                XmlNode {
                    tag: "scale".to_string(),
                    attributes: vec![("value".to_string(), "1.000000,1.000000".to_string())],
                    children: Vec::new(),
                    text: String::new(),
                },
                XmlNode {
                    tag: "rotation".to_string(),
                    attributes: vec![("value".to_string(), "0.000000".to_string())],
                    children: Vec::new(),
                    text: String::new(),
                },
            ],
            text: String::new(),
        };

        let group_node = XmlNode {
            tag: "embedScene".to_string(),
            attributes: vec![
                ("id".to_string(), group_id),
                ("label".to_string(), g_name.to_string()),
                ("startTime".to_string(), min_start.to_string()),
                ("endTime".to_string(), max_end.to_string()),
            ],
            children: vec![transform_node, inner_scene_node],
            text: String::new(),
        };

        let group_layer = Layer {
            kind: LayerKind::Grup,
            name: g_name.to_string(),
            start_ms: min_start,
            end_ms: max_end,
            effects: Vec::new(),
            keyframes: Vec::new(),
            blend_mode: BlendMode::Normal,
            transform: LayerTransform {
                location: KeyableChannel { value: vec![center_x, center_y, 0.0], kfs: Vec::new() },
                scale: KeyableChannel { value: vec![1.0, 1.0], kfs: Vec::new() },
                rotation: KeyableChannel { value: vec![0.0], kfs: Vec::new() },
                opacity: KeyableChannel { value: vec![1.0], kfs: Vec::new() },
                pivot: KeyableChannel { value: vec![0.0, 0.0], kfs: Vec::new() },
                skew: KeyableChannel { value: vec![0.0, 0.0], kfs: Vec::new() },
            },
            fill_color: None,
            size: None,
            text_content: String::new(),
            muted: false,
        };

        let new_subscene = Scene {
            name: g_name.to_string(),
            width: scene.width,
            height: scene.height,
            fps: scene.fps,
            duration_ms: group_dur,
            layers: child_layers,
            bookmarks: Vec::new(),
        };
        self.scenes.push(new_subscene);

        for &i in sorted.iter().skip(1).rev() {
            self.delete_layer(scene_idx, i)?;
        }

        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        scene.layers[first_idx] = group_layer;

        let scene_node = self.get_scene_node_mut(scene_idx).ok_or_else(|| "Node scene tidak ditemukan".to_string())?;
        let mut counter = 0;
        let mut target_xml_idx = None;
        for (i, c) in scene_node.children.iter().enumerate() {
            if LAYER_TAGS.contains(&c.tag.as_str()) {
                if counter == first_idx {
                    target_xml_idx = Some(i);
                    break;
                }
                counter += 1;
            }
        }
        if let Some(t_idx) = target_xml_idx {
            scene_node.children[t_idx] = group_node;
        }

        Ok(first_idx)
    }

    pub fn ungroup_layer(&mut self, scene_idx: usize, group_idx: usize) -> Result<Vec<usize>, String> {
        let (g_start, sub_idx) = {
            let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
            let layer = scene.layers.get(group_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", group_idx))?;
            if layer.kind != LayerKind::Grup {
                return Err("Layer yang dipilih bukan grup".to_string());
            }
            let sub_idx = self.find_group_scene_idx(scene_idx, group_idx).ok_or_else(|| "Subscene grup tidak ditemukan".to_string())?;
            (layer.start_ms, sub_idx)
        };

        let sub_scene = self.scenes.remove(sub_idx);
        let mut unpacked_layers = Vec::new();
        for mut l in sub_scene.layers {
            l.start_ms += g_start;
            l.end_ms += g_start;
            unpacked_layers.push(l);
        }

        let g_node = self.find_layer_node(scene_idx, group_idx).ok_or_else(|| "Node grup tidak ditemukan".to_string())?.clone();
        let inner_scene = g_node.children.iter().find(|c| c.tag == "scene").ok_or_else(|| "Scene dalam grup tidak ditemukan".to_string())?;
        let mut unpacked_nodes = Vec::new();
        for mut c in inner_scene.children.clone() {
            if LAYER_TAGS.contains(&c.tag.as_str()) {
                let st = c.attr("startTime").and_then(|v| v.parse::<i64>().ok()).unwrap_or(0) + g_start;
                let et = c.attr("endTime").and_then(|v| v.parse::<i64>().ok()).unwrap_or(0) + g_start;
                c.set_attr("startTime", &st.to_string());
                c.set_attr("endTime", &et.to_string());
                unpacked_nodes.push(c);
            }
        }

        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        scene.layers.remove(group_idx);
        let mut result_indices = Vec::new();
        for (i, l) in unpacked_layers.into_iter().enumerate() {
            let insert_idx = group_idx + i;
            scene.layers.insert(insert_idx, l);
            result_indices.push(insert_idx);
        }

        let scene_node = self.get_scene_node_mut(scene_idx).ok_or_else(|| "Node scene tidak ditemukan".to_string())?;
        let mut counter = 0;
        let mut target_xml_idx = None;
        for (i, c) in scene_node.children.iter().enumerate() {
            if LAYER_TAGS.contains(&c.tag.as_str()) {
                if counter == group_idx {
                    target_xml_idx = Some(i);
                    break;
                }
                counter += 1;
            }
        }
        if let Some(t_idx) = target_xml_idx {
            scene_node.children.remove(t_idx);
            for (i, n) in unpacked_nodes.into_iter().enumerate() {
                scene_node.children.insert(t_idx + i, n);
            }
        }

        Ok(result_indices)
    }

    pub fn set_parent(&mut self, scene_idx: usize, child_idx: usize, parent_name: Option<&str>) -> Result<(), String> {
        let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        let child_layer = scene.layers.get(child_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", child_idx))?;
        let child_name = child_layer.name.clone();

        if let Some(p_name) = parent_name {
            if p_name.trim().is_empty() {
                let node = self.find_layer_node_mut(scene_idx, child_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
                node.remove_attr("parent");
                return Ok(());
            }

            if p_name == child_name {
                return Err("Layer tidak bisa menjadi parent bagi dirinya sendiri".to_string());
            }

            let mut curr = p_name.to_string();
            let mut visited = HashSet::new();
            visited.insert(child_name.clone());

            while !curr.is_empty() {
                if visited.contains(&curr) {
                    return Err("Terdeteksi siklus parenting (circular dependency)".to_string());
                }
                visited.insert(curr.clone());

                let mut next_parent = None;
                for i in 0..scene.layers.len() {
                    if scene.layers[i].name == curr {
                        if let Some(p) = self.get_layer_parent(scene_idx, i) {
                            next_parent = Some(p);
                        }
                        break;
                    }
                }
                if let Some(np) = next_parent {
                    curr = np;
                } else {
                    break;
                }
            }

            let node = self.find_layer_node_mut(scene_idx, child_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
            node.set_attr("parent", p_name);
        } else {
            let node = self.find_layer_node_mut(scene_idx, child_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
            node.remove_attr("parent");
        }
        Ok(())
    }

    pub fn get_layer_parent(&self, scene_idx: usize, layer_idx: usize) -> Option<String> {
        let node = self.find_layer_node(scene_idx, layer_idx)?;
        node.attr("parent").map(|s| s.to_string())
    }

    pub fn toggle_mute(&mut self, scene_idx: usize, layer_idx: usize) -> Result<bool, String> {
        let scene = self.scenes.get_mut(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
        let layer = scene.layers.get_mut(layer_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        if layer.kind != LayerKind::Audio && layer.kind != LayerKind::Video {
            return Err("Layer ini tidak memiliki audio".to_string());
        }
        layer.muted = !layer.muted;
        let is_muted = layer.muted;
        let node = self.find_layer_node_mut(scene_idx, layer_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
        if is_muted {
            if !node.children.iter().any(|c| c.tag == "gain") {
                node.children.push(XmlNode {
                    tag: "gain".to_string(),
                    attributes: vec![("value".to_string(), "0.000000".to_string())],
                    children: Vec::new(),
                    text: String::new(),
                });
            } else {
                for c in &mut node.children {
                    if c.tag == "gain" {
                        c.set_attr("value", "0.000000");
                    }
                }
            }
        } else {
            node.children.retain(|c| !(c.tag == "gain" && c.attr("value") == Some("0.000000")));
            node.remove_attr("hidden");
        }
        Ok(is_muted)
    }

    pub fn set_mute(&mut self, scene_idx: usize, layer_idx: usize, mute: bool) -> Result<(), String> {
        let cur = self.scenes.get(scene_idx).and_then(|s| s.layers.get(layer_idx)).map(|l| l.muted).unwrap_or(false);
        if cur != mute {
            self.toggle_mute(scene_idx, layer_idx)?;
        }
        Ok(())
    }

    pub fn get_layer_xml(&self, scene_idx: usize, layer_idx: usize) -> Result<String, String> {
        let node = self.find_layer_node(scene_idx, layer_idx)
            .ok_or_else(|| format!("Node XML untuk layer {} tidak ditemukan", layer_idx))?;
        Ok(serialize_node_to_xml(node, 0))
    }
}

pub fn generate_unique_id() -> String {
    use std::sync::atomic::{AtomicU64, Ordering};
    static COUNTER: AtomicU64 = AtomicU64::new(2999480000);
    let val = COUNTER.fetch_add(1, Ordering::SeqCst);
    val.to_string()
}

pub fn make_transform_node(cx: f64, cy: f64, cz: f64) -> XmlNode {
    XmlNode {
        tag: "transform".to_string(),
        attributes: Vec::new(),
        children: vec![
            XmlNode {
                tag: "location".to_string(),
                attributes: vec![("value".to_string(), format!("{:.6},{:.6},{:.6}", cx, cy, cz))],
                children: Vec::new(),
                text: String::new(),
            },
            XmlNode {
                tag: "scale".to_string(),
                attributes: vec![("value".to_string(), "1.000000,1.000000".to_string())],
                children: Vec::new(),
                text: String::new(),
            },
            XmlNode {
                tag: "rotation".to_string(),
                attributes: vec![("value".to_string(), "0.000000".to_string())],
                children: Vec::new(),
                text: String::new(),
            },
        ],
        text: String::new(),
    }
}

pub fn classify_media_file(filename: &str) -> Option<(&'static str, &'static str)> {
    let lower = filename.to_lowercase();
    if lower.ends_with(".jpg") || lower.ends_with(".jpeg") {
        Some(("image/jpeg", "Gambar"))
    } else if lower.ends_with(".png") {
        Some(("image/png", "Gambar"))
    } else if lower.ends_with(".webp") {
        Some(("image/webp", "Gambar"))
    } else if lower.ends_with(".gif") {
        Some(("image/gif", "Gambar"))
    } else if lower.ends_with(".bmp") {
        Some(("image/bmp", "Gambar"))
    } else if lower.ends_with(".mp4") {
        Some(("video/mp4", "Video"))
    } else if lower.ends_with(".mov") {
        Some(("video/quicktime", "Video"))
    } else if lower.ends_with(".mkv") {
        Some(("video/x-matroska", "Video"))
    } else if lower.ends_with(".webm") {
        Some(("video/webm", "Video"))
    } else if lower.ends_with(".avi") {
        Some(("video/x-msvideo", "Video"))
    } else if lower.ends_with(".mp3") {
        Some(("audio/mpeg", "Audio"))
    } else if lower.ends_with(".wav") {
        Some(("audio/wav", "Audio"))
    } else if lower.ends_with(".m4a") {
        Some(("audio/mp4", "Audio"))
    } else if lower.ends_with(".aac") {
        Some(("audio/aac", "Audio"))
    } else if lower.ends_with(".ogg") {
        Some(("audio/ogg", "Audio"))
    } else if lower.ends_with(".flac") {
        Some(("audio/flac", "Audio"))
    } else {
        None
    }
}

pub fn import_media_file(project: &mut Project, path: &std::path::Path) -> Result<MediaItem, String> {
    let filename = path
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| "Nama berkas tidak valid".to_string())?;
    let (mime, _kind_label) = classify_media_file(filename)
        .ok_or_else(|| format!("Ekstensi berkas '{}' tidak didukung", filename))?;
    let uri = format!("am:user:{}:{}", generate_unique_id(), filename);
    let item = MediaItem {
        uri,
        media_type: mime.to_string(),
        filename: filename.to_string(),
        title: filename.to_string(),
        duration_ms: 0,
        width: 0,
        height: 0,
        orientation: 0,
    };
    project.add_media(item.clone())?;
    Ok(item)
}

fn remap_channel_kfs(
    channel: &mut KeyableChannel,
    old_start: i64,
    old_end: i64,
    new_start: i64,
    new_end: i64,
    is_first_half: bool,
) {
    let old_dur = (old_end - old_start).max(1) as f64;
    let new_dur = (new_end - new_start).max(1) as f64;
    channel.kfs.retain_mut(|kf| {
        let abs_t = old_start as f64 + kf.t * old_dur;
        if is_first_half {
            if abs_t <= new_end as f64 + 1.0 {
                kf.t = ((abs_t - new_start as f64) / new_dur).clamp(0.0, 1.0);
                true
            } else {
                false
            }
        } else {
            if abs_t >= new_start as f64 - 1.0 {
                kf.t = ((abs_t - new_start as f64) / new_dur).clamp(0.0, 1.0);
                true
            } else {
                false
            }
        }
    });
}

fn filter_xml_kfs(node: &mut XmlNode, threshold_sec: f64, keep_before: bool) {
    if node.tag == "location"
        || node.tag == "scale"
        || node.tag == "rotation"
        || node.tag == "opacity"
        || node.tag == "property"
        || node.tag == "gain"
    {
        node.children.retain(|c| {
            if c.tag == "kf" {
                if let Some(t_val) = c.attr("t").and_then(|v| v.parse::<f64>().ok()) {
                    if keep_before {
                        t_val <= threshold_sec + 0.001
                    } else {
                        t_val >= threshold_sec - 0.001
                    }
                } else {
                    true
                }
            } else {
                true
            }
        });
    }
    for child in &mut node.children {
        filter_xml_kfs(child, threshold_sec, keep_before);
    }
}

fn add_xml_kf(layer_node: &mut XmlNode, channel_tag: &str, t_sec: f64, val_str: &str) {
    let t_node = ensure_child_mut(layer_node, "transform");
    let ch_node = ensure_child_mut(t_node, channel_tag);
    let t_str = format!("{:.6}", t_sec);
    if let Some(existing) = ch_node.children.iter_mut().find(|c| {
        c.tag == "kf"
            && c.attr("t")
                .and_then(|v| v.parse::<f64>().ok())
                .map(|t| (t - t_sec).abs() < 0.005)
                .unwrap_or(false)
    }) {
        existing.set_attr("v", val_str);
    } else {
        ch_node.children.push(XmlNode {
            tag: "kf".to_string(),
            attributes: vec![
                ("t".to_string(), t_str),
                ("v".to_string(), val_str.to_string()),
            ],
            children: Vec::new(),
            text: String::new(),
        });
        ch_node.children.sort_by(|a, b| {
            let ta = a.attr("t").and_then(|v| v.parse::<f64>().ok()).unwrap_or(0.0);
            let tb = b.attr("t").and_then(|v| v.parse::<f64>().ok()).unwrap_or(0.0);
            ta.partial_cmp(&tb).unwrap_or(std::cmp::Ordering::Equal)
        });
    }
}

fn del_xml_kf(layer_node: &mut XmlNode, channel_tag: &str, t_sec: f64) -> bool {
    let mut removed = false;
    if let Some(t_node) = layer_node.children.iter_mut().find(|c| c.tag == "transform") {
        if let Some(ch_node) = t_node.children.iter_mut().find(|c| c.tag == channel_tag) {
            let orig_len = ch_node.children.len();
            ch_node.children.retain(|c| {
                if c.tag == "kf" {
                    if let Some(t_val) = c.attr("t").and_then(|v| v.parse::<f64>().ok()) {
                        (t_val - t_sec).abs() >= 0.005
                    } else {
                        true
                    }
                } else {
                    true
                }
            });
            removed = ch_node.children.len() < orig_len;
        }
    }
    removed
}

const LAYER_TAGS: [&str; 8] = [
    "shape",
    "embedScene",
    "group",
    "text",
    "nullobj",
    "camera",
    "audio",
    "drawing",
];

fn find_layer_node_mut(root: &mut XmlNode, layer_idx: usize) -> Option<&mut XmlNode> {
    root.children
        .iter_mut()
        .filter(|c| LAYER_TAGS.contains(&c.tag.as_str()))
        .nth(layer_idx)
}

fn ensure_child_mut<'a>(node: &'a mut XmlNode, tag: &str) -> &'a mut XmlNode {
    let pos = if let Some(idx) = node.children.iter().position(|c| c.tag == tag) {
        idx
    } else {
        node.children.push(XmlNode {
            tag: tag.to_string(),
            attributes: Vec::new(),
            children: Vec::new(),
            text: String::new(),
        });
        node.children.len() - 1
    };
    &mut node.children[pos]
}
