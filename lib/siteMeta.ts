import type { Metadata } from "next";

export const SITE_URL = "https://weddinggueststyle.com";
const DEFAULT_SHARE_IMAGE = "/images/share-default.png";

/**
 * Open Graph + X tags for one route. Every page needs its own picture here: a page-level
 * `openGraph` replaces the layout's, and until 2026-12-28 no page on the site had an og:image,
 * so shared links showed no picture.
 */
export function shareMeta({ title, description, path, image }: { title: string; description: string; path: string; image?: { url: string; alt: string } }): Pick<Metadata, "openGraph" | "twitter"> {
  const img = image ?? { url: DEFAULT_SHARE_IMAGE, alt: "Wedding Guest Style: what to wear, by dress code" };
  return {
    openGraph: { title, description, url: `${SITE_URL}${path}`, type: "website", siteName: "Wedding Guest Style", locale: "en_US", images: [img] },
    twitter: { card: "summary_large_image", title, description, images: [img] },
  };
}
