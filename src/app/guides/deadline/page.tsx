import Link from "next/link";
import { Guide, guideMetadata, SOURCES } from "@/components/guide";

export const generateMetadata = () => guideMetadata("deadline");

export default function Page() {
  return (
    <Guide
      slug="deadline"
      sources={[SOURCES.law, SOURCES.faq, SOURCES.epa, SOURCES.loan]}
      answer={<p>State law gives every cesspool until January 1, 2050. A renovation, a failing cesspool or a second home on the same cesspool can mean acting much sooner.</p>}
    >
      <h2>What the law says</h2>
      <p>Before January 1, 2050, every cesspool in Hawaii must be one of three things: upgraded to a system the Department of Health approves, converted to one, or connected to a sewer. The law passed in 2017 and was amended in 2022.</p>
      <p>The rule covers homes on every island. If you buy a house with a cesspool, the job becomes yours.</p>

      <h2>There is no 2035 deadline</h2>
      <p>You may have read that high-risk cesspools must go by 2030 or 2035. Those dates were proposals. The 2025 bill for a 2035 deadline did not pass, and the 2050 date still applies to everyone. New bills come up in most sessions, so this could change.</p>

      <h2>When you have to act sooner</h2>
      <h3>You are adding to the house</h3>
      <p>Work that changes the amount or type of wastewater can trigger an upgrade. Adding a bedroom, a bathroom or a kitchen all count. Ask the Wastewater Branch before you apply for a building permit.</p>
      <h3>The cesspool is failing</h3>
      <p>The state can require an upgrade when a cesspool:</p>
      <ul>
        <li>has been pumped more than twice, or has spilled more than once, in the last 12 months</li>
        <li>has caused illness, a nuisance or unsanitary conditions</li>
        <li>drains straight into groundwater</li>
      </ul>
      <h3>More than one home uses it</h3>
      <p>Federal law is stricter. Cesspools that serve more than one home have been banned since April 5, 2005. EPA counts apartment buildings, duplexes and a house with an ʻohana unit. The state also counts a house that is used for a business, such as a salon or a childcare center. A cesspool that serves only one single-family home is not covered by the federal ban.</p>
      <p>If yours is shared, talk to an engineer now. EPA may reduce the penalty for owners who report it themselves and close it quickly.</p>

      <h2>Who can get an exemption</h2>
      <p>The health director can exempt an owner who applies and shows a good reason why the work is not feasible. The law lists a small lot, steep land, poor soil and difficult access as examples. An exemption is a decision about one property, so do not count on having one until it is in writing.</p>

      <h2>Penalties</h2>
      <p>Breaking the state&apos;s water pollution law can bring a fine of up to $60,000 for each offense, and each day counts as a separate one.</p>

      <h2>Why some people start now</h2>
      <p>The deadline is far away, but the state&apos;s loan terms get worse over time. The lowest rates and the largest subsidies are for loans approved by the end of 2030. See <Link href="/guides/loans-and-grants">loans and grants</Link>.</p>
    </Guide>
  );
}
