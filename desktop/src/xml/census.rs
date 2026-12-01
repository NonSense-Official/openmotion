use std::collections::BTreeMap;
use crate::model::*;
use crate::xml::node::XmlNode;
use crate::xml::parse_node::parse_xml_to_node;

pub fn count_census(
    node: &XmlNode,
    elems: &mut BTreeMap<String, usize>,
    attrs: &mut BTreeMap<String, usize>,
) {
    *elems.entry(node.tag.clone()).or_insert(0) += 1;
    for (k, _) in &node.attributes {
        *attrs.entry(k.clone()).or_insert(0) += 1;
    }
    for child in &node.children {
        count_census(child, elems, attrs);
    }
}



impl Project {
    pub fn census(&self) -> (BTreeMap<String, usize>, BTreeMap<String, usize>) {
        let mut elems = BTreeMap::new();
        let mut attrs = BTreeMap::new();
        count_census(&self.root_node, &mut elems, &mut attrs);
        (elems, attrs)
    }

    pub fn census_from_xml(
        xml: &str,
    ) -> Result<(BTreeMap<String, usize>, BTreeMap<String, usize>), String> {
        let node = parse_xml_to_node(xml)?;
        let mut elems = BTreeMap::new();
        let mut attrs = BTreeMap::new();
        count_census(&node, &mut elems, &mut attrs);
        Ok((elems, attrs))
    }


}
