calculate_FinalPrices(orderData: OM.OrderDetails, g: IGlobalVars, orderDate: Date, language: string): void {

  // Calculate the group prices
  let orderTotalPrice: number = 0;
  let largestPartDimension: number = 0;

  const groups = GlobalFunc.get_AllGroups(orderData);

  for (const grp of groups) {
    const totalPrice = GlobalFunc.get_AllTotalPrice(grp);

    if (totalPrice) {
      let grpTotalPrice = new OM.Price();
      grpTotalPrice.priceType = OM.PriceTypeEnum.Total;
      grpTotalPrice.currency = g.basic_Currency;
      grpTotalPrice.totalPrice = totalPrice;
      grp.items.push(grpTotalPrice);

      orderTotalPrice += totalPrice;
    }
  }

 // Determine the largest dimension in the entire order
  const positions = GlobalFunc.get_AllPositions(orderData);

  positions.forEach(pos => {
    let position = pos as OM.ConfigurationPosition;

    if (!position) {
      return;
    }

    position.attributes?.forEach(attribute => {
      if (
        attribute.name == "mod_Length" ||
        attribute.name == "mod_Width"
      ) {
        const value = Number(attribute.value);

        if (value > largestPartDimension) {
          largestPartDimension = value;
        }
      }
    });
  });

  // Add order total price
  if (orderTotalPrice > 0) {
    let netTotalPrice = new OM.Price();
    netTotalPrice.priceType = OM.PriceTypeEnum.NetTotal;
    netTotalPrice.totalPrice = orderTotalPrice;
    netTotalPrice.currency = g.basic_Currency;
    orderData.items.push(netTotalPrice);
  }

  // Add shipping costs
  {
    // Find shipping address
    const pickUpaddr = orderData.addresses?.find(
      p =>
        p.type == "Delivery" &&
        p.name == "PICK UP, MS Schuon GmbH"
    );

    let shipping = 0;
    let shippingPrice = new OM.Price();

    if (!pickUpaddr) {

      // Free shipping for orders of basic setting or more
      if (orderTotalPrice >= g.basic_FreeShippingValue && largestPartDimension >= g.basic_OversizeSurchargeDimension) {
        shipping = 80;
      }

      else if (orderTotalPrice >= g.basic_FreeShippingValue && largestPartDimension < g.basic_OversizeSurchargeDimension) {
        shipping = 0;
      }

      /*
      // Below the base order value, calculate freight charges based on the largest dimension
      else {
        if (largestPartDimension < 1200) {
          shipping = 80;
        }
        else if (largestPartDimension < 1600) {
          shipping = 95;
        }
        else if (largestPartDimension < 2400) {
          shipping = 150;
        }
        else {
          shipping = 230;
        }
      }
      */

      // Below the base order value, determine freight charges from table based on the largest dimension
      else {
        shipping = GlobalFunc.find_ShippingCostsPartDimension(largestPartDimension, orderDate);
    }

    }
    else {
      shippingPrice.notes = "Abholung";
    }

    orderTotalPrice += shipping;

    shippingPrice.priceType = OM.PriceTypeEnum.Shipping;
    shippingPrice.totalPrice = shipping;
    shippingPrice.currency = g.basic_Currency;
    orderData.items.push(shippingPrice);
  }

  // Add tax
  if (g.basic_TaxRate > 0 && orderTotalPrice > 0) {
    const taxAmount =
      orderTotalPrice * (g.basic_TaxRate / 100);

    orderTotalPrice += taxAmount;

    let taxPrice = new OM.Price();
    taxPrice.priceType = OM.PriceTypeEnum.Tax;
    taxPrice.totalPrice = taxAmount;
    taxPrice.currency = g.basic_Currency;
    taxPrice.notes = `${g.basic_TaxRate}%`;
    orderData.items.push(taxPrice);
  }

  // Add total price
  if (orderTotalPrice > 0) {
    let totalPrice = new OM.Price();
    totalPrice.priceType = OM.PriceTypeEnum.Total;
    totalPrice.totalPrice = orderTotalPrice;
    totalPrice.currency = g.basic_Currency;
    orderData.items.push(totalPrice);
  }
}