use crate::model::*;
use crate::xml::node::XmlNode;
use crate::ops::xml_edit::*;

impl Project {
    pub fn list_media(&self) -> Vec<MediaItem> {
        let mut media = Vec::new();
        for child in &self.root_node.children {
            if child.tag == "media" {
                let uri = child.attr("uri").unwrap_or("").to_string();
                let media_type = child.attr("type").unwrap_or("").to_string();
                let filename = child.attr("filename").unwrap_or("").to_string();
                let title = child.attr("title").unwrap_or("").to_string();
                let duration_ms = child
                    .attr("duration")
                    .and_then(|v| v.parse::<f64>().ok())
                    .map(|v| v.round() as i64)
                    .unwrap_or(0);
                let width = child
                    .attr("width")
                    .and_then(|v| v.parse::<u32>().ok())
                    .unwrap_or(0);
                let height = child
                    .attr("height")
                    .and_then(|v| v.parse::<u32>().ok())
                    .unwrap_or(0);
                let orientation = child
                    .attr("orientation")
                    .and_then(|v| v.parse::<i32>().ok())
                    .unwrap_or(0);
                media.push(MediaItem {
                    uri,
                    media_type,
                    filename,
                    title,
                    duration_ms,
                    width,
                    height,
                    orientation,
                });
            }
        }
        media
    }

    pub fn add_media(&mut self, item: MediaItem) -> Result<(), String> {
        let mut node = XmlNode {
            tag: "media".to_string(),
            attributes: vec![
                ("uri".to_string(), item.uri),
                ("type".to_string(), item.media_type),
                ("duration".to_string(), item.duration_ms.to_string()),
                ("orientation".to_string(), item.orientation.to_string()),
                ("width".to_string(), item.width.to_string()),
                ("height".to_string(), item.height.to_string()),
            ],
            children: Vec::new(),
            text: String::new(),
        };
        if !item.filename.is_empty() {
            node.attributes.push(("filename".to_string(), item.filename.clone()));
        }
        if !item.title.is_empty() {
            node.attributes.push(("title".to_string(), item.title));
        }
        let insert_pos = self
            .root_node
            .children
            .iter()
            .position(|c| LAYER_TAGS.contains(&c.tag.as_str()))
            .unwrap_or(self.root_node.children.len());
        self.root_node.children.insert(insert_pos, node);
        Ok(())
    }

    pub fn replace_media_slot(&mut self, slot_idx: usize, item: MediaItem) -> Result<(), String> {
        let mut media_counter = 0;
        let mut found = false;
        let mut old_uri = String::new();
        for child in &mut self.root_node.children {
            if child.tag == "media" {
                if media_counter == slot_idx {
                    if let Some(u) = child.attr("uri") {
                        old_uri = u.to_string();
                    }
                    child.set_attr("uri", &item.uri);
                    child.set_attr("type", &item.media_type);
                    if !item.filename.is_empty() {
                        child.set_attr("filename", &item.filename);
                    }
                    if !item.title.is_empty() {
                        child.set_attr("title", &item.title);
                    }
                    found = true;
                    break;
                }
                media_counter += 1;
            }
        }
        if !found {
            return Err(format!("Slot media {} tidak ditemukan", slot_idx));
        }
        if !old_uri.is_empty() {
            self.update_media_references(&old_uri, &item.uri);
        }
        Ok(())
    }

    pub fn update_media_references(&mut self, old_uri: &str, new_uri: &str) {
        fn walk(node: &mut XmlNode, old_u: &str, new_u: &str) {
            for (k, v) in &mut node.attributes {
                if (k == "fillImage" || k == "fillVideo" || k == "src") && v == old_u {
                    *v = new_u.to_string();
                }
            }
            for child in &mut node.children {
                walk(child, old_u, new_u);
            }
        }
        walk(&mut self.root_node, old_uri, new_uri);
    }

    pub fn attach_media_to_layer(&mut self, scene_idx: usize, layer_idx: usize, uri: &str) -> Result<(), String> {
        let kind = {
            let scene = self.scenes.get(scene_idx).ok_or_else(|| "Scene tidak ditemukan".to_string())?;
            let layer = scene.layers.get(layer_idx).ok_or_else(|| format!("Layer {} tidak ditemukan", layer_idx))?;
            layer.kind
        };
        let target_node = self.find_layer_node_mut(scene_idx, layer_idx).ok_or_else(|| "Node layer tidak ditemukan".to_string())?;
        match kind {
            LayerKind::Gambar => {
                target_node.set_attr("fillType", "media");
                target_node.set_attr("fillImage", uri);
            }
            LayerKind::Video => {
                target_node.set_attr("fillType", "media");
                target_node.set_attr("fillVideo", uri);
            }
            LayerKind::Audio => {
                target_node.set_attr("src", uri);
            }
            _ => return Err("Jenis layer tidak mendukung pemasangan media".to_string()),
        }
        Ok(())
    }


}

pub fn classify_media_file(filename: &str) -> Option<(&'static str, &'static str)> {
    let lower = filename.to_lowercase();
    if lower.ends_with(".jpg") || lower.ends_with(".jpeg") {
        Some(("image/jpeg", "Gambar"))
    } else if lower.ends_with(".png") {
        Some(("image/png", "Gambar"))
    } else if lower.ends_with(".webp") {
        Some(("image/webp", "Gambar"))
    } else if lower.ends_with(".gif") {
        Some(("image/gif", "Gambar"))
    } else if lower.ends_with(".bmp") {
        Some(("image/bmp", "Gambar"))
    } else if lower.ends_with(".mp4") {
        Some(("video/mp4", "Video"))
    } else if lower.ends_with(".mov") {
        Some(("video/quicktime", "Video"))
    } else if lower.ends_with(".mkv") {
        Some(("video/x-matroska", "Video"))
    } else if lower.ends_with(".webm") {
        Some(("video/webm", "Video"))
    } else if lower.ends_with(".avi") {
        Some(("video/x-msvideo", "Video"))
    } else if lower.ends_with(".mp3") {
        Some(("audio/mpeg", "Audio"))
    } else if lower.ends_with(".wav") {
        Some(("audio/wav", "Audio"))
    } else if lower.ends_with(".m4a") {
        Some(("audio/mp4", "Audio"))
    } else if lower.ends_with(".aac") {
        Some(("audio/aac", "Audio"))
    } else if lower.ends_with(".ogg") {
        Some(("audio/ogg", "Audio"))
    } else if lower.ends_with(".flac") {
        Some(("audio/flac", "Audio"))
    } else {
        None
    }
}

pub fn import_media_file(project: &mut Project, path: &std::path::Path) -> Result<MediaItem, String> {
    let filename = path
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| "Nama berkas tidak valid".to_string())?;
    let (mime, _kind_label) = classify_media_file(filename)
        .ok_or_else(|| format!("Ekstensi berkas '{}' tidak didukung", filename))?;
    let uri = format!("am:user:{}:{}", generate_unique_id(), filename);
    let item = MediaItem {
        uri,
        media_type: mime.to_string(),
        filename: filename.to_string(),
        title: filename.to_string(),
        duration_ms: 0,
        width: 0,
        height: 0,
        orientation: 0,
    };
    project.add_media(item.clone())?;
    Ok(item)
}


