use crate::model::*;
use crate::xml::node::XmlNode;
use crate::xml::serialize::serialize_node_to_xml;
use crate::xml::parse::extract_layer;
use crate::ops::xml_edit::*;

impl Project {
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
