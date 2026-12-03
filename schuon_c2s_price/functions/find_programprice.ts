find_ProgramPrice(Program: string,  PartDesign: string, orderDate: Date): number{
  let retEntry = ct_tab_ProgramPrice.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined &&p.in_Program == Program && p.in_PartDesign == PartDesign && new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
  
	if (retEntry == undefined) {
		logError("Could not find entry in tab_BoardPrice for values: " + Program + " - " + PartDesign + " - " + orderDate.toDateString());
		return 0;
	}
	else {

		if (retEntry.ProgramPrice) {
			return retEntry.ProgramPrice;
		}

		else {
			return 0;
		}
	}
}