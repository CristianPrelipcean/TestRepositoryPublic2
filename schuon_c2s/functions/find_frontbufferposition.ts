find_FrontBufferPosition(OpeningDirection: string, FrontBufferType: string, FrontHeight: number, FrontWidth: number): ICT_tab_FrontBufferPosition[] | undefined{
  // HOMAG Digital
  // Create: 2026-11-24
  // By Ludwig Weber
  // Purpose: Schuon_C2S

  // Description:
  // Find the position settings of the front buffers in tab_FrontBufferPosition.
  // Returns all best matching rows; a more specific row wins against a row with "All".
  // The caller decides how several equally specific rows are handled.

  // Revisions:
// 2026-11-26 | Ludwig Weber | Integrate the status-free front buffer chain into Schuon_C2S.
  // 2026-11-24 | Ludwig Weber | Query the front buffer position settings.

  //======================================================================
  // Query parameters
  //======================================================================
  // Opening direction and buffer type accept the wildcard "All" in the table.
  const WildcardParams: { [key: string]: string } = {
    in_OpeningDirection: OpeningDirection,
    in_FrontBufferType: FrontBufferType
  };

  const FixedParams: { [key: string]: string } = {};

  // Range limits are inclusive (process_BasicTableQuery: Min <= value <= Max).
  const RangeParams: { [key: string]: { MinAttr: string; MaxAttr: string; Value: number } } = {
    "Range1": {
      MinAttr: "in_FrontHeightMin",
      MaxAttr: "in_FrontHeightMax",
      Value: FrontHeight
    },
    "Range2": {
      MinAttr: "in_FrontWidthMin",
      MaxAttr: "in_FrontWidthMax",
      Value: FrontWidth
    }
  };

  //======================================================================
  // Resolve shared height boundaries
  //======================================================================
  // For otherwise identical settings, a range starting at the current height owns
  // the boundary shared with the previous range. Standalone upper limits remain
  // inclusive. Genuine overlaps and duplicate rows still reach the ambiguity check.
  const positionSettings = ct_tab_FrontBufferPosition.filter((row: ICT_tab_FrontBufferPosition) =>
    row.in_FrontHeightMax !== FrontHeight || !ct_tab_FrontBufferPosition.some((next: ICT_tab_FrontBufferPosition) =>
      next.in_FrontHeightMin === FrontHeight
      && next.in_FrontHeightMin > row.in_FrontHeightMin
      && next.in_OpeningDirection === row.in_OpeningDirection
      && next.in_FrontBufferType === row.in_FrontBufferType
      && next.in_FrontWidthMin === row.in_FrontWidthMin
      && next.in_FrontWidthMax === row.in_FrontWidthMax
    )
  );

  //======================================================================
  // Query all best rows
  //======================================================================
  const UniqueOutput = false;
  const retVal: ICT_tab_FrontBufferPosition[] | undefined =
    GlobalFunc.process_BasicTableQuery(positionSettings, WildcardParams, FixedParams, RangeParams, UniqueOutput);

  if (retVal == undefined) {
    const Text = 'Opening direction: ' + OpeningDirection + ' | Buffer type: ' + FrontBufferType
      + ' | Front height: ' + FrontHeight + ' | Front width: ' + FrontWidth;
    const ErrorMessage = GlobalFunc.find_ErrorList('Error 15005', 1);
    logError(ErrorMessage.Message(Text));
  }
  return retVal;
}
