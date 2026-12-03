find_ArticlePrices(ArticleId: string, PriceGroup: Number, Width: number, Height: number, Qty: number, orderDate: Date): number{

  let retEntry = ct_tab_ArticlePrices.find(p => p.in_ValidFrom !== undefined && p.in_ValidUntil !== undefined && p.in_ArticleId == ArticleId && p.in_PriceGroup == PriceGroup && p.in_WidthMin <= Width && p.in_WidthMax >= Width && p.in_HeightMin <= Height && p.in_HeightMax >= Height && p.in_QtyMin <= Qty && p.in_QtyMax >= Qty && new Date(p.in_ValidFrom) <= orderDate && new Date(p.in_ValidUntil) >= orderDate);
  
	if (retEntry == undefined) {
		logError("Could not find entry in tab_ArticlePrices for values: " + ArticleId + " - " + PriceGroup + " - " + Width + " - " + Height + " - " + Qty + " - " + orderDate.toDateString());
		return 0;
	}
	else {

		if (retEntry.Price) {
			return retEntry.Price;
		}

		else {
			return 0;
		}
	}
}