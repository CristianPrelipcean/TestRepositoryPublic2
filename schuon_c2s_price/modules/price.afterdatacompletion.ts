  if (!this.orderData) {
    logError("Order data is missing!");
    return;
  }

  const language = this.orderData.customerLanguage!;

  const customerNumber = this.orderData.customerNumberExternal;

  const orderDate = new Date(this.orderData.orderDate!);

  let groups = GlobalFunc.get_AllGroups(this.orderData!);
  for (const grp of groups) {
    const positions = GlobalFunc.get_AllPositions(grp);

    // check if we have already the BOM data present...
    for (const pos of positions) {
      // Only expect ConfigurationPositions here
      if (pos instanceof OM.ConfigurationPosition) {
        
        // Check if this position needs really BOM or if it can be calculated directly
        if (GlobalFunc.add_PriceForPosition(pos, this.g, 1, customerNumber, grp, orderDate, language) === true) {
          // We have already the price data without needing BOM data
          continue;
        }
        
      }
    }

  }  // foreach groups

  // Generate the position numbers for all positions (also the ones we have generated now)
  GlobalFunc.generate_PositionNumbers(this.orderData!, this.g);

  // Calculate the group prices and the total price for the order
  GlobalFunc.calculate_FinalPrices(this.orderData!, this.g, orderDate, language);
  