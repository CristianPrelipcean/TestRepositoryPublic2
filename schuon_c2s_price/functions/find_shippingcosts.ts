find_ShippingCosts(TotalPrice: number,  orderDate: Date): number{
  let retEntry = ct_tab_ShippingCosts.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined && p.in_TotalPriceMin! <= TotalPrice && p.in_TotalPriceMax! > TotalPrice&& new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
  
	if (retEntry == undefined) {
    logError("Could not find entry in ct_ShippingCosts for value: " + TotalPrice + " - " + orderDate.toDateString());
    return 0;
  }
  else {

		if (retEntry.ShippingCosts) {
			return retEntry.ShippingCosts;
		}

		else {
			return 0;
		}
	}
}