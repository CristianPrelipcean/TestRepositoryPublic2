find_Translation(textKey: string, language: string): string{
  let translationEntry = ct_tab_Translations.find(p => p.in_TextKey === textKey);

  if (translationEntry == undefined) {
    return ""; // return empty if key is not found
  }

  let translation: string | undefined;

  if (language === "de") {
    translation = translationEntry.DE;
  }
  else if (language === "en") {
    translation = translationEntry.EN;
  }

  // default language (if entry does not exist in desired language) is DE?!
  if (translation == undefined) {
    return translationEntry.DE ?? "";
  }

  return translation;
}