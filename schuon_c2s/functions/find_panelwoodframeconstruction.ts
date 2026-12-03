find_PanelWoodFrameConstruction(type: string, program: string, design: string, colorId: string, fillingId: string, fillingType: string): ICT_tab_PanelWoodFrameConstruction | undefined{
  // HOMAG Digital
  // Create: 2026-11-18
  // By Ludwig Weber
  // Purpose: Schuon_C2S

  // Description:
  // Resolve construction using wildcard article properties and exact filling and grain properties.

  // Revisions:
  // 2026-11-18 | Ludwig Weber | Add the program and design lookup.
  // 2026-11-26 | Ludwig Weber | Use the standard table query and error 15006.

  //======================================================================
  // Resolve the best matching construction
  //======================================================================
  const wildcardParameters = { in_TypeElement: type, in_Program: program, in_PartDesign: design };
  const fixedParameters = {
    in_ColorGrainGroupId: colorId,
    in_FillingColorGrainGroupId: fillingId,
    in_FrameFillingType: fillingType
  };
  const result: ICT_tab_PanelWoodFrameConstruction | undefined = GlobalFunc.process_BasicTableQuery(
    ct_tab_PanelWoodFrameConstruction, wildcardParameters, fixedParameters, {}, true
  );
  if (result === undefined) {
    const details = `Type element: ${type}; Program: ${program}; Part design: ${design}; Frame grain: ${colorId}; Filling grain: ${fillingId}; Filling type: ${fillingType}`;
    const errorMessage = GlobalFunc.find_ErrorList("Error 15006", 1);
    logError(errorMessage.Message(details));
  }
  return result;
}
