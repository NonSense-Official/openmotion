use std::collections::HashSet;
use crate::model::*;
use crate::xml::node::XmlNode;
use crate::ops::xml_edit::*;

impl Project {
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


}
