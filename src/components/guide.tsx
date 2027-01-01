import Link from "next/link";
import { FACTS_CHECKED } from "@/core/plan/model";
import { GUIDES, guide } from "@/app/guides/list";
import { day } from "@/app/lib/format";
import { wire } from "@/wiring";

type Slug = (typeof GUIDES)[number]["slug"];
export type Source = { name: string; url: string };

export function guideMetadata(slug: Slug) {
  const g = guide(slug);
  const path = `/guides/${slug}`;
  return { title: { absolute: `${g.title} · ${wire().appName}` }, description: g.description, alternates: { canonical: path }, openGraph: { type: "article" as const, title: g.title, description: g.description, url: path, images: ["/share.png"] } };
}

/** The frame every guide shares: the short answer, the text, its sources and the way to a plan. */
export function Guide({ slug, answer, sources, children }: { slug: Slug; answer: React.ReactNode; sources: Source[]; children: React.ReactNode }) {
  const g = guide(slug);
  const { appName, siteUrl } = wire();
  const url = `${siteUrl}/guides/${slug}`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", headline: g.title, description: g.description, dateModified: FACTS_CHECKED, mainEntityOfPage: url, publisher: { "@type": "Organization", name: appName, url: siteUrl }, citation: sources.map((s) => s.url) },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Guides", item: `${siteUrl}/guides` }, { "@type": "ListItem", position: 2, name: g.short, item: url }] },
    ],
  };
  return (
    <main id="main" className="flex-1">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <article>
        <header className="bg-lagoon">
          <div className="wrap py-10 sm:py-16">
            <nav aria-label="Breadcrumb"><Link href="/guides" className="link inline-flex min-h-11 items-center">All guides</Link></nav>
            <h1 className="title mt-2 max-w-3xl sm:text-5xl">{g.title}</h1>
            <div className="mt-6 max-w-2xl text-lg sm:text-xl">{answer}</div>
            <p className="mt-5 text-base text-ink-2">Facts checked {day(FACTS_CHECKED)}</p>
          </div>
        </header>
        <div className="wrap grid gap-12 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
          <div>
            <div className="prose">{children}</div>
            <section className="mt-14 max-w-2xl rounded-3xl bg-sunk p-6 sm:p-8" aria-labelledby="sources">
              <h2 id="sources" className="subtitle">Sources</h2>
              <ul className="mt-3">
                {sources.map((s) => <li key={s.url}><a className="link inline-flex min-h-11 items-center text-base" href={s.url} rel="noreferrer" target="_blank">{s.name}</a></li>)}
              </ul>
            </section>
          </div>
          <aside className="no-print lg:sticky lg:top-8 lg:self-start">
            <div className="rounded-3xl bg-ink p-7 text-white">
              <h2 className="font-display text-2xl leading-tight font-semibold">See this for your own house</h2>
              <p className="mt-3 text-lagoon">Ten questions give you a price range, loans and dates.</p>
              <Link href="/plan" className="btn mt-6 w-full bg-plumeria text-ink hover:bg-white">Make my plan</Link>
            </div>
            <nav aria-label="More guides" className="mt-8">
              <ul>
                {GUIDES.filter((x) => x.slug !== slug).map((x) => <li key={x.slug}><Link href={`/guides/${x.slug}`} className="flex min-h-12 items-center border-b border-line font-semibold hover:text-accent">{x.short}</Link></li>)}
              </ul>
            </nav>
          </aside>
        </div>
      </article>
    </main>
  );
}

export const SOURCES = {
  law: { name: "Hawaii Revised Statutes 342D-72, cesspools", url: "https://data.capitol.hawaii.gov/hrscurrent/Vol06_Ch0321-0344/HRS0342D/HRS_0342D-0072.htm" },
  faq: { name: "Department of Health, wastewater FAQ", url: "https://health.hawaii.gov/wastewater/home/general-info-and-faq/" },
  iws: { name: "Department of Health, individual wastewater systems", url: "https://health.hawaii.gov/wastewater/home/iws/" },
  which: { name: "Department of Health, which system do I have?", url: "https://health.hawaii.gov/wastewater/?p=2906" },
  support: { name: "Department of Health, financial support programs", url: "https://health.hawaii.gov/wastewater/home/supportprogramscesspoolconversion/" },
  allowed: { name: "Department of Health, allowed systems", url: "https://health.hawaii.gov/wastewater/home/allowediws/" },
  loan: { name: "Hawaii Green Infrastructure Authority, cesspool loan program", url: "https://gems.hawaii.gov/cclp/" },
  loanRules: { name: "Cesspool loan program guidelines, November 2026", url: "https://gems.hawaii.gov/wp-content/uploads/2026/11/CCLP-Loan-Guidelines-FINAL.pdf" },
  rules: { name: "Department of Health, wastewater rules, chapter 11-62", url: "https://health.hawaii.gov/wastewater/home/rule/" },
  county: { name: "Hawaii County cesspool task force report, 2025", url: "https://records.hawaiicounty.gov/WebLink/1/edoc/152993/Hawaii%20Island%20Cesspool%20Conversion%20Task%20Force%202025%20Report.pdf" },
  epa: { name: "EPA, large-capacity cesspool ban", url: "https://www.epa.gov/uic/r9-lcc-ban" },
  tool: { name: "University of Hawaii, cesspool prioritization tool", url: "https://seagrant.soest.hawaii.edu/cesspools-tool/" },
  toolReport: { name: "How the prioritization tool works, 2024 report", url: "https://health.hawaii.gov/wastewater/files/2026/02/prioritizationtoolreport_V3_2024.pdf" },
  general: { name: "Hawaii Administrative Rules 11-62-31.1", url: "https://law.cornell.edu/regulations/hawaii/Haw-Code-R-SS-11-62-31-1" },
  units: { name: "Hawaii Administrative Rules 11-62-33.1", url: "https://www.law.cornell.edu/regulations/hawaii/Haw-Code-R-SS-11-62-33-1" },
} as const satisfies Record<string, Source>;
