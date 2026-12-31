import Link from "next/link";
import { GUIDES } from "@/app/guides/list";
import { wire } from "@/wiring";

export function Footer() {
  return (
    <footer className="no-print mt-auto bg-ink text-white">
      <div className="wrap grid gap-10 py-14 pb-[max(3.5rem,env(safe-area-inset-bottom))] sm:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <p className="font-display text-xl font-semibold">{wire().appName}</p>
          <p className="mt-3 max-w-xs text-base text-lagoon">A free, independent reference for homeowners in Hawaiʻi. Not a government site, and not legal or engineering advice.</p>
        </div>
        <nav aria-label="Guides">
          <p className="font-semibold text-plumeria">Guides</p>
          <ul className="mt-2">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link href={`/guides/${g.slug}`} className="flex min-h-11 items-center text-base hover:underline">{g.short}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Site">
          <p className="font-semibold text-plumeria">For your house</p>
          <ul className="mt-2">
            <li><Link href="/plan" className="flex min-h-11 items-center text-base hover:underline">Make my plan</Link></li>
            <li><Link href="/request" className="flex min-h-11 items-center text-base hover:underline">Find a contractor</Link></li>
            <li><Link href="/privacy" className="flex min-h-11 items-center text-base hover:underline">Privacy</Link></li>
          </ul>
        </nav>
        <p className="text-base text-lagoon sm:col-span-3">Cesspool map data: Hawaiʻi Cesspool Prioritization Tool by Shuler, Mezzacapo, Renteria and others, University of Hawaiʻi, through the Hawaiʻi Statewide GIS Program. It does not replace a site survey.</p>
      </div>
    </footer>
  );
}
