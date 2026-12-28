import { fitTitle } from "@/lib/seoTitle";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import ProductGrid from "@/components/ProductGrid";
import FAQ from "@/components/FAQ";
import AuthorByline from "@/components/AuthorByline";
import ShareButtons from "@/components/ShareButtons";
import { getAllSlugs, getPublishedPageData, isLinkableSlug } from "@/lib/getPages";
import { getLayoutPlan, headingClass, eyebrowText } from "@/lib/layoutVariant";
import { getFurtherReading } from "@/lib/furtherReading";
import type { ContentSection, Product } from "@/lib/types";
import { withLiveData, priceAsOfLabel, primeAmazonData } from "@/lib/amazonData";
import StickyEditorPick from "@/components/StickyEditorPick";
import ProductCarousel from "@/components/ProductCarousel";
import SourcesList from "@/components/SourcesList";
import HeroImage from "@/components/HeroImage";
import PriceSnapshot from "@/components/PriceSnapshot";
import HeroPicks from "@/components/HeroPicks";
import FinishTheOutfit from "@/components/FinishTheOutfit";
import { getAccessoryLinks } from "@/lib/accessoryLinks";
import { productCapFor } from "@/lib/productCap";
import { computeInsights, deriveBestFor, deriveRationale } from "@/lib/priceInsights";
import VisualBlock from "@/components/visuals/VisualBlock";
import InlineLinks from "@/components/InlineLinks";
import WhiteChecker from "@/components/WhiteChecker";
import { schemaName } from "@/lib/schemaName";
import { shareMeta } from "@/lib/siteMeta";
import { getPrimaryHub } from "@/lib/taxonomy";
import type { PageData } from "@/lib/types";

// Revalidate every 12 hours so scheduled pages auto-publish on their date
// Hourly: product prices must never be shown more than 24 h after Amazon returned them (lib/amazonData.ts).
export const revalidate = 3600;

// Scheduled pages render on demand once their publishDate arrives.
export const dynamicParams = true;

interface PageProps {
  params: { slug: string };
}

export async function generateStaticParams() {
  // Published slugs only. Pre-rendering a future-dated slug at build time writes a
  // pinned {"status":404} + noindex into the ISR store, which Googlebot can then get
  // after the publish date (mybabysleepschedule.com, Nov 2026). dynamicParams=true
  // renders scheduled pages on demand once their date arrives.
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const page = getPublishedPageData(params.slug);
  if (!page) return {};
  return {
    title: fitTitle(page.metaTitle),
    description: page.metaDescription,
    ...shareMeta({
      title: page.metaTitle,
      description: page.metaDescription,
      path: `/${page.slug}`,
      image: page.heroImage ? { url: page.heroImage.url, alt: page.heroImage.alt } : undefined,
    }),
    alternates: {
      canonical: `https://weddinggueststyle.com/${page.slug}`,
      languages: {
        "en-US": `https://weddinggueststyle.com/${page.slug}`,
        "x-default": `https://weddinggueststyle.com/${page.slug}`,
      },
    },
  };
}

function FAQSchema({ faqs }: { faqs: { question: string; answer: string }[] }) {
  if (!faqs.length) return null;
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * ItemList of the products on this page.
 *
 * Every field below is sourced from the daily Creators API refresh — seller, condition,
 * availability, price and deal end-date are real values, not defaults.
 *
 * Deliberately omitted, and they must stay omitted:
 *  - `aggregateRating` — the API does not serve customerReviews, so any rating here would
 *    be scraped data asserted to Google as fact.
 *  - `hasMerchantReturnPolicy` / `shippingDetails` — Search Console reports both as
 *    missing (15 items, non-critical, "items with these issues are valid"). We previously
 *    hardcoded 30-day free returns and free 2-5 day shipping for EVERY product, which was
 *    invented. The Creators API exposes no shipping or returns data at all — requesting
 *    `offersV2.listings.deliveryInfo` returns HTTP 400 and the valid-resource enum
 *    contains no equivalent. Re-adding them means fabricating merchant claims, which
 *    risks a manual action; the warning is the cheaper, honest trade. Do not "fix" these
 *    two by inventing values.
 */
function ItemListSchema({ products, title }: { products: Product[]; title: string }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    numberOfItems: products.length,
    itemListElement: products.map((product, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: schemaName(product.title),
        description: product.title,
        image: product.image,
        url: product.url,
        ...(product.seller ? { brand: { "@type": "Brand", name: product.seller } } : {}),
        // No offer when the price is hidden (data older than 24 h): never assert a stale price.
        ...(product.price ? { offers: {
          "@type": "Offer",
          price: product.price.replace(/[^0-9.]/g, ""),
          priceCurrency: "USD",
          // From the API's availability.type rather than a hardcoded InStock.
          availability:
            product.availability === "IN_STOCK"
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          url: product.url,
          ...(product.condition === "New"
            ? { itemCondition: "https://schema.org/NewCondition" }
            : {}),
          // We are an affiliate, not the merchant — name the actual seller.
          ...(product.seller
            ? { seller: { "@type": "Organization", name: product.seller } }
            : {}),
          ...(product.priceValidUntil
            ? { priceValidUntil: product.priceValidUntil.slice(0, 10) }
            : {}),
          // Google asks for validFrom alongside priceValidUntil. Real value from
          // dealDetails.startTime — never synthesised.
          ...(product.priceValidFrom
            ? { validFrom: product.priceValidFrom.slice(0, 10) }
            : {}),
        } } : {}),
      },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

function BreadcrumbSchema({ title, slug, hub }: { title: string; slug: string; hub?: { label: string; href: string } | null }) {
  const items = [
    { name: "Home", item: "https://weddinggueststyle.com" },
    ...(hub ? [{ name: hub.label, item: `https://weddinggueststyle.com${hub.href}` }] : []),
    { name: title, item: `https://weddinggueststyle.com/${slug}` },
  ];
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, ...it })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

function ArticleSchema({ title, description, slug, intro, publishDate, modifiedDate, image }: { title: string; description: string; slug: string; intro: string; publishDate?: string; modifiedDate?: string; image?: string }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: description,
    url: `https://weddinggueststyle.com/${slug}`,
    ...(publishDate && { datePublished: publishDate, dateModified: modifiedDate || publishDate }),
    author: {
      "@type": "Person",
      name: "Sukie Gao",
      url: "https://weddinggueststyle.com/author/sukie-gao",
      image: "https://weddinggueststyle.com/authors/sukie.jpg",
      jobTitle: "Editor",
      sameAs: ["https://www.instagram.com/sukiegao/"],
    },
    publisher: {
      "@type": "Organization",
      name: "Wedding Guest Style",
      url: "https://weddinggueststyle.com",
      logo: { "@type": "ImageObject", url: "https://weddinggueststyle.com/icon.svg" },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": `https://weddinggueststyle.com/${slug}` },
    articleBody: intro,
    ...(image ? { image: image.startsWith("/") ? `https://weddinggueststyle.com${image}` : image } : {}),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

// ─── Small reusable layout fragments ────────────────────────────────────────

function ContentSections({
  sections,
  hClass,
  divider,
}: {
  sections: ContentSection[];
  hClass: string;
  divider: boolean;
}) {
  if (!sections.length) return null;
  return (
    <>
      {divider && <div className="section-divider mb-8" />}
      {sections.map((section, i) => (
        <section key={i} className="mb-10">
          <h2 className={`${hClass} mb-4`}>{section.heading}</h2>
          <div className="text-base text-ink-700 leading-[1.8] whitespace-pre-line font-light">
            <InlineLinks text={section.content} />
          </div>
          <VisualBlock visual={section.visual} />
        </section>
      ))}
    </>
  );
}

function ProductBlock({
  products,
  title,
  asOf,
}: {
  products: Product[];
  title: string;
  asOf: string | null;
}) {
  if (!products.length) return null;
  return (
    <section className="mb-14">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">{title}</h2>
      <ProductGrid products={products} />
      {/* Amazon requires displayed prices to carry an "as of" date. Kept to one short line
          per page; the full disclosure lives in the footer. */}
      {asOf && (
        <p className="mt-6 text-xs text-ink-400 font-light">{asOf}</p>
      )}
    </section>
  );
}

function PullQuote({ children }: { children: React.ReactNode }) {
  return (
    <aside className="my-14 pl-6 sm:pl-10 border-l-2 border-blush-400">
      <p className="display-serif display-italic italic text-xl sm:text-2xl text-ink-800 leading-snug">
        &ldquo;{children}&rdquo;
      </p>
    </aside>
  );
}

function FactsBox({
  products,
  category,
}: {
  products: Product[];
  category: string;
}) {
  if (!products.length) return null;
  const prices = products
    .map((p) => parseFloat(p.price.replace(/[^0-9.]/g, "")))
    .filter((n) => !isNaN(n) && n > 0);
  if (!prices.length) return null;
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const median = [...prices].sort((a, b) => a - b)[Math.floor(prices.length / 2)];
  const onSale = products.filter((p) => (p.savingsPercent ?? 0) >= 5).length;
  // Avg rating / total reviews removed — those came from scraped data the API doesn't serve.
  return (
    <aside className="mb-12 bg-cream-50 border border-ink-200 px-6 py-5 sm:px-8 sm:py-6">
      <p className="eyebrow mb-4 text-blush-600">At a glance</p>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 text-sm">
        <div>
          <dt className="text-ink-500 text-[11px] uppercase tracking-[0.15em]">Picks</dt>
          <dd className="text-ink-900 font-medium text-lg mt-1">{products.length}</dd>
        </div>
        <div>
          <dt className="text-ink-500 text-[11px] uppercase tracking-[0.15em]">Price range</dt>
          <dd className="text-ink-900 font-medium text-lg mt-1">${minPrice.toFixed(0)}–${maxPrice.toFixed(0)}</dd>
        </div>
        <div>
          <dt className="text-ink-500 text-[11px] uppercase tracking-[0.15em]">Typical</dt>
          <dd className="text-ink-900 font-medium text-lg mt-1">${median.toFixed(0)}</dd>
        </div>
        <div>
          <dt className="text-ink-500 text-[11px] uppercase tracking-[0.15em]">On sale now</dt>
          <dd className="text-ink-900 font-medium text-lg mt-1">{onSale}</dd>
        </div>
      </dl>
      <p className="mt-4 text-xs text-ink-500 italic font-light">
        Across the {products.length} {category.toLowerCase()} on this page.
      </p>
    </aside>
  );
}

function FurtherReading({ slug }: { slug: string }) {
  const links = getFurtherReading(slug, 3);
  if (!links.length) return null;
  return (
    <aside className="my-12 pt-8 border-t border-ink-200">
      <p className="eyebrow mb-3 text-blush-600">Further Reading</p>
      <p className="text-sm text-ink-600 mb-5 font-light leading-relaxed">
        Authoritative outside perspectives on wedding guest dressing — for the broader context behind our picks.
      </p>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.url} className="text-sm">
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blush-600 underline underline-offset-2"
            >
              {l.label}
            </a>
            <span className="text-ink-400 text-xs ml-2">↗ {l.publisher}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function RelatedPages({ relatedPages: all }: { relatedPages: { title: string; slug: string }[] }) {
  const relatedPages = all.filter((r) => isLinkableSlug(r.slug));
  if (!relatedPages.length) return null;
  return (
    <section className="py-12 sm:py-16">
      <div className="section-divider mb-12" />
      <p className="eyebrow mb-3">Continue Reading</p>
      <h2 className="display-serif text-2xl sm:text-3xl text-ink-900 mb-8">You may also like</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
        {relatedPages.map((related) => (
          <Link
            key={related.slug}
            href={`/${related.slug}`}
            className="group/related block py-3 border-b border-ink-200 hover:border-blush-400 transition-colors"
          >
            <span className="block text-base text-ink-800 group-hover/related:text-blush-600 transition-colors font-light leading-snug">
              {related.title}
            </span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-ink-500 mt-1 inline-block">Read →</span>
          </Link>
        ))}
        <Link
          href="/"
          className="group/related block py-3 border-b border-ink-200 hover:border-blush-400 transition-colors"
        >
          <span className="block text-base text-ink-800 group-hover/related:text-blush-600 transition-colors font-light italic display-italic leading-snug">
            Return to The Edit
          </span>
          <span className="text-[11px] uppercase tracking-[0.18em] text-ink-500 mt-1 inline-block">All wedding guest dresses →</span>
        </Link>
      </div>
    </section>
  );
}


// ─── Guide layout: answer first, diagram, then depth ────────────────────────
//
// Dress-code and etiquette explainers. The searcher wants an answer, so it sits above the
// fold (Rule 54c), followed by a produced diagram, then sections that can each carry their
// own visual. Products are a short "shop the look" rail, never the bulk of the page.

function GuideSections({ sections }: { sections: ContentSection[] }) {
  return (
    <>
      {sections.map((section, i) => (
        <section key={i} className="mb-12">
          <h2 className="display-serif text-2xl sm:text-3xl text-ink-900 mb-4">{section.heading}</h2>
          <div className="text-base text-ink-700 leading-[1.8] whitespace-pre-line font-light"><InlineLinks text={section.content} /></div>
          <VisualBlock visual={section.visual} />
        </section>
      ))}
    </>
  );
}

function GuidePage({ page, products, asOf }: { page: PageData; products: Product[]; asOf: string | null }) {
  const shop = products.slice(0, productCapFor(page.slug, page.productCap ?? 8));
  return (
    <>
      <FAQSchema faqs={page.faqs} />
      <BreadcrumbSchema title={page.title} slug={page.slug} hub={page.hub ?? { label: "Dress Codes", href: "/dress-code" }} />
      <ArticleSchema title={page.metaTitle} description={page.metaDescription} slug={page.slug} intro={page.answer ? `${page.answer} ${page.intro}` : page.intro} publishDate={page.publishDate} modifiedDate={page.modifiedDate} image={page.heroImage?.url} />
      {shop.length > 0 && <ItemListSchema products={shop} title={`Shop the look: ${page.title}`} />}

      <div className="bg-ivory border-b border-ink-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10 sm:pt-14 sm:pb-12">
          <nav className="text-[11px] uppercase tracking-[0.18em] text-ink-500 mb-8 flex items-center gap-2" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-blush-600 transition-colors">Home</Link>
            <span className="text-ink-300">/</span>
            <Link href={page.hub?.href ?? "/dress-code"} className="hover:text-blush-600 transition-colors">{page.hub?.label ?? "Dress codes"}</Link>
            <span className="text-ink-300">/</span>
            <span className="text-ink-700">{page.title}</span>
          </nav>
          <p className="eyebrow mb-4">
            {page.hub?.label === "Fit" ? "Fit guide" : page.audience === "men" ? "Dress code guide · for men" : page.audience === "women" ? "Dress code guide · for women" : "Dress code guide · for women & men"}
          </p>
          <h1 className="display-serif text-3xl sm:text-4xl lg:text-5xl text-ink-900">{page.h1}</h1>
          <div className="mt-6">
            <AuthorByline publishDate={page.modifiedDate || page.publishDate} />
          </div>
          <div className="mt-4">
            <ShareButtons path={`/${page.slug}`} title={page.h1} image={page.heroImage?.url} compact collapsed />
          </div>
          {page.answer && (
            <div className="mt-8 border-l-4 border-blush-500 bg-white px-5 py-4 sm:px-6 sm:py-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-blush-700 mb-2">The short answer</p>
              <p className="text-lg sm:text-xl text-ink-900 leading-relaxed">{page.answer}</p>
              {page.tool && (
                <p className="mt-3 text-base">
                  <a href="#photo-check" className="font-medium text-blush-700 underline underline-offset-4 hover:text-blush-900">
                    Check a photo of your dress &darr;
                  </a>
                </p>
              )}
            </div>
          )}
          <p className="mt-6 text-base sm:text-lg text-ink-700 leading-[1.75] font-light">{page.intro}</p>
          {!page.tool && <HeroImage image={page.heroImage} />}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        {page.tool === "white-check" && (
          <div id="photo-check" className="mt-10 scroll-mt-24">
            <WhiteChecker />
          </div>
        )}
        {page.tool && <HeroImage image={page.heroImage} />}
        {/* Products sit right after the answer and the diagram: readers rarely scroll to the
            bottom of a 2,000-word guide to find them. */}
        {shop.length > 0 && (
          <section className="my-10 border-y border-ink-200 py-8">
            <p className="eyebrow mb-2">Shop the look</p>
            <h2 className="display-serif text-2xl text-ink-900 mb-6">In stock now for {page.title.toLowerCase()}</h2>
            <ProductCarousel products={shop} />
            {asOf && <p className="mt-4 text-xs text-ink-400 font-light">{asOf}</p>}
          </section>
        )}
        <div>
          <VisualBlock visual={page.heroVisual} />
        </div>
        <div>
          <div className="pt-2">
            <GuideSections sections={page.contentSections} />
          </div>
        </div>
        <div>
          {page.faqs.length > 0 && <FAQ faqs={page.faqs} />}
          <SourcesList sources={page.sources} />
          <div className="mt-10 pt-6 border-t border-ink-200">
            <ShareButtons path={`/${page.slug}`} title={page.h1} image={page.heroImage?.url} label="Share this guide" />
          </div>
        </div>
        <RelatedPages relatedPages={page.relatedPages} />
      </div>
    </>
  );
}

// ─── Main page ──────────────────────────────────────────────────────────────

export default async function InnerPage({ params }: PageProps) {
  const page = getPublishedPageData(params.slug);
  if (!page) notFound();
  await primeAmazonData();

  // Overlay live Amazon price/image/availability. Out-of-stock and delisted ASINs are
  // dropped here, so `products` below is always buyable — never the raw content JSON.
  const products = withLiveData(page.products || []).map((p) => ({
    ...p,
    bestFor: deriveBestFor(p),
  }));
  const asOf = priceAsOfLabel();
  if (page.kind === "guide") return <GuidePage page={page} products={products} asOf={asOf} />;
  const accessoryLinks = getAccessoryLinks();
  const hub = getPrimaryHub(page.slug);

  // Split the catalogue: a small ranked set the reader can actually choose from, and the
  // rest as a browsable grid. A flat wall of 90+ dresses is why these pages don't convert.
  const HERO_COUNT = 6;

  // Hard cap on how many products reach the HTML at all.
  //
  // These pages were shipping every product in the JSON — 74 unique ASINs on
  // /casual-wedding-guest-dresses against 2,396 words of editorial, so 86% of the rendered
  // page was product-grid markup. That is the shape Google's March 2026 core update
  // classified as an "intermediary" / thin affiliate aggregator, and it is the most likely
  // reason 99 of 119 published pages have never earned a Google impression.
  //
  // ProductGrid's "load more" does NOT help: it paginates client-side, so every product is
  // still in the server-rendered HTML that Googlebot reads.
  //
  // buildergelnails.com — same stack, same author, same affiliate programme — earns 5,755
  // Google clicks a quarter with ~10 products and ~8,500 words on its top page. The
  // evidence says fewer, better-argued picks rank and convert better than a wall of them.
  // Per page TYPE — see lib/productCap.ts. Articles stay lean so they read as articles;
  // category and deals pages get a real grid, because browsing is why the visitor came.
  const shown = products.slice(0, productCapFor(page.slug, page.productCap));

  const heroPicks = shown.slice(0, HERO_COUNT).map((p, i) => ({
    ...p,
    why: deriveRationale(p, shown, i),
  }));
  const restProducts = shown.slice(HERO_COUNT);

  // Price stats describe the picks actually on the page, not the full catalogue.
  const insights = computeInsights(shown);

  const plan = getLayoutPlan(page.slug, page.contentSections.length);
  const hClass = headingClass(plan.headingStyle);
  const eyebrow = eyebrowText(plan.eyebrowStyle, shown.length);

  const sectionsFirst = page.contentSections.slice(0, plan.splitContentAt);
  const sectionsRest = page.contentSections.slice(plan.splitContentAt);

  // Pull-quote text: take the first sentence of the first content section that's >40 chars.
  const quoteText = (() => {
    const candidate = page.contentSections.find((s) => s.content.length > 40);
    if (!candidate) return "";
    const firstSentence = candidate.content.split(/[.!?]\s/)[0];
    return firstSentence.length > 200 ? firstSentence.slice(0, 200) + "…" : firstSentence;
  })();

  return (
    <>
      <FAQSchema faqs={page.faqs} />
      <BreadcrumbSchema title={page.title} slug={page.slug} hub={hub} />
      <ArticleSchema title={page.metaTitle} description={page.metaDescription} slug={page.slug} intro={page.intro} publishDate={page.publishDate} modifiedDate={page.modifiedDate} image={page.heroImage?.url ?? shown[0]?.image} />
      {shown.length > 0 && <ItemListSchema products={shown} title={`Top ${page.title}`} />}

      {/* Persistent CTA — pages run 2,000+ words with one product block otherwise. */}
      <StickyEditorPick product={products[0] ?? null} />

      {/* Page header — consistent across all pages (H1, byline, intro for SEO consistency) */}
      <div className="bg-ivory border-b border-ink-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <nav
            className="text-[11px] uppercase tracking-[0.18em] text-ink-500 mb-8 flex items-center gap-2"
            aria-label="Breadcrumb"
          >
            <Link href="/" className="hover:text-blush-600 transition-colors">Home</Link>
            <span className="text-ink-300">/</span>
            {hub && (
              <>
                <Link href={hub.href} className="hover:text-blush-600 transition-colors">{hub.label}</Link>
                <span className="text-ink-300">/</span>
              </>
            )}
            <span className="text-ink-700">{page.title}</span>
          </nav>

          <p className="eyebrow mb-4">{eyebrow}</p>

          <h1 className="display-serif text-3xl sm:text-4xl lg:text-5xl text-ink-900">{page.h1}</h1>

          <div className="mt-6">
            <AuthorByline publishDate={page.modifiedDate || page.publishDate} />
          </div>
          <div className="mt-4">
            <ShareButtons path={`/${page.slug}`} title={page.h1} image={page.heroImage?.url} compact collapsed />
          </div>

          {page.answer && (
            <div className="mt-8 border-l-4 border-blush-500 bg-white px-5 py-4 sm:px-6 sm:py-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-blush-700 mb-2">The short answer</p>
              <p className="text-lg text-ink-900 leading-relaxed">{page.answer}</p>
              {page.answerLink && isLinkableSlug(page.answerLink.href.replace(/^\//, "")) && (
                <p className="mt-3 text-base">
                  <Link href={page.answerLink.href} className="font-medium text-blush-700 underline underline-offset-4 hover:text-blush-900">
                    {page.answerLink.label} &rarr;
                  </Link>
                </p>
              )}
            </div>
          )}

          <p className="mt-6 text-base sm:text-lg text-ink-700 leading-[1.75] font-light">{page.intro}</p>

          <HeroImage image={page.heroImage} />
        </div>
      </div>

      {/* Body — layout varies by slug-derived plan */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        {plan.showFactsBox && (
          <div className="pt-10">
            <FactsBox products={shown} category={page.title} />
          </div>
        )}

        {plan.variant === "A" && (
          <>
            <HeroPicks products={heroPicks} category={page.title} />
            <ProductBlock products={restProducts} title={`More ${page.title}`} asOf={asOf} />
            <ContentSections sections={page.contentSections} hClass={hClass} divider={plan.showSectionDividers} />
            <PriceSnapshot insights={insights} category={page.title} />
            {page.faqs.length > 0 && <FAQ faqs={page.faqs} />}
            <FurtherReading slug={page.slug} />
            <FinishTheOutfit links={accessoryLinks} currentSlug={page.slug} />
            <RelatedPages relatedPages={page.relatedPages} />
          </>
        )}

        {plan.variant === "B" && (
          <>
            <HeroPicks products={heroPicks} category={page.title} />
            <ContentSections sections={sectionsFirst} hClass={hClass} divider={plan.showSectionDividers} />
            <PriceSnapshot insights={insights} category={page.title} />
            <ProductBlock products={restProducts} title={`More ${page.title}`} asOf={asOf} />
            <ContentSections sections={sectionsRest} hClass={hClass} divider={false} />
            <FurtherReading slug={page.slug} />
            {page.faqs.length > 0 && <FAQ faqs={page.faqs} />}
            <FinishTheOutfit links={accessoryLinks} currentSlug={page.slug} />
            <RelatedPages relatedPages={page.relatedPages} />
          </>
        )}

        {plan.variant === "C" && (
          <>
            <HeroPicks products={heroPicks} category={page.title} />
            <ProductBlock products={restProducts} title={`More ${page.title}`} asOf={asOf} />
            <ContentSections sections={sectionsFirst} hClass={hClass} divider={plan.showSectionDividers} />
            {plan.showPullQuote && quoteText && <PullQuote>{quoteText}</PullQuote>}
            <ContentSections sections={sectionsRest} hClass={hClass} divider={false} />
            <FinishTheOutfit links={accessoryLinks} currentSlug={page.slug} />
            <RelatedPages relatedPages={page.relatedPages} />
            <FurtherReading slug={page.slug} />
            {page.faqs.length > 0 && <FAQ faqs={page.faqs} />}
            <PriceSnapshot insights={insights} category={page.title} />
          </>
        )}

        {plan.variant === "D" && (
          <>
            <HeroPicks products={heroPicks} category={page.title} />
            <ProductBlock products={restProducts} title={`More ${page.title}`} asOf={asOf} />
            <PriceSnapshot insights={insights} category={page.title} />
            <FurtherReading slug={page.slug} />
            <ContentSections sections={page.contentSections} hClass={hClass} divider={plan.showSectionDividers} />
            {page.faqs.length > 0 && <FAQ faqs={page.faqs} />}
            <FinishTheOutfit links={accessoryLinks} currentSlug={page.slug} />
            <RelatedPages relatedPages={page.relatedPages} />
          </>
        )}

        {plan.variant === "E" && (
          <>
            <HeroPicks products={heroPicks} category={page.title} />
            <ContentSections sections={sectionsFirst} hClass={hClass} divider={plan.showSectionDividers} />
            {plan.showPullQuote && quoteText && <PullQuote>{quoteText}</PullQuote>}
            <ProductBlock products={restProducts} title={`More ${page.title}`} asOf={asOf} />
            <ContentSections sections={sectionsRest} hClass={hClass} divider={false} />
            <FurtherReading slug={page.slug} />
            <PriceSnapshot insights={insights} category={page.title} />
            <FinishTheOutfit links={accessoryLinks} currentSlug={page.slug} />
            <RelatedPages relatedPages={page.relatedPages} />
            {page.faqs.length > 0 && <FAQ faqs={page.faqs} />}
          </>
        )}

        {/* Outbound authority citations (Rule 29). Renders nothing when a page has none. */}
        <SourcesList sources={page.sources} />
        <div className="mt-10 pt-6 border-t border-ink-200">
          <ShareButtons path={`/${page.slug}`} title={page.h1} image={page.heroImage?.url ?? shown[0]?.image} label="Share this page" />
        </div>
      </div>
    </>
  );
}
