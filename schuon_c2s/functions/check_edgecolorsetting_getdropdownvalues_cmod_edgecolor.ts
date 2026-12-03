check_EdgeColorSetting_getDropDownValues_cmod_EdgeColor(attr: Checks.IEdgeColorSetting_Attributes, selections: SelectionEntry_cmod_EdgeColor[]): Checks.CheckDropDownEntry[]{
    const areAllNoEdge = attr.mod_EdgeBackClass == "NoEdge" && attr.mod_EdgeFrontClass == "NoEdge" && attr.mod_EdgeLeftClass == "NoEdge" && attr.mod_EdgeRightClass == "NoEdge";

    if (GlobalFunc.allPropertiesDefined(attr)) {
        const matches = ct_ctab_EdgeColorSettings.filter(x => x.in_BoardColor === attr.mod_Color);
        const result: Checks.CheckDropDownEntry[] = [];
        for (const selection of selections) {
            const isSelectionMatched = matches.find(m => m.EdgeColor === selection.value) !== undefined;
            const isValid = isSelectionMatched && (selection.value === 'NoEdge') === areAllNoEdge;
            result.push({
                value: selection.value,
                kind: isValid ? Checks.CheckDropDownEntryKind.Normal : Checks.CheckDropDownEntryKind.Invalid
            })
        }

        return result;
    }

    let matches = ct_ctab_EdgeColorSettings;
    if (attr.mod_Color !== undefined) {
        matches = matches.filter(x => x.in_BoardColor === attr.mod_Color);
    }

    const matchedValues = new Set(matches.map(x => x.EdgeColor));
    const favouriteValues = new Set(matches.filter(x => x.Favorite).map(x => x.EdgeColor));

    const result = [...selections]
        .sort((a, b) =>
            Number(b.value != 'NoEdge') -
            Number(a.value != 'NoEdge')
        )
        .map(selection => ({
            value: selection.value,
            kind: matchedValues.has(selection.value) && (selection.value === 'NoEdge') === areAllNoEdge
                ? Checks.CheckDropDownEntryKind.Normal
                : Checks.CheckDropDownEntryKind.Conflicting
        }));

    return result;
}