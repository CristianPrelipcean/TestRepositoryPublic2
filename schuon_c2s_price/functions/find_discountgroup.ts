find_DiscountGroup(CustomerNumber: string|undefined, g: IGlobalVars, orderDate: Date ):string{
  let retEntry = ct_tab_DiscountGroup.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined && p.in_CustomerNumber == CustomerNumber && new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
  
  if (retEntry == undefined) {
    logError("Could not find entry in ct_tab_DiscountGroup for value: " + CustomerNumber + " - " + orderDate.toDateString());
    return g.basic_DiscountGroup;
  }
  
  return retEntry.DiscountGroup ?? "";
}
