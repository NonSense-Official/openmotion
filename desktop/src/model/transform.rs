use crate::eval::Easing;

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

