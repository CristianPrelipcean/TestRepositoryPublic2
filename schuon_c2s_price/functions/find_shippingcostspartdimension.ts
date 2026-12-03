find_ShippingCostsPartDimension(largestPartDimension: number,  orderDate: Date): number{
  let retEntry = ct_tab_ShippingCostsPartDimension.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined && p.in_LargestPartDimensionMin! <= largestPartDimension && p.in_LargestPartDimensionMax >= largestPartDimension&& new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
  
	if (retEntry == undefined) {
    logError("Could not find entry in ct_ShippingCostsPartDimension for value: " + largestPartDimension + " - " + orderDate.toDateString());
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