find_BoardPrice(TopColor: string, BtmColor: string, BoardThk: number, orderDate: Date): ICT_tab_BoardPrice | undefined {

  let retEntry = ct_tab_BoardPrice.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined && p.in_TopColor == TopColor && p.in_BtmColor == BtmColor && p.in_BoardThk == BoardThk && new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
  
	if (retEntry == undefined) {
		logError("Could not find entry in tab_BoardPrice for values: " + TopColor + " - " + BtmColor + " - " + BoardThk + " - " + orderDate.toDateString());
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