import Link from "next/link";
import { incomeLines, ISLANDS, loanByPeriod } from "@/core/plan/model";
import { money, percent } from "@/app/lib/format";
import { Guide, guideMetadata, SOURCES } from "@/components/guide";

export const generateMetadata = () => guideMetadata("loans-and-grants");

const COUNTIES = [
  { name: "Hawaiʻi County", island: "hawaii" },
  { name: "Maui County", island: "maui" },
  { name: "Honolulu", island: "oahu" },
  { name: "Kauaʻi County", island: "kauai" },
] as const satisfies readonly { name: string; island: (typeof ISLANDS)[number]["id"] }[];

export default function Page() {
  const low = loanByPeriod(40000, "low");
  const moderate = loanByPeriod(40000, "moderate");
  return (
    <Guide
      slug="loans-and-grants"
      sources={[SOURCES.loan, SOURCES.support, SOURCES.county, { name: "HHFDC income limits, 2026 (Honolulu; other counties linked there)", url: "https://dbedt.hawaii.gov/hhfdc/2026/06/23/honolulu-county-income-rent-sales-price-guidelines-2026/" }]}
      answer={<p>The main help open today is the state&apos;s cesspool loan. Lower-income owners can get up to $20,000 taken off the cost and borrow the rest at 1%. Money is limited, and complete applications are handled in the order they arrive.</p>}
    >
      <h2>The state cesspool loan</h2>
      <p>The Hawaiʻi Green Infrastructure Authority runs it. It opened on November 23, 2026.</p>
      <h3>Phase 1, open now</h3>
      <ul>
        <li>You own the house and live in it as your main home.</li>
        <li>Your household earns less than 140% of the area median. The table below shows that in dollars.</li>
        <li>The cesspool is in a rural area and ranked Priority 1 or 2.</li>
        <li>The project is only the cesspool, not a renovation or a new unit.</li>
        <li>Your credit score is 600 or more, your property taxes are paid, and you have had no bankruptcy in two years.</li>
      </ul>
      <p>Each county had a limit of $450,000 in loans for this phase, so it can run out. Homesteads on Hawaiian Home Lands are not included yet.</p>
      <h3>Phase 2, from April 2, 2027</h3>
      <p>Money that is left opens to households at 140% of the median or more, with income up to $400,000. The rate is 4% through 2030, with no subsidy and a credit score of at least 720.</p>

      <h2>Income limits for the subsidy</h2>
      <p>For a household of four, effective May 1, 2026:</p>
      <table>
        <thead><tr><th scope="col">County</th><th scope="col">Half off, up to $20,000</th><th scope="col">A quarter off, up to $10,000</th></tr></thead>
        <tbody>
          {COUNTIES.map((c) => {
            const l = incomeLines(c.island, 4);
            return <tr key={c.name}><td>{c.name}</td><td>Under {money(l.low)}</td><td>Under {money(l.moderate)}</td></tr>;
          })}
        </tbody>
      </table>
      <p><Link href="/plan">Your plan</Link> uses the limits for your county and household size.</p>

      <h2>What waiting costs</h2>
      <p>The terms depend on the year the loan is approved. On a $40,000 project:</p>
      <table>
        <thead><tr><th scope="col">Approved</th><th scope="col">Low income</th><th scope="col">Moderate income</th></tr></thead>
        <tbody>
          {low.map((p, i) => {
            const m = moderate[i];
            return m && <tr key={p.from}><td>{p.from} to {p.to}</td><td>{money(p.subsidy)} off, {percent(p.rate)}</td><td>{money(m.subsidy)} off, {percent(m.rate)}</td></tr>;
          })}
        </tbody>
      </table>

      <h2>Help with the engineer&apos;s bill</h2>
      <p>For a limited time, an EPA pilot can pay up to 90% of the engineering design for eligible low-income households. It does not pay for work you have already done, so ask before you hire someone.</p>

      <h2>County programs</h2>
      <ul>
        <li><strong>Honolulu</strong> offers up to $50,000 for Priority 1 cesspools when the household earns under $100,000. It can be combined with the state loan.</li>
        <li><strong>Kauaʻi</strong> gave fifty $20,000 grants in 2026. Applications closed on October 23, 2026. Call (808) 241-4444 about another round.</li>
        <li><strong>Hawaiʻi County</strong> has a home improvement loan of $2,000 to $50,000 at 3% that covers cesspool work. It cannot be combined with the state loan.</li>
        <li><strong>Maui County,</strong> with Molokaʻi and Lānaʻi: we found no open county cesspool grant. The state loan still applies.</li>
      </ul>

      <h2>Programs that have closed</h2>
      <ul>
        <li>The state&apos;s $10,000 income tax credit ran from 2016 to 2020. Bills to bring it back in 2026 did not become law.</li>
        <li>The state&apos;s 2023 pilot grant of $20,000 is closed.</li>
      </ul>
    </Guide>
  );
}
