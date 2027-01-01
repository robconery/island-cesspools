import Link from "next/link";
import { Guide, guideMetadata, SOURCES } from "@/components/guide";

export const generateMetadata = () => guideMetadata("do-i-have-a-cesspool");

export default function Page() {
  return (
    <Guide
      slug="do-i-have-a-cesspool"
      sources={[SOURCES.which, SOURCES.tool, SOURCES.toolReport, SOURCES.epa, SOURCES.faq]}
      answer={<p>Look at your water bill first. If there is no sewer charge, your house has its own system, and the state can tell you which kind if you have your parcel number.</p>}
    >
      <h2>Three checks, in order</h2>
      <h3>1. Your bills</h3>
      <p>A sewer bill, or a sewer charge on your water bill, means you are connected to a sewer. You have no cesspool to convert. If you are not sure, call your county&apos;s wastewater office.</p>
      <h3>2. Your yard</h3>
      <p>With no sewer, look for a single cover in the ground, usually between the house and the edge of the lot. Dirt or plants may hide it. Never open or stand on an old cover, because it can give way.</p>
      <h3>3. The state&apos;s records</h3>
      <p>Call the Wastewater Branch at (808) 586-4400 with your Tax Map Key. Ask if they have a cesspool card, or plans for a septic or aerobic system. If there is no record, a licensed engineer or plumber can inspect it.</p>

      <h2>What is the difference?</h2>
      <p>A cesspool is a deep hole that takes untreated wastewater. Solids stay in it, and the liquid soaks into the ground. A septic system holds the waste in a sealed tank first, then spreads the liquid through a leach field, where soil filters it.</p>

      <h2>Find your priority level</h2>
      <p>The University of Hawaiʻi scores cesspool areas using 15 risk factors, such as the distance to drinking water wells, streams and the coast.</p>
      <ul>
        <li><strong>Priority 1</strong> is the quarter of ranked areas with the highest risk.</li>
        <li><strong>Priority 2</strong> is the next quarter.</li>
        <li><strong>Priority 3</strong> is the lower half.</li>
      </ul>
      <p>The level does not set a deadline. It does affect money: the state loan covers Priority 1 and 2 for now. <a href="https://seagrant.soest.hawaii.edu/cesspools-tool/">Look up your area on the map</a>. Molokaʻi and Lānaʻi are missing from much of the data, so call the state if you live there. Areas with very few cesspools are not ranked either.</p>

      <h2>Buying a house with a cesspool</h2>
      <p>The cost comes with the house. Before you make an offer:</p>
      <ul>
        <li>Ask for the cesspool card, pumping receipts and any letters from the state.</li>
        <li>Ask if a second home or ʻohana unit uses it. Shared cesspools have been banned under federal law since 2005.</li>
        <li>Count the bedrooms, and check that additions had permits.</li>
        <li>Get a price range, and use it when you talk about the offer. <Link href="/plan">A plan</Link> takes a couple of minutes.</li>
      </ul>
    </Guide>
  );
}
