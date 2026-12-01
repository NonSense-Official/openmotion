use crate::model::*;
use crate::xml::node::XmlNode;

pub fn serialize_node_to_xml(node: &XmlNode, depth: usize) -> String {
    let indent = "  ".repeat(depth);
    let mut s = format!("{}<{}", indent, node.tag);
    for (k, v) in &node.attributes {
        s.push_str(&format!(" {}=\"{}\"", k, quick_xml::escape::escape(v)));
    }
    if node.children.is_empty() && node.text.is_empty() {
        s.push_str(" />\n");
    } else if node.children.is_empty() {
        s.push('>');
        s.push_str(&quick_xml::escape::escape(&node.text));
        s.push_str(&format!("</{}>\n", node.tag));
    } else {
        s.push_str(">\n");
        if !node.text.is_empty() {
            s.push_str(&format!(
                "{}  {}\n",
                indent,
                quick_xml::escape::escape(&node.text)
            ));
        }
        for child in &node.children {
            s.push_str(&serialize_node_to_xml(child, depth + 1));
        }
        s.push_str(&format!("{}</{}>\n", indent, node.tag));
    }
    s
}



impl Project {
    pub fn serialize_xml(&self) -> Result<String, String> {
        let body = serialize_node_to_xml(&self.root_node, 0);
        Ok(format!("<?xml version='1.0' encoding='UTF-8' ?>\n{}", body))
    }


}
