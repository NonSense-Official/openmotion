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
pub struct UnrecognizedItem {
    pub kind: String,
    pub name: String,
    pub location: String,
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

