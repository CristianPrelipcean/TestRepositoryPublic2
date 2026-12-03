// HOMAG Digital
// Create: November 2026
// By Henning Wiesbrock
// Purpose: Schuon_C2S

// Description:
// Preserve vertical drill quantity, length and descriptor positioning.
// Plan independent front/back drills directly for all three panel views.

// Revisions:
// 2026-11-03 | Henning Wiesbrock | Replace table selection with direct two-face drilling.
// 2026-11-03 | Henning Wiesbrock | Treat descriptor positions as hole centers on both faces.

//======================================================================
// Validate panel data and resolve the planar coordinate system
//======================================================================
try {
    //======================================================================
    // Validate numeric input without substituting missing dimensions
    //======================================================================
    function requireNumber(value: number | undefined, name: string): number {
        if (value === undefined || !Number.isFinite(value)) {
            throw new Error("Missing or invalid " + name + ".");
        }
        return value;
    }

    const length = requireNumber(this.mod_Length, "panel length");
    const width = requireNumber(this.mod_Width, "panel width");
    const thickness = requireNumber(this.mod_Thickness, "panel thickness");
    const positionX = requireNumber(this.mod_PositionX, "first planar position");
    const positionY = requireNumber(this.mod_PositionY, "second planar position");
    const partView = this.mod_TypeElement_matrix?.PartView;
    const basePoint = this.mod_ProcessingBasePoint;
    const orientation = this.mod_ProcessingOrientation;
    const logic = this.mod_DrillinglineLogic;
    if (!partView || !basePoint || (orientation !== "Along" && orientation !== "Across")) {
        throw new Error("Panel view, base point or drilling orientation is missing or invalid.");
    }

    let reverseU: boolean;
    let reverseV: boolean;
    if (partView === "FrontView" && ["LeftBtm", "LeftTop", "RightBtm", "RightTop"].includes(basePoint)) {
        reverseU = basePoint.startsWith("Right");
        reverseV = basePoint.endsWith("Top");
    } else if (partView === "ShelfView" && ["LeftBack", "LeftFront", "RightBack", "RightFront"].includes(basePoint)) {
        reverseU = basePoint.startsWith("Right");
        reverseV = basePoint.endsWith("Front");
    } else if (partView === "SideView" && ["FrontBtm", "FrontTop", "BackBtm", "BackTop"].includes(basePoint)) {
        reverseU = basePoint.endsWith("Top");
        reverseV = basePoint.startsWith("Front");
    } else {
        throw new Error("Base point is not supported for the selected panel view.");
    }
    const color = this.g.basic_ProcessingDrillVertColor;
    if (!color || !this.mod_Program_matrix) {
        throw new Error("Vertical drilling color or program context is missing.");
    }

    //======================================================================
    // Resolve drill count or reuse the established descriptor parser
    //======================================================================
    let quantity: number;
    let distance = 0;
    let descriptorPositions: number[] = [];
    if (logic === "Descriptor") {
        const descriptor = this.mod_DrillVertDescriptor;
        if (!descriptor || !descriptor.trim()) {
            throw new Error("A drilling descriptor is required.");
        }
        descriptorPositions = GlobalFunc.process_Descriptor(descriptor, orientation === "Across" ? width : length);
        if (!descriptorPositions.length || descriptorPositions.some((value: number) => !Number.isFinite(value))) {
            throw new Error("The drilling descriptor did not produce valid positions.");
        }
        quantity = descriptorPositions.length;
    } else if (logic === "DrillQty" || logic === "DrillingLength") {
        distance = requireNumber(this.mod_DrillingDistance, "drilling distance");
        if (logic === "DrillQty") {
            quantity = requireNumber(this.mod_DrillQty, "drill quantity");
            if (!Number.isInteger(quantity) || quantity < 0 || distance < 0 || (quantity > 1 && distance === 0)) {
                throw new Error("Invalid drill quantity or drilling distance.");
            }
        } else {
            const lineLength = requireNumber(this.mod_DrillinglineLength, "drilling line length");
            if (distance <= 0 || lineLength < 0) {
                throw new Error("Drilling line length must be nonnegative and distance must be positive.");
            }
            quantity = Math.floor(lineLength / distance) + 1;
        }
    } else {
        throw new Error("Unsupported drilling line logic.");
    }

    //======================================================================
    // Preserve reference directions and align descriptor hole centers
    //======================================================================
    const positions: { u: number; v: number }[] = [];
    for (let index = 0; index < quantity; index++) {
        const descriptorAlong = logic === "Descriptor" && orientation === "Along";
        const descriptorAcross = logic === "Descriptor" && orientation === "Across";
        const uOffset = descriptorAlong ? descriptorPositions[index] : positionX + (orientation === "Along" ? index * distance : 0);
        const vOffset = descriptorAcross ? descriptorPositions[index] : positionY + (orientation === "Across" ? index * distance : 0);
        positions.push({
            u: reverseU ? length - uOffset : uOffset,
            v: reverseV ? width - vOffset : vOffset
        });
    }

    //======================================================================
    // Plan both drilling faces before generating host objects
    //======================================================================
    const FrontDrillDepthCalc = GlobalFunc.find_BoardMapping(this.mod_Color, this.mod_Thickness - this.g.cbasic_MasterBoardThk - 1);
    const FrontDrillDepth = GlobalFunc.find_BoardLibrary(FrontDrillDepthCalc.BoardId!)[0].Thickness + 1;

    const plan = GlobalFunc.cprocess_GlassCeramicDrillPlan(
        length, width, thickness, "FrontView",
        requireNumber(this.cmod_DiameterWood, "back diameter"),
        requireNumber(this.g.cbasic_MasterBoardThk, "back drilling depth"),
        requireNumber(this.cmod_DiameterGlassCeramic, "front diameter"),
        requireNumber(FrontDrillDepth, "front drilling depth"), positions
    );

    //======================================================================
    // Create drilling graphics, material and unchanged NC attributes
    //======================================================================
    for (const drill of plan) {
        const graphic = this.addpart_ProcessingGraphics(
            drill.graphicX, drill.graphicY, drill.graphicZ,
            drill.graphicDimX, drill.graphicDimY, drill.graphicDimZ
        );
        const radius = drill.diameter / 2;
        graphic.extrude('<svg><circle cx="' + radius + '" cy="' + radius + '" r="' + radius + '" /></svg>', drill.extrusion);
        GlobalFunc.process_AddMaterial(this, graphic, "Processing", "None", color);

        const ncDrill = this.addpart_DrillVert(drill.x, drill.y, drill.z, drill.dimX, drill.dimY, drill.dimZ);
        ncDrill.pa_DrillQty = drill.quantity;
        ncDrill.pa_Diameter = drill.diameter;
        ncDrill.pa_DrillDepth = drill.depth;
    }
} catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    logError("Glass/ceramic vertical drilling: " + message);
}
