generate_PositionNumbers(item: OM.Base, g: IGlobalVars): void {
  function formatPositionNumber(num: number): string {
    return (g.basic_PositionNumberPrefix ?? '') +
      Intl.NumberFormat("en-us",
        { maximumFractionDigits: 0, minimumIntegerDigits: g.basic_PositionNumberMinDigits, useGrouping: false }
      ).format(num);
  }

  let currentPositionNumber = g.basic_PositionNumberStartFrom;
  let groups = GlobalFunc.get_AllGroups(item);
  for (const grp of groups) {
    const positions = GlobalFunc.get_AllPositions(grp, false);

    // check if we have already the BOM data present...
    for (const pos of positions) {
      if (pos.isHidden === true) {
        // Skip hidden positions
        continue;
      }

      if (pos.items) {
        let subPosIdx = 0;
        const subPositions = GlobalFunc.get_AllPositions(pos, true);
        for (const subPos of subPositions) {
          if (subPos.isHidden === true) {
            // Skip hidden positions
            continue;
          }

          // Set position number (for all position types)
          subPosIdx++;
          subPos.name = formatPositionNumber(currentPositionNumber) + ' - ' + subPosIdx;
          subPos.positionNumber = subPos.name;
        }
      }

      // Set position number (for all position types)
      pos.name = formatPositionNumber(currentPositionNumber);
      pos.positionNumber = pos.name;
      currentPositionNumber += g.basic_PositionNumberStep;
    }
  }
}