add_PriceForPosition(pos: OM.Position, g: IGlobalVars, priceFactor: number, customerNumber: string | undefined, parent: OM.Base, orderDate: Date, language: string): boolean {

  const position = pos as OM.ConfigurationPosition;

  if (!position) {
    return true;
  }

  // Helper function to retrieve attribute values
  function getAttributeValue(attributeName: string, defaultValue: any): any {
    const attribute = position.attributes?.find(a => a.name === attributeName);
    return attribute?.value ?? defaultValue;
  }

  // Helper function to add the calculated price
  function addPrice(price: number): void {
    if (price > 0) {
      const p = new OM.Price();
      p.currency = g.basic_Currency;
      p.unitPrice = price;
      p.totalPrice = p.unitPrice * position.quantity;
      p.priceType = OM.PriceTypeEnum.Total;
      position.items ??= [];
      position.items.push(p);
    }
  }

  // Read common attributes
  const Color = getAttributeValue("mod_Color", "none");
  const Program = getAttributeValue("mod_Program", "none");
  const BtmColor = getAttributeValue("mod_BtmColor", "none");
  const Thk = Number(getAttributeValue("mod_Thickness", 0));
  const PartDesign = getAttributeValue("FlatPanel", "none");
  const FrameFillingType = getAttributeValue("mod_FrameFillingType", "none");
  const Width = Number(getAttributeValue("mod_Width", 0));
  const Length = Number(getAttributeValue("mod_Length", 0));

  // ================================================================
  // Panel Wood Frame
  // ================================================================
  if (position.moduleId === "mr_PanelWoodFrame") {

    // Add positions for processing and also add prices for this
    GlobalFunc.addPriceAddProcessingPositionsAndPrices(parent, position, g, orderDate, language);

    // Find Panel Wood Frame price
    const sqmPrice = GlobalFunc.find_PanelWoodFramePrice(FrameFillingType, orderDate)?.PricePerSquareMeter;

    if (sqmPrice !== undefined) {

      // Calculate sqm
      const sqm = (Length * Width) / 1_000_000;

      // Calculate board price
      const BoardPrice = sqm * sqmPrice;

      // Find DiscountGroup
      const DiscountGroup = GlobalFunc.find_DiscountGroup(customerNumber, g, orderDate);

      // Find Discount
      const Discount = GlobalFunc.find_Discount(DiscountGroup, orderDate).DiscountFactor;

      // Find ProgramPrice
      const ProgramPrice = GlobalFunc.find_ProgramPrice(Program, "WoodFrame", orderDate);

      // Calculate unit price
      const price = BoardPrice * Discount + ProgramPrice;

      addPrice(price);
    }

    return true;
  }

  // ================================================================
  // End Panel / Filler Panel
  // ================================================================
  if (position.moduleId === "cmr_EndPanel" || position.moduleId === "cmr_FillerPanel") {

    // Add positions for processing and also add prices for this
    GlobalFunc.addPriceAddProcessingPositionsAndPrices(parent, position, g, orderDate, language);

    // Find PriceGroup
    const PriceGroup = GlobalFunc.find_BoardPrice(Color, BtmColor, Thk, orderDate)?.PriceGroup;

    const articleNumber = position.articleNumber;

    if (!articleNumber) {
      logWarning(`No article number defined for ${position.moduleId}`);
      return true;
    }

    if (PriceGroup !== undefined) {

      // Find article unit price
      const price = GlobalFunc.find_ArticlePrices(articleNumber, PriceGroup, Length, Width, position.quantity, orderDate);

      addPrice(price);
    }

    return true;
  }

  // ================================================================
  // Part
  // ================================================================
  if (position.moduleId === "mr_Part") {

    // Find BoardPrice
    const sqmPrice = GlobalFunc.find_BoardPrice(Color, BtmColor, Thk, orderDate)?.PricePerSquareMeter;

    if (sqmPrice !== undefined) {

      // Calculate sqm
      const sqm = (Length * Width) / 1_000_000;

      // Calculate board price
      const BoardPrice = sqm * sqmPrice;

      // Find DiscountGroup
      const DiscountGroup = GlobalFunc.find_DiscountGroup(customerNumber, g, orderDate);

      // Find Discount
      const Discount = GlobalFunc.find_Discount(DiscountGroup, orderDate).DiscountFactor;

      // Find ProgramPrice
      const ProgramPrice = GlobalFunc.find_ProgramPrice(Program, "None", orderDate);

      // Calculate unit price
      const price = BoardPrice * Discount + ProgramPrice;

      addPrice(price);
    }

    // Add positions for processing and also add prices for this
    GlobalFunc.addPriceAddProcessingPositionsAndPrices(parent, position, g, orderDate, language);

    return true;
  }

  // No price computation defined
  logWarning(`No price computation defined for ${position.moduleId}`);

  return true;
}