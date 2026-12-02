cprocess_GlassCeramicDrillPlan(length: number, width: number, thickness: number, partView: string, backDiameter: number, backDepth: number, frontDiameter: number, frontDepth: number, positions: { u: number; v: number }[]): { x: number; y: number; z: number; dimX: number; dimY: number; dimZ: number; graphicX: number; graphicY: number; graphicZ: number; graphicDimX: number; graphicDimY: number; graphicDimZ: number; extrusion: "x" | "y" | "z"; diameter: number; depth: number; quantity: number }[]

// HOMAG Digital
// Create: November 2026
// By Henning WWiesbrock
// Purpose: Schuon_C2S

// Description:
// Validate and calculate both drilling faces without a calculation table.
// Preserve the established NC body and graphic coordinate conventions.

// Revisions:
// 2026-11-03 | Henning Wiesbrock | Share direct geometry planning for glass and ceramic drills.

//======================================================================
// Plan both drilling faces before creating host objects
//======================================================================
{
    //======================================================================
    // Validate common dimensions and the two independent drilling passes
    //======================================================================
    const dimensions = [length, width, thickness, backDiameter, backDepth, frontDiameter, frontDepth];
    if (dimensions.some((value: number) => !Number.isFinite(value) || value <= 0)) {
        throw new Error("Panel dimensions, diameters and drilling depths must be positive finite numbers.");
    }
    if (partView !== "FrontView" && partView !== "ShelfView" && partView !== "SideView") {
        throw new Error("Unsupported panel view: " + partView);
    }

    const plan: { x: number; y: number; z: number; dimX: number; dimY: number; dimZ: number; graphicX: number; graphicY: number; graphicZ: number; graphicDimX: number; graphicDimY: number; graphicDimZ: number; extrusion: "x" | "y" | "z"; diameter: number; depth: number; quantity: number }[] = [];
    const passes = [
        { front: false, diameter: backDiameter, requestedDepth: backDepth },
        { front: true, diameter: frontDiameter, requestedDepth: frontDepth }
    ];

    //======================================================================
    // Convert planar positions into NC bodies and drilling graphics
    //======================================================================
    for (const pass of passes) {
        const radius = pass.diameter / 2;
        const depth = Math.min(pass.requestedDepth, thickness);
        const through = pass.requestedDepth >= thickness;
        const normalPosition = pass.front ? thickness : -depth;
        const graphicNormalPosition = pass.front ? thickness + 0.25 : -0.25;

        // Preserve the legacy graphic overlaps, including the SideView exception.
        const graphicDepth = pass.front
            ? -(through ? thickness + 0.5 : pass.requestedDepth + 0.25)
            : through ? thickness + 0.5
            : partView === "SideView" ? pass.requestedDepth + 0.25 : pass.requestedDepth - 0.25;

        for (const position of positions) {
            // All input positions are hole centers, also when supplied by a descriptor.
            const u = position.u - radius;
            const v = position.v - radius;
            if (!Number.isFinite(u) || !Number.isFinite(v) ||
                u < -radius || u > length - radius || v < -radius || v > width - radius) {
                throw new Error("Drilling position is outside the panel reference limits.");
            }

            // Front/Back, Top/Btm and Right/Left are the same two physical faces
            // expressed in the three established panel coordinate systems.
            const extrusion = partView === "FrontView" ? "z" : partView === "ShelfView" ? "y" : "x";
            plan.push({
                x: partView === "SideView" ? normalPosition : u,
                y: partView === "FrontView" ? v : partView === "ShelfView" ? normalPosition : u,
                z: partView === "FrontView" ? normalPosition : v,
                dimX: partView === "SideView" ? depth : pass.diameter,
                dimY: partView === "ShelfView" ? depth : pass.diameter,
                dimZ: partView === "FrontView" ? depth : pass.diameter,
                graphicX: partView === "SideView" ? graphicNormalPosition : u,
                graphicY: partView === "FrontView" ? v : partView === "ShelfView" ? graphicNormalPosition : u,
                graphicZ: partView === "FrontView" ? graphicNormalPosition : v,
                graphicDimX: partView === "SideView" ? graphicDepth : pass.diameter,
                graphicDimY: partView === "ShelfView" ? graphicDepth : pass.diameter,
                graphicDimZ: partView === "FrontView" ? graphicDepth : pass.diameter,
                extrusion,
                diameter: pass.diameter,
                depth,
                quantity: positions.length
            });
        }
    }
    return plan;
}
