use crate::xml::node::XmlNode;
use crate::model::*;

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


pub(crate) fn remap_channel_kfs(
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

pub(crate) fn filter_xml_kfs(node: &mut XmlNode, threshold_sec: f64, keep_before: bool) {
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

pub(crate) fn add_xml_kf(layer_node: &mut XmlNode, channel_tag: &str, t_sec: f64, val_str: &str) {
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

pub(crate) fn del_xml_kf(layer_node: &mut XmlNode, channel_tag: &str, t_sec: f64) -> bool {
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

pub(crate) const LAYER_TAGS: [&str; 8] = [
    "shape",
    "embedScene",
    "group",
    "text",
    "nullobj",
    "camera",
    "audio",
    "drawing",
];

pub(crate) fn find_layer_node_mut(root: &mut XmlNode, layer_idx: usize) -> Option<&mut XmlNode> {
    root.children
        .iter_mut()
        .filter(|c| LAYER_TAGS.contains(&c.tag.as_str()))
        .nth(layer_idx)
}

pub(crate) fn ensure_child_mut<'a>(node: &'a mut XmlNode, tag: &str) -> &'a mut XmlNode {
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

