// HOMAG Digital
// Create: October 2026
// By Henning Wiesbrock
// Purpose: Schuon_C2S

// Description:
// Preserve VTRG handle positioning and create independent front/back drills.
// Calculate geometry directly and keep the real module for material assignment.

// Revisions:
// 2026-11-03 | Henning Wiesbrock | Replace the calculation adapter with direct two-face planning.

//======================================================================
// Validate handle configuration and required dimensions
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
    const quantity = requireNumber(this.mod_DrillQty, "drill quantity");
    const distance = requireNumber(this.mod_DrillingDistance, "drilling distance");
    const positionX = requireNumber(this.mod_PositionX, "horizontal position");
    const positionY = requireNumber(this.mod_PositionY, "vertical position");
    const opening = this.mod_OpeningDirection;
    const horizontal = this.mod_HandlePosHor;
    const vertical = this.mod_HandlePosVert;
    const orientation = this.mod_HandleOrientation;

    if (!Number.isInteger(quantity) || quantity < 0 || distance < 0 || (quantity > 1 && distance === 0)) {
        throw new Error("Drill quantity must be a nonnegative integer; multiple drills require a positive distance.");
    }
    if ((opening !== "Left" && opening !== "Right" && opening !== "Front") ||
        (horizontal !== "Outside" && horizontal !== "Center") ||
        (vertical !== "Top" && vertical !== "Bottom" && vertical !== "Center") ||
        (orientation !== "Hor" && orientation !== "Vert") || this.mod_DrillinglineLogic !== "DrillQty") {
        throw new Error("Unsupported handle positioning configuration.");
    }
    const color = this.g.basic_ProcessingHandleDrillColor;
    if (!color || !this.mod_Program_matrix) {
        throw new Error("Handle processing color or program context is missing.");
    }

    //======================================================================
    // Calculate the original VTRG planar hole positions
    //======================================================================
    const positions: { u: number; v: number }[] = [];
    const handleLength = (quantity - 1) * distance;
    const outsideLeft = horizontal === "Outside" && opening === "Right";
    const outsideRight = horizontal === "Outside" && opening === "Left";
    const useCenteredPosition = vertical === "Center" || horizontal === "Center" || opening === "Front";

    for (let index = 0; index < quantity; index++) {
        const step = index * distance;
        let u: number;
        let v: number;

        if (!useCenteredPosition) {
            u = opening === "Left" ? length - positionX : positionX;
            v = vertical === "Top" ? width - positionY : positionY;
            if (orientation === "Hor") {
                u += opening === "Left" ? -step : step;
            } else {
                v += vertical === "Top" ? -step : step;
            }
        } else if (outsideLeft || outsideRight) {
            u = outsideRight ? length - positionX : positionX;
            v = width / 2;
            if (orientation === "Hor") {
                u += outsideRight ? -step : step;
            } else {
                v += outsideRight ? handleLength / 2 - step : -handleLength / 2 + step;
            }
        } else {
            u = length / 2;
            v = vertical === "Top" ? width - positionY : vertical === "Bottom" ? positionY : width / 2;
            if (orientation === "Hor") {
                u += -handleLength / 2 + step;
            } else {
                v += vertical === "Top" ? -step : vertical === "Bottom" ? step : -handleLength / 2 + step;
            }
        }
        positions.push({ u, v });
    }

    //======================================================================
    // Plan both faces before creating graphics and NC bodies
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
    // Create geometry and retain the real HI material context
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
    logError("Glass/ceramic handle drilling: " + message);
}
