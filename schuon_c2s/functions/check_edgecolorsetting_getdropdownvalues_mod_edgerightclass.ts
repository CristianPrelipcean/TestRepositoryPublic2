check_EdgeColorSetting_getDropDownValues_mod_EdgeRightClass(attr: Checks.IEdgeColorSetting_Attributes, selections: SelectionEntry_mod_EdgeRightClass[]): Checks.CheckDropDownEntry[]{
  if (GlobalFunc.allPropertiesDefined(attr)) {
    const matches = ct_ctab_EdgeColorSettings.filter(x => x.in_BoardColor === attr.mod_Color && x.EdgeColor === attr.cmod_EdgeColor);
    const result: Checks.CheckDropDownEntry[] = [];
    for (const selection of selections) {
      const isSelectionMatched = matches.find(m => m.in_EdgeBanding === selection.value) !== undefined;
      result.push({ value: selection.value, kind: isSelectionMatched ? Checks.CheckDropDownEntryKind.Normal : Checks.CheckDropDownEntryKind.Conflicting, showAsNormal:true });
    }
    return result;
  }

  let matches = ct_ctab_EdgeColorSettings;
  if (attr.mod_Color !== undefined) {
    matches = matches.filter(x => x.in_BoardColor === attr.mod_Color);
  }

  const result: Checks.CheckDropDownEntry[] = [];
  for (const selection of selections) {
    const isSelectionMatched = matches.find(m => m.in_EdgeBanding === selection.value) !== undefined;
    result.push({ value: selection.value, kind: isSelectionMatched ? Checks.CheckDropDownEntryKind.Normal : Checks.CheckDropDownEntryKind.Conflicting });
  }

  const NoEdge = 'NoEdge';
  if (attr.mod_EdgeFrontClass === NoEdge && attr.mod_EdgeLeftClass === NoEdge && attr.mod_EdgeBackClass === NoEdge && attr.cmod_EdgeColor !== undefined && attr.cmod_EdgeColor !== NoEdge)
  {
    var noEdgeEntry = result.find(entry => entry.value === NoEdge);
    if (noEdgeEntry !== undefined)
    {
      noEdgeEntry.kind = Checks.CheckDropDownEntryKind.Conflicting;
    }
  }

  return result;
}