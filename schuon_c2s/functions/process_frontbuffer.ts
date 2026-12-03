process_FrontBuffer(m: adc_me_FrontBuffer){
  // HOMAG Digital
  // Create: 2026-11-24
  // By Lars Petersen
  // Purpose: Schuon_C2S

  // Description:
  // Evaluate the front buffer configuration of me_FrontBuffer.
  // Resolve the drill data and the buffer positions from the tables,
  // calculate one vertical drill per buffer and validate all drills.
  // The function creates no modules and no parts; it returns a stable result object.

  // Revisions:
// 2026-11-26 | Ludwig Weber | Integrate the status-free front buffer chain into Schuon_C2S.
  // 2026-11-24 | Ludwig Weber | Calculate front buffer positions and drill data.

  //======================================================================
  // Result contract
  //======================================================================
  // Coordinates are module coordinates in mm: X along mod_Length (left edge X = 0
  // seen from the front side), Y along mod_Width (Y = 0 at the bottom edge).
  type FrontBufferSide = "Left" | "Right";

  interface FrontBufferDrill {
    Side: FrontBufferSide;
    X: number;
    Y: number;
    Diameter: number;
    Depth: number;
    TableData: ICT_tab_HardwareDrillVertLibrary;
  }

  interface FrontBufferResult {
    Version: number;
    IsComplete: boolean;
    Errors: string[];
    Warnings: string[];
    Sides: FrontBufferSide[];
    Descriptor: string;
    PositionsY: number[];
    EdgeDistanceLeft: number | null;
    EdgeDistanceRight: number | null;
    Drills: FrontBufferDrill[];
  }

  const result: FrontBufferResult = {
    Version: 1,
    IsComplete: false,
    Errors: [],
    Warnings: [],
    Sides: [],
    Descriptor: "",
    PositionsY: [],
    EdgeDistanceLeft: null,
    EdgeDistanceRight: null,
    Drills: []
  };

  //======================================================================
  // Helper functions
  //======================================================================
  // Build a message from tab_ErrorList. find_ErrorList reports a missing ID itself (Error 15001).
  function message(errorId: string, text: string): string {
    const entry = GlobalFunc.find_ErrorList(errorId, 1);
    return entry ? entry.Message(text) : errorId + ": " + text;
  }

  function isFiniteNumber(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value);
  }

  function isPositiveNumber(value: unknown): value is number {
    return isFiniteNumber(value) && value > 0;
  }

  function sideOffset(side: FrontBufferSide): unknown {
    return side === "Left" ? m.mod_FrontBufferLeftOffsetX : m.mod_FrontBufferRightOffsetX;
  }

  try {

    //======================================================================
    // Step 1: Opening direction and buffer sides
    //======================================================================
    // Left opening -> buffers on the right; right opening -> left; drawer front -> both sides.
    const openingDirection = m.mod_OpeningDirection;
    if (openingDirection === "Left") {
      result.Sides = ["Right"];
    } else if (openingDirection === "Right") {
      result.Sides = ["Left"];
    } else if (openingDirection === "Front") {
      result.Sides = ["Left", "Right"];
    } else {
      result.Errors.push(message("Error 40008", "Opening direction: " + String(openingDirection)));
      return result;
    }

    //======================================================================
    // Step 2: Dimensions, buffer type and side offsets
    //======================================================================
    const length = m.mod_Length;
    const width = m.mod_Width;
    const thickness = m.mod_Thickness;
    if (!isPositiveNumber(length) || !isPositiveNumber(width) || !isPositiveNumber(thickness)) {
      result.Errors.push(message("Error 40009",
        "Length: " + String(length) + " | Width: " + String(width) + " | Thickness: " + String(thickness)));
      return result;
    }

    const bufferType = typeof m.mod_FrontBufferType === "string" ? m.mod_FrontBufferType.trim() : "";
    if (bufferType === "") {
      result.Errors.push(message("Error 40010", ""));
      return result;
    }

    // The offset of a side with buffers is mandatory. The offset of a side without buffers
    // is ignored; a value other than 0, a missing or an invalid value creates a warning.
    const offsets: { Left: number; Right: number } = { Left: 0, Right: 0 };
    const allSides: FrontBufferSide[] = ["Left", "Right"];
    for (const side of allSides) {
      const offset = sideOffset(side);
      const isActive = result.Sides.includes(side);
      if (isActive) {
        if (!isFiniteNumber(offset)) {
          result.Errors.push(message("Error 40011", "Side: " + side + " | Offset: " + String(offset)));
        } else {
          offsets[side] = offset;
        }
      } else if (!isFiniteNumber(offset) || offset !== 0) {
        result.Warnings.push(message("Warning 40012", "Side: " + side + " | Offset: " + String(offset)));
      }
    }
    if (result.Errors.length > 0) {
      return result;
    }

    //======================================================================
    // Step 3: Drill data from the processing tables
    //======================================================================
    // Chain: buffer type -> tab_ObjectMapping -> tab_ProcessingMapping -> tab_HardwareDrillVertLibrary.
    // Exactly one vertical drill per buffer is expected.
    const objectMapping = GlobalFunc.find_ObjectMapping(bufferType);
    const processingItem = objectMapping ? objectMapping.ProcessingItem : undefined;
    if (typeof processingItem !== "string" || processingItem.trim() === "") {
      result.Errors.push(message("Error 40013", "tab_ObjectMapping | Object: " + bufferType));
      return result;
    }

    const processingRows = GlobalFunc.find_ProcessingMapping(processingItem);
    if (!Array.isArray(processingRows) || processingRows.length !== 1) {
      result.Errors.push(message("Error 40013", "tab_ProcessingMapping | Processing item: " + processingItem
        + " | Rows: " + (Array.isArray(processingRows) ? processingRows.length : 0)));
      return result;
    }
    const processing = processingRows[0];
    const processingId = processing.ProcessingId;
    if (processing.ProcessingLibrary !== "DrillVertical" || typeof processingId !== "string" || processingId.trim() === "") {
      result.Errors.push(message("Error 40014", "Processing item: " + processingItem
        + " | Processing library: " + String(processing.ProcessingLibrary) + " | Processing id: " + String(processingId)));
      return result;
    }

    // in_TypeElement is a fixed query key; it is no availability check of the part type.
    const drillRows = GlobalFunc.find_HardwareDrillVertLibrary(processingId, "Fronts");
    if (!Array.isArray(drillRows) || drillRows.length !== 1) {
      result.Errors.push(message("Error 40013", "tab_HardwareDrillVertLibrary | Processing id: " + processingId
        + " | Type element: Fronts | Rows: " + (Array.isArray(drillRows) ? drillRows.length : 0)));
      return result;
    }
    const drillData = drillRows[0];
    const diameter = drillData.DU;
    const depth = drillData.TI;
    if (drillData.XA !== 0 || drillData.YA !== 0 || !isPositiveNumber(diameter) || !isPositiveNumber(depth)) {
      result.Errors.push(message("Error 40014", "Processing id: " + processingId
        + " | XA: " + String(drillData.XA) + " | YA: " + String(drillData.YA)
        + " | DU: " + String(diameter) + " | TI: " + String(depth)));
      return result;
    }

    //======================================================================
    // Step 4: Position settings and descriptor
    //======================================================================
    // mod_Width is the front height, mod_Length the front width.
    const positionRows = GlobalFunc.find_FrontBufferPosition(openingDirection, bufferType, width, length);
    const positionText = "Opening direction: " + openingDirection + " | Buffer type: " + bufferType
      + " | Front height: " + width + " | Front width: " + length;
    if (positionRows === undefined || positionRows.length === 0) {
      result.Errors.push(message("Error 40015", positionText));
      return result;
    }
    if (positionRows.length > 1) {
      result.Errors.push(message("Error 40016", positionText + " | Rows: " + positionRows.length));
      return result;
    }
    const position = positionRows[0];
    const edgeDistance = position.FrontBufferEdgeDistanceX;
    if (!isFiniteNumber(edgeDistance)) {
      result.Errors.push(message("Error 40017", positionText + " | Edge distance: " + String(edgeDistance)));
      return result;
    }

    // Automatic uses the table descriptor; any other value overrides it. No fallback to the table
    // descriptor for an empty or invalid override.
    const descriptorSetting = typeof m.mod_FrontBufferDescriptor === "string" ? m.mod_FrontBufferDescriptor.trim() : "";
    const tableDescriptor = typeof position.FrontBufferDescriptor === "string" ? position.FrontBufferDescriptor.trim() : "";
    const descriptor = descriptorSetting === "Automatic" ? tableDescriptor : descriptorSetting;
    result.Descriptor = descriptor;
    if (descriptor === "") {
      result.Errors.push(message("Error 40018", "Descriptor setting: " + String(m.mod_FrontBufferDescriptor)
        + " | Table descriptor: " + String(position.FrontBufferDescriptor)));
      return result;
    }

    // process_Descriptor reports its own parsing error and returns no position in that case.
    const positionsY = GlobalFunc.process_Descriptor(descriptor, width);
    if (!Array.isArray(positionsY) || positionsY.length === 0 || !positionsY.every((value: number) => isFiniteNumber(value))) {
      result.Errors.push(message("Error 40019", "Descriptor: " + descriptor + " | Front height: " + width));
      return result;
    }
    result.PositionsY = positionsY.slice();

    //======================================================================
    // Step 5: Edge distance per side
    //======================================================================
    // Measured from the respective edge to the drill centre; a positive offset increases the distance.
    if (result.Sides.includes("Left")) {
      result.EdgeDistanceLeft = edgeDistance + offsets.Left;
    }
    if (result.Sides.includes("Right")) {
      result.EdgeDistanceRight = edgeDistance + offsets.Right;
    }

    //======================================================================
    // Step 6: Drills
    //======================================================================
    for (const side of result.Sides) {
      const x = side === "Left" ? result.EdgeDistanceLeft : (result.EdgeDistanceRight === null ? null : length - result.EdgeDistanceRight);
      if (x === null) {
        continue;
      }
      for (const y of result.PositionsY) {
        result.Drills.push({ Side: side, X: x, Y: y, Diameter: diameter, Depth: depth, TableData: drillData });
      }
    }

    //======================================================================
    // Step 7: Validate the drills
    //======================================================================
    // Each drill must lie completely on the front.
    const radius = diameter / 2;
    for (const drill of result.Drills) {
      const isOnFront = drill.X - radius > 0 && drill.X + radius < length
        && drill.Y - radius > 0 && drill.Y + radius < width;
      if (!isOnFront) {
        result.Errors.push(message("Error 40020", "Side: " + drill.Side + " | X: " + drill.X + " | Y: " + drill.Y
          + " | Diameter: " + diameter + " | Length: " + length + " | Width: " + width));
      }
    }

    // Front buffers never create through holes.
    if (depth >= thickness) {
      result.Errors.push(message("Error 40021", "Depth: " + depth + " | Thickness: " + thickness));
    }

    // All pairs are checked because process_Descriptor may return unordered positions on small fronts.
    for (let i = 0; i < result.Drills.length; i++) {
      for (let j = i + 1; j < result.Drills.length; j++) {
        const a = result.Drills[i];
        const b = result.Drills[j];
        const distance = Math.hypot(a.X - b.X, a.Y - b.Y);
        if (distance <= diameter) {
          result.Errors.push(message("Error 40022", "Drill 1: " + a.X + "/" + a.Y + " | Drill 2: " + b.X + "/" + b.Y
            + " | Distance: " + distance + " | Diameter: " + diameter));
        }
      }
    }

    //======================================================================
    // Step 8: Completion
    //======================================================================
    result.IsComplete = result.Errors.length === 0;
    return result;
  }

  // An unexpected exception must not produce a seemingly complete result.
  catch (error: unknown) {
    result.IsComplete = false;
    result.Errors.push(message("Error 40023", error instanceof Error ? error.message : String(error)));
    return result;
  }
}
