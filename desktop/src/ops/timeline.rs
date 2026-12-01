use crate::model::*;
use crate::eval::Easing;
use crate::xml::node::XmlNode;
use crate::ops::xml_edit::*;

impl Project {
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

    }
