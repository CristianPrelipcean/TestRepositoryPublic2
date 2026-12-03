addPriceAddProcessingPositionsAndPrices(
  parent: OM.Base,
  position: OM.Position,
  g: IGlobalVars,
  orderDate: Date,
  language: string
): void {

  if (!position.items || position.items.length === 0) {
    return;
  }

  const subItems = position.items.filter(
    p => p.type === OM.TypeEnum.ConfigurationType
  );

  if (subItems.length === 0) {
    return;
  }

  let subPosNr = 0;

  /*
   * Standardbearbeitungen:
   * Werden einzeln aufgelistet,
   * aber gemeinsam über "Bearbeitungspreis" berechnet.
   */
  const standardProcessings = subItems.filter(p =>
    p instanceof OM.Configuration &&
    (
      p.moduleId === "me_Hinge" ||
      p.moduleId === "me_DrillVert" ||
      p.moduleId === "me_DrillHor" ||
      p.moduleId === "me_Handle" ||
      p.moduleId === "me_FrontBuffer" ||
      p.moduleId === "cme_Drawer"
    )
  ) as OM.Configuration[];

  /*
   * Glas-/Keramikbearbeitungen:
   * Werden einzeln aufgelistet und einzeln berechnet.
   */
  const glassCeramicProcessings = subItems.filter(p =>
    p instanceof OM.Configuration &&
    (
      p.moduleId === "cme_HandleGlassCeramic" ||
      p.moduleId === "cme_DrillVertGlassCeramic"
    )
  ) as OM.Configuration[];


  /*
   * ============================================================
   * 1. BEARBEITUNGSPREIS
   * ============================================================
   *
   * Immer zuerst ausgeben, wenn mindestens eine
   * Standardbearbeitung vorhanden ist.
   */
  if (standardProcessings.length > 0) {

    const insertPos = new OM.Position();

    insertPos.positionNumber =
      position.positionNumber + " - " + subPosNr++;

    insertPos.id = uuidv4();
    insertPos.articleNumber = GlobalFunc.find_Translation("ProcessingPrice",language);
    insertPos.notes = "";

    /*
     * Ein Bearbeitungspreis pro Bauteil.
     */
    insertPos.quantity = position.quantity;

    insertPos.positionType =
      OM.PositionTypeEnum.PriceGenerated;

    const priceItem = new OM.Price();

    priceItem.priceType =
      OM.PriceTypeEnum.Total;

    priceItem.currency =
      g.basic_Currency;

    priceItem.unitPrice = 6.90;

    priceItem.totalPrice =
      priceItem.unitPrice * insertPos.quantity;

    insertPos.items ??= [];
    insertPos.items.push(priceItem);

    position.items ??= [];
    position.items.push(insertPos);
  }


  /*
   * ============================================================
   * 2. GLAS-/KERAMIKBEARBEITUNGEN
   * ============================================================
   *
   * Werden direkt nach dem Bearbeitungspreis ausgegeben.
   * Jede Verwendung wird einzeln berechnet.
   */
  glassCeramicProcessings.forEach(processing => {

    /*
     * ----------------------------------------------------------
     * Griffbohrung bei Glas & Keramik
     * ----------------------------------------------------------
     */
    if (processing.moduleId === "cme_HandleGlassCeramic") {

      const insertPos = new OM.Position();

      insertPos.positionNumber =
        position.positionNumber + " - " + subPosNr++;

      insertPos.id = uuidv4();

      insertPos.articleNumber = GlobalFunc.find_Translation("HandleDrillGlassCeramic",language);

      insertPos.notes = "";

      insertPos.quantity =
        1 * position.quantity;

      insertPos.positionType =
        OM.PositionTypeEnum.PriceGenerated;

      const priceItem = new OM.Price();

      priceItem.priceType =
        OM.PriceTypeEnum.Total;

      priceItem.currency =
        g.basic_Currency;

      priceItem.unitPrice =
        GlobalFunc.find_ProcessingPrices(
          processing.moduleId,
          0,
          orderDate
        ).Price;

      priceItem.totalPrice =
        priceItem.unitPrice * insertPos.quantity;

      insertPos.items ??= [];
      insertPos.items.push(priceItem);

      position.items ??= [];
      position.items.push(insertPos);
    }

    /*
     * ----------------------------------------------------------
     * Einzelbohrung bei Glas & Keramik
     * ----------------------------------------------------------
     */
    else if (
      processing.moduleId === "cme_DrillVertGlassCeramic"
    ) {

      const insertPos = new OM.Position();

      insertPos.positionNumber =
        position.positionNumber + " - " + subPosNr++;

      insertPos.id = uuidv4();

      insertPos.articleNumber = GlobalFunc.find_Translation("DrillVertGlassCeramic",language);


      insertPos.notes = "";

      insertPos.quantity =
        1 * position.quantity;

      insertPos.positionType =
        OM.PositionTypeEnum.PriceGenerated;

      const priceItem = new OM.Price();

      priceItem.priceType =
        OM.PriceTypeEnum.Total;

      priceItem.currency =
        g.basic_Currency;

      const a = processing.attributes;

      const diameter = Number(
        a?.find(q => q.name === "cmod_DiameterGlassCeramic")?.value ?? 0
      );

      priceItem.unitPrice =
        GlobalFunc.find_ProcessingPrices(
          processing.moduleId,
          diameter,
          orderDate
        ).Price;

      priceItem.totalPrice =
        priceItem.unitPrice * insertPos.quantity;

      insertPos.items ??= [];
      insertPos.items.push(priceItem);

      position.items ??= [];
      position.items.push(insertPos);
    }
  });


  /*
   * ============================================================
   * 3. STANDARDBEARBEITUNGEN
   * ============================================================
   *
   * Werden einzeln aufgelistet.
   * Sie erhalten KEINEN eigenen Preis.
   *
   * Die Berechnung erfolgt ausschließlich über
   * die Position "Bearbeitungspreis".
   */
  standardProcessings.forEach(processing => {

    const insertPos = new OM.Position();

    insertPos.positionNumber =
      position.positionNumber + " - " + subPosNr++;

    insertPos.id = uuidv4();
    insertPos.notes = "";

    insertPos.quantity =
      1 * position.quantity;

    insertPos.positionType =
      OM.PositionTypeEnum.PriceGenerated;


    /*
     * Bezeichnung abhängig von moduleId.
     */
    if (processing.moduleId === "me_Hinge") {
      insertPos.articleNumber = GlobalFunc.find_Translation("HingeDrill",language);
    }

    else if (processing.moduleId === "me_DrillVert") {
      insertPos.articleNumber = GlobalFunc.find_Translation("DrillVert",language);
    }

    else if (processing.moduleId === "me_DrillHor") {
      insertPos.articleNumber = GlobalFunc.find_Translation("DrillHor",language);
    }

    else if (processing.moduleId === "me_Handle") {
      insertPos.articleNumber = GlobalFunc.find_Translation("HandleDrill",language);
    }

    else if (processing.moduleId === "me_FrontBuffer") {
      insertPos.articleNumber = GlobalFunc.find_Translation("BufferDrill",language);
    }

    else if (processing.moduleId === "cme_Drawer") {
      insertPos.articleNumber = GlobalFunc.find_Translation("DrawerDrill",language);
    }


    /*
     * Wichtig:
     * Hier wird bewusst KEIN OM.Price erzeugt.
     */
    position.items ??= [];
    position.items.push(insertPos);
  });
}