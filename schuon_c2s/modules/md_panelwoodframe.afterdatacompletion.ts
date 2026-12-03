// HOMAG Digital
// Create: 2026-11-26
// By Ludwig Weber
// Purpose: Schuon_C2S

// Description:
// Resolve the configuration dummy and pass it to the shared construction.

// Revisions:
// 2026-11-26 | Ludwig Weber | Remove obsolete preview status propagation and guards.
// 2026-11-26 | Ludwig Weber | Add the panel wood frame configuration dummy.
// 2026-11-18 | Ludwig Weber | Orchestrate the panel wood frame.
// 2026-11-18 | Ludwig Weber | Pass the processing preview mode directly to children.


//======================================================================
// Resolve configuration and create the construction module
//======================================================================
this.mod_Information[0] = "";
try {
  const result = GlobalFunc.process_PanelWoodFrameConstruction(this);
  if (!result.IsComplete) {
    for (const message of result.Errors) logError(message);
    return;
  }
  const snapshot = JSON.stringify(result);
  const child = this.addOD_M_mc_PanelWoodFrame01(0);
  child.mod_Information[0] = snapshot;
  this.mod_Information[0] = snapshot;
  this._posData.set("width", result.Width);
  this._posData.set("height", result.Height);
  this._posData.set("depth", result.Thickness);
  this._posData.set("color", this.mod_Color);
} catch (error: unknown) {
  logError(error instanceof Error ? error.message : String(error));
}
