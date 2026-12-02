ue_DrillVertContextPreparation(m: pc_me_DrillVert) {
    m._forcedInputAttributes = []

  if (m.mod_DrillEntireThk) {
    m.mod_DrillDepth = m.mod_Thickness;
    m._forcedInputAttributes.push("mod_DrillDepth");
 }
}