use crate::model::*;
use crate::ops::xml_edit::*;

impl Project {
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


}
