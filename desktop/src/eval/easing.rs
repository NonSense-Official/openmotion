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

