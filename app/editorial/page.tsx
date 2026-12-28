import type { Metadata } from "next";
import Link from "next/link";
import PageSchema from "@/components/PageSchema";
import { PAGE_DATES, longDate } from "@/lib/pageDates";
import AuthorByline from "@/components/AuthorByline";
import { getAllSlugs, getPageData } from "@/lib/getPages";
import { shareMeta } from "@/lib/siteMeta";

export const metadata: Metadata = {
  title: { absolute: "Editorial Guidelines and Affiliate Disclosure: Our Process" },
  description:
    "Editorial guidelines for Wedding Guest Style: which sources we accept, how the guest question study and photo check work, product rules, AI use and disclosure.",
  alternates: { canonical: "https://weddinggueststyle.com/editorial" },
  ...shareMeta({ title: "Editorial Guidelines and Affiliate Disclosure: Our Process", description: "Editorial guidelines for Wedding Guest Style: which sources we accept, how the guest question study and photo check work, product rules, AI use and disclosure.", path: "/editorial" }),
};

/** What each main source is used for. The count beside it is computed from the live guides. */
const SOURCES: { url: string; name: string; use: string; read: string }[] = [
  { url: "https://emilypost.com/advice/attire-guide-dress-codes-from-casual-to-white-tie", name: "Emily Post Institute, Attire Guide", use: "The garments each dress code asks for, with separate lists for women and men, from white tie to casual.", read: "October 2026" },
  { url: "https://emilypost.com/advice/wedding-guest-attire", name: "Emily Post Institute, Wedding Guest Attire", use: "Advice written for guests: daytime and evening versions of a code, and what to ask about a place of worship.", read: "October 2026" },
  { url: "https://www.reddit.com/r/Weddingattireapproval/", name: "r/Weddingattireapproval, our own count", use: "How often guests ask about a color, a length, a sleeve or a dress code. Totals only.", read: "October 2026" },
  { url: "https://www.today.com/life/wearing-red-to-wedding-debate-rcna251668", name: "TODAY, interview with Elaine Swann", use: "Whether red is acceptable, and why shades of white are left to the couple.", read: "October 2026" },
  { url: "https://www.vogue.com/article/can-you-wear-white-to-a-wedding", name: "Vogue, Can You Wear White to a Wedding?", use: "Near-white shades, prints on a white ground, white lace, and how pale dresses look in photographs.", read: "December 2026" },
  { url: "https://consumer.ftc.gov/articles/online-shopping", name: "Federal Trade Commission, Online Shopping", use: "Return rights, delivery times and safer ways to pay when a dress is bought online.", read: "September 2026" },
  { url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals", name: "NOAA, U.S. Climate Normals 1991 to 2020", use: "Average monthly highs and lows by city, which decide fabric and layers in the season guides.", read: "October 2026" },
  { url: "https://en.wikipedia.org/wiki/Color_in_Chinese_culture", name: "Wikipedia, Color in Chinese culture", use: "Background on why red, white and black carry a meaning at some weddings.", read: "October 2026" },
];

function citedBy(url: string) {
  return getAllSlugs().filter((slug) => getPageData(slug)?.sources?.some((x) => x.url === url)).length;
}

export default function EditorialPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <PageSchema type="WebPage" name="Editorial Guidelines" description="Editorial guidelines for Wedding Guest Style: which sources we accept, how the guest question study and photo check work, product rules, AI use and disclosure." path="/editorial" />
      <nav className="text-sm text-gray-600 mb-5" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-blush-600 transition-colors">Home</Link>
        <span className="mx-2">→</span>
        <span className="text-gray-600">Editorial Guidelines</span>
      </nav>

      <h1 className="text-4xl font-bold text-gray-900 mb-3">Editorial Guidelines &amp; Disclosure</h1>
      <p className="text-sm text-gray-500 mb-6">Last updated: {longDate(PAGE_DATES["/editorial"])}</p>
      <div className="mb-10">
        <AuthorByline />
      </div>

      <div className="prose prose-gray max-w-none space-y-6 text-gray-700 leading-relaxed">
        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-2 mb-3">Affiliate Disclosure</h2>
          <p>
            Wedding Guest Style is a participant in the Amazon Services LLC Associates Program, an affiliate
            advertising program designed to provide a means for sites to earn advertising fees by advertising
            and linking to Amazon.com. We may also participate in other affiliate programs from time to time.
          </p>
          <p>
            <strong>What this means for you:</strong> When you click an affiliate link on our site and make a
            purchase, we may earn a small commission at no additional cost to you. This is how the site is
            funded.
          </p>
          <p>
            <strong>What this does NOT mean:</strong> We do not get paid more to recommend any particular dress
            or brand. We have not accepted free products, sponsorships, or paid placements in exchange for
            coverage. Which products appear depends on the page&apos;s topic and on live Amazon price and stock data
            — not on commission rates.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">How We Choose Dresses</h2>
          <p>
            Every product on the site goes through the same steps.
          </p>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-2">1. Matched to the page&apos;s topic</h3>
          <p>
            Each page&apos;s products come from searching Amazon for that page&apos;s subject — a colour, a
            dress code, a silhouette or a season. Since May 2026 those searches run through Amazon&apos;s
            official Product Advertising (Creators) API.
          </p>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-2">2. Customer ratings</h3>
          <p>
            When the site&apos;s pages were first stocked, listings were filtered to those with at least
            4.0 stars from at least 15 customer ratings.
          </p>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-2">3. Live price and stock, checked daily</h3>
          <p>
            Every day the site re-reads price and availability for every listed product from Amazon&apos;s API.
            Anything that is out of stock or has no current price is removed from the page automatically, and
            each product grid shows the date the prices were last checked.
          </p>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-2">4. Price level</h3>
          <p>
            In the 23 September 2026 price check, 94% of the in-stock dresses on the site cost under $80 and
            almost 99% under $150; the median was $46.99.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">How We Research Content</h2>
          <p>
            Dress-code definitions on this site follow the Emily Post Institute&apos;s published attire guide,
            which is cited on the pages that rely on it. Product facts (price, availability, brand) come from
            Amazon&apos;s API. Every factual claim is checked against the source named on the page.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">Which Sources We Accept</h2>
          <p>
            Dress codes are conventions, so the source matters more than the number of sites that repeat a rule. We rank sources by who is accountable for the statement. First comes the party that publishes the convention or the measurement itself: the Emily Post Institute&apos;s <a href="https://emilypost.com/advice/attire-guide-dress-codes-from-casual-to-white-tie" target="_blank" rel="noopener noreferrer" className="text-blush-600 underline underline-offset-2">attire guide</a> for what each code asks for, the <a href="https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals" target="_blank" rel="noopener noreferrer" className="text-blush-600 underline underline-offset-2">National Centers for Environmental Information</a> for how hot or cold a city normally is in a given month, and Amazon&apos;s own API for prices and stock.
          </p>
          <p>
            Next come museums, trade bodies and established publications that name their experts. When a page says that a pale pink dress can photograph as white, for example, the sentence names the stylist and the publication, and the source list at the foot of the page links to the article with the date we read it. Encyclopedia articles are used for background, such as the history of a garment or a wedding tradition, and are named as such.
          </p>
          <p>
            We leave out roundups that repeat a rule without saying where it came from, and we never rest a claim on a page we cannot open and read. When a source we relied on disappears or stops showing the text we cited, the citation comes off every page that used it.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">The Sources We Use Most</h2>
          <p>
            The number beside each source is how many guides on this site cite it today. Every guide also lists its own
            sources at the foot of the page.
          </p>
          <div className="relative overflow-x-auto mt-4">
            <table className="w-full text-left text-sm border border-gray-200">
              <thead className="bg-gray-50 text-gray-900">
                <tr>
                  <th scope="col" className="p-3">Source</th>
                  <th scope="col" className="p-3">What we use it for</th>
                  <th scope="col" className="p-3">Guides citing it</th>
                  <th scope="col" className="p-3">Last read</th>
                </tr>
              </thead>
              <tbody>
                {SOURCES.map((x) => (
                  <tr key={x.url} className="border-t border-gray-200 align-top">
                    <td className="p-3">
                      <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-blush-600 underline underline-offset-2">{x.name}</a>
                    </td>
                    <td className="p-3">{x.use}</td>
                    <td className="p-3">{citedBy(x.url)}</td>
                    <td className="p-3 whitespace-nowrap">{x.read}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">The 10,700-Question Study</h2>
          <p>
            Several guides quote figures from our own count of what wedding guests ask. The material is 10,700 public posts on the Reddit community <a href="https://www.reddit.com/r/Weddingattireapproval/" target="_blank" rel="noopener noreferrer" className="text-blush-600 underline underline-offset-2">r/Weddingattireapproval</a>, made between 16 April and 21 October 2026 and read through a public archive. Each post was counted once, by the date it was created.
          </p>
          <p>
            Two kinds of number come out of it. The first uses the labels that people put on their own posts, such as &ldquo;Is this too white?&rdquo;, and is an exact count. The second counts the posts whose title or text contains particular words, such as the name of a color or a type of sleeve. The word lists are written down and applied to every post in the same way, and &ldquo;black tie&rdquo; and &ldquo;white tie&rdquo; were set aside so that they would not be counted as colors.
          </p>
          <p>
            We publish totals only. No usernames, quotations or photographs from the posts appear on this site. The figures describe what people in one English-language community asked about. They are evidence of what guests worry about, not of what most guests wear. The full tables are in the <Link href="/wedding-dress-code-study" className="text-blush-600 underline underline-offset-2">wedding dress code study</Link>.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">How the Free Tools Work</h2>
          <p>
            The dress-code decoder on the <Link href="/" className="text-blush-600 underline underline-offset-2">homepage</Link> shows the women&apos;s and men&apos;s lists for each code side by side. The garments are taken from the Emily Post guide named under the tool, and each result links to the longer guide for that code.
          </p>
          <p>
            The <Link href="/can-you-wear-white-to-a-wedding" className="text-blush-600 underline underline-offset-2">photo check for dresses that may be too white</Link> measures how light and how colorful the fabric is at the spot you tap. It uses a standard color scale, CIELAB, in which lightness runs from 0 to 100. The cut-offs between white, borderline and color are ours. They were set on photographs of dresses that had been labelled by eye beforehand, and the same photographs are run again every time the site is rebuilt. If a white dress ever comes back as a color, the new version is not published.
          </p>
          <p>
            The accuracy figures are printed on the tool&apos;s own page. The photo is read inside your browser and never reaches us.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">Photographs and Diagrams</h2>
          <p>
            The photographs at the top of our guides are real pictures of real people and events, such as weddings, receptions and formal occasions. They come from public-domain collections, such as the United States National Archives, and from photographers who publish under a Creative Commons licence on Wikimedia Commons. The photographer, the licence and the original page are named under every picture. Captions repeat only what the original record says about the event.
          </p>
          <p>
            Diagrams, comparison tables and charts are made for this site from the figures on the same page. The caption under each one gives the source and the date it was read, so that you can check it. Product pictures come from Amazon&apos;s API together with the price.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">How a Page Is Put Together</h2>
          <p>
            A page starts with a question that guests really ask, taken from searches and from the study above. If an existing guide already answers it, that guide is improved and no new page is made. The answer goes at the top in a few sentences, before any product. After that come the details that change the answer: the time of day, the venue, the season, the couple&apos;s culture or faith, and whether the guest is a man or a woman.
          </p>
          <p>
            Before a page is published it goes through a fixed set of checks. Every number and quotation is compared with its source. The wording is compared with the rest of the site, so that two pages do not say the same thing twice. Links, headings and picture descriptions are tested, and the page is opened at phone size. New pages also get a separate review, done with AI assistance and kept apart from the writing, that compares the page with what already ranks for the same question and can reject it.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">How to Get the Most From a Guide</h2>
          <p>
            Start with the answer at the top, then check it against three details of your own invitation: the dress code
            as written, the start time and the venue. If you are buying a dress, compare your measurements with the
            seller&apos;s size chart, read the return window on the product page, and order early enough to exchange the
            size before the wedding date.
          </p>
          <p>
            Etiquette advice describes convention. The couple&apos;s own wishes come first. If the invitation, the wedding
            website or the host says something different from a guide here, follow the host.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">Use of AI Tools</h2>
          <p>
            We use AI tools (including large language models) as research assistants and first-draft writing
            tools. AI helps us research topics, draft initial content structures, and identify the questions readers
            are searching for.
          </p>
          <p>
            <strong>However, every page on this site is reviewed and edited by a human editor before
            publication.</strong> We add editorial judgment and check every fact against the
            sources named on the page. We do not publish unedited AI output.
          </p>
          <p>
            This disclosure follows Google&apos;s guidance for AI-assisted content creators, which recommends
            disclosing when AI substantively contributed to content.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">Updates and Corrections</h2>
          <p>
            Wedding fashion changes seasonally. Dresses go out of stock, prices shift, and trends evolve. We
            review our pages at least quarterly and update them with current product availability, refreshed
            recommendations, and seasonally appropriate dresses.
          </p>
          <p>
            The &ldquo;Last updated&rdquo; date on each page reflects the most recent substantive review,
            not auto-generated build dates. If you spot an outdated link, broken product, or factual error,
            email <a href="mailto:sukielovesupport@gmail.com" className="text-blush-600 underline underline-offset-2">sukielovesupport@gmail.com</a>{" "}
            and we&apos;ll fix it within a week. Please include the address of the page and the sentence you mean, with a
            link to a better source if you have one. A correction changes the guide itself and moves its date.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">What We Don&apos;t Do</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>We don&apos;t accept paid sponsorships or branded content</li>
            <li>We don&apos;t accept free products in exchange for coverage</li>
            <li>We don&apos;t allow advertisers to influence our recommendations</li>
            <li>We don&apos;t republish or scrape content from other wedding sites</li>
            <li>We don&apos;t use AI-generated images or stock photos pretending to be original photography</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-3">Contact</h2>
          <p>
            For editorial feedback, content corrections, or partnership inquiries, email{" "}
            <a href="mailto:sukielovesupport@gmail.com" className="text-blush-600 underline underline-offset-2">sukielovesupport@gmail.com</a>.
          </p>
        </section>
      </div>
    </main>
  );
}
