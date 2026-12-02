ue_PartContextPreparation(m: pc_mr_Part) {

  m.mod_EdgeFrontColor = m.mod_EdgeFrontClass == "NoEdge" ? "NoEdge" : m.cmod_EdgeColor;
  m.mod_EdgeLeftColor = m.mod_EdgeLeftClass == "NoEdge" ? "NoEdge" : m.cmod_EdgeColor;
  m.mod_EdgeBackColor = m.mod_EdgeBackClass == "NoEdge" ? "NoEdge" : m.cmod_EdgeColor;
  m.mod_EdgeRightColor = m.mod_EdgeRightClass == "NoEdge" ? "NoEdge" : m.cmod_EdgeColor;
  
}