use std::collections::{HashMap, HashSet};
use crate::model::*;
use crate::xml::node::XmlNode;
use crate::xml::parse_node::parse_xml_to_node;
use crate::eval::*;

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

pub(crate) fn extract_layer(node: &XmlNode, scene_title: &str) -> Layer {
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



impl Project {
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


}
