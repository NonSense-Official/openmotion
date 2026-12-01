use crate::model::*;
use crate::ops::xml_edit::*;

impl Project {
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


}
