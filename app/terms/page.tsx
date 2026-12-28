import type { Metadata } from "next";
import Link from "next/link";
import PageSchema from "@/components/PageSchema";
import { PAGE_DATES, longDate } from "@/lib/pageDates";
import { shareMeta } from "@/lib/siteMeta";

export const metadata: Metadata = {
  title: { absolute: "Terms of Service for Using Wedding Guest Style" },
  description:
    "Terms of service for Wedding Guest Style: how you may use the site, its free tools and its content, how product links work, and the limits of our advice.",
  alternates: { canonical: "https://weddinggueststyle.com/terms" },
  ...shareMeta({ title: "Terms of Service for Using Wedding Guest Style", description: "Terms of service for Wedding Guest Style: how you may use the site, its free tools and its content, how product links work, and the limits of our advice.", path: "/terms" }),
};

export default function TermsPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <PageSchema type="WebPage" name="Terms of Service" description="Terms of service for Wedding Guest Style: how you may use the site, its free tools and its content, how product links work, and the limits of our advice." path="/terms" />
      <nav className="text-sm text-gray-600 mb-5" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-blush-600 transition-colors">Home</Link>
        <span className="mx-2">→</span>
        <span className="text-gray-600">Terms of Service</span>
      </nav>

      <h1 className="text-4xl font-bold text-gray-900 mb-3">Terms of Service</h1>
      <p className="text-sm text-gray-500 mb-8">Last updated: {longDate(PAGE_DATES["/terms"])}</p>

      <div className="prose prose-gray max-w-none space-y-6 text-gray-700 leading-relaxed">
        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">1. Acceptance of Terms</h2>
          <p>
            By accessing or using the <Link href="/" className="text-blush-600 underline underline-offset-2">Wedding Guest Style website</Link> at weddinggueststyle.com
            (&ldquo;the site,&rdquo; &ldquo;we,&rdquo; &ldquo;us&rdquo;), you agree to be bound by these Terms of
            Service. If you do not agree to these terms, please do not use the site.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">2. Description of Service</h2>
          <p>
            Wedding Guest Style is a content-and-affiliate website that explains wedding dress codes for women and
            men and links to wedding guest outfits available through Amazon. We provide dress-code guides, free tools,
            original data analysis and product links to help readers find appropriate attire for weddings they attend as
            guests.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">3. Content Accuracy</h2>
          <p>
            We strive for accuracy across all content, but the wedding fashion industry changes rapidly. Prices,
            availability, sizing, fabric, and product details on Amazon and other retailer sites can change
            without notice. Always verify current price and availability on the retailer&apos;s site before purchase.
            We are not responsible for errors in third-party product listings.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">4. Affiliate Relationships</h2>
          <p>
            We participate in affiliate programs including Amazon Associates. When you click an affiliate link and
            make a purchase, we may earn a commission at no additional cost to you. Commission rates play no part in
            which products appear on a page.
          </p>
          <p>
            See our <Link href="/editorial" className="text-blush-600 underline underline-offset-2">Editorial Guidelines</Link>
            for how pages are researched and how products are selected.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">5. Intellectual Property</h2>
          <p>
            All original content on this site (text, diagrams, data analysis and page structure) is owned by
            Wedding Guest Style and protected by copyright. You may share excerpts with attribution and a link
            back to the source page. You may not republish, redistribute, or commercially reuse our content
            without written permission.
          </p>
          <p>
            Product images and brand names are the property of their respective owners. Photographs credited to
            other photographers are used under the licence named in each credit; most are{" "}
            <a href="https://creativecommons.org/licenses/" target="_blank" rel="noopener noreferrer" className="text-blush-600 underline underline-offset-2">Creative Commons licences</a>.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">6. No Professional Advice</h2>
          <p>
            Content on this site is for general informational and entertainment purposes only. We do not provide
            legal, medical, financial, or professional advice. Wedding etiquette guidance is based on common social
            conventions, and the results of our free tools are estimates; both should be considered alongside cultural, religious, and personal preferences relevant
            to the specific wedding you are attending.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">7. Third-Party Links</h2>
          <p>
            Our site contains links to third-party websites including Amazon and the sources we cite. We
            are not responsible for the content, privacy practices, or terms of those sites. Use them at your
            own discretion.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">8. Limitation of Liability</h2>
          <p>
            Wedding Guest Style is provided &ldquo;as is&rdquo; without warranties of any kind. To the fullest
            extent permitted by law, we are not liable for any direct, indirect, incidental, or consequential
            damages arising from your use of the site or any third-party products purchased through our links.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">9. Changes to Terms</h2>
          <p>
            We may modify these Terms of Service at any time. The &ldquo;Last updated&rdquo; date at the top of
            this page reflects the current version. Continued use of the site after changes constitutes acceptance
            of the new terms.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">10. Governing Law</h2>
          <p>
            These terms are governed by the laws of the United States. Any disputes will be resolved in the
            courts of the United States.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">11. Contact</h2>
          <p>
            For questions about these Terms of Service, email <a href="mailto:sukielovesupport@gmail.com" className="text-blush-600 underline underline-offset-2">sukielovesupport@gmail.com</a>.
          </p>
        </section>
      </div>
    </main>
  );
}
