import Link from "next/link";
import { Guide, guideMetadata, SOURCES } from "@/components/guide";

export const generateMetadata = () => guideMetadata("how-it-works");

export default function Page() {
  return (
    <Guide
      slug="how-it-works"
      sources={[SOURCES.iws, SOURCES.faq, SOURCES.units, SOURCES.allowed, SOURCES.loan]}
      answer={<p>Hire a licensed engineer first, not a contractor. The engineer tests the soil, draws the plans and deals with the state. From first call to final letter, allow about ten months.</p>}
    >
      <h2>1. Hire a wastewater engineer</h2>
      <p>State rules call for a civil engineer licensed in Hawaiʻi. Have your Tax Map Key ready, which is your parcel number and appears on your property tax bill. Ask each engineer what the fee covers, and whether it includes answering the state&apos;s comments and the final inspection.</p>

      <h2>2. Soil test and design</h2>
      <p>The engineer visits, surveys the lot and does a percolation test, which measures how fast water soaks into the ground. The result decides which systems will work. Then they draw the plans and send them to the Wastewater Branch online.</p>

      <h2>3. State review</h2>
      <p>The state takes about 10 days on average to review a plan. Most of the back and forth is between the state and your engineer, who takes about 25 days on average to answer comments. You cannot answer the comments yourself, so ask your engineer for updates.</p>
      <p>Do not let anyone start digging until you have the approval to construct. It can lapse if the work has not begun within a year.</p>

      <h2>4. Hire a contractor</h2>
      <p>The contractor needs a Hawaiʻi license in class A, C-9, C-37, C-37a or C-43. A plumber or an electrician may be needed as well. Check the license with the state, and get at least two quotes from the same design.</p>
      <p>The state loan is stricter. It pays only contractors with a class A or C-43 license who have signed up with the program, so check its list before you choose.</p>

      <h2>5. Construction</h2>
      <p>The state&apos;s average for this stage is about 200 days. That covers waiting for a crew and materials as well as the digging. The old cesspool is closed as part of the work.</p>

      <h2>6. The letter that matters</h2>
      <p>Your engineer inspects the work and sends a final report, with a certificate from the contractor. If all is in order, the state sends your engineer an approval-to-use letter. Until it is issued, the new system does not comply. Ask for a copy and keep it with your deed, because a buyer will ask for it.</p>

      <h2>After it is in</h2>
      <ul>
        <li>Pump a septic tank regularly, using a registered pumper.</li>
        <li>Keep the service contract going if you have an aerobic unit. The state wants a copy every year.</li>
        <li>Have the whole system inspected about every five years.</li>
        <li>Expect to replace aerobic parts every 10 to 20 years.</li>
      </ul>
      <p>To see these stages with real dates, <Link href="/plan">make your plan</Link> and add it to your calendar.</p>
    </Guide>
  );
}
