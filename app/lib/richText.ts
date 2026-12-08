/** Prüft, ob ein Richtext-Feld sichtbaren Text enthält (TipTap leert Felder als "<p></p>"). */
export function hasRichTextContent(value?: string | null): boolean {
  if (!value) return false;
  return (
    value
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim().length > 0
  );
}
