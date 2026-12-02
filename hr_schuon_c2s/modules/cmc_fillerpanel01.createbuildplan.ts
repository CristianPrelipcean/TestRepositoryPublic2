
  try {
    //===================================================
    //          Variables
    //===================================================

    let PanelRight: any;
    let PanelLeft: any;

    //===================================================
    //          Board Data
    //===================================================

    const customGroup = this.mod_Program_matrix?.Custom_Group;
    const mappingData = customGroup === "TwoColors" ? GlobalFunc.cfind_2ColorBoardMapping(this.mod_Color, this.mod_BtmColor, this.mod_Thickness) : customGroup === "TwoMaterials" ? GlobalFunc.find_BoardMapping(this.mod_BtmColor, 16) : GlobalFunc.find_BoardMapping(this.mod_Color, this.mod_Thickness);

    //const boardId = mappingData?.BoardId;
    const boardData = GlobalFunc.find_BoardLibrary(mappingData?.BoardId!);
    const boardCategory = GlobalFunc.find_MaterialMapping(boardData[0].Category!)
    const baseMaterialId = boardCategory?.MaterialId;

    //===================================================
    //          Edge Data
    //===================================================
    

    // ==================================================
    // Material IDs 
    // ==================================================

    const MainMaterialId = GlobalFunc.find_MaterialMapping(this.mod_Color)?.MaterialId;
    const BottomMaterialId = GlobalFunc.find_MaterialMapping(this.mod_BtmColor)?.MaterialId;
    const EdgeFrontMaterialId = this.mod_EdgeFrontColor == "NoEdge" ? baseMaterialId : GlobalFunc.find_MaterialMapping(this.mod_EdgeFrontColor)?.MaterialId;
    const EdgeBackMaterialId = this.mod_EdgeBackColor == "NoEdge" ? baseMaterialId : GlobalFunc.find_MaterialMapping(this.mod_EdgeBackColor)?.MaterialId;
    const EdgeLeftMaterialId = this.mod_EdgeLeftColor == "NoEdge" ? baseMaterialId : GlobalFunc.find_MaterialMapping(this.mod_EdgeLeftColor)?.MaterialId;
    const EdgeRightMaterialId = this.mod_EdgeRightColor == "NoEdge" ? baseMaterialId : GlobalFunc.find_MaterialMapping(this.mod_EdgeRightColor)?.MaterialId;


    //===================================================
    //          Add the Filler
    //===================================================

    // ==================================================
    // PanelFront
    // ==================================================

    PanelRight = this.addcpart_FillerRight(0, 0, 0, this.mod_Length, this.mod_Width, this.mod_Thickness);
    PanelRight.pa_BomId = "Root";

    GlobalFunc.process_AddMaterial(this, PanelRight, 'Front', this.mod_PartGrain, this.mod_Color, this.mod_BtmColor, this.cmod_EdgeColor, this.cmod_EdgeColor, this.cmod_EdgeColor, this.cmod_EdgeColor);

    PanelLeft = this.addcpart_FillerLeft(0, 0, this.mod_Thickness, this.mod_Thickness, this.mod_Width, this.cmod_FillerLeftLength - this.mod_Thickness);
    PanelLeft.pa_BomId = "Root";

    GlobalFunc.process_AddMaterial(this, PanelLeft, 'Side', this.mod_PartGrain, this.mod_Color, this.mod_BtmColor, this.cmod_EdgeColor, this.cmod_EdgeColor, this.cmod_EdgeColor, this.cmod_EdgeColor);
    
}
  
catch (error: any) {

        console.error(
            "[EndPanel] createBuildPlan failed",
            {
                Color: this.mod_Color,
                BtmColor: this.mod_BtmColor,
                Thickness: this.mod_Thickness,
                Length: this.mod_Length,
                Width: this.mod_Width,
                FillerLeftLength: this.cmod_FillerLeftLength,
                Error: error?.message ?? error
            }
        );

        throw error;
    }