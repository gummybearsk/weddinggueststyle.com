/**
 * Last real content change of each hand-written page. The sitemap, the page's JSON-LD and its visible
 * date all read this one value (Rule 17e). Change it only when the page's content changes.
 */
export const PAGE_DATES = {
  "/": "2026-12-28",
  "/about": "2026-12-28",
  "/editorial": "2026-12-28",
  "/privacy": "2026-12-28",
  "/terms": "2026-12-28",
  "/contact": "2026-12-28",
  "/author/sukie-gao": "2026-12-28",
} as const;

export function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
