use std::collections::HashMap;
use crate::model::*;
use crate::xml::node::XmlNode;
use crate::ops::xml_edit::*;

impl Project {
    pub fn set_layer_transform_location(&mut self, layer_idx: usize, x: f64, y: f64, z: f64) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.transform.location.value = vec![x, y, z];
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            let t_node = ensure_child_mut(layer_node, "transform");
            let loc_node = ensure_child_mut(t_node, "location");
            loc_node.set_attr("value", &format!("{:.6},{:.6},{:.6}", x, y, z));
        }
    }

    pub fn set_layer_transform_rotation(&mut self, layer_idx: usize, rot: f64) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.transform.rotation.value = vec![rot];
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            let t_node = ensure_child_mut(layer_node, "transform");
            let rot_node = ensure_child_mut(t_node, "rotation");
            rot_node.set_attr("value", &format!("{:.6}", rot));
        }
    }

    pub fn set_layer_transform_scale(&mut self, layer_idx: usize, sx: f64, sy: f64) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.transform.scale.value = vec![sx, sy];
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            let t_node = ensure_child_mut(layer_node, "transform");
            let scale_node = ensure_child_mut(t_node, "scale");
            scale_node.set_attr("value", &format!("{:.6},{:.6}", sx, sy));
        }
    }

    pub fn set_layer_opacity(&mut self, layer_idx: usize, op: f64) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.transform.opacity.value = vec![op];
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            let t_node = ensure_child_mut(layer_node, "transform");
            let op_node = ensure_child_mut(t_node, "opacity");
            op_node.set_attr("value", &format!("{:.6}", op));
        }
    }

    pub fn set_layer_blend_mode(&mut self, layer_idx: usize, mode: BlendMode) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.blend_mode = mode;
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            layer_node.set_attr("blending", mode.to_xml_str());
        }
    }

    pub fn set_layer_fill_color(&mut self, layer_idx: usize, hex: &str) {
        if let Some(scene) = self.scenes.get_mut(0) {
            if let Some(layer) = scene.layers.get_mut(layer_idx) {
                layer.fill_color = Some(hex.to_string());
            }
        }
        if let Some(layer_node) = find_layer_node_mut(&mut self.root_node, layer_idx) {
            if layer_node.attr("fillColor").is_some() {
                layer_node.set_attr("fillColor", hex);
            } else if let Some(fc) = layer_node.children.iter_mut().find(|c| c.tag == "fillColor") {
                fc.set_attr("value", hex);
            } else {
                layer_node.set_attr("fillColor", hex);
            }
        }
    }

    pub fn set_effect_param(
        &mut self,
        layer_idx: usize,
        eff_idx: usize,
        param_id: &str,
        value: &str,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let effect = layer
            .effects
            .get_mut(eff_idx)
            .ok_or_else(|| format!("Efek {} tidak ditemukan pada layer {}", eff_idx, layer_idx))?;
        effect
            .params
            .insert(param_id.to_string(), serde_json::Value::String(value.to_string()));

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan di XML", layer_idx))?;
        let eff_node = layer_node
            .children
            .iter_mut()
            .filter(|c| c.tag == "effect")
            .nth(eff_idx)
            .ok_or_else(|| format!("Node efek {} tidak ditemukan di XML", eff_idx))?;

        if let Some(prop_node) = eff_node
            .children
            .iter_mut()
            .find(|c| c.tag == "property" && c.attr("name") == Some(param_id))
        {
            prop_node.set_attr("value", value);
        } else {
            eff_node.children.push(XmlNode {
                tag: "property".to_string(),
                attributes: vec![
                    ("name".to_string(), param_id.to_string()),
                    ("value".to_string(), value.to_string()),
                ],
                children: Vec::new(),
                text: String::new(),
            });
        }
        Ok(())
    }

    pub fn reorder_effect(
        &mut self,
        layer_idx: usize,
        from_idx: usize,
        to_idx: usize,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        if from_idx >= layer.effects.len() || to_idx >= layer.effects.len() {
            return Err("Indeks efek di luar batas".to_string());
        }
        layer.effects.swap(from_idx, to_idx);

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        let eff_indices: Vec<usize> = layer_node
            .children
            .iter()
            .enumerate()
            .filter(|(_, c)| c.tag == "effect")
            .map(|(i, _)| i)
            .collect();
        if from_idx >= eff_indices.len() || to_idx >= eff_indices.len() {
            return Err("Indeks node efek di luar batas".to_string());
        }
        layer_node.children.swap(eff_indices[from_idx], eff_indices[to_idx]);
        Ok(())
    }

    pub fn remove_effect(&mut self, layer_idx: usize, eff_idx: usize) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        if eff_idx >= layer.effects.len() {
            return Err("Indeks efek di luar batas".to_string());
        }
        layer.effects.remove(eff_idx);

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        let eff_indices: Vec<usize> = layer_node
            .children
            .iter()
            .enumerate()
            .filter(|(_, c)| c.tag == "effect")
            .map(|(i, _)| i)
            .collect();
        if eff_idx >= eff_indices.len() {
            return Err("Indeks node efek di luar batas".to_string());
        }
        layer_node.children.remove(eff_indices[eff_idx]);
        Ok(())
    }

    pub fn toggle_effect(&mut self, layer_idx: usize, eff_idx: usize) -> Result<bool, String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
        let effect = layer
            .effects
            .get_mut(eff_idx)
            .ok_or_else(|| format!("Efek {} tidak ditemukan", eff_idx))?;
        let is_hidden = effect
            .params
            .get("_hidden")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);
        let new_hidden = !is_hidden;
        if new_hidden {
            effect
                .params
                .insert("_hidden".to_string(), serde_json::Value::Bool(true));
        } else {
            effect.params.remove("_hidden");
        }

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        let eff_node = layer_node
            .children
            .iter_mut()
            .filter(|c| c.tag == "effect")
            .nth(eff_idx)
            .ok_or_else(|| format!("Node efek {} tidak ditemukan", eff_idx))?;

        if new_hidden {
            eff_node.set_attr("hidden", "true");
        } else {
            eff_node.remove_attr("hidden");
        }

        Ok(!new_hidden)
    }

    pub fn add_effect(
        &mut self,
        layer_idx: usize,
        effect: &crate::catalog::Effect,
    ) -> Result<(), String> {
        let scene = self
            .scenes
            .get_mut(0)
            .ok_or_else(|| "Tidak ada scene".to_string())?;
        let layer = scene
            .layers
            .get_mut(layer_idx)
            .ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;

        let mut params = HashMap::new();
        let mut prop_nodes = Vec::new();
        for p in &effect.params {
            let val_str = match &p.default_val {
                Some(serde_json::Value::String(s)) => s.clone(),
                Some(serde_json::Value::Number(n)) => n.to_string(),
                Some(serde_json::Value::Bool(b)) => b.to_string(),
                _ => match p.tag {
                    crate::catalog::ParamTag::Color => "#ffffffff".to_string(),
                    crate::catalog::ParamTag::Point => "0.0,0.0".to_string(),
                    crate::catalog::ParamTag::Xyz => "0.0,0.0,0.0".to_string(),
                    crate::catalog::ParamTag::Switch => "false".to_string(),
                    _ => "0".to_string(),
                },
            };
            params.insert(p.id.clone(), serde_json::Value::String(val_str.clone()));
            let type_str = match p.tag {
                crate::catalog::ParamTag::Switch => "bool",
                crate::catalog::ParamTag::Selector => "int",
                crate::catalog::ParamTag::Color => "color",
                crate::catalog::ParamTag::Point => "vec2",
                crate::catalog::ParamTag::Xyz => "vec3",
                _ => "float",
            };
            prop_nodes.push(XmlNode {
                tag: "property".to_string(),
                attributes: vec![
                    ("name".to_string(), p.id.clone()),
                    ("type".to_string(), type_str.to_string()),
                    ("value".to_string(), val_str),
                ],
                children: Vec::new(),
                text: String::new(),
            });
        }

        layer.effects.push(EffectInstance {
            effect_id: effect.id.clone(),
            params,
        });

        let layer_node = find_layer_node_mut(&mut self.root_node, layer_idx)
            .ok_or_else(|| format!("Node layer {} tidak ditemukan", layer_idx))?;
        layer_node.children.push(XmlNode {
            tag: "effect".to_string(),
            attributes: vec![
                ("id".to_string(), effect.id.clone()),
                ("locallyApplied".to_string(), "false".to_string()),
            ],
            children: prop_nodes,
            text: String::new(),
        });

        Ok(())
    }


}
