INSPECTOR STATUS

Properties panel is read only.
File is crates om-ui src panels properties.rs.
Transform fill border shadow blend use value_row and swatch.
No DragValue Slider ColorEdit or text edit.

EffectControls edits scalar bool color only.
File is crates om-ui src panels effect_controls.rs.
Scalar uses Slider with range_for and set_scalar.
Bool uses checkbox, color uses color_edit_button_srgba.
Missing are vec2 vec3 point xyz texture int delete reorder.
Scalar bool color edits touch revision but do not update Element.

Effects apply syncs to Element.
File is crates om-ui src panels effects.rs.
Registry is effects-catalog 282 plus effect-index 720.
Apply builds Element property nodes and pushes to layer element.
This path round trips through save.

Timeline edits trim only.
File is crates om-ui src panels timeline.rs.
Edits are Select Toggle TrimIn TrimOut.
Mutate uses layer_mut_by_index plus touch.
No split duplicate copy paste align distribute group mask.

Save writes original root.
File is crates om-ui src menu.rs save_as.
Scene to_xml returns root to_xml_pretty.
File is crates om-core src scene mod.rs.
Typed layer edits without Element sync are lost on save.

State sync path is revision only.
File is crates om-ui src state.rs.
selected_layer_mut uses raw ptr walk plus touch.
Touch bumps revision for preview rerender.

Xml base keeps order.
File is crates om-core src xml.rs.
set_attr preserves order, to_xml_pretty writes file.
Element tree is lossless when Element is updated.
