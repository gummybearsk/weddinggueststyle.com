import Link from "next/link";
import type { HomepageSection, Product } from "@/lib/types";
import ProductCarousel from "./ProductCarousel";
import { priceAsOfLabel } from "@/lib/amazonData";
import StickyEditorPick from "./StickyEditorPick";
import type { SubGroup } from "@/lib/taxonomy";

import SourcesList from "@/components/SourcesList";
import ShareButtons from "@/components/ShareButtons";
import AuthorByline from "@/components/AuthorByline";
import type { PageSource } from "@/lib/types";

interface PillarHubProps {
  pillarSlug: string;       // "season", "color", etc — used for breadcrumb display only (not URL change)
  pillarLabel: string;      // "Season", "Color", etc
  h1: string;
  intro: string;
  sections: HomepageSection[];
  longFormParagraphs: string[]; // 4-6 paragraphs of pillar-level editorial content (1,800+ word target)
  /** Outbound authority citations (Rule 29). */
  sources?: PageSource[];
  /** Live, in-stock products pooled from this pillar's cluster pages. */
  products?: Product[];
  /** Every published page in this pillar, grouped. Replaces the hand-kept 4-item list. */
  groups?: SubGroup[];
  /** Direct answer rendered above the fold (Rule 54c). */
  answer?: string;
  /** Interactive or produced asset shown right under the header. */
  lead?: React.ReactNode;
}

function CollectionPageSchema({ pillarLabel, h1, sections }: { pillarLabel: string; h1: string; sections: HomepageSection[] }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: h1,
    description: `Wedding guest dresses organized by ${pillarLabel.toLowerCase()}. ${sections.length} curated categories.`,
    url: `https://weddinggueststyle.com/${pillarLabel.toLowerCase().replace(/\s+/g, "-")}`,
    hasPart: sections.map((s) => ({
      "@type": "WebPage",
      name: s.title,
      url: `https://weddinggueststyle.com/${s.slug}`,
      description: s.description,
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

function BreadcrumbSchema({ pillarLabel, pillarSlug }: { pillarLabel: string; pillarSlug: string }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://weddinggueststyle.com" },
      { "@type": "ListItem", position: 2, name: pillarLabel, item: `https://weddinggueststyle.com/${pillarSlug}` },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export default function PillarHub({ pillarSlug, pillarLabel, h1, intro, sections, longFormParagraphs, products = [], groups = [], sources, answer, lead }: PillarHubProps) {
  return (
    <>
      <CollectionPageSchema pillarLabel={pillarLabel} h1={h1} sections={sections} />
      <StickyEditorPick product={products[0] ?? null} />
      <BreadcrumbSchema pillarLabel={pillarLabel} pillarSlug={pillarSlug} />

      {/* Header */}
      <div className="bg-ivory border-b border-ink-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <nav
            className="text-[11px] uppercase tracking-[0.18em] text-ink-500 mb-8 flex items-center gap-2"
            aria-label="Breadcrumb"
          >
            <Link href="/" className="hover:text-blush-600 transition-colors">Home</Link>
            <span className="text-ink-300">/</span>
            <span className="text-ink-700">{pillarLabel}</span>
          </nav>

          <p className="eyebrow mb-4">Pillar Guide · {pillarLabel}</p>
          <h1 className="display-serif text-3xl sm:text-4xl lg:text-5xl text-ink-900">{h1}</h1>
          <div className="mt-6">
            <AuthorByline />
          </div>
          <div className="mt-4">
            <ShareButtons path={`/${pillarSlug}`} title={h1} compact collapsed />
          </div>
          {answer && (
            <div className="mt-8 border-l-4 border-blush-500 bg-white px-5 py-4 sm:px-6 sm:py-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-blush-700 mb-2">The short answer</p>
              <p className="text-lg sm:text-xl text-ink-900 leading-relaxed">{answer}</p>
            </div>
          )}
          <p className="mt-6 text-base sm:text-lg text-ink-700 leading-[1.75] font-light">{intro}</p>
        </div>
      </div>

      {lead && (
        <section className="border-b border-ink-200 py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">{lead}</div>
        </section>
      )}

      {products.length >= 4 && (
        <section className="bg-cream-50 border-b border-ink-200 py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="eyebrow text-blush-600 mb-3">Shop this edit</p>
            <h2 className="display-serif text-2xl sm:text-3xl text-ink-900 mb-2">
              In stock now across {pillarLabel.toLowerCase()}
            </h2>
            <p className="text-sm text-ink-600 font-light mb-8 max-w-2xl leading-relaxed">
              A quick look at what we&rsquo;re recommending across {pillarLabel.toLowerCase()}.
              {/* Amazon requires an "as of" date beside displayed prices. */}
              {priceAsOfLabel() ? <> {priceAsOfLabel()}</> : null}
            </p>
            <ProductCarousel products={products} />
            <div className="mt-8">
              <a
                href="#all-categories"
                className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase font-medium text-ivory bg-ink-900 hover:bg-blush-600 px-8 py-4 transition-colors"
              >
                See all {pillarLabel.toLowerCase()} guides →
              </a>
            </div>
          </div>
        </section>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Every page in this pillar, grouped. Compact link lists rather than large cards —
            a hub with 39 entries has to stay scannable on a phone. */}
        <section id="all-categories" className="mb-16 scroll-mt-24">
          <p className="eyebrow mb-4 text-blush-600">All {pillarLabel} Categories</p>
          <h2 className="display-serif text-2xl sm:text-3xl text-ink-900 mb-2">
            {groups.reduce((a, g) => a + (g.entries?.length ?? 0), 0)} guides under {pillarLabel.toLowerCase()}
          </h2>
          <p className="text-sm text-ink-600 font-light mb-10 max-w-2xl">
            Jump straight to the one you need.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {groups.map((group) => (
              <div key={group.label}>
                <h3 className="text-[11px] uppercase tracking-[0.18em] text-ink-900 pb-3 mb-3 border-b border-ink-200">
                  {group.label}
                  <span className="text-ink-400 ml-2 normal-case tracking-normal">
                    {group.entries?.length ?? 0}
                  </span>
                </h3>
                <ul className="space-y-2.5">
                  {(group.entries ?? []).map((e) => (
                    <li key={e.slug}>
                      <Link
                        href={`/${e.slug}`}
                        className="text-sm text-ink-700 hover:text-blush-600 transition-colors font-light leading-snug block"
                      >
                        {e.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Long-form editorial — pushes word count up + adds topical authority */}
        <section className="prose prose-gray max-w-none">
          <div className="section-divider mb-8" />
          <p className="eyebrow mb-3 text-blush-600">The Pillar</p>
          <h2 className="display-serif text-2xl sm:text-3xl text-ink-900 mb-8">
            Everything you need to know about choosing by {pillarLabel.toLowerCase()}
          </h2>
          <div className="space-y-6 text-base text-ink-700 leading-[1.8] font-light">
            {longFormParagraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>

        {/* Outbound authority citations (Rule 29). Renders nothing when absent. */}
        <SourcesList sources={sources} />

        <div className="mt-10 pt-6 border-t border-ink-200">
          <ShareButtons path={`/${pillarSlug}`} title={h1} label="Share this guide" />
        </div>

        {/* Back to home */}
        <div className="mt-16 pt-8 border-t border-ink-200">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-ink-600 hover:text-blush-600 transition-colors"
          >
            <span>←</span>
            <span>Return to The Edit</span>
          </Link>
        </div>
      </div>
    </>
  );
}
