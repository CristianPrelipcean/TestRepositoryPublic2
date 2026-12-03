find_Discount(DiscountGroup: string, orderDate: Date): ICT_tab_Discount{
  
  let retEntry = ct_tab_Discount.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined && p.in_DiscountGroup == DiscountGroup && new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
  
  if (retEntry == undefined) {
    logError("Could not find entry in ct_tab_Discount for value: " + DiscountGroup + " - " + orderDate.toDateString() );
  }

  return retEntry!;
}