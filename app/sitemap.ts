import { MetadataRoute } from "next";
import { getAllSlugs, getPageData } from "@/lib/getPages";
import { PAGE_DATES } from "@/lib/pageDates";

// Revalidate hourly so a daily cron always finds it expired (Rule 17a). Scheduled pages appear in /sitemap.xml on their publish date
// without requiring a manual deploy. Required by Rule 17 for any site using publishDate gating.
export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://weddinggueststyle.com";

  const slugs = getAllSlugs();

  const innerPages = slugs.map((slug) => {
    const page = getPageData(slug);
    const lastMod = page?.modifiedDate || page?.publishDate ? new Date((page?.modifiedDate || page?.publishDate)!) : new Date("2026-03-15");
    return {
      url: `${baseUrl}/${slug}`,
      lastModified: lastMod,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    };
  });

  const pillarPages = [
    // 2026-10-22: every hub was rewritten for the dress-code pivot.
    { url: `${baseUrl}/season`, priority: 0.9, lastMod: "2026-10-22" },
    { url: `${baseUrl}/dress-code`, priority: 0.9, lastMod: "2026-11-14" }, // 2026-11-14: title/meta rewrite for Bing CTR
    { url: `${baseUrl}/color`, priority: 0.9, lastMod: "2026-10-22" },
    { url: `${baseUrl}/body-type`, priority: 0.9, lastMod: "2026-10-22" },
    { url: `${baseUrl}/style`, priority: 0.9, lastMod: "2026-10-22" },
    { url: `${baseUrl}/venue`, priority: 0.9, lastMod: "2026-10-22" },
  ].map((p: { url: string; priority: number; lastMod?: string }) => ({
    url: p.url,
    lastModified: new Date(p.lastMod ?? "2026-05-25"),
    changeFrequency: "weekly" as const,
    priority: p.priority,
  }));

  // Trust-page lastmod reflects when each page was last actually edited (Rule 17 — never `new Date()`)
  const trustPages = [
    { url: `${baseUrl}/about`,             priority: 0.5, lastMod: PAGE_DATES["/about"] },
    { url: `${baseUrl}/editorial`,         priority: 0.5, lastMod: PAGE_DATES["/editorial"] },
    { url: `${baseUrl}/privacy`,           priority: 0.3, lastMod: PAGE_DATES["/privacy"] },
    { url: `${baseUrl}/terms`,             priority: 0.3, lastMod: PAGE_DATES["/terms"] },
    { url: `${baseUrl}/contact`,           priority: 0.4, lastMod: PAGE_DATES["/contact"] },
    { url: `${baseUrl}/author/sukie-gao`,  priority: 0.5, lastMod: PAGE_DATES["/author/sukie-gao"] },
  ].map((p) => ({
    url: p.url,
    lastModified: new Date(p.lastMod),
    changeFrequency: "monthly" as const,
    priority: p.priority,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(PAGE_DATES["/"]),
      changeFrequency: "daily" as const,
      priority: 1,
    },
    ...pillarPages,
    ...innerPages,
    ...trustPages,
  ];
}
