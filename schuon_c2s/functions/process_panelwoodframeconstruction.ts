process_PanelWoodFrameConstruction(m: adc_mr_PanelWoodFrame | adc_md_PanelWoodFrame){
  // HOMAG Digital
  // Create: 2026-11-18
  // By Ludwig Weber
  // Purpose: Schuon_C2S

  // Description:
  // Validate configuration and resolve the geometry and materials for the front preview.

  // Revisions:
  // 2026-11-26 | Ludwig Weber | Correct filling grain and use the unified filling grain group.
  // 2026-11-18 | Ludwig Weber | Resolve panel wood frame construction data.
  // 2026-11-18 | Ludwig Weber | Keep groove dimensions for the filling and omit groove contours from the preview.
  // 2026-11-24 | Ludwig Weber | Resolve unrestricted overrides and evaluate the scripted groove position.
  // 2026-11-26 | Ludwig Weber | Resolve construction from explicit filling selections and colour grain groups for both roots.

  type Role = "Left" | "Right" | "Top" | "Btm" | "Filling" | "BeadLeft" | "BeadRight" | "BeadTop" | "BeadBtm";
  type Part = {
    Role: Role; X: number; Y: number; Z: number;
    Width: number; Height: number; Thickness: number;
    Material: string; Rotation: number; Path: string; Axis: "x" | "y" | "z";
  };

  //======================================================================
  // Validate required text and dimensions
  //======================================================================
  function required(value: string | undefined | null, label: string): string {
    if (!value?.trim()) throw new Error(`Missing ${label}.`);
    return value;
  }

  function dimension(value: number | undefined | null, label: string): number {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`Invalid ${label}.`);
    }
    return value;
  }

  //======================================================================
  // Resolve automatic values and manual overrides
  //======================================================================
  function numericOverride(
    value: number | undefined, fallback: number | undefined, label: string
  ): number {
    const explicit = dimension(value, label);
    return explicit === 0 ? dimension(fallback, `construction ${label}`) : explicit;
  }

  function choice(
    value: string | undefined, fallback: string | undefined, label: string
  ): string {
    const configuredChoice = required(value, label);
    return configuredChoice === "Automatic" ? required(fallback, `construction ${label}`) : configuredChoice;
  }

  //======================================================================
  // Resolve materials without a fallback to error graphics
  //======================================================================
  function material(color: string): string {
    const rows = ct_tab_MaterialMapping.filter(row => row.in_ColorId === color);
    if (rows.length !== 1) throw new Error(`Expected one graphics material for ${color}.`);
    return required(rows[0].MaterialId, `graphics material for ${color}`);
  }

  //======================================================================
  // Validate the selection and calculate the filling fit
  //======================================================================
  try {
    if (m.mod_TypeElement_matrix?.PartView !== "FrontView") throw new Error("Select a front element for the panel wood frame.");
    const program = required(m.mod_Program, "program");
    const design = required(m.mod_PartDesign, "part design");
    const elementType = required(m.mod_TypeElement, "element type");
    const frameColor = required(m.mod_Color, "frame color");
    const configuredFill = required(m.mod_FrameFillingColor, "filling color");
    const fillType = required(m.mod_FrameFillingType, "filling type");
    if (configuredFill === "Automatic" || fillType === "Automatic") {
      throw new Error("Select an explicit filling colour and filling type.");
    }
    const fillColor = configuredFill === "LikeFrameColor" ? frameColor : configuredFill;
    const frameGrainGroup = required(m.mod_Color_matrix?.GrainGroupId, "frame colour grain group");
    const fillingGrainGroup = configuredFill === "LikeFrameColor"
      ? frameGrainGroup : required(m.mod_FrameFillingColor_matrix?.GrainGroupId, "filling colour grain group");
    const row = GlobalFunc.find_PanelWoodFrameConstruction(
      elementType, program, design, frameGrainGroup, fillingGrainGroup, fillType
    );
    if (!row) return { SchemaVersion: 1 as const, IsComplete: false as const, Errors: [] as string[] };
    const W = dimension(m.mod_Length, "front width");
    const H = dimension(m.mod_Width, "front height");
    const T = dimension(m.mod_Thickness, "frame thickness");
    const h = numericOverride(m.mod_FramePartsWidthHor, row.FramePartsWidthHor, "horizontal frame width");
    const v = numericOverride(m.mod_FramePartsWidthVert, row.FramePartsWidthVert, "vertical frame width");
    //if (fillType !== "Glass" && fillType !== "Wood") throw new Error("Unsupported filling type.");

    const tf = numericOverride(m.mod_FrameFillingThk, row.FrameFillingThk, "filling thickness");
    const frameType = choice(m.mod_FrameType, row.FrameType, "frame type");
    const horGrain = choice(m.mod_FrameHorGrainDirection, row.FrameHorGrainDirection, "horizontal grain");
    const vertGrain = choice(m.mod_FrameVertGrainDirection, row.FrameVertGrainDirection, "vertical grain");
    const fillGrain = choice(m.mod_FillingGrainDirection, row.FillingGrainDirection, "filling grain");
    const frameMaterial = material(frameColor);
    const fillingMaterial = material(fillColor);
    const edgeJointType = required(m.mod_EdgeJointType, "edge joint type");
    if (ct_tab_EdgeJointTypeConstruction.filter(edge => edge.in_EdgeJointType === edgeJointType).length !== 1) {
      throw new Error(`Invalid edge joint type: ${edgeJointType}.`);
    }
    const fixing = row.ConstructionType;
    if (fixing !== "Groove" && fixing !== "RebateBead") throw new Error("Unsupported filling construction.");
    const openingW = W - 2 * v;
    const openingH = H - 2 * h;

    const seatDepth = dimension(fixing === "Groove" ? row.GrooveDepth : row.RebateWidth, "filling engagement depth");
    const clearance = dimension(row.FillingClearance, "filling clearance");
    const seatZ = fixing === "Groove"
      ? dimension(row.GrooveZ(m, dimension(row.GrooveWidth, "groove width")), "groove position")
      : T - dimension(row.RebateDepth, "rebate depth");
    const seatWidth = fixing === "Groove" ? dimension(row.GrooveWidth, "groove width") : T - seatZ;
    const fillingZ = fixing === "Groove" ? seatZ + (seatWidth - tf) / 2 : seatZ;
    const fX = v - seatDepth + clearance / 2;
    const fY = h - seatDepth + clearance / 2;
    const fW = openingW + 2 * seatDepth - clearance;
    const fH = openingH + 2 * seatDepth - clearance;

    //======================================================================
    // Calculate the physical parts in front coordinates
    //======================================================================
    const parts: Part[] = [];
    const horRotation = horGrain === "Crosswise" ? 90 : 0;
    const vertRotation = vertGrain === "Lengthwise" ? 90 : 0;
    function add(
      Role: Role, X: number, Y: number, Z: number, Width: number, Height: number, Thickness: number,
      Material: string, Rotation: number, Path = "", Axis: Part["Axis"] = "z"
    ): void {
      parts.push({ Role, X, Y, Z, Width, Height, Thickness, Material, Rotation, Path, Axis });
    }

    // Only rebates need a cross-section in the preview. Grooves affect the filling fit above.
    function rebateProfile(span: number, mirrored: boolean, vertical: boolean): string {
      const edge = mirrored ? 0 : span;
      const ledge = mirrored ? seatDepth : span - seatDepth;
      const opposite = span - edge;
      const point = (a: number, b: number): string => vertical ? `${b},${a}` : `${a},${b}`;
      const points = [[opposite, 0], [edge, 0], [edge, seatZ], [ledge, seatZ], [ledge, T], [opposite, T]];
      return "M" + points.map(([a, b]) => point(a, b)).join(" L") + " Z";
    }

    if (frameType === "HeightCoveredWidth" || frameType === "WidthCoveredHeight") {
      const stilesThrough = frameType === "HeightCoveredWidth";
      const sideY = stilesThrough ? 0 : h;
      const sideH = stilesThrough ? H : openingH;
      const railX = stilesThrough ? v : 0;
      const railW = stilesThrough ? openingW : W;
      const hasRebate = fixing === "RebateBead";
      add("Left", 0, sideY, 0, v, sideH, T, frameMaterial, vertRotation,
        hasRebate ? rebateProfile(v, false, false) : "", hasRebate ? "y" : "z");
      add("Right", W - v, sideY, 0, v, sideH, T, frameMaterial, vertRotation,
        hasRebate ? rebateProfile(v, true, false) : "", hasRebate ? "y" : "z");
      add("Top", railX, H - h, 0, railW, h, T, frameMaterial, horRotation,
        hasRebate ? rebateProfile(h, true, true) : "", hasRebate ? "x" : "z");
      add("Btm", railX, 0, 0, railW, h, T, frameMaterial, horRotation,
        hasRebate ? rebateProfile(h, false, true) : "", hasRebate ? "x" : "z");
    } else if (frameType === "Mitre") {
      add("Left", 0, 0, 0, v, H, T, frameMaterial, vertRotation, `M0,0 V${H} L${v},${H-v} V${v} Z`);
      add("Right", W-v, 0, 0, v, H, T, frameMaterial, vertRotation, `M${v},0 V${H} L0,${H-v} V${v} Z`);
      add("Top", 0, H-h, 0, W, h, T, frameMaterial, horRotation, `M0,${h} H${W} L${W-h},0 H${h} Z`);
      add("Btm", 0, 0, 0, W, h, T, frameMaterial, horRotation, `M0,0 H${W} L${W-h},${h} H${h} Z`);
    } else {
      throw new Error("Unsupported frame type.");
    }
    add("Filling", fX, fY, fillingZ, fW, fH, tf, fillingMaterial, fillGrain === "Lengthwise" ? 90 : 0);
    if (fixing === "RebateBead") {
      const bw = dimension(row.BeadWidth, "bead width");
      const bt = dimension(row.BeadThickness, "bead thickness");
      const bz = fillingZ + tf;
      add("BeadLeft", fX, fY, bz, bw, fH, bt, frameMaterial, vertRotation);
      add("BeadRight", fX + fW - bw, fY, bz, bw, fH, bt, frameMaterial, vertRotation);
      add("BeadTop", fX + bw, fY + fH - bw, bz, fW - 2*bw, bw, bt, frameMaterial, horRotation);
      add("BeadBtm", fX + bw, fY, bz, fW - 2*bw, bw, bt, frameMaterial, horRotation);
    }
    const backMaterial = m.mod_BtmColor && m.mod_BtmColor !== "LikeMainColor" ? material(m.mod_BtmColor) : frameMaterial;
    function edgeMaterial(color: string | undefined): string {
      return color && !["NoEdge", "NoEdgeband", "LikeMainColor"].includes(color) ? material(color) : frameMaterial;
    }
    const edges = [edgeMaterial(m.mod_EdgeFrontColor), edgeMaterial(m.mod_EdgeBackColor),
      edgeMaterial(m.mod_EdgeLeftColor), edgeMaterial(m.mod_EdgeRightColor)];
    return {
      SchemaVersion: 1 as const, IsComplete: true as const, Errors: [] as string[],
      Width: W, Height: H, Thickness: T, FrameWidthHor: h, FrameWidthVert: v,
      FillingThickness: tf, EdgeJointType: edgeJointType, FrameType: frameType, Fixing: fixing,
      Grain: [horGrain, vertGrain, fillGrain].join("|"), Edges: edges,
      BackMaterial: backMaterial, Parts: parts
    };
  } catch (error: unknown) {
    return {
      SchemaVersion: 1 as const, IsComplete: false as const,
      Errors: [error instanceof Error ? error.message : String(error)]
    };
  }
}
