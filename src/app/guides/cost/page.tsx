import Link from "next/link";
import { Guide, guideMetadata, SOURCES } from "@/components/guide";

export const generateMetadata = () => guideMetadata("cost");

export default function Page() {
  return (
    <Guide
      slug="cost"
      sources={[SOURCES.county, SOURCES.rules, SOURCES.general, SOURCES.units, SOURCES.loan]}
      answer={<p>Expect about $40,000 for a typical house. Published prices for a single system run from $32,000 to about $70,000, and your lot decides where you land.</p>}
    >
      <h2>What the money pays for</h2>
      <table>
        <thead><tr><th scope="col">Part</th><th scope="col">Published range</th></tr></thead>
        <tbody>
          <tr><td>Site evaluation and engineering</td><td>$3,500 to $5,500</td></tr>
          <tr><td>Permits and state fees</td><td>$500 to $1,500</td></tr>
          <tr><td>The system and its installation</td><td>$15,000 to $45,000 or more</td></tr>
          <tr><td><strong>Whole project</strong></td><td><strong>$32,000 to $62,000</strong></td></tr>
        </tbody>
      </table>
      <p>These come from one licensed Oʻahu contractor. The total is what its own projects run. The parts are wider ranges it reports for Hawaiʻi, so they do not add up to the total exactly. The state&apos;s own filing fee for a new system is $100. Hawaiʻi County&apos;s 2025 task force found a median near $40,000 on Hawaiʻi Island, with some projects reaching about $70,000. You may see older reports that say $10,000 to $20,000. Prices have moved a long way since those were written.</p>

      <h2>What pushes the price up</h2>
      <ul>
        <li><strong>Rock.</strong> Lava rock and thin soil make it harder to dig and to build a leach field.</li>
        <li><strong>Bedrooms.</strong> A septic tank for up to four bedrooms holds at least 1,000 gallons. Five bedrooms need 1,250. One system can serve five bedrooms at most, so a larger property may need two.</li>
        <li><strong>A small or steep lot.</strong> State rules ask for 10,000 square feet for each system. Lots recorded before August 30, 1991 can be smaller but get only one system.</li>
        <li><strong>Being near the shore.</strong> Shallow groundwater can call for a more advanced design.</li>
        <li><strong>Shipping.</strong> Almost all septic tanks are made on the mainland.</li>
      </ul>

      <h2>Septic, aerobic or sewer</h2>
      <h3>Septic tank and leach field</h3>
      <p>This is the usual choice when there is room and the soil drains. It has no motor, and the tank needs regular pumping.</p>
      <h3>Aerobic treatment unit</h3>
      <p>This cleans the water more before it reaches the ground, so it suits harder sites. It uses electricity, and state rules require a service contract with an inspection at least every six months. Ask for the yearly cost of that contract with every quote. We found no reliable published price for Hawaiʻi, so we do not show one.</p>
      <h3>Sewer connection</h3>
      <p>If a county sewer runs past your lot, connecting may be the simplest answer. Fees differ by county. Call your county&apos;s wastewater office before you pay for a design.</p>

      <h2>How to compare quotes</h2>
      <ol>
        <li>Get the engineer&apos;s design first, so every contractor prices the same system.</li>
        <li>Ask for at least two quotes. The state loan program recommends this too.</li>
        <li>Check that closing the old cesspool, hauling soil and repairing the yard or driveway are included.</li>
        <li>Ask what happens to the price if they hit rock.</li>
        <li>Look up the contractor&apos;s license with the state before you sign.</li>
      </ol>
      <p>Then see <Link href="/guides/loans-and-grants">what help is open</Link>, because a subsidy may cover up to half, to a limit of $20,000.</p>
    </Guide>
  );
}
