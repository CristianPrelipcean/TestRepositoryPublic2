// HOMAG Digital
// Create: 2026-11-24
// By Lars Petersen
// Purpose: Schuon_C2S

// Description:
// AfterDataCompletion me_FrontBuffer
// Check the part view, call process_FrontBuffer and create mc_FrontBuffer
// only for a complete result. The result is passed as JSON in mod_Information[0].
// Old results are not removed explicitly: the construction child is created anew in
// every calculation, so an incomplete result leaves no drills behind.

// Revisions:
// 2026-11-26 | Ludwig Weber | Integrate the status-free front buffer chain into Schuon_C2S.
// 2026-11-26 | Ludwig Weber | Remove obsolete preview status propagation and guards.
// 2026-11-24 | Ludwig Weber | Orchestrate the front buffer calculation.


//======================================================================
// Part view check
//======================================================================
// Only the matrix value PartView is checked, not the part type value. Back walls with
// FrontView are accepted on purpose. The check also applies under md_Part.
const partView = this.mod_TypeElement_matrix?.PartView;
if (partView !== "FrontView") {
  const ErrorMessage = GlobalFunc.find_ErrorList('Error 22002', 1);
  logError(ErrorMessage.Message('Type element: ' + String(this.mod_TypeElement) + ' | Part view: ' + String(partView)));
  return;
}

try {

  //======================================================================
  // Calculate the front buffers
  //======================================================================
  const result = GlobalFunc.process_FrontBuffer(this);

  // Warnings do not stop the output; logWarning is not visible in the app.
  for (const warning of result.Warnings) {
    logError(warning);
  }

  if (!result.IsComplete) {
    for (const error of result.Errors) {
      logError(error);
    }
    return;
  }

  //======================================================================
  // Create the construction module and pass the result
  //======================================================================
  const frontBuffer = this.addOD_M_mc_FrontBuffer();
  frontBuffer.setOrigin(0, 0, 0);
  frontBuffer.mod_Information[0] = JSON.stringify(result);

}

// Log the error and stop execution if the module can not be inserted
catch (error: unknown) {
  const ErrorMessage = GlobalFunc.find_ErrorList('Error 22003', 1);
  logError(ErrorMessage.Message(error instanceof Error ? error.message : String(error)));
  return;
}
