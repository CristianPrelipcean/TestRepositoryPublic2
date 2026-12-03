// HOMAG Digital
// Create: 2026-11-24
// By Lars Petersen
// Purpose: Schuon_C2S

// Description:
// CreateBuildPlan mc_FrontBuffer
// Read the front buffer result from mod_Information[0] and create per drill
// the processing graphics and the vertical drill part for the NC data on the back side.
// The module calculates no positions.

// Revisions:
// 2026-11-26 | Ludwig Weber | Integrate the status-free front buffer chain into Schuon_C2S.
// 2026-11-26 | Ludwig Weber | Remove obsolete preview status propagation and guards.
// 2026-11-24 | Ludwig Weber | Create front buffer drill graphics and NC drill parts.
// 2026-11-24 | Ludwig Weber | Set the mandatory part attribute pa_DrillQty (app import r01: "Attribute pa_DrillQty not set in part part_DrillVert").


//======================================================================
// Result contract and validation
//======================================================================
interface FrontBufferDrillData {
  Side: "Left" | "Right";
  X: number;
  Y: number;
  Diameter: number;
  Depth: number;
  TableData: ICT_tab_HardwareDrillVertLibrary;
}

function isRecord(value: unknown): value is { [key: string]: unknown } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

// Returns the validated drills or a reason why the result is not usable.
function readDrills(raw: unknown): { Drills: FrontBufferDrillData[]; Reason: string } {
  const invalid = (reason: string) => ({ Drills: [] as FrontBufferDrillData[], Reason: reason });
  if (typeof raw !== "string" || raw.trim() === "") return invalid("mod_Information[0] is empty.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error: unknown) {
    return invalid("mod_Information[0] is no valid JSON.");
  }
  if (!isRecord(parsed)) return invalid("The result is no object.");
  if (parsed['Version'] !== 1) return invalid("Unsupported result version: " + String(parsed['Version']));
  if (parsed['IsComplete'] !== true) return invalid("The result is not complete.");

  const drills = parsed['Drills'];
  if (!Array.isArray(drills) || drills.length === 0) return invalid("The result contains no drills.");

  const validated: FrontBufferDrillData[] = [];
  for (let i = 0; i < drills.length; i++) {
    const drill: unknown = drills[i];
    if (!isRecord(drill)) return invalid("Drill " + i + " is no object.");
    const side = drill['Side'];
    const x = drill['X'];
    const y = drill['Y'];
    const diameter = drill['Diameter'];
    const depth = drill['Depth'];
    const tableData = drill['TableData'];
    if (side !== "Left" && side !== "Right") return invalid("Drill " + i + ": invalid side.");
    if (typeof x !== "number" || !Number.isFinite(x) || typeof y !== "number" || !Number.isFinite(y)) {
      return invalid("Drill " + i + ": invalid position.");
    }
    if (!isPositiveNumber(diameter) || !isPositiveNumber(depth)) return invalid("Drill " + i + ": invalid diameter or depth.");
    if (!isRecord(tableData) || !isPositiveNumber(tableData['DU']) || !isPositiveNumber(tableData['TI'])
      || typeof tableData['matrix_BM'] !== "string") {
      return invalid("Drill " + i + ": invalid table data.");
    }
    validated.push({
      Side: side, X: x, Y: y, Diameter: diameter, Depth: depth,
      TableData: tableData as unknown as ICT_tab_HardwareDrillVertLibrary
    });
  }
  return { Drills: validated, Reason: "" };
}

try {

  //======================================================================
  // Read the result
  //======================================================================
  const information = this.mod_Information;
  const checked = readDrills(Array.isArray(information) ? information[0] : undefined);
  if (checked.Reason !== "") {
    const ErrorMessage = GlobalFunc.find_ErrorList('Error 21012', 1);
    logError(ErrorMessage.Message(checked.Reason));
    return;
  }

  //======================================================================
  // Create graphics and drill parts
  //======================================================================
  for (const drill of checked.Drills) {

    // Processing graphics on the back side; the circle is centred on the drill.
    const elemGraphics = this.addpart_ProcessingGraphics(drill.X, drill.Y, -0.5, drill.Diameter / 2, drill.Diameter / 2, drill.Depth);
    if (!elemGraphics) {
      const ErrorMessage = GlobalFunc.find_ErrorList('Error 21013', 1);
      logError(ErrorMessage.Message('Processing graphics part could not be created.'));
      return;
    }
    const svgPath = '<svg><circle cx="0" cy="0" r="' + drill.Diameter / 2 + '" /></svg>';
    elemGraphics.extrude(svgPath, 'z');
    GlobalFunc.process_AddMaterial(this, elemGraphics, 'Processing', 'None', this.g.basic_ProcessingBufferDrillColor);

    // Drill part: origin in the drill centre, size 1 x 1 x 1 at z = -1 (back side).
    // The table data makes the NC touch use the part position as the drill centre.
    const elemDrill = this.addpart_DrillVert(drill.X, drill.Y, -1, 1, 1, 1);
    if (!elemDrill) {
      const ErrorMessage = GlobalFunc.find_ErrorList('Error 21013', 1);
      logError(ErrorMessage.Message('Drill part could not be created.'));
      return;
    }
    elemDrill.pa_ProcessingTableData = drill.TableData;
    elemDrill.pa_Diameter = drill.Diameter;
    elemDrill.pa_DrillDepth = drill.Depth;
    // pa_DrillQty is mandatory on part_DrillVert; it holds the number of drills of this front buffer.
    elemDrill.pa_DrillQty = checked.Drills.length;
  }
}

// Log the error and stop execution if any function call fails
catch (error: unknown) {
  const ErrorMessage = GlobalFunc.find_ErrorList('Error 21013', 1);
  logError(ErrorMessage.Message(error instanceof Error ? error.message : String(error)));
  return;
}
