/**
 * Product name for structured data. Google's merchant listings reject names over 150
 * characters ("Invalid string length in field name", 113 items on 2026-12-28) and Amazon's
 * titles run longer. Cut at the last separator or word that fits; the page keeps the full title.
 */
export function schemaName(title: string, max = 150): string {
  const t = title.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1);
  const bar = cut.lastIndexOf(" | ");
  const at = bar >= 40 ? bar : cut.lastIndexOf(" ");
  return cut.slice(0, at > 0 ? at : max).replace(/[\s,|&-]+$/, "");
}
