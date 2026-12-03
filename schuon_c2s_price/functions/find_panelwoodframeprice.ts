find_PanelWoodFramePrice(FrameFillingType: string, orderDate: Date): ICT_tab_PanelWoodFramePrice | undefined {

  let retEntry = ct_tab_PanelWoodFramePrice.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined && p.in_FrameFillingType == FrameFillingType && new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
  
	if (retEntry == undefined) {
		logError("Could not find entry in tab_PanelWoodFramePrice: " + FrameFillingType + " - " + orderDate.toDateString());
		return undefined;
	}
	else {

		if (retEntry.PricePerSquareMeter) {
			return retEntry;
		}

		else {
			return undefined;
		}
	}
}