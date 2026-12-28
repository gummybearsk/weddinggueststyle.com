import { SITE_URL } from "@/lib/siteMeta";
import { PAGE_DATES } from "@/lib/pageDates";

const AUTHOR = {
  "@type": "Person",
  name: "Sukie Gao",
  url: `${SITE_URL}/author/sukie-gao`,
  image: `${SITE_URL}/authors/sukie.jpg`,
  jobTitle: "Editor",
  sameAs: ["https://www.instagram.com/sukiegao/"],
};

/** WebPage + BreadcrumbList JSON-LD for the homepage, trust pages and author page. */
export default function PageSchema({ type = "WebPage", name, description, path }: { type?: "WebPage" | "AboutPage" | "ContactPage" | "ProfilePage"; name: string; description: string; path: keyof typeof PAGE_DATES }) {
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  const publisher = { "@type": "Organization", name: "Wedding Guest Style", url: SITE_URL };
  const graph: object[] = [
    { "@type": type === "WebPage" ? "WebPage" : ["WebPage", type], "@id": url, url, name, description, inLanguage: "en-US", dateModified: PAGE_DATES[path], author: AUTHOR, publisher },
  ];
  if (path !== "/")
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name, item: url },
      ],
    });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }) }} />;
}
