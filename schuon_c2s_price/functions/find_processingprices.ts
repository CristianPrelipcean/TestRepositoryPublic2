find_ProcessingPrices(Name:string, Diameter:number, orderDate: Date):ICT_tab_ProcessingPrices{
	let retEntry = ct_tab_ProcessingPrices.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined &&p.in_Name == Name && p.in_DiameterMin <= Diameter && p.in_DiameterMax >= Diameter&& new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
	if (retEntry == undefined) {
		logError("Could not find entry in tab_ProcessingPrice for values: " + Name + " - " + Diameter + " - " +  orderDate.toDateString());
  }
  
	return retEntry!;
}