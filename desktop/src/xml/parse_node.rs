use quick_xml::events::Event;
use quick_xml::reader::Reader;
use crate::xml::node::XmlNode;

pub fn parse_xml_to_node(xml: &str) -> Result<XmlNode, String> {
    let mut reader = Reader::from_str(xml);
    reader.config_mut().trim_text(true);
    let mut stack: Vec<XmlNode> = Vec::new();
    let mut root: Option<XmlNode> = None;

    loop {
        match reader.read_event() {
            Ok(Event::Start(ref e)) => {
                let tag = e.name().as_ref().to_string();
                let mut attributes = Vec::new();
                for attr in e.attributes() {
                    let attr = attr.map_err(|err| err.to_string())?;
                    let key = attr.key.as_ref().to_string();
                    let val = quick_xml::escape::unescape(&attr.value)
                        .map_err(|err| err.to_string())?
                        .to_string();
                    attributes.push((key, val));
                }
                stack.push(XmlNode {
                    tag,
                    attributes,
                    children: Vec::new(),
                    text: String::new(),
                });
            }
            Ok(Event::Empty(ref e)) => {
                let tag = e.name().as_ref().to_string();
                let mut attributes = Vec::new();
                for attr in e.attributes() {
                    let attr = attr.map_err(|err| err.to_string())?;
                    let key = attr.key.as_ref().to_string();
                    let val = quick_xml::escape::unescape(&attr.value)
                        .map_err(|err| err.to_string())?
                        .to_string();
                    attributes.push((key, val));
                }
                let node = XmlNode {
                    tag,
                    attributes,
                    children: Vec::new(),
                    text: String::new(),
                };
                if let Some(parent) = stack.last_mut() {
                    parent.children.push(node);
                } else if root.is_none() {
                    root = Some(node);
                }
            }
            Ok(Event::End(_)) => {
                if let Some(finished) = stack.pop() {
                    if let Some(parent) = stack.last_mut() {
                        parent.children.push(finished);
                    } else if root.is_none() {
                        root = Some(finished);
                    }
                }
            }
            Ok(Event::Text(ref e)) => {
                let txt = quick_xml::escape::unescape(e.as_ref())
                    .map_err(|err| err.to_string())?
                    .to_string();
                if !txt.trim().is_empty() {
                    if let Some(current) = stack.last_mut() {
                        current.text.push_str(&txt);
                    }
                }
            }
            Ok(Event::CData(ref e)) => {
                let txt = e.as_ref().to_string();
                if !txt.trim().is_empty() {
                    if let Some(current) = stack.last_mut() {
                        current.text.push_str(&txt);
                    }
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => {
                return Err(format!(
                    "Error parsing XML pada offset {}: {}",
                    reader.buffer_position(),
                    e
                ))
            }
            _ => {}
        }
    }

    root.ok_or_else(|| "Dokumen XML tidak memiliki elemen root".to_string())
}



