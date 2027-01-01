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
      sources={[SOURCES.loan, SOURCES.loanRules, SOURCES.support, { name: "Aloha State Daily, size of the first loan round", url: "https://alohastatedaily.com/2026/11/30/state-program-to-close-less-than-1-of-cesspools/" }, { name: "Hawaii County, home improvement loan program", url: "https://www.housing.hawaiicounty.gov/community-resources/home-improvement-loan-program-hilp" }, { name: "Kauai County, cesspool grant program", url: "https://www.kauai.gov/Government/Departments-Agencies/Housing-Agency/Residential-Cesspool-Conversion-Grant-Program" }, { name: "USDA home repair loans and grants, fact sheet", url: "https://www.rd.usda.gov/sites/default/files/rhs-fs-sfh-504-repair-loan-grant.pdf" }, { name: "DBEDT, loan launch and the Hawaiian Home Lands pilot", url: "https://dbedt.hawaii.gov/blog/26-71/" }, { name: "Bills the Hawaii Legislature passed in 2026", url: "https://lrb.hawaii.gov/wp-content/uploads/2026_Passed.pdf" }, { name: "HHFDC income limits, 2026 (Honolulu; other counties linked there)", url: "https://dbedt.hawaii.gov/hhfdc/2026/06/23/honolulu-county-income-rent-sales-price-guidelines-2026/" }]}
      answer={<p>The main help open today is the state&apos;s cesspool loan. Lower-income owners can get up to $20,000 taken off the cost and borrow the rest at 1%. The first round has about $1.8 million, enough for 40 to 50 homes, and complete applications are handled in the order they arrive.</p>}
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
        <li>Your debt payments, this loan included, are no more than 55% of your income. Everything owed on the house, this loan included, is no more than 85% of its value.</li>
      </ul>
      <p>Each county has a limit of $450,000 in loans until February 2, 2027. After that, unused money goes to complete applications from any county, in the order they came in. Applying does not reserve money, and an application is complete only once it has your engineer&apos;s and contractor&apos;s proposals.</p>
      <p>Homesteads on Hawaiian Home Lands are not included. The department that runs them is planning a separate pilot and says details will come in 2027.</p>
      <h3>How you pay it back</h3>
      <p>Under 120% of the area median, you can choose a 25-year loan paid off monthly, or 15 years of interest only with the whole balance due at the end. From 120% to 140% it is the 25-year loan. The loan is a mortgage on the house, and the rules say a change of tenancy means paying it off, so ask what happens if you sell or move.</p>
      <h3>Phase 2, from April 2, 2027</h3>
      <p>Money that is left opens to households at 140% of the median or more, with income up to $400,000. The rate is 4% through 2030, paid off over 15 years, with no subsidy and a credit score of at least 720.</p>

      <h2>Income limits for the subsidy</h2>
      <p>For a household of four, effective May 1, 2026. New limits usually come out each spring.</p>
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
      <p>For a limited time, an EPA pilot can pay up to 90% of the engineering design for eligible low- and moderate-income households. It does not pay for work you have already done, so ask before you hire someone.</p>

      <h2>County programs</h2>
      <ul>
        <li><strong>Honolulu</strong> helps with Priority 1 cesspools, rural or not, when the household earns under $100,000. The city can lend the money and add one kind of aid: free engineering, a subsidy or a lower rate. Loan and aid together cannot pass $50,000. If you have the state loan instead, city money lowers its interest rate. Areas where the city may extend the sewer are left out, unless the money is for hooking up.</li>
        <li><strong>Kauaʻi</strong> offered fifty grants of up to $20,000 in 2026, to reimburse owners for the work. Applications closed on October 23, 2026, and there is a waitlist. Call (808) 241-4444 about another round.</li>
        <li><strong>Hawaiʻi County</strong> has a home improvement loan of $2,500 to $50,000 at 3% for low- and moderate-income owners, and it can be used for cesspool work. Nothing is due for 15 years, then all of it is. Half may be forgiven if you are 62 or older or have a disability. It cannot be combined with the state loan.</li>
        <li><strong>Maui County,</strong> with Molokaʻi and Lānaʻi: we found no open county cesspool grant. The state loan covers Maui. Molokaʻi and Lānaʻi have no priority ranking, which the loan asks for, so call the program at (808) 587-3868 before you count on it there.</li>
      </ul>

      <h2>Federal home repair loans</h2>
      <p>USDA lends up to $40,000 at 1% over 20 years to owners in rural areas who live in the house, earn under the program&apos;s income limit and cannot get affordable credit elsewhere. Owners aged 62 or older may get a grant of up to $10,000 to remove a health or safety hazard. Ask the USDA Rural Development office in Hawaiʻi whether your cesspool qualifies.</p>

      <h2>Programs that have closed</h2>
      <ul>
        <li>The state&apos;s $10,000 income tax credit ran from 2016 to 2020. Bills to bring it back in 2026 did not pass, so there is no state tax credit today.</li>
        <li>The state&apos;s 2023 pilot grant of $20,000 is closed.</li>
      </ul>
    </Guide>
  );
}
